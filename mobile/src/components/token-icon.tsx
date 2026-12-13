import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { useId, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { ClipPath, Defs, Image as SvgImage, Path } from 'react-native-svg'

import { squirclePath } from '@/lib/squircle-path'

export type TokenIconSize = 'sm' | 'md' | 'lg'

const sizes: Record<TokenIconSize, { box: number; letters: 'body-xs' | 'body-sm' | 'body' }> = {
  sm: { box: 32, letters: 'body-xs' },
  md: { box: 40, letters: 'body-sm' },
  lg: { box: 56, letters: 'body' },
}

// A quarter of the side with full smoothing: the curve then runs from the middle of each side, the app-icon
// squircle (D-026).
const RADIUS_RATIO = 0.25
const SMOOTHING = 1

export type TokenIconProps = {
  symbol: string
  iconUrl: string | null | undefined
  size?: TokenIconSize
}

/** The token's image clipped to a squircle; its first letters show when there is no image or it has not loaded. */
export function TokenIcon({ symbol, iconUrl, size = 'md' }: TokenIconProps) {
  const fill = useThemeColor('surface-tertiary')
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  // useId gives ":r1:"-style ids; SVG url(#…) references need a plain name.
  const clipId = `squircle-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const { box, letters } = sizes[size]
  const path = squirclePath({ size: box, radius: box * RADIUS_RATIO, smoothing: SMOOTHING })
  const isLoaded = Boolean(iconUrl) && loadedUrl === iconUrl

  return (
    <View
      accessibilityElementsHidden
      className="items-center justify-center"
      importantForAccessibility="no-hide-descendants"
      style={{ width: box, height: box }}
    >
      <Svg height={box} style={StyleSheet.absoluteFill} width={box}>
        <Path d={path} fill={fill} />
      </Svg>
      {/* Letters sit under the image: they show while it loads, and stay visible if it fails. Android does not
          always report the load, so they are only dropped once it does (for images with transparent parts). */}
      {isLoaded ? null : (
        <Typography color="muted" type={letters} weight="semibold">
          {initials(symbol)}
        </Typography>
      )}
      {iconUrl ? (
        <Svg height={box} style={StyleSheet.absoluteFill} width={box}>
          <Defs>
            <ClipPath id={clipId}>
              <Path d={path} />
            </ClipPath>
          </Defs>
          <SvgImage
            clipPath={`url(#${clipId})`}
            height={box}
            href={{ uri: iconUrl }}
            onLoad={() => setLoadedUrl(iconUrl)}
            preserveAspectRatio="xMidYMid slice"
            width={box}
          />
        </Svg>
      ) : null}
    </View>
  )
}

function initials(symbol: string): string {
  const letters = symbol.replace(/[^\p{L}\p{N}]/gu, '')
  return (letters || symbol).slice(0, 2).toUpperCase()
}
