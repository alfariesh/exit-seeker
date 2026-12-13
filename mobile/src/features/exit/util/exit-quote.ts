import type { ExitQuote } from '@/lib/api/contract'

// DESIGN.md §6.5: a quote older than 20 seconds is never signed; impact above 15 % gets a warning.
export const QUOTE_MAX_AGE_MS = 20_000
export const HIGH_IMPACT_PCT = 15

/** A quote with the phone's own time of arrival, so its age does not depend on the phone's clock being right. */
export type ReceivedQuote = { quote: ExitQuote; receivedAt: number; lifetimeMs: number }

export function receiveQuote(quote: ExitQuote, now: number): ReceivedQuote {
  const lifetime = Date.parse(quote.expiresAt) - Date.parse(quote.quotedAt)
  const lifetimeMs = Number.isFinite(lifetime) ? Math.min(Math.max(lifetime, 0), QUOTE_MAX_AGE_MS) : 0
  return { quote, receivedAt: now, lifetimeMs }
}

/** Whole seconds the quote can still be signed in; 0 once it has expired. */
export function quoteSecondsLeft(received: ReceivedQuote, now: number): number {
  return Math.max(0, Math.ceil((received.receivedAt + received.lifetimeMs - now) / 1000))
}

export function isQuoteFresh(received: ReceivedQuote, now: number): boolean {
  return now < received.receivedAt + received.lifetimeMs
}

/** True when a refreshed quote pays out something other than the one it replaced. */
export function quoteChanged(before: ExitQuote, after: ExitQuote): boolean {
  return before.outAmountRaw !== after.outAmountRaw || before.output !== after.output
}

export function isHighImpact(quote: ExitQuote): boolean {
  return quote.priceImpactPct !== null && quote.priceImpactPct > HIGH_IMPACT_PCT
}

/** The venues the sale goes through, in order, each once: "Meteora DLMM → Raydium CLMM". */
export function routeLabel(quote: ExitQuote): string | null {
  const labels: string[] = []
  for (const step of quote.route) {
    if (step.label && !labels.includes(step.label)) labels.push(step.label)
  }
  return labels.length > 0 ? labels.join(' → ') : null
}

/** The public Solana Explorer page of a transaction (not an RPC provider; nothing is called from the app). */
export function explorerUrl(signature: string): string {
  return `https://explorer.solana.com/tx/${encodeURIComponent(signature)}`
}
