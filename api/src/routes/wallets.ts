import { Hono } from 'hono'

import { PUBLIC_READS_PER_MINUTE } from '../config/constants'
import { portfolioQuerySchema } from '../contract'
import { buildPortfolio, iconMintsFor } from '../domain/portfolio'
import { isSolanaAddress } from '../domain/solana-address'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { CoinGeckoError, createCoinGeckoClient } from '../services/coingecko'
import { resolveIcons } from '../services/token-icons'

export const walletRoutes = new Hono<{ Bindings: Env }>()

const readLimiter = new FixedWindowLimiter(PUBLIC_READS_PER_MINUTE, 60_000)

// GET /v1/wallets/:address/portfolio — public read (DATA.md §6): holdings with paper value, Level-0 exit value
// and grade. Validation and the per-IP limit run before anything that could cost a CoinGecko credit.
walletRoutes.get('/:address/portfolio', async (c) => {
  const ip = c.req.header('cf-connecting-ip') ?? 'unknown'
  const retryAfter = readLimiter.hit(ip, Date.now())
  if (retryAfter > 0) {
    c.header('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }

  const address = c.req.param('address')
  if (!isSolanaAddress(address)) {
    throw new AppError(400, 'invalid_address', 'That is not a valid Solana wallet address.')
  }
  const query = portfolioQuerySchema.safeParse(c.req.query())
  if (!query.success) {
    throw new AppError(400, 'invalid_query', 'includeDust must be 0, 1, true or false.')
  }
  const includeDust = query.data.includeDust === '1' || query.data.includeDust === 'true'

  const coingecko = createCoinGeckoClient(c.env)
  let balances
  try {
    balances = await coingecko.getWalletBalances(address)
  } catch (err) {
    throw toAppError(err)
  }

  const icons = await resolveIcons(c.env.DB, coingecko, iconMintsFor(balances.rows, includeDust), Date.now())
  return c.json(
    buildPortfolio({
      address,
      rows: balances.rows,
      icons,
      includeDust,
      updatedAt: new Date(balances.fetchedAtMs).toISOString(),
      source: balances.source,
    }),
  )
})

function toAppError(err: unknown): unknown {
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
