'use no memo'
// The line above keeps the React Compiler away: react-native-android-widget calls these functions itself to turn
// them into a picture, so they are plain functions with no hooks and only the library's own building blocks.

import type { ColorProp } from 'react-native-android-widget'
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget'

import type { Grade } from '@/lib/api/contract'
import { squirclePath } from '@/lib/squircle-path'
import { amountSize, amountWidth, textWidth } from '../util/widget-fit'
import { widgetGradeChip, widgetPalette, widgetTint } from '../util/widget-palette'
import type { WidgetView } from '../util/widget-view'
import { widgetCopy } from '../widget-copy'

// DESIGN.md §6.9: the app's dark room and its one green sign, at a glance. Two sizes share these parts; which
// one is drawn follows the space the launcher gives, so a resized widget stays tidy.
const WIDE_FROM_DP = 250
// Launchers differ in how tall two rows are. Below these heights the widget drops its least important lines
// instead of squeezing them: first the detail under the meter, then the weakest holding. The wide widget has one
// line more, so it needs more height to show everything.
const FULL_FROM_DP = { small: 170, wide: 200 } as const
const COMPACT_FROM_DP = 130
// The widget cannot reflow like a screen: large system fonts grow it a little, then stop.
const MAX_FONT_SCALE = 1.15

// Inter and Zen Dots, embedded in the APK (app.json); on Android the family name is the file name.
const FACE = {
  regular: { fontFamily: 'Inter_400Regular', fontWeight: '400' },
  medium: { fontFamily: 'Inter_500Medium', fontWeight: '500' },
  semibold: { fontFamily: 'Inter_600SemiBold', fontWeight: '600' },
  amount: { fontFamily: 'ZenDots_400Regular', fontWeight: '400' },
} as const

