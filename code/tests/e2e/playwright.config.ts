import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'artifacts/playwright-report' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173/QuantumBalls-BrickBreaker/',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    env: { VITE_TEST_CONTROLS: 'true' },
    url: 'http://127.0.0.1:4173/QuantumBalls-BrickBreaker/',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
