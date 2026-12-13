import type { Confidence, PoolModel } from '../contract'
import { WRAPPED_SOL_MINT } from './known-mints'

// Which swap formula fits a pool, by CoinGecko's DEX id (DATA.md §3 Level 1). Unknown ids are treated as
// concentrated liquidity: the cautious choice, because CoinGecko gives no tick data for those pools.

const CONSTANT_PRODUCT: ReadonlySet<string> = new Set(['pumpswap', 'meteora-damm-v2', 'raydium'])
const BONDING_CURVE: ReadonlySet<string> = new Set(['pump-fun'])

export const MODEL_CONFIDENCE: Readonly<Record<PoolModel, Confidence>> = {
  constant_product: 'high',
  bonding_curve: 'medium',
  concentrated: 'low',
}

/**
 * Pump.fun's bonding curve prices against virtual reserves: the real balances plus these constants. Verified on
 * 2026-12-13 against eleven live SOL-quoted pump-fun pools: CoinGecko's price equalled
 * (quote + 30) / (base + 279,900,000) to within 0.01 % for ten and 1 % for the eleventh (D-033). The constants
 * hold only for curves quoted in SOL; any other curve is modelled as concentrated.
 */
export const PUMP_FUN_VIRTUAL_SOL = 30
export const PUMP_FUN_VIRTUAL_TOKENS = 279_900_000

export function modelForDex(dexId: string): PoolModel {
  if (CONSTANT_PRODUCT.has(dexId)) return 'constant_product'
  if (BONDING_CURVE.has(dexId)) return 'bonding_curve'
  return 'concentrated'
}

/** The model used for one pool: a bonding curve counts only when the token is sold for SOL. */
export function modelForPool(dexId: string, quoteMint: string): PoolModel {
  const model = modelForDex(dexId)
  if (model === 'bonding_curve' && quoteMint !== WRAPPED_SOL_MINT) return 'concentrated'
  return model
}
