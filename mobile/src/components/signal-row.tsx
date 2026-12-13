import Ionicons from '@expo/vector-icons/Ionicons'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ComponentProps, ReactNode } from 'react'
import { View } from 'react-native'

import { tabularNums } from './number-style'

export type SignalTone = 'neutral' | 'good' | 'caution' | 'danger'

/** A sentence in parts; `strong` parts are the numbers the reader should see first. */
export type SignalSegment = { text: string; strong?: boolean }

export type SignalRowProps = {
  icon: ComponentProps<typeof Ionicons>['name']
  segments: SignalSegment[]
  tone?: SignalTone
  /** Optional value on the right, already formatted (e.g. `<Percent kind="change" … />`). */
  value?: ReactNode
}

/** One line of the token's "Why" list (DESIGN.md §6.4). The tone colours only the icon. */
export function SignalRow({ icon, segments, tone = 'neutral', value }: SignalRowProps) {
  const [muted, success, warning, danger] = useThemeColor(['muted', 'success', 'warning', 'danger'])
  const toneColor: Record<SignalTone, string> = { neutral: muted, good: success, caution: warning, danger }
  const sentence = segments.map((segment) => segment.text).join('')

  return (
    <View accessible accessibilityLabel={sentence} className="min-h-12 flex-row items-center gap-3 py-2">
      <Ionicons
        accessibilityElementsHidden
        importantForAccessibility="no"
        color={toneColor[tone]}
        name={icon}
        size={20}
      />
      <Typography className="flex-1" type="body-sm">
        {segments.map((segment, index) =>
          segment.strong ? (
            <Typography key={index} style={tabularNums} type="body-sm" weight="semibold">
              {segment.text}
            </Typography>
          ) : (
            segment.text
          ),
        )}
      </Typography>
      {value ? <View>{value}</View> : null}
    </View>
  )
}
