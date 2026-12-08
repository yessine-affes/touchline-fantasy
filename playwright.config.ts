import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  outputDir: './work/test-results',
  reporter: 'list',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4300',
    channel: 'msedge',
    viewport: { width: 1440, height: 1000 },
  },
  webServer: [
    {
      command: 'node scripts/test-api.cjs',
      url: 'http://127.0.0.1:3100/clubs',
      reuseExistingServer: !process.env['CI'],
    },
    { command: 'npm start', url: 'http://127.0.0.1:4300', reuseExistingServer: !process.env['CI'] },
  ],
});
