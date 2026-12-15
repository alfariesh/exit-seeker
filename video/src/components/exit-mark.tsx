import { color } from '../theme'

// The owner's mark (mobile/assets/brand/exit-mark.svg): a rounded block with its door left open.
export const EXIT_MARK_PATH =
  'm8 0c-4.41828 0-8 3.58172-8 8v20c0 4.4183 3.58172 8 8 8h20c4.4183 0 8-3.5817 8-8v-20c0-4.41828-3.5817-8-8-8zm0 5c-1.65685 0-3 1.3431-3 3v20c0 1.6569 1.34315 3 3 3h7c1.6569 0 3-1.3431 3-3v-20c0-1.6569-1.3431-3-3-3z'

export const ExitMark: React.FC<{ size: number; fill?: string; glow?: number }> = ({
  size,
  fill = color.accent,
  glow = 0,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    style={{
      overflow: 'visible',
      filter: glow > 0 ? `drop-shadow(0 0 ${glow}px ${fill}88)` : undefined,
    }}
  >
    <path d={EXIT_MARK_PATH} fill={fill} fillRule="evenodd" clipRule="evenodd" />
  </svg>
)
