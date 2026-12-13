#!/usr/bin/env node
// Copies api/src/contract.ts (the API contract, source of truth) to mobile/src/lib/api/contract.ts.
//   node scripts/sync-contract.mjs            write the copy
//   node scripts/sync-contract.mjs --check    exit 1 if the copy is missing or stale (used by `npm run check`)
//   --target <path>                           write or check another file (tests of this script)
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(root, 'api/src/contract.ts')
const args = process.argv.slice(2)
const check = args.includes('--check')
const targetIndex = args.indexOf('--target')
const target = targetIndex >= 0 ? resolve(args[targetIndex + 1]) : resolve(root, 'mobile/src/lib/api/contract.ts')

const header =
  '// GENERATED FILE — do not edit. Source: api/src/contract.ts\n' +
  '// Regenerate with `npm run sync:contract` in api/.\n'
const expected = header + readFileSync(source, 'utf8')

if (check) {
  const current = existsSync(target) ? readFileSync(target, 'utf8') : null
  if (current !== expected) {
    console.error(`Contract copy is ${current === null ? 'missing' : 'stale'}: ${target}`)
    console.error('Run `npm run sync:contract` in api/.')
    process.exit(1)
  }
  console.log('Contract copy is up to date.')
} else {
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, expected)
  console.log(`Wrote ${target}`)
}
