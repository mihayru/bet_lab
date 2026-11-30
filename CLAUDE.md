# CLAUDE.md

Monorepo: `app/` is BetLab (Next.js 15 + Prisma 6 + SQLite), the system under test. `autotests/` is the Playwright + Zod framework that tests it.

## Commands

```bash
npm install                     # installs both workspaces, generates Prisma client, sets up Husky
npm run app:dev                 # app in test mode with hot reload on :3000 (test DB, /api/test/* enabled)
npm run test:api                # API tests; builds and starts the app automatically if :3000 is free
npm run typecheck && npm run lint
npm run start:buggy -w app      # app with every seeded bug enabled (build first)
```

- The test DB is `app/prisma/test.db`. It's created by `npm run db:setup:test -w app`. Data is wiped by `POST /api/test/reset` in Playwright global setup.
- Do not run `prisma db push --force-reset` or `prisma migrate reset` without the user's explicit consent.

## Rules

@docs/conventions.md

## When changing the app

- Every interactive element and every asserted value gets a `data-testid`.
- Business rules (money, limits, wager, settlement) go into pure functions in `app/src/domain/<feature>/*.ts`. DB access goes into `*.service.ts`.
- A new error code goes into both `app/src/lib/errors.ts` and `autotests/src/shared/enums/error-code.enum.ts`.
- A new seeded bug goes into `app/src/lib/bugs.ts` and into the README bug table, together with the test that catches it.
- Test-only endpoints use `testRoute()` from `app/src/lib/http.ts`, so they return 404 unless `TEST_MODE=true`.

## Mobile app (`mobile/`)

BetLab Mobile (Expo, React Native) is a separate npm package, not a workspace. Run its commands from `mobile/`: `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npx expo start`, `npx expo run:ios`. See `mobile/README.md`.
