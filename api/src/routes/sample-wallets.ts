import { Hono } from 'hono'

import { PUBLIC_READS_PER_MINUTE } from '../config/constants'
import { SAMPLE_WALLETS } from '../config/sample-wallets'
import type { SampleWalletsResponse } from '../contract'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { warmSampleWallets } from '../services/sample-wallets'

export const sampleWalletRoutes = new Hono<{ Bindings: Env }>()

const readLimiter = new FixedWindowLimiter(PUBLIC_READS_PER_MINUTE, 60_000)

// GET /v1/sample-wallets — public read (DATA.md §6): the curated list. Answering costs nothing; the warm-up runs
// after the response, so the list never waits for CoinGecko. The per-IP limit bounds how often it can run.
sampleWalletRoutes.get('/', (c) => {
  const ip = c.req.header('cf-connecting-ip') ?? 'unknown'
  const retryAfter = readLimiter.hit(ip, Date.now())
  if (retryAfter > 0) {
    c.header('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }

  c.executionCtx.waitUntil(warmSampleWallets(c.env, SAMPLE_WALLETS))
  const body: SampleWalletsResponse = { wallets: [...SAMPLE_WALLETS] }
  return c.json(body)
})
