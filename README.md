# TaskFlow — Real-Time Task Collaboration Platform

A full-stack Kanban-style task management platform built with **React**, **Redux Toolkit**, **Node.js**, **Express**, **Prisma**, and **PostgreSQL**. Supports real-time collaboration via **Socket.IO**, role-based permissions, drag-and-drop task management, and a sleek dark-mode UI.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Demo Credentials](#demo-credentials)
- [Assumptions & Trade-offs](#assumptions--trade-offs)

---

## Features

| Feature | Description |
|---|---|
| **Authentication** | JWT-based auth with access/refresh tokens, rate-limited login |
| **Boards** | Create, update, delete boards with descriptions |
| **Lists** | Kanban columns with drag-to-reorder support |
| **Tasks** | Full CRUD, priority levels (LOW/MEDIUM/HIGH), due dates, descriptions |
| **Drag & Drop** | Drag tasks between lists (including empty lists) using dnd-kit |
| **Task Assignment** | Assign/unassign board members to individual tasks |
| **Board Members** | Invite users by email, manage member roles (Owner/Admin/Member) |
| **Role-Based Permissions** | Only Owners and Admins can edit, delete, move, or assign tasks. Members have read-only access |
| **Activity History** | Timeline panel showing all board activity (creates, updates, deletes, moves, assignments) |
| **Search & Pagination** | Debounced board search, paginated dashboard, backend task filtering |
| **Real-Time Updates** | Socket.IO broadcasts task/list changes to all connected board members |
| **Dark/Light Theme** | Toggle between dark and light mode, persisted in localStorage |

---

## Tech Stack

### Backend

| Technology | Purpose |
|---|---|
| **Node.js** + **TypeScript** | Runtime & language |
| **Express.js** | REST API framework |
| **Prisma** | ORM for PostgreSQL |
| **PostgreSQL** | Relational database |
| **Socket.IO** | Real-time WebSocket events |
| **JWT** (jsonwebtoken) | Authentication (access + refresh tokens) |
| **bcrypt** | Password hashing |
| **Joi** | Request validation |
| **Helmet** | Security headers |
| **express-rate-limit** | Rate limiting on auth routes |

### Frontend

| Technology | Purpose |
|---|---|
| **React 19** + **TypeScript** | UI framework |
| **Vite** | Build tool & dev server |
| **Redux Toolkit** | State management |
| **React Router v7** | Client-side routing |
| **Axios** | HTTP client |
| **@dnd-kit** | Drag-and-drop (core + sortable) |
| **Day.js** | Date formatting & relative time |
| **Lucide React** | Icon library |
| **Socket.IO Client** | Real-time event handling |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Vite + React)                 │
│                                                                 │
│  ┌──────────┐  ┌───────────┐  ┌────────────┐  ┌─────────────┐  │
│  │  Pages   │  │Components │  │   Redux    │  │  Services   │  │
│  │Dashboard │  │TaskCard   │  │boardsSlice │  │ endpoints.ts│  │
│  │BoardPage │  │TaskDetail │  │ authSlice  │  │   api.ts    │  │
│  │Login/Reg │  │Activity   │  │  uiSlice   │  │(Axios inst.)│  │
│  └──────────┘  └───────────┘  └────────────┘  └──────┬──────┘  │
│                                                       │         │
└───────────────────────────────────────────────────────┼─────────┘
                          HTTP (REST) + WebSocket       │
┌───────────────────────────────────────────────────────┼─────────┐
│                      BACKEND (Express + TypeScript)    │         │
│                                                       ▼         │
│  ┌──────────┐  ┌────────────┐  ┌───────────┐  ┌───────────┐    │
│  │  Routes  │──│Controllers │──│ Services  │──│  Prisma   │    │
│  │auth.routes│ │authCtrl    │  │authService│  │  Client   │    │
│  │board.rtes │ │boardCtrl   │  │boardSvc   │  │           │    │
│  │list.rtes  │ │listCtrl    │  │listSvc    │  └─────┬─────┘    │
│  │task.rtes  │ │taskCtrl    │  │taskSvc    │        │           │
│  └──────────┘  │activityCtrl│  │activitySvc│        │           │
│                └────────────┘  └───────────┘        │           │
│  ┌──────────┐  ┌────────────┐                       │           │
│  │Middleware│  │  Socket.IO │                       │           │
│  │ auth     │  │  (events)  │                       │           │
│  │ validate │  └────────────┘                       │           │
│  │ errorHdlr│                                       │           │
│  └──────────┘                                       │           │
└─────────────────────────────────────────────────────┼───────────┘
                                                      │
                                              ┌───────▼───────┐
                                              │  PostgreSQL   │
                                              │  Database     │
                                              └───────────────┘
```

### Backend Layers

| Layer | Responsibility |
|---|---|
| **Routes** | Define HTTP endpoints, apply middleware (auth, validation) |
| **Controllers** | Parse request params, delegate to services, format responses |
| **Services** | Core business logic, authorization checks, database queries |
| **Prisma ORM** | Database access layer, schema migrations, type-safe queries |
| **Middleware** | JWT authentication, request validation (Joi), global error handling |
| **Socket.IO** | Broadcasts real-time events (`task:created`, `task:moved`, etc.) to board rooms |

### Frontend Layers

| Layer | Responsibility |
|---|---|
| **Pages** | Full page components (Dashboard, BoardDetail, Login, Register) |
| **Components** | Reusable UI (TaskCard, TaskDetailModal, ActivityPanel, Sidebar, Header) |
| **Redux Store** | Global state management (boardsSlice, authSlice, uiSlice) |
| **Services** | Axios API client with interceptors, typed endpoint functions |

---

## Database Schema

```
┌─────────┐     ┌─────────────┐     ┌───────┐     ┌──────┐
│  User   │────<│ BoardMember │>────│ Board │────<│ List │
└────┬────┘     └─────────────┘     └───┬───┘     └──┬───┘
     │                                  │            │
     │  ┌────────────────┐              │       ┌────▼───┐
     └─<│ TaskAssignment │>─────────────┼──────>│  Task  │
        └────────────────┘              │       └────────┘
                                   ┌────▼────────┐
                                   │ ActivityLog │
                                   └─────────────┘
```

### Models

| Model | Key Fields | Description |
|---|---|---|
| **User** | `email`, `username`, `passwordHash`, `avatarUrl` | Registered user |
| **Board** | `title`, `description`, `ownerId` | Kanban board |
| **BoardMember** | `boardId`, `userId`, `role` (OWNER/ADMIN/MEMBER) | Board membership with role |
| **List** | `boardId`, `title`, `position` | Kanban column/list |
| **Task** | `listId`, `title`, `description`, `position`, `priority`, `dueDate`, `createdBy` | Individual task card |
| **TaskAssignment** | `taskId`, `userId` | Many-to-many task↔user assignment |
| **ActivityLog** | `boardId`, `userId`, `entityType`, `entityId`, `action`, `metadata` | Audit trail |

### Enums

- **BoardRole**: `OWNER`, `ADMIN`, `MEMBER`
- **TaskPriority**: `LOW`, `MEDIUM`, `HIGH`
- **EntityType**: `BOARD`, `LIST`, `TASK`
- **ActionType**: `CREATED`, `UPDATED`, `DELETED`, `MOVED`, `ASSIGNED`, `UNASSIGNED`

---

## Getting Started

### Prerequisites

- **Node.js** >= 18.x
- **PostgreSQL** >= 14.x
- **npm** >= 9.x

### 1. Clone the Repository

```bash
git clone <repository-url>
cd "Notion Hybrid"
```

### 2. Setup the Backend

```bash
cd backend
npm install
```

Create a `.env` file (see [Environment Variables](#environment-variables)), then run:

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# (Optional) Seed the database
npm run prisma:seed

# Start the dev server
npm run dev
```

The backend will start at **http://localhost:5000**.

### 3. Setup the Frontend

```bash
cd frontend
npm install

# Start the dev server
npm run dev
```

The frontend will start at **http://localhost:5173**.

### 4. Verify

Open **http://localhost:5173** in your browser. You should see the TaskFlow login page.

---

## Environment Variables

Create a `backend/.env` file with the following:

```env
# Environment
NODE_ENV=development
PORT=5000

# Database
DATABASE_URL="postgresql://<user>:<password>@localhost:5432/task_collab_db?schema=public"

# JWT Secrets (change these in production!)
JWT_ACCESS_SECRET=your_access_secret_change_in_production
JWT_REFRESH_SECRET=your_refresh_secret_change_in_production
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

# CORS
CORS_ORIGIN=http://localhost:5173

# Redis (optional)
REDIS_URL=redis://localhost:6379
```

> **Note:** The frontend reads the backend URL from `api.ts` (defaults to `http://localhost:5000/api`). No frontend `.env` is required for local development.

---

## API Documentation

All endpoints are prefixed with `/api`. Authenticated routes require a `Bearer <token>` header.

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | ✗ | Register a new user |
| `POST` | `/api/auth/login` | ✗ | Login, returns access + refresh tokens |
| `POST` | `/api/auth/refresh-token` | ✗ | Refresh an expired access token |
| `POST` | `/api/auth/logout` | ✓ | Logout (invalidate token) |
| `GET` | `/api/auth/me` | ✓ | Get current user profile |
| `PUT` | `/api/auth/profile` | ✓ | Update username or avatar |

**Register** — `POST /api/auth/register`
```json
{
  "email": "user@example.com",
  "username": "johndoe",
  "password": "SecurePass123"
}
```

**Login** — `POST /api/auth/login`
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "email": "user@example.com", "username": "johndoe" },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

