import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import type { HostInstance, StyleProp, ViewStyle } from 'react-native'
import { View } from 'react-native'

import type { CoachTargetId } from '../data-access/coach-store'
import { registerTarget } from '../data-access/coach-store'

type CoachTargetProps = {
  /** The tip that points here. Without one the wrapper is a plain view (a list's other rows). */
  id?: CoachTargetId
  /** Corner radius of what is wrapped, so the spotlight follows its shape. */
  radius?: number
  className?: string
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

/** Names a view a coach mark can point at. Layout is the wrapped content's own; this adds nothing visible. */
export function CoachTarget({ id, radius = 0, className, style, children }: CoachTargetProps) {
  const ref = useRef<HostInstance>(null)

  useEffect(() => {
    const view = ref.current
    if (!id || !view) return
    return registerTarget(id, { view, radius })
  }, [id, radius])

  return (
    // `collapsable={false}`: Android would otherwise flatten a view without style away, and there would be
    // nothing to measure.
    <View className={className} collapsable={false} ref={ref} style={style}>
      {children}
    </View>
  )
}
