import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import { color } from '../theme'

// The emergency-exit room (DESIGN §1): a calm midnight room, one green sign. A slow lime glow drifts in the
// upper left; `danger` (0–1) warms the lower right when a chapter is about the door closing.
export const Background: React.FC<{ danger: number }> = ({ danger }) => {
  const frame = useCurrentFrame()
  const drift = Math.sin(frame / 140) * 60

  return (
    <AbsoluteFill style={{ background: color.backgroundDeep }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1100px 800px at ${380 + drift}px ${180 - drift / 2}px, rgba(180,242,78,0.10), rgba(180,242,78,0) 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: danger,
          background: `radial-gradient(1000px 760px at ${1500 - drift}px ${880 + drift / 3}px, rgba(255,90,74,0.24), rgba(255,90,74,0) 70%)`,
        }}
      />
      {/* Dot field, like the token screen's dotted wave, fading towards the left. */}
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(163,174,200,0.16) 1.4px, transparent 1.6px)',
          backgroundSize: '26px 26px',
          backgroundPosition: `${interpolate(frame, [0, 6000], [0, -260])}px 0px`,
          maskImage: 'linear-gradient(100deg, transparent 25%, black 75%)',
          WebkitMaskImage: 'linear-gradient(100deg, transparent 25%, black 75%)',
          opacity: 0.55,
        }}
      />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  )
}
