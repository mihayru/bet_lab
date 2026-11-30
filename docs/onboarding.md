# Onboarding

## Setup

Node.js 20.18+ (22.18+ to generate the Allure report).

```bash
npm install                     # both workspaces, Prisma client, Husky hooks
npx playwright install chromium
```

Read [`CLAUDE.md`](../CLAUDE.md) and [`conventions.md`](conventions.md) before writing code: most rules there are enforced by ESLint and the pre-commit hook.

## Commands

| Command                                                     | What it does                                                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `npm run test:unit`                                         | Vitest unit tests for `app/src/domain`; no app or database needed                                  |
| `npm run test:api`                                          | API tests; creates the test DB, builds and starts the app on `:3000` unless one is already running |
| `npm run test:ui`                                           | UI tests in the `desktop` and `mobile` projects; starts the app the same way                       |
| `npm run app:dev`                                           | the app in test mode with hot reload; tests reuse it                                               |
| `npm run typecheck && npm run lint && npm run format:check` | the same static checks CI runs                                                                     |

**BUGGY mode.** Run the app with every seeded bug on and point the tests at it:

```bash
npm run build -w app && npm run start:buggy -w app
SKIP_WEB_SERVER=true npm run test:api
```

To enable only some bugs, start the app with `BUGGY=MIN_STAKE_REJECTED,HISTORY_PAGINATION_SKIP` instead. Global setup logs which bugs are on.

**Allure report.** After a run: `npm run report:allure -w autotests`, then `cd autotests && npx allure open allure-report`. The Playwright HTML report: `npm run report -w autotests`.

## Adding an API test

Example: opting out of the welcome bonus. Each layer lives in `autotests/src/features/<feature>/`.

1. **Model** (`models/bonus.models.ts`): a Zod schema of the response. Use `z.strictObject` so an extra field breaks the contract.

   ```ts
   export const BonusSchema = z.strictObject({
     id: z.number().int().positive(),
     status: z.enum(BonusStatus) /* … */,
   });
   export type Bonus = z.infer<typeof BonusSchema>;
   ```

2. **Client** (`clients/bonus.client.ts`): one method per endpoint, no logic, no `expect`.

   ```ts
   @step('POST /api/bonuses/{1}/opt-out')
   public optOut(token: string, bonusId: number): Promise<ApiResponse<Bonus>> {
     return this.post(`/api/bonuses/${bonusId}/opt-out`, BonusSchema, { token });
   }
   ```

3. **Service** (`features/setup/services/player.service.ts`): a setup scenario built from client calls, e.g. `createPlayerWithActiveBonus(realBalance, bonusAmount)`. Add one only when several tests need the same state.
4. **Fixture** (`src/fixtures/clients.fixture.ts` or `services.fixture.ts`): register a new client or service once; then export it from the feature's `index.ts`.
5. **Test** (`tests/api/bonus/bonus.api.spec.ts`): its own player, status and body checked, a message on every `expect`.

   ```ts
   import { expect, test } from '@fixtures';

   test(
     'opt-out forfeits the active bonus',
     { tag: ['@api', '@bonus'] },
     async ({ bonusClient, playerService }) => {
       const player = await playerService.createPlayerWithActiveBonus(10);

       const res = await bonusClient.optOut(player.token, player.bonus!.id);

       expect(res.status, 'Opt-out should respond 200 OK').toBe(HttpStatus.Ok);
       expect(res.data.status, 'Bonus should be forfeited').toBe(BonusStatus.Forfeited);
     },
   );
   ```

## Adding a UI test

1. **Page object** in `autotests/src/page-object/pages/` (or `components/`): extends `BasePage` (directly or through a shared parent page), private locators built from `data-testid`, actions with `@step`, checks named `…Should…` with `@assertion`. If an element has no `data-testid`, add one in `app/`.

   ```ts
   export class WalletPage extends BasePage {
     protected readonly path = '/wallet';
     private readonly _depositInput = this.byTestId('deposit-amount-input');
     // …
     @step('Deposit {0} EUR')
     public async deposit(amount: number): Promise<void> {
       /* fill + click */
     }

     @assertion('Real balance should be {0}')
     public async realBalanceShouldBe(amount: number): Promise<void> {
       /* expect(...) */
     }
   }
   ```

2. **Fixture** in `autotests/src/fixtures/pages.fixture.ts`: add `walletPage: async ({ page }, use) => use(new WalletPage(page))`. The same file provides `logInAs(player)` and `loggedInPlayer`, which log a test-API player in through the session cookie.
3. **Test** in `autotests/tests/ui/wallet/wallet.ui.spec.ts`: only fixtures and page-object calls.

   ```ts
   test(
     'deposit updates the balance',
     { tag: ['@ui', '@wallet'] },
     async ({ loggedInPlayer, walletPage }) => {
       await walletPage.open();
       await walletPage.deposit(25);
       await walletPage.realBalanceShouldBe(loggedInPlayer.wallet.realBalance + 25);
     },
   );
   ```

## Common errors

- **`ContractError: Response contract violated by POST /api/… (HTTP 200)`.** The body did not match the schema. The message lists the mismatched fields and the body. Either the app changed its contract (a bug, or the schema needs updating together with the app) or the schema is wrong. Do not loosen `z.strictObject` to make it pass.
- **`Expected a success body from …, got HTTP 400`.** The test read `.data` on an error response (or `.error` on a success). The message contains the server's error; check the setup.
- **ESLint in `tests/`:**
  - `Import test and expect from @fixtures.`: do not import from `@playwright/test`.
  - `Tests get clients, services and pages from fixtures instead of \`new\`.`: add a fixture.
  - `Locators belong in page objects…` / `Navigate through page objects, not page.goto()…`: move the code into a page object.
  - `playwright/expect-expect`: a test needs an `expect` or a `…Should…` call.
- **ESLint in `src/page-object/`:** `.first()`, `.last()`, `.nth()` are banned; use `.filter({ hasText })`.
- **ESLint everywhere:** missing return types, missing `public`/`private`, private members without `_`, type-only imports without `import type`.
- **Global setup fails with "is not running with TEST_MODE=true".** Something else is on `:3000`. Stop it or start the app with `npm run app:dev`.
