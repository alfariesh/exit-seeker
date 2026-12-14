// Coach marks (DESIGN.md §6.0.1): short tips that point at the real screen the first time it shows real data.
// They describe what is on screen; they never advise a trade (DESIGN.md §8).
export const coachCopy = {
  next: 'Next',
  done: 'Got it',
  skip: 'Skip tips',
  stepOf: (step: number, total: number) => `Tip ${step} of ${total}`,

  portfolioTotals: {
    title: 'Two numbers for one wallet',
    body: 'Paper value is price times balance. Exit value estimates what you would get if you sold everything now, from the liquidity in the pools. The gap is what selling would cost.',
  },
  portfolioRow: {
    title: 'Every token has a grade',
    body: 'Liquid, Thin, Tight, Trapped or No exit: how much of its paper value a sale now would keep. Tap a token to see why.',
  },
  tabAlarms: {
    title: 'Alarms watch the way out',
    body: 'Arm an alarm on a token you hold. Exit rings when its liquidity leaves, even with the app closed.',
  },
  tokenHero: {
    title: 'The exit meter',
    body: 'The arc fills with the share of the paper value a sale now would bring back. The info buttons explain how each number is estimated.',
  },
  tokenWhy: {
    title: 'Why this grade',
    body: 'The facts behind the estimate, read from the pools and the holders: depth, selling, who holds the supply and what the token allows.',
  },
  tokenExit: {
    title: 'Sell when you decide',
    body: 'Exit gets an exact quote first. Nothing is sold until you confirm it in your wallet.',
  },
}
