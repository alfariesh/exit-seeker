import type { Portfolio } from '../contract'
import { refreshRuleBalances } from '../db/alarm-rules'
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
  const portfolio = buildPortfolio({
    address,
    rows: balances.rows,
    icons,
    includeDust,
    updatedAt: new Date(balances.fetchedAtMs).toISOString(),
    source: balances.source,
  })
  try {
    // Keeps the alarm rules' position snapshot current (ARCHITECTURE.md §4.2); a wallet without rules writes nothing.
    await refreshRuleBalances(env.DB, address, portfolio.holdings)
  } catch (err) {
    // The portfolio is right without it; the poller refreshes the snapshot again before an alarm fires.
    console.warn(
      JSON.stringify({ msg: 'rule_balance_refresh_failed', name: err instanceof Error ? err.name : 'unknown' }),
    )
  }
  return portfolio
}
