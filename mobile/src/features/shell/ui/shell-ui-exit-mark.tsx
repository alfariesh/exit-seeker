import { useThemeColor } from 'heroui-native/hooks'
import Svg, { Path } from 'react-native-svg'

import { EXIT_MARK_PATH } from '@/lib/exit-mark'

/** The Exit mark: a door standing ajar in its frame, drawn in the accent (D-056). */
export function ShellUiExitMark({ size = 56 }: { size?: number }) {
  const accent = useThemeColor('accent')
  return (
    <Svg
      accessibilityElementsHidden
      height={size}
      importantForAccessibility="no-hide-descendants"
      viewBox="0 0 36 36"
      width={size}
    >
      <Path clipRule="evenodd" d={EXIT_MARK_PATH} fill={accent} fillRule="evenodd" />
    </Svg>
  )
}
