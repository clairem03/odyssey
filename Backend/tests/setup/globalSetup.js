require('dotenv').config();
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

module.exports = async function globalSetup() {
  const testDb = process.env.TEST_DB_NAME || 'odyssey_test';

  // Connect to the default postgres DB to create the test DB
  const admin = new Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: 'postgres',
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  });

  await admin.connect();

  // Drop and recreate for a clean slate each run
  await admin.query(`DROP DATABASE IF EXISTS ${testDb}`);
  await admin.query(`CREATE DATABASE ${testDb}`);
  await admin.end();

  // Now connect to the test DB and apply the schema
  const test = new Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: testDb,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  });

  await test.connect();
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await test.query(schema);
  await test.end();
};
