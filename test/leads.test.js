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
