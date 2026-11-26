import mongoose from 'mongoose';

export const ROLES = ['admin', 'cr', 'student'];
export const USER_STATUS = ['active', 'blocked'];

const userSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ROLES, default: 'cr' },
    status: { type: String, enum: USER_STATUS, default: 'active' },
    // Encrypted Google OAuth refresh token (Meet integration). Never returned by default.
    googleRefreshTokenEnc: { type: String, select: false },
  },
  { timestamps: true }
);

// Passwords are handled exclusively by Firebase; none are stored here.
userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, role: this.role, status: this.status, createdAt: this.createdAt };
};

export const User = mongoose.model('User', userSchema);
