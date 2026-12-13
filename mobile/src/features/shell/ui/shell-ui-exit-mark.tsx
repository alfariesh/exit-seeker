import { useThemeColor } from 'heroui-native/hooks'
import Svg, { Path, Rect } from 'react-native-svg'

import { squirclePath } from '@/lib/squircle-path'

/** The Exit mark: an open door frame with an arrow leaving it, on an accent squircle. */
export function ShellUiExitMark({ size = 56 }: { size?: number }) {
  const [accent, accentForeground] = useThemeColor(['accent', 'accent-foreground'])
  return (
    <Svg
      accessibilityElementsHidden
      height={size}
      importantForAccessibility="no-hide-descendants"
      viewBox="0 0 56 56"
      width={size}
    >
      <Path d={squirclePath({ size: 56, radius: 14, smoothing: 1 })} fill={accent} />
      <Path
        d="M29 15H19a2 2 0 0 0-2 2v22a2 2 0 0 0 2 2h10"
        fill="none"
        stroke={accentForeground}
        strokeLinecap="square"
        strokeWidth={3.5}
      />
      <Path
        d="M26 28h15M35 21.5l6.5 6.5-6.5 6.5"
        fill="none"
        stroke={accentForeground}
        strokeLinecap="square"
        strokeLinejoin="miter"
        strokeWidth={3.5}
      />
      <Rect fill="none" height={56} width={56} />
    </Svg>
  )
}
