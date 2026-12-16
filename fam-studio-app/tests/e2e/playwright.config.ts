import { defineConfig, devices } from '@playwright/test';

// Runs the exported web build against the local Supabase stack.
// globalSetup resets the local database and seeds demo data.
export default defineConfig({
  testDir: '.',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './global-setup.ts',
  use: {
    baseURL: 'http://localhost:8081',
    ...devices['Pixel 7'],
    locale: 'en-GB',
    timezoneId: 'Asia/Jerusalem',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx serve apps/mobile/dist -s -l 8081',
    cwd: '../..',
    url: 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
