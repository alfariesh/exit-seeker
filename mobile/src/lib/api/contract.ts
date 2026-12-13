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
