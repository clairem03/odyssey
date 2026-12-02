const request = require('supertest');
const app     = require('../../app');
const { clearTables, seedUser, seedOrg, seedProgram, makeToken } = require('../setup/testDb');

beforeEach(clearTables);

// helpers
async function makeOrgUser() {
  const user = await seedUser({ role: 'organization' });
  const org  = await seedOrg(user.user_id);
  const token = makeToken(user, org.organization_id);
  return { user, org, token };
}

// ─── GET /programs ───────────────────────────────────────────────────────────

describe('GET /programs', () => {
  test('no auth required → 200, array', async () => {
    const res = await request(app).get('/programs');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('returns seeded programs', async () => {
    const { org } = await makeOrgUser();
    await seedProgram(org.organization_id, { program_name: 'Hike Test' });

    const res = await request(app).get('/programs');
    expect(res.status).toBe(200);
    expect(res.body.some(p => p.program_name === 'Hike Test')).toBe(true);
  });
});

// ─── GET /programs/:id ───────────────────────────────────────────────────────

describe('GET /programs/:id', () => {
  test('existing program → 200 with program data', async () => {
    const { org } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app).get(`/programs/${prog.program_id}`);
    expect(res.status).toBe(200);
    expect(res.body.program_id).toBe(prog.program_id);
  });

  test('nonexistent id → 200 with empty object (controller returns {})', async () => {
    const res = await request(app).get('/programs/999999');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
  });
});

// ─── POST /programs ──────────────────────────────────────────────────────────

describe('POST /programs', () => {
  test('org token with linked org → 200 with new program', async () => {
    const { token } = await makeOrgUser();

    const res = await request(app)
      .post('/programs')
      .set('Cookie', `token=${token}`)
      .send({
        program_name:     'New Trip',
        description:      'A test trip',
        max_participants: 10,
        start_date:       '2027-07-01',
        end_date:         '2027-07-05',
        cost:             100,
        category:         'Kayaking',
      });

    expect(res.status).toBe(200);
    expect(res.body.program_name).toBe('New Trip');
  });

  test('participant token → 403 (blocked by org middleware)', async () => {
    const user  = await seedUser({ role: 'participant' });
    const token = makeToken(user);

    const res = await request(app)
      .post('/programs')
      .set('Cookie', `token=${token}`)
      .send({ program_name: 'Sneaky Trip', max_participants: 5 });

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app)
      .post('/programs')
      .send({ program_name: 'Ghost Trip', max_participants: 5 });

    expect(res.status).toBe(401);
  });
});

// ─── PUT /programs/:id ───────────────────────────────────────────────────────

describe('PUT /programs/:id', () => {
  test('org owner updates program → 200', async () => {
    const { user, org, token } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id, { max_participants: 5 });

    const res = await request(app)
      .put(`/programs/${prog.program_id}`)
      .set('Cookie', `token=${token}`)
      .send({
        program_name:     'Updated Trip',
        description:      prog.description,
        max_participants: 20,
        start_date:       prog.start_date,
        end_date:         prog.end_date,
        category:         prog.category,
        status:           prog.status,
      });

    expect(res.status).toBe(200);
    expect(res.body.max_participants).toBe(20);
  });

  test('non-owner org → 403', async () => {
    const { org } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const { token: otherToken } = await makeOrgUser();

    const res = await request(app)
      .put(`/programs/${prog.program_id}`)
      .set('Cookie', `token=${otherToken}`)
      .send({ program_name: 'Hijacked', max_participants: 1 });

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const { org } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app)
      .put(`/programs/${prog.program_id}`)
      .send({ program_name: 'Ghost Edit' });

    expect(res.status).toBe(401);
  });
});

// ─── DELETE /programs/:id ────────────────────────────────────────────────────

describe('DELETE /programs/:id', () => {
  test('owner org deletes program → 200', async () => {
    const { org, token } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app)
      .delete(`/programs/${prog.program_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
  });

  test('non-owner org → 403', async () => {
    const { org } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const { token: otherToken } = await makeOrgUser();

    const res = await request(app)
      .delete(`/programs/${prog.program_id}`)
      .set('Cookie', `token=${otherToken}`);

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const { org } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app).delete(`/programs/${prog.program_id}`);
    expect(res.status).toBe(401);
  });
});
