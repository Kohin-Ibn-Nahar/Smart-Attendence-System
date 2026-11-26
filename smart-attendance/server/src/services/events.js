import { env } from '../config/env.js';

let io = null;
export const setIo = (instance) => { io = instance; };

/** Emit to a class room. In the API process this uses Socket.IO directly. */
export function emitToClass(classId, event, payload) {
  io?.to(`class:${classId}`).emit(event, payload);
}

/** Used by the separate worker process: relays events to the API, which owns the Socket.IO server. */
export async function relayEvent(type, classId, payload) {
  try {
    await fetch(`${env.apiPublicUrl}/internal/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-internal-secret': env.internalSecret },
      body: JSON.stringify({ type, classId, payload }),
    });
  } catch (e) {
    console.error('relayEvent failed:', e.message);
  }
}
