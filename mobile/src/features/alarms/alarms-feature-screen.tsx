import { router } from 'expo-router'
import { useThemeColor } from 'heroui-native/hooks'
import { Tabs } from 'heroui-native/tabs'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { Fragment, useState } from 'react'
import { RefreshControl, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { HoldingRowSkeleton } from '@/components/holding-row'
import { ListDivider } from '@/components/list-divider'
import { OfflineBanner } from '@/components/offline-banner'
import { ScreenTitle, TabScreen } from '@/components/screen-header'
import { useStatusBarSpace, useTabBarSpace } from '@/features/shell'
import type { AlarmEvent, AlarmRulesResponse } from '@/lib/api/contract'
import type { DataView } from '@/lib/data-view'
import { enterFade, enterUp } from '@/lib/motion'
import { useIsOnline } from '@/lib/query-network'
import { useScrollY } from '@/lib/use-scroll-y'
import { leaveReadOnlyWallet } from '@/lib/leave-wallet'
import { isReadOnly, useViewMode } from '@/lib/view-mode'
import { SEEKER_SLOT_LIMIT } from '@/lib/slots'
import { alarmsCopy } from './alarms-copy'
import {
  alarmRuleErrorMessage,
  useAlarmHistoryView,
  useAlarmRuleActions,
  useAlarmRulesView,
} from './data-access/use-alarms'
import { AlarmsUiDeliveryCard } from './ui/alarms-ui-delivery-card'
import { AlarmsUiEventRow } from './ui/alarms-ui-event-row'
import { AlarmsUiRuleRow } from './ui/alarms-ui-rule-row'

type Section = 'armed' | 'history'

const SKELETON_ROWS = [0, 1, 2]

export function AlarmsFeatureScreen() {
  const insets = useSafeAreaInsets()
  const tabBarSpace = useTabBarSpace()
  const statusBarSpace = useStatusBarSpace()
  const { scrollY, onScroll } = useScrollY()
  const mode = useViewMode()
  const rulesView = useAlarmRulesView()
  const historyView = useAlarmHistoryView()
  const [section, setSection] = useState<Section>('armed')
  const [isPulling, setIsPulling] = useState(false)
  const [accentColor, surfaceColor] = useThemeColor(['accent', 'surface'])
  const readOnly = isReadOnly(mode)

  async function pullToRefresh() {
    setIsPulling(true)
    try {
      await Promise.all([
        rulesView?.status === 'ready' ? rulesView.refresh?.() : undefined,
        historyView?.status === 'ready' ? historyView.refresh?.() : undefined,
      ])
    } finally {
      setIsPulling(false)
    }
  }

  return (
    <TabScreen scrollY={scrollY} title={alarmsCopy.title}>
      <Animated.ScrollView
        contentContainerClassName="gap-6 px-4"
        contentContainerStyle={{ paddingBottom: tabBarSpace + 16, paddingTop: statusBarSpace }}
        onScroll={onScroll}
        refreshControl={
          readOnly ? undefined : (
            <RefreshControl
              colors={[accentColor]}
              onRefresh={pullToRefresh}
              progressBackgroundColor={surfaceColor}
              progressViewOffset={insets.top}
              refreshing={isPulling}
            />
          )
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenTitle title={alarmsCopy.title} />
        {readOnly || !rulesView || !historyView ? (
          <Animated.View entering={enterUp(0)}>
            <EmptyState
              action={{ label: alarmsCopy.readOnlyAction, onPress: leaveReadOnlyWallet }}
              description={alarmsCopy.readOnlyDescription}
              icon="bell"
              title={alarmsCopy.readOnlyTitle}
            />
          </Animated.View>
        ) : (
          <Animated.View className="gap-4" entering={enterUp(0)}>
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
                <ArmedList view={rulesView} />
              </Animated.View>
            ) : (
              <Animated.View className="gap-3" entering={enterFade()} key="history">
                <HistoryList view={historyView} />
              </Animated.View>
            )}
          </Animated.View>
        )}
        {/* Below the rules and history: what is armed and what fired matter more than the delivery check. */}
        {mode ? (
          <Animated.View entering={enterUp(1)}>
            <AlarmsUiDeliveryCard mode={mode} />
          </Animated.View>
        ) : null}
        {/* Alarm rules and events are computed from pool data that comes from CoinGecko. */}
        <Animated.View className="pt-6" entering={enterFade(300)}>
          <CoinGeckoAttribution />
        </Animated.View>
      </Animated.ScrollView>
    </TabScreen>
  )
}

