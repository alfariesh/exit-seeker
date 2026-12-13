import { Hono } from 'hono'

import { handleError, handleNotFound } from './lib/errors'
import { healthRoutes } from './routes/health'

const app = new Hono<{ Bindings: Env }>()

app.route('/v1/health', healthRoutes)

app.notFound(handleNotFound)
app.onError(handleError)

export default app
