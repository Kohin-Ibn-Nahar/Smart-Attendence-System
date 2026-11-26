import { z } from 'zod';
import mongoose from 'mongoose';
import { User, ROLES, USER_STATUS } from '../models/User.js';
import { Class, PLATFORMS, ACTIVE_STATUSES } from '../models/Class.js';
import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { BotJob } from '../models/BotJob.js';
import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { firebaseAuth } from '../config/firebase.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const audit = (req, action, target, details) =>
  AdminAuditLog.create({
    adminId: req.user._id,
    adminEmail: req.user.email,
    action,
    targetUserId: target?._id,
    targetEmail: target?.email,
    details,
    ip: req.ip,
  });

/** True when `target` is an active admin and no OTHER active admin exists. */
async function isLastActiveAdmin(target) {
  if (target.role !== 'admin' || target.status !== 'active') return false;
  const others = await User.countDocuments({ role: 'admin', status: 'active', _id: { $ne: target._id } });
  return others === 0;
}

async function findUser(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid user id');
  const u = await User.findById(id);
  if (!u) throw new HttpError(404, 'User not found');
  return u;
}

export const stats = asyncHandler(async (_req, res) => {
  const [totalUsers, activeUsers, blockedUsers, totalClasses, totalRecords] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: 'active' }),
    User.countDocuments({ status: 'blocked' }),
    Class.countDocuments(),
    AttendanceRecord.estimatedDocumentCount(),
  ]);
  res.json({ totalUsers, activeUsers, blockedUsers, totalClasses, totalRecords });
});

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(ROLES).optional(),
  status: z.enum(USER_STATUS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listUsers = asyncHandler(async (req, res) => {
  const { q, role, status, page, limit } = listQuery.parse(req.query);
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (q) filter.$or = [{ name: new RegExp(esc(q), 'i') }, { email: new RegExp(esc(q), 'i') }];
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ users: users.map((u) => u.toPublic()), total, page, pages: Math.ceil(total / limit) });
});

export const getUser = asyncHandler(async (req, res) => {
  const u = await findUser(req.params.id);
  const classCount = await Class.countDocuments({ owner: u._id });
  res.json({ user: { ...u.toPublic(), classCount } });
});

export const setStatus = asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(USER_STATUS) }).strict().parse(req.body);
  const u = await findUser(req.params.id);
  if (String(u._id) === String(req.user._id)) throw new HttpError(400, 'You cannot change your own status');
  if (status === 'blocked' && (await isLastActiveAdmin(u))) throw new HttpError(409, 'Cannot block the last active admin');

  u.status = status;
  await u.save();
  // Kill existing Firebase sessions so a blocked user is cut off immediately (DB status is also checked per request)
  if (status === 'blocked') await firebaseAuth.revokeRefreshTokens(u.firebaseUid).catch(() => {});
  await audit(req, status === 'blocked' ? 'USER_BLOCKED' : 'USER_UNBLOCKED', u);
  res.json({ user: u.toPublic() });
});

export const setRole = asyncHandler(async (req, res) => {
  const { role } = z.object({ role: z.enum(ROLES) }).strict().parse(req.body);
  const u = await findUser(req.params.id);
  if (String(u._id) === String(req.user._id)) throw new HttpError(400, 'You cannot change your own role');
  if (role !== 'admin' && (await isLastActiveAdmin(u))) throw new HttpError(409, 'Cannot demote the last active admin');

  const from = u.role;
  u.role = role;
  await u.save();
  await audit(req, 'ROLE_CHANGED', u, { from, to: role });
  res.json({ user: u.toPublic() });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const u = await findUser(req.params.id);
  if (String(u._id) === String(req.user._id)) throw new HttpError(400, 'You cannot delete your own account');
  if (await isLastActiveAdmin(u)) throw new HttpError(409, 'Cannot delete the last active admin');

  const classes = await Class.find({ owner: u._id }).select('_id botStatus');
  if (classes.some((c) => ACTIVE_STATUSES.includes(c.botStatus))) {
    await BotJob.updateMany({ ownerId: u._id }, { stopRequested: true });
  }
  const ids = classes.map((c) => c._id);
  await Promise.all([
    AttendanceRecord.deleteMany({ classId: { $in: ids } }),
    BotJob.deleteMany({ classId: { $in: ids } }),
    Class.deleteMany({ owner: u._id }),
  ]);
  await firebaseAuth.deleteUser(u.firebaseUid).catch(() => {});
  await u.deleteOne();
  await audit(req, 'USER_DELETED', u, { classesRemoved: ids.length });
  res.json({ ok: true });
});

// ----- class management -----
const classQuery = z.object({
  q: z.string().trim().max(100).optional(),
  platform: z.enum(PLATFORMS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listClasses = asyncHandler(async (req, res) => {
  const { q, platform, page, limit } = classQuery.parse(req.query);
  const filter = {};
  if (platform) filter.platform = platform;
  if (q) filter.$or = [{ name: new RegExp(esc(q), 'i') }, { courseCode: new RegExp(esc(q), 'i') }];
  const [classes, total] = await Promise.all([
    Class.find(filter).populate('owner', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Class.countDocuments(filter),
  ]);
  res.json({ classes, total, page, pages: Math.ceil(total / limit) });
});

export const getClass = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const cls = await Class.findById(req.params.id).populate('owner', 'name email').lean();
  if (!cls) throw new HttpError(404, 'Class not found');
  const rows = await AttendanceRecord.find({ classId: cls._id }).sort({ displayUsername: 1 }).select('displayUsername').lean();
  res.json({ class: cls, usernames: rows.map((r) => r.displayUsername), total: rows.length });
});

export const deleteClass = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid id');
  const cls = await Class.findById(req.params.id);
  if (!cls) throw new HttpError(404, 'Class not found');
  await BotJob.updateMany({ classId: cls._id }, { stopRequested: true });
  await Promise.all([AttendanceRecord.deleteMany({ classId: cls._id }), BotJob.deleteMany({ classId: cls._id }), cls.deleteOne()]);
  await audit(req, 'CLASS_DELETED', null, { classId: cls._id, name: cls.name, courseCode: cls.courseCode });
  res.json({ ok: true });
});

export const auditLogs = asyncHandler(async (_req, res) => {
  const logs = await AdminAuditLog.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({ logs });
});
