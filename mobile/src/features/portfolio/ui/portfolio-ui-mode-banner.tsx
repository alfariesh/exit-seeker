import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import { leaveReadOnlyWallet } from '@/lib/leave-wallet'
import type { ViewMode } from '@/lib/view-mode'
import { portfolioCopy } from '../portfolio-copy'

/** Says that the wallet on screen is not the user's own, and offers the way back: their own wallet or Welcome. */
export function PortfolioUiModeBanner({ mode }: { mode: ViewMode }) {
  const muted = useThemeColor('muted')
  if (mode.kind === 'owner') return null

  return (
    <View className="min-h-12 flex-row items-center gap-3 rounded-2xl bg-surface py-1 pr-1 pl-4">
      <Icon color={muted} name="view" size={18} />
      <Typography className="flex-1" type="body-sm">
        {mode.kind === 'sample' ? portfolioCopy.sampleBanner : portfolioCopy.watchBanner}
      </Typography>
      <Button onPress={leaveReadOnlyWallet} size="sm" variant="ghost">
        {portfolioCopy.leave}
      </Button>
    </View>
  )
}
