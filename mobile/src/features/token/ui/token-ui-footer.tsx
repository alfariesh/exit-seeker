import { router } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { GlassBarProps } from '@/components/glass-bar'
import { GlassBar } from '@/components/glass-bar'
import { CoachTarget } from '@/features/coach'
import type { Grade } from '@/lib/api/contract'
import type { ViewMode } from '@/lib/view-mode'
import { haptics } from '@/lib/haptics'
import { tokenCopy } from '../token-copy'

type TokenUiFooterProps = {
  target: GlassBarProps['target']
  mint: string
  mode: ViewMode | null
  /** `undefined` while the token is loading: the button waits. `null` when there is no position to grade. */
  grade: Grade | null | undefined
  hasPosition: boolean
  onHeight: (height: number) => void
}

/** The bar that stays at the bottom of the token screen: the way out, or why there is none in this mode. */
export function TokenUiFooter({ target, mint, mode, grade, hasPosition, onHeight }: TokenUiFooterProps) {
  const insets = useSafeAreaInsets()
  const isOwner = mode?.kind === 'owner'
  const canExit = hasPosition && grade !== undefined && grade !== null && grade !== 'no_exit' && grade !== 'unpriced'
  const reason =
    grade === undefined ? null : !hasPosition ? tokenCopy.exitNotHeld : canExit ? null : tokenCopy.exitUnavailable

  return (
    <GlassBar className="absolute inset-x-0 bottom-0" edge="bottom" target={target}>
      <View
        className="gap-2 px-4 pt-3"
        onLayout={(event) => onHeight(event.nativeEvent.layout.height)}
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {isOwner ? (
          <>
            {reason ? (
              <Typography align="center" color="muted" type="body-xs">
                {reason}
              </Typography>
            ) : null}
            <CoachTarget id="token.exit" radius={8}>
              <Button
                isDisabled={!canExit}
                onPress={() => {
                  haptics.primary()
                  router.push({ pathname: '/exit/[mint]', params: { mint } })
                }}
                size="lg"
              >
                {tokenCopy.exit}
              </Button>
            </CoachTarget>
          </>
        ) : (
          <Typography align="center" color="muted" type="body-sm">
            {mode?.kind === 'watch' ? tokenCopy.readOnlyWatch : tokenCopy.readOnlySample}
          </Typography>
        )}
      </View>
    </GlassBar>
  )
}
