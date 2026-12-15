import { ChapterPanel, type Badge, type Point } from '../components/chapter-panel'
import type { Zoom } from '../components/zoom'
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
  /** Camera moves onto the phone screen, timed to the narration. Re-check the rects against the recordings. */
  zooms?: Zoom[]
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'connect',
    zooms: [
      { at: 7.4, hold: 3.6, rect: { x: 24, y: 180, w: 1032, h: 1250 }, scale: 1.4 },
      { at: 17.6, hold: 2.9, rect: { x: 24, y: 1260, w: 1032, h: 1060 }, scale: 1.3 },
    ],
    frames: 780,
    index: '01',
    title: 'Connect and sign in',
    danger: 0,
    coinGecko: false,
    points: [
      { at: 1.1, text: <>Connect opens your own wallet app through {strong('Mobile Wallet Adapter')}</> },
      { at: 7.6, text: <>Sign in with Solana: {strong('one message')}, never a transaction</> },
      { at: 11.2, text: <>Exit never holds a key. {muted('Phantom, Solflare or any MWA wallet.')}</> },
    ],
  },
  {
    id: 'portfolio',
    zooms: [
      { at: 7.2, hold: 4.2, rect: { x: 24, y: 500, w: 1032, h: 640 }, scale: 1.75 },
      { at: 13.4, hold: 4, rect: { x: 40, y: 1270, w: 1000, h: 420 }, scale: 1.7 },
    ],
    frames: 660,
    index: '02',
    title: 'Two numbers, one gap',
    danger: 0.35,
    coinGecko: true,
    points: [
      { at: 3.1, text: <>{muted('Paper value:')} price × balance, what wallets show</> },
      { at: 7.4, text: <>{strong('Exit value:')} what the pools would pay if you sold now</> },
      { at: 13.6, text: <>Every holding gets a grade from its gap</>, extra: <GradeChips /> },
    ],
  },
  {
    id: 'token',
    zooms: [{ at: 4.2, hold: 6.4, rect: { x: 40, y: 1360, w: 1000, h: 690 }, scale: 1.6 }],
    frames: 660,
    index: '03',
    title: 'Why the door is closing',
    danger: 0.7,
    coinGecko: true,
    points: [
      { at: 4.4, text: <>How much {strong('sell-side liquidity')} its pools hold</> },
      { at: 6.9, text: <>Sells against buys in the last hour</> },
      { at: 9.4, text: <>How much the top 10 wallets hold, and your rank</> },
      { at: 12.5, text: <>GeckoTerminal trust score, mint and freeze checks</> },
    ],
  },
  {
    id: 'alarm',
    zooms: [{ at: 7.8, hold: 4.6, rect: { x: 60, y: 620, w: 960, h: 980 }, scale: 1.45 }],
    frames: 720,
    index: '04',
    title: 'An alarm you cannot miss',
    danger: 1,
    coinGecko: true,
    badge: { label: 'Simulated alarm', tone: 'danger' },
    points: [
      { at: 3, text: <>Our server checks your tokens' pools {strong('every minute')}</> },
      {
        at: 7.6,
        text: (
          <>
            When liquidity leaves, the phone {strong('rings over the lock screen', color.danger)} and reads the alert
            aloud
          </>
        ),
      },
      { at: 15, text: <>Exit now, snooze, or dismiss</> },
    ],
  },
  {
    id: 'exit',
    zooms: [
      { at: 5.6, hold: 3.2, rect: { x: 40, y: 1780, w: 1000, h: 560 }, scale: 1.7 },
      { at: 13.2, hold: 2.5, rect: { x: 24, y: 520, w: 1032, h: 1500 }, scale: 1.3 },
      { at: 21, hold: 3.2, rect: { x: 24, y: 880, w: 1032, h: 560 }, scale: 1.6 },
    ],
    frames: 780,
    index: '05',
    title: 'Exit in one flow',
    danger: 0.2,
    coinGecko: true,
    badge: { label: 'Real sale on mainnet', tone: 'accent' },
    points: [
      { at: 5.2, text: <>An exact {strong('Jupiter')} quote: what you receive, impact, route, fees</> },
      { at: 12.4, text: <>Your wallet signs. {muted('Exit adds no fee.')}</> },
      { at: 17.5, text: <>Sold, confirmed on chain, with the explorer link</> },
    ],
  },
  {
    id: 'widget',
    zooms: [{ at: 5, hold: 4.2, rect: { x: 24, y: 950, w: 1032, h: 880 }, scale: 1.5 }],
    frames: 390,
    index: '06',
    title: 'Made for Seeker',
    danger: 0,
    coinGecko: true,
    points: [
      { at: 1.1, text: <>Home-screen widget with your exit value</> },
      { at: 5.1, text: <>{strong('.skr')} names and the Seeker Genesis Token check at sign-in</> },
    ],
  },
]

export const ChapterText: React.FC<{ chapter: Chapter }> = ({ chapter }) => (
  <ChapterPanel index={chapter.index} title={chapter.title} points={chapter.points} badge={chapter.badge} />
)
