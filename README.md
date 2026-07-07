# 🏢 SmartHub OAHR

**Enterprise OA + HR Management System** — one codebase, multiple endpoints: PC Web, Mobile (H5), and WeChat Work (WeCom).

Built with modern enterprise architecture: NestJS + React 18 + Ant Design 5 + PostgreSQL + Redis.

---

## ✨ Features (Roadmap)

| Phase | Module | Status |
|-------|--------|--------|
| 1 | **Platform Foundation**: RBAC, JWT Auth, Audit Logs, System Config | ✅ Done |
| 2 | **HR Core**: Employee CRUD, Org Structure, Positions, Import/Export | 📅 Planned |
| 3 | **OA + Workflow**: Approval Engine, Dynamic Forms, Visual Designer | 📅 Planned |
| 4 | **Attendance**: Shift Scheduling, Device Integration, Reports | 📅 Planned |
| 5 | **SAP Integration**: OData/RFC, Bi-directional Sync, Data Mapping | 📅 Planned |
| 6 | **WeCom + Polish**: JS-SDK, Mini Program, PWA, Performance | 📅 Planned |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | NestJS 10 + TypeScript + Prisma ORM |
| **Database** | PostgreSQL 16 |
| **Cache/Queue** | Redis 7 + BullMQ |
| **Auth** | JWT (access + refresh tokens) + RBAC |
| **PC Frontend** | React 18 + TypeScript + Vite + Ant Design 5 + Zustand |
| **Mobile** | Taro 3 + Vant (planned) |
| **Docs** | Swagger/OpenAPI (auto-generated) |
| **Deploy** | Docker Compose (dev) / K8s (prod) |

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (or local PostgreSQL + Redis)

### 1. Clone & Setup

```bash
git clone <repo-url> && cd backboneOA

# Backend
cd backend
cp .env.example .env          # Edit if needed
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed           # Creates admin user + default roles

# Frontend
cd ../frontend
npm install
```

### 2. Start Development Servers

```bash
# Option A: Docker (recommended)
docker-compose up -d

# Option B: Local
# Terminal 1 — Backend
cd backend && npm run dev     # http://localhost:3000

# Terminal 2 — Frontend
cd frontend && npm run dev    # http://localhost:5173
```

### 3. Login

Open **http://localhost:5173** and login with:

```
Username: admin
Password: Admin@123456
```

### 4. API Docs

Swagger UI available at **http://localhost:3000/api/docs**

---

## 📂 Project Structure

```
backboneOA/
├── backend/                    # NestJS Monorepo
│   ├── apps/api-gateway/       # Main API Gateway
│   │   └── src/
│   │       ├── modules/        # Feature modules (auth, user, role, ...)
│   │       └── common/         # Shared: guards, interceptors, decorators
│   └── prisma/                 # Schema + Migrations + Seeds
├── frontend/                   # React PC Web (Vite)
│   └── src/
│       ├── pages/              # Page components
│       ├── layouts/            # Layout shells
│       ├── stores/             # Zustand state management
│       ├── services/           # API layer (axios)
│       └── router/             # React Router config
├── docker/                     # Docker configs
├── docs/                       # Architecture docs
└── docker-compose.yml
```

---

## 🔐 API Overview (Phase 1)

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/v1/auth/login` | POST | No | User login |
| `/api/v1/auth/register` | POST | No | User registration |
| `/api/v1/auth/refresh` | POST | No | Refresh access token |
| `/api/v1/auth/logout` | POST | Yes | User logout |
| `/api/v1/auth/profile` | GET | Yes | Current user profile |
| `/api/v1/auth/change-password` | POST | Yes | Change password |
| `/api/v1/users` | CRUD | Yes | User management |
| `/api/v1/roles` | CRUD | Yes | Role management |
| `/api/v1/permissions` | CRUD | Yes | Permission management |
| `/api/v1/organizations` | CRUD | Yes | Org structure |
| `/api/v1/employees` | CRUD | Yes | Employee records |
| `/api/v1/system/dicts` | CRUD | Yes | Data dictionary |
| `/api/v1/system/configs` | CRUD | Yes | System configuration |
| `/api/v1/audit-logs` | GET | Yes | Audit log queries |

---

## 📝 Development Notes

- **Code Style**: SOLID principles, strict TypeScript, clear comments
- **Security**: Helmet, CORS, rate limiting, input validation, password hashing (bcrypt, 12 rounds)
- **Auth Flow**: JWT access token (30min) + refresh token (7 days), auto-refresh in frontend interceptor
- **RBAC**: Super admins bypass all permission checks; permissions are `resource:action` based
- **Soft Deletes**: Users and employees use status-based soft deletes

---

## 🤝 Contributing

This project follows the **Vibe Coding** methodology — iterative, fast-paced development with continuous feedback. See `vibe coding.txt` for the full project vision.

---

**Built with ❤️ by the SmartHub OAHR Team**
