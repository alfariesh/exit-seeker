// Mints whose exit value is their paper value (DATA.md §3, special case 2): native SOL and the stablecoin
// allowlist. Their liquidity is deep enough that the Level-0 formula would only add noise.

/** How CoinGecko's wallet balances (E1) name native SOL: the System Program id, token type `native`. */
export const NATIVE_SOL_MINT = '11111111111111111111111111111111'
export const WRAPPED_SOL_MINT = 'So11111111111111111111111111111111111111112'
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const USDT_MINT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'
export const PYUSD_MINT = '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo'
/** Solana Mobile's SKR token (6 decimals): pinned first in the portfolio when held (ARCHITECTURE.md §9). */
export const SKR_MINT = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3'

// Wrapped SOL is SOL in a token account (one unwrap away), so it is treated like native SOL (D-028).
const ALWAYS_LIQUID: ReadonlySet<string> = new Set([
  NATIVE_SOL_MINT,
  WRAPPED_SOL_MINT,
  USDC_MINT,
  USDT_MINT,
  PYUSD_MINT,
])

export function isAlwaysLiquid(mint: string): boolean {
  return ALWAYS_LIQUID.has(mint)
}

/** Token metadata (icon, name) for native SOL lives under the wrapped SOL mint. */
export function metadataMint(mint: string): string {
  return mint === NATIVE_SOL_MINT ? WRAPPED_SOL_MINT : mint
}

/**
 * What a seller can actually leave with (D-033): SOL, liquid-staked SOL and the stablecoins. A pool that pays out
 * in another token (a meme token's curve quoted in yours, say) swaps one long-tail token for another, so Level 1
 * does not count it as a way out. Multi-hop routes are left to the exact quote on the Exit screen (Level 2).
 */
const EXIT_ASSETS: ReadonlySet<string> = new Set([
  WRAPPED_SOL_MINT,
  USDC_MINT,
  USDT_MINT,
  PYUSD_MINT,
  'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn', // JitoSOL
  'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', // mSOL
  'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1', // bSOL
  'jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v', // JupSOL
  '5oVNBeEEQvYi1cX3ir8Dx5n1P7pdxydbGF2X4TxVusJm', // INF
])

export function isExitAsset(mint: string): boolean {
  return EXIT_ASSETS.has(mint)
}
