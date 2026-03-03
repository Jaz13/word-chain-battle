// ==========================================
// Word Chain Battle — Shared Types
// ==========================================

export type GamePhase =
  | 'WAITING'
  | 'COUNTDOWN'
  | 'TURN_ACTIVE'
  | 'TURN_SWAP'
  | 'ROUND_END'
  | 'MATCH_END'
  | 'PLAY_AGAIN';

export type PowerUpType = 'extraTime' | 'skipLetter' | 'doublePoints' | 'freeze';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Player {
  id: string;
  nickname: string;
  isReady: boolean;
  isAI: boolean;
  isHost: boolean;
  isConnected: boolean;
  streak: number;
}

export interface PlayedWord {
  word: string;
  playerId: string;
  score: number;
  timestamp: number;
}

export interface ScoreBreakdown {
  base: number;
  lengthBonus: number;
  speedBonus: number;
  streakBonus: number;
  categoryBonus: number;
  multiplier: number;
  total: number;
}

export interface RoomSettings {
  turnDuration: 10 | 15 | 20;
  totalRounds: 3 | 5;
  categoriesEnabled: boolean;
  powerUpsEnabled: boolean;
}

export interface RoundResult {
  roundNumber: number;
  winnerId: string;
  scores: Record<string, number>;
  reason: 'timeout' | 'invalid' | 'repeat' | 'disconnect';
}

export interface PowerUpInventory {
  extraTime: number;
  skipLetter: number;
  doublePoints: number;
  freeze: number;
}

export interface GameState {
  roomCode: string;
  phase: GamePhase;
  players: Player[];
  currentTurnPlayerId: string | null;
  currentLetter: string;
  wordChain: PlayedWord[];
  usedWords: string[];
  round: {
    number: number;
    totalRounds: number;
    scores: Record<string, number>;
    results: RoundResult[];
  };
  timer: {
    duration: number;
    remaining: number;
  };
  category: {
    active: boolean;
    name: string | null;
    wordsRemaining: number;
  };
  powerUps: Record<string, PowerUpInventory>;
  settings: RoomSettings;
  countdown?: number;
}

export interface MatchStats {
  totalWords: number;
  longestWord: string;
  fastestWord: { word: string; timeMs: number };
  highestScoringWord: { word: string; score: number };
  longestStreak: number;
  powerUpsUsed: number;
}

export interface LeaderboardEntry {
  nickname: string;
  wins: number;
  gamesPlayed: number;
  bestScore: number;
  lastPlayed: number;
}

// ==========================================
// Socket Event Types
// ==========================================

export interface ClientToServerEvents {
  'room:create': (data: { nickname: string; settings: RoomSettings }) => void;
  'room:join': (data: { nickname: string; roomCode: string }) => void;
  'room:ready': () => void;
  'room:chat': (data: { message: string }) => void;
  'room:settings': (data: { settings: RoomSettings }) => void;
  'room:startSolo': (data: { nickname: string; difficulty: Difficulty; settings: RoomSettings }) => void;
  'game:submitWord': (data: { word: string }, ack: (res: { success: boolean; error?: string }) => void) => void;
  'game:typing': (data: { isTyping: boolean }) => void;
  'game:usePowerUp': (data: { type: PowerUpType }) => void;
  'game:playAgain': () => void;
  'leaderboard:get': (ack: (data: { entries: LeaderboardEntry[] }) => void) => void;
}

export interface ServerToClientEvents {
  'room:created': (data: { roomCode: string; state: GameState }) => void;
  'room:joined': (data: { state: GameState }) => void;
  'room:playerJoined': (data: { player: Player }) => void;
  'room:playerLeft': (data: { playerId: string }) => void;
  'room:readyChanged': (data: { playerId: string; isReady: boolean }) => void;
  'room:chatMessage': (data: { nickname: string; message: string; timestamp: number }) => void;
  'room:settingsUpdated': (data: { settings: RoomSettings }) => void;
  'game:countdown': (data: { count: number }) => void;
  'game:started': (data: { state: GameState }) => void;
  'game:turnStart': (data: { playerId: string; letter: string; duration: number; powerUps: PowerUpInventory }) => void;
  'game:wordAccepted': (data: { word: string; playerId: string; scoreBreakdown: ScoreBreakdown; chain: PlayedWord[]; scores: Record<string, number>; streak: number }) => void;
  'game:wordRejected': (data: { word: string; reason: string }) => void;
  'game:opponentTyping': (data: { isTyping: boolean }) => void;
  'game:turnTimeout': (data: { playerId: string }) => void;
  'game:powerUpUsed': (data: { playerId: string; type: PowerUpType; effect: string }) => void;
  'game:powerUpReceived': (data: { type: PowerUpType }) => void;
  'game:roundEnd': (data: { roundNumber: number; winnerId: string; scores: Record<string, number>; reason: string }) => void;
  'game:matchEnd': (data: { winnerId: string; finalScores: Record<string, number>; stats: Record<string, MatchStats> }) => void;
  'game:stateSync': (data: { state: GameState }) => void;
  'game:categoryChange': (data: { category: string | null; wordsRemaining: number }) => void;
  'error': (data: { code: string; message: string }) => void;
}
