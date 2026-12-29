// Runs daily (see vercel.json). If a Sunday on the roster is exactly 5 days away
// (Lagos time), send its uniform to every subscribed device.
// Manual check:  GET /api/cron?dry=1&today=2027-01-12  with  Authorization: Bearer $CRON_SECRET
import { list, get, del } from '@vercel/blob';
import { schedule, lagosDate, addDays, reminder, sendTo } from './_lib.js';

const DAYS_BEFORE = 5;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if ((req.headers.authorization || '') !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'Unauthorized' });

  const q = req.query || {};
  const today = /^\d{4}-\d{2}-\d{2}$/.test(q.today || '') ? q.today : lagosDate();
  const target = addDays(today, DAYS_BEFORE);
  const sunday = schedule().find(e => e.date === target);
  const dry = q.dry === '1';
  if (!sunday) return res.status(200).json({ today, target, sent: 0, note: `No Sunday ${DAYS_BEFORE} days from today` });

  const payload = reminder(sunday);
  const result = { today, target, dry, total: 0, sent: 0, removed: 0, failed: 0 };

  let cursor;
  do {
    const page = await list({ prefix: 'subs/', cursor, limit: 1000 });
    cursor = page.hasMore ? page.cursor : undefined;
    result.total += page.blobs.length;
    if (dry) continue;
    for (let i = 0; i < page.blobs.length; i += 20) {
      await Promise.all(page.blobs.slice(i, i + 20).map(async b => {
        try {
          const got = await get(b.pathname, { access: 'private', useCache: false });
          if (!got) return;
          const { subscription } = JSON.parse(await new Response(got.stream).text());
          const r = await sendTo(subscription, payload);
          if (r.ok) result.sent++;
          else if (r.gone) { await del(b.pathname); result.removed++; }
          else result.failed++;
        } catch { result.failed++; }
      }));
    }
  } while (cursor);

  if (dry) result.payload = payload;
  return res.status(200).json(result);
}
