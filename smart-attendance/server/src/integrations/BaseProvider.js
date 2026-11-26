/**
 * Contract for a meeting provider. To add Teams/Webex/etc., extend this and register it in index.js.
 *
 * run(ctx) is long-running and must resolve when collection ends.
 *   ctx.cls                 Class document (platform, meetingRef, ...)
 *   ctx.owner               User document (select googleRefreshTokenEnc where needed)
 *   ctx.report(status, msg) update bot status (CONNECTING | RUNNING | COMPLETED | FAILED | ACCESS_REQUIRED)
 *   ctx.addUsername(name)   persist a username (deduplicated) and push it to the dashboard
 *   ctx.shouldStop()        true once the CR pressed Stop
 */
export class BaseProvider {
  static platform = 'base';
  async run(_ctx) {
    throw new Error('Not implemented');
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
