// Words of a fired alarm (DATA.md §6 `AlarmEvent`, §7 push payload; DESIGN.md copy rules: sentence case, plain,
// no advice). Pure. Numbers in the text are rounded here; the event also carries them as numbers for the app.
import type { AlarmLevel } from '../contract'
import type { PushContent } from './push-payload'
import type { Measurement } from './rules'

export type AlarmText = { headline: string; speech: string; title: string; message: string }

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const usd2 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const usdSmall = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumSignificantDigits: 4 })

export function formatUsd(value: number): string {
  if (value >= 100) return usd0.format(value)
  if (value >= 1) return usd2.format(value)
  return usdSmall.format(value)
}

function minutesText(n: number): string {
  return n === 1 ? '1 minute' : `${n} minutes`
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

export function alarmText(input: {
  symbol: string
  measurement: Measurement
  paperValueUsd: number | null
  exitValueUsd: number | null
  simulated: boolean
}): AlarmText {
  const { symbol, measurement: m, simulated } = input
  const pct = Math.round(m.pct)
  let headline: string
  let speech: string
  if (m.type === 'liquidity_drop') {
    const span = m.minutes === null ? '' : ` in ${minutesText(m.minutes)}`
    headline = `Liquidity fell ${pct}%${span}`
    speech = `Warning. Liquidity for ${symbol} fell ${pct} percent${span}.`
  } else if (m.type === 'price_drop') {
    const span = m.minutes === null ? '' : ` in ${minutesText(m.minutes)}`
    headline = `Price fell ${pct}%${span}`
    speech = `Warning. The price of ${symbol} fell ${pct} percent${span}.`
  } else {
    headline = `Exit value is now ${pct}% below paper`
    speech = `Warning. Selling ${symbol} now would fetch about ${pct} percent less than its paper value.`
  }
  const title = simulated ? `Simulated: ${symbol} ${lowerFirst(headline)}` : `${symbol}: ${lowerFirst(headline)}`
  if (simulated) {
    headline = `Simulated: ${lowerFirst(headline)}`
    speech = `This is a simulated alarm. ${speech}`
  }
  const message =
    input.paperValueUsd !== null && input.exitValueUsd !== null
      ? `Exit value is now about ${formatUsd(input.exitValueUsd)} (paper ${formatUsd(input.paperValueUsd)}).`
      : 'Open Exit to see what your position would fetch now.'
  return { headline, speech, title, message }
}

/** The push for a fired alarm. */
export function alarmPushContent(input: {
  eventId: string
  ruleId: string
  level: AlarmLevel
  mint: string
  symbol: string
  text: AlarmText
  paperValueUsd: number | null
  exitValueUsd: number | null
  firedAt: string
  simulated: boolean
}): PushContent {
  return {
    title: input.text.title,
    message: input.text.message,
    body: {
      type: 'alarm',
      eventId: input.eventId,
      ruleId: input.ruleId,
      level: input.level,
      mint: input.mint,
      symbol: input.symbol,
      speech: input.text.speech,
      paperValueUsd: input.paperValueUsd,
      exitValueUsd: input.exitValueUsd,
      firedAt: input.firedAt,
      simulated: input.simulated,
    },
  }
}
