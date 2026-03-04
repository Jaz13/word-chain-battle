import { Server } from 'socket.io';
import type {
  GameState, GamePhase, Player, PlayedWord, PowerUpInventory,
  PowerUpType, RoomSettings, RoundResult, ScoreBreakdown, MatchStats,
  ServerToClientEvents, ClientToServerEvents
} from '../../../shared/types.js';
import { CONFIG } from '../config.js';
import { dictionary } from '../dictionary/DictionaryService.js';
import { calculateWordScore } from './ScoreEngine.js';
import { AIPlayer } from '../ai/AIPlayer.js';
import type { Difficulty } from '../../../shared/types.js';

type GameIO = Server<ClientToServerEvents, ServerToClientEvents>;

export class GameRoom {
  roomCode: string;
  phase: GamePhase = 'WAITING';
  players: Player[] = [];
  currentTurnPlayerId: string | null = null;
  currentLetter = '';
  wordChain: PlayedWord[] = [];
  usedWords: Set<string> = new Set();
  roundNumber = 1;
  roundScores: Record<string, number> = {};
  roundResults: RoundResult[] = [];
  settings: RoomSettings;
  powerUps: Record<string, PowerUpInventory> = {};
  activeCategory: string | null = null;
  categoryWordsRemaining = 0;
  consecutiveFailures: Record<string, number> = {};
  doublePointsActive: Record<string, boolean> = {};
  freezePending: Record<string, boolean> = {};
  matchStats: Record<string, MatchStats> = {};

  private turnTimer: ReturnType<typeof setInterval> | null = null;
  private turnStartTime = 0;
  private turnDurationMs = 0;
  private turnRemainingMs = 0;
  private io: GameIO;
  private aiPlayer: AIPlayer | null = null;
  private disconnectTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

  constructor(io: GameIO, roomCode: string, settings?: Partial<RoomSettings>) {
    this.io = io;
    this.roomCode = roomCode;
    this.settings = {
      turnDuration: settings?.turnDuration ?? CONFIG.GAME.DEFAULT_TURN_DURATION,
      totalRounds: settings?.totalRounds ?? CONFIG.GAME.DEFAULT_TOTAL_ROUNDS,
      categoriesEnabled: settings?.categoriesEnabled ?? true,
      powerUpsEnabled: settings?.powerUpsEnabled ?? true,
    };
  }

  addPlayer(id: string, nickname: string, isHost: boolean, isAI = false): Player {
    const player: Player = {
      id, nickname, isReady: isAI, isAI, isHost, isConnected: true, streak: 0,
    };
    this.players.push(player);
    this.initStats(id);
    return player;
  }

  removePlayer(id: string): void {
    this.players = this.players.filter(p => p.id !== id);
  }

  getPlayer(id: string): Player | undefined {
    return this.players.find(p => p.id === id);
  }

  getOpponent(playerId: string): Player | undefined {
    return this.players.find(p => p.id !== playerId);
  }

  setReady(playerId: string): boolean {
    const player = this.getPlayer(playerId);
    if (!player) return false;
    player.isReady = !player.isReady;
    return player.isReady;
  }

  updateSettings(settings: RoomSettings): void {
    if (this.phase !== 'WAITING') return;
    this.settings = { ...settings };
  }

  canStart(): boolean {
    return this.players.length === 2 && this.players.every(p => p.isReady);
  }

  // --- Solo mode ---
  startSolo(difficulty: Difficulty): void {
    this.aiPlayer = new AIPlayer(difficulty);
    const ai = this.addPlayer('ai-player', `Bot (${difficulty})`, false, true);
    this.startGame();
  }

  // --- Game lifecycle ---
  startGame(): void {
    this.phase = 'COUNTDOWN';
    this.roundNumber = 1;
    this.roundResults = [];
    this.resetRound();

    this.io.to(this.roomCode).emit('game:started', { state: this.getClientState() });
    this.runCountdown();
  }

