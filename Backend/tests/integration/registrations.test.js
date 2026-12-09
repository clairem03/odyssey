const request = require('supertest');
const app     = require('../../app');
const { pool, clearTables, seedUser, seedOrg, seedProgram, seedRegistration, makeToken } = require('../setup/testDb');

beforeEach(clearTables);

// ─── GET /registrations ──────────────────────────────────────────────────────

describe('GET /registrations', () => {
  test('authenticated → 200, returns all registrations', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id);
    const token = makeToken(user);
    await seedRegistration(user.user_id, prog.program_id);

    const res = await request(app).get('/registrations').set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  test('?user_id= filter → returns only that user\'s registrations', async () => {
    const u1    = await seedUser();
    const u2    = await seedUser();
    const org   = await seedOrg(u1.user_id);
    const p1    = await seedProgram(org.organization_id);
    const p2    = await seedProgram(org.organization_id);
    const token = makeToken(u1);
    await seedRegistration(u1.user_id, p1.program_id);
    await seedRegistration(u2.user_id, p2.program_id);

    const res = await request(app)
      .get(`/registrations?user_id=${u1.user_id}`)
      .set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body.every(r => String(r.user_id) === String(u1.user_id))).toBe(true);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/registrations');
    expect(res.status).toBe(401);
  });
});

// ─── POST /registrations ─────────────────────────────────────────────────────

describe('POST /registrations', () => {
  test('valid registration → 201, registration row returned', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id, { max_participants: 5 });
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations')
      .set('Cookie', `token=${token}`)
      .send({ program_id: prog.program_id, waiver: true });

    expect(res.status).toBe(201);
    expect(res.body.program_id).toBe(prog.program_id);
    expect(res.body.user_id).toBe(user.user_id);
  });

  test('missing program_id → 400', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations')
      .set('Cookie', `token=${token}`)
      .send({ waiver: true });

    expect(res.status).toBe(400);
  });

  test('waiver not accepted → 400', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id);
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations')
      .set('Cookie', `token=${token}`)
      .send({ program_id: prog.program_id, waiver: false });

    expect(res.status).toBe(400);
  });

  test('full program → 409', async () => {
    const orgUser  = await seedUser();
    const org      = await seedOrg(orgUser.user_id);
    const prog     = await seedProgram(org.organization_id, { max_participants: 1 });

    // Fill the one slot
    const occupant = await seedUser();
    await seedRegistration(occupant.user_id, prog.program_id);

    const lateUser  = await seedUser();
    const lateToken = makeToken(lateUser);

    const res = await request(app)
      .post('/registrations')
      .set('Cookie', `token=${lateToken}`)
      .send({ program_id: prog.program_id, waiver: true });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/capacity/i);
  });

  test('duplicate registration → 409', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id, { max_participants: 10 });
    const token = makeToken(user);

    // First registration — should succeed
    await request(app)
      .post('/registrations')
      .set('Cookie', `token=${token}`)
      .send({ program_id: prog.program_id, waiver: true });

    // Second attempt — same user, same program
    const res = await request(app)
      .post('/registrations')
      .set('Cookie', `token=${token}`)
      .send({ program_id: prog.program_id, waiver: true });

    expect(res.status).toBe(409);
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();
    const org  = await seedOrg(user.user_id);
    const prog = await seedProgram(org.organization_id);

    const res = await request(app)
      .post('/registrations')
      .send({ program_id: prog.program_id, waiver: true });

    expect(res.status).toBe(401);
  });

  test('nonexistent program → 404', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations')
      .set('Cookie', `token=${token}`)
      .send({ program_id: 999999, waiver: true });

    expect(res.status).toBe(404);
  });
});

// ─── DELETE /registrations/:id ───────────────────────────────────────────────

describe('DELETE /registrations/:id', () => {
  test('own registration → 200, deleted', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id);
    const reg   = await seedRegistration(user.user_id, prog.program_id);
    const token = makeToken(user);

    const res = await request(app)
      .delete(`/registrations/${reg.registration_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);

    // Confirm it's gone
    const { rows } = await pool.query(
      'SELECT 1 FROM registrations WHERE registration_id = $1', [reg.registration_id]
    );
    expect(rows.length).toBe(0);
  });

  test("another user's registration → 403", async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const org      = await seedOrg(owner.user_id);
    const prog     = await seedProgram(org.organization_id);
    const reg      = await seedRegistration(owner.user_id, prog.program_id);
    const token    = makeToken(intruder);

    const res = await request(app)
      .delete(`/registrations/${reg.registration_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(403);
  });

  test('nonexistent registration → 404', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .delete('/registrations/999999')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(404);
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();
    const org  = await seedOrg(user.user_id);
    const prog = await seedProgram(org.organization_id);
    const reg  = await seedRegistration(user.user_id, prog.program_id);

    const res = await request(app).delete(`/registrations/${reg.registration_id}`);
    expect(res.status).toBe(401);
  });
});

