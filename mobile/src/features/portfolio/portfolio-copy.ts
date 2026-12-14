export const portfolioCopy = {
  title: 'Portfolio',
  holdings: 'Holdings',
  holdingsCount: (count: number) => (count === 1 ? '1 token' : `${count} tokens`),
  dustHidden: (count: number) =>
    count === 1 ? '1 holding worth less than $1 is hidden' : `${count} holdings worth less than $1 are hidden`,
  dustShow: (count: number) => (count === 1 ? 'Show it' : 'Show them'),
  dustHide: 'Hide holdings worth less than $1',
  sampleBanner: 'Viewing a sample wallet — read only',
  watchBanner: 'Watching an address — read only',
  leave: 'Leave',
  emptyTitle: 'No tokens in this wallet',
  emptyDescription: 'Exit shows tokens with a market price. Try a sample wallet to see how it works.',
  emptyAction: 'Explore a sample wallet',
  a11yWallet: (name: string) => `Wallet ${name}`,
  a11yWalletSeeker: (name: string) => `Wallet ${name}, Seeker verified`,
  seekerBadge: 'Seeker',
}
