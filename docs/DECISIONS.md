# Exit — Decision Log

> Why things are the way they are. Append-only: never rewrite an old decision — add a new one that supersedes it
> and mark the old one "Superseded by D-xxx". Every entry: context, decision, why, what would change it.
> A session that needs to deviate from `ARCHITECTURE.md`, `DATA.md` or `DESIGN.md` must add an entry here **and**
> update that document in the same commit.

## D-001 — Product: "Exit" (paper value vs exit value, alarm-grade alerts)
- **Date:** 2026-12-12 · **Status:** accepted
- **Context:** The track asks for a native Seeker app with CoinGecko data at the core. Review mining (4,961 reviews
  of 14 crypto apps) showed recurring pain: cannot cash out / cannot sell, late or missing alerts, removed spoken
  alerts, missing PnL. A scan of public hackathon entries showed token scanners, generic price alerts and PnL
  widgets are crowded.
- **Decision:** Build Exit: show what a position would really fetch if sold now, explain why, alarm loudly when the
  exit is closing, and sell in one flow.
- **Why:** It uses CoinGecko's on-chain liquidity data as the core of the product rather than as decoration, and
  the alarm is a strong demo moment.
- **Would change it:** nothing before submission. **No monetization work until after the hackathon** (owner's instruction).

## D-002 — One repository, two independent npm projects (`mobile/`, `api/`), no workspaces
- **Date:** 2026-12-12 · **Status:** accepted
- **Why:** Monorepo workspaces hoist dependencies and complicate Metro and native autolinking. Two plain projects
  keep the official template untouched and are easier for a non-developer-led project to keep healthy.
- **Consequence:** the API contract is shared by copying one generated file (`npm run sync:contract`), never by import.

## D-003 — The repository path must not contain spaces
- **Date:** 2026-12-12 · **Status:** accepted (precaution — no failure was observed, nothing has been built yet)
- **Context:** The planning folder is `…/Documents/Long Tail`. Native Android toolchains (Gradle, CMake, ninja,
  shell scripts in node modules) have a long history of breaking on paths with spaces.
- **Decision:** Rename the folder (for example `long-tail`) in Phase 0.1 before scaffolding.
- **Would change it:** nothing; it is cheap now and expensive later.

## D-004 — Template `expo-kit-wallet`, plain Mobile Wallet Adapter, no Seeker Connect layer
- **Date:** 2026-12-12 · **Status:** accepted
- **Context:** The hackathon requires scaffolding with `npx solana-mobile@latest create`. Of the 14 templates,
  `expo-kit-wallet` already ships Expo 58, `@solana/kit`, wallet-ui MWA hooks, HeroUI Native + Uniwind, React Query,
  MMKV and the Seeker Genesis Token / `.skr` packages.
- **Decision:** Use it as is; keep its library choices (including nanostores and MMKV) instead of swapping in
  personal preferences. Use `@solana/kit`, never `@solana/web3.js`. One wallet layer only (MWA).
- **Unverified, to confirm in Phase 0.3:** behaviour of the wallet with our https identity URI; exact error shapes
  for cancel / no wallet. (Phases amended by D-015: error shapes in 0.3, https identity in 3.2.) Error shapes resolved in D-021; https identity accepted by the Fake Wallet in D-031 (real wallet still to check).
- **Would change it:** if MWA cannot complete sign-in on the Seeker wallet, evaluate `expo-kit-minimal` (Seeker Connect).

## D-005 — Backend on Cloudflare Workers (Free plan) + D1 + one cron trigger
- **Date:** 2026-12-12 · **Status:** accepted
- **Context:** The CoinGecko key must never ship in the APK, and alarms need a server that polls every minute.
- **Decision:** One Worker (Hono) with D1 and a `* * * * *` cron. No KV (1,000 writes/day), no Durable Objects or
  Queues in v1.
- **Why:** Free, no server to maintain, cron and database included, wrangler already installed.
- **Known limits:** 10 ms CPU and 50 subrequests per invocation; 100,000 D1 row writes/day. Design accounts for
  them (change-only writes, 60 watched pools).
- **Would change it:** CPU-limit errors or the pool cap being reached → Workers Paid (US$5/month), owner's decision.
- **Amended by D-018 (2026-12-13):** the account is on Workers Paid. The Free limits and the 60-pool cap above
  no longer apply; the rest of this decision stands.

## D-006 — Exit swaps through Jupiter Swap API v2 (`/order` + sign-only + `/execute`), proxied by our backend
- **Date:** 2026-12-12 · **Status:** accepted, with a fallback
- **Why:** Jupiter lands the transaction (no RPC sending on our side), returns USD values and impact, and is the
  deepest router for long-tail tokens. Proxying keeps the API key out of the APK.
- **Costs:** Jupiter charges its own fee on `/order` routes (2–50 bps). Exit adds none. Keyless limit is 0.5 req/s.
- **Unverified, to confirm in Phases 0.3 and 3.4:** sign-only support in the target wallets; decoding the base64
  transaction with `@solana/kit` and signing it through wallet-ui (derived from type definitions, not yet run).
- **Fallback:** `/build` instructions + `signAndSendTransaction`.
- **Update 2026-12-13 (D-021):** the Fake Wallet reports `solana:signTransactions` and signed a transaction without
  sending it. The real wallet is checked in 3.2/3.4.

## D-007 — Push: direct FCM HTTP v1 data-only messages + expo-notifications + a small local native module
- **Date:** 2026-12-12 · **Status:** accepted
- **Context:** `expo-notifications` 58 has no full-screen intent. Notifee is archived. Expo's push service adds a
  hop and needs EAS credentials. `expo-speech` plays on the media stream and is not reliable from the background.
- **Decision:** Two stages. Baseline with `expo-notifications` only (alarm-usage channel, actions, works when
  killed). Then a local Expo module `exit-alarm` (Kotlin) for full-screen intent and native text-to-speech.
- **Fallback:** `react-native-notify-kit` `fullScreenAction` if the module is unstable.
- **Unverified:** FCM delivery on a real Seeker (inferred from its Google Mobile Services support); Do-Not-Disturb
  bypass without policy access.

## D-008 — Widget with `react-native-android-widget`, not `expo-widgets`
- **Date:** 2026-12-12 · **Status:** accepted
- **Why:** `expo-widgets` Android support is new in SDK 58, has no periodic refresh (`updatePeriodMillis` fixed
  at 0) and no documented tap deep link. `react-native-android-widget` 0.26 has both.

## D-009 — Charts with `react-native-wagmi-charts`
- **Date:** 2026-12-12 · **Status:** accepted
- **Why:** No extra native code (uses Reanimated, gesture-handler and SVG already in the template).
- **Unverified:** runtime behaviour on Reanimated 4.7 / gesture-handler 3. **Fallback:** `react-native-gifted-charts`
  (SVG only) or `victory-native` (adds Skia).

## D-010 — Exit value estimated from CoinGecko reserves; exact quote only on the Exit screen
- **Date:** 2026-12-12 · **Status:** accepted
- **Verified live:** wallet balances return `total_reserve_in_usd`, which is the **token side** of liquidity summed
  over all pools. So the list-level estimate is `V × R / (R + V)` with no extra API calls.
- **Decision:** Level 0 from balances (list), Level 1 from pool composition (token screen), Level 2 exact
  aggregator quote (Exit screen). Estimates are always labelled as estimates, with a confidence level.
- **Known weakness:** concentrated-liquidity pools (Orca, Raydium CLMM, Meteora DLMM) have no tick data on
  CoinGecko; the estimate is capped at the quote-side balance and marked low confidence.

## D-011 — Alarms detected by polling pool state every minute, not by event streams
- **Date:** 2026-12-12 · **Status:** accepted
- **Verified live:** the liquidity-events endpoint works on Solana only for `pumpswap` and `meteora-damm-v2`
  (19–59 s delay); other DEXes return 400. There is no liquidity channel on the WebSocket.
- **Decision:** One batched `pools/multi` call per 50 pools per minute for all DEXes; liquidity events are fetched
  once, after a detection, to enrich the alarm where supported.
- **Budget:** 500,000 credits/month; the poller uses ≤ 86,400 at the 60-pool cap
  (≤ 129,600 at the 150-pool cap since D-018).
- **Would change it:** a paid Worker plan and proven WebSocket stability → streaming prices for faster detection.

## D-012 — Dark-only UI, English only, USD only, Android only
- **Date:** 2026-12-12 · **Status:** accepted
- **Why:** One theme and one locale halve the design and testing surface; the audience is global. Revisit after the hackathon.

## D-013 — Real trades and wallet approvals are performed by the owner, never by Claude
- **Date:** 2026-12-12 · **Status:** accepted
- **Decision:** Claude builds and tests every path up to the wallet prompt. Anything that moves real funds (the
  mainnet exit in Phase 3.5, funding the test wallet) is tapped and approved by the owner on the phone.
  The test wallet is a new wallet holding only small amounts.

## D-014 — CoinGecko access ends 2026-12-31 on the hackathon plan
- **Date:** 2026-12-12 · **Status:** noted
- **Context:** Wallet balances, wallet PnL, top holders, OHLCV and liquidity events need the Analyst plan or higher.
- **Consequence:** After that date the deployed backend degrades unless a paid plan is bought. This is a
  post-hackathon decision for the owner and is out of scope now.
- **Checked 2026-12-13:** the CoinGecko account that the `coingecko` MCP is signed in to has Analyst-level limits
  (`GET /key`: 500 requests/min, 500,000 credits/month, 54 used), and the Analyst-only endpoints answered during
  planning. Phase 0.4 must confirm that the key the owner puts into the Worker belongs to the same account
  (`/v1/health` → `creditsRemaining`).

## D-015 — The Fake Wallet is the first test wallet; a real wallet is added by Phase 3.2
- **Date:** 2026-12-13 · **Status:** accepted
- **Context:** The organisers recommend connecting and signing with the Fake Wallet before writing feature code,
  and judges without a Seeker are likely to use it. The Solana Mobile CLI installs it on a connected phone
  (`npx solana-mobile@latest device install fakewallet`). The first plan waited for the owner to install a real
  wallet before Phase 0.3 could start, and never tested the Fake Wallet at all.
- **Decision:** Phase 0.3 runs with the Fake Wallet. Because it holds no funds, Claude may tap its approve and
  decline buttons. A real wallet (Solflare or Phantom, new and empty) is tested as soon as the owner has installed
  one, at the latest in Phase 3.2, where both wallets must pass. D-013 is unchanged: in a real wallet, every
  approval is the owner's.
- **Consequence:** the https-identity check from D-004 moves to Phase 3.2, because the Worker that serves the
  identity does not exist in Phase 0.3.

## D-016 — Build order inside M1 puts the hard requirements first; release build rehearsed in Phase 3.2
- **Date:** 2026-12-13 · **Status:** accepted
- **Context:** About 77 hours remained when development started. In number order, the required connect + sign
  flow (3.1, 3.2) was the last of 15 phases in M1, and the first release-mode build was in Phase 3.5 or 6.1.
  Running out of time in Phase 2 would have left no valid entry; a minification problem found in Phase 6 would
  have left no time to fix it.
- **Decision:** Keep the phase numbers, change the order: `… 2.1 → 2.2 → 3.1 → 3.2 → 2.5 → 2.3 → 2.4`
  (`ROADMAP.md` → Milestones). A release-variant APK is built and checked in Phase 3.2. A fixed cut time
  (2026-12-15 00:00 UTC) replaces "about one day".
- **Would change it:** nothing before submission. After the hackathon, number order applies again.
- **Amended by D-019 (2026-12-13):** the cut time is withdrawn. The build order and the release build in
  Phase 3.2 stay.

## D-017 — Corrections from the pre-build review (2026-12-13)
- **Date:** 2026-12-13 · **Status:** accepted
- **Position snapshot.** The poller could not evaluate `exit_gap` or put paper/exit value into an alarm, because
  nothing told it the size of the position. `alarm_rules.balance` now holds a snapshot, refreshed on every
  portfolio fetch and once more just before firing (`ARCHITECTURE.md` §4.2).
- **No alarm state in the public portfolio.** `Holding.hasAlarm` is removed: the portfolio response is public and
  cached per wallet, so it would have leaked who has alarms and shown a stale bell. The app marks armed holdings
  from `GET /alarms`.
- **Token side is not always CoinGecko's base token.** The exit-value maths decides the side per pool (`DATA.md` §3).
- **`price_drop` uses our stored samples** (drop from the highest sample in the window), not only CoinGecko's
  window change, and the product no longer claims to catch brief wicks.
- **D1 on the Free plan allows 50 queries per invocation** (a `db.batch()` counts as one). The poller and the
  routes batch their statements (`ARCHITECTURE.md` §4.4). (On Workers Paid the limit is 1,000 — D-018;
  batching stays.)
- **Real keys exist only in Worker secrets.** `api/.dev.vars` holds placeholders; values are piped into
  `wrangler secret put`; secret files live in `~/keys/` (`ARCHITECTURE.md` §4.5).
- **Simulated alarms** carry a `simulated` flag in the database, the contract and the push payload.

## D-018 — The backend runs on the owner's Workers Paid plan
- **Date:** 2026-12-13 · **Status:** accepted (the owner's statement; confirmed at the first deploy in Phase 0.4)
- **Context:** D-005 and the review designed around the Workers Free limits (10 ms CPU, 50 subrequests and 50 D1
  queries per invocation). The owner said on 2026-12-13 that their Cloudflare account has the Workers Paid plan.
- **Decision:** Design for the Paid limits, read from the Cloudflare docs the same day: 30 s CPU per invocation by
  default (requests and the every-minute cron), 10,000 subrequests and 1,000 D1 queries per invocation, no daily
  request cap. `MAX_WATCHED_POOLS` is 150 (poller: 3 CoinGecko calls per minute, 129,600 credits/month, 150,400
  credits of headroom). The "stop at 40 subrequests" rule is removed. D1 statements are still batched, now for
  speed rather than to stay under a wall.
- **Not changed:** no KV, Durable Objects or Queues in v1. The streaming idea in D-011 stays parked: it needs
  Durable Objects and a redesign, and is in no phase.
- **Cost:** the US$5/month subscription the owner already pays. Expected usage sits inside the included amounts
  (the cron is 43,200 invocations a month against 10 million included requests; at most about 6.5 million D1 rows
  written a month against 50 million). Usage above the included amounts is billed, so the poller stays bounded;
  a Workers spending limit in the dashboard is the owner's option.
- **Would change it:** the first deploy shows the account is on Free → stop, tell the owner; D-005's limits apply
  again until it is sorted out.

## D-019 — No feature is cut because of the deadline
- **Date:** 2026-12-13 · **Status:** accepted (the owner's instruction)
- **Context:** D-016 set a cut time after which unfinished features would be skipped, and the review suggested
  that only M1 plus the release was realistic. The owner rejected that: the deadline must not make us cut features.
- **Decision:** Every phase in `ROADMAP.md` is built in full, in the build order. No phase is skipped or shrunk and
  no "Done when" check is lowered to save time. The cut time is withdrawn. The open question "Exit (M2) or alarms
  (M3) first" is closed: both are built, in number order.
- **Kept from D-016:** the build order inside M1 and the release build in Phase 3.2 — they reorder work, they cut
  nothing.
- **Honesty:** the submission date is still a fact (`SUBMISSION.md`), and hard rule 11 still applies: nothing is
  reported as done or shown as working unless it is. What is submitted, and when, is the owner's decision.
- **Would change it:** only the owner.

## D-020 — Proof that the app was scaffolded from the official template
- **Date:** 2026-12-13 · **Status:** accepted (record for the hackathon's template rule, `SUBMISSION.md`)
- **Command (run from the repository root, Phase 0.2):**
  `npx solana-mobile@latest create mobile --template expo-kit-wallet --pm npm --skip-git`
  with `solana-mobile` CLI **0.7.0**, template id `gh:solana-mobile/templates/mobile/expo-kit-wallet`
  ("Expo Kit Wallet example"). It created only `mobile/` (nothing outside it).
- **Versions installed by the template:** Expo 58.0.26, React Native 0.88.0, React 19.3.0, TypeScript ~6.0,
  heroui-native 1.1.2 (`package.json` says `^1.0.3`), `@solana/kit` ^8.5, `@wallet-ui/react-native-kit` ^4.4.1,
  uniwind ^1.7, tailwindcss ~4.1.
- **Kept as generated:** the template's tabs, code, lint/format config, its `README.md`, `LICENSE`,
  `og-image.png`, and the agent skills it installs (`mobile/.agents/`, `mobile/.claude/`, `skills-lock.json`).
- **Changed in Phase 0.2 (identity only):** `app.json` name `Exit`, slug `exit`, scheme `exit`,
  `android.package` `com.exitapp.mobile` (confirmed by the owner, frozen), `version` 0.1.0,
  `android.versionCode` 1, `userInterfaceStyle` dark; `mobile/.nvmrc` (Node 26.15.0); `npm run check`
  (tsc + expo lint + prettier --check; unit tests join it when the first tests exist).
- **Would change it:** nothing — this entry is a record, not a choice.

## D-021 — Wallet findings on the Redmi 10C (Phase 0.3)
- **Date:** 2026-12-13 · **Status:** accepted (record; resolves the error-shape and sign-only items of D-004 and D-006)
- **Wallets tested:** the organisers' Fake Wallet only (`com.solana.mobilewalletadapter.fakewallet`, from
  `@solana-mobile/wallet-adapter-mobile@2.3.0`, installed with `npx solana-mobile@latest device install fakewallet`,
  CLI 0.7.0). No real wallet was installed yet (owner item 4); the real wallet is tested in 3.2 (D-015).
  App side: the unmodified template on devnet — `@wallet-ui/react-native-kit` 4.4.2,
  `@solana-mobile/mobile-wallet-adapter-protocol(-kit)` 3.0.3, identity `{ name: 'Mobile', uri: 'mobile://mobile' }`.
- **Results (all on the phone, evidence in `docs/evidence/phase-0.3-*.png`):** connect ✔ (account
  `FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo`, "fakewallet account 0") · sign message ✔ · sign-in ✔ ·
  sign-only transaction ✔ (Solana Mobile playground, `signTransactions`, not sent) · `getCapabilities` read.
- **No wallet installed** (`pm query-activities … solana-wallet://` → "No activities found"): `connect()` rejects at
  once with `SolanaMobileWalletAdapterError`, `code: 'ERROR_WALLET_NOT_FOUND'`, message "Found no installed wallet
  that supports the mobile wallet protocol." (native: `ActivityNotFoundException` for the `solana-wallet:` intent).
  Detect it before calling connect with the same intent query, or branch on this code.
- **Cancelled** (user leaves the wallet with Back): the native module rejects with the *code*
  `'Session not established: Local association cancelled by user'` (the code string itself is that sentence,
  not `ERROR_ASSOCIATION_CANCELLED`); inside an open session the pending call fails with
  `java.util.concurrent.CancellationException`. The template's check matches both and shows a friendly toast
  "Wallet connection canceled" with "Try again" — no crash.
- **Declined** (user taps Decline): `SolanaMobileWalletAdapterProtocolError`, `code: -1`
  (`ERROR_AUTHORIZATION_FAILED`), message "-1/authorization request failed". **wallet-ui retries `authorize` once
  without the auth token on code -1**, so the wallet asks a second time and the user must decline twice. The
  template then shows the raw text under "Could not connect wallet" — no crash, but not friendly. A declined
  sign request rejects with "sign request declined". **3.2 must:** treat code -1 on connect/sign-in, and the decline
  of a sign request, as "declined" with our own copy, and accept the double prompt (it comes from the library).
- **Sign-in:** the Fake Wallet answered `authorize` with a `sign_in_payload` without a `sign_in_result`; the
  protocol library then signed the SIWS text with `sign_messages` itself (`signInFallback`). The app still gets
  `signedMessage` + `signature`, so the 3.1 server must verify the signature over the returned `signedMessage`
  bytes and parse the fields from that text — never rebuild the message on the server.
- **Sign message:** `signMessages` returns the message bytes followed by the 64-byte Ed25519 signature
  ("Hello Solana!" → 13 + 64 bytes).
- **Capabilities (`getCapabilities`, Fake Wallet):** `supports_sign_and_send_transactions: true`,
  `features: ['solana:signTransactions', 'solana:signInWithSolana']`, transaction versions `legacy` and `0`,
  10 messages / 10 transactions per request, no clone authorization. **Sign-only is supported** — D-006's
  `/order` + sign-only + `/execute` path stays the plan; re-check the real wallet in 3.2/3.4.
- **Identity verification:** the Fake Wallet shows "Status: Verification failed" for the template's
  `mobile://mobile` identity and "Verification successful" for the playground's `http://localhost:4747` origin.
  It still authorized. This supports using an https identity (`ARCHITECTURE.md` §5); checked in 3.2.
- **Fake Wallet quirk:** its prompt screen draws a moment before the request arrives; a tap in that moment is lost.

## D-022 — Backend skeleton facts (Phase 0.4)
- **Date:** 2026-12-13 · **Status:** accepted
- **Deployed:** Worker `exit-api` at `https://exit-api.alfarieshsalman.workers.dev` (the account's workers.dev
  subdomain); D1 database `exit-db` (`08bcf87b-fbe0-470f-839b-069875db92c7`), created in region APAC; migration
  `0001_initial.sql` applied remotely (the 9 tables of `ARCHITECTURE.md` §4.2).
- **Workers Paid confirmed:** the deploy accepted `limits.cpu_ms: 30000`, which the Free plan rejects (D-018).
- **Tests:** `@cloudflare/vitest-pool-workers` is deprecated and renamed `@cloudflare/vitest-plugin` (README of
  0.23.0). We use `@cloudflare/vitest-plugin` 1.11 with `vitest` 5: the `cloudflareTest()` Vite plugin,
  `readD1Migrations()` in the config and `applyD1Migrations()` in a setup file, and `exports.default.fetch()`
  from `cloudflare:workers` (the old `SELF` is gone). Tests run in the Workers runtime against a local D1.
- **Cache API on workers.dev works** (resolves the UNVERIFIED item in `ARCHITECTURE.md` §4.3): a throwaway Worker
  on the same subdomain did `caches.default.put` then `match` → HIT on three later requests; the probe was deleted.
- **Required secrets gate:** `secrets.required` in `wrangler.jsonc` makes `wrangler deploy` fail while a secret is
  missing, and `wrangler secret put` cannot run before the Worker exists. So the first deploy was made without the
  gate; it was put back on 2026-12-13 after the owner set `COINGECKO_API_KEY` and `SESSION_SECRET`.
- **Poller run time:** `GET /v1/health` reads `pollerLastRunAt` from the `cache` table, key
  `meta:poller_last_run_at` (Unix seconds); the poller (4.3) writes it. No extra table.
- **Wrangler, not `cf`:** Wrangler 4.173 now recommends the new `cf` CLI for new projects. We keep Wrangler, as
  `ARCHITECTURE.md` and CLAUDE.md specify; `cf` is not installed.
- **Not yet:** the cron trigger is added with the poller in 4.3; `npm run sync:contract` first writes the mobile
  copy in 0.5 (the app has no `zod` yet); both `--check` modes were tested against a scratch file.

## D-023 — App-to-backend wiring (Phase 0.5)
- **Date:** 2026-12-13 · **Status:** accepted
- **New packages in `mobile/`:** `zod` 4 (same major as `api/`), `@tanstack/react-query-persist-client` and
  `@tanstack/query-async-storage-persister` (TanStack's own persistence; they add nothing a template library
  already does), `expo-network` (native; tells React Query's `onlineManager` when the phone is offline, as the
  TanStack React Native guide recommends; adds `ACCESS_NETWORK_STATE`/`ACCESS_WIFI_STATE` itself), and `vitest`
  (dev only) for unit tests of pure modules — the template ships no test runner (`ARCHITECTURE.md` §12).
- **Async persister, not the sync one:** TanStack marks `createSyncStoragePersister` deprecated ("removed in the
  next major version") and says `createAsyncStoragePersister` accepts a synchronous storage. MMKV is wrapped as
  `getItem`/`setItem`/`removeItem`. Persistence is opt-in per query with `meta: { persist: true }`; only
  successful queries are written; `maxAge` 24 h = `gcTime`; the app version is the cache `buster`.
- **Hidden tab ≠ `href: null`:** in Expo Router 58 (`expo-router/js-tabs`), `href: null` turns into
  `hidden: true`, and a hidden tab now redirects away — `router.push('/dev/diagnostics')` and the deep link both
  landed on the Wallet tab (the docs still describe the old behaviour; the source carries a TODO saying so).
  The `dev` route is kept reachable without a tab button by `tabBarButton: () => null` and
  `tabBarItemStyle: { display: 'none' }`. Phase 1.3 replaces the tab layout; re-check there.
- **Typed errors:** `ApiError.kind` is `network` (fetch threw, or 15 s timeout), `unauthorized` (401/403),
  `rate_limited` (429), `server` (any other non-2xx, status kept), `invalid_response` (not JSON, or fails the zod
  contract). React Query retries twice, only `network` and 5xx. A cancel from React Query is rethrown unchanged.
- **Contract check in both projects:** `npm run check` in `mobile/` and in `api/` now starts with
  `sync:contract:check`, so a stale `mobile/src/lib/api/contract.ts` fails both.

## D-024 — Theme, fonts and provider setup (Phase 1.1)
- **Date:** 2026-12-13 · **Status:** accepted
- **Dark only:** `forceDarkTheme()` (`Uniwind.setTheme('dark')`) runs once when `app-providers.tsx` loads. Uniwind
  follows the system theme by default; setting an explicit theme turns that off. The template's theme switcher and
  its hex constants are gone; `useTheme()` now reads `background`, `separator`, `foreground`, `muted` and `accent`
  with HeroUI's `useThemeColor` for navigation options and icons.
- **`global.css`:** the `dark` and `light` blocks are identical. Each holds the `DESIGN.md` §2 tokens plus HeroUI
  1.1.2's own dark defaults for the tokens §2 does not set (overlay, fill, field, segment, shadows…), so the light
  variant cannot fall back to HeroUI's light values. `--radius` and the fonts are set in `@theme`.
- **Inter:** from `@expo-google-fonts/inter` (font files only, no code), embedded at build time by the `expo-font`
  config plugin — no runtime loading, no splash wait. On Android the family name is the file name, so
  `--font-normal/-medium/-semibold/-bold` are `Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`,
  `Inter_700Bold` (HeroUI needs all four or none). Plain React Native `Text` without a `font-*` class still uses
  the system font: new UI sets a `font-*` class or uses HeroUI's text components.
- **Provider config:** `textProps` and `textInputProps` with `maxFontSizeMultiplier: 1.5`; toasts at the top
  (primary actions sit at the bottom), variant `default`, at most two visible.
- **Bottom sheets:** `@lodev09/react-native-true-sheet` 4.x installed with `npx expo install` (HeroUI 1.1.2's
  optional peer, `^4.1.0`). HeroUI's `BottomSheet` is ref-controlled (`present()` / `dismiss()`, `onDidDismiss`);
  the old `isOpen`/`Trigger`/`Portal` API no longer exists. A test sheet lives in Diagnostics → Theme.
- **First frame:** `app.json` `backgroundColor`, `android.backgroundColor` and the splash background are
  `#080a0d`, the sRGB value of `--background`. `app.json` is config, not `src/`; brand assets come in 6.2.

## D-025 — Shared components, formatting rules and the contrast check (Phase 1.2)
- **Date:** 2026-12-13 · **Status:** accepted
- **Formatting details `DESIGN.md` §3 left open** (all in `src/lib/format.ts`, tested row by row):
  subscript-zero notation starts at **four** zeros after the decimal point (`0.00004213` → `$0.0₄4213`,
  `0.0004213` stays plain); USD below 1 keeps at least two decimals (`$0.50`); negative values use the
  typographic minus `−` (U+2212); `%` and the "gap" label are joined by a no-break space so they never wrap
  away from the number; changes that round to `0.0` carry no sign; token amounts below 10,000 show at most two
  decimals, compact units are K, M, B, T with one decimal (`12K`, `57.8M`); times read `just now`, `N min ago`,
  `N h ago`, then `12 Dec 2026` (a time slightly in the future reads `just now`). Grouping is done by hand, not
  with `Intl`, so Hermes and the Node tests give the same output.
- **Gap in dollars comes from the backend.** `DESIGN.md` §6.3 shows "You would leave $1,150 (27.6 %) behind",
  but the app does no arithmetic on money (CLAUDE.md rule 4) and `DATA.md` §6 had no dollar gap. `gapUsd` is
  added to `Holding` and `Portfolio` in `DATA.md` §6 (the zod contract gets it in 2.1). `TwoNumberCard` takes
  `gapUsd`; without it the line reads "You would leave 27.6 % behind".
- **`Grade` lives in the contract.** `gradeSchema` was added to `api/src/contract.ts` now (synced to the app) so
  `GradeChip` and the gallery use the backend's own type; the rest of the portfolio shapes come in 2.1.
- **Contrast, measured from the tokens** (oklch → sRGB with the Oklab matrices, WCAG 2 ratio, soft fills alpha-blended over the page; computed with a
  throw-away Python script, values recorded here):
  foreground on background 18.2, on surface 16.8; muted 6.9 / 6.4; soft chip labels on their chips 5.9–10.3;
  Thin label (`--info`) 7.1 and Unpriced (`--muted`) 5.2 on the default chip; secondary button label 9.5;
  warning alert title 10.3. One failure: white (`--snow`) on `--danger` was **3.4:1** (No exit chip, danger
  button). Darkening `--danger` until white passes (L ≈ 0.58) pushes red text and icons on the dark background
  below 4.5:1, so `--danger-foreground` became `var(--eclipse)` (dark text) instead: **5.1:1**. Changed in
  `global.css` only, both variants, as `DESIGN.md` §2 asks. The soft chips' *fills* are 1.1–1.4:1 against the
  page; the chip is identified by its label (≥ 4.5:1), which is how the "chips ≥ 3:1" rule is read.
- **Token icon letters appear without a fade.** On the Redmi, `Avatar.Fallback`'s entering animation sometimes
  stayed at opacity 0 after a JS reload (the letters were in the tree but invisible). `TokenIcon` passes
  `animation="disabled"` to the fallback; the image itself keeps HeroUI's default.
- **The attribution link is the one CoinGecko URL in `mobile/`.** `ARCHITECTURE.md` §3 forbids CoinGecko URLs in
  the app; that rule is about API hosts. `DESIGN.md` §9 requires a link to the CoinGecko API web page, opened in
  the browser with `Linking`, never fetched. It lives in `attributionCopy.url` (`src/lib/copy.ts`).
- **Icons are hidden from screen readers** in the shared components (Ionicons renders a glyph character, which
  TalkBack read as an empty item and which put a stray comma at the start of row labels).

## D-026 — Owner's design corrections to Phase 1.2: icons, squircles, radius, buttons, alignment
- **Date:** 2026-12-13 · **Status:** accepted (the owner, acting as UI/UX lead, after seeing the gallery)
- **Icons: Hugeicons Pro *stroke-sharp*, kept out of the repository.** The owner wants every icon from their
  licensed Hugeicons Pro stroke-sharp set (`@hugeicons-pro/core-stroke-sharp` 4.3.4, local SVG export). The Pro
  licence forbids Pro SVGs in a public repository ("Not in the repository itself", hugeicons.com licensing
  FAQ) but allows the icons inside a shipped app as long as they are not offered as downloadable files. The repo
  must be public (Phase 6.3), so — the owner's choice of three options — only the *names* are committed
  (`src/components/icon/icon-names.ts`); `scripts/build-icons.mjs` reads the SVGs from `HUGEICONS_SVG_DIR`
  (default `~/Documents/huge-icons/svg/stroke-sharp`) into the git-ignored `icon-data.generated.ts`, run by
  `npm run icons` before `check`, `dev`, `android` and `build`. Without the folder (a fresh clone) every icon
  becomes a neutral square placeholder, so the public repo still compiles and runs. `check-secrets.sh` fails if
  the generated file is ever tracked. Drawn with `react-native-svg`'s `SvgXml` (already a dependency). Every
  `@expo/vector-icons` use is gone, and HeroUI's own icons (list chevron, alert indicators) are passed ours
  as children; `@expo/vector-icons` stays installed only because the template ships it.
- **Token icons are squircles.** First tried `react-native-fast-squircle` 1.1.7 (native view). On the Redmi
  its corners measured as a plain circular arc (radius 12 dp, no smoothing): it patches React Native's internal
  background drawables, which do not take its path on RN 0.88. It was removed. The squircle is now an SVG path
  (`src/lib/squircle-path.ts`, Figma's corner-smoothing method, unit-tested) drawn with `react-native-svg`
  (already a dependency): radius 25 % of the side, smoothing 1, so each curve runs from the middle of a side.
  The token image is clipped to it; the letters sit under the image, show while it loads and when it fails, and
  are dropped once Android reports the load. HeroUI `Avatar` is no longer used for tokens.
- **Radius and cards.** `--radius` 0.875rem was multiplied by HeroUI (cards, sheets, alerts, dialogs use 3×),
  giving ~42px cards. Now 0.25rem: 12px cards, 6–7px fields, buttons 8px, grade chips stay pills
  (`rounded-full`). The segmented control (percent picker) and the switch are 8px too, not pills. Cards are flat
  fills: `--surface-shadow` is none, so there is no 1px ring (the owner's reference: a plain filled card).
- **Row dividers.** Rows inside a list card are separated by a hairline (`<ListDivider inset=…>`, HeroUI
  `Separator` thin) that starts where the row's text starts and runs to the card's right edge, so the leading
  icons stay one clean column.
- **Buttons after Kumo** (Cloudflare's design system, used as a reference only — nothing copied or installed):
  8px corners, 1px edge, faint drop shadow, a 1px lighter line along the top of filled buttons, foreground
  labels on secondary/ghost/outline (the green label is now only on primary), `danger-soft` reads as Kumo's
  "secondary destructive". Kumo's 36–40px desktop heights are raised to 36 / 48 / 52 dp for touch (DESIGN §4).
  Done by overriding HeroUI's button classes in `global.css`, so every `Button` in the app follows it.
- **Chip alignment.** On the Redmi the grade chip sat 3.5 dp above the symbol: rows centred the boxes, and
  Android places Inter's glyphs low in their line box. Baseline alignment changed nothing on Android. The
  cause: Android puts all of a text's extra line height (16/24 body, 12/16 chip label) and its font padding above
  the glyphs. Text centred against a chip now uses Inter's natural line height without font padding
  (`tightLineBox`: 20 for body, 15 for xs); measured offset after the fix 0.4 dp. The exit value on the right uses
  the same box so both columns keep their second lines level.
- **HeroUI Pro considered, not used.** The owner asked to consider it; CLAUDE.md rule 9 forbids the paid
  `heroui-native-pro`, and none of these corrections needs it. Open for the owner to decide.

## D-027 — Navigation shell: motion, glass, route guards and what the fixtures stand for (Phase 1.3)
- **Date:** 2026-12-13 · **Status:** accepted (the owner asked for an impressive, clean, elegant design with smooth
  transitions that stays fast, gave Claude the designer's role, and allowed changes to 1.1 / 1.2 work)
- **Motion replaces "HeroUI defaults only" (DESIGN §7).** The owner asked for transitions such as a row growing
  into its detail screen. Chosen: Reanimated *shared element transitions* for the token icon and grade chip
  between a holding row and the token screen, a staggered rise for the sections of a screen, and a one-time
  growing exit meter. All of it animates transform and opacity only, on the UI thread, from one file
  (`src/lib/motion.ts`). Numbers still never count up. Shared transitions need **`react-native-reanimated`
  4.8.1 and `react-native-worklets` 0.14.1**, one minor above what Expo SDK 58 pins (4.7.1 / 0.13.0); the debug
  build and every screen were checked on the Redmi with them. `expo install --check` will report the two
  packages; do not "fix" them back.
- **The shared element moves on a timed curve, not a spring** (420 ms, bezier 0.2, 0, 0, 1): a spring covers most
  of the distance in its first frames, which are the frames a slow phone loses while the new screen draws.
- **Glass only where it shows, one blur per screen.** The owner asked to consider blur / glassmorphism and for
  an honest opinion. Answer given and built: frosted glass on the tab bar and on the token screen's sticky
  action bar (`GlassBar`, `expo-blur`, real blur on Android 12+, plain translucent panel below); none on cards —
  on a near-black page a glass card shows nothing because nothing moves behind it, and every blur costs frames.
  Measured on the Redmi 10C while scrolling Portfolio (frame time median / 90th / 99th percentile, janky
  frames): no blur 20 / 24 / 32 ms, 9.8 %; one blur at `blurReductionFactor` 4: 26 / 31 / 36 ms, 16.5 %; two
  blurs at factor 2: 28 / 32 / 48 ms, 23 %. So the second blur (behind the status bar) became a solid strip.
  The owner accepts slight stutter on the Redmi and will judge on the Galaxy S23+.
- **Our own tab bar, drawn over the navigator.** `Tabs` from `expo-router/js-tabs` with `tabBar={() => null}`;
  `ShellUiTabBar` is a sibling of the navigator inside `(tabs)/_layout.tsx`, because the blur must read the
  screens as a `BlurTargetView`, not sit inside them. Screens pad their bottom with `useTabBarSpace()`.
- **Route guards instead of `src/app/index.tsx`** (ARCHITECTURE §3.2 said "redirect: welcome or (tabs)"). Two
  `Stack.Protected` groups keyed on `viewMode`; each needs `redirectTo`, otherwise expo-router 58 falls back to
  the first route by file name (it opened `dev/cluster`). Verified on the phone in all four directions:
  sample, watch, connect + sign in, leave.
- **Token open is drawn in two steps.** The title bar, position card and "Why" list first; chart, pools, PnL and
  alarm editor 240 ms later (`useDeferredMount`). Press-to-first-frame on the Redmi with a production JS bundle
  fell from 215–260 ms to about 190 ms (first open 554 → 317 ms).
- **Contract shapes added ahead of their endpoints.** `holding`, `portfolio`, `alarmLevel`, `alarmRuleType`,
  `alarmRule` and `alarmEvent` schemas are in `api/src/contract.ts` now, copied from `DATA.md` §6, so the
  fixtures are typed by the real contract. The token-detail shapes (signals, pools, PnL, chart) are still local
  types in `mobile/src/lib/fixtures/tokens.ts`; they move into the contract with their endpoints in 2.3.
- **Fixtures are labelled.** Every data screen says "Example data. Live values arrive in a later build."; the
  Welcome card is tagged "Example"; alarm events are tagged "Simulated"; sign-in says that this build enters
  owner mode without a signature; "Save alarm", "Confirm in wallet" and the sound / dust switches say that they
  do nothing yet. Nothing in 1.3 pretends to be live (hard rule 11).
- **Component changes to 1.2 work.** `TwoNumberCard` leads with the exit value and carries the new `ExitMeter`
  (one bar: green = what comes out, coloured end = what stays behind; widths only, no money maths in the app).
  `TokenIcon` letter fallbacks get a quiet per-token tint (`src/lib/token-tint.ts`, fixed lightness and
  saturation, contrast about 9:1) — the one place a colour is not a theme token, because the hue is computed.
- **Template leftovers removed.** The template's `(wallet)`, `tools` and `settings` routes and their screens are
  gone; the sign / send tools and the cluster screen moved under `dev/`. Also removed: the client-side Seeker
  hooks (`use-has-seeker-genesis-token`, `use-get-primary-skr-domain`) and `mainnet-rpc.ts`, which called
  `api.mainnet-beta.solana.com` straight from the app — against hard rule 2, and Phase 5.2 does these checks on
  the backend. Still present from the template: the developer cluster screen's public devnet / testnet URLs
  (`cluster-store.ts`); Phase 3.2 replaces the cluster with mainnet through our RPC proxy.
- **Open:** on the Redmi debug build the *open* transition (row → token) is close to a cut — the new screen
  appears in one or two frames and the glide is barely visible — while *back* is smooth. Cause not pinned down
  (the first frame of the new screen takes up to ~150 ms on this phone; debug native code is unoptimised). To be
  judged again on a release build and on the Galaxy S23+ (Phase 3.5 / 5.3) before any more work goes into it.


## D-028 — Portfolio API details (Phase 2.1)
- **Date:** 2026-12-13 · **Status:** accepted
- **Dust is a query switch.** `GET /v1/wallets/:address/portfolio` leaves out priced holdings under $1 and
  reports `dustHiddenCount`; `?includeDust=1` (or `true`) keeps them (`portfolioQuerySchema` in the contract).
  The cache holds the raw E1 rows, so both views come from one upstream call. **Totals count every priced holding,
  shown or not**, so the hide-dust switch (2.2) never moves the two numbers.
- **One page of 100.** E1 is asked once, sorted by value, `per_page=100` (its maximum). Holdings past the 100th
  (a wallet seen in testing holds 4,142 tokens) are the smallest ones and are not in the response or the totals;
  the paper total of that wallet was within 0.02 % of CoinGecko's own `total_value_usd`.
- **Native SOL and wrapped SOL.** E1 names native SOL by the System Program id `1111…1111` (token type
  `native`); wrapped SOL (`So11…1112`) is SOL in a token account. Both are in the always-liquid list with the
  stablecoins (DATA.md §3 named only native SOL).
- **Icons come from `token_meta`, filled from E3.** E1 has no image field (checked in the OpenAPI spec and live).
  For the holdings the response will show, missing or week-old `token_meta` rows are fetched with E3
  (`tokens/multi`, 50 mints per call, so at most 2 credits for a new 100-token wallet) and stored, also when
  CoinGecko does not know the mint, so it is not asked again for a week. Native SOL uses wrapped SOL's metadata.
  Icons are decoration: an E3 failure leaves `iconUrl` null and never fails the response. Only `https://` URLs
  are passed on.
- **Unnamed tokens** (E1 sends `symbol: null` and `name: null` for some spam mints) are labelled with a
  shortened mint, `3zDY…o6NB`, so the app never shows an empty label.
- **Cache and fallback.** E1 rows are cached per wallet (L1 in-isolate map, L2 D1 `cache` key `cg:e1:<address>`):
  fresh for 60 s (`source: "cache"`, `updatedAt` = the time of the upstream fetch), kept 24 h. When CoinGecko
  fails, rate-limits us, sends an unexpected shape, or the daily budget is spent, an older copy is served with its
  true age instead of an error. Without one: 503 `data_delayed` (budget), 503 `upstream_busy` (429 after
  retries), 502 `upstream_error`. Expired cache rows are not pruned yet; the poller (4.3) does it.
- **CoinGecko client guards** (`services/coingecko.ts`): token bucket of 300/min per isolate (a caller that would
  wait over 2 s gets `upstream_busy`), 10 s timeout, two retries with jittered exponential backoff on 429 / 5xx /
  timeout / network error and none on other 4xx, one `usage_daily` increment per HTTP 200, and cache-only at
  95 % of the 16,000 daily credits. The 80 % "reduced" level exists (`creditLevelFor`); the poller reads it in 4.3.
- **Per-IP limit** for this public route: 60 requests a minute per isolate (`FixedWindowLimiter`), 429
  `rate_limited` with `Retry-After`.
- **Health reports credits.** `GET /v1/health` now fills the optional `creditsRemaining` from E12 (`/key`,
  cached 5 minutes); when that call fails the field is left out and health stays `ok`.
- **Rounding:** money and percentages round half away from zero, so a loss and a gain of the same size round
  alike. Sums use unrounded values; each field is rounded once.
- **Worked example corrected.** DATA.md's "≈ $273,400" for 1WIN is the value before the assumed 0.3 % fee;
  with the fee it is ≈ $272,575 (gap 81.7 %). The doc now says both.
- **Not done here, on purpose:** refreshing `alarm_rules.balance` on each portfolio fetch (ARCHITECTURE §4.2) —
  no rules exist before 4.1, which wires it into this route.

## D-029 — Portfolio screen on live data (Phase 2.2)
- **Date:** 2026-12-13 · **Status:** accepted
- **Watch and owner modes are live; the sample wallet stays on fixtures until 2.5** (sample mode went live in 2.5, D-032). The sample wallet of 1.3 has
  an invented address, so asking the API for it would only produce an error. Until 2.5 brings the curated
  sample wallets (`GET /v1/sample-wallets`), sample mode keeps the fixture portfolio and its "Example data"
  label. `usePortfolio(mode)` chooses by `mode.kind`.
- **One mapping for every live data screen.** `toDataView` (`src/lib/data-view-state.ts`, unit-tested) turns a
  React Query result into the four states. Data on hand always wins: offline it is shown with the offline banner
  and its age; a refresh that fails while online keeps it on screen under a "Could not refresh" notice with the
  reason. Offline with nothing cached is an error with its own words, not an endless skeleton (React Query pauses
  the fetch instead of failing it).
- **The age shown is the server's `updatedAt`**, i.e. when CoinGecko was asked, not when the phone received it —
  a cached answer from the backend is as old as its upstream fetch.
- **Hide dust is part of the query key** (`['portfolio', address, { includeDust }]`), so both versions are cached and
  persisted; flipping the switch keeps the current list on screen while the other loads (placeholder data, only
  for the same address). The switch lives in Settings and as a link under the list; totals do not move (D-028).
- **Server error codes get app words** (`apiErrorCodeCopy` in `src/lib/copy.ts`): `invalid_address`,
  `data_delayed`, `upstream_busy`, `upstream_error`; other codes fall back to the error kind.
- **Paste button in "Watch an address"** uses `expo-clipboard` (Expo SDK 58 module, ~58.0.4; native, so it needed a
  rebuild). A pasted text is checked at once and the error shows without pressing the button.
- **The developer "Data screens show" switch still works on live data** (`withDevDataState`), so the four states
  stay checkable on the phone.

## D-030 — Sign-in API details (Phase 3.1)
- **Date:** 2026-12-13 · **Status:** accepted
- **The payload is derived, not stored.** `POST /v1/auth/siws/nonce` returns `{ payload }` with domain = host of
  `APP_ORIGIN`, uri = `APP_ORIGIN`, a fixed statement, a 128-bit hex nonce, `issuedAt` = expiry − 10 min,
  `expirationTime`, version `1` and chain id `solana:mainnet` (the Wallet Standard id wallet-ui uses). The
  `nonces` row keeps only the nonce and its expiry, and the server rebuilds the exact payload from it. No
  `address` in the payload: the wallet picks the account. No schema change.
- **Verify reads the fields from the signed text** (D-021): the signed bytes are parsed with the grammar of
  `@solana/wallet-standard-util` (the layout the wallet adapter writes), every issued field must match exactly,
  and fields we never issue (`Not Before`, `Request ID`, `Resources`) must be absent. Bytes travel as strict
  standard base64 (`signedMessage`, `signature`); the address as base58. Ed25519 through WebCrypto (`Ed25519`,
  works in workerd and in the deployed Worker).
- **Order differs slightly from ARCHITECTURE.md §5:** the nonce is consumed *after* the signature check, with an
  atomic `UPDATE … WHERE used_at IS NULL AND expires_at > now RETURNING`. Single use holds (a test sends the same
  body twice at once: exactly one 200), and a forged request can no longer burn a real user's nonce. §5 updated.
- **Error codes the app will map in 3.2:** `invalid_request` (400), `nonce_unknown`, `nonce_used`, `nonce_expired`
  (→ request a new nonce once, silently), `message_invalid`, `signature_invalid`, `unauthorized`,
  `session_expired` (all 401), `rate_limited` (429).
- **Sessions:** HS256 via `hono/jwt`, claims `sub` (address), `iat`, `exp` (30 days), `iss` = `APP_ORIGIN`,
  `aud` = `exit-app`. The Worker refuses to sign or verify when `SESSION_SECRET` is shorter than 32 characters
  (the deployed secret passes). `GET /v1/me` answers 401 when a valid token names a wallet with no row.
- **RPC proxy:** single calls or batches of up to 20, body ≤ 64 KB, the six allowlisted methods of §5; a body
  with any other method is refused whole with 403 and never reaches the provider; upstream 429 → 503
  `upstream_busy`, other failures → 502, and the provider URL never appears in a response or a log line.
  `SOLANA_RPC_URL` is now in `secrets.required`.
- **Favicon:** `/favicon.ico` serves PNG bytes (bundled with a wrangler `Data` rule), for now the template's
  192 px icon; the brand icon replaces the file in 6.2.
- **Limits:** sign-in routes 20/min per IP, `/v1/rpc` 120/min per IP, `/v1/me` 60/min per wallet (in-isolate,
  best effort, §4.3).
- **Not yet:** expired nonce rows are deleted by the poller's hourly clean-up (4.3); `.skr` and Seeker Genesis
  Token lookup at sign-in come in 5.2 (`skrName` null, `isSeeker` false until then).
- **To check in 3.2:** that a real wallet signing natively (not through the adapter's fallback) writes the same
  layout, including `Chain ID: solana:mainnet`; if one differs, relax only the formatting, never a field check.

## D-031 — Connect and sign in from the app (Phase 3.2)
- **Date:** 2026-12-13 · **Status:** accepted; real wallets checked in D-035 (Phantom, Solflare)
- **Identity and cluster:** the wallet identity is `{ name: 'Exit', uri: EXPO_PUBLIC_API_URL, icon: 'favicon.ico' }`
  — the same https origin the server writes into the sign-in message (D-030), so no second variable. The app runs
  on `solana:mainnet` through `<API>/v1/rpc`. The cluster store moved to a new MMKV key (`exit:cluster`): the
  template's key held a saved devnet choice and an empty mainnet URL that would outrank the new default on phones
  that ran earlier builds. Devnet, testnet and localnet stay for the developer screens.
- **https identity (resolves that item of D-004 for the Fake Wallet):** the Fake Wallet shows "Exit",
  `https://exit-api.alfarieshsalman.workers.dev`, cluster `mainnet-beta`, and authorizes and signs. It reports
  "Verification failed": its check is Android Digital Asset Links (a `/.well-known/assetlinks.json` naming our
  package and signing certificate), which we do not serve. It does not block anything; serving asset links needs
  the release keystore's fingerprint (6.1) and is parked in PROGRESS. A real wallet's behaviour is checked when the
  owner installs one.
- **wallet-ui 4.4.2 hands over base64 text, not bytes** (superseded by D-035: `signIn()` is no longer used). `convertSignInResult` passes the protocol's base64
  strings (`signed_message`, `signature`) through `TextEncoder`, so `signIn()` returns the UTF-8 of the base64 text
  (an 88-byte "signature"). The server rightly refused it (`invalid_request`). The app decodes it back
  (`features/auth/util/sign-in-request.ts`): a 64-byte signature is used as is; otherwise both fields are decoded
  from strict base64. This covers the adapter's sign-in fallback (Fake Wallet) and a wallet that signs in natively,
  because both arrive as base64 strings. If wallet-ui fixes it, the first branch takes over by itself.
- **No wallet installed** is detected before connect with `Linking.canOpenURL('solana-wallet:/v1/associate/local')`.
  Android 11+ only answers for schemes the app declares, so the config plugin `mobile/plugins/with-wallet-query.js`
  adds a `<queries>` entry. On the Redmi with the Fake Wallet it answers `true`; the dialog was checked by making
  it answer `false` from the debugger (the Fake Wallet was not uninstalled). The `ERROR_WALLET_NOT_FOUND` branch
  stays as the fallback (D-021).
- **Where failures land:** a cancelled, declined or timed-out *connect* stays on Welcome with a toast (DESIGN §6.1).
  A failed *sign-in* stays on the Sign in screen with a toast that says what happened, so the user can try again or
  skip without connecting a second time — the wallet is already connected at that point. Sign-in maps: cancelled,
  declined (`-3/sign request declined`), timeout (`ERROR_SESSION_TIMEOUT`, `ERROR_SESSION_CLOSED`), no wallet,
  expired nonce (retried once without a message first), signature or message refused (401), network, other.
- **Session:** token, expiry and address in expo-secure-store (`exit-session`), read synchronously at start so the
  API client can attach it. A guard in the root layout (`useSessionGuard`) checks owner mode on every start: the
  stored session must exist, match the owner address and be unexpired, and `GET /v1/me` must not answer 401;
  otherwise it clears the session and returns to Welcome with "You are signed out". Offline is not a failure.
  Sign out clears the mode first, then the session, then wallet-ui's cached authorization (`disconnect` is local
  only in wallet-ui 4.4.2 — it does not open the wallet).
- **Release variant:** `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a` (R8 on — Expo 58's
  `android.enableMinifyInReleaseBuilds=true`, debug-signed, 50 MB). Connect, sign in, close and reopen, and sign
  out all work on the Redmi with **no extra keep rules**, so none were added. Re-check after each native
  dependency is added (alarms, widget).

## D-032 — Sample wallets (Phase 2.5)
- **Date:** 2026-12-13 · **Status:** accepted
- **The picks.** Three public addresses in `api/src/config/sample-wallets.ts`, labelled "Sample wallet A/B/C" with
  a note about the holdings, never the owner (DATA.md §8). Found as DATA.md §8 says (E11 thin pools → E7 top
  holders), then checked through our own live portfolio route, because only our grades count. Chosen for a clear
  story each: A — stablecoins next to small tokens with thin and tight exits; B — one large position in a very thin
  pool (trapped, ~22 % gap); C — liquid coins beside tokens with no exit route. Together: five grades. Skipped:
  bot-sized wallets (100+ tokens, the list is cut at 100), wallets whose tokens carry crude names or right-to-left
  override characters, and wallets that only hold real-company-named tokens.
- **Holdings move.** A sample can sell or change at any time; the recheck command is in
  `docs/evidence/phase-2.5-sample-check.txt`. Changing a sample is a config edit and a deploy, no app release.
- **Warm-up without a cron.** The poller (4.3) does not exist yet, and the portfolio cache is fresh for only 60 s,
  so a scheduled warm-up would spend credits around the clock for nobody. Instead `GET /v1/sample-wallets` warms
  the three portfolios after it answers (`waitUntil`, through the same `loadPortfolio` as the portfolio route). The
  app asks for the list as soon as Welcome shows, so a judge who taps a sample seconds later gets a cache hit (live:
  0.12–0.20 s). A fresh cache costs no credit; the per-IP limit (60/min) bounds the rest, inside the 20,000
  monthly credits DATA.md §5 sets aside for this.
- **App.** A new `samples` feature owns the list (`useSampleWallets`, persisted to MMKV so Welcome can list them
  offline), a picker sheet and the rows. Welcome, the no-wallet dialog and the empty Portfolio open the picker;
  Settings shows the list inline. Sample mode now reads the live portfolio like watch mode, so D-029's fixture
  branch and the "Example data" footer are removed; the fixture portfolio remains only as the base of the token
  fixtures (until 2.4) and the developer "empty" state.
- **"Explore a sample wallet" opens a choice, not a wallet.** With three samples that each tell a different story,
  one extra tap is worth it; the timed first run was still 20.5 s of the 60 s budget.

## D-033 — Token detail API: Level 1, signals and block isolation (Phase 2.3)
- **Date:** 2026-12-13 · **Status:** accepted
- **Pump.fun curve offsets verified.** For eleven live SOL-quoted `pump-fun` pools (E6, 2026-12-13), CoinGecko's
  price equalled `(Q + 30) / (B + 279,900,000)` to within 0.01 % for ten and 1 % for one; the real balances alone
  give a price about 2.8 × too low. The bonding-curve model is therefore used, with these constants, for curves
  quoted in SOL only (a curve quoted in another token did not match). Sells are capped at the real SOL balance.
- **Concentrated pools are priced at the pool price, not from raw balances (correction to DATA.md §3).** Live
  Meteora/Orca/CLMM balances do not reflect the price (one Meteora BEAT/SOL pool held balances implying $0.0093 a
  token while BEAT traded at $0.0015), so the planned "constant product on real balances, capped at the quote
  balance" returned 2.5 × the paper value for a real position. These pools are now modelled as a constant-product
  pool holding their quote side and an equal value of the token (`B' = Q × quote price / token price`), still
  capped at the quote balance. Constant-product DEXes keep their real balances, which match their price.
- **Exit assets.** Level 1 routes a sell only into pools that pay out SOL, liquid-staked SOL (JitoSOL, mSOL, bSOL,
  JupSOL, INF) or a stablecoin. Live, RentCoin's pump-fun pools were other tokens' curves quoted in Rent; counting
  them made a thin position look fully liquid. The top 5 pools are the 5 largest exit pools; a token with none has
  no exit at Level 1 (multi-hop routes are for the exact quote, Level 2). Exit pools without numbers → Level 0.
- **Level 1 never exceeds paper value**; a pool quoted above the reference price does not create a negative gap.
- **Confidence** is the weakest model among pools carrying ≥ 10 % of the sell; Level-0 fallback is `low`,
  SOL/stablecoins and honeypots `high`, unpriced `null`. Most real tokens come out `low` because their largest
  pools are concentrated — that is the honest answer with CoinGecko's data.
- **Level 1 vs Level 0 can disagree.** The portfolio list keeps Level 0 (no extra calls, DATA.md §3); the detail
  uses Level 1. Seen live: RentCoin is *thin* in the list and *trapped* in the detail (its only SOL pool is
  lopsided). The detail is the better estimate; 2.4 shows the detail's own grade.
- **Signal tones not set by DATA.md §4:** `liquidity` is `bad` below the $500 no-exit floor, `neutral` while no
  stored samples exist (the poller writes them from 4.3), `good` otherwise; `sell_pressure` is `neutral` unless
  bad; the other signals are `good` below their thresholds. Unknown facts are left out.
- **Block isolation.** Token (E3), pools (E5 → E6), security (E4), holders (E7, only with `?wallet=`), PnL (E2,
  only with a wallet) and position (E1) are fetched in parallel; a failure empties its block and lists it in
  `unavailable`. Pools failing → Level 0 from the wallet's E1 row. Only when token, pools and security all fail and
  there is no position does the route answer 502/503. A 404 from CoinGecko means "unknown token", not a failure;
  E3 empty + no pools + no position → 404 `token_not_found`. SOL and stablecoins never 404 and fetch no E4/E7.
- **Caching:** every call is cached on its own with DATA.md §2 TTLs (E3/E5 60 s, E6 30 s, E4/E7 10 min, E2 5 min,
  E8 60 s) and kept 6 h (E8: 1 h) as a stale fallback; `updatedAt` is the oldest of token, pools and position.
  Cached values are the trimmed upstream shape (zod schemas without transforms), so the cache re-parses them.
  A cold detail view costs up to 7 credits (E1 usually cached from the portfolio); the chart 1 per range.
- **E2 per wallet:** no token filter, so one page of 300 sorted by `total_buy_usd_desc` — the positions a person
  spent most on come first. A token outside that page has no PnL block.
- **Chart:** 24 h = 96 × 15-minute candles, 7 d = 168 × 1-hour candles, USD closes oldest first. Young tokens and
  quiet hours give fewer points (empty intervals are not padded).
- **Mobile fixtures:** the contract now holds the token-detail types; the app still draws its 1.3 fixtures, which
  2.4 replaces with the live endpoint.

## D-034 — Token detail screen, live (Phase 2.4)

- **Data.** `useToken(mint, wallet)` reads `GET /v1/tokens/:mint?wallet=<address on screen>` and `useTokenChart`
  reads `/chart?range=` per range, both persisted to MMKV like the portfolio. A 404 `token_not_found` is the empty
  state, not an error. The title bar draws from the portfolio already in the query cache until the detail arrives.
  The 1.3 token fixtures and the hand-drawn chart (`chart-path.ts`) are deleted.
- **Blocks.** Every part the API can lose (`unavailable`) says so in place: position, price (chart header), pools,
  PnL, and a line under the "Why" list for security checks and holder data. The chart has its own loading
  skeleton, error with retry and empty state. A wallet that does not hold the token sees the token's facts with a
  note instead of the position card, and the owner's Exit button stays disabled with "This wallet does not hold
  this token."
- **Grade shown is the detail's own** (Level 1), which can differ from the list (D-033): live, TAIL is *tight* in
  the list and *no exit* in the detail. The estimate line under the card says how it was reached ("Estimated by
  selling through each of the largest pools · confidence high") so the change is explained, not hidden.
- **Jargon** is explained in one bottom sheet (HeroUI `BottomSheet`) behind ⓘ buttons: exit value (with
  confidence), why, pools, PnL.
- **Chart: wagmi-charts for the cursor and the path maths, the line drawn by us.** Measured on the Redmi 10C with
  a production-mode bundle, dragging across the 24 h chart for 3 s: with `LineChart.Path` 62 % of frames were late
  (median 34 ms) because, while touched, it animates the *width* of its SVG every frame (a layout change and a full
  redraw). Drawing the same `path`/`area` strings from `LineChartDimensionsContext` once, as a static SVG, and keeping
  only `CursorCrosshair` brought it to 15.6 % late frames (plain vertical scrolling of the same screen: 34 %). On the
  release variant (R8, Hermes bytecode) the same drag: 1.45 % late frames (3 of 207), median 18 ms. The
  footer bar's blur was not the cause: with the label updates switched off, removing the blur left 40–42 % late
  frames (median 27 → 23 ms). Writing the price label natively on every
  frame with wagmi's `AnimatedText` was slower (66 %), so the label follows through React state, one update per point
  crossed; every label is formatted by `format.ts` (new `formatChartTime`).
- **Counts** in the sell-pressure sentence use the token-amount grouping (`1,801`, `22.5K`).

## D-035 — Sign-in with real wallets: fresh authorization, padded base64 (Phase 3.2)
- **Date:** 2026-12-13 · **Status:** accepted · supersedes the base64 bullet of D-031
- **Found with Phantom on the owner's Galaxy S23+.** With the Fake Wallet, sign-in passed; with Phantom it failed
  twice, for two separate reasons:
  1. **Phantom ignores a sign-in request sent with the cached auth token.** wallet-ui 4.4.2's `signIn()` always
     sends `authorize({ auth_token, sign_in_payload })`. Phantom treats that as a silent re-authorization: it opens,
     closes at once and returns no `sign_in_result`, so wallet-ui throws `Sign in result not retrieved.` (seen in
     the debugger). The Fake Wallet honours the payload either way, which is why 3.2's first round missed it.
  2. **Phantom sends the signed message as base64 without `=` padding** (555 characters for a message that needs
     556). The API accepts padded standard base64 only (D-021), so it answered `invalid_request`.
- **Fix (app only, no API change):** `useSignIn` calls `connectAnd` and sends `authorize({ chain, identity,
  sign_in_payload })` **without** the auth token, so the wallet must show its sign-in request. The new
  authorization goes into wallet-ui's store by hand (`toWalletAuthorization`: the fresh token, and the account that
  signed as the selected one), so later wallet requests reuse it. The protocol's base64 fields are normalised to
  padded standard base64 (`toStandardBase64`) and sent as they are, which also makes D-031's decoding of
  wallet-ui's base64-text quirk unnecessary: `convertSignInResult` is no longer on the path, and that workaround was
  removed.
- **Why not change the server to accept unpadded base64:** the app owns the conversion from the wallet's protocol
  to our contract; keeping the contract strict means one place to look when a wallet differs.
- **Cost:** every sign-in now shows the wallet's connect sheet as well as the message (Phantom combines them).
  Acceptable: sign-in happens once per 30-day session.
- **Still open:** Phantom shows a red warning, "This app's identity could not be verified. It may be impersonating
  another app." It is the same missing Digital Asset Links as D-031's "Verification failed", but much louder in a
  real wallet. Serving `/.well-known/assetlinks.json` needs the signing certificate's fingerprint (see PROGRESS).

## D-036 — Exit API: keyless Jupiter, balance check first, stateless exits (Phase 3.3)
- **Date:** 2026-12-13 · **Status:** accepted
- **Keyless Jupiter.** The owner has not created a Jupiter key (optional, PROGRESS item 7), so `services/jupiter.ts`
  calls `/order` and `/execute` without `x-api-key`; it adds the header as soon as `JUPITER_API_KEY` exists. Keyless
  is 30 `/order` calls a minute (one shared token bucket per isolate; a quote that would wait over 2 s gets
  `upstream_busy`); `/execute` has its own bucket (20 RPS keyless). Verified on 2026-12-13 that keyless calls work
  from this Mac and from Cloudflare's network (`wrangler dev --remote`). The live docs mark `x-api-key` as
  "required" in the OpenAPI page, but the rate-limit page lists Keyless (no key) and keyless calls succeed.
- **Request uses `output: 'USDC' | 'SOL'`, not an output mint** (ARCHITECTURE §6 said `outputMint`): the backend
  maps the two allowed outputs to their mints, so the proxy cannot be used to swap into anything else and the app
  needs no mint constants. Native SOL (`111…1`, as CoinGecko lists it) is sold as wrapped SOL; Jupiter wraps it.
- **Balance before Jupiter.** The quote route reads the session wallet's balance of the mint
  (`getTokenAccountsByOwner` with a mint filter, jsonParsed; `getBalance` for native SOL) and answers 422
  `insufficient_balance` for an empty wallet or too large an amount without calling Jupiter. This is the empty-test-
  wallet path of Phase 3.4 and saves keyless calls. "Invalid param: could not find mint" counts as "none held";
  any other RPC error is a 502 — a provider refusing the query must never look like an empty wallet (found live:
  publicnode answers -32602 "Indexed requests require a personal token").
- **Jupiter's answers mapped to plain codes:** `/order` with `transaction: ""` → by router + `errorCode`
  (`insufficient_balance`, `insufficient_sol`, `amount_too_small`, else `no_route`); `/order` 400 ("Failed to get
  quotes", invalid mint) → 422 `no_route`; 429 → 503 `upstream_busy`; other failures → 502. `/execute` codes →
  `quote_expired`, `invalid_transaction`, `not_landed`, `swap_rejected`, `price_moved`, `swap_failed`; a failed
  execution is a 200 with `status: failed` and a reason, because it may carry a signature worth showing.
- **Numbers.** Amounts are decimal strings computed with integer maths; Jupiter's `priceImpact` (percentage points,
  negative = loss) is sent as a positive loss. Fees as one USD total: Jupiter's total `feeBps` applied to the paper
  value (labelled an estimate) plus the network fees the seller pays (`*FeePayer == taker`), priced with SOL's
  price from the order when SOL is one side, else CoinGecko E3 for wrapped SOL (cached 60 s); unknown stays null.
  `expiresAt` is 20 s after the quote, or Jupiter's RFQ `expireAt` when sooner.
- **Owner only, without an exits table.** The quote's taker is the session wallet; the quote route also checks that
  the returned transaction lists the session wallet as a required signer. `/submit` parses the signed transaction
  (legacy or v0; anything else refused) and forwards it only when the session wallet's signature slot is filled
  (403 `not_signed_by_wallet` otherwise), so the Worker is not a relay for other people's transactions. No exits are
  stored: the status route reads public on-chain status (`getSignatureStatuses`, history search), still behind the
  session and a per-wallet limit. If Jupiter does not answer `/execute` within 45 s, `/submit` answers `pending` with
  the transaction id (the first signature; null when Jupiter pays the fees and signs first, e.g. JupiterZ).
- **Testing method (no funded wallet yet).** Deployed: a throwaway key signs in; empty-wallet quote, auth, input
  checks, foreign-transaction submit and status of real signatures. A real quote with a transaction can only be made
  for a wallet that holds the token, so it was run with the same code locally and on Cloudflare (`--remote`) with a
  locally minted session for a public sample wallet (placeholder secret, never valid on the deployed Worker).
  `docs/evidence/phase-3.3-live-check.txt`. The first real `/execute` happens in Phase 3.5 with the owner.
- **Found:** `api.mainnet-beta.solana.com` answers 403 to local `workerd`; for local live checks use the deployed
  `/v1/rpc` proxy as `SOLANA_RPC_URL` (in an `--env-file` outside the repo; `.dev.vars` wins over `--var`).

## D-037 — Exit screen: amounts by percent, React Query flow, dev rehearsal (Phase 3.4)
- **Date:** 2026-12-13 · **Status:** accepted
- **Quotes are asked for by percent.** `POST /v1/exits/quote` now also takes `percent: 25 | 50 | 100` instead of
  `amountRaw` (exactly one of the two). The backend reads the on-chain balance it already checks first and sells
  `held × percent / 100`, rounded down to a whole raw unit; a share that rounds to 0 is 422 `amount_too_small`, an
  empty wallet stays 422 `insufficient_balance` ("nothing to sell"). Why: hard rule 4 (the app does no arithmetic
  on amounts), and the portfolio's balance is a decimal string up to 60 s old — "100 %" computed in the app could
  ask for more than is held. `amountRaw` still works (tests, scripts). DATA.md §6 and ARCHITECTURE.md §6 updated.
- **Path A confirmed in code, Path B not built.** The app decodes the quote's base64 with `@solana/kit`
  `getTransactionDecoder()`, signs with wallet-ui's `signTransactions` (the singular is deprecated in 4.4.2), and
  encodes with `getBase64EncodedWireTransaction`. The message bytes are never touched (unit-tested round trip).
  Solflare on the S23+ received and displayed the decoded transaction (D-006's "decode/sign snippet inferred from
  types" is now run on a phone). Sign-only stays the plan: the Fake Wallet reports `solana:signTransactions` (D-021),
  and Phantom/Solflare are re-checked with a real sale in 3.5.
- **The flow is React Query plus one state value.** One hook per endpoint (`useExitQuote` — `gcTime 0`, no
  refetch on focus/reconnect, never persisted; `useSubmitExit` — never retried; `useExitStatus` — polls every 2 s,
  paused offline). `useExitFlow` keeps only the sale's own step and derives the screen state on each render, so no
  state is set inside an effect (the `react-hooks/set-state-in-effect` rule) and every error lands in a state with
  a way back. A quote's age is counted from when the phone received it (lifetime = `expiresAt − quotedAt`, at most
  20 s), so a wrong phone clock cannot stretch it. Confirm on an expired quote refreshes it and says whether the
  payout changed; it never opens the wallet with a stale quote.
- **After the wallet signs.** `/submit` answers `confirmed` → done; `failed` → the reason; `pending` → poll the
  status. If the connection drops during `/submit`, the app knows the transaction id (its first signature) and
  checks the chain instead of guessing; a sale the network has not seen 120 s after signing can no longer land
  (blockhash ≈ 150 blocks) and is reported as "did not reach the network, nothing was sold". When the id is unknown
  (gasless, someone else signs first) the app says the result is unknown and to check the wallet before retrying.
  A success invalidates the wallet's portfolio and the token's detail.
- **Development rehearsal.** An empty wallet never gets a real quote, so the wallet, expiry and cancel paths could
  not be seen otherwise. Settings → Developer → "Exit rehearsal" (dev builds only, not persisted) makes the quote
  hook return a labelled sample quote whose transaction is a memo from the wallet on a real blockhash; a signed
  rehearsal is never sent ("Rehearsal signed … nothing was sold"). Release builds never read the switch.
- **Found:** Solflare (S23+, empty wallet) shows **"Scam site detected — We blocked the transaction to protect your
  assets"** for a transaction request from `exit-api.alfarieshsalman.workers.dev` (a memo from an unfunded wallet;
  only Close is offered). Sign-in from the same origin worked in 3.2. Unverified whether it is the domain
  (`workers.dev` hosts are common on phishing blocklists), the missing asset links (D-035), or the failing
  simulation of an unfunded fee payer. Phase 3.5 must check it with a real quote from a funded wallet, in Solflare
  and Phantom; if it is the domain, the likely fixes are a custom domain for the Worker (costs money — the owner
  decides) and a false-positive report to the wallet's scanner.
- **Not verified on the phone:** the success screen, a failed execution, `pending` polling and a connection lost
  after signing — they need a sale that is really sent (3.5). Their mapping is unit-tested.

## D-038 — Design refresh: midnight blue and lime, Zen Dots amounts, progressive blur (owner's request)
- **Date:** 2026-12-13 · **Status:** accepted · outside the phase plan, asked for directly by the owner
- **Palette.** Midnight blue base (`--background` `oklch(0.17 0.045 264)`, `#070f21`; surfaces and HeroUI's neutral
  defaults re-tinted to hue 264) with a lime green accent (`oklch(0.89 0.2 128)`) and Apple's vivid dark-mode
  system colours for status (orange warning, red danger, cyan info). Lime is also `--success` (Liquid), the chart
  line and fill, and the active tab. Contrast checked by calculation: muted on surface 7.6:1, dark text on lime 12:1,
  danger on surface 5.5:1. The splash and window background in `app.json` follow (`#070f21`).
- **Zen Dots for amounts of money** (`@expo-google-fonts/zen-dots`, OFL, embedded by the expo-font plugin — a native
  rebuild). Applied through `<Money>` (every USD amount) and the quote's "You receive"; other text stays Inter.
  Zen Dots has one weight, so `amountFont` resets the weight (Android would fake bold).
- **Layout.** Exit meter 16 dp tall. Section labels in capitals, muted, 4 dp above their card; sections 24 dp apart.
  The price chart runs edge to edge in its card (only the text is padded). List cards lose their side padding and
  each row pads itself: rows with a leading icon get a divider from the text to the edge, text-only rows a full one.
- **Progressive blur** replaces the hard-edged glass on the tab bar and the token screen's action bar, and is added
  behind the status bar on tab screens (it was a solid strip) and to the title bar of the token and Exit screens,
  which now float over their content (`FloatingHeader`). This supersedes D-027's "one blur per screen". Android has
  no masked blur in expo-blur, so `GlassBar` stacks three blur bands (radius 16 / 8 / 3 dp) under a page-colour
  gradient, fading 20 dp past the bar; content at rest is padded clear of the fade. expo-blur ties a tint overlay
  to `intensity`, which made the bands step in darkness: all bands use intensity 4 (≈ 3 % black) and set their
  radius through `blurReductionFactor`. Measured on the Galaxy S23+ (8 scroll swipes, `dumpsys gfxinfo`): one band
  2.3 % late frames, five bands 11.2 %, three bands 3.1 % — three kept. **Not measured on the Redmi 10C** (not
  connected this session); if it stutters there, drop to two bands (`BAND_RADII` in `glass-bar.tsx`).
- **Token logos.** A round logo left the squircle's corners on an unrelated per-symbol tint. The icon now draws the
  same image 1.6 × larger and blurred (react-native-svg `FeGaussianBlur`) behind the logo, so the corners take the
  logo's own edge colour (USDC blue, WBTC orange on the S23+). No dominant-colour library or backend field needed.

## D-039 — Progressive blur by our own module, headers that follow the scroll (owner's request)
- **Date:** 2026-12-13 · **Status:** accepted · outside the phase plan, asked for directly by the owner · supersedes
  the "Progressive blur" paragraph of D-038
- **Problem.** D-038's bars looked flat, not progressive, and the top of every tab screen showed a lighter strip.
  Cause, read from the library's code: the Dimezis BlurView behind expo-blur draws a noise texture over every
  blur and expo-blur gives no way to turn it off, so each band was lighter than the page and ended in a hard
  line; the 85 % page-colour gradient on top hid most of the blur itself. Each band also blurred a copy of the
  whole screen, not of its own strip.
- **Decision.** A small local Expo module, `mobile/modules/exit-glass` (Kotlin, about 300 lines, no third-party
  code). `ExitGlassTargetView` records its children into a render node; `ExitGlassView` draws that node four
  times, blurred 2 / 6 / 14 / 28 dp, each copy faded in further toward the screen edge with a smoothstep alpha
  mask drawn inside the blurred layer, then a fading tint of the page colour (82 % at the edge). Between two
  copies the eye sees a blend of radii, so the blur grows steadily. Each copy covers only the strip where it is
  visible (about twice the bar's area in total), there is no noise, and scrolling needs no redraw on our side.
  Android 12+ (`RenderEffect`); below that the bar is the tint alone, at 94 %. `expo-blur` is no longer imported
  by our code; it stays installed because HeroUI Native lists it as an optional peer.
- **Headers follow the scroll.** A header has no glass at rest (nothing is behind it, and a resting veil was the
  "lighter strip"). The glass fades in over the first 24 dp of scrolling. Tab screens are wrapped in `TabScreen`:
  the screen's name appears small under the status bar as the large title scrolls away. The status-bar veil in
  the tabs layout is gone. Driven by a Reanimated scroll handler on the UI thread (`useScrollY`); lists became
  `Animated.ScrollView` / `Animated.FlatList`. Content at rest now starts 8 dp below the status bar or header.
- **Measured** on the Galaxy S23+, release variant, 8 scroll swipes on Portfolio (`dumpsys gfxinfo`): 2.8 % late
  frames (D-038's three bands: 3.1 %), GPU time 4 ms at the 90th percentile and 5 ms at the 99th.
  **Not measured on the Redmi 10C** (not connected this session). If it stutters there, remove the 2 dp level in
  `GlassBlur.kt`. The Exit screen's header uses the same component as the token screen's but was not opened this
  session (sample mode has no Exit button).
- **Active tab** (owner's follow-up): the pill behind the active tab's icon is solid accent, not 15 % accent,
  and the icon on it is `accent-foreground` (dark on lime, 12:1). The label stays accent.
- **Evidence:** `docs/evidence/glass-d039-*.png`.


## D-040 — First real sale; asset links served; cached holdings dropped after a sale (Phase 3.5)
- **Date:** 2026-12-13 · **Status:** accepted
- **Real sale (Done when).** On the Galaxy S23+ with the release-variant APK (built from `5336c99`), the owner
  signed in with Phantom (`DFTG…cdV1`), bought BONK with 0.02 SOL in Phantom and sold 100 % for USDC in Exit,
  approving in Phantom. Exit showed "Sold — You received 1.14 USDC". Transaction
  `27GTEdxB3kiAQFDQqbYE9CkKHEBboXogjwmVSpcMGRaj23duxo5qcuSHqVohmQP9shRvsfbsB6AW6yTF2SJqLoKg`, slot 481,018,479,
  "Success, Finalized" on explorer.solana.com, network fee 0.000005237 SOL. Sign-only through wallet-ui's
  `signTransactions` and Jupiter's `/execute` (D-036, D-037) work with a real wallet; no R8 keep rule was needed.
- **Solflare still blocks.** With a funded Solflare wallet (`DVLt…WVuy`, holding BONK) and a real Jupiter
  quote, Solflare again showed "Scam site detected" — so it was not the unfunded fee payer of 3.4's rehearsal.
  Remaining suspects: our missing asset links (the identity was unverified) or a blocklist on the
  `workers.dev` domain. Phantom accepted the same kind of transaction.
- **Asset links.** The Worker now serves `/.well-known/assetlinks.json` (relations `handle_all_urls` and
  `get_login_creds`) naming `com.exitapp.mobile` and the SHA-256 of the certificate that signs today's APKs (the
  debug keystore). Google's Digital Asset Links checker answers `"linked": true` for the identity origin. The
  release keystore's fingerprint must be added in 6.1 (`ANDROID_CERT_FINGERPRINTS`). Whether this lifts
  Solflare's block is **unverified**: the owner switched to Phantom before retrying in Solflare. If it still
  blocks, the options are a custom domain for the Worker (costs money — the owner decides) and a false-positive
  report to Solflare.
- **Stale holdings after a sale (found on the phone, fixed).** "Back to portfolio" still listed the sold BONK
  and no USDC for about a minute: the app refetched, but the server answered from its 60-second E1 cache. Now a
  confirmed sale (from `/exits/submit`, or from `/exits/:signature` after a `pending` submit) deletes the
  wallet's `cg:e1:` cache row and this isolate's memory copy, so the next read asks CoinGecko. The 24-hour
  fallback copy goes too: right after a sale an error is more honest than the sold token. Another isolate may
  still answer from its own memory for up to 60 s (accepted). CoinGecko itself showed the sale within a minute.
- **Evidence:** `docs/evidence/phase-3.5-*.png`.

## D-041 — Firebase project, alarm rules API and FCM sending (Phase 4.1)
- **Date:** 2026-12-13 · **Status:** accepted
- **Firebase.** Project `exit-alarm-6d866` (Spark, free), created by Claude in the owner's Chrome at the owner's
  request; Gemini in Firebase and Google Analytics turned off (no analytics, rule 8). Android app
  `com.exitapp.mobile` ("Exit"); `mobile/google-services.json` is git-ignored, its shape is in
  `mobile/google-services.example.json`. FCM HTTP v1 is enabled (legacy API disabled). The Admin SDK service
  account's key file was downloaded and moved, unopened, to `~/keys/exit-firebase-sa.json` (mode 600); the owner
  pipes `client_email` and `private_key` into `FCM_CLIENT_EMAIL` / `FCM_PRIVATE_KEY`. `FCM_PROJECT_ID` is a
  `vars` entry. Both secrets are now in `secrets.required`, so a deploy without them fails.
- **A slot is a token.** PRODUCT.md §6.5 says "3 tokens"; `GET /me` counted rules. Now both `/me` and
  `GET /alarms` count distinct tokens with any rule (on or off). A second rule type for a watched token takes no
  slot.
- **Watcher capacity.** `MAX_WATCHED_POOLS` 150 at 2 pools a token = 75 armed tokens across all wallets. A new
  enabled rule for a token nobody has armed is refused past that (503 `watch_capacity_reached`); a disabled rule
  may wait, and turning it on passes the same check. Both checks (slot and capacity) are inside the `INSERT … SELECT
  … WHERE` / `UPDATE … WHERE` itself, so two requests at once cannot both take the last place; the route reads the
  same numbers first only to explain a refusal.
- **Position snapshot.** Written on create and edit, and refreshed on every portfolio load (`loadPortfolio`, so the
  public route and the sample warm-up too) for the tokens in that list. A token the wallet does not hold can be
  armed: snapshot `"0"`, symbol from E3. When the portfolio cannot be read the rule is stored with `null`, and an
  edit keeps the old value. A token CoinGecko does not know cannot be armed (404 `token_not_found`).
- **Devices.** `POST /devices` upserts by FCM token (a token registered by another wallet moves to this one);
  at most 5 devices a wallet, the least recently seen is dropped.
- **FCM sending.** OAuth assertion signed with WebCrypto (RS256, PKCS #8 key, escaped `\n` accepted), access token
  kept per isolate until 5 minutes before it expires. Messages are `message.android` (AndroidConfig v1) with
  `priority: HIGH`, `ttl: 120s` and data only. **Not AndroidConfigV2:** Firebase's docs now recommend it for
  user-visible notifications, but it is a preview that needs an EAP `firebase-messaging` build, and v2 notifications
  are posted by Google Play services, not by expo-notifications' service — re-check in 4.2 if delivery is late.
  A token is removed on 404 / `UNREGISTERED`, `SENDER_ID_MISMATCH`, or a 400 whose bad field is `message.token`;
  any other 400 is treated as our payload's fault and keeps the device. One retry on 401 (new token) and on
  429/5xx (Retry-After up to 5 s).
- **Test push.** `POST /alarms/test` sends at alarm level (`exit_alarm_v1`, category `exit_alarm`) with
  `body.type = "test"`, naming the wallet's oldest armed token when there is one so "Exit now" has a target in 4.2.
  It is not stored in history. Errors: 409 `no_devices`, 503 `push_unavailable` (secrets missing or refused),
  502 `push_failed`, 429 after one a minute. The push `body` shape is now `pushBodySchema` in the contract.
- **Left for 4.3:** `GET /alarms/history` and `POST /alarms/:id/snooze` (they belong with the poller's events).

## D-042 — Notifications in the app, baseline alarm (Phase 4.2)
- **Date:** 2026-12-13 · **Status:** accepted
- **Stack.** `expo-notifications` 58.1.11 + `expo-task-manager` 58.0.15 (`npx expo install`). Config plugin with the
  monochrome adaptive icon as the small icon, accent `#b4f24e`, and `assets/sounds/alarm.wav`. `android.googleServicesFile`
  points at the git-ignored `mobile/google-services.json` (D-041). The sound is synthesised by
  `scripts/build-alarm-sound.mjs` (two-tone beeps, 10 s, 22 kHz mono), so no third-party audio is in the repo.
- **Push keys checked.** expo-notifications' Android service reads `title`, `message`, `channelId`, `categoryId`
  and the JSON `body` from a data-only FCM message (`NotificationData.kt`) and shows it with no JavaScript running.
  The backend payload (DATA.md §7) is unchanged.
- **Foreground gap.** While Exit is open the library does **not** show a data-only push (it only tells the app), so an
  alarm would be silent. The app re-posts it as a local notification on the same channel with the same buttons
  (`presentPushInForeground`), then opens the alarm screen once.
- **Channels** are created at every start, before the permission prompt. Android ignored `bypassDnd: true` from the
  app (channel created with it off); the user can switch "Override Do Not Disturb" on per channel. Measured in a
  Samsung DND mode with no allowed apps: the alarm arrives but is muted and hidden from the lock screen. The
  delivery health check (4.5) must point to that setting; `CATEGORY_ALARM` (4.5) may also pass "alarms allowed".
- **Buttons.** Category `exit_alarm`: Exit now (opens the app), Snooze 15 min and Dismiss (do not open it; with the app
  closed they run in the background task, which only clears the notification — Android leaves a notification in
  place after an action button). Snooze only silences until the server snooze lands (4.3 API, 4.4 wiring); the alarm
  screen says so.
- **Routing.** Tap on the notification → alarm screen; Exit now → Exit screen (owner) or token screen (read-only),
  alarm screen when the push names no token. Alarms that reached the phone are kept in MMKV (last 20) for the alarm
  screen until the history API exists; the fixture lookup for the alarm route was removed.
- **Registration.** `POST /v1/devices` once per start while an owner session and permission exist; sign-out sends
  `DELETE /v1/devices/:id` without waiting. The push-token listener fires on every token read, so it registers only a
  token the server does not have (the first version looped).
- **Permission prompt** is asked from the Alarms tab ("Turn on notifications", or "Open settings" once Android stops
  asking) and before a test. The first-run prompt with an explanation screen (PRODUCT.md §8) belongs with the
  "arm your top holdings" offer in 4.4.
- **Tests.** Alarms tab: "Send test alarm" (server, owner only) and "Ring on this phone only" (local, every mode).
  The status line reads the real notification permission; the old example "2 things to fix" is gone.
- **Live check** with a throwaway wallet that borrowed the phone's registration: `docs/evidence/phase-4.2-live-check.txt`.

## D-043 — The poller: watched pools, change-only samples, rule maths, simulation (Phase 4.3)
- **Date:** 2026-12-13 · **Status:** accepted
- **Shape.** Cron `* * * * *` → `src/poller/run.ts`. One D1 batch reads the armed rules, the pool lists and the
  stored samples; E6 is read live (uncached) 50 pools a call; one D1 batch writes samples, pool lists, rule
  candidates and the run time (`/health` `pollerLastRunAt`). Firing and delivery live in
  `services/alarm-firing.ts`, shared with the admin simulation, so a simulated alarm takes the real path.
- **Pool lists refresh hourly, not every 30 minutes** (ARCHITECTURE §4.4 said "at most every 30 min"). At the
  75-token cap that is 1,800 E5 credits a day instead of 3,600; with the poller's 4,320 and the app's ~6,700 the
  day stays under the 16,000 budget. At most 10 lists are refreshed per run. If E5 fails, the token's stored pools
  are used. Only pools that pay out SOL or a stablecoin are watched (same filter as Level 1, D-033).
- **`liquidity_drop` is measured in payout-asset units at today's price.** Every past sample's `quote_balance` is
  valued at the pool's current SOL/USDC price, then compared with now. A falling SOL price alone therefore moves
  nothing, while SOL leaving the pool does — this is how "uses `quote_token_balance` as well as USD" (DATA.md §5)
  is implemented. The peak is the highest summed value at the window's start (carried forward) or at any stored
  sample inside the window.
- **Confirm** needs a new column, `alarm_rules.pending_since` (migration `0002_poller.sql`): a drop under 50 % is
  stored as a candidate and fires only if the next run (≤ 150 s later) still sees it. A recovery clears it.
- **"In N minutes"** is counted from the end of the peak: the next stored sample after it or, with none, the
  previous run (samples are written only on change, so an unchanged peak held until then).
- **`price_drop`** uses the pool with the largest sell side now. Its fallback (`price_change_percentage` m5 / m15 /
  h1, read live) is only known when the token is the pool's base side; otherwise the rule waits for samples.
- **`exit_gap`** compares the Level-0 gap now (watched pools' token side, primary pool price, rule balance) with the
  gap at the last stored samples; it fires only on an upward crossing.
- **Before a firing** E1 is read once per wallet (cached 60 s): the fresh balance goes into the alarm and refreshes
  `alarm_rules.balance`; a token missing from a list shorter than 100 holdings counts as sold and turns the rule off.
- **Simulation** (`POST /v1/admin/simulate`, `scripts/simulate-alarm.sh`). Takes the latest stored sample of each
  watched pool and applies a `drain` (both sides × (1 − d)) or a constant-product `dump` (price × f, both sides
  × √f). Snooze, debounce and earlier candidates are ignored, and nothing about the rule changes (no
  `last_fired_at`, no candidate, never turned off). A drop under 50 % is answered "needs_confirmation" — the
  simulation does not pretend a second sample exists. Events and pushes say "Simulated" in the headline, title,
  speech and `simulated: true`. The admin token is compared as SHA-256 digests with `timingSafeEqual`.
- **History and snooze routes** (`GET /v1/alarms/history`, `POST /v1/alarms/:id/snooze`) ship here; the app wires
  them in 4.4.

## D-044 — Alarms tab, rule editor, arm offer and server snooze (Phase 4.4)
- **Date:** 2026-12-14 · **Status:** accepted
- **Live lists.** The Alarms tab reads `GET /v1/alarms` (Armed, slot counter) and `GET /v1/alarms/history` (History)
  through one React Query hook each, persisted to MMKV, with the four states (skeleton, empty, error with retry,
  offline banner over cached data) and pull to refresh. Read-only modes have no alarms. The shell's alarm fixtures
  (`lib/fixtures/alarms.ts`) are gone. A real alarm that reaches the phone refreshes the History list.
- **Rule editor on the token screen** (`AlarmsFeatureRuleEditor`, exported by the alarms feature): one form per rule
  type in segmented tabs (Liquidity · Price · Exit gap; a dot marks the armed ones). Each form has the switch
  (saves at once), level, threshold slider, window (5 min · 15 min · 1 hour; none for the exit gap), Save changes
  (only when something changed), Remove (confirmation dialog). It is shown when the wallet holds the token **or**
  already has a rule for it, so an alarm on a sold token can still be switched off or removed.
- **Slider ranges and defaults.** Liquidity drop 10–80 %, default 25 % in 15 min (PRODUCT.md §6.5); price drop
  10–80 %, default 30 % in 1 hour; exit gap 10–90 %, default 50 %. Steps of 5. PRODUCT gives no numbers for the
  last two ("off" by default); these start where they catch a collapse, not ordinary volatility. The backend still
  accepts 1–99 %.
- **Slot limit.** The editor counts slots per token like the server (`slotsFull`) and, when all are taken, explains
  it in place of the Arm button with a way to the Alarms tab. The server's `slot_limit_reached` (409) has the same
  words if the list on screen was out of date; every refused write reloads the list.
- **First-run offer** (`AlarmsFeatureArmOffer`, on the Portfolio under the totals): shown once per wallet on this
  phone to a signed-in owner with no rules. One confirmation asks for notification permission (that is the
  "one-screen explanation" of PRODUCT.md §8: the card says why), then arms a liquidity drop at 25 % / 15 min /
  Alarm on the top holdings by paper value, as many as there are free slots. **SOL and USDC are skipped**: an exit
  pays out in them, so a liquidity alarm on them watches the wrong side; the token screen can still arm one.
  "Not now" or any answer hides the offer for that wallet (MMKV `arm-offer-answered`).
- **Snooze reaches the server.** The push body carries `ruleId` (null for a test; optional in the contract so
  pushes sent before this version still parse). The notification's Snooze button pauses the rule with
  `POST /v1/alarms/:id/snooze` from the background task (app closed) and from the response listener (app open; a
  second pause changes nothing); the alarm screen's Snooze does the same and says whether the pause reached the
  server. Dismiss stays local: it only takes the alarm away. A read-only wallet or a test only silences the phone.
- **Background task payload.** expo-notifications 58.1 hands the background task the raw native bundle: a push's
  fields arrive as the JSON string `request.content.dataString`, not the parsed `data` the listeners get
  (`NotificationSerializer.toBundle`). `taskNotificationData` reads either. Found on the phone: the first build's
  notification Snooze silenced the alarm but paused nothing.
- **Live check** on the S23+ (release variant): `docs/evidence/phase-4.4-live-check.txt`. The slot-limit screen was
  shown by lowering this wallet's `slot_limit` to 1 in D1 for the test (it holds only two tokens) and restoring 3.

## D-045 — Alarm-grade delivery: our own Firebase service, a ringing foreground service, runtime lock-screen flags (Phase 4.5)
- **Date:** 2026-12-14 · **Status:** accepted
- **Interception.** expo-notifications 58.1 presents a data-only push itself and offers no hook to add a full-screen
  intent. Its `ExpoFirebaseMessagingService` is `open`, so `modules/exit-alarm` ships `AlarmMessagingService`
  extending it, and `plugins/with-exit-alarm.js` removes expo's entry from the app manifest (Android hands a push to
  one service). Every push that is not an alarm-level push for a closed app goes to `super` unchanged.
- **Re-post, not double post.** The alarm is not shown first by expo and replaced (a race, and a replaced
  notification does not reliably fire its full-screen intent). The module builds the notification with
  expo-notifications' own `ExpoNotificationBuilder` — so Exit now / Snooze / Dismiss and the tap reach the app as
  the same responses as in 4.2 — then adds the full-screen intent, `CATEGORY_ALARM` and a stop-on-swipe intent with
  `Notification.Builder.recoverBuilder`. expo-notifications is a prebuilt artifact in SDK 58; the module compiles
  against it (`compileOnly`, version read from its package.json).
- **A foreground service rings it** (`mediaPlayback`, allowed from a high-priority FCM message; the service checks
  the priority and falls back when Android refuses). It owns the notification, so the sound cannot outlive it and
  the process is not reclaimed mid-sentence. Tone (3.5 s of `alarm.wav`) and speech take turns on the alarm stream;
  vibration repeats; ringing stops after 3 minutes and leaves the notification silent. New channel
  `exit_alarm_ring_v1` (no channel sound, so tone and speech never overlap); `exit_alarm_v1` stays as the baseline,
  renamed "Alarms (backup)". The headless background task is not started for a push the module rings (it does
  nothing for a received push and raced the launching activity in 4.2).
- **Lock screen at runtime, not in the manifest** (ARCHITECTURE §7 said the plugin adds `showWhenLocked` and
  `turnScreenOn` to the activity). Static flags would let anyone holding the locked phone use the whole app,
  including the wallet flows. The flags are set by an activity lifecycle listener only for a launch by the
  full-screen intent while the alarm rings, and released when the alarm screen closes (any button, Back) or the
  alarm stops. "Exit now" asks Android to dismiss the keyguard first (`requestDismissKeyguard`).
- **Opening the alarm screen.** A deep link in the full-screen intent was lost on a cold start (the portfolio showed
  over the lock screen — found on the phone). The module now records the launch and the app takes it once at start
  and whenever it comes to the front (`takeLaunchedAlarm`).
- **Preferences.** Settings → Sound and voice are copied to the module's SharedPreferences at start and on change,
  so they apply with no JavaScript running.
- **Do Not Disturb row.** Samsung One UI (Android 17) has no per-channel "override Do Not Disturb" switch. Because the
  alarm is in the alarm category and plays on the alarm stream, the row is OK when the channel may override Do Not
  Disturb **or** the main Do Not Disturb mode allows alarms (`getNotificationPolicy()`); the fix opens the Do Not
  Disturb page. Other modes (Samsung's "Relax", "Sleeping") need policy access to read and are not checked.
- **Live check:** `docs/evidence/phase-4.5-live-check.txt`.

## D-046 — Home-screen widget: two entries, a stored summary, clock time, tokens as hex (Phase 5.1)
- **Date:** 2026-12-14 · **Status:** accepted
- **Two widget entries, one layout.** Android offers one default size per entry, so the plugin registers
  `ExitWidgetSmall` (2×2) and `ExitWidgetWide` (4×2). Both are resizable and draw the same component, which picks
  the small or wide arrangement from the width the launcher reports (wide from 250 dp).
- **A stored summary, not the query cache.** ARCHITECTURE §8 said the handler reads the persisted portfolio. The
  React Query cache is one large blob keyed by wallet and dust setting, restored asynchronously; the widget task
  runs headless and must draw at once. The app writes a small summary (totals, weakest holding, server time —
  copied, never recomputed) to its own MMKV store whenever a portfolio of the wallet on screen arrives.
- **"Its age" is a clock time.** A widget is a still picture between updates (at best every 30 minutes with the app
  closed). "2 min ago" would be false minutes later, so the widget prints "Updated 14:05" (the date is added on
  another day). The widget does not dim values older than 15 minutes (DESIGN §7): nearly every drawing with the
  app closed would be dimmed; the time says it instead.
- **Weakest holding** = worst grade first (No exit, Trapped, Tight, Thin, Liquid), then the wider gap, then the
  larger position; unpriced holdings are never picked. A comparison only — no money is combined in the app.
- **Design (the owner asked for an impressive one).** DESIGN §6.9 said "text only". The widget keeps one line per
  fact but adds the app's own signs: the Exit mark, the exit meter (green = what comes out, red = what stays) and
  the grade chip, on a midnight gradient with Zen Dots amounts. §6.9 is rewritten to match.
- **Colour literals.** The widget is rendered by Android from a picture and accepts only hex, so
  `features/widget/util/widget-palette.ts` holds the sRGB values of the theme tokens — the one exception to "no hex
  in components". `widget-palette.test.ts` converts the oklch tokens of `global.css` again and fails on drift.
- **Attribution** ("Data by Coingecko API") is on both sizes, not only "where space allows".
- **Large system fonts** grow the widget's text by at most 15 %: it cannot reflow, and cut-off amounts would be worse
  than smaller ones. The height is judged in the text's own scale, so with large fonts the wide widget drops the
  sentence under the meter instead of crowding.
- **Text is fitted beforehand, not by Android.** A widget cuts text that does not fit. `util/widget-fit.ts`
  estimates widths (Zen Dots amounts, Inter by kind of character) and the layout decides from them: the exit amount
  takes the largest size that fits, the header time shrinks, "Paper " and the weakest holding's values are dropped
  and a long symbol is shortened when a row is full. The estimates err on the safe side and are unit-tested.
- **No fetch from the widget.** The 30-minute update and the push task redraw the last known values; they do not
  call the backend (as ARCHITECTURE §8 specified). A background refresh is parked in PROGRESS.
- **Library facts** (`react-native-android-widget` 0.26.1): its config plugin resolves paths from the working
  directory, so prebuild must run inside `mobile/`; a `flex` child becomes an Android weight and keeps its natural
  width, and forcing it with `width: 0` cut text that would have fitted, while `adjustsFontSizeToFit` shrank text to
  its minimum inside such a row — both were dropped for the fitting above; files with widget JSX need
  `'use no memo'` because the React Compiler is on; taps (`OPEN_APP`, `OPEN_URI`) never reach JavaScript; fonts load
  by file name from the APK's `assets/fonts`, where expo-font already puts Inter and Zen Dots.
- **One UI (Galaxy S23+, Android 17)** reports 188 × 218 dp for 2×2 and 401 × 218 dp for 4×2 and draws them at
  0.833 of that; the picker shows the preview images of `assets/widget-preview/`, cut from the real widget with
  made-up sample values ("Sample wallet A").


## D-047 — Seeker features: Genesis Token at sign-in, primary `.skr` names, `GET /names/:name` (Phase 5.2)

- **Date:** 2026-12-14 · **Status:** accepted
- **Solana Mobile's packages on the backend.** `@solana-mobile/skr-genesis-token` 1.0.1 and `@solana-mobile/skr-domain`
  1.1.1 with `@solana/kit` 8.6 run in the Worker (the app keeps no Seeker code). Their RPC is a Kit RPC whose
  transport is our `forwardRpc` (`createKitRpc` in `services/solana-rpc.ts`), so the secret RPC URL, the timeout and
  the error mapping stay in one place. The package decides from the mint's own Token-2022 extensions (group member
  and metadata pointer both `GT22s89n…`), skips emptied accounts and accepts frozen ones (a real SGT account is
  frozen). It was checked against mainnet on 2026-12-14: three public Seeker wallets were found as holders.
- **One Genesis Token backs one wallet at a time.** ARCHITECTURE §9 said "store the mint with a UNIQUE constraint (one
  device, one bonus)". The slot bonus is an ongoing entitlement, not a one-off reward, so the wallet that holds the
  token on chain at sign-in owns it: another row that still names the mint is out of date and is cleared in the same
  D1 batch (`claimSeekerMint`). A wallet that no longer holds its token goes back to 3 slots at its next sign-in.
  The UNIQUE constraint still guarantees at most one wallet with the bonus per phone. Known limit: rules a wallet
  armed while it had 10 slots stay armed after it falls back to 3; it just cannot add more (the global cap of 75
  watched tokens bounds the cost).
- **Best effort, inside sign-in.** The checks run after the signature is verified, against that address only, with a
  4-second budget for both. A failure or a slow RPC keeps the stored values and never fails the sign-in; an RPC
  outage is never read as "not a Seeker". They run inline (not after the response) so the session's profile already
  shows the result. A wallet that signed in before 5.2 sees its Seeker status at its next sign-in.
- **Primary names only.** Reverse lookup uses `getPrimarySkrDomain`, not `getSkrDomains`: anyone can send a `.skr` name
  to any wallet, so a name the wallet did not pick must not label it. No `getProgramAccounts` either.
- **`GET /v1/names/:name` (new endpoint).** Watch mode accepts `alice.skr`; the app asks our backend, never an RPC.
  400 `invalid_name` before any RPC read, 404 `name_not_found`, 422 `name_unsupported` (NFT-wrapped names, which the
  package does not read), 503 `rpc_unavailable`; per-IP limit 30 a minute; `Cache-Control: no-store` and no server
  cache — names change hands. The watched wallet keeps the name it was opened by and shows it in the chip.
- **SKR pinned first** in `buildPortfolio` when shown; SKR dust stays hidden like any dust (totals are unchanged).
- **Seeker badge** only for the signed-in wallet (the server checked it); watch and sample wallets never show it.
- **Tests run Kit's browser build.** The vitest pool maps `@solana/*` through their package.json `browser` field;
  that build refuses WebCrypto unless `isSecureContext` is true, which the `workerd` build used by `wrangler deploy`
  never checks (confirmed in the dry-run bundle). `test/worker-setup.ts` declares the test context secure, and answers
  the placeholder RPC host with a 503 so no test touches the network.
- **Untested:** a positive Genesis Token check through a real sign-in needs a real Seeker. Covered instead by unit
  tests on real mainnet mint bytes (`test/fixtures/sgt-*.json`) and the mainnet probe above; the README says so.

## D-048 — Settings complete, release builds without the developer area, quality pass (Phase 5.3)

- **Date:** 2026-12-14 · **Status:** accepted
- **Open-source licences are generated, not typed.** `scripts/build-licences.mjs` reads the direct runtime
  dependencies of `mobile/package.json` from the installed packages (name, version, `license`, repository) and writes
  `mobile/src/features/settings/licences.generated.ts`, formatted with the app's Prettier. A package without a
  `license` field is read from its licence file's heading (`react-native-wagmi-charts`: MIT). `npm run check` runs it
  with `--check`, so a dependency change without `npm run licences` fails the check; a unit test refuses an unknown
  licence. Only direct dependencies are listed: each source link leads to the package's own notices. Fonts (OFL 1.1)
  and the Hugeicons Pro icons (paid licence, not open source, not in the public repository, D-026) have their own
  notes on the screen.
- **Privacy note in the app** (Settings → About → Privacy, `privacyCopy`). Every sentence is checked against the
  code: what D1 stores at sign-in (ARCHITECTURE §4.2), the 60-second portfolio cache, which providers receive a wallet
  address (CoinGecko for holdings, the RPC provider for the Seeker check and sending, Jupiter for quotes), FCM payloads
  without addresses, secure storage for the session. It says plainly what removal exists today (delete a rule, sign
  out removes the push token, uninstall) — there is no "delete everything" endpoint.
- **Developer routes leave release builds** through a third `Stack.Protected guard={__DEV__}` in the root layout
  (the screens' own `Redirect` stays as a second fence). The code is still in the bundle; it cannot be reached.
- **Audit fixes** (checklist in PROGRESS.md): attribution also in the loading and error states of Portfolio and Token;
  Seeker block gets an error note with "Try again"; the sample-wallet list shows the offline banner with the list's
  age and a proper empty state; Exit shows the offline banner on its form and a skeleton while the position loads;
  the full-screen alarm says when it fired; pool, PnL and quote lines are one focus stop each; buttons that turn into
  a spinner keep their label for screen readers; large fonts: the back bar and wallet chip grow instead of clipping,
  a tab title and its trailing chip wrap, row money stays on one line, row symbols shrink before their chips.
  `SettingRow` gained `trailing: { kind: 'none' }` in place of an empty value.
- **Haptics with `expo-haptics` ~58.0.8** (DESIGN §7; new native module, no duplicate of a template library).
  `src/lib/haptics.ts`: Android's own constants through `performAndroidHapticsAsync` as the Expo docs advise —
  `Virtual_Key` on primary actions, `Confirm` on a completed exit — and `notificationAsync(Warning)` when the alarm
  screen opens (the ringing service's own vibration takes over a moment later). Seen in the phone's vibrator log.
- **Token text cleaned on the server** (`domain/token-text.ts`): bidi embeddings/overrides/isolates, zero-width
  characters, the BOM and C0/C1 controls are removed and HTML entities decoded (decoding first, so an encoded control
  is removed too) for every symbol, name, pool label and DEX name where CoinGecko data enters (`services/coingecko.ts`,
  `services/token-data.ts`). Text left empty falls back to the existing short-mint label.
- **Icons on alarm rows and the alarm screen** come from the wallet's portfolio already on the phone
  (`lib/holding-preview.ts`, shared with the token screen's preview); the alarm API still carries none.
- **Removed** `@solana-mobile/skr-domain` and `@solana-mobile/skr-genesis-token` from `mobile/` (unused since D-027;
  the backend owns the Seeker checks, D-047).
- **Large-font fixes found on the phone:** the alarm type tabs shrink their label to one line; quote amounts stay on
  one line (shrinking slightly) while the route, which is words, wraps beside a fixed label.
- **Accepted as is:** Holding rows keep their fixed 72 dp (DESIGN §4, list performance); checked at font scale 1.5 on
  the S23+. The token chart has no banner of its own: the screen-level offline banner covers it. The "Checking" text
  in Settings → Seeker is the loading state of a single value. The delivery check has no data states: it is read
  synchronously from the phone. Exit's success, failure and progress screens carry no attribution because they show
  only Jupiter and on-chain amounts.
- **Known:** changing the phone's font size restarts Exit (Android recreates the activity; `fontScale` is not in the
  activity's `configChanges`). The session and data are kept, but a screen held only in memory — Sign in after
  Connect — is lost and Connect must be repeated. Left as is: rare, and changing `configChanges` would need a config
  plugin and a check that every text re-measures.

## D-049 — Row alignment, taller meter, lighter dividers (owner's request, not a phase)

- **Date:** 2026-12-14 · **Status:** accepted
- **Exit meter** 24 dp tall (was 16) with 4 dp corners on the bar and both of its parts (was pill-shaped); its
  skeletons on Portfolio and Token match. Supersedes D-038's 16 dp.
- **Row icons at the top.** In `SettingRow`, the token "Why" rows, the alarm history, armed rules, the delivery card
  and the licence list, the leading icon or logo sits at the top of the row instead of its middle; the chevron, a
  trailing value or chip and the history's time sit level with the title's first line. `first-line.ts` gives the
  margins from where Android draws a line's glyphs (all extra line height above them, D-026): middle at 14 dp for a
  16/24 line, 11.5 for 14/20, 9 for 12/16. Switches stay centred on their row: a control, not a label. Holding rows
  keep their centred layout: their 40 dp logo already spans both lines.
- **Status words as chips.** `SettingRow` gained `trailing: { kind: 'chip', text, tone }`; the delivery-check rows
  show OK / Fix / Check in a soft pill chip coloured like the row's icon (success / warning / default).
- **Dividers** `--separator` oklch(0.29 → 0.33 0.045 264): more visible on `--surface`, still below `--border`
  (0.34). Hairline thickness unchanged.
- **Paper value in holding rows in Inter.** The second line of a holding row reads as one style: balance (left) and
  paper value (right) both Inter `body-sm` muted. `<Money face="text">` does this; every other amount stays in
  Zen Dots (D-038).

## D-050 — Review before release: what was changed, and what was decided on the way

- **Date:** 2026-12-14 · **Status:** accepted
- **Why:** the owner asked for a review of everything built (0.1–5.3) before Phase 6. Four independent read-throughs
  (backend routes and services, the money maths, the app's flows, alarms / widget / native) plus live checks found no
  critical defect (no key leak, no way around sign-in, no way to relay someone else's transaction) and about forty
  smaller ones. The ones below were fixed with tests; the rest are listed in `PROGRESS.md` → "Known limits".
- **A sale that may have gone out is never called failed.** `POST /exits/submit` answers `pending` for every Jupiter
  failure except 429 (an unreadable gateway page used to become a 502), and a cache row that cannot be dropped after
  a confirmed sale no longer turns it into a 500. In the app, a lost connection, an unreadable answer or an
  unexplained 5xx after the wallet signed leads to "checking" by signature (`submitOutcomeUnknown`), not to "the sale
  could not be prepared". The check ends: with no status answer 30 s past the 120 s deadline it says the outcome is
  unknown and links the transaction. The portfolio and the token are read again when the sale settles, also when the
  user has left the screen.
- **Mutations never wait for the network** (`networkMode: 'always'`, `query-client.ts`). React Query's default pauses
  a mutation offline and sends it on reconnect: a signed sale or a sign-in could go out later, behind an endless
  spinner. Now they fail at once as a network error, which every screen already has words for. Queries keep the
  default (paused offline → the offline state).
- **No alarm on SOL or a stablecoin.** A rule on native SOL was accepted and could never fire (the poller found no
  exit pool under the System Program id), and two payout tokens sharing a pool would have corrupted each other's
  samples. `POST /alarms` now refuses the always-liquid mints (400 `not_alarmable`); the token screen says why
  instead of showing the editor. This replaces "the user can still arm one from the token screen".
- **The alarm watch does not stop when the app's traffic spends the day's credits.** The 95 % gate sat in the one
  CoinGecko `request` function, so it also blinded the poller. E6 through `liveRequest` is now exempt; the poller keeps
  the halved pace above 95 % (worst case about 2,200 credits a day, inside DATA.md §5's headroom).
- **One fall, one alarm.** After a firing the rule's window starts at the firing (`evaluateRule` → `notBefore`), so a
  60-minute rule does not ring again for the same fall when the 30-minute debounce ends. Minute samples keep the
  window-start sample on top of the 60. Samples of an unwatched token are deleted on every run, not hourly.
- **Emptied pools.** An exit pool known to hold nothing on the payout side is "no exit" (it used to fall back to
  Level 0 and show "thin"); it counts in the 1 h / 24 h liquidity change (a drained pool used to be left out, hiding
  the drain); exit pools with missing numbers are unknown liquidity, not $0. Buys, sells and net buy volume are
  turned around when the token is the pool's quote side (CoinGecko counts them from the base token). The exact
  quote's "left behind" is never negative. Percentages round half up in the app (0.15 % was shown as 0.1 %).
- **Stale holdings are not proof of a sale.** Before a firing, a copy of the holdings older than two minutes is
  treated like a failed read: the alarm fires with the snapshot instead of the rule being switched off.
- **RPC proxy.** The per-IP limit counts calls, not HTTP requests (a batch of 20 counted once); the request that was
  checked is the one forwarded (re-serialised, so a repeated `"method"` key cannot differ); every `/v1` body is
  capped at 64 KB while it is read (`hono/body-limit`).
- **The alarm on the phone.** A ringing alarm opens its screen whenever Exit comes to the front, not only when the
  full-screen intent started the app (phone in use, full-screen alarms not allowed). The module rings only when its
  notification can be shown: with Exit's notifications off or the ring channel blocked there was sound with nothing
  to tap. A phone that is signed out but still registered stops the ring instead of showing Welcome over the lock
  screen. A second delivery of the same alarm adds nothing. A second alarm renews the wake lock.
- **Leaving a sample wallet returns to the signed-in wallet** when its session is still valid (`leave-wallet.ts`);
  it used to drop to Welcome with the session and the alarm registration still alive and no way back but a new
  sign-in. Only a 401 from `/me` ends the session (a 403 from a filter in between used to).
- **Smaller:** the header's back arrow goes to Portfolio when there is nothing to go back to (cold start from the
  widget); the sample list has an offline state; the first-run alarm offer stays after a failed attempt; "Alarm
  armed" / "Alarm removed" toasts show (they were dropped with the remounted form); the unused storage permissions
  of the template are blocked in `app.json`; the unused `useFixtureView` is gone.
- **Not changed on purpose:** `allowBackup` (the session is in SecureStore with its own backup exclusion; MMKV holds
  public data); the per-isolate rate limits (D-028, D-030); Workers traces (they stay in the owner's account).

## D-051 — Token screen hero: the exit meter as a half circle, a tinted pattern, more shared elements

Owner's request (2026-12-14), not a phase. The owner's concept was chosen over Claude's alternative (a ring around
the icon that would have stayed visible in the title bar); the pattern's colour follows Claude's advice.

- **Half circle instead of the card.** The token screen's `TwoNumberCard` is replaced by a hero on the page: the
  exit meter bent into a half circle (`ExitArc`: 220 dp wide, 20 dp band, 4 dp corners — the owner's numbers) with
  the icon inside, then name, exit value, paper value (Inter, D-049's rule for secondary amounts), the gap
  sentence and one line on how the estimate was made. `TwoNumberCard` and the bar stay on Portfolio, the alarm
  screen and the widget.
- **Less text.** The grade summary sentence ("Selling now would …") is gone: it repeated the gap sentence, and
  the card's "Estimated from pool liquidity" and the method line under it were two lines for one fact. The ⓘ for
  "Exit value" moved next to its label. The estimate is still labelled as one on every exit value (hard rule 11).
- **Pattern.** The owner's dotted wave (`Silk-Midnight.svg`, 4,182 circles) is rasterised once to a
  white-on-transparent PNG (1200 × 780, 152 KB) and tinted at run time; drawing the SVG live would cost thousands
  of nodes. Its own green-to-red gradient is not used, and neither is the token logo's colour: on this app orange
  and red mean a closing exit (DESIGN.md §2), so the pattern takes the grade's colour and nothing else.
- **Scroll.** The icon is drawn once above the scroll view and follows the scroll offset into the title bar
  (transform only). The title bar then shows the name and the exit value, not the symbol: the large number has
  scrolled away by then.
- **Shared elements.** The row's symbol and two amounts now travel too (the owner asked). They need a target on
  the first frame, so while the detail loads the hero shows the numbers the portfolio response already has for
  the token (`useHoldingPreview`); the detail replaces them. Elements whose two ends differ in size are scaled by
  a progress animation (`sharedScaleMove`) instead of Reanimated's default resize, which left the icon and text at
  their old size until landing. Text is slightly soft while it is scaled up in flight.
- **The arc's entrance** was first an animated SVG path (redrawn every frame); the owner saw it glitch. It is now
  a static drawing under a cover that rotates away, so motion stays "transform and opacity only" (DESIGN.md §7).
- **Not verified:** the hero at 150 % font size, and the Redmi 10C (not connected). Grades other than Liquid were
  checked in the developer gallery and with a token that is not held, not with a live held position.

## D-052 — An introduction before Welcome (owner's request, not a phase)

- **Date:** 2026-12-14 · **Status:** accepted
- **Why:** the owner asked for an onboarding with an impressive design. Welcome already shows one sentence and one
  example card; a judge who opens the APK cold still has to discover the alarm and the sell flow on their own.
  Three pages say the three things Exit does (exit value, alarms, selling) before the first button.
- **Where it lives.** `features/onboarding`. The first launch renders it inside the `welcome` route instead of
  Welcome (`app/welcome.tsx`), so the protected-route setup of `_layout.tsx` is unchanged and Welcome simply rises in
  when it is done. A separate `intro` route, outside the guards, opens it again from Settings → About; it was also
  the only way to check it on the S23+ without signing the owner's Solflare wallet out.
- **Seen once.** `intro-seen` in MMKV (`persistentAtom`). Its default is "seen" when a wallet is already shown, so
  a phone updated from an older build does not get it the next time it signs out.
- **Built from the app's own parts**, not new art or libraries: `ExitArc`, `GradeChip`, `Money`, `Percent`,
  `TokenIcon`, the alarm's pulse, the silk pattern of D-051. Pager is a horizontal `Animated.ScrollView` with
  paging and a Reanimated scroll handler; no pager dependency was added.
- **Honest numbers.** Every picture is labelled "Example"; the four values on page 1 agree with each other
  (4,160 − 3,640 = 520, 12.5 %). The copy says "estimates" and "exact quote", never "real".
- **Motion rules kept** (DESIGN.md §7): transform and opacity only, on the UI thread; the only looping animation is
  the alarm pulse, which Reduce Motion turns off. The page indicator slides one dot (`translateX` + `scaleX`)
  instead of animating dot widths.
- **Not verified:** the first-launch path itself (it would need the S23+ signed out of the owner's wallet; the
  same component and its Skip / Get started were checked through the Settings route), 150 % font size, the
  Redmi 10C (not connected). Checked on a debug build with Metro, then once more on the release variant.

## D-053 — Coach marks on Portfolio and the token screen (owner's request, not a phase)

- **Date:** 2026-12-14 · **Status:** accepted
- **Why:** the owner asked for coach marks that guide the user. The introduction (D-052) explains the ideas with
  examples; coach marks point at the same ideas on the user's real screen, the first time it has data.
- **Where it lives.** `features/coach`: `CoachTarget` names a view, `useCoachTour(tour, isReady)` starts a screen's
  tour ~900 ms after its data shows (the sections' rise-in has settled), and `CoachFeatureOverlay`, drawn once in
  the root layout after the `Stack`, covers every screen and the tab bar. The geometry (visible part, hole, card
  side, arrow, spotlight path) is pure, in `util/coach-layout.ts`, with unit tests.
- **Measured once per tour** with `measureInWindow`; the overlay takes every touch, so nothing under it moves
  while it shows. Targets off screen or not drawn are skipped instead of scrolling to them: a scrolled screen
  under a dim layer is harder to follow than a shorter tour.
- **No new library.** The dim layer is one `react-native-svg` path with an even-odd hole; motion is Reanimated
  entering/exiting (opacity and transform only). The ring does not pulse: DESIGN.md §7 keeps one looping
  animation, the alarm's.
- **Seen state:** `coach-seen` (a list of tour ids) in MMKV. "Skip tips", "Got it" and the back key count as seen;
  a tour cut short by another screen opening does not. Settings → About → "Show tips again" empties the list.

## D-054 — Rolling exit value, bold paper total, delivery card at the bottom (owner's request, not a phase)

- **Date:** 2026-12-14 · **Status:** accepted
- **Why:** the owner asked for a "Number Flow" roll on the exit value (shown them as a reacticx example), the
  portfolio header's paper value in the label's font but bold, and the alarm delivery card below Armed / History,
  which matter more. This replaces "Numbers never count up" in DESIGN.md §7 for these two places only.
- **Own component, not a copy.** The reacticx example draws ten glyphs per digit, each with its own animated style.
  `RollingMoney` draws one Text per column (the digits 0–9 on ten lines) and moves it with one transform on the UI
  thread; the column's width is the final digit's own, so at rest it reads like `Money`. Text comes from
  `formatUsd` unchanged: the app still does no arithmetic on money, and `$`, `,`, `.`, the en dash and subscript
  zeros stand still (`lib/rolling-cells.ts`, unit-tested). Columns are keyed from the right so a value that gains
  a digit keeps its columns. Reduce Motion shows the final digits at once.
- **Fit to width.** The portfolio header used `adjustsFontSizeToFit`, which per-glyph cells cannot use: the number
  is measured at its natural width and scaled down with a transform instead.
- **Where:** the portfolio header (`TwoNumberCard rolling`) and the token screen's hero. Not on rows, the Welcome
  example, the alarm or the Exit screen.


## D-055 — Signed release APK (Phase 6.1)

- **Date:** 2026-12-14 · **Status:** accepted
- **The key.** `~/keys/exit-release.jks` (PKCS12, RSA 2048, 10 000 days, alias `exit-release`, `CN=Exit, O=Exit` —
  no personal data). The owner created it with `scripts/create-release-key.sh` in their own terminal and chose the
  password; Claude never saw it. The script also writes `EXIT_RELEASE_*` to `~/.gradle/gradle.properties`
  (mode 600, outside every repository) after checking that the typed password opens the keystore. Certificate
  SHA-256 `99:9D:D9:DA:72:DF:D6:17:72:35:D1:3A:CE:41:03:37:C6:FD:DC:5E:9F:25:7E:3E:8D:60:89:30:64:9D:12:8B`.
  Every future update must be signed with this key (dApp Store rule): the owner backs it up.
- **Signing plugin** `mobile/plugins/with-release-signing.js`: adds a `release` signing config that reads the
  `EXIT_RELEASE_*` properties with `findProperty` (falling back to the environment), and replaces only the
  `signingConfig signingConfigs.debug` line inside `buildTypes.release`, keeping Expo's minify / shrink / crunch
  lines. It throws during prebuild when that line is gone (a silent no-op would ship a debug-signed APK), and a
  Gradle guard fails any release task when the keystore is missing — debug builds never need the key. Unit-tested
  against the generated `build.gradle` shape (`plugins/with-release-signing.test.mjs`).
- **R8 keep rules** for `com.solana.mobilewalletadapter.**` and `com.solanamobile.**` are now added by the same
  plugin (ARCHITECTURE §11, the publishing skill). D-031 had found none necessary; they are cheap insurance against a
  future R8 or MWA change and do not change today's behaviour (connect, sign-in and the alarm were re-checked).
- **Version** `1.0.0`, `versionCode` 1 (the first public release; the earlier 0.1.0 builds were never published).
- **Asset links now name only the release certificate.** The debug keystore's fingerprint was removed: that
  keystore ships with every Expo project, so anyone could sign an APK as `com.exitapp.mobile` with it and pass the
  wallets' identity check. Debug builds therefore show "unverified" in wallets again — acceptable for development.
- **Secrets scan of the APK.** `scripts/check-secrets.sh <apk>` used macOS `strings`, which skipped one file with an
  error (`DebugProbesKt.bin`, read as Mach-O), and unzipped to disk, where 63 entries whose names differ only in case
  overwrite each other on the Mac's file system. It now reads each entry straight from the archive and searches the
  bytes. That surfaced one hit: the Firebase client API key in `resources.arsc`, written by the google-services
  plugin from `google-services.json`. It is public by design (ARCHITECTURE §2, Firebase documents it as an
  identifier, not a secret) and FCM needs it on the phone, so that exact value — read from
  `mobile/google-services.json` — is allowed; any other match still fails (checked with a planted fake APK).
  No CoinGecko, RPC, Jupiter or service-account value is in the APK.
- **"Nothing to swap" no longer ends the Exit screen (bug found in the step-6 test).** Exiting USDC with USDC as
  the output (the default), or SOL with SOL, replaced the whole form with "Nothing to swap — choose the other
  output" and only a Back button, so the output could not be changed: a dead end for anyone holding only USDC.
  `same_asset` is now an inline note in the form (output tabs visible, "Confirm in wallet" disabled), without the
  "Try again" button, which cannot help there (`canRetryQuote`, unit-tested). Only `nothing_held` still ends the
  flow on its own screen.
- **Phone test** on the Galaxy S23+ (the old debug-signed Exit uninstalled first, owner's yes): all of steps 1–6 of
  `SUBMISSION.md` pass — the Fake Wallet and Phantom for step 3, and a real sale for step 6 (1.14 USDC → 0.0197 SOL
  with Phantom, finalized). After the asset-links deploy, Phantom's connect sheet no longer shows its red
  "identity could not be verified" warning. Steps 2, 4 and 5 ran on the first signed build; the final APK differs
  only by the Exit-screen fix above (SHA-256 `bd6b4100…6e0e`, `release/exit-1.0.0.apk`).

## D-056 — The owner's mark, every icon built from it, captioned store screenshots (Phase 6.2)

- **Date:** 2026-12-14 · **Status:** accepted
- **The mark is the owner's** (given in the session as an SVG in violet `#5b21b6`): a rounded block with a tall
  opening on its left — a door left ajar in its frame. The owner asked for the colour to fit the app, so it is drawn
  in the accent lime (`#b4f24e`) on the midnight room, matching DESIGN §1 ("one clear green sign"). It replaces the
  Expo template's icons, which were still in the build until now (launcher, adaptive and themed icon, splash,
  notification icon, the wallet favicon) and the old in-app squircle with an arrow.
- **One source.** `mobile/assets/brand/exit-mark.svg` (36 × 36, even-odd) is the only drawing; `EXIT_MARK_PATH`
  in `src/lib/exit-mark.ts` repeats its path for `react-native-svg` and the widget, and `exit-mark.test.ts` fails if
  they differ. `scripts/build-brand.mjs` renders every PNG with headless Chrome (already on the Mac; no new
  dependency): the mark's exact path at every size, and the app's own Inter for store text.
- **Notification icon** is a separate white 96 px file (`notification-icon.png`); before, expo-notifications was
  given the adaptive monochrome layer, a 432 px canvas with the mark small in the middle. The alarm service's
  placeholder notification used `applicationInfo.icon` (the colour launcher icon, a white square in the status bar)
  and now uses the same `notification_icon` drawable, with the launcher icon only as a fallback.
- **iOS icon** points at `icon.png`; the template's `assets/expo.icon` folder is deleted (the app is Android only,
  so this only removes the last template logo from the repository).
- **Widget picker previews** (`assets/widget-preview/`) keep their 5.1 pictures with the old mark painted over by
  the new one at the same 18 dp size; the widget itself draws the new mark from `MARK_SVG`.
- **Store pictures.** Play-style captioned screenshots (1080 × 1920: the brand line, a heading with one phrase in
  the accent, one line of plain text, the real phone screenshot in a frame) in `docs/screenshots/store/`, the raw
  phone screenshots beside them in `docs/screenshots/`, the dApp Store banner (1200 × 600) and a Play-size feature
  graphic (1024 × 500) in `docs/brand/`. Headings follow the copy rules: "estimated", no advice, no hype.

## D-057 — README, licence and the public repository (Phase 6.3)

- **Date:** 2026-12-15 · **Status:** accepted
- **Licence: Apache 2.0** for the whole repository (`LICENSE` at the root), the same licence as the Solana Mobile
  template the app was scaffolded from, so one licence covers the template code and ours. Copyright line: "the Exit
  contributors". The Hugeicons Pro icons and the Inter font keep their own licences (README → Attribution).
- **Template leftovers replaced (amends D-020's "kept as generated"):** `mobile/README.md` described the template's
  example wallet actions, which Exit does not have; it is now a short pointer to the root README. `mobile/package.json`
  `displayName` / `description` now describe Exit. The template's `mobile/LICENSE` stays.
- **README sections** follow `SUBMISSION.md`: download link and the APK's SHA-256, screenshots (4 of the 6.2 phone
  shots, the alarm one labelled simulated), a two-minute judge path, how the CoinGecko API is used (only the endpoints
  the code calls — E1–E8 and `/key`; E9–E11 from DATA.md are not used), how Solana Mobile is used, architecture,
  setup, known limits (the D-050 list, shortened, with a link to the full one), attribution.
- **Setup from a fresh clone** is documented for what a stranger has: the deployed backend URL in `.env.example`
  (the app works against it with no account), `google-services.example.json` copied as a placeholder (builds; no
  server pushes), placeholder icons without the licensed set, and the steps for an own backend and an own release
  key. Checked by following the README in a fresh clone in the scratchpad with the licensed icons hidden.
- **`check-secrets.sh --history`** scans every version of every file in every commit (`git grep` over
  `git rev-list --all`) and fails on any committed `.env`, `.dev.vars`, `google-services.json`, keystore, APK/AAB or
  the generated Hugeicons file. A secret removed later is still public in history, so this runs before going public.
  Proven on a scratch clone with a fake key added and removed in two commits.

## D-058 — Demo video built with Remotion around real screen recordings (Phase 6.4)

- **Date:** 2026-12-15 · **Status:** accepted
- **The owner asked** for the video to be made with Remotion, "impressive", with the phone in the ratio of a current
  Samsung such as the S25, drawn in code rather than taken from screenshots.
- **Conflict found and settled with the owner:** the listing does not consider "slides, mock-ups or concept
  videos" and wants the wallet flow shown on a Seeker, an Android device or an emulator (`SUBMISSION.md`). A video
  whose app screens are rebuilt in code would read as a mock-up. The owner chose the mixed approach: **everything
  around the phone is code** (the opening numbers, chapter text, the room, the outro and the phone itself — a
  Galaxy S25 body, 146.9 × 70.5 mm, 1080 × 2340 panel, punch hole, right-rail keys) and **the screen shows real
  recordings** from the Galaxy S23+, whose panel is also 1080 × 2340, so nothing is cropped or stretched.
  The caption under the phone says what the footage is ("Screen recording · Galaxy S23+ · Solana mainnet"); the
  alarm chapter carries a "Simulated alarm" badge.
- **Where:** a new top-level `video/` project (Remotion 4.0.550, its own `package.json`, Apache 2.0, not part of the
  app or the APK). Recordings and the rendered file are git-ignored (large media); the stills it falls back to are
  real phone screenshots already in `docs/`. Fonts are the app's Inter and Zen Dots (OFL, licences copied).
  Remotion's licence is free for individuals and teams of up to three.
- **Until the recordings exist** each chapter shows those real stills and the caption says "Still frames … screen
  recording to come", so a preview can never pass for the final cut.
- **Rendering on this Mac** uses the installed Google Chrome (`remotion.config.ts`): Remotion's bundled Chrome
  Headless Shell 158 never loads the root component here, even for an empty composition.
- **Opening numbers** are Sample wallet B's real figures from the 6.2 screenshot (paper $1,468, exit $1,154, $313.52
  / 21.4 % left behind), labelled "Sample wallet B · live CoinGecko on-chain data · estimated from pool liquidity".
- **Narration (added the same day, the owner's request):** an English voiceover made with HeyGen Voice text to
  speech through the HeyGen connector, on the owner's HeyGen Pro account (the owner chose the voice "Wade" and
  approved the script and the credit use; eight clips, each made once). Words in `video/src/voiceover.ts`, files in
  `video/public/voiceover/` (committed, 1.7 MB). The narration states only what the app does and labels the alarm
  as simulated. Chapters were shortened to fit voice plus footage: the video is now 2 min 35 s.
- **Recordings (same day, phone connected):** six takes on the S23+, the owner approving in the wallets. Each
  chapter file is cut from its raw take for length (waits removed; the wallet's sign-in sheet at half speed so it
  can be read); the caption says "Screen recording, cut for length · Galaxy S23+ · Solana mainnet". Cuts and source
  times are listed in `video/README.md`. Changes from the plan: the connect shot uses Solflare (the wallet with the
  armed Bonk alarm), but the **real sale uses Phantom** because Solflare still blocks Exit's transactions ("Scam
  site detected", 3.4/3.5); the owner chose a 25 % SOL → USDC sale (0.01201 SOL → 0.6668 USDC, finalized,
  `pTo3KasN…Czsf8R`). A first attempt in that take was declined in the wallet and is cut out. The hook caption now
  dates its numbers ("Sample wallet B on 14 Dec 2026"), because the live figures have moved since.
- **Music and the blinking fix (same day, the owner's request):** one Suno instrumental ("Exit — demo bed",
  77.9 s), made earlier on the owner's Suno Pro plan (commercial use allowed); the owner approved spending one
  download credit for it. It plays twice with a cross-fade (the second copy ends with the video) and drops from
  0.26 to 0.085 under the narration (`video/src/components/music.tsx`; file `video/public/music/demo-bed.mp3`,
  committed). The owner saw the video blink. Cause: during
  zooms Chrome sometimes captured a frame before every layer of the phone was painted (spotlight or phone frame
  missing for one frame; found by scanning each frame's brightness). Renders now start Chrome through
  `video/scripts/chrome.sh` with `--run-all-compositor-stages-before-draw` and two related flags: 14 stress renders
  of the zooms had no such frame, against up to 12 each before. Tried and rejected, the blink stayed: one render
  tab, other GL renderers, no Skia Graphite, `OffthreadVideo`, flat 2D zooms, the spotlight on its own layer. One
  frame of the phone's wallpaper, shown as the screen woke for the alarm, was also cut from `04-alarm.mp4`.

## D-059 — Wait until Exit is on screen before the request that follows a wallet (Phase 6.5)

- **Date:** 2026-12-15 · **Status:** accepted
- **Found by** the final check of the published 1.0.0 APK on the S23+ (Android 17): sign-in failed with "Could not
  reach the Exit server" every time the wallet was on screen for longer than about 5 seconds (0 of 10), and worked
  every time it was faster (5 of 5).
- **Cause:** since Android 15 an app that is not on screen may not use the network ("Background network access
  restrictions", Android 15 behaviour changes). The system cuts Exit off 5 seconds after the wallet covers it. The
  wallet hands over its answer slightly before Exit is on top again, and Exit posted the signed message in that gap.
  Evidence: `docs/evidence/phase-6.5-sign-in-after-wallet.txt`.
- **Decision:** `waitForForeground` (`mobile/src/lib/foreground.ts`) waits for `AppState` to be `active`, plus 300 ms,
  at most 10 s, and is called between the wallet's answer and the next request: the sign-in check and the sending of a
  signed sale. The sale had the same gap; there a failed request led to looking the signature up on chain, so it never
  claimed a false result, but the sale would not have been sent.
- **Not chosen:** retrying the request. A signed sale is sent once on purpose (D-036), and a second try inside the gap
  fails the same way.
- **Version** 1.0.1, `versionCode` 2, same signing key, so it installs over 1.0.0.
- **Checked:** 19 of 19 sign-ins on 1.0.1, with 1.5 to 30 s in the Fake Wallet; then, with Phantom and the
  owner approving, a sign-in and a real sale (25 % of SOL → 0.5008 USDC, finalized), both with the network cut while
  the wallet was open.
