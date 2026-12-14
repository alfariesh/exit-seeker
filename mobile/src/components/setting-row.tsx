import { Chip } from 'heroui-native/chip'
import type { ChipColor } from 'heroui-native/chip'
import { useThemeColor } from 'heroui-native/hooks'
import { ListGroup } from 'heroui-native/list-group'
import { Switch } from 'heroui-native/switch'
import { Typography } from 'heroui-native/text'
import { Icon } from './icon/icon'
import type { IconName } from './icon/icon'
import { CHIP_SM_HEIGHT, firstLineOffset, firstLineTextOffset } from './first-line'
import { tightLineBox } from './number-style'

export type SettingRowTrailing =
  | { kind: 'chevron' }
  | { kind: 'switch'; isSelected: boolean; onSelectedChange: (isSelected: boolean) => void }
  | { kind: 'value'; text: string }
  /** A short status word in a chip, e.g. a delivery check's "OK". */
  | { kind: 'chip'; text: string; tone: SettingRowTone }
  | { kind: 'none' }

export type SettingRowTone = 'default' | 'success' | 'warning' | 'danger'

const chipColor: Record<SettingRowTone, ChipColor> = {
  default: 'default',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
}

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

/**
 * A Settings row. A switch row toggles when any part of the row is pressed. The icon, chevron, value and chip sit
 * level with the title's first line, so a row with a long description keeps them at its top (D-049); a switch
 * stays centred on the row.
 */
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
      <ListGroup.ItemPrefix className="self-start" style={firstLineOffset(22)}>
        <Icon color={iconColor[tone]} name={icon} size={22} />
      </ListGroup.ItemPrefix>
      <ListGroup.ItemContent>
        <ListGroup.ItemTitle>{title}</ListGroup.ItemTitle>
        {description ? <ListGroup.ItemDescription>{description}</ListGroup.ItemDescription> : null}
      </ListGroup.ItemContent>
      {trailing.kind === 'chevron' ? (
        <ListGroup.ItemSuffix className="self-start" style={firstLineOffset(16)}>
          <Icon color={muted} name="chevronRight" size={16} />
        </ListGroup.ItemSuffix>
      ) : null}
      {trailing.kind === 'value' ? (
        <ListGroup.ItemSuffix className="self-start" style={firstLineTextOffset('bodySm')}>
          <Typography color="muted" type="body-sm">
            {trailing.text}
          </Typography>
        </ListGroup.ItemSuffix>
      ) : null}
      {trailing.kind === 'chip' ? (
        <ListGroup.ItemSuffix className="self-start" style={firstLineOffset(CHIP_SM_HEIGHT)}>
          {/* Pill-shaped like the grade chip (D-026). */}
          <Chip className="rounded-full" color={chipColor[trailing.tone]} size="sm" variant="soft">
            <Chip.Label style={tightLineBox.xs}>{trailing.text}</Chip.Label>
          </Chip>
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
