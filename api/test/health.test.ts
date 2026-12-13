import { env, exports } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { errorEnvelopeSchema, healthResponseSchema } from '../src/contract'

// CoinGecko's usage endpoint (E12) is faked: tests never reach the network.
function fakeUsage(status: number) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(
      async () =>
        new Response(status === 200 ? JSON.stringify({ current_remaining_monthly_calls: 487_654 }) : null, { status }),
    )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GET /v1/health', () => {
  it('answers ok with an empty poller field before the poller has run', async () => {
    fakeUsage(401)
    const res = await exports.default.fetch('https://api.test/v1/health')
    expect(res.status).toBe(200)
    expect(healthResponseSchema.parse(await res.json())).toEqual({ ok: true, pollerLastRunAt: null })
  })

  it('reports the monthly CoinGecko credits left when the usage check works', async () => {
    const spy = fakeUsage(200)
    const body = healthResponseSchema.parse(await (await exports.default.fetch('https://api.test/v1/health')).json())
    expect(body.creditsRemaining).toBe(487_654)
    expect(String(spy.mock.calls[0]?.[0])).toBe('https://pro-api.coingecko.com/api/v3/key')
  })

  it('reports the poller run time when one is recorded', async () => {
    fakeUsage(200)
    await env.DB.prepare(
      "INSERT INTO cache (key, value, expires_at) VALUES ('meta:poller_last_run_at', '1765584000', 0)",
    ).run()
    const res = await exports.default.fetch('https://api.test/v1/health')
    const body = healthResponseSchema.parse(await res.json())
    expect(body.pollerLastRunAt).toBe('2025-12-13T00:00:00.000Z')
  })
})

describe('error envelope', () => {
  it('returns the envelope for unknown routes', async () => {
    const res = await exports.default.fetch('https://api.test/v1/nope')
    expect(res.status).toBe(404)
    expect(errorEnvelopeSchema.parse(await res.json()).error.code).toBe('not_found')
  })
})

describe('migration', () => {
  it('creates every table from ARCHITECTURE.md §4.2', async () => {
    const { results } = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name != 'd1_migrations' ORDER BY name",
    ).all<{ name: string }>()
    expect(results.map((r) => r.name)).toEqual([
      'alarm_events',
      'alarm_rules',
      'cache',
      'devices',
      'nonces',
      'pool_state',
      'token_meta',
      'usage_daily',
      'wallets',
    ])
  })
})
