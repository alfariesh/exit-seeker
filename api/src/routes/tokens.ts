import { Hono } from 'hono'

import { PUBLIC_READS_PER_MINUTE } from '../config/constants'
import { tokenChartQuerySchema, tokenDetailQuerySchema } from '../contract'
import { isSolanaAddress } from '../domain/solana-address'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { coinGeckoAppError } from '../services/coingecko'
import { loadTokenChart, loadTokenDetail } from '../services/token-detail'

export const tokenRoutes = new Hono<{ Bindings: Env }>()

const readLimiter = new FixedWindowLimiter(PUBLIC_READS_PER_MINUTE, 60_000)

function checkLimit(ip: string, setHeader: (name: string, value: string) => void): void {
  const retryAfter = readLimiter.hit(ip, Date.now())
  if (retryAfter > 0) {
    setHeader('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }
}

function checkMint(mint: string): void {
  if (!isSolanaAddress(mint)) throw new AppError(400, 'invalid_mint', 'That is not a valid Solana token address.')
}

// GET /v1/tokens/:mint — public read (DATA.md §6): Level-1 exit value, door signals and pools; `?wallet=` adds the
// position, the holder rank and PnL. Validation and the per-IP limit run before anything that costs a credit.
tokenRoutes.get('/:mint', async (c) => {
  checkLimit(c.req.header('cf-connecting-ip') ?? 'unknown', (n, v) => c.header(n, v))
  const mint = c.req.param('mint')
  checkMint(mint)
  const query = tokenDetailQuerySchema.safeParse(c.req.query())
  const wallet = query.success ? (query.data.wallet ?? null) : null
  if (!query.success || (wallet !== null && !isSolanaAddress(wallet))) {
    throw new AppError(400, 'invalid_address', 'That is not a valid Solana wallet address.')
  }

  let detail
  try {
    detail = await loadTokenDetail(c.env, mint, wallet)
  } catch (err) {
    throw coinGeckoAppError(err)
  }
  if (!detail) throw new AppError(404, 'token_not_found', 'CoinGecko has no data for this token.')
  return c.json(detail)
})

// GET /v1/tokens/:mint/chart?range=24h|7d — price candles (E8), 24 h by default.
tokenRoutes.get('/:mint/chart', async (c) => {
  checkLimit(c.req.header('cf-connecting-ip') ?? 'unknown', (n, v) => c.header(n, v))
  const mint = c.req.param('mint')
  checkMint(mint)
  const query = tokenChartQuerySchema.safeParse(c.req.query())
  if (!query.success) throw new AppError(400, 'invalid_query', 'range must be 24h or 7d.')
  try {
    return c.json(await loadTokenChart(c.env, mint, query.data.range ?? '24h'))
  } catch (err) {
    throw coinGeckoAppError(err)
  }
})
