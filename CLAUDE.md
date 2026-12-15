# Exit — rules for every Claude session

Exit is an Android app for the Solana Seeker (Expo React Native) that shows what a token position is really worth
if sold now ("exit value") next to its paper value, explains why, raises a loud alarm when liquidity leaves, and
sells in one flow. It is an entry for the Superteam Earn hackathon "Long Tail: Seeker Mobile Apps with CoinGecko
Data" (submission closes **2026-12-15 23:59 UTC**).

## The owner

- The owner is **not a developer**. They drive the project by typing `Kerjakan tahap X.Y`.
- **Talk to the owner in Indonesian**, in plain words, without jargon. Explain what changed in terms of what they
  can see on the phone.
- **Everything written into the repository is English**: code, comments, docs, commit messages, UI copy.
- Never ask the owner to check something you can check yourself. Ask them only for what only they can do
  (accounts, passwords, approvals, taps inside a wallet app) and give numbered, click-by-click steps.

## Documents (read before you act)

| File | Holds | Read it when |
|---|---|---|
| `docs/ROADMAP.md` | phases, in order, with "Done when" checks | every session — the requested phase |
| `docs/PROGRESS.md` | status, blockers, facts found during the build | every session — first |
| `docs/PRODUCT.md` | what we build and why, terms, features, out of scope | anything user-facing |
| `docs/DESIGN.md` | tokens, components, screens, copy rules | any UI work |
| `docs/DATA.md` | CoinGecko endpoints, exit-value maths, alarm rules, API contract | any backend or data work |
| `docs/ARCHITECTURE.md` | stack, folders, flows, security, build and release | any code |
| `docs/DECISIONS.md` | why things are this way; unverified items | before changing an approach |
| `docs/SUBMISSION.md` | hackathon rules and final test script | Phase 6 and any rule question |

The docs are the specification. If code and docs disagree, stop and resolve it: fix the code, or change the doc
**with** a `DECISIONS.md` entry in the same commit. Never drift silently.

## Session workflow — when the owner says `Kerjakan tahap X.Y`

1. Read `PROGRESS.md`, then phase X.Y in `ROADMAP.md`, then everything under its **Read first**.
2. Check the phase's prerequisites and **Owner does** items. If one is missing, stop and tell the owner exactly
   what to do. Do not work around a missing prerequisite. If a phase that comes earlier in the **build order**
   (`ROADMAP.md` → Milestones; it is not plain number order) is not ✅, say so and ask.
3. Refresh the code graph (`index_repository`) once the repository has code.
4. Read the **current** documentation of every library the phase touches (see "Docs first").
5. State the plan in 3–6 lines, then build **only this phase**.
6. Verify every **Done when** check yourself — commands, tests, and the app on the physical phone.
7. Update `PROGRESS.md` (status, date, notes, facts discovered, owner to-dos) and `DECISIONS.md` if needed.
8. Run the checks (`npm run check` in each touched project, `scripts/check-secrets.sh`) and commit.
9. Report in Indonesian: **Selesai** (what now works) · **Bukti** (screenshot or result) ·
   **Yang perlu Anda lakukan** (if anything) · **Tahap berikutnya** (the next prompt to type).

Stop and ask instead of pushing on when: a check still fails after two genuine attempts; the fix needs a
different library or approach than the docs say; something costs money; something deletes data or touches phone
settings; or the phase turns out much larger than one session (propose a split).

## Hard rules

1. **Secrets never enter the repository or the APK.** All third-party keys (CoinGecko, RPC, Jupiter, Firebase
   service account, session secret) live only in Cloudflare Worker secrets. A leaked CoinGecko key disqualifies the
   entry. Never print, log, commit or paste a secret; never ask the owner to paste one into chat — they run
   `wrangler secret put NAME` in their own terminal. `api/.dev.vars` holds placeholders only; never open a file
   under `~/keys/`. The app's only variable is `EXPO_PUBLIC_API_URL`.
2. **The app calls only our backend.** No CoinGecko, Jupiter or RPC-provider URL anywhere under `mobile/`.
3. **CoinGecko attribution** ("Data by Coingecko API") on every screen that shows its data. Use `<CoinGeckoAttribution />`.
4. **The backend computes, the app renders.** Exit value, grades, signals and alarm text come from `api/src/domain`.
   The app never does arithmetic on money; it formats with `src/lib/format.ts`.
