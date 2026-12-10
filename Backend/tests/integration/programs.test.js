const request = require('supertest');
const app     = require('../../app');
const { pool, clearTables, seedUser, seedOrg, seedProgram, seedRegistration, makeToken } = require('../setup/testDb');
const { sendEmail } = require('../../utils/mailer');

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

  test('org user with no linked org → 400', async () => {
    const user  = await seedUser({ role: 'organization' });
    const token = makeToken(user);

    const res = await request(app)
      .post('/programs')
      .set('Cookie', `token=${token}`)
      .send({
        program_name:     'Orphan Trip',
        max_participants: 5,
        start_date:       '2027-07-01',
        end_date:         '2027-07-05',
        category:         'Hiking',
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/no organization/i);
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

// ─── GET /programs/mine ──────────────────────────────────────────────────────

describe('GET /programs/mine', () => {
  test('org token → 200, only own programs', async () => {
    const { org, token } = await makeOrgUser();
    const { org: org2 }  = await makeOrgUser();
    await seedProgram(org.organization_id,  { program_name: 'Mine' });
    await seedProgram(org2.organization_id, { program_name: 'Not Mine' });

    const res = await request(app)
      .get('/programs/mine')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.every(p => p.organization_id === org.organization_id)).toBe(true);
    expect(res.body.some(p => p.program_name === 'Mine')).toBe(true);
    expect(res.body.some(p => p.program_name === 'Not Mine')).toBe(false);
  });

  test('participant token → 403', async () => {
    const user  = await seedUser({ role: 'participant' });
    const token = makeToken(user);

    const res = await request(app)
      .get('/programs/mine')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(403);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/programs/mine');
    expect(res.status).toBe(401);
  });
});

// ─── GET /programs/leading ───────────────────────────────────────────────────

describe('GET /programs/leading', () => {
  test('authenticated user with no leading programs → 200, empty array', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get('/programs/leading')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('user assigned as leader → 200, that program returned', async () => {
    const { org, token: orgToken } = await makeOrgUser();
    const leader = await seedUser();
    const prog   = await seedProgram(org.organization_id);

    // assign leader via the API
    await request(app)
      .post(`/programs/${prog.program_id}/leaders`)
      .set('Cookie', `token=${orgToken}`)
      .send({ user_id: leader.user_id });

    const res = await request(app)
      .get('/programs/leading')
      .set('Cookie', `token=${makeToken(leader)}`);

    expect(res.status).toBe(200);
    expect(res.body.some(p => p.program_id === prog.program_id)).toBe(true);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/programs/leading');
    expect(res.status).toBe(401);
  });
});

// ─── GET /programs/:id/leaders ───────────────────────────────────────────────

describe('GET /programs/:id/leaders', () => {
  test('authenticated → 200, array of leader user_ids', async () => {
    const { org, token } = await makeOrgUser();
    const prog   = await seedProgram(org.organization_id);
    const leader = await seedUser();

    await pool.query(
      'INSERT INTO program_leaders (program_id, user_id) VALUES ($1, $2)',
      [prog.program_id, leader.user_id]
    );

    const res = await request(app)
      .get(`/programs/${prog.program_id}/leaders`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.some(r => r.user_id === leader.user_id)).toBe(true);
  });

  test('unauthenticated → 401', async () => {
    const { org } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app).get(`/programs/${prog.program_id}/leaders`);
    expect(res.status).toBe(401);
  });
});

// ─── POST /programs/:id/leaders ──────────────────────────────────────────────

describe('POST /programs/:id/leaders', () => {
  test('org owner adds a leader → 201', async () => {
    const { org, token } = await makeOrgUser();
    const prog   = await seedProgram(org.organization_id);
    const leader = await seedUser();

    const res = await request(app)
      .post(`/programs/${prog.program_id}/leaders`)
      .set('Cookie', `token=${token}`)
      .send({ user_id: leader.user_id });

    expect(res.status).toBe(201);
  });

  test('duplicate leader → 409', async () => {
    const { org, token } = await makeOrgUser();
    const prog   = await seedProgram(org.organization_id);
    const leader = await seedUser();

    await request(app)
      .post(`/programs/${prog.program_id}/leaders`)
      .set('Cookie', `token=${token}`)
      .send({ user_id: leader.user_id });

    const res = await request(app)
      .post(`/programs/${prog.program_id}/leaders`)
      .set('Cookie', `token=${token}`)
      .send({ user_id: leader.user_id });

    expect(res.status).toBe(409);
  });

  test('non-owner org → 403', async () => {
    const { org }          = await makeOrgUser();
    const { token: t2 }    = await makeOrgUser();
    const prog   = await seedProgram(org.organization_id);
    const leader = await seedUser();

    const res = await request(app)
      .post(`/programs/${prog.program_id}/leaders`)
      .set('Cookie', `token=${t2}`)
      .send({ user_id: leader.user_id });

    expect(res.status).toBe(403);
  });

  test('missing user_id → 400', async () => {
    const { org, token } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/leaders`)
      .set('Cookie', `token=${token}`)
      .send({});

    expect(res.status).toBe(400);
  });
});

// ─── DELETE /programs/:id/leaders/:userId ────────────────────────────────────

describe('DELETE /programs/:id/leaders/:userId', () => {
  test('org owner removes a leader → 200', async () => {
    const { org, token } = await makeOrgUser();
    const prog   = await seedProgram(org.organization_id);
    const leader = await seedUser();

    await pool.query(
      'INSERT INTO program_leaders (program_id, user_id) VALUES ($1, $2)',
      [prog.program_id, leader.user_id]
    );

    const res = await request(app)
      .delete(`/programs/${prog.program_id}/leaders/${leader.user_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
  });

  test('leader not found → 404', async () => {
    const { org, token } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app)
      .delete(`/programs/${prog.program_id}/leaders/999999`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(404);
  });

  test('non-owner org → 403', async () => {
    const { org }       = await makeOrgUser();
    const { token: t2 } = await makeOrgUser();
    const prog   = await seedProgram(org.organization_id);
    const leader = await seedUser();

    await pool.query(
      'INSERT INTO program_leaders (program_id, user_id) VALUES ($1, $2)',
      [prog.program_id, leader.user_id]
    );

    const res = await request(app)
      .delete(`/programs/${prog.program_id}/leaders/${leader.user_id}`)
      .set('Cookie', `token=${t2}`);

    expect(res.status).toBe(403);
  });
});

// ─── POST /programs/:id/announce ─────────────────────────────────────────────

describe('POST /programs/:id/announce', () => {
  async function makeLeader(orgUser, prog) {
    const leader = await seedUser();
    await pool.query(
      'INSERT INTO program_leaders (program_id, user_id) VALUES ($1, $2)',
      [prog.program_id, leader.user_id]
    );
    return leader;
  }

  test('trip leader sends announcement → 200', async () => {
    const { org } = await makeOrgUser();
    const prog    = await seedProgram(org.organization_id);
    const leader  = await makeLeader(null, prog);
    const token   = makeToken(leader);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/announce`)
      .set('Cookie', `token=${token}`)
      .send({ subject: 'Test Subject', message: 'Test message body' });

    expect(res.status).toBe(200);
  });

  test('non-leader → 403', async () => {
    const { org } = await makeOrgUser();
    const prog    = await seedProgram(org.organization_id);
    const user    = await seedUser();
    const token   = makeToken(user);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/announce`)
      .set('Cookie', `token=${token}`)
      .send({ subject: 'Test Subject', message: 'Test message body' });

    expect(res.status).toBe(403);
  });

  test('missing subject → 400', async () => {
    const { org } = await makeOrgUser();
    const prog    = await seedProgram(org.organization_id);
    const leader  = await makeLeader(null, prog);
    const token   = makeToken(leader);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/announce`)
      .set('Cookie', `token=${token}`)
      .send({ message: 'No subject here' });

    expect(res.status).toBe(400);
  });

  test('unauthenticated → 401', async () => {
    const { org } = await makeOrgUser();
    const prog    = await seedProgram(org.organization_id);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/announce`)
      .send({ subject: 'Test', message: 'Test' });

    expect(res.status).toBe(401);
  });

  test('HTML in message is escaped in the sent email → no raw <script> tag', async () => {
    const { org } = await makeOrgUser();
    const prog        = await seedProgram(org.organization_id);
    const participant = await seedUser();
    await seedRegistration(participant.user_id, prog.program_id);

    const leader = await makeLeader(null, prog);

    sendEmail.mockClear();

    const res = await request(app)
      .post(`/programs/${prog.program_id}/announce`)
      .set('Cookie', `token=${makeToken(leader)}`)
      .send({ subject: 'XSS Test', message: '<script>alert(1)</script>' });

    expect(res.status).toBe(200);
    expect(sendEmail).toHaveBeenCalled();
    const html = sendEmail.mock.calls[0][0].html;
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });
});

// ─── GET /programs/announcements ─────────────────────────────────────────────

describe('GET /programs/announcements', () => {
  test('authenticated user → 200, array', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get('/programs/announcements')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/programs/announcements');
    expect(res.status).toBe(401);
  });
});

