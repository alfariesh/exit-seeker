import { useStore } from '@nanostores/react'
import { useIsFocused } from 'expo-router'
import { useEffect } from 'react'
import { useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { TourId } from './coach-store'
import { $seenTours, startTour, stopTour } from './coach-store'

// The screen's sections rise in (`enterUp`, up to ~720 ms) and the token screen mounts its lower half ~240 ms
// late (`useDeferredMount`): the targets are measured once they have come to rest.
const START_DELAY_MS = 900

/** Starts a screen's tour the first time it is in front with its data shown (`isReady`). */
export function useCoachTour(tour: TourId, isReady: boolean) {
  const isFocused = useIsFocused()
  const isSeen = useStore($seenTours).includes(tour)
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { top, bottom } = insets

  useEffect(() => {
    if (!isReady || !isFocused || isSeen) return
    const timer = setTimeout(() => {
      startTour(tour, { width, height, top, bottom }).catch(() => undefined)
    }, START_DELAY_MS)
    return () => clearTimeout(timer)
  }, [tour, isReady, isFocused, isSeen, width, height, top, bottom])

  useEffect(() => {
    if (!isFocused) stopTour(tour)
  }, [tour, isFocused])

  // A screen that closes while its tour shows takes the tour with it.
  useEffect(() => () => stopTour(tour), [tour])
}
