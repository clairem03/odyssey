require('dotenv').config();
const { Client } = require('pg');

module.exports = async function globalTeardown() {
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
    WHERE datname = 'odyssey_test' AND pid <> pg_backend_pid()
  `);

  await admin.query('DROP DATABASE IF EXISTS odyssey_test');
  await admin.end();
};
