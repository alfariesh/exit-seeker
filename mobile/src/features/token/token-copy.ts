import type { Confidence, ExitMethod, Grade } from '@/lib/api/contract'

const NBSP = ' '

// One line under the position card. States what the grade means; never advice (DESIGN.md §8).
export const gradeSummaryCopy: Record<Grade, string> = {
  liquid: 'Selling now would get close to the paper value.',
  thin: 'Selling now would lose a little to thin pools.',
  tight: 'Selling now would move the price against you.',
  trapped: 'Selling now would leave a large part behind.',
  no_exit: 'No pool can buy this token right now.',
  unpriced: 'No price is available for this token.',
}

const confidenceCopy: Record<Confidence, string> = {
  high: 'confidence high',
  medium: 'confidence medium',
  low: 'confidence low',
}

// How the estimate was reached (the `method` field), in words a reader can check against the pools list.
const methodCopy: Record<ExitMethod, string> = {
  level1: 'Estimated by selling through each of the largest pools',
  level0: 'Estimated from total pool liquidity',
  known_liquid: 'SOL or a stablecoin: valued at its market price',
  no_liquidity: 'The pools hold too little to buy this position',
  honeypot: 'Flagged as a token that cannot be sold',
  unpriced: 'No price to estimate from',
}

export type InfoTopic = 'exitValue' | 'why' | 'pools' | 'pnl'

// The bottom sheets behind the ⓘ icons: jargon explained once, in plain words (DESIGN.md §8).
export const infoCopy: Record<InfoTopic, { title: string; body: string[] }> = {
  exitValue: {
    title: 'Exit value',
    body: [
      'Paper value is your balance times the market price. It is what the position seems to be worth.',
      'Exit value is an estimate of what you would receive if you sold the whole position now. Selling pushes the price down as it goes, and the pools only hold so much money to pay you with, so a large sale in a small pool gets less.',
      'The difference is what you would leave behind. The grade sums it up: liquid, thin, tight, trapped or no exit.',
      'Confidence says how close the estimate is. Simple pools follow a fixed formula and give a close estimate; pools that place money in price ranges (concentrated pools) cannot be read exactly from public data, so they give a rougher one. The quote on the Exit screen is the exact number.',
    ],
  },
  why: {
    title: 'Why the exit looks like this',
    body: [
      'Sell-side liquidity is the money (SOL or stablecoins) waiting in the pools to buy this token. It is the most a seller can take out.',
      'The other lines are facts about the token from CoinGecko and GeckoTerminal: recent buys and sells, how concentrated the holders are, and what the token’s creator can still do. Red marks a fact that makes selling harder or riskier.',
    ],
  },
  pools: {
    title: 'Pools',
    body: [
      'A pool is a pot of two tokens that anyone can trade against. Selling this token means putting it into pools and taking the other side out.',
      'The list shows the largest pools, how much each could pay out, and the share of a sale that would go through each one.',
    ],
  },
  pnl: {
    title: 'Profit and loss',
    body: [
      'Cost basis is what this wallet paid for the tokens it still holds. Unrealised is the gain or loss on them at today’s price. Realised is the gain or loss from sales already made.',
      'It comes from CoinGecko’s record of this wallet’s trades, priced at the market price, not at the exit value.',
    ],
  },
}

export const tokenCopy = {
  unknownName: 'Token',
  estimateLine: (method: ExitMethod | null, confidence: Confidence | null) => {
    const parts = [method ? methodCopy[method] : null, confidence ? confidenceCopy[confidence] : null]
    const line = parts.filter((part) => part !== null).join(' · ')
    return line.length > 0 ? line : null
  },
  a11yInfo: (topic: string) => `About ${topic}`,
  close: 'Close',

  positionTitle: 'Your position',
  notHeld: (symbol: string) => `This wallet does not hold ${symbol}. The facts below are about the token itself.`,
  noWallet: 'The facts below are about the token itself.',

  why: 'Why',
  whyEmpty: 'No signals are available for this token yet.',
  whyNone: 'SOL and stablecoins have no exit risks to list.',
  whyPartlyUnavailable: (parts: string) => `Not available right now: ${parts}.`,
  blockName: {
    token: 'price',
    pools: 'pools',
    security: 'security checks',
    holders: 'holder data',
    pnl: 'profit and loss',
    position: 'your position',
  },

  price: 'Price',
  change24h: '24 h',
  range24h: '24 h',
  range7d: '7 d',
  a11yRange: 'Chart range',
  chartEmpty: 'No price history yet.',
  chartHint: 'Touch and drag the line to read a price.',
  a11yChart: (range: string, first: string, last: string) => `Price chart, last ${range}, from ${first} to ${last}`,
  priceUnavailable: 'The price is unavailable right now.',

  pools: 'Pools',
  poolsCaption: 'Could pay out',
  poolsEmpty: 'No pools found for this token.',
  poolsUnavailable: 'Pool data is unavailable right now. Try again in a moment.',
  poolShare: (percent: string) => `${percent} of the exit`,
  poolNotUsed: 'Not part of the exit',
  poolRough: 'rough estimate',

  pnl: 'Your PnL',
  pnlCostBasis: 'Cost basis',
  pnlUnrealized: 'Unrealised',
  pnlRealized: 'Realised',
  pnlEmpty: 'No trade history for this token in this wallet.',
  pnlUnavailable: 'Profit and loss is unavailable right now. Try again in a moment.',

  positionUnavailable: 'Your position could not be valued right now. Try again in a moment.',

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
  exitNotHeld: 'This wallet does not hold this token.',
  readOnlySample: 'Viewing a sample wallet — read only. Connect your own wallet to exit a position.',
  readOnlyWatch: 'Watching an address — read only. Sign in with this wallet to exit a position.',

  emptyTitle: 'Nothing is known about this token yet',
  emptyDescription: 'CoinGecko has no price, pools or signals for it. This can happen with very new tokens.',
}
