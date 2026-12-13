import { Hono } from 'hono'

import { ADMIN_SIMULATIONS_PER_MINUTE, SIMULATION_DEFAULT_DROP_PCT } from '../config/constants'
import { adminSimulateRequestSchema } from '../contract'
import { isSolanaAddress } from '../domain/solana-address'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { simulateAlarm } from '../services/alarm-simulation'

// Admin-only routes (DATA.md §6). Guarded by the ADMIN_TOKEN Worker secret, which only the owner's machine holds
// (`~/keys/exit-admin-token`, read by scripts/simulate-alarm.sh). Not used by the app.
export const adminRoutes = new Hono<{ Bindings: Env }>()

const limiter = new FixedWindowLimiter(ADMIN_SIMULATIONS_PER_MINUTE, 60_000)
const ADMIN_TOKEN_MIN_LENGTH = 32

async function digest(text: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
}

/** Compares digests in constant time, so neither the token's length nor its content leaks through timing. */
async function isAdmin(env: Env, header: string | undefined): Promise<boolean> {
  const secret = env.ADMIN_TOKEN
  if (typeof secret !== 'string' || secret.length < ADMIN_TOKEN_MIN_LENGTH) {
    console.error(JSON.stringify({ msg: 'admin_token_unusable' }))
    return false
  }
  const match = /^Bearer (\S+)$/.exec(header ?? '')
  if (!match?.[1]) return false
  const [given, expected] = await Promise.all([digest(match[1]), digest(secret)])
  return crypto.subtle.timingSafeEqual(given, expected)
}

// POST /v1/admin/simulate — a simulated drop on an armed token, end to end; the event is labelled "simulated".
adminRoutes.post('/simulate', async (c) => {
  if (!(await isAdmin(c.env, c.req.header('authorization')))) {
    throw new AppError(401, 'unauthorized', 'Admin token required.')
  }
  const retryAfter = limiter.hit('admin', Date.now())
  if (retryAfter > 0) {
    c.header('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many simulations. Try again in a minute.')
  }
  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    throw new AppError(400, 'invalid_request', 'Expected a JSON body.')
  }
  const parsed = adminSimulateRequestSchema.safeParse(raw)
  if (!parsed.success) {
    throw new AppError(400, 'invalid_request', 'Expected a wallet, a mint and optionally dropPct (1–99) and kind.')
  }
  const { wallet, mint } = parsed.data
  if (!isSolanaAddress(wallet) || !isSolanaAddress(mint)) {
    throw new AppError(400, 'invalid_address', 'Wallet and mint must be Solana addresses.')
  }
  const body = await simulateAlarm(c.env, {
    wallet,
    mint,
    dropPct: parsed.data.dropPct ?? SIMULATION_DEFAULT_DROP_PCT,
    kind: parsed.data.kind ?? 'drain',
  })
  console.log(
    JSON.stringify({
      msg: 'alarm_simulated',
      outcomes: body.results.map((r) => r.outcome),
      delivered: body.results.reduce((n, r) => n + r.delivered, 0),
    }),
  )
  return c.json(body)
})
