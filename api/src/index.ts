import { Hono } from 'hono'

import { handleError, handleNotFound } from './lib/errors'
import { healthRoutes } from './routes/health'
import { walletRoutes } from './routes/wallets'

const app = new Hono<{ Bindings: Env }>()

app.route('/v1/health', healthRoutes)
app.route('/v1/wallets', walletRoutes)

app.notFound(handleNotFound)
app.onError(handleError)

export default app