5. **Wallet safety.** The app never holds keys and never signs without the user. Claude never performs or approves
   a real trade, and never taps "approve" in a real wallet app — the owner does (D-013). The Fake Wallet is a
   test wallet without funds; Claude may operate it (D-015).
6. **Physical phone only.** Test on the Redmi 10C (`adb -s ee0761e9`, arm64-v8a) or the owner's Galaxy S23+.
   Never create or boot an emulator or download system images. Ask before uninstalling an app, clearing its data
   or changing a phone setting. If no phone is connected or it is `unauthorized`, ask the owner.
7. **Stay inside the requested phase, and build all of it.** No extra features, refactors or dependency
   upgrades; good ideas go into `PROGRESS.md`, not into the code. Never drop, shrink or skip a feature or a
   check to save time (D-019) — if time is short, say so and let the owner decide.
8. **No monetization** of any kind (fees, paywalls, ads, analytics SDKs) until the owner says the hackathon is over.
9. **Keep the official template's choices.** `@solana/kit` (never `@solana/web3.js`), wallet-ui MWA hooks, Uniwind,
   HeroUI Native, React Query, nanostores, MMKV. Do not swap or add a library that duplicates one of them.
   Do not install `heroui-native-pro` (paid).
10. **Never hand-edit `mobile/android/`.** It is generated. Native changes go through config plugins in
    `mobile/plugins/` or local modules in `mobile/modules/`.
11. **Honest numbers and honest claims.** Exit value is an estimate and is labelled so. Never fake data, a result or
    a passing check — in the app, the README or a report to the owner. Simulated alarms are labelled "simulated".
12. **Nothing public without the owner's yes**: creating or publishing the GitHub repository, pushing, releases,
    posts, form submissions.

## Docs first (your memory of these libraries is older than the versions in use)

The stack is from late 2026 (Expo SDK 58, React Native 0.88, HeroUI Native 1.1, Uniwind, `@solana/kit` 8,
Jupiter Swap API v2). Before writing code against a library, read its current docs:

| Topic | Source |
|---|---|
| HeroUI Native | live docs at `heroui.com/docs/native/…` (the local `heroui-native` skill is outdated about bottom sheets — now `@lodev09/react-native-true-sheet` — and colours — now oklch) |
| Uniwind / Tailwind v4 | `docs.uniwind.dev` |
| Expo SDK, router, notifications, modules | `docs.expo.dev` (SDK 58) |
| Solana Mobile, MWA, Seeker | skills `solana-mobile`, `solana-mobile-wallet`, `seeker-genesis-token`, `seeker-domains`, `solana-mobile-publishing`; `docs.solanamobile.com` |
| CoinGecko | skill `coingecko`, MCP `coingecko-docs` (docs) and `coingecko` (live checks) |
| Jupiter | `developers.jup.ag/docs` |
| Cloudflare Workers, D1, wrangler | skills `wrangler`, `workers-best-practices` |
| Phone interaction | argent MCP tools; skills `argent-react-native-app-workflow`, `argent-device-interact` |

If the docs contradict `ARCHITECTURE.md` or `DATA.md`, trust the live docs, verify with a small test, and record
the correction in `DECISIONS.md`. Items marked **UNVERIFIED** in the docs must be tested in the phase that first uses them.

## Stack (do not change versions without a `DECISIONS.md` entry)

