/** Creates (or promotes) the first admin securely from server-side env vars. Run: npm run seed:admin */
import { assertEnv } from '../config/env.js';
import { connectDb } from '../config/db.js';
import { firebaseAuth } from '../config/firebase.js';
import { User } from '../models/User.js';

assertEnv();
const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;
const name = process.env.SEED_ADMIN_NAME || 'Administrator';
if (!email || !password || password.length < 8) {
  console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (min 8 chars) in .env');
  process.exit(1);
}

await connectDb();
let fb;
try { fb = await firebaseAuth.getUserByEmail(email); }
catch { fb = await firebaseAuth.createUser({ email, password, displayName: name, emailVerified: true }); }

await User.findOneAndUpdate(
  { firebaseUid: fb.uid },
  { firebaseUid: fb.uid, email, name, role: 'admin', status: 'active' },
  { upsert: true, new: true, setDefaultsOnInsert: true }
);
console.log(`Admin ready: ${email}. Remove SEED_ADMIN_PASSWORD from .env now.`);
process.exit(0);
