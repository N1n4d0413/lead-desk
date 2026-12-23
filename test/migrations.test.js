import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdtempSync,
  rmSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { openDb, migrate } from '../server/db.js';

const migrationsSource = join(
  dirname(fileURLToPath(import.meta.url)),
  '../server/migrations'
);

test('migration 004 restores existing note content', () => {
  const tempDir = mkdtempSync(
    join(tmpdir(), 'lead-desk-migrations-')
  );

  const db = openDb(':memory:');

  try {
    // Apply original migrations 001 and 002.
    for (const file of ['001_init.sql', '002_notes.sql']) {
      copyFileSync(
        join(migrationsSource, file),
        join(tempDir, file)
      );
    }

    migrate(db, tempDir);

    // Create test user and lead.
    db.prepare(`
      INSERT INTO users (id, name, email, role, team)
      VALUES (1, 'Test User', 'test@example.com', 'admin', 'sales')
    `).run();

    db.prepare(`
      INSERT INTO leads (id, name, email, message, team)
      VALUES (1, 'Test Lead', 'lead@example.com', 'Test enquiry', 'sales')
    `).run();

    // Create a legacy note using the original schema.
    db.prepare(`
      INSERT INTO notes (id, lead_id, author_id, body)
      VALUES (1, 1, 1, 'Original note content')
    `).run();

    // Apply migration 003.
    copyFileSync(
      join(migrationsSource, '003_notes_content.sql'),
      join(tempDir, '003_notes_content.sql')
    );

    migrate(db, tempDir);

    const beforeFix = db.prepare(
      'SELECT content FROM notes WHERE id = 1'
    ).get();

    assert.equal(beforeFix.content, null);

    // Verify that existing non-null content is preserved.
    db.prepare(`
      INSERT INTO notes (id, lead_id, author_id, body, content)
      VALUES (2, 1, 1, 'Original body', 'Existing formatted content')
    `).run();

    // Apply the new corrective migration.
    copyFileSync(
      join(migrationsSource, '004_notes_content_backfill.sql'),
      join(tempDir, '004_notes_content_backfill.sql')
    );

    const applied = migrate(db, tempDir);

    assert.deepEqual(applied, ['004_notes_content_backfill.sql']);

    const restored = db.prepare(
      'SELECT body, content FROM notes WHERE id = 1'
    ).get();

    assert.equal(restored.content, 'Original note content');

    const preserved = db.prepare(
      'SELECT content FROM notes WHERE id = 2'
    ).get();

    assert.equal(preserved.content, 'Existing formatted content');

    // Verify migrations are not applied twice.
    assert.deepEqual(migrate(db, tempDir), []);

  } finally {
    db.close();

    rmSync(tempDir, {
      recursive: true,
      force: true
    });
  }
});