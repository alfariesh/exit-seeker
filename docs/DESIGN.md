# Exit — Design Spec

> How the app looks, reads and behaves. Built with **HeroUI Native** on **Uniwind** (Tailwind v4).
> Product behaviour is defined in `PRODUCT.md`; this file never overrides it.
> Android only, portrait only, dark only, English only.

## 1. Design idea

**Two numbers, one gap.** Every screen that shows money shows *paper* and *exit* together, and the visual
weight goes to **exit**. Paper is the quiet number; exit is the loud one. The gap between them is the story.

The brand borrows from the emergency exit sign: a calm dark room, one clear green sign. Green means
"the way out is open". Amber and red appear only when the door is closing. The room is midnight blue and the sign
lime green; status colours are Apple's vivid system colours (D-038).

Tone: a calm, precise instrument. Not a casino, not a trading terminal. No hype words, no emoji, no confetti.

## 2. Theme tokens

Defined once in `src/global.css` by overriding HeroUI's built-in **dark** theme (oklch). The light variant
repeats the same values so a wrong first frame is still dark. Do not hard-code colours in components.

```css
@layer theme {
  :root {
    @variant dark {
      --background: oklch(0.17 0.045 264);         /* app background, midnight blue (#070f21) */
      --foreground: oklch(0.97 0.008 264);         /* primary text and the EXIT number */
      --surface: oklch(0.215 0.048 264);           /* cards, list rows */
      --surface-secondary: oklch(0.255 0.050 264); /* nested blocks, input fills */
      --surface-tertiary: oklch(0.295 0.052 264);
      --muted: oklch(0.74 0.035 262);              /* secondary text and the PAPER number (7.6:1 on surface) */
      --border: oklch(0.34 0.048 264);
      --separator: oklch(0.33 0.045 264);         /* list dividers, lighter than D-038's 0.29 (D-049) */
      --accent: oklch(0.89 0.20 128);              /* lime green: primary actions, Liquid, the chart line */
      --accent-foreground: oklch(0.24 0.06 130);   /* dark text on lime: 12:1 */
      --success: oklch(0.89 0.20 128);
      --warning: oklch(0.80 0.16 66);              /* Tight — Apple orange */
      --danger: oklch(0.68 0.20 28);               /* Trapped, No exit, alarms — Apple red */
      --danger-foreground: var(--eclipse);         /* dark text on solid danger: 5.1:1 (white was 3.4:1, D-025) */
      --info: oklch(0.82 0.12 225);                /* Thin — Apple cyan */
      --radius: 0.25rem;                           /* HeroUI × 3 = 12px cards; buttons 8px; chips pills (D-026) */
    }
    @variant light { /* identical values — the app is dark only */ }
  }
}
@theme inline { --color-info: var(--info); }
```

Rules:
- If a token HeroUI needs is missing after this override, keep HeroUI's default; never invent a new token
  without adding it here first.
- Read colours in JS (charts, icons) with `useThemeColor('accent')`, never with hex literals.
- These values are a starting point. Phase 1.2 checks contrast on the real phone; adjust **here only**.

### Grade colours (the only place status colour is allowed)

| Grade | Exit gap | Chip | Token |
|---|---|---|---|
| Liquid | < 1 % | `soft` + `success` | `--success` |
| Thin | 1–5 % | `soft` + `default` | `--info` text |
| Tight | 5–20 % | `soft` + `warning` | `--warning` |
| Trapped | ≥ 20 % | `soft` + `danger` | `--danger` |
| No exit | no usable pool | `primary` + `danger` (solid) | `--danger` |
| Unpriced (not a grade) | no price | `soft` + `default` | `--muted` text |

`GradeChip` renders all six values of the `Grade` type in `DATA.md` §6. Exact boundaries are in `DATA.md` §3.

Colour is never the only signal: every chip has its label, and gaps always carry a sign and a percent.

## 3. Typography

- Font: **Inter** (Regular 400, Medium 500, SemiBold 600, Bold 700) loaded with `expo-font`, mapped to
  `--font-normal/-medium/-semibold/-bold`. If the font fails to load, the system font is acceptable.
- Amounts of money (exit value, paper value, prices, the quote's "You receive") are set in **Zen Dots** (one
  weight, `amountFont` in `number-style.ts`, D-038) through `<Money>`; other numbers stay in Inter. Exception: a
  holding row's paper value (its second line, right) is Inter like the balance beside it (`face="text"`, D-049).
