import { generateKeyPairSync } from 'node:crypto'
import path from 'node:path'

import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'))
      // A throwaway RSA key made for this run only, so the FCM code signs real assertions against a fake Google.
      const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
      return {
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          // Tests never see real secrets: placeholders only (ARCHITECTURE.md §4.5).
          bindings: {
            TEST_MIGRATIONS: migrations,
            COINGECKO_API_KEY: 'test',
            SESSION_SECRET: 'test-session-secret-placeholder-not-a-real-secret',
            SOLANA_RPC_URL: 'https://rpc.test/',
            ADMIN_TOKEN: 'test-admin-token-placeholder-not-a-real-secret',
            FCM_CLIENT_EMAIL: 'exit-test@exit-test.iam.gserviceaccount.com',
            FCM_PRIVATE_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
            TEST_FCM_PUBLIC_KEY: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
          },
        },
      }
    }),
  ],
  test: {
    setupFiles: ['./test/apply-migrations.ts', './test/worker-setup.ts'],
  },
})
