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

  // Start the server manually before running E2E tests:
  //   DB_NAME=odyssey_e2e node server2.js
  // The server must be running and pointed at the E2E database before tests run.
});
