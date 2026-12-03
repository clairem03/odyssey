require('dotenv').config();
const { Client, Pool } = require('pg');
const bcrypt = require('bcryptjs');
const fs   = require('fs');
const path = require('path');
const { PARTICIPANT, ORG_USER, ADMIN, PROGRAM, PROGRAM_BROWSE } = require('./fixtures');

const E2E_DB = process.env.E2E_DB_NAME || 'odyssey_e2e';

const baseConn = {
  user:     process.env.DB_USER,
  host:     process.env.DB_HOST,
  password: process.env.DB_PASSWORD,
  port:     process.env.DB_PORT,
};

module.exports = async function globalSetup() {
  // ── Create / reset the E2E database ──────────────────────────────────────
  const admin = new Client({ ...baseConn, database: 'postgres' });
  await admin.connect();

  await admin.query(`
    SELECT pg_terminate_backend(pid)
    FROM pg_stat_activity
    WHERE datname = $1 AND pid <> pg_backend_pid()
  `, [E2E_DB]);
  await admin.query(`DROP DATABASE IF EXISTS ${E2E_DB}`);
  await admin.query(`CREATE DATABASE ${E2E_DB}`);
  await admin.end();

  // ── Apply schema ──────────────────────────────────────────────────────────
  const db = new Client({ ...baseConn, database: E2E_DB });
  await db.connect();

  // Reuse the same schema as Jest integration tests
  const schema = fs.readFileSync(
    path.join(__dirname, '../../tests/setup/schema.sql'), 'utf8'
  );
  await db.query(schema);
  await db.end();

  // ── Seed fixture users + org + program ───────────────────────────────────
  const pool = new Pool({ ...baseConn, database: E2E_DB });

  async function insertUser(data) {
    const hash = await bcrypt.hash(data.password, 1);
    const { rows } = await pool.query(
      `INSERT INTO users (first_name, last_name, email, role, password_hash)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [data.first_name, data.last_name, data.email, data.role, hash]
    );
    return rows[0];
  }

  const participant = await insertUser(PARTICIPANT);
  const orgUser     = await insertUser(ORG_USER);
  await insertUser(ADMIN);

  const { rows: [org] } = await pool.query(
    `INSERT INTO organizations
       (user_id, name, description, organization_type, email, is_verified, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [orgUser.user_id, 'E2E Test Org', 'Org for E2E tests', 'club',
     'e2e_org_contact@test.com', true, true]
  );

  const { rows: [program] } = await pool.query(
    `INSERT INTO programs
       (organization_id, program_name, description, max_participants,
        start_date, end_date, cost, category, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [org.organization_id, PROGRAM.program_name, PROGRAM.description,
     PROGRAM.max_participants, PROGRAM.start_date, PROGRAM.end_date,
     PROGRAM.cost, PROGRAM.category, PROGRAM.status]
  );

  // Pre-seed a registration for PROGRAM so the "My Trips" test is self-contained
  await pool.query(
    `INSERT INTO registrations (user_id, program_id, status, waiver)
     VALUES ($1, $2, 'active', NOW())`,
    [participant.user_id, program.program_id]
  );

  // Second program with no registration — available for browse/register tests
  await pool.query(
    `INSERT INTO programs
       (organization_id, program_name, description, max_participants,
        start_date, end_date, cost, category, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [org.organization_id, PROGRAM_BROWSE.program_name, PROGRAM_BROWSE.description,
     PROGRAM_BROWSE.max_participants, PROGRAM_BROWSE.start_date, PROGRAM_BROWSE.end_date,
     PROGRAM_BROWSE.cost, PROGRAM_BROWSE.category, PROGRAM_BROWSE.status]
  );

  await pool.end();
};
