import { firebaseAuth } from '../config/firebase.js';
import { User } from '../models/User.js';
import { HttpError, asyncHandler } from '../utils/asyncHandler.js';

/** Verifies the Firebase ID token and loads the DB user. Rejects blocked users on EVERY request. */
export async function resolveUserFromToken(token) {
  // checkRevoked=true so that revoked sessions (e.g. after a block) stop working immediately
  const decoded = await firebaseAuth.verifyIdToken(token, true);
  const user = await User.findOne({ firebaseUid: decoded.uid });
  return { decoded, user };
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Authentication required', 'NO_TOKEN');

  let result;
  try {
    result = await resolveUserFromToken(token);
  } catch {
    throw new HttpError(401, 'Invalid or expired session', 'BAD_TOKEN');
  }
  req.firebase = result.decoded;
  req.user = result.user; // may be null only for POST /auth/register (see allowUnregistered)
  if (!req.user && !req.allowUnregistered) throw new HttpError(404, 'Profile not found', 'NOT_REGISTERED');
  if (req.user?.status === 'blocked') throw new HttpError(403, 'Your account has been blocked', 'ACCOUNT_BLOCKED');
  next();
});

/** Used on the register route: token must be valid, but the DB profile may not exist yet. */
export const authenticateAllowUnregistered = (req, res, next) => {
  req.allowUnregistered = true;
  authenticate(req, res, next);
};

/** Role check runs server-side on every protected route; never trust the client. */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new HttpError(403, 'Forbidden', 'FORBIDDEN'));
    next();
  };
