import type { Confidence, ExitMethod, Grade, TokenBlock, TokenDetail, TokenPool, TokenPosition } from '../contract'
import { computeLevel0, computeLevel1, type ExitReason, MIN_RESERVE_USD } from './exit-value'
import { isAlwaysLiquid, isExitAsset, NATIVE_SOL_MINT } from './known-mints'
import { type LiquiditySample, liquidityChangePct } from './liquidity-change'
import { roundPct, roundPctOrNull, roundUsd, roundUsdOrNull } from './money'
import { buildPnl, type PnlStat } from './pnl'
import { isUsable, type PoolSnapshot, sellShares, sellSideUsd } from './pools'
import { shortMint, type WalletBalanceRow } from './portfolio'
import { buildSignals, type TokenSecurity } from './signals'
import { rawToDecimalString } from './token-amount'

// Builds GET /tokens/:mint (DATA.md §3–4, §6) from what the service could fetch. Pure: every block arrives
// already loaded or as null, and `unavailable` names the blocks whose upstream call failed.

/** Token facts from E3 (or the stored metadata when E3 failed). */
export type TokenFacts = {
  symbol: string | null
  name: string | null
  iconUrl: string | null
  priceUsd: number | null
}

export type HolderRow = { rank: number; address: string; sharePct: number | null }

export type TokenDetailInput = {
  mint: string
  wallet: string | null
  token: TokenFacts | null
  /** The wallet's E1 row for this token; null without a wallet, when not held, or when E1 failed. */
  position: WalletBalanceRow | null
  /** The largest pools, already oriented; null when they could not be loaded. */
  pools: PoolSnapshot[] | null
  security: TokenSecurity | null
  holders: HolderRow[] | null
  pnl: PnlStat | null
  /** Stored samples of watched pools (poller), by pool address; empty when none. */
  history: ReadonlyMap<string, LiquiditySample[]>
  unavailable: TokenBlock[]
  nowMs: number
  updatedAt: string
}

const HOUR_SECONDS = 3600

type Valuation = {
  grade: Grade
  method: ExitMethod
  confidence: Confidence | null
  exitValueUsd: number | null
  gapPct: number | null
}

function level0Method(reason: ExitReason): ExitMethod {
  switch (reason) {
    case 'known_liquid':
      return 'known_liquid'
    case 'no_liquidity':
      return 'no_liquidity'
    case 'unpriced':
      return 'unpriced'
    default:
      return 'level0'
  }
}

/** Level 1 when the pools allow it, else Level 0 from the wallet row (D-033). */
function valuePosition(input: TokenDetailInput, row: WalletBalanceRow, amount: number, honeypot: boolean): Valuation {
  const paper = row.priceUsd === null ? null : row.valueUsd
  if (paper !== null && honeypot) {
    return { grade: 'no_exit', method: 'honeypot', confidence: 'high', exitValueUsd: 0, gapPct: paper > 0 ? 100 : null }
  }
  const level1 = input.pools
    ? computeLevel1({ mint: input.mint, amount, paperValueUsd: paper, pools: input.pools })
    : null
  if (level1) {
    return {
      grade: level1.grade,
      method: level1.method,
      confidence: level1.confidence,
      exitValueUsd: level1.exitValueUsd,
      gapPct: level1.gapPct,
    }
  }
  const level0 = computeLevel0({ mint: input.mint, paperValueUsd: paper, reserveUsd: row.reserveUsd })
  const method = level0Method(level0.reason)
  return {
    grade: level0.grade,
    method,
    confidence: method === 'unpriced' ? null : method === 'known_liquid' ? 'high' : 'low',
    exitValueUsd: level0.exitValueUsd,
    gapPct: level0.gapPct,
  }
}

function sumKnown(values: (number | null)[]): number | null {
  const known = values.filter((v): v is number => v !== null)
  return known.length === 0 ? null : known.reduce((a, b) => a + b, 0)
}

