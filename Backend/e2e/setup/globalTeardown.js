require('dotenv').config();
const { Client } = require('pg');

const E2E_DB = process.env.E2E_DB_NAME || 'odyssey_e2e';

module.exports = async function globalTeardown() {
  const admin = new Client({
    user:     process.env.DB_USER,
    host:     process.env.DB_HOST,
    database: 'postgres',
    password: process.env.DB_PASSWORD,
    port:     process.env.DB_PORT,
  });

  await admin.connect();

  await admin.query(`
    SELECT pg_terminate_backend(pid)
    FROM pg_stat_activity
    WHERE datname = $1 AND pid <> pg_backend_pid()
  `, [E2E_DB]);

  await admin.query(`DROP DATABASE IF EXISTS ${E2E_DB}`);
  await admin.end();
};