// The Exit mark (same drawing as `ShellUiExitMark`): an open door frame with an arrow leaving it.
const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><path d="${squirclePath({ size: 56, radius: 14, smoothing: 1 })}" fill="${widgetPalette.accent}"/><path d="M29 15H19a2 2 0 0 0-2 2v22a2 2 0 0 0 2 2h10" fill="none" stroke="${widgetPalette.accentForeground}" stroke-width="3.5" stroke-linecap="square"/><path d="M26 28h15M35 21.5l6.5 6.5-6.5 6.5" fill="none" stroke="${widgetPalette.accentForeground}" stroke-width="3.5" stroke-linecap="square" stroke-linejoin="miter"/></svg>`

const OPEN_APP = 'OPEN_APP'
const OPEN_URI = 'OPEN_URI'

// Sizes of the parts that the fitting below has to know (dp at font scale 1).
const PAD = { small: 14, wide: 16 } as const
const TEXT = { caption: 11, body: 12, chip: 10.5, footer: 10, paperWide: 15 } as const
const AMOUNT_MAX = { small: 25, wide: 32 } as const
const WIDE_TITLE = [17, 16, 15] as const
const WIDE_TITLE_SMALLEST = 15
const ROW_PAD = 16
const CHIP_PAD = 16
const GAP = 8
const MARK = 18
const MARK_GAP = 7
const SMALLEST_STAMP = 9

export type WidgetUiExitProps = {
  view: WidgetView
  /** The widget's size in dp, as the launcher reports it. */
  width: number
  height: number
  /** The phone's font size setting (1 is the default). */
  fontScale: number
}

type Sizing = {
  wide: boolean
  room: 'full' | 'compact' | 'tight'
  scale: number
  /** Width between the paddings, in dp at font scale 1 — what a line of text can use. */
  inner: number
}

// Larger text needs more height, so the room is judged in the text's own scale.
function roomFor(height: number, wide: boolean): Sizing['room'] {
  if (height >= (wide ? FULL_FROM_DP.wide : FULL_FROM_DP.small)) return 'full'
  return height >= COMPACT_FROM_DP ? 'compact' : 'tight'
}

type ValuesView = Extract<WidgetView, { kind: 'values' }>

export function WidgetUiExit({ view, width, height, fontScale }: WidgetUiExitProps) {
  const wide = width >= WIDE_FROM_DP
  const scale = Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE)
  const pad = wide ? PAD.wide : PAD.small
  const sizing: Sizing = {
    wide,
    room: roomFor(height / scale, wide),
    scale,
    inner: (width - pad * 2) / scale,
  }
  return (
    <FlexWidget
      accessibilityLabel={view.kind === 'values' ? view.a11yLabel : widgetCopy.noneBody}
      clickAction={OPEN_APP}
      style={{
        width: 'match_parent',
        height: 'match_parent',
        flexDirection: 'column',
        justifyContent: 'space-between',
        paddingHorizontal: pad,
        paddingVertical: wide ? 14 : 12,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: widgetTint.edge,
        backgroundGradient: {
          from: widgetPalette.surfaceSecondary,
          to: widgetPalette.background,
          orientation: 'TL_BR',
        },
      }}
    >
      <Header sizing={sizing} stamp={view.kind === 'none' ? null : wide ? view.stamp : view.stampShort} />
      {view.kind === 'values' ? (
        wide ? (
          <WideValues sizing={sizing} view={view} />
        ) : (
          <SmallValues sizing={sizing} view={view} />
        )
      ) : (
        <Message sizing={sizing} view={view} />
      )}
      <Footer sizing={sizing} walletLabel={view.kind === 'none' ? null : view.walletLabel} />
    </FlexWidget>
  )
}

type LabelProps = {
  text: string
  size: number
  color: ColorProp
  face?: keyof typeof FACE
  scale: number
  spacing?: number
  lines?: number
}

function Label({ text, size, color, face = 'regular', scale, spacing, lines = 1 }: LabelProps) {
  return (
    <TextWidget
      allowFontScaling={false}
      maxLines={lines}
      style={{
        color,
        fontSize: size * scale,
        ...FACE[face],
        ...(spacing === undefined ? {} : { letterSpacing: spacing }),
      }}
      text={text}
      truncate="END"
    />
  )
}

function Row({ children, gap = 0, bottom }: { children: unknown; gap?: number; bottom?: boolean }) {
  return (
    <FlexWidget
      style={{
        width: 'match_parent',
        flexDirection: 'row',
        alignItems: bottom ? 'flex-end' : 'center',
        justifyContent: 'space-between',
        flexGap: gap,
      }}
    >
      {children}
    </FlexWidget>
  )
}

function Header({ sizing, stamp }: { sizing: Sizing; stamp: string | null }) {
  const { scale, inner } = sizing
  // The time gives way to the mark and the name: it shrinks to the room they leave.
  const room = inner - MARK - MARK_GAP - textWidth(widgetCopy.brand, TEXT.body, 'semibold') - GAP
  const stampSize =
    stamp === null ? TEXT.caption : Math.max(SMALLEST_STAMP, Math.min(TEXT.caption, room / textWidth(stamp, 1)))
  return (
    <Row gap={GAP}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: MARK_GAP }}>
        <SvgWidget style={{ width: MARK * scale, height: MARK * scale }} svg={MARK_SVG} />
        <Label
          color={widgetPalette.foreground}
          face="semibold"
          scale={scale}
          size={TEXT.body}
          spacing={0.16}
          text={widgetCopy.brand}
        />
      </FlexWidget>
      {stamp === null ? null : <Label color={widgetPalette.muted} scale={scale} size={stampSize} text={stamp} />}
    </Row>
  )
}

function WideValues({ sizing, view }: { sizing: Sizing; view: ValuesView }) {
  const { room, scale, inner } = sizing
  // The paper value keeps its size; the exit value takes the room that is left, as large as it can be.
  const paperColumn = Math.max(amountWidth(view.paper, TEXT.paperWide), textWidth(widgetCopy.paperValue, TEXT.caption))
  const exitSize = amountSize(view.exit, AMOUNT_MAX.wide, inner - paperColumn - GAP * 2)
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', flexGap: 8 }}>
      <Row bottom gap={GAP}>
        <FlexWidget style={{ flexDirection: 'column' }}>
          <Label color={widgetPalette.muted} scale={scale} size={TEXT.caption} text={widgetCopy.exitValue} />
          <Label color={widgetPalette.foreground} face="amount" scale={scale} size={exitSize} text={view.exit} />
        </FlexWidget>
        <FlexWidget style={{ flexDirection: 'column', alignItems: 'flex-end', paddingBottom: 5 }}>
          <Label color={widgetPalette.muted} scale={scale} size={TEXT.caption} text={widgetCopy.paperValue} />
          <Label color={widgetPalette.muted} face="amount" scale={scale} size={TEXT.paperWide} text={view.paper} />
        </FlexWidget>
      </Row>
      <Meter gapPct={view.gapPct} height={8} />
      {view.gapLine === null || room !== 'full' ? null : (
        <Label color={widgetPalette.foreground} face="medium" scale={scale} size={TEXT.body} text={view.gapLine} />
      )}
      {room === 'tight' ? null : <Weakest sizing={sizing} worst={view.worst} />}
    </FlexWidget>
  )
}

function SmallValues({ sizing, view }: { sizing: Sizing; view: ValuesView }) {
  const { room, scale, inner } = sizing
  // "Paper $4,184" beside the gap; a very long amount drops the word, which the meter above already explains.
  const paperLabelled = widgetCopy.paperShort(view.paper)
  const paperFits = textWidth(paperLabelled, TEXT.caption) + textWidth(view.gapShort, TEXT.caption) + GAP <= inner
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', flexGap: 6 }}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'column' }}>
        <Label color={widgetPalette.muted} scale={scale} size={TEXT.caption} text={widgetCopy.exitValue} />
        <Label
          color={widgetPalette.foreground}
          face="amount"
          scale={scale}
          size={amountSize(view.exit, AMOUNT_MAX.small, inner)}
          text={view.exit}
        />
      </FlexWidget>
      <Meter gapPct={view.gapPct} height={6} />
      {room === 'tight' ? null : (
        <Row gap={GAP}>
          <Label
            color={widgetPalette.muted}
            scale={scale}
            size={TEXT.caption}
            text={paperFits ? paperLabelled : view.paper}
          />
          <Label
            color={widgetPalette.foreground}
            face="medium"
            scale={scale}
            size={TEXT.caption}
            text={view.gapShort}
          />
        </Row>
      )}
      {room === 'full' ? <Weakest sizing={sizing} worst={view.worst} /> : null}
    </FlexWidget>
  )
}

// The gap as a picture, like the app's exit meter: green is what would come out, red what would stay behind.
// Only the proportions of the bar come from the gap; no money is computed here.
function Meter({ gapPct, height }: { gapPct: number | null; height: number }) {
  const known = gapPct !== null
  const gap = known ? Math.min(100, Math.max(0, gapPct)) : 0
  const lost = gap >= 1 ? Math.max(Math.round(gap * 10), 40) : 0
  const kept = Math.round((100 - gap) * 10)
  return (
    <FlexWidget
      style={{
        width: 'match_parent',
        height,
        flexDirection: 'row',
        flexGap: 2,
        borderRadius: height / 2,
        backgroundColor: widgetPalette.surfaceTertiary,
        overflow: 'hidden',
      }}
    >
      {known && kept > 0 ? (
        <FlexWidget
          style={{
            flex: kept,
            height: 'match_parent',
            borderRadius: height / 2,
            backgroundColor: widgetPalette.accent,
          }}
        />
      ) : null}
      {lost > 0 ? (
        <FlexWidget
          style={{
            flex: lost,
            height: 'match_parent',
            borderRadius: height / 2,
            backgroundColor: widgetPalette.danger,
          }}
        />
      ) : null}
    </FlexWidget>
  )
}

// The weakest holding with its grade; a tap opens that token in the app (PRODUCT.md §6.7).
function Weakest({ sizing, worst }: { sizing: Sizing; worst: ValuesView['worst'] }) {
  if (worst === null) return null
  const { wide, scale, inner } = sizing
  // What the row can give its words once the chip has its place; details go first, then letters of the symbol.
  const chip = textWidth(worst.gradeLabel, TEXT.chip, 'semibold') + CHIP_PAD
  let room = inner - ROW_PAD - chip - GAP
  const title = wide ? widgetCopy.weakest : null
  if (title !== null) room -= textWidth(title, TEXT.caption) + GAP
  const symbol = fitSymbol(worst.symbol, room)
  room -= textWidth(symbol, TEXT.body, 'semibold') + GAP
  const values = wide && textWidth(worst.values, TEXT.caption) <= room ? worst.values : null
  return (
    <FlexWidget
      accessibilityLabel={widgetCopy.a11yWeakest(worst.symbol, worst.gradeLabel)}
      clickAction={OPEN_URI}
      clickActionData={{ uri: `exit://token/${worst.mint}` }}
      style={{
        width: 'match_parent',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexGap: GAP,
        paddingLeft: 10,
        paddingRight: 6,
        paddingVertical: 5,
        borderRadius: 12,
        backgroundColor: widgetTint.row,
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: GAP }}>
        {title === null ? null : <Label color={widgetPalette.muted} scale={scale} size={TEXT.caption} text={title} />}
        <Label color={widgetPalette.foreground} face="semibold" scale={scale} size={TEXT.body} text={symbol} />
        {values === null ? null : <Label color={widgetPalette.muted} scale={scale} size={TEXT.caption} text={values} />}
      </FlexWidget>
      <GradeChip grade={worst.grade} label={worst.gradeLabel} scale={scale} />
    </FlexWidget>
  )
}

