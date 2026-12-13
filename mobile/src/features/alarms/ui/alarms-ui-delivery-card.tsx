import { router } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import { alarmsCopy } from '../alarms-copy'

// Stand-in for the delivery health check (notification permission, battery optimisation, full-screen
// permission), which is measured on the phone from Phase 4.4. The card says it is an example.
const EXAMPLE_THINGS_TO_FIX: number = 2
const TEST_EVENT_ID = 'event-moodeng-1'

/** Whether an alarm can reach this phone, and a button that shows what one looks like. */
export function AlarmsUiDeliveryCard() {
  const [success, warning] = useThemeColor(['success', 'warning'])
  const isHealthy = EXAMPLE_THINGS_TO_FIX === 0

  return (
    <View className="gap-4 rounded-3xl bg-surface p-4">
      <View className="flex-row items-center gap-3">
        <Icon color={isHealthy ? success : warning} name={isHealthy ? 'checkCircle' : 'warning'} size={22} />
        <View className="flex-1 gap-0.5">
          <Typography weight="semibold">{alarmsCopy.testTitle}</Typography>
          <Typography color="muted" type="body-sm">
            {isHealthy ? alarmsCopy.testHealthy : alarmsCopy.testFix(EXAMPLE_THINGS_TO_FIX)}
          </Typography>
        </View>
      </View>
      <Button
        onPress={() => router.push({ pathname: '/alarm/[eventId]', params: { eventId: TEST_EVENT_ID } })}
        variant="secondary"
      >
        {alarmsCopy.testButton}
      </Button>
      <Typography color="muted" type="body-xs">
        {alarmsCopy.testNote}
      </Typography>
    </View>
  )
}
