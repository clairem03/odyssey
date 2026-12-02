const { defineConfig, devices } = require('@playwright/test');

const PORT = process.env.EXPRESS_SERVER_PORT || 3000;

module.exports = defineConfig({
  testDir:         './e2e',
  globalSetup:     './e2e/setup/globalSetup.js',
  globalTeardown:  './e2e/setup/globalTeardown.js',
  testMatch:       '**/*.spec.js',
  fullyParallel:   false,
  retries:         process.env.CI ? 1 : 0,
  timeout:         20000,

  use: {
    baseURL:     `http://localhost:${PORT}`,
    headless:    true,
    screenshot:  'only-on-failure',
    video:       'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],

  // Reuse a manually-started server locally; CI starts its own via the workflow.
  webServer: {
    command:              `node server2.js`,
    url:                  `http://localhost:${PORT}`,
    reuseExistingServer:  !process.env.CI,
    env: {
      EXPRESS_SERVER_PORT: String(PORT),
      DB_NAME: process.env.E2E_DB_NAME || 'odyssey_e2e',
    },
  },
});
