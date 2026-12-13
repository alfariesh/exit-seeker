import type { Portfolio } from '../contract'
import { buildPortfolio, iconMintsFor } from '../domain/portfolio'
import { createCoinGeckoClient } from './coingecko'
import { resolveIcons } from './token-icons'

/**
 * A wallet's portfolio: E1 balances (cached 60 s), icons from token_meta, then the pure domain maths. Shared by
 * the portfolio route and the sample-wallet warm-up so both fill the same cache. Throws `CoinGeckoError`.
 */
export async function loadPortfolio(env: Env, address: string, includeDust: boolean): Promise<Portfolio> {
  const coingecko = createCoinGeckoClient(env)
  const balances = await coingecko.getWalletBalances(address)
  const icons = await resolveIcons(env.DB, coingecko, iconMintsFor(balances.rows, includeDust), Date.now())
  return buildPortfolio({
    address,
    rows: balances.rows,
    icons,
    includeDust,
    updatedAt: new Date(balances.fetchedAtMs).toISOString(),
    source: balances.source,
  })
}
