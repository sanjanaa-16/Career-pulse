# Career Pulse

Career Pulse is a full-stack job application tracker built for a portfolio demo. It has a polished browser UI, an Express REST API, persistent JSON storage, validation, filtering, CRUD actions, and simple analytics.

## Features

- Add, edit, delete, and filter job applications
- Track company, role, stage, priority, dates, next action, and notes
- Dashboard metrics for total, active, interviews, and offers
- Pipeline chart and upcoming follow-up list
- Seed data on first run so the app looks complete immediately
- Single-service deployment: Express serves both API and frontend

## Tech Stack

- Frontend: HTML, CSS, and vanilla JavaScript
- Backend: Node.js and Express
- Storage: JSON file persistence for easy local and hosted demos

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/jobs` | List jobs with optional `q`, `stage`, and `priority` filters |
| `GET` | `/api/summary` | Dashboard metrics and upcoming actions |
| `POST` | `/api/jobs` | Create an application |
| `PUT` | `/api/jobs/:id` | Update an application |
| `DELETE` | `/api/jobs/:id` | Delete an application |

## Deploy to Render

1. Push this project to GitHub.
2. Go to [Render](https://render.com/) and create a new **Web Service**.
3. Connect the GitHub repository.
4. Use these settings:
   - Runtime: `Node`
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variable: `NODE_VERSION=20`
5. Optional for persistent data: add a Render disk mounted at `/var/data` and set `DATA_FILE=/var/data/jobs.json`.
6. Deploy, then open the Render URL.

Without a disk, the app still works for demos, but hosted data can reset when the service restarts.

## Deploy to Railway

1. Push this project to GitHub.
2. Create a new Railway project from the repository.
3. Railway detects Node automatically.
4. Set the start command to `npm start` if Railway asks.
5. Optional: set `DATA_FILE=/app/data/jobs.json`.
6. Deploy and open the generated Railway domain.

## What to Tell a Recruiter

This project demonstrates a complete full-stack workflow: a responsive frontend, RESTful backend routes, server-side validation, persistence, filtering, computed analytics, and deployment readiness. It is intentionally small enough to explain clearly in an interview while still being useful and complete.
