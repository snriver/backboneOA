Now I have the full picture. Let me follow the document's instructions and build SmartHub OAHR step by step. I'll start with the architecture, roadmap, and then dive into the first batch of code.

---
1. High-Level System Architecture

┌──────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  PC Web      │  │  Mobile H5   │  │  WeCom Mini Program  │   │
│  │  React 18 +  │  │  Taro/Uni    │  │  WeCom JS-SDK        │   │
│  │  Ant Design 5│  │  + Vant      │  │                      │   │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘   │
│         │                 │                      │               │
│         └─────────────────┼──────────────────────┘               │
│                           │  HTTPS/WSS                           │
└───────────────────────────┼──────────────────────────────────────┘
                            │
┌───────────────────────────┼──────────────────────────────────────┐
│                      API GATEWAY (Nginx/Kong)                    │
│  Rate Limiting · SSL · Routing · Auth Verification              │
└───────────────────────────┼──────────────────────────────────────┘
                            │
┌───────────────────────────┼──────────────────────────────────────┐
│                    BACKEND SERVICES (NestJS)                     │
│                                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │ Auth     │ │ HR       │ │ OA       │ │ Workflow Engine  │   │
│  │ Service  │ │ Service  │ │ Service  │ │ Service          │   │
│  │ JWT/OAuth│ │ Employee │ │ Leave    │ │ Visual Designer  │   │
│  │ RBAC     │ │ Org      │ │ Expense  │ │ Process Engine   │   │
│  │ SSO      │ │ Payroll  │ │ Doc      │ │ Dynamic Forms    │   │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────────┬─────────┘   │
│       │             │             │               │              │
│  ┌────┴─────────────┴─────────────┴───────────────┴─────────┐   │
│  │              SHARED KERNEL (Event Bus / Message Queue)    │   │
│  │              BullMQ / Redis · Distributed Locks           │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
                            │
┌───────────────────────────┼──────────────────────────────────────┐
│                       DATA LAYER                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  PostgreSQL  │  │    Redis     │  │   File Storage       │   │
│  │  (Primary)   │  │  Cache/Queue │  │   MinIO / S3         │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
                            │
┌───────────────────────────┼──────────────────────────────────────┐
│                     EXTERNAL INTEGRATIONS                        │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────────────┐   │
│  │   SAP    │  │  Attendance  │  │  WeCom / Email / SMS     │   │
│  │  OData/  │  │  Devices     │  │  Push Notifications      │   │
│  │  RFC/BAPI│  │  HTTP/WS/Poll│  │                          │   │
│  └──────────┘  └──────────────┘  └──────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘

graph TB
    subgraph Clients["🖥️ Client Layer"]
        PC["PC Web<br/>React 18 + Ant Design 5"]
        Mobile["Mobile H5/App<br/>Taro + Vant"]
        WeCom["WeCom Mini Program<br/>JS-SDK"]
    end

    subgraph Gateway["🚪 API Gateway"]
        GW["Nginx/Kong<br/>Rate Limit · SSL · Route"]
    end

    subgraph Services["⚙️ Backend Services (NestJS)"]
        Auth["Auth Service<br/>JWT · RBAC · SSO"]
        HR["HR Service<br/>Employee · Org · Payroll"]
        OA["OA Service<br/>Leave · Expense · Docs"]
        WF["Workflow Engine<br/>Designer · Process · Forms"]
        Attend["Attendance Service<br/>Shift · Check-in · Report"]
        Notify["Notification Center<br/>In-App · WeCom · Email"]
    end

    subgraph Data["💾 Data Layer"]
        PG["PostgreSQL"]
        Redis["Redis<br/>Cache · Queue · Lock"]
        MinIO["MinIO / S3"]
    end

    subgraph External["🔗 External Systems"]
        SAP["SAP<br/>OData · RFC · BAPI"]
        Devices["Attendance<br/>Devices"]
        WeComAPI["WeCom API"]
    end

    Clients --> GW
    GW --> Auth
    Auth --> Services
    Services --> Data
    Services --> External
    Services --> |"BullMQ"| Redis

---
2. Project Folder Structure

