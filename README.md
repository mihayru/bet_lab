# BetLab QA Framework

[![CI](https://github.com/mihayru/bet_lab/actions/workflows/ci.yml/badge.svg)](https://github.com/mihayru/bet_lab/actions/workflows/ci.yml)
[![Allure Report](https://img.shields.io/badge/Allure-report-orange)](https://mihayru.github.io/bet_lab/)

**BetLab**, a mini sportsbook, and its test framework in one monorepo.
The app is small, but it has domain logic where a mistake costs money: real → bonus debit order, wagering, bet settlement, cash-out, limits, history pagination.
The app has seeded bugs that are turned on with the `BUGGY=true` flag, and every bug has a test that catches it.

> **45 API · 115 unit · 13 UI tests (×2: desktop + mobile) · 8 Maestro flows for the native app.**
> With every seeded bug on, the suite goes red exactly where it should: 40 of 45 API tests pass and 5 fail, one per bug. See the [bug report](docs/buggy-run/README.md).

## Quick start

Requires Node.js 20.18+ (22.18+ to generate the Allure report).

```bash
npm install
npx playwright install chromium
npm run test:api
```

`test:api` creates the test database, builds and starts the app in test mode (Playwright `webServer`), and then runs the tests.
If the app is already running on `:3000` (for example, via `npm run app:dev`), Playwright reuses it.

To try the app by hand: `npm run app:dev` → http://localhost:3000, demo player `demo@betlab.dev` / `Password1`.

## Structure

```
├── app/                         # BetLab: Next.js 15 + Prisma 6 + SQLite
│   ├── prisma/                  # schema and seeds
│   └── src/
│       ├── app/                 # pages and API routes (/api/*, /api/test/*)
│       ├── domain/<feature>/    # domain logic: pure functions + *.service.ts
│       └── lib/                 # response envelope, errors, money, bug flags
├── autotests/
│   ├── src/
│   │   ├── base/                # HttpClientBase, ApiResponse (Zod envelope), BasePage
│   │   ├── configs/             # env (validated with Zod), global setup
│   │   ├── features/<feature>/  # clients/, models/, services/, index.ts
│   │   ├── fixtures/            # clients, services → test / expect
│   │   ├── page-object/         # pages/, components/
│   │   ├── shared/              # enums, shared Zod schemas
│   │   └── utils/               # data generators, @step / @assertion, logger
│   ├── tests/api/<feature>/*.api.spec.ts
│   ├── tests/ui/<feature>/*.ui.spec.ts
│   └── playwright.config.ts     # projects: api, desktop, mobile
├── docs/conventions.md          # code rules (also included in CLAUDE.md)
├── mobile/                      # BetLab Mobile: Expo app for the same API, see mobile/README.md
└── CLAUDE.md
```

How it works:

- A **client** describes an endpoint and its response schema. `HttpClientBase` sends the request and runs the body through Zod: success is `{ data: <schema> }`, an error is `{ error: { code, message } }`. If the body does not match the schema, the test fails with a `ContractError` that shows which field did not match.
- A **service** builds a scenario out of client calls, for example `playerService.createPlayerWithActiveBonus(50)`.
- **Fixtures** hand clients and services to tests. Tests don't create objects with `new`, don't use locators and don't call `page.goto()`; ESLint enforces this.

## The app

| Module     | What it does                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Auth       | sign-up, login, JWT (Bearer or httpOnly cookie)                                                                                                                    |
| Wallet     | real and bonus balance, fake deposit, withdrawal; withdrawal is blocked until wagering is met                                                                      |
| Bonus      | €20 welcome bonus, x5 wagering, opt-in / opt-out, 7-day expiry                                                                                                     |
| Events     | matches with a 1X2 market, odds from seeds, odds change → `ODDS_CHANGED`                                                                                           |
| Bet slip   | single bets and multis of 2–10 selections from different events, total odds = product of leg odds, €1.00–€1000.00 limits, real → bonus debit                       |
| Settlement | Won / Lost / Void via the test API; a multi is lost as soon as one leg loses, void legs count as odds 1.0; payout returned in proportion to the stake's source     |
| Cash-out   | `POST /api/bets/:id/cashout` for an open bet: stake × placed odds ÷ current odds × 0.9, returned in proportion to the stake's source, not counted towards wagering |
| History    | status filter, pages of 20, newest first                                                                                                                           |

### Test API

Available only with `TEST_MODE=true`; otherwise it responds 404.

| Method and path                    | Purpose                                                    |
| ---------------------------------- | ---------------------------------------------------------- |
| `POST /api/test/reset`             | delete players and bets, restore seeded events             |
| `POST /api/test/players`           | create a player with a given balance and bonus, return JWT |
| `POST /api/test/events`            | create a standalone event with given odds                  |
| `POST /api/test/events/:id/settle` | settle an event: `HOME` / `DRAW` / `AWAY` / `VOID`         |
| `PATCH /api/test/selections/:id`   | change a selection's odds                                  |
| `GET /api/health`                  | status, test mode, list of enabled bugs                    |

## Tests

| Level       | Where                                      | Tests                     | Runs in CI                    |
| ----------- | ------------------------------------------ | ------------------------- | ----------------------------- |
| Unit        | `app/src/**/test` (Vitest)                 | 115                       | `ci.yml`                      |
| API         | `autotests/tests/api` (Playwright + Zod)   | 45                        | `ci.yml`, `buggy.yml`         |
| UI E2E      | `autotests/tests/ui` (Playwright)          | 13 × 2 (desktop + mobile) | `ci.yml`                      |
| Mobile unit | `mobile/src/**/*.test.ts` (Vitest)         | 13                        | `mobile.yml`                  |
| Mobile E2E  | `mobile/maestro` (Maestro, native iOS app) | 8 flows                   | locally, on the iOS simulator |

What the API tests cover:

- **Auth:** sign-up with the issued token checked via `/me`; login; duplicate email, case-insensitive → 409 `EMAIL_TAKEN`; wrong password → 401 `INVALID_CREDENTIALS`.
- **Wallet:** deposit; withdrawal; withdrawal with unmet wagering → 400 `WITHDRAWAL_BLOCKED_BY_WAGER`, balances unchanged.
- **Bets:** singles and multis (odds product, rounding), stake limits on both boundaries, real → bonus debit order, insufficient balance, odds change → `ODDS_CHANGED`, same-event multi, settled event, access to someone else's bet.
- **Settlement:** won / lost / void singles; a multi lost on the first losing leg, open until every leg is resulted, void leg as odds 1.0; payout split between real and bonus; double settlement rejected.
- **Cash-out:** 90% offer that follows the current odds, money returned in proportion to the stake's source, repeated / settled / someone else's bet rejected, later settlement does not touch a cashed-out bet.
- **Bonus:** welcome offer, opt-in / opt-out, wager completion turns bonus into real money, expiry burns the balance.
- **History:** empty history, 20 / 21 page boundary, status filter, only the player's own bets.

Strategy, onboarding and how AI was used: [`docs/strategy.md`](docs/strategy.md), [`docs/onboarding.md`](docs/onboarding.md), [`docs/ai-usage.md`](docs/ai-usage.md).

## CI

| Workflow                                   | Runs on                       | What it does                                                                                                                                                                                                   |
| ------------------------------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](.github/workflows/ci.yml)       | push to `main`, PRs, manually | type-check, lint, format check, unit tests, API tests, UI tests (desktop + mobile); the Allure report from `main` is published to [GitHub Pages](https://mihayru.github.io/bet_lab/), on PRs it is an artifact |
| [`buggy.yml`](.github/workflows/buggy.yml) | manually only                 | the same API tests against the app with `BUGGY=true` (or a list of bugs); the tests from the table below are expected to fail                                                                                  |

When tests fail, `playwright-report` and `test-results` with traces are attached to the run.
Allure report locally: `npm run report:allure -w autotests`, to open it: `cd autotests && npx allure open allure-report`.

## BetLab Mobile

[`mobile/`](mobile/README.md) is a native iOS and Android client for the same API (Expo, React Native), covered by [Maestro flows](mobile/README.md#e2e-flows-maestro) (8 of 8 pass on the iOS simulator; Android is not verified yet).
It is a separate npm package, not a workspace; the [`mobile.yml`](.github/workflows/mobile.yml) workflow checks it when `mobile/` changes. Not to be confused with the `mobile` Playwright project, which is the website in a phone-sized browser.

```bash
npm run app:dev                       # backend on :3000
cd mobile && npm install && npx expo start
npx expo run:ios --no-bundler         # in mobile/, second terminal
```

## Seeded bugs

Run: `npm run build -w app && npm run start:buggy -w app`, then `SKIP_WEB_SERVER=true npm run test:api`.
The same in CI: the `Buggy` workflow → Run workflow.
You can enable only some bugs: `BUGGY=MIN_STAKE_REJECTED,HISTORY_PAGINATION_SKIP`.

| Bug (`app/src/lib/bugs.ts`) | What breaks                                                | Test that catches it                                                                      |
| --------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `WITHDRAWAL_IGNORES_WAGER`  | withdrawal goes through with unmet wagering                | `wallet.api.spec.ts` › withdrawal is blocked while the bonus wager is not completed       |
| `MIN_STAKE_REJECTED`        | a stake of exactly the minimum limit is rejected           | `bets.api.spec.ts` › stake of exactly the minimum 1.00 is accepted                        |
| `HISTORY_PAGINATION_SKIP`   | at the 21st bet, pagination loses a record                 | `history.api.spec.ts` › 21 bets split into a full first page and one bet on the second    |
| `MULTI_VOID_LEG_LOST`       | a void leg in a multi is treated as lost                   | `settlement.api.spec.ts` › a void leg in a multi counts as odds 1.0                       |
| `CASHOUT_BONUS_TO_REAL`     | cash-out credits the bonus-funded part to the real balance | `cashout.api.spec.ts` › cash-out money goes back to real and bonus balance like the stake |

**Last buggy run:** 45 API tests, 40 passed, 5 failed, one per bug.
Bug reports with steps, expected and actual responses, screenshots and the full Playwright report: [`docs/buggy-run/`](docs/buggy-run/README.md).

[![Playwright report of the buggy run: 5 failed tests](docs/buggy-run/playwright-failed.png)](docs/buggy-run/README.md)

## Roadmap

- [x] BetLab: auth, wallet, bonus, events, single bets, settlement, history, seeds, test API, `data-testid`
- [x] Monorepo, ESLint (with the convention rules), Prettier, Husky + lint-staged
- [x] Base classes: HTTP client, Zod response envelope, BasePage, `@step` / `@assertion`
- [x] Client fixtures and the player creation service
- [x] First API tests: auth and wallet
- [x] API: bets, settlement, bonuses, history, cash-out
- [x] Multi bets and cash-out in the app
- [x] Unit tests for domain logic (Vitest)
- [x] Page objects and UI E2E (desktop + mobile)
- [x] GitHub Actions: type-check, lint, format check, API tests, Allure → GitHub Pages, manual `buggy` workflow
- [x] CI: unit tests and UI matrix (desktop + mobile)
- [x] `docs/`: strategy, onboarding, ai-usage
- [x] BetLab Mobile (Expo) and Maestro flows, verified on the iOS simulator
- [x] Buggy run report: [`docs/buggy-run/`](docs/buggy-run/README.md)
- [ ] Maestro flows on the Android emulator (not verified yet, see [mobile/README.md](mobile/README.md#known-limitations))
