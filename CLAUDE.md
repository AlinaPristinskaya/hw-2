# mediateka-api

REST API for a personal list of books, movies, series and games. Express 5, Prisma 7 (SQLite), Zod 4, run as TypeScript directly by Node 24.

## Docs

- `PRD.md`: read before you add or change an endpoint, a validation rule, or anything about status, rating, completion date, sessions or item ownership. It holds the product rules and the open questions.
- `ROADMAP.md`: read before you start a new task or when the user asks what to do next. It lists the planned tasks in priority order.
- `specs/`: read the feature's spec before you build or change that feature. One file per feature: what done means, edge cases, scope and open questions.
- `docs/openapi.yaml`: the OpenAPI description served at `/docs`. When an endpoint changes, update `docs/openapi.yaml` in the same change. `src/docs/openapi.test.ts` fails when the endpoints in the code and in this file differ.

## Checks

Run with Node 24 (see Pitfalls).

```sh
npm run lint          # ESLint with type-checked rules
npm run typecheck     # tsc, no output
npm run format:check  # Prettier, includes Markdown files
```

## Reuse these

Add to the existing helpers and schemas before you write new ones.

- **Request validation**: `validate({ body, query, params })` in `src/middleware/validate.ts`. It writes the parsed body to `req.body`, and the parsed query and params to `res.locals.query` and `res.locals.params`. Read query and params from `res.locals` (see `src/media/media.controller.ts`).
- **Current user**: `authenticate` middleware, then `getAuthUser(res)` from `src/middleware/authenticate.ts`.
- **Session cookie**: `setSessionCookie`, `clearSessionCookie`, `readSessionToken` in `src/middleware/authenticate.ts`. Session token hashing: `hashToken` in `src/helpers/hash-token.ts`.
- **HTTP errors**: throw `createError(status, message)` from `http-errors`. Throw a `ZodError` for a field-level 400. `src/middleware/error-handler.ts` turns both into the response shape `{ message, errors? }`.
- **Status, rating, completion date**: always go through `applyCompletionRule` in `src/media/completion-rule.ts`, on create and on update.
- **Media output**: `mediaSelect` and the `MediaItem` type in `src/media/media.service.ts`.
- **Zod schemas**: `src/media/media.schema.ts` (`mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, title, list query, id params) and `src/auth/auth.schema.ts` (email, passwords). Enum schemas come from the generated Prisma enums: change the enum in `prisma/schema.prisma`, not in Zod.
- **Config and logging**: `env` from `src/config/env.ts` (Zod-checked `process.env`), `logger` from `src/logger.ts`, `prisma` from `src/db/prisma.ts`.

## Conventions

- Layers per feature: `*.router.ts` (routes and `validate`) → `*.controller.ts` (HTTP) → `*.service.ts` (Prisma and rules).
- Every media query filters by `userId`. Another user's item answers 404, the same as a missing item.
- Request schemas use `z.strictObject`, so unknown body fields are a 400.
- Relative imports end in `.ts`. Generated Prisma code is imported from `generated/prisma/*.ts`.
- Tests sit next to the code as `*.test.ts`: route tests with `supertest` agents, pure rules as unit tests.

## Git

- Work on the `main` branch only. Do not create other branches.

## Pitfalls

- **Wrong Node**: Homebrew Node 25 comes first in `PATH`, and `.npmrc` has `engine-strict=true`, so `npm install` fails with `EBADENGINE`. In the agent shell, `nvm use` does not fix this. Prefix commands with `PATH="$HOME/.nvm/versions/node/v24.24.0/bin:$PATH"` and confirm `node -v` prints v24.
- **Type-stripping only**: Node runs the `.ts` files without a build, and `erasableSyntaxOnly` is on. Use union types or `as const` objects instead of TypeScript `enum`, `namespace` and constructor parameter properties.
- **Generated client**: `generated/prisma` is git-ignored. After a change to `prisma/schema.prisma`, run `npx prisma generate` before lint or typecheck.
- **Destructive database commands**: `npm run db:reset` deletes all data in `dev.db`, and Prisma refuses `migrate reset` from an AI agent without the user's consent. Ask the user first.
- **`express.json()` errors**: malformed JSON arrives at the error handler as an `http-errors` 400 and is reported under `errors.body`.
