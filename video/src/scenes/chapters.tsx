import { ChapterPanel, type Badge, type Point } from '../components/chapter-panel'
import type { ShotId } from '../shots'
import { color } from '../theme'

const muted = (text: string) => <span style={{ color: color.muted }}>{text}</span>
const strong = (text: string, tint: string = color.accent) => <span style={{ color: tint }}>{text}</span>

// DESIGN §2 grade chips: soft fills, label always present.
const GRADES: [string, string][] = [
  ['Liquid', color.accent],
  ['Thin', color.info],
  ['Tight', color.warning],
  ['Trapped', color.danger],
]

const GradeChips: React.FC = () => (
  <div style={{ display: 'flex', gap: 14, marginTop: 18, flexWrap: 'wrap' }}>
    {GRADES.map(([label, tint]) => (
      <span
        key={label}
        style={{
          fontSize: 28,
          fontWeight: 500,
          color: tint,
          background: `${tint}26`,
          borderRadius: 999,
          padding: '6px 20px',
        }}
      >
        {label}
      </span>
    ))}
    <span
      style={{
        fontSize: 28,
        fontWeight: 600,
        color: color.backgroundDeep,
        background: color.danger,
        borderRadius: 999,
        padding: '6px 20px',
      }}
    >
      No exit
    </span>
  </div>
)

export type Chapter = {
  id: ShotId
  frames: number
  index: string
  title: string
  points: Point[]
  badge?: Badge
  /** 0–1: how much the red "door closing" light shows in the room. */
  danger: number
  /** Whether the screen shows CoinGecko data (adds the attribution line). */
  coinGecko: boolean
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'connect',
    frames: 870,
    index: '01',
    title: 'Connect and sign in',
    danger: 0,
    coinGecko: false,
    points: [
      { at: 1.5, text: <>Connect opens your own wallet app through {strong('Mobile Wallet Adapter')}</> },
      { at: 9, text: <>Sign in with Solana: {strong('one message')}, never a transaction</> },
      { at: 18, text: <>Exit never holds a key. {muted('Phantom, Solflare or any MWA wallet.')}</> },
    ],
  },
  {
    id: 'portfolio',
    frames: 750,
    index: '02',
    title: 'Two numbers, one gap',
    danger: 0.35,
    coinGecko: true,
    points: [
      { at: 1.5, text: <>{muted('Paper value:')} price × balance, what wallets show</> },
      { at: 7, text: <>{strong('Exit value:')} what the pools would pay if you sold now</> },
      { at: 13, text: <>Every holding gets a grade from its gap</>, extra: <GradeChips /> },
    ],
  },
  {
    id: 'token',
    frames: 840,
    index: '03',
    title: 'Why the door is closing',
    danger: 0.7,
    coinGecko: true,
    points: [
      { at: 1.5, text: <>How much {strong('sell-side liquidity')} its pools hold</> },
      { at: 6.5, text: <>Sells against buys in the last hour</> },
      { at: 11.5, text: <>How much the top 10 wallets hold, and your rank</> },
      { at: 16.5, text: <>GeckoTerminal trust score, mint and freeze checks</> },
    ],
  },
  {
    id: 'alarm',
    frames: 810,
    index: '04',
    title: 'An alarm you cannot miss',
    danger: 1,
    coinGecko: true,
    badge: { label: 'Simulated alarm', tone: 'danger' },
    points: [
      { at: 1.5, text: <>Our server checks your tokens' pools {strong('every minute')}</> },
      {
        at: 8,
        text: (
          <>
            When liquidity leaves, the phone {strong('rings over the lock screen', color.danger)} and reads the alert
            aloud
          </>
        ),
      },
      { at: 17, text: <>Exit now, snooze, or dismiss</> },
    ],
  },
  {
    id: 'exit',
    frames: 840,
    index: '05',
    title: 'Exit in one flow',
    danger: 0.2,
    coinGecko: true,
    badge: { label: 'Real sale on mainnet', tone: 'accent' },
    points: [
      { at: 1.5, text: <>An exact {strong('Jupiter')} quote: what you receive, impact, route, fees</> },
      { at: 9, text: <>Your wallet signs. {muted('Exit adds no fee.')}</> },
      { at: 17, text: <>Sold, confirmed on chain, with the explorer link</> },
    ],
  },
  {
    id: 'widget',
    frames: 420,
    index: '06',
    title: 'Made for Seeker',
    danger: 0,
    coinGecko: true,
    points: [
      { at: 1, text: <>Home-screen widget with your exit value</> },
      { at: 5.5, text: <>{strong('.skr')} names and the Seeker Genesis Token check at sign-in</> },
    ],
  },
]

export const ChapterText: React.FC<{ chapter: Chapter }> = ({ chapter }) => (
  <ChapterPanel index={chapter.index} title={chapter.title} points={chapter.points} badge={chapter.badge} />
)
