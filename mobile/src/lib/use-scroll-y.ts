import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'

/**
 * How far a list has scrolled, kept on the UI thread so a header can follow it without a render. Give `onScroll`
 * to an `Animated.ScrollView` or `Animated.FlatList` and `scrollY` to the header.
 */
export function useScrollY() {
  const scrollY = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y
  })
  return { scrollY, onScroll }
}
