// The token's symbol and the wallet's position snapshot for a rule (ARCHITECTURE.md §4.2 "Position snapshot").
import { AppError } from '../lib/errors'
import { coinGeckoAppError, createCoinGeckoClient } from './coingecko'
import { loadPortfolio } from './portfolio'
import { createTokenData } from './token-data'

export type Position = {
  symbol: string
  /** Decimal string; "0" when the wallet does not hold the token; null when the portfolio could not be read. */
  balance: string | null
}

/**
 * Reads the wallet's portfolio (cached 60 s, dust included) for the balance and symbol. A token the wallet does
 * not hold is looked up on its own for its symbol; one CoinGecko does not know cannot be armed.
 */
export async function positionFor(env: Env, wallet: string, mint: string): Promise<Position> {
  let balance: string | null = null
  try {
    const portfolio = await loadPortfolio(env, wallet, true)
    const holding = portfolio.holdings.find((h) => h.mint === mint)
    if (holding) return { symbol: holding.symbol, balance: holding.balance }
    balance = '0'
  } catch (err) {
    // The rule can still be stored without a snapshot; the poller refreshes it before an alarm fires.
    console.warn(
      JSON.stringify({ msg: 'rule_portfolio_unavailable', name: err instanceof Error ? err.name : 'unknown' }),
    )
  }
  let symbol: string | null
  try {
    const token = await createTokenData(createCoinGeckoClient(env)).getToken(mint)
    if (!token.value)
      throw new AppError(404, 'token_not_found', 'No market data for this token, so it cannot be watched.')
    symbol = token.value.symbol
  } catch (err) {
    throw coinGeckoAppError(err)
  }
  return { symbol: symbol ?? `${mint.slice(0, 4)}…`, balance }
}
