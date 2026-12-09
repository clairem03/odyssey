const request = require('supertest');
const app     = require('../../app');
const { clearTables, seedUser, makeToken } = require('../setup/testDb');

beforeEach(clearTables);

// ─── GET /users/search ───────────────────────────────────────────────────────

describe('GET /users/search', () => {
  test('matching query → 200, returns matched users', async () => {
    await seedUser({ first_name: 'Searchable', last_name: 'Person', email: 'searchable@test.com' });
    const actor = await seedUser();
    const token = makeToken(actor);

    const res = await request(app)
      .get('/users/search?q=searchable')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.some(u => u.email === 'searchable@test.com')).toBe(true);
  });

  test('empty query → 200, empty array', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get('/users/search?q=')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/users/search?q=test');
    expect(res.status).toBe(401);
  });
});

// ─── GET /users ───────────────────────────────────────────────────────────────

describe('GET /users', () => {
  test('authenticated → 200, array of users', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get('/users')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  test('?role=participant filter → only participants returned', async () => {
    const participant = await seedUser({ role: 'participant' });
    const admin       = await seedUser({ role: 'admin' });
    const token       = makeToken(participant);

    const res = await request(app)
      .get('/users?role=participant')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.every(u => u.role === 'participant')).toBe(true);
    expect(res.body.some(u => u.user_id === admin.user_id)).toBe(false);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/users');
    expect(res.status).toBe(401);
  });
});

// ─── POST /users ──────────────────────────────────────────────────────────────

describe('POST /users', () => {
  test('valid payload → 201 with new user (no password_hash)', async () => {
    const actor = await seedUser();
    const token = makeToken(actor);

    const res = await request(app)
      .post('/users')
      .set('Cookie', `token=${token}`)
      .send({ first_name: 'New', last_name: 'Person', email: 'newperson@test.com', password: 'Password1!' });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('newperson@test.com');
    expect(res.body).not.toHaveProperty('password_hash');
  });

  test('missing required field → 400', async () => {
    const actor = await seedUser();
    const token = makeToken(actor);

    const res = await request(app)
      .post('/users')
      .set('Cookie', `token=${token}`)
      .send({ first_name: 'No', last_name: 'Email' });

    expect(res.status).toBe(400);
  });

  test('duplicate email → 409', async () => {
    const existing = await seedUser({ email: 'dupe@test.com' });
    const actor    = await seedUser();
    const token    = makeToken(actor);

    const res = await request(app)
      .post('/users')
      .set('Cookie', `token=${token}`)
      .send({ first_name: 'Dupe', last_name: 'User', email: existing.email, password: 'Password1!' });

    expect(res.status).toBe(409);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app)
      .post('/users')
      .send({ first_name: 'Ghost', last_name: 'User', email: 'ghost@test.com', password: 'Password1!' });

    expect(res.status).toBe(401);
  });

  test('invalid role → 400', async () => {
    const actor = await seedUser();
    const token = makeToken(actor);

    const res = await request(app)
      .post('/users')
      .set('Cookie', `token=${token}`)
      .send({ first_name: 'Bad', last_name: 'Role', email: 'badrole@test.com', password: 'Password1!', role: 'superuser' });

    expect(res.status).toBe(400);
  });

  test('non-admin creating org role → 403', async () => {
    const actor = await seedUser({ role: 'participant' });
    const token = makeToken(actor);

    const res = await request(app)
      .post('/users')
      .set('Cookie', `token=${token}`)
      .send({ first_name: 'Org', last_name: 'User', email: 'orguser@test.com', password: 'Password1!', role: 'organization' });

    expect(res.status).toBe(403);
  });
});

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

// ─── POST /users/:id/change-password ─────────────────────────────────────────

describe('POST /users/:id/change-password', () => {
  test('correct current password → 200, password updated', async () => {
    const user  = await seedUser({ password: 'OldPass123!' });
    const token = makeToken(user);

    const res = await request(app)
      .post(`/users/${user.user_id}/change-password`)
      .set('Cookie', `token=${token}`)
      .send({ current_password: 'OldPass123!', new_password: 'NewPass456!' });

    expect(res.status).toBe(200);
  });

  test('wrong current password → 400', async () => {
    const user  = await seedUser({ password: 'OldPass123!' });
    const token = makeToken(user);

    const res = await request(app)
      .post(`/users/${user.user_id}/change-password`)
      .set('Cookie', `token=${token}`)
      .send({ current_password: 'WrongPass!', new_password: 'NewPass456!' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/incorrect/i);
  });

  test('new password too short → 400', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .post(`/users/${user.user_id}/change-password`)
      .set('Cookie', `token=${token}`)
      .send({ current_password: user.password, new_password: 'short' });

    expect(res.status).toBe(400);
  });

  test('missing fields → 400', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .post(`/users/${user.user_id}/change-password`)
      .set('Cookie', `token=${token}`)
      .send({ current_password: user.password });

    expect(res.status).toBe(400);
  });

  test('changing another user\'s password → 403', async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const token    = makeToken(intruder);

    const res = await request(app)
      .post(`/users/${owner.user_id}/change-password`)
      .set('Cookie', `token=${token}`)
      .send({ current_password: 'OldPass123!', new_password: 'NewPass456!' });

    expect(res.status).toBe(403);
  });

  test('user deleted before request → 404', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    await request(app)
      .delete(`/users/${user.user_id}`)
      .set('Cookie', `token=${token}`);

    const res = await request(app)
      .post(`/users/${user.user_id}/change-password`)
      .set('Cookie', `token=${token}`)
      .send({ current_password: user.password, new_password: 'NewPass456!' });

    expect(res.status).toBe(404);
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();

    const res = await request(app)
      .post(`/users/${user.user_id}/change-password`)
      .send({ current_password: user.password, new_password: 'NewPass456!' });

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
