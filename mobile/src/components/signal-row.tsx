import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { firstLineOffset } from './first-line'
import { Icon } from './icon/icon'
import type { IconName } from './icon/icon'
import { tabularNums } from './number-style'

export type SignalTone = 'neutral' | 'good' | 'caution' | 'danger'

/** A sentence in parts; `strong` parts are the numbers the reader should see first. */
export type SignalSegment = { text: string; strong?: boolean }

export type SignalRowProps = {
  icon: IconName
  segments: SignalSegment[]
  tone?: SignalTone
  /** Optional value on the right, already formatted (e.g. `<Percent kind="change" … />`). */
  value?: ReactNode
}

/**
 * One line of the token's "Why" list (DESIGN.md §6.4). The tone colours only the icon. The icon and the value stay
 * on the sentence's first line when it wraps (D-049).
 */
export function SignalRow({ icon, segments, tone = 'neutral', value }: SignalRowProps) {
  const [muted, success, warning, danger] = useThemeColor(['muted', 'success', 'warning', 'danger'])
  const toneColor: Record<SignalTone, string> = { neutral: muted, good: success, caution: warning, danger }
  const sentence = segments.map((segment) => segment.text).join('')

  return (
    <View accessible accessibilityLabel={sentence} className="min-h-12 flex-row items-start gap-3 px-4 py-3.5">
      <View style={firstLineOffset(20, 'bodySm')}>
        <Icon color={toneColor[tone]} name={icon} size={20} />
      </View>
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