---

### Boards

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| `GET` | `/api/boards` | ✓ | Any | Get user's boards (paginated) |
| `POST` | `/api/boards` | ✓ | Any | Create a new board |
| `GET` | `/api/boards/search?q=term` | ✓ | Any | Search boards by title/description |
| `GET` | `/api/boards/:id` | ✓ | Member | Get board with lists, tasks, members |
| `PUT` | `/api/boards/:id` | ✓ | Admin+ | Update board title/description |
| `DELETE` | `/api/boards/:id` | ✓ | Owner | Delete board and all contents |

**Query Parameters for GET `/api/boards`:**

| Param | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Items per page |

---

### Board Members

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| `POST` | `/api/boards/:id/members` | ✓ | Admin+ | Invite a user by email |
| `DELETE` | `/api/boards/:id/members/:userId` | ✓ | Admin+ | Remove a member |
| `PUT` | `/api/boards/:id/members/:userId/role` | ✓ | Owner | Change member role |

**Add Member** — `POST /api/boards/:id/members`
```json
{
  "email": "newuser@example.com",
  "role": "MEMBER"
}
```

---

### Lists

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| `GET` | `/api/boards/:boardId/lists` | ✓ | Member | Get all lists for a board |
| `POST` | `/api/boards/:boardId/lists` | ✓ | Member | Create a new list |
| `PUT` | `/api/lists/:id` | ✓ | Member | Update list title |
| `DELETE` | `/api/lists/:id` | ✓ | Member | Delete list and its tasks |
| `PUT` | `/api/lists/:id/position` | ✓ | Member | Reorder list position |

