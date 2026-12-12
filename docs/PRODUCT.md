# Exit — Product Spec

> Status: approved for build (hackathon scope). Owner: Salman. Last updated: 2026-12-12.
> This file says **what** we build and **why**. How it is built lives in `ARCHITECTURE.md` and `DATA.md`.
> How it looks lives in `DESIGN.md`. The order of work lives in `ROADMAP.md`.

## 1. One-liner

**Exit shows what your Solana tokens are really worth if you sell right now, and wakes you up when the way out is closing.**

Every wallet and tracker shows *paper value* (price × balance). For thinly traded ("long tail") tokens that
number is fiction: selling moves the price, and sometimes there is nobody to sell to. Exit puts the
*exit value* next to the paper value, explains the gap, watches the liquidity behind every position, and
gets the user out in one signed transaction when it matters.

## 2. Context: the hackathon

- Track: **Long Tail — Seeker Mobile Apps with CoinGecko Data** (Superteam Earn, sponsors CoinGecko API + Solana Mobile).
- Full rules snapshot and submission checklist: `SUBMISSION.md`.
- What judges score: usefulness, CoinGecko data at work, execution (they install the APK and run the
  connect + sign flow themselves), Solana integration through Mobile Wallet Adapter, design and a 3-minute demo.
- Track lens: *does it only make sense on a phone, and does the wallet flow work on a judge's device?*
- Bonus: Seeker features (SKR, Seeker Genesis Token) and being ready for the Solana dApp Store.
- **Out of scope until after the hackathon: any monetization (fees, subscriptions, ads).** Do not add it.

## 3. The user

**Primary user — the long-tail holder.** Holds 5–30 Solana tokens in a self-custody wallet, mostly small
caps and memecoins, positions from $20 to $20,000. Checks the phone many times a day. Audience is global;
the app is English-only and USD-denominated in v1.

Their problems (from 4,961 one-to-three-star Google Play reviews of 14 crypto apps, pulled 2026-12-12, and
from what other entrants are building):

| Problem | Evidence | What Exit does |
|---|---|---|
| "My portfolio says $4,000 but I can't get $4,000 out." Sells fail, slip, or dump the price. | 81 reviews on failed swaps/slippage/fees, 28 on rugs and "can't sell" | Exit value next to paper value for every holding |
| Alerts arrive late or never; one silent push is easy to miss. | 62 reviews; the most-liked complaint in the whole set (118 likes) mourns removed spoken alerts | Alarm-grade alerts: loud, full-screen, spoken |
| No warning before a rug; wallets drained "overnight". | 130 reviews mention scams or drained wallets | Liquidity alarm on tokens you already hold |
| Trackers hide total profit and loss. | 85-like review on a major wallet | Realized and unrealized PnL per token |
| Widgets are broken or capped. | 50 reviews | A home-screen widget that shows the two numbers that matter |

**What Exit is not:** a token scanner you use *before* buying (at least five other entries do that), a price
alert app, or a trading terminal. Exit is about positions you **already hold**.

**Secondary user — the hackathon judge.** May connect an empty wallet or the Fake Wallet. Must still see
the full product within 60 seconds. This is why sample wallets, watch mode and the test alarm exist (§6.8).

## 4. Core concepts (use these exact terms in UI and code)

| Term | Meaning |
|---|---|
| **Paper value** | `balance × current price`, in USD. What every other app shows. |
| **Exit value** | Estimated USD received if the whole position were sold now. An *estimate* from pool liquidity (CoinGecko). See `DATA.md` §3. |
| **Exact quote** | The real routed amount from the swap aggregator for a specific sell size. Fetched only on the Exit screen. |
| **Exit gap** | `(paper − exit) / paper`, as a percent. The cost of leaving. |
| **Grade** | A label for the gap: **Liquid** (< 1%), **Thin** (1–5%), **Tight** (5–20%), **Trapped** (≥ 20%), **No exit** (no usable pool, or sell blocked). A token without a price is shown as **Unpriced** instead of a grade. Exact boundaries: `DATA.md` §3. |
| **Door signals** | The facts that explain a grade: liquidity and its trend, sell pressure, holder concentration, mint/freeze authority, honeypot flag, CoinGecko trust score. |
| **Alarm** | A rule on one token that fires a notification. Has a **level**: Silent, Push, or Alarm. |
| **Alarm level "Alarm"** | Full-screen, loud, spoken, like an alarm clock. The signature feature. |
| **Watch mode** | Read-only view of any wallet address, no signing. |
| **Sample wallet** | A curated public wallet used for demos when the connected wallet is empty. |

