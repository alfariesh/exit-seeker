// Seeker features (Phase 5.2, D-047): the Genesis Token check, the slot bonus at sign-in and `.skr` lookups.
// Chain answers are replayed from real mainnet data in test/fixtures (sgt-*.json, skr-alice.json).
import { env, exports } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { errorEnvelopeSchema, sessionResponseSchema, skrNameResponseSchema } from '../src/contract'
import { planSeekerClaim, slotLimitFor } from '../src/domain/seeker'
import { getHeldSeekerMints } from '../src/services/sgt'
import { SolanaRpcError } from '../src/services/solana-rpc'
import sgtMints from './fixtures/sgt-mints.json'
import sgtAccounts from './fixtures/sgt-token-accounts.json'
import alice from './fixtures/skr-alice.json'
import { createTestWallet, freshIp, post, requestPayload, signedBody } from './siws-helpers'

const SGT_A = sgtMints.mints.sgtA.address
const SGT_B = sgtMints.mints.sgtB.address
const PYUSD = sgtMints.mints.pyusd.address

type TokenAccount = (typeof sgtAccounts.result.value)[number]

/** One Token-2022 account of the fixture wallet, moved to another mint and amount. */
function tokenAccount(mint: string, amount: string): TokenAccount {
  const real = sgtAccounts.result.value[0]
  if (!real) throw new Error('fixture has no account')
  const copy = structuredClone(real)
  copy.account.data.parsed.info.mint = mint
  copy.account.data.parsed.info.tokenAmount.amount = amount
  copy.pubkey = `${mint.slice(0, 20)}${amount}`.padEnd(44, '1').slice(0, 44)
  return copy
}

type Chain = {
  /** Token-2022 accounts returned for any owner. */
  accounts?: TokenAccount[]
  /** Accounts by address for getAccountInfo; anything else reads as missing. */
  named?: Record<string, { owner: string; data: string }>
  /** Answer every call with this HTTP status instead. */
  failWith?: number
}

let fetchSpy: ReturnType<typeof vi.spyOn> | undefined
let methods: string[] = []

function fakeChain(chain: Chain) {
  methods = []
  const mintData = new Map(Object.values(sgtMints.mints).map((m) => [m.address, m]))
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
    const request = JSON.parse(String(init?.body)) as { id: unknown; method: string; params: unknown[] }
    methods.push(request.method)
    if (chain.failWith) return new Response('upstream down', { status: chain.failWith })
    let result: unknown
    if (request.method === 'getTokenAccountsByOwner') {
      result = { context: { slot: 1 }, value: chain.accounts ?? [] }
    } else if (request.method === 'getMultipleAccounts') {
      const wanted = request.params[0] as string[]
      result = {
        context: { slot: 1 },
        value: wanted.map((address) => {
          const m = mintData.get(address)
          return m
            ? { data: [m.data, 'base64'], executable: false, lamports: m.lamports, owner: m.owner, space: m.space }
            : null
        }),
      }
    } else if (request.method === 'getAccountInfo') {
      const account = chain.named?.[request.params[0] as string]
      result = {
        context: { slot: 1 },
        value: account
          ? { data: [account.data, 'base64'], executable: false, lamports: 1, owner: account.owner, space: 0 }
          : null,
      }
    } else {
      return new Response(JSON.stringify({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'x' } }))
    }
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: request.id, result }), {
      headers: { 'content-type': 'application/json' },
    })
  })
}

afterEach(() => {
  fetchSpy?.mockRestore()
  fetchSpy = undefined
})

