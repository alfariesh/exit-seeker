// Every React Query key in the app, so invalidation and persistence rules can find them.
export const queryKeys = {
  health: () => ['health'] as const,
  me: (address: string) => ['me', address] as const,
  sampleWallets: () => ['sample-wallets'] as const,
  portfolio: (address: string, includeDust: boolean) => ['portfolio', address, { includeDust }] as const,
}
