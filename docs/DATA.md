# Exit — Data Spec

> What data Exit uses, how exit value and alarms are computed, and the contract between the app and our backend.
> Facts about CoinGecko here were verified against the live API and docs on 2026-12-12 (see `DECISIONS.md` D-010).
> **Before changing a CoinGecko call, re-check the endpoint with the `coingecko-docs` MCP tools — do not trust memory.**

## 1. CoinGecko basics

- Base URL `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`. **Only the backend calls it.**
- Solana network id: `solana`. Onchain endpoints live under `/onchain`. Their numbers are **decimal strings in USD**;
  parse with care and treat `null` as "unknown", never as zero.
- Quota: 500 requests/min, **500,000 credits/month** (about 11.5 calls/min sustained).
  1 credit per HTTP 200 **regardless of batch size**. 4xx/5xx cost no credit but count toward the per-minute limit.
- Error envelope: `{"status":{"timestamp","error_code","error_message"}}`. The body and headers of a 429 are
  **not verified**; treat any 429 as "back off with jitter, do not retry immediately".
- Usage check: `GET /key` → `current_remaining_monthly_calls`.
- Access is Analyst-level until **2026-12-31**. Endpoints marked A+ below stop working on a lower plan.

## 2. Endpoint map

| # | Purpose | Endpoint (under `/onchain` unless noted) | Batch / page | CG cache | Plan | Our cache TTL |
|---|---|---|---|---|---|---|
| E1 | Wallet holdings with price, value, token-side reserve | `/wallets/{address}/balances?networks=solana&sort=value_usd_desc&per_page=100` | 100 / page | 10 s | A+ | 60 s per wallet |
| E2 | Realized / unrealized PnL per token | `/wallets/{address}/pnl?networks=solana&sort=total_buy_usd_desc&per_page=300` | 300 | 60 s | A+ | 5 min |
| E3 | Token data + top pool | `/networks/solana/tokens/multi/{addresses}?include=top_pools&include_composition=true` | **50** addresses | 10 s | paid | 60 s |
| E4 | Token security info | `/networks/solana/tokens/{address}/info` | single | 60 s | paid | 10 min |
| E5 | A token's pools | `/networks/solana/tokens/{address}/pools?include=dex` | 20 / page | 30 s | paid | 60 s |
| E6 | Pools state (reserves, balances, tx counts, volumes) | `/networks/solana/pools/multi/{addresses}?include=dex&include_composition=true&include_volume_breakdown=true` | **50** pools | 10 s | paid | poller: none; app: 30 s |
| E7 | Top holders | `/networks/solana/tokens/{address}/top_holders?holders=40` | 40 max | 60 s | A+ (beta) | 10 min |
| E8 | Token price chart | `/networks/solana/tokens/{address}/ohlcv/{timeframe}?aggregate=&limit=` | ≤ 1000 candles | 10 s | A+ | 60 s |
| E9 | Liquidity add/remove events | `/networks/solana/pools/{pool}/liquidity_events?kind=remove&per_page=20` | 50, cursor | none | A+ | none (on demand) |
| E10 | Batch prices incl. total reserve | `/simple/networks/solana/token_price/{addresses}?include_total_reserve_in_usd=true&include_24hr_price_change=true` | **100** addresses | none | paid | 30 s |
| E11 | Sample-token discovery | `/pools/megafilter?networks=solana&…` | 20 / page | 30 s | A+ | 1 h |
| E12 | Usage | `/key` (not under `/onchain`) | — | — | — | 5 min |

Known quirks (verified live):
- **E1** `total_reserve_in_usd` is the **token side only**, summed over all the token's pools. `balance` can be
  `null`; fall back to `balance_raw / 10^decimals`. `price_usd`/`value_usd` can be `null` (unpriced token).
- **E7** always pass `holders=40`. `holders=max` returned only 10 rows and `holders=41` returned HTTP 401.
- **E9** works only for DEX ids **`pumpswap`** and **`meteora-damm-v2`**; other DEXes return 400. No `since`
  parameter: fetch page 1 and stop at the last seen `id`. Pool-creation liquidity does not appear as an `add`.
  History starts May 2026. A `remove` was visible 19–59 s after its block time.
