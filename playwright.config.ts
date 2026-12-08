import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  outputDir: '.tmp/generated/playwright-results',
  reporter: [['list'], ['html', { outputFolder: '.tmp/exports/playwright-report', open: 'never' }]],
  use: { browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'pnpm --filter @carter-family/api start',
      url: 'http://127.0.0.1:4000/health',
      reuseExistingServer: false,
      env: { HOST: '127.0.0.1', PORT: '4000', DATABASE_URL: '' },
    },
    {
      command: 'pnpm --filter @carter-family/website start',
      url: 'http://127.0.0.1:3000',
      reuseExistingServer: false,
      timeout: 120000,
      env: { API_BASE_URL: 'http://127.0.0.1:4000' },
    },
    {
      command: 'pnpm --filter @carter-family/management start',
      url: 'http://127.0.0.1:3001',
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        API_BASE_URL: 'http://127.0.0.1:4000',
        NEXTAUTH_SECRET: '',
        DISCORD_CLIENT_ID: '',
        DISCORD_CLIENT_SECRET: '',
      },
    },
  ],
});
