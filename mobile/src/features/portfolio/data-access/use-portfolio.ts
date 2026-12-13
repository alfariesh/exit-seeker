import type { Portfolio } from '@/lib/api/contract'
import type { DataView } from '@/lib/data-view'
import { useFixtureView } from '@/lib/data-view'
import { fixtureEmptyPortfolio, fixtureLoadedAt, fixturePortfolio } from '@/lib/fixtures/portfolio'

/** The portfolio of the wallet on screen. Fixture data until `GET /wallets/:address/portfolio` exists (Phase 2.2). */
export function usePortfolio(address: string): DataView<Portfolio> {
  return useFixtureView(fixturePortfolio(address), fixtureEmptyPortfolio(address), fixtureLoadedAt)
}