Never call exit value "guaranteed", "real" or "actual". Always "estimated", and say what it is based on.

## 5. Principles

1. **Two numbers first.** Paper and exit are always shown together. Never show paper value alone.
2. **Explain, don't score.** Say "Top 10 wallets hold 61%" rather than "Risk: 73/100". Plain language.
3. **Never hold keys, never auto-sell.** Exit only ever asks the wallet to sign what the user confirmed.
4. **Honest estimates.** Every estimate is labelled, with its inputs one tap away and a timestamp.
5. **An alarm must be earned.** Few, meaningful alarms. Every alarm states what happened, by how much, over how long.
6. **Works for an empty wallet.** No dead ends; there is always something to explore.
7. **CoinGecko is credited wherever its data appears.**

## 6. Features (v1 = hackathon build)

Priority: **P0** = required for submission, **P1** = strongly wanted, **P2** = only if everything else is done.

### 6.1 Connect and sign in — P0
- Connect a wallet through Mobile Wallet Adapter (any MWA wallet, the Seeker's built-in wallet, the Fake Wallet).
- Sign in by signing a Sign-In-With-Solana message. No transaction, no cost. This proves ownership so the
  backend can attach alarms to the wallet. **This is the connect + sign flow judges will run.**
- Session persists across app restarts. Disconnect from Settings.
- Show the `.skr` name instead of the address when the wallet has one (P1).

### 6.2 Portfolio — P0
- Header: total **paper value**, total **exit value**, total exit gap. Updated time.
- List of holdings sorted by paper value: icon, symbol, balance, paper value, exit value, grade chip, alarm state.
- Toggle to hide dust (paper value under $1) — on by default. Unpriced tokens grouped at the bottom.
- Pull to refresh. Loading, empty, error and offline states for everything.
- SOL and stablecoins are shown with grade **Liquid** and no door signals.

### 6.3 Token detail — P0
- Hero: paper vs exit for this position, the gap, the grade.
- **Why** section (door signals), each a single plain sentence with the number:
  liquidity across pools and its 1 h / 24 h change; sells vs buys in the last hour; top-10 holder share and
  the user's rank if listed; mint authority; freeze authority; honeypot flag; CoinGecko trust score.
- Price chart (24 h and 7 d).
- Pools list: DEX, pair, liquidity, 24 h volume.
- Your PnL on this token: realized and unrealized (P1).
- Alarm rules for this token (§6.5).
- Primary button: **Exit** (§6.4). In watch mode and sample wallets it is replaced by a one-line explanation (§6.8).

### 6.4 Exit (sell) — P0
- Choose amount: 25 / 50 / 100 % (default 100). Output: USDC (default) or SOL.
- Fetch an **exact quote**: you receive, price impact, minimum received, route, fees (the network fee and the
  aggregator's own fee; Exit adds none). Compare against paper value.
- If impact is above 15%, show a clear warning and offer "sell 25% instead".
- Confirm → the wallet signs through MWA → the transaction is submitted → pending → success (amount received, link to explorer) or
  a specific failure message with retry.
- Mainnet only. Never signs anything the user has not just seen.

### 6.5 Alarms — P0
Rule types (per token):
1. **Liquidity drop** — total pool liquidity falls by ≥ X % within Y minutes. Default: 25 % in 15 min.
2. **Exit gap** — exit gap rises above X %. Default: off.
3. **Price drop** — price falls ≥ X % from its highest point in the last Y minutes (checked once a minute). Default: off.
4. **Liquidity removed** detail — when a liquidity-drop alarm fires on a DEX whose removal events are available
   (PumpSwap, Meteora DAMM v2), the alarm also says how much was removed (P1).

Levels: **Silent** (in-app history only), **Push** (normal notification), **Alarm** (full-screen, loud, spoken).

- On first sign-in, Exit offers to arm rule 1 at level Alarm for the user's top holdings by paper value
  (up to the slot limit) with one confirmation. The user can change or remove them at any time.
- Slot limit: 3 tokens; **10 for verified Seeker owners** (Seeker Genesis Token). Reason: every armed token
  costs data calls, and the Genesis Token is one-per-device proof that keeps slots from being farmed.
- Alarms tab: armed rules, history of fired alarms, and a **Send test alarm** button.

### 6.6 The alarm experience — P0
- Arrives even if the app is closed. Shows over the lock screen.
- Plays a loud alarm sound; with the user's permission it breaks through silent / Do Not Disturb.
- Speaks one sentence, e.g. "Warning. Liquidity for WIF fell 34 percent in 6 minutes. Exit value is now 1,240 dollars."
- Screen content: what happened, paper vs exit now, and three actions: **Exit now**, **Snooze 15 min**, **Dismiss**.
- "Exit now" opens the Exit screen for that token with 100 % preselected.
- Settings shows a **delivery health check**: notifications allowed, alarm channel not muted, Do Not Disturb
  access, battery optimization — each with a fix button.

### 6.7 Home-screen widget — P1
- Small widget: total paper value, total exit value, gap; the single worst-graded holding.
- Shows the last known numbers with a timestamp, never a blank "Loading".
- Tap opens the app (worst holding opens its token detail).

### 6.8 Explore without funds — P0
- **Sample wallets:** two or three curated public addresses holding long-tail tokens. One tap from the welcome
  screen and from any empty state.
- **Watch mode:** paste any Solana address (or `.skr` name, P1) to view it read-only.
- **Test alarm:** fires the full alarm experience on demand.
- In these modes Exit and alarm creation are disabled with a one-line explanation.

### 6.9 Seeker features — P1
- Detect the Seeker Genesis Token → "Seeker verified" badge and the larger alarm slot limit.
- SKR is pinned at the top of the portfolio when held, with its own exit value like any token.
- `.skr` names displayed and accepted as input.
- Release build prepared to dApp Store requirements (not necessarily submitted).

### 6.10 Settings — P0
Wallet and session, Seeker status, delivery health check, alarm sound and voice on/off, hide-dust toggle,
sample wallets, data attribution ("Data by Coingecko API"), version, open-source licences.

## 7. Explicitly out of scope for v1

Monetization of any kind · iOS · chains other than Solana · buying tokens · limit orders, stop-losses or any
automatic selling · custody · accounts with email/password · social features · tax reports · fiat on/off-ramp ·
languages other than English · currencies other than USD · tablets and foldable layouts.

If a session is tempted to add one of these, stop and ask the owner.

## 8. Key flows

**First run (real wallet).** Welcome → Connect wallet → wallet app approves → Sign in (sign message) →
notification permission prompt with a one-screen explanation → Portfolio loads → one-tap offer: "Arm liquidity
alarms on your top 3 holdings?" (nothing is armed until the user confirms, §6.5).

**First run (judge with empty wallet).** Welcome → Connect → Sign in → Portfolio is empty → "This wallet has
no tokens yet. Explore a sample wallet" → sample portfolio → token detail → Alarms tab → Send test alarm.

**The moment that matters.** Liquidity on a held token falls 30 % in 8 minutes → backend detects it → alarm
rings and speaks → user taps Exit now → exact quote → confirm → wallet signs → sold to USDC.

## 9. How each judging criterion is met

| Criterion | Where it shows |
|---|---|
| Usefulness | Paper vs exit on every holding; alarms on what you already hold |
| CoinGecko data at work | Wallet balances and PnL, token pools and liquidity, buy and sell counts, top holders, token security info, OHLCV — the product does not exist without them |
| Execution | Connect + sign-in works with any MWA wallet incl. Fake Wallet; sample wallets and test alarm make everything reachable |
| Solana integration | MWA authorize, Sign-In-With-Solana, signing a real swap transaction; SGT check; `.skr` names |
| Design and demo | Two-number design language; the alarm is a demo moment |
| Only on a phone | Alarm over the lock screen with sound and speech; home-screen widget; biometric wallet signing |

## 10. Three-minute demo story (draft)

1. (0:00) "Your wallet says $4,200. Could you actually get $4,200?" Open a normal wallet, then Exit.
2. (0:20) Connect + sign in on the phone. Portfolio: paper $4,200, exit $3,050.
3. (0:50) Open the worst holding: Trapped, 38 % gap. Read the door signals.
4. (1:30) Alarm fires (test alarm or a prepared scenario): the phone rings and speaks on the lock screen.
5. (2:00) Exit now → exact quote → wallet signs → sold. Explorer link.
6. (2:35) Widget on the home screen. Seeker badge. "Data by CoinGecko. Built for Seeker."

## 11. Success checks before submission

- A new user with the Fake Wallet reaches a populated screen in under 60 seconds.
- Portfolio for a 20-token wallet renders in under 3 seconds on a mid-range phone after first load.
- A test alarm rings on a locked phone with the app swiped away from recents. (An app that was **force-stopped**
  in system settings receives nothing until it is opened again — an Android rule, stated in the README.)
- A real mainnet exit of a small position completes end to end.
- No API key exists anywhere in the APK or the repository.
- CoinGecko attribution is visible on every screen that shows its data.
