import { useThemeColor } from 'heroui-native/hooks'
import { StyleSheet, View } from 'react-native'
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated'
import Svg, { Path } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import type { Grade } from '@/lib/api/contract'

// The exit meter bent into a half circle (D-051): read left to right over the top, the green part is what would
// come out through the exit and the coloured end is what would be left behind. Same rules as `ExitMeter`: a gap
// under one percent shows no second part. A 20 dp band with 4 dp corners, flat on the base line.
const RADIUS = 100
const THICKNESS = 20
const CORNER = 4
export const EXIT_ARC_WIDTH = RADIUS * 2 + THICKNESS
/** The base line (the circle's centre) is the bottom edge of the box. */
export const EXIT_ARC_HEIGHT = RADIUS + THICKNESS / 2

const CENTER = EXIT_ARC_WIDTH / 2
const DEGREES_PER_DP = 180 / (Math.PI * RADIUS)
const BREAK_DEGREES = 3 * DEGREES_PER_DP
// The smaller part is never thinner than the bar's 16 dp (`ExitMeter`), so it stays visible.
const MIN_PART_DEGREES = 16 * DEGREES_PER_DP

const lostColor: Record<Grade, 'info' | 'warning' | 'danger' | 'track'> = {
  liquid: 'info',
  thin: 'info',
  tight: 'warning',
  trapped: 'danger',
  no_exit: 'danger',
  unpriced: 'track',
}

/**
 * A piece of the band between two angles, 0° at the left end and 180° at the right end. The outline is drawn
 * `CORNER` inside the piece and stroked with a round join of the same colour, which rounds its four corners.
 * `grow` widens the piece on every side (the cover is a hair larger than what it hides).
 */
function bandPath(fromDegrees: number, toDegrees: number, grow = 0): string {
  const outer = RADIUS + THICKNESS / 2 + grow - CORNER
  const inner = RADIUS - THICKNESS / 2 - grow + CORNER
  const inset = (CORNER - grow) * DEGREES_PER_DP
  const from = fromDegrees + inset
  const to = Math.max(from, toDegrees - inset)
  const point = (radius: number, degrees: number) => {
    const radians = Math.PI - (degrees * Math.PI) / 180
    return `${(CENTER + radius * Math.cos(radians)).toFixed(2)} ${(CENTER - radius * Math.sin(radians)).toFixed(2)}`
  }
  return [
    `M ${point(outer, from)}`,
    `A ${outer} ${outer} 0 0 1 ${point(outer, to)}`,
    `L ${point(inner, to)}`,
    `A ${inner} ${inner} 0 0 0 ${point(inner, from)}`,
    'Z',
  ].join(' ')
}

const TRACK_PATH = bandPath(0, 180)
const COVER_PATH = bandPath(0, 180, 0.5)

// The arc is drawn once from the left, like the bar it replaces (DESIGN.md §7). Nothing is redrawn while it
// runs: a cover in the track's colour lies over the finished arc and turns away around the circle's centre, out
// under the base line where the box clips it. Only a transform changes, on the UI thread.
const uncover = {
  from: { transform: [{ rotate: '0deg' }] },
  to: { transform: [{ rotate: '180deg' }] },
}

export type ExitArcProps = {
  /** 0..100 from the backend; null or undefined when there is no exit value: only the empty track is drawn. */
  gapPct: number | null | undefined
  /** Colours the part left behind. */
  grade?: Grade
}

export function ExitArc({ gapPct, grade }: ExitArcProps) {
  const reduceMotion = useReducedMotion()
  const [track, kept, warning, danger] = useThemeColor(['surface-tertiary', 'accent', 'warning', 'danger'])
  // `info` is this app's own token (DESIGN.md §2), so HeroUI's hook does not know it.
  const infoVariable = useCSSVariable('--color-info')
  const colors = { info: typeof infoVariable === 'string' ? infoVariable : track, warning, danger, track }
  const isKnown = gapPct !== null && gapPct !== undefined && grade !== 'unpriced'
  // Angles only: the two parts share the half circle in the proportion of the gap. No money is computed here.
  const gap = isKnown ? Math.min(100, Math.max(0, gapPct)) : 0
  const hasLost = gap >= 1
  const hasKept = gap < 100
  const split =
    hasLost && hasKept ? Math.min(180 - MIN_PART_DEGREES, Math.max(MIN_PART_DEGREES, ((100 - gap) / 100) * 180)) : 0

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: EXIT_ARC_WIDTH, height: EXIT_ARC_HEIGHT, overflow: 'hidden' }}
    >
      {isKnown ? (
        <Svg height={EXIT_ARC_WIDTH} width={EXIT_ARC_WIDTH}>
          {hasKept ? <Band color={kept} d={bandPath(0, hasLost ? split - BREAK_DEGREES / 2 : 180)} /> : null}
          {hasLost ? (
            <Band
              color={colors[lostColor[grade ?? 'trapped']]}
              d={bandPath(hasKept ? split + BREAK_DEGREES / 2 : 0, 180)}
            />
          ) : null}
        </Svg>
      ) : null}
      {isKnown && reduceMotion ? null : (
        <Animated.View
          // A new view when the value arrives, so the cover starts turning then.
          key={isKnown ? 'uncover' : 'track'}
          style={[
            styles.cover,
            isKnown
              ? {
                  transform: [{ rotate: '180deg' }],
                  animationName: uncover,
                  animationDuration: '700ms',
                  animationTimingFunction: cubicBezier(0.22, 1, 0.36, 1),
                }
              : undefined,
          ]}
        >
          <Svg height={EXIT_ARC_WIDTH} width={EXIT_ARC_WIDTH}>
            <Band color={track} d={isKnown ? COVER_PATH : TRACK_PATH} />
          </Svg>
        </Animated.View>
      )}
    </View>
  )
}

function Band({ d, color }: { d: string; color: string }) {
  return <Path d={d} fill={color} stroke={color} strokeLinejoin="round" strokeWidth={CORNER * 2} />
}

const styles = StyleSheet.create({
  // A square around the whole circle, so it turns around the circle's centre.
  cover: { position: 'absolute', top: 0, left: 0, width: EXIT_ARC_WIDTH, height: EXIT_ARC_WIDTH },
})
