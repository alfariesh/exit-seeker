# Submission — rules snapshot and checklist

> Source: https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data
> Snapshot taken 2026-12-12. If the listing and this file disagree, the listing wins — re-read it in the
> submission phase.
>
> Re-read on 2026-12-15 (Phase 6.5): requirements, dates and prizes unchanged. The form's fields and our answers are
> in `SUBMISSION_TEXT.md`. Indonesia is not on CoinGecko's excluded-countries list. A ticked box was checked in 6.5
> or has the evidence named next to it; an open box says what is missing.

## Dates

| What | When |
|---|---|
| Hackathon build window starts | 2026-12-01 (work must be new from this date) |
| Complimentary Analyst API access | claim by 2026-12-12 23:59 UTC; valid until 2026-12-31 |
| **Submission deadline** | **2026-12-15 23:59 UTC = 2026-12-16 06:59 WIB** (the listing showed 3d 4h 52m left at 19:07 UTC on 12 Dec) — confirm on the listing again in Phase 6.5 |
| Winners announced | 2026-12-22 |

## Hard requirements (an entry failing any of these is not considered)

- [x] **Scaffolded from an official template** with `npx solana-mobile@latest create` (templates.solanamobile.com).
      `expo-kit-wallet`, CLI 0.7.0 (D-004, D-020; commit `23909df`).
- [x] **Native Android app** in Expo / React Native / Kotlin. No wrapped web app, PWA, Bubblewrap or webshell.
      React Native 0.88 plus a Kotlin module, `mobile/modules/exit-alarm`.
- [x] **Working wallet flow**: connect **and sign** through Mobile Wallet Adapter or Seeker Connect.
      Judges install the APK and run it themselves.
      Published APK: connect + sign in with Solflare and a real sale with Phantom, recorded in 6.4. Fake Wallet:
      on the 6.1 build (`phase-6.1-signed-in-fakewallet.png`), not yet repeated on the published one.
      Solflare blocks the sale itself (README, Known limits).
- [x] **CoinGecko API at the core**, and **attributed wherever its data is shown** (attribution guide).
      Core: yes, and the README's endpoints match the code. Attribution with a link is on every data screen, and as
      text on the widget. The wording, "Data by Coingecko API", is the one the organisers' Long Tail Builder Kit
      asks for (linked from the listing: "Credit the data"). The general attribution guide lists other phrases.
- [x] **No API key in the APK or in the repo.** CoinGecko is called through a proxy/backend we control.
      A leaked key disqualifies the entry.
      `check-secrets.sh` clean on the repository, 73 commits of history and the APK downloaded from the release.
- [x] **Deployed**: works against devnet or mainnet. (Exit uses mainnet.)
      `GET /v1/health` ok, the poller ran in the same minute.
- [x] Built during the hackathon. More than "a template with a new skin". First commit 2026-12-13.
- [x] One project, one track (this app is entered in the Seeker track only). The owner confirms by submitting once.

## What to submit

- [x] Public GitHub repository. https://github.com/alfariesh/exit-seeker (HTTP 200 without sign-in).
- [x] Installable **APK**, linked from the README (a GitHub Release works).
      Downloaded from the README's link on 2026-12-15: `exit-1.0.1.apk`, SHA-256 `f9339b18…1980`, signed `CN=Exit`, same as the tested file.
- [x] **Demo video ≤ 3 minutes** (YouTube, Loom or X), viewable by anyone with the link, showing the wallet
      flow on a Seeker, an Android device, or an emulator with the Fake Wallet.
      https://youtu.be/48ZTtkyfpqI (YouTube, Unlisted), linked from the README. 2 min 35 s, recorded on a Galaxy S23+;
      plays for a visitor who is not signed in (checked 2026-12-15).
- [x] **README** containing:
  - [x] setup steps (followed in a fresh clone, `phase-6.3-checks.txt`)
  - [x] `.env.example` (no real keys): `mobile/.env.example`, `api/.dev.vars.example`
  - [x] a short **"How CoinGecko API is used"** section
  - [x] a short **"How Solana Mobile is used"** section
  - [x] two to four screenshots or GIFs (four)
- [x] CoinGecko attribution visible in the app wherever its data appears.
- [ ] A post about the project on X tagging @coingecko_api and @superteam (and @solanamobile for this track).
      On the Builder Kit's "Before you submit" list; the listing has it as "Build in public". The owner posts.
