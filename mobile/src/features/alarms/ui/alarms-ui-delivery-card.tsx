import { router } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Spinner } from 'heroui-native/spinner'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { firstLineOffset } from '@/components/first-line'
import { Icon } from '@/components/icon/icon'
import { isReadOnly } from '@/lib/view-mode'
import type { ViewMode } from '@/lib/view-mode'
import { alarmsCopy } from '../alarms-copy'
import type { NotificationPermission } from '../data-access/alarm-notifications'
import { requestNotificationPermission, useNotificationPermission } from '../data-access/alarm-notifications'
import { useDeliveryHealth } from '../data-access/use-delivery-health'
import { useTestAlarm } from '../data-access/use-test-alarm'

function statusLine(permission: NotificationPermission, readOnly: boolean, toFix: number): string {
  if (permission === 'unknown') return alarmsCopy.deliveryChecking
  if (permission === 'granted' && toFix > 0) return alarmsCopy.deliveryToFix(toFix)
  if (permission === 'granted') return readOnly ? alarmsCopy.deliveryReadyReadOnly : alarmsCopy.deliveryReady
  if (permission === 'blocked') return alarmsCopy.deliveryBlocked
  return alarmsCopy.deliveryOff
}

/**
 * Whether an alarm can reach this phone, and the test alarms (ARCHITECTURE.md §7): the notification permission and
 * a summary of the delivery health check, whose rows live in Settings. The owner's test goes through the server; a
 * read-only wallet can only ring this phone.
 */
export function AlarmsUiDeliveryCard({ mode }: { mode: ViewMode }) {
  const [success, warning] = useThemeColor(['success', 'warning'])
  const permission = useNotificationPermission()
  const { toFix } = useDeliveryHealth()
  const { remote, local } = useTestAlarm(mode)
  const readOnly = isReadOnly(mode)
  const granted = permission === 'granted'
  const ready = granted && toFix === 0
  const busy = remote.isPending || local.isPending

  return (
    <View className="gap-4 rounded-3xl bg-surface p-4">
      <View className="flex-row items-start gap-3">
        <View style={firstLineOffset(22)}>
          <Icon color={ready ? success : warning} name={ready ? 'checkCircle' : 'warning'} size={22} />
        </View>
        <View className="flex-1 gap-0.5">
          <Typography weight="semibold">{alarmsCopy.testTitle}</Typography>
          <Typography accessibilityLiveRegion="polite" color="muted" type="body-sm">
            {statusLine(permission, readOnly, toFix)}
          </Typography>
        </View>
      </View>
      {granted || permission === 'unknown' ? null : (
        <Button onPress={() => void requestNotificationPermission()} variant="primary">
          {permission === 'blocked' ? alarmsCopy.openSettings : alarmsCopy.turnOn}
        </Button>
      )}
      {granted && toFix > 0 ? (
        <Button onPress={() => router.navigate('/settings')} variant="primary">
          {alarmsCopy.deliveryFixInSettings}
        </Button>
      ) : null}
      {readOnly ? (
        <Button
          accessibilityLabel={alarmsCopy.testButton}
          isDisabled={busy}
          onPress={() => local.mutate()}
          variant="secondary"
        >
          {local.isPending ? <Spinner size="sm" /> : alarmsCopy.testButton}
        </Button>
      ) : (
        <View className="gap-2">
          <Button
            accessibilityLabel={alarmsCopy.testButton}
            isDisabled={busy}
            onPress={() => remote.mutate()}
            variant="secondary"
          >
            {remote.isPending ? <Spinner size="sm" /> : alarmsCopy.testButton}
          </Button>
          <Button isDisabled={busy} onPress={() => local.mutate()} size="sm" variant="ghost">
            {alarmsCopy.testLocalButton}
          </Button>
        </View>
      )}
      <Typography color="muted" type="body-xs">
        {readOnly ? alarmsCopy.testNoteLocal : alarmsCopy.testNote}
      </Typography>
    </View>
  )
}