// ─── GET /programs/announcements/unread ──────────────────────────────────────

describe('GET /programs/announcements/unread', () => {
  async function seedAnnouncement(programId, senderId) {
    const { rows: [ann] } = await pool.query(
      `INSERT INTO announcements (program_id, sender_id, subject, message)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [programId, senderId, 'Test Subject', 'Test message body']
    );
    return ann;
  }

  test('registered participant sees announcement with is_read: false → 200', async () => {
    const { org, user: orgUser } = await makeOrgUser();
    const prog        = await seedProgram(org.organization_id);
    const participant = await seedUser();
    const token       = makeToken(participant);
    await seedRegistration(participant.user_id, prog.program_id);
    await seedAnnouncement(prog.program_id, orgUser.user_id);

    const res = await request(app)
      .get('/programs/announcements/unread')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0].is_read).toBe(false);
  });

  test('user with no registrations → 200, empty array', async () => {
    const user  = await seedUser();
    const token = makeToken(user);

    const res = await request(app)
      .get('/programs/announcements/unread')
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).get('/programs/announcements/unread');
    expect(res.status).toBe(401);
  });
});

// ─── POST /programs/announcements/:id/read ────────────────────────────────────

describe('POST /programs/announcements/:id/read', () => {
  async function seedAnnouncement(programId, senderId) {
    const { rows: [ann] } = await pool.query(
      `INSERT INTO announcements (program_id, sender_id, subject, message)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [programId, senderId, 'Test Subject', 'Test message body']
    );
    return ann;
  }

  test('registered participant marks announcement read → 200', async () => {
    const { org, user: orgUser } = await makeOrgUser();
    const prog        = await seedProgram(org.organization_id);
    const participant = await seedUser();
    const token       = makeToken(participant);
    await seedRegistration(participant.user_id, prog.program_id);
    const ann = await seedAnnouncement(prog.program_id, orgUser.user_id);

    const res = await request(app)
      .post(`/programs/announcements/${ann.announcement_id}/read`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);

    // confirm row exists in announcement_reads
    const { rows } = await pool.query(
      'SELECT 1 FROM announcement_reads WHERE announcement_id = $1 AND user_id = $2',
      [ann.announcement_id, participant.user_id]
    );
    expect(rows.length).toBe(1);
  });

  test('marking same announcement read twice is idempotent → 200', async () => {
    const { org, user: orgUser } = await makeOrgUser();
    const prog        = await seedProgram(org.organization_id);
    const participant = await seedUser();
    const token       = makeToken(participant);
    await seedRegistration(participant.user_id, prog.program_id);
    const ann = await seedAnnouncement(prog.program_id, orgUser.user_id);

    await request(app)
      .post(`/programs/announcements/${ann.announcement_id}/read`)
      .set('Cookie', `token=${token}`);

    const res = await request(app)
      .post(`/programs/announcements/${ann.announcement_id}/read`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
  });

  test('non-member marks read → 200 but no row inserted', async () => {
    const { org, user: orgUser } = await makeOrgUser();
    const prog      = await seedProgram(org.organization_id);
    const outsider  = await seedUser();
    const token     = makeToken(outsider);
    const ann       = await seedAnnouncement(prog.program_id, orgUser.user_id);

    const res = await request(app)
      .post(`/programs/announcements/${ann.announcement_id}/read`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);

    // no read row should be inserted since outsider is not a member
    const { rows } = await pool.query(
      'SELECT 1 FROM announcement_reads WHERE announcement_id = $1 AND user_id = $2',
      [ann.announcement_id, outsider.user_id]
    );
    expect(rows.length).toBe(0);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).post('/programs/announcements/1/read');
    expect(res.status).toBe(401);
  });
});

