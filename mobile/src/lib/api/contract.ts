// GENERATED FILE — do not edit. Source: api/src/contract.ts
// Regenerate with `npm run sync:contract` in api/.
// The API contract (DATA.md §6). Source of truth for request and response shapes.
// `npm run sync:contract` copies this file to mobile/src/lib/api/contract.ts — keep it free of
// imports other than zod, so the copy compiles in the app.
import { z } from 'zod'

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
})
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>

export const healthResponseSchema = z.object({
  ok: z.boolean(),
  pollerLastRunAt: z.string().nullable(),
  creditsRemaining: z.number().optional(),
})
export type HealthResponse = z.infer<typeof healthResponseSchema>

// Sign-In-With-Solana payload built by the server (POST /auth/siws/nonce). The app hands it to the wallet's
// `signIn` unchanged; the wallet chooses the account, so there is no `address` here.
export const siwsPayloadSchema = z.object({
  domain: z.string(),
  uri: z.string(),
  statement: z.string(),
  nonce: z.string(),
  issuedAt: z.string(),
  expirationTime: z.string(),
  version: z.string(),
  chainId: z.string(),
})
export type SiwsPayload = z.infer<typeof siwsPayloadSchema>

export const siwsNonceResponseSchema = z.object({ payload: siwsPayloadSchema })
export type SiwsNonceResponse = z.infer<typeof siwsNonceResponseSchema>

// POST /auth/siws/verify. `signedMessage` and `signature` are the wallet's bytes in standard base64; the server
// verifies the signature over exactly these bytes and reads the fields from that text (D-021).
export const siwsVerifyRequestSchema = z.object({
  address: z.string().min(32).max(44),
  signedMessage: z.string().min(1).max(4096),
  signature: z.string().min(1).max(200),
  nonce: z.string().min(8).max(64),
})
export type SiwsVerifyRequest = z.infer<typeof siwsVerifyRequestSchema>

// GET /me and the `wallet` of a new session.
export const meSchema = z.object({
  address: z.string(),
  skrName: z.string().nullable(),
  isSeeker: z.boolean(),
  slotLimit: z.number().int(),
  slotsUsed: z.number().int(),
})
export type Me = z.infer<typeof meSchema>

// GET /names/:name — a `.skr` name and the wallet that owns it now (watch mode, D-047).
export const skrNameResponseSchema = z.object({
  name: z.string(),
  address: z.string(),
})
export type SkrNameResponse = z.infer<typeof skrNameResponseSchema>

export const sessionResponseSchema = z.object({
  token: z.string(),
  expiresAt: z.string(),
  wallet: meSchema,
})
export type SessionResponse = z.infer<typeof sessionResponseSchema>

// Liquidity grade of a holding (DATA.md §3 "Grades"). `unpriced` is not a grade but shares the field.
export const gradeSchema = z.enum(['liquid', 'thin', 'tight', 'trapped', 'no_exit', 'unpriced'])
export type Grade = z.infer<typeof gradeSchema>

// One token position in a wallet (DATA.md §6). Money fields are USD numbers rounded by the backend; the balance
// stays a decimal string so no precision is lost. No alarm state here: the response is public and cached.
export const holdingSchema = z.object({
  mint: z.string(),
  symbol: z.string(),
  name: z.string(),
  iconUrl: z.string().nullable(),
  decimals: z.number().int(),
  balance: z.string(),
  priceUsd: z.number().nullable(),
  paperValueUsd: z.number().nullable(),
  exitValueUsd: z.number().nullable(),
  gapPct: z.number().nullable(),
  gapUsd: z.number().nullable(),
  grade: gradeSchema,
  change24hPct: z.number().nullable(),
})
export type Holding = z.infer<typeof holdingSchema>

export const portfolioSchema = z.object({
  address: z.string(),
  paperTotalUsd: z.number(),
  exitTotalUsd: z.number(),
  gapPct: z.number().nullable(),
  gapUsd: z.number().nullable(),
  holdings: z.array(holdingSchema),
  dustHiddenCount: z.number().int(),
  updatedAt: z.string(),
  source: z.enum(['live', 'cache']),
})
export type Portfolio = z.infer<typeof portfolioSchema>

// Query of GET /wallets/:address/portfolio. Dust (priced holdings under $1) is left out unless `includeDust` is
// set; `dustHiddenCount` says how many were left out. Totals always count every priced holding.
export const portfolioQuerySchema = z.object({
  includeDust: z.enum(['0', '1', 'true', 'false']).optional(),
})
export type PortfolioQuery = z.infer<typeof portfolioQuerySchema>

