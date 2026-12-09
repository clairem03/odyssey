const request = require('supertest');
const app     = require('../../app');
const { clearTables, seedUser, seedOrg, makeToken } = require('../setup/testDb');

beforeEach(clearTables);

// helpers
async function makeAdminToken() {
  const user  = await seedUser({ role: 'admin' });
  return { user, token: makeToken(user) };
}

async function makeOrgToken() {
  const user  = await seedUser({ role: 'organization' });
  const org   = await seedOrg(user.user_id);
  return { user, org, token: makeToken(user, org.organization_id) };
}

// ─── GET /organizations ──────────────────────────────────────────────────────

describe('GET /organizations', () => {
  test('admin token → 200, array', async () => {
    const { token } = await makeAdminToken();
    const res = await request(app)
      .get('/organizations')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('participant token → 403', async () => {
    const user  = await seedUser({ role: 'participant' });
    const token = makeToken(user);

    const res = await request(app)
      .get('/organizations')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/organizations');
    expect(res.status).toBe(401);
  });
});

// ─── POST /organizations ─────────────────────────────────────────────────────

describe('POST /organizations', () => {
  test('admin token → 201 with new org', async () => {
    const { token } = await makeAdminToken();
    const orgUser   = await seedUser({ role: 'organization' });

    const res = await request(app)
      .post('/organizations')
      .set('Cookie', `token=${token}`)
      .send({
        contact_email:     orgUser.email,
        name:              'Test Club',
        organization_type: 'club',
        email:             'club@test.com',
        is_verified:       true,
        is_active:         true,
      });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Test Club');
  });

  test('missing name → 400', async () => {
    const { token } = await makeAdminToken();
    const orgUser   = await seedUser();

    const res = await request(app)
      .post('/organizations')
      .set('Cookie', `token=${token}`)
      .send({ contact_email: orgUser.email });

    expect(res.status).toBe(400);
  });

  test('non-admin token → 403', async () => {
    const user  = await seedUser({ role: 'participant' });
    const token = makeToken(user);

    const res = await request(app)
      .post('/organizations')
      .set('Cookie', `token=${token}`)
      .send({ name: 'Sneaky Org' });

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app)
      .post('/organizations')
      .send({ name: 'Ghost Org' });

    expect(res.status).toBe(401);
  });
});

// ─── GET /organizations/me ───────────────────────────────────────────────────

describe('GET /organizations/me', () => {
  test('org user with linked org → 200', async () => {
    const { token } = await makeOrgToken();

    const res = await request(app)
      .get('/organizations/me')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('organization_id');
  });

  test('org user with no org → 404', async () => {
    const user  = await seedUser({ role: 'organization' });
    const token = makeToken(user);

    const res = await request(app)
      .get('/organizations/me')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(404);
  });

  test('participant token → 403', async () => {
    const user  = await seedUser({ role: 'participant' });
    const token = makeToken(user);

    const res = await request(app)
      .get('/organizations/me')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(403);
  });
});

// ─── GET /organizations/:id ──────────────────────────────────────────────────

describe('GET /organizations/:id', () => {
  test('admin can get any org → 200', async () => {
    const { token }  = await makeAdminToken();
    const { org }    = await makeOrgToken();

    const res = await request(app)
      .get(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.organization_id).toBe(org.organization_id);
  });

  test('org user can get own org → 200', async () => {
    const { org, token } = await makeOrgToken();

    const res = await request(app)
      .get(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
  });

  test("org user cannot get another org → 403", async () => {
    const { org }         = await makeOrgToken();
    const { token: t2 }   = await makeOrgToken();

    const res = await request(app)
      .get(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${t2}`);

    expect(res.status).toBe(403);
  });
});

// ─── PUT /organizations/:id ──────────────────────────────────────────────────

describe('PUT /organizations/:id', () => {
  test('org updates own org → 200', async () => {
    const { org, token } = await makeOrgToken();

    const res = await request(app)
      .put(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${token}`)
      .send({ name: 'Renamed Org', is_active: true });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Renamed Org');
  });

  test("org updates another org → 403", async () => {
    const { org }          = await makeOrgToken();
    const { token: t2 }    = await makeOrgToken();

    const res = await request(app)
      .put(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${t2}`)
      .send({ name: 'Hijacked Org' });

    expect(res.status).toBe(403);
  });

  test('admin updates org via contact_email → 200', async () => {
    const { token }  = await makeAdminToken();
    const { org, user } = await makeOrgToken();

    const res = await request(app)
      .put(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${token}`)
      .send({
        contact_email:     user.email,
        name:              'Admin Renamed',
        organization_type: 'nonprofit',
        is_verified:       true,
        is_active:         true,
      });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Admin Renamed');
    expect(res.body.is_verified).toBe(true);
  });

  test('unauthenticated → 401', async () => {
    const { org } = await makeOrgToken();

    const res = await request(app)
      .put(`/organizations/${org.organization_id}`)
      .send({ name: 'Ghost Update' });

    expect(res.status).toBe(401);
  });
});

// ─── DELETE /organizations/:id ───────────────────────────────────────────────

describe('DELETE /organizations/:id', () => {
  test('admin deletes org → 200', async () => {
    const { token }  = await makeAdminToken();
    const { org }    = await makeOrgToken();

    const res = await request(app)
      .delete(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
  });

  test('nonexistent id → 404', async () => {
    const { token } = await makeAdminToken();

    const res = await request(app)
      .delete('/organizations/999999')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(404);
  });

  test('participant tries to delete org → 403', async () => {
    const { org }   = await makeOrgToken();
    const participant = await seedUser({ role: 'participant' });
    const token     = makeToken(participant);

    const res = await request(app)
      .delete(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(403);
  });

  test('org user deletes another org → 403', async () => {
    const { org }        = await makeOrgToken();
    const { token: t2 }  = await makeOrgToken();

    const res = await request(app)
      .delete(`/organizations/${org.organization_id}`)
      .set('Cookie', `token=${t2}`);

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const { org } = await makeOrgToken();

    const res = await request(app).delete(`/organizations/${org.organization_id}`);
    expect(res.status).toBe(401);
  });
});
