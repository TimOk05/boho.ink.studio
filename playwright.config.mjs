import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:4193';
export default defineConfig({
  testDir: './tests',
  use: { baseURL: origin },
  webServer: {
    command: 'node tests/server.mjs',
    url: origin + '/boho.ink.studio/',
    reuseExistingServer: true
  }
});
