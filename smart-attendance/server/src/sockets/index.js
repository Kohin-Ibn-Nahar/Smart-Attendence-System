import { Server } from 'socket.io';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { resolveUserFromToken } from '../middleware/auth.js';
import { Class } from '../models/Class.js';
import { setIo } from '../services/events.js';

export function initSocket(httpServer) {
  const io = new Server(httpServer, { cors: { origin: env.clientOrigin, credentials: true } });
  setIo(io);

  // Authenticate every socket with the Firebase token; blocked users are refused.
  io.use(async (socket, next) => {
    try {
      const { user } = await resolveUserFromToken(socket.handshake.auth?.token);
      if (!user || user.status === 'blocked') return next(new Error('unauthorized'));
      socket.data.user = user;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('class:join', async (classId, ack) => {
      try {
        if (!mongoose.isValidObjectId(classId)) throw new Error('bad id');
        const { user } = socket.data;
        const cls = await Class.findById(classId).select('owner');
        // Only the owner or an admin may subscribe to a class room
        if (!cls || (String(cls.owner) !== String(user._id) && user.role !== 'admin')) throw new Error('forbidden');
        socket.join(`class:${classId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false });
      }
    });
    socket.on('class:leave', (classId) => socket.leave(`class:${classId}`));
  });
  return io;
}
