import { Hono } from 'hono'

import type { HealthResponse } from '../contract'
import { getPollerLastRunAt } from '../db/meta'

export const healthRoutes = new Hono<{ Bindings: Env }>()

healthRoutes.get('/', async (c) => {
  try {
    const lastRun = await getPollerLastRunAt(c.env.DB)
    const body: HealthResponse = {
      ok: true,
      pollerLastRunAt: lastRun === null ? null : new Date(lastRun * 1000).toISOString(),
    }
    return c.json(body)
  } catch (err) {
    // Health must answer even when D1 does not; the app shows "backend degraded", not a crash.
    console.error(JSON.stringify({ msg: 'health_db_error', message: err instanceof Error ? err.message : String(err) }))
    const body: HealthResponse = { ok: false, pollerLastRunAt: null }
    return c.json(body, 503)
  }
})
