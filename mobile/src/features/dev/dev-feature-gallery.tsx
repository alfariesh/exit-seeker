import { Button } from 'heroui-native/button'
import { ListGroup } from 'heroui-native/list-group'
import { Typography } from 'heroui-native/text'
import type { PropsWithChildren } from 'react'
import { Fragment, useState } from 'react'
import { View } from 'react-native'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { ExitArc } from '@/components/exit-arc'
import { ErrorState } from '@/components/error-state'
import { GradeChip } from '@/components/grade-chip'
import { HoldingRow, HoldingRowSkeleton } from '@/components/holding-row'
import { ListDivider } from '@/components/list-divider'
import { Money } from '@/components/money'
import { OfflineBanner } from '@/components/offline-banner'
import { Percent } from '@/components/percent'
import type { SellPercent } from '@/components/percent-picker'
import { PercentPicker } from '@/components/percent-picker'
import { SettingRow } from '@/components/setting-row'
import { SignalRow } from '@/components/signal-row'
import { TimeAgo } from '@/components/time-ago'
import { TokenAmount } from '@/components/token-amount'
import { TokenIcon } from '@/components/token-icon'
import { TwoNumberCard } from '@/components/two-number-card'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { gradeSchema } from '@/lib/api/contract'
import { apiErrorCopy } from '@/lib/copy'
import { devCopy } from './dev-copy'
import {
  sampleHero,
  sampleHoldings,
  sampleIconUrl,
  sampleNumbers,
  sampleSectionCards,
  sampleSignals,
} from './dev-gallery-fixtures'

export function DevFeatureGallery() {
  return (
    <ShellUiPage contentContainerClassName="pb-6">
      <Typography color="muted" type="body-sm">
        {devCopy.galleryNote}
      </Typography>
      <NumbersSection />
      <Section title={devCopy.sectionGrades}>
        <View className="flex-row flex-wrap gap-2">
          {gradeSchema.options.map((grade) => (
            <GradeChip grade={grade} key={grade} size="md" />
          ))}
        </View>
      </Section>
      <Section title={devCopy.sectionIcons}>
        <View className="flex-row gap-6">
          <Labelled label={devCopy.iconLoaded}>
            <TokenIcon iconUrl={sampleIconUrl} size="lg" symbol="SOL" />
          </Labelled>
          <Labelled label={devCopy.iconLetters}>
            <TokenIcon iconUrl={null} size="lg" symbol="MOODENG" />
          </Labelled>
          <Labelled label={devCopy.iconBroken}>
            <TokenIcon iconUrl="https://invalid.example/icon.png" size="lg" symbol="$ghost" />
          </Labelled>
        </View>
      </Section>
      <Section title={devCopy.sectionTwoNumbers}>
        <Labelled label={devCopy.heroTitle}>
          <TwoNumberCard {...sampleHero} />
        </Labelled>
        {sampleSectionCards.map(({ title, props }) => (
          <Labelled key={title} label={title}>
            <TwoNumberCard {...props} />
            {/* The same gap as the token screen's half circle. */}
            <View className="mt-3 items-center">
              <ExitArc gapPct={props.gapPct} grade={props.grade} />
            </View>
          </Labelled>
        ))}
      </Section>
      <Section title={devCopy.sectionHoldings}>
        <ListGroup>
          {sampleHoldings.map((holding, index) => (
            <Fragment key={holding.symbol}>
              {index > 0 ? <ListDivider inset="token" /> : null}
              <HoldingRow {...holding} onPress={() => undefined} />
            </Fragment>
          ))}
        </ListGroup>
        <Labelled label={devCopy.loadingRow}>
          <ListGroup>
            <HoldingRowSkeleton />
          </ListGroup>
        </Labelled>
      </Section>
      <Section title={devCopy.sectionSignals}>
        <View>
          {sampleSignals.map((signal) => (
            <SignalRow key={signal.icon} {...signal} />
          ))}
          <SignalRow
            icon="trendDown"
            segments={[{ text: 'Price in the last 24 hours.' }]}
            tone="caution"
            value={<Percent kind="change" value={-12.4} weight="semibold" />}
          />
        </View>
      </Section>
      <SettingsSection />
      <PickerSection />
      <DialogSection />
      <Section title={devCopy.sectionStates}>
        <OfflineBanner updatedAt={sampleNumbers.offlineUpdatedAt()} />
        <OfflineBanner />
        <EmptyState
          action={{ label: devCopy.emptyAction, onPress: () => undefined }}
          description={devCopy.emptyDescription}
          icon="wallet"
          title={devCopy.emptyTitle}
        />
        <ErrorState message={apiErrorCopy.network} onRetry={() => undefined} />
      </Section>
      <CoinGeckoAttribution />
    </ShellUiPage>
  )
}