// ─── PUT /registrations/:id ──────────────────────────────────────────────────

describe('PUT /registrations/:id', () => {
  test('owner updates own registration status → 200', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id);
    const reg   = await seedRegistration(user.user_id, prog.program_id);
    const token = makeToken(user);

    const res = await request(app)
      .put(`/registrations/${reg.registration_id}`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'cancelled' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
  });

  test("updating another user's registration → 403", async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const org      = await seedOrg(owner.user_id);
    const prog     = await seedProgram(org.organization_id);
    const reg      = await seedRegistration(owner.user_id, prog.program_id);
    const token    = makeToken(intruder);

    const res = await request(app)
      .put(`/registrations/${reg.registration_id}`)
      .set('Cookie', `token=${token}`)
      .send({ status: 'cancelled' });

    expect(res.status).toBe(403);
  });
});

// ─── GET /registrations/full ─────────────────────────────────────────────────

describe('GET /registrations/full', () => {
  test('admin → 200, returns joined user + program data', async () => {
    const user  = await seedUser();
    const admin = await seedUser({ role: 'admin' });
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id, { program_name: 'Full Test Trip' });
    const token = makeToken(admin);
    await seedRegistration(user.user_id, prog.program_id);

    const res = await request(app).get('/registrations/full').set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const row = res.body.find(r => r.user_id === user.user_id);
    expect(row).toBeDefined();
    expect(row).toHaveProperty('first_name');
    expect(row).toHaveProperty('program_name');
  });

  test('admin + ?user_id= filter → returns only that user\'s joined registrations', async () => {
    const u1    = await seedUser();
    const u2    = await seedUser();
    const admin = await seedUser({ role: 'admin' });
    const org   = await seedOrg(u1.user_id);
    const p1    = await seedProgram(org.organization_id);
    const p2    = await seedProgram(org.organization_id);
    const token = makeToken(admin);
    await seedRegistration(u1.user_id, p1.program_id);
    await seedRegistration(u2.user_id, p2.program_id);

    const res = await request(app)
      .get(`/registrations/full?user_id=${u1.user_id}`)
      .set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body.every(r => r.user_id === u1.user_id)).toBe(true);
    expect(res.body.some(r => r.user_id === u2.user_id)).toBe(false);
  });

  test('non-admin → 403', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app).get('/registrations/full').set('Cookie', `token=${token}`);
    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/registrations/full');
    expect(res.status).toBe(401);
  });
});

// ─── GET /registrations/:id ──────────────────────────────────────────────────

describe('GET /registrations/:id', () => {
  test('authenticated → 200 with row data', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id);
    const reg   = await seedRegistration(user.user_id, prog.program_id);
    const token = makeToken(user);

    const res = await request(app)
      .get(`/registrations/${reg.registration_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.registration_id).toBe(reg.registration_id);
  });

  test('nonexistent id → 200 with empty object (controller returns {})', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get('/registrations/999999')
      .set('Cookie', `token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/registrations/999999');
    expect(res.status).toBe(401);
  });
});

// ─── POST /registrations/pay ─────────────────────────────────────────────────

describe('POST /registrations/pay', () => {
  test('valid unpaid registration → 200, marked paid', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id);
    const reg   = await seedRegistration(user.user_id, prog.program_id, { paid: false });
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations/pay')
      .set('Cookie', `token=${token}`)
      .send({ registration_ids: [reg.registration_id] });

    expect(res.status).toBe(200);
    expect(res.body.paid).toContain(reg.registration_id);
  });

  test('already paid → 409', async () => {
    const user  = await seedUser();
    const org   = await seedOrg(user.user_id);
    const prog  = await seedProgram(org.organization_id);
    const reg   = await seedRegistration(user.user_id, prog.program_id, { paid: true });
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations/pay')
      .set('Cookie', `token=${token}`)
      .send({ registration_ids: [reg.registration_id] });

    expect(res.status).toBe(409);
  });

  test("paying another user's registration → 409 (ownership check)", async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const org      = await seedOrg(owner.user_id);
    const prog     = await seedProgram(org.organization_id);
    const reg      = await seedRegistration(owner.user_id, prog.program_id, { paid: false });
    const token    = makeToken(intruder);

    const res = await request(app)
      .post('/registrations/pay')
      .set('Cookie', `token=${token}`)
      .send({ registration_ids: [reg.registration_id] });

    expect(res.status).toBe(409);
  });

  test('invalid body (non-array) → 400', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations/pay')
      .set('Cookie', `token=${token}`)
      .send({ registration_ids: 'not-an-array' });

    expect(res.status).toBe(400);
  });

  test('empty array → 400', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .post('/registrations/pay')
      .set('Cookie', `token=${token}`)
      .send({ registration_ids: [] });

    expect(res.status).toBe(400);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app)
      .post('/registrations/pay')
      .send({ registration_ids: [1] });

    expect(res.status).toBe(401);
  });
});
