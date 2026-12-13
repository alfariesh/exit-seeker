import { Alert } from 'heroui-native/alert'
import { Button } from 'heroui-native/button'
import { Card } from 'heroui-native/card'
import { Skeleton } from 'heroui-native/skeleton'
import { Text, View } from 'react-native'

import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { isApiError } from '@/lib/api/api-error'
import { appBuild, appVersion } from '@/lib/app-info'
import { apiErrorCopy, commonCopy } from '@/lib/copy'
import { apiUrl } from '@/lib/env'
import { formatClockTime, formatText, minutesSince } from '@/lib/format'
import { useIsOnline } from '@/lib/query-network'
import { useNow } from '@/lib/use-now'
import { devCopy } from './dev-copy'
import { useHealth } from './data-access/use-health'

const STALE_AFTER_MINUTES = 2

export function DevFeatureDiagnostics() {
  const health = useHealth()
  const isOnline = useIsOnline()
  const checkedAt = health.dataUpdatedAt || undefined
  const now = useNow()
  const ageMinutes = minutesSince(checkedAt, now)

  return (
    <ShellUiPage>
      <Card className="gap-3 p-5">
        <Card.Title className="text-lg font-bold">{devCopy.backendSection}</Card.Title>
        {!isOnline ? (
          <Alert status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>{commonCopy.offlineTitle}</Alert.Title>
              <Alert.Description>
                {health.data ? devCopy.offlineWithData(formatClockTime(checkedAt)) : devCopy.offlineNoData}
              </Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}
        {health.isPending && isOnline ? (
          <View className="gap-3">
            <Skeleton className="h-5 w-40 rounded-md" />
            <Skeleton className="h-5 w-56 rounded-md" />
            <Skeleton className="h-5 w-48 rounded-md" />
          </View>
        ) : (
          <View className="gap-2">
            <Row label={devCopy.backendLabel} value={backendStatus(health.data?.ok, isOnline, health.isError)} />
            <Row label={devCopy.pollerLabel} value={formatClockTime(health.data?.pollerLastRunAt)} />
            <Row label={devCopy.checkedLabel} value={formatClockTime(checkedAt)} />
            <Row label={devCopy.urlLabel} value={formatText(apiUrl)} />
            {ageMinutes !== undefined && ageMinutes >= STALE_AFTER_MINUTES ? (
              <Text className="text-muted">{devCopy.staleAge(ageMinutes)}</Text>
            ) : null}
          </View>
        )}
        {health.isError && isOnline ? (
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>{devCopy.errorTitle}</Alert.Title>
              <Alert.Description>
                {isApiError(health.error) ? apiErrorCopy[health.error.kind] : apiErrorCopy.unknown}
              </Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}
        <Button isDisabled={health.isFetching || !isOnline} onPress={() => health.refetch()} variant="secondary">
          {health.isError ? commonCopy.retry : devCopy.checkAgain}
        </Button>
      </Card>
      <Card className="gap-3 p-5">
        <Card.Title className="text-lg font-bold">{devCopy.appSection}</Card.Title>
        <View className="gap-2">
          <Row label={devCopy.versionLabel} value={formatText(appVersion)} />
          <Row label={devCopy.buildLabel} value={formatText(appBuild)} />
          <Row label={devCopy.modeLabel} value={devCopy.modeDevelopment} />
        </View>
      </Card>
    </ShellUiPage>
  )
}

function backendStatus(ok: boolean | undefined, isOnline: boolean, isError: boolean) {
  if (!isOnline) return devCopy.backendOffline
  if (isError) return devCopy.backendUnreachable
  if (ok === undefined) return formatText(undefined)
  return ok ? devCopy.backendOk : devCopy.backendNotOk
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4">
      <Text className="text-muted">{label}</Text>
      <Text className="flex-1 text-right text-foreground" numberOfLines={1}>
        {value}
      </Text>
    </View>
  )
}
