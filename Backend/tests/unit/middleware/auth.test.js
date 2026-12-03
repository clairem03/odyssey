const request    = require('supertest');
const express    = require('express');
const cookieParser = require('cookie-parser');
const jwt        = require('jsonwebtoken');
const authMiddleware = require('../../../middleware/auth');
const { pool, clearTables, seedUser, makeToken } = require('../../setup/testDb');

// Minimal Express app that exposes one protected route.
// Using a dedicated app here rather than the full app so this test
// stays focused on the middleware in isolation.
const testApp = express();
testApp.use(cookieParser());
testApp.use(express.json());
testApp.get('/protected', authMiddleware, (req, res) => res.json({ user: req.user }));

beforeEach(clearTables);

describe('auth middleware', () => {
  test('no token → 401', async () => {
    const res = await request(testApp).get('/protected');
    expect(res.status).toBe(401);
  });

  test('valid token in cookie → 200, req.user populated', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(testApp)
      .get('/protected')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.user_id);
    expect(res.body.user.role).toBe('participant');
  });

  test('valid token in Authorization header → 200', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  test('expired token → 401', async () => {
    const user  = await seedUser();
    const token = jwt.sign(
      { id: user.user_id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: -1 }
    );

    const res = await request(testApp)
      .get('/protected')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(401);
  });

  test('malformed token → 401', async () => {
    const res = await request(testApp)
      .get('/protected')
      .set('Cookie', 'token=this-is-not-a-jwt');

    expect(res.status).toBe(401);
  });

  test('blocklisted token → 401 with revoked message', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    await pool.query(
      `INSERT INTO token_blocklist (token, expires_at)
       VALUES ($1, NOW() + interval '1 day')`,
      [token]
    );

    const res = await request(testApp)
      .get('/protected')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Token revoked');
  });
});
