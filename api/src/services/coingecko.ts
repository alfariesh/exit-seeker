import { z } from 'zod'

import {
  COINGECKO_BACKOFF_BASE_MS,
  COINGECKO_BASE_URL,
  COINGECKO_MAX_QUEUE_WAIT_MS,
  COINGECKO_MAX_RETRIES,
  COINGECKO_REQUESTS_PER_MINUTE,
  COINGECKO_TIMEOUT_MS,
  CREDIT_CACHE_ONLY_SHARE,
  CREDIT_REDUCED_SHARE,
  DAILY_CREDIT_BUDGET,
  PORTFOLIO_FRESH_SECONDS,
  PORTFOLIO_MAX_HOLDINGS,
  PORTFOLIO_STALE_KEEP_SECONDS,
  TOKEN_META_BATCH,
  USAGE_FRESH_SECONDS,
} from '../config/constants'
import { addCoinGeckoCall, readCoinGeckoCalls, utcDay } from '../db/usage'
import type { WalletBalanceRow } from '../domain/portfolio'
import { cacheDelete, cacheGet, cachePut } from '../lib/cache'
import { AppError } from '../lib/errors'
import { TokenBucket } from '../lib/limiter'
import { cleanTokenText } from '../domain/token-text'

// The only door to CoinGecko (DATA.md §1, §5). Every call passes the shared token bucket, the daily credit guard,
// a timeout and retries with jittered backoff; every successful call is counted. Responses are parsed with zod.

export type CoinGeckoErrorKind = 'budget' | 'rate_limited' | 'timeout' | 'upstream' | 'invalid_response'

export class CoinGeckoError extends Error {
  constructor(
    readonly kind: CoinGeckoErrorKind,
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'CoinGeckoError'
  }
}

/** How a CoinGecko failure reaches the app (D-028): budget → 503, busy → 503, anything else → 502. */
export function coinGeckoAppError(err: unknown): unknown {
  if (!(err instanceof CoinGeckoError)) return err
  switch (err.kind) {
    case 'budget':
      return new AppError(503, 'data_delayed', 'Live data is paused for a while. Try again later.')
    case 'rate_limited':
      return new AppError(503, 'upstream_busy', 'The market data service is busy. Try again in a minute.')
    default:
      return new AppError(502, 'upstream_error', 'Market data is unavailable right now. Try again soon.')
  }
}

export type CreditLevel = 'normal' | 'reduced' | 'cache_only'

export function creditLevelFor(callsToday: number): CreditLevel {
  if (callsToday >= DAILY_CREDIT_BUDGET * CREDIT_CACHE_ONLY_SHARE) return 'cache_only'
  if (callsToday >= DAILY_CREDIT_BUDGET * CREDIT_REDUCED_SHARE) return 'reduced'
  return 'normal'
}

/** Exponential backoff with full jitter: attempt 1 waits up to 400 ms, attempt 2 up to 800 ms. */
export function backoffMs(attempt: number, random: number): number {
  return Math.round(COINGECKO_BACKOFF_BASE_MS * 2 ** (attempt - 1) * (0.5 + random / 2))
}

// Shared by every request in this isolate; numbers only (see lib/limiter.ts).
const bucket = new TokenBucket(COINGECKO_REQUESTS_PER_MINUTE, Date.now())

const decimalString = z
  .string()
  .nullable()
  .optional()
  .transform((value) => {
    if (value === null || value === undefined || value.trim() === '') return null
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  })

export const walletBalancesSchema = z.object({
  data: z.object({
    attributes: z.object({
      balances: z.array(
        z.object({
          address: z.string(),
          symbol: z.string().nullable().optional(),
          name: z.string().nullable().optional(),
          decimals: z.number().int().nonnegative(),
          balance_raw: z.string(),
          balance: z.string().nullable().optional(),
          price_usd: decimalString,
          value_usd: decimalString,
          h24_price_change_percentage: decimalString,
          total_reserve_in_usd: decimalString,
        }),
      ),
    }),
  }),
})

/** E1 rows in the shape the domain reads. */
export function toWalletBalanceRows(body: z.infer<typeof walletBalancesSchema>): WalletBalanceRow[] {
  return body.data.attributes.balances.map((b) => ({
    mint: b.address,
    symbol: cleanTokenText(b.symbol),
    name: cleanTokenText(b.name),
    decimals: b.decimals,
    balance: b.balance ?? null,
    balanceRaw: b.balance_raw,
    priceUsd: b.price_usd,
    valueUsd: b.value_usd,
    change24hPct: b.h24_price_change_percentage,
    reserveUsd: b.total_reserve_in_usd,
  }))
}

const walletBalanceRowSchema: z.ZodType<WalletBalanceRow> = z.object({
  mint: z.string(),
  symbol: z.string().nullable(),
  name: z.string().nullable(),
  decimals: z.number().int(),
  balance: z.string().nullable(),
  balanceRaw: z.string(),
  priceUsd: z.number().nullable(),
  valueUsd: z.number().nullable(),
  change24hPct: z.number().nullable(),
  reserveUsd: z.number().nullable(),
})

const tokensMultiSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        address: z.string(),
        symbol: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
        decimals: z.number().int().nullable().optional(),
        image_url: z.string().nullable().optional(),
      }),
    }),
  ),
})

const usageSchema = z.object({ current_remaining_monthly_calls: z.number() })

export type TokenMetadata = {
  mint: string
  symbol: string | null
  name: string | null
  decimals: number | null
  iconUrl: string | null
}

export type WalletBalances = {
  rows: WalletBalanceRow[]
  fetchedAtMs: number
  source: 'live' | 'cache'
}

type Query = Record<string, string | number>

/** A value from CoinGecko or our cache, with the time it was fetched upstream. */
export type Fetched<T> = { value: T; fetchedAtMs: number; source: 'live' | 'cache' }

export type CoinGeckoDeps = {
  fetch: typeof fetch
  sleep: (ms: number) => Promise<void>
  now: () => number
  random: () => number
}

const defaultDeps: CoinGeckoDeps = {
  fetch: (input, init) => fetch(input, init),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
  random: () => Math.random(),
}

export function createCoinGeckoClient(env: Env, deps: CoinGeckoDeps = defaultDeps) {
  async function callsToday(): Promise<number> {
    return readCoinGeckoCalls(env.DB, utcDay(deps.now()))
  }

  async function acquireToken(): Promise<void> {
    const wait = bucket.take(deps.now())
    if (wait === 0) return
    if (wait > COINGECKO_MAX_QUEUE_WAIT_MS) {
      bucket.refund()
      throw new CoinGeckoError('rate_limited', 'Our CoinGecko request budget for this minute is used up.')
    }
    await deps.sleep(wait)
  }

  // `essential` is the alarm watch: DATA.md §5 sends only the app's proxy traffic to cache-only at 95 % of the
  // daily budget, so a busy day for the app must not blind the poller (it only halves its pace, at 80 %).
  async function request<T>(path: string, query: Query, schema: z.ZodType<T>, essential = false): Promise<T> {
    if (!essential && creditLevelFor(await callsToday()) === 'cache_only') {
      throw new CoinGeckoError('budget', 'The daily CoinGecko credit budget is nearly spent.')
    }
    const url = new URL(COINGECKO_BASE_URL + path)
    for (const [key, value] of Object.entries(query)) url.searchParams.set(key, String(value))

    let lastError: CoinGeckoError = new CoinGeckoError('upstream', 'CoinGecko did not answer.')
    for (let attempt = 0; attempt <= COINGECKO_MAX_RETRIES; attempt++) {
      if (attempt > 0) await deps.sleep(backoffMs(attempt, deps.random()))
      await acquireToken()

      let res: Response
      try {
        res = await deps.fetch(url.toString(), {
          headers: { accept: 'application/json', 'x-cg-pro-api-key': env.COINGECKO_API_KEY },
          signal: AbortSignal.timeout(COINGECKO_TIMEOUT_MS),
        })
      } catch (err) {
        const timedOut = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')
        lastError = new CoinGeckoError(timedOut ? 'timeout' : 'upstream', 'CoinGecko could not be reached.')
        logUpstream(path, attempt, null, lastError.kind)
        continue
      }

      if (res.ok) {
        // A 200 costs one credit whatever happens next (DATA.md §1).
        await addCoinGeckoCall(env.DB, utcDay(deps.now()))
        const parsed = schema.safeParse(await res.json().catch(() => null))
        if (!parsed.success) {
          logUpstream(path, attempt, res.status, 'invalid_response')
          throw new CoinGeckoError('invalid_response', 'CoinGecko answered in an unexpected shape.', res.status)
        }
        return parsed.data
      }

      // Drain the body so the connection can be reused; its text is never shown to users.
      await res.body?.cancel()
      logUpstream(path, attempt, res.status, 'http_error')
      if (res.status === 429) {
        lastError = new CoinGeckoError('rate_limited', 'CoinGecko asked us to slow down.', 429)
        continue
      }
      if (res.status >= 500) {
        lastError = new CoinGeckoError('upstream', 'CoinGecko had an error.', res.status)
        continue
      }
      throw new CoinGeckoError('upstream', 'CoinGecko refused the request.', res.status)
    }
    throw lastError
  }

  /** E1: the wallet's 100 largest holdings on Solana. Fresh for 60 s; kept 24 h as a fallback. */
  async function getWalletBalances(address: string): Promise<WalletBalances> {
    const key = walletBalancesKey(address)
    const now = deps.now()
    const cached = await cacheGet(env.DB, key, z.array(walletBalanceRowSchema), PORTFOLIO_FRESH_SECONDS, now)
    if (cached && cached.ageSeconds < PORTFOLIO_FRESH_SECONDS) {
      return { rows: cached.value, fetchedAtMs: cached.storedAtMs, source: 'cache' }
    }

    try {
      const body = await request(
        `/onchain/wallets/${address}/balances`,
        { networks: 'solana', sort: 'value_usd_desc', per_page: PORTFOLIO_MAX_HOLDINGS, page: 1 },
        walletBalancesSchema,
      )
      const rows = toWalletBalanceRows(body)
      const fetchedAtMs = deps.now()
      await cachePut(env.DB, key, rows, PORTFOLIO_STALE_KEEP_SECONDS, fetchedAtMs)
      return { rows, fetchedAtMs, source: 'live' }
    } catch (err) {
      // Older data with its true age beats an error screen; the app shows how old it is.
      if (cached && err instanceof CoinGeckoError) {
        console.warn(JSON.stringify({ msg: 'portfolio_served_stale', kind: err.kind, ageSeconds: cached.ageSeconds }))
        return { rows: cached.value, fetchedAtMs: cached.storedAtMs, source: 'cache' }
      }
      throw err
    }
  }

  /** E3: names, decimals and icons, 50 mints per call. Mints CoinGecko does not know are simply absent. */
  async function getTokenMetadata(mints: string[]): Promise<TokenMetadata[]> {
    const result: TokenMetadata[] = []
    for (let i = 0; i < mints.length; i += TOKEN_META_BATCH) {
      const batch = mints.slice(i, i + TOKEN_META_BATCH)
      const body = await request(`/onchain/networks/solana/tokens/multi/${batch.join(',')}`, {}, tokensMultiSchema)
      for (const { attributes: a } of body.data) {
        result.push({
          mint: a.address,
          symbol: cleanTokenText(a.symbol),
          name: cleanTokenText(a.name),
          decimals: a.decimals ?? null,
          iconUrl: a.image_url && a.image_url.startsWith('https://') ? a.image_url : null,
        })
      }
    }
    return result
  }

  /**
   * A cached call for the token-detail endpoints (DATA.md §2 TTLs). `schema` must be free of transforms: its
   * output is what is stored, and it is parsed again on the way out of the cache. Fresh for `freshSeconds`; an
   * older copy, kept up to `keepSeconds`, answers when CoinGecko fails or the daily budget is spent.
   */
  async function cachedRequest<T>(
    key: string,
    path: string,
    query: Query,
    schema: z.ZodType<T>,
    freshSeconds: number,
    keepSeconds: number,
  ): Promise<Fetched<T>> {
    const hit = await cacheGet(env.DB, key, schema, freshSeconds, deps.now())
    if (hit && hit.ageSeconds < freshSeconds) return { value: hit.value, fetchedAtMs: hit.storedAtMs, source: 'cache' }
    try {
      const value = await request(path, query, schema)
      const fetchedAtMs = deps.now()
      await cachePut(env.DB, key, value, keepSeconds, fetchedAtMs)
      return { value, fetchedAtMs, source: 'live' }
    } catch (err) {
      if (hit && err instanceof CoinGeckoError) {
        console.warn(JSON.stringify({ msg: 'served_stale', key, kind: err.kind, ageSeconds: hit.ageSeconds }))
        return { value: hit.value, fetchedAtMs: hit.storedAtMs, source: 'cache' }
      }
      throw err
    }
  }

  /** E12: monthly credits left on the account, checked at most every 5 minutes. */
  async function getRemainingCredits(): Promise<number> {
    const key = 'cg:e12:usage'
    const now = deps.now()
    const cached = await cacheGet(env.DB, key, z.number(), USAGE_FRESH_SECONDS, now)
    if (cached && cached.ageSeconds < USAGE_FRESH_SECONDS) return cached.value
    const body = await request('/key', {}, usageSchema)
    await cachePut(env.DB, key, body.current_remaining_monthly_calls, USAGE_FRESH_SECONDS, deps.now())
    return body.current_remaining_monthly_calls
  }

  /**
   * After a sale the cached holdings are wrong: drop them so the next portfolio read asks CoinGecko again. The
   * 24-hour fallback goes too, so a CoinGecko failure right then shows an error rather than the sold token (D-040).
   */
  async function forgetWalletBalances(address: string): Promise<void> {
    await cacheDelete(env.DB, walletBalancesKey(address))
  }

  /** Where today's credit use stands (DATA.md §5): the poller slows down at `reduced`. */
  async function creditLevel(): Promise<CreditLevel> {
    return creditLevelFor(await callsToday())
  }

  return {
    getWalletBalances,
    forgetWalletBalances,
    getTokenMetadata,
    getRemainingCredits,
    cachedRequest,
    /** An uncached call; the poller reads pool state live (DATA.md §2, E6), whatever the app has spent today. */
    liveRequest: <T>(path: string, query: Query, schema: z.ZodType<T>) => request(path, query, schema, true),
    creditLevel,
  }
}

export type CoinGeckoClient = ReturnType<typeof createCoinGeckoClient>

function logUpstream(path: string, attempt: number, status: number | null, outcome: string): void {
  // The path holds public addresses only; the key travels in a header and is never logged.
  console.warn(JSON.stringify({ msg: 'coingecko_call_failed', path, attempt, status, outcome }))
}

function walletBalancesKey(address: string): string {
  return `cg:e1:${address}`
}
