# BetLab QA Framework

[![CI](https://github.com/mihayru/bet_lab/actions/workflows/ci.yml/badge.svg)](https://github.com/mihayru/bet_lab/actions/workflows/ci.yml)
[![Allure Report](https://img.shields.io/badge/Allure-report-orange)](https://mihayru.github.io/bet_lab/)

Мини-букмекер **BetLab** и тестовый фреймворк для него в одном монорепозитории.
Приложение маленькое, но в нём есть доменная логика, где ошибка стоит денег: порядок списания real → bonus, вейджер, расчёт ставок, лимиты, пагинация истории.
В приложение заложены баги, которые включаются флагом `BUGGY=true`, и для каждого бага есть тест, который его ловит.

> Статус: черновик. Готовы приложение (auth, кошелёк, бонус, события, single-ставки, расчёт, история), тестовый API, база фреймворка и первые API-тесты. План — в разделе [Roadmap](#roadmap).

## Быстрый старт

Нужен Node.js 20.18+.

```bash
npm install
npx playwright install chromium
npm run test:api
```

`test:api` сам создаёт тестовую базу, собирает и запускает приложение в test-режиме (Playwright `webServer`), а потом прогоняет тесты.
Если приложение уже запущено на `:3000` (например, через `npm run app:dev`), Playwright использует его.

Посмотреть приложение руками: `npm run app:dev` → http://localhost:3000, демо-игрок `demo@betlab.dev` / `Password1`.

## Структура

```
├── app/                         # BetLab: Next.js 15 + Prisma 6 + SQLite
│   ├── prisma/                  # схема и сиды
│   └── src/
│       ├── app/                 # страницы и API-роуты (/api/*, /api/test/*)
│       ├── domain/<feature>/    # доменная логика: чистые функции + *.service.ts
│       └── lib/                 # конверт ответа, ошибки, деньги, флаги багов
├── autotests/
│   ├── src/
│   │   ├── base/                # HttpClientBase, ApiResponse (Zod-конверт), BasePage
│   │   ├── configs/             # env (валидируется Zod), global setup
│   │   ├── features/<feature>/  # clients/, models/, services/, index.ts
│   │   ├── fixtures/            # clients, services → test / expect
│   │   ├── page-object/         # pages/, components/
│   │   ├── shared/              # enums, общие Zod-схемы
│   │   └── utils/               # генераторы данных, @step / @assertion, логгер
│   ├── tests/api/<feature>/*.api.spec.ts
│   ├── tests/ui/<feature>/*.ui.spec.ts
│   └── playwright.config.ts     # проекты: api, desktop, mobile
├── docs/conventions.md          # правила кода (они же подключены в CLAUDE.md)
└── CLAUDE.md
```

Как это устроено:

- **Клиент** описывает эндпоинт и схему ответа. `HttpClientBase` отправляет запрос и прогоняет тело через Zod: успех — `{ data: <schema> }`, ошибка — `{ error: { code, message } }`. Если тело не совпало со схемой, тест падает с `ContractError` и показывает, какое поле не совпало.
- **Сервис** собирает сценарий из вызовов клиентов, например `playerService.createPlayerWithActiveBonus(50)`.
- **Фикстуры** отдают клиенты и сервисы тестам. Тесты не создают объекты через `new`, не используют локаторы и не вызывают `page.goto()` — это проверяет ESLint.

## Приложение

| Модуль     | Что умеет                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Auth       | регистрация, логин, JWT (Bearer или httpOnly-cookie)                                             |
| Wallet     | реальный и бонусный баланс, фейковый депозит, вывод; вывод заблокирован, пока не отыгран вейджер |
| Bonus      | приветственный бонус €20, вейджер x5, opt-in / opt-out, срок 7 дней                              |
| Events     | матчи с рынком 1X2, коэффициенты из сидов, смена коэффициента → `ODDS_CHANGED`                   |
| Bet slip   | single-ставки, лимиты €1.00–€1000.00, списание real → bonus                                      |
| Settlement | Won / Lost / Void через тестовый API, выплата возвращается пропорционально источнику ставки      |
| History    | фильтр по статусу, пагинация по 20, сортировка от новых к старым                                 |

### Тестовый API

Работает только при `TEST_MODE=true`, в остальных случаях отвечает 404.

| Метод и путь                       | Назначение                                              |
| ---------------------------------- | ------------------------------------------------------- |
| `POST /api/test/reset`             | удалить игроков и ставки, восстановить сидовые события  |
| `POST /api/test/players`           | создать игрока с нужным балансом и бонусом, вернуть JWT |
| `POST /api/test/events`            | создать отдельное событие с заданными коэффициентами    |
| `POST /api/test/events/:id/settle` | рассчитать событие: `HOME` / `DRAW` / `AWAY` / `VOID`   |
| `PATCH /api/test/selections/:id`   | изменить коэффициент исхода                             |
| `GET /api/health`                  | статус, test-режим, список включённых багов             |

## Тесты

| Уровень | Где                                      | Сейчас | Цель  |
| ------- | ---------------------------------------- | ------ | ----- |
| Unit    | `app/src/domain/**/test` (Vitest)        | —      | ~15   |
| API     | `autotests/tests/api` (Playwright + Zod) | 7      | 25–30 |
| UI E2E  | `autotests/tests/ui` (desktop + mobile)  | —      | 8–10  |

Готовые API-тесты:

- **Auth:** регистрация с проверкой выданного токена через `/me`; логин; дубликат email без учёта регистра → 409 `EMAIL_TAKEN`; неверный пароль → 401 `INVALID_CREDENTIALS`.
- **Wallet:** депозит; вывод; вывод при неотыгранном вейджере → 400 `WITHDRAWAL_BLOCKED_BY_WAGER`, балансы не меняются.

## CI

| Workflow                                   | Когда запускается          | Что делает                                                                                                                                                       |
| ------------------------------------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](.github/workflows/ci.yml)       | push в `main`, PR, вручную | type-check, lint, проверка форматирования, API-тесты; Allure-отчёт с `main` публикуется на [GitHub Pages](https://mihayru.github.io/bet_lab/), в PR — артефактом |
| [`buggy.yml`](.github/workflows/buggy.yml) | только вручную             | те же API-тесты против приложения с `BUGGY=true` (или списком багов); тесты из таблицы ниже должны упасть                                                        |

При падении тестов к прогону прикладываются `playwright-report` и `test-results` с трейсами.
Allure-отчёт локально: `npm run report:allure -w autotests`, открыть: `cd autotests && npx allure open allure-report`.

## Заложенные баги

Запуск: `npm run build -w app && npm run start:buggy -w app`, затем `SKIP_WEB_SERVER=true npm run test:api`.
То же самое в CI: workflow `Buggy` → Run workflow.
Можно включить только часть багов: `BUGGY=MIN_STAKE_REJECTED,HISTORY_PAGINATION_SKIP`.

| Баг (`app/src/lib/bugs.ts`) | Что ломается                                  | Тест, который ловит                                                                    |
| --------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------- |
| `WITHDRAWAL_IGNORES_WAGER`  | вывод проходит при неотыгранном вейджере      | `wallet.api.spec.ts` › withdrawal is blocked while the bonus wager is not completed ✅ |
| `MIN_STAKE_REJECTED`        | ставка ровно на минимальный лимит отклоняется | _запланирован_: betting API, граница min                                               |
| `HISTORY_PAGINATION_SKIP`   | на 21-й ставке пагинация теряет запись        | _запланирован_: history API, порог 20 / 21                                             |
| `MULTI_VOID_LEG_LOST`       | void-нога в экспрессе считается проигрышем    | _запланирован_: unit `settleLegs` + settlement API (после multi)                       |
| _кэшаут на бонусные деньги_ | зачисляется на реальный баланс                | _запланирован вместе с кэшаутом_                                                       |

## Roadmap

- [x] BetLab: auth, кошелёк, бонус, события, single-ставки, расчёт, история, сиды, тестовый API, `data-testid`
- [x] Монорепо, ESLint (с правилами конвенций), Prettier, Husky + lint-staged
- [x] Базовые классы: HTTP-клиент, Zod-конверт ответа, BasePage, `@step` / `@assertion`
- [x] Фикстуры клиентов и сервиса создания игрока
- [x] Первые API-тесты: auth и кошелёк
- [ ] API: ставки, расчёт, бонусы, история
- [ ] Multi-ставки и кэшаут в приложении
- [ ] Unit-тесты доменной логики (Vitest)
- [ ] Page objects и UI E2E (desktop + mobile)
- [x] GitHub Actions: type-check, lint, проверка форматирования, API-тесты, Allure → GitHub Pages, ручной workflow `buggy`
- [ ] CI: unit-тесты и UI matrix (desktop + mobile), когда появятся сами тесты
- [ ] `docs/`: стратегия, онбординг, ai-usage
