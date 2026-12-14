import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import { useOwnerProfile } from '@/features/auth'
import type { ViewMode } from '@/lib/view-mode'
import { portfolioCopy } from '../portfolio-copy'
import { walletLabel } from '../util/wallet-label'

/** Whose wallet is on screen, with the Seeker badge for a verified Seeker owner (DESIGN.md §6.3). */
export function PortfolioUiWalletChip({ mode }: { mode: ViewMode }) {
  const [muted, success] = useThemeColor(['muted', 'success'])
  const { query } = useOwnerProfile()
  const { name, isSeeker } = walletLabel(mode, query.data)

  return (
    <View
      accessible
      accessibilityLabel={isSeeker ? portfolioCopy.a11yWalletSeeker(name) : portfolioCopy.a11yWallet(name)}
      className="min-h-9 shrink flex-row items-center gap-2 rounded-full bg-surface px-3 py-1"
    >
      <Icon color={muted} name={mode.kind === 'owner' ? 'wallet' : 'view'} size={16} />
      <Typography className="max-w-36" numberOfLines={1} type="body-sm" weight="medium">
        {name}
      </Typography>
      {isSeeker ? (
        <View className="flex-row items-center gap-1 border-l border-separator pl-2">
          <Icon color={success} name="checkCircle" size={14} />
          <Typography className="text-success" numberOfLines={1} type="body-xs" weight="medium">
            {portfolioCopy.seekerBadge}
          </Typography>
        </View>
      ) : null}
    </View>
  )
}