- All numbers use tabular figures: `style={{ fontVariant: ['tabular-nums'] }}` through the shared `<Money>` and
  `<Percent>` components — never format money inline.
- Section labels above a card (`SectionLabel`) are displayed in capitals (`text-xs`, semibold, muted, wide
  tracking); their copy stays in sentence case.
- Scale (Tailwind classes): hero number `text-5xl font-bold`, section number `text-2xl font-semibold`,
  title `text-lg font-semibold`, body `text-base`, secondary `text-sm text-muted`, caption `text-xs text-muted`.
- Headings in Sentence case. Buttons are verbs: "Connect wallet", "Exit position", "Send test alarm".

### Number formatting (single source: `src/lib/format.ts`)

| Kind | Rule | Example |
|---|---|---|
| USD ≥ 1,000 | no decimals | `$4,210` |
| USD 1 – 999.99 | two decimals | `$84.20` |
| USD < 1 | up to 4 significant digits | `$0.004213` |
| Tiny prices | subscript-zero notation | `$0.0₅4213` |
| Percent | one decimal, always signed for changes | `−12.4 %`, `+3.0 %` |
| Exit gap | one decimal, no sign, "gap" label | `27.6 % gap` |
| Token amounts | compact above 10,000 | `57.8M WIF` |
| Time | relative under 24 h, else date | `2 min ago` |
| Unknown / null | an en dash, never `0`, `NaN` or `null` | `–` |

Details decided in Phase 1.2 (D-025): subscript notation from four leading zeros; `−` (U+2212) for negatives;
a no-break space before `%`; compact units K/M/B/T; `just now` under a minute.

## 4. Layout

- 4-pt spacing grid. Screen padding `px-4`. Card padding `p-4`. Vertical rhythm between sections `gap-6` (24 dp);
  a section label sits 4 dp above its card (`gap-1`, D-038).
- The price chart's card has no padding around the chart: its text keeps `px-4`, the line runs edge to edge.
- The exit meter (the paper vs exit bar) is 24 dp tall with 4 dp corners (D-049). On the token screen the same
  meter is a half circle, 220 dp wide: a 20 dp band with 4 dp corners, flat on its base line (`ExitArc`, D-051).
- One column. Minimum touch target 48 × 48 dp. Primary action sits at the bottom, within thumb reach.
- Respect safe areas (provider already includes the listener). Edge-to-edge with a dark system bar.
- No nested cards. Use `Surface` once, then `Separator` or spacing inside it.
- Lists: `FlatList` with fixed row height 72 dp. Skeleton rows while loading (never a spinner for lists).

## 5. Components

Use HeroUI Native components first, with **granular imports** (`heroui-native/button`, `heroui-native/card`),
matching the template. Shared app components live in `src/components/` and wrap HeroUI; features never restyle
HeroUI primitives ad hoc.

| Need | HeroUI Native | App wrapper (in `src/components/`) |
|---|---|---|
| Buttons | `Button` (`primary`, `secondary`, `ghost`, `danger`) | — |
| Cards / blocks | `Card`, `Surface` | `TwoNumberCard` (paper vs exit, with `ExitMeter`: one bar, green = what comes out, coloured end = what is left behind) · `ExitArc` (the same meter as a half circle, token screen only) |
| Floating bars | — (local module `exit-glass`) | `GlassBar` + `GlassTarget` (progressive blur: tab bar, headers, sticky action bar) · `ScreenTitle`, `TabScreen`, `BackHeader`, `FloatingHeader`, `SectionLabel` (`screen-header.tsx`) |
| Status | `Chip` | `GradeChip` |
| Rows | `ListGroup` | `HoldingRow`, `SignalRow`, `SettingRow` |
| Tabs in a screen | `Tabs` | chart range switch |
| Inputs | `TextField`, `SearchField`, `Slider`, `Switch`, `ControlField`, `Select` | `PercentPicker` (25/50/100) |
| Overlays | `BottomSheet`, `Dialog` | `ConfirmDialog` |
| Feedback | `Toast` (`useToast`), `Alert`, `Skeleton`, `Spinner` | `EmptyState`, `ErrorState`, `OfflineBanner` |
| Identity | — | `TokenIcon` (squircle image; letter fallback on a quiet per-token tint, `src/lib/token-tint.ts`) |
| Money | `Typography` | `Money`, `Percent`, `TokenAmount`, `TimeAgo` |
| Attribution | — | `CoinGeckoAttribution` |

