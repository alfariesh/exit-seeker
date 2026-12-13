import { Hono } from 'hono'

import { ALARM_WRITES_PER_MINUTE } from '../config/constants'
import { deviceRegisterSchema, type DeviceResponse } from '../contract'
import { deleteDevice, registerDevice } from '../db/devices'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { requireSession, type SessionVariables } from '../lib/session'

// Push devices (DATA.md §6). The wallet is the session's; a device belongs to one wallet at a time.
export const deviceRoutes = new Hono<{ Bindings: Env; Variables: SessionVariables }>()

const writeLimiter = new FixedWindowLimiter(ALARM_WRITES_PER_MINUTE, 60_000)

// FCM registration tokens are URL-safe base64 with a colon; anything else is not one.
const FCM_TOKEN = /^[A-Za-z0-9_:-]+$/

function checkLimit(wallet: string, setHeader: (n: string, v: string) => void): void {
  const retryAfter = writeLimiter.hit(wallet, Date.now())
  if (retryAfter > 0) {
    setHeader('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }
}

// POST /v1/devices 🔒 — register (or refresh) this phone's push token.
deviceRoutes.post('/', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(wallet, (n, v) => c.header(n, v))
  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    throw new AppError(400, 'invalid_request', 'Expected a JSON body.')
  }
  const parsed = deviceRegisterSchema.safeParse(raw)
  if (!parsed.success || !FCM_TOKEN.test(parsed.data.fcmToken)) {
    throw new AppError(400, 'invalid_request', 'Expected a push token from this phone.')
  }
  const id = await registerDevice(
    c.env.DB,
    wallet,
    { fcmToken: parsed.data.fcmToken, model: parsed.data.model ?? null, appVersion: parsed.data.appVersion ?? null },
    crypto.randomUUID(),
    Math.floor(Date.now() / 1000),
  )
  const body: DeviceResponse = { id }
  return c.json(body)
})

// DELETE /v1/devices/:id 🔒 — stop alarms to this phone (sign-out, notifications turned off).
deviceRoutes.delete('/:id', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(wallet, (n, v) => c.header(n, v))
  const deleted = await deleteDevice(c.env.DB, wallet, c.req.param('id'))
  if (!deleted) throw new AppError(404, 'device_not_found', 'This phone is not registered.')
  return c.body(null, 204)
})
