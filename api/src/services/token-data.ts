import { z } from 'zod'

import {
  CHART_FRESH_SECONDS,
  CHART_KEEP_SECONDS,
  HOLDERS_FRESH_SECONDS,
  POOL_LIST_FRESH_SECONDS,
  POOL_STATE_FRESH_SECONDS,
  SECURITY_FRESH_SECONDS,
  TOKEN_DETAIL_KEEP_SECONDS,
  TOKEN_FRESH_SECONDS,
  TOP_HOLDERS_COUNT,
  WALLET_PNL_FRESH_SECONDS,
  WALLET_PNL_PAGE_SIZE,
} from '../config/constants'
import type { ChartRange } from '../contract'
import { CHART_QUERIES } from '../domain/chart'
import type { PnlStat } from '../domain/pnl'
import { isExitAsset } from '../domain/known-mints'
import { mintFromTokenId, type RawPool } from '../domain/pools'
import type { TokenSecurity } from '../domain/signals'
import type { HolderRow, TokenFacts } from '../domain/token-detail'
import { type CoinGeckoClient, CoinGeckoError, type Fetched } from './coingecko'
import { cleanTokenText } from '../domain/token-text'

// Token-detail calls to CoinGecko (DATA.md §2: E2–E8). The schemas keep only the fields we read and transform
// nothing, so the cached copy parses with the same schema; numbers are parsed by the mappers below. A 404 means
// "CoinGecko does not know this token", which is an answer, not a failure.

const num = z.union([z.string(), z.number()]).nullable().optional()

export function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null
  const n = typeof value === 'number' ? value : value.trim() === '' ? NaN : Number(value)
  return Number.isFinite(n) ? n : null
}

const relationship = z.object({ data: z.object({ id: z.string() }) })

const dexIncluded = z
  .array(
    z.object({ id: z.string(), type: z.string(), attributes: z.object({ name: z.string().nullable().optional() }) }),
  )
  .optional()

// E3, one token through tokens/multi (the single-token form has no advantage and the same price).
const tokenSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        address: z.string(),
        symbol: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
        image_url: z.string().nullable().optional(),
        price_usd: num,
      }),
    }),
  ),
})

// E5, page 1 (up to 20 pools): only used to find the largest exit pools by reserve.
const poolListSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({ address: z.string(), reserve_in_usd: num }),
      relationships: z.object({ base_token: relationship, quote_token: relationship }),
    }),
  ),
})

// E6 with composition and volume breakdown.
const poolsMultiSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        address: z.string(),
        name: z.string(),
        reserve_in_usd: num,
        base_token_balance: num,
        quote_token_balance: num,
        base_token_liquidity_usd: num,
        quote_token_liquidity_usd: num,
        base_token_price_usd: num,
        quote_token_price_usd: num,
        price_change_percentage: z.object({ m5: num, m15: num, h1: num, h24: num }).partial().nullable().optional(),
        transactions: z
          .object({ h1: z.object({ buys: num, sells: num }).nullable().optional() })
          .nullable()
          .optional(),
        volume_usd: z.object({ h24: num }).partial().nullable().optional(),
        net_buy_volume_usd: z.object({ h1: num }).partial().nullable().optional(),
      }),
      relationships: z.object({ base_token: relationship, quote_token: relationship, dex: relationship }),
    }),
  ),
  included: dexIncluded,
})

// E4.
const infoSchema = z.object({
  data: z.object({
    attributes: z.object({
      gt_score: num,
      holders: z
        .object({ distribution_percentage: z.object({ top_10: num }).partial().nullable().optional() })
        .nullable()
        .optional(),
      mint_authority: z.string().nullable().optional(),
      freeze_authority: z.string().nullable().optional(),
      is_honeypot: z.union([z.boolean(), z.string()]).nullable().optional(),
      developer_holding_percentage: num,
    }),
  }),
})

// E7. Always 40 rows (DATA.md §2: `holders=max` returns 10, `holders=41` a 401).
const holdersSchema = z.object({
  data: z.object({
    attributes: z.object({
      holders: z.array(z.object({ rank: z.number().int(), address: z.string(), percentage: num })),
    }),
  }),
})

