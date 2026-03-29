# TASKMASTER — Autonomous Task Dashboard

A local web dashboard with an autonomous cron worker that processes tasks by priority.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start
# → Open http://localhost:3000
```

## Features

- **Add / Edit / Delete** tasks with title, description, and priority (Critical / High / Medium / Low)
- **Priority-sorted queue** — tasks sorted by priority, then creation time
- **Filter** by status: All / Pending / In Progress / Completed
- **Hourly cron worker** — automatically processes highest-priority pending task each hour
- **Manual trigger** — "Run Worker Now" button for immediate processing
- **Persistent storage** — all tasks saved to `tasks.json`
- **Activity log** — all actions logged to `tasks.log`, displayed live in the UI

## File Structure

```
├── server.js       # Express server + cron worker + REST API
├── index.html      # Dashboard UI
├── package.json    # Dependencies (just express)
├── tasks.json      # Task storage (auto-created)
└── tasks.log       # Activity log (auto-created)
```

## API Endpoints

| Method | Path               | Description              |
|--------|--------------------|--------------------------|
| GET    | /api/tasks         | List all tasks           |
| POST   | /api/tasks         | Create a task            |
| PUT    | /api/tasks/:id     | Update a task            |
| DELETE | /api/tasks/:id     | Delete a task            |
| POST   | /api/worker/run    | Trigger worker manually  |
| GET    | /api/logs          | Fetch recent log lines   |

## Cron Worker Behavior

Every hour (aligned to the clock), the worker:
1. Loads all tasks, filters for `pending` or `in-progress`
2. Sorts by priority (critical → high → medium → low)
3. Picks the top task, marks it `in-progress`
4. Simulates autonomous work, logs the action
5. Marks the task `completed` with a work note

Use **"Run Worker Now"** in the UI to trigger this immediately for testing.
