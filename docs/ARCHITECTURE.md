# Exit — Architecture

> How Exit is built. Product behaviour: `PRODUCT.md`. Data rules and API contract: `DATA.md`. Look and feel: `DESIGN.md`.
> Versions and library facts were verified on **2026-12-12** (npm registry, live docs, installed skills).
> Anything marked **UNVERIFIED** must be checked in the phase that first uses it. Decisions and their reasons: `DECISIONS.md`.

## 1. System overview

```
┌──────────────────────── Android phone (Seeker / any Android) ────────────────────────┐
│  Exit app (Expo SDK 58, React Native 0.88, New Architecture, Hermes)                  │
│   UI: HeroUI Native + Uniwind      Data: TanStack Query      Wallet: MWA (wallet-ui)   │
│   Native bits: expo-notifications · exit-alarm (local module) · home-screen widget    │
│        │ MWA session (authorize / sign message / sign transaction)                    │
│        ▼                                                                              │
│  Wallet app (Seeker wallet, Phantom, Solflare, Fake Wallet …)                         │
└───────────────│───────────────────────────────────────────▲──────────────────────────┘
                │ HTTPS JSON  /v1/*                           │ FCM data message (HIGH)
                ▼                                             │
┌──────────────────────── Cloudflare Worker "exit-api" (Hono) ─────────────────────────┐
│  fetch(): auth (SIWS) · portfolio · token detail · quotes · alarms · devices · RPC proxy │
│  scheduled() every minute: pool poller → rule evaluation → push fan-out                │
│  D1 (SQLite): wallets, sessions' nonces, devices, alarm rules, pool state, events, cache │
└──────│──────────────────│─────────────────────│───────────────────│───────────────────┘
       ▼                  ▼                     ▼                   ▼
  CoinGecko API      Jupiter Swap API v2    Solana RPC (Helius)   Firebase Cloud Messaging
  (market + onchain) (quote / execute)      (SGT, .skr, status)   (HTTP v1)
```

Principles:
- **The app holds no secrets.** Every third-party key lives in Worker secrets. The APK contains only the
  backend URL and Firebase's public client config.
- **The backend computes, the app renders.** Exit value, grades, signals and alarm headlines are produced
  server-side from one implementation (`DATA.md` §3–5). The app formats and displays.
- **The server detects, the phone alarms.** Android cannot poll every minute in the background; the Worker
  cron does it and pushes.
- **The wallet signs, nobody else.** Exit never sees a private key or seed phrase and never signs for the user.

## 2. Repository layout

One git repository, two independent npm projects (no workspaces — see D-002):

```
/                         repo root — MUST be a path without spaces (D-003)
├── CLAUDE.md             rules for every Claude session
├── README.md             public readme (written in Phase 6.3)
├── docs/                 PRODUCT, DESIGN, DATA, ARCHITECTURE, ROADMAP, PROGRESS, DECISIONS, SUBMISSION
├── scripts/              env.sh (ANDROID_HOME/JAVA_HOME), sync-contract.mjs, check-secrets.sh
├── mobile/               Expo app, scaffolded from the `expo-kit-wallet` template
│   ├── app.json  package.json  metro.config.js  index.js  polyfill.js
│   ├── plugins/                  local config plugins (signing, alarm permissions)
│   ├── modules/exit-alarm/       local Expo module (Kotlin): full-screen alarm + native TTS
│   ├── modules/exit-glass/       local Expo module (Kotlin): progressive blur behind floating bars (D-039)
│   ├── assets/                   icons, fonts, sounds
│   └── src/
│       ├── app/                  expo-router routes ONLY (thin files that render feature screens)
│       ├── features/<name>/      one folder per feature, in the template's convention:
│       │     <name>-feature-<x>.tsx (screens) · ui/<name>-ui-<x>.tsx · data-access/use-<x>.ts · util/<x>.ts
│       │     wallet · auth · portfolio · token · exit · alarms · settings · widget · shell
│       ├── components/           shared UI built on HeroUI Native (Money, GradeChip, TwoNumberCard …)
│       ├── lib/                  api client, contract (generated), format, copy, storage, env, query client
│       └── global.css            Tailwind/Uniwind/HeroUI imports + theme tokens
└── api/                  Cloudflare Worker
    ├── wrangler.jsonc  package.json  migrations/*.sql  .dev.vars.example
    └── src/
        ├── index.ts              Hono app + scheduled handler (wiring only)
        ├── contract.ts           zod schemas = the API contract (source of truth)
        ├── routes/               one file per resource (auth, wallets, tokens, exits, alarms, devices, rpc)
        ├── domain/               PURE logic, no I/O: exit-value, grades, signals, rules, dex-models, known-mints
        ├── services/             I/O: coingecko, jupiter, fcm, solana-rpc, sgt, skr, seeker-profile
        ├── poller/               cron: select pools → fetch → sample → evaluate → fan out
        ├── db/                   D1 queries (one file per table group), no SQL elsewhere
        ├── lib/                  errors, auth (JWT), cache, rate-limit, limiter, logger
        └── config/               constants, sample-wallets
```

Dependency direction (enforced by review): `routes → services/db/domain`, `poller → services/db/domain`,
`domain → nothing`. In the app: `app → features → components → lib`; features never import from each other
except through `features/<name>/index.ts`.

