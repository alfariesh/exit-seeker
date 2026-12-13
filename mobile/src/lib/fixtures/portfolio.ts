import type { Holding, Portfolio } from '@/lib/api/contract'

// Fixture data for the app shell (Phase 1.3), shaped exactly like `GET /wallets/:address/portfolio` (DATA.md §6)
// and checked against the contract in fixtures.test.ts. Nothing here is fetched or computed. Every portfolio on
// screen is live since Phase 2.5 (D-032) and every token screen since Phase 2.4; these holdings remain for the Exit
// shell until Phase 3.4, and the empty portfolio serves the developer "Data screens show: empty" switch. Values are
// invented but consistent: totals are the sums the backend would send.

/** Not a real wallet: an address for fixture data only. */
export const FIXTURE_WALLET_ADDRESS = 'ExitF1xtureWa11et11111111111111111111111111'

/** The holding the developer menu opens to show the Token screen in each data state. */
export const FIXTURE_EXAMPLE_MINT = 'ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY'

export const fixtureLoadedAt = Date.now() - 20_000

const holdings: Holding[] = [
  {
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    symbol: 'JUP',
    name: 'Jupiter',
    iconUrl: null,
    decimals: 6,
    balance: '8420.5',
    priceUsd: 0.62,
    paperValueUsd: 5220.71,
    exitValueUsd: 5140.3,
    gapPct: 1.5,
    gapUsd: 80.41,
    grade: 'thin',
    change24hPct: -3.4,
  },
  {
    mint: FIXTURE_EXAMPLE_MINT,
    symbol: 'MOODENG',
    name: 'Moo Deng',
    iconUrl: null,
    decimals: 6,
    balance: '57812345.12',
    priceUsd: 0.00007196,
    paperValueUsd: 4160,
    exitValueUsd: 3010,
    gapPct: 27.6,
    gapUsd: 1150,
    grade: 'trapped',
    change24hPct: -12.4,
  },
  {
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    symbol: 'WIF',
    name: 'dogwifhat',
    iconUrl: null,
    decimals: 6,
    balance: '1912.33',
    priceUsd: 1.9405,
    paperValueUsd: 3710.92,
    exitValueUsd: 3402.11,
    gapPct: 8.3,
    gapUsd: 308.81,
    grade: 'tight',
    change24hPct: -6.8,
  },
  {
    mint: 'So11111111111111111111111111111111111111112',
    symbol: 'SOL',
    name: 'Solana',
    iconUrl: null,
    decimals: 9,
    balance: '12.482113',
    priceUsd: 198.93,
    paperValueUsd: 2483.07,
    exitValueUsd: 2483.07,
    gapPct: 0,
    gapUsd: 0,
    grade: 'liquid',
    change24hPct: 2.1,
  },
  {
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    symbol: 'USDC',
    name: 'USD Coin',
    iconUrl: null,
    decimals: 6,
    balance: '1250.5',
    priceUsd: 1,
    paperValueUsd: 1250.5,
    exitValueUsd: 1250.5,
    gapPct: 0,
    gapUsd: 0,
    grade: 'liquid',
    change24hPct: 0,
  },
  {
    mint: 'GhostFixture1111111111111111111111111111111',
    symbol: 'GHOST',
    name: 'Ghost Token',
    iconUrl: null,
    decimals: 6,
    balance: '1250000',
    priceUsd: 0.00024992,
    paperValueUsd: 312.4,
    exitValueUsd: 0,
    gapPct: 100,
    gapUsd: 312.4,
    grade: 'no_exit',
    change24hPct: -41,
  },
  {
    mint: 'NewcoinFixture11111111111111111111111111111',
    symbol: 'NEWCOIN',
    name: 'New Coin',
    iconUrl: null,
    decimals: 9,
    balance: '0.000004213',
    priceUsd: null,
    paperValueUsd: null,
    exitValueUsd: null,
    gapPct: null,
    gapUsd: null,
    grade: 'unpriced',
    change24hPct: null,
  },
]

export function fixturePortfolio(address: string): Portfolio {
  return {
    address,
    paperTotalUsd: 17137.6,
    exitTotalUsd: 15285.98,
    gapPct: 10.8,
    gapUsd: 1851.62,
    holdings,
    dustHiddenCount: 3,
    updatedAt: new Date(fixtureLoadedAt).toISOString(),
    source: 'cache',
  }
}

/** A wallet with nothing in it, for the empty state. */
export function fixtureEmptyPortfolio(address: string): Portfolio {
  return {
    address,
    paperTotalUsd: 0,
    exitTotalUsd: 0,
    gapPct: null,
    gapUsd: null,
    holdings: [],
    dustHiddenCount: 0,
    updatedAt: new Date(fixtureLoadedAt).toISOString(),
    source: 'cache',
  }
}

export function fixtureHolding(mint: string): Holding | undefined {
  return holdings.find((holding) => holding.mint === mint)
}