// GET /sample-wallets (DATA.md §6, §8): curated public wallets a judge with an empty wallet can open read only.
// `note` describes what the wallet holds, never who owns it.
export const sampleWalletSchema = z.object({
  address: z.string(),
  label: z.string(),
  note: z.string(),
})
export type SampleWallet = z.infer<typeof sampleWalletSchema>

export const sampleWalletsResponseSchema = z.object({ wallets: z.array(sampleWalletSchema) })
export type SampleWalletsResponse = z.infer<typeof sampleWalletsResponseSchema>

// GET /tokens/:mint (DATA.md §3 Level 1, §4, §6). How sure the exit estimate is: it follows the weakest pool model
// that carries a real share of the sell (D-033).
export const confidenceSchema = z.enum(['high', 'medium', 'low'])
export type Confidence = z.infer<typeof confidenceSchema>

// How the exit value was reached: Level 1 over the token's pools, the Level-0 fallback, or a special case.
export const exitMethodSchema = z.enum(['level1', 'level0', 'known_liquid', 'no_liquidity', 'honeypot', 'unpriced'])
export type ExitMethod = z.infer<typeof exitMethodSchema>

// How a pool is modelled (DATA.md §3, `dex-models.ts`).
export const poolModelSchema = z.enum(['constant_product', 'bonding_curve', 'concentrated'])
export type PoolModel = z.infer<typeof poolModelSchema>

export const signalIdSchema = z.enum([
  'liquidity',
  'sell_pressure',
  'holders_top10',
  'your_rank',
  'mint_authority',
  'freeze_authority',
  'honeypot',
  'trust_score',
  'dev_holding',
])
export type SignalId = z.infer<typeof signalIdSchema>

export const signalToneSchema = z.enum(['good', 'neutral', 'warn', 'bad'])
export type SignalTone = z.infer<typeof signalToneSchema>

// A door signal (DATA.md §4): a fact with a tone. The app owns the sentence; `params` fill its template.
export const tokenSignalSchema = z.object({
  id: signalIdSchema,
  tone: signalToneSchema,
  value: z.number().nullable(),
  params: z.record(z.string(), z.union([z.number(), z.boolean(), z.null()])),
})
export type TokenSignal = z.infer<typeof tokenSignalSchema>

// One of the token's largest pools by reserve (up to five). `sellSideUsd` is the other side of the pool — what a
// seller of this token can take out; `sharePct` is the part of a sell routed here (by `sellSideUsd`).
export const tokenPoolSchema = z.object({
  address: z.string(),
  dexId: z.string(),
  dexName: z.string(),
  pairLabel: z.string(),
  model: poolModelSchema,
  confidence: confidenceSchema,
  reserveUsd: z.number().nullable(),
  sellSideUsd: z.number().nullable(),
  sharePct: z.number().nullable(),
  volume24hUsd: z.number().nullable(),
})
export type TokenPool = z.infer<typeof tokenPoolSchema>

// The viewed wallet's position in the token, valued with the Level-1 estimate.
export const tokenPositionSchema = z.object({
  balance: z.string(),
  paperValueUsd: z.number().nullable(),
  exitValueUsd: z.number().nullable(),
  gapPct: z.number().nullable(),
  gapUsd: z.number().nullable(),
})
export type TokenPosition = z.infer<typeof tokenPositionSchema>

// The wallet's profit and loss on this token (E2). Every field can be unknown; the block is null when CoinGecko
// has no record of the wallet trading it.
export const tokenPnlSchema = z.object({
  realizedUsd: z.number().nullable(),
  unrealizedUsd: z.number().nullable(),
  unrealizedPct: z.number().nullable(),
  costBasisUsd: z.number().nullable(),
  averageBuyPriceUsd: z.number().nullable(),
  buyCount: z.number().int().nullable(),
  sellCount: z.number().int().nullable(),
})
export type TokenPnl = z.infer<typeof tokenPnlSchema>

// Parts of the response that each depend on one upstream call. When a call fails, its part is listed here and
// left empty; the rest of the response is still served (ROADMAP 2.3).
export const tokenBlockSchema = z.enum(['token', 'pools', 'security', 'holders', 'pnl', 'position'])
export type TokenBlock = z.infer<typeof tokenBlockSchema>

