import { Alert } from 'heroui-native/alert'

import { commonCopy, stateCopy } from '@/lib/copy'
import { formatTimeAgo, UNKNOWN } from '@/lib/format'
import { useNow } from '@/lib/use-now'
import { AlertIcon } from './alert-icon'

export type OfflineBannerProps = {
  /** When the cached data on screen was fetched; omit when nothing is cached. */
  updatedAt?: string | number | null
  className?: string
}

/** Shown above cached data while the phone is offline. */
export function OfflineBanner({ updatedAt, className }: OfflineBannerProps) {
  const now = useNow()
  const age = formatTimeAgo(updatedAt, now)
  return (
    <Alert accessibilityLiveRegion="polite" className={className} status="warning">
      <Alert.Indicator>
        <AlertIcon status="warning" />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>{commonCopy.offlineTitle}</Alert.Title>
        <Alert.Description>
          {age === UNKNOWN ? stateCopy.offlineNoData : stateCopy.offlineWithAge(age)}
        </Alert.Description>
      </Alert.Content>
    </Alert>
  )
}
