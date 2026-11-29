# ⚡ TaskFlow Edge — Full-Stack Serverless Task Management System

A high-performance, edge-first Task Management & Kanban Board application powered by **Cloudflare Workers**, **Cloudflare D1 (Serverless SQLite)**, and **React + Vite + TypeScript + Tailwind CSS**.

---

## 🔗 Live Deployments

* 🌐 **Live Web Application:** [https://task-manager-frontend.vimukthiprivate.workers.dev](https://task-manager-frontend.vimukthiprivate.workers.dev)
* ⚡ **Live Backend REST API:** [https://task-manager-api.vimukthiprivate.workers.dev/api/tasks](https://task-manager-api.vimukthiprivate.workers.dev/api/tasks)

---

## 🏗️ Architecture & System Design

```
[ User Browser ]
       │
       ▼ (1) Loads Static Assets
[ Cloudflare Pages / Workers Assets ] (React + Vite + Tailwind SPA)
       │
       ▼ (2) Low-Latency REST API (/api/tasks)
[ Cloudflare Workers ] (Hono API Framework at Edge)
       │
       ▼ (3) D1 Binding (Parameterized SQL Queries)
[ Cloudflare D1 ] (Serverless Distributed SQLite with Indexes)
```

### Why This Stack?
1. **Edge-First Architecture:** Traditional servers run in a single region. Cloudflare Workers run on 300+ edge data centers worldwide, delivering near-zero cold starts and sub-millisecond database queries.
2. **Serverless SQLite (Cloudflare D1):** Edge-native database with zero server maintenance, bound directly to Workers.
3. **End-to-End Type Safety:** Strict TypeScript interfaces (`Task`, `CreateTaskDTO`, `UpdateTaskDTO`) shared across backend DTOs and frontend components.
4. **Optimistic UI Updates:** Dragging and moving task cards across columns updates the UI instantaneously before waiting for network round-trips, with automatic rollback if an API error occurs.
5. **Database Indexing:** B-Tree indexes on `status` and `priority` columns for ultra-fast filtering and search.

---

## 🛠️ Tech Stack

* **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Custom `useDebounce` hook.
* **Backend:** Cloudflare Workers, Hono Framework, TypeScript, Node.js Compatibility.
* **Database:** Cloudflare D1 (Distributed SQLite), Parameterized queries (`.bind()`).
* **Deployment & Tooling:** Cloudflare Wrangler CLI, Cloudflare Pages, Git.

---

## 📁 Project Structure

```text
Task intern/
├── backend/                  # Cloudflare Worker API & D1 Database
│   ├── src/
│   │   ├── index.ts          # Hono REST API (GET, POST, PUT, DELETE, CORS)
│   │   └── types.ts          # TypeScript DTOs & Interfaces
│   ├── schema.sql            # D1 SQLite Schema & Indexes
│   ├── wrangler.toml         # Cloudflare Worker & D1 binding configuration
│   └── package.json
│
└── frontend/                 # React + Vite + Tailwind Kanban Application
    ├── src/
    │   ├── components/       # Header, StatsCards, FilterBar, KanbanBoard, TaskCard, TaskModal
    │   ├── hooks/            # useDebounce hook for search optimization
    │   ├── services/         # API abstraction layer (taskApi)
    │   ├── types/            # Frontend TypeScript models
    │   ├── App.tsx           # Optimistic UI update logic & state management
    │   └── index.css         # Tailwind styling
    ├── .env                  # Live Backend API URL
    └── package.json
```

---

## 🚀 Local Development Setup

### Prerequisites
* Node.js (v18+)
* npm (v9+)
* Cloudflare Account (Free tier)

### 1. Clone the repository
```bash
git clone https://github.com/VIMUkthi116119/Task-Management-System.git
cd Task-Management-System
```

### 2. Run Backend Locally
```bash
cd backend
npm install
npx wrangler d1 execute task-manager-db --local --file=./schema.sql
npx wrangler dev
# API will run on http://localhost:8787
```

### 3. Run Frontend Locally
```bash
cd ../frontend
npm install
npm run dev
# Web app will run on http://localhost:5173
```

---

## 🌐 Cloudflare Production Deployment

1. **Authenticate Wrangler:**
   ```bash
   npx wrangler login
   ```
2. **Create Remote D1 Database:**
   ```bash
   cd backend
   npx wrangler d1 create task-manager-db
   # Add database_id to backend/wrangler.toml
   npx wrangler d1 execute task-manager-db --remote --file=./schema.sql
   ```
3. **Deploy Backend API:**
   ```bash
   npx wrangler deploy
   ```
4. **Deploy Frontend:**
   ```bash
   cd ../frontend
   # Set VITE_API_URL in frontend/.env to your Worker URL
   npm run build
   npx wrangler pages deploy dist --project-name task-manager-frontend
   ```

---

## 📄 License
MIT License.
