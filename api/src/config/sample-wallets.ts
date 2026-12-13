import type { SampleWallet } from '../contract'

// Curated in Phase 2.5 (DATA.md §8, D-032): public Solana addresses found among the top holders (E7) of thin-pool
// tokens (E11), then checked through our own portfolio route so that, together, they show every grade from liquid
// to no exit. Labels and notes stay neutral: they describe the holdings, never the owner. Holdings move, so
// re-check them before a demo (`docs/evidence/phase-2.5-sample-check.txt` has the command).
export const SAMPLE_WALLETS: readonly SampleWallet[] = [
  {
    address: '6GeteZvhByTRwmK39rda8GXoPdtS3Qrq6phEhcqPrhGx',
    label: 'Sample wallet A',
    note: 'Stablecoins next to a few small tokens with thin and tight exits',
  },
  {
    address: '6vTSGweTxxeuwMsJJ2yVmGp3seXuEpJhWchRucqq6a2F',
    label: 'Sample wallet B',
    note: 'One large position in a very thin pool',
  },
  {
    address: '27HFmP7ccLadGswvQfvea4o3juLw75cPF4V6jWpHM3MX',
    label: 'Sample wallet C',
    note: 'Liquid coins beside tokens with no exit route at all',
  },
]
