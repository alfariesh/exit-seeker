import { Separator } from 'heroui-native/separator'
import { Tabs } from 'heroui-native/tabs'
import { Typography } from 'heroui-native/text'
import { Fragment, useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { ScreenTitle } from '@/components/screen-header'
import { useTabBarSpace } from '@/features/shell'
import { enterFade, enterUp } from '@/lib/motion'
import { isReadOnly, setViewMode, useViewMode } from '@/lib/view-mode'
import { alarmsCopy } from './alarms-copy'
import { useAlarms } from './data-access/use-alarms'
import { AlarmsUiDeliveryCard } from './ui/alarms-ui-delivery-card'
import { AlarmsUiEventRow } from './ui/alarms-ui-event-row'
import { AlarmsUiRuleRow } from './ui/alarms-ui-rule-row'

type Section = 'armed' | 'history'

export function AlarmsFeatureScreen() {
  const insets = useSafeAreaInsets()
  const tabBarSpace = useTabBarSpace()
  const mode = useViewMode()
  const { rules, events, slots } = useAlarms()
  const [section, setSection] = useState<Section>('armed')
  const readOnly = isReadOnly(mode)

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-5 px-4"
      contentContainerStyle={{ paddingBottom: tabBarSpace + 16, paddingTop: insets.top + 8 }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenTitle title={alarmsCopy.title} />
      <Animated.View entering={enterUp(0)}>
        <AlarmsUiDeliveryCard />
      </Animated.View>
      {readOnly ? (
        <Animated.View entering={enterUp(1)}>
          <EmptyState
            action={{ label: alarmsCopy.readOnlyAction, onPress: () => setViewMode(null) }}
            description={alarmsCopy.readOnlyDescription}
            icon="bell"
            title={alarmsCopy.readOnlyTitle}
          />
        </Animated.View>
      ) : (
        <Animated.View className="gap-4" entering={enterUp(1)}>
          <Tabs onValueChange={(next) => setSection(next === 'history' ? 'history' : 'armed')} value={section}>
            <Tabs.List className="w-full">
              <Tabs.Indicator />
              <Tabs.Trigger className="min-h-12 flex-1" value="armed">
                <Tabs.Label>{alarmsCopy.tabArmed}</Tabs.Label>
              </Tabs.Trigger>
              <Tabs.Trigger className="min-h-12 flex-1" value="history">
                <Tabs.Label>{alarmsCopy.tabHistory}</Tabs.Label>
              </Tabs.Trigger>
            </Tabs.List>
          </Tabs>
          {section === 'armed' ? (
            <Animated.View className="gap-3" entering={enterFade()} key="armed">
              {rules.length === 0 ? (
                <EmptyState
                  description={alarmsCopy.emptyArmedDescription}
                  icon="bell"
                  title={alarmsCopy.emptyArmedTitle}
                />
              ) : (
                <View className="overflow-hidden rounded-3xl bg-surface">
                  {rules.map((rule, index) => (
                    <Fragment key={rule.id}>
                      {index > 0 ? <Separator variant="thin" /> : null}
                      <AlarmsUiRuleRow rule={rule} />
                    </Fragment>
                  ))}
                </View>
              )}
              <View className="gap-0.5 px-1">
                <Typography type="body-sm" weight="medium">
                  {alarmsCopy.slots(slots.used, slots.limit)}
                </Typography>
                <Typography color="muted" type="body-xs">
                  {alarmsCopy.slotsSeeker}
                </Typography>
              </View>
            </Animated.View>
          ) : (
            <Animated.View entering={enterFade()} key="history">
              {events.length === 0 ? (
                <EmptyState
                  description={alarmsCopy.emptyHistoryDescription}
                  icon="clock"
                  title={alarmsCopy.emptyHistoryTitle}
                />
              ) : (
                <View className="overflow-hidden rounded-3xl bg-surface">
                  {events.map((event, index) => (
                    <Fragment key={event.id}>
                      {index > 0 ? <Separator variant="thin" /> : null}
                      <AlarmsUiEventRow event={event} />
                    </Fragment>
                  ))}
                </View>
              )}
            </Animated.View>
          )}
        </Animated.View>
      )}
      {/* Alarm rules and events are computed from pool data that comes from CoinGecko. */}
      <Animated.View className="pt-6" entering={enterFade(300)}>
        <CoinGeckoAttribution />
      </Animated.View>
    </ScrollView>
  )
}
