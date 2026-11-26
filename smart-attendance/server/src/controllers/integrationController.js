import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { encrypt, decrypt } from '../utils/crypto.js';

const SCOPE = 'https://www.googleapis.com/auth/meetings.space.readonly';
const redirectUri = () => `${env.apiPublicUrl}/api/integrations/google/callback`;

export const googleAuthUrl = asyncHandler(async (req, res) => {
  if (!env.google.clientId) throw new HttpError(503, 'Google integration is not configured');
  // state = encrypted {uid, exp}; the callback has no Authorization header, so this identifies the user safely
  const state = encodeURIComponent(encrypt(JSON.stringify({ uid: String(req.user._id), exp: Date.now() + 10 * 60 * 1000 })));
  const url =
    'https://accounts.google.com/o/oauth2/v2/auth?' +
    new URLSearchParams({
      client_id: env.google.clientId,
      redirect_uri: redirectUri(),
      response_type: 'code',
      scope: SCOPE,
      access_type: 'offline',
      prompt: 'consent',
    }).toString() + `&state=${state}`;
  res.json({ url });
});

export const googleCallback = asyncHandler(async (req, res) => {
  const { code, state } = req.query;
  let data;
  try { data = JSON.parse(decrypt(String(state))); } catch { throw new HttpError(400, 'Invalid state'); }
  if (data.exp < Date.now()) throw new HttpError(400, 'Link expired, please try again');

  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: String(code), client_id: env.google.clientId, client_secret: env.google.clientSecret,
      redirect_uri: redirectUri(), grant_type: 'authorization_code',
    }),
  });
  const tok = await r.json();
  if (!r.ok || !tok.refresh_token) throw new HttpError(400, 'Google did not return a refresh token');

  await User.updateOne({ _id: data.uid }, { googleRefreshTokenEnc: encrypt(tok.refresh_token) });
  res.redirect(`${env.clientOrigin}/cr/settings?google=connected`);
});

export const googleStatus = asyncHandler(async (req, res) => {
  const u = await User.findById(req.user._id).select('+googleRefreshTokenEnc');
  res.json({ connected: Boolean(u.googleRefreshTokenEnc) });
});

export const googleDisconnect = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $unset: { googleRefreshTokenEnc: 1 } });
  res.json({ ok: true });
});
