// Session tokens (ARCHITECTURE.md §5): HS256 JWTs signed with SESSION_SECRET, valid 30 days. The wallet address
// of an authenticated request comes only from here, never from the request body (§10).
import type { MiddlewareHandler } from 'hono'
import { sign, verify } from 'hono/jwt'

import { SESSION_AUDIENCE, SESSION_SECRET_MIN_LENGTH, SESSION_TTL_SECONDS } from '../config/constants'
import { isSolanaAddress } from '../domain/solana-address'
import { AppError } from './errors'

export type SessionVariables = { wallet: string }

function secretOf(env: Env): string {
  const secret = env.SESSION_SECRET
  if (typeof secret !== 'string' || secret.length < SESSION_SECRET_MIN_LENGTH) {
    // A misconfigured Worker must not hand out tokens that anyone could forge.
    console.error(JSON.stringify({ msg: 'session_secret_unusable' }))
    throw new AppError(500, 'internal_error', 'Something went wrong on our side.')
  }
  return secret
}

export async function issueSession(env: Env, address: string, nowSec: number) {
  const expiresAtSec = nowSec + SESSION_TTL_SECONDS
  const token = await sign(
    { sub: address, iat: nowSec, exp: expiresAtSec, iss: env.APP_ORIGIN, aud: SESSION_AUDIENCE },
    secretOf(env),
    'HS256',
  )
  return { token, expiresAt: new Date(expiresAtSec * 1000).toISOString() }
}

/** Requires `Authorization: Bearer <token>` and puts the session's wallet in `c.var.wallet`. */
export const requireSession: MiddlewareHandler<{ Bindings: Env; Variables: SessionVariables }> = async (c, next) => {
  const header = c.req.header('authorization') ?? ''
  const match = /^Bearer ([A-Za-z0-9_\-.]+)$/.exec(header)
  if (!match?.[1]) throw new AppError(401, 'unauthorized', 'Sign in to continue.')

  let payload
  try {
    payload = await verify(match[1], secretOf(c.env), {
      alg: 'HS256',
      iss: c.env.APP_ORIGIN,
      aud: SESSION_AUDIENCE,
    })
  } catch (err) {
    if (err instanceof AppError) throw err
    const expired = err instanceof Error && err.name === 'JwtTokenExpired'
    throw expired
      ? new AppError(401, 'session_expired', 'Your session has ended. Sign in again.')
      : new AppError(401, 'unauthorized', 'Sign in to continue.')
  }
  if (typeof payload.sub !== 'string' || !isSolanaAddress(payload.sub)) {
    throw new AppError(401, 'unauthorized', 'Sign in to continue.')
  }
  c.set('wallet', payload.sub)
  await next()
}
