import { ZoomProvider } from './zoomProvider.js';
import { MeetProvider } from './meetProvider.js';

const providers = new Map([ZoomProvider, MeetProvider].map((P) => [P.platform, P]));

export function getProvider(platform) {
  const P = providers.get(platform);
  if (!P) throw new Error(`Unsupported platform: ${platform}`);
  return new P();
}
