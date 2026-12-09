require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Pool connected to the isolated test database
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.TEST_DB_NAME || 'odyssey_test',
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// 57P01 = "terminating connection due to administrator command"
// This fires when globalTeardown drops the test DB while the pool has idle connections.
pool.on('error', (err) => { if (err.code !== '57P01') throw err; });

// Call in beforeEach to start each test with empty tables
async function clearTables() {
  await pool.query(`
    TRUNCATE token_blocklist, announcement_reads, announcements, program_leaders,
             registrations, programs, organizations, user_sensitive_info, users
    RESTART IDENTITY CASCADE
  `);
}

// Creates a user row. Pass overrides to control role, email, etc.
// Returns the full row plus the plaintext password for login tests.
async function seedUser(overrides = {}) {
  const data = {
    first_name: 'Test',
    last_name:  'User',
    email:      `user_${Date.now()}_${Math.random().toString(36).slice(2)}@test.com`,
    role:       'participant',
    password:   'Password123!',
    ...overrides,
  };
  // Cost 1 — fast enough for tests, still exercises the bcrypt path
  const password_hash = await bcrypt.hash(data.password, 1);

  const { rows } = await pool.query(
    `INSERT INTO users (first_name, last_name, email, role, password_hash)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [data.first_name, data.last_name, data.email, data.role, password_hash]
  );
  return { ...rows[0], password: data.password };
}

// Creates an organization linked to userId.
async function seedOrg(userId, overrides = {}) {
  const data = {
    name:              'Test Org',
    description:       'An org for testing',
    organization_type: 'club',
    email:             `org_${Date.now()}@test.com`,
    is_verified:       true,
    is_active:         true,
    ...overrides,
  };

  const { rows } = await pool.query(
    `INSERT INTO organizations
       (user_id, name, description, organization_type, email, is_verified, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [userId, data.name, data.description, data.organization_type,
     data.email, data.is_verified, data.is_active]
  );
  return rows[0];
}

// Creates a program belonging to orgId.
async function seedProgram(orgId, overrides = {}) {
  const data = {
    program_name:     'Test Trip',
    description:      'A trip for testing',
    max_participants: 10,
    start_date:       '2027-06-01',
    end_date:         '2027-06-05',
    cost:             50,
    category:         'Hiking',
    status:           'open',
    ...overrides,
  };

  const { rows } = await pool.query(
    `INSERT INTO programs
       (organization_id, program_name, description, max_participants,
        start_date, end_date, cost, category, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [orgId, data.program_name, data.description, data.max_participants,
     data.start_date, data.end_date, data.cost, data.category, data.status]
  );
  return rows[0];
}

// Creates a registration linking userId to programId.
async function seedRegistration(userId, programId, overrides = {}) {
  const data = {
    status: 'active',
    paid:   false,
    waiver: null,
    ...overrides,
  };

  const { rows } = await pool.query(
    `INSERT INTO registrations (user_id, program_id, status, paid, waiver)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, programId, data.status, data.paid, data.waiver]
  );
  return rows[0];
}

// Generates a signed JWT matching the shape the app produces in auth.js
function makeToken(user, organizationId = null) {
  return jwt.sign(
    { id: user.user_id, email: user.email, role: user.role, organization_id: organizationId },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
}

module.exports = { pool, clearTables, seedUser, seedOrg, seedProgram, seedRegistration, makeToken };
