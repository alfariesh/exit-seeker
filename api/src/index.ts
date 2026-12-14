import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import { MAX_BODY_BYTES } from './config/constants'
import { errorResponse, handleError, handleNotFound } from './lib/errors'
import { runPoller } from './poller/run'
import { adminRoutes } from './routes/admin'
import { alarmRoutes } from './routes/alarms'
import { authRoutes } from './routes/auth'
import { deviceRoutes } from './routes/devices'
import { exitRoutes } from './routes/exits'
import { faviconRoutes } from './routes/favicon'
import { healthRoutes } from './routes/health'
import { meRoutes } from './routes/me'
import { nameRoutes } from './routes/names'
import { rpcRoutes } from './routes/rpc'
import { sampleWalletRoutes } from './routes/sample-wallets'
import { tokenRoutes } from './routes/tokens'
import { walletRoutes } from './routes/wallets'
import { wellKnownRoutes } from './routes/well-known'

const app = new Hono<{ Bindings: Env }>()

// No route takes more than a signed transaction or a small JSON-RPC batch; a larger body is cut off while it is
// still being read, before any handler buffers it.
app.use(
  '/v1/*',
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => errorResponse(c, 413, 'request_too_large', 'The request is too large.'),
  }),
)

app.route('/favicon.ico', faviconRoutes)
app.route('/.well-known', wellKnownRoutes)
app.route('/v1/health', healthRoutes)
app.route('/v1/auth', authRoutes)
app.route('/v1/me', meRoutes)
app.route('/v1/names', nameRoutes)
app.route('/v1/rpc', rpcRoutes)
app.route('/v1/wallets', walletRoutes)
app.route('/v1/sample-wallets', sampleWalletRoutes)
app.route('/v1/tokens', tokenRoutes)
app.route('/v1/exits', exitRoutes)
app.route('/v1/alarms', alarmRoutes)
app.route('/v1/devices', deviceRoutes)
app.route('/v1/admin', adminRoutes)

app.notFound(handleNotFound)
app.onError(handleError)

export default {
  fetch: app.fetch,
  // The poller, every minute (ARCHITECTURE.md §4.4). A failed run is logged and the next minute tries again.
  async scheduled(controller, env, ctx) {
    try {
      const report = await runPoller(env, (p) => ctx.waitUntil(p), controller.scheduledTime)
      console.log(JSON.stringify({ msg: 'poller_run', ...report }))
    } catch (err) {
      console.error(
        JSON.stringify({
          msg: 'poller_failed',
          name: err instanceof Error ? err.name : 'unknown',
          message: err instanceof Error ? err.message : String(err),
        }),
      )
    }
  },
} satisfies ExportedHandler<Env>