- [ ] Submission form on the listing page filled in by the owner. Text ready in `SUBMISSION_TEXT.md`.

## Judging criteria

1. **Usefulness** — a real problem for a specific user; would someone use it next week?
2. **CoinGecko data at work** — the data drives the product and is used well.
3. **Execution** — works end to end on a judge's device.
4. **Solana integration** — meaningful use through MWA or Seeker Connect: wallets, payments, programs or onchain data.
5. **Design and demo** — clear mobile UX and a clear 3-minute story.

Track lens: *does it only make sense on a phone, and does the wallet flow work when a judge installs the APK?*
Bonus: Seeker-specific features (SKR, Seeker Genesis Token) and a project ready to submit to the dApp Store.

## Not considered for prizes

Web apps or wrapped web apps · a wallet flow that fails on the judge's device · integrations claimed in the
README but not in the code · a re-skinned template · slides, mock-ups or concept videos · leaked API keys ·
fabricated results · one project in several tracks.

## Recommended by the organisers

- Connect and sign with the **Fake Wallet** before writing feature code.
- Build in public: post progress on X tagging `@solanamobile`, `@coingecko_api`, `@superteam`.
  (Posting is the owner's action; Claude drafts text only when asked and never posts.)

## Prizes (for reference)

1st $3,000 USDC + 3 Seekers + 1-year Analyst plan · 2nd $2,000 + 2 Seekers + 1-year plan ·
3rd $1,250 + 1 Seeker + 1-year plan · 4th and 5th: 1 Seeker + 6-month plan. KYC with Solana Mobile before payout.

## Pre-submission test script (run on a phone that has never had the app)

1. Install the release APK from the GitHub Release link. It opens without a dev server.
2. With **no wallet app installed**: the app explains what to install and still offers sample wallets.
3. Install the Fake Wallet (`npx solana-mobile@latest device install fakewallet`). Connect → approve → sign in.
   No crash on decline or cancel. Repeat with a real wallet (the owner approves).
4. Empty wallet path: sample wallet opens, token detail loads, data is attributed to CoinGecko.
5. Alarms tab → **Send test alarm** → lock the phone → the alarm rings, shows over the lock screen, speaks.
6. Real wallet path (owner's device): a small real exit completes and the explorer link opens.
7. Airplane mode: screens show cached data or a clear offline state, never a blank screen or a crash.
8. Search the APK for secrets: `strings` / unzip + grep for the CoinGecko key prefix and any `KEY=`/`SECRET` values → none.
9. Repository: `git log -p` grep for keys → none. `.env.example` has placeholders only.

### Results

All on the S23+, 2026-12-15. "1.0.0" is the first published `exit-1.0.0.apk` (`12cc8988…0311`), downloaded from the release
and installed after removing Exit from the phone. "1.0.1" is the fix of D-059 (`f9339b18…1980`), installed over it and
published the same day as Release v1.0.1, which the README links to. Phase 6.1 ran the same script on an earlier signed build.

| Step | 1.0.0 | 1.0.1 (the linked APK) |
|---|---|---|
| 1 Fresh install | ✅ `phase-6.5-first-launch.png` | installed as an update, opens |
| 2 No wallet app (wallets switched off) | ✅ `phase-6.5-no-wallet.png` | not repeated |
| 3 Connect, decline | ✅ `phase-6.5-connect-declined.png`; a declined connect is asked twice | ✅ connect |
| 3 Sign in | ❌ **fails after more than ~5 s in the wallet** (D-059) | ✅ Fake Wallet 19 of 19, Phantom once, `phase-6.5-sign-in-after-wallet.txt` |
| 4 Sample wallet, token detail | ✅ `phase-6.5-sample-token.png` | not repeated |
| 5 *Send test alarm*, locked phone | not run; a simulated alarm rang (6.4) | ✅ rang after ~1 s, spoke, `phase-6.5-alarm-lock-screen.png` |
| 6 Real sale | ✅ Phantom, finalized (`phase-6.4-real-exit-explorer.png`) | ✅ Phantom, network cut while signing, finalized (`phase-6.5-real-sale-sold.png`) |
| 7 Airplane mode | ✅ `phase-6.5-offline-portfolio.png`, `phase-6.5-offline-token.png` | not repeated |
| 8 Secrets in the APK | ✅ | ✅ |
| 9 Secrets in the repository | ✅ full history | ✅ |
