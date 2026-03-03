import type { Difficulty } from '../../../shared/types.js';
import { dictionary } from '../dictionary/DictionaryService.js';

// Letters ranked by difficulty (fewer words start with these)
const LETTER_DIFFICULTY: Record<string, number> = {
  x: 10, z: 9, q: 8, j: 7, y: 6, k: 5, v: 4, w: 3, u: 2, n: 1,
};

export class AIPlayer {
  private difficulty: Difficulty;
  private minDelay: number;
  private maxDelay: number;

  constructor(difficulty: Difficulty) {
    this.difficulty = difficulty;
    switch (difficulty) {
      case 'easy':
        this.minDelay = 4000;
        this.maxDelay = 8000;
        break;
      case 'medium':
        this.minDelay = 2000;
        this.maxDelay = 5000;
        break;
      case 'hard':
        this.minDelay = 800;
        this.maxDelay = 2500;
        break;
    }
  }

  getThinkingDelay(): number {
    return this.minDelay + Math.random() * (this.maxDelay - this.minDelay);
  }

  selectWord(letter: string, usedWords: Set<string>, category: string | null): string | null {
    let candidates = dictionary.getWordsStartingWith(letter);

    // Filter used words
    candidates = candidates.filter(w => !usedWords.has(w));

    // Filter by category if active
    if (category) {
      const catCandidates = candidates.filter(w => dictionary.isInCategory(w, category));
      if (catCandidates.length > 0) {
        candidates = catCandidates;
      }
      // If no category words available, AI will still try a regular word (it'll be rejected)
    }

    if (candidates.length === 0) return null;

    switch (this.difficulty) {
      case 'easy':
        return this.selectEasy(candidates);
      case 'medium':
        return this.selectMedium(candidates);
      case 'hard':
        return this.selectHard(candidates);
    }
  }

  private selectEasy(candidates: string[]): string {
    // Prefer short, common words (3-5 letters)
    const shortWords = candidates.filter(w => w.length >= 3 && w.length <= 5);
    const pool = shortWords.length > 10 ? shortWords : candidates;

    // Avoid ending on hard letters
    const safe = pool.filter(w => !(w[w.length - 1] in LETTER_DIFFICULTY));
    const finalPool = safe.length > 5 ? safe : pool;

    return finalPool[Math.floor(Math.random() * Math.min(finalPool.length, 30))];
  }

  private selectMedium(candidates: string[]): string {
    // Prefer medium-length words (5-7 letters)
    const medWords = candidates.filter(w => w.length >= 5 && w.length <= 7);
    const pool = medWords.length > 5 ? medWords : candidates;

    // 20% chance to pick a word ending in a hard letter
    if (Math.random() < 0.2) {
      const hardEnding = pool.filter(w => w[w.length - 1] in LETTER_DIFFICULTY);
      if (hardEnding.length > 0) {
        return hardEnding[Math.floor(Math.random() * Math.min(hardEnding.length, 20))];
      }
    }

    return pool[Math.floor(Math.random() * Math.min(pool.length, 30))];
  }

  private selectHard(candidates: string[]): string {
    // Score each candidate
    const scored = candidates.map(word => {
      const lastLetter = word[word.length - 1];
      const difficultyScore = LETTER_DIFFICULTY[lastLetter] || 0;
      const lengthScore = Math.min(word.length, 12);
      const score = difficultyScore * 15 + lengthScore * 10;
      return { word, score };
    });

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // Pick from top 5 with some randomness
    const topN = scored.slice(0, 5);
    return topN[Math.floor(Math.random() * topN.length)].word;
  }
}