describe('planSeekerClaim', () => {
  const none = new Set<string>()

  it('does nothing for a wallet without a Genesis Token', () => {
    expect(planSeekerClaim(null, [], none)).toEqual({ kind: 'none' })
  })
  it('keeps the token the wallet claimed while it still holds it', () => {
    expect(planSeekerClaim('A', ['B', 'A'], none)).toEqual({ kind: 'keep', mint: 'A' })
  })
  it('claims the first held token on a first check', () => {
    expect(planSeekerClaim(null, ['A', 'B'], none)).toEqual({ kind: 'claim', mint: 'A' })
  })
  it('prefers a token no other wallet names', () => {
    expect(planSeekerClaim(null, ['A', 'B'], new Set(['A']))).toEqual({ kind: 'claim', mint: 'B' })
  })
  it('takes a token another row still names when it is the only one held (that row is out of date)', () => {
    expect(planSeekerClaim(null, ['A'], new Set(['A']))).toEqual({ kind: 'claim', mint: 'A' })
  })
  it('moves to a newly held token when the old one left the wallet', () => {
    expect(planSeekerClaim('A', ['B'], none)).toEqual({ kind: 'claim', mint: 'B' })
  })
  it('releases the bonus when the wallet holds no Genesis Token any more', () => {
    expect(planSeekerClaim('A', [], none)).toEqual({ kind: 'release', mint: 'A' })
  })
  it('maps the result to the slot limit', () => {
    expect(slotLimitFor(true)).toBe(10)
    expect(slotLimitFor(false)).toBe(3)
  })
})

describe('getHeldSeekerMints (Solana Mobile package over our RPC)', () => {
  const owner = sgtAccounts.owner

  it('finds the Genesis Token in a real holder wallet', async () => {
    fakeChain({ accounts: sgtAccounts.result.value })
    expect(await getHeldSeekerMints(env, owner)).toEqual([SGT_A])
    expect(methods).toEqual(['getTokenAccountsByOwner', 'getMultipleAccounts'])
  })

  it('ignores other Token-2022 tokens, and a Genesis Token account that was emptied', async () => {
    fakeChain({ accounts: [tokenAccount(PYUSD, '5000000'), tokenAccount(SGT_B, '0')] })
    expect(await getHeldSeekerMints(env, owner)).toEqual([])
  })

  it('lists every Genesis Token of a wallet with two, in member order', async () => {
    fakeChain({ accounts: [tokenAccount(SGT_A, '1'), tokenAccount(SGT_B, '1')] })
    // sgtB is member 122052, sgtA member 122053.
    expect(await getHeldSeekerMints(env, owner)).toEqual([SGT_B, SGT_A])
  })

  it('answers an empty wallet after one request', async () => {
    fakeChain({ accounts: [] })
    expect(await getHeldSeekerMints(env, owner)).toEqual([])
    expect(methods).toEqual(['getTokenAccountsByOwner'])
  })

  it('throws when the RPC fails: an outage is never "no Seeker"', async () => {
    fakeChain({ failWith: 503 })
    await expect(getHeldSeekerMints(env, owner)).rejects.toBeInstanceOf(SolanaRpcError)
  })
})

async function signIn(wallet: Awaited<ReturnType<typeof createTestWallet>>) {
  const response = await post('/v1/auth/siws/verify', await signedBody(wallet, await requestPayload()))
  expect(response.status).toBe(200)
  return sessionResponseSchema.parse(await response.json())
}

async function walletRow(address: string) {
  return env.DB.prepare('SELECT sgt_mint, slot_limit, skr_name FROM wallets WHERE address = ?1')
    .bind(address)
    .first<{ sgt_mint: string | null; slot_limit: number; skr_name: string | null }>()
}

