import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from 'remotion'
import { ExitMark } from '../components/exit-mark'
import { RollingNumber } from '../components/rolling-number'
import { color, font } from '../theme'

const ease = Easing.bezier(0.16, 1, 0.3, 1)
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// Real figures from Sample wallet B as the app showed them on 14 Dec 2026 (docs/screenshots/01-portfolio.png).
const PAPER = '$1,468'
const EXIT = '$1,154'
const EXIT_SHARE = 1154 / 1468

export const HOOK_FRAMES = 420

export const Hook: React.FC = () => <HookCamera />

// A slow push-in over the whole hook, with a short punch when the exit value lands.
const HookCamera: React.FC = () => {
  const frame = useCurrentFrame()
  const push = interpolate(frame, [0, 300], [1, 1.07], { ...clamp, easing: Easing.inOut(Easing.quad) })
  const punch = interpolate(frame, [156, 166, 196], [0, 0.035, 0], { ...clamp, easing: ease })
  return (
    <AbsoluteFill style={{ scale: String(frame < 300 ? push + punch : 1) }}>
      <HookScenes />
    </AbsoluteFill>
  )
}

const HookScenes: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={322}>
      <Numbers />
    </Sequence>
    <Sequence from={300} durationInFrames={HOOK_FRAMES - 300}>
      <Brand />
    </Sequence>
  </AbsoluteFill>
)

const Numbers: React.FC = () => {
  const frame = useCurrentFrame()
  const fadeOut = interpolate(frame, [298, 320], [1, 0], clamp)
  // Act 1 (question) lifts away when the exit value arrives at frame 150.
  const lift = interpolate(frame, [140, 175], [0, 1], { ...clamp, easing: ease })

  return (
    <AbsoluteFill style={{ opacity: fadeOut, fontFamily: font.text, color: color.foreground }}>
      {/* Act 1: the paper number and the question */}
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          translate: `0 ${lift * -250}px`,
          scale: String(1 - lift * 0.45),
        }}
      >
        <div
          style={{
            fontSize: 48,
            color: color.muted,
            opacity: interpolate(frame, [10, 30], [0, 1], clamp),
            translate: `0 ${interpolate(frame, [10, 34], [24, 0], { ...clamp, easing: ease })}px`,
            marginBottom: 8,
          }}
        >
          {lift < 0.5 ? 'Your wallet says' : 'Paper value'}
        </div>
        <RollingNumber value={PAPER} startFrame={22} size={200} color={lift < 0.5 ? color.foreground : color.muted} />
        <div
          style={{
            marginTop: 40,
            fontSize: 60,
            fontWeight: 600,
            letterSpacing: -1,
            opacity: interpolate(frame, [85, 105, 140, 150], [0, 1, 1, 0], clamp),
            translate: `0 ${interpolate(frame, [85, 110], [24, 0], { ...clamp, easing: ease })}px`,
          }}
        >
          Could you actually get that if you sold now?
        </div>
      </AbsoluteFill>

      {/* Act 2: the exit value, its meter and the gap */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 170 }}>
        <div
          style={{
            fontSize: 44,
            color: color.muted,
            opacity: interpolate(frame, [155, 175], [0, 1], clamp),
          }}
        >
          Exit value
        </div>
        {frame >= 150 ? (
          <div style={{ filter: 'drop-shadow(0 0 40px rgba(180,242,78,0.25))' }}>
            <RollingNumber value={EXIT} startFrame={158} size={230} color={color.accent} />
          </div>
        ) : (
          <div style={{ height: 258 }} />
        )}
        <Meter frame={frame} />
        <div
          style={{
            marginTop: 40,
            fontSize: 48,
            fontWeight: 600,
            opacity: interpolate(frame, [212, 232], [0, 1], clamp),
            translate: `0 ${interpolate(frame, [212, 236], [20, 0], { ...clamp, easing: ease })}px`,
          }}
        >
          You would leave <span style={{ color: color.danger }}>$313.52 (21.4 %)</span> behind
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 30,
            color: color.muted,
            opacity: interpolate(frame, [236, 256], [0, 1], clamp),
          }}
        >
          Sample wallet B on 14 Dec 2026 · CoinGecko on-chain data · estimated from pool liquidity
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

const METER_W = 1100

const Meter: React.FC<{ frame: number }> = ({ frame }) => {
  // The exit meter grows from the left once, 700 ms (DESIGN §7).
  const grow = interpolate(frame, [180, 201], [0, 1], { ...clamp, easing: ease })
  const green = METER_W * EXIT_SHARE - 4
  return (
    <div
      style={{
        marginTop: 34,
        width: METER_W,
        height: 34,
        display: 'flex',
        gap: 6,
        opacity: interpolate(frame, [176, 182], [0, 1], clamp),
        clipPath: `inset(0 ${(1 - grow) * 100}% 0 0)`,
      }}
    >
      <div style={{ width: green, borderRadius: 6, background: color.accent }} />
      <div style={{ flex: 1, borderRadius: 6, background: color.danger }} />
    </div>
  )
}

const Brand: React.FC = () => {
  const frame = useCurrentFrame()
  const pop = interpolate(frame, [8, 38], [0, 1], { ...clamp, easing: Easing.spring({ damping: 14 }) })
  const word = interpolate(frame, [24, 50], [0, 1], { ...clamp, easing: ease })
  const out = interpolate(frame, [86, 106], [1, 0], clamp)

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: font.text,
        color: color.foreground,
        opacity: out,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 44 }}>
        <div style={{ scale: String(pop), rotate: `${(1 - pop) * -12}deg` }}>
          <ExitMark size={170} glow={30} />
        </div>
        <div
          style={{
            fontSize: 190,
            fontWeight: 700,
            letterSpacing: -6,
            opacity: word,
            translate: `${(1 - word) * -40}px 0`,
          }}
        >
          Exit
        </div>
      </div>
      <div
        style={{
          marginTop: 30,
          fontSize: 52,
          color: color.muted,
          opacity: interpolate(frame, [44, 66], [0, 1], clamp),
        }}
      >
        What your tokens are worth if you sell now.
      </div>
    </AbsoluteFill>
  )
}