- **E6** `pool_fee_percentage` was `null` on every Solana pool sampled. `locked_liquidity_percentage` is a weak
  signal on Solana. `pool_created_at` is not the true pool age for old pools.
- **E2** returned empty `token_stats` for the wallets sampled on 2026-12-12; on 2026-12-13 it was populated
  (2,876 tokens for one wallet). It has no token filter: one page of 300 is read per wallet (D-033). Build the
  PnL block to tolerate an empty list.
- **E4, E5, E7, E8** answer 404 for a mint CoinGecko does not know; **E3** answers 200 with an empty `data`.
- **E5** has no `include_composition`; balances come from E6. Its default sort is not by reserve.
- Enterprise-only, **do not use**: `/onchain/tokens/multi?tokens=…` and `/onchain/simple/token_price/multi`.
- `is_honeypot` is a boolean **or the string `"unknown"`**. `no_honeypot` filtering is unsupported on Solana.

Pool fields we rely on (E3/E6 with `include_composition=true`): `reserve_in_usd`, `base_token_balance`,
`quote_token_balance`, `base_token_liquidity_usd`, `quote_token_liquidity_usd`, `base_token_price_usd`,
`price_change_percentage.{m5,m15,m30,h1,h6,h24}`, `transactions.{m5,…,h24}.{buys,sells,buyers,sellers}`,
`volume_usd.*`, and with `include_volume_breakdown=true` `buy_volume_usd`/`sell_volume_usd`/`net_buy_volume_usd`;
`relationships.dex.data.id`.

Token info fields (E4): `gt_score`, `gt_score_details`, `gt_verified`, `holders.count`,
`holders.distribution_percentage.{top_10,11_20,21_40,rest}`, `mint_authority`, `freeze_authority`, `is_honeypot`,
`developer_address`, `developer_holding_percentage`, `launchpad_details`.

## 3. Exit value

All of this lives in **one pure module on the backend** (`api/src/domain/exit-value.ts`) with unit tests.
The app never recomputes it.

Symbols: `V` = paper value of the position in USD. `R` = USD value of the token side of the liquidity.

### Level 0 — portfolio list (zero extra calls)
From each E1 row: `V = value_usd`, `R = total_reserve_in_usd`.

```
exit0 = V × R / (R + V) × (1 − FEE)        FEE = 0.003 (assumed default; CoinGecko exposes no fee)
gap   = (V − exit0) / V
```

Why: for constant-product pools at the same price, selling into several pools optimally equals selling into one
pool with the summed reserves. This is an estimate and is labelled so.

Special cases, in order:
1. `price_usd` or `value_usd` null → **Unpriced** (no exit value, grouped at the bottom, excluded from totals).
2. Native SOL, wrapped SOL and the stablecoin allowlist (USDC, USDT, PYUSD mints in `api/src/domain/known-mints.ts`) → exit = paper, grade **Liquid**.
   E1 reports native SOL with the System Program id `11111111111111111111111111111111` as its address (D-028).
3. `R` null or `R < 500` → **No exit**, exit value `0`, reason `no_liquidity`.
4. Otherwise the formula above.

Worked example (live data, 2026-12-12): a wallet held 1WIN worth `V = $1,488,606` against `R = $334,898`.
`exit0 ≈ 1,488,606 × 334,898 / 1,823,504 ≈ $273,400` before the fee, ≈ $272,575 after the 0.3 % fee →
gap ≈ 81.7 % → **Trapped** (a unit test in `api/test/exit-value.test.ts`, D-028).

### Level 1 — token detail (uses E5/E6 for up to the top 5 pools by reserve)
Per pool, by DEX id:

