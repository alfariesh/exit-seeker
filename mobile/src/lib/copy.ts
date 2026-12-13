import type { ApiErrorKind } from '@/lib/api/api-error'
import { isApiError } from '@/lib/api/api-error'
import type { Grade } from '@/lib/api/contract'

// Shared user-facing strings (DESIGN.md §8). Feature-specific strings live in the feature's *-copy.ts.
export const apiErrorCopy: Record<ApiErrorKind | 'unknown', string> = {
  network: 'Could not reach the Exit server. Check your connection and try again.',
  unauthorized: 'Your session has ended. Sign in again.',
  rate_limited: 'Too many requests right now. Wait a moment and try again.',
  server: 'The Exit server had a problem. Try again in a moment.',
  invalid_response: 'The Exit server sent an answer this version of the app does not understand. Update the app.',
  unknown: 'Something went wrong. Try again.',
}

// Server error codes that deserve their own words (DATA.md §6 error envelope); any other code falls back to its kind.
export const apiErrorCodeCopy: Record<string, string> = {
  invalid_address: 'That is not a Solana wallet address. Check it and try again.',
  data_delayed: 'Live market data is paused for a while. Try again later.',
  upstream_busy: 'The market data service is busy. Try again in a minute.',
  upstream_error: 'Market data is unavailable right now. Try again soon.',
}

/** The sentence a screen shows for a failed request. */
export function apiErrorMessage(error: unknown): string {
  if (!isApiError(error)) return apiErrorCopy.unknown
  return (error.code && apiErrorCodeCopy[error.code]) || apiErrorCopy[error.kind]
}

export const commonCopy = {
  retry: 'Try again',
  back: 'Back',
  offlineTitle: 'You are offline',
  updated: (time: string) => `Updated ${time}`,
  fixtureNote: 'Example data. Live values arrive in a later build.',
}

// Grade labels (DESIGN.md §2 "Grade colours"). Every chip carries its label: colour is never the only signal.
export const gradeCopy: Record<Grade, string> = {
  liquid: 'Liquid',
  thin: 'Thin',
  tight: 'Tight',
  trapped: 'Trapped',
  no_exit: 'No exit',
  unpriced: 'Unpriced',
}

export const valueCopy = {
  exitValue: 'Exit value',
  paperValue: 'Paper value',
  estimated: 'Estimated from pool liquidity',
  leaveBehind: (usd: string, percent: string) => `You would leave ${usd} (${percent}) behind`,
  leaveBehindPercent: (percent: string) => `You would leave ${percent} behind`,
  leaveNothing: 'You would leave almost nothing behind',
  noExit: 'No pool can buy this token right now.',
  unpriced: 'No price is available for this token.',
  a11yTwoNumbers: (exit: string, paper: string, gap: string) =>
    `Exit value about ${exit}. Paper value ${paper}. ${gap}`,
}

export const holdingCopy = {
  alarmArmed: 'Alarm armed',
  a11yRow: (symbol: string, exit: string, paper: string, grade: string) =>
    `${symbol}, exit value ${exit}, paper value ${paper}, ${grade}`,
  a11yArmed: 'alarm armed',
}

export const percentPickerCopy = {
  label: 'Amount to sell',
  option: (percent: number) => `${percent} %`,
  a11yOption: (percent: number) => `Sell ${percent} percent`,
}

export const dialogCopy = {
  cancel: 'Cancel',
}

export const stateCopy = {
  errorTitle: 'Could not load this',
  offlineWithAge: (age: string) => `Showing data from ${age}. It updates when you are back online.`,
  offlineNoData: 'Values update when you are back online.',
  offlineNoCache: 'You are offline and nothing is saved for this wallet yet. Connect to the internet and try again.',
  refreshFailed: (age: string) => `Could not refresh. Showing data from ${age}.`,
}

export const attributionCopy = {
  label: 'Data by Coingecko API',
  url: 'https://www.coingecko.com/en/api/?utm_source=exit&utm_medium=referral',
  a11yHint: 'Opens the CoinGecko API website',
}
