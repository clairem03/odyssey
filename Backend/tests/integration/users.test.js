const request = require('supertest');
const app     = require('../../app');
const { clearTables, seedUser, makeToken } = require('../setup/testDb');

beforeEach(clearTables);

// ─── GET /users/:id ──────────────────────────────────────────────────────────

describe('GET /users/:id', () => {
  test('authenticated, own profile → 200 with user fields', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get(`/users/${user.user_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user_id).toBe(user.user_id);
    expect(res.body.email).toBe(user.email);
    expect(res.body).not.toHaveProperty('password_hash');
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();
    const res  = await request(app).get(`/users/${user.user_id}`);
    expect(res.status).toBe(401);
  });
});

// ─── GET /users/me ───────────────────────────────────────────────────────────

describe('GET /users/me', () => {
  test('authenticated → 200 with user data', async () => {
    const user  = await seedUser({ first_name: 'Alice', last_name: 'Smith' });
    const token = makeToken(user);

    const res = await request(app)
      .get('/users/me')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.first_name).toBe('Alice');
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/users/me');
    expect(res.status).toBe(401);
  });
});

// ─── PUT /users/:id ──────────────────────────────────────────────────────────

describe('PUT /users/:id', () => {
  test('own account update → 200, fields updated', async () => {
    const user  = await seedUser({ first_name: 'Old', last_name: 'Name', email: 'old@test.com' });
    const token = makeToken(user);

    const res = await request(app)
      .put(`/users/${user.user_id}`)
      .set('Cookie', `token=${token}`)
      .send({ first_name: 'New', last_name: 'Name', email: 'new@test.com' });

    expect(res.status).toBe(200);
    expect(res.body.first_name).toBe('New');
    expect(res.body.email).toBe('new@test.com');
  });

  test('updating a different user → 403', async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const token    = makeToken(intruder);

    const res = await request(app)
      .put(`/users/${owner.user_id}`)
      .set('Cookie', `token=${token}`)
      .send({ first_name: 'Hacked', last_name: 'You', email: 'hacked@test.com' });

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();
    const res  = await request(app)
      .put(`/users/${user.user_id}`)
      .send({ first_name: 'X', last_name: 'Y', email: 'xy@test.com' });

    expect(res.status).toBe(401);
  });
});

// ─── DELETE /users/:id ───────────────────────────────────────────────────────

describe('DELETE /users/:id', () => {
  test('self-delete → 200', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .delete(`/users/${user.user_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
  });

  test('deleting another user → 403', async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const token    = makeToken(intruder);

    const res = await request(app)
      .delete(`/users/${owner.user_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();
    const res  = await request(app).delete(`/users/${user.user_id}`);
    expect(res.status).toBe(401);
  });
});
