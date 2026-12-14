import { useThemeColor } from 'heroui-native/hooks'
import { ListGroup } from 'heroui-native/list-group'
import { Switch } from 'heroui-native/switch'
import { Typography } from 'heroui-native/text'
import { Icon } from './icon/icon'
import type { IconName } from './icon/icon'

export type SettingRowTrailing =
  | { kind: 'chevron' }
  | { kind: 'switch'; isSelected: boolean; onSelectedChange: (isSelected: boolean) => void }
  | { kind: 'value'; text: string }
  | { kind: 'none' }

export type SettingRowTone = 'default' | 'success' | 'warning' | 'danger'

export type SettingRowProps = {
  icon: IconName
  title: string
  description?: string
  /** Colours the icon; delivery-health rows use it to show what needs a fix. */
  tone?: SettingRowTone
  trailing?: SettingRowTrailing
  onPress?: () => void
  isDisabled?: boolean
}

/** A Settings row. A switch row toggles when any part of the row is pressed. */
export function SettingRow({
  icon,
  title,
  description,
  tone = 'default',
  trailing = { kind: 'chevron' },
  onPress,
  isDisabled,
}: SettingRowProps) {
  const [muted, success, warning, danger] = useThemeColor(['muted', 'success', 'warning', 'danger'])
  const iconColor: Record<SettingRowTone, string> = { default: muted, success, warning, danger }
  const isSwitch = trailing.kind === 'switch'
  const press = isSwitch ? () => trailing.onSelectedChange(!trailing.isSelected) : onPress

  return (
    <ListGroup.Item
      accessibilityRole={isSwitch ? 'switch' : press ? 'button' : undefined}
      accessibilityState={isSwitch ? { checked: trailing.isSelected, disabled: isDisabled } : { disabled: isDisabled }}
      className="min-h-14"
      disabled={isDisabled || !press}
      onPress={press}
    >
      <ListGroup.ItemPrefix>
        <Icon color={iconColor[tone]} name={icon} size={22} />
      </ListGroup.ItemPrefix>
      <ListGroup.ItemContent>
        <ListGroup.ItemTitle>{title}</ListGroup.ItemTitle>
        {description ? <ListGroup.ItemDescription>{description}</ListGroup.ItemDescription> : null}
      </ListGroup.ItemContent>
      {trailing.kind === 'chevron' ? (
        <ListGroup.ItemSuffix>
          <Icon color={muted} name="chevronRight" size={16} />
        </ListGroup.ItemSuffix>
      ) : null}
      {trailing.kind === 'value' ? (
        <ListGroup.ItemSuffix>
          <Typography color="muted" type="body-sm">
            {trailing.text}
          </Typography>
        </ListGroup.ItemSuffix>
      ) : null}
      {trailing.kind === 'switch' ? (
        <ListGroup.ItemSuffix importantForAccessibility="no-hide-descendants">
          <Switch
            isDisabled={isDisabled}
            isSelected={trailing.isSelected}
            onSelectedChange={trailing.onSelectedChange}
          />
        </ListGroup.ItemSuffix>
      ) : null}
    </ListGroup.Item>
  )
}
