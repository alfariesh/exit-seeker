// Alarm rule admission (PRODUCT.md §6.5, DATA.md §5). Pure: the caller reads the counts, this decides.
import {
  ALARM_THRESHOLD_MAX_PCT,
  ALARM_THRESHOLD_MIN_PCT,
  MAX_WATCHED_POOLS,
  POOLS_PER_ARMED_TOKEN,
} from '../config/constants'

export type RuleFailure = { status: 400 | 409 | 503; code: string; message: string }

export function thresholdFailure(thresholdPct: number): RuleFailure | null {
  if (thresholdPct >= ALARM_THRESHOLD_MIN_PCT && thresholdPct <= ALARM_THRESHOLD_MAX_PCT) return null
  return {
    status: 400,
    code: 'invalid_threshold',
    message: `Choose a threshold between ${ALARM_THRESHOLD_MIN_PCT} and ${ALARM_THRESHOLD_MAX_PCT} %.`,
  }
}

/** Tokens the watcher can hold at once: every armed token may need its top pools watched. */
export const MAX_ARMED_TOKENS = Math.floor(MAX_WATCHED_POOLS / POOLS_PER_ARMED_TOKEN)

export type SlotState = {
  /** Distinct tokens the wallet already has rules for (enabled or not). */
  walletMints: ReadonlySet<string>
  slotLimit: number
}

export type CapacityState = {
  /** Distinct tokens with at least one enabled rule, across all wallets. */
  armedMints: ReadonlySet<string>
}

/** A new rule for `mint` takes a slot unless the wallet already watches that token. */
export function slotFailure(state: SlotState, mint: string): RuleFailure | null {
  if (state.walletMints.has(mint) || state.walletMints.size < state.slotLimit) return null
  return {
    status: 409,
    code: 'slot_limit_reached',
    message: `You can watch up to ${state.slotLimit} tokens. Remove a token's alarms to add another.`,
  }
}

/** Arming `mint` adds watched pools unless someone already armed it; past the cap new tokens wait. */
export function capacityFailure(state: CapacityState, mint: string): RuleFailure | null {
  if (state.armedMints.has(mint) || state.armedMints.size < MAX_ARMED_TOKENS) return null
  return {
    status: 503,
    code: 'watch_capacity_reached',
    message: 'Exit is watching as many tokens as it can right now. Try this alarm again later.',
  }
}
