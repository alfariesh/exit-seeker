import path from 'node:path'

import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'))
      return {
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          // Tests never see real secrets: placeholders only (ARCHITECTURE.md §4.5).
          bindings: {
            TEST_MIGRATIONS: migrations,
            COINGECKO_API_KEY: 'test',
            SESSION_SECRET: 'test-session-secret-placeholder-not-a-real-secret',
            SOLANA_RPC_URL: 'https://rpc.test/',
          },
        },
      }
    }),
  ],
  test: {
    setupFiles: ['./test/apply-migrations.ts'],
  },
})