export const tokenDetailSchema = z.object({
  mint: z.string(),
  symbol: z.string(),
  name: z.string(),
  iconUrl: z.string().nullable(),
  priceUsd: z.number().nullable(),
  change24hPct: z.number().nullable(),
  /** The wallet asked about with `?wallet=`, or null. */
  wallet: z.string().nullable(),
  /** Null when no wallet was given or the wallet does not hold the token. */
  position: tokenPositionSchema.nullable(),
  /** The position's grade; without a position only `no_exit` and `unpriced` can be said of the token itself. */
  grade: gradeSchema.nullable(),
  confidence: confidenceSchema.nullable(),
  method: exitMethodSchema.nullable(),
  signals: z.array(tokenSignalSchema),
  pools: z.array(tokenPoolSchema),
  pnl: tokenPnlSchema.nullable(),
  unavailable: z.array(tokenBlockSchema),
  /** Time of the oldest market data the exit value rests on. */
  updatedAt: z.string(),
})
export type TokenDetail = z.infer<typeof tokenDetailSchema>

export const tokenDetailQuerySchema = z.object({ wallet: z.string().optional() })
export type TokenDetailQuery = z.infer<typeof tokenDetailQuerySchema>

// GET /tokens/:mint/chart?range=24h|7d (E8): USD close prices, oldest first; `t` is Unix milliseconds.
export const chartRangeSchema = z.enum(['24h', '7d'])
export type ChartRange = z.infer<typeof chartRangeSchema>

export const chartPointSchema = z.object({ t: z.number(), priceUsd: z.number() })
export type ChartPoint = z.infer<typeof chartPointSchema>

export const tokenChartSchema = z.object({
  mint: z.string(),
  range: chartRangeSchema,
  points: z.array(chartPointSchema),
  updatedAt: z.string(),
})
export type TokenChart = z.infer<typeof tokenChartSchema>

export const tokenChartQuerySchema = z.object({ range: chartRangeSchema.optional() })
export type TokenChartQuery = z.infer<typeof tokenChartQuerySchema>

export const alarmLevelSchema = z.enum(['silent', 'push', 'alarm'])
export type AlarmLevel = z.infer<typeof alarmLevelSchema>

export const alarmRuleTypeSchema = z.enum(['liquidity_drop', 'exit_gap', 'price_drop'])
export type AlarmRuleType = z.infer<typeof alarmRuleTypeSchema>

export const alarmRuleSchema = z.object({
  id: z.string(),
  mint: z.string(),
  symbol: z.string(),
  type: alarmRuleTypeSchema,
  thresholdPct: z.number(),
  windowMin: z.union([z.literal(5), z.literal(15), z.literal(60)]),
  level: alarmLevelSchema,
  enabled: z.boolean(),
  snoozedUntil: z.string().nullable(),
})
export type AlarmRule = z.infer<typeof alarmRuleSchema>

export const alarmEventSchema = z.object({
  id: z.string(),
  ruleId: z.string(),
  mint: z.string(),
  symbol: z.string(),
  headline: z.string(),
  speech: z.string(),
  paperValueUsd: z.number().nullable(),
  exitValueUsd: z.number().nullable(),
  level: alarmLevelSchema,
  simulated: z.boolean(),
  firedAt: z.string(),
})
export type AlarmEvent = z.infer<typeof alarmEventSchema>

export const alarmWindowSchema = z.union([z.literal(5), z.literal(15), z.literal(60)])
export type AlarmWindow = z.infer<typeof alarmWindowSchema>

// Rule thresholds are whole or decimal percents; the backend checks the range for each type.
const thresholdPctSchema = z.number().finite()

// POST /alarms 🔒 — arm one rule for one token. The symbol and the position snapshot are filled in by the backend.
export const alarmRuleCreateSchema = z.object({
  mint: z.string().min(32).max(44),
  type: alarmRuleTypeSchema,
  thresholdPct: thresholdPctSchema,
  windowMin: alarmWindowSchema,
  level: alarmLevelSchema,
  enabled: z.boolean().optional(),
})
export type AlarmRuleCreate = z.infer<typeof alarmRuleCreateSchema>

// PUT /alarms/:id 🔒 — change any of these; the token and the rule type stay as they are.
export const alarmRuleUpdateSchema = z
  .object({
    thresholdPct: thresholdPctSchema.optional(),
    windowMin: alarmWindowSchema.optional(),
    level: alarmLevelSchema.optional(),
    enabled: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: 'Nothing to change.' })
export type AlarmRuleUpdate = z.infer<typeof alarmRuleUpdateSchema>

// GET /alarms 🔒. A slot is one token, whatever number of rules it has (PRODUCT.md §6.5).
export const alarmRulesResponseSchema = z.object({
  rules: z.array(alarmRuleSchema),
  slotLimit: z.number().int(),
  slotsUsed: z.number().int(),
})
export type AlarmRulesResponse = z.infer<typeof alarmRulesResponseSchema>

