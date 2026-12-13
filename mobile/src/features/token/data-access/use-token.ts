import type { Holding } from '@/lib/api/contract'
import type { DataView } from '@/lib/data-view'
import { useFixtureView } from '@/lib/data-view'
import { fixtureHolding, fixtureLoadedAt } from '@/lib/fixtures/portfolio'
import type { TokenDetail } from '@/lib/fixtures/tokens'
import { fixtureEmptyToken, fixtureToken } from '@/lib/fixtures/tokens'

/**
 * Everything the token screen shows. Fixture data until `GET /tokens/:mint` exists (Phase 2.4). `null` data
 * means nothing is known about the mint.
 */
export function useToken(mint: string): DataView<TokenDetail | null> {
  return useFixtureView(fixtureToken(mint) ?? null, fixtureEmptyToken(mint) ?? null, fixtureLoadedAt)
}

/**
 * What the portfolio already knows about the token, so the title bar can draw before the detail has loaded.
 * With live data this reads the portfolio from the query cache.
 */
export function useTokenPreview(mint: string): Pick<Holding, 'symbol' | 'name' | 'iconUrl' | 'grade'> | undefined {
  return fixtureHolding(mint)
}
