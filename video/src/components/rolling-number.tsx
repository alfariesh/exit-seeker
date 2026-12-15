import { Easing, interpolate, useCurrentFrame } from 'remotion'
import { font } from '../theme'

// The app's RollingMoney (DESIGN §7, D-054): each digit is a strip of 0–9 sliding behind a clip,
// 900 ms, columns 35 ms apart. Here in frames at 30 fps: 27 frames, about 1 frame apart.
export const RollingNumber: React.FC<{
  value: string
  startFrame: number
  size: number
  color: string
}> = ({ value, startFrame, size, color }) => {
  const frame = useCurrentFrame()
  const lineHeight = size * 1.12
  let digitIndex = 0

  return (
    <div
      style={{
        display: 'flex',
        fontFamily: font.amount,
        fontSize: size,
        color,
        lineHeight: `${lineHeight}px`,
        height: lineHeight,
        fontVariantNumeric: 'tabular-nums',
        letterSpacing: -size * 0.03,
      }}
    >
      {value.split('').map((char, i) => {
        if (!/[0-9]/.test(char)) {
          return (
            <span
              key={i}
              style={{
                opacity: interpolate(frame, [startFrame, startFrame + 10], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
              }}
            >
              {char}
            </span>
          )
        }
        const target = Number(char)
        const delay = startFrame + digitIndex * 1.2
        digitIndex += 1
        const progress = interpolate(frame, [delay, delay + 27], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })
        // Spin through one full strip before landing, so every column visibly rolls.
        const position = progress * (10 + target)
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              height: lineHeight,
              overflow: 'hidden',
              opacity: frame < delay ? 0 : 1,
            }}
          >
            <span
              style={{
                display: 'flex',
                flexDirection: 'column',
                translate: `0 ${-position * lineHeight}px`,
              }}
            >
              {Array.from({ length: 20 }, (_, n) => (
                <span key={n} style={{ height: lineHeight, textAlign: 'center' }}>
                  {n % 10}
                </span>
              ))}
            </span>
          </span>
        )
      })}
    </div>
  )
}
