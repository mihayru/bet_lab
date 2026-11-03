import { defineConfig, devices } from '@playwright/test';
import { env } from './src/configs/env';

export default defineConfig({
  testDir: './tests',
  globalSetup: './src/configs/global-setup.ts',
  fullyParallel: true,
  forbidOnly: env.CI,
  retries: env.CI ? 1 : 0,
  workers: env.CI ? 4 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright', { resultsDir: 'allure-results', detail: true }],
  ],
  use: {
    baseURL: env.BASE_URL,
    testIdAttribute: 'data-testid',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'api', testMatch: /.*\.api\.spec\.ts/ },
    { name: 'desktop', testMatch: /.*\.ui\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', testMatch: /.*\.ui\.spec\.ts/, use: { ...devices['Pixel 7'] } },
  ],
  webServer: env.SKIP_WEB_SERVER
    ? undefined
    : {
        command: 'npm run serve:test',
        cwd: '../app',
        url: `${env.BASE_URL}/api/health`,
        reuseExistingServer: !env.CI,
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