function RowsSkeleton() {
  return (
    <View className="overflow-hidden rounded-3xl bg-surface">
      {SKELETON_ROWS.map((row) => (
        <HoldingRowSkeleton key={row} />
      ))}
    </View>
  )
}

function ArmedList({ view }: { view: DataView<AlarmRulesResponse> }) {
  const { toast } = useToast()
  const isOnline = useIsOnline()
  const { update } = useAlarmRuleActions()

  if (view.status === 'loading') return <RowsSkeleton />
  if (view.status === 'error') return <ErrorState message={view.message} onRetry={view.retry} />
  const { rules, slotLimit, slotsUsed } = view.data

  return (
    <>
      {view.isOffline ? <OfflineBanner updatedAt={view.updatedAt} /> : null}
      {rules.length === 0 ? (
        <EmptyState
          action={{ label: alarmsCopy.emptyArmedAction, onPress: () => router.navigate('/') }}
          description={alarmsCopy.emptyArmedDescription}
          icon="bell"
          title={alarmsCopy.emptyArmedTitle}
        />
      ) : (
        <View className="overflow-hidden rounded-3xl bg-surface">
          {rules.map((rule, index) => {
            const isChanging = update.isPending && update.variables.id === rule.id
            return (
              <Fragment key={rule.id}>
                {index > 0 ? <ListDivider inset="token" /> : null}
                <AlarmsUiRuleRow
                  isDisabled={isChanging || !isOnline}
                  isEnabled={isChanging ? (update.variables.change.enabled ?? rule.enabled) : rule.enabled}
                  onToggle={(enabled) =>
                    update.mutate(
                      { id: rule.id, change: { enabled } },
                      {
                        onError: (error) =>
                          toast.show({
                            label: alarmsCopy.ruleSwitchFailed,
                            description: alarmRuleErrorMessage(error),
                            variant: 'danger',
                          }),
                      },
                    )
                  }
                  rule={rule}
                />
              </Fragment>
            )
          })}
        </View>
      )}
      <View className="gap-0.5 px-1">
        <Typography type="body-sm" weight="medium">
          {alarmsCopy.slots(slotsUsed, slotLimit)}
        </Typography>
        <Typography color="muted" type="body-xs">
          {alarmsCopy.slotsExplain}{' '}
          {/* The upgrade line is for every wallet below the Seeker limit (PRODUCT.md §6.5, §6.9). */}
          {slotLimit < SEEKER_SLOT_LIMIT ? alarmsCopy.slotsSeeker : alarmsCopy.slotsSeekerVerified}
        </Typography>
      </View>
    </>
  )
}

function HistoryList({ view }: { view: DataView<AlarmEvent[]> }) {
  if (view.status === 'loading') return <RowsSkeleton />
  if (view.status === 'error') return <ErrorState message={view.message} onRetry={view.retry} />
  return (
    <>
      {view.isOffline ? <OfflineBanner updatedAt={view.updatedAt} /> : null}
      {view.data.length === 0 ? (
        <EmptyState
          description={alarmsCopy.emptyHistoryDescription}
          icon="clock"
          title={alarmsCopy.emptyHistoryTitle}
        />
      ) : (
        <View className="overflow-hidden rounded-3xl bg-surface">
          {view.data.map((event, index) => (
            <Fragment key={event.id}>
              {index > 0 ? <ListDivider inset="token" /> : null}
              <AlarmsUiEventRow event={event} />
            </Fragment>
          ))}
        </View>
      )}
    </>
  )
}
