import { Hono } from 'hono'

import { handleError, handleNotFound } from './lib/errors'
import { alarmRoutes } from './routes/alarms'
import { authRoutes } from './routes/auth'
import { deviceRoutes } from './routes/devices'
import { exitRoutes } from './routes/exits'
import { faviconRoutes } from './routes/favicon'
import { healthRoutes } from './routes/health'
import { meRoutes } from './routes/me'
import { rpcRoutes } from './routes/rpc'
import { sampleWalletRoutes } from './routes/sample-wallets'
import { tokenRoutes } from './routes/tokens'
import { walletRoutes } from './routes/wallets'
import { wellKnownRoutes } from './routes/well-known'

const app = new Hono<{ Bindings: Env }>()

app.route('/favicon.ico', faviconRoutes)
app.route('/.well-known', wellKnownRoutes)
app.route('/v1/health', healthRoutes)
app.route('/v1/auth', authRoutes)
app.route('/v1/me', meRoutes)
app.route('/v1/rpc', rpcRoutes)
app.route('/v1/wallets', walletRoutes)
app.route('/v1/sample-wallets', sampleWalletRoutes)
app.route('/v1/tokens', tokenRoutes)
app.route('/v1/exits', exitRoutes)
app.route('/v1/alarms', alarmRoutes)
app.route('/v1/devices', deviceRoutes)

app.notFound(handleNotFound)
app.onError(handleError)

export default app
