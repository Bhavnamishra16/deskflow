# DeskFlow

A helpdesk ticket board for teams that are tired of cluttered support tools.
Built with the MERN stack. Designed to stay out of your way.

```
open  →  in progress  →  resolved  →  closed
  ↑            ↕              ↕
  └────── step back allowed ──┘
```

---

## What it does

- **Kanban board** — four columns, drag cards between them
- **SLA tracking** — urgent tickets breach in 1 h, low-priority in 72 h
- **Live metrics strip** — total, per-status counts, breach count
- **Optimistic updates** — the UI moves first; rolls back if the server disagrees
- **Transition guard** — only legal moves are shown (and drag-drop enforces it too)
- **Toast notifications** — no full-page errors, just a corner message
- **Keyboard shortcut** — press `N` anywhere on the board to open a new ticket

---

## Tech

| Layer     | Stack                                         |
|-----------|-----------------------------------------------|
| Frontend  | React 18, Vite 5, plain CSS (`--dsk-` tokens) |
| Backend   | Express 4, Mongoose 8, MongoDB Atlas          |
| Fonts     | Inter (UI), JetBrains Mono (ticket refs, meta)|
| Deploy    | Vercel (frontend) + Render (backend)          |

No Redux. No UI library. No TypeScript.

---

## Project layout

```
deskflow/
├── backend/
│   └── src/
│       ├── server.js          entry point
│       ├── app.js             express + cors + routes
│       ├── models/            ticket schema + hooks
│       ├── services/          business logic, SLA math
│       ├── controllers/       HTTP handlers
│       ├── routes/            route table
│       ├── middleware/        validation + error handler
│       └── utils/             db connect, sla helpers
│
└── frontend/
    └── src/
        ├── App.jsx            root, keyboard shortcut, toasts
        ├── api/tickets.js     fetch wrapper
        ├── hooks/
        │   ├── useTickets.js  all ticket state + optimistic logic
        │   └── useToast.js    lightweight notification state
        ├── utils/helpers.js   pure functions, no imports
        └── components/
            ├── AppShell       sticky header, live indicator
            ├── MetricsBar     6-tile stats strip
            ├── CommandBar     filters + toggle switch + new button
            ├── KanbanBoard    4 columns, HTML5 drag-and-drop
            ├── FlowCard       individual ticket card
            ├── NewTicketSheet slide-in drawer with priority swatches
            └── ToastRack      corner notification stack
```

---

## Getting started

### Prerequisites

- Node.js 18+
- A MongoDB Atlas account (free M0 tier is fine)

### 1. Clone and install

```bash
git clone https://github.com/you/deskflow.git
cd deskflow

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment

```bash
# backend
cp backend/.env.example backend/.env
# → open backend/.env, paste your Atlas connection string

# frontend
cp frontend/.env.example frontend/.env
# → VITE_API_URL=/api  (Vite proxy handles it in dev)
```

### 3. Run locally

Open two terminals:

```bash
# Terminal 1 — backend (port 5000, nodemon hot-reload)
cd backend
npm run dev

# Terminal 2 — frontend (port 5173)
cd frontend
npm run dev
```

Then open **http://localhost:5173**.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Example |
|---|---|---|
| `MONGODB_URI` | ✅ | `mongodb+srv://user:pass@cluster.mongodb.net/deskflow` |
| `PORT` | no (default 5000) | `5000` |
| `CLIENT_ORIGIN` | ✅ in prod | `https://deskflow.vercel.app` |
| `NODE_ENV` | no | `development` |

### Frontend (`frontend/.env`)

| Variable | Required | Example |
|---|---|---|
| `VITE_API_URL` | ✅ in prod | `https://deskflow-api.onrender.com/api` |

---

## API reference

Base: `http://localhost:5000/api`

| Method | Path | Description |
|---|---|---|
| `POST` | `/tickets` | Create a ticket |
| `GET` | `/tickets` | List (supports `?status=`, `?priority=`, `?breached=true`) |
| `PATCH` | `/tickets/:id` | Update fields or advance status |
| `DELETE` | `/tickets/:id` | Delete a ticket |
| `GET` | `/tickets/stats` | Counts by status, priority, breach |
| `GET` | `/health` | Liveness check |

### Status transitions

```
open        → in_progress
in_progress → open | resolved
resolved    → in_progress | closed
closed      → resolved
```

Skipping steps returns `422 Unprocessable Entity`.

### SLA targets

| Priority | Breach after |
|---|---|
| urgent   | 1 hour |
| high     | 4 hours |
| medium   | 24 hours |
| low      | 72 hours |

---

## Deployment

### Backend → Render

1. Push to GitHub.
2. New Web Service → connect repo → set root dir to `backend`.
3. Build command: `npm install` | Start command: `npm start`.
4. Add env vars: `MONGODB_URI`, `CLIENT_ORIGIN` (your Vercel URL), `NODE_ENV=production`.
5. Health check path: `/health`.

### Frontend → Vercel

1. New Project → connect same repo → set root dir to `frontend`.
2. Vercel auto-detects Vite.
3. Add env var: `VITE_API_URL=https://your-render-service.onrender.com/api`.
4. Deploy. Copy the Vercel URL back into Render's `CLIENT_ORIGIN` and redeploy.

---

## Design notes

The UI uses a custom design system with the `--dsk-` token prefix and an **Ember** colour theme — warm charcoal backgrounds with amber accent instead of the default blue-purple dark mode everyone ships. Ticket reference IDs (`#A1B2C3`) are derived from the last 6 chars of the MongoDB ObjectId so they look recognisable without being overwhelming. Urgent tickets have a pulsing priority dot. Age text shifts from grey → amber → red as the SLA clock runs down.

The drawer opens from the right so the board stays visible when creating a ticket — useful context when you're mid-conversation with a customer.

---

## Known limitations

- No authentication — anyone with the URL can read and write tickets.
- No real-time push (WebSocket/SSE) — the board reflects state at last load.
- Render free tier cold-starts after 15 min idle (~30 s first request). Upgrade to Starter ($7/mo) to avoid this.

---

## License

MIT
