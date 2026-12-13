import { useThemeColor } from 'heroui-native/hooks'
import { SvgXml } from 'react-native-svg'

import { iconData } from './icon-data.generated'
import type { IconName } from './icon-names'

export type { IconName } from './icon-names'

export type IconProps = {
  name: IconName
  /** Size in dp; the artwork is drawn on a 24 grid. */
  size?: number
  /** A colour value from `useThemeColor`; defaults to the foreground token. */
  color?: string
}

/**
 * A Hugeicons stroke-sharp icon (D-026). Icons are decoration: the control or row around them carries the
 * accessible label, so screen readers skip the icon itself.
 */
export function Icon({ name, size = 20, color }: IconProps) {
  const foreground = useThemeColor('foreground')
  return (
    <SvgXml
      accessibilityElementsHidden
      color={color ?? foreground}
      height={size}
      importantForAccessibility="no-hide-descendants"
      width={size}
      xml={iconData[name]}
    />
  )
}
