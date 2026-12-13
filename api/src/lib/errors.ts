import type { Context, ErrorHandler, NotFoundHandler } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

import type { ErrorEnvelope } from '../contract'

export class AppError extends Error {
  readonly status: ContentfulStatusCode
  readonly code: string

  constructor(status: ContentfulStatusCode, code: string, message: string) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
  }
}

export function errorResponse(c: Context, status: ContentfulStatusCode, code: string, message: string) {
  const body: ErrorEnvelope = { error: { code, message } }
  return c.json(body, status)
}

export const handleError: ErrorHandler = (err, c) => {
  if (err instanceof AppError) {
    return errorResponse(c, err.status, err.code, err.message)
  }
  // Unknown errors are logged in full but never echoed: messages can carry upstream details.
  console.error(JSON.stringify({ msg: 'unhandled_error', name: err.name, message: err.message, path: c.req.path }))
  return errorResponse(c, 500, 'internal_error', 'Something went wrong on our side.')
}

export const handleNotFound: NotFoundHandler = (c) => errorResponse(c, 404, 'not_found', 'No such endpoint.')
