import { Easing, FadeIn, FadeInDown, SharedTransition } from 'react-native-reanimated'

// Motion in one place (DESIGN.md §7). Everything here runs on the UI thread and animates only transform and
// opacity, so it stays smooth on a slow phone; Reanimated skips these when the system's Reduce Motion is on.

/**
 * How a shared element (token icon, grade chip) travels from a list row to the token screen and back. A timed
 * curve with a long tail, not a spring: a spring covers most of the distance in its first frames, and on a slow
 * phone those are the frames lost while the new screen draws for the first time.
 */
export const sharedMove = SharedTransition.duration(420).easing(Easing.bezier(0.2, 0, 0, 1))

export const tokenIconTag = (mint: string) => `token-icon-${mint}`
export const tokenGradeTag = (mint: string) => `token-grade-${mint}`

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
