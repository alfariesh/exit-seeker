import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { commonCopy, stateCopy } from '@/lib/copy'
import { Icon } from './icon/icon'

export type ErrorStateProps = {
  /** What failed, in plain words; `apiErrorCopy` has one for every API error. */
  message: string
  title?: string
  onRetry?: () => void
  isRetrying?: boolean
}

/** A data view that failed: what happened and a way to try again (DESIGN.md §7). */
export function ErrorState({ message, title = stateCopy.errorTitle, onRetry, isRetrying }: ErrorStateProps) {
  const dangerColor = useThemeColor('danger')
  return (
    <View accessibilityLiveRegion="polite" className="items-center gap-3 px-4 py-8">
      <Icon color={dangerColor} name="error" size={40} />
      <Typography align="center" type="h5">
        {title}
      </Typography>
      <Typography align="center" color="muted" type="body-sm">
        {message}
      </Typography>
      {onRetry ? (
        <Button className="mt-2 self-stretch" isDisabled={isRetrying} onPress={onRetry} variant="secondary">
          {commonCopy.retry}
        </Button>
      ) : null}
    </View>
  )
}
