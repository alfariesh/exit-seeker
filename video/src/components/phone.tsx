import { AbsoluteFill } from 'remotion'

// Galaxy S25 proportions: body 146.9 × 70.5 mm, flat 6.2" display at 1080 × 2340 (19.5:9), thin even bezels,
// a centred punch-hole camera and the keys on the right rail. The Galaxy S23+ we record on has the same
// 1080 × 2340 panel, so its recordings fill this screen without cropping.
export const SCREEN_W = 1080
export const SCREEN_H = 2340
const BODY_RATIO = 146.9 / 70.5

export const phoneGeometry = (height: number) => {
  const width = height / BODY_RATIO
  const rail = height * 0.0042
  const bezel = height * 0.0125
  const screenW = width - 2 * (rail + bezel)
  return { width, rail, bezel, screenLeft: rail + bezel, screenTop: rail + bezel, scale: screenW / SCREEN_W }
}

export const Phone: React.FC<{
  height: number
  children: React.ReactNode
}> = ({ height, children }) => {
  const { width, rail, bezel, scale } = phoneGeometry(height)
  const outerRadius = width * 0.135
  const screenW = width - 2 * (rail + bezel)
  const screenH = height - 2 * (rail + bezel)
  const screenRadius = outerRadius - rail - bezel * 0.7
  const punch = height * 0.0125

  return (
    <div style={{ position: 'relative', width, height }}>
      {/* Keys on the right rail: volume rocker above, side key below. */}
      {[
        { top: 0.215, length: 0.115 },
        { top: 0.36, length: 0.06 },
      ].map((key) => (
        <div
          key={key.top}
          style={{
            position: 'absolute',
            right: -rail * 1.1,
            top: height * key.top,
            width: rail * 2.2,
            height: height * key.length,
            borderRadius: rail,
            background: 'linear-gradient(90deg, #2a2f39, #8d95a3 55%, #3a404b)',
          }}
        />
      ))}

      {/* Aluminium frame */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: outerRadius,
          background: 'linear-gradient(135deg, #a7afbd 0%, #4a505c 18%, #23272f 45%, #5b6270 70%, #c3cad6 100%)',
          boxShadow: `0 ${height * 0.04}px ${height * 0.09}px rgba(0,0,0,0.55), 0 ${height * 0.008}px ${height * 0.02}px rgba(0,0,0,0.5)`,
        }}
      />
      {/* Black glass around the panel */}
      <div
        style={{
          position: 'absolute',
          inset: rail,
          borderRadius: outerRadius - rail,
          background: '#010204',
        }}
      />
      {/* Panel */}
      <div
        style={{
          position: 'absolute',
          left: rail + bezel,
          top: rail + bezel,
          width: screenW,
          height: screenH,
          borderRadius: screenRadius,
          overflow: 'hidden',
          background: '#070f21',
        }}
      >
        <div
          style={{
            width: SCREEN_W,
            height: SCREEN_H,
            transform: `scale(${scale})`,
            transformOrigin: '0 0',
            position: 'relative',
          }}
        >
          {children}
        </div>
      </div>
      {/* Punch-hole camera */}
      <div
        style={{
          position: 'absolute',
          left: width / 2 - punch / 2,
          top: rail + bezel + height * 0.0105,
          width: punch,
          height: punch,
          borderRadius: '50%',
          background: 'radial-gradient(circle at 40% 35%, #1b2433 0%, #000 60%)',
          boxShadow: '0 0 0 1px rgba(255,255,255,0.06)',
        }}
      />
      {/* Glass reflection */}
      <AbsoluteFill
        style={{
          borderRadius: outerRadius,
          background:
            'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 22%, rgba(255,255,255,0) 38%, rgba(255,255,255,0) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  )
}