// POST /devices 🔒 — the phone's FCM registration token. Registering it again moves it to the session wallet.
export const deviceRegisterSchema = z.object({
  fcmToken: z.string().min(20).max(4096),
  model: z.string().max(100).optional(),
  appVersion: z.string().max(40).optional(),
})
export type DeviceRegister = z.infer<typeof deviceRegisterSchema>

export const deviceResponseSchema = z.object({ id: z.string() })
export type DeviceResponse = z.infer<typeof deviceResponseSchema>

// POST /alarms/test 🔒 — a real push through the whole path to every phone of the session wallet.
export const alarmTestResponseSchema = z.object({
  devices: z.number().int(),
  delivered: z.number().int(),
  removed: z.number().int(),
})
export type AlarmTestResponse = z.infer<typeof alarmTestResponseSchema>

// GET /alarms/history 🔒 — fired alarms of the session wallet, newest first (50).
export const alarmHistoryResponseSchema = z.object({ events: z.array(alarmEventSchema) })
export type AlarmHistoryResponse = z.infer<typeof alarmHistoryResponseSchema>

// POST /admin/simulate — admin only (`Authorization: Bearer ADMIN_TOKEN`). Feeds a synthetic reading of an armed
// token's pools through the real rules and alarm path; every event it causes is labelled "simulated".
export const simulationKindSchema = z.enum(['drain', 'dump'])
export type SimulationKind = z.infer<typeof simulationKindSchema>
export const adminSimulateRequestSchema = z.object({
  wallet: z.string().min(32).max(44),
  mint: z.string().min(32).max(44),
  /** How far liquidity (drain) or price (dump) falls, in percent. Default 60. */
  dropPct: z.number().min(1).max(99).optional(),
  kind: simulationKindSchema.optional(),
})
export type AdminSimulateRequest = z.infer<typeof adminSimulateRequestSchema>

export const simulationOutcomeSchema = z.enum([
  'fired',
  'needs_confirmation',
  'not_triggered',
  'unknown',
  'no_position',
])
export const adminSimulateResponseSchema = z.object({
  simulated: z.literal(true),
  results: z.array(
    z.object({
      ruleId: z.string(),
      type: alarmRuleTypeSchema,
      outcome: simulationOutcomeSchema,
      eventId: z.string().nullable(),
      headline: z.string().nullable(),
      devices: z.number().int(),
      delivered: z.number().int(),
    }),
  ),
})
export type AdminSimulateResponse = z.infer<typeof adminSimulateResponseSchema>

// The `body` field of an alarm push (DATA.md §7), sent as a JSON string inside the FCM data. `type: 'test'` is a
// test alarm from POST /alarms/test; it has a token only when the wallet has an armed rule.
export const pushBodySchema = z.object({
  type: z.enum(['alarm', 'test']),
  eventId: z.string(),
  // The rule that fired, so the notification's Snooze can pause it (Phase 4.4). Null for a test alarm; absent in
  // pushes sent before 4.4.
  ruleId: z.string().nullable().optional(),
  level: alarmLevelSchema,
  mint: z.string().nullable(),
  symbol: z.string().nullable(),
  speech: z.string(),
  paperValueUsd: z.number().nullable(),
  exitValueUsd: z.number().nullable(),
  firedAt: z.string(),
  simulated: z.boolean(),
})
export type PushBody = z.infer<typeof pushBodySchema>

// Exit swaps (ARCHITECTURE.md §6, D-036). Amounts the app shows are decimal strings computed by the backend; raw
// amounts are integer strings in the token's smallest unit. Money is USD numbers rounded by the backend.

// What an exit pays out (DESIGN.md §6.5). The backend maps these to their mints; nothing else can be asked for.
export const exitOutputSchema = z.enum(['USDC', 'SOL'])
export type ExitOutput = z.infer<typeof exitOutputSchema>

// The share of the position an exit sells (DESIGN.md §6.5 `PercentPicker`).
export const exitPercentSchema = z.union([z.literal(25), z.literal(50), z.literal(100)])
export type ExitPercent = z.infer<typeof exitPercentSchema>

