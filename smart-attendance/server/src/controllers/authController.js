import { z } from 'zod';
import { User } from '../models/User.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';

const registerSchema = z.object({ name: z.string().trim().min(2).max(100) }).strict();

/**
 * Called right after Firebase sign-up. The email/uid come from the VERIFIED token, never the body.
 * Role is always 'cr' — clients cannot choose a role. Admins are created via `npm run seed:admin`
 * or promoted by an existing admin.
 */
export const register = asyncHandler(async (req, res) => {
  const { name } = registerSchema.parse(req.body);
  if (req.user) return res.json({ user: req.user.toPublic() }); // idempotent
  if (!req.firebase.email) throw new HttpError(400, 'Email is required');

  const user = await User.create({
    firebaseUid: req.firebase.uid,
    email: req.firebase.email,
    name,
    role: 'cr',
    status: 'active',
  });
  res.status(201).json({ user: user.toPublic() });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublic() });
});
