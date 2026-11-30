# BetLab Mobile

A small iOS and Android client for the same BetLab API that the website uses.
It exists to be tested: E2E flows in [Maestro](https://maestro.dev) (see [E2E flows](#e2e-flows-maestro)) check the same backend through a native app that Playwright checks through the website.
The app is a test target, not a product: simple, predictable and easy to automate.

> **BetLab Mobile vs the `mobile` Playwright project.**
> `autotests/playwright.config.ts` has a project called `mobile`: that is the **website** in a phone-sized browser window.
> BetLab Mobile is a separate **native app** (Expo / React Native) in this folder. It is not run by Playwright.

![Events](docs/events.png) ![Bet slip after ODDS_CHANGED](docs/bet-slip-odds-changed.png) ![My bets](docs/my-bets.png) ![Wallet with the keyboard open](docs/wallet-keyboard.png)

## What it does

The same as the website, in a mobile layout: tabs **Events**, **My bets** and **Wallet**, log in, sign up, log out.

- **Session.** The token from `POST /api/auth/login|register` is stored on the device and sent as `Authorization: Bearer`. After sign-up the app opens the wallet, after log-in the events. A `401` on any request that carried a token ends the session and opens the log-in screen ("Your session has ended").
- **No cookies.** The API also sets a session cookie for the website. The app sends every request with `credentials: 'omit'`, so the cookie is neither stored nor sent, and logging out is simply forgetting the token.
- **Events and bet slip.** Open events with 1X2 odds. Tapping a price adds it to the slip, tapping it again removes it, another price of the same event replaces it. One pick is a single, two or more a multi. The slip shows total odds and potential payout with the same rounding as `app/src/components/BetSlip.tsx`.
- **My bets.** History by pages of 20 with a status filter; an open bet has a **Cash out €X** button.
- **Wallet.** Real, bonus and total balance, deposit, withdrawal, bonuses with wager progress, **Opt in** / **Opt out**.
- Real and bonus balance are in the header of every tab and are re-read after every money operation.
- Money rules (limits, wager, settlement) are checked by the API only. The app shows the API `message` and, as a separate element, the error `code`.
- Lists refresh with pull-to-refresh.

Two rules that the website does not have:

- After `ODDS_CHANGED` the app re-reads the events and puts the current odds into the slip, so the same bet can be sent again with one more tap.
- If the API cannot be reached, the error says which address the app is calling: `Cannot reach the BetLab API at http://localhost:3000. Check that the backend is running.` (code `NETWORK_ERROR`).

## Requirements

- Node.js 20.18+ (CI uses 24).
- iOS: macOS with Xcode and an iOS simulator; CocoaPods (`pod`).
- Android: Android Studio with the Android SDK, an emulator image and JDK 17. _Not verified: there was no Android SDK on the machine where the app was built (see [Known limitations](#known-limitations))._

No Expo account and no EAS: everything is built and run locally.

## Run the backend in test mode

From the repository root:

```bash
npm install
npm run app:dev
```

This starts the API on `http://localhost:3000` with the test database and the test API (`/api/test/*`) enabled.
The simulator reaches it as `localhost`, the Android emulator as `10.0.2.2`.

## Run the app

`mobile/` is a separate npm package (not a root workspace: React Native needs its own React version).

```bash
cd mobile
npm install
```

### iOS simulator

```bash
npx expo start
```

and in a second terminal:

```bash
npx expo run:ios --device "<simulator name or UDID>" --no-bundler
```

`expo run:ios` generates `ios/` (Continuous Native Generation), runs `pod install`, builds a standalone debug app with the bundle id `io.github.mihayru.betlab`, installs it and opens it. It is **not** Expo Go, so Maestro can start it with `launchApp: io.github.mihayru.betlab`.

A release build (JS bundle inside the app, no Metro needed):

```bash
npx expo run:ios --configuration Release --device "<simulator name or UDID>" --no-bundler
```

If `pod install` fails with `Unicode Normalization not appropriate for ASCII-8BIT`, the terminal is not using a UTF-8 locale: `export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` and run again.

### Android emulator

_Not verified (no Android SDK on the build machine):_

```bash
npx expo start
npx expo run:android --no-bundler
```

## API address

The app calls `EXPO_PUBLIC_API_URL`. If it is not set:

| Platform | Default                 |
| -------- | ----------------------- |
| iOS      | `http://localhost:3000` |
| Android  | `http://10.0.2.2:3000`  |

`EXPO_PUBLIC_*` variables are inlined into the JS bundle when it is built, so set the variable for both Metro and a release build:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.10:3000 npx expo start
```

Plain HTTP to a local backend:

- **iOS**: `NSAllowsLocalNetworking` in `app.json` (`ios.infoPlist`) lets App Transport Security accept HTTP to local addresses in debug and release builds.
- **Android**: release builds block cleartext HTTP by default, so the local config plugin [`plugins/with-cleartext-traffic.js`](plugins/with-cleartext-traffic.js) sets `android:usesCleartextTraffic="true"`.

## Token storage and `clearState`

The token is stored in **AsyncStorage** (`@react-native-async-storage/async-storage`), not in the iOS Keychain (`expo-secure-store`).

Maestro's `launchApp` with `clearState: true` clears the app's data. AsyncStorage lives in the app's data container on both platforms, so after `clearState` the app always opens logged out.
The iOS Keychain is stored outside the app's data and survives `clearState` (Maestro has a separate `clearKeychain` option for it). With `expo-secure-store` a test that only uses `clearState` would start logged in on iOS and logged out on Android.

The trade-off: AsyncStorage is not encrypted. For a test target that runs against a local backend with test players, predictable state wins; a production app should keep the token in the Keychain / Keystore.

## Automation notes

- Every interactive element and every asserted value has a `testID`. Where the website has a `data-testid` for the same thing, the name is the same.
- React Native has no `data-*` attributes, so the entity id is part of the `testID`: `event-card-<eventId>`, `odds-button-<eventId>-<OUTCOME>`, `bet-row-<betId>`, `bonus-card-<bonusId>`. A test creates its own event through the test API, knows its id and finds the button without searching by text.
- An API error is two elements: `<prefix>` (message) and `<prefix>-code` (code), for example `bet-slip-error` and `bet-slip-error-code`.
- **Nested `testID`s.** A `Pressable` is one accessibility element, and on iOS it merges its children; their `testID`s are lost ([Maestro: React Native](https://docs.maestro.dev/get-started/supported-platform/react-native)). So buttons contain only their title text, without a `testID` of its own, and values are never put inside a button. The button's text is its accessible label: the odds button's text is the price (`2.10`), the cash-out button's text is `Cash out €4.50`.
- Disabled buttons have `accessibilityState.disabled`; selected odds and the active history filter have `accessibilityState.selected`. A button is disabled while its request runs, and a second tap during a request is ignored (a ref guard, not only the disabled look).
- When a form field gets focus, the screen scrolls until the whole form, including its submit button, is above the keyboard.
- Log-in and sign-up fields have autofill turned off (`autoComplete="off"`, `textContentType="none"`), otherwise iOS shows its strong-password overlay over the password field.
- Messages (success / error) are cleared when you leave the tab, so a stale message never sits next to a new operation.
- Amount fields accept a decimal comma (`12,50`): some iOS locales show `,` on the decimal pad.

## testID reference

`<id>` is the entity id from the API. `<OUTCOME>` is `HOME`, `DRAW` or `AWAY`. `<STATUS>` is `ALL`, `OPEN`, `WON`, `LOST`, `VOID` or `CASHED_OUT`.

### Header and tabs (every tab)

| testID                 | Element                                 |
| ---------------------- | --------------------------------------- |
| `header`               | header bar                              |
| `header-real-balance`  | real balance, `€86.50`                  |
| `header-bonus-balance` | bonus balance, `+€20.00 bonus`          |
| `logout-button`        | Log out (logged in)                     |
| `login-link`           | Log in (guest)                          |
| `register-link`        | Sign up (guest)                         |
| `nav-events`           | Events tab                              |
| `nav-history`          | My bets tab                             |
| `nav-wallet`           | Wallet tab                              |
| `login-required`       | "You need to be logged in" card (guest) |
| `login-required-link`  | its Log in button                       |

### Log in / Sign up

| testID                 | Element                                |
| ---------------------- | -------------------------------------- |
| `auth-screen`          | screen (scroll view)                   |
| `auth-form`            | form card                              |
| `auth-title`           | `Log in` / `Create account`            |
| `auth-session-expired` | "Your session has ended" (after a 401) |
| `auth-email-input`     | email                                  |
| `auth-password-input`  | password                               |
| `auth-password-hint`   | password rules (sign-up only)          |
| `auth-error`           | API error message                      |
| `auth-error-code`      | API error code                         |
| `auth-submit-button`   | Log in / Sign up                       |
| `auth-switch-link`     | link to the other form                 |

### Events

| testID                       | Element                                                     |
| ---------------------------- | ----------------------------------------------------------- |
| `events-list`                | scroll view with pull-to-refresh                            |
| `events-loading`             | "Loading events…"                                           |
| `events-empty`               | "No open events."                                           |
| `events-error`               | error message (API or `NETWORK_ERROR`)                      |
| `events-error-code`          | error code                                                  |
| `event-card-<id>`            | event card                                                  |
| `event-league-<id>`          | league                                                      |
| `event-name-<id>`            | `Home vs Away`                                              |
| `event-start-time-<id>`      | start time                                                  |
| `odds-button-<id>-<OUTCOME>` | price button; text is the odds, `selected` when in the slip |
| `bet-slip-bar`               | slip bar at the bottom                                      |
| `bet-slip-count`             | number of picks                                             |
| `bet-slip-toggle`            | Open slip                                                   |

### Bet slip (modal)

| testID                                 | Element                           |
| -------------------------------------- | --------------------------------- |
| `bet-slip`                             | screen (scroll view)              |
| `bet-slip-close`                       | Close                             |
| `bet-slip-empty`                       | "Tap on odds to add a selection." |
| `bet-slip-selection-<eventId>`         | pick row (one per event)          |
| `bet-slip-selection-event-<eventId>`   | event name                        |
| `bet-slip-selection-outcome-<eventId>` | `HOME` / `DRAW` / `AWAY`          |
| `bet-slip-selection-odds-<eventId>`    | odds of the pick                  |
| `bet-slip-remove-selection-<eventId>`  | Remove                            |
| `bet-slip-bet-type`                    | `Single` / `Multi (n)`            |
| `bet-slip-total-odds`                  | total odds                        |
| `bet-slip-stake-input`                 | stake                             |
| `bet-slip-potential-payout`            | potential payout                  |
| `bet-slip-error`                       | API error message                 |
| `bet-slip-error-code`                  | API error code                    |
| `bet-slip-place-button`                | Place bet (logged in)             |
| `bet-slip-login-prompt`                | "Log in to place a bet." (guest)  |
| `bet-slip-login-link`                  | its Log in button                 |
| `bet-slip-success`                     | `Single placed: €5.00 @ 3.60`     |
| `bet-slip-success-bet-id`              | `Bet #210`                        |

Picks are keyed by **event** id, not selection id: the slip holds one pick per event, and a test knows the event id it created.

### My bets

| testID                                                           | Element                                     |
| ---------------------------------------------------------------- | ------------------------------------------- |
| `history-screen`                                                 | scroll view with pull-to-refresh            |
| `history-status-filter-<STATUS>`                                 | status filter chip, `selected` when active  |
| `history-error` / `history-error-code`                           | load error                                  |
| `history-empty`                                                  | "No bets yet."                              |
| `bet-row-<id>`                                                   | bet row                                     |
| `bet-row-event-<id>`                                             | event names                                 |
| `bet-row-type-<id>`                                              | `SINGLE` / `MULTI`                          |
| `bet-row-outcome-<id>`                                           | outcomes                                    |
| `bet-row-odds-<id>`                                              | total odds                                  |
| `bet-row-stake-<id>`                                             | stake                                       |
| `bet-row-payout-<id>`                                            | `to win €X` / `paid €X`                     |
| `bet-row-status-<id>`                                            | `OPEN`, `WON`, `LOST`, `VOID`, `CASHED OUT` |
| `bet-row-cashout-button-<id>`                                    | `Cash out €X` (open bets only)              |
| `bet-row-cashout-error-<id>` / `bet-row-cashout-error-<id>-code` | cash-out error                              |
| `history-pagination`                                             | pagination bar                              |
| `history-prev-page` / `history-next-page`                        | Previous / Next                             |
| `history-page-indicator`                                         | `Page 1 of 2`                               |
| `history-total`                                                  | `21 bets`                                   |

### Wallet

| testID                               | Element                                    |
| ------------------------------------ | ------------------------------------------ |
| `wallet-screen`                      | scroll view with pull-to-refresh           |
| `wallet-real-balance`                | real balance                               |
| `wallet-bonus-balance`               | bonus balance                              |
| `wallet-total-balance`               | total                                      |
| `wallet-success`                     | `Deposit successful`, `Bonus activated`, … |
| `wallet-error` / `wallet-error-code` | API error                                  |
| `deposit-form`                       | deposit card                               |
| `deposit-amount-input`               | amount                                     |
| `deposit-submit-button`              | Deposit                                    |
| `withdraw-form`                      | withdrawal card                            |
| `withdraw-amount-input`              | amount                                     |
| `withdraw-submit-button`             | Withdraw                                   |
| `bonus-list`                         | bonus section                              |
| `bonus-empty`                        | "No bonuses."                              |
| `bonus-card-<id>`                    | bonus card                                 |
| `bonus-title-<id>`                   | `Welcome bonus €20.00`                     |
| `bonus-status-<id>`                  | `AVAILABLE`, `ACTIVE`, …                   |
| `bonus-expires-<id>`                 | expiry date (active bonus)                 |
| `bonus-wager-progress-<id>`          | `€0.00 / €100.00` (active bonus)           |
| `bonus-opt-in-button-<id>`           | Opt in                                     |
| `bonus-opt-out-button-<id>`          | Opt out                                    |

## E2E flows (Maestro)

[`maestro/`](maestro) holds the end-to-end flows. Each flow prepares its own data through the test API (a player with a given balance and bonus, its own event with given odds), so flows do not depend on seeds or on each other.

| Flow                                     | Tags               | Checks                                                                                          |
| ---------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------- |
| `flows/auth/sign-up.yaml`                | `auth`, `smoke`    | sign-up opens the wallet: €0.00 and an available welcome bonus                                  |
| `flows/auth/log-in-and-out.yaml`         | `auth`, `smoke`    | wrong password → `INVALID_CREDENTIALS`; login shows the balance; logout survives a restart      |
| `flows/betting/single-bet.yaml`          | `betting`, `smoke` | pick, slip maths, placement, balance in the header, the bet in My bets                          |
| `flows/betting/multi-bet.yaml`           | `betting`          | two events make a multi, another price of the same event replaces the pick, total odds, payout  |
| `flows/betting/odds-changed.yaml`        | `betting`          | odds moved through the test API → `ODDS_CHANGED`, the slip takes the new odds, second try works |
| `flows/history/cash-out.yaml`            | `history`, `smoke` | a bet placed through the API is cashed out for 90% of the stake, status and balance change      |
| `flows/wallet/deposit-and-withdraw.yaml` | `wallet`, `smoke`  | deposit and withdrawal update the wallet and the header                                         |
| `flows/wallet/bonus-opt-in.yaml`         | `wallet`, `bonus`  | opt-in credits the bonus; withdrawal is then `WITHDRAWAL_BLOCKED_BY_WAGER`                      |

Run them (backend on `:3000` in test mode, the app installed on a booted simulator; a release build is the most stable target):

```bash
maestro test maestro                                   # every flow
maestro test --include-tags smoke maestro              # smoke only
maestro test maestro/flows/betting/odds-changed.yaml   # one flow
maestro --device <UDID> test maestro                   # a specific simulator
```

On failure Maestro saves a screenshot and the view hierarchy to `~/.maestro/tests/<date>/`.

### A recorded run

The last full run on the iOS simulator (iPhone 16 Pro, iOS 18.5, release build, Maestro 2.13.0): 8 of 8 flows passed in 3 min 47 s.
The full step-by-step report is [`docs/maestro/report.html`](docs/maestro/report.html): download it and open it in a browser (GitHub shows HTML as source).

<img src="docs/maestro/odds-changed.gif" alt="Maestro runs the odds-changed flow" width="300" align="right">

The clip on the right is `flows/betting/odds-changed.yaml` from that run, at real speed: the flow picks a price on its own event, enters a stake, moves the odds through the test API, taps **Place bet**, sees `ODDS_CHANGED` with the new odds already in the slip, and places the bet on the second tap.

![Maestro HTML report: 8 of 8 flows passed](docs/maestro/report.png)

<br clear="right">

How these files were made:

```bash
# screen recording of the simulator while the flows run (stop it with Ctrl+C)
xcrun simctl io <UDID> recordVideo --codec=h264 run.mp4
# the flows with an HTML report
maestro --device <UDID> test --format html-detailed --output report.html maestro
# the GIF: 9.5 s of the recording, 8 fps, 300 px wide
ffmpeg -ss 85.5 -t 9.5 -i run.mp4 -vf "fps=8,scale=300:-1:flags=lanczos,palettegen=max_colors=96" palette.png
ffmpeg -ss 85.5 -t 9.5 -i run.mp4 -i palette.png -lavfi "fps=8,scale=300:-1:flags=lanczos [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=4" odds-changed.gif
```

The recording itself is not committed (about 100 MB for 4 minutes).

How the flows are built:

- `scripts/api.js` is the only place that calls the test API; the other scripts (`create-player.js`, `create-event.js`, `place-bet.js`, `set-odds.js`) use it through `output.api` and put their results into `output` (`output.player.email`, `output.event.id`, …). The scripts run on the host, so the API is `http://localhost:3000` (override with `-e API_URL=…`).
- `subflows/log-in.yaml` starts the app with `clearState: true` and logs in as `output.player`.
- Events created by a flow start in a minute, so they are at the top of the Events list, and `onFlowComplete` settles them as `VOID` (`scripts/void-events.js`), so they do not pile up.
- Elements are found by `testID` only, never by text: `odds-button-${output.event.id}-HOME`, `bet-row-status-${output.bet.id}`.

Lessons from making them stable (kept as comments in the flows):

- Wait for the screen to settle (`waitForAnimationToEnd`) after anything that moves it: navigation after login, the keyboard closing after a submit, the form scrolling above the keyboard. Maestro reads coordinates from the hierarchy; a tap aimed at a moving screen can hit a keyboard key or a tab.
- `scrollUntilVisible` with `centerElement: true`: an element half hidden behind the tab bar counts as visible, and its tap lands on a tab.

## Checks

```bash
npm run typecheck
npm run lint
npm test               # Vitest: slip maths (total odds, payout, picks) and formatting
npm run bundle:ios     # JS bundle for iOS, the same as a release build embeds
npm run bundle:android
```

The [`Mobile`](../.github/workflows/mobile.yml) workflow runs the same commands when `mobile/` changes. Formatting is checked by the root `npm run format:check` (root Prettier config). Screens have no unit tests: the Maestro flows below cover them.

## Structure

```
mobile/
├── app.json                 # name, bundle id / package, scheme betlab, ATS, plugins
├── plugins/                 # local config plugin: cleartext HTTP on Android
├── docs/                    # screenshots; maestro/: HTML report, its screenshot and a GIF of a run
├── maestro/                 # E2E flows: config.yaml, flows/, subflows/, scripts/ (test API calls)
└── src/
    ├── app/                 # Expo Router: (tabs)/index, history, wallet; login, register, slip (modal)
    ├── api/                 # fetch client (envelope, errors, NETWORK_ERROR) and DTO types
    ├── session/             # SessionProvider: token, user, wallet, 401 handling; token storage
    ├── betting/             # slip.ts (pure functions + tests), SportsbookProvider (events + slip)
    ├── components/          # Button, TextField, Screen, FormCard, cards, header, messages
    └── lib/                 # formatting, single-flight hook
```

## Known limitations

- **Android was not run.** There was no Android SDK or emulator on the build machine. The Android JS bundle is built (locally and in CI) and `expo prebuild` output was checked for the cleartext flag, but no screen was opened on Android.
- **Maestro flows run on iOS only so far.** On the iOS simulator Maestro sees every `testID`, including containers like `event-card-<id>`. On Android they have not been run.
- **Keyboard handling on Android** follows Expo's keyboard guide for SDK 58 but was not tried on a device.
- The app icon and splash image are the Expo template defaults.
- No dark/light switch, animations, localisation or push notifications: not needed for a test target.