function fitSymbol(symbol: string, room: number): string {
  const letters = Array.from(symbol)
  let shown = symbol
  for (let keep = letters.length - 1; keep >= 3 && textWidth(shown, TEXT.body, 'semibold') > room; keep--) {
    shown = `${letters.slice(0, keep).join('')}…`
  }
  return shown
}

function GradeChip({ grade, label, scale }: { grade: Grade; label: string; scale: number }) {
  const { fill, text } = widgetGradeChip[grade]
  return (
    <FlexWidget style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 11, backgroundColor: fill }}>
      <Label color={text} face="semibold" scale={scale} size={TEXT.chip} text={label} />
    </FlexWidget>
  )
}

function Message({ sizing, view }: { sizing: Sizing; view: Extract<WidgetView, { kind: 'none' | 'empty' }> }) {
  const { wide, scale, inner } = sizing
  const title = view.kind === 'none' ? widgetCopy.noneTitle : widgetCopy.emptyTitle
  const body = view.kind === 'none' ? widgetCopy.noneBody : widgetCopy.emptyBody
  // A wide title steps down a size when that keeps it on one line instead of leaving one word on a second.
  const wideTitle = WIDE_TITLE.find((size) => textWidth(title, size, 'semibold') <= inner) ?? WIDE_TITLE_SMALLEST
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', flexGap: 6 }}>
      <Label
        color={widgetPalette.foreground}
        face="semibold"
        lines={3}
        scale={scale}
        size={wide ? wideTitle : 14}
        text={title}
      />
      <Label color={widgetPalette.muted} lines={2} scale={scale} size={wide ? TEXT.body : TEXT.caption} text={body} />
    </FlexWidget>
  )
}

function Footer({ sizing, walletLabel }: { sizing: Sizing; walletLabel: string | null }) {
  const { wide, scale } = sizing
  if (!wide) {
    return <Label color={widgetPalette.muted} scale={scale} size={9.5} text={widgetCopy.attribution} />
  }
  return (
    <Row gap={GAP}>
      <Label color={widgetPalette.muted} scale={scale} size={TEXT.footer} text={walletLabel ?? widgetCopy.estimated} />
      <Label color={widgetPalette.muted} scale={scale} size={TEXT.footer} text={widgetCopy.attribution} />
    </Row>
  )
}
