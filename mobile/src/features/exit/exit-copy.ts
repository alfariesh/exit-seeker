import type { ExitProblem } from './util/exit-problem'

export const exitCopy = {
  title: (symbol: string) => `Exit ${symbol}`,
  titleUnknown: 'Exit',
  output: 'Receive',
  a11yOutput: 'Token to receive',
  outputUsdc: 'USDC',
  outputSol: 'SOL',
  position: 'Your position',
  positionNote: 'Estimated from pool liquidity. The quote below is the exact offer.',

  quote: 'Exact quote',
  quoteLoading: 'Getting an exact quote…',
  secondsLeft: (seconds: number) => `Valid ${seconds} s`,
  expired: 'Expired',
  refresh: 'Refresh quote',
  a11yRefresh: 'Get a new quote',
  receive: 'You receive',
  receiveUsd: (usd: string) => `about ${usd}`,
  paperValue: 'Paper value of what you sell',
  leftBehind: (usd: string, pct: string) => `${usd} (${pct}) left behind`,
  selling: 'You sell',
  priceImpact: 'Price impact',
  minimumReceived: 'Minimum received',
  minimumNote: 'If the price moves below this, the sale fails and nothing is sold.',
  fees: 'Fees',
  feesDetail: (jupiter: string, network: string) => `Jupiter ${jupiter} (estimate) · network ${network}`,
  feesGasless: (jupiter: string) => `Jupiter ${jupiter} (estimate) · network fee paid by the market maker`,
  feesNote: (detail: string) => `${detail}. Exit adds no fee.`,
  route: 'Route',
  routeVia: (route: string) => `${route} via Jupiter`,
  routeUnknown: 'Jupiter',

  changedTitle: 'The quote changed',
  changedDescription: (before: string, after: string) =>
    `It was over 20 seconds old, so it was refreshed. You now receive ${after} instead of ${before}.`,
  unchangedTitle: 'Quote refreshed',
  unchangedDescription: 'It was over 20 seconds old. The new quote pays the same.',
  highImpactTitle: (pct: string) => `This sale moves the price ${pct}`,
  highImpactDescription: 'The pools are thin for a sale this size. A smaller sale moves the price less.',
  sellQuarter: 'Sell 25 % instead',

  confirm: 'Confirm in wallet',
  confirmExpired: 'Refresh and review',
  confirmA11yHint: 'Opens your wallet app to approve the sale',

  signingTitle: 'Approve in your wallet',
  signingDescription: 'Your wallet app shows the sale. Nothing is sent until you approve it there.',
  sendingTitle: 'Sending the sale',
  sendingDescription: 'Jupiter is putting the signed sale on the Solana network. This can take up to a minute.',
  checkingTitle: 'Checking the result',
  checkingDescription: 'The sale was sent. Waiting for the Solana network to confirm it.',
  checkingOffline: 'You are offline. The check goes on when the connection is back. Do not sign the sale again.',

  doneTitle: 'Sold',
  doneReceived: (amount: string) => `You received ${amount}.`,
  doneExpected: (amount: string) => `About ${amount} reached your wallet.`,
  viewOnExplorer: 'View on explorer',
  backToPortfolio: 'Back to portfolio',
  failedTitle: 'The sale did not go through',
  tryAgain: 'Try again',
  back: 'Back',

  rehearsalTitle: 'Rehearsal quote',
  rehearsalDescription:
    'Development build: sample numbers, and the transaction only writes a memo. Nothing is sent or sold.',

  readOnlyTitle: 'Selling needs your own wallet',
  readOnlyDescription: 'This wallet is open read only. Connect your wallet and sign in to exit a position.',
}

/** What each problem means for the user and what to do (DESIGN.md §8: what happened and what to do). */
export const exitProblemCopy: Record<ExitProblem, { title: string; description: string }> = {
  nothing_held: {
    title: 'Nothing to sell',
    description: 'This wallet holds none of this token right now, so there is nothing to sell.',
  },
  too_much: {
    title: 'More than this wallet holds',
    description: 'The balance changed since the last update. Choose a smaller amount or try again.',
  },
  insufficient_sol: {
    title: 'Not enough SOL for the network fee',
    description: 'Add a little SOL to this wallet to pay the network fee, then try again.',
  },
  amount_too_small: {
    title: 'Too small to sell',
    description: 'This share of the position is too small to sell. Choose a larger amount.',
  },
  no_route: {
    title: 'No buyer found',
    description:
      'Jupiter found no pool that buys this token for this output right now. Try the other output or try again later.',
  },
  same_asset: {
    title: 'Nothing to swap',
    description: 'This token already is the output you chose. Choose the other output.',
  },
  busy: {
    title: 'The swap service is busy',
    description: 'Too many requests right now. Wait a few seconds and try again.',
  },
  network: {
    title: 'No connection',
    description: 'Could not reach the Exit server. Check your connection and try again.',
  },
  signed_out: {
    title: 'Your session has ended',
    description: 'Sign out and sign in again from Settings to sell from this wallet.',
  },
  wallet_cancelled: {
    title: 'Not signed',
    description: 'You left the wallet before approving. Nothing was sold.',
  },
  wallet_declined: {
    title: 'Declined in the wallet',
    description: 'You declined the sale in your wallet. Nothing was sold.',
  },
  wallet_timeout: {
    title: 'The wallet did not respond',
    description: 'Open your wallet app and try again. Nothing was sold.',
  },
  no_wallet: {
    title: 'No wallet app found',
    description: 'Install a Solana wallet app on this phone to sign the sale.',
  },
  wrong_account: {
    title: 'Signed with another account',
    description: 'The wallet signed with an account other than the one you signed in with. Nothing was sold.',
  },
  quote_expired: {
    title: 'The quote expired',
    description: 'It took too long to send the signed sale. Nothing was sold. Get a new quote and try again.',
  },
  not_landed: {
    title: 'The sale did not reach the network',
    description: 'It was not confirmed in time and can no longer go through. Nothing was sold.',
  },
  price_moved: {
    title: 'The price moved',
    description: 'The price fell below the minimum you would accept, so nothing was sold. Get a new quote.',
  },
  swap_failed: {
    title: 'The swap failed',
    description: 'The network refused the sale. Nothing was sold. Get a new quote and try again.',
  },
  unknown_outcome: {
    title: 'The result is unknown',
    description:
      'The connection dropped after you signed, so Exit could not tell whether the sale went through. Check your wallet activity before you try again.',
  },
  rehearsal_signed: {
    title: 'Rehearsal signed',
    description: 'The wallet signed the rehearsal memo. It was not sent, and nothing was sold.',
  },
  other: {
    title: 'Something went wrong',
    description: 'The sale could not be prepared. Try again.',
  },
}
