# Bug report: API run against the buggy build

The same API suite that is green on `main` was run against BetLab with every seeded bug turned on (`BUGGY=true`).
**45 tests: 40 passed, 5 failed.** Each failure is one seeded bug, and each bug was also reproduced by hand through the API (the requests and responses below come from that manual check).

![Allure: report failed, 5 of 45](allure-overview.png)

| Run         |                                                                                                                                                 |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Date        | 2026-12-01                                                                                                                                      |
| Build       | `0bfc90d` (`main`), `npm run build -w app`                                                                                                      |
| App         | `npm run start:buggy -w app` → `TEST_MODE=true BUGGY=true`, Next.js 15, SQLite `test.db`                                                        |
| Tests       | `SKIP_WEB_SERVER=true npm run test:api` (Playwright project `api`), Node.js 24                                                                  |
| Bugs on     | `GET /api/health` → `MIN_STAKE_REJECTED`, `HISTORY_PAGINATION_SKIP`, `WITHDRAWAL_IGNORES_WAGER`, `MULTI_VOID_LEG_LOST`, `CASHOUT_BONUS_TO_REAL` |
| Full report | [`playwright-report/`](playwright-report) (errors, steps and a trace for every failed test)                                                     |

To open the full report, clone the repository and run `npx playwright show-report docs/buggy-run/playwright-report`.
GitHub shows `index.html` as source code, not as a page.

## Summary

