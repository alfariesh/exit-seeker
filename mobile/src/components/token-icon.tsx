import { Typography } from 'heroui-native/text'
import { useId, useState } from 'react'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import Svg, { ClipPath, Defs, FeGaussianBlur, Filter, G, Image as SvgImage, Path } from 'react-native-svg'

import { sharedScaleMove } from '@/lib/motion'
import { squirclePath } from '@/lib/squircle-path'
import { tokenTint } from '@/lib/token-tint'

export type TokenIconSize = 'sm' | 'md' | 'lg' | 'xl'

const sizes: Record<TokenIconSize, { box: number; letters: 'body-xs' | 'body-sm' | 'body' }> = {
  sm: { box: 32, letters: 'body-xs' },
  md: { box: 40, letters: 'body-sm' },
  lg: { box: 56, letters: 'body' },
  xl: { box: 64, letters: 'body' },
}

// A quarter of the side with full smoothing: the curve then runs from the middle of each side, the app-icon
// squircle (D-026).
const RADIUS_RATIO = 0.25
const SMOOTHING = 1

// Round logos leave the squircle's corners empty. Behind the logo the same image is drawn larger and blurred, so
// the corners take the colour of the logo's own outer edge — usually its dominant background — instead of a
// tint that does not belong to it (D-038). 1.6 × the side puts a round logo's edge past the squircle's corners.
const BACKDROP_SCALE = 1.6
const BACKDROP_BLUR_RATIO = 0.12

export type TokenIconProps = {
  symbol: string
  iconUrl: string | null | undefined
  size?: TokenIconSize
  /** Makes the icon travel between two screens that both show it with the same tag (see `lib/motion.ts`). */
  sharedTag?: string
}

/** The token's image clipped to a squircle; its first letters show when there is no image or it has not loaded. */
export function TokenIcon({ symbol, iconUrl, size = 'md', sharedTag }: TokenIconProps) {
  const tint = tokenTint(symbol)
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  // useId gives ":r1:"-style ids; SVG url(#…) references need a plain name.
  const baseId = useId().replace(/[^a-zA-Z0-9-]/g, '')
  const clipId = `squircle-${baseId}`
  const blurId = `backdrop-${baseId}`
  const { box, letters } = sizes[size]
  const backdrop = box * BACKDROP_SCALE
  const backdropOffset = (box - backdrop) / 2
  const path = squirclePath({ size: box, radius: box * RADIUS_RATIO, smoothing: SMOOTHING })
  const isLoaded = Boolean(iconUrl) && loadedUrl === iconUrl
  const viewBox = `0 0 ${box} ${box}`

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      sharedTransitionStyle={sharedTag ? sharedScaleMove : undefined}
      sharedTransitionTag={sharedTag}
      style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}
    >
      {/* Both drawings fill the view through a view box, so the icon grows with the view while it travels
          between a 40 dp row and the 64 dp token screen (D-051). */}
      <Svg style={StyleSheet.absoluteFill} viewBox={viewBox}>
        <Path d={path} fill={tint.fill} />
      </Svg>
      {/* Letters sit under the image: they show while it loads, and stay visible if it fails. Android does not
          always report the load, so they are only dropped once it does (for images with transparent parts). */}
      {isLoaded ? null : (
        <Typography style={{ color: tint.text }} type={letters} weight="semibold">
          {initials(symbol)}
        </Typography>
      )}
      {iconUrl ? (
        <Svg style={StyleSheet.absoluteFill} viewBox={viewBox}>
          <Defs>
            <ClipPath id={clipId}>
              <Path d={path} />
            </ClipPath>
            <Filter height="200%" id={blurId} width="200%" x="-50%" y="-50%">
              <FeGaussianBlur stdDeviation={box * BACKDROP_BLUR_RATIO} />
            </Filter>
          </Defs>
          <G clipPath={`url(#${clipId})`}>
            {/* Not gated on the load event, which Android does not always send (cached images in the title bar):
                until the image arrives both layers are simply empty and the letters show through. */}
            <SvgImage
              filter={`url(#${blurId})`}
              height={backdrop}
              href={{ uri: iconUrl }}
              preserveAspectRatio="xMidYMid slice"
              width={backdrop}
              x={backdropOffset}
              y={backdropOffset}
            />
            <SvgImage
              height={box}
              href={{ uri: iconUrl }}
              onLoad={() => setLoadedUrl(iconUrl)}
              preserveAspectRatio="xMidYMid slice"
              width={box}
            />
          </G>
        </Svg>
      ) : null}
    </Animated.View>
  )
}

function initials(symbol: string): string {
  const letters = symbol.replace(/[^\p{L}\p{N}]/gu, '')
  return (letters || symbol).slice(0, 2).toUpperCase()
}
