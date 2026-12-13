// Tunables in one place. Values come from DATA.md §2 and §5; changing a budget or limit needs a DECISIONS.md entry.

export const COINGECKO_BASE_URL = 'https://pro-api.coingecko.com/api/v3'

/** Shared token bucket for every CoinGecko caller in an isolate (the plan allows 500/min). */
export const COINGECKO_REQUESTS_PER_MINUTE = 300
/** A caller that would wait longer than this for a token gets a "busy" error instead. */
export const COINGECKO_MAX_QUEUE_WAIT_MS = 2_000
export const COINGECKO_TIMEOUT_MS = 10_000
/** Retries after the first attempt, only for 429, 5xx, timeouts and network failures. */
export const COINGECKO_MAX_RETRIES = 2
export const COINGECKO_BACKOFF_BASE_MS = 400

/** Daily share of the 500,000 monthly credits (DATA.md §5). */
export const DAILY_CREDIT_BUDGET = 16_000
/** Above this share of the daily budget the poller halves its pace. */
export const CREDIT_REDUCED_SHARE = 0.8
/** Above this share the proxy serves cache only. */
export const CREDIT_CACHE_ONLY_SHARE = 0.95

/** E1: holdings sorted by value, one page of the largest 100 (CoinGecko's page maximum). */
export const PORTFOLIO_MAX_HOLDINGS = 100
export const PORTFOLIO_FRESH_SECONDS = 60
/** How long a portfolio is kept to answer when CoinGecko is unavailable or the budget is spent. */
export const PORTFOLIO_STALE_KEEP_SECONDS = 24 * 60 * 60

/** E3 accepts up to 50 token addresses per call. */
export const TOKEN_META_BATCH = 50
/** Icons and names rarely change; a week keeps credits for live data. */
export const TOKEN_META_FRESH_SECONDS = 7 * 24 * 60 * 60

/** E12 usage check. */
export const USAGE_FRESH_SECONDS = 5 * 60

/** Best-effort per-IP limit for public read endpoints (ARCHITECTURE.md §4.3). */
export const PUBLIC_READS_PER_MINUTE = 60
