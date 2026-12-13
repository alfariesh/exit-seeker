import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import { shortAddress } from '@/lib/solana-address'
import type { ViewMode } from '@/lib/view-mode'
import { portfolioCopy } from '../portfolio-copy'

/** Whose wallet is on screen: the sample's name, otherwise the short address. */
export function PortfolioUiWalletChip({ mode }: { mode: ViewMode }) {
  const muted = useThemeColor('muted')
  const name = mode.kind === 'sample' ? mode.label : shortAddress(mode.address)

  return (
    <View
      accessible
      accessibilityLabel={portfolioCopy.a11yWallet(name)}
      className="h-9 flex-row items-center gap-2 rounded-full bg-surface px-3"
    >
      <Icon color={muted} name={mode.kind === 'owner' ? 'wallet' : 'view'} size={16} />
      <Typography type="body-sm" weight="medium">
        {name}
      </Typography>
    </View>
  )
}
