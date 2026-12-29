// GET  /api/push            -> { publicKey } for the browser to subscribe with
// POST /api/push subscribe   -> send a welcome notification, then remember the device
// POST /api/push unsubscribe -> forget the device
import { put, del } from '@vercel/blob';
import { keyFor, validSubscription, sendTo, readBody } from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') return res.status(200).json({ publicKey: process.env.VAPID_PUBLIC_KEY });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action, subscription, endpoint } = readBody(req);

  if (action === 'subscribe') {
    if (!validSubscription(subscription)) return res.status(400).json({ error: 'Invalid subscription' });
    const hello = await sendTo(subscription, {
      title: 'Reminders are on',
      body: 'We’ll send you the uniform 5, 3, 2 and 1 day before every Sunday.',
      url: '/',
      tag: 'welcome'
    });
    if (!hello.ok) return res.status(400).json({ error: 'Could not reach this device', code: hello.code || null });
    await put(keyFor(subscription.endpoint), JSON.stringify({
      subscription: { endpoint: subscription.endpoint, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } },
      at: new Date().toISOString()
    }), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
    return res.status(200).json({ ok: true });
  }

  if (action === 'unsubscribe') {
    if (typeof endpoint !== 'string' || endpoint.length > 1000) return res.status(400).json({ error: 'Invalid endpoint' });
    try { await del(keyFor(endpoint)); } catch { /* already gone */ }
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ error: 'Unknown action' });
}
