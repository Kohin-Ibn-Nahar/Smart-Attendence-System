import { BotJob } from '../models/BotJob.js';
import { Class, ACTIVE_STATUSES } from '../models/Class.js';
import { HttpError } from '../utils/asyncHandler.js';
import { emitToClass } from './events.js';

export async function startCollection(cls, ownerId) {
  if (ACTIVE_STATUSES.includes(cls.botStatus)) throw new HttpError(409, 'Collection is already in progress');
  const job = await BotJob.create({ classId: cls._id, ownerId, platform: cls.platform });
  cls.botStatus = 'PENDING';
  cls.botMessage = 'Waiting for a worker to pick up the job';
  await cls.save();
  emitToClass(cls._id, 'bot:status', { status: cls.botStatus, message: cls.botMessage });
  return job;
}

export async function stopCollection(cls) {
  if (!ACTIVE_STATUSES.includes(cls.botStatus)) throw new HttpError(409, 'Collection is not running');
  // The worker observes stopRequested and shuts the provider down cleanly.
  await BotJob.updateMany({ classId: cls._id, status: { $in: ACTIVE_STATUSES } }, { stopRequested: true });
  if (cls.botStatus === 'PENDING') {
    await BotJob.updateMany({ classId: cls._id, status: 'PENDING' }, { status: 'COMPLETED', message: 'Stopped before start' });
    cls.botStatus = 'COMPLETED';
    cls.botMessage = 'Stopped by user';
    await cls.save();
  }
  emitToClass(cls._id, 'bot:status', { status: cls.botStatus, message: 'Stopping…' });
}

export async function setClassStatus(classId, status, message = '') {
  await Class.updateOne({ _id: classId }, { botStatus: status, botMessage: message });
}
