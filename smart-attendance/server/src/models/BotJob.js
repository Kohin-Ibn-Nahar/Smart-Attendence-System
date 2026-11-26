import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    platform: { type: String, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'CONNECTING', 'RUNNING', 'COMPLETED', 'FAILED', 'ACCESS_REQUIRED'],
      default: 'PENDING',
      index: true,
    },
    message: { type: String, default: '' },
    stopRequested: { type: Boolean, default: false },
    heartbeatAt: { type: Date },
  },
  { timestamps: true }
);

export const BotJob = mongoose.model('BotJob', schema);
