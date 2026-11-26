import { BaseProvider, sleep } from './BaseProvider.js';
import { env } from '../config/env.js';
import { decrypt } from '../utils/crypto.js';

const API = 'https://meet.googleapis.com/v2';

async function accessToken(refreshToken) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.google.clientId,
      client_secret: env.google.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error('GOOGLE_AUTH');
  return (await res.json()).access_token;
}

async function gget(path, token) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401 || res.status === 403) throw new Error('GOOGLE_FORBIDDEN');
  if (!res.ok) throw new Error(`GOOGLE_${res.status}`);
  return res.json();
}

const nameOf = (p) => p.signedinUser?.displayName || p.anonymousUser?.displayName || p.phoneUser?.displayName || null;

/**
 * Google Meet: OFFICIAL Meet REST API (conferenceRecords.participants.list), using the CR's OAuth consent
 * (scope meetings.space.readonly). Works only for meetings the authorizing CR owns/organizes (or is
 * otherwise permitted to read) — Google decides; we never bypass that. No bot joins the call.
 * NOTE: verify live-meeting behaviour against current Google docs/quotas before relying on it.
 */
export class MeetProvider extends BaseProvider {
  static platform = 'meet';

  async run(ctx) {
    if (!env.google.clientId || !env.google.clientSecret) {
      return ctx.report('ACCESS_REQUIRED', 'Google Meet integration is not configured on the server.');
    }
    const enc = ctx.owner.googleRefreshTokenEnc;
    if (!enc) {
      return ctx.report('ACCESS_REQUIRED', 'Connect your Google account (Settings → Integrations) so Smart Attendance can read participants of meetings you organize.');
    }

    await ctx.report('CONNECTING', 'Authorizing with Google Meet API');
    let token;
    try {
      token = await accessToken(decrypt(enc));
    } catch {
      return ctx.report('ACCESS_REQUIRED', 'Google authorization expired or was revoked. Please reconnect your Google account.');
    }

    await ctx.report('RUNNING', 'Polling Google Meet for participants');
    const started = Date.now();
    const maxMs = 6 * 60 * 60 * 1000;
    let seenConference = false;

    while (!ctx.shouldStop() && Date.now() - started < maxMs) {
      try {
        const filter = encodeURIComponent(`space.meeting_code = "${ctx.cls.meetingRef}"`);
        const { conferenceRecords = [] } = await gget(`/conferenceRecords?filter=${filter}`, token);
        let allEnded = conferenceRecords.length > 0;

        for (const rec of conferenceRecords) {
          seenConference = true;
          if (!rec.endTime) allEnded = false;
          let pageToken = '';
          do {
            const q = `pageSize=250${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
            const data = await gget(`/${rec.name}/participants?${q}`, token);
            for (const p of data.participants || []) {
              const n = nameOf(p);
              if (n) await ctx.addUsername(n);
            }
            pageToken = data.nextPageToken || '';
          } while (pageToken);
        }
        if (seenConference && allEnded) return ctx.report('COMPLETED', 'Meeting ended');
      } catch (e) {
        if (e.message === 'GOOGLE_FORBIDDEN') {
          return ctx.report('ACCESS_REQUIRED', 'Google denied access to this meeting\'s participants. Only the meeting organizer (or an authorized user) can read them.');
        }
        console.error('Meet poll error:', e.message);
      }
      await sleep(15000);
    }
    await ctx.report('COMPLETED', ctx.shouldStop() ? 'Stopped by user' : 'Session time limit reached');
  }
}
