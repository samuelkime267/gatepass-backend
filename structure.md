# GatePass Backend – Code Structure & Conventions

This document defines how code is organized in this project. Follow it when adding a new module/feature.

## Stack / runtime

- Node.js + Express (ESM, TypeScript)
- Prisma 8 (contract-based) with PostgreSQL (`@prisma/orm-postgres`)
- Zod for env/input validation
- Pino for logging
- Jest + Supertest for tests
- Path alias: `@/*` maps to `src/*` (use `@/` imports, not deep relative imports like `../../../`)

## Folder structure (`src/`)

```text
src/
  app.ts                 # Express app setup (middleware, routes, error handler). Exports `app` (no listen).
  server.ts              # Entry point; starts the server (imports `app`).
  config/                # Env/config loading + external setup
    env.ts               # Zod-validated env (SCREAMING_SNAKE_CASE)
    index.ts             # Re-exports config
    passport.ts          # Passport strategies/setup
  controllers/            # HTTP handlers only (parse/validate input, call service, return response)
    auth/
      register.ts        # One handler per file (major action = its own file)
      login.ts
      ...
      index.ts           # Re-exports all handlers from the folder
  routes/                # Express routers; wire paths to controllers/middleware
    auth.routes.ts
  services/              # Business logic / DB operations / integrations
    auth/
      register.ts        # One service action per file
      login.ts
      refresh.ts
      ...
      shared.ts          # Shared service helpers (db lookups, token issuing, sanitization)
      types.ts           # Shared service/domain types
      index.ts           # Re-exports all service functions/types
  middleware/            # Express middleware (auth, error handling, etc.)
    auth.ts
    errorHandler.ts
    rateLimit.ts
  schemas/               # Zod schemas for request/input validation + inferred types
    auth.schema.ts
  utilities/             # Reusable helpers (pure/small utilities)
    logger.ts
    jwt.ts
    password.ts
    validate.ts
    authCookies.ts
  lib/                   # Shared clients/singletons/infrastructure wrappers
    prisma.ts            # Shared Prisma DB instance export
  prisma/                # Prisma 8 contract + generated artifacts
    contract.prisma
    contract.json        # generated
    contract.d.ts        # generated
    db.ts
  scripts/               # One-off scripts (seed/admin tasks)
    seed-admin.ts
```

## Conventions

### Imports
- Use `@/` alias for internal imports: `import { env } from "@/config"`.
- Avoid deep relative imports (`../../..`).
- Same-folder imports inside a module index may use `./...` when appropriate, but prefer consistency.

### App entry
- `src/app.ts`: creates/configures Express app and exports `app`. Do **not** call `listen()` here.
- `src/server.ts`: imports `app` and calls `app.listen(...)`.
- This keeps tests able to import `app` without starting a server.

### Routes
- Put routers in `src/routes/*.routes.ts`.
- Routes should only define HTTP method/path, attach middleware, and map to controller handlers.
- Group by module (e.g. `/auth` mounted in `app.ts`).

### Controllers (HTTP layer)
- One folder per module: `src/controllers/<module>/`.
- **One major handler per file** (e.g. `login.ts`, `refreshToken.ts`, `verifyEmail.ts`).
- `src/controllers/<module>/index.ts` must re-export all handlers from that folder.
- Controllers should:
  - validate/parse input (Zod schema + `parseBody`)
  - call service functions
  - set cookies/HTTP status/JSON response
  - not contain core business/data logic (that goes to services)
- Keep handlers typed (`Request`, `Response`); for auth-protected handlers cast to `AuthRequest` inside when needed.

### Services (business logic layer)
- Put domain/business logic in `src/services/<module>/`.
- **One major action per file** (e.g. `register.ts`, `login.ts`, `refresh.ts`).
- `index.ts` re-exports public service functions/types.
- Shared module-only helpers/types go in `shared.ts` / `types.ts` inside the same module folder.
- Services handle DB access, hashing/tokens, email sending, domain rules, and error conditions.
- Controllers call services; routes do not call services directly.
- Throw errors with `statusCode` when appropriate (global error handler formats response).
- Keep files small and focused (target < 300 lines, max 350).

### Schemas / validation (do not trust input)
- Define request/input schemas in `src/schemas/*.schema.ts` using Zod.
- Export inferred types (`z.infer<typeof schema>`).
- Validate `req.body`/input at the controller boundary before using it.
- Normalize where useful (e.g. trim/lowercase email).

### Middleware
- Put Express middleware in `src/middleware/`.
- Auth:
  - `authenticate` verifies access token (Bearer/cookie) and attaches `req.user`.
  - `authorize(...roles)` enforces role access.
- Centralized error handling lives in `src/middleware/errorHandler.ts`.

### Utilities vs lib
- `src/utilities/`: reusable helpers (JWT, password hashing, OTP/token helpers, mailer, validation helper, cookie helpers, logger).
- `src/lib/`: shared infrastructure/client instances (e.g. Prisma singleton).

### Prisma 8 (contract workflow)
- Edit schema in `src/prisma/contract.prisma`.
- Regenerate artifacts: `npm run contract:emit`.
- Apply DB changes:
  - fresh/local DB: `npm run db:init`
  - schema updates: `npm run db:update` (may require explicit consent flags for destructive changes)
- Prisma client is exposed via `src/lib/prisma.ts` (wraps `src/prisma/db.ts`).
- Prefer typed domain shapes at service boundaries; keep unavoidable Prisma-API boundary casts isolated and minimal.

### Response format
Use a consistent JSON shape:

- Success: `{ "status": "success" | "ok", "message": string, "data": <payload|null> }`
- Error: `{ "status": "error", "message": string, "data": null }`

Errors should flow through the centralized error handler where possible.

### Auth/security notes (current pattern)
- Passwords hashed with Argon2id.
- JWT access + refresh tokens (refresh rotated/stored hashed).
- Email verification via OTP (hashed, expiring).
- Password reset via time-limited token (hashed, expiring).
- Google OAuth via Passport.
- Do not expose sensitive fields (password hash, OTP/reset/refresh hashes).

## Testing (Jest + Supertest)

- Tests live in `tests/` (separate from `src/`), organized by module:
  - `tests/health/health.test.ts`
  - `tests/auth/auth.validation.test.ts`
  - add more as `tests/<module>/*.test.ts`
- Use Jest + Supertest for endpoint tests (`describe/it/expect`, `request(app)`).
- Import `app` from `@/app` (not `server.ts`).
- Prefer validation/behavior tests that don’t depend on real DB when possible; DB-backed integration tests should use a test DB/fixtures or explicit mocking strategy.

## Adding a new module/feature (checklist)

1. **Schema/model** (if needed): update `src/prisma/contract.prisma` → `npm run contract:emit` → DB init/update.
2. **Zod schemas**: add `src/schemas/<module>.schema.ts` for request inputs.
3. **Service**: create `src/services/<module>/` with one action per file + `shared.ts`/`types.ts` as needed + `index.ts` re-exports.
4. **Controllers**: create `src/controllers/<module>/` with one file per handler + `index.ts` re-exports.
5. **Routes**: add `src/routes/<module>.routes.ts` and mount in `src/app.ts`.
6. **Middleware/utilities**: reuse existing auth/error/validation helpers; add shared helpers to `utilities/` or `lib/` when appropriate.
7. **Tests**: add `tests/<module>/<module>.<area>.test.ts` (Jest + Supertest).
8. **Verify**: run `npm test` and `npm run build` (or `npx tsc --noEmit -p tsconfig.json`).