// POST /exits/quote 🔒 — the seller is always the session wallet. Exactly one of `amountRaw` and `percent`: with
// `percent` the backend takes that share of the wallet's on-chain balance, so the app never works out an amount.
export const exitQuoteRequestSchema = z
  .object({
    mint: z.string().min(32).max(44),
    output: exitOutputSchema,
    /** Integer string in the token's smallest unit, greater than zero. */
    amountRaw: z
      .string()
      .regex(/^\d{1,30}$/)
      .optional(),
    percent: exitPercentSchema.optional(),
  })
  .refine((body) => (body.amountRaw === undefined) !== (body.percent === undefined), {
    message: 'Give either amountRaw or percent.',
  })
export type ExitQuoteRequest = z.infer<typeof exitQuoteRequestSchema>

// One leg of the route as the aggregator planned it: `percent` is the share of that leg's input sent through it.
export const exitRouteStepSchema = z.object({
  label: z.string(),
  inputMint: z.string(),
  outputMint: z.string(),
  percent: z.number(),
})
export type ExitRouteStep = z.infer<typeof exitRouteStepSchema>

export const exitFeesSchema = z.object({
  /** The aggregator's total fee rate (Jupiter's; Exit adds none). */
  aggregatorBps: z.number(),
  /** Estimate: the aggregator fee rate applied to the paper value of what is sold. */
  aggregatorUsd: z.number().nullable(),
  /** Network fees the seller pays (signature, priority, account rent), in SOL. "0" when someone else pays. */
  networkSol: z.string(),
  networkUsd: z.number().nullable(),
  /** aggregatorUsd + networkUsd; null when either is unknown. */
  totalUsd: z.number().nullable(),
  /** True when the network fees are paid by someone other than the seller. */
  gasless: z.boolean(),
})
export type ExitFees = z.infer<typeof exitFeesSchema>

export const exitQuoteSchema = z.object({
  /** Pass to POST /exits/submit with the signed transaction. */
  requestId: z.string(),
  mint: z.string(),
  output: exitOutputSchema,
  inAmount: z.string(),
  inAmountRaw: z.string(),
  /** "You receive": the expected amount, after the aggregator fee, before slippage. */
  outAmount: z.string(),
  outAmountRaw: z.string(),
  /** The least the sale may pay out; below it the transaction fails and nothing is sold. */
  minOutAmount: z.string(),
  minOutAmountRaw: z.string(),
  /** The aggregator's USD value of what is sold, and of what is received. */
  paperValueUsd: z.number().nullable(),
  receiveUsd: z.number().nullable(),
  gapUsd: z.number().nullable(),
  gapPct: z.number().nullable(),
  /** Price impact in percent; positive means the sale moves the price against the seller. */
  priceImpactPct: z.number().nullable(),
  slippageBps: z.number(),
  fees: exitFeesSchema,
  router: z.string(),
  route: z.array(exitRouteStepSchema),
  /** The unsigned transaction exactly as the aggregator built it (base64). The app never edits it. */
  transaction: z.string(),
  transactionVersion: z.union([z.literal('legacy'), z.literal(0)]),
  quotedAt: z.string(),
  /** After this the app asks for a new quote before signing (20 s, or sooner when the aggregator says so). */
  expiresAt: z.string(),
})
export type ExitQuote = z.infer<typeof exitQuoteSchema>

// POST /exits/submit 🔒 — the signed transaction must carry the session wallet's signature.
export const exitSubmitRequestSchema = z.object({
  requestId: z.string().min(1).max(128),
  signedTransaction: z.string().min(1).max(4096),
})
export type ExitSubmitRequest = z.infer<typeof exitSubmitRequestSchema>

// `confirmed` is the only success. `pending`: the aggregator did not answer in time; poll GET /exits/:signature.
export const exitStatusValueSchema = z.enum(['confirmed', 'failed', 'pending', 'not_found'])
export type ExitStatusValue = z.infer<typeof exitStatusValueSchema>

export const exitFailureSchema = z.object({ code: z.string(), message: z.string() })
export type ExitFailure = z.infer<typeof exitFailureSchema>

export const exitSubmitResponseSchema = z.object({
  /** Null only when the transaction id cannot be known (the aggregator pays the fees and did not answer). */
  signature: z.string().nullable(),
  status: exitStatusValueSchema,
  /** What reached the wallet, as a decimal string, when the aggregator reported it. */
  receivedAmount: z.string().nullable(),
  failure: exitFailureSchema.nullable(),
})
export type ExitSubmitResponse = z.infer<typeof exitSubmitResponseSchema>

// GET /exits/:signature 🔒 — on-chain status of a submitted exit.
export const exitStatusSchema = z.object({
  signature: z.string(),
  status: exitStatusValueSchema,
  failure: exitFailureSchema.nullable(),
})
export type ExitStatus = z.infer<typeof exitStatusSchema>