function NumbersSection() {
  return (
    <Section title={devCopy.sectionNumbers}>
      <Labelled label={devCopy.labelUsd}>
        {sampleNumbers.usd.map((value, index) => (
          <Money key={index} value={value} />
        ))}
      </Labelled>
      <Labelled label={devCopy.labelChange}>
        {sampleNumbers.changes.map((value, index) => (
          <Percent key={index} kind="change" value={value} />
        ))}
      </Labelled>
      <Labelled label={devCopy.labelGap}>
        <Percent kind="gap" value={sampleNumbers.gap} />
      </Labelled>
      <Labelled label={devCopy.labelAmount}>
        {sampleNumbers.amounts.map(({ balance, symbol }) => (
          <TokenAmount balance={balance} key={balance} symbol={symbol} />
        ))}
      </Labelled>
      <Labelled label={devCopy.labelTime}>
        {sampleNumbers.times().map((time) => (
          <TimeAgo key={time} value={time} />
        ))}
      </Labelled>
    </Section>
  )
}

function SettingsSection() {
  const [hideDust, setHideDust] = useState(true)
  return (
    <Section title={devCopy.sectionSettings}>
      <ListGroup>
        <SettingRow
          description={devCopy.settingSampleWalletDescription}
          icon="sampleWallets"
          onPress={() => undefined}
          title={devCopy.settingSampleWallet}
        />
        <ListDivider inset="icon" />
        <SettingRow
          description={devCopy.settingHideDustDescription}
          icon="viewOff"
          title={devCopy.settingHideDust}
          trailing={{ kind: 'switch', isSelected: hideDust, onSelectedChange: setHideDust }}
        />
        <ListDivider inset="icon" />
        <SettingRow
          icon="checkCircle"
          title={devCopy.settingNotifications}
          tone="success"
          trailing={{ kind: 'value', text: devCopy.settingNotificationsDescription }}
        />
        <ListDivider inset="icon" />
        <SettingRow
          description={devCopy.settingBatteryDescription}
          icon="warning"
          onPress={() => undefined}
          title={devCopy.settingBattery}
          tone="warning"
        />
        <ListDivider inset="icon" />
        <SettingRow icon="info" title={devCopy.settingVersion} trailing={{ kind: 'value', text: '0.1.0 (1)' }} />
      </ListGroup>
    </Section>
  )
}

function PickerSection() {
  const [percent, setPercent] = useState<SellPercent>(50)
  return (
    <Section title={devCopy.sectionPicker}>
      <PercentPicker onChange={setPercent} value={percent} />
      <Typography color="muted" type="body-sm">
        {devCopy.pickerValue(percent)}
      </Typography>
    </Section>
  )
}

function DialogSection() {
  const [isOpen, setIsOpen] = useState(false)
  const [isDangerOpen, setIsDangerOpen] = useState(false)
  return (
    <Section title={devCopy.sectionDialog}>
      <Button onPress={() => setIsOpen(true)} variant="secondary">
        {devCopy.openDialog}
      </Button>
      <Button onPress={() => setIsDangerOpen(true)} variant="danger-soft">
        {devCopy.openDangerDialog}
      </Button>
      <ConfirmDialog
        confirmLabel={devCopy.dialogConfirm}
        description={devCopy.dialogDescription}
        isOpen={isOpen}
        onConfirm={() => setIsOpen(false)}
        onOpenChange={setIsOpen}
        title={devCopy.dialogTitle}
      />
      <ConfirmDialog
        confirmLabel={devCopy.dangerConfirm}
        description={devCopy.dangerDescription}
        isOpen={isDangerOpen}
        onConfirm={() => setIsDangerOpen(false)}
        onOpenChange={setIsDangerOpen}
        title={devCopy.dangerTitle}
        tone="danger"
      />
    </Section>
  )
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="gap-3">
      <Typography type="h4">{title}</Typography>
      {children}
    </View>
  )
}

function Labelled({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <View className="gap-1">
      <Typography color="muted" type="body-xs">
        {label}
      </Typography>
      {children}
    </View>
  )
}
