const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const SALES_HEAD = 'sales-head@leaddesk.example';

// The daily summary covers "yesterday" in India (IST).
// export function digestWindow(now = new Date()) {
//   const ymd = new Date(now.getTime() - 24 * 60 * 60 * 1000 + IST_OFFSET_MS).toISOString().slice(0, 10);
//   // The server runs in the Mumbai region, so local midnight is IST midnight.
//   const start = new Date(`${ymd}T00:00:00`);
//   const end = new Date(`${ymd}T23:59:59.999+05:30`);
//   return { ymd, start, end };
// }

export function digestWindow(now = new Date()) {
  // Calculate today's calendar date in IST.
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);

  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const day = istNow.getUTCDate();

  // Calculate yesterday's calendar date.
  const yesterday = new Date(
    Date.UTC(year, month, day - 1)
  );

  const y = yesterday.getUTCFullYear();
  const m = String(yesterday.getUTCMonth() + 1).padStart(2, '0');
  const d = String(yesterday.getUTCDate()).padStart(2, '0');

  const ymd = `${y}-${m}-${d}`;

  // Convert IST midnight boundaries to UTC.
  const start = new Date(
    yesterday.getTime() - IST_OFFSET_MS
  );

  const end = new Date(
    yesterday.getTime() + 24 * 60 * 60 * 1000 - IST_OFFSET_MS
  );

  return { ymd, start, end };
}

export async function runDigest(db, mailer, now = new Date()) {
  const { ymd, start, end } = digestWindow(now);
  const leads = db
    .prepare(`
  SELECT id, name, email, team, created_at
  FROM leads
  WHERE created_at >= ?
    AND created_at < ?
  ORDER BY created_at
`)
    //.prepare('SELECT id, name, email, team, created_at FROM leads WHERE created_at >= ? AND created_at <= ? ORDER BY created_at')
    .all(start.toISOString(), end.toISOString());

  const lines = leads.map((l) => `- ${l.name} (${l.email}), ${l.team}`);
  const body = leads.length ? `${leads.length} new leads on ${ymd}:\n${lines.join('\n')}` : `No new leads on ${ymd}.`;
  await mailer.send({ to: SALES_HEAD, subject: `Lead summary for ${ymd}`, body });

  return { date: ymd, count: leads.length, leads };
}
