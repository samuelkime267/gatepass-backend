# GatePass API (Backend)

Express.js + TypeScript API for the GatePass ticketing platform, using Prisma 8 (contract-based) with PostgreSQL.

## Tech stack

- Node.js (ESM), Express
- Prisma 8 (contract workflow: `src/prisma/contract.prisma`)
- PostgreSQL (local via Docker)
- Zod (env validation), Pino (logging), cookie-parser, CORS
- Auth-related deps prepared: Passport (Google), Argon2, Nodemailer, BullMQ/ioredis (for later jobs)

## Prerequisites

- Node.js (LTS recommended)
- Docker + Docker Compose (for local PostgreSQL)

## Setup

### 1) Install dependencies

```bash
npm install
```

### 2) Environment variables

Copy the example env and fill values:

```bash
cp .env.example .env
```

Key variables (validated on startup):

- `DATABASE_URL` (required)
- `PORT` (default: `2607`)
- `FRONTEND_URL` (default: `http://localhost:3000`, used for CORS)
- `JWT_SECRET`, `HASH_SECRET`
- `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
- `GOOGLE_CLIENT_LOGIN`, `GOOGLE_CLIENT_SECRET`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`

### 3) Start PostgreSQL (Docker)

From the `backend` directory:

```bash
docker compose up -d
```

Stop when not needed:

```bash
docker compose down
```

Default local DB URL (matches `docker-compose.yml`):

```text
postgresql://postgres:postgres@localhost:5432/gatepass?schema=public
```

### 4) Initialize the database (first time)

After Postgres is running and `DATABASE_URL` is set:

```bash
npm run db:init
```

For schema changes later:

1. Edit `src/prisma/contract.prisma`
2. Run `npm run contract:emit`
3. Run `npm run db:update` (Prisma 8 flow used in this repo)

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server with `tsx watch` |
| `npm run build` | TypeScript build to `dist/` |
| `npm start` | Run built app (`node dist/app.js`) |
| `npm run contract:emit` | Emit Prisma contract files from `contract.prisma` |
| `npm run db:init` | Initialize/apply contract to a fresh DB (Prisma 8) |
| `npm run db:update` | Apply contract updates to DB (Prisma 8) |

## API (current)

- `GET /health` — health check (`{ status, message, data }`)
- `POST /auth/register` — stub (not implemented)
- `POST /auth/login` — stub (not implemented)
- `POST /auth/reset-password` — stub (not implemented)

All JSON responses follow a standard shape:

- Success: `{ status, message, data }`
- Error: `{ status: "error", message, data: null }` (handled by centralized error middleware)

## Project structure (src)

- `config/` — env loading/validation (Zod)
- `controllers/` — route handlers
- `lib/` — shared clients (e.g. Prisma wrapper)
- `middleware/` — Express middleware (error handler, etc.)
- `prisma/` — `contract.prisma`, generated contract files
- `routes/` — Express routers
- `services/` — business logic (to be added)
- `utilities/` — logger, helpers
- `models/` — reserved for app models/types as needed

## Notes

- CORS is enabled for `FRONTEND_URL` with credentials.
- Rate limiting and full authentication are intentionally not implemented yet.
- If port `5432` is already in use, stop the conflicting service or adjust `docker-compose.yml` and `DATABASE_URL`.
