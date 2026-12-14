// The introduction before Welcome (DESIGN.md §6.0). Every number in it is an example and is labelled so.
export const onboardingCopy = {
  skip: 'Skip',
  next: 'Next',
  start: 'Get started',
  example: 'Example',
  exampleSymbol: 'WIF',
  pageOf: (page: number, total: number) => `Page ${page} of ${total}`,

  pages: [
    {
      eyebrow: 'Exit value',
      title: 'Paper value is not always what you get',
      body: 'Wallets show price times balance. Selling moves the price, so Exit estimates what would come out if you sold now, from the liquidity in the pools.',
      visual:
        'Example: paper value 4,160 dollars, estimated exit value 3,640 dollars. You would leave 520 dollars behind. Grade Tight.',
    },
    {
      eyebrow: 'Alarms',
      title: 'Hear it when the way out closes',
      body: 'Arm an alarm on a token you hold. When its liquidity leaves, Exit rings and speaks over the lock screen, even with the app closed.',
      visual: 'Example alarm: liquidity for WIF fell 34 percent in 6 minutes. Exit value now 1,240 dollars.',
    },
    {
      eyebrow: 'Selling',
      title: 'Sell in one signed step',
      body: 'Exit fetches an exact quote and your wallet signs it. Exit never holds your keys, and nothing is sold unless you confirm.',
      visual: 'Example quote: sell all your WIF, receive 1,212 dollars in USDC, price impact 2.3 percent.',
    },
  ],

  gapExitLabel: 'Exit value',
  gapPaperLabel: 'Paper value',

  alarmLabel: 'Alarm',
  alarmHeadline: (percent: string) => `Liquidity fell ${percent} in 6 minutes`,
  alarmExitLabel: 'Exit value now',
  alarmExitNow: 'Exit now',
  alarmSnooze: 'Snooze 15 min',

  quoteTitle: (symbol: string) => `Sell all your ${symbol}`,
  quoteReceive: 'You receive',
  quoteOutput: 'USDC',
  quoteImpact: 'Price impact',
  quoteMinimum: 'Minimum received',
  quoteConfirm: 'Confirm in wallet',
  keysNote: 'Your keys stay in your wallet',
}
