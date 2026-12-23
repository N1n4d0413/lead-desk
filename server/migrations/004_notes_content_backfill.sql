-- Backfill content for notes created before the content column existed.
UPDATE notes
SET content = body
WHERE content IS NULL;