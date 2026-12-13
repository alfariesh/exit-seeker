import { useThemeColor } from 'heroui-native/hooks'

import { Icon } from './icon/icon'
import type { IconName } from './icon/icon'

export type AlertIconStatus = 'default' | 'accent' | 'success' | 'warning' | 'danger'

const iconFor: Record<AlertIconStatus, IconName> = {
  default: 'info',
  accent: 'info',
  success: 'checkCircle',
  warning: 'warning',
  danger: 'error',
}

/** Hugeicons replacement for HeroUI's built-in alert icons; put it inside `<Alert.Indicator>`. */
export function AlertIcon({ status }: { status: AlertIconStatus }) {
  const [muted, accent, success, warning, danger] = useThemeColor(['muted', 'accent', 'success', 'warning', 'danger'])
  const color: Record<AlertIconStatus, string> = { default: muted, accent, success, warning, danger }
  return <Icon color={color[status]} name={iconFor[status]} size={18} />
}