## 3. Mobile app

### 3.1 Stack (from the `expo-kit-wallet` template, do not swap)

| Area | Choice | Notes |
|---|---|---|
| Runtime | Expo SDK 58 (`expo ~58.0.x`), React Native 0.88.0, React 19.3.0, TypeScript ~6.0 | New Architecture is mandatory. **No Expo Go** — development builds only. |
| Routing | `expo-router ~58` in `src/app`, typed routes, React Compiler on | alias `@/*` → `src/*` |
| UI | `heroui-native ^1.1.2` + `uniwind` + `tailwindcss ~4.1` | granular imports; theme in `global.css`; bottom sheets need `@lodev09/react-native-true-sheet` |
| Server state | `@tanstack/react-query ^5` | all network data; query keys in `src/lib/query-keys.ts` |
| Client state | `nanostores` + `@nanostores/react` (template's choice) | tiny UI/session atoms only |
| Storage | `react-native-mmkv` (template) for preferences and the query cache; `expo-secure-store` for the session token | MWA auth token is cached by wallet-ui in AsyncStorage |
| Solana | `@solana/kit ^8.5` — **not** `@solana/web3.js` | Kit RPC calls need `.send()`; lamports are `bigint` |
| Wallet | `@wallet-ui/react-native-kit ^4.4` → `useMobileWallet()` | plain Mobile Wallet Adapter (D-004) |
| Seeker | `@solana-mobile/skr-genesis-token`, `@solana-mobile/skr-domain` (in template) | authoritative checks run on the backend (5.2); the template's client-side hooks were removed in 1.3 because they called a public mainnet RPC from the app |
| Crypto polyfill | `react-native-quick-crypto` via `polyfill.js`, imported first in `index.js` | never reorder |
| Validation | `zod ^4` | parse every API response with the generated contract |
| Network state | `expo-network` → React Query `onlineManager`; `AppState` → `focusManager` | offline queries pause and resume (D-023) |
| Cache persistence | `@tanstack/react-query-persist-client` + `@tanstack/query-async-storage-persister` over MMKV | opt-in per query with `meta.persist` (D-023) |
| Charts | `react-native-wagmi-charts ^3` | no native code; fallback `react-native-gifted-charts` (D-009) |
| Icons | Hugeicons Pro *stroke-sharp*, built by `scripts/build-icons.mjs` from the owner's licensed copy into a git-ignored file; drawn with `react-native-svg` | D-026 — never commit the generated file |
| Motion | `react-native-reanimated 4.8.1` + `react-native-worklets 0.14.1` (above the SDK 58 pin of 4.7.1 / 0.13.0, D-027) | shared element transitions; presets in `src/lib/motion.ts` |
| Glass | local Expo module `mobile/modules/exit-glass` (Kotlin, Android 12+ `RenderEffect`; tint only below) | tab bar, headers, sticky action bar (D-039). `expo-blur` stays installed but unused by our code |
| Squircles | SVG path from `src/lib/squircle-path.ts`, drawn with `react-native-svg` | token icons; D-026 |
| Fonts | Inter from `@expo-google-fonts/inter`, embedded by the `expo-font` config plugin | family per weight, e.g. `Inter_600SemiBold` (D-024) |
| Clipboard | `expo-clipboard ~58` | the Paste button in "Watch an address" (D-029) |
| Notifications | `expo-notifications ~58` + local module `exit-alarm` | §7 |
| Widget | `react-native-android-widget ^0.26` | §8 |
| Speech | native `TextToSpeech` inside `exit-alarm`; `expo-speech` only for in-app preview | §7 |

Install rule: native/Expo packages with `npx expo install <pkg>` (keeps SDK-compatible versions); pure JS with
`npm i`. Any new native module requires a native rebuild (`npm run android`), not just a Metro restart.

### 3.2 Screens and routes

```
src/app/_layout.tsx               providers, then one Stack with two protected groups (see below)
src/app/welcome.tsx               features/auth AuthFeatureWelcome            (no wallet shown)
src/app/sign-in.tsx               features/auth AuthFeatureSignIn             (no wallet shown)
src/app/(tabs)/_layout.tsx        Portfolio · Alarms · Settings — our own tab bar drawn over the navigator
src/app/(tabs)/index.tsx          features/portfolio PortfolioFeatureScreen
src/app/(tabs)/alarms.tsx         features/alarms AlarmsFeatureScreen
src/app/(tabs)/settings.tsx       features/settings SettingsFeatureScreen
src/app/token/[mint].tsx          features/token TokenFeatureScreen
src/app/exit/[mint].tsx           features/exit ExitFeatureScreen
src/app/alarm/[eventId].tsx       features/alarms AlarmsFeatureRinging (full-screen modal)
src/app/about/licences.tsx        features/settings SettingsFeatureLicences (generated list, D-048)
src/app/about/privacy.tsx         features/settings SettingsFeaturePrivacy
src/app/dev/gallery.tsx           component gallery (dev builds only)
src/app/dev/diagnostics.tsx       backend health and app version (dev builds only)
src/app/dev/wallet-actions.tsx    the template's sign / send tools (dev builds only)
src/app/dev/cluster.tsx           the template's cluster settings (dev builds only)
```

There is no `src/app/index.tsx` redirect (D-027). The root Stack has two `Stack.Protected` groups keyed on the
`viewMode` atom: with a wallet shown, `(tabs)`, `token`, `exit` and `alarm` exist; without one, `welcome` and
`sign-in`. Each group needs `redirectTo` (`/welcome` and `/`): without it the router falls back to the first
route by file name. Entering or leaving a wallet is therefore just `setViewMode(…)`. A third group, `guard={__DEV__}`, holds
`dev`: in a release build the developer area does not exist and `exit://dev/…` lands on the first allowed screen
(D-048).

The tab bar lives in `(tabs)/_layout.tsx` as a sibling of the navigator (`tabBar={() => null}`), because the bar
blurs the screens behind it and the blur needs them as a `GlassTarget` it can read, not as its parent. Each tab
screen wraps its own list in `TabScreen`, which holds a second target for that screen's header.

Deep links use scheme `exit://` — `exit://token/<mint>`, `exit://exit/<mint>`, `exit://alarm/<eventId>`.

### 3.3 App modes

A single atom `viewMode` (`src/lib/view-mode.ts`, kept in MMKV): `null` (nobody yet → Welcome),
`{ kind: 'owner', address }` (signed in), `{ kind: 'watch', address }`, `{ kind: 'sample', address, label }`.
Screens read the address from it; **Exit** and alarm creation require `owner`.

Every data hook is live (React Query → `toDataView`, the four-state view in `src/lib/data-view.ts`), in sample
mode too; of `src/lib/fixtures/` only the empty portfolio and the example mint are still used, by the developer
states (the sample portfolio in that file is a leftover, see `PROGRESS.md`). The
sample wallets are real public addresses from `GET /v1/sample-wallets`, listed by the `samples` feature (D-032).
In development builds `src/lib/dev-data-state.ts` (Settings → Developer → "Data screens show") forces loading,
empty, error or offline.

### 3.4 Data fetching rules

- One API client `src/lib/api/client.ts`: base URL from `EXPO_PUBLIC_API_URL`, attaches the session token,
  parses with zod, maps failures to a typed `ApiError` (`network`, `unauthorized`, `rate_limited`, `server`, `invalid_response`).
- One hook per endpoint in the owning feature (`usePortfolio(address)`, `useToken(mint, address)`).
- Defaults: `staleTime` 30 s, `gcTime` 24 h, retry twice on network/5xx only, refetch on app focus.
  Portfolio and token queries persist to MMKV so cold starts and the widget show last known data.
- No `fetch` outside `src/lib/api/`. No CoinGecko, Jupiter or RPC-provider URLs anywhere in `mobile/`.

### 3.5 Configuration

| Variable (mobile) | Example | Secret? |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | `https://exit-api.<account>.workers.dev` | no (public) |

That is the only variable. `EXPO_PUBLIC_*` values are readable from the APK by design — never put a key there.
App identity: name `Exit`, slug `exit`, URL scheme `exit`, Android package `com.exitapp.mobile` (frozen in Phase 0.2).
`google-services.json` (Firebase client config, public by design) sits in `mobile/` and is git-ignored;
`google-services.example.json` documents its shape.

## 4. Backend

### 4.1 Stack

| Area | Choice |
|---|---|
| Platform | Cloudflare Workers on the owner's **Workers Paid** plan (D-005, D-018) |
| Framework | `hono ^5`, validation with `zod ^4` |
| Database | D1 (SQLite) with SQL migrations in `api/migrations` |
| Scheduling | one Cron Trigger `* * * * *` |
| Tooling | `wrangler ^4`, `vitest` 5 with `@cloudflare/vitest-plugin` (tests run in the Workers runtime, D-022) |

Workers Paid limits (Cloudflare docs, read 2026-12-13): no daily request cap · **30 s CPU per invocation** by
default, for requests and for the every-minute cron · **10,000 subrequests per invocation** · D1 **1,000
queries per invocation** (a `db.batch()` counts as one) and 10 GB per database · 1,000 cron triggers.
Included each month before usage is billed: 10 million requests, 30 million CPU-milliseconds, D1 25 billion
rows read and 50 million rows written, 5 GB of D1 storage. The design stays far below all of these; the caps
in §4.2 and `DATA.md` §5 exist for the CoinGecko credit budget and to keep usage bounded, not because of a
platform wall. KV is not used — D1 holds the cache.

### 4.2 D1 schema (initial migration)

```sql
CREATE TABLE wallets (
  address TEXT PRIMARY KEY, skr_name TEXT, sgt_mint TEXT UNIQUE, slot_limit INTEGER NOT NULL DEFAULT 3,
  created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL
);
CREATE TABLE nonces ( nonce TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, used_at INTEGER );
CREATE TABLE devices (
  id TEXT PRIMARY KEY, wallet_address TEXT NOT NULL REFERENCES wallets(address) ON DELETE CASCADE,
  fcm_token TEXT NOT NULL UNIQUE, model TEXT, app_version TEXT, created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL
);
CREATE TABLE alarm_rules (
  id TEXT PRIMARY KEY, wallet_address TEXT NOT NULL REFERENCES wallets(address) ON DELETE CASCADE,
  mint TEXT NOT NULL, symbol TEXT NOT NULL, type TEXT NOT NULL, threshold_pct REAL NOT NULL, window_min INTEGER NOT NULL,
  level TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1, snoozed_until INTEGER, last_fired_at INTEGER,
  balance TEXT,                        -- position size snapshot (decimal string), see "Position snapshot" below
  created_at INTEGER NOT NULL, UNIQUE (wallet_address, mint, type),
  pending_since INTEGER                -- unconfirmed liquidity_drop candidate (0002_poller.sql, D-043)
);
CREATE TABLE pool_state (            -- one row per watched pool; written only when values change
  pool_address TEXT PRIMARY KEY, mint TEXT NOT NULL, dex TEXT NOT NULL,
  minute_json TEXT NOT NULL DEFAULT '[]',   -- up to 60 samples [ts, quoteBalance, quoteUsd, priceUsd, tokenSideUsd]
  hourly_json TEXT NOT NULL DEFAULT '[]',   -- up to 26 hourly samples
  updated_at INTEGER NOT NULL
);
CREATE TABLE alarm_events (
  id TEXT PRIMARY KEY, rule_id TEXT NOT NULL, wallet_address TEXT NOT NULL, mint TEXT NOT NULL, symbol TEXT NOT NULL,
  headline TEXT NOT NULL, speech TEXT NOT NULL, detail_json TEXT NOT NULL, fired_at INTEGER NOT NULL, delivered INTEGER NOT NULL DEFAULT 0,
  level TEXT NOT NULL, simulated INTEGER NOT NULL DEFAULT 0   -- simulated events are labelled as such everywhere
);
CREATE TABLE token_meta ( mint TEXT PRIMARY KEY, symbol TEXT, name TEXT, decimals INTEGER, icon_url TEXT, updated_at INTEGER NOT NULL );
CREATE TABLE cache ( key TEXT PRIMARY KEY, value TEXT NOT NULL, expires_at INTEGER NOT NULL );
CREATE TABLE usage_daily ( day TEXT PRIMARY KEY, coingecko_calls INTEGER NOT NULL DEFAULT 0 );
CREATE INDEX idx_rules_enabled ON alarm_rules (enabled, mint);
CREATE INDEX idx_events_wallet ON alarm_events (wallet_address, fired_at DESC);
```

Write budget: `pool_state` is updated only when a sample differs from the previous one by > 0.1 %
("carry forward" the last value otherwise). `MAX_WATCHED_POOLS = 150` (top ≤ 2 pools per armed
token; D-018). Timestamps are Unix seconds.

Position snapshot: the poller needs the size of the owner's position to evaluate `exit_gap` and to put paper
and exit value into an alarm. `alarm_rules.balance` is written when a rule is created or edited and refreshed
whenever that wallet's portfolio is fetched. Just before a rule fires, the poller refreshes the wallet's
holdings once (E1, one credit): a zero balance disables the rule instead of firing, and the fresh numbers go
into the alarm. If that refresh fails, the alarm still fires with the snapshot. A copy of the holdings older than
two minutes (what the CoinGecko client answers with when a live read fails) counts as a failed refresh: it cannot
prove that the token was sold (D-050).

### 4.3 Caching and limiting

- Response cache: L1 in-isolate `Map`, L2 the D1 `cache` table, keyed by route + params, TTLs from `DATA.md` §2.
  (Cloudflare's Cache API works on `workers.dev` — verified in Phase 0.4, D-022. It is per data centre, so D1
  stays the shared L2; the Cache API may be added in front of it later.)
- CoinGecko calls go through one client with a token-bucket limiter, retry/backoff and the daily credit counter (`DATA.md` §5).
- Public endpoints are rate-limited per IP (best effort, in-isolate); authenticated endpoints per wallet.
- Address and mint parameters are validated as base58 of the right length before any upstream call.

### 4.4 Poller (cron, every minute)

1. Load enabled rules → distinct mints → watched pools (a token's pool list comes from E5 and is refreshed hourly,
   at most 10 lists a run; stored pools stand in when E5 fails — D-043).
2. Fetch pools with E6 in batches of 50 (≤ 3 calls at the cap of 150 pools).
3. Append samples to `pool_state` (change-only writes); roll hourly samples; prune.
4. Evaluate every enabled, un-snoozed rule with the pure functions in `domain/rules.ts`.
5. For each firing: insert `alarm_events`, set `last_fired_at`, send FCM to the wallet's devices via
   `ctx.waitUntil`. Remove device tokens FCM reports as unregistered.
6. Record run time for `/health`. A failed run must never throw past the handler; log and continue next minute.

7. Once an hour, delete expired rows from `nonces` and `cache`.

Work per run: ≤ 3 CoinGecko E6 calls (+ hourly E5 list refreshes, + one E1 per wallet whose rule fires) + ≤ 1 OAuth token + one push per firing + D1. Workers Paid allows 10,000
subrequests and 1,000 D1 queries per invocation, so neither is a wall (D-018). All reads of a run still go in
one `db.batch()` and all writes in another: D1 runs one query at a time and every call has overhead, so
batching is what keeps a run fast. Never one query per pool or per rule.
The same applies to request handlers: batch D1 statements, never loop over them.

### 4.5 Secrets and configuration

| Name (Worker) | What | How it is set |
|---|---|---|
| `COINGECKO_API_KEY` | CoinGecko Pro key | `wrangler secret put` |
| `SESSION_SECRET` | HMAC key for session JWTs (32+ random bytes) | `wrangler secret put` |
| `FCM_PROJECT_ID` | Firebase project id | `vars` in `wrangler.jsonc` (not secret) |
| `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` | Firebase service account (stored separately, each < 5 KB) | `wrangler secret put` |
| `SOLANA_RPC_URL` | mainnet RPC URL including its key (Helius free tier) | `wrangler secret put` |
| `JUPITER_API_KEY` | optional; keyless works at 0.5 req/s | `wrangler secret put` |
| `APP_ORIGIN` | public URL of this Worker; used as SIWS domain and MWA identity URI | `vars` |
| `ADMIN_TOKEN` | guards `POST /v1/admin/simulate` (demo and testing of the alarm pipeline) | `wrangler secret put` |

Local development uses `api/.dev.vars` (git-ignored), copied from `api/.dev.vars.example`, with **placeholder
values only** — real keys exist nowhere but in Worker secrets. Local runs and tests therefore use mocked
upstreams and fixtures (captured through the pre-authenticated `coingecko` MCP tools, which never expose a key);
anything that needs a real key is verified against the deployed Worker.
**Claude never prints, logs, commits or pastes a secret value, and never asks the owner to paste one into chat.**
The owner runs `wrangler secret put <NAME>` in their own terminal, inside `api/`. Where a value is generated or
comes from a downloaded file, Claude gives a command that pipes it into `wrangler secret put` so it is never
typed, copied or shown. Files that hold secrets (the Firebase service-account JSON, the admin token, the release
keystore) live in `~/keys/`, outside the repo, and Claude never opens them.

## 5. Wallet connection and sign-in

- Provider: `MobileWalletProvider` with `cluster = createSolanaMainnet({ url: <API>/v1/rpc })` and
  `identity = { name: 'Exit', uri: APP_ORIGIN (https), icon: 'favicon.ico' }`. The Worker serves `/favicon.ico`.
  The Seeker wallet is reported to end sessions for non-https identity URIs — use https from day one.
  In the app `APP_ORIGIN` is `EXPO_PUBLIC_API_URL` (the Worker's origin); the cluster choice lives under MMKV key
  `exit:cluster` (D-031).
- "No wallet installed" is asked of Android before connect (`Linking.canOpenURL('solana-wallet:…')`, made visible
  by the `<queries>` entry of `mobile/plugins/with-wallet-query.js`).
- wallet-ui 4.4.2 returns the sign-in signature and message as the UTF-8 of their base64 text; the app decodes them
  before `verify` (D-031).
- `useMobileWallet()` gives `account`, `connect`, `disconnect`, `signIn`, `signMessage(s)`,
  `signTransaction(s)`, `signAndSendTransaction(s)`. Authorization caching and re-authorization are automatic.
- RPC proxy `POST /v1/rpc`: forwards an **allowlist** of JSON-RPC methods (`getLatestBlockhash`,
  `getSignatureStatuses`, `getTokenAccountsByOwner`, `getAccountInfo`, `getMultipleAccounts`, `getBalance`)
  to `SOLANA_RPC_URL`. Everything else → 403. Rate-limited per IP.

Sign-In-With-Solana sequence:

```
app  → POST /v1/auth/siws/nonce                       server builds payload {domain, uri, statement, nonce, issuedAt, expirationTime, version, chainId}
app  → wallet: signIn(payload)                        (connects if needed; user approves in the wallet)
app: wait until Exit is on screen again (Android 15+ cuts the network of a covered app, D-059)
app  → POST /v1/auth/siws/verify {address, signedMessage, signature, nonce}
server: check the message fields match the issued payload (nonce known, unused, unexpired) →
        verify Ed25519 signature over signedMessage (WebCrypto) → consume nonce atomically (D-030) → upsert wallet →
        resolve .skr name and Seeker Genesis Token via RPC (best effort, never blocks sign-in; added in Phase 5.2) →
        issue session JWT (HS256, 30 days)
app: store token in expo-secure-store → owner mode → GET /v1/me on every start (401 → back to Welcome) →
     register device push token (added in Phase 4.2)
```

Error handling the UI must cover (exact shapes measured in Phase 0.3, D-021): user cancelled (code
`'Session not established: Local association cancelled by user'`, `ERROR_ASSOCIATION_CANCELLED`, or a message
containing `CancellationException` / "cancelled by user"), user declined (protocol error code `-1` on connect and
sign-in, "sign request declined" on signing), no wallet app installed (`ERROR_WALLET_NOT_FOUND`; detect before
calling connect; explain and offer sample wallets), wallet chooser timeout, expired nonce (silently request a new
one once).

## 6. Exit swap

Aggregator: **Jupiter Swap API v2** (`https://api.jup.ag/swap/v2`), called only from the backend, keyless unless
`JUPITER_API_KEY` is set (D-036).

Path A — default (sign-only + Jupiter execute):
```
app → POST /v1/exits/quote {mint, output: 'USDC'|'SOL', percent: 25|50|100} (auth; taker = session wallet; D-037)
api: balance check first (getTokenAccountsByOwner / getBalance): an empty wallet → 422 insufficient_balance without
     calling Jupiter; otherwise amount = held × percent / 100, rounded down (0 → 422 amount_too_small).
     `amountRaw` instead of `percent` is still accepted (too large → insufficient_balance)
api → GET  /order?inputMint&outputMint&amount&taker             → { outAmount, outUsdValue, priceImpact, otherAmountThreshold,
                                                                     routePlan, feeBps, transaction (base64), requestId, expireAt }
api → app: ExitQuote (decimal amounts, paper vs receive, gap, impact as a positive loss, fees as one USD total, route,
           the transaction unchanged, expiresAt = min(now + 20 s, expireAt))
app shows the exact quote (You receive, impact, minimum, route, fees incl. Jupiter's)
app → wallet: signTransactions(getTransactionDecoder().decode(base64 bytes))   (wallet-ui; the message is never touched)
app: wait until Exit is on screen again (D-059)
app → POST /v1/exits/submit {requestId, signedTransaction}      api: session wallet must have signed → POST /execute
app ← { signature, status: confirmed | failed (+ reason) | pending }
      on pending (Jupiter slower than 45 s) the app polls GET /v1/exits/:signature until confirmed/failed (`err` first)
```

Path B — fallback, built **only if** a target wallet cannot sign without sending (`getCapabilities()`):
`GET /build` → backend returns instructions → app assembles a v0 transaction with a fresh blockhash →
`signAndSendTransaction(tx, minContextSlot)`.

Rules:
- A quote older than 20 s or past `expireAt` is refreshed before signing. Amounts are integer strings in raw units.
- The app shows exactly what `/order` returned; it never edits the transaction.
- Jupiter charges its own fee on `/order` routes (2–50 bps depending on the pair). Exit adds **no fee**. Show the total clearly.
- A returned signature is not success. Success is a confirmed status with no error.
- The Fake Wallet's account is empty, so a real exit cannot complete with it; the UI must explain "insufficient
  balance" cleanly. A real exit is tested with the owner's wallet and a small position (owner present).
- Risks recorded in D-006: sign-only support on the Seeker wallet is UNVERIFIED; the decode/sign snippet is
  inferred from type definitions and must be proven in Phase 3.4.

## 7. Alarm delivery

Goal: the alarm arrives with the app killed, shows on the lock screen, is loud, speaks, and offers actions.

**Transport:** FCM HTTP v1 sent by the Worker, **data-only**, `android.priority: HIGH`, `ttl: 120s`.
The data carries `title`, `message`, `channelId`, `categoryId` so `expo-notifications` presents it natively even
when no JavaScript is running, plus the fields in `DATA.md` §7.

**Channels** (created at first launch, before asking for the push token; a channel's sound and importance are
immutable after creation, so changing them means a new channel id):

| Channel id | Importance | Sound | Used for level |
|---|---|---|---|
| `exit_alarm_v1` | MAX, `audioAttributes.usage = ALARM`, `bypassDnd: true` (ignored by Android, D-042), lock-screen public | `alarm.wav` (bundled) | `alarm` — baseline, named "Alarms (backup)" |
| `exit_alarm_ring_v1` | HIGH, no sound (the module plays tone and speech), vibration, lock-screen public; created by `modules/exit-alarm` | none | `alarm` — full-screen (D-045) |
| `exit_push_v1` | HIGH | default | `push` |
| `exit_status_v1` | LOW | none | exit confirmations |

**Category `exit_alarm`** with actions: `EXIT_NOW` (opens app → `exit://exit/<mint>`), `SNOOZE`, `DISMISS`.

**Two stages** so the app is always shippable:
1. **Baseline (Phase 4.2)** — everything above with `expo-notifications` only. Loud alarm-usage sound, heads-up,
   actions, works when killed.
2. **Alarm-grade (Phase 4.5, D-045)** — local Expo module `mobile/modules/exit-alarm` (Kotlin) + config plugin
   `plugins/with-exit-alarm.js`. The module's `AlarmMessagingService` extends expo-notifications' Firebase service
   (the plugin removes expo's entry from the app manifest). An `alarm`-level push (channel `exit_alarm_v1`, FCM
   priority high) that arrives while Exit is not on screen starts `AlarmRingService`, a `mediaPlayback` foreground
   service that posts the notification expo-notifications builds (same buttons, same responses) on
   `exit_alarm_ring_v1` with a **full-screen intent** and `CATEGORY_ALARM`, and plays the bundled tone and the
   `speech` text (Android `TextToSpeech`) in turns on the alarm stream, with vibration, until a button, a swipe or
   3 minutes. With Exit on screen the app rings it through the module itself. Settings → Sound and voice switch the
   tone and the speech. `showWhenLocked` / `turnScreenOn` are set **at runtime**, only on a launch by the
   full-screen intent while it rings, and released when the alarm screen closes; "Exit now" asks Android to unlock
   first. Anything that fails (foreground service refused, build error) falls back to stage 1 for that push.
   Fallback if the module proves unstable: `react-native-notify-kit`'s `fullScreenAction` (not needed).

**Delivery health check (Settings):** notification permission (Android 13+) · alarm channels (both) not blocked or
silent · full-screen intent allowed (Android 14+: `canUseFullScreenIntent`) · Do Not Disturb lets the alarm ring
(channel override, or the main Do Not Disturb mode allows alarms — Samsung's channel page has no override switch) ·
battery optimisation exempt · on Xiaomi/Redmi/POCO a hand check for Autostart. Each row has a button that opens the
right system screen; the rows are read again whenever Exit comes back to the front.

Known limits (documented in the README, not hidden): Android Doze can delay messages; a **force-stopped** app
receives nothing until reopened; some manufacturer skins (the test Redmi runs MIUI 14) need "Autostart" and
"No restrictions" battery settings — the health check explains this. FCM on Seeker is inferred from its Google
Mobile Services support and is **UNVERIFIED** on a real device.

**Test alarm:** local (`Notifications.scheduleNotificationAsync` on the alarm channel, works offline and in
sample mode) and remote (`POST /v1/alarms/test`, proves the whole push path).

## 8. Home-screen widget

`react-native-android-widget` with two config-plugin entries in `app.json`: `ExitWidgetSmall` (2×2) and
`ExitWidgetWide` (4×2). Both can be resized; the layout follows the size the launcher reports, not the entry's name.
Code in `features/widget` (D-046):

- **Summary.** After every portfolio refresh of the wallet on screen the app writes a small summary — the totals,
  the weakest holding and the server's time, all as the backend sent them — to the widget's own MMKV store
  (`exit-widget`) and redraws (`use-widget-sync.ts`, started by the root layout). Another wallet replaces it from
  that wallet's cached portfolio; leaving the wallet (sign out) clears it.
- **Drawing.** The widget task handler (`widget-task.ts`, registered at start by `index.js`) reads the summary and
  renders it, also with the app closed. `util/widget-view.ts` formats every string with `lib/format.ts`;
  `ui/widget-ui-exit.tsx` only lays them out, with the library's own building blocks and no hooks
  (`'use no memo'`). A widget cuts text instead of wrapping it, so `util/widget-fit.ts` estimates widths and the
  layout picks sizes and drops details beforehand; the height and the phone's font size decide how many lines are
  shown. Colours are the theme tokens as hex (`util/widget-palette.ts`, checked against `global.css` by a unit
  test).
- **Updates:** on app start and foreground, after every portfolio refresh, when the wallet on screen changes, from
  the push background task, and every 30 min (`updatePeriodMillis = 1800000`, the Android minimum). No update
  fetches: the widget always renders the last known values with the clock time they were current, or an
  invitation to open Exit when there are none.
- **Taps** are handled by Android without JavaScript: the widget opens the app (`OPEN_APP`), the weakest-holding
  row opens that token (`OPEN_URI` → `exit://token/<mint>`).
- **Picker previews** (`previewImage` in `app.json`) are `assets/widget-preview/*.png`: the widget as drawn on the
  phone with made-up values.

## 9. Seeker features

| Feature | Implementation |
|---|---|
| Seeker Genesis Token | Server-side at sign-in with `@solana-mobile/skr-genesis-token` over our RPC: Token-2022 accounts of the wallet → mint qualifies only if its `TokenGroupMember.group` and `MetadataPointer` both equal `GT22s89nU4iWFkNXj1Bw6uYhJJWDRPpShHt4Bk8f99Te`. Store the mint with a UNIQUE constraint (one device, one bonus); the wallet that holds it at sign-in takes it from an out-of-date row, and a wallet that no longer holds it goes back to 3 (D-047). Sets `slot_limit = 10`. A positive result can only be tested on a real Seeker. |
| `.skr` names | `@solana-mobile/skr-domain` on the backend: reverse lookup at sign-in (`getPrimarySkrDomain` only — a received name the wallet did not pick never labels it), forward lookup for watch-mode input through `GET /v1/names/:name` (`resolveSkrDomain`, validate with `normalizeSkrName`, never cached) (D-047). |
| SKR token | Mint `SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3` (6 decimals) in `known-mints.ts`; pinned first in the portfolio when held. No staking integration in v1. |
| dApp Store readiness | Release APK signed with our own key, `npx solana-mobile@latest release check` passes, listing assets prepared (`DESIGN.md` §11). Publishing itself is not part of v1. |
| Seeker Connect | Not used in v1 — plain MWA is the single wallet layer (D-004). |

## 10. Security model

- Secrets only in Worker secrets. `scripts/check-secrets.sh` greps the repo and the built APK for key patterns; it
  is a separate step, run before every commit and before every release build (it is not part of `npm run check`).
- Sessions prove wallet ownership (SIWS). Alarm rules, devices and exits are scoped to the session wallet;
  the wallet address is never taken from the request body on authenticated routes.
- Read endpoints are public by design (on-chain data is public) but validated and rate-limited.
- The RPC proxy and the Jupiter proxy are allowlisted; the Worker is not an open relay.
- The app never requests, stores or displays a seed phrase. No analytics or third-party SDKs in v1.
- Push payloads contain no wallet address.
- CORS: not needed for the native app; deny browser origins by default.

## 11. Build, run, release

- Tooling present on the owner's Mac (checked 2026-12-12): Node 26.15, npm 11.21, JDK 17 (Temurin), Android SDK
  platforms 36/36.1/37, build-tools 37, NDK 27.1, adb. `ANDROID_HOME`/`JAVA_HOME` are **not** exported —
  `source scripts/env.sh` before any Android build. Expo 58 needs compileSdk 37 / targetSdk 36.
- **Disk space is a hard prerequisite: ≥ 15 GB free** (the Solana Mobile doctor refuses under 10 GB).
- **Test device: the owner's physical phones only. Never create or boot an emulator.**
  Redmi 10C `220333QAG`, serial `ee0761e9`, Android 13, arm64, MIUI 14. Always pass the serial.
  Test wallet on the phone: the Fake Wallet, installed with `npx solana-mobile@latest device install fakewallet`
  (D-015); `npx solana-mobile@latest playground` drives the same wallet actions without our code, to tell an app
  bug from a wallet or device problem.
- Debug build to the phone: `cd mobile && ANDROID_SERIAL=ee0761e9 ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a npm run android`.
  JS-only changes: `npm run dev` (Metro) and reload.
- `/android` is generated by prebuild and git-ignored. Never hand-edit it; native changes go through config
  plugins in `mobile/plugins/` or local modules.
- Release APK (D-055): own keystore **outside the repo** (`~/keys/exit-release.jks`, made once with
  `scripts/create-release-key.sh`), signing wired by `mobile/plugins/with-release-signing.js` + the `EXIT_RELEASE_*`
  lines in `~/.gradle/gradle.properties`. Build: `npx expo prebuild --platform android --no-install` in `mobile/`,
  then `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a` in `mobile/android/`. A release build
  without the key fails instead of signing with the debug key. Then check: `apksigner verify --print-certs` (must
  print `CN=Exit, O=Exit`), `npx solana-mobile@latest release check --apk <apk>`, `scripts/check-secrets.sh <apk>`.
  R8 is on in release; the plugin adds keep rules for `com.solana.mobilewalletadapter.**` and `com.solanamobile.**`.
  The new key cannot install over a debug-signed Exit: uninstall first (data loss — ask the owner).
- Backend: `cd api && npm run dev` (local, `.dev.vars`), `npm run deploy` (`wrangler deploy`), migrations with
  `wrangler d1 migrations apply`.
- After a build, delete temporary build folders that are safe to regenerate when disk is tight
  (`mobile/android/app/build`, `mobile/android/.gradle`).

## 12. Testing strategy

| Layer | Tool | What |
|---|---|---|
| Backend domain (pure) | vitest | exit value (all special cases + the worked example), grades, signals, rule evaluation with synthetic sample series |
| Backend routes | vitest with mocked services | validation, auth scoping, error envelopes |
| Mobile pure utils | vitest (the template ships no runner; D-023) | `format.ts`, copy templates, contract parsing |
| Mobile UI | on the physical phone, driven with the argent MCP tools | each phase's "Done when" list; screenshots saved for the README |
| End to end | manual script in `SUBMISSION.md` | before release |

Fixtures: trimmed real CoinGecko responses saved under `api/test/fixtures/` (no keys, no personal data).

## 13. Risks and fallbacks

| Risk | Likelihood | Fallback |
|---|---|---|
| Sign-only not supported by a target wallet | medium | Path B (`/build` + sign-and-send) |
| Usage-based charges on Workers Paid above the included amounts | low at hackathon scale | bounded poller, caches, rate limits; the owner can set a Workers spending limit in the dashboard |
| D1 rows written with many watched pools | low (50 million/month included) | change-only writes; cap 150 |
| `exit-alarm` Kotlin module instability | medium | baseline alarm (stage 1) ships regardless; notify-kit |
| Push blocked by manufacturer battery rules | high on MIUI | health check + clear instructions; test alarm proves delivery |
| CoinGecko beta endpoints change (top holders, wallet PnL) | low | each block degrades to "unavailable" independently |
| Concentrated-liquidity estimate is rough | certain | confidence label; exact quote on the Exit screen |
| Path with spaces breaks native builds | likely | repo lives at a path without spaces (D-003) |
| Judges use an empty wallet | certain | sample wallets, watch mode, test alarm |

## 14. Verified versions (2026-12-12)

`expo 58.1.3` (template pins `~58.0.20`) · `react-native 0.88.x` (**not** 0.89) · `react 19.3.0` ·
`heroui-native 1.1.2` · `uniwind 1.14.1` · `tailwindcss 4.3.5` (template `~4.1.16`) ·
`@solana/kit ^8.5.0` · `@wallet-ui/react-native-kit 4.4.2` · `solana-mobile` CLI `0.7.0` ·
`expo-notifications 58.1.11` · `expo-secure-store 58.0.4` · `react-native-android-widget 0.26.1` ·
`react-native-wagmi-charts 3.0.1` · `@tanstack/react-query 5.108.7` · `zod 4.6.7` ·
`hono 5.0.2` · `wrangler 4.173.1` (4.126.0 installed globally) · Jupiter Swap API v2 ·
CoinGecko Pro API v3. Use the versions the template resolves; do not jump majors without a `DECISIONS.md` entry.
