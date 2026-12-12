# Exit — Roadmap

> The order of work, cut into phases small enough for one Claude session each.
> The owner starts a phase by typing **`Kerjakan tahap X.Y`**. Claude then follows the session workflow in `CLAUDE.md`.
> Status of every phase is tracked in `PROGRESS.md`. Do the phases in the **build order** given under
> "Milestones" below (it differs from plain number order inside M1).

## How to read a phase

- **Goal** — what exists at the end, in one sentence.
- **Read first** — the doc sections and the *live* library docs/skills Claude must read before writing code.
- **Owner does** — things only the owner can do (accounts, passwords, approvals, tapping in a wallet). Claude gives
  step-by-step instructions in Indonesian and waits.
- **Claude does** — the work.
- **Done when** — checks that must all pass. Claude verifies them itself (on the physical phone where relevant) and
  shows the owner the evidence (a screenshot or a command result).

A phase is **never** marked done with a failing check. If a check cannot pass, Claude stops and explains the options.

## Milestones

Submission closes **2026-12-15 23:59 UTC** (= 2026-12-16 06:59 WIB; checked against the listing on 2026-12-12).
Nothing is submittable before M1 is complete; from M1 onward there is always a submittable app:

| Milestone | Phases | What the judges can do |
|---|---|---|
| **M1 — Valid entry** | 0.1–0.5, 1.1–1.3, 2.1–2.5, 3.1–3.2 | connect + sign in, see paper vs exit value, explore sample wallets, token detail |
| **M2 — Core promise** | + 3.3–3.5 | sell a position from the app |
| **M3 — Differentiator** | + 4.1–4.5 | alarms that reach a locked phone |
| **M4 — Seeker polish** | + 5.1–5.3 | widget, Seeker Genesis Token, `.skr`, settings polish |
| **Release** | 6.1–6.5 | APK, README, video, submission — needs about half a day; always done last |

`PRODUCT.md` priorities (P0/P1) describe the intended v1; the milestones describe the build order.
Every milestone is built (D-019).

**Build order (D-016).** Phase numbers are kept, but inside M1 the hard requirements come
first, so the wallet flow is never the last thing standing between us and a valid entry:

`0.1 → 0.2 → 0.3 → 0.4 → 0.5 → 1.1 → 1.2 → 1.3 → 2.1 → 2.2 → 3.1 → 3.2 → 2.5 → 2.3 → 2.4` — then M2, M3, M4 in
number order. `PROGRESS.md` → "Next phase" always names the next phase in this order.

