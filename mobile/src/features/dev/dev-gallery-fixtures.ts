import { Image } from 'react-native'

import type { HoldingRowProps } from '@/components/holding-row'
import type { SignalRowProps } from '@/components/signal-row'
import type { TwoNumberCardProps } from '@/components/two-number-card'

// Mock values for the component gallery (dev builds only). They look like real portfolio data so contrast and
// layout can be judged on the phone; nothing here is fetched or computed.

const MINUTE = 60_000

// A local image served by Metro, so the gallery can show a loaded token icon without any remote URL.
export const sampleIconUrl: string | null =
  Image.resolveAssetSource(require('../../../assets/images/icon.png'))?.uri ?? null

export const sampleHero: TwoNumberCardProps = {
  paperValueUsd: 4160,
  exitValueUsd: 3010,
  gapPct: 27.6,
  gapUsd: 1150,
  grade: 'trapped',
}

export const sampleSectionCards: { title: string; props: TwoNumberCardProps }[] = [
  {
    title: 'Liquid, section size, gap without dollars',
    props: { paperValueUsd: 2483.1, exitValueUsd: 2483.1, gapPct: 0, grade: 'liquid', size: 'section' },
  },
  {
    title: 'No exit',
    props: { paperValueUsd: 312.4, exitValueUsd: 0, gapPct: 100, gapUsd: 312.4, grade: 'no_exit', size: 'section' },
  },
  {
    title: 'Unpriced (unknown values)',
    props: { paperValueUsd: null, exitValueUsd: null, gapPct: null, grade: 'unpriced', size: 'section' },
  },
  {
    title: 'Older than 15 minutes (dimmed)',
    props: { ...sampleHero, size: 'section', dimmed: true },
  },
]

export const sampleHoldings: HoldingRowProps[] = [
  {
    symbol: 'SOL',
    iconUrl: sampleIconUrl,
    balance: '12.482113',
    paperValueUsd: 2483.1,
    exitValueUsd: 2483.1,
    grade: 'liquid',
  },
  {
    symbol: 'JUP',
    iconUrl: null,
    balance: '8420.5',
    paperValueUsd: 5220.71,
    exitValueUsd: 5140.3,
    grade: 'thin',
  },
  {
    symbol: 'WIF',
    iconUrl: null,
    balance: '1912.33',
    paperValueUsd: 3710.92,
    exitValueUsd: 3402.11,
    grade: 'tight',
  },
  {
    symbol: 'MOODENG',
    iconUrl: null,
    balance: '57812345.12',
    paperValueUsd: 4160,
    exitValueUsd: 3010,
    grade: 'trapped',
    isArmed: true,
  },
  {
    symbol: 'GHOST',
    iconUrl: 'https://invalid.example/icon.png',
    balance: '1250000',
    paperValueUsd: 312.4,
    exitValueUsd: 0,
    grade: 'no_exit',
  },
  {
    symbol: 'NEWCOIN',
    iconUrl: null,
    balance: '0.000004213',
    paperValueUsd: null,
    exitValueUsd: null,
    grade: 'unpriced',
  },
]

export const sampleSignals: SignalRowProps[] = [
  {
    icon: 'water-outline',
    tone: 'danger',
    segments: [
      { text: 'Pools hold ' },
      { text: '$41,200', strong: true },
      { text: ' on the sell side, down ' },
      { text: '18 %', strong: true },
      { text: ' in the last hour.' },
    ],
  },
  {
    icon: 'swap-vertical-outline',
    tone: 'caution',
    segments: [
      { text: '74', strong: true },
      { text: ' sells vs ' },
      { text: '12', strong: true },
      { text: ' buys in the last hour.' },
    ],
  },
  {
    icon: 'people-outline',
    tone: 'neutral',
    segments: [
      { text: 'Top 10 wallets hold ' },
      { text: '61 %', strong: true },
      { text: '. You are holder ' },
      { text: '#37', strong: true },
      { text: '.' },
    ],
  },
  { icon: 'lock-closed-outline', tone: 'good', segments: [{ text: 'Minting is disabled.' }] },
  { icon: 'snow-outline', tone: 'danger', segments: [{ text: 'Accounts can be frozen by the issuer.' }] },
]

export const sampleNumbers = {
  usd: [4210, 84.2, 0.004213, 0.000004213, null],
  changes: [-12.4, 3, null],
  gap: 27.6,
  amounts: [
    { balance: '57812345.12', symbol: 'WIF' },
    { balance: '1234.5678', symbol: 'JUP' },
    { balance: '0.004213', symbol: 'SOL' },
  ],
  times: () => [
    Date.now() - 20_000,
    Date.now() - 2 * MINUTE,
    Date.now() - 3 * 60 * MINUTE,
    Date.now() - 3 * 24 * 60 * MINUTE,
  ],
  offlineUpdatedAt: () => Date.now() - 6 * MINUTE,
}
