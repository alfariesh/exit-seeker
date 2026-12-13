import { env, exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'

import { errorEnvelopeSchema, healthResponseSchema } from '../src/contract'

describe('GET /v1/health', () => {
  it('answers ok with an empty poller field before the poller has run', async () => {
    const res = await exports.default.fetch('https://api.test/v1/health')
    expect(res.status).toBe(200)
    expect(healthResponseSchema.parse(await res.json())).toEqual({ ok: true, pollerLastRunAt: null })
  })

  it('reports the poller run time when one is recorded', async () => {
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
