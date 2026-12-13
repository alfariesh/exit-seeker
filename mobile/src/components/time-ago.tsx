import type { TypographyRootProps } from 'heroui-native/text'
import { Typography } from 'heroui-native/text'

import { formatTimeAgo, UNKNOWN } from '@/lib/format'
import { useNow } from '@/lib/use-now'

export type TimeAgoProps = Omit<TypographyRootProps, 'children'> & {
  value: string | number | null | undefined
  /** Wraps the relative time in a sentence, e.g. `(time) => \`Updated ${time}\``. */
  template?: (time: string) => string
}

/** "2 min ago" that stays true while the screen is open (refreshes every 30 s). */
export function TimeAgo({ value, template, ...props }: TimeAgoProps) {
  const now = useNow()
  const time = formatTimeAgo(value, now)
  return <Typography {...props}>{template && time !== UNKNOWN ? template(time) : time}</Typography>
}
