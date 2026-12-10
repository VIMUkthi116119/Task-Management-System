# ⚡ TaskFlow Edge — Full-Stack Serverless Task Management System

A production-ready, edge-first Task Management & Kanban Board application powered by **Hono**, **Cloudflare Workers (`wrangler.jsonc`)**, **Cloudflare D1 (Serverless SQLite)**, **Cloudflare Cron Triggers**, and **React + Vite + TypeScript + Tailwind CSS**.

---

## 🔗 Live Deployments

* 🌐 **Live Web Application:** [https://task-manager-frontend.vimukthiprivate.workers.dev](https://task-manager-frontend.vimukthiprivate.workers.dev)
* ⚡ **Live Backend REST API:** [https://task-manager-api.vimukthiprivate.workers.dev](https://task-manager-api.vimukthiprivate.workers.dev)

### Demo Credentials
* **Admin:** `admin@taskflow.dev` / `Admin@123` → Redirects to `/admin` (Admin Panel, User Management, Team Workload, Master Board)
* **Member:** `member@taskflow.dev` / `Member@123` → Redirects to `/dashboard` (Personal Assigned Tasks & Notifications)

---

## 🏗️ Architecture & System Design

```
[ User Browser ]
       │
       ▼ (1) Loads React + Vite SPA (/login, /admin, /dashboard)
[ Cloudflare Workers Static Assets ]
       │
       ▼ (2) Authenticated REST API (JWT Bearer Token)
[ Cloudflare Workers + Hono ]  ◄─── [ Cloudflare Cron Triggers ("0 * * * *") ]
       │                                      │
       ▼ (3) D1 Binding (Parameterized SQL)   ▼ (Auto Due-Date Reminders)
[ Cloudflare D1 (Serverless SQLite) ] ──► [ users | tasks | notifications ]
```

### Key Technical Features
1. **JWT Authentication & Role-Based Access Control (RBAC):**
   * `POST /api/auth/login` verifies PBKDF2-SHA256 salted password hashes (via Web Crypto API) and issues a signed HS256 JWT token (`hono/jwt`).
   * `authMiddleware` guards `/api/tasks/*`, `/api/notifications/*`, and `/api/admin/*` (`401 Unauthorized` without valid token).
   * `adminMiddleware` guards `/api/admin/*` (`403 Forbidden` for non-admin accounts).
2. **Modern `wrangler.jsonc` Configuration & Cron Triggers:**
   * Configured with `wrangler.jsonc` (JSON with Comments) binding Cloudflare D1 (`DB`), `JWT_SECRET`, and hourly Cron Triggers (`"0 * * * *"`).
   * Scheduled Worker handler (`scheduled`) queries incomplete tasks due today/tomorrow/overdue with `reminder_sent = 0`, writes reminder records to `notifications`, and sets `reminder_sent = 1` to avoid duplicate alerts.
3. **Vite Admin Panel (`/admin`) & Member Workspace (`/dashboard`):**
   * **Admin Panel:** User Management (create users, activate/deactivate accounts), Team Workload Overview cards, Master Kanban Board with member filter & task assignment, and manual Cron trigger test button.
   * **Notification Bell:** Real-time unread count badge in the header with dropdown reminders and "Mark as read" / "Mark all read" actions.
   * **Optimistic UI Updates:** Instant Kanban status transitions with automatic rollback on network errors.

---

## 🛠️ Tech Stack

* **Frontend:** React 18, React Router v7, Vite 6, TypeScript, Tailwind CSS 3, Lucide Icons, `useDebounce` hook.
* **Backend:** Cloudflare Workers (`wrangler.jsonc`), Hono 4 (`hono/jwt`, `hono/cors`), TypeScript, Web Crypto PBKDF2.
* **Database:** Cloudflare D1 (Serverless SQLite) with `users`, `tasks`, and `notifications` tables + B-Tree indexes.
* **Scheduling:** Cloudflare Cron Triggers (`0 * * * *`).

---

## 📁 Project Structure

```text
Task intern/
├── backend/
│   ├── src/
│   │   ├── middleware/auth.ts       # JWT & Admin RBAC middlewares
│   │   ├── routes/
│   │   │   ├── auth.ts              # /api/auth/login, /api/auth/me
│   │   │   ├── admin.ts             # /api/admin/users, trigger-reminders
│   │   │   ├── tasks.ts             # Role-scoped CRUD & assignment
│   │   │   └── notifications.ts     # /api/notifications read tracking
│   │   ├── services/reminders.ts    # Cron due-date reminder engine
│   │   ├── utils/crypto.ts          # PBKDF2-SHA256 password hashing
│   │   ├── types.ts                 # Strict TypeScript interfaces
│   │   └── index.ts                 # Hono fetch + Worker scheduled export
│   ├── schema.sql                   # Fresh D1 schema
│   ├── migration_v2.sql             # v2 schema migration
│   ├── wrangler.jsonc               # Cloudflare Worker, D1 & Cron config
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── context/AuthContext.tsx  # JWT session state management
    │   ├── pages/
    │   │   ├── LoginPage.tsx
    │   │   ├── AdminDashboardPage.tsx
    │   │   └── MemberDashboardPage.tsx
    │   ├── components/
    │   │   ├── Header.tsx
    │   │   ├── NotificationBell.tsx
    │   │   ├── StatsCards.tsx
    │   │   ├── FilterBar.tsx
    │   │   ├── KanbanBoard.tsx
    │   │   ├── TaskCard.tsx
    │   │   └── TaskModal.tsx
    │   ├── services/api.ts          # Authenticated API client
    │   ├── hooks/useDebounce.ts
    │   ├── types/index.ts
    │   └── App.tsx                  # Protected routes & role redirects
    ├── wrangler.jsonc               # SPA static assets config
    └── package.json
```

---

## 🚀 Local Development

### 1. Backend
```bash
cd backend
npm install
npx wrangler d1 execute task-manager-db --local --file=./schema.sql
npx wrangler dev --test-scheduled
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 📄 License
MIT License.
