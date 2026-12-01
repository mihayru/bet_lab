# Test strategy

## Product and money risks

BetLab is a mini sportsbook: players deposit, take a welcome bonus, place singles and multis on 1X2 markets, cash out open bets and see their history. Almost every defect here is a money defect, so the tests are built around these risks:

| Risk                | What can go wrong                                                                                             | Where the rule lives                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Real → bonus debit  | stake taken from the wrong balance; payout or refund returned to the wrong balance                            | `wallet/funds.ts` (`splitStake`, `splitPayout`) |
| Wagering            | progress counted wrong or past the requirement; withdrawal allowed before the wager is met                    | `bonus/wager.ts`, `wallet.service.ts`           |
| Settlement          | a multi not lost after one lost leg; a void leg not counted as odds 1.0; wrong payout rounding                | `betting/payout.ts` (`settleLegs`)              |
| Cash-out            | wrong value (stake × placed odds ÷ current odds × 0.9); bonus-funded part credited as real money              | `betting/cashout.ts`                            |
| Limits              | off-by-one at the €1.00 / €1000.00 stake boundaries; multis outside 2–10 legs or with two legs from one event | `betting/limits.ts`, `betting/selections.ts`    |
| Odds and pagination | a bet accepted at stale odds (`ODDS_CHANGED`); a record lost or duplicated between history pages              | `bet.service.ts`, `history/`                    |

Money is stored in integer cents and exposed in the API as decimals with two places, so rounding is checked at both levels.

## Test levels

| Level | Tool                          | Location                                      | What it checks                                                                                                   |
| ----- | ----------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Unit  | Vitest                        | `app/src/domain/<feature>/test/*.test.ts`     | pure functions from `app/src/domain`: debit split, wager, settlement, cash-out formula, limits, pagination maths |
| API   | Playwright + Zod              | `autotests/tests/api/<feature>/*.api.spec.ts` | business rules end to end through HTTP, error codes, persisted state, and the response contract on every call    |
| UI    | Playwright (desktop + mobile) | `autotests/tests/ui/<feature>/*.ui.spec.ts`   | user journeys through page objects: log in, place a bet from the slip, see balances, history and cash-out        |

Why this split:

- **Formulas are cheapest to test as unit tests.** Business rules are kept in pure functions (a rule from `CLAUDE.md`), so every boundary and rounding case can be enumerated in milliseconds without a database.
- **API tests prove the rules are wired together.** A correct `splitPayout` does not help if the service passes the wrong stake to it. API tests check status, body and the resulting wallet state. Every response goes through a Zod schema built with `z.strictObject`, so an extra field (for example `passwordHash`) or a wrong type fails the test with a `ContractError`.
- **UI tests are few and cover journeys, not rules.** They check that the screens show what the API returns and that a player can complete the main flows. They run in two Playwright projects, `desktop` (Desktop Chrome) and `mobile` (Pixel 7). Edge cases stay at the lower levels.

## Test data

- **Test API.** With `TEST_MODE=true` the app exposes `/api/test/*` (see README). Without it these routes respond 404 (`testRoute()` in `app/src/lib/http.ts`).
- **One reset per run.** `autotests/src/configs/global-setup.ts` checks `/api/health` (fails fast if test mode is off, warns if bugs are enabled) and calls `POST /api/test/reset` once.
- **Own player per test.** Each test creates its player through `playerService` or the `player` fixture, with exactly the balance and bonus it needs.
- **Own events per test.** A test that settles an event or changes odds creates its own event through `eventService`; seeded events are never settled, because other tests may bet on them.
- **Parallelism.** `fullyParallel` is on. Since no test shares a player or an event with another, tests do not depend on order and can run in any worker.

## Seeded bugs

`app/src/lib/bugs.ts` lists deliberate defects that `BUGGY=true` (or a comma-separated list) turns on. Each one breaks a money rule above, and each one has a test that must go red when it is enabled. This is how the suite shows it catches real defects, not only that it passes. The bug → test table is in the [README](../README.md#seeded-bugs).

## CI and reports

- [`ci.yml`](../.github/workflows/ci.yml) runs on pushes to `main`, on pull requests and manually, as parallel jobs: type-check, lint and `prettier --check`; unit tests (Vitest); API tests; UI tests as a matrix of two Playwright projects, `desktop` and `mobile` (both always run, so a mobile-only failure does not hide the desktop result). The Allure report merges the API and UI results; from `main` it is published to [GitHub Pages](https://mihayru.github.io/bet_lab/), on pull requests it is a run artifact. When tests fail, `playwright-report` and `test-results` (traces, screenshots, videos) are attached.
- [`buggy.yml`](../.github/workflows/buggy.yml) is manual: the same API tests against the app with seeded bugs on. Failures there are expected; the last run is written up in [`docs/buggy-run/`](buggy-run/README.md).
- [`mobile.yml`](../.github/workflows/mobile.yml) runs when `mobile/` changes: type-check, lint, unit tests and the iOS and Android JS bundles of BetLab Mobile.
- Not in CI: the Maestro flows. They need a simulator and run locally; the last iOS run is recorded in [`mobile/README.md`](../mobile/README.md#e2e-flows-maestro). Android is not verified yet.

## Out of scope

- **Load and performance.** SQLite and a single Next.js process are not a production setup; numbers from them would mean nothing.
- **Security.** No penetration testing, auth hardening or OWASP checks. Auth is covered only functionally (sign-up, login, wrong password, duplicate email).
- **Other browsers.** UI tests run on Chromium only (desktop and mobile emulation). Firefox and WebKit are not covered.
- **Real payments, KYC, responsible-gambling features.** Deposits are fake; these features do not exist in the app.
