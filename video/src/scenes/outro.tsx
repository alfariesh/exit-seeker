import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import { ExitMark } from '../components/exit-mark'
import { color, font } from '../theme'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const ease = Easing.bezier(0.16, 1, 0.3, 1)

export const OUTRO_FRAMES = 240

export const Outro: React.FC = () => {
  const frame = useCurrentFrame()
  const rise = (start: number) => ({
    opacity: interpolate(frame, [start, start + 16], [0, 1], clamp),
    translate: `0 ${interpolate(frame, [start, start + 24], [24, 0], { ...clamp, easing: ease })}px`,
  })

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: font.text,
        color: color.foreground,
        opacity: interpolate(frame, [OUTRO_FRAMES - 20, OUTRO_FRAMES], [1, 0], clamp),
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 34, ...rise(14) }}>
        <ExitMark size={120} glow={26} />
        <span style={{ fontSize: 136, fontWeight: 700, letterSpacing: -4 }}>Exit</span>
      </div>
      <div style={{ marginTop: 26, fontSize: 46, color: color.muted, ...rise(30) }}>
        Know what you can get out before the door closes.
      </div>
      <div style={{ marginTop: 70, display: 'flex', gap: 40, fontSize: 34, fontWeight: 500, ...rise(48) }}>
        <span>Data by Coingecko API</span>
        <span style={{ color: color.border }}>|</span>
        <span>Built for Solana Seeker</span>
        <span style={{ color: color.border }}>|</span>
        <span style={{ color: color.accent }}>APK on GitHub</span>
      </div>
      <div style={{ marginTop: 30, fontSize: 32, color: color.muted, ...rise(62) }}>
        github.com/alfariesh/exit-seeker
      </div>
    </AbsoluteFill>
  )
}
