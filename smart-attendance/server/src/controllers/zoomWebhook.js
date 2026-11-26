import crypto from 'crypto';
import { env } from '../config/env.js';
import { Class } from '../models/Class.js';
import { saveUsername } from '../services/attendanceService.js';
import { emitToClass } from '../services/events.js';

/**
 * Zoom event subscription endpoint. Zoom signs every request; we verify the signature using the
 * raw body (see app.js: express.raw on this route) before trusting anything.
 */
export async function zoomWebhook(req, res) {
  const secret = env.zoom.webhookSecret;
  if (!secret) return res.status(503).json({ error: 'Zoom integration not configured' });

  const raw = req.body.toString('utf8');
  let body;
  try { body = JSON.parse(raw); } catch { return res.sendStatus(400); }

  // One-time endpoint validation challenge from Zoom
  if (body.event === 'endpoint.url_validation') {
    const encryptedToken = crypto.createHmac('sha256', secret).update(body.payload?.plainToken || '').digest('hex');
    return res.json({ plainToken: body.payload?.plainToken, encryptedToken });
  }

  const ts = req.headers['x-zm-request-timestamp'];
  const sig = req.headers['x-zm-signature'];
  const expected = 'v0=' + crypto.createHmac('sha256', secret).update(`v0:${ts}:${raw}`).digest('hex');
  const a = Buffer.from(String(sig || ''));
  const b = Buffer.from(expected);
  const fresh = Math.abs(Date.now() / 1000 - Number(ts)) < 300;
  if (!fresh || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.sendStatus(401);

  res.sendStatus(200); // ack quickly, process after

  if (body.event !== 'meeting.participant_joined') return;
  const obj = body.payload?.object;
  const name = obj?.participant?.user_name;
  const meetingId = String(obj?.id || '');
  if (!name || !meetingId) return;

  // Only classes whose collection is actively RUNNING receive usernames
  const classes = await Class.find({ platform: 'zoom', meetingRef: meetingId, botStatus: 'RUNNING' }).select('_id');
  for (const c of classes) {
    const rec = await saveUsername(c._id, name);
    if (rec) emitToClass(c._id, 'username:new', { username: rec.displayUsername });
  }
}
