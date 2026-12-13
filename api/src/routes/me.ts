import { Hono } from 'hono'

import { AUTHED_READS_PER_MINUTE } from '../config/constants'
import { readProfile } from '../db/wallets'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { requireSession, type SessionVariables } from '../lib/session'

export const meRoutes = new Hono<{ Bindings: Env; Variables: SessionVariables }>()

const meLimiter = new FixedWindowLimiter(AUTHED_READS_PER_MINUTE, 60_000)

// GET /v1/me 🔒 — the session wallet's profile (DATA.md §6). The address comes from the token only.
meRoutes.get('/', requireSession, async (c) => {
  const wallet = c.var.wallet
  const retryAfter = meLimiter.hit(wallet, Date.now())
  if (retryAfter > 0) {
    c.header('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }
  const profile = await readProfile(c.env.DB, wallet)
  // A valid token for a wallet we have no row for (e.g. data was reset): ask for a fresh sign-in.
  if (!profile) throw new AppError(401, 'unauthorized', 'Sign in to continue.')
  return c.json(profile)
})