backboneOA/
├── README.md
├── docker-compose.yml
├── .gitignore
├── .env.example
│
├── backend/                          # NestJS Monorepo
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   ├── .env.example
│   │
│   ├── apps/
│   │   ├── api-gateway/              # Main API Gateway
│   │   │   ├── src/
│   │   │   │   ├── main.ts
│   │   │   │   ├── app.module.ts
│   │   │   │   ├── common/           # Shared: guards, interceptors, pipes, decorators
│   │   │   │   ├── modules/
│   │   │   │   │   ├── auth/         # Auth module (Phase 1)
│   │   │   │   │   ├── user/         # User management
│   │   │   │   │   ├── role/         # RBAC
│   │   │   │   │   ├── permission/
│   │   │   │   │   ├── org/          # Org structure
│   │   │   │   │   ├── employee/     # Employee records
│   │   │   │   │   ├── attendance/
│   │   │   │   │   ├── workflow/     # Approval workflow engine
│   │   │   │   │   ├── form/         # Dynamic forms
│   │   │   │   │   ├── notification/
│   │   │   │   │   ├── integration/  # SAP, WeCom integrations
│   │   │   │   │   └── system/       # Config, logs, data dict
│   │   │   │   └── config/           # DB, Redis, external service configs
│   │   │   └── test/
│   │   │
│   │   ├── hr-service/               # HR microservice (future)
│   │   ├── oa-service/               # OA microservice (future)
│   │   └── workflow-service/         # Workflow microservice (future)
│   │
│   └── libs/
│       ├── common/                   # Shared DTOs, entities, utils
│       ├── database/                 # Database module (TypeORM/Prisma)
│       └── sap-client/               # SAP integration library
│
├── frontend/                         # React PC Web
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   │
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── assets/
│   │   ├── components/               # Shared components
│   │   ├── layouts/                  # Layout shells
│   │   ├── pages/                    # Page components
│   │   │   ├── login/
│   │   │   ├── dashboard/
│   │   │   ├── hr/
│   │   │   ├── oa/
│   │   │   ├── workflow/
│   │   │   ├── attendance/
│   │   │   └── system/
│   │   ├── stores/                   # Zustand stores
│   │   ├── hooks/                    # Custom hooks
│   │   ├── services/                 # API layer (axios)
│   │   ├── router/                   # React Router config
│   │   ├── utils/
│   │   └── types/
│   └── public/
│
├── mobile/                           # Taro cross-platform
│   ├── package.json
│   ├── src/
│   │   ├── app.tsx
│   │   ├── pages/
│   │   ├── components/
│   │   └── services/
│   └── config/
│
├── docker/
│   ├── backend.Dockerfile
│   ├── frontend.Dockerfile
│   └── nginx/
│       └── nginx.conf
│
└── docs/
    ├── architecture.md
    ├── api/
    │   └── swagger.yaml
    ├── database/
    │   └── erd.md
    └── roadmap.md

---
3. Tech Stack (Finalized)

┌─────────────┬───────────────────────────────────┬───────────────────────────────────────┐
│    Layer    │            Technology             │               Rationale               │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Backend     │ NestJS 10 + TypeScript            │ Modular, DI, enterprise patterns      │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ ORM         │ Prisma (with PostgreSQL)          │ Type-safe, migrations, great DX       │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Database    │ PostgreSQL 16                     │ ACID, JSONB, full-text search         │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Cache/Queue │ Redis + BullMQ                    │ Session store, job queues, pub/sub    │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Auth        │ JWT + OAuth2 + Passport           │ Stateless, WeCom SSO ready            │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ PC Frontend │ React 18 + TypeScript + Vite      │ Fast DX, modern ecosystem             │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ UI Library  │ Ant Design 5 + styled-components  │ Enterprise components, customizable   │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ State       │ Zustand                           │ Lightweight, TypeScript-first         │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Router      │ React Router 6                    │ Standard, nested layouts              │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Mobile      │ Taro 3 + Vant                     │ Single codebase → H5 + WeCom + Native │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Docs        │ Swagger/OpenAPI (NestJS plugin)   │ Auto-generated                        │
├─────────────┼───────────────────────────────────┼───────────────────────────────────────┤
│ Deploy      │ Docker Compose (dev) / K8s (prod) │ Portable, scalable                    │
└─────────────┴───────────────────────────────────┴───────────────────────────────────────┘

---
4. Phased MVP Roadmap

Phase 1 (Week 1-2): Foundation + Auth
  ✅ Backend scaffold + Database schema
  ✅ RBAC: Users, Roles, Permissions
  ✅ JWT Authentication (login/refresh/logout)
  ✅ Frontend shell + Login page + Dashboard skeleton
  ✅ API docs (Swagger)

Phase 2 (Week 3-4): HR Core
  🎯 Employee CRUD + Org structure tree
  🎯 Employee lifecycle (onboard/transfer/resign)
  🎯 Department & position management
  🎯 Import/Export (Excel)

Phase 3 (Week 5-7): OA + Workflow Engine
  🎯 Workflow engine (JSON-based process definition)
  🎯 Visual process designer (react-flow)
  🎯 Dynamic form builder
  🎯 Leave & Expense approval flows
  🎯 Mobile H5 approval page

Phase 4 (Week 8-9): Attendance
  🎯 Shift scheduling
  🎯 Check-in record management
  🎯 Attendance reports & dashboards
  🎯 Device integration skeleton

Phase 5 (Week 10-11): SAP Integration
  🎯 SAP OData/RFC client
  🎯 Bi-directional sync engine
  🎯 Data mapping UI

Phase 6 (Week 12): WeCom + Polish
  🎯 WeCom JS-SDK integration
  🎯 Mini Program shell
  🎯 Mobile PWA support
  🎯 Performance optimization
