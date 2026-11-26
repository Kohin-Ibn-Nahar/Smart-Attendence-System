# Smart Attendance

Cloud-based class **participant username** collection for university CRs. Usernames only: no join/leave times,
no durations, no present/absent. Stack: React + Vite + Tailwind, Node/Express, MongoDB (Mongoose), Firebase Auth, Socket.IO.

The product name is configurable: `APP_NAME` (server/.env) and `VITE_APP_NAME` (client/.env).

## What is implemented vs. what needs external approval

| Area | Status |
|---|---|
| Auth (register, login, logout, forgot password), protected routes, RBAC, blocked-user enforcement | Implemented |
| Seeding the first admin securely (server-side script) | Implemented |
| CR dashboard: classes CRUD, start/stop, live usernames, unique count, CSV export, delete | Implemented |
| Separate Admin panel: stats, user search/filter, block/unblock, role change, delete, last-admin & self protection, audit log, class management | Implemented |
| Mongo-backed job queue + separate worker process, statuses (Pending/Connecting/Running/Completed/Failed/Access Required) | Implemented |
| Real-time updates via Socket.IO (authenticated, room access checked) | Implemented |
| **Zoom** collection | Code complete, **needs Zoom Marketplace app + host-account authorization** |
| **Google Meet** collection | Code complete, **needs Google Cloud OAuth client + Meet API access; only meetings the connected Google account may read** |
| Automated tests, CI, Docker/Nginx files | **Not yet written** |

**Not tested end-to-end:** this code was written in a sandbox without network access, so `npm install` and a live run
were not possible. All files pass syntax checks, but expect to fix small runtime issues on the first run.
The Zoom and Meet integrations in particular have never been exercised against the real services; verify them against
current Zoom/Google documentation.

## How collection actually works (no scraping, no bypassing)

No bot joins the call and nothing bypasses waiting rooms or host admission. Pasting a link alone grants nothing.

- **Zoom**: a Marketplace app subscribed to `meeting.participant_joined`. Zoom POSTs signed events to
  `POST /webhooks/zoom`; the signature is verified, and the username is saved for the matching class
  (only while its collection is *Running*). The meeting host's Zoom account must have authorized the app,
  otherwise no events arrive. Without `ZOOM_WEBHOOK_SECRET_TOKEN` the status shows **Access Required**.
- **Google Meet**: the CR connects their Google account (Integrations page); the worker polls the Meet REST API
  (`conferenceRecords.participants`). Google decides what that account can read; a denial shows **Access Required**.
  Refresh tokens are AES-256-GCM encrypted at rest.
- Playwright is intentionally **not** used: neither provider needs browser automation, and it would conflict with the
  "no unsupported scraping" rule. New providers: extend `integrations/BaseProvider.js` and register in `integrations/index.js`.

## Setup

Prerequisites: Node 20+, MongoDB (local or Atlas), a Firebase project.

1. **Firebase**: console → create project → Authentication → enable *Email/Password*.
   - Project settings → General → add a Web app → copy config into `client/.env`.
   - Project settings → Service accounts → *Generate new private key* → copy values into `server/.env`.
2. **Server**
   ```bash
   cd server
   cp .env.example .env        # fill in values
   npm install
   # set SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env, then:
   npm run seed:admin          # then delete the password from .env
   npm run dev                 # API on :5000
   ```
3. **Worker** (second terminal)
   ```bash
   cd server && npm run worker
   ```
4. **Client**
   ```bash
   cd client
   cp .env.example .env        # fill in Firebase web config
   npm install
   npm run dev                 # http://localhost:5173
   ```

Admins log in at the same login page and are routed to `/admin`.

## Credentials you may need

- **Zoom**: marketplace.zoom.us → Develop → Build App → *General App*; add Event Subscription with endpoint
  `https://YOUR_DOMAIN/webhooks/zoom`, event `meeting.participant_joined`; copy the *Secret Token* to `ZOOM_WEBHOOK_SECRET_TOKEN`.
  Publishing/approval and installation by the host's account are required by Zoom.
- **Google Meet**: Google Cloud Console → enable *Google Meet REST API* → OAuth consent screen + OAuth client (Web).
  Redirect URI: `{API_PUBLIC_URL}/api/integrations/google/callback`. Scope `meetings.space.readonly`
  (sensitive scope: production use needs Google's OAuth verification).
- `TOKEN_ENCRYPTION_KEY`: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`

## Security notes

- Every protected API call re-verifies the Firebase token (revocation checked) and loads the user from MongoDB;
  `blocked` users get 403 even with a valid token. Blocking also revokes Firebase refresh tokens.
- Admin routes are gated by `requireRole('admin')` on the server. Frontend guards are convenience only.
- Role is never accepted from clients on registration. Admins cannot block/delete/demote themselves, nor the last active admin.
- Meeting URLs: https only, host allow-list (`*.zoom.us`, `meet.google.com`), passcodes/queries stripped.
- CSV export neutralizes spreadsheet formula injection. Rate limiting, Helmet, strict input validation (zod).
- Worker → API events use a shared secret (`INTERNAL_EVENT_SECRET`); don't expose `/internal/*` publicly (block it in Nginx).

## Deployment sketch (Linux VPS)

Node 20, MongoDB Atlas, Nginx reverse proxy with TLS (Let's Encrypt) proxying `/api`, `/socket.io` (websocket upgrade) and
`/webhooks/zoom` to :5000, serving `client/dist` statically (`npm run build`). Run `npm start` and `npm run worker`
under PM2 or systemd. Deny `/internal/` at Nginx. Set `API_PUBLIC_URL` to the URL the worker can reach.

## Folder structure

```
smart-attendance/
├─ client/src/  lib/ context/ components/ pages/{cr,admin}/
└─ server/src/  config/ models/ middleware/ controllers/ routes/ services/
                integrations/ workers/ sockets/ utils/ scripts/
```
