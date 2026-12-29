// Shared helpers for the reminder functions.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import * as webpush from 'web-push';

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'https://uniform-eta.vercel.app',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

// The roster lives in assets/data.js (window.SOMW_DATA = [...]); read it as JSON.
let cache;
export function schedule() {
  if (!cache) {
    const src = readFileSync(join(process.cwd(), 'assets', 'data.js'), 'utf8');
    cache = JSON.parse(src.slice(src.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
  }
  return cache;
}

// Calendar date in Lagos (UTC+1, no daylight saving), as YYYY-MM-DD.
export const lagosDate = (ms = Date.now()) => new Date(ms + 3600e3).toISOString().slice(0, 10);
export const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// One blob per device, named by a hash of its push endpoint.
export const keyFor = endpoint => 'subs/' + createHash('sha256').update(endpoint).digest('hex').slice(0, 40) + '.json';

// Only accept subscriptions from real browser push services.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)$/i;
export function validSubscription(s) {
  if (!s || typeof s !== 'object' || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) return false;
  let u; try { u = new URL(s.endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname)) return false;
  const k = s.keys || {};
  return typeof k.p256dh === 'string' && typeof k.auth === 'string' && k.p256dh.length < 200 && k.auth.length < 100;
}

export async function sendTo(subscription, payload) {
  try {
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 36, urgency: 'normal' }
    );
    return { ok: true };
  } catch (err) {
    const code = err && err.statusCode;
    return { ok: false, gone: code === 404 || code === 410, code };
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const clip = (t, n = 70) => (t.length > n ? t.slice(0, n).replace(/[\s,]+\S*$/, '') + '…' : t);

// The reminder that goes out five days before a Sunday.
export function reminder(e, daysLeft) {
  const [, m, d] = e.date.split('-').map(Number);
  const day = `${d} ${MONTHS[m - 1]}`;
  return {
    title: daysLeft === 1 ? `Tomorrow: Sunday ${day}` : daysLeft ? `${daysLeft} days to Sunday ${day}` : `Sunday ${day}: uniform reminder`,
    body: e.brothers
      ? `Brothers: ${clip(e.brothers)}\nSisters: ${clip(e.sisters)}`
      : clip(e.event, 120),
    url: '/#' + e.date,
    tag: 'sunday-' + e.date + (daysLeft ? '-' + daysLeft : '')
  };
}

export function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
