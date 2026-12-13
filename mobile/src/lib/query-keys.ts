// Every React Query key in the app, so invalidation and persistence rules can find them.
export const queryKeys = {
  health: () => ['health'] as const,
  me: (address: string) => ['me', address] as const,
  sampleWallets: () => ['sample-wallets'] as const,
  portfolio: (address: string, includeDust: boolean) => ['portfolio', address, { includeDust }] as const,
  /** Every cached portfolio of one wallet, whatever its dust setting. */
  portfolios: (address: string) => ['portfolio', address] as const,
  token: (mint: string, wallet: string | null) => ['token', mint, { wallet }] as const,
  tokenChart: (mint: string, range: '24h' | '7d') => ['token-chart', mint, range] as const,
  /** Every cached token detail of one mint, whoever's wallet it was asked for. */
  tokens: (mint: string) => ['token', mint] as const,
  exitQuote: (wallet: string, mint: string, percent: number, output: 'USDC' | 'SOL') =>
    ['exit-quote', wallet, mint, { percent, output }] as const,
  exitStatus: (signature: string) => ['exit-status', signature] as const,
}
