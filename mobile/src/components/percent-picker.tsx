import { Tabs } from 'heroui-native/tabs'

import { percentPickerCopy } from '@/lib/copy'

export const SELL_PERCENTS = [25, 50, 100] as const
export type SellPercent = (typeof SELL_PERCENTS)[number]

export type PercentPickerProps = {
  value: SellPercent
  onChange: (value: SellPercent) => void
  isDisabled?: boolean
}

function toSellPercent(value: string): SellPercent | undefined {
  return SELL_PERCENTS.find((percent) => String(percent) === value)
}

/** How much of the position to sell: 25, 50 or 100 % (DESIGN.md §6.5). */
export function PercentPicker({ value, onChange, isDisabled }: PercentPickerProps) {
  return (
    <Tabs
      onValueChange={(next) => {
        const percent = toSellPercent(next)
        if (percent !== undefined) onChange(percent)
      }}
      value={String(value)}
    >
      <Tabs.List accessibilityLabel={percentPickerCopy.label} className="w-full">
        <Tabs.Indicator />
        {SELL_PERCENTS.map((percent) => (
          <Tabs.Trigger
            accessibilityLabel={percentPickerCopy.a11yOption(percent)}
            className="min-h-12 flex-1"
            isDisabled={isDisabled}
            key={percent}
            value={String(percent)}
          >
            <Tabs.Label>{percentPickerCopy.option(percent)}</Tabs.Label>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
    </Tabs>
  )
}
