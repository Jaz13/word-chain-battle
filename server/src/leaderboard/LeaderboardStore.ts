import { readFile, writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import type { LeaderboardEntry } from '../../../shared/types.js';
import { CONFIG } from '../config.js';

const DATA_PATH = join(import.meta.dirname || '.', '../../data/leaderboard.json');

class LeaderboardStore {
  private entries: LeaderboardEntry[] = [];
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;

  async initialize(): Promise<void> {
    try {
      const data = await readFile(DATA_PATH, 'utf-8');
      this.entries = JSON.parse(data);
    } catch {
      this.entries = [];
    }
  }

  getEntries(): LeaderboardEntry[] {
    return this.entries.slice(0, CONFIG.LEADERBOARD.MAX_ENTRIES);
  }

  recordWin(nickname: string, score: number): void {
    const existing = this.entries.find(e => e.nickname === nickname);
    if (existing) {
      existing.wins++;
      existing.gamesPlayed++;
      existing.bestScore = Math.max(existing.bestScore, score);
      existing.lastPlayed = Date.now();
    } else {
      this.entries.push({
        nickname,
        wins: 1,
        gamesPlayed: 1,
        bestScore: score,
        lastPlayed: Date.now(),
      });
    }

    this.entries.sort((a, b) => b.wins - a.wins || b.bestScore - a.bestScore);
    this.entries = this.entries.slice(0, CONFIG.LEADERBOARD.MAX_ENTRIES);
    this.debouncedSave();
  }

  recordLoss(nickname: string): void {
    const existing = this.entries.find(e => e.nickname === nickname);
    if (existing) {
      existing.gamesPlayed++;
      existing.lastPlayed = Date.now();
    } else {
      this.entries.push({
        nickname,
        wins: 0,
        gamesPlayed: 1,
        bestScore: 0,
        lastPlayed: Date.now(),
      });
    }
    this.debouncedSave();
  }

  private debouncedSave(): void {
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => this.save(), CONFIG.LEADERBOARD.DEBOUNCE_SAVE_MS);
  }

  private async save(): Promise<void> {
    try {
      await mkdir(dirname(DATA_PATH), { recursive: true });
      await writeFile(DATA_PATH, JSON.stringify(this.entries, null, 2));
    } catch (err) {
      console.error('Failed to save leaderboard:', err);
    }
  }
}

export const leaderboard = new LeaderboardStore();
