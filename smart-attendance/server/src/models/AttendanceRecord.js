import mongoose from 'mongoose';

// Intentionally minimal: NO join/leave times, durations, or present/absent flags.
const schema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    normalizedUsername: { type: String, required: true },
    displayUsername: { type: String, required: true },
  },
  { timestamps: false, versionKey: false }
);

// One record per username per class, even under concurrent writes.
schema.index({ classId: 1, normalizedUsername: 1 }, { unique: true });

export const AttendanceRecord = mongoose.model('AttendanceRecord', schema);