| Model | DEX ids | Formula | Confidence |
|---|---|---|---|
| Constant product | `pumpswap`, `meteora-damm-v2`, `raydium` (AMM v4) | `out_q = Q × x / (B + x) × (1 − FEE)` with real balances `B`,`Q` | high |
| Bonding curve | `pump-fun`, only when quoted in SOL | same, with virtual reserves added: `B + 279,900,000`, `Q + 30 SOL`; capped at the real `Q` | medium — offsets verified live in Phase 2.3 (D-033) |
| Concentrated | `orca`, `raydium-clmm`, `meteora` (DLMM) and any unknown id | constant-product estimate **at the pool price**: `B' = Q × quote price / token price` replaces the real `B`; capped at the quote-side balance | low — CoinGecko has no tick data (D-033: real balances of these pools do not reflect the price) |

**Which side is which.** In this document `B` / "token side" is the side of the pool that holds *our* token and
`Q` / "quote side" is the other side. CoinGecko's own `base_token_*` and `quote_token_*` fields do **not**
follow that: the token can be either one. Decide per pool by comparing `relationships.base_token.data.id`
(`solana_<mint>`) with the mint, and swap the fields when our token is CoinGecko's quote token. Unit tests must cover both orientations.

**Exit pools only.** A pool counts only when its other side is an *exit asset*: SOL, liquid-staked SOL (JitoSOL,
mSOL, bSOL, JupSOL, INF) or a stablecoin (`isExitAsset` in `known-mints.ts`). The top 5 pools are the 5 largest
*exit* pools by reserve. A token with no exit pool at all, or whose exit pools pay out less than $500, has **no
exit** at this level; exit pools without usable numbers fall back to Level 0 (D-033).

Split the sell across pools in proportion to quote-side USD liquidity. `exit1 = Σ out_q × quote price`, never more
than the paper value. Confidence is the weakest model among pools that carry ≥ 10 % of the sell.
`GET /tokens/:mint` returns the result as `position`, `grade`, `confidence`, `method` and `pools[]` (§6).
The list of DEX ids per model lives in `api/src/domain/dex-models.ts`; unknown ids default to *concentrated*.

### Level 2 — Exit screen
The **exact quote** from the swap aggregator for the chosen amount (see `ARCHITECTURE.md` §Exit swap).
It replaces the estimate on that screen. If it differs from Level 1 by more than 10 %, log the pair for tuning.

### Grades

| Grade | Condition |
|---|---|
| `liquid` | gap < 1 % |
| `thin` | 1 % ≤ gap < 5 % |
| `tight` | 5 % ≤ gap < 20 % |
| `trapped` | gap ≥ 20 % |
| `no_exit` | no usable liquidity, or `is_honeypot === true` |
| `unpriced` | no price |

Portfolio totals: `paperTotal = Σ V` and `exitTotal = Σ exit` over priced holdings; `no_exit` contributes 0 to exit.
The totals include dust that the response leaves out, so the hide-dust switch never changes the two numbers (D-028).

## 4. Door signals

Each signal is `{ id, tone: 'good'|'neutral'|'warn'|'bad', value, params }`; the app owns the sentence templates.

| id | Source | Tone rule |
|---|---|---|
| `liquidity` | Σ quote-side USD of tracked pools; change vs our stored samples 1 h / 24 h | bad if under $500 or 1 h change ≤ −25 %, warn ≤ −10 %, neutral while no samples exist, else good |
| `sell_pressure` | E6 `transactions.h1` buys vs sells, and net buy volume | bad if sells ≥ 3 × buys and ≥ 20 sells, else neutral |
| `holders_top10` | E4 `distribution_percentage.top_10` | bad ≥ 70 %, warn ≥ 40 % |
| `your_rank` | E7 list contains the wallet → rank | neutral |
| `mint_authority` | E4 | bad if not `"no"` |
| `freeze_authority` | E4 | bad if not `"no"` |
| `honeypot` | E4 `is_honeypot` | bad if `true`; hidden if `"unknown"` |
| `trust_score` | E4 `gt_score` | bad < 30, warn < 50 |
| `dev_holding` | E4 `developer_holding_percentage` | warn ≥ 10 % |

Thresholds are constants in `api/src/domain/signals.ts`. Changing one requires a `DECISIONS.md` entry.
A signal whose fact is unknown is left out, never guessed. Facts below every threshold are `good`
(`your_rank` is always neutral). SOL and the stablecoins carry no signals.

