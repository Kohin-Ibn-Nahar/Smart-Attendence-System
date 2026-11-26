/**
 * Separate background worker process (run with `npm run worker`, ideally under PM2/systemd).
 * Claims PENDING BotJobs from MongoDB (atomic findOneAndUpdate → safe to run several workers),
 * runs the provider for the job's platform, and relays status/username events to the API for Socket.IO.
 */
import { assertEnv } from '../config/env.js';
import { connectDb } from '../config/db.js';
import { BotJob } from '../models/BotJob.js';
import { Class } from '../models/Class.js';
import { User } from '../models/User.js';
import { getProvider } from '../integrations/index.js';
import { saveUsername } from '../services/attendanceService.js';
import { relayEvent } from '../services/events.js';
import { setClassStatus } from '../services/botService.js';

assertEnv();
await connectDb();

// Recover jobs orphaned by a crashed worker (no heartbeat for 2 minutes)
await BotJob.updateMany(
  { status: { $in: ['CONNECTING', 'RUNNING'] }, heartbeatAt: { $lt: new Date(Date.now() - 120000) } },
  { status: 'FAILED', message: 'Worker restarted; please start again' }
);
const orphans = await Class.find({ botStatus: { $in: ['CONNECTING', 'RUNNING'] } }).select('_id');
for (const c of orphans) {
  const active = await BotJob.exists({ classId: c._id, status: { $in: ['CONNECTING', 'RUNNING'] } });
  if (!active) await setClassStatus(c._id, 'FAILED', 'Worker restarted; please start again');
}

async function processJob(job) {
  const cls = await Class.findById(job.classId);
  const owner = await User.findById(job.ownerId).select('+googleRefreshTokenEnc');
  if (!cls || !owner) return BotJob.updateOne({ _id: job._id }, { status: 'FAILED', message: 'Class or owner no longer exists' });

  let current = 'CONNECTING';
  const report = async (status, message = '') => {
    current = status;
    await BotJob.updateOne({ _id: job._id }, { status, message, heartbeatAt: new Date() });
    await setClassStatus(cls._id, status, message);
    await relayEvent('bot:status', cls._id, { status, message });
  };
  const addUsername = async (name) => {
    const rec = await saveUsername(cls._id, name); // saved immediately; duplicates ignored
    if (rec) await relayEvent('username:new', cls._id, { username: rec.displayUsername });
  };
  const shouldStop = () => stopFlag;

  let stopFlag = false;
  const hb = setInterval(async () => {
    const j = await BotJob.findOneAndUpdate({ _id: job._id }, { heartbeatAt: new Date() }, { new: true }).select('stopRequested');
    if (j?.stopRequested) stopFlag = true;
  }, 3000);

  try {
    await report('CONNECTING', 'Starting');
    await getProvider(cls.platform).run({ cls, owner, report, addUsername, shouldStop });
    if (['CONNECTING', 'RUNNING'].includes(current)) await report('COMPLETED', 'Finished');
  } catch (e) {
    console.error('Job failed:', e);
    await report('FAILED', 'The integration stopped unexpectedly. Please try again.');
  } finally {
    clearInterval(hb);
  }
}

async function loop() {
  for (;;) {
    const job = await BotJob.findOneAndUpdate(
      { status: 'PENDING' },
      { status: 'CONNECTING', heartbeatAt: new Date() },
      { sort: { createdAt: 1 }, new: true }
    );
    if (job) processJob(job).catch((e) => console.error(e)); // run concurrently
    else await new Promise((r) => setTimeout(r, 2000));
  }
}

console.log('Bot worker started');
loop();