Not in HeroUI Native (free): icons → Hugeicons Pro *stroke-sharp* through `<Icon name=…>` (`src/components/icon/`,
D-026; HeroUI's built-in icons are replaced with it too); token images → SVG squircles (`src/lib/squircle-path.ts`);
price chart → `react-native-wagmi-charts` (its cursor and path maths; the line itself is drawn once as a static SVG,
D-034); pull to refresh → RN `RefreshControl`.
Do **not** install `heroui-native-pro` (paid).

Conventions:
- Styling by `className`; merge with `cn` from `heroui-native`. `style` only for dynamic values and `fontVariant`.
- `onPress`, never `onClick`. Compound components (`<Button><Button.Label>…`).
- Variants for wrappers with `tv()` from `tailwind-variants`.
- Fields inside a `Card`/`Surface` set `variant="secondary"` explicitly (HeroUI 1.1.2 behaviour).
- Buttons follow Cloudflare Kumo's look (reference only, D-026): 8px corners, 1px edge, faint shadow, a 1px light
  line on filled buttons, labels in `--foreground` except primary/danger. Set once in `global.css`; heights
  36 / 48 / 52 dp (sm / md / lg).
- Cards are flat fills: no border, no shadow (`--surface-shadow: none`). Segmented controls and switches use 8px
  corners, not pills.
- Rows in a list card are separated by `<ListDivider>`: rows with a leading icon get a hairline from where the text
  starts to the card edge (`token`, `icon`, `signal`); rows of text only get one across the whole card (`full`).
  List cards have no side padding; each row pads itself (D-038).
- Token logos: the squircle behind a logo is filled with the logo itself, drawn 1.6 × larger and blurred, so a
  round logo's corners take its own edge colour instead of an unrelated tint (D-038).
- In list rows the leading icon or logo sits at the top, level with the title's first line, and so do the chevron,
  a trailing value or chip and the time in the alarm history (`firstLineOffset` in `first-line.ts`); switches stay
  centred on the row. Status words in a row's trailing slot (the delivery check's OK / Fix / Check) are chips
  (D-049).