- **mobile/** — Expo SDK 58 · React Native 0.88 (New Architecture, Hermes, React Compiler on) · TypeScript strict ·
  expo-router (typed routes) · HeroUI Native + Uniwind + Tailwind v4 · TanStack Query · nanostores · MMKV ·
  expo-secure-store · `@solana/kit` · `@wallet-ui/react-native-kit` · zod · expo-notifications ·
  react-native-android-widget · react-native-wagmi-charts. **Development builds only — Expo Go does not work.**
- **api/** — Cloudflare Worker · Hono · zod · D1 (SQL migrations) · cron every minute · vitest.
- Install native/Expo packages with `npx expo install`, pure JS with `npm i`. A new native module needs a rebuild.
- Never bump React Native past what Expo SDK 58 pins (npm "latest" is newer and will break the build).

## Layout

```
CLAUDE.md  README.md  docs/  scripts/
mobile/   src/app/            routes only — thin files, default export required by expo-router
          src/features/<f>/   <f>-feature-<name>.tsx (screens) · ui/<f>-ui-<name>.tsx · data-access/use-<name>.ts · util/
          src/components/     shared UI built on HeroUI Native
          src/lib/            api client, generated contract, format, copy, storage, query keys
          plugins/  modules/exit-alarm/  assets/
api/      src/index.ts        wiring only
          src/routes/  src/domain/ (pure, no I/O)  src/services/ (I/O)  src/poller/  src/db/  src/lib/  src/config/
          src/contract.ts     zod schemas — the API contract (source of truth)
          migrations/  test/
video/    Remotion demo video (D-058): src/ (code-drawn S25 frame, chapters) · public/recordings/ (git-ignored)
```

Dependency direction: `app → features → components → lib` and `routes|poller → services|db → domain`.
`domain` imports nothing with side effects. Features talk to each other only through a feature's public files.
`mobile/src/lib/api/contract.ts` is generated by `npm run sync:contract` — never edit it by hand.

## Commands (they exist from Phase 0.2 / 0.4 onward)

```bash
source scripts/env.sh                         # ANDROID_HOME and JAVA_HOME — before any Android build
cd mobile && npm run dev                      # Metro for the dev build (JS-only changes: reload)
cd mobile && ANDROID_SERIAL=ee0761e9 ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a npm run android
cd mobile && npm run check                    # tsc + eslint + prettier check + unit tests
cd api && npm run dev                         # local Worker with .dev.vars
cd api && npm run check                       # tsc + eslint + vitest
cd api && npm run deploy                      # wrangler deploy
cd api && npm run sync:contract               # after any change to api/src/contract.ts
scripts/check-secrets.sh                      # before every commit and every release build
```

Do not stop a Metro server the owner started. Delete regenerable build folders when disk is tight.

## Code style

- Prettier as shipped by the template: no semicolons, single quotes, trailing commas, width 120. ESLint clean.
- TypeScript strict. No `any`, no `@ts-ignore`, no non-null `!` without a comment saying why it is safe.
- File names kebab-case. Named exports and `export function Component()`; default exports only in `src/app/**`.
- Imports through `@/…`. HeroUI through granular paths (`heroui-native/button`), never the root import.
- React Compiler is on: do not add `useMemo` / `useCallback` / `memo` by hand unless a measured problem needs it.
- Styling with `className` and theme tokens; merge with `cn`. No hex or rgb colours in components. `onPress`, not `onClick`.
- All user-facing strings in `src/lib/copy.ts` or a feature's `*-copy.ts`. Sentence case, no emoji, no hype, no advice.
- Every data view has four states: loading (skeleton), empty, error with retry, offline/stale.
- Network only through `src/lib/api/client.ts`; one React Query hook per endpoint; parse every response with zod.
- Unknown values render as an en dash — never `0`, `NaN`, `null` or `undefined`.
- Solana: Kit RPC calls end with `.send()`; lamports and raw amounts are `bigint` / integer strings; `polyfill.js`
  stays the first import in `index.js`.
- Backend: routes validate with zod and stay thin; SQL only in `src/db`; upstream calls only in `src/services`
  through the rate-limited clients; pure logic in `src/domain` with unit tests; errors as
  `{ error: { code, message } }`; never trust a wallet address from the request body on authenticated routes.
- Comments explain *why*, not *what*. No dead code, no commented-out code, no TODO without a phase number.

## Testing and "done"

A phase is done only when all its **Done when** checks pass **and**: `npm run check` is green in each touched
project · new pure logic has unit tests · UI changes were seen working on the physical phone (screenshot kept) ·
no secret in the diff · `PROGRESS.md` updated · committed. If something could not be verified, say exactly what
and why — never report it as done.

## Git

- Branch `main`, small commits, message `type(scope): summary` (`feat`, `fix`, `chore`, `docs`, `test`;
  scope `mobile`, `api`, `docs`, `repo`) with a `Phase: X.Y` line in the body.
- Commit at the end of every phase at least. Never commit `mobile/android`, `.env`, `.dev.vars`,
  `google-services.json`, keystores or build output. Never rewrite history or force-push. Push only when asked.