// E2.
const pnlSchema = z.object({
  data: z.object({
    attributes: z.object({
      token_stats: z
        .array(
          z.object({
            address: z.string(),
            realized_pnl_usd: num,
            unrealized_pnl_usd: num,
            average_buy_price_usd: num,
            total_buy_count: z.number().int().nullable().optional(),
            total_sell_count: z.number().int().nullable().optional(),
          }),
        )
        .nullable()
        .optional(),
    }),
  }),
})

// E8.
const ohlcvSchema = z.object({
  data: z.object({ attributes: z.object({ ohlcv_list: z.array(z.array(z.number())) }) }),
})

const NETWORK = '/onchain/networks/solana'

/** E6 accepts up to 50 pool addresses per call. */
export const POOLS_MULTI_BATCH = 50

function largestExitPoolAddresses(list: z.infer<typeof poolListSchema>, mint: string, limit: number): string[] {
  return list.data
    .filter((d) => {
      const base = mintFromTokenId(d.relationships.base_token.data.id)
      const quote = mintFromTokenId(d.relationships.quote_token.data.id)
      return base === mint ? isExitAsset(quote) : quote === mint && isExitAsset(base)
    })
    .map((d) => ({ address: d.attributes.address, reserve: toNumber(d.attributes.reserve_in_usd) ?? -1 }))
    .sort((a, b) => b.reserve - a.reserve)
    .slice(0, limit)
    .map((d) => d.address)
}

function toRawPools(body: z.infer<typeof poolsMultiSchema>): RawPool[] {
  const dexNames = new Map(
    (body.included ?? []).filter((i) => i.type === 'dex').map((i) => [i.id, i.attributes.name ?? i.id]),
  )
  return body.data.map(({ attributes: a, relationships: r }) => ({
    address: a.address,
    name: cleanTokenText(a.name) ?? a.address,
    dexId: r.dex.data.id,
    dexName: cleanTokenText(dexNames.get(r.dex.data.id)) ?? r.dex.data.id,
    baseTokenId: r.base_token.data.id,
    quoteTokenId: r.quote_token.data.id,
    baseBalance: toNumber(a.base_token_balance),
    quoteBalance: toNumber(a.quote_token_balance),
    baseLiquidityUsd: toNumber(a.base_token_liquidity_usd),
    quoteLiquidityUsd: toNumber(a.quote_token_liquidity_usd),
    basePriceUsd: toNumber(a.base_token_price_usd),
    quotePriceUsd: toNumber(a.quote_token_price_usd),
    reserveUsd: toNumber(a.reserve_in_usd),
    volume24hUsd: toNumber(a.volume_usd?.h24),
    buysH1: toNumber(a.transactions?.h1?.buys),
    sellsH1: toNumber(a.transactions?.h1?.sells),
    netBuyVolumeH1Usd: toNumber(a.net_buy_volume_usd?.h1),
    priceChange24hPct: toNumber(a.price_change_percentage?.h24),
    priceChangeM5Pct: toNumber(a.price_change_percentage?.m5),
    priceChangeM15Pct: toNumber(a.price_change_percentage?.m15),
    priceChangeH1Pct: toNumber(a.price_change_percentage?.h1),
  }))
}

function isNotFound(err: unknown): boolean {
  return err instanceof CoinGeckoError && err.status === 404
}

