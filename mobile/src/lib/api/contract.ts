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
