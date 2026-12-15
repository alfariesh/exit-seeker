# Submission form — text to paste

> The form on https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data, read from the
> listing on 2026-12-15. It has eight fields; the first seven are required. The listing accepts submissions from
> people only, so **the owner fills in and sends the form**. Deadline: 2026-12-15 23:59 UTC = 16 Dec 06:59 WIB.

## 1. Public GitHub repository

```
https://github.com/alfariesh/exit-seeker
```

## 2. Link to your installable APK

```
https://github.com/alfariesh/exit-seeker/releases/download/v1.0.0/exit-1.0.0.apk
```

## 3. Demo video

**Open (6.4):** the video link. It must open in a private browser window without signing in.

## 4. Project name and one-line pitch

```
Exit: see what your Solana tokens are really worth if you sell right now, and get woken up when the way out is closing.
```

## 5. What role does Coingecko API play in your project?

```
It is the core of the app: every value, grade, signal and alarm comes from CoinGecko's on-chain data.

Wallets show paper value: price × balance. For long-tail tokens that number is often fiction, because selling moves the price. Exit uses the liquidity CoinGecko reports to estimate what a position would return if sold now, and shows that exit value next to the paper value.

- Wallet balances: holdings with price, value and token-side liquidity, enough to estimate the exit value of a whole portfolio from one call.
- Token pools and pools/multi: live pool balances, buys and sells. They give the per-pool estimate on the token page, and a server samples the watched pools every minute to decide when to ring an alarm.
- Token info and top holders: trust score, mint and freeze authority, honeypot flag and holder concentration, shown as plain-language reasons for the grade.
- OHLCV and wallet PnL: the chart, and realized and unrealized profit per token.

The app never calls CoinGecko itself. A Cloudflare Worker we control does, so no API key is in the APK or the repository. CoinGecko is credited, with a link, on every app screen that shows its data.
```

## 6. How does your app use Solana (Mobile Wallet Adapter or Seeker Connect)?

```
Through Mobile Wallet Adapter, on mainnet, starting from the official expo-kit-wallet template.

- Connect and sign in: the wallet signs a one-time Sign in with Solana message, and our backend checks the signature before it starts a session.
- Sell: Exit gets a Jupiter transaction for the share you choose, your wallet signs it, and the app follows it until it is confirmed on chain. We completed real mainnet sales this way with Phantom. Exit never holds keys and never signs for the user.
- Seeker: the backend checks for a Seeker Genesis Token at sign-in (holders get 10 alarm slots instead of 3), .skr names are shown and can be watched, and SKR is listed first.

To try it without funds: open a sample wallet from the Welcome screen, or connect the Fake Wallet. For a real sale please use Phantom: Solflare connects and signs in, but blocks our sale transaction with a scam warning.

Not tested: we had no Seeker phone, so a positive Genesis Token check through a real sign-in was never run. The check has unit tests on real mainnet token data.
```

## 7. Team members' X handles

**Open:** only the owner knows this.

## 8. Any feedback on building with Coingecko API? (optional)

Each point was seen while building; details are in `DATA.md` §2.

```
What helped most: wallet balances return token-side liquidity with each holding, so one call is enough to estimate the exit value of a whole portfolio. Batching 50 pools per credit makes minute-by-minute alarms affordable.

What would help:
- pool_fee_percentage was null on every Solana pool we sampled, so we had to assume a 0.3% fee.
- top_holders with holders=max returned only 10 rows, and holders=41 returned HTTP 401. An error that names the limit would save time.
- liquidity_events worked only for pumpswap and meteora-damm-v2. Wider DEX coverage would let an alarm say that liquidity was removed, not only that it fell.
- Wallet balances have no token icon, so a portfolio needs a second call for images.
- is_honeypot is either a boolean or the string "unknown", which is easy to miss in typed code.
```
