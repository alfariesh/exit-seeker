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
