import { io } from 'socket.io-client';
import { auth } from './firebase';

let socket;
export function getSocket() {
  if (!socket) {
    socket = io(import.meta.env.VITE_API_URL || '/', {
      autoConnect: true,
      auth: async (cb) => cb({ token: auth.currentUser ? await auth.currentUser.getIdToken() : null }),
    });
  }
  return socket;
}
export function closeSocket() { socket?.disconnect(); socket = null; }
