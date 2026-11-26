import { AttendanceRecord } from '../models/AttendanceRecord.js';
import { cleanDisplayName, normalizeUsername } from '../utils/username.js';

/**
 * Saves a username once per class. Returns the new record, or null if it already existed / was empty.
 * Never stores join/leave times. Existing usernames are never removed when participants leave.
 */
export async function saveUsername(classId, rawName) {
  const displayUsername = cleanDisplayName(rawName);
  const normalizedUsername = normalizeUsername(displayUsername);
  if (!normalizedUsername) return null;

  try {
    const res = await AttendanceRecord.updateOne(
      { classId, normalizedUsername },
      { $setOnInsert: { displayUsername } },
      { upsert: true }
    );
    return res.upsertedCount ? { classId, normalizedUsername, displayUsername } : null;
  } catch (e) {
    if (e.code === 11000) return null; // concurrent insert won the race
    throw e;
  }
}