| ID                | Severity | Area       | Title                                                                   | Caught by                                                                                        |
| ----------------- | -------- | ---------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [BUG-01](#bug-01) | Critical | Wallet     | Withdrawal goes through while the bonus wager is not completed          | [`wallet.api.spec.ts:35`](../../autotests/tests/api/wallet/wallet.api.spec.ts#L35)               |
| [BUG-02](#bug-02) | Critical | Cash-out   | Cash-out credits the bonus-funded part of the stake to the real balance | [`cashout.api.spec.ts:70`](../../autotests/tests/api/cashout/cashout.api.spec.ts#L70)            |
| [BUG-03](#bug-03) | High     | Settlement | A void leg makes a multi LOST                                           | [`settlement.api.spec.ts:161`](../../autotests/tests/api/settlement/settlement.api.spec.ts#L161) |
| [BUG-04](#bug-04) | Medium   | Betting    | A stake of exactly the minimum 1.00 is rejected                         | [`bets.api.spec.ts:112`](../../autotests/tests/api/bets/bets.api.spec.ts#L112)                   |
| [BUG-05](#bug-05) | Medium   | History    | The 21st bet is missing from page 2 of the bet history                  | [`history.api.spec.ts:29`](../../autotests/tests/api/history/history.api.spec.ts#L29)            |

![Playwright: the 5 failed tests](playwright-failed.png)

---

## BUG-01

**Withdrawal goes through while the bonus wager is not completed**

|          |                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------ |
| Severity | Critical: real money leaves the wallet in breach of the bonus terms                              |
| Flag     | `WITHDRAWAL_IGNORES_WAGER`, [`wallet.service.ts`](../../app/src/domain/wallet/wallet.service.ts) |
| Test     | Wallet API › withdrawal is blocked while the bonus wager is not completed                        |

**Preconditions:** a player with 50.00 EUR real balance and an ACTIVE welcome bonus of 20.00 (wager x5 = 100.00, progress 0).

**Steps**

1. `POST /api/wallet/withdraw` with `{"amount": 10}`.

**Expected:** `400 Bad Request`, `{"error": {"code": "WITHDRAWAL_BLOCKED_BY_WAGER", ...}}`, balances unchanged.

**Actual:** `200 OK`, the money is withdrawn:

```json
{ "data": { "currency": "EUR", "realBalance": 40, "bonusBalance": 20, "totalBalance": 60 } }
```

![Playwright: expected 400, received 200](playwright-failure-detail.png)

---

## BUG-02

**Cash-out credits the bonus-funded part of the stake to the real balance**

|          |                                                                                                    |
| -------- | -------------------------------------------------------------------------------------------------- |
| Severity | Critical: bonus money becomes withdrawable real money (bet with bonus, cash out at once, withdraw) |
| Flag     | `CASHOUT_BONUS_TO_REAL`, [`cashout.ts`](../../app/src/domain/betting/cashout.ts)                   |
| Test     | Cash-out API › cash-out money goes back to real and bonus balance like the stake                   |

**Preconditions:** a player with 5.00 EUR real balance and an ACTIVE bonus of 20.00; an open event, HOME at 2.10.

**Steps**

1. `POST /api/bets` single, stake 8.00 on HOME → the stake is split `stakeReal: 5`, `stakeBonus: 3`, `cashoutAmount: 7.2`.
2. `POST /api/bets/{id}/cashout` → `CASHED_OUT`, payout 7.20.
3. `GET /api/wallet`.

**Expected:** the payout goes back in the same proportion as the stake: 5/8 of 7.20 = 4.50 to real, 3/8 = 2.70 to bonus.

```json
{ "currency": "EUR", "realBalance": 4.5, "bonusBalance": 19.7, "totalBalance": 24.2 }
```

**Actual:** all 7.20 goes to the real balance; 2.70 of bonus money became real money.

```json
{ "currency": "EUR", "realBalance": 7.2, "bonusBalance": 17, "totalBalance": 24.2 }
```

---

## BUG-03

**A void leg makes a multi LOST**

|          |                                                                                     |
| -------- | ----------------------------------------------------------------------------------- |
| Severity | High: the player loses a bet that should win, and it is settled before its last leg |
| Flag     | `MULTI_VOID_LEG_LOST`, [`payout.ts`](../../app/src/domain/betting/payout.ts)        |
| Test     | Settlement API › a void leg in a multi counts as odds 1.0                           |

**Preconditions:** a player with 50.00 EUR; two open events.

**Steps**

1. `POST /api/bets` multi, stake 10.00: event 1 DRAW at 3.40 + event 2 HOME at 2.10 (total odds 7.14).
2. `POST /api/test/events/{event1}/settle` with `{"result": "VOID"}`.
3. `GET /api/bets/{id}`.

**Expected:** the void leg counts as odds 1.0. The multi stays OPEN until event 2 is settled; if HOME wins, the bet is WON with payout 10 × 1.0 × 2.10 = 21.00.

**Actual:** settling the void event settles the multi at once (`settledBetIds: [517]`) as LOST with payout 0, while the second leg is still pending:

```json
{
  "status": "LOST",
  "payout": 0,
  "legs": [
    { "outcome": "DRAW", "odds": 3.4, "result": "VOID" },
    { "outcome": "HOME", "odds": 2.1, "result": "PENDING" }
  ]
}
```

---

## BUG-04

**A stake of exactly the minimum 1.00 is rejected**

|          |                                                                             |
| -------- | --------------------------------------------------------------------------- |
| Severity | Medium: a valid bet cannot be placed; boundary value                        |
| Flag     | `MIN_STAKE_REJECTED`, [`limits.ts`](../../app/src/domain/betting/limits.ts) |
| Test     | Bets API › stake of exactly the minimum 1.00 is accepted                    |

**Preconditions:** a player with 10.00 EUR; an open event. Stake limits are 1.00–1000.00, both inclusive.

**Steps**

1. `POST /api/bets` single, stake 1.00 on HOME.

**Expected:** `201 Created`, the bet is open with stake 1.00, real balance 9.00.

**Actual:** `400 Bad Request`; the error itself shows the stake is equal to the minimum:

```json
{
  "error": {
    "code": "STAKE_BELOW_MIN",
    "message": "Stake is outside the allowed limits",
    "details": { "stake": 1, "min": 1, "max": 1000 }
  }
}
```

---

## BUG-05

**The 21st bet is missing from page 2 of the bet history**

|          |                                                                                          |
| -------- | ---------------------------------------------------------------------------------------- |
| Severity | Medium: a bet disappears from the player's history (the bet and the money are intact)    |
| Flag     | `HISTORY_PAGINATION_SKIP`, [`pagination.ts`](../../app/src/domain/history/pagination.ts) |
| Test     | Bet history API › 21 bets split into a full first page and one bet on the second         |

**Preconditions:** a player with 100.00 EUR; one open event. Page size is 20, newest first.

**Steps**

1. Place 21 single bets of 2.00, one after another (ids 518…538).
2. `GET /api/bets?page=1`, then `GET /api/bets?page=2`.

**Expected:** page 1 holds bets 538…519; page 2 holds the oldest bet, 518.

**Actual:** page 1 is correct and reports `total: 21, totalPages: 2`, but page 2 is empty; bet 518 is not shown anywhere:

```json
{ "page": 2, "total": 21, "totalPages": 2, "items": [] }
```
