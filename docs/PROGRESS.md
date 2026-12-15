# Exit — Progress

> The single source of truth for "where are we". Claude updates this file at the end of **every** session,
> before the final commit. Keep entries short and factual. Newest log entry first.

## Current state

- **Next phase:** 6.5 (submission). 6.4 is done (D-058, 2026-12-15): the demo video (2 min 35 s, real S23+
  recordings, narration and music) is on YouTube as Unlisted, https://youtu.be/48ZTtkyfpqI, and linked in the README.
  6.3 is done (D-057, 2026-12-15): the repository is **public** at
  https://github.com/alfariesh/exit-seeker (Apache 2.0, owner approved), with the full README. The current release is
  **v1.0.1** (`exit-1.0.1.apk`, SHA-256 `f9339b18…1980`, D-059); the README's link gives that file byte for byte. A fresh clone set up by the README alone passed every check and built an APK;
  `check-secrets.sh --history` is clean on all commits.
  6.2 (D-056): the owner's mark in every icon; six real S23+ screenshots and captioned versions in
  `docs/screenshots/`, banner and feature graphic in `docs/brand/`.
  6.1 (D-055): signed with Exit's own key; steps 1–6 of the test script passed on the S23+ (a real sale with
  Phantom included).
- **Build order (D-016):** 0.1 → 0.2 → 0.3 → 0.4 → 0.5 → 1.1 → 1.2 → 1.3 → 2.1 → 2.2 → **3.1 → 3.2** → 2.5 → 2.3 →
  2.4 → 3.3 → … in number order. "Next phase" always follows this order, not plain number order.