---

### Tasks

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| `GET` | `/api/lists/:listId/tasks` | ✓ | Member | Get tasks in a list |
| `POST` | `/api/lists/:listId/tasks` | ✓ | Member | Create a new task |
| `GET` | `/api/tasks/:id` | ✓ | Member | Get task details |
| `PUT` | `/api/tasks/:id` | ✓ | **Admin+** | Update task (title, description, priority, due date) |
| `DELETE` | `/api/tasks/:id` | ✓ | **Admin+** | Delete a task |
| `PUT` | `/api/tasks/:id/move` | ✓ | **Admin+** | Move task to another list/position |

**Create Task** — `POST /api/lists/:listId/tasks`
```json
{
  "title": "Implement login page",
  "description": "Build the authentication UI",
  "priority": "HIGH",
  "dueDate": "2026-03-01T00:00:00.000Z"
}
```

**Move Task** — `PUT /api/tasks/:id/move`
```json
{
  "targetListId": "target-list-uuid",
  "position": 0
}
```

---

### Task Assignments

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| `POST` | `/api/tasks/:id/assign` | ✓ | **Admin+** | Assign a user to a task |
| `DELETE` | `/api/tasks/:id/assign/:userId` | ✓ | **Admin+** | Unassign a user from a task |

**Assign** — `POST /api/tasks/:id/assign`
```json
{
  "userId": "user-uuid-to-assign"
}
```

---

### Task Filtering

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/boards/:boardId/tasks` | ✓ | Filter/search tasks across a board |

**Query Parameters:**

| Param | Type | Description |
|---|---|---|
| `search` | string | Search in title and description |
| `assigneeId` | string | Filter by assigned user |
| `priority` | string | Filter by priority (LOW/MEDIUM/HIGH) |
| `dueBefore` | string | Tasks due before this date |
| `dueAfter` | string | Tasks due after this date |
| `page` | number | Page number |
| `limit` | number | Items per page |

---

### Activity Log

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/boards/:id/activities` | ✓ | Get paginated activity history for a board |

