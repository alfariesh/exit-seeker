import type { BottomSheetRef } from 'heroui-native/bottom-sheet'
import { BottomSheet } from 'heroui-native/bottom-sheet'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { PressableFeedback } from 'heroui-native/pressable-feedback'
import { Typography } from 'heroui-native/text'
import type { RefObject } from 'react'
import { View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import type { InfoTopic } from '../token-copy'
import { infoCopy, tokenCopy } from '../token-copy'

/** The ⓘ next to a term; a 48 dp target around an 18 dp icon. */
export function TokenUiInfoButton({ topic, onPress }: { topic: InfoTopic; onPress: (topic: InfoTopic) => void }) {
  const [muted] = useThemeColor(['muted'])
  return (
    <PressableFeedback
      accessibilityLabel={tokenCopy.a11yInfo(infoCopy[topic].title)}
      accessibilityRole="button"
      className="-m-3 size-12 items-center justify-center rounded-full"
      hitSlop={4}
      onPress={() => onPress(topic)}
    >
      <Icon color={muted} name="info" size={18} />
    </PressableFeedback>
  )
}

/** One bottom sheet for every term on the token screen; the screen sets the topic, then presents it. */
export function TokenUiInfoSheet({
  sheetRef,
  topic,
}: {
  sheetRef: RefObject<BottomSheetRef | null>
  topic: InfoTopic
}) {
  const copy = infoCopy[topic]
  return (
    <BottomSheet ref={sheetRef}>
      <BottomSheet.Content>
        <BottomSheet.Header className="mb-4 gap-2">
          <BottomSheet.Title>{copy.title}</BottomSheet.Title>
        </BottomSheet.Header>
        <View className="gap-3">
          {copy.body.map((paragraph) => (
            <Typography color="muted" key={paragraph} type="body-sm">
              {paragraph}
            </Typography>
          ))}
        </View>
        <BottomSheet.Footer className="mt-5">
          <Button onPress={() => sheetRef.current?.dismiss()} variant="secondary">
            {tokenCopy.close}
          </Button>
        </BottomSheet.Footer>
      </BottomSheet.Content>
    </BottomSheet>
  )
}
