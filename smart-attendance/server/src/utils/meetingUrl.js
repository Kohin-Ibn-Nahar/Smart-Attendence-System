import { HttpError } from './asyncHandler.js';

/**
 * Validates and sanitizes a meeting URL. Only https links on official Zoom / Google Meet hosts are accepted.
 * Returns { url, meetingRef } where url has no query/hash (strips passcodes & tracking params).
 */
export function parseMeetingUrl(platform, raw) {
  let u;
  try {
    u = new URL(String(raw).trim());
  } catch {
    throw new HttpError(400, 'Meeting URL is not a valid URL');
  }
  if (u.protocol !== 'https:') throw new HttpError(400, 'Meeting URL must use https');

  const host = u.hostname.toLowerCase();

  if (platform === 'zoom') {
    if (!(host === 'zoom.us' || host.endsWith('.zoom.us'))) throw new HttpError(400, 'Not a zoom.us meeting link');
    const m = u.pathname.match(/\/(?:j|w|wc\/join)\/(\d{9,11})/);
    if (!m) throw new HttpError(400, 'Could not find a Zoom meeting ID in the link');
    return { url: `https://${host}/j/${m[1]}`, meetingRef: m[1] };
  }

  if (platform === 'meet') {
    if (host !== 'meet.google.com') throw new HttpError(400, 'Not a meet.google.com link');
    const m = u.pathname.match(/^\/([a-z]{3}-[a-z]{4}-[a-z]{3})\/?$/i);
    if (!m) throw new HttpError(400, 'Could not find a Google Meet code (expected abc-defg-hij)');
    const code = m[1].toLowerCase();
    return { url: `https://meet.google.com/${code}`, meetingRef: code };
  }

  throw new HttpError(400, 'Unsupported platform');
}