**No feature is cut for the deadline (D-019, the owner's decision on 2026-12-13).** Every phase is built, in
the build order, with all of its "Done when" checks. The deadline is a fact about the submission, not a
reason to skip a phase, shrink a feature or lower a check. What is submitted, and when, is the owner's
decision; Claude never drops or shortens anything on its own.

---

## Phase 0 — Foundations

### 0.1 — Prepare the Mac and the phone
**Goal:** the machine can build an Android app and the project folder is safe to build in.
**Read first:** `ARCHITECTURE.md` §11; skill `solana-mobile`.
**Owner does:**
1. **Before typing the prompt:** rename the project folder so its path has **no spaces** (`Long Tail` →
   `long-tail`) and open a new Claude session in the renamed folder (precaution against native build failures,
   D-003). If the session is still in a path with a space, Claude stops and asks for this first.
2. Approve what Claude proposes to delete to free disk space (target **≥ 15 GB free**; 12 GB free on
   2026-12-13, 3.7 GB the day before).
3. Keep the Redmi 10C connected by USB with USB debugging authorised.
**Claude does:** measure disk usage of caches (`~/.gradle`, pnpm store, npm cache, Xcode/Android leftovers) and
propose deletions with sizes — delete nothing without approval; create `scripts/env.sh` exporting `ANDROID_HOME`
and `JAVA_HOME`; run `npx solana-mobile@latest doctor`; confirm the phone with `adb -s ee0761e9`; `git init`
(branch `main`), root `.gitignore`, first commit of the docs.
**Done when:** `df -h /` shows ≥ 15 GB free · `pwd` contains no space · doctor passes · phone listed as `device` ·
`git log` shows the first commit.

### 0.2 — Scaffold the app from the official template
**Goal:** the unmodified Solana Mobile template runs on the phone under the name "Exit".
**Read first:** `ARCHITECTURE.md` §2, §3.1, §11; skill `solana-mobile`; `SUBMISSION.md` (template rule).
**Owner does:** confirm the Android package id (default `com.exitapp.mobile` — it cannot change after release).
**Claude does:** `npx solana-mobile@latest create mobile --template expo-kit-wallet --pm npm --skip-git`
(run from the repo root; record the exact command and CLI version in `DECISIONS.md` as proof that the app
started from the official template);
set `name: "Exit"`, `slug: "exit"`, `scheme: "exit"`, `android.package`, `version: "0.1.0"`, `android.versionCode: 1`,
`userInterfaceStyle: "dark"`; pin Node in `.nvmrc`; first debug build to the phone
(arm64 only); add `npm run check` (types + lint + format); commit.
**Done when:** the app opens on the phone and shows the template's three tabs · `npm run check` passes in `mobile/` ·
`mobile/android` is git-ignored · no file outside `mobile/` was generated.

### 0.3 — Wallet on the phone, connect and sign with the template
**Goal:** prove the wallet connection works on this phone before we build on it.
**Read first:** skill `solana-mobile-wallet`; `ARCHITECTURE.md` §5.
**Owner does (does not block this phase, needed by 3.2 at the latest):** install one wallet app from Google Play
(Solflare or Phantom) and create a **new, empty test wallet** in it (not a wallet that holds real savings).
**Claude does:** first, while the phone still has no wallet app, press connect in the template and record the
exact "no wallet" error shape. Then install the organisers' test wallet with
`npx solana-mobile@latest device install fakewallet` (D-015) and, using the template's own Tools tab, run
connect, sign message and sign-in on devnet; record what the wallet shows, the error shape for "cancelled", and
whether sign-only transactions are supported (`getCapabilities`). The Fake Wallet holds no funds, so Claude may
tap its approve and decline buttons itself. If the owner's real wallet is already installed, repeat the three
actions with it (the owner approves). Write the findings into `DECISIONS.md` (resolves the error-shape and
sign-only items in D-004/D-006; the https-identity item is checked in 3.2, when the Worker exists).
**Done when:** connect, sign message and sign-in each succeed once on the phone with the Fake Wallet · a
cancelled request shows a friendly message, not a crash · findings recorded, including which wallets were tested.

### 0.4 — Backend skeleton, deployed
**Goal:** a live Worker with a database, a health endpoint, tests and the shared contract.
**Read first:** `ARCHITECTURE.md` §4; `DATA.md` §6; skills `wrangler`, `workers-best-practices`.
**Owner does:** (`wrangler login` is already done — checked 2026-12-13.) In their own terminal, inside `api/`,
when Claude asks: `wrangler secret put COINGECKO_API_KEY` (paste the key from the CoinGecko developer dashboard
into the prompt, never into chat) and the one-line command Claude gives for `SESSION_SECRET`, which generates a
random value and pipes it straight into wrangler so nobody has to invent or see it.
**Claude does:** create `api/` (Hono, TypeScript strict, vitest, wrangler config, D1 database + first migration from
`ARCHITECTURE.md` §4.2); at the first deploy, confirm that the account is on Workers Paid (D-018 — for example a
`limits.cpu_ms` setting is accepted) and record the result in `PROGRESS.md`; if it is not, stop and tell the owner; `GET /v1/health`; error envelope; `contract.ts` + `scripts/sync-contract.mjs`
(`npm run sync:contract` in `api/`; a `--check` mode that fails when the copy in `mobile/` is stale, wired into
`npm run check` of both projects once `mobile/` uses it in 0.5);
`.dev.vars.example` (placeholders only — `ARCHITECTURE.md` §4.5); `scripts/check-secrets.sh`;
`npm run check` (types + lint + tests); deploy.
**Done when:** `curl https://<worker>/v1/health` returns `{"ok":true,…}` · `npm run check` passes in `api/` ·
`check-secrets.sh` finds nothing · D1 tables exist remotely · the Worker URL is recorded in `PROGRESS.md`.

### 0.5 — App talks to the backend
**Goal:** the app reads from our Worker through one typed client.
**Read first:** `ARCHITECTURE.md` §3.4–3.5.
**Claude does:** `.env.example` + `EXPO_PUBLIC_API_URL`; `src/lib/api/client.ts` (zod-parsed, typed errors);
query client defaults and MMKV persistence; a dev-only diagnostics route showing backend health and app version;
root `README.md` stub with setup steps so far.
**Done when:** the diagnostics screen on the phone shows "Backend: OK" with the poller field empty · turning on
airplane mode shows the offline state, not a crash · `npm run check` passes in both projects.

---

## Phase 1 — Design system and app shell

### 1.1 — Theme and base setup
**Goal:** the app is dark-only with Exit's tokens, fonts and provider configuration.
**Read first:** `DESIGN.md` §2–4; **live** HeroUI Native docs (theming, provider, styling) — the local
`heroui-native` skill is outdated on bottom sheets and colour format; Uniwind theming docs.
**Claude does:** theme tokens in `src/global.css` (dark variant + identical light variant); Inter via `expo-font`;
provider config (`maxFontSizeMultiplier`, toast defaults); install `@lodev09/react-native-true-sheet` with
`npx expo install`; remove the template's hard-coded colours and theme switcher; rebuild.
**Done when:** every template screen renders dark with the new accent on the phone · no hex colours remain in
`src/` (grep) · a bottom sheet opens and closes on the phone.

### 1.2 — Shared components and gallery
**Goal:** every reusable building block exists, with all its states, on one gallery screen.
**Read first:** `DESIGN.md` §3, §5, §7–10; live HeroUI Native component docs for each component used.
**Claude does:** add unit tests to `npm run check` in `mobile/` (the template's test runner if it ships one,
otherwise vitest); `src/lib/format.ts` (+ unit tests for every row of the formatting table); components `Money`,
`Percent`, `TokenAmount`, `TimeAgo`, `TokenIcon`, `GradeChip`, `TwoNumberCard`, `HoldingRow`, `SignalRow`,
`SettingRow`, `PercentPicker`, `ConfirmDialog`, `EmptyState`, `ErrorState`, `OfflineBanner`,
`CoinGeckoAttribution`; `src/app/dev/gallery.tsx` showing each with realistic mock values.
**Done when:** gallery screenshots from the phone show all components and all six grade values (five grades
plus Unpriced) · contrast is readable
on the real screen (adjust tokens in `global.css` only) · format tests pass.

### 1.3 — Navigation shell with mock screens
**Goal:** the whole app can be clicked through with fixture data.
**Read first:** `DESIGN.md` §6; `ARCHITECTURE.md` §3.2–3.3; expo-router docs (tabs, modals, typed routes).
**Claude does:** routes from `ARCHITECTURE.md` §3.2; Welcome, Portfolio, Token, Alarms, Settings screens built from
the shared components using fixtures shaped exactly like `DATA.md` §6; `viewMode` atom; loading/empty/error/offline
states switchable from the dev menu; remove unused template screens (keep the wallet utilities).
**Done when:** on the phone: Welcome → sample → Portfolio → Token → back, tabs switch, each of the four states can
be shown for Portfolio and Token · attribution visible on each data screen.

---

## Phase 2 — Live data (CoinGecko at the core)

### 2.1 — Portfolio API
**Goal:** `GET /v1/wallets/:address/portfolio` returns real holdings with paper value, exit value and grades.
**Read first:** `DATA.md` §1–3, §5 (credit guards), §6; skill `coingecko`; **coingecko-docs MCP** for E1 and E12.
**Claude does:** `services/coingecko.ts` (limiter, backoff, daily credit counter, cache); `domain/exit-value.ts`,
`grades.ts`, `known-mints.ts` with unit tests covering every special case and the worked example; the route with
address validation, dust handling, pagination to 100 holdings; fixtures from real responses; deploy.
**Done when:** unit tests pass · the endpoint returns sensible numbers for two known public wallets ·
a second call within 60 s is served from cache (`source: "cache"`) · invalid addresses return 400 without an upstream call.

### 2.2 — Portfolio screen, live
**Goal:** the Portfolio tab shows a real wallet's two numbers.
**Read first:** `DESIGN.md` §6.3; `ARCHITECTURE.md` §3.4.
**Claude does:** `usePortfolio`; watch-mode address entry on Welcome (paste, validate); pull to refresh; hide-dust
toggle; persistence for cold start; stale and offline handling; totals card.
**Done when:** on the phone, pasting a public address shows its holdings with grades · kill and reopen the app
offline → last data with its age · numbers match the API response.

### 2.3 — Token detail API
**Goal:** `GET /v1/tokens/:mint` and `/chart` return Level-1 exit value, door signals, pools and PnL.
**Read first:** `DATA.md` §2–4; coingecko-docs MCP for E2–E8.
**Claude does:** pool fetch + `dex-models.ts`; Level-1 calculation and confidence; `signals.ts` with thresholds and
tests; holder rank; PnL block tolerant of empty data; chart endpoint; per-block failure isolation (one failed
upstream call degrades one block, not the response).
**Done when:** tests pass · responses for one liquid token, one thin token and one PumpSwap token look right when
compared with GeckoTerminal by hand · a forced upstream failure returns the rest of the payload.

### 2.4 — Token detail screen, live
**Goal:** the Token screen explains *why* a position is hard or easy to exit.
**Read first:** `DESIGN.md` §6.4, §8; wagmi-charts docs.
**Claude does:** `useToken`, signal sentences in `signal-copy.ts`, chart with 24 h / 7 d, pools list, PnL block,
info bottom sheets for jargon, sticky footer (disabled in read-only modes with an explanation).
**Done when:** on the phone, three different tokens show different grades and readable signal sentences ·
chart scrubs smoothly · every block has loading and "unavailable" states.

### 2.5 — Sample wallets and first-run polish
**Goal:** a judge with an empty wallet sees the product in under 60 seconds.
**Read first:** `PRODUCT.md` §6.8; `DATA.md` §8.
**Claude does:** find and verify 2–3 public wallets with mixed grades (E11 + E7), store them in
`config/sample-wallets.ts`, `GET /v1/sample-wallets`; sample picker on Welcome; read-only banner; warm their cache.
**Done when:** fresh install → Welcome → sample wallet → populated Portfolio in < 60 s on the phone (timed) ·
at least three different grades are visible across the samples.

---

## Phase 3 — Wallet, sign-in and exit

### 3.1 — Sign-in API
**Goal:** the backend can prove a wallet's ownership and issue a session.
**Read first:** `ARCHITECTURE.md` §4.5, §5, §10; skill `solana-mobile-wallet` (SIWS); Workers WebCrypto docs.
**Owner does:** create a free Helius account, copy the mainnet RPC URL from its dashboard and run
`wrangler secret put SOLANA_RPC_URL` in `api/` (pasted into the prompt, never into chat).
**Claude does:** nonce + verify routes (atomic nonce, Ed25519 via WebCrypto, field checks), session JWT middleware,
`GET /v1/me`, allowlisted RPC proxy, `/favicon.ico`; tests with a locally generated keypair (valid, tampered,
replayed, expired).
**Done when:** tests pass · a replayed nonce is rejected · a non-allowlisted RPC method returns 403 · deployed.

### 3.2 — Connect and sign in from the app
**Goal:** the hackathon's hard requirement: working connect + sign with Mobile Wallet Adapter, on mainnet.
**Read first:** `DESIGN.md` §6.1–6.2; `ARCHITECTURE.md` §5; findings from Phase 0.3.
**Owner does:** have the real test wallet from 0.3 installed, and approve its connect and sign-in prompts.
**Claude does:** mainnet cluster through the RPC proxy; https identity; Welcome → Connect → Sign in → owner mode;
session in secure storage; restore on launch; disconnect; "no wallet installed" detection and dialog; cancelled /
timeout / expired handling; wallet chip with short address. Then a **release-variant APK** (debug-signed is
fine) to catch R8/minification problems while there is still time to fix them; add keep rules if needed.
**Done when:** on the phone, with the Fake Wallet **and** with the owner's real wallet: connect, sign in, close
and reopen (still signed in), disconnect · the wallet accepts our https identity (resolves that item in D-004) ·
cancelling in the wallet returns to Welcome with a message · the owner's test wallet shows its (possibly empty)
portfolio with the empty-state path to sample wallets (fixtures until 2.5 makes them live) · the
release-variant APK connects and signs in on the phone.

### 3.3 — Exit API
**Goal:** the backend returns an exact quote with an unsigned transaction and can submit a signed one.
**Read first:** `ARCHITECTURE.md` §6; **live** Jupiter Swap API v2 docs and OpenAPI spec.
**Owner does:** optional — create a free Jupiter API key and `wrangler secret put JUPITER_API_KEY`.
**Claude does:** `services/jupiter.ts`; `POST /v1/exits/quote`, `POST /v1/exits/submit`, `GET /v1/exits/:signature`;
validation (owner only, mint held, amount ≤ balance); mapping of Jupiter errors to clear messages; tests with mocks.
**Done when:** tests pass · a quote for a real token returns amounts, impact, route and a transaction ·
quoting for an empty wallet returns a clear "insufficient balance" error, not a 500.

### 3.4 — Exit screen and signing
**Goal:** the three-step exit flow works up to and including the wallet signature.
**Read first:** `DESIGN.md` §6.5; `ARCHITECTURE.md` §6; `@solana/kit` transaction decoding docs.
**Claude does:** amount and output pickers, quote card with refresh and expiry, high-impact warning, decode →
`signTransaction` → submit → status polling, success and failure screens, explorer link. If Phase 0.3 showed that
sign-only is unsupported, build Path B instead and record it in `DECISIONS.md`.
**Done when:** with the empty test wallet the flow shows a clean "nothing to sell / insufficient balance" result ·
all error paths (cancel in wallet, expired quote, network loss) recover without a restart.

### 3.5 — Real exit and release-mode rehearsal
**Goal:** one real sale completes, and the app also works as a minified release build.
**Owner does:** send a small amount (about US$5–10 of SOL) to the test wallet and buy a small amount of any
long-tail token in the wallet app; then **personally** tap through the exit in Exit and approve it in the wallet.
Claude never performs or approves a real trade.
**Claude does:** observe and fix; then build a release-variant APK again (first done in 3.2) and re-run connect,
sign-in and quote, because the exit code path is new since then; add keep rules if needed.
**Done when:** a confirmed exit transaction is visible on a block explorer and the app shows the success screen ·
the release-variant APK connects and signs in on the phone.

---

## Phase 4 — Alarms

### 4.1 — Alarm rules API and push sending
**Goal:** rules can be stored, and the backend can deliver a push to this phone.
**Read first:** `DATA.md` §5–7; `ARCHITECTURE.md` §4.5, §7; live FCM HTTP v1 docs; Expo "FCM credentials" guide.
**Owner does:** create a Firebase project, add an Android app with the package id, download
`google-services.json` into `mobile/`, create a service-account key file and save it **outside the repo**
(`~/keys/`), then run the two commands Claude gives, which read `client_email` and `private_key` from that file
and pipe them into `wrangler secret put FCM_CLIENT_EMAIL` / `FCM_PRIVATE_KEY` — the multi-line key is never
copied by hand, and Claude guides each click but never opens the file or sees the key.
**Claude does:** rules CRUD with slot limit and pool cap; devices routes; `services/fcm.ts` (OAuth JWT via WebCrypto,
token cache, data-only HIGH message, unregistered-token cleanup); `POST /v1/alarms/test`; tests.
**Done when:** tests pass · `google-services.json` is git-ignored and an example file is committed ·
`check-secrets.sh` is clean.

### 4.2 — Notifications in the app (baseline alarm)
**Goal:** a test alarm reaches the phone loudly, with the app closed.
**Read first:** `ARCHITECTURE.md` §7; `DESIGN.md` §6.7; **live** expo-notifications docs (channels, categories,
background task, data-only behaviour).
**Claude does:** install and configure `expo-notifications` (+ sound asset); channels before permission; token
registration; category with Exit now / Snooze / Dismiss; background task; alarm ringing route and deep links;
local and remote "Send test alarm"; rebuild.
**Done when:** on the phone, with the app swiped away and the screen locked: remote test alarm arrives within
10 s, makes the alarm sound, shows actions · "Exit now" opens the Exit screen for that token · verified also in
Do Not Disturb, with the result recorded honestly.

### 4.3 — The poller
**Goal:** the backend watches armed pools every minute and fires real alarms.
**Read first:** `DATA.md` §5; `ARCHITECTURE.md` §4.4.
**Owner does:** run the one command Claude gives, which generates a random `ADMIN_TOKEN`, saves it to
`~/keys/exit-admin-token` (outside the repo) and pipes it into `wrangler secret put ADMIN_TOKEN`.
`scripts/simulate-alarm.sh` reads that file to call the simulation endpoint; the value is never printed.
**Claude does:** cron handler; pool selection and refresh; change-only sampling; `domain/rules.ts` with tests on
synthetic series (slow bleed, sudden drain, recovery, missing data, SOL price move); debounce, confirm and
snooze; event history; `/health` freshness; an admin-only simulation endpoint (guarded by an `ADMIN_TOKEN` secret)
that injects a synthetic sample so the full pipeline can be demonstrated — clearly labelled "simulated" in the event.
**Done when:** tests pass · the cron runs for 30 minutes with no errors and credit use matches the budget ·
a simulated drop on an armed token produces an alarm on the phone end to end.

### 4.4 — Alarms tab and rule editor
**Goal:** the owner can arm, tune, snooze and review alarms.
**Read first:** `DESIGN.md` §6.6; `PRODUCT.md` §6.5–6.6.
**Claude does:** Armed and History lists, rule editor on the Token screen, slot counter, the one-confirmation offer to arm the top
holdings, snooze and dismiss wiring, empty states.
**Done when:** on the phone: create, edit, disable and delete a rule; hitting the slot limit explains why;
a simulated alarm appears in History.

### 4.5 — Alarm-grade delivery
**Goal:** full-screen alarm over the lock screen with spoken text, and a delivery health check.
**Read first:** `ARCHITECTURE.md` §7 (stage 2); Expo Modules API docs (local module, config plugin); Android docs for
full-screen intents and `TextToSpeech`.
**Claude does:** local module `mobile/modules/exit-alarm` (Kotlin) + config plugin; re-post with full-screen intent
and alarm category; native TTS on the alarm stream; stop on action; Settings → Alarm delivery health rows with
"Fix" buttons. If the module is unstable after two attempts, switch to the documented fallback and record it.
**Done when:** locked phone + simulated alarm → screen turns on with the alarm screen, sound and speech; any
button stops them · each health row reflects the real setting on the phone · baseline behaviour still works if
full-screen permission is denied · the Android 14+ full-screen permission path is checked on the owner's Galaxy
S23+ if it can be connected (the Redmi runs Android 13); otherwise it is recorded as untested.

---

## Phase 5 — Widget, Seeker features, polish

### 5.1 — Home-screen widget
**Goal:** exit value at a glance without opening the app.
**Read first:** `DESIGN.md` §6.9; `ARCHITECTURE.md` §8; live `react-native-android-widget` docs.
**Done when:** both widget sizes can be added on the phone, show the last portfolio summary with its age, refresh
after an app refresh, and open the app when tapped.

### 5.2 — Seeker features
**Goal:** Seeker owners are recognised and rewarded; `.skr` names work.
**Read first:** `ARCHITECTURE.md` §9; skills `seeker-genesis-token`, `seeker-domains`.
**Claude does:** server-side Genesis Token check at sign-in (unique mint, slot limit 10), `.skr` reverse and forward
lookup (watch-mode input accepts `name.skr`), SKR pinned first, Seeker badge, Settings → Seeker section.
**Done when:** unit tests cover the verification logic with fixtures · a known `.skr` name resolves in watch mode ·
a non-Seeker wallet shows the normal limit with a clear explanation (a positive Genesis check needs a real Seeker
and is stated as untested in the README if none is available).

### 5.3 — Settings and quality pass
**Goal:** nothing half-finished remains.
**Claude does:** complete Settings (`DESIGN.md` §6.8); audit every screen for the four states, attribution,
accessibility labels and large-font layout; remove dev-only routes from release builds; privacy note.
**Done when:** the audit checklist in `PROGRESS.md` is fully ticked with a screenshot per screen.

---

## Phase 6 — Release and submission

### 6.1 — Signed release APK
**Read first:** `ARCHITECTURE.md` §11; skill `solana-mobile-publishing`; Expo "local app production" guide.
**Owner does:** choose the keystore password when `keytool` asks (Claude never sees it) and back up the keystore file.
**Claude does:** signing config plugin, R8 keep rules, `version`/`versionCode`, release build (arm64),
`npx solana-mobile@latest release check`, `apksigner verify --print-certs`, secrets scan of the APK, install and
smoke-test on the phone.
**Done when:** the release APK is signed by our key (not the debug key), passes the release check, contains no
secret, and passes steps 1–6 of the test script in `SUBMISSION.md`.

### 6.2 — Brand assets and screenshots
**Read first:** `DESIGN.md` §11.
**Done when:** app icon, adaptive icon, notification icon and splash are in the build · 4–8 real screenshots from
the phone are saved in `docs/screenshots/` · banner 1200 × 600 exists.

### 6.3 — README and public repository
**Read first:** `SUBMISSION.md`.
**Owner does:** approve making the repository public and approve the README text before it is pushed.
**Claude does:** README (what it is, screenshots, setup, `.env.example`, "How the CoinGecko API is used",
"How Solana Mobile is used", architecture sketch, known limits, attribution), licence, GitHub repository,
GitHub Release with the APK, link from the README.
**Done when:** a fresh clone can be set up by following the README alone · the APK link downloads the same file
that was tested · `check-secrets.sh` is clean on the full history.

### 6.4 — Demo video
**Owner does:** record the screen (and voice or captions) following Claude's shot list; upload the video.
**Claude does:** a shot-by-shot script from `PRODUCT.md` §Demo story, timed to under 3 minutes, with the exact
taps, the simulated alarm trigger and the words to say; prepare the phone state for each shot.
**Done when:** the video is under 3 minutes, shows connect + sign, the two numbers, a token's signals, an alarm and
an exit, and its link is in the README.

### 6.5 — Final check and submission
**Owner does:** submit the form on Superteam Earn (Claude prepares every field's text but does not submit).
**Claude does:** run the full test script in `SUBMISSION.md` on the release APK, including the empty-wallet judge
path; tick the hard-requirements checklist with evidence; prepare the submission text.
**Done when:** every box in `SUBMISSION.md` is ticked with evidence (anything that could not be verified is
stated as such, never ticked) · the owner has submitted.
