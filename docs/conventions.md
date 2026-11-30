# Code conventions

A short set of rules for everyone who writes code in this repository, including Claude Code.
Items marked **(lint)** are checked by ESLint (`autotests/eslint.config.mjs`), and a commit that breaks them will not go through.

## Tests

- `test` and `expect` are imported only from `@fixtures`. Importing from `@playwright/test` in `tests/` is forbidden. **(lint)**
- Tests do not create anything with `new`: clients, services and pages come from fixtures. **(lint)**
- Tests have no locators (`locator`, `getByTestId`, `getByRole`…) and no `page.goto()`: everything goes through page objects. **(lint)**
- Each test creates its own player through the test API (`playerService` or the `player` fixture) and does not depend on other tests or on the run order.
- A test that needs to settle an event creates **its own** event through the test API instead of taking a seeded one.
- `test.describe.parallel` is only for fully isolated tests. `fullyParallel` is on by default.
- Tags: `@api` / `@ui` plus the feature (`@auth`, `@wallet`, …).

## API tests

- Every test checks **both the status and the body** of the response.
- Every `expect` has a clear message: `expect(res.status, 'Deposit should respond 200 OK')`.
- The contract is checked automatically: the client validates the `{ data }` / `{ error }` envelope with Zod and fails with a `ContractError` if the body does not match the schema.
- `response.data` on an error response (and `response.error` on a successful one) throws with the full response body, so there is no need to additionally check whether the response succeeded.

## Page objects

- Actions start with a verb and are marked `@step`: `placeBet()`, `openHistory()`.
- Checks are named `…Should…` and marked `@assertion`: `balanceShouldBe(10)`.
- Boolean methods are named `is…` / `has…` and contain no `expect`.
- Locators are private (`private readonly _stakeInput`).
- No `.first()`, `.last()`, `.nth()` on lists — only `.filter({ hasText })`. **(lint)**
- Locators are built from `data-testid`. If the needed `data-testid` is missing, it is added to the app instead of writing CSS/XPath.

## Framework layers

- `features/<feature>/clients` — one method = one endpoint, no logic and no `expect`.
- `features/<feature>/services` — scenarios built from client calls (for example, "create a player with an active bonus"). Services do not call the app directly.
- `features/<feature>/models` — Zod schemas and types. Shared schemas and enums live in `shared/`.
- Zod: the response type is `z.infer`, the request type is `z.input`. Responses are described with `z.strictObject`, so that an extra field (for example, `passwordHash`) breaks the contract.

## TypeScript

- Explicit return types on functions and methods. **(lint)**
- Explicit access modifiers on class members. **(lint)**
- Private fields and methods start with `_`. **(lint)**
- `import type` for imports needed only as types. **(lint)**
- No `any`. If a type is truly unknown, use `unknown` with narrowing.

## App (app/)

- `data-testid` on **every** interactive element and on every value that tests check (balances, statuses, error messages).
- List items share the same `data-testid` (`event-card`, `bet-row`), and the id goes into a `data-*` attribute (`data-event-id`, `data-bet-id`).
- API errors are `{ error: { code, message, details? } }` with a code from `src/lib/errors.ts`. A new error code is also added to `autotests/src/shared/enums/error-code.enum.ts`.
- Money is stored in the database in integer cents, and in the API as decimals with two places.
- Domain logic that money depends on is written as pure functions in `src/domain/<feature>/` (covered by unit tests). Database access goes into `*.service.ts`.
- A new seeded bug is added to `src/lib/bugs.ts` **and** to the bug table in the README, together with the test that catches it.

## Git

- Branches: `feat/bonus-api-tests`, `fix/history-pagination`, `chore/ci-cache`.
- Commits: imperative mood, in English — `Add bonus opt-out tests`.
- Before a commit, Husky runs lint-staged (ESLint + Prettier on changed files) and type-check of both packages.