## 5. Alarm detection

**Primary detector: the pool poller.** Every 60 s the backend takes all *watched pools* (the top ≤ 2 pools by
reserve of every token that has an enabled alarm rule), calls **E6** in batches of 50, stores a sample
`(pool, ts, quote_balance, quote_liquidity_usd, price_usd, token_side_usd)` and evaluates rules against the
stored window (`token_side_usd` lets `exit_gap` compare this minute's gap with the previous one).

| Rule | Evaluation |
|---|---|
| `liquidity_drop` | Σ quote-side liquidity of the token's watched pools now vs the **maximum** sample inside the window ≥ threshold %. Uses `quote_token_balance` (token units) as well as USD so a falling SOL price alone does not fire it: past balances are valued at today's quote price (D-043). |
| `exit_gap` | Level-0 gap for the owner's position, recomputed with the current token-side reserves of the watched pools and the position snapshot (`alarm_rules.balance`, `ARCHITECTURE.md` §4.2), crosses the threshold upward. |
| `price_drop` | Price now vs the **maximum** stored sample inside the window ≥ threshold % (the same method as `liquidity_drop`). While fewer samples than the window exist, fall back to the pool's `price_change_percentage` (m5 / m15 / h1). Moves that start and end inside one 60-second sample are not seen. |
| `liquidity_removed` (P1) | After a `liquidity_drop` candidate on a `pumpswap`/`meteora-damm-v2` pool, call **E9** once to attach "who removed how much" to the alarm. Never polled continuously. |

Rules of the poller:
- **Debounce:** a rule that fired cannot fire again for 30 minutes, or while snoozed. After a firing the window
  starts at that firing (D-050): the peak before a fall that already rang is not compared again, so one fall rings
  once even with a 60-minute window.
- **Confirm:** a `liquidity_drop` must hold on two consecutive samples unless the drop is ≥ 50 % (fire at once).
- **Missing data:** a pool missing from a response is "unknown", not "zero". Never fire on missing data.
- **Sample retention:** per pool, the last 60 one-minute samples plus the one that holds the value at the window's
  start, and the last 26 hourly samples; older ones are dropped. Samples of a token that is no longer watched are
  deleted on the next run, so re-arming it starts clean (D-050).
- **No alarm on what a sale pays out:** native SOL, wrapped SOL and the stablecoin allowlist have no exit pool to
  watch; `POST /alarms` refuses them with 400 `not_alarmable` (D-050).
- **Fan-out:** one alarm event per (rule, firing); delivered to every device of the wallet.

Known limits (state them honestly in the README): 60-second sampling can miss a drain that completes and is
exploited within one minute; data for DEXes without E9 is detected by reserve diff only.

### Credit budget (must stay under 500,000 / month)

| Consumer | Calls | Monthly credits |
|---|---|---|
| Poller, `ceil(pools / 50)` calls per minute — **hard cap 150 watched pools** (D-018) | 3 / min | 129,600 |
| App traffic through the proxy (cached) — budget | — | 200,000 |
| Poller pool lists, E5 once an hour per armed token, at the 75-token cap (D-043) | 75 / h | 54,000 |
| Sample wallets warm-up, usage checks, E9 confirmations, E1 before firings | — | 20,000 |
| **Headroom** | | 96,400 |

Guards, all in `api/src/services/coingecko.ts`:
- Token-bucket limiter at 300 requests/min shared by all callers; exponential backoff with jitter on 429/5xx.
- A daily credit counter against a daily budget of 16,000 credits. Above 80 % of it (12,800) the poller
  interval doubles; above 95 % (15,200) the proxy serves cache-only and the app shows a "data may be delayed" banner.
  The poller's own pool reads (E6) are not app traffic and go on above 95 %, at the halved pace (D-050).
- When the watched-pool cap is reached, new alarm rules are refused with a clear message.

Not used in v1: the CoinGecko WebSocket (0.1 credit per message, beta, needs a long-lived connection). Candidate for later.

## 6. Backend API contract (v1)

Base path `/v1`. JSON only. Zod schemas for every request and response live in **`api/src/contract.ts`**, the
single source of truth; `npm run sync:contract` (in `api/`) copies it to `mobile/src/lib/api/contract.ts` (generated, never
edited by hand). Errors: `{ "error": { "code": string, "message": string } }` with a proper HTTP status.
Auth: `Authorization: Bearer <session token>` where marked 🔒.

| Method & path | Purpose | Notes |
|---|---|---|
| `GET /health` | liveness + data freshness | `{ ok, pollerLastRunAt, creditsRemaining? }` |
| `POST /auth/siws/nonce` | issue a Sign-In-With-Solana payload | server builds the whole payload; nonce single-use, 10 min |
| `POST /auth/siws/verify` | verify signature, create session | `{ address, signedMessage, signature, nonce }` (bytes as base64) → `{ token, expiresAt, wallet }`; error codes in D-030 |
| `GET /wallets/:address/portfolio` | holdings with paper, exit, grade | public read; per-IP rate limit; validates base58 address; `?includeDust=1` adds holdings under $1 (D-028) |
| `GET /tokens/:mint` | token detail: Level-1 exit, signals, pools | optional `?wallet=` adds the position, rank and PnL; each block degrades alone and is listed in `unavailable`; 404 `token_not_found` when CoinGecko knows nothing of the mint (D-033) |
| `GET /tokens/:mint/chart?range=24h\|7d` | USD close prices, oldest first | from E8: 96 × 15 min or 168 × 1 h candles |
| `GET /sample-wallets` | curated demo wallets | `{ wallets: [{ address, label, note }] }` |
| `POST /exits/quote` 🔒 | exact quote + unsigned transaction | `{ mint, output: 'USDC' \| 'SOL', percent: 25 \| 50 \| 100 }` (the app's form; the backend takes that share of the on-chain balance) or `{ mint, output, amountRaw }`; 422 `insufficient_balance` / `insufficient_sol` / `amount_too_small` / `no_route`; see `ARCHITECTURE.md` §Exit swap (D-036, D-037) |
| `POST /exits/submit` 🔒 | hand the signed transaction to the aggregator for landing | `{ requestId, signedTransaction }` → `{ signature, status, receivedAmount, failure }`; only a transaction the session wallet signed |
| `GET /exits/:signature` 🔒 | confirmation status | `{ signature, status: confirmed \| failed \| pending \| not_found, failure }` |
| `GET /alarms` 🔒 · `PUT /alarms/:id` 🔒 · `POST /alarms` 🔒 · `DELETE /alarms/:id` 🔒 | rule CRUD | a slot is a token; 409 `slot_limit_reached`, 503 `watch_capacity_reached` at 75 armed tokens, 409 `rule_exists` (D-041), 400 `not_alarmable` for SOL and the stablecoins (D-050) |
| `GET /alarms/history` 🔒 | fired alarms | newest first, 50 |
| `POST /alarms/:id/snooze` 🔒 | snooze 15 min | — |
| `POST /alarms/test` 🔒 | send a real push through the full path | rate limit 1 / minute |
| `POST /devices` 🔒 · `DELETE /devices/:id` 🔒 | register / remove a push token | — |
| `GET /me` 🔒 | wallet profile | `{ address, skrName, isSeeker, slotLimit, slotsUsed }` |
| `GET /names/:name` | `.skr` name → owner wallet, for watch mode | `{ name, address }`; 400 `invalid_name`, 404 `name_not_found`, 422 `name_unsupported`, 503 `rpc_unavailable`; never cached (D-047) |
| `POST /rpc` | allowlisted Solana JSON-RPC proxy | read methods only; see `ARCHITECTURE.md` §5 |
| `POST /admin/simulate` | inject a synthetic pool sample to demonstrate the alarm pipeline | `Authorization: Bearer ADMIN_TOKEN`; the event is labelled "simulated" |

Core shapes (abridged; the zod file is authoritative):

```ts
type Grade = 'liquid' | 'thin' | 'tight' | 'trapped' | 'no_exit' | 'unpriced'

type Holding = {
  mint: string; symbol: string; name: string; iconUrl: string | null; decimals: number
  balance: string            // decimal string, full precision
  priceUsd: number | null
  paperValueUsd: number | null
  exitValueUsd: number | null
  gapPct: number | null      // 0..100
  gapUsd: number | null      // paperValueUsd − exitValueUsd, computed here so the app never subtracts money (D-025)
  grade: Grade
  change24hPct: number | null
}                            // no alarm state here: this response is public and cached per wallet.
                             // In owner mode the app marks armed holdings from GET /alarms.

type Portfolio = {
  address: string
  paperTotalUsd: number; exitTotalUsd: number
  gapPct: number | null      // null when paperTotalUsd is 0 (empty wallet)
  gapUsd: number | null      // paperTotalUsd − exitTotalUsd; null when gapPct is null (D-025)
  holdings: Holding[]
  dustHiddenCount: number
  updatedAt: string          // ISO
  source: 'live' | 'cache'
}

type AlarmRule = {
  id: string; mint: string; symbol: string
  type: 'liquidity_drop' | 'exit_gap' | 'price_drop'
  thresholdPct: number; windowMin: 5 | 15 | 60
  level: 'silent' | 'push' | 'alarm'
  enabled: boolean; snoozedUntil: string | null
}

type AlarmEvent = {
  id: string; ruleId: string; mint: string; symbol: string
  headline: string           // "Liquidity fell 34% in 6 minutes"
  speech: string             // sentence for text-to-speech
  paperValueUsd: number | null; exitValueUsd: number | null
  level: 'silent' | 'push' | 'alarm'
  simulated: boolean         // true for events made by POST /admin/simulate; always shown as "Simulated"
  firedAt: string
}
```

Money fields are numbers in USD rounded by the backend (2 decimals ≥ $1, 6 significant digits below);
token balances stay strings. The app formats, it never does arithmetic on money.

## 7. Push payload

A **data-only** FCM message (`android.priority: HIGH`, `ttl: 120s`). The top-level `title`, `message`, `channelId`
and `categoryId` keys let `expo-notifications` present the notification natively even when the app is killed;
our own fields travel as a JSON string in `body` (see `ARCHITECTURE.md` §7). The key handling was checked
against expo-notifications 58.1 in Phase 4.2 (D-042).

```json
{ "title": "WIF: liquidity fell 34% in 6 minutes",
  "message": "Exit value is now about $1,240 (paper $1,900).",
  "channelId": "exit_alarm_v1",
  "categoryId": "exit_alarm",
  "body": "{\"type\":\"alarm\",\"eventId\":\"…\",\"ruleId\":\"…\",\"level\":\"alarm\",\"mint\":\"…\",\"symbol\":\"WIF\",\"speech\":\"Warning. Liquidity for WIF fell 34 percent in 6 minutes.\",\"paperValueUsd\":1900,\"exitValueUsd\":1240,\"firedAt\":\"2026-12-14T03:12:09Z\",\"simulated\":false}" }
```

All FCM data values are strings. No wallet address and no personal data in the payload. `ruleId` (since 4.4,
D-044) lets the notification's Snooze pause the rule with `POST /alarms/:id/snooze`; it is `null` for a test alarm.

## 8. Sample wallets

Chosen in Phase 2.5 and stored in `api/src/config/sample-wallets.ts`: two or three public addresses that hold
several long-tail tokens with different grades (found via E7 on thin-liquidity tokens from E11, e.g.
`top_10_holders_percentage_min=80&reserve_in_usd_max=20000`). They are public on-chain addresses; label them
neutrally ("Sample wallet A") and never name or describe the owner.

## 9. Attribution

Every response that carries CoinGecko data is rendered with "Data by Coingecko API" (see `DESIGN.md` §9).
On-chain pool data may alternatively read "On-chain data provided by GeckoTerminal"; we use the single
hackathon wording everywhere, as the organisers' Long Tail Builder Kit asks ("Credit the data", checked 2026-12-15).
