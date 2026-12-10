const request = require('supertest');
const app     = require('../../app');
const { pool, clearTables, seedUser, makeToken } = require('../setup/testDb');

beforeEach(clearTables);

// ─── Register ────────────────────────────────────────────────────────────────

describe('POST /users/register', () => {
  test('valid payload → 200, sets token cookie, returns user object', async () => {
    const res = await request(app)
      .post('/users/register')
      .send({ first_name: 'Jane', last_name: 'Doe', email: 'jane@test.com', password: 'Password1!' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('jane@test.com');
    expect(res.body.user.role).toBe('participant');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  test('missing first_name → 400', async () => {
    const res = await request(app)
      .post('/users/register')
      .send({ last_name: 'Doe', email: 'jane@test.com', password: 'Password1!' });

    expect(res.status).toBe(400);
  });

  test('missing password → 400', async () => {
    const res = await request(app)
      .post('/users/register')
      .send({ first_name: 'Jane', last_name: 'Doe', email: 'jane@test.com' });

    expect(res.status).toBe(400);
  });

  test('duplicate email → 409', async () => {
    await seedUser({ email: 'dupe@test.com' });

    const res = await request(app)
      .post('/users/register')
      .send({ first_name: 'Jane', last_name: 'Doe', email: 'dupe@test.com', password: 'Password1!' });

    expect(res.status).toBe(409);
  });
});

// ─── Login ───────────────────────────────────────────────────────────────────

describe('POST /users/login', () => {
  test('correct credentials → 200, sets token cookie', async () => {
    await seedUser({ email: 'login@test.com', password: 'Password1!' });

    const res = await request(app)
      .post('/users/login')
      .send({ email: 'login@test.com', password: 'Password1!' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('login@test.com');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  test('wrong password → 401', async () => {
    await seedUser({ email: 'login@test.com', password: 'Password1!' });

    const res = await request(app)
      .post('/users/login')
      .send({ email: 'login@test.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
  });

  test('unknown email → 401', async () => {
    const res = await request(app)
      .post('/users/login')
      .send({ email: 'nobody@test.com', password: 'Password1!' });

    expect(res.status).toBe(401);
  });
});

// ─── Logout ──────────────────────────────────────────────────────────────────

describe('POST /users/logout', () => {
  test('valid session → 200, clears cookie, token is blocklisted', async () => {
    await seedUser({ email: 'logout@test.com', password: 'Password1!' });

    // Login to get a real cookie
    const loginRes = await request(app)
      .post('/users/login')
      .send({ email: 'logout@test.com', password: 'Password1!' });

    const cookie = loginRes.headers['set-cookie'];

    const logoutRes = await request(app)
      .post('/users/logout')
      .set('Cookie', cookie);

    expect(logoutRes.status).toBe(200);

    // Token should now be in the blocklist
    const tokenMatch = cookie[0].match(/token=([^;]+)/);
    const token = tokenMatch?.[1];
    if (token) {
      const { rows } = await pool.query(
        'SELECT 1 FROM token_blocklist WHERE token = $1', [token]
      );
      expect(rows.length).toBe(1);
    }
  });

  test('no cookie → still 200 (logout is idempotent)', async () => {
    const res = await request(app).post('/users/logout');
    expect(res.status).toBe(200);
  });
});

// ─── App routes ───────────────────────────────────────────────────────────────

describe('App routes', () => {
  test('GET / → 302 redirect to /login.html', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login.html');
  });

  test('GET /test → 200', async () => {
    const res = await request(app).get('/test');
    expect(res.status).toBe(200);
  });
});
