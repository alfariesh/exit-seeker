import { Hono } from 'hono'

import type { HealthResponse } from '../contract'
import { getPollerLastRunAt } from '../db/meta'
import { createCoinGeckoClient } from '../services/coingecko'

export const healthRoutes = new Hono<{ Bindings: Env }>()

healthRoutes.get('/', async (c) => {
  try {
    const lastRun = await getPollerLastRunAt(c.env.DB)
    const body: HealthResponse = {
      ok: true,
      pollerLastRunAt: lastRun === null ? null : new Date(lastRun * 1000).toISOString(),
    }
    const creditsRemaining = await readCreditsRemaining(c.env)
    if (creditsRemaining !== null) body.creditsRemaining = creditsRemaining
    return c.json(body)
  } catch (err) {
    // Health must answer even when D1 does not; the app shows "backend degraded", not a crash.
    console.error(JSON.stringify({ msg: 'health_db_error', message: err instanceof Error ? err.message : String(err) }))
    const body: HealthResponse = { ok: false, pollerLastRunAt: null }
    return c.json(body, 503)
  }
})

// Monthly CoinGecko credits left (E12, cached 5 minutes). Optional: health stays "ok" when CoinGecko is down.
async function readCreditsRemaining(env: Env): Promise<number | null> {
  try {
    return await createCoinGeckoClient(env).getRemainingCredits()
  } catch (err) {
    console.warn(
      JSON.stringify({ msg: 'health_usage_unavailable', message: err instanceof Error ? err.message : String(err) }),
    )
    return null
  }
}
