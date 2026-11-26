import { z } from 'zod';
import { Class, ACTIVE_STATUSES, PLATFORMS } from '../models/Class.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { BotJob } from '../models/BotJob.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { parseMeetingUrl } from '../utils/meetingUrl.js';
import { csvCell } from '../utils/csv.js';
import { startCollection, stopCollection } from '../services/botService.js';

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  courseCode: z.string().trim().min(2).max(30),
  platform: z.enum(PLATFORMS),
  meetingUrl: z.string().trim().url().max(500),
});

/** Loads a class owned by the requesting user (404 otherwise, so ids of others' classes aren't revealed). */
async function ownedClass(req) {
  const cls = await Class.findOne({ _id: req.params.id, owner: req.user._id });
  if (!cls) throw new HttpError(404, 'Class not found');
  return cls;
}

export const listClasses = asyncHandler(async (req, res) => {
  const classes = await Class.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
  const counts = await AttendanceRecord.aggregate([
    { $match: { classId: { $in: classes.map((c) => c._id) } } },
    { $group: { _id: '$classId', n: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json({ classes: classes.map((c) => ({ ...c, uniqueParticipants: map.get(String(c._id)) || 0 })) });
});

export const createClass = asyncHandler(async (req, res) => {
  const body = createSchema.parse(req.body);
  const { url, meetingRef } = parseMeetingUrl(body.platform, body.meetingUrl);
  const cls = await Class.create({ ...body, meetingUrl: url, meetingRef, owner: req.user._id });
  res.status(201).json({ class: cls });
});

export const getClass = asyncHandler(async (req, res) => {
  const cls = await ownedClass(req);
  const usernames = await AttendanceRecord.find({ classId: cls._id }).sort({ displayUsername: 1 }).select('displayUsername').lean();
  res.json({ class: cls, usernames: usernames.map((u) => u.displayUsername), total: usernames.length });
});

export const start = asyncHandler(async (req, res) => {
  const cls = await ownedClass(req);
  await startCollection(cls, req.user._id);
  res.json({ class: cls });
});

export const stop = asyncHandler(async (req, res) => {
  const cls = await ownedClass(req);
  await stopCollection(cls);
  res.json({ class: cls });
});

export const removeClass = asyncHandler(async (req, res) => {
  const cls = await ownedClass(req);
  if (ACTIVE_STATUSES.includes(cls.botStatus)) throw new HttpError(409, 'Stop collection before deleting this class');
  await Promise.all([AttendanceRecord.deleteMany({ classId: cls._id }), BotJob.deleteMany({ classId: cls._id }), cls.deleteOne()]);
  res.json({ ok: true });
});

export const clearUsernames = asyncHandler(async (req, res) => {
  const cls = await ownedClass(req);
  if (ACTIVE_STATUSES.includes(cls.botStatus)) throw new HttpError(409, 'Stop collection before clearing usernames');
  const r = await AttendanceRecord.deleteMany({ classId: cls._id });
  res.json({ deleted: r.deletedCount });
});

export async function buildCsv(classId) {
  const rows = await AttendanceRecord.find({ classId }).sort({ displayUsername: 1 }).select('displayUsername').lean();
  return ['username', ...rows.map((r) => csvCell(r.displayUsername))].join('\n');
}

export const exportCsv = asyncHandler(async (req, res) => {
  const cls = await ownedClass(req);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${cls.courseCode.replace(/[^A-Z0-9_-]/gi, '_')}-usernames.csv"`);
  res.send('\ufeff' + (await buildCsv(cls._id)));
});