// ─── DELETE /programs/announcements/:id ──────────────────────────────────────

describe('DELETE /programs/announcements/:id', () => {
  async function seedAnnouncement(programId, senderId) {
    const { rows: [ann] } = await pool.query(
      `INSERT INTO announcements (program_id, sender_id, subject, message)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [programId, senderId, 'Test Subject', 'Test message body']
    );
    return ann;
  }

  test('org owner deletes own announcement → 200', async () => {
    const { org, user: orgUser, token } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);
    const ann  = await seedAnnouncement(prog.program_id, orgUser.user_id);

    const res = await request(app)
      .delete(`/programs/announcements/${ann.announcement_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/deleted/i);

    const { rows } = await pool.query(
      'SELECT 1 FROM announcements WHERE announcement_id = $1',
      [ann.announcement_id]
    );
    expect(rows.length).toBe(0);
  });

  test('trip leader deletes announcement → 200', async () => {
    const { org, user: orgUser } = await makeOrgUser();
    const prog   = await seedProgram(org.organization_id);
    const leader = await seedUser();
    await pool.query(
      'INSERT INTO program_leaders (program_id, user_id) VALUES ($1, $2)',
      [prog.program_id, leader.user_id]
    );
    const token = makeToken(leader);
    const ann   = await seedAnnouncement(prog.program_id, orgUser.user_id);

    const res = await request(app)
      .delete(`/programs/announcements/${ann.announcement_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(200);
  });

  test('unrelated user deletes announcement → 404', async () => {
    const { org, user: orgUser } = await makeOrgUser();
    const prog     = await seedProgram(org.organization_id);
    const outsider = await seedUser();
    const token    = makeToken(outsider);
    const ann      = await seedAnnouncement(prog.program_id, orgUser.user_id);

    const res = await request(app)
      .delete(`/programs/announcements/${ann.announcement_id}`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(404);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app).delete('/programs/announcements/1');
    expect(res.status).toBe(401);
  });
});

// ─── POST /programs/:id/image ─────────────────────────────────────────────────

describe('POST /programs/:id/image', () => {
  const fakeJpeg = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10]);

  test('org owner uploads image → 200 with image_url', async () => {
    const { org, token } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/image`)
      .set('Cookie', `token=${token}`)
      .attach('image', fakeJpeg, { filename: 'photo.jpg', contentType: 'image/jpeg' });

    expect(res.status).toBe(200);
    expect(res.body.image_url).toMatch(/\/uploads\/trips\//);
  });

  test('different org user cannot upload to another org\'s program → 403', async () => {
    const { org: orgA }         = await makeOrgUser();
    const { token: tokenB }     = await makeOrgUser();
    const prog = await seedProgram(orgA.organization_id);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/image`)
      .set('Cookie', `token=${tokenB}`)
      .attach('image', fakeJpeg, { filename: 'photo.jpg', contentType: 'image/jpeg' });

    expect(res.status).toBe(403);
  });

  test('no file attached → 400', async () => {
    const { org, token } = await makeOrgUser();
    const prog = await seedProgram(org.organization_id);

    const res = await request(app)
      .post(`/programs/${prog.program_id}/image`)
      .set('Cookie', `token=${token}`);

    expect(res.status).toBe(400);
  });

  test('unauthenticated → 401', async () => {
    const res = await request(app)
      .post('/programs/1/image')
      .attach('image', fakeJpeg, { filename: 'photo.jpg', contentType: 'image/jpeg' });

    expect(res.status).toBe(401);
  });
});
