import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Spinner } from 'heroui-native/spinner'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import { isReadOnly } from '@/lib/view-mode'
import type { ViewMode } from '@/lib/view-mode'
import { alarmsCopy } from '../alarms-copy'
import type { NotificationPermission } from '../data-access/alarm-notifications'
import { requestNotificationPermission, useNotificationPermission } from '../data-access/alarm-notifications'
import { useTestAlarm } from '../data-access/use-test-alarm'

function statusLine(permission: NotificationPermission, readOnly: boolean): string {
  if (permission === 'unknown') return alarmsCopy.deliveryChecking
  if (permission === 'granted') return readOnly ? alarmsCopy.deliveryReadyReadOnly : alarmsCopy.deliveryReady
  if (permission === 'blocked') return alarmsCopy.deliveryBlocked
  return alarmsCopy.deliveryOff
}

/**
 * Whether an alarm can reach this phone, and the test alarms (ARCHITECTURE.md §7). This baseline reads the
 * notification permission only; the full delivery health check (battery, full screen, Do Not Disturb) is Phase 4.5.
 * The owner's test goes through the server; a read-only wallet can only ring this phone.
 */
export function AlarmsUiDeliveryCard({ mode }: { mode: ViewMode }) {
  const [success, warning] = useThemeColor(['success', 'warning'])
  const permission = useNotificationPermission()
  const { remote, local } = useTestAlarm(mode)
  const readOnly = isReadOnly(mode)
  const granted = permission === 'granted'
  const busy = remote.isPending || local.isPending

  return (
    <View className="gap-4 rounded-3xl bg-surface p-4">
      <View className="flex-row items-center gap-3">
        <Icon color={granted ? success : warning} name={granted ? 'checkCircle' : 'warning'} size={22} />
        <View className="flex-1 gap-0.5">
          <Typography weight="semibold">{alarmsCopy.testTitle}</Typography>
          <Typography accessibilityLiveRegion="polite" color="muted" type="body-sm">
            {statusLine(permission, readOnly)}
          </Typography>
        </View>
      </View>
      {granted || permission === 'unknown' ? null : (
        <Button onPress={() => void requestNotificationPermission()} variant="primary">
          {permission === 'blocked' ? alarmsCopy.openSettings : alarmsCopy.turnOn}
        </Button>
      )}
      {readOnly ? (
        <Button isDisabled={busy} onPress={() => local.mutate()} variant="secondary">
          {local.isPending ? <Spinner size="sm" /> : alarmsCopy.testButton}
        </Button>
      ) : (
        <View className="gap-2">
          <Button isDisabled={busy} onPress={() => remote.mutate()} variant="secondary">
            {remote.isPending ? <Spinner size="sm" /> : alarmsCopy.testButton}
          </Button>
          <Button isDisabled={busy} onPress={() => local.mutate()} size="sm" variant="ghost">
            {alarmsCopy.testLocalButton}
          </Button>
        </View>
      )}
      <Typography color="muted" type="body-xs">
        {readOnly ? alarmsCopy.testNoteLocal : alarmsCopy.testNote} {alarmsCopy.testNoteMore}
      </Typography>
    </View>
  )
}
