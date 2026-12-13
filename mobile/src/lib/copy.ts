import type { ApiErrorKind } from '@/lib/api/api-error'

// Shared user-facing strings (DESIGN.md §8). Feature-specific strings live in the feature's *-copy.ts.
export const apiErrorCopy: Record<ApiErrorKind | 'unknown', string> = {
  network: 'Could not reach the Exit server. Check your connection and try again.',
  unauthorized: 'Your session has ended. Sign in again.',
  rate_limited: 'Too many requests right now. Wait a moment and try again.',
  server: 'The Exit server had a problem. Try again in a moment.',
  invalid_response: 'The Exit server sent an answer this version of the app does not understand. Update the app.',
  unknown: 'Something went wrong. Try again.',
}

export const commonCopy = {
  retry: 'Try again',
  offlineTitle: 'You are offline',
}
