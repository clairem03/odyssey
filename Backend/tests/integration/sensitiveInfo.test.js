const request = require('supertest');
const app     = require('../../app');
const { clearTables, seedUser, makeToken } = require('../setup/testDb');

beforeEach(clearTables);

const payload = {
  dietary_restrictions:    'None',
  medical_info:            'Asthma',
  emergency_contact_name:  'Jane Doe',
  emergency_contact_phone: '555-1234',
};

// ─── GET /users/:id/sensitive ────────────────────────────────────────────────

describe('GET /users/:id/sensitive', () => {
  test('own record, no data yet → 200, empty object', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get(`/users/${user.user_id}/sensitive`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
  });

  test('own record after upsert → 200 with data', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    // create the record first
    await request(app)
      .put(`/users/${user.user_id}/sensitive`)
      .set('Cookie', `token=${token}`)
      .send(payload);

    const res = await request(app)
      .get(`/users/${user.user_id}/sensitive`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.emergency_contact_name).toBe('Jane Doe');
    expect(res.body.medical_info).toBe('Asthma');
  });

  test("another user's record (non-admin) → 403", async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const token    = makeToken(intruder);

    const res = await request(app)
      .get(`/users/${owner.user_id}/sensitive`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(403);
  });

  test("admin can read any user's record → 200", async () => {
    const owner = await seedUser();
    const admin = await seedUser({ role: 'admin' });
    const token = makeToken(admin);

    // create the record as the owner first
    await request(app)
      .put(`/users/${owner.user_id}/sensitive`)
      .set('Cookie', `token=${makeToken(owner)}`)
      .send(payload);

    const res = await request(app)
      .get(`/users/${owner.user_id}/sensitive`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user_id).toBe(owner.user_id);
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();
    const res  = await request(app).get(`/users/${user.user_id}/sensitive`);
    expect(res.status).toBe(401);
  });
});

// ─── PUT /users/:id/sensitive ────────────────────────────────────────────────

describe('PUT /users/:id/sensitive', () => {
  test('own record, insert → 200 with returned data', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .put(`/users/${user.user_id}/sensitive`)
      .set('Cookie', `token=${token}`)
      .send(payload);

    expect(res.status).toBe(200);
    expect(res.body.emergency_contact_name).toBe('Jane Doe');
    expect(res.body.dietary_restrictions).toBe('None');
  });

  test('own record, update (upsert) → 200 with updated data', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    await request(app)
      .put(`/users/${user.user_id}/sensitive`)
      .set('Cookie', `token=${token}`)
      .send(payload);

    const res = await request(app)
      .put(`/users/${user.user_id}/sensitive`)
      .set('Cookie', `token=${token}`)
      .send({ ...payload, emergency_contact_name: 'Updated Contact' });

    expect(res.status).toBe(200);
    expect(res.body.emergency_contact_name).toBe('Updated Contact');
  });

  test("updating another user's record → 403", async () => {
    const owner    = await seedUser();
    const intruder = await seedUser();
    const token    = makeToken(intruder);

    const res = await request(app)
      .put(`/users/${owner.user_id}/sensitive`)
      .set('Cookie', `token=${token}`)
      .send(payload);

    expect(res.status).toBe(403);
  });

  test("admin can update any user's record → 200", async () => {
    const owner = await seedUser();
    const admin = await seedUser({ role: 'admin' });
    const token = makeToken(admin);

    const res = await request(app)
      .put(`/users/${owner.user_id}/sensitive`)
      .set('Cookie', `token=${token}`)
      .send(payload);

    expect(res.status).toBe(200);
    expect(res.body.user_id).toBe(owner.user_id);
  });

  test('unauthenticated → 401', async () => {
    const user = await seedUser();
    const res  = await request(app)
      .put(`/users/${user.user_id}/sensitive`)
      .send(payload);

    expect(res.status).toBe(401);
  });
});
