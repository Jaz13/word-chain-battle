import type { ScoreBreakdown } from '../../../shared/types.js';

export function calculateWordScore(params: {
  word: string;
  timeRemainingMs: number;
  turnDurationMs: number;
  streak: number;
  isDoublePoints: boolean;
  isCategoryRound: boolean;
}): ScoreBreakdown {
  const { word, timeRemainingMs, turnDurationMs, streak, isDoublePoints, isCategoryRound } = params;

  const base = 10;
  const lengthBonus = Math.max(0, (word.length - 3) * 5);
  const timeRatio = Math.max(0, timeRemainingMs / turnDurationMs);
  const speedBonus = Math.round(timeRatio * 20);

  let streakBonus = 0;
  if (streak >= 5) streakBonus = 25;
  else if (streak >= 2) streakBonus = (streak - 1) * 5;

  const categoryBonus = isCategoryRound ? 15 : 0;
  const subtotal = base + lengthBonus + speedBonus + streakBonus + categoryBonus;
  const multiplier = isDoublePoints ? 2 : 1;
  const total = subtotal * multiplier;

  return { base, lengthBonus, speedBonus, streakBonus, categoryBonus, multiplier, total };
}
