import { Easing, FadeIn, FadeInDown, SharedTransition, SharedTransitionType } from 'react-native-reanimated'

// Motion in one place (DESIGN.md §7). Everything here runs on the UI thread and animates only transform and
// opacity, so it stays smooth on a slow phone; Reanimated skips these when the system's Reduce Motion is on.

/**
 * How a shared element (token icon, grade chip) travels from a list row to the token screen and back. A timed
 * curve with a long tail, not a spring: a spring covers most of the distance in its first frames, and on a slow
 * phone those are the frames lost while the new screen draws for the first time.
 */
export const sharedMove = SharedTransition.duration(420).easing(Easing.bezier(0.2, 0, 0, 1))

/**
 * The move of an element whose two places differ in size: the token icon (40 dp in a row, 64 dp inside the token
 * screen's arc) and the row's symbol and amounts, which are set larger on the token screen (D-051). The default
 * move resizes the view, but a drawing or a line of text does not follow a resize, so it would jump to its new
 * size on landing. Here the view keeps its size and is scaled instead, between where each end is really drawn:
 * an end's own transform (the icon shrunk into the title bar) is read from its matrix.
 */
export const sharedScaleMove = SharedTransition.progressAnimation((values, progress) => {
  'worklet'
  const from = values.currentTransform.matrix
  const to = values.targetTransform.matrix
  const mix = (start: number, end: number) => start + (end - start) * progress
  const side = mix(values.currentWidth * from[0], values.targetWidth * to[0])
  const centerX = mix(
    values.currentOriginX + values.currentWidth / 2 + from[12],
    values.targetOriginX + values.targetWidth / 2 + to[12],
  )
  const centerY = mix(
    values.currentOriginY + values.currentHeight / 2 + from[13],
    values.targetOriginY + values.targetHeight / 2 + to[13],
  )
  const scale = side / values.currentWidth
  return {
    originX: centerX - values.currentWidth / 2,
    originY: centerY - values.currentHeight / 2,
    width: values.currentWidth,
    height: values.currentHeight,
    transform: [{ matrix: [scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }],
  }
})
  .defaultTransitionType(SharedTransitionType.PROGRESS_ANIMATION)
  .duration(420)
  .easing(Easing.bezier(0.2, 0, 0, 1))

export const tokenIconTag = (mint: string) => `token-icon-${mint}`
export const tokenGradeTag = (mint: string) => `token-grade-${mint}`
export const tokenSymbolTag = (mint: string) => `token-symbol-${mint}`
export const tokenExitTag = (mint: string) => `token-exit-${mint}`
export const tokenPaperTag = (mint: string) => `token-paper-${mint}`

const STAGGER_MS = 45
const MAX_STAGGERED = 8

/** Sections of a screen rise into place one after another. Later items share the last delay. */
export function enterUp(index = 0) {
  return FadeInDown.duration(360)
    .delay(Math.min(index, MAX_STAGGERED) * STAGGER_MS)
    .easing(Easing.out(Easing.cubic))
    .withInitialValues({ opacity: 0, transform: [{ translateY: 14 }] })
}

export function enterFade(delayMs = 0) {
  return FadeIn.duration(260).delay(delayMs)
}
