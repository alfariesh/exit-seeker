import { ListGroup } from 'heroui-native/list-group'
import { Typography } from 'heroui-native/text'
import type { PropsWithChildren } from 'react'
import { View } from 'react-native'

import { SectionLabel } from '@/components/screen-header'

/** A titled group of setting rows, with an optional note under it. */
export function SettingsUiSection({ title, note, children }: PropsWithChildren<{ title: string; note?: string }>) {
  return (
    <View className="gap-1">
      <SectionLabel title={title} />
      <ListGroup>{children}</ListGroup>
      {note ? (
        <Typography className="px-1" color="muted" type="body-xs">
          {note}
        </Typography>
      ) : null}
    </View>
  )
}
