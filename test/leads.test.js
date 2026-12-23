import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('health check responds', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
  await t.close();
});

test('enquiry form creates a lead and sends a thank-you email', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/leads', {
    method: 'POST',
    body: { name: 'Test Person', email: 'test@mail.example', message: 'Hello' },
  });
  assert.equal(res.status, 201);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);
  await t.close();
});

test('enquiry form rejects a missing email', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/leads', { method: 'POST', body: { name: 'A', message: 'Hi' } });
  assert.equal(res.status, 400);
  await t.close();
});

test('admin can list leads', async () => {
  const t = await startTestServer();
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  await t.request('/api/leads', { method: 'POST', body: { name: 'A', email: 'a@mail.example', message: 'Hi' } });
  const res = await t.request('/api/leads', { userId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  await t.close();
});

function addTestLead(db, { id, name, team, ownerId = null }) {
  db.prepare(`
    INSERT INTO leads
      (id, name, email, message, team, owner_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    id,
    name,
    `${id}@test.example`,
    'Test enquiry',
    team,
    ownerId
  );
}

async function createAccessFixture() {
  const t = await startTestServer();

  try {
    // Create users
    addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
    addUser(t.db, { id: 2, role: 'manager', team: 'sales' });
    addUser(t.db, { id: 3, role: 'manager', team: 'accounts' });
    addUser(t.db, { id: 4, role: 'member', team: 'sales' });
    addUser(t.db, { id: 5, role: 'member', team: 'sales' });
    addUser(t.db, { id: 6, role: 'member', team: 'accounts' });

    // Create test leads
    addTestLead(t.db, {
      id: 101,
      name: 'Sales Lead 1',
      team: 'sales',
      ownerId: 4
    });

    addTestLead(t.db, {
      id: 102,
      name: 'Sales Lead 2',
      team: 'sales',
      ownerId: 5
    });

    addTestLead(t.db, {
      id: 103,
      name: 'Unassigned Sales Lead',
      team: 'sales'
    });

    addTestLead(t.db, {
      id: 104,
      name: 'Accounts Lead 1',
      team: 'accounts',
      ownerId: 6
    });

    addTestLead(t.db, {
      id: 105,
      name: 'Unassigned Accounts Lead',
      team: 'accounts'
    });

    return t;

  } catch (error) {
    await t.close();
    throw error;
  }
}


// TEST 1: Lead listing permissions

test('users can only list leads within their authorized scope', async () => {
  const t = await createAccessFixture();

  try {
    const cases = [
      {
        userId: 1,
        expected: [101, 102, 103, 104, 105]
      },
      {
        userId: 2,
        expected: [101, 102, 103]
      },
      {
        userId: 3,
        expected: [104, 105]
      },
      {
        userId: 4,
        expected: [101, 103]
      },
      {
        userId: 6,
        expected: [104, 105]
      }
    ];

    for (const { userId, expected } of cases) {
      const res = await t.request('/api/leads', { userId });

      assert.equal(res.status, 200);

      assert.deepEqual(
        res.body.map(lead => lead.id).sort((a, b) => a - b),
        expected,
        `Incorrect lead visibility for user ${userId}`
      );
    }

  } finally {
    await t.close();
  }
});


// TEST 2: Direct lead access permissions

test('users cannot access leads outside their scope by ID', async () => {
  const t = await createAccessFixture();

  try {
    // Sales manager attempting to access Accounts lead
    const crossTeam = await t.request('/api/leads/104', {
      userId: 2
    });

    // Sales member attempting to access another member's lead
    const anotherMembersLead = await t.request('/api/leads/102', {
      userId: 4
    });

    // Sales member accessing their own lead
    const ownLead = await t.request('/api/leads/101', {
      userId: 4
    });

    assert.equal(crossTeam.status, 404);
    assert.equal(anotherMembersLead.status, 404);
    assert.equal(ownLead.status, 200);

  } finally {
    await t.close();
  }
});


// TEST 3: Note creation permissions

test('users cannot add notes to leads outside their scope', async () => {
  const t = await createAccessFixture();

  try {
    // Sales manager attempting to add a note to an Accounts lead
    const res = await t.request('/api/leads/104/notes', {
      method: 'POST',
      userId: 2,
      body: {
        text: 'Unauthorized note'
      }
    });

    assert.equal(res.status, 404);

    // Verify that no unauthorized note was inserted
    const notes = t.db.prepare(
      'SELECT COUNT(*) AS count FROM notes WHERE lead_id = 104'
    ).get();

    assert.equal(notes.count, 0);

  } finally {
    await t.close();
  }
});


test('stats counts persisted leads created today in IST', async () => {
  const fixedNow = new Date('2026-12-23T10:00:00.000Z');

  const t = await startTestServer({
    clock: () => new Date(fixedNow)
  });

  try {
    const insertLead = t.db.prepare(`
      INSERT INTO leads
        (name, email, message, team, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    // Two leads received today in IST.
    insertLead.run(
      'Today Lead 1',
      'today1@test.example',
      'Enquiry 1',
      'sales',
      '2026-12-23T04:30:00.000Z'
    );

    insertLead.run(
      'Today Lead 2',
      'today2@test.example',
      'Enquiry 2',
      'accounts',
      '2026-12-23T12:00:00.000Z'
    );

    // One lead from yesterday in IST.
    insertLead.run(
      'Yesterday Lead',
      'yesterday@test.example',
      'Old enquiry',
      'sales',
      '2026-12-22T18:29:59.999Z'
    );

    // One lead from tomorrow in IST.
    insertLead.run(
      'Tomorrow Lead',
      'tomorrow@test.example',
      'Future enquiry',
      'accounts',
      '2026-12-23T18:30:00.000Z'
    );

    const res = await t.request('/api/stats');

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      leadsToday: 2
    });

  } finally {
    await t.close();
  }
});

