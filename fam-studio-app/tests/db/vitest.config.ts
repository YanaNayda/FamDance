import { defineConfig } from 'vitest/config';

// These tests share one local database and a global fake clock, so they run one at a time.
export default defineConfig({
  test: {
    include: ['tests/db/**/*.test.ts'],
    fileParallelism: false,
    sequence: { concurrent: false },
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
