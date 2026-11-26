import http from 'http';
import { assertEnv, env } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';
import { initSocket } from './sockets/index.js';

assertEnv();
await connectDb();
const server = http.createServer(createApp());
initSocket(server);
server.listen(env.port, () => console.log(`API listening on :${env.port}`));
