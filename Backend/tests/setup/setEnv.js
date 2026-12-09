// Runs before every test file is loaded.
// Overrides DB_NAME so the app's db.js pool connects to the test database,
// not the real one — without this, tests would hit production data.
process.env.DB_NAME = process.env.TEST_DB_NAME || 'odyssey_test';

