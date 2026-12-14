import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import type { LayoutChangeEvent, TextStyle } from 'react-native'
import { StyleSheet, View } from 'react-native'
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated'

import { formatUsd } from '@/lib/format'
import { rollingCells } from '@/lib/rolling-cells'
import { amountFont, tabularNums } from './number-style'

// One roll per column: a strip of the ten digits slides behind a clipped window (D-054). Each column is a single
// Text and a single animated transform on the UI thread, so a long amount stays cheap on the Redmi 10C.
const DIGIT_STRIP = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9'
const ROLL_MS = 900
// Columns start a little after one another, left to right, so the number reads as it settles.
const COLUMN_STAGGER_MS = 35
const ROLL_EASING = Easing.bezier(0.2, 0, 0, 1)
// A digit wider than the column's own (a "1" column showing a "4" on its way) has room to draw before the clip.
const STRIP_OVERHANG = 12

// Font padding off everywhere: then one line of the strip is exactly as tall as a single-line digit.
const glyph: TextStyle = { ...tabularNums, ...amountFont, includeFontPadding: false }

type RollingMoneyProps = {
  value: number | null | undefined
  /** Size, colour and opacity, as on `Money`. */
  className?: string
  /** Shrink the whole number to the width it is given, like `adjustsFontSizeToFit` on one line. */
  fit?: boolean
  /** Where a shrunk number sits in its width. */
  align?: 'left' | 'center'
}

/**
 * A USD amount whose digits roll into place when it first shows and whenever it changes. Unknown values render as
 * an en dash, still. Reduce Motion shows the final digits at once. Screen readers read the parent's label.
 */
export function RollingMoney({ value, className, fit = false, align = 'left' }: RollingMoneyProps) {
  const cells = rollingCells(formatUsd(value))
  let digitIndex = 0
  const row = (
    <View importantForAccessibility="no-hide-descendants" style={styles.row}>
      {cells.map((cell) =>
        cell.kind === 'digit' ? (
          <DigitColumn
            className={className}
            delay={digitIndex++ * COLUMN_STAGGER_MS}
            digit={cell.digit}
            key={cell.key}
          />
        ) : (
          <Typography className={className} key={cell.key} style={glyph}>
            {cell.char}
          </Typography>
        ),
      )}
    </View>
  )
  return fit ? <FitToWidth align={align}>{row}</FitToWidth> : row
}

function DigitColumn({ digit, delay, className }: { digit: number; delay: number; className?: string }) {
  // The first value rolls up from 0; later ones roll from wherever the column is.
  const position = useSharedValue(0)
  const pitch = useSharedValue(0)

  useEffect(() => {
    position.value = withDelay(
      delay,
      withTiming(digit, { duration: ROLL_MS, easing: ROLL_EASING, reduceMotion: ReduceMotion.System }),
      ReduceMotion.System,
    )
  }, [digit, delay, position])

  const stripStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -position.value * pitch.value }] }))

  function measureStrip(event: LayoutChangeEvent) {
    pitch.value = event.nativeEvent.layout.height / 10
  }

  return (
    <View style={styles.column}>
      {/* Invisible: gives the column the final digit's own width and one line's height. */}
      <Typography className={className} style={[glyph, styles.hidden]}>
        {digit}
      </Typography>
      <Animated.View onLayout={measureStrip} style={[styles.strip, stripStyle]}>
        <Typography className={className} style={[glyph, styles.centered]}>
          {DIGIT_STRIP}
        </Typography>
      </Animated.View>
    </View>
  )
}

type Size = { width: number; height: number }

/**
 * Lays the number out at its natural size in a wide box, then scales it down to the width it is given. Scaling is
 * a transform, so the digits keep rolling at their own size; only the box's height follows the scale.
 */
function FitToWidth({ align, children }: { align: 'left' | 'center'; children: ReactNode }) {
  const [available, setAvailable] = useState(0)
  const [natural, setNatural] = useState<Size | null>(null)

  const scale = natural && available > 0 ? Math.min(1, available / natural.width) : 1
  const offsetX = natural && align === 'center' ? Math.max(0, (available - natural.width * scale) / 2) : 0

  function measureNatural(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout
    if (natural?.width !== width || natural.height !== height) setNatural({ width, height })
  }

  return (
    <View
      onLayout={(event) => setAvailable(event.nativeEvent.layout.width)}
      style={{ height: natural ? natural.height * scale : undefined }}
    >
      <View
        style={[
          styles.wide,
          // Hidden until measured, so a number too wide for its place never flashes at full size.
          { opacity: natural ? 1 : 0, transform: [{ translateX: offsetX }, { scale }] },
        ]}
      >
        <View onLayout={measureNatural}>{children}</View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { overflow: 'hidden' },
  hidden: { opacity: 0 },
  strip: { position: 'absolute', top: 0, left: -STRIP_OVERHANG, right: -STRIP_OVERHANG },
  centered: { textAlign: 'center' },
  // Wide enough for any amount, so the row is measured at its natural width rather than squeezed.
  wide: { position: 'absolute', top: 0, left: 0, width: 4000, alignItems: 'flex-start', transformOrigin: 'left top' },
})
