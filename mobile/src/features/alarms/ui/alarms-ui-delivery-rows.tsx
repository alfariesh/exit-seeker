import { Fragment } from 'react'

import { ListDivider } from '@/components/list-divider'
import type { IconName } from '@/components/icon/icon'
import { SettingRow } from '@/components/setting-row'
import type { SettingRowTone } from '@/components/setting-row'
import { alarmsCopy, deliveryRowText } from '../alarms-copy'
import { fixDeliveryRow, useDeliveryHealth } from '../data-access/use-delivery-health'
import type { DeliveryRow, DeliveryRowKey } from '../util/delivery-health'

const icons: Record<DeliveryRowKey, IconName> = {
  notifications: 'bell',
  channel: 'volume',
  fullScreen: 'lock',
  dnd: 'shield',
  battery: 'battery',
  autostart: 'phone',
}

const tones: Record<DeliveryRow['status'], SettingRowTone> = { ok: 'success', fix: 'warning', check: 'default' }
const labels: Record<DeliveryRow['status'], string> = {
  ok: alarmsCopy.healthOk,
  fix: alarmsCopy.healthFix,
  check: alarmsCopy.healthCheck,
}

/** Settings → Alarm delivery (DESIGN.md §6.8): one row per setting, read from the phone, with its fix. */
export function AlarmsUiDeliveryRows() {
  const { rows } = useDeliveryHealth()
  if (!rows) {
    return <SettingRow icon="warning" title={alarmsCopy.healthUnavailable} trailing={{ kind: 'none' }} />
  }
  return (
    <>
      {rows.map((row, index) => {
        const text = deliveryRowText(row)
        return (
          <Fragment key={row.key}>
            {index > 0 ? <ListDivider inset="icon" /> : null}
            <SettingRow
              description={text.description}
              icon={icons[row.key]}
              onPress={row.fix ? () => void fixDeliveryRow(row) : undefined}
              title={text.title}
              tone={tones[row.status]}
              trailing={{ kind: 'chip', text: labels[row.status], tone: tones[row.status] }}
            />
          </Fragment>
        )
      })}
    </>
  )
}
