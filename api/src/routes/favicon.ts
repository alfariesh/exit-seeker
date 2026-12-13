import { Hono } from 'hono'

import favicon from '../assets/favicon.png'

export const faviconRoutes = new Hono<{ Bindings: Env }>()

// GET /favicon.ico — the icon wallets show next to "Exit" when they ask to connect (ARCHITECTURE.md §5: identity
// icon 'favicon.ico', relative to APP_ORIGIN). PNG bytes: wallets and browsers sniff the format, not the name.
faviconRoutes.get('/', (c) =>
  c.body(favicon, 200, { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' }),
)
