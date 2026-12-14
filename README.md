# Exit

Exit is an Android app for the Solana Seeker that shows what a token position is worth if you sell it now
(the estimated *exit value*) next to its paper value, explains the gap, raises an alarm when liquidity leaves,
and sells in one flow. Market data by [CoinGecko API](https://www.coingecko.com/en/api/?utm_source=exit&utm_medium=referral).

> Work in progress for the Superteam Earn hackathon "Long Tail: Seeker Mobile Apps with CoinGecko Data".
> This README is a setup stub; the full README is written in Phase 6.3.

## Seeker features (status)

Exit checks for the Seeker Genesis Token on the server when a wallet signs in (10 alarm slots instead of 3), shows
the wallet's primary `.skr` name, accepts `name.skr` in watch mode and lists SKR first. **A positive Genesis Token
check through a real sign-in is untested**: we had no Seeker phone. The check is covered by unit tests on real
mainnet Genesis Token data and was run against public Seeker wallets on mainnet; a non-Seeker wallet was tested on
a Galaxy S23+.

## Repository

| Folder | What |
|---|---|
| `mobile/` | Expo (React Native) app, from the official Solana Mobile template |
| `api/` | Cloudflare Worker backend (Hono, D1). Holds every third-party key; the app talks only to it |
| `docs/` | product, design, data, architecture, roadmap and decisions |
| `scripts/` | `env.sh`, `sync-contract.mjs`, `check-secrets.sh` |

## Setup so far

Requirements: macOS with Node (see `mobile/.nvmrc`), JDK 17, the Android SDK, and an Android phone with USB
debugging on. Development builds only — Expo Go does not work.

### Backend (`api/`)

```bash
cd api
npm install
cp .dev.vars.example .dev.vars   # placeholders only; real secrets go to `wrangler secret put NAME`
npm run dev                      # local Worker
npm run check                    # types, lint, format, tests, contract copy
npm run deploy                   # deploy to Cloudflare
```

### App (`mobile/`)

```bash
cd mobile
npm install
cp .env.example .env             # EXPO_PUBLIC_API_URL: the backend URL (the app's only variable)
source ../scripts/env.sh         # ANDROID_HOME and JAVA_HOME
ANDROID_SERIAL=<phone serial> ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a npm run android
npm run check                    # contract copy, types, lint, format, unit tests
```

After a change to `api/src/contract.ts`, run `npm run sync:contract` in `api/` to refresh the app's copy.

In a development build, **Settings → Diagnostics** shows the backend health and the app version.

Run `scripts/check-secrets.sh` before every commit.
