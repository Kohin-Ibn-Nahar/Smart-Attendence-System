import { BaseProvider, sleep } from './BaseProvider.js';
import { env } from '../config/env.js';

/**
 * Zoom: OFFICIAL, webhook-based collection (no bot joins the call, no scraping).
 *
 * How it works: a Zoom Marketplace app subscribed to `meeting.participant_joined` receives events for
 * meetings of accounts that authorized the app. The API process handles POST /webhooks/zoom
 * (see controllers/zoomWebhook.js) and saves usernames for the class whose meetingRef matches.
 * This provider only validates configuration and keeps the job "Running" until the CR stops it.
 *
 * Requires: Zoom app approval/installation by the meeting host's account + ZOOM_WEBHOOK_SECRET_TOKEN.
 */
export class ZoomProvider extends BaseProvider {
  static platform = 'zoom';

  async run(ctx) {
    if (!env.zoom.webhookSecret) {
      return ctx.report('ACCESS_REQUIRED', 'Zoom integration is not configured on the server (ZOOM_WEBHOOK_SECRET_TOKEN missing).');
    }
    await ctx.report('RUNNING', 'Listening for Zoom participant events. The meeting host\'s Zoom account must have authorized this app; otherwise no usernames will arrive.');
    const maxMs = 6 * 60 * 60 * 1000; // safety: auto-complete after 6h
    const started = Date.now();
    while (!ctx.shouldStop() && Date.now() - started < maxMs) await sleep(3000);
    await ctx.report('COMPLETED', ctx.shouldStop() ? 'Stopped by user' : 'Session time limit reached');
  }
}