export function buildTokenDetail(input: TokenDetailInput): TokenDetail {
  const { mint, token, position: row, pools, security } = input
  const knownLiquid = isAlwaysLiquid(mint)
  const honeypot = security?.isHoneypot === true
  const shares = pools ? sellShares(pools) : new Map<string, number>()
  const usable = pools ? pools.filter(isUsable) : []
  const exitPools = pools ? pools.filter((p) => isExitAsset(p.quoteMint)) : []
  // Exit pools whose numbers are missing are unknown liquidity, not $0 (the position then falls back to Level 0).
  const sellSideUnknown = usable.length === 0 && exitPools.some((p) => sellSideUsd(p) === null)
  const sellSideTotal = pools && !sellSideUnknown ? usable.reduce((sum, p) => sum + (sellSideUsd(p) ?? 0), 0) : null

  const poolList: TokenPool[] = (pools ?? []).map((p) => {
    const share = shares.get(p.address)
    const sell = sellSideUsd(p)
    return {
      address: p.address,
      dexId: p.dexId,
      dexName: p.dexName,
      pairLabel: p.pairLabel,
      model: p.model,
      confidence: p.confidence,
      reserveUsd: roundUsdOrNull(p.reserveUsd),
      sellSideUsd: roundUsdOrNull(sell),
      sharePct: share === undefined ? null : roundPct(share * 100),
      volume24hUsd: roundUsdOrNull(p.volume24hUsd),
    }
  })

  let position: TokenPosition | null = null
  let valuation: Valuation | null = null
  let amount: number | null = null
  if (row) {
    const balance = row.balance ?? rawToDecimalString(row.balanceRaw, row.decimals) ?? '0'
    amount = Number(balance)
    if (!Number.isFinite(amount)) amount = 0
    valuation = valuePosition(input, row, amount, honeypot)
    const paper = row.priceUsd === null ? null : row.valueUsd
    const exit = valuation.exitValueUsd
    position = {
      balance,
      paperValueUsd: roundUsdOrNull(paper),
      exitValueUsd: roundUsdOrNull(exit),
      gapPct: roundPctOrNull(valuation.gapPct),
      gapUsd: paper === null || exit === null ? null : roundUsd(paper - exit),
    }
  } else {
    // Without a position only facts about the token itself can be graded.
    const priced = token ? token.priceUsd !== null : null
    if (priced === false) valuation = noPosition('unpriced', 'unpriced', null)
    else if (honeypot) valuation = noPosition('no_exit', 'honeypot', 'high')
    else if (knownLiquid) valuation = noPosition('liquid', 'known_liquid', 'high')
    else if (sellSideTotal !== null && sellSideTotal < MIN_RESERVE_USD) {
      valuation = noPosition('no_exit', 'no_liquidity', 'low')
    }
  }

  // Every exit pool with a known sell side, a drained one (0) included: leaving it out would hide the drain.
  const nowUsdByPool = new Map<string, number>()
  for (const p of exitPools) {
    const sell = sellSideUsd(p)
    if (sell !== null) nowUsdByPool.set(p.address, sell)
  }
  const nowSeconds = Math.floor(input.nowMs / 1000)
  const rankRow = input.wallet && input.holders ? input.holders.find((h) => h.address === input.wallet) : undefined

  const signals = knownLiquid
    ? []
    : buildSignals({
        sellSideUsd: sellSideTotal,
        change1hPct: liquidityChangePct(nowUsdByPool, input.history, nowSeconds, HOUR_SECONDS),
        change24hPct: liquidityChangePct(nowUsdByPool, input.history, nowSeconds, 24 * HOUR_SECONDS),
        buysH1: pools ? sumKnown(pools.map((p) => p.buysH1)) : null,
        sellsH1: pools ? sumKnown(pools.map((p) => p.sellsH1)) : null,
        netBuyVolumeH1Usd: pools ? sumKnown(pools.map((p) => p.netBuyVolumeH1Usd)) : null,
        security,
        rank: rankRow ? { rank: rankRow.rank, sharePct: rankRow.sharePct } : null,
      })

  // Native SOL's data is read under wrapped SOL; it keeps its own name, as in the portfolio.
  const label = shortMint(mint)
  const nativeSol = mint === NATIVE_SOL_MINT
  const priceUsd = token?.priceUsd ?? row?.priceUsd ?? null
  const poolChange = pools?.find((p) => p.tokenIsBase && p.tokenPriceChange24hPct !== null)?.tokenPriceChange24hPct
  const change24hPct = row?.change24hPct ?? poolChange ?? null

  return {
    mint,
    symbol: nativeSol ? 'SOL' : token?.symbol?.trim() || row?.symbol?.trim() || label,
    name: nativeSol ? 'Solana' : token?.name?.trim() || row?.name?.trim() || label,
    iconUrl: token?.iconUrl ?? null,
    priceUsd: roundUsdOrNull(priceUsd),
    change24hPct: roundPctOrNull(change24hPct),
    wallet: input.wallet,
    position,
    grade: valuation?.grade ?? null,
    confidence: valuation?.confidence ?? null,
    method: valuation?.method ?? null,
    signals,
    pools: poolList,
    pnl: buildPnl(input.pnl, amount),
    unavailable: input.unavailable,
    updatedAt: input.updatedAt,
  }
}

function noPosition(grade: Grade, method: ExitMethod, confidence: Confidence | null): Valuation {
  return { grade, method, confidence, exitValueUsd: null, gapPct: null }
}