export function createTokenData(coingecko: CoinGeckoClient) {
  /** E3: name, symbol, icon and price; null when CoinGecko does not know the token. */
  async function getToken(mint: string): Promise<Fetched<TokenFacts | null>> {
    const res = await coingecko.cachedRequest(
      `cg:e3:${mint}`,
      `${NETWORK}/tokens/multi/${mint}`,
      {},
      tokenSchema,
      TOKEN_FRESH_SECONDS,
      TOKEN_DETAIL_KEEP_SECONDS,
    )
    const a = res.value.data.find((d) => d.attributes.address === mint)?.attributes
    const facts: TokenFacts | null = a
      ? {
          symbol: cleanTokenText(a.symbol),
          name: cleanTokenText(a.name),
          iconUrl: a.image_url && a.image_url.startsWith('https://') ? a.image_url : null,
          priceUsd: toNumber(a.price_usd),
        }
      : null
    return { ...res, value: facts }
  }

  /** E5 then E6: the `limit` largest exit pools by reserve, with balances. An unknown token has no pools. */
  async function getLargestPools(mint: string, limit: number): Promise<Fetched<RawPool[]>> {
    let list: Fetched<z.infer<typeof poolListSchema>>
    try {
      list = await coingecko.cachedRequest(
        `cg:e5:${mint}`,
        `${NETWORK}/tokens/${mint}/pools`,
        { page: 1 },
        poolListSchema,
        POOL_LIST_FRESH_SECONDS,
        TOKEN_DETAIL_KEEP_SECONDS,
      )
    } catch (err) {
      if (isNotFound(err)) return { value: [], fetchedAtMs: Date.now(), source: 'live' }
      throw err
    }
    // Only pools that pay out SOL or a stablecoin count as exits (D-033); the rest are not fetched.
    const addresses = largestExitPoolAddresses(list.value, mint, limit)
    if (addresses.length === 0) return { value: [], fetchedAtMs: list.fetchedAtMs, source: list.source }

    // Keyed by the sorted pool set, so a reordered list reuses the cached state.
    const key = `cg:e6:${[...addresses].sort().join(',')}`
    const res = await coingecko.cachedRequest(
      key,
      `${NETWORK}/pools/multi/${addresses.join(',')}`,
      { include: 'dex', include_composition: 'true', include_volume_breakdown: 'true' },
      poolsMultiSchema,
      POOL_STATE_FRESH_SECONDS,
      TOKEN_DETAIL_KEEP_SECONDS,
    )
    const pools = toRawPools(res.value)
    // The oldest of the two answers is the age of this block.
    return { value: pools, fetchedAtMs: Math.min(list.fetchedAtMs, res.fetchedAtMs), source: res.source }
  }

  /** E4: security facts; null when CoinGecko does not know the token. */
  async function getSecurity(mint: string): Promise<TokenSecurity | null> {
    try {
      const res = await coingecko.cachedRequest(
        `cg:e4:${mint}`,
        `${NETWORK}/tokens/${mint}/info`,
        {},
        infoSchema,
        SECURITY_FRESH_SECONDS,
        TOKEN_DETAIL_KEEP_SECONDS,
      )
      const a = res.value.data.attributes
      const honeypot = a.is_honeypot
      return {
        top10Pct: toNumber(a.holders?.distribution_percentage?.top_10),
        mintAuthority: a.mint_authority ?? null,
        freezeAuthority: a.freeze_authority ?? null,
        isHoneypot: typeof honeypot === 'boolean' ? honeypot : honeypot === 'unknown' ? 'unknown' : null,
        trustScore: toNumber(a.gt_score),
        devHoldingPct: toNumber(a.developer_holding_percentage),
      }
    } catch (err) {
      if (isNotFound(err)) return null
      throw err
    }
  }

  /** E7: the 40 largest holders; empty when CoinGecko does not know the token. */
  async function getTopHolders(mint: string): Promise<HolderRow[]> {
    try {
      const res = await coingecko.cachedRequest(
        `cg:e7:${mint}`,
        `${NETWORK}/tokens/${mint}/top_holders`,
        { holders: TOP_HOLDERS_COUNT },
        holdersSchema,
        HOLDERS_FRESH_SECONDS,
        TOKEN_DETAIL_KEEP_SECONDS,
      )
      return res.value.data.attributes.holders.map((h) => ({
        rank: h.rank,
        address: h.address,
        sharePct: toNumber(h.percentage),
      }))
    } catch (err) {
      if (isNotFound(err)) return []
      throw err
    }
  }

  /**
   * E2: the wallet's record for one token. E2 has no token filter, so one page of 300 is read per wallet, sorted
   * by money spent, which puts the positions a person is likeliest to look at first (D-033).
   */
  async function getWalletPnl(wallet: string, mint: string): Promise<PnlStat | null> {
    const res = await coingecko.cachedRequest(
      `cg:e2:${wallet}`,
      `/onchain/wallets/${wallet}/pnl`,
      { networks: 'solana', sort: 'total_buy_usd_desc', per_page: WALLET_PNL_PAGE_SIZE, page: 1 },
      pnlSchema,
      WALLET_PNL_FRESH_SECONDS,
      TOKEN_DETAIL_KEEP_SECONDS,
    )
    const s = (res.value.data.attributes.token_stats ?? []).find((t) => t.address === mint)
    if (!s) return null
    return {
      mint,
      realizedUsd: toNumber(s.realized_pnl_usd),
      unrealizedUsd: toNumber(s.unrealized_pnl_usd),
      averageBuyPriceUsd: toNumber(s.average_buy_price_usd),
      buyCount: s.total_buy_count ?? null,
      sellCount: s.total_sell_count ?? null,
    }
  }

  /** E8: candles for a chart range; empty when CoinGecko has none. */
  async function getCandles(mint: string, range: ChartRange): Promise<Fetched<number[][]>> {
    const q = CHART_QUERIES[range]
    try {
      const res = await coingecko.cachedRequest(
        `cg:e8:${mint}:${range}`,
        `${NETWORK}/tokens/${mint}/ohlcv/${q.timeframe}`,
        { aggregate: q.aggregate, limit: q.limit, currency: 'usd' },
        ohlcvSchema,
        CHART_FRESH_SECONDS,
        CHART_KEEP_SECONDS,
      )
      return { ...res, value: res.value.data.attributes.ohlcv_list }
    } catch (err) {
      if (isNotFound(err)) return { value: [], fetchedAtMs: Date.now(), source: 'live' }
      throw err
    }
  }

  /**
   * E5 for the poller: the `limit` largest exit pools of a token, addresses only. Shares the token-detail cache.
   * An unknown token has none.
   */
  async function getExitPoolAddresses(mint: string, limit: number): Promise<string[]> {
    try {
      const list = await coingecko.cachedRequest(
        `cg:e5:${mint}`,
        `${NETWORK}/tokens/${mint}/pools`,
        { page: 1 },
        poolListSchema,
        POOL_LIST_FRESH_SECONDS,
        TOKEN_DETAIL_KEEP_SECONDS,
      )
      return largestExitPoolAddresses(list.value, mint, limit)
    } catch (err) {
      if (isNotFound(err)) return []
      throw err
    }
  }

  /**
   * E6 for the poller, live and uncached, 50 pools a call. A batch that fails leaves its pools out: the caller
   * treats a missing pool as unknown. Returns the pools found and the number of failed batches.
   */
  async function getPoolsLive(addresses: string[]): Promise<{ pools: RawPool[]; failedBatches: number }> {
    const pools: RawPool[] = []
    let failedBatches = 0
    for (let i = 0; i < addresses.length; i += POOLS_MULTI_BATCH) {
      const batch = addresses.slice(i, i + POOLS_MULTI_BATCH)
      try {
        const body = await coingecko.liveRequest(
          `${NETWORK}/pools/multi/${batch.join(',')}`,
          { include: 'dex', include_composition: 'true' },
          poolsMultiSchema,
        )
        pools.push(...toRawPools(body))
      } catch (err) {
        if (!(err instanceof CoinGeckoError)) throw err
        failedBatches++
        console.warn(JSON.stringify({ msg: 'poller_pools_failed', kind: err.kind, status: err.status ?? null }))
      }
    }
    return { pools, failedBatches }
  }

  return {
    getToken,
    getLargestPools,
    getSecurity,
    getTopHolders,
    getWalletPnl,
    getCandles,
    getExitPoolAddresses,
    getPoolsLive,
  }
}

export type TokenData = ReturnType<typeof createTokenData>
