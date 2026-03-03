export const CONFIG = {
  PORT: parseInt(process.env.PORT || '3001', 10),
  // Allow all origins for iframe embedding — or restrict to specific domains
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  GAME: {
    DEFAULT_TURN_DURATION: 15,
    DEFAULT_TOTAL_ROUNDS: 3,
    COUNTDOWN_SECONDS: 3,
    MIN_WORD_LENGTH: 2,
    MAX_CONSECUTIVE_FAILURES: 3,
    RECONNECT_GRACE_MS: 30000,
    CATEGORY_WORDS_PER_CHALLENGE: 5,
    POWER_UP_INITIAL_COUNT: 1,
    FREEZE_PENALTY_MS: 3000,
    EXTRA_TIME_BONUS_MS: 5000,
  },
  LEADERBOARD: {
    MAX_ENTRIES: 100,
    DEBOUNCE_SAVE_MS: 5000,
  },
} as const;
