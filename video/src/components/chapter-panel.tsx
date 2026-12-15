import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { color, font } from '../theme'

const ease = Easing.bezier(0.16, 1, 0.3, 1)
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export type Point = {
  /** Seconds into the chapter when the point appears. */
  at: number
  text: React.ReactNode
  extra?: React.ReactNode
}

export type Badge = { label: string; tone: 'accent' | 'danger' }

// The left column of a chapter: number, title, then points that appear in time with the screen.
export const ChapterPanel: React.FC<{
  index: string
  title: string
  points: Point[]
  badge?: Badge
}> = ({ index, title, points, badge }) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const out = interpolate(frame, [durationInFrames - 14, durationInFrames], [1, 0], clamp)
  const rise = (start: number) => ({
    opacity: interpolate(frame, [start, start + 14], [0, 1], clamp),
    translate: `0 ${interpolate(frame, [start, start + 22], [26, 0], { ...clamp, easing: ease })}px`,
  })
  const badgeColor = badge?.tone === 'danger' ? color.danger : color.accent

  return (
    <AbsoluteFill
      style={{
        left: 150,
        width: 820,
        justifyContent: 'center',
        fontFamily: font.text,
        color: color.foreground,
        opacity: out,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, ...rise(4) }}>
        <span style={{ fontFamily: font.amount, fontSize: 34, color: color.accent }}>{index}</span>
        <span style={{ height: 2, width: 70, background: color.accent, opacity: 0.6 }} />
        {badge ? (
          <span
            style={{
              fontSize: 24,
              fontWeight: 600,
              color: badgeColor,
              border: `2px solid ${badgeColor}`,
              borderRadius: 999,
              padding: '6px 18px',
              letterSpacing: 0.3,
            }}
          >
            {badge.label}
          </span>
        ) : null}
      </div>
      <div
        style={{
          marginTop: 26,
          fontSize: 84,
          fontWeight: 700,
          letterSpacing: -2.5,
          lineHeight: 1.05,
          ...rise(10),
        }}
      >
        {title}
      </div>
      <div style={{ marginTop: 54, display: 'flex', flexDirection: 'column', gap: 34 }}>
        {points.map((point, i) => {
          const start = Math.round(point.at * fps)
          const active = interpolate(frame, [start, start + 18], [0, 1], clamp)
          return (
            <div key={i} style={{ display: 'flex', gap: 26, ...rise(start) }}>
              <div
                style={{
                  marginTop: 14,
                  width: 14,
                  height: 14,
                  flexShrink: 0,
                  borderRadius: 4,
                  background: color.accent,
                  boxShadow: `0 0 ${18 * active}px ${color.accent}`,
                }}
              />
              <div>
                <div style={{ fontSize: 40, lineHeight: 1.3, fontWeight: 500 }}>{point.text}</div>
                {point.extra}
              </div>
            </div>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}
