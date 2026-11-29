# Smart Attendance System

**A Cloud-Based Class Participant Username Collection System**

Smart Attendance is a cloud-based web application designed to help university Class Representatives (CRs) collect and manage participant usernames from online classes.

I developed this project to make online class participant collection easier and more organized. The system provides separate dashboards for CRs and administrators, user authentication, class management, real-time updates, and integrations with Google Meet and Zoom.

The main focus of this project is collecting participant usernames only. It does not track join or leave times, meeting durations, or present/absent status.

---

## Project Overview

The Smart Attendance System provides a centralized platform where university CRs can manage online classes and collect participant usernames.

Users can create accounts, log in securely, and access features according to their assigned roles. CRs can manage their classes and monitor collected usernames, while administrators can manage users and oversee the platform.

I designed the application with a modular structure so that additional meeting providers can be integrated in the future.

## Key Features

### 1. User Authentication and Security
- User registration and login.
- Logout and forgot-password functionality.
- Protected routes and role-based access control (RBAC).
- Firebase Authentication integration.
- Blocked-user access restrictions.
- Secure first-admin creation through a server-side script.

### 2. CR Dashboard
- Create, update, and delete classes.
- Start and stop participant collection.
- View collected participant usernames in real time.
- Display the unique participant count.
- Export collected usernames as CSV.
- Delete collected class data.

### 3. Admin Dashboard
- View platform statistics.
- Search and filter registered users.
- Block and unblock users.
- Change user roles.
- Delete user accounts.
- Manage classes.
- View administrative audit logs.
- Protection against self-deletion, self-blocking, and removing the last active administrator.

### 4. Real-Time Updates
I implemented real-time communication using Socket.IO. This allows CRs to receive participant collection updates without manually refreshing the page.

The server also checks authentication and room access before allowing users to receive class updates.

### 5. Google Meet Integration
I implemented a Google Meet integration using the Google Meet REST API.

- Users can connect their Google accounts through OAuth 2.0.
- The background worker collects participant information by polling the Meet API.
- Google OAuth refresh tokens are encrypted using AES-256-GCM before being stored.
- The connected Google account can only access meeting information permitted by Google.

**Important:** The integration requires an appropriately configured Google Cloud OAuth client and Meet API access. Access to participant information depends on Google's permissions and the connected account. The integration has not been fully tested end-to-end against a live Google Meet session.

### 6. Zoom Integration
I also implemented a Zoom integration using Zoom Webhooks.

- The system supports the `meeting.participant_joined` event.
- Zoom sends participant events to the application's webhook endpoint.
- The server verifies webhook signatures before processing events.
- Participant usernames are collected only while the corresponding class collection is running.

**Important:** A Zoom Marketplace application, webhook configuration, and authorization from the meeting host's Zoom account are required. The integration has not been fully tested against a live Zoom meeting.

---

## How Participant Collection Works

The system uses official provider APIs and webhooks rather than browser automation or web scraping.

**Google Meet:** The connected Google account authorizes access through OAuth 2.0. A separate background worker polls the Google Meet REST API for participant information.

**Zoom:** A configured Zoom Marketplace application sends participant-joined webhook events to the backend. The backend verifies each event before saving the username.

Pasting a meeting link alone does not provide access to participant information. The relevant Google or Zoom authorization is required.

The application does not use Playwright, automated meeting bots, or methods to bypass waiting rooms or host permissions.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | Firebase Authentication |
| Real-Time Communication | Socket.IO |
| Google Integration | Google OAuth 2.0, Google Meet REST API |
| Zoom Integration | Zoom Webhooks |
| Security | AES-256-GCM, Helmet, Zod, Rate Limiting |
| Version Control | Git, GitHub |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

---

## System Architecture

The application consists of three main parts:

1. **Frontend:** A React-based interface for users, CRs, and administrators.
2. **Backend:** An Express.js API that handles authentication, class management, user management, integrations, and database operations.
3. **Background Worker:** A separate process that handles queued Google Meet participant collection jobs.

MongoDB stores application data, while Firebase Authentication handles user authentication.

Socket.IO provides real-time communication between the backend and frontend.

---

## Deployment

I deployed the application using cloud-based hosting services.

- **Frontend:** Deployed on Vercel.
- **Backend:** Deployed on Render.
- **Database:** Hosted on MongoDB Atlas.
- **Authentication:** Configured through Firebase Authentication.

The frontend and backend are connected through environment variables, allowing the application to communicate with the deployed API.

**Note:** The frontend and backend are deployed, but the automated participant collection workflow has not been fully verified in a live meeting environment.

---

## Security Implementation

Security was an important consideration during development.

I implemented several security measures, including:

- Firebase token verification on protected API requests.
- Role-based authorization on the backend.
- Blocked-user enforcement.
- Encrypted Google OAuth refresh tokens.
- Secure webhook signature verification for Zoom.
- Input validation using Zod.
- HTTP security headers using Helmet.
- API rate limiting.
- Meeting URL validation and host allow-listing.
- CSV formula injection protection.
- Shared-secret authentication for internal worker-to-API communication.

Administrative permissions are enforced on the server rather than relying only on frontend restrictions.

---

## Project Structure

```text
smart-attendance/
├── client/
│   └── src/
│       ├── lib/
│       ├── context/
│       ├── components/
│       └── pages/
│           ├── cr/
│           └── admin/
│
└── server/
    └── src/
        ├── config/
        ├── models/
        ├── middleware/
        ├── controllers/
        ├── routes/
        ├── services/
        ├── integrations/
        ├── workers/
        ├── sockets/
        ├── utils/
        └── scripts/
```

---

## Current Development Status

The core application has been developed and deployed. Authentication, role-based access, CR and admin dashboards, class management, database integration, and real-time communication have been implemented.

The Google Meet and Zoom integration code is also implemented. However, both integrations require external provider authorization and have not been fully tested end-to-end with live meetings.

The following areas remain for future improvement:

- Complete live testing of Google Meet participant collection.
- Complete live testing of Zoom webhook-based collection.
- Automated application tests.
- CI test automation.
- Docker and Nginx deployment configuration.

---

## Future Improvements

Some improvements I would like to work on in future versions include:

- More reliable background job processing.
- Improved monitoring and error reporting.
- Expanded automated testing.
- Additional online meeting provider integrations.
- Better performance and scalability.

---

## Developer's Note

I developed this project as a practical web application project to explore full-stack development, cloud deployment, authentication, database management, real-time communication, and third-party API integration.

Working on Smart Attendance helped me gain practical experience with React, Node.js, MongoDB, Firebase, GitHub, Vercel, and Render.

Although some external integration features still require further testing and authorization, the project has given me valuable experience in building and deploying a cloud-based web application.

**Thank you for visiting my project!**
