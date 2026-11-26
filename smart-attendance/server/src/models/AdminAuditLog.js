import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    adminEmail: { type: String },
    action: { type: String, required: true }, // USER_BLOCKED, USER_DELETED, ROLE_CHANGED, ...
    targetUserId: { type: mongoose.Schema.Types.ObjectId },
    targetEmail: { type: String },
    details: { type: mongoose.Schema.Types.Mixed },
    ip: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AdminAuditLog = mongoose.model('AdminAuditLog', schema);
