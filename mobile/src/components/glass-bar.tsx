import { BlurView } from 'expo-blur'
import { useThemeColor } from 'heroui-native/hooks'
import type { ComponentRef, PropsWithChildren, RefObject } from 'react'
import { useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

// Blur radius (dp) of each band, from the screen edge inward (D-038). Blur cannot fade on Android without a mask,
// so the area is cut into bands that blur less and less; the page-colour gradient on top hides the steps.
// Each band is one BlurView and costs a redraw of the content behind it every frame: on the S23+ five bands per
// bar made 11 % of scrolling frames late against 3 % for these three (one band: 2 %).
const BAND_RADII = [16, 8, 3]
// expo-blur ties a grey or black tint overlay to `intensity` and divides it by `blurReductionFactor` to get the
// radius. A tiny intensity keeps the overlay invisible (about 3 % black), so neighbouring bands differ only in
// blur, not in darkness; the factor then sets each band's radius.
const INTENSITY = 4

/** How far (dp) the fading blur reaches past a bar into the content. Content at rest stays clear of it. */
export const GLASS_FADE = 20

export type GlassBarProps = PropsWithChildren<{
  /** The `BlurTargetView` whose content scrolls behind this bar. */
  blurTarget: RefObject<ComponentRef<typeof View> | null>
  /** Which edge of the screen the bar sits on; the blur is strongest there and fades toward the content. */
  edge: 'top' | 'bottom'
  className?: string
}>

/**
 * Progressive blur for whatever floats over scrolling content (tab bar, headers, the sticky action bar): content
 * passing behind it blurs gradually toward the screen edge instead of under a hard-edged panel. Android 12+ blurs
 * for real; older phones get the same bands as plain translucent panels (`dimezisBlurViewSdk31Plus`).
 */
export function GlassBar({ blurTarget, edge, className, children }: GlassBarProps) {
  const background = useThemeColor('background')
  // useId gives ":r1:"-style ids; SVG url(#…) references need a plain name.
  const gradientId = `glass-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const bands = edge === 'top' ? BAND_RADII : [...BAND_RADII].reverse()
  // Opacity of the page colour from the top of the blur to its bottom: solid enough at the edge that text on
  // the bar stays readable whatever scrolls underneath, nothing where the blur meets the content.
  const stops = edge === 'top' ? [0.85, 0.6, 0] : [0, 0.6, 0.85]

  return (
    <View className={className}>
      <View
        className="overflow-hidden"
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, edge === 'top' ? { bottom: -GLASS_FADE } : { top: -GLASS_FADE }]}
      >
        {bands.map((radius, index) => (
          <BlurView
            blurMethod="dimezisBlurViewSdk31Plus"
            blurReductionFactor={INTENSITY / radius}
            blurTarget={blurTarget}
            intensity={INTENSITY}
            // Index keys are stable here: the bands never reorder.
            key={index}
            style={styles.band}
            tint="systemChromeMaterialDark"
          />
        ))}
        <Svg height="100%" style={StyleSheet.absoluteFill} width="100%">
          <Defs>
            <LinearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0" stopColor={background} stopOpacity={stops[0]} />
              <Stop offset="0.55" stopColor={background} stopOpacity={stops[1]} />
              <Stop offset="1" stopColor={background} stopOpacity={stops[2]} />
            </LinearGradient>
          </Defs>
          <Rect fill={`url(#${gradientId})`} height="100%" width="100%" />
        </Svg>
      </View>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({ band: { flex: 1 } })
