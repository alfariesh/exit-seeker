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
