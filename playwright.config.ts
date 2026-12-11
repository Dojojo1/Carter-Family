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
      command: 'pnpm --filter @carter-family/website start',
      url: 'http://127.0.0.1:3000',
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        DATABASE_URL: '',
        SESSION_SECRET: 'e2e-only-session-secret-not-used-anywhere-else',
        DISCORD_CLIENT_ID: '',
        DISCORD_CLIENT_SECRET: '',
        DISCORD_GUILD_ID: '',
        DISCORD_ACCESS_ROLE_ID: '',
      },
    },
  ],
});