describe('sign-in with the Seeker checks', () => {
  it('verifies a Genesis Token holder: Seeker, 10 slots, the mint stored', async () => {
    const wallet = await createTestWallet()
    fakeChain({ accounts: [tokenAccount(SGT_A, '1')] })
    const session = await signIn(wallet)
    expect(session.wallet).toMatchObject({ isSeeker: true, slotLimit: 10, skrName: null })
    expect(await walletRow(wallet.address)).toMatchObject({ sgt_mint: SGT_A, slot_limit: 10 })
  })

  it('gives a wallet without one the normal limit', async () => {
    const wallet = await createTestWallet()
    fakeChain({ accounts: [tokenAccount(PYUSD, '1000')] })
    const session = await signIn(wallet)
    expect(session.wallet).toMatchObject({ isSeeker: false, slotLimit: 3 })
  })

  it('one token backs one wallet: the wallet holding it now takes it over', async () => {
    const first = await createTestWallet()
    const second = await createTestWallet()
    fakeChain({ accounts: [tokenAccount(SGT_B, '1')] })
    await signIn(first)
    // The token moved to the second wallet; the first one's row is out of date until it signs in again.
    const session = await signIn(second)
    expect(session.wallet).toMatchObject({ isSeeker: true, slotLimit: 10 })
    expect(await walletRow(first.address)).toMatchObject({ sgt_mint: null, slot_limit: 3 })
    const claims = await env.DB.prepare('SELECT COUNT(*) AS n FROM wallets WHERE sgt_mint = ?1')
      .bind(SGT_B)
      .first<{ n: number }>()
    expect(claims?.n).toBe(1)
  })

  it('takes the bonus back when the token left the wallet', async () => {
    const wallet = await createTestWallet()
    fakeChain({ accounts: [tokenAccount(SGT_A, '1')] })
    await signIn(wallet)
    fakeChain({ accounts: [tokenAccount(SGT_A, '0')] })
    const session = await signIn(wallet)
    expect(session.wallet).toMatchObject({ isSeeker: false, slotLimit: 3 })
  })

  it('never blocks sign-in: an RPC outage keeps the stored Seeker status', async () => {
    const wallet = await createTestWallet()
    fakeChain({ accounts: [tokenAccount(SGT_A, '1')] })
    await signIn(wallet)
    fakeChain({ failWith: 502 })
    const session = await signIn(wallet)
    expect(session.wallet).toMatchObject({ isSeeker: true, slotLimit: 10 })
  })

  it('stores no name for a wallet that picked no primary .skr name', async () => {
    const wallet = await createTestWallet()
    fakeChain({ accounts: [] })
    await signIn(wallet)
    expect(methods).toContain('getAccountInfo')
    expect((await walletRow(wallet.address))?.skr_name).toBeNull()
  })
})

const getName = (name: string) =>
  exports.default.fetch(`https://api.test/v1/names/${encodeURIComponent(name)}`, {
    headers: { 'cf-connecting-ip': freshIp() },
  })

describe('GET /v1/names/:name', () => {
  const named = { [alice.nameAccount]: { owner: alice.account.owner, data: alice.account.data } }

  it('resolves a registered .skr name to its owner (real alice.skr account)', async () => {
    fakeChain({ named })
    const response = await getName('Alice.skr')
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(skrNameResponseSchema.parse(await response.json())).toEqual({
      name: 'alice.skr',
      address: alice.ownerWallet,
    })
  })

  it('accepts the bare label too', async () => {
    fakeChain({ named })
    expect(skrNameResponseSchema.parse(await (await getName('alice')).json()).address).toBe(alice.ownerWallet)
  })

  it('answers 404 for a name nobody registered', async () => {
    fakeChain({ named })
    const response = await getName('nobody-has-this.skr')
    expect(response.status).toBe(404)
    expect(errorEnvelopeSchema.parse(await response.json()).error.code).toBe('name_not_found')
  })

  it.each(['alice.sol', 'a.b.skr', ' .skr', 'x'.repeat(65)])(
    'refuses %s with 400 before any RPC read',
    async (name) => {
      fakeChain({ named })
      const response = await getName(name)
      expect(response.status).toBe(400)
      expect(errorEnvelopeSchema.parse(await response.json()).error.code).toBe('invalid_name')
      expect(methods).toEqual([])
    },
  )

  it('answers 503 when the RPC fails, never "not registered"', async () => {
    fakeChain({ failWith: 500 })
    const response = await getName('alice.skr')
    expect(response.status).toBe(503)
    expect(errorEnvelopeSchema.parse(await response.json()).error.code).toBe('rpc_unavailable')
  })
})
