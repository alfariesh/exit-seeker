import { Hono } from 'hono'

import { NAME_LOOKUPS_PER_MINUTE } from '../config/constants'
import type { SkrNameResponse } from '../contract'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { lookupSkrName } from '../services/skr'

export const nameRoutes = new Hono<{ Bindings: Env }>()

const lookupLimiter = new FixedWindowLimiter(NAME_LOOKUPS_PER_MINUTE, 60_000)

// GET /v1/names/:name — a `.skr` name to the wallet that owns it now, for watch mode (DATA.md §6, D-047). Public;
// the input is checked before any RPC read, and nothing is cached: names can change hands.
nameRoutes.get('/:name', async (c) => {
  const ip = c.req.header('cf-connecting-ip') ?? 'unknown'
  const retryAfter = lookupLimiter.hit(ip, Date.now())
  if (retryAfter > 0) {
    c.header('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }

  const input = c.req.param('name')
  const result = input.length > 64 ? ({ kind: 'invalid' } as const) : await lookupSkrName(c.env, input)
  switch (result.kind) {
    case 'invalid':
      throw new AppError(400, 'invalid_name', 'That is not a .skr name. Enter one like alice.skr.')
    case 'not_found':
      throw new AppError(404, 'name_not_found', `${result.name} is not registered, or it has expired.`)
    case 'unsupported':
      throw new AppError(422, 'name_unsupported', `${result.name} cannot be read here. Paste its wallet address.`)
    case 'unavailable':
      throw new AppError(503, 'rpc_unavailable', 'Names cannot be looked up right now. Try again in a minute.')
    case 'found': {
      c.header('Cache-Control', 'no-store')
      const body: SkrNameResponse = { name: result.name, address: result.address }
      return c.json(body)
    }
  }
})
