module.exports = {
  testEnvironment: 'node',
  globalSetup:     './tests/setup/globalSetup.js',
  globalTeardown:  './tests/setup/globalTeardown.js',
  setupFiles:                  ['./tests/setup/setEnv.js'],
  setupFilesAfterEnv:          ['./tests/setup/mockMailer.js'],
  testMatch:       ['**/tests/**/*.test.js'],
  testTimeout:     15000,
  forceExit:       true,
};
