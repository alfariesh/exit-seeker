import { LEVEL1_MAX_POOLS } from '../config/constants'
import type { ChartRange, TokenBlock, TokenChart, TokenDetail } from '../contract'
import { readPoolHistory } from '../db/pool-state'
import { readTokenMeta } from '../db/token-meta'
import { toChartPoints } from '../domain/chart'
import { isAlwaysLiquid, metadataMint } from '../domain/known-mints'
import type { LiquiditySample } from '../domain/liquidity-change'
import { largestPools, orientPool, type PoolSnapshot } from '../domain/pools'
import { buildTokenDetail, type TokenFacts } from '../domain/token-detail'
import { createCoinGeckoClient } from './coingecko'
import { createTokenData } from './token-data'

// GET /tokens/:mint: every block is fetched on its own, in parallel, and a failed upstream call empties only its
// block (listed in `unavailable`). Only when the token, its pools and its security facts all fail, and there is no
// position to show, does the whole request fail. Returns null when CoinGecko does not know the token at all.

type Settled<T> = { ok: true; value: T } | { ok: false; error: unknown } | null

async function settle<T>(run: (() => Promise<T>) | null): Promise<Settled<T>> {
  if (!run) return null
  try {
    return { ok: true, value: await run() }
  } catch (error) {
    return { ok: false, error }
  }
}

function logBlockFailure(block: TokenBlock, error: unknown): void {
  const kind = error instanceof Error && 'kind' in error ? String(error.kind) : 'error'
  console.warn(JSON.stringify({ msg: 'token_block_unavailable', block, kind }))
}

export async function loadTokenDetail(env: Env, mint: string, wallet: string | null): Promise<TokenDetail | null> {
  const coingecko = createCoinGeckoClient(env)
  const data = createTokenData(coingecko)
  const dataMint = metadataMint(mint)
  const knownLiquid = isAlwaysLiquid(mint)

  const [token, pools, security, holders, pnl, balances] = await Promise.all([
    settle(() => data.getToken(dataMint)),
    settle(() => data.getLargestPools(dataMint, LEVEL1_MAX_POOLS)),
    // SOL and stablecoins carry no door signals (PRODUCT.md §6.2), so their security facts are not fetched.
    settle(knownLiquid ? null : () => data.getSecurity(dataMint)),
    settle(wallet && !knownLiquid ? () => data.getTopHolders(dataMint) : null),
    settle(wallet ? () => data.getWalletPnl(wallet, dataMint) : null),
    settle(wallet ? () => coingecko.getWalletBalances(wallet) : null),
  ])

  const unavailable: TokenBlock[] = []
  const blocks: [TokenBlock, Settled<unknown>][] = [
    ['token', token],
    ['pools', pools],
    ['security', security],
    ['holders', holders],
    ['pnl', pnl],
    ['position', balances],
  ]
  for (const [block, result] of blocks) {
    if (result && !result.ok) {
      unavailable.push(block)
      logBlockFailure(block, result.error)
    }
  }

  const positionRow = balances?.ok ? (balances.value.rows.find((r) => r.mint === mint) ?? null) : null
  const coreFailed = [token, pools, security].every((r) => r === null || !r.ok)
  if (coreFailed && !positionRow) {
    const failure = [token, pools, security].find((r) => r !== null && !r.ok)
    if (failure && !failure.ok) throw failure.error
  }

  let facts: TokenFacts | null = token?.ok ? token.value.value : null
  if (token && !token.ok) {
    // Names and icons stored for the portfolio are a fine stand-in; the price then comes from the position.
    const meta = await readTokenMeta(env.DB, [dataMint]).catch(() => new Map())
    const row = meta.get(dataMint)
    facts = row ? { symbol: row.symbol, name: row.name, iconUrl: row.iconUrl, priceUsd: null } : null
  }

  const oriented: PoolSnapshot[] | null = pools?.ok
    ? largestPools(
        pools.value.value.map((p) => orientPool(p, dataMint)).filter((p): p is PoolSnapshot => p !== null),
        LEVEL1_MAX_POOLS,
      )
    : null

  const knownToken = token?.ok && token.value.value !== null
  // SOL and the stablecoins always have an answer, whatever CoinGecko says about the mint.
  if (!knownLiquid && token?.ok && !knownToken && oriented?.length === 0 && !positionRow) return null

  let history = new Map<string, LiquiditySample[]>()
  if (oriented && oriented.length > 0) {
    history = await readPoolHistory(
      env.DB,
      oriented.map((p) => p.address),
    ).catch((err: unknown) => {
      console.warn(JSON.stringify({ msg: 'pool_history_failed', message: err instanceof Error ? err.message : '' }))
      return new Map<string, LiquiditySample[]>()
    })
  }

  const now = Date.now()
  const times = [
    token?.ok ? token.value.fetchedAtMs : null,
    pools?.ok ? pools.value.fetchedAtMs : null,
    balances?.ok ? balances.value.fetchedAtMs : null,
  ].filter((t): t is number => t !== null)
  const updatedAt = new Date(times.length > 0 ? Math.min(...times) : now).toISOString()

  return buildTokenDetail({
    mint,
    wallet,
    token: facts,
    position: positionRow,
    pools: oriented,
    security: security?.ok ? security.value : null,
    holders: holders?.ok ? holders.value : null,
    pnl: pnl?.ok ? pnl.value : null,
    history,
    unavailable,
    nowMs: now,
    updatedAt,
  })
}

/** GET /tokens/:mint/chart. Throws `CoinGeckoError` when neither CoinGecko nor the cache can answer. */
export async function loadTokenChart(env: Env, mint: string, range: ChartRange): Promise<TokenChart> {
  const data = createTokenData(createCoinGeckoClient(env))
  const candles = await data.getCandles(metadataMint(mint), range)
  return {
    mint,
    range,
    points: toChartPoints(candles.value),
    updatedAt: new Date(candles.fetchedAtMs).toISOString(),
  }
}
