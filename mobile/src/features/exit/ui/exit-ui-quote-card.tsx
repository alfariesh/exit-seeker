import { Skeleton } from 'heroui-native/skeleton'
import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { Fragment } from 'react'
import { View } from 'react-native'

import { ListDivider } from '@/components/list-divider'
import { amountFont, tabularNums } from '@/components/number-style'
import type { ExitQuote } from '@/lib/api/contract'
import { formatPercent, formatTokenAmount, formatUsd } from '@/lib/format'
import { exitCopy } from '../exit-copy'
import { routeLabel } from '../util/exit-quote'

const SKELETON_ROWS = [0, 1, 2, 3, 4]

/** A labelled line. `isTextValue` is for words (the route): they wrap beside a label that keeps its width. */
function QuoteLine({
  label,
  value,
  note,
  isTextValue,
}: {
  label: string
  value: ReactNode
  note?: string
  isTextValue?: boolean
}) {
  return (
    <View accessible className="gap-0.5 px-4 py-3">
      <View className="flex-row items-center justify-between gap-3">
        <Typography className={isTextValue ? 'shrink-0' : 'shrink'} color="muted" type="body-sm">
          {label}
        </Typography>
        <View className={isTextValue ? 'flex-1 items-end' : 'shrink items-end'}>{value}</View>
      </View>
      {note ? (
        <Typography color="muted" type="body-xs">
          {note}
        </Typography>
      ) : null}
    </View>
  )
}

/** An amount never breaks across lines: with a large system font it shrinks a little instead. Words may wrap. */
function Value({ children, isText }: { children: string; isText?: boolean }) {
  return (
    <Typography
      adjustsFontSizeToFit={!isText}
      align="end"
      minimumFontScale={0.7}
      numberOfLines={isText ? undefined : 1}
      style={tabularNums}
      type="body-sm"
      weight="semibold"
    >
      {children}
    </Typography>
  )
}

/**
 * The exact quote (DESIGN.md §6.5 step 2): what comes out (hero), what it is worth on paper, price impact, the
 * minimum, the fees as one total, and the route. Every number is the backend's; the card only formats them.
 */
export function ExitUiQuoteCard({ quote, symbol }: { quote: ExitQuote; symbol: string }) {
  const jupiterFee = formatUsd(quote.fees.aggregatorUsd)
  const network = formatTokenAmount(quote.fees.networkSol, 'SOL')
  const route = routeLabel(quote)
  const lines = [
    <QuoteLine
      key="paper"
      label={exitCopy.paperValue}
      note={
        quote.gapUsd !== null && quote.gapPct !== null
          ? exitCopy.leftBehind(formatUsd(quote.gapUsd), formatPercent(quote.gapPct))
          : undefined
      }
      value={<Value>{formatUsd(quote.paperValueUsd)}</Value>}
    />,
    <QuoteLine
      key="selling"
      label={exitCopy.selling}
      value={<Value>{formatTokenAmount(quote.inAmount, symbol)}</Value>}
    />,
    <QuoteLine
      key="impact"
      label={exitCopy.priceImpact}
      value={<Value>{formatPercent(quote.priceImpactPct)}</Value>}
    />,
    <QuoteLine
      key="minimum"
      label={exitCopy.minimumReceived}
      note={exitCopy.minimumNote}
      value={<Value>{formatTokenAmount(quote.minOutAmount, quote.output)}</Value>}
    />,
    <QuoteLine
      key="fees"
      label={exitCopy.fees}
      note={exitCopy.feesNote(
        quote.fees.gasless ? exitCopy.feesGasless(jupiterFee) : exitCopy.feesDetail(jupiterFee, network),
      )}
      value={<Value>{formatUsd(quote.fees.totalUsd)}</Value>}
    />,
    <QuoteLine
      isTextValue
      key="route"
      label={exitCopy.route}
      value={<Value isText>{route ? exitCopy.routeVia(route) : exitCopy.routeUnknown}</Value>}
    />,
  ]

  return (
    <View className="rounded-3xl bg-surface pt-4 pb-1">
      <View accessibilityRole="summary" accessible className="gap-1 px-4 pb-3">
        <Typography color="muted" type="body-sm">
          {exitCopy.receive}
        </Typography>
        <Typography adjustsFontSizeToFit className="text-3xl leading-tight" numberOfLines={1} style={amountFont}>
          {formatTokenAmount(quote.outAmount, quote.output)}
        </Typography>
        <Typography color="muted" style={tabularNums} type="body-sm">
          {exitCopy.receiveUsd(formatUsd(quote.receiveUsd))}
        </Typography>
      </View>
      {lines.map((line) => (
        <Fragment key={line.key}>
          <ListDivider inset="full" />
          {line}
        </Fragment>
      ))}
    </View>
  )
}

export function ExitUiQuoteSkeleton() {
  return (
    <View accessibilityLabel={exitCopy.quoteLoading} className="gap-4 rounded-3xl bg-surface p-4">
      <Skeleton className="h-4 w-24 rounded-md" />
      <Skeleton className="h-10 w-48 rounded-xl" />
      {SKELETON_ROWS.map((row) => (
        <View className="flex-row items-center justify-between gap-3" key={row}>
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
        </View>
      ))}
    </View>
  )
}
