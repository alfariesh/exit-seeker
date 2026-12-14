// The test pool resolves `@solana/*` through their package.json `browser` field, so tests get Kit's browser build,
// which refuses WebCrypto unless `isSecureContext` is true. `wrangler deploy` bundles the `workerd` build, which
// makes no such check (D-047). Declaring the context secure makes the tests run what production runs.
Object.defineProperty(globalThis, 'isSecureContext', { value: true, configurable: true })

// Sign-in now reads the chain (Seeker checks). Tests that do not fake the RPC get a quick "unavailable" from the
// placeholder host instead of a DNS failure, so no test depends on the network. Tests that spy on fetch replace
// this and restore it afterwards.
const realFetch = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input)
  if (url.startsWith('https://rpc.test/')) return new Response('placeholder RPC', { status: 503 })
  return realFetch(input, init)
}