  private runCountdown(): void {
    let count = CONFIG.GAME.COUNTDOWN_SECONDS;
    this.io.to(this.roomCode).emit('game:countdown', { count });

    const interval = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(interval);
        // Clear countdown overlay before starting round
        this.io.to(this.roomCode).emit('game:countdown', { count: 0 });
        setTimeout(() => this.startRound(), 100);
      } else {
        this.io.to(this.roomCode).emit('game:countdown', { count });
      }
    }, 1000);
  }

  private resetRound(): void {
    this.wordChain = [];
    this.usedWords.clear();
    this.roundScores = {};
    this.consecutiveFailures = {};
    this.doublePointsActive = {};
    this.freezePending = {};
    this.activeCategory = null;
    this.categoryWordsRemaining = 0;

    for (const p of this.players) {
      this.roundScores[p.id] = 0;
      this.consecutiveFailures[p.id] = 0;
      this.doublePointsActive[p.id] = false;
      this.freezePending[p.id] = false;
      p.streak = 0;

      if (this.settings.powerUpsEnabled) {
        this.powerUps[p.id] = {
          extraTime: CONFIG.GAME.POWER_UP_INITIAL_COUNT,
          skipLetter: CONFIG.GAME.POWER_UP_INITIAL_COUNT,
          doublePoints: CONFIG.GAME.POWER_UP_INITIAL_COUNT,
          freeze: CONFIG.GAME.POWER_UP_INITIAL_COUNT,
        };
      } else {
        this.powerUps[p.id] = { extraTime: 0, skipLetter: 0, doublePoints: 0, freeze: 0 };
      }
    }

    // Random starting letter
    const letters = 'abcdefghijklmnoprstuw'; // exclude rare starters
    this.currentLetter = letters[Math.floor(Math.random() * letters.length)];
  }

  private startRound(): void {
    this.phase = 'TURN_ACTIVE';
    // First player (host or random) goes first
    this.currentTurnPlayerId = this.players[this.roundNumber % 2 === 1 ? 0 : 1].id;
    this.startTurn();
  }

  private startTurn(): void {
    if (!this.currentTurnPlayerId) return;

    this.phase = 'TURN_ACTIVE';
    let duration = this.settings.turnDuration * 1000;

    // Apply freeze penalty
    if (this.freezePending[this.currentTurnPlayerId]) {
      duration -= CONFIG.GAME.FREEZE_PENALTY_MS;
      this.freezePending[this.currentTurnPlayerId] = false;
    }

    this.turnDurationMs = duration;
    this.turnRemainingMs = duration;
    this.turnStartTime = Date.now();

    const player = this.getPlayer(this.currentTurnPlayerId);
    this.io.to(this.roomCode).emit('game:turnStart', {
      playerId: this.currentTurnPlayerId,
      letter: this.currentLetter,
      duration,
      powerUps: this.powerUps[this.currentTurnPlayerId] || { extraTime: 0, skipLetter: 0, doublePoints: 0, freeze: 0 },
    });

    // Start timer
    this.clearTurnTimer();
    this.turnTimer = setInterval(() => {
      this.turnRemainingMs = Math.max(0, this.turnDurationMs - (Date.now() - this.turnStartTime));
      if (this.turnRemainingMs <= 0) {
        this.handleTimeout();
      }
    }, 100);

    // AI takes turn
    if (player?.isAI && this.aiPlayer) {
      this.aiTakeTurn();
    }
  }

  private async aiTakeTurn(): Promise<void> {
    if (!this.aiPlayer || !this.currentTurnPlayerId) return;

    // Simulate typing after a delay
    const thinkTime = this.aiPlayer.getThinkingDelay();
    await this.sleep(thinkTime * 0.4);

    if (this.phase !== 'TURN_ACTIVE' || this.currentTurnPlayerId !== 'ai-player') return;

    this.io.to(this.roomCode).emit('game:opponentTyping', { isTyping: true });
    await this.sleep(thinkTime * 0.6);

    if (this.phase !== 'TURN_ACTIVE' || this.currentTurnPlayerId !== 'ai-player') return;

    this.io.to(this.roomCode).emit('game:opponentTyping', { isTyping: false });

    const word = this.aiPlayer.selectWord(this.currentLetter, this.usedWords, this.activeCategory);
    if (word) {
      this.submitWord('ai-player', word);
    }
    // If no word found, AI will timeout naturally
  }

  submitWord(playerId: string, word: string): { success: boolean; error?: string } {
    if (this.phase !== 'TURN_ACTIVE' || this.currentTurnPlayerId !== playerId) {
      return { success: false, error: 'Not your turn' };
    }

    const lower = word.toLowerCase().trim();
    const validation = dictionary.validateSubmission(
      lower, this.currentLetter, this.usedWords, this.activeCategory
    );

    if (!validation.valid) {
      this.consecutiveFailures[playerId] = (this.consecutiveFailures[playerId] || 0) + 1;

      this.io.to(this.roomCode).emit('game:wordRejected', {
        word: lower,
        reason: validation.reason!,
      });

      // Check if repeated word → instant round loss
      if (validation.reason === 'This word has already been played') {
        this.endRound(this.getOpponent(playerId)!.id, 'repeat');
        return { success: false, error: validation.reason };
      }

      // Check consecutive failures
      if (this.consecutiveFailures[playerId] >= CONFIG.GAME.MAX_CONSECUTIVE_FAILURES) {
        this.endRound(this.getOpponent(playerId)!.id, 'invalid');
        return { success: false, error: validation.reason };
      }

      return { success: false, error: validation.reason };
    }

    // Word accepted!
    this.clearTurnTimer();
    this.consecutiveFailures[playerId] = 0;

    const player = this.getPlayer(playerId)!;
    player.streak++;

    const timeRemainingMs = Math.max(0, this.turnDurationMs - (Date.now() - this.turnStartTime));
    const scoreBreakdown = calculateWordScore({
      word: lower,
      timeRemainingMs,
      turnDurationMs: this.turnDurationMs,
      streak: player.streak,
      isDoublePoints: this.doublePointsActive[playerId] || false,
      isCategoryRound: this.activeCategory !== null,
    });

    // Clear double points after use
    this.doublePointsActive[playerId] = false;

    const playedWord: PlayedWord = {
      word: lower,
      playerId,
      score: scoreBreakdown.total,
      timestamp: Date.now(),
    };

    this.wordChain.push(playedWord);
    this.usedWords.add(lower);
    this.roundScores[playerId] = (this.roundScores[playerId] || 0) + scoreBreakdown.total;
    this.currentLetter = lower[lower.length - 1];

    // Update stats
    this.updateStats(playerId, lower, scoreBreakdown.total, timeRemainingMs);

    // Handle category
    if (this.activeCategory) {
      this.categoryWordsRemaining--;
      if (this.categoryWordsRemaining <= 0) {
        this.activeCategory = null;
        this.io.to(this.roomCode).emit('game:categoryChange', { category: null, wordsRemaining: 0 });
      }
    } else if (this.settings.categoriesEnabled && Math.random() < 0.15 && this.wordChain.length > 4) {
      // 15% chance to trigger a category round after 4 words
      const categories = dictionary.getCategoryNames();
      this.activeCategory = categories[Math.floor(Math.random() * categories.length)];
      this.categoryWordsRemaining = CONFIG.GAME.CATEGORY_WORDS_PER_CHALLENGE;
      this.io.to(this.roomCode).emit('game:categoryChange', {
        category: this.activeCategory,
        wordsRemaining: this.categoryWordsRemaining,
      });
    }

    this.io.to(this.roomCode).emit('game:wordAccepted', {
      word: lower,
      playerId,
      scoreBreakdown,
      chain: this.wordChain,
      scores: { ...this.roundScores },
      streak: player.streak,
    });

    // Switch turns
    this.swapTurn();
    return { success: true };
  }

  usePowerUp(playerId: string, type: PowerUpType): boolean {
    if (this.phase !== 'TURN_ACTIVE' || !this.settings.powerUpsEnabled) return false;

    const inventory = this.powerUps[playerId];
    if (!inventory || inventory[type] <= 0) return false;

    inventory[type]--;
    const opponent = this.getOpponent(playerId);

    let effect = '';

    switch (type) {
      case 'extraTime':
        if (this.currentTurnPlayerId === playerId) {
          this.turnDurationMs += CONFIG.GAME.EXTRA_TIME_BONUS_MS;
          effect = '+5 seconds';
        }
        break;
      case 'skipLetter':
        if (this.currentTurnPlayerId === playerId) {
          const letters = 'abcdefghijklmnoprstuw';
          let newLetter: string;
          do {
            newLetter = letters[Math.floor(Math.random() * letters.length)];
          } while (newLetter === this.currentLetter);
          this.currentLetter = newLetter;
          effect = `Letter changed to ${newLetter.toUpperCase()}`;
        }
        break;
      case 'doublePoints':
        this.doublePointsActive[playerId] = true;
        effect = 'Next word scores 2x';
        break;
      case 'freeze':
        if (opponent) {
          this.freezePending[opponent.id] = true;
          effect = `${opponent.nickname} loses 3s next turn`;
          this.io.to(this.roomCode).emit('game:powerUpReceived', { type: 'freeze' });
        }
        break;
    }

    this.io.to(this.roomCode).emit('game:powerUpUsed', { playerId, type, effect });

    // Update stats
    const stats = this.matchStats[playerId];
    if (stats) stats.powerUpsUsed++;

    return true;
  }

  private handleTimeout(): void {
    this.clearTurnTimer();
    if (!this.currentTurnPlayerId) return;

    const loserId = this.currentTurnPlayerId;
    const loser = this.getPlayer(loserId);
    if (loser) loser.streak = 0;

    this.io.to(this.roomCode).emit('game:turnTimeout', { playerId: loserId });

    const winner = this.getOpponent(loserId);
    if (winner) {
      this.endRound(winner.id, 'timeout');
    }
  }

  private endRound(winnerId: string, reason: 'timeout' | 'invalid' | 'repeat' | 'disconnect'): void {
    this.clearTurnTimer();
    this.phase = 'ROUND_END';

    const result: RoundResult = {
      roundNumber: this.roundNumber,
      winnerId,
      scores: { ...this.roundScores },
      reason,
    };
    this.roundResults.push(result);

    this.io.to(this.roomCode).emit('game:roundEnd', {
      roundNumber: this.roundNumber,
      winnerId,
      scores: { ...this.roundScores },
      reason,
    });

    // Check if match is over
    const winsNeeded = Math.ceil(this.settings.totalRounds / 2);
    const winCounts: Record<string, number> = {};
    for (const r of this.roundResults) {
      winCounts[r.winnerId] = (winCounts[r.winnerId] || 0) + 1;
    }

    const matchWinner = Object.entries(winCounts).find(([, wins]) => wins >= winsNeeded);

    if (matchWinner || this.roundNumber >= this.settings.totalRounds) {
      // Match over
      setTimeout(() => this.endMatch(matchWinner?.[0] || winnerId), 3000);
    } else {
      // Next round
      this.roundNumber++;
      setTimeout(() => {
        this.resetRound();
        this.phase = 'COUNTDOWN';
        this.io.to(this.roomCode).emit('game:countdown', { count: CONFIG.GAME.COUNTDOWN_SECONDS });
        this.runCountdown();
      }, 3000);
    }
  }

  private endMatch(winnerId: string): void {
    this.phase = 'MATCH_END';
    this.clearTurnTimer();

    const finalScores: Record<string, number> = {};
    for (const r of this.roundResults) {
      for (const [pid, score] of Object.entries(r.scores)) {
        finalScores[pid] = (finalScores[pid] || 0) + score;
      }
    }

    this.io.to(this.roomCode).emit('game:matchEnd', {
      winnerId,
      finalScores,
      stats: this.matchStats,
    });
  }

  private swapTurn(): void {
    const opponent = this.getOpponent(this.currentTurnPlayerId!);
    if (!opponent) return;
    this.currentTurnPlayerId = opponent.id;
    this.startTurn();
  }

  private clearTurnTimer(): void {
    if (this.turnTimer) {
      clearInterval(this.turnTimer);
      this.turnTimer = null;
    }
  }

  handleDisconnect(playerId: string): void {
    const player = this.getPlayer(playerId);
    if (!player) return;
    player.isConnected = false;

    if (this.phase === 'WAITING') {
      this.removePlayer(playerId);
      return;
    }

    // Grace period
    const timer = setTimeout(() => {
      if (!player.isConnected) {
        const opponent = this.getOpponent(playerId);
        if (opponent && (this.phase === 'TURN_ACTIVE' || this.phase === 'TURN_SWAP')) {
          this.endRound(opponent.id, 'disconnect');
        }
      }
    }, CONFIG.GAME.RECONNECT_GRACE_MS);

    this.disconnectTimers.set(playerId, timer);
  }

  handleReconnect(playerId: string): void {
    const player = this.getPlayer(playerId);
    if (!player) return;
    player.isConnected = true;

    const timer = this.disconnectTimers.get(playerId);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(playerId);
    }
  }

  requestPlayAgain(playerId: string): void {
    // For simplicity, reset and go back to waiting
    this.phase = 'WAITING';
    this.roundNumber = 1;
    this.roundResults = [];
    for (const p of this.players) {
      p.isReady = p.isAI;
      p.streak = 0;
    }
    this.resetRound();
    this.io.to(this.roomCode).emit('game:stateSync', { state: this.getClientState() });
  }

  // --- Stats tracking ---
  private initStats(playerId: string): void {
    this.matchStats[playerId] = {
      totalWords: 0,
      longestWord: '',
      fastestWord: { word: '', timeMs: Infinity },
      highestScoringWord: { word: '', score: 0 },
      longestStreak: 0,
      powerUpsUsed: 0,
    };
  }

  private updateStats(playerId: string, word: string, score: number, timeRemainingMs: number): void {
    const stats = this.matchStats[playerId];
    if (!stats) return;

    stats.totalWords++;
    if (word.length > stats.longestWord.length) stats.longestWord = word;

    const timeTaken = this.turnDurationMs - timeRemainingMs;
    if (timeTaken < stats.fastestWord.timeMs) {
      stats.fastestWord = { word, timeMs: timeTaken };
    }
    if (score > stats.highestScoringWord.score) {
      stats.highestScoringWord = { word, score };
    }

    const player = this.getPlayer(playerId);
    if (player && player.streak > stats.longestStreak) {
      stats.longestStreak = player.streak;
    }
  }

  // --- State serialization ---
  getClientState(): GameState {
    return {
      roomCode: this.roomCode,
      phase: this.phase,
      players: this.players,
      currentTurnPlayerId: this.currentTurnPlayerId,
      currentLetter: this.currentLetter,
      wordChain: this.wordChain,
      usedWords: Array.from(this.usedWords),
      round: {
        number: this.roundNumber,
        totalRounds: this.settings.totalRounds,
        scores: { ...this.roundScores },
        results: this.roundResults,
      },
      timer: {
        duration: this.turnDurationMs,
        remaining: this.turnRemainingMs,
      },
      category: {
        active: this.activeCategory !== null,
        name: this.activeCategory,
        wordsRemaining: this.categoryWordsRemaining,
      },
      powerUps: { ...this.powerUps },
      settings: this.settings,
    };
  }

  cleanup(): void {
    this.clearTurnTimer();
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
