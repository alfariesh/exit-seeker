<p align="center"><img src="docs/brand/banner-1200x600.png" alt="Exit" width="720"></p>

# Exit

**Exit shows what your Solana tokens are really worth if you sell right now, and wakes you up when the way out is
closing.**

Every wallet shows *paper value*: price × balance. For thinly traded ("long tail") tokens that number is fiction —
selling moves the price, and sometimes nobody is left to sell to. Exit is a native Android app for the Solana Seeker
that puts the estimated **exit value** next to the paper value for every token you hold, explains the gap, watches
the liquidity behind each position, rings a loud full-screen **alarm** when it drains, and sells in one signed
transaction when it matters.

Built for the Superteam Earn hackathon *Long Tail: Seeker Mobile Apps with CoinGecko Data* (Seeker track).
Data by [CoinGecko API](https://www.coingecko.com/en/api/?utm_source=exit&utm_medium=referral).

| | |
|---|---|
| **Demo video** | [youtu.be/48ZTtkyfpqI](https://youtu.be/48ZTtkyfpqI) (2 min 35 s, real screen recordings from a Galaxy S23+ on mainnet) |
| **Download** | [exit-1.0.1.apk](https://github.com/alfariesh/exit-seeker/releases/download/v1.0.1/exit-1.0.1.apk) (Android 7+, arm64, 52 MB) — [release page](https://github.com/alfariesh/exit-seeker/releases/tag/v1.0.1) |
| **APK SHA-256** | `f9339b182a4fa5e38b93a0b1c4019b249d89eb48f8b8761d9249139b016a1980` |
| **Backend** | `https://exit-api.alfarieshsalman.workers.dev` (Cloudflare Worker, Solana mainnet) |
| **Licence** | Apache 2.0 |

## Screenshots

<table>
  <tr>
    <td><img src="docs/screenshots/01-portfolio.png" width="200" alt="Portfolio: paper value and exit value per token"></td>
    <td><img src="docs/screenshots/02-token.png" width="200" alt="Token detail: grade, door signals and chart"></td>
    <td><img src="docs/screenshots/03-alarm.png" width="200" alt="Full-screen liquidity alarm (simulated)"></td>
    <td><img src="docs/screenshots/05-exit.png" width="200" alt="Exit screen with a live Jupiter quote"></td>
  </tr>
  <tr>
    <td>Portfolio: paper value next to exit value, with a grade per token</td>
    <td>Token detail: why the grade, liquidity, holders, PnL, chart</td>
    <td>The alarm over the lock screen (a <em>simulated</em> liquidity drop)</td>
    <td>Exit: a live quote, then one signature in your wallet</td>
  </tr>
</table>

Real screenshots from a Galaxy S23+ running the release APK. More, including the home-screen widget and the Alarms
tab, in [`docs/screenshots/`](docs/screenshots/).

## Try it in two minutes

1. Install the APK above and open it. It needs no account and no dev server.
2. **No funds needed:** tap *Explore a sample wallet* on the Welcome screen. Three public mainnet wallets that hold
   long-tail tokens open with live data, from liquid positions to tokens with no exit at all.
3. **Wallet flow:** tap *Connect wallet*, approve in your wallet (Phantom, Solflare, or the
   Fake Wallet — `npx solana-mobile@latest device install fakewallet`), then
   approve the sign-in message. An empty wallet works: it shows an empty portfolio and the sample wallets stay
   available.
4. **Alarm:** Alarms tab → *Send test alarm*, then lock the phone. It rings, shows over the lock screen and speaks.
   Settings → *Alarm delivery* checks the phone settings that could silence it.
5. **Sell:** on a token you hold, *Exit position* → choose how much → exact quote from Jupiter → *Confirm in wallet*
   → approve in your wallet. Exit never holds your keys and never signs for you.

## What it does

- **Exit value and grade.** For each holding: paper value, estimated exit value, the exit gap in percent and a
  grade — *Liquid* (< 1 %), *Thin* (1–5 %), *Tight* (5–20 %), *Trapped* (≥ 20 %), *No exit*. Always labelled as an
  estimate.
- **Door signals.** Why a token got its grade: liquidity and its trend, sell pressure, holder concentration, mint
  and freeze authority, honeypot flag, CoinGecko's trust score.
- **Alarms.** Per token: liquidity drop, exit gap above a threshold, price drop. Three levels — Silent, Push, and
  **Alarm**: full screen over the lock screen, loud, spoken, like an alarm clock. A server checks the pools every
  minute and sends the push through Firebase Cloud Messaging, so it works with the app closed.
- **Exit in one flow.** Sell a share of a position to SOL or USDC with an exact Jupiter quote; one signature in
  your wallet through Mobile Wallet Adapter; the result links to Solana Explorer.
- **Home-screen widget.** Total paper value, total exit value and the weakest holding.
- **Seeker extras.** Seeker Genesis Token holders get 10 alarm slots instead of 3; the wallet's `.skr` name is
  shown and `name.skr` can be watched; SKR is listed first.
- **Watch mode and sample wallets**, so anyone can see the whole product without funds.

## How the CoinGecko API is used

CoinGecko is the core of Exit: every number on the Portfolio, Token and Alarm screens comes from it. The app never
calls CoinGecko itself; our backend does, with the key kept in a Cloudflare Worker secret, and returns finished
numbers. Endpoints used (all under `https://pro-api.coingecko.com/api/v3`):

| Endpoint | What Exit does with it |
|---|---|
| `/onchain/wallets/{address}/balances` | The portfolio: holdings with price, value and the token-side liquidity across all pools — enough to estimate the exit value of every holding with no extra call |
| `/onchain/wallets/{address}/pnl` | Realized and unrealized profit and loss per token |
| `/onchain/networks/solana/tokens/multi/{addresses}` | Token data and its top pool (batched, 50 tokens per call) |
| `/onchain/networks/solana/tokens/{address}/pools` | The pools a position would actually sell into |
| `/onchain/networks/solana/pools/multi/{addresses}` | Pool reserves, token balances, buys and sells — the exit value on token detail, and what the alarm poller samples every minute |
| `/onchain/networks/solana/tokens/{address}/info` | Door signals: trust score, holder distribution, mint and freeze authority, honeypot flag |
| `/onchain/networks/solana/tokens/{address}/top_holders` | Holder concentration |
| `/onchain/networks/solana/tokens/{address}/ohlcv/{timeframe}` | The price chart |
| `/key` | Our own credit usage, to stay inside the monthly budget |

**The exit value** (`api/src/domain/exit-value.ts`, unit-tested). For constant-product pools, selling into several
pools at the same price is close to selling into one pool with their summed reserves. With `V` the paper value and
`R` the USD value of the token side of the liquidity:

```
exit value ≈ V × R / (R + V) × (1 − 0.003)        exit gap = (V − exit value) / V
```

On token detail the same is done per pool with the live balances of the five largest pools. The Exit screen then
shows the exact routed amount from Jupiter, so the estimate and the real quote can be compared.

**Alarms** come from the same data: a cron job every minute reads the watched pools in batches of 50 and compares
them with earlier samples. The credit budget for the poller, the app traffic and the sample wallets stays under
the plan's 500,000 credits a month (`docs/DATA.md` §5). Responses are cached on the server (60 s for a portfolio).

**Attribution.** "Data by Coingecko API" is shown on every screen and widget that shows CoinGecko data, in every
state (loading, error, offline included), linked to CoinGecko.

## How Solana Mobile is used

- **Official template.** The app was scaffolded with `npx solana-mobile@latest create` from the
  `expo-kit-wallet` template and keeps its stack: Expo, React Native, `@solana/kit`, `@wallet-ui/react-native-kit`.
- **Mobile Wallet Adapter.** Connect, then **Sign in with Solana**: the backend issues a one-time message, the
  wallet signs it, the backend checks the signature and starts a session. Selling uses MWA to have the wallet sign
  the Jupiter transaction; the backend hands the signed transaction to Jupiter and the app follows it until it is
  confirmed on chain. Declined and cancelled requests are
  handled without a crash. Connect and sign-in are tested with Phantom, Solflare and the Fake Wallet; real sales with
  Phantom (Solflare blocks them, see Known limits).
- **App identity.** The wallet sees Exit's name and icon, and `/.well-known/assetlinks.json` on the backend ties
  the domain to the release signing key.
- **Seeker Genesis Token.** At sign-in the backend checks whether the wallet holds a Seeker Genesis Token
  (`@solana-mobile/skr-genesis-token` over our RPC). One token counts for one wallet. Holders get 10 alarm slots
  instead of 3.
- **`.skr` names.** The wallet's primary `.skr` name is shown at sign-in and in the app; `alice.skr` can be typed
  in watch mode (`GET /v1/names/:name`).
- **dApp Store ready.** The release APK is signed with Exit's own key and passes
  `npx solana-mobile@latest release check`.

**Untested:** we had no Seeker phone, so a *positive* Genesis Token check through a real sign-in was never run.
The check has unit tests on real mainnet Genesis Token data and was run against public Seeker wallets on mainnet;
a wallet without the token was tested on a Galaxy S23+.

## Architecture

```
 Android phone                                  Cloudflare (our backend, holds every key)
┌──────────────────────────────┐   HTTPS      ┌─────────────────────────────────────────┐
│ Exit app (Expo, React Native)│ ───────────▶ │ Worker (Hono)                           │──▶ CoinGecko API (onchain)
│  screens, widget, alarm      │   JSON only  │  exit value, grades, signals, alarm text│──▶ Jupiter (quotes, orders)
│  module (full-screen, TTS)   │ ◀─────────── │  sessions (Sign in with Solana)         │──▶ Solana RPC (Helius)
└──────────────┬───────────────┘              │  cron every minute: the alarm poller    │──▶ Firebase Cloud Messaging
               │ Mobile Wallet Adapter        │  D1 (SQLite): users, rules, samples     │
┌──────────────▼───────────────┐              └──────────────────────┬──────────────────┘
│ Wallet app (Phantom, …)      │                     push            │
│  signs; keys never leave it  │      ◀──────────────────────────────┘ (FCM to the phone)
└──────────────────────────────┘
```

- **The backend computes, the app renders.** Exit value, grades, signals and alarm text are pure functions in
  `api/src/domain` with unit tests. The app formats what it gets and does no arithmetic on money.
- **No key in the app or the repository.** CoinGecko, RPC, Firebase and session keys live only in Worker secrets.
  The app's only setting is the backend URL. `scripts/check-secrets.sh` scans the repository, its full history and
  the built APK.
- **The API contract** is one zod file, `api/src/contract.ts`; the app gets a generated copy and parses every
  response with it.

More: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (stack, flows, security), [`docs/DATA.md`](docs/DATA.md)
(endpoints, maths, alarm rules), [`docs/DECISIONS.md`](docs/DECISIONS.md) (why things are this way).

| Folder | What |
|---|---|
| `mobile/` | The Android app (Expo SDK 58, React Native 0.88, TypeScript) |
| `mobile/modules/exit-alarm/` | Native module for the full-screen, spoken alarm |
| `api/` | The backend (Cloudflare Worker, Hono, D1, vitest) |
| `docs/` | Product, design, data, architecture, roadmap, decisions, screenshots, evidence from the phone tests |
| `scripts/` | Environment, contract sync, secrets check, icon, brand and licence builders |

## Setup

You can build the app against our deployed backend (quickest), or run your own backend as well.

### Requirements

- macOS or Linux, **Node 26** (`mobile/.nvmrc`), npm.
- For the app: **JDK 17**, the Android SDK (platform 37, build-tools 37, NDK 27.1), `adb`, and an Android phone
  with USB debugging on. Development builds only — Expo Go cannot run this app.
- For your own backend: a Cloudflare account on **Workers Paid** (the Worker sets a 30-second CPU limit), a
  CoinGecko API key with on-chain wallet endpoints (Analyst plan or higher), a Solana mainnet RPC URL, and a
  Firebase project for pushes.

### 1. Clone and install

```bash
git clone https://github.com/alfariesh/exit-seeker.git
cd exit-seeker
(cd api && npm ci)
(cd mobile && npm ci)
```

### 2. The app

`mobile/.env.example` — the app's only variable:

```bash
# Copy to `.env` (git-ignored) and set the URL of the Exit backend (Cloudflare Worker).
# This is the app's only variable. EXPO_PUBLIC_ values are readable from the APK: never put a key here.
EXPO_PUBLIC_API_URL=https://exit-api.alfarieshsalman.workers.dev
```

```bash
cd mobile
cp .env.example .env                                   # keep our backend URL, or put your own
cp google-services.example.json google-services.json   # placeholder Firebase config, see below
npm run check                                          # types, lint, format, unit tests
```

Build and install a development build on a phone connected over USB (`adb devices` shows its serial):

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"        # on Linux: your SDK path; scripts/env.sh does this on a Mac
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"     # on Linux: your JDK 17 path
ANDROID_SERIAL=<phone serial> ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a npm run android
```

This generates `mobile/android/` (never edit it by hand: native changes go through `mobile/plugins/` and
`mobile/modules/`), builds, installs and starts Metro. After that, `npm run dev` starts Metro alone for JS changes.

Notes for a build from a fresh clone:

- **Firebase.** With the placeholder `google-services.json` the app builds and runs, but the phone gets no push
  token, so alarms sent by the server cannot reach it (the local test alarm still works). For pushes, create a
  Firebase project with an Android app `com.exitapp.mobile`, download its `google-services.json` into `mobile/`, and
  give the backend that project's service account (below).
- **Icons.** The app's icons are a licensed Hugeicons Pro set that cannot be published. Without it,
  `npm run icons` (run by `check`, `dev` and `android`) draws a neutral square for every icon; everything else
  works. Owners of the set point `HUGEICONS_SVG_DIR` at its `svg/stroke-sharp` folder.
- **Wallet identity.** Wallets verify the app against the signing key named on the backend; a build signed with
  another key works but may show an "unverified app" notice in the wallet.
- **A standalone APK** needs a release key: `scripts/create-release-key.sh` creates one outside the repository
  and stores its password in `~/.gradle/gradle.properties`. Then, in `mobile/`:
  `npx expo prebuild --platform android --no-install`, and in `mobile/android/`:
  `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a`. Without the key the release build stops
  instead of signing with a debug key.

### 3. Your own backend (optional)

`api/.dev.vars.example` lists every secret with a placeholder. Locally:

```bash
cd api
cp .dev.vars.example .dev.vars     # placeholders only; never put a real key in this file
npm run db:migrate:local
npm run dev                        # http://localhost:8787/v1/health
npm run check                      # types, lint, format, tests, contract copy
```

With placeholders the Worker starts and its tests pass, but calls that need CoinGecko, the RPC or Firebase fail.
To deploy your own:

1. `npx wrangler login`, then `npx wrangler d1 create exit-db` and put the printed `database_id` into
   `api/wrangler.jsonc`.
2. In `api/wrangler.jsonc` set `vars.APP_ORIGIN` to your Worker's URL and `vars.FCM_PROJECT_ID` to your Firebase
   project. In `api/src/config/constants.ts` set `ANDROID_CERT_FINGERPRINTS` to your signing key's SHA-256.
3. Set each secret — the value is typed into the prompt, never into a file:
   `npx wrangler secret put COINGECKO_API_KEY`, then the same for `SESSION_SECRET` (a long random string),
   `SOLANA_RPC_URL`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` (from the Firebase service-account file) and
   `ADMIN_TOKEN` (a long random string).
4. `npm run db:migrate:remote`, then `npm run deploy`. Check `https://<your worker>/v1/health`.
5. Put your Worker URL into `mobile/.env` and rebuild the app.

After changing `api/src/contract.ts`, run `npm run sync:contract` in `api/` to refresh the app's copy.
Run `scripts/check-secrets.sh` before every commit (`--history` scans every commit; a path to an APK scans the APK).

## Known limits

Exit's numbers are estimates and its alarms depend on the phone; we would rather say so than hide it.

- **The exit value is an estimate** from pool liquidity, with an assumed 0.3 % pool fee (CoinGecko exposes no fee
  for Solana pools). The list and the token page can grade a token differently: the list uses all pools at once,
  the token page the five largest pools with live balances. The Exit screen's Jupiter quote is the real number.
- **Alarms sample every minute.** A pool drained and sold out within one minute can be missed. Two poller runs can
  overlap when CoinGecko answers slowly, so one drop could ring twice. A push that fails to send is not retried
  (it is still in the Alarms history).
- **Delivery depends on Android.** Doze can delay messages; a force-stopped app receives nothing until it is opened
  again; some manufacturer skins (MIUI, for example) need Autostart and unrestricted battery — the delivery check in
  Settings shows each of these. Firebase delivery on a real Seeker is assumed from its Google services and was not
  tested.
- **Solflare blocks the sale.** Connecting and signing in work with Solflare, but it stops Exit's sale transaction with
  a "Scam site detected" warning (seen on every try, nothing is sold). Phantom signs the same kind of transaction,
  and our real sales were made with it.
- **Seeker:** the positive Genesis Token check through a real sign-in is untested (no Seeker phone, see above).
- **Signing out while offline** cannot tell the server, so the phone stays registered for that wallet's alarms until
  it is online again (an alarm that still arrives stops itself).
- **Leaving the Exit screen during "Sending the sale"** loses the result screen; the balances refresh by themselves.
- The portfolio does not refresh by itself while it stays open (it shows its age; pull to refresh).
- An `exit gap` alarm fires when the gap crosses the threshold upward; a threshold already exceeded when the rule
  is created waits for the next crossing.
- English only, US dollars only, Android only, Solana mainnet only.

The full list from our pre-release review is in [`docs/PROGRESS.md`](docs/PROGRESS.md) → "Known limits".

## How it was built

Everything here was made during the hackathon: planning from 2026-12-12, code from 2026-12-13, starting from the
official template. The plan,
every phase and its checks are in [`docs/ROADMAP.md`](docs/ROADMAP.md) and [`docs/PROGRESS.md`](docs/PROGRESS.md);
screenshots from the phone tests are in [`docs/evidence/`](docs/evidence/). Tests: `npm run check` in `api/` and
`mobile/` (vitest, TypeScript strict, ESLint, Prettier). No fees, ads or analytics.

## Attribution and licences

- Market and on-chain data by [CoinGecko API](https://www.coingecko.com/en/api/?utm_source=exit&utm_medium=referral).
- Quotes and swap transactions by [Jupiter](https://jup.ag). Wallet connection by
  [Mobile Wallet Adapter](https://docs.solanamobile.com/) and [Wallet UI](https://wallet-ui.dev/).
- Scaffolded from the [Solana Mobile](https://solanamobile.com) `expo-kit-wallet` template (Apache 2.0).
- Icons: Hugeicons Pro (licensed, not included in this repository). Font: Inter (SIL Open Font License 1.1).
- The app lists every open-source dependency and its licence under Settings → About → Open-source licences.

Exit is released under the [Apache License 2.0](LICENSE).
