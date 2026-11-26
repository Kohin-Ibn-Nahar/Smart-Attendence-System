import mongoose from 'mongoose';

export const PLATFORMS = ['zoom', 'meet'];
export const BOT_STATUSES = ['IDLE', 'PENDING', 'CONNECTING', 'RUNNING', 'COMPLETED', 'FAILED', 'ACCESS_REQUIRED'];
export const ACTIVE_STATUSES = ['PENDING', 'CONNECTING', 'RUNNING'];

const classSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    courseCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
    platform: { type: String, enum: PLATFORMS, required: true },
    meetingUrl: { type: String, required: true },
    // Zoom numeric meeting ID or Google Meet code, parsed from the sanitized URL
    meetingRef: { type: String, required: true, index: true },
    botStatus: { type: String, enum: BOT_STATUSES, default: 'IDLE' },
    botMessage: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Class = mongoose.model('Class', classSchema);
