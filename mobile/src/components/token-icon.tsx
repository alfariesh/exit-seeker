import type { AvatarSize } from 'heroui-native/avatar'
import { Avatar } from 'heroui-native/avatar'

export type TokenIconProps = {
  symbol: string
  iconUrl: string | null | undefined
  size?: AvatarSize
  className?: string
}

/** The token's image, or its first letters while the image loads, when it fails, or when there is none. */
export function TokenIcon({ symbol, iconUrl, size = 'md', className }: TokenIconProps) {
  return (
    <Avatar
      accessibilityElementsHidden
      alt={symbol}
      className={className}
      color="default"
      importantForAccessibility="no-hide-descendants"
      size={size}
      variant="soft"
    >
      {iconUrl ? <Avatar.Image source={{ uri: iconUrl }} /> : null}
      {/* No fade-in: on the Redmi the entering animation sometimes stayed at opacity 0 after a reload, leaving
          an empty circle. Letters that appear at once are also cheaper in long lists. */}
      <Avatar.Fallback animation="disabled">{initials(symbol)}</Avatar.Fallback>
    </Avatar>
  )
}

function initials(symbol: string): string {
  const letters = symbol.replace(/[^\p{L}\p{N}]/gu, '')
  return (letters || symbol).slice(0, 2).toUpperCase()
}