- Text centred next to a chip uses `tightLineBox` (Inter's natural line height, no Android font padding);
  otherwise Android sits the text 3 dp low and the chip looks raised.

## 6. Screens

Navigation: three bottom tabs — **Portfolio**, **Alarms**, **Settings**. Token detail and Exit are pushed
screens. The alarm screen is a full-screen modal route reachable from a notification. The tab bar is our own
(`ShellUiTabBar`): frosted glass over the scrolling content, the active tab marked by a solid accent pill behind its icon, the icon in `accent-foreground` (D-039).
Tab screens have no header bar — a large title scrolls with the content; pushed screens have a slim title bar with
a back button. Screens scroll under the tab bar, so their bottom padding comes from `useTabBarSpace()`.

### 6.0 Introduction (D-052)
Shown once, on the first launch, in Welcome's place; Settings → About → "How Exit works" opens it again. Three
pages that swipe sideways, each a picture of the app with an example and two lines of text (eyebrow in capitals,
a `text-3xl` title, a muted body):
1. **Exit value** — the token screen's half-circle meter with an example exit value inside it, the paper value and
   the gap sentence under it, a `GradeChip` (Tight).
2. **Alarms** — a ringing bell (the alarm's pulse, twice, half a beat apart) over a small copy of the full-screen
   alarm.
3. **Selling** — a small copy of the exact quote ending in "Confirm in wallet", and "Your keys stay in your wallet".

Every picture carries an "Example" chip; none of its numbers are live. Behind the pages, the token screen's dotted
wave once per page, tinted with what the page is about (warning, danger, accent) and cross-faded by the swipe.
The picture lags behind the swipe and shrinks a little, the text fades: transform and opacity only, driven by the
scroll offset. Header: the Exit mark and **Skip** (fades out on the last page). Footer: a page indicator (a lime
dot that slides and stretches between stops) and one full-width button, **Next**, then **Get started**. Android's
back steps back through the pages. Each page scrolls on its own when large fonts make it taller than the screen.

### 6.0.1 Coach marks (D-053)
Short tips that point at the real screen, the first time it shows real data. A tour per screen, each shown once
(`coach-seen` in MMKV); Settings → About → "Show tips again" shows them again and opens Portfolio.
- **Portfolio** (when it has holdings): the two totals → the first holding row and its grade → the Alarms tab.
- **Token detail** (when the detail has loaded): the exit meter → the "Why" list → the **Exit** button (only
  when the wallet is the user's own; sample and watched wallets have no button to point at).

A tip only points at what is on screen: a target below the fold, or not drawn in this mode, is left out, and a tour
with nothing to point at does not start. The screen is dimmed (`background` at 80 %) except for a rounded hole
around the target, which a 2 dp accent ring settles onto once (no loop: the alarm pulse stays the only looping
animation). The card (`surface-secondary`, 24 dp corners, an arrow at the target) sits on the side with more
room: "Tip 1 of 3" in accent, an `h5` title, a muted body, **Skip tips** (ghost) and **Next** / **Got it**. While a
tip shows, the overlay takes every touch; Android's back key ends the tour. A tour that is interrupted (another
screen opens over it) ends without counting as seen. Step changes cross-fade; the card rises 10 dp in. Each tip
is announced to screen readers.

### 6.1 Welcome
Logo, one sentence ("See what your tokens are really worth if you sell now."), a static two-number
illustration, then: **Connect wallet** (primary), **Explore a sample wallet** (secondary), "Watch an address"
(ghost). Footer: CoinGecko attribution.
States: connecting, wallet declined (toast, stay here), no wallet app found (dialog explaining what to install,
with sample wallet as the escape).

### 6.2 Sign in
One screen after connect: what signing does ("Proves this wallet is yours so alarms can reach this phone.
It costs nothing and moves nothing."), **Sign in** button, "Skip — view only" link (enters watch mode on the
connected address).

### 6.3 Portfolio (tab 1)
- Header block: wallet chip (`.skr` name or short address, Seeker badge), then `TwoNumberCard`:
  **Exit value** (hero), paper value (muted, smaller, above it), gap line "You would leave $1,150 (27.6 %) behind".
- Mode banner when in a sample wallet or watch mode ("Viewing a sample wallet — read only").
- Holdings list (`HoldingRow`): `TokenIcon`, symbol + balance, right side exit value over paper value,
  `GradeChip`, bell icon when an alarm is armed (owner mode only; from the alarms list, not the portfolio response).
- Footer: last updated, `CoinGeckoAttribution`.
- States: loading (6 skeleton rows), empty (explain + sample wallet button), error (retry), offline (cached data + banner).

### 6.4 Token detail
Order, top to bottom: hero (D-051) → a one-line summary of the grade → **Why** list (`SignalRow` × up to 7: icon, plain sentence, value, tone) → chart with 24 h / 7 d
tabs → pools list → your PnL → alarm rule editor (level `Select`, threshold `Slider`) → attribution.
Sticky footer: **Exit position** (primary; replaced by an explanation in read-only modes).

The hero (D-051) sits directly on the page, not in a card, and starts under the back button's row: the exit
meter as a half circle (`ExitArc`) with the token icon (64 dp) standing inside it, then the name and symbol,
"Exit value" with its ⓘ, the exit value (large, Zen Dots), the paper value (Inter, muted), the gap sentence and
one muted line saying how the estimate was made (method · confidence; "Estimated from pool liquidity" until the
detail has loaded), all centred. There is no separate grade summary sentence: the gap sentence says it. Behind
the arc is a dotted wave pattern (`assets/images/silk-pattern.png`, one white image) tinted with the grade's
colour at 45 % and faded out before the numbers; it is neutral while the grade is unknown. The title bar holds
the back button and the `GradeChip` at rest. As the content scrolls the icon rises with it and shrinks into the
title bar, where the name and "Exit value $…" (the symbol when there is no exit value) appear beside it; the arc
fades as it leaves. A token that is not held shows the empty arc and a note instead of the numbers. The hero is
drawn in every state (loading, error, empty) with what is already known, because the row's elements land in it;
while the detail loads it shows the two numbers the portfolio already has for the token.

`SignalRow` sentences (exact templates live in `src/features/token/signal-copy.ts`):
- "Pools hold **$41,200** on the sell side, down **18 %** in the last hour."
- "**74** sells vs **12** buys in the last hour."
- "Top 10 wallets hold **61 %**. You are holder **#37**."
- "The creator can still mint new tokens." / "Minting is disabled."
- "Accounts can be frozen by the issuer." / "Freezing is disabled."

### 6.5 Exit
Step 1 — amount (`PercentPicker` 25 / 50 / 100) and output (USDC / SOL).
Step 2 — exact quote card: You receive (hero), vs paper value, price impact, minimum received, fees (network
and the aggregator's, as one clear total), route. Impact above 15 % shows a `danger` `Alert` with "Sell 25 % instead".
Step 3 — **Confirm in wallet** → signing state (the wallet app is on top) → sending → result:
success (received amount, "View on explorer") or failure (reason + **Try again**).
Never auto-advance past a quote older than 20 seconds: refresh it and show that it changed.

### 6.6 Alarms (tab 2)
Segmented `Tabs`: **Armed** (list of rules: token, rule sentence, level chip, switch) and **History**
(fired alarms, newest first). Slot counter "2 of 3 slots used" with the Seeker upgrade line.
A `Surface` below the lists (D-054): **Send test alarm** button and delivery-health summary (green tick or "2 things
to fix"). Armed rules and history come first.

### 6.7 Alarm (full screen)
Background `--danger` at low chroma, pulsing icon, token, headline ("Liquidity fell 34 % in 6 minutes"),
`TwoNumberCard`, and three large buttons stacked: **Exit now** (primary), **Snooze 15 min**, **Dismiss**.
Sound and speech stop on any button. Readable at arm's length: headline `text-3xl`.

### 6.8 Settings (tab 3)
`ListGroup` sections: Wallet · Seeker · Alarm delivery (health check rows with a fix action each) ·
Sound and voice · Display (hide dust) · Sample wallets · About (attribution, version, licences, privacy).

### 6.9 Widget (Android home screen)
Size 2 × 2 and 4 × 2 (D-046). The app's dark room on the home screen: a quiet gradient from `surface-secondary` to
`background` with a hairline of light on its edge, the Exit mark with the "EXIT" label, the estimated exit value
(large, Zen Dots), the exit meter, paper value (muted), the gap, the weakest holding with its grade chip, and the
clock time the values were current. 4 × 2 adds the gap sentence, the weakest holding's values, the wallet's label
and the attribution on one line; 2 × 2 ends with the attribution. No controls: a tap opens the app, the
weakest-holding row opens that token. Legible at a glance — one line per fact; a long amount is set smaller and a
full row drops its least important detail instead of cutting text off. A shorter widget, or large system fonts,
drops the gap sentence first, then the weakest holding. Without values it invites to open Exit; it never shows a
blank "Loading". Colours are the theme tokens
as hex (`widget-palette.ts`), the only place besides `global.css` with colour literals.

## 7. States, motion, feedback

- Every data view implements four states: **loading** (skeleton), **empty**, **error** (what failed + retry),
  **offline/stale** (cached data + age). A screen is not done until all four exist.
- Stale data: values older than 2 minutes show their age; older than 15 minutes are dimmed.
- Motion (D-027; all of it in `src/lib/motion.ts`, transform and opacity only, on the UI thread):
  - *Row → token screen:* the token icon, the symbol, the grade chip and the two amounts are shared elements
    (Reanimated shared element transitions) and travel between the row and the token screen — the icon into the
    hero's arc, the symbol and amounts onto the hero's, the chip into the title bar — 420 ms on a long-tailed
    curve, while the screens cross-fade. Back plays it in reverse. Elements that change size on the way (all but
    the chip) are scaled, not resized (`sharedScaleMove`): a drawing or a line of text does not follow a resize.
  - *Sections rise in:* blocks of a screen fade up 14 dp, 360 ms, 45 ms apart (`enterUp(index)`); footers fade
    (`enterFade`). A container a shared element lands in is never faded — the element would fade with it.
  - *Exit meter:* the bar grows from the left once, 700 ms. The token screen's arc appears from the left in the
    same time: a cover in the track's colour turns away around the circle's centre (a transform; nothing is
    redrawn).
  - *Token hero:* the icon's move into the title bar and the title's fade follow the scroll offset.
  - *Screens:* tabs and token cross-fade; Exit, Sign in and developer screens slide from the right; the alarm
    rises from the bottom. The one attention-seeking animation is the alarm pulse.
  - *Rolling exit value (D-054):* the exit value on the portfolio header and the token screen rolls its digits
    into place when it first shows and when it changes — each column a strip of 0–9 sliding behind a clip, 900 ms,
    columns 35 ms apart (`RollingMoney`). Nowhere else; other numbers never count up.
  - Honour Reduce Motion (Reanimated skips the above; the pulse and meter check it themselves).
- Glass (D-027, D-038, D-039): **progressive blur** on what floats over scrolling content — the tab bar, the
  header of every screen, and the token screen's sticky action bar. The blur grows steadily from nothing where the
  bar meets the content to its strongest at the screen edge, under a fading tint of the page colour; it starts
  28 dp before the bar and has no visible edge (`GlassBar`). Never on cards.
- Headers follow the scroll (D-039). At rest a header has no glass. Over the first 24 dp of scrolling the glass
  fades in; on tab screens the screen's name then appears small under the status bar as the large title leaves
  (`TabScreen`). All of it runs on the UI thread from the scroll offset (`useScrollY`).
- Heavy screens draw in two steps: what is visible first, the rest ~240 ms later (`useDeferredMount`), so a
  screen opens fast and the transition is not competing with layout work.
- Haptics: light on primary actions, notification-warning on the alarm, success on a completed exit.
- Toasts for transient results; dialogs only for destructive or irreversible confirmations.

## 8. Copy rules

- Plain words: "sell side liquidity", not "quote reserve depth". Explain jargon once, in a bottom sheet from an ⓘ icon.
- Exit value is always **estimated**. Use "about", "estimated", "based on pool liquidity". Never "real", "true", "guaranteed".
- Never give advice: no "you should sell". State facts and offer the action.
- Errors say what happened and what to do: "The wallet did not respond. Open your wallet app and try again."
- All user-facing strings live in `src/lib/copy.ts` or a feature's `*-copy.ts` file — not inline in JSX.

## 9. Attribution (hackathon requirement)

`<CoinGeckoAttribution />` renders **"Data by Coingecko API"**, linking to
`https://www.coingecko.com/en/api/?utm_source=exit&utm_medium=referral`, in `text-xs text-muted`.
It appears at the bottom of every screen that shows CoinGecko data (Welcome, Portfolio, Token detail, Exit,
Alarm, widget footer where space allows) and in Settings → About. Do not alter the CoinGecko logo if one is used,
and do not imply partnership or endorsement.

## 10. Accessibility

- Text contrast ≥ 4.5:1 on its surface; chips ≥ 3:1.
- `maxFontSizeMultiplier: 1.5` (provider config); layouts must survive it.
- Every icon-only control has an `accessibilityLabel`. Rows read as one sentence
  ("WIF, exit value 1,240 dollars, paper value 1,900 dollars, Trapped").

## 11. Brand assets (created in Phase 6.2)

App icon 512 × 512 (no transparency), adaptive icon foreground/background, notification small icon
(monochrome), splash, dApp Store banner 1200 × 600, 4–8 screenshots at ≥ 1080 px wide.
Mark: a door ajar / exit-sign glyph in accent green on the app background.

As built (D-056): the owner's mark — a rounded block with the door left open on its left side — drawn once in
`mobile/assets/brand/exit-mark.svg` (36 × 36, even-odd fill) and in code as `EXIT_MARK_PATH`
(`src/lib/exit-mark.ts`; a test keeps the two equal). `scripts/build-brand.mjs` renders every picture from it with
headless Chrome:

| File | Size | What |
|---|---|---|
| `mobile/assets/images/icon.png`, `docs/brand/icon-512.png` | 1024, 512 | lime mark (50 %) on the midnight room |
| `android-icon-foreground` / `-background` / `-monochrome.png` | 1024 | adaptive icon; mark at 38 % so a round mask never cuts it |
| `notification-icon.png` | 96 | white mark, status bar (expo-notifications and the alarm service) |
| `splash-icon.png` | 512 | lime mark alone on the splash background |
| `mobile/assets/images/favicon.png`, `api/src/assets/favicon.png` | 48, 192 | web favicon; the icon wallets show at connect |
| `docs/brand/banner-1200x600.png`, `docs/brand/feature-graphic-1024x500.png` | | dApp Store banner, Play-style feature graphic |
| `docs/screenshots/store/*.png` | 1080 × 1920 | phone screenshot under a heading and one line of text |

In the app the mark is `ShellUiExitMark` (Welcome, Introduction) and the widget's `MARK_SVG`.
