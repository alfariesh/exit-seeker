import type { Grade } from '@/lib/api/contract'
import type { TokenDetail } from '@/lib/fixtures/tokens'

const NBSP = ' '

// One line under the position card. States what the grade means; never advice (DESIGN.md §8).
export const gradeSummaryCopy: Record<Grade, string> = {
  liquid: 'Selling now would get close to the paper value.',
  thin: 'Selling now would lose a little to thin pools.',
  tight: 'Selling now would move the price against you.',
  trapped: 'Selling now would leave a large part behind.',
  no_exit: 'No pool can buy this token right now.',
  unpriced: 'No price is available for this token.',
}

const confidenceCopy: Record<NonNullable<TokenDetail['confidence']>, string> = {
  high: 'Estimate confidence: high',
  medium: 'Estimate confidence: medium',
  low: 'Estimate confidence: low',
}

export const tokenCopy = {
  unknownName: 'Token',
  confidence: (level: TokenDetail['confidence']) => (level ? confidenceCopy[level] : null),

  why: 'Why',
  whyEmpty: 'No signals are available for this token yet.',

  price: 'Price',
  change24h: '24 h',
  range24h: '24 h',
  range7d: '7 d',
  a11yRange: 'Chart range',
  chartEmpty: 'No price history yet.',
  a11yChart: (range: string) => `Price chart, last ${range}`,

  pools: 'Pools',
  poolsCaption: 'Sell-side liquidity',
  poolsEmpty: 'No pools found for this token.',
  poolShare: (percent: string) => `${percent} of the exit`,

  pnl: 'Your PnL',
  pnlCostBasis: 'Cost basis',
  pnlUnrealized: 'Unrealised',
  pnlRealized: 'Realised',
  pnlEmpty: 'No trade history for this token in this wallet.',

  alarm: 'Alarm',
  alarmArmed: 'Armed',
  alarmLevel: 'Level',
  alarmThreshold: 'Threshold',
  alarmThresholdValue: (percent: number) => `${percent}${NBSP}%`,
  alarmSave: 'Save alarm',
  alarmNotSavedTitle: 'Not saved yet',
  alarmNotSavedDescription: 'Alarms start working in a later build. Nothing was armed.',
  alarmReadOnly: 'Connect your wallet and sign in to arm an alarm for this token.',

  exit: 'Exit position',
  exitUnavailable: 'There is nothing to sell this token into right now.',
  readOnlySample: 'Viewing a sample wallet — read only. Connect your own wallet to exit a position.',
  readOnlyWatch: 'Watching an address — read only. Sign in with this wallet to exit a position.',

  emptyTitle: 'Nothing is known about this token yet',
  emptyDescription: 'Exit has no price, pools or signals for it. This can happen with very new tokens.',
}
