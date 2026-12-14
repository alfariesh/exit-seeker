import type { AlarmLevel, AlarmRule, AlarmRuleType, AlarmWindow, Holding } from '@/lib/api/contract'

// What the rule editor offers for each rule type (PRODUCT.md §6.5). The backend accepts 1–99 %; the editor keeps
// to steps a person can pick with a thumb. Only the liquidity drop has a product default (25 % in 15 min); the
// other two start where they would catch a real collapse rather than ordinary volatility (D-044).
export type RuleSettings = {
  min: number
  max: number
  step: number
  thresholdPct: number
  windowMin: AlarmWindow
  /** The exit gap compares the current state with a threshold, so it has no time window. */
  hasWindow: boolean
}

export const ruleSettings: Record<AlarmRuleType, RuleSettings> = {
  liquidity_drop: { min: 10, max: 80, step: 5, thresholdPct: 25, windowMin: 15, hasWindow: true },
  price_drop: { min: 10, max: 80, step: 5, thresholdPct: 30, windowMin: 60, hasWindow: true },
  exit_gap: { min: 10, max: 90, step: 5, thresholdPct: 50, windowMin: 15, hasWindow: false },
}

export const ruleTypes: readonly AlarmRuleType[] = ['liquidity_drop', 'price_drop', 'exit_gap']
export const alarmWindows: readonly AlarmWindow[] = [5, 15, 60]
export const DEFAULT_LEVEL: AlarmLevel = 'alarm'

/** The values the editor shows for a type: the saved rule's, or the defaults for a rule not armed yet. */
export type RuleDraft = { thresholdPct: number; windowMin: AlarmWindow; level: AlarmLevel; enabled: boolean }

export function draftFor(type: AlarmRuleType, rule: AlarmRule | undefined): RuleDraft {
  if (rule) {
    return { thresholdPct: rule.thresholdPct, windowMin: rule.windowMin, level: rule.level, enabled: rule.enabled }
  }
  const settings = ruleSettings[type]
  return { thresholdPct: settings.thresholdPct, windowMin: settings.windowMin, level: DEFAULT_LEVEL, enabled: true }
}

/** Whether the draft differs from the saved rule in a way the user changed (the switch saves on its own). */
export function draftChanged(type: AlarmRuleType, rule: AlarmRule, draft: RuleDraft): boolean {
  return (
    rule.thresholdPct !== draft.thresholdPct ||
    rule.level !== draft.level ||
    (ruleSettings[type].hasWindow && rule.windowMin !== draft.windowMin)
  )
}

/** The rule's pause, if it is still running at `now`. */
export function snoozedUntil(rule: Pick<AlarmRule, 'snoozedUntil'>, now: number): number | null {
  if (!rule.snoozedUntil) return null
  const until = Date.parse(rule.snoozedUntil)
  return Number.isFinite(until) && until > now ? until : null
}

/**
 * Whether arming `mint` needs a free slot that is not there. A slot is one token, whatever number of rules it has
 * (PRODUCT.md §6.5), so a token that already has a rule never hits the limit.
 */
export function slotsFull(rules: readonly Pick<AlarmRule, 'mint'>[], slotLimit: number, mint: string): boolean {
  const mints = new Set(rules.map((rule) => rule.mint))
  return !mints.has(mint) && mints.size >= slotLimit
}

// What an exit pays out in (DESIGN.md §6.5): SOL and the stablecoins, the server's "always liquid" list. There is
// no exit pool to watch for them, so the server refuses an alarm on one (`not_alarmable`, D-050); the first-run
// offer skips them and the token screen says so instead of showing the editor.
// Native SOL is listed under the system program's address in the portfolio, wrapped SOL under its own mint.
const PAYOUT_MINTS = new Set([
  '11111111111111111111111111111111',
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
])

/** A token that can have no alarm: it is what a sale pays out. */
export function isPayoutMint(mint: string): boolean {
  return PAYOUT_MINTS.has(mint)
}

/**
 * The holdings the first-run offer arms (PRODUCT.md §6.5, §8): the largest by paper value, priced, not a payout
 * token, as many as there are free slots.
 */
export function offerHoldings(holdings: readonly Holding[], freeSlots: number): Holding[] {
  if (freeSlots <= 0) return []
  return holdings
    .filter((holding) => !PAYOUT_MINTS.has(holding.mint) && (holding.paperValueUsd ?? 0) > 0)
    .sort((a, b) => (b.paperValueUsd ?? 0) - (a.paperValueUsd ?? 0))
    .slice(0, freeSlots)
}
