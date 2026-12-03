require('dotenv').config();
const { Client } = require('pg');

module.exports = async function globalTeardown() {
  const testDb = process.env.TEST_DB_NAME || 'odyssey_test';

  const admin = new Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: 'postgres',
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  });

  await admin.connect();

  // Kick any lingering connections before dropping
  await admin.query(`
    SELECT pg_terminate_backend(pid)
    FROM pg_stat_activity
    WHERE datname = $1 AND pid <> pg_backend_pid()
  `, [testDb]);

  await admin.query(`DROP DATABASE IF EXISTS ${testDb}`);
  await admin.end();
};