- **Deadline:** 2026-12-15 23:59 UTC (16 Dec 06:59 WIB). There is no cut time: every phase is built in full
  (D-019, the owner's decision).
- **Cloudflare plan:** Workers Paid — confirmed at the first deploy on 2026-12-13 (`cpu_ms` limit accepted, D-022).
- **App on the phone:** Galaxy S23+ — since 2026-12-15 16:13 WIB the signed **1.0.1 (2)** (D-059, SHA-256 `f9339b18…1980`),
  after a clean reinstall (owner's yes): signed in with Phantom (`DFTG…cdV1`), notifications on, battery not yet unrestricted,
  the home-screen widget gone. Before that: the **signed release APK** 1.0.0 (1) with the new icons (6.2, SHA-256
  `12cc8988…0311`, installed over the 6.1 build at 22:41 WIB, data kept), now **signed out**, showing Sample
  wallet B (Solflare `DVLt…WVuy` holds Bonk + SOL with the Bonk liquidity rule armed on the server); a wide Exit widget sits on the owner's home page 4.
  Before that: `release/exit-1.0.0.apk` (SHA-256 `bd6b4100…6e0e`, signer `CN=Exit, O=Exit`), first installed 2026-12-14 22:03 WIB after the debug-signed
  Exit was uninstalled (owner's yes: its Solflare sign-in and both home-screen widgets went with it), the final
  build installed over it at 22:27. Signed in with **Phantom** (`DFTG…cdV1`, now SOL only after the 6.1 sale); notifications allowed, battery unrestricted, full-screen alarm OK,
  "Alarm sound" on (owner approved). The phone now has a **PIN lock** (new since 5.3): Claude cannot unlock it.
  The Fake Wallet is installed there too (owner approved); Phantom and Solflare were disabled for the no-wallet
  check and enabled again.
  Redmi 10C — **release-variant** APK `com.exitapp.mobile` 0.1.0 (1), debug-signed, built from
  commit `5336c99` (D-039 glass, 3.4 Exit screen), installed 2026-12-13 19:40 WIB — runs without Metro. Signed in
  with the Fake Wallet (`4S3M…tZK5`, owner mode, empty).
  A debug build installs over it (same signer) with `npm run android`.
- **Wallets on the phone:** Redmi 10C — Fake Wallet (`com.solana.mobilewalletadapter.fakewallet`, 2026-12-13).
  Galaxy S23+ (`RRCW3043Z7L`) — Phantom and Solflare (the owner's, empty wallets), and Exit's release-variant APK
  with the D-038 design and the D-039 glass (2026-12-13), currently in Sample wallet A (the Solflare sign-in was no longer active).
- **Backend URL:** https://exit-api.alfarieshsalman.workers.dev (`GET /v1/health`)
- **Open blockers:** see "Waiting on the owner"

## Phase status

Legend: ⬜ not started · 🟨 in progress · ✅ done (all "Done when" checks passed) · ⏭ skipped (reason in the log)

| Phase | Title | Status | Date | Notes |
|---|---|---|---|---|
| — | Planning docs | ✅ | 2026-12-12 | PRODUCT, DESIGN, DATA, ARCHITECTURE, ROADMAP, SUBMISSION, DECISIONS, CLAUDE.md |
| 0.1 | Prepare the Mac and the phone | ✅ | 2026-12-13 | 23 GB free, doctor passes, phone `device`, `scripts/env.sh` |
| 0.2 | Scaffold the app from the template | ✅ | 2026-12-13 | D-020; three template tabs on the Redmi (`docs/evidence/phase-0.2-template-tabs.png`) |
| 0.3 | Wallet on the phone, connect and sign | ✅ | 2026-12-13 | D-021; Fake Wallet only (real wallet in 3.2); `docs/evidence/phase-0.3-*.png` |
| 0.4 | Backend skeleton, deployed | ✅ | 2026-12-13 | D-022; health live, 9 tables remote, secrets set by the owner |
| 0.5 | App talks to the backend | ✅ | 2026-12-13 | D-023; Diagnostics "Backend: OK", offline and error states on the Redmi (`docs/evidence/phase-0.5-*.png`) |
| 1.1 | Theme and base setup | ✅ | 2026-12-13 | D-024; dark tokens, Inter, TrueSheet; `docs/evidence/phase-1.1-*.png` |
| 1.2 | Shared components and gallery | ✅ | 2026-12-13 | D-025, D-026 (owner's design corrections); 16 components, `dev/gallery`; `docs/evidence/phase-1.2-*.png` |
| 1.3 | Navigation shell with mock screens | ✅ | 2026-12-13 | D-027; all routes on fixtures, four states for Portfolio and Token, shared-element transition, glass tab bar; `docs/evidence/phase-1.3-*.png` |
| 2.1 | Portfolio API | ✅ | 2026-12-13 | D-028; `GET /v1/wallets/:address/portfolio` live, cache 60 s, 58 api tests |
| 2.2 | Portfolio screen, live | ✅ | 2026-12-13 | D-029; live portfolio for watch/owner, paste, pull to refresh, hide dust, offline cold start; `docs/evidence/phase-2.2-*.png` |
| 2.3 | Token detail API | ✅ | 2026-12-13 | D-033; `GET /v1/tokens/:mint` + `/chart` live, matched GeckoTerminal by hand; 163 api tests; `docs/evidence/phase-2.3-live-check.txt` |
| 2.4 | Token detail screen, live | ✅ | 2026-12-13 | D-034; live detail + chart (wagmi cursor, static line), block states, info sheets; `docs/evidence/phase-2.4-*.png` |
| 2.5 | Sample wallets and first-run polish | ✅ | 2026-12-13 | D-032; 3 live sample wallets, 5 grades, first run 20.5 s on the Redmi; `docs/evidence/phase-2.5-*` |
| 3.1 | Sign-in API | ✅ | 2026-12-13 | D-030; nonce/verify/me/rpc/favicon live, 115 api tests; `docs/evidence/phase-3.1-live-check.txt` |
| 3.2 | Connect and sign in from the app | ✅ | 2026-12-13 | D-031, D-035; Fake Wallet (Redmi) and Phantom + Solflare (S23+), debug and release variant; `docs/evidence/phase-3.2-*.png` |
| 3.3 | Exit API | ✅ | 2026-12-13 | D-036; quote/submit/status live, keyless Jupiter, 238 api tests; `docs/evidence/phase-3.3-live-check.txt` |
| 3.4 | Exit screen and signing | ✅ | 2026-12-13 | D-037; quote by percent, live empty-wallet result, cancel/expiry/offline recover on the S23+ (Solflare); `docs/evidence/phase-3.4-*.png` |
| 3.5 | Real exit and release-mode rehearsal | ✅ | 2026-12-13 | D-040; real BONK → USDC sale with Phantom on the release variant, finalized on chain; `docs/evidence/phase-3.5-*.png` |
| 4.1 | Alarm rules API and push sending | ✅ | 2026-12-13 | D-041; Firebase `exit-alarm-6d866`, rules/devices/test push, 299 api tests, deployed; `docs/evidence/phase-4.1-live-check.txt` |
| 4.2 | Notifications in the app (baseline alarm) | ✅ | 2026-12-13 | D-042; remote test ~1 s on the locked S23+, app swiped away, release variant; DND result recorded; `docs/evidence/phase-4.2-*` |
| 4.3 | The poller | ✅ | 2026-12-13 | D-043; cron every minute live, 35 runs / 0 errors / 0 missed, 1 E6 credit a minute; simulated alarm on the locked S23+ in ~1.5 s; 329 api tests; `docs/evidence/phase-4.3-*` |
| 4.4 | Alarms tab and rule editor | ✅ | 2026-12-14 | D-044; create/edit/disable/delete, slot limit, simulated alarm in History and server snooze on the S23+ (release variant); 218 mobile tests; `docs/evidence/phase-4.4-*` |
| 4.5 | Alarm-grade delivery | ✅ | 2026-12-14 | D-045; `modules/exit-alarm`: full-screen alarm over the lock screen in ~1.5 s with tone + speech, stops on any button, baseline when full-screen is denied, five live health rows (S23+, Android 17); 224 mobile tests; `docs/evidence/phase-4.5-*` |
| 5.1 | Home-screen widget | ✅ | 2026-12-14 | D-046; `features/widget` with `react-native-android-widget` 0.26.1: 2×2 and 4×2 entries with picker previews, summary in MMKV `exit-widget`, redraw after refresh / wallet change / push / 30 min, taps open the app or the weakest token; all four checks on the S23+ release variant; 244 mobile tests; `docs/evidence/phase-5.1-*` |
| 5.2 | Seeker features | ✅ | 2026-12-14 | D-047; Genesis Token + primary `.skr` name at sign-in with Solana Mobile's packages over our RPC (one token, one wallet), `GET /v1/names/:name`, SKR first, chip badge, Settings → Seeker; `alice.skr` watched and non-Seeker explanation on the S23+ release variant; positive Genesis check untested (no Seeker); 358 api tests, 278 mobile tests; `docs/evidence/phase-5.2-*` |
| 5.3 | Settings and quality pass | ✅ | 2026-12-14 | D-048; licences (generated, checked) and privacy pages, dev area out of release, audit checklist ticked at font scale 1.0 and 1.5 on the S23+ release variant, haptics, token-text cleaning (deployed), alarm icons; 362 api tests, 281 mobile tests; `docs/evidence/phase-5.3-*` |
| 6.1 | Signed release APK | ✅ | 2026-12-14 | D-055; signed `CN=Exit`, release check ✓, secrets scan ✓, test steps 1–6 ✓ on the S23+ (Fake Wallet + Phantom, real sale finalized); "Nothing to swap" dead end fixed; backend `afcac614`; `docs/evidence/phase-6.1-*` |
| 6.2 | Brand assets and screenshots | ✅ | 2026-12-14 | D-056; owner's mark everywhere (launcher, adaptive + themed, splash, status bar, widget, Welcome/Intro, wallet favicon `f0dedf1e`), `scripts/build-brand.mjs`; 6 S23+ screenshots + Play-style captioned set, banner 1200×600, feature graphic; APK rebuilt `12cc8988…`; `docs/evidence/phase-6.2-*` |
| 6.3 | README and public repository | ✅ | 2026-12-15 | D-057; public repo `alfariesh/exit-seeker` (Apache 2.0), README per SUBMISSION, Release v1.0.0 with the tested APK (download = same SHA-256), fresh-clone setup passed, `check-secrets.sh --history` clean; `docs/evidence/phase-6.3-checks.txt` |
| 6.4 | Demo video | ✅ | 2026-12-15 | D-058; Remotion project `video/` (2 min 35 s, English narration, code-drawn Galaxy S25 around real S23+ footage), shot list in `video/README.md`, six real S23+ recordings cut in (real Phantom sale `pTo3KasN…Czsf8R`, `docs/evidence/phase-6.4-real-exit-explorer.png`), music bed with ducking, blinking fixed (Chrome paint flags), final render `video/out/exit-demo.mp4`; uploaded Unlisted: https://youtu.be/48ZTtkyfpqI (opens without login), linked in the README |
| 6.5 | Final check and submission | 🟨 | 2026-12-15 | Form text in `docs/SUBMISSION_TEXT.md`, checklist with evidence in `docs/SUBMISSION.md`; listing, published APK, secrets and both `npm run check` verified; phone test done: 1.0.0 fails to sign in after ~5 s in the wallet, fixed in 1.0.1 (D-059); 1.0.1 published as Release v1.0.1 (owner's yes), README and form link to it; real sale on it ✅ (Phantom, 0.5008 USDC, finalized); **open:** X handle and post, the owner's submit |

## Phase 5.3 audit checklist

Checked on the Galaxy S23+ (One UI, Android 17) on 2026-12-14. Release variant for every screen at font scale 1.0
and 1.5 (`settings put system font_scale`, restored to 1.0, owner approved); the debug build only for the forced
data states (Settings → Developer → "Data screens show"). Evidence in `docs/evidence/phase-5.3-*`
("large" = font scale 1.5). "n/a" = the screen has no such thing.

| Screen | Four states (loading · empty · error + retry · offline/stale) | CoinGecko attribution | Accessibility labels | Large font (1.5) | Screenshots |
|---|---|---|---|---|---|
| Welcome | ✅ sample list: skeleton, empty, error + retry, offline banner with the list's age (same component as Settings, seen offline there) | ✅ | ✅ buttons have text; no icon-only control | ✅ | `welcome`, `large-welcome` |
| Sign in | n/a (no data) | n/a | ✅ | ✅ wallet card no longer repeats the address | `sign-in`, `large-sign-in` |
| Portfolio | ✅ all four seen (loading, empty, error, offline + refresh-failed age) | ✅ in every state (added to loading and error) | ✅ rows read as one sentence; wallet chip labelled | ✅ rows keep 72 dp; money stays on one line; title and chip may wrap | `portfolio`, `portfolio-loading`, `-empty`, `-error`, `-offline`, `large-portfolio` |
| Token detail | ✅ all four seen; chart has its own loading / empty / error, offline covered by the screen banner | ✅ in every state (added to loading and error) | ✅ ⓘ buttons labelled; pool and PnL lines are one focus stop each | ✅ back bar grows with a two-line title; alarm type tabs stay on one line | `token`, `token-bottom`, `token-loading`, `-empty`, `-error`, `-offline`, `large-token`, `large-token-chart`, `large-token-alarm` |
| Exit | ✅ quote skeleton, failure + "Try again", position skeleton (new), offline banner on the form (new, seen in airplane mode) | ✅ on the form (result screens show only Jupiter / chain amounts) | ✅ refresh labelled; quote lines one focus stop each | ✅ amounts stay on one line, the route wraps | `exit`, `exit-offline`, `large-exit`, `large-exit-quote` |
| Alarms | ✅ armed and history: skeleton, empty, error + retry, offline (built and seen in 4.4) | ✅ | ✅ pending buttons keep their label; rows are one press target | ✅ | `alarms`, `alarms-history`, `large-alarms` |
| Alarm (full screen) | ✅ "alarm gone" state; local data, now says when it fired | ✅ when it shows numbers | ✅ assertive headline | ✅ chips wrap | `alarm-screen`, `large-alarm-screen` |
| Settings | ✅ Seeker: "Checking", failure note + "Try again" (new, code only — not forced on the phone); samples offline seen; delivery check is read from the phone (no network states) | ✅ | ✅ switch rows read as switches | ✅ | `settings-top`, `settings-about`, `samples-offline`, `large-settings`, `large-settings-delivery`, `large-settings-about` |
| Settings → Open-source licences | n/a (generated list, static) | n/a | ✅ rows read name, version, licence; links say they open the browser | ✅ | `licences`, `large-licences-end` |
| Settings → Privacy | n/a (static) | n/a | ✅ | ✅ | `privacy`, `large-privacy-end` |
| Widget (home screen) | ✅ checked in 5.1 (values, none, empty, offline age) | ✅ | n/a (no controls besides tap) | ✅ small widget at 1.5 on the phone | `large-widget-small` (+ 5.1 evidence) |
| Developer area | removed from release builds: `exit://dev/gallery` lands on Portfolio; no Developer section in Settings | — | — | — | `portfolio` (after the link), `settings-about` |

Also in this pass: haptics (DESIGN §7) — light on primary actions, warning when the alarm opens, success on a
completed exit (`phase-5.3-haptics.txt`, from the phone's vibrator log); real token icons on alarm rows and the alarm
screen; token symbols, names and pool labels cleaned of bidi controls and HTML entities on the server (deployed,
`phase-5.3-live-text-check.txt`); unused `@solana-mobile/skr-*` packages removed from the app.

## Waiting on the owner

| # | What | Needed for | Status |
|---|---|---|---|
| 1 | Rename the project folder to a path without spaces, then open a new session there | before 0.1 | done 2026-12-13 |
| 2 | Approve freeing disk space to ≥ 15 GB (12 GB free on 2026-12-13) | 0.1 | done 2026-12-13 (23 GB free) |
| 3 | Confirm the Android package id (`com.exitapp.mobile`) | 0.2 | done 2026-12-13 — confirmed `com.exitapp.mobile` |
| 4 | Install Solflare or Phantom on the Redmi 10C, create a new, empty test wallet, then in Exit: Connect → approve, Sign in → approve, close and reopen Exit, Settings → Sign out (steps in the 3.2 log) | 3.2 (last open check) | done 2026-12-13 — on the Galaxy S23+ with Phantom and Solflare |
| 5 | Set `COINGECKO_API_KEY` and `SESSION_SECRET` (Cloudflare login already works) | 0.4 | done 2026-12-13 |
| 6 | Free Helius account, set `SOLANA_RPC_URL` | 3.1 | done (found set on 2026-12-13; live `getLatestBlockhash` works) |
| 7 | Optional: free Jupiter API key, set `JUPITER_API_KEY` (keyless works: 30 quotes a minute, D-036) | 3.3 | open — optional, not blocking |
| 8 | Fund the test wallet with a small amount and hold one long-tail token | 3.5 | done 2026-12-13 — Solflare and Phantom funded, BONK bought |
| 9 | Firebase project, `google-services.json`, service-account secrets | 4.1 | done 2026-12-13 — project, app and key file by Claude; the owner piped the key into `FCM_CLIENT_EMAIL` / `FCM_PRIVATE_KEY` |
| 10 | Run the command that creates `ADMIN_TOKEN` | 4.3 | done 2026-12-13 (secret listed on the Worker; key file `~/keys/exit-admin-token`, mode 600) |
| 11 | Release keystore password and backup | 6.1 | done 2026-12-14 — key made by the owner (`scripts/create-release-key.sh`); backing up `~/keys/exit-release.jks` + password is the owner's (permanent: every update needs it) |
| 12 | Approve public GitHub repository and README (GitHub login already works) | 6.3 | done 2026-12-15 — public with docs and history |
| 13 | Record and upload the demo video; submit the form | 6.4–6.5 | open — video uploaded 2026-12-15 (6.4 done); submit the form (6.5) |
| 14 | On the Redmi: turn off Developer options → "Verify apps over USB" (Play Protect blocks every USB install of our debug app) — or choose the manual-install route | 0.2 | done 2026-12-13 |
| 16 | On the Redmi: turn **off** Developer options → "Verify apps over USB" again — MIUI switched it back on (Play Protect rejects our install again) | 1.1 | done 2026-12-13 — the owner let Claude run `settings put global verifier_verify_adb_installs 0` |
| 15 | On the Redmi: turn **on** Developer options → "USB debugging (Security settings)" again (it was on in 0.1, off after item 14), so Claude can tap the Fake Wallet | 0.3 | done 2026-12-13 |

## Facts discovered during the build

- (6.4) Remotion 4.0.550's bundled Chrome Headless Shell 158 never loads the root component on this Mac (macOS 27),
  even for an empty composition; the installed Google Chrome renders fine (`video/remotion.config.ts`).
- (6.4) The Galaxy S25 and the S23+ share the 1080 × 2340 panel (19.5:9), so S23+ recordings fill an S25 frame exactly.

- (6.3) `build-icons.mjs` finds the owner's Hugeicons folder at its default path even in a fresh clone on this Mac;
  a true stranger's setup is only reproduced with `HUGEICONS_SVG_DIR` pointing at a missing folder.
- (6.3) npm 11 skips the install scripts of `esbuild`, `workerd` and `fsevents` unless allowed ("install-scripts"
  warning); the owner's install is in the same state and every check, `wrangler dev` and the Android build pass.
- (6.3) The prebuild and debug build work with the placeholder `google-services.example.json` copied in.
- (6.3) The listing, re-read on 2026-12-15, still matches `SUBMISSION.md`; it showed 1 d 0 h 27 m left at about
  06:32 WIB (closes 16 Dec 06:59 WIB) and 242 submissions.

- (6.2) Until 6.2 the build still carried the Expo template's icons (the blue "A") in the launcher, splash,
  notification and the wallet favicon; only the in-app mark was our own.
- (6.2) With the phone unlocked, a fired alarm shows as a heads-up and status-bar card, not the full-screen page;
  tapping the card opens the alarm page. The ring service stopped when "Exit now" was tapped.
- (6.2) Sample wallets are reached only from Welcome, so taking sample-wallet screenshots means signing out of the
  owner's wallet first. The Solflare wallet `DVLt…WVuy` still holds Bonk with its rule armed, which makes it the
  wallet for alarm and Exit-screen shots (Phantom now holds only SOL, which has no alarms by design).
- (6.2) Headless Chrome (`--screenshot`, `--default-background-color=00000000`) renders exact-size transparent
  PNGs; fonts load reliably when embedded as data URLs.

- (6.1) On the S23+ the Fake Wallet's buttons only react to `adb shell input tap`, not to argent taps. The "Open with"
  chooser sometimes keeps the last wallet preselected: tapping that wallet then opens it at once, and a second tap
  meant for "Just once" lands on the wallet's own screen — once on "SIMULATE INTERNAL ERROR" (`-32603 … -1234`),
  which looked like an app bug until the wallet's own log said "Simulating internal error".
- (6.1) Release builds still send `console.warn` to logcat (`ReactNativeJS`): a one-line temporary log in a release
  build, installed over the signed APK with the same key, is how the wallet error above was read. Removed again;
  the shipped APK was rebuilt and is byte-identical to the first signed build.
- (6.1) The server allows one test alarm a minute (`ALARM_TESTS_PER_MINUTE`); a second tap within the minute is
  refused, so a quick retry looks like "the alarm never came".
- (6.1) macOS `strings` skips files it takes for Mach-O, and unzipping an APK on the Mac merges 63 entries whose
  names differ only in case — both hid files from the old APK secrets scan (fixed, D-055).
- (6.1) Every `assembleRelease` of the same source and key gave the same APK bytes (SHA-256 `a4915ced…` before the
  Exit-screen fix).
- (6.1) A Jupiter sale through Exit with Phantom has Jupiter's own fee payer (`Grr9…44mZP`), not the user's
  wallet; the fee shown on the explorer was ◎0.0000102.

- (5.3) Changing the phone's font size restarts Exit (activity recreated); a screen held only in memory is lost.
- (5.3) `cmd connectivity airplane-mode enable|disable` toggles airplane mode over adb (owner approved, ~45 s); adb over
  USB and `adb reverse` keep working. argent's `network-conditions` does not work on a physical phone.
- (5.3) `dumpsys vibrator_manager` shows each vibration with its app, usage (TOUCH, MEDIA, ALARM) and the haptic
  constant — the way to prove haptics without feeling the phone.
- (5.3) An incoming call can take the screen at any moment: a blind swipe may answer it (it happened once at 11:50).
  Gestures now go through a check that Exit is the foreground app (`dumpsys activity activities` →
  `topResumedActivity`) before each `input` command.
- (5.3) The `no-control-regex` lint rule also fires on `\u0000` escapes, so the token-text pattern carries a
  reasoned `eslint-disable-next-line`.

- (5.2) The vitest pool for Workers maps `@solana/*` through their package.json `browser` field, and Kit's browser
  build refuses WebCrypto (`crypto.subtle.digest`, used to derive `.skr` name addresses) unless `isSecureContext` is
  true. `wrangler deploy` bundles the `workerd` build, which has no such check — `test/worker-setup.ts` sets it.
- (5.2) workerd logs a failed DNS lookup as "uncaught exception" even when the code catches it; sign-in now reads
  the chain, so tests answer the placeholder `https://rpc.test/` with a 503 (`test/worker-setup.ts`).
- (5.2) A real Seeker Genesis Token account is **frozen**, 0 decimals, amount 1; a watched Seeker wallet shows its
  SGT as an unpriced holding ("8WHE…UA5E" for `alice.skr`). Of four public Seeker wallets probed, none had picked a
  primary `.skr` name; `alice.skr` (owner `DKL9…Kimr`) is a registered name usable for demos.
- (5.2) Live sign-in with both Seeker checks takes ~210 ms for a new empty wallet (Helius). `wrangler tail --format
  json` wrote nothing to a file; `--format pretty` worked.

- (5.1) `react-native-android-widget` 0.26.1: the config plugin resolves font and preview paths from the working
  directory — run `npx expo prebuild` inside `mobile/`. Fonts load by file name from the APK's `assets/fonts`
  (expo-font already embeds Inter and Zen Dots). Widget files need `'use no memo'` (React Compiler).
- (5.1) A widget cuts text that does not fit; a weighted child with `width: 0` cut text that fitted and
  `adjustsFontSizeToFit` shrank text to its minimum, so `util/widget-fit.ts` sizes text from estimates (D-046).
- (5.1) One UI (S23+) reports widget sizes 188 × 218 dp (2×2) and 401 × 218 dp (4×2), drawn at 0.833. The shell
  cannot send `APPWIDGET_UPDATE` (protected broadcast): to see a redraw with the app closed, `am kill` the
  process and add a widget from the picker, or wait for the 30-minute update.
- (5.1) The debug build's widget task needs Metro; test widgets with the app closed on the release variant.
- (5.1) A cold start from the widget's weakest-holding row opens the token screen alone: Back leaves the app.
- (4.5) Expo SDK 58 links expo-notifications as a prebuilt Maven artifact (`host.exp.exponent:expo.modules.notifications`
  in its `local-maven-repo`), not a Gradle project: `project(':expo-notifications')` is not found. A local module
  compiles against the artifact.
- (4.5) A full-screen intent with a deep link lost the link on a cold start (the activity got the task's old
  intent first; React was not up for `onNewIntent`). Hand the launch over through the module instead.
- (4.5) Samsung One UI (Android 17) has no "override Do Not Disturb" switch on a channel page. The phone's default
  Do Not Disturb policy allows alarms and media and suppresses full-screen intents.
- (4.5) The S23+'s lock screen has no PIN (`dumpsys trust`: deviceLocked=0): `requestDismissKeyguard` succeeds
  at once. Android 17 granted Exit's full-screen permission by default for this sideloaded install.
- (4.5) Check sound on the phone with `dumpsys audio` (AudioPlaybackConfiguration: MediaPlayer for the tone in our
  uid, Google TTS AudioTrack with usage=ALARM content=SPEECH) and `dumpsys activity services com.exitapp.mobile`.
- (4.5) A release-build screenshot of the keyguard bouncer is black and `describe` is empty (secure window).

- (4.4) The expo-notifications background task receives a push's fields as `request.content.dataString` (a JSON
  string), not `data` (D-044). Its headless run takes ~1 s and the React instance is torn down ~2 s later.
- (4.4) The portfolio lists native SOL under `11111111111111111111111111111111`, not the wrapped-SOL mint.
- (4.4) Settings → Developer exists only in debug builds; to check data states on the release-variant phone, install
  the debug APK (`assembleDebug`, `adb install -r --user 0`), start Metro on a free port (8090) with
  `adb reverse`, open `exp+exit://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8090`, then reinstall the
  release APK. Brute-forcing `__r(i)` from argent's debugger crashes on native-only modules — use the menu.
- (4.4) Test setups that change server data (here `wallets.slot_limit`) go through
  `npx wrangler d1 execute exit-db --remote` and are restored in the same session.

- (4.3) Cloudflare started the new `* * * * *` cron about 10 minutes after the deploy (deployed ~14:30 UTC, first run
  14:39:50). Runs land at second ~50 of each minute.
- (4.3) E6 `price_change_percentage` carries `m5`, `m15`, `m30`, `h1`, `h6`, `h24` (checked live on a pool,
  2026-12-13).
- (4.3) BONK's two largest exit pools move by more than 0.1 % most minutes, so change-only writes still write one or
  two rows a minute for a busy token; quiet long-tail pools write far less.
- (4.3) `wrangler tail` prints the Worker's logs with the wallet address in URLs redacted (`REDACTED`).

- (4.2) expo-notifications 58.1 does not show a data-only push while the app is in the foreground (it only fires the
  received listener); the app re-posts it locally (D-042).
- (4.2) `addPushTokenListener` fires every time the app calls `getDevicePushTokenAsync` — a listener that reads the
  token again loops (it did: hundreds of `POST /v1/devices` in a minute, rate-limited to 429).
- (4.2) Android created `exit_alarm_v1` with `mBypassDnd=false` although the app asked for true. In a Samsung DND mode
  ("Relax", no allowed apps) the alarm is posted but `intercepted … !priority`: muted, no heads-up, not on the lock
  screen.
- (4.2) Every push to a closed app starts a headless JS instance (because a notification background task is
  registered). In the **debug** build, "Exit now" afterwards showed a blank screen; the release variant opened the
  Exit screen correctly. Test notification launches on the release variant.
- (4.2) A channel `sound: 'default'` is read as a missing custom file (warning); leave `sound` out for the default.
- (4.2) The owner's S23+ lock screen hides notification cards (`lockscreen_minimizing_notification=1`).
- (4.2) After `am kill` (not force-stop) a push still starts the app's service; useful to simulate "swiped away and
  reclaimed".

- (4.1) Firebase's FCM docs (Dec 2026) recommend `android_v2` (AndroidConfigV2) for user-visible pushes; it is a
  preview needing an EAP `firebase-messaging` 26.1.0-eap01 build. We send classic `android` v1 (D-041).
- (4.1) A new Firebase project has FCM HTTP v1 enabled and the legacy API disabled out of the box.
- (4.1) `scripts/check-secrets.sh` flags PEM header text even in code; `services/fcm.ts` builds the marker from parts.

- (3.5) Solflare blocks Exit's transactions even from a funded wallet with a real Jupiter quote ("Scam site
  detected"); Phantom signs the same kind of transaction. Not retried in Solflare since asset links were added.
- (3.5) Phantom (Dec 2026) has no "Swap" button: swaps are under the purple "+" → "Trade".
- (3.5) CoinGecko's wallet balances showed a sale within about a minute; our own 60-second cache was the delay.
- (3.5) Release APK signing certificate (debug keystore) SHA-256: `FA:C6:17:45:…:03:3B:9C` (full value in
  `api/src/config/constants.ts`); read with `apksigner verify --print-certs`.
- (D-038) The Metro server already running on port 8081 (and another on 8082, from earlier sessions) served a
  stale Worklets Babel plugin: the new dev build stopped with "Mismatch between JavaScript code version and Worklets
  Babel plugin version (0.14.1 vs. 0.13.0)". A fresh `expo start --clear` on another port (8090) worked. Restart
  the old Metro with `--clear` before using it again.
- (D-039) The blur is now `mobile/modules/exit-glass`. A glass bar must sit beside its `GlassTarget`, never inside
  it. Dimezis BlurView (behind expo-blur) always draws a noise layer and blurs a full-screen copy per view — the
  reason D-038's bands looked flat and lighter. Not yet seen on the Redmi 10C or on the Exit screen.
- (D-039) Idea, not done: `expo-blur` could be uninstalled if HeroUI Native's optional use of it is confirmed
  unused; that would shrink the APK a little.
- (D-038, superseded by D-039) expo-blur on Android adds a tint overlay whose opacity follows `intensity` and divides `intensity` by
  `blurReductionFactor` for the radius; there is no masked (progressive) blur. Each BlurView redraws the content
  behind it every frame.
- (3.4) **Solflare blocks Exit's transaction requests** on the S23+: "Scam site detected — We blocked the
  transaction to protect your assets" for `exit-api.alfarieshsalman.workers.dev` (only Close; sign-in worked in 3.2).
  Cause not known yet (domain blocklist, missing asset links, or an unfunded fee payer's failing simulation). Check
  first thing in 3.5 with a real quote, in Solflare and Phantom (D-037).
- (3.4) Solflare's Close on a blocked request, and Back on Android's "Open with" chooser, both reach the app as a
  cancel (`wallet_cancelled`): the app returns to the quote with "Not signed … Nothing was sold".
- (3.4) The S23+ shows the "Open with" chooser (Phantom / Solflare) for every transaction request too. Choosing
  Phantom while the cached authorization is Solflare's would start a new connect request — pick the signed-in wallet.
- (3.4) Expo's dev-client "Tools" bubble sits over the quote card's refresh button at its default spot; drag it
  aside (argent `gesture-swipe` from the bubble) before tapping refresh in a dev build.
- (3.4) A paused React Query quote (offline) resumes by itself when the connection returns, even with
  `refetchOnReconnect: false` — the Exit screen went from "No connection" to "Nothing to sell" without a tap.
- (3.4) Gradle reported the debug APK of 14:28 as up to date (no native change since); only the release variant
  needs a rebuild to carry new JS, because it bundles it.

- (3.3) Jupiter Swap API v2 works keyless from this Mac and from Cloudflare's network; `/order` keyless is 30 a
  minute. `/order` without `taker` gives a quote but `transaction: null`; with a taker that lacks the token it gives
  `transaction: ""` and `errorCode: 1`. Native SOL's `111…1` is "not a valid token mint" (400) — use wrapped SOL.
  `priceImpact` is percentage points (negative = loss); `priceImpactPct` is deprecated. JupiterZ (RFQ) quotes are
  gasless with the market maker as first signer, so the taker is not always signer 0.
- (3.3) `api.mainnet-beta.solana.com` answers 403 to local `workerd`; publicnode refuses indexed calls
  (`getTokenAccountsByOwner`) without a token. For a live local check, point `SOLANA_RPC_URL` at the deployed
  `/v1/rpc` proxy in an `--env-file` outside the repo (`.dev.vars` wins over `--var`); with `--remote` the Worker
  cannot call its own workers.dev URL. Port 8799/8801 dev servers must be stopped by PID (workerd outlives wrangler).
- (3.3) Live exit check pattern: `docs/evidence/phase-3.3-live-check.txt` (throwaway key on the deployed Worker;
  real quotes with a locally minted session for a public sample wallet, local and `--remote`).

- (2.4) wagmi-charts 3.0.1 `LineChart.Path` animates its SVG's width every frame while touched (62 % late frames on
  the Redmi); draw `path`/`area` from `LineChartDimensionsContext` yourself (D-034). A child with
  `position: absolute` as the only content of `<LineChart>` collapses it to zero height and the cursor never fires.
- (2.4) Measure smoothness with `adb -s ee0761e9 shell dumpsys gfxinfo com.exitapp.mobile reset`, a scripted
  argent `gesture-custom` drag (Down, Moves, Up with `interpolate`), then `dumpsys gfxinfo` ("Janky frames").
  Measure on a production-mode bundle (`expo start --no-dev --minify`), never on the dev bundle.
- (2.4) The session guard sends a client-only `setViewMode({ kind: 'owner' })` without a session back to Welcome
  ("You are signed out") — owner-mode UI checks need a real Fake Wallet sign-in.
- (2.4) Settings → Developer forced states can be set from argent's debugger too:
  `__r(<id of src/lib/dev-data-state.ts>).$devDataState.set('loading'|'error'|'empty'|'offline'|'ready')`.

- (2.3) Live pump-fun curves price at `(SOL + 30) / (tokens + 279.9 M)` (D-033); CoinGecko lists curves of other
  tokens quoted in yours (e.g. "TENT / Rent"), which are not exits.
- (2.3) Concentrated pools' (Meteora DLMM, Orca, Raydium CLMM) real balances do not match their price — never
  feed them to a constant-product formula as they are (D-033).
- (2.3) New DEX id seen: `meteora-dlmm-pro` ("Meteora DLMM Pro"); unknown ids are modelled as concentrated.
- (2.3) Live check of the token endpoint: `docs/evidence/phase-2.3-live-check.txt` (compact curl printer; the
  GeckoTerminal pool pages read fine in the built-in browser with `get_page_text` / `innerText`).

- (2.5) E7 top-holder lists of thin-pool tokens are full of bots and fee wallets holding 100+ tokens; wallets that
  appear in only one or two lists are the ordinary-sized ones. Picks were checked through our own portfolio route.
- (2.5) Some spam token symbols carry right-to-left override characters (U+202E, e.g. a symbol that renders as
  "SHADE" reversed), and E1 can send HTML entities in symbols (`M&amp;M`). Both reach the app unchanged today.
- (2.5) `c.executionCtx.waitUntil` in a route works for the warm-up; in vitest (`exports.default.fetch`) the
  background work finishes after the response, so the test waits for it with `vi.waitFor`.
- (2.5) A release build after JS-only changes takes about 1 minute (Gradle caches the native part).

- (3.2) wallet-ui 4.4.2 `signIn()` returns the sign-in signature and message as the UTF-8 of their base64 text
  (88-byte "signature"). No longer on our path: sign-in goes through `connectAnd` (D-035).
- (3.2) Phantom (Galaxy S23+): a sign-in sent with the cached auth token is treated as a silent re-authorization and
  returns no `sign_in_result`; it sends `signed_message` as base64 **without** `=` padding. Both handled in the app
  (D-035). Phantom also shows a red "This app's identity could not be verified" warning on Connect (no asset links).
- (3.2) Galaxy S23+: serial `RRCW3043Z7L` (SM-S916B, Android 17, arm64-v8a). It has a second Android user (150,
  Secure Folder): `adb install` needs `--user 0`, and `pm list packages` prints a permission error for user 150.
  Android shows an "Open with" chooser (Phantom / Solflare) on every wallet request; the wallet sometimes opens
  directly instead, so never tap wallet screens blind.
- (3.2) wallet-ui 4.4.2 `disconnect()` only clears the cached authorization on the phone; it does not open the wallet.
  After it, the next Connect shows the wallet's Authorize screen again, and the Fake Wallet hands out a **new**
  account (the address changes).
- (3.2) With a cached authorization, `signIn` goes straight to the Fake Wallet's "Sign message(s)" screen (no second
  Authorize screen); declining it rejects with `-3/sign request declined`.
- (3.2) `expo run:android` does not re-run prebuild when `android/` exists: after adding a config plugin or a native
  package, run `npx expo prebuild -p android --no-install` first, or the change is silently missing.
- (3.2) Release variant: `cd mobile/android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a`
  (≈ 3.5 min, R8 on, debug-signed, 50 MB at `android/app/build/outputs/apk/release/app-release.apk`); install with
  `adb -s ee0761e9 install -r`. Release JS cannot be reached from argent's debugger — test it by the screen.
- (3.2) argent's debugger reaches app modules as before; `Linking` is found by `verboseName` ending in
  `Libraries/Linking/Linking.js` (there is no `require` in the evaluate scope). Never return the session object
  itself from an evaluate — it holds the token.

- (3.1) The Fake Wallet's SIWS text comes from `@solana/wallet-standard-util` `createSignInMessageText`; the
  server parses with the same grammar (`api/src/domain/siws.ts`). End-to-end check against the deployed Worker
  with a throwaway key: `node <scratch>/live-check.mjs` pattern in `docs/evidence/phase-3.1-live-check.txt`
  (its wallet row was deleted from remote D1 afterwards).
- (3.1) The vitest plugin warns "Missing required secrets" for every name in `secrets.required` that is absent
  from `api/.dev.vars`, even when the test config binds it; the placeholder line in `.dev.vars` silences it.
- (3.1) A wrangler `rules` entry (`Data`, `**/*.png`) lets the Worker import a PNG as an `ArrayBuffer`;
  `wrangler types` then declares `*.png`, and the vitest plugin honours the rule.

- (1.3) expo-router 58 `Stack.Protected` needs `redirectTo`; without it a failed guard lands on the first route
  by file name (here `dev/cluster`), not on the other group (D-027).
- (1.3) Reanimated CSS-style animations reject the string `'cubic-bezier(…)'` ("Invalid predefined timing
  function"); use the `cubicBezier()` helper from `react-native-reanimated`.
- (1.3) A shared element takes on the opacity of the ancestors of where it lands: never put an entering fade on
  a container that holds a `sharedTransitionTag`.
- (1.3) react-native-screens 4.30 on Android ignores `animationDuration`; `fade` is a fixed 150 ms cross-fade.
- (1.3) Redmi 10C is Android 13 (SDK 33), 720 × 1650, 60 Hz: `expo-blur` blurs for real there. Each blur costs
  about 4–6 ms a frame while scrolling (numbers in D-027) — one blur per screen.
- (1.3) Row → token on the Redmi debug build is nearly a cut; token → back is smooth. Re-check on a release
  build and on the S23+ (D-027, open item).
- (1.3) HeroUI Native 1.1.2 `Slider` reports through `onChange`, not `onValueChange`.
- (1.3) `adb shell input tap` starts 0.5–1 s late; time transitions from logs or from the ripple frame in a
  recording, not from when the command was sent.
- (1.3) To test with a production-mode JS bundle on the debug build: `npx expo start --dev-client --no-dev
  --minify` on a free port, `adb reverse`, then open
  `exit://expo-development-client/?url=http%3A%2F%2Flocalhost%3A<port>`.

- (2.2) argent's `paste` is not supported on a physical Android phone. To put text on the Redmi's clipboard: type
  it into a field, `adb -s ee0761e9 shell input keycombination KEYCODE_CTRL_LEFT KEYCODE_A`, then
  `input keyevent 278` (COPY). `adb shell input text <address>` types an address in one go.
- (2.2) A Metro already on 8081 (from another session) caught the app after `expo run:android --no-bundler` and the
  bundle download hung at 53 %. Force-stop the app and open it on your own Metro port instead.
- (2.2) Reach app modules from argent's debugger: `__r.getModules()` → find `verboseName` ending in
  `src/lib/view-mode.ts` (or `query-client.ts`) → `__r(id).setViewMode(…)` / `.queryClient`. Handy to switch the
  watched wallet or read `dataUpdatedAt` to prove a refetch.
- (2.2) Exit value age on screen is the **server's** `updatedAt`: a pull to refresh within 60 s returns
  `source: "cache"` with the same time, so "Updated N min ago" does not reset — that is correct, not a bug.
- (2.1) E1 (wallet balances) has **no icon field**; icons come from E3 into `token_meta` (D-028). E1 names native
  SOL `11111111111111111111111111111111` (type `native`) and can send `symbol`/`name` null for spam mints.
- (2.1) E1 pages hold at most 100 rows; one test wallet held 4,142 tokens. Many of its smallest rows are
  $1.6 airdrops into ~$1,300 pools: they grade *liquid* correctly (tiny position, small gap).
- (2.1) `vi.spyOn(globalThis, 'fetch')` in a test file also replaces `fetch` for the Worker called through
  `exports.default.fetch` (same isolate) — that is how route tests fake CoinGecko. The in-isolate cache outlives
  a test, so each route test uses its own wallet address.
- (2.1) Public wallets used to check the endpoint (top holders of thin tokens, found via E11 + E7; label
  neutrally, never describe the owners): `87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ` (100 holdings, all
  grades) and `93fJBbpiErvKNY9yipK4XkGAnE2TkR9VRezNg48KD3Jz` (3 holdings: tight, dust, unpriced).
- (2.1) Check today's CoinGecko credit count: `npx wrangler d1 execute exit-db --remote --command "SELECT * FROM usage_daily"`.

Record here anything a later session must know and that is not obvious from the code
(a wallet quirk, a device setting, a library workaround). One line each, with the phase number.

- (planning) The Redmi 10C runs MIUI 14 / Android 13: full-screen-intent permission prompts (Android 14+) cannot
  be tested on it; MIUI battery and autostart settings affect push delivery.
- (planning) No Solana wallet app is installed on the Redmi 10C yet (still true on 2026-12-13) — use this state
  in 0.3 to record the "no wallet" error before installing the Fake Wallet.
- (review) `npx solana-mobile@latest device install fakewallet` puts the organisers' test wallet on a connected
  phone; `npx solana-mobile@latest playground` tests wallet actions without our code.
- (review) Workers Paid (D-018): 30 s CPU, 10,000 subrequests and 1,000 D1 queries per invocation;
  `db.batch()` counts as one query. (Free would be 10 ms, 50 and 50.)
- (review) `gh` and `wrangler` are already logged in on this Mac. The CoinGecko account behind the `coingecko`
  MCP has 500,000 credits/month at 500 requests/min.
- (review) Renaming the folder starts a fresh Claude project memory; everything a session needs is in `docs/`.
- (0.1) `solana-mobile` CLI 0.7.0 doctor: all checks pass for the physical-device workflow; it warns about the
  missing emulator — expected and intended (physical phones only).
- (0.1) Free disk space moves fast on this Mac: another Claude session builds an iOS app ("Tabuh") in the iOS
  Simulator and took ~3 GB within minutes. Re-check `df -h /` before every Android build; never delete that
  project's simulator or build folders. Gradle (`~/.gradle/caches`, 10 GB) and npm caches were kept on purpose —
  they speed up our builds.
- (0.2) USB installs on the Redmi pass two gates. (1) MIUI's "Install via USB" (`persist.security.adbinstall`=1, on)
  shows a confirm window (`AdbInstallActivity`) that someone must tap within ~10 s. (2) Google Play Protect
  verifies USB installs and rejects our debug APK with `INSTALL_FAILED_VERIFICATION_FAILURE: Install not allowed`;
  its "install anyway" dialog is suppressed because the installer is `com.android.shell` in the background
  (logcat `Finsky VerifyApps ... Dialog suppressed`). Retried three times; it does not go away by itself.
- (0.2) The template calls the public `https://api.mainnet-beta.solana.com` from the app
  (`features/wallet/data-access/mainnet-rpc.ts`, for `.skr` and SGT). No key in it; hard rule 2 means it moves
  behind our backend in the phase that touches Seeker features (5.2) at the latest.
- (0.2) After the owner turned off "Verify apps over USB", `adb install` succeeded at once (no MIUI window).
- (0.2) Taps from the Mac need MIUI's "USB debugging (Security settings)" (`persist.security.adbinput`=1). It read
  1 in 0.1 and 0 after item 14; with 0, `input tap` and argent taps fail (`INJECT_EVENTS` SecurityException).
  MIUI switches it back off by itself unless the phone is signed in to a Mi account with a SIM and mobile data;
  the owner re-enabled it that way (reads 1 again). Quick test: `adb -s ee0761e9 shell input keyevent 0` (no output = allowed).
- (0.2) Open the dev build on Metro with
  `adb -s ee0761e9 reverse tcp:8081 tcp:8081` then
  `adb -s ee0761e9 shell am start -a android.intent.action.VIEW -d "exit://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081" com.exitapp.mobile`.
- (0.2) First debug build: 4 min 30 s, arm64 only, Gradle 9.4.1; APK 108 MB.
- (0.4) `wrangler secret put` needs the Worker to exist, and `secrets.required` blocks deploys while a secret is
  missing: deploy without the gate first, set the secrets, then restore the gate (D-022).
- (0.4) Set `WRANGLER_HIDE_BANNER=true` to drop Wrangler's "use cf" banner from command output.
- (0.4) npm 11 on this Mac blocks package install scripts (workerd, esbuild) by default; Wrangler, `wrangler dev`
  and the vitest plugin work without them.
- (0.3) Fake Wallet: wait ~1.5 s after its prompt appears before tapping Authorize/Decline — a tap made before
  the request arrives is lost. Decline on connect is asked twice (wallet-ui retries `authorize` on code -1).
- (0.3) Fake Wallet account 0 is `FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo` (0 SOL on devnet).
- (0.3) The template's "Sign Transaction" card checks the fee against the balance first, so it fails with 0 SOL
  before the wallet opens; sign-only was proved with `npx solana-mobile@latest playground` instead (no funds needed).
- (0.3) Read wallet capabilities from the running dev app with the debugger: `__r.getModules()` → module
  `…/mobile-wallet-adapter-protocol/lib/esm/index.native.js` → `transact(w => w.getCapabilities())`.
- (0.5) `CI=1` (or `CI=1 npx expo run:android`) starts Metro **without file watching**: a file created after
  Metro started is "Unable to resolve" and the app crashes on open. Start Metro with `npm run dev` (no CI) for work.
- (0.5) Expo Router 58: a tab with `href: null` is hidden **and redirects away**; hide only the button (D-023).
- (0.5) Airplane mode from the Mac (owner allowed it for the test): `adb -s ee0761e9 shell cmd connectivity
  airplane-mode enable|disable`. USB, `adb reverse` and Metro keep working in airplane mode.
- (0.5) Diagnostics opens with `adb -s ee0761e9 shell am start -a android.intent.action.VIEW -d exit://dev/diagnostics com.exitapp.mobile`
  (or Settings → Diagnostics). A deep link sent during a JS reload lands on the Wallet tab; send it again.
- (0.5) The template's Wallet balance now waits ("Loading...") while offline instead of failing: React Query
  pauses queries when `onlineManager` says offline. It resumes by itself when the phone is back online.
- (1.1) MIUI switches "Verify apps over USB" back on by itself (seen on 2026-12-13, after item 14): `adb install`
  fails again with `INSTALL_FAILED_VERIFICATION_FAILURE`. The global settings `verifier_verify_adb_installs` and
  `package_verifier_enable` read `null`, so they do not show the switch's state. With the owner's yes,
  `adb -s ee0761e9 shell settings put global verifier_verify_adb_installs 0` turned it off and the install worked.
- (1.1) Uniwind generates utility classes when Metro transforms `global.css`, and Metro caches that result by the
  file's **content**. A class used for the first time after Metro started (here `bg-info`, `bg-warning`, `w-14`)
  may have no style: the view renders without it and no error appears. `touch` does not help (same content).
  Fix: restart Metro with a clean cache (`npm run dev` already passes `--clear`). Checked on a second Metro on
  port 8082: the classes appeared at once. APK builds are not affected.
- (1.1) `expo run:android` does **not** re-run prebuild when `mobile/android` exists: after changing a config
  plugin in `app.json` (fonts here), run `npx expo prebuild -p android --no-install` first, or the change is
  missing from the APK.
- (1.2) `adb shell input swipe` does nothing on the Redmi now (no error), while argent's `gesture-swipe` and taps
  work. Scroll with argent; `adb exec-out screencap` still works for full-resolution screenshots.
- (1.2) A Metro left on port 8081 by an earlier session was started without `--clear`, so new Uniwind classes may
  be missing there (see the 1.1 fact). 1.2 was checked on a clean Metro on port 8082:
  `npx expo start --dev-client --clear --port 8082`, `adb -s ee0761e9 reverse tcp:8082 tcp:8082`, then open
  `exit://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8082`. Reload JS with argent's
  `debugger-reload-metro` (port 8082). Start a fresh `npm run dev` for 1.3.
- (1.2) The gallery opens with `adb -s ee0761e9 shell am start -a android.intent.action.VIEW -d exit://dev/gallery com.exitapp.mobile`
  (or Settings → Gallery in dev builds).
- (1.2) HeroUI `Avatar.Fallback` fades in; after a JS reload the fade sometimes stayed invisible. `TokenIcon`
  turns that animation off (D-025).
- (1.2) `react-native-fast-squircle` 1.1.7 builds on RN 0.88 but draws a plain rounded square (measured on the
  Redmi); squircles are drawn with `react-native-svg` instead (D-026).
- (1.2) Android puts a text's extra line height and font padding above the glyphs: a 16/24 text sits ~3 dp low
  next to a 12/16 chip label. `tightLineBox` in `src/components/number-style.ts` fixes it (D-026).
- (1.2) `react-native-svg`'s `Image` does not always fire `onLoad` on Android (local asset over Metro).
- (1.2) Icons come from the owner's Hugeicons Pro folder via `npm run icons`; the generated
  `icon-data.generated.ts` is git-ignored and `check-secrets.sh` fails if it is ever tracked (D-026).
- (0.1) Redmi 10C confirmed over USB: `adb -s ee0761e9` state `device`, Android 13, ABI `arm64-v8a`.

## Known limits (found in the review of 2026-12-14, not fixed — D-050)

Candidates for the README's "known limits" (6.3). None loses money or leaks a key; each is rare or small.

Backend
- Two poller runs can overlap when CoinGecko answers slowly (a run can take more than a minute): one fall could
  then ring twice. A conditional claim on `last_fired_at` would close it.
- An `exit_gap` rule fires only on the upward crossing: if storing the firing fails after the samples were written,
  that alarm is lost; and a threshold already exceeded when the rule is armed never fires. The poller's gap (top 2
  pools, token side) can also differ from the list's gap (all pools).
- A push that failed to send is not sent again (the alarm is in History). Firings and deliveries run one wallet
  after another: fine at this scale, not at hundreds of wallets firing in the same minute.
- `pool_state` has one row per pool: two armed tokens that are both exit assets and share a pool (two liquid-staked
  SOL tokens) would overwrite each other's samples.
- The RPC proxy does not cap the size of the provider's answer. The quote route checks that Jupiter's order names
  the session wallet, not that its amount and mints equal the request (our own HTTPS call).
- A grade is taken from the unrounded gap: 0.996 % shows "1.0 %" next to Liquid.
- An emptied pool whose price CoinGecko stops reporting stays "unknown" for `liquidity_drop`; E5 reads the first
  20 pools only; a holding below the wallet's 100 largest has no position on token detail.
- UNVERIFIED: whether Workers traces (`wrangler.jsonc`) store the full RPC URL, which carries the provider key in
  its query string. They stay inside the owner's Cloudflare account either way.

App
- Signing out offline cannot tell the server, so the phone stays registered for that wallet's alarms (an alarm that
  still arrives now stops itself instead of showing Welcome over the lock screen). The privacy page says signing
  out stops alarms reaching this phone.
- Leaving the Exit screen while "Sending the sale" loses the result screen (the balances now refresh by themselves).
- The cached lists of a signed-out wallet stay in the query cache for a day (every key carries the wallet address).
- `src/lib/fixtures/portfolio.ts` still holds the sample portfolio of Phase 1.3; only its own test uses it.
- The portfolio does not refresh by itself while the app stays open on it (it says how old it is; pull to refresh).

Alarm on the phone
- The speech turn has no watchdog (a text-to-speech engine that dies mid-sentence leaves vibration only until the
  3-minute limit). After that limit the alarm's notification stays marked ongoing. On Android 13 and below the
  alarm notification cannot be swiped away (the buttons stop it). The delivery check does not read the alarm volume.
- Not run yet, needs the phone in a state Claude may not set: "Exit now" on the lock-screen alarm with a PIN or
  fingerprint lock (the S23+ has none); "Exit now" from the notification with the app's process killed, on the
  signed APK; Phase 4.5 on the Redmi 10C (MIUI's own lock-screen and pop-up permissions); an alarm arriving with
  Exit's notifications switched off (the new rule: it stays silent).

For 6.1 (from the review) — done in D-055: `findProperty`, only the `signingConfig` line replaced, loud failure;
uninstalled first with the owner's yes; `ANDROID_CERT_FINGERPRINTS` changed and deployed. `mobile/README.md` and `mobile/package.json`
(`displayName`, `description`) were replaced in 6.3 (D-057).

## Ideas parked for later (not in any phase)

- 5.1 leftovers to check when possible: the widgets on the Redmi 10C / another launcher, a real resize on the
  home screen, the 30-minute system update and the redraw from an alarm push (same redraw code as the checked
  paths).
- Widget ideas: fetch fresh values from the widget's own background update (now it only redraws the last known
  values); an "Add widget" button in Settings (`requestPinAppWidget`); a portfolio under the token screen when
  the app is started from the widget's weakest-holding row.
- The widget picker shows the template's launcher icon next to "Exit" — replaced with the brand icon in 6.2.
- 4.5 leftovers to check when possible: the alarm on the Redmi 10C (Android 13, MIUI Autostart) and, if the owner
  ever sets a PIN, that "Exit now" over the lock screen shows Android's unlock prompt.
- On a cold start by the full-screen alarm the portfolio shows for a moment before the alarm screen; a blank
  launch screen while an alarm is pending would hide it (looked at in 5.3, left: it touches the alarm's native
  launch path, verified in 4.5, for a cosmetic gain).
- The portfolio list (Level 0) and the detail (Level 1) still show different grades for some tokens (TAIL: tight vs
  no exit). 2.4 explains it on the detail (estimate line, D-034); the list itself could say "estimate" more
  clearly (looked at in 5.3, left: a copy change to the grade model is a product decision for the owner).
- Negative cache for unknown mints (404s cost no credit but use the per-minute limit) if the poller or abuse makes
  it matter.

- Portfolio header: the liquid card reads "You would leave 0.0 % behind"; consider a calmer line for a
  zero gap (still open after 2.2 — not seen with live wallets, which all had a gap).
- Sample wallet C's no-exit tokens are worth $1–2; if they fall under $1 they hide as dust. Re-run the check in
  `docs/evidence/phase-2.5-sample-check.txt` before recording the demo (6.4) and swap a wallet if needed (D-032).
- The sample picker's offline state was seen on the phone in 5.3 (cached list with its age); its loading, error and
  empty states were not (they need a phone that never loaded the list, or a server without samples).
- Rules of wallets that never come back keep their watched-pool slots; expire rules of wallets unseen for 30 days.
- The alarm screen still reads the alarm from MMKV (the last 20 that reached the phone); it could fall back to
  `GET /v1/alarms/history` for an event that is not there (another phone, cleared storage).
- The poller does not know when a token migrates to a new pool between hourly list refreshes; a drained old pool
  then reads as a drop until the list refreshes. Acceptable for v1 (it is a real exit-liquidity loss for sellers).
- Optional, for the owner: set a Workers spending limit in the Cloudflare dashboard (D-018).
- 6.1: the release key's SHA-256 replaced the debug key's in `ANDROID_CERT_FINGERPRINTS` (D-055; deployed `afcac614`);
  asset links were served since 3.5 with the debug key's (D-040). Before that they were missing. Today the Fake Wallet shows "Verification failed" and Phantom a red
  "This app's identity could not be verified. It may be impersonating another app." on Connect (D-031, D-035).
- Report upstream once the repository is public: wallet-ui 4.4.2 `convertSignInResult` base64-as-text bug, and
  `signIn()` always sending the cached auth token, which Phantom treats as a silent re-authorization (D-031, D-035).

## Session log

### 2026-12-15 — Phase 6.5 started in parallel with 6.4: checks without a phone, form text

- Listing re-read: nothing changed; deadline 23:59:59 UTC confirmed in the page's own data. The form has 8 fields
  (answers in `SUBMISSION_TEXT.md`) and is marked for human submitters only. Indonesia is not an excluded country.
- Published APK downloaded from the release: same SHA-256 as the tested file, `CN=Exit`, no secrets. Repository
  history (73 commits) clean. Backend healthy. `npm run check` green: api 375 tests, mobile 321.
- README corrected (pushed 2026-12-15 with the video link, on the owner's yes): the sample wallets no longer show every grade (today Liquid, Thin, Tight, No exit;
  Sample wallet B moved from Trapped to Tight, 17 %), and Solflare's block of the sale was missing from Known limits.
- Attribution wording checked and kept: the organisers' Long Tail Builder Kit asks for "Data by Coingecko API". The
  general attribution guide lists other phrases, so Claude first proposed "Powered by Coingecko API"; withdrawn, no
  code changed.
- Phone connected in the afternoon: the test script ran on the published APK. Every step passed except sign-in, which
  fails when the wallet is open for more than ~5 s (Android 15+ cuts the network of a covered app). Fixed in 1.0.1
  (D-059), 19 of 19 sign-ins; test alarm on the locked phone ✅; real sale with Phantom ✅ (`2ycEUZvn…XLKyFpm`). 324 mobile tests. Results in `SUBMISSION.md`.
- The wallets on the S23+ still show the old blue icon for Exit: cached for a day, the server sends the owner's mark.

### 2026-12-15 — Phase 6.4: recordings cut in, final render (D-058)

- Recorded six takes on the S23+ (`RRCW3043Z7L`): connect + sign in with Solflare, Sample wallet B, VJRA token,
  simulated Bonk alarm over the lock screen, a real exit, Settings → Seeker. The owner approved in the wallets.
- Solflare blocked the sale again ("Scam site detected", nothing moved); with the owner's choice the sale was made
  with Phantom: 25 % of SOL → 0.6668 USDC, finalized on mainnet (`pTo3KasN…Czsf8R`, evidence screenshot kept).
- Chapter files cut from the raw takes for length (table in `video/README.md`); zooms and text re-timed to the
  footage and checked on rendered stills; the widget card steps aside during the Seeker zoom; the hook caption
  dates its numbers. Final render `video/out/exit-demo.mp4`.
- Then, at the owner's request: one Suno track downloaded (one download credit, approved) and laid under the voice,
  ducked during narration; the blinking traced to frames captured before
  Chrome had painted every layer and fixed with paint flags in `video/scripts/chrome.sh` (D-058).
- Uploaded through the owner's Chrome (the owner dropped the file in; title, description and "not made for kids"
  filled in by Claude) as Unlisted: https://youtu.be/48ZTtkyfpqI. YouTube's copyright check found no issue; the page plays for a
  visitor who is not signed in. README link added — every 6.4 check passes, 6.4 ✅.

### 2026-12-15 — Phase 6.4 started: demo video in Remotion (D-058)

- The owner asked for Remotion, an impressive design and a code-drawn current Samsung (S25). Because the listing
  rejects mock-ups and wants the wallet flow on a real device, the owner chose: code around the phone, real
  recordings on its screen (D-058).
- Built `video/`: the hook (rolling paper → exit numbers, meter, gap, the mark), six chapters with timed text, a
  Galaxy S25 drawn in code that floats in 3D, a room that warms red in the alarm chapter, CoinGecko attribution on
  data chapters, the outro with the repository; 2 min 53 s at 1920 × 1080, 30 fps. `npm run check` passes.
- Without recordings each chapter shows real phone stills and says so under the phone. Preview rendered to
  `video/out/exit-demo-preview.mp4` (not committed).
- Not done: the recordings (the S23+ was not connected; the owner will connect it later), the final render, the
  upload and the README link — so 6.4 stays 🟨.
- Narration added at the owner's request: 8 English clips from HeyGen Voice ("Wade", owner chose it and approved the
  script), each line of chapter text timed to the voice; chapters shortened, video now **2 min 35 s**. Preview
  re-rendered with the audio track (speech at 0:00.7–0:10.8, 0:15–0:28, … checked with silence detection).

### 2026-12-15 — Phase 6.3 done: README and public repository (D-057)

- README rewritten for the submission: download link + SHA-256, 4 phone screenshots (alarm labelled simulated), a
  two-minute judge path, what it does, "How the CoinGecko API is used" (only the endpoints the code calls),
  "How Solana Mobile is used" (with the untested positive Genesis check stated), architecture sketch, setup from a
  fresh clone (deployed backend in `.env.example`, placeholder Firebase file and icons, own backend, own release
  key), known limits (shortened D-050 list), attribution. Every UI label and claim checked against the code.
- `LICENSE` Apache 2.0 at the root; `mobile/README.md` now points to the root README; `mobile/package.json`
  describes Exit. `scripts/check-secrets.sh --history` added and proven on a scratch clone.
- Fresh clone in the scratchpad, licensed icons hidden: api check (375 tests) + local health, mobile check
  (321 tests) + prebuild + arm64 debug APK built. Not installed on a phone (S23+ holds the release-signed APK,
  PIN-locked; the Redmi was not connected).
- Owner approved going public with docs and history (their name and email are in the commits): repo
  `alfariesh/exit-seeker` created public and pushed; Release v1.0.0 with `release/exit-1.0.0.apk`; the README link
  downloads a byte-identical file (`12cc8988…0311`). A clone of the public repo has no env, secret or key file and
  its history scan is clean. Evidence: `docs/evidence/phase-6.3-checks.txt`.
- Owner asked whether `.env` or secrets went public: checked on the public clone — none.

### 2026-12-14 — Phase 6.2 done: brand assets and screenshots (D-056)

- New mark from the owner (their SVG, recoloured to the accent lime on the midnight room at their request):
  `mobile/assets/brand/exit-mark.svg` → `scripts/build-brand.mjs` renders the launcher, adaptive (+ themed), splash,
  96 px notification icon, favicons and `docs/brand/icon-512.png`. In code: `EXIT_MARK_PATH` (`src/lib/exit-mark.ts`,
  tested against the SVG) for `ShellUiExitMark` and the widget; widget picker previews repainted with the new mark;
  the alarm service's placeholder notification now uses `notification_icon` instead of the colour launcher icon;
  template `assets/expo.icon` deleted. Backend favicon deployed (`f0dedf1e`, served bytes match the file).
- Seen on the S23+ release build: launcher icon, splash, Welcome mark, widget picker, the widget on the home
  screen, status-bar icon and notification card (`docs/evidence/phase-6.2-*`, cropped so no personal
  notifications or widgets show).
- Screenshots from the S23+: Sample wallet B (portfolio, VJRA token, widget), then Solflare (owner signed in) for
  the Alarms tab, a **simulated** Bonk liquidity alarm (labelled "Simulated") and the Exit screen with a live
  Jupiter quote — not confirmed, nothing sold. Captioned 1080 × 1920 Play-style versions in
  `docs/screenshots/store/`, banner 1200 × 600 and feature graphic 1024 × 500 in `docs/brand/`.
- Release APK rebuilt and copied to `release/exit-1.0.0.apk` (`12cc8988…0311`): `CN=Exit`, release check ✓,
  secrets scan ✓. 321 mobile tests (`npm run check` green), api check green.
- Phone state changed this session: Exit signed out of Phantom, signed in with Solflare (owner approved in the
  wallet), then signed out again for the sample-wallet shots: Exit now shows Sample wallet B, **not signed in**.
  A wide Exit widget added on home page 4.
- Screenshots 01–05 retaken after the owner cleared their notifications, so the status bars show no other apps'
  icons (only Exit's own on the alarm shot).

### 2026-12-14 — Phase 6.1 finished: real wallet and real sale, "Nothing to swap" fixed (D-055)

- Step 3 with a real wallet: signed out of the Fake Wallet, Connect → Phantom. Its connect sheet showed **no** red
  identity warning any more (`phase-6.1-phantom-connect-verified.png`); the owner approved connect and the sign-in
  message → Portfolio with SOL and USDC (`phase-6.1-signed-in-phantom.png`).
- Step 6: USDC → "Exit position" showed "Nothing to swap" with only Back — the output could not be switched (bug,
  fixed in D-055: the note stays in the form, `phase-6.1-exit-same-asset-in-form.png`). Rebuilt (same key,
  installed over, sign-in kept). SOL output → exact quote. The owner's first confirm ended in "The sale did not go
  through — the network refused the sale", nothing sold; the cause was **not captured** (the log stream was not
  running yet; the server logged no `exit_execute_failed` line on the retry). The owner's second try sold 1.14 USDC
  for ~0.0197 SOL: "Sold" screen, "View on explorer" opened Solana Explorer — Success, Finalized, signature
  `4g4ZYjUr…Rqkfm5` (`phase-6.1-real-exit-success.png`, `phase-6.1-real-exit-explorer.png`).
- Final APK: SHA-256 `bd6b4100…6e0e`, re-checked: `CN=Exit`, release check ✓, secrets scan ✓
  (`phase-6.1-release-check.txt`). Steps 2, 4 and 5 ran on the first signed build; the only difference is the Exit
  screen. Google's asset-links checker still returned its cached answer (no `"linked"`) an hour-long cache after
  the deploy; Phantom's own check passed.
- Checks: `npm run check` green in `mobile/` (320 tests); `scripts/check-secrets.sh` clean.

### 2026-12-14 — Phase 6.1 (Signed release APK): signed, checked, mostly tested; real-wallet steps open (D-055)

- Key: the owner ran `scripts/create-release-key.sh` in the Terminal panel and typed the password there (Claude saw
  only that `~/keys/exit-release.jks` and the four `EXIT_RELEASE_*` property names exist).
- Build: `mobile/plugins/with-release-signing.js` (signing + MWA keep rules, 4 unit tests), version 1.0.0 (1),
  `assembleRelease` arm64-v8a, 52.6 MB. `apksigner`: v2, `CN=Exit, O=Exit`, SHA-256 `999dd9da…49d128b`.
  `npx solana-mobile@latest release check --apk`: all ✓, "Ready to build a dApp Store release".
  `scripts/check-secrets.sh <apk>`: clean (after the scan fix and the Firebase-client-key allowance, D-055).
  Evidence: `docs/evidence/phase-6.1-release-check.txt`. Tested file kept at `release/exit-1.0.0.apk` (git-ignored)
  for the GitHub Release in 6.3.
- Backend: `ANDROID_CERT_FINGERPRINTS` now holds only the release fingerprint; test updated; `npm run check` green
  (375 tests). Deployed with the owner's yes: version `afcac614` (2026-12-14 22:24 WIB); the live
  `/.well-known/assetlinks.json` names only the release fingerprint. Google's Digital Asset Links checker answered
  without `"linked": true` right after (it caches statements for up to an hour, `maxAge 3600s`) — re-check, and
  check what the Fake Wallet / Phantom show, during the real-wallet step.
- On the Galaxy S23+ (release APK, no Metro):
  1. ✅ opens without a dev server (intro screen) — `phase-6.1-first-launch.png`.
  2. ✅ with Phantom and Solflare disabled: "No wallet app found" + "Explore a sample wallet" — `phase-6.1-no-wallet.png`.
  3. ✅ Fake Wallet: decline on connect → "The wallet declined the connection" toast, no crash
     (`phase-6.1-connect-declined.png`); decline on sign-in → stays on Sign in, no crash; connect + sign in → owner
     mode, empty portfolio (`phase-6.1-signed-in-fakewallet.png`; server log: nonce → verify → portfolio).
     ⬜ the same with a real wallet (owner approves) — open.
  4. ✅ Sample wallet A → Bitcat detail with chart, pools, "Data by Coingecko API" — `phase-6.1-sample-token.png`.
  5. ✅ Send test alarm → locked with the power key → Exit's alarm over the keyguard in ~1 s, tone on the alarm
     stream, then the spoken text (Google TTS, alarm usage) — `phase-6.1-alarm-lock-screen.png`,
     `phase-6.1-alarm-check.txt`.
  6. ⬜ a small real exit with the explorer link — open (the owner sells and approves in the wallet).
- Seen, not changed (outside this phase): Bitcat in Sample wallet A reads "Tight" on the list and "$0.00 · No exit"
  on the detail ("No pool can buy this token right now") while its pool list says the pools "could pay out" ~$172 —
  the known list/detail difference (D-034) plus wording that reads as a contradiction; for the owner to judge.
- Checks: `npm run check` green in `mobile/` (319 tests) and `api/` (375 tests); `scripts/check-secrets.sh` clean.


### 2026-12-14 — Rolling exit value, bold paper total, delivery card at the bottom (owner's request, not a phase; D-054)

- `RollingMoney` (own component, built after looking at the reacticx Number Flow example): the exit value on the
  portfolio header and the token screen's hero rolls its digits into place when it shows and when it changes. One
  Text and one transform per column; `lib/rolling-cells.ts` with 3 unit tests. The header keeps shrinking to fit
  its width (a transform now, instead of `adjustsFontSizeToFit`).
- Portfolio header: the paper value is set like its label (Inter, body-sm, muted) in bold.
- Alarms tab: the delivery card (Send test alarm, delivery check) moved below Armed / History.
- Seen on the S23+ (release variant, installed over the old one 21:34 WIB, data kept): the header rolls to $2.77
  after launch; Alarms shows the delivery card under the slots line. Evidence: `docs/evidence/d054-*.png`.
- **Not ideal / not verified:** on the token screen most of the roll happens while the amount flies in from the
  row (shared move, 420 ms), so only its end is visible. Not checked at 150 % font size, with Reduce Motion on,
  or on the Redmi 10C (not connected).

### 2026-12-14 — Coach marks on Portfolio and the token screen (owner's request, not a phase; D-053)
- Built: `features/coach` — a spotlight overlay drawn over every screen (root layout), three tips on Portfolio
  (totals, first holding and its grade, the Alarms tab) and three on the token screen (exit meter, "Why", the Exit
  button for the user's own wallet). Each tour shows once, the first time the screen has data; targets off screen
  are skipped. "Skip tips", "Got it" and the back key end it; Settings → About → "Show tips again" brings them
  back and opens Portfolio. Geometry is pure with 14 unit tests (`util/coach-layout.test.ts`).
- Checked on the S23+ (debug build with Metro, the owner's signed-in wallet, nothing signed or sent): all six tips,
  Next, Got it, the tour not returning after it, "Show tips again", back key, Skip on the token screen. The first
  try ringed the whole Alarms tab column down to the navigation bar; the target is now the icon and its label.
  `npm run check` green (312 tests), `check-secrets` clean on the repository and the APK. Then the release variant
  (debug-signed, arm64) was installed over the debug build (21:25 WIB, data kept) and "Show tips again" brought the
  Portfolio tips up on it; the tips are left armed for the owner to try.
- Evidence: `docs/evidence/design-053-*.png`.
- Not verified: 150 % font size, the Redmi 10C, a sample or watched wallet (no Exit button tip there by design),
  TalkBack reading the tips aloud.

### 2026-12-14 — Introduction before Welcome (owner's request, not a phase; D-052)
- Built: `features/onboarding` — three swipeable pages (exit value on the half-circle meter, a ringing alarm, the
  exact quote and wallet confirm), each picture labelled "Example", a dotted backdrop whose colour follows the page,
  parallax on the pictures, a sliding page indicator, Skip / Next / Get started, Android back through the pages.
  Shown once in Welcome's place (`intro-seen` in MMKV); Settings → About → "How Exit works" opens it again
  (`/intro`).
- Checked on the S23+ (debug build with Metro, then the release variant; the owner's Solflare session kept): all three pages, a frame mid
  swipe, Next, swipe, back key, Skip and Get started returning to Settings, the Settings row.
- Evidence: `docs/evidence/design-052-*.png`.
- Not verified: the first-launch path (needs the phone signed out of the owner's wallet), 150 % font size, the
  Redmi 10C. The S23+ runs the new release variant (debug-signed, installed over the old one 21:13 WIB, data kept).

### 2026-12-14 — Token screen hero: half circle, pattern, more shared elements (owner's request, not a phase; D-051)
- Built: `ExitArc` (half-circle exit meter, 20 dp band, 4 dp corners, entrance by a rotating cover), the token
  hero (`token-ui-hero.tsx`: arc, name, numbers, tinted dotted pattern), the icon that follows the scroll into the
  title bar with "name + exit value", `sharedScaleMove`, and the row's symbol and amounts as shared elements. The
  grade summary sentence and the duplicate estimate line are gone. The arc is in the developer gallery.
- Checked on the S23+ (release variant, frames from a screen recording): row → token and back (also from a
  scrolled screen), scroll collapse, a token that is not held, Trapped in the gallery. Three open/close rounds:
  470 frames, 22 janky (4.7 %), 90th percentile 12 ms, 99th 53 ms (`dumpsys gfxinfo`; no figure for the old screen
  was taken to compare). `npm run check` green (298 tests), `check-secrets` clean.
- Evidence: `docs/evidence/design-051-*.png`.
- Not verified: 150 % font size on the new hero; the Redmi 10C; a live held position that is not Liquid; the
  loading, error and offline states of the new hero on the phone (they share the hero code path checked above).

### 2026-12-14 — Review of everything before release (owner's request, not a phase; D-050)
- Read: four independent reviews (backend routes / services / poller, the money maths, the app's flows, alarms /
  widget / native) against the docs, plus the hard-rule greps, a secret scan of the repository, its whole history
  and the new APK, `npm audit` (backend 0; app: build tooling only), and the live backend (health, error shapes,
  401 on protected routes, 403 on a method outside the RPC allowlist).
- Result: no critical defect. About forty findings; the ones that could mislead a user or lose an alarm are fixed
  (list in D-050), the rest are under "Known limits". One finding did not hold: 100 % of native SOL does get a
  quote (2.19 USDC for 0.0384 SOL on the S23+; not signed).
- Backend: 13 fixes, 375 tests (was 362), deployed after the owner's go-ahead (version `880af641`). Live checks
  after the deploy: health with a poller run in the following minute, 401 on `/v1/me`, `/v1/alarms` and the admin
  route, 413 `request_too_large` for a 70 KB body, 403 for an RPC method outside the allowlist, a normal RPC read,
  Bonk's token page and Sample wallet A's portfolio; a test alarm sent from the S23+ through the new server showed
  the alarm screen in about a second, Dismiss stopped the ring service, crash log empty. `not_alarmable` and the
  batch charge are covered by tests only (they need a session or would spend the rate limit).
  App: 298 tests (was 281). `npm run check` green in
  both, `check-secrets.sh` clean on the repository and on the APK.
- Seen on the Galaxy S23+ (release variant, R8 on, arm64, storage permissions gone from the APK):
  the gap percent rounds half up (0.2 %, was 0.1 %, also on the widget); SOL's token screen says why it has no
  alarm (`docs/evidence/review-sol-no-alarm.png`); a test alarm sent through the server rang with Exit in the
  background and the phone unlocked, and opening Exit from the launcher showed the alarm screen
  (`review-alarm-opened-from-launcher.png`), Dismiss stopped the ring service; leaving Sample wallet A returned to
  the signed-in Solflare wallet; a cold start through `exit://token/<Bonk>` and the header's back arrow landed on
  Portfolio; arming and removing a price alarm on Bonk showed "Alarm removed" (the liquidity alarm stays armed).
- Not seen on a phone (unit tests only, or needs a phone setting Claude may not change): the sale flow's
  "outcome unknown" paths, mutations offline (airplane mode), the silent push with Exit's notifications off, the
  signed-out phone stopping an alarm, the sample list's offline state on a first run.

### 2026-12-14 — Row alignment, taller meter, lighter dividers (owner's request, not a phase; D-049)
- Exit meter 24 dp with 4 dp corners (skeletons match). Row icons/logos at the top, level with the title's first
  line, with chevrons, trailing values/chips and the history's time (`components/first-line.ts`): Settings rows,
  delivery card, armed rules, alarm history, token "Why" rows, licences. Delivery check shows OK / Fix / Check as
  chips (`SettingRow` `trailing: { kind: 'chip' }`). `--separator` 0.29 → 0.33. Holding rows: paper value in Inter
  like the balance (`<Money face="text">`).
- Checked on the Galaxy S23+ with a new arm64 release APK installed over the old one (`adb install -r`, data kept):
  Portfolio, Settings (Seeker, Alarm delivery), Alarms (Armed, History), Token "Why". `npm run check` green.

### 2026-12-14 — Phase 5.3 done: Settings and quality pass (D-048)
- Built (mobile): Settings → About → Open-source licences (`scripts/build-licences.mjs` → `licences.generated.ts`,
  `npm run licences`, checked by `npm run check`, unit test) and Privacy (`privacyCopy`, every line checked against the
  code), pushed pages `about/licences`, `about/privacy`; developer routes behind `Stack.Protected guard={__DEV__}`;
  audit fixes (attribution in every state, Seeker error + retry, sample list offline banner and empty state, Exit
  offline banner and position skeleton, alarm "Fired …" time, grouped pool / PnL / quote lines, labelled pending
  buttons, large-font layout fixes); haptics (`expo-haptics`); real icons on alarm rows and the alarm screen
  (`lib/holding-preview.ts`); unused `@solana-mobile/skr-*` removed.
- Built (api): `domain/token-text.ts` cleans symbols, names and pool labels from CoinGecko (bidi controls, zero-width,
  controls, HTML entities). Deployed (version `bf085548`); live sample portfolios show no hidden characters.
- Verified on the Galaxy S23+: every screen on the release variant at font scale 1.0 and 1.5 (owner approved, restored
  to 1.0), data states on the debug build, Exit and the sample list offline in airplane mode (owner approved, ~45 s,
  turned off), `exit://dev/gallery` lands on Portfolio in release, haptics in the vibrator log. The owner approved
  signing out for the Welcome / Sign in screenshots and signed in again; the push device is registered again and
  the Bonk rule is armed. Checklist: "Phase 5.3 audit checklist" above.
- Incident: at 11:50 one of Claude's swipes probably answered an incoming WhatsApp call that had taken the screen;
  Claude stopped, asked the owner, and found the call already ended. Gestures are now guarded (see facts).
  Later a tap opened the attribution link, which started the CoinGecko app; the guard stopped the next gestures and
  Exit was brought back. Nothing was done in either app.
- Not verified on the phone: the Seeker block's error state (needs the profile request to fail with nothing cached),
  the sample list's loading / error / empty states, the wide widget at font scale 1.5, the Redmi 10C.
- Checks: `api` `npm run check` green (362 tests, 4 new), `mobile` `npm run check` green (281 tests, 3 new),
  `check-secrets.sh` clean.

### 2026-12-14 — Phase 5.2 done: Seeker features (D-047)
- Built (api): `services/sgt.ts`, `services/skr.ts` (Solana Mobile's `skr-genesis-token` 1.0.1 and `skr-domain` 1.1.1
  over a Kit RPC that uses our `forwardRpc`), `domain/seeker.ts` (claim plan: keep / claim / release; one token backs
  one wallet), `services/seeker-profile.ts` run inside `POST /auth/siws/verify` (4 s budget, never blocks),
  `GET /v1/names/:name` (400/404/422/503, no cache), SKR pinned first in the portfolio. Deployed (version
  `6c7505a8`).
- Built (mobile): watch sheet takes an address or `name.skr` (lookup with spinner and plain errors), watched wallets
  keep their name, `useOwnerProfile` shared by the session guard, wallet chip with `.skr` name and Seeker badge,
  Settings → Seeker (token, name, slots, explanation), clearer slot line on the Alarms tab.
- Verified: unit tests on real mainnet Genesis Token and `alice.skr` account bytes (`api/test/fixtures/sgt-*.json`,
  `skr-alice.json`); the packages against public Seeker wallets on mainnet; live name lookups and live sign-ins with
  throwaway keys (rows deleted) — `docs/evidence/phase-5.2-live-check.txt`. On the Galaxy S23+ release variant:
  Settings → Seeker for the non-Seeker Solflare wallet (3 slots, explanation), the Alarms slot line, an unknown name
  error, and `Alice.skr` opening that wallet read-only with "alice.skr" in the chip (`docs/evidence/phase-5.2-*.png`).
  The owner approved signing out for this and signed in again; the fresh sign-in ran the new check (not a Seeker,
  3 slots), the push device is registered again and the Bonk rule is still armed.
- Not verified: a positive Genesis Token check through a real sign-in (needs a Seeker); a wallet with a primary
  `.skr` name (none found); the Seeker badge on a phone (only shown for a verified owner); the Redmi 10C.
- Checks: `api` `npm run check` green (358 tests, 29 new) and `mobile` `npm run check` green (278 tests, 34 new);
  `check-secrets.sh` clean.

### 2026-12-14 — Phase 5.1 done: home-screen widget (D-046)
- Built: `features/widget` — two widget entries (`ExitWidgetSmall` 2×2, `ExitWidgetWide` 4×2) with picker preview
  pictures, one layout that follows the reported size (gradient surface, Exit mark, Zen Dots amount, exit meter,
  paper value, gap, weakest holding with grade chip, clock time, attribution); the summary store (MMKV
  `exit-widget`) written on every successful portfolio fetch of the wallet on screen; the headless widget task;
  redraw on app start/foreground, wallet change and from the push task; text fitted beforehand
  (`util/widget-fit.ts`); "none" and "empty" messages; shorter-widget and large-font arrangements.
- Verified on the Galaxy S23+: layouts in every state on a debug build with made-up summaries, then the four
  "Done when" checks on the release variant — see `docs/evidence/phase-5.1-live-check.txt`.
- Fixed during the session: clipped values in full rows (replaced Android's shrink-to-fit with our own fitting);
  the small header time cut off and the wide widget crowded at the largest font size; a one-word second line in
  the wide "no wallet yet" title.
- Not verified: Redmi 10C (not connected) and other launchers; a real resize; the 30-minute update and the
  push-triggered redraw; the phone's font-size setting itself (simulated).
- Checks: `mobile` `npm run check` green (244 tests, 20 new); no `api/` change; `check-secrets.sh` clean (repo and
  release APK). Disk was 7–8 GB free during the build (below the 15 GB the docs ask for); build folders deleted.

### 2026-12-14 — Phase 4.5 done: alarm-grade delivery (D-045)
- Built: local module `mobile/modules/exit-alarm` (Kotlin) + `plugins/with-exit-alarm.js`: Firebase service that
  extends expo's, `mediaPlayback` foreground service ringing tone + TTS on the alarm stream with vibration (3 min
  limit), notification built by expo-notifications with full-screen intent and alarm category on the new channel
  `exit_alarm_ring_v1`, stop on any button / swipe, runtime show-when-locked only for the alarm launch, unlock
  before "Exit now", delivery health read and fix intents. App: foreground pushes and the local test ring through
  the module; Settings → Alarm delivery rows (notifications, channels, full screen, Do Not Disturb, battery,
  MIUI Autostart hand check) with Fix; Alarms tab summary counts what to fix; Sound and voice switches now steer
  the alarm.
- Verified on the Galaxy S23+ (release variant, Android 17): see `docs/evidence/phase-4.5-live-check.txt` — locked,
  app process killed: screen woke in ~1.5 s with the alarm screen, tone + speech; Dismiss, Snooze, Exit now and the
  notification's Dismiss all stopped it; lock screen comes back; full-screen permission denied → notification +
  sound + speech (baseline behaviour holds); each health row followed the phone setting as it changed.
- Fixed during the session: health read before the channel existed; deep link lost on cold start (portfolio over
  the lock screen); Do Not Disturb row pointed at a switch One UI does not have.
- Not verified: unlock prompt with a PIN (phone has none); an alarm during Do Not Disturb; the Redmi 10C (Android
  13, MIUI — not connected); the sound by ear (measured as active players).
- Checks: `mobile` `npm run check` green (224 tests, 6 new); `check-secrets.sh` clean.

### 2026-12-14 — Phase 4.4 done: Alarms tab and rule editor (D-044)
- Built: live Armed/History lists (React Query, persisted, four states, pull to refresh, switch per rule, snoozed
  line), rule editor on the token screen (three rule types, level, threshold, window, save, remove with dialog,
  slots-full explanation), first-run offer on the portfolio (permission + top holdings, skips SOL/USDC), Snooze on
  the alarm screen and the notification button pauses the rule on the server; Dismiss stays local. Alarm fixtures
  removed.
- API: push body carries `ruleId` (contract, DATA.md §7); deployed version `e90bd204`.
- Verified on the Galaxy S23+ (release variant): create, edit, disable, delete; slot limit explained (limit lowered
  to 1 in D1 for the test, restored); simulated alarm → alarm screen → Snooze → "Snoozed until …" and D1; event in
  History; notification Snooze with the app not running reaches D1; arm offer armed Bonk; the four list states via
  the debug build. Evidence: `docs/evidence/phase-4.4-live-check.txt`, `phase-4.4-*.png`.
- Fixed during the session: background task read `data` instead of `dataString` (snooze reached nothing); native SOL
  mint missing from the offer's skip list; singular wording for a slot limit of 1; forced-empty state showed 0 slots.
- Not verified: a real (non-simulated) alarm; the Redmi 10C (not connected).
- Checks: `api` `npm run check` green (329 tests); `mobile` `npm run check` green (218 tests, 14 new);
  `check-secrets.sh` clean (repo and release APK); build folder deleted.

### 2026-12-13 — Phase 4.3 done: the poller (D-043)
- Built: cron `* * * * *` → `src/poller/run.ts` (one read batch, one write batch); E5 pool lists refreshed hourly
  (≤ 10 a run, stored pools as fallback); E6 live 50 pools a call; change-only samples (> 0.1 %), 60 minute samples
  + 26 hourly; `domain/rules.ts` (liquidity in payout units at today's price, price with pool-change fallback,
  exit gap on upward crossing), 30-minute debounce, confirm for drops under 50 % (`alarm_rules.pending_since`,
  migration 0002), snooze; E1 before a firing (zero balance turns the rule off); events + FCM fan-out;
  `/health` freshness; hourly sweep of nonces, cache and unwatched pools; credit level "reduced" halves the pace.
- API: `GET /v1/alarms/history`, `POST /v1/alarms/:id/snooze`, `POST /v1/admin/simulate` (ADMIN_TOKEN, digests
  compared in constant time, 6 a minute) and `scripts/simulate-alarm.sh` (token on curl's stdin, never shown).
- Tests: 30 new (synthetic series: slow bleed, sudden drain, recovery, missing data, SOL price move; price and gap
  rules; samples; simulation maths; poller end to end with fake CoinGecko/FCM; admin, history, snooze routes).
- Live: deployed (final version `9b76703d`), migration applied remotely. 35 consecutive runs 14:39:50–15:13:50 UTC,
  no missed minute, no poller error, no unknown pool; the poller used one E6 credit a minute plus one E5.
  Simulated 60 % drain → alarm on the locked S23+ ("Simulated: Bonk liquidity fell 60% in 1 minute") in ~1.4 s,
  again on the final version in ~1.5 s. Evidence: `docs/evidence/phase-4.3-live-check.txt`, `phase-4.3-*.png`.
- Not verified: a real (non-simulated) alarm — no armed token lost liquidity in the window; the "reduced" credit
  pace (today's use is far below 80 %); the Redmi 10C (not connected; the poller has no app change).
- Checks: `api` `npm run check` green (329 tests); `mobile` `npm run check` green (contract synced);
  `check-secrets.sh` clean.

### 2026-12-13 — Phase 4.2 done: notifications in the app, baseline alarm (D-042)
- Built: expo-notifications + task manager, synthesised `alarm.wav`, three channels before the permission prompt,
  category Exit now / Snooze 15 min / Dismiss, background task (Snooze/Dismiss clear the alarm with the app closed),
  root hook (foreground re-post, alarm screen, cold-start routing), device registration and sign-out removal, Alarms
  tab card with real permission state, server and local test alarms, alarm screen fed by the alarms that arrived.
- Verified on the Galaxy S23+ (Redmi not connected): local test → alarm screen → Exit now → Exit screen (Bonk, 100 %);
  server test with the app open; with Exit swiped away and the phone locked a server test arrived in ~1 s, Android
  played its sound and vibration (dumpsys), the owner saw the heads-up and felt the vibration; release variant:
  "Exit now" from the shade → Exit screen for Bonk with a live quote; Dismiss with the app closed clears it.
- Do Not Disturb (Samsung "Relax", no allowed apps): delivered but muted and hidden — recorded, not fixed (4.5).
- Fixed during the session: a registration loop (token listener), the silent foreground push, a bad channel sound.
- Method: throwaway SIWS wallet borrowed the phone's registration to arm a BONK rule and send tests; removed after.
  Evidence: `docs/evidence/phase-4.2-live-check.txt` and `phase-4.2-*.png`.
- Not verified: the Redmi 10C (not connected); the owner's ears (sound confirmed by Android's state, the owner reported
  the heads-up and vibration); the first-run permission explanation screen (moved to 4.4 with the arm offer).
- Checks: `mobile` `npm run check` green (204 tests, 12 new); no `api/` change; `check-secrets.sh` clean (repo and
  release APK); debug build folder deleted after the run.

### 2026-12-13 — Phase 4.1 done: alarm rules API and push sending (D-041)
- Firebase set up in the owner's Chrome by Claude: project `exit-alarm-6d866`, Android app `com.exitapp.mobile`,
  `mobile/google-services.json` (git-ignored; example committed), service-account key moved unopened to
  `~/keys/exit-firebase-sa.json`.
- API: `GET/POST/PUT/DELETE /v1/alarms` (slot = token, 75-token watcher cap, guarded writes, position snapshot),
  `POST/DELETE /v1/devices`, `POST /v1/alarms/test`; `services/fcm.ts` (WebCrypto RS256 assertion, cached access
  token, data-only HIGH 120 s, dead-token cleanup, one retry); snapshot refresh on every portfolio load; `/me`
  counts slots by token.
- Checks: `api` `npm run check` 299 tests green; `mobile` `npm run check` green (contract synced);
  `check-secrets.sh` clean; `google-services.json` ignored by git (`git check-ignore`) and by Prettier.
- Deployed (version `70db4cf7`) after the owner set the two FCM secrets. Live check with a throwaway wallet and a
  made-up device token: Google accepted our credentials, FCM refused the token, the Worker removed the device, a
  second test within a minute got 429 (`docs/evidence/phase-4.1-live-check.txt`); the test wallet was deleted.
  A push to the phone itself needs the app's token, which comes in 4.2.

### 2026-12-13 — Phase 3.5 done: first real sale (D-040)

- The owner funded Solflare (`DVLt…WVuy`) and bought BONK. Exit (release variant, S23+) showed BONK and a live
  quote (1.2M BONK → 2.28 USDC, impact 0.1 %, "Exit adds no fee"). Solflare blocked the transaction again
  ("Scam site detected"); nothing was sold, Exit showed "Not signed".
- Fix tried: the Worker serves `/.well-known/assetlinks.json` (Google's checker: linked). Solflare was not retried
  after it — the owner moved to Phantom (`DFTG…cdV1`), bought BONK there, signed in to Exit with Phantom and sold
  100 % for 1.14 USDC. Success screen and "View on explorer" → Success, Finalized, slot 481,018,479.
- Found and fixed: right after the sale the portfolio still listed BONK for about a minute (server E1 cache);
  a confirmed sale now drops the wallet's cached holdings. After a minute, Exit showed SOL + 1.14 USDC.
- The Exit screen's floating header (D-039) was seen working on the S23+ during the sale.
- Done when: confirmed exit on an explorer + success screen ✅; release variant connects and signs in ✅ (Redmi with
  the Fake Wallet, S23+ with Phantom).
- Still open: Solflare's block (retry in Solflare now that asset links exist; else custom domain — owner decides);
  the cache fix is unit-tested and deployed (`02cb9510`) but not yet seen with a second real sale.
- Checks: `npm run check` green in `api/` (248 tests, 3 new); no `mobile/` change; `check-secrets.sh` clean.

### 2026-12-13 — Phase 3.5 started: release-mode rehearsal passed, real sale waits for SOL

- The owner is still buying SOL (owner item 8), so the real sale cannot run yet; 3.5 stays 🟨.
- Release variant rebuilt from `5336c99` (`assembleRelease`, arm64-v8a, R8 on, no new keep rules) and installed on
  the Redmi 10C. With the Fake Wallet: Leave sample → Connect → Authorize → Sign in → owner mode (empty portfolio);
  force-stop and reopen → still signed in; `exit://exit/<BONK mint>` → live quote from the deployed API →
  "Nothing to sell" (clean, no error). No JS error or missing-class line in logcat.
  Evidence: `docs/evidence/phase-3.5-release-signed-in.png`, `phase-3.5-release-quote-nothing-to-sell.png`.
- Seen: the Redmi now also has Solflare installed (the "Open with" chooser lists Fake Wallet and Solflare).
- Seen again: the Fake Wallet shows "Verification failed" for our identity (no `/.well-known/assetlinks.json`, 404).
  Kept as a candidate cause of Solflare's "Scam site detected" (D-037); test with the funded wallet first.
- Still to do in 3.5: the owner's real sale (approve in the wallet), the success screen, the transaction on an
  explorer, and Solflare's block checked with a real quote.
- Checks: no code change in this session; `check-secrets.sh` clean (repo and release APK).

### 2026-12-13 — Progressive blur redone, headers follow the scroll (owner's request, not a phase; D-039)

- The owner found D-038's blur flat and the top of the app lighter. Replaced the expo-blur bands with the local
  module `exit-glass`; headers have no glass at rest and fade in with scrolling; tab screens get a small title.
- Checked on the Galaxy S23+ (Portfolio, Settings, Alarms, token screen), debug and release variants; release
  variant left installed. 2.8 % late frames while scrolling Portfolio. `npm run check` green (192 tests).
- Not checked: Redmi 10C (not connected), the Exit screen's header (needs a signed-in wallet).

### 2026-12-13 — Design refresh (owner's request, not a phase; D-038)
- Colours: midnight blue base, lime green accent, Apple-style status colours; chart line and active tab in lime.
- Amounts of money in Zen Dots; exit meter 16 dp; section labels in capitals 4 dp above their card, 24 dp between
  sections; chart edge to edge in its card; list dividers from the text (icon rows) or full width (text rows).
- Progressive blur on the tab bar, behind the status bar, on the token and Exit title bars and the token action bar.
- Round token logos fill their squircle with their own (blurred, enlarged) image instead of a tint.
- Seen on the Galaxy S23+ (debug build, then release variant): Portfolio (sample wallets A and C), token detail
  (SOL, BEAT, WBTC), Settings, Alarms; `docs/evidence/design-038-*.png`. Scrolling with three blur bands: 3.1 % late
  frames (one band 2.3 %, five 11.2 %).
- Not verified: the Exit screen's new floating header (it needs owner mode; the S23+ was in a sample wallet and
  Claude does not approve in the owner's real wallet) — same component as the token screen; the Redmi 10C's
  scrolling speed with the new blur (phone not connected).
- Checks: `npm run check` green in `mobile/` (192 tests); `check-secrets.sh` clean.

### 2026-12-13 — Phase 3.4 done
- API (deployed, version `4c76fa15`): `POST /v1/exits/quote` also takes `percent` (25/50/100); the backend sells
  that share of the on-chain balance, rounded down; a share that rounds to 0 is `amount_too_small` (D-037).
- App: the Exit screen is live — amount (25/50/100 %) and output (USDC/SOL), the exact quote card (You receive,
  paper value and what is left behind, amount sold, impact, minimum, fees as one total with Jupiter's share and
  "Exit adds no fee", route), a 20-second countdown with refresh, "Refresh and review" on an expired quote with a
  "quote changed" note, the >15 % impact warning with "Sell 25 % instead", then wallet signing (decode →
  `signTransactions` → encode), sending, status polling, success with "View on explorer", and a failure screen with
  the reason and Try again. Read-only modes still get "Selling needs your own wallet".
- Dev builds: Settings → Developer → "Exit rehearsal" and "Open Exit for the example token" (D-037).
- On the Galaxy S23+ (owner signed in with the empty Solflare wallet): live quote → "Nothing to sell" (clean, no
  error); rehearsal → countdown, expiry → "Refresh and review" → "The quote changed … 12.34 instead of 12.21",
  high-impact warning → "Sell 25 % instead"; Confirm → Solflare showed the transaction (then blocked it as a scam
  site, see Facts) → Close → back on the quote with "Not signed"; Back on the "Open with" chooser → same; airplane
  mode (owner's yes) → "No connection" + Try again → network back → resumed by itself to "Nothing to sell".
  One bug found and fixed on the phone: the "quote changed" note stayed after a wallet attempt.
- Not verified on the phone (needs a real send, 3.5): success screen, failed execution, pending polling, a
  connection lost after signing. Unit-tested instead.
- Checks: `npm run check` green in `api/` (245 tests, 7 new) and `mobile/` (192 tests, 21 new: client, transaction
  round trip, quote timing, problem mapping, rehearsal); `check-secrets.sh` clean.

### 2026-12-13 — Phase 3.3 done
- Exit API (D-036): `POST /v1/exits/quote`, `POST /v1/exits/submit`, `GET /v1/exits/:signature`, all for the
  session wallet only. New: `services/jupiter.ts` (keyless, key header when `JUPITER_API_KEY` exists, own token
  bucket, zod-parsed answers), `domain/exit-quote.ts` (quote view, error mapping, status), `domain/transaction.ts`
  (reads signers of a legacy/v0 transaction), `routes/exits.ts`; balance and signature-status helpers in
  `services/solana-rpc.ts`. Contract synced to the app (no app screen changed).
- Validation: owner only (session wallet is the taker; `/submit` forwards only a transaction it has signed), mint
  held and amount ≤ balance before any Jupiter call, output USDC or SOL only, amount a positive integer.
- Live (version `3aa4d569`): empty wallet → 422 `insufficient_balance` "nothing to sell" (88 ms, no 500); no session
  401; foreign transaction 403; status of a real transaction "confirmed", random signature "not_found". Real quotes
  with transactions for a sample wallet: 1,000 TAIL → 0.106491 USDC (impact 3.17 %, 3-hop route), all GNOME →
  8.40 SOL via OKX (gap $31.45, 6.07 %), and from Cloudflare's network 0.01 SOL → 0.58 USDC via JupiterZ.
- Not verified yet: a real `/execute` (needs a funded wallet; Phase 3.5 with the owner).
- Checks: `npm run check` green in `api/` (238 tests, 75 new) and `mobile/` (171 tests, contract copy only);
  `check-secrets.sh` clean.

### 2026-12-13 — Phase 2.4 done
- Token screen live: `useToken(mint, wallet)` (`GET /v1/tokens/:mint?wallet=`) and `useTokenChart` per range,
  persisted; 404 → empty state; title from the cached portfolio while loading. Fixtures and `chart-path.ts` deleted.
- Blocks: position / price / pools / PnL / security + holders each say "unavailable" in place; chart has loading,
  error with retry and empty. Info sheets (ⓘ) for exit value, why, pools, PnL. Footer: owner without the token →
  Exit disabled with the reason; read-only modes keep their explanation. Counts grouped (`1,801 sells`).
- Chart: `react-native-wagmi-charts` 3.0.1 (pure JS, no rebuild); scrub shows time and price of the touched point.
  wagmi's own path was too slow on the Redmi — measured and replaced by a static line (D-034): 62 % → 15.6 % late
  frames while scrubbing on the dev client with a production bundle (plain scroll of the same screen: 34 %), and
  1.45 % (3 of 207 frames) on the release variant.
- On the Redmi (sample wallets A and B, live data): GNOME *tight* (holder #33, 7 signal rows), Rent *trapped*,
  WBTC *liquid*, TAIL and BTC *no exit*, VJRA *trapped* with a real PnL block; 24 h and 7 d chart scrubbing; pools
  info sheet open/close; all blocks unavailable (injected response), chart error → Try again → line; chart and
  screen loading skeletons; screen error, empty and offline (developer states); owner mode with the Fake Wallet →
  "This wallet does not hold this token." Evidence: `docs/evidence/phase-2.4-*.png` (14).
- Checks: `npm run check` green in `mobile/` (168 tests); no `api/` change; `check-secrets.sh` clean (repo and
  release APK).

### 2026-12-13 — Phase 2.3 done
- `GET /v1/tokens/:mint[?wallet=]` and `GET /v1/tokens/:mint/chart?range=24h|7d` (D-033). New pure modules:
  `dex-models.ts`, `pools.ts` (orientation, exit pools, split), Level 1 in `exit-value.ts`, `signals.ts`,
  `liquidity-change.ts` (reads the poller's `pool_state` samples once they exist), `pnl.ts`, `chart.ts`,
  `token-detail.ts`; services `token-data.ts` (E2–E8 with per-call cache and stale fallback) and
  `token-detail.ts` (parallel blocks, per-block failure isolation); route `routes/tokens.ts`. Contract synced.
- Two corrections found by checking live data (D-033, DATA.md updated): concentrated pools are priced at the pool
  price (raw balances gave 2.5 × the paper value), and only pools that pay out SOL / staked SOL / stablecoins count
  as exits (other tokens' curves made a thin position look liquid). Pump.fun curve offsets verified live.
- Live (version `a853ee7f`): JUP (liquid), WBTC (liquid position), Rent (thin in the list → trapped in detail),
  BEAT (PumpSwap, holder #2: tight, rank 2, PnL), VJRA (trapped), native SOL, unknown mint 404, bad mint 400,
  charts 96 and 28 points. BEAT, JUP and Rent pools matched GeckoTerminal by hand. 227 credits used today.
- Forced upstream failures are covered by route tests with a fake CoinGecko (security, pools, token + holders +
  PnL + wallet, all core → 502); not forced on the live Worker.
- Checks: `npm run check` green in `api/` (163 tests, 45 new) and `mobile/` (169 tests, contract copy only).

### 2026-12-13 — Phase 2.5 done (done before 3.2's real-wallet check, at the owner's request)
- Three public wallets chosen with E11 + E7 and checked through our own portfolio route (D-032), stored in
  `api/src/config/sample-wallets.ts` and served by `GET /v1/sample-wallets`. Asking for the list warms each
  sample's portfolio cache after the response (`waitUntil`); deployed (version `e8a5c216`) and live: all three
  answered from cache in 0.12–0.20 s right after the list was fetched.
- App: new `samples` feature — a picker sheet on Welcome (also from the no-wallet dialog and the empty Portfolio),
  the live list in Settings (current one marked "Open now"). Sample mode is live data now: the fixture branch and
  the "Example data" footer are gone. The read-only banner was already in place from 1.3.
- On the Redmi (release variant, Exit data cleared): launch → Welcome → picker → Sample wallet A → populated
  Portfolio in **20.5 s**. Sample A shows Liquid, Tight, Thin; B shows Trapped; C shows No exit (opened from
  Settings) — five grades. Evidence: `docs/evidence/phase-2.5-*`.
- Checks: `npm run check` green in `api/` (118 tests, 3 new) and `mobile/` (169 tests, 1 new); `check-secrets.sh`
  clean.

### 2026-12-13 — Phase 3.2 done: real-wallet check with Phantom and Solflare (Galaxy S23+)
- The owner connected the Galaxy S23+ (`RRCW3043Z7L`) with Phantom and Solflare installed. Claude installed Exit,
  tapped only Exit's own buttons; the owner approved every wallet request.
- Phantom failed at first, for two reasons found with the debugger: it ignores a sign-in sent with the cached auth
  token (no `sign_in_result`), and it sends the signed message as unpadded base64, which the API refuses. Fixed in
  the app (D-035, commit `8fcd562`): fresh authorization through `connectAnd`, padded standard base64.
- After the fix: Phantom sign-in → owner mode, session to 2027-01-12, `/v1/me` answers (debug build). Solflare
  sign-in → same (debug build); its native SIWS text matches ours line for line, `Chain ID: solana:mainnet`
  included (closes the D-030 open point). Release APK rebuilt with the fix: close and reopen → still signed in;
  Sign out → Welcome, still there after a restart; a fresh Solflare sign-in on the release build → owner mode
  (nonce used 09:46:16 UTC).
- One earlier Solflare attempt on the release build (09:40 UTC) left its nonce unused with no error in the logs;
  the phone had lost DNS for a moment shortly before. Not reproduced since.
- Still open: Phantom's red "identity could not be verified" warning (asset links, parked idea above).
- Checks: `npm run check` (mobile) green — 171 tests; `scripts/check-secrets.sh` nothing found (repo and release
  APK). Evidence: `docs/evidence/phase-3.2-phantom-*.png`, `phase-3.2-solflare-signed-in.png`,
  `phase-3.2-release-solflare-*.png`.

### 2026-12-13 — Phase 3.2 built and checked with the Fake Wallet (real wallet pending)
- Welcome → Connect (wallet shows "Exit", our https origin, mainnet) → Sign in (server nonce → wallet signs →
  `verify` → 30-day session in expo-secure-store → owner mode) → Portfolio. Owner mode is checked on every start
  (`GET /v1/me`); a refused session returns to Welcome with "You are signed out". Settings → Sign out clears the
  mode, the session and the cached wallet authorization. Mainnet through `/v1/rpc`. "No wallet app" is asked of
  Android before connecting. Fixed on the way: wallet-ui hands the signature over as base64 text (D-031).
- On the Redmi with the Fake Wallet (debug build): connect cancelled (Back) → Welcome toast · connect declined →
  Welcome toast · sign-in declined and cancelled → Sign in toast · sign in → owner mode, empty portfolio with
  "Explore a sample wallet" · force-close and reopen → still signed in, `/v1/me` fetched fresh · tampered token →
  back to Welcome with "You are signed out" · no-wallet dialog (detection answers `true` with the Fake Wallet;
  dialog shown with the answer forced to `false` from the debugger) · sign out → reopen → Welcome, no session.
- Release variant (R8 on, no extra keep rules): connect, sign in, close and reopen (still signed in), sign out — all
  pass on the Redmi. It is left installed for the owner's real-wallet check.
- Not done yet: the same with a real wallet (Solflare or Phantom), owner item 4 — this keeps 3.2 at 🟨. Owner's
  steps: (1) install Solflare or Phantom from the Play Store, (2) create a new, empty wallet (write the recovery
  phrase on paper), (3) open Exit → Connect wallet → pick that wallet → approve, (4) Sign in → approve the message,
  (5) the empty portfolio shows, (6) close Exit fully and open it again: still signed in, (7) Settings → Sign out.
  Then tell Claude, who checks the server side and records the result.
- Checks: `npm run check` green in `mobile/` (168 tests); no `api/` change; `check-secrets.sh` clean (repo and
  release APK). Evidence: `docs/evidence/phase-3.2-*.png`.

### 2026-12-13 — Phase 3.1 done
- `POST /v1/auth/siws/nonce` (server-built payload, 10-min single-use nonce), `POST /v1/auth/siws/verify`
  (field checks on the signed text, Ed25519 via WebCrypto, atomic consume, wallet upsert, 30-day HS256 session),
  session middleware, `GET /v1/me`, allowlisted `POST /v1/rpc`, `/favicon.ico` (D-030). `SOLANA_RPC_URL` added to
  the required secrets; contract synced to the app.
- Tests with locally generated keys: valid, tampered signature (nonce stays usable), tampered message, other
  key, changed domain/uri/chain/expiry, replayed (also two at once: exactly one wins), expired, unknown nonce,
  malformed bodies; sessions (none, forged, expired, unknown wallet); RPC allowlist (403 for others, whole-batch
  refusal), 400/413, upstream 429/500 without leaking the URL. 115 api tests (57 new).
- Deployed (version `c0d844c5`). Live: sign-in 200 → `/v1/me` 200 → replay 401 `nonce_used`;
  `getLatestBlockhash` 200 through Helius; `sendTransaction` and `getProgramAccounts` 403; favicon 200 PNG;
  health ok.
- Checks: `npm run check` green in `api/` and `mobile/`; `check-secrets.sh` clean. No app change on the phone in
  this phase (the app uses these routes from 3.2).

### 2026-12-13 — Phase 2.2 done
- `usePortfolio(mode)` reads `GET /v1/wallets/:address/portfolio` through the API client (zod-parsed), persisted
  to MMKV, keyed by address and hide-dust; `toDataView` maps it to the four states (offline with cache, refresh
  failed with cache, offline without cache, server error codes in plain words). Sample mode stays on the fixture
  until 2.5 (D-029). Pull to refresh; hide dust from Settings and from a link under the list; Paste button in
  "Watch an address" (`expo-clipboard`, native rebuild done).
- On the Redmi: pasted text that is not an address → error at once; pasted `93fJ…D3Jz` → Portfolio with
  CONCENTRIC (tight), USDC dust (liquid) and an unpriced token; numbers equal the API ($2,978 / $3,718 / $740.01,
  19.9 %). Hide dust → 2 tokens, "1 holding … hidden · Show it", totals unchanged. Pull to refresh refetched
  (checked `dataUpdatedAt` through the debugger). `zzzz…` (passes the app's shape check) → backend 400 → "That is
  not a Solana wallet address." Empty wallet (Fake Wallet address) → empty state.
- Airplane mode (owner's yes): kill + reopen → last data with "You are offline · Showing data from 4 min ago";
  an address never loaded → "offline and nothing is saved" error; airplane mode off → `87rR…AAxJ` loaded by
  itself, equal to the API ($261,409 / $285,149 / $23,741, 8.3 %, 100 tokens; liquid, thin, tight, trapped rows).
  Airplane mode is off again (`airplane_mode_on` = 0).
- Checks: `npm run check` green in `mobile/` (156 tests, 14 new); `check-secrets.sh` clean. Screenshots
  `docs/evidence/phase-2.2-*.png`.

### 2026-12-13 — Phase 2.1 done
- `GET /v1/wallets/:address/portfolio`: base58 check (400 `invalid_address`, no upstream call), per-IP limit,
  E1 for the 100 largest holdings, Level-0 exit value and grade per holding, dust left out unless
  `?includeDust=1`, totals, icons from `token_meta` / E3. Errors in the envelope; stale data served with its age
  when CoinGecko fails (D-028).
- `services/coingecko.ts`: token bucket, timeout, retries with backoff, daily credit counter with the cache-only
  guard, two-level cache. `domain/`: `exit-value`, `grades`, `known-mints`, `portfolio`, `money`,
  `solana-address`, `token-amount`. Health now reports `creditsRemaining` (E12).
- Tests: 58 in `api/` (every special case of DATA.md §3, the worked example, grade bands, dust, rounding,
  address checks, route behaviour with a faked CoinGecko: cache, 400s, retries, 4xx, bad shape, stale fallback,
  budget guard, credit counting). Fixtures are trimmed real responses in `api/test/fixtures/`.
- Live after deploy: wallet `87rR…AAxJ` → paper $285,528.74, exit $261,621.72, gap 8.37 %, grades liquid 66 /
  thin 11 / tight 13 / trapped 2 / no exit 8; wallet `93fJ…KD3Jz` → CONCENTRIC tight (19.33 %), 1 dust hidden,
  1 unpriced. Second call within 60 s → `source: "cache"`, same `updatedAt`. Five bad addresses → 400 each and
  the credit counter did not move (5 → 5).
- `npm run check` green in `api/` and `mobile/` (contract copy regenerated); no UI change, so nothing to see on
  the phone in this phase.

### 2026-12-13 — Phase 1.3 done
- Routes from ARCHITECTURE §3.2: Welcome, Sign in, three tabs (Portfolio, Alarms, Settings), Token, Exit, the
  full-screen alarm, and the developer area (gallery, diagnostics, wallet tools, cluster). Guards on `viewMode`
  move between "no wallet" and "wallet shown" (D-027); the template's own routes and screens are removed.
- Screens are built from the shared components on fixtures shaped like `DATA.md` §6 (`src/lib/fixtures/`), every
  one labelled as example data. Settings → Developer → "Data screens show" forces loading / empty / error /
  offline for Portfolio and Token; "Open the example token" reaches the Token screen in each state.
- Design (the owner made Claude the designer): glass tab bar, large titles, exit meter in the two-number card,
  per-token tints, shared-element transition from a row to its token screen, staggered section entrances.
- Checked on the Redmi: Welcome → sample → Portfolio → Token → back; tabs; four states on both data screens;
  watch an address (bad address refused); connect with the Fake Wallet → Sign in → owner mode (alarm editor,
  Exit shell, armed and history lists); test alarm screen; leave / sign out; attribution on Welcome, Portfolio,
  Token, Exit, Alarms, the alarm screen and Settings. 22 screenshots `docs/evidence/phase-1.3-*.png`.
- Checks: `npm run check` green in `mobile/` (142 tests) and `api/` (4 tests); `check-secrets.sh` clean.
- Honest notes: the open transition is nearly a cut on the Redmi debug build (back is smooth); one blur costs
  about 6 ms a frame there. Both are written up in D-027 for a re-check on the S23+ / a release build.

### 2026-12-13 — Phase 1.2 design corrections (owner review, D-026)
- Icons: every Ionicons use and HeroUI's built-in list/alert icons replaced by Hugeicons Pro stroke-sharp through
  `<Icon name=…>`; SVG data built locally from the owner's licensed copy, never committed.
- Token icons are real squircles (SVG path, smoothing 1); cards are 12px flat fills without border; buttons in
  Kumo's style (8px, 1px edge, top highlight on filled); segmented control and switch 8px, not pills.
- Grade chip now level with the symbol (0.4 dp off, was 3.5 dp); hairline dividers between list rows start at
  the text and run to the card edge.
- Checked on the Redmi with a rebuilt APK: `docs/evidence/phase-1.2-fix-*.png` (wallet tab, grades and
  squircles, holding rows, settings rows and picker, buttons and states, destructive dialog).

### 2026-12-13 — Phase 1.2 done
- `src/lib/format.ts`: USD (four ranges incl. subscript zeros), percent, change, gap, token amounts, time ago,
  en dash for unknowns — 90 format tests, one block per row of the `DESIGN.md` §3 table (107 tests in `mobile/`).
- `src/components/`: `Money`, `Percent`, `TokenAmount`, `TimeAgo`, `TokenIcon`, `GradeChip`, `TwoNumberCard`,
  `HoldingRow` (+ `HoldingRowSkeleton`), `SignalRow`, `SettingRow`, `PercentPicker`, `ConfirmDialog`,
  `EmptyState`, `ErrorState`, `OfflineBanner`, `CoinGeckoAttribution`. Strings in `src/lib/copy.ts`.
  `gradeSchema` added to the API contract.
- `src/app/dev/gallery.tsx` (dev only, Settings → Gallery) shows every component with mock values.
- On the Redmi: all six grades, every component and state seen; switch, percent picker, dialog open/cancel and the
  attribution link (opens Chrome) tried. Ten screenshots `docs/evidence/phase-1.2-gallery-*.png`.
- Contrast measured from the tokens: one failure (white on red, 3.4:1) fixed by making `--danger-foreground`
  dark (5.1:1) in `global.css` (D-025). DESIGN.md §2/§3 and DATA.md §6 (`gapUsd`) updated.
- Not checked: TalkBack itself (labels were read from the accessibility tree instead).

### 2026-12-13 — Phase 1.1 done
- On the Redmi: Wallet, Activity, Tools, Wallet actions, Settings, Cluster and Diagnostics all render dark with the
  green accent; the theme switcher is gone; Inter shows in four weights; the test bottom sheet opens and closes
  (Close button and swipe down). `grep` finds no hex colour in `src/`. Screenshots `docs/evidence/phase-1.1-*.png`.
- Dark-only theme with Exit's tokens in `global.css` (D-024), Inter embedded through the `expo-font` plugin,
  provider config (font scale 1.5, toast defaults), `@lodev09/react-native-true-sheet` installed, template
  theme switcher and every hard-coded colour removed (no hex in `src/`). Diagnostics → Theme shows the four
  Inter weights, the status colours and a test bottom sheet. `npm run check` passes; APK builds with the fonts.
- The first install was refused by Play Protect (owner item 16); fixed with the owner's yes.
- At the owner's request: Diagnostics → Theme uses HeroUI `Typography` (`heroui-native/text`; `Text` is its
  deprecated alias), and the Settings cards use `PressableFeedback` with a green `Ripple` (`heroui-native/pressable-feedback`).

### 2026-12-13 — Phase 0.5 done
- App: `src/lib/env.ts` (`EXPO_PUBLIC_API_URL`), `src/lib/api/client.ts` (zod-parsed, typed `ApiError`, 15 s
  timeout, session-token hook for 3.2), query defaults (30 s stale, 24 h gc, retry twice on network/5xx, refetch on
  focus) with MMKV persistence and `expo-network` online state, `useHealth`, dev-only `dev/diagnostics` (Settings →
  Diagnostics in dev builds), `.env.example`, root `README.md` stub. Contract copy generated; `--check` in both
  projects' `npm run check`. Mobile unit tests with vitest (30 tests).
- On the Redmi: "Backend: OK", poller "–" · airplane mode → "You are offline" with the last check, no crash ·
  cold start in airplane mode shows the check restored from MMKV · back online → refreshes by itself · wrong URL →
  "Backend check failed" with "Try again". Screenshots `docs/evidence/phase-0.5-*.png`.
- Native rebuild needed for `expo-network` (done). Airplane mode was turned off again.

### 2026-12-13 — Phase 0.4 done
- The owner set both secrets in their own terminal; `wrangler secret list` shows `COINGECKO_API_KEY` and
  `SESSION_SECRET` (names only). The `secrets.required` gate is back in `wrangler.jsonc`; redeployed.
- Checks: `curl …/v1/health` → `{"ok":true,"pollerLastRunAt":null}` · `npm run check` in `api/` passes (4 tests) ·
  `check-secrets.sh` finds nothing · the 9 tables exist remotely · Worker URL recorded above.

### 2026-12-13 — Phase 0.4 built and deployed
- `api/`: Hono 5 + zod 4, TypeScript strict, ESLint, Prettier, vitest 5 with `@cloudflare/vitest-plugin` (4 tests:
  health, poller field, error envelope, all 9 tables). `GET /v1/health`, error envelope, `contract.ts`.
- `scripts/sync-contract.mjs` (write and `--check`) and `scripts/check-secrets.sh` (repo, and an APK path).
- D1 `exit-db` created, migration applied remotely; Worker deployed; Workers Paid confirmed; Cache API on
  workers.dev verified (D-022).
- Waiting on owner item 5: set `COINGECKO_API_KEY` and `SESSION_SECRET`; then restore the secrets gate and redeploy.

### 2026-12-13 — Phase 0.3 done
- Pressed Connect with no wallet on the phone → `ERROR_WALLET_NOT_FOUND`, shown as a toast, no crash.
- Installed the Fake Wallet with the Solana Mobile CLI. With the template's own screens on devnet: connect ✔,
  sign-in ✔, sign message ✔. Back in the wallet → friendly "Wallet connection canceled" toast. Decline →
  code -1, raw text "-1/authorization request failed" under "Could not connect wallet" (no crash; 3.2 must word it).
- Sign-only transaction ✔ (playground); `getCapabilities` lists `solana:signTransactions` and
  `solana:signInWithSolana`. All findings and error shapes in D-021; `ARCHITECTURE.md` §5 updated with them.
- No app code changed. Owner item 4 (real wallet) still open — needed in 3.2.

### 2026-12-13 — Phase 0.2 done
- Owner turned off "Verify apps over USB"; the debug build installed and opened on the Redmi showing the
  template's Wallet · Tools · Settings tabs in dark mode, connected to Metro. Evidence screenshot in `docs/evidence/`.
- Checks: three tabs on the phone · `npm run check` passes · `mobile/android` ignored · nothing generated outside `mobile/`.
- Taps from the Mac are refused now (owner item 15) — not needed for 0.2, needed for 0.3.

### 2026-12-13 — Phase 0.2 started
- Scaffolded `mobile/` with the official CLI (D-020); only `mobile/` was created. Set the identity in `app.json`,
  `.nvmrc`, `npm run check` (passes). `mobile/android` is git-ignored.
- Debug APK builds (arm64). Install on the Redmi fails: Play Protect rejects USB installs (see facts).
- Waiting on owner item 14. Then: install, open the app, screenshot the three tabs, finish 0.2.

### 2026-12-13 — Phase 0.1 done
- Folder already renamed to `long-tail`; git (branch `main`) and the docs commit already existed.
- Disk: 9.5 GB free at start, 6.4 GB minutes later (other session's iOS build). With the owner's approval deleted
  old Xcode build folders (Syarat, MudMath), the CocoaPods cache, Expo Go simulator copies, the simulator
  "Claude - iPhone 17", the uv cache and unreferenced pnpm packages → 23 GB free.
- Added `scripts/env.sh` (`ANDROID_HOME`, `JAVA_HOME` = Temurin 17, `ANDROID_SERIAL=ee0761e9`).
- Checks: `df` 23 GB · path without space · doctor "Ready" · phone `device` · `git log` shows the first commit.
- Next: 0.2 (owner confirms the package id `com.exitapp.mobile`).

### 2026-12-13 — Owner's corrections after the review
- The owner is on Workers Paid: limits, the watched-pool cap (60 → 150) and the credit budget updated (D-018).
- The owner does not want features cut for the deadline: cut time removed, every phase is built in full, the
  "Exit or alarms first" question is closed — both are built, in number order (D-019).
- Still no code and nothing committed. Next: the owner renames the folder, then Phase 0.1.

### 2026-12-13 — Pre-build review of the docs
- Read every document and cross-checked them; checked the listing, the CoinGecko key, Cloudflare limits and the
  Solana Mobile CLI against live sources. No code yet, nothing committed (git starts in Phase 0.1).
- Fixed contradictions and gaps; reasons in D-015, D-016, D-017. Main changes: build order inside M1, Fake
  Wallet in 0.3, release build rehearsed in 3.2, position snapshot for alarms, D1 batching, secrets handling.
- Next: the owner renames the folder, then Phase 0.1.

### 2026-12-12 — Planning
- Researched the hackathon rules, app reviews, competitors, CoinGecko endpoints (live-tested), the Solana Mobile
  template, HeroUI Native, Expo SDK 58 platform APIs, Jupiter, Cloudflare and FCM.
- Wrote all planning documents. No app code exists yet.
- Next: Phase 0.1.