test('stats returns zero when no leads exist today', async () => {
  const t = await startTestServer({
    clock: () => new Date('2026-12-23T10:00:00.000Z')
  });

  try {
    const res = await t.request('/api/stats');

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      leadsToday: 0
    });
  } finally {
    await t.close();
  }
});

test('lead listing returns correct owner names and note counts', async () => {
  const t = await createAccessFixture();

  try {
    const insertNote = t.db.prepare(`
      INSERT INTO notes (lead_id, author_id, body, content)
      VALUES (?, ?, ?, ?)
    `);

    insertNote.run(101, 4, 'First note', 'First note');
    insertNote.run(101, 4, 'Second note', 'Second note');

    const res = await t.request('/api/leads', {
      userId: 1
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 5);

    const ownedLead = res.body.find(lead => lead.id === 101);

    assert.equal(ownedLead.owner_name, 'User 4');
    assert.equal(ownedLead.notes_count, 2);

    const unassignedLead = res.body.find(lead => lead.id === 103);

    assert.equal(unassignedLead.owner_name, null);
    assert.equal(unassignedLead.notes_count, 0);

  } finally {
    await t.close();
  }
});


test('duplicate submission IDs create only one lead and one email', async () => {
  const t = await startTestServer();

  try {
    const payload = {
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      message: 'Interested in a website',
      team: 'sales',
      submission_id: 'submission-123'
    };

    const [first, second] = await Promise.all([
      t.request('/api/leads', {
        method: 'POST',
        body: payload
      }),
      t.request('/api/leads', {
        method: 'POST',
        body: payload
      })
    ]);

    assert.deepEqual(
      [first.status, second.status].sort(),
      [200, 201]
    );

    assert.equal(first.body.id, second.body.id);

    const leadCount = t.db.prepare(
      'SELECT COUNT(*) AS count FROM leads'
    ).get().count;

    const emailCount = t.db.prepare(
      'SELECT COUNT(*) AS count FROM outbox'
    ).get().count;

    assert.equal(leadCount, 1);
    assert.equal(emailCount, 1);

  } finally {
    await t.close();
  }
});

test('different submission IDs create separate leads', async () => {
  const t = await startTestServer();

  try {
    const basePayload = {
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      message: 'Interested in a website',
      team: 'sales'
    };

    const first = await t.request('/api/leads', {
      method: 'POST',
      body: {
        ...basePayload,
        submission_id: 'submission-A'
      }
    });

    const second = await t.request('/api/leads', {
      method: 'POST',
      body: {
        ...basePayload,
        submission_id: 'submission-B'
      }
    });

    assert.equal(first.status, 201);
    assert.equal(second.status, 201);

    assert.notEqual(first.body.id, second.body.id);

    assert.equal(
      t.db.prepare('SELECT COUNT(*) AS count FROM leads').get().count,
      2
    );

    assert.equal(
      t.db.prepare('SELECT COUNT(*) AS count FROM outbox').get().count,
      2
    );

  } finally {
    await t.close();
  }
});