**Query Parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Items per page |

---

### Health Check

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | ✗ | Server health status |

---

### Standard Response Format

All API responses follow this format:

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "message": "Human-readable error message",
    "statusCode": 400
  }
}
```

---

## Demo Credentials

After running the seed script (`npm run prisma:seed`), you can use these credentials:

| Role | Email | Password |
|---|---|---|
| Board Owner | `admin@taskflow.com` | `Admin@123` |
| Board Admin | `admin2@taskflow.com` | `Admin@123` |
| Board Member | `member@taskflow.com` | `Member@123` |

> **Note:** If the seed script hasn't been set up, register a new account through the UI at `http://localhost:5173/register`. The first user to create a board automatically becomes its **Owner**.

---

## Assumptions & Trade-offs

### Assumptions

1. **Single-tenant application** — The platform is designed for a single organization/team. There is no multi-tenancy or workspace isolation.
2. **PostgreSQL is available** — The backend requires a running PostgreSQL instance. SQLite or other databases are not supported.
3. **Modern browser** — The frontend targets modern evergreen browsers (Chrome, Firefox, Edge, Safari). No IE11 support.
4. **Local development** — The setup instructions assume local development. Production deployment (e.g., Docker, cloud hosting) requires additional configuration.
5. **Email uniqueness** — Users are identified by unique email addresses. Member invitations assume the invited user already has an account.

### Trade-offs

| Decision | Trade-off |
|---|---|
| **JWT over Sessions** | JWTs are stateless and scalable but cannot be easily revoked. We mitigate this with short-lived access tokens (15 min) + refresh tokens (7 days). |
| **REST over GraphQL** | REST is simpler to implement and debug, but may result in over-fetching (e.g., `GET /boards/:id` returns all lists/tasks in one call). For a project of this size, REST is sufficient. |
| **Prisma over raw SQL** | Prisma provides type safety and auto-generated types, but adds a layer of abstraction. Complex queries (like full-text search) are done via Prisma's `contains` operator rather than PostgreSQL's native `tsvector` search. |
| **dnd-kit over react-beautiful-dnd** | dnd-kit is actively maintained and supports modern React 18/19, while react-beautiful-dnd is deprecated. However, dnd-kit requires more manual setup for cross-container drag scenarios. |
| **Client-side role checks** | The frontend disables UI elements based on user role for UX, but all actual authorization is enforced on the backend. This means a savvy user could theoretically try API calls directly, but they'd be rejected by the server. |
| **No email service** | Member invitations use email lookup (the invited user must already have an account). A production app would integrate an email service (SendGrid, Resend) for invite links. |
| **Optimistic updates** | Task moves use optimistic UI updates followed by a board re-fetch. This provides instant feedback but may cause a brief flash if the server rejects the operation. |
| **No Redis caching** | Redis is listed in the env but not currently used for caching. All data is fetched directly from PostgreSQL. For higher scale, frequently accessed data (board lists, member roles) could be cached in Redis. |
| **Activity logging is synchronous** | Activity logs are written to the database in the same request cycle as the action. At high scale, this could be moved to a background queue (e.g., Bull/BullMQ) to avoid latency. |

---

## Project Structure

```
Notion Hybrid/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   └── migrations/            # SQL migrations
│   ├── src/
│   │   ├── config/                # env, database config
│   │   ├── controllers/           # Request handlers
│   │   ├── middleware/            # auth, validate, errorHandler
│   │   ├── routes/                # Express route definitions
│   │   ├── services/              # Business logic layer
│   │   ├── socket/                # Socket.IO event handlers
│   │   ├── validators/            # Joi validation schemas
│   │   └── server.ts              # App entry point
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/            # Reusable UI components
│   │   │   ├── board/             # TaskCard, TaskDetailModal, ActivityPanel
│   │   │   └── layout/            # Header, Sidebar
│   │   ├── pages/                 # Page components
│   │   │   ├── auth/              # Login, Register
│   │   │   ├── board/             # BoardDetailPage
│   │   │   └── dashboard/         # DashboardPage
│   │   ├── services/              # API client (Axios)
│   │   ├── store/                 # Redux slices
│   │   ├── types/                 # TypeScript interfaces
│   │   └── App.tsx                # Root component + routing
│   └── package.json
│
└── README.md

