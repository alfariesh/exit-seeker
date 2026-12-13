import { Hono } from 'hono'

import { ANDROID_CERT_FINGERPRINTS, ANDROID_PACKAGE } from '../config/constants'

export const wellKnownRoutes = new Hono<{ Bindings: Env }>()

// GET /.well-known/assetlinks.json — Digital Asset Links. Wallets verify a dapp's identity URI against the calling
// app with it; without it they report the identity as unverified, and Solflare blocked our transactions (D-040).
wellKnownRoutes.get('/assetlinks.json', (c) =>
  c.json(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls', 'delegate_permission/common.get_login_creds'],
        target: {
          namespace: 'android_app',
          package_name: ANDROID_PACKAGE,
          sha256_cert_fingerprints: ANDROID_CERT_FINGERPRINTS,
        },
      },
    ],
    200,
    { 'cache-control': 'public, max-age=3600' },
  ),
)
