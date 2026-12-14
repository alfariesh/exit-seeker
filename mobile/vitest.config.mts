import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Unit tests for pure modules under src/lib and the config plugins (ARCHITECTURE.md §12). UI is tested on the phone.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts', 'plugins/**/*.test.mjs'],
    environment: 'node',
  },
})
