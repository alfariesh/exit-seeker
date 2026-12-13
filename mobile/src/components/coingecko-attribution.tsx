import { Typography } from 'heroui-native/text'
import { cn } from 'heroui-native/utils'
import { Linking, Pressable } from 'react-native'

import { attributionCopy } from '@/lib/copy'

/** "Data by Coingecko API" — required on every screen that shows CoinGecko data (DESIGN.md §9). */
export function CoinGeckoAttribution({ className }: { className?: string }) {
  return (
    <Pressable
      accessibilityHint={attributionCopy.a11yHint}
      accessibilityRole="link"
      className={cn('min-h-12 items-center justify-center', className)}
      onPress={() => {
        Linking.openURL(attributionCopy.url).catch(() => undefined)
      }}
    >
      <Typography className="text-xs text-muted underline">{attributionCopy.label}</Typography>
    </Pressable>
  )
}
