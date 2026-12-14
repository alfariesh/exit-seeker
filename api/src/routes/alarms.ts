import { Hono } from 'hono'

import {
  ALARM_HISTORY_LIMIT,
  ALARM_SNOOZE_SECONDS,
  ALARM_TESTS_PER_MINUTE,
  ALARM_WRITES_PER_MINUTE,
  AUTHED_READS_PER_MINUTE,
} from '../config/constants'
import {
  type AlarmHistoryResponse,
  type AlarmRule,
  alarmRuleCreateSchema,
  alarmRuleUpdateSchema,
  type AlarmRulesResponse,
  type AlarmTestResponse,
} from '../contract'
import {
  deleteRule,
  firstArmedToken,
  insertRule,
  listAlarmEvents,
  readRule,
  readRuleState,
  type RuleState,
  snoozeRule,
  toAlarmRule,
  updateRule,
} from '../db/alarm-rules'
import {
  capacityFailure,
  MAX_ARMED_TOKENS,
  type RuleFailure,
  slotFailure,
  thresholdFailure,
} from '../domain/alarm-rules'
import { pushData, testAlarmContent } from '../domain/push-payload'
import { isAlwaysLiquid } from '../domain/known-mints'
import { isSolanaAddress } from '../domain/solana-address'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { requireSession, type SessionVariables } from '../lib/session'
import { positionFor } from '../services/alarm-position'
import { fcmConfigFrom, FcmError } from '../services/fcm'
import { deliverToWallet } from '../services/push'

// Alarm rules, history, snooze and the test push (DATA.md §6). Every route is for the session wallet only
// (ARCHITECTURE.md §10).
export const alarmRoutes = new Hono<{ Bindings: Env; Variables: SessionVariables }>()

const readLimiter = new FixedWindowLimiter(AUTHED_READS_PER_MINUTE, 60_000)
const writeLimiter = new FixedWindowLimiter(ALARM_WRITES_PER_MINUTE, 60_000)
const testLimiter = new FixedWindowLimiter(ALARM_TESTS_PER_MINUTE, 60_000)

function checkLimit(limiter: FixedWindowLimiter, wallet: string, setHeader: (n: string, v: string) => void): void {
  const retryAfter = limiter.hit(wallet, Date.now())
  if (retryAfter > 0) {
    setHeader('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }
}

async function jsonBody(req: { json: () => Promise<unknown> }): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    throw new AppError(400, 'invalid_request', 'Expected a JSON body.')
  }
}

function fail(failure: RuleFailure | null): void {
  if (failure) throw new AppError(failure.status, failure.code, failure.message)
}

function slotsOf(state: RuleState) {
  return new Set(state.rows.map((r) => r.mint))
}

function requireWallet(state: RuleState): number {
  // A valid token for a wallet we have no row for (data was reset): ask for a fresh sign-in, as GET /me does.
  if (state.slotLimit === null) throw new AppError(401, 'unauthorized', 'Sign in to continue.')
  return state.slotLimit
}

function nowSec(): number {
  return Math.floor(Date.now() / 1000)
}

// GET /v1/alarms 🔒 — the wallet's rules and its slot count.
alarmRoutes.get('/', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(readLimiter, wallet, (n, v) => c.header(n, v))
  const state = await readRuleState(c.env.DB, wallet)
  const slotLimit = requireWallet(state)
  const now = nowSec()
  const body: AlarmRulesResponse = {
    rules: state.rows.map((row) => toAlarmRule(row, now)),
    slotLimit,
    slotsUsed: slotsOf(state).size,
  }
  return c.json(body)
})

// GET /v1/alarms/history 🔒 — fired alarms, newest first; simulated ones carry `simulated: true`.
alarmRoutes.get('/history', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(readLimiter, wallet, (n, v) => c.header(n, v))
  const body: AlarmHistoryResponse = { events: await listAlarmEvents(c.env.DB, wallet, ALARM_HISTORY_LIMIT) }
  return c.json(body)
})

// POST /v1/alarms/:id/snooze 🔒 — quiet for 15 minutes; the rule stays armed.
alarmRoutes.post('/:id/snooze', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(writeLimiter, wallet, (n, v) => c.header(n, v))
  const id = c.req.param('id')
  const now = nowSec()
  if (!(await snoozeRule(c.env.DB, wallet, id, now + ALARM_SNOOZE_SECONDS))) {
    throw new AppError(404, 'rule_not_found', 'This alarm does not exist any more.')
  }
  const row = await readRule(c.env.DB, wallet, id)
  if (!row) throw new AppError(404, 'rule_not_found', 'This alarm does not exist any more.')
  return c.json(toAlarmRule(row, now))
})

// POST /v1/alarms 🔒 — arm one rule. A slot is one token; the watcher has room for MAX_ARMED_TOKENS tokens.
alarmRoutes.post('/', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(writeLimiter, wallet, (n, v) => c.header(n, v))
  const parsed = alarmRuleCreateSchema.safeParse(await jsonBody(c.req))
  if (!parsed.success) {
    throw new AppError(400, 'invalid_request', 'Expected a token, a rule type, a threshold, a window and a level.')
  }
  const input = parsed.data
  if (!isSolanaAddress(input.mint)) throw new AppError(400, 'invalid_mint', 'That is not a valid Solana token address.')
  // SOL and the stablecoins are what a sale pays out: there is no exit pool to watch for them, so a rule on one
  // would look armed and never fire.
  if (isAlwaysLiquid(input.mint)) {
    throw new AppError(
      400,
      'not_alarmable',
      'Alarms watch tokens you would sell. SOL and the stablecoins are what a sale pays out, so they have none.',
    )
  }
  fail(thresholdFailure(input.thresholdPct))
  const enabled = input.enabled ?? true

  const state = await readRuleState(c.env.DB, wallet)
  const slotLimit = requireWallet(state)
  if (state.rows.some((r) => r.mint === input.mint && r.type === input.type)) {
    throw new AppError(409, 'rule_exists', 'This token already has this alarm. Change it instead.')
  }
  fail(slotFailure({ walletMints: slotsOf(state), slotLimit }, input.mint))
  if (enabled) fail(capacityFailure(state, input.mint))

  // Only after the cheap checks: this may cost a CoinGecko credit.
  const position = await positionFor(c.env, wallet, input.mint)
  const now = nowSec()
  const id = crypto.randomUUID()
  const inserted = await insertRule(
    c.env.DB,
    {
      id,
      wallet,
      mint: input.mint,
      symbol: position.symbol,
      type: input.type,
      thresholdPct: input.thresholdPct,
      windowMin: input.windowMin,
      level: input.level,
      enabled,
      balance: position.balance,
      createdAt: now,
    },
    MAX_ARMED_TOKENS,
  )
  if (!inserted) {
    // Another request took the slot or the last place meanwhile: explain with fresh numbers.
    const fresh = await readRuleState(c.env.DB, wallet)
    if (fresh.rows.some((r) => r.mint === input.mint && r.type === input.type)) {
      throw new AppError(409, 'rule_exists', 'This token already has this alarm. Change it instead.')
    }
    fail(slotFailure({ walletMints: slotsOf(fresh), slotLimit: requireWallet(fresh) }, input.mint))
    fail(capacityFailure(fresh, input.mint))
    throw new AppError(409, 'conflict', 'The alarm could not be saved. Try again.')
  }
  const rule: AlarmRule = {
    id,
    mint: input.mint,
    symbol: position.symbol,
    type: input.type,
    thresholdPct: input.thresholdPct,
    windowMin: input.windowMin,
    level: input.level,
    enabled,
    snoozedUntil: null,
  }
  return c.json(rule, 201)
})

// PUT /v1/alarms/:id 🔒 — change threshold, window, level or on/off. The position snapshot is refreshed too.
alarmRoutes.put('/:id', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(writeLimiter, wallet, (n, v) => c.header(n, v))
  const id = c.req.param('id')
  const parsed = alarmRuleUpdateSchema.safeParse(await jsonBody(c.req))
  if (!parsed.success) {
    throw new AppError(400, 'invalid_request', 'Expected a threshold, a window, a level or an on/off value.')
  }
  const current = await readRule(c.env.DB, wallet, id)
  if (!current) throw new AppError(404, 'rule_not_found', 'This alarm does not exist any more.')
  const patch = parsed.data
  const thresholdPct = patch.thresholdPct ?? current.threshold_pct
  fail(thresholdFailure(thresholdPct))
  const enabled = patch.enabled ?? current.enabled === 1
  const turningOn = enabled && current.enabled !== 1
  if (turningOn) fail(capacityFailure(await readRuleState(c.env.DB, wallet), current.mint))

  let balance: string | null | undefined
  try {
    balance = (await positionFor(c.env, wallet, current.mint)).balance ?? undefined
  } catch {
    // Keep the stored snapshot; an edit must not fail because market data is down.
    balance = undefined
  }
  const change = {
    thresholdPct,
    windowMin: patch.windowMin ?? current.window_min,
    level: patch.level ?? current.level,
    enabled,
    balance,
  }
  const updated = await updateRule(c.env.DB, wallet, id, current.mint, change, MAX_ARMED_TOKENS)
  if (!updated) {
    if (!(await readRule(c.env.DB, wallet, id))) {
      throw new AppError(404, 'rule_not_found', 'This alarm does not exist any more.')
    }
    fail(capacityFailure(await readRuleState(c.env.DB, wallet), current.mint))
    throw new AppError(409, 'conflict', 'The alarm could not be saved. Try again.')
  }
  const row = await readRule(c.env.DB, wallet, id)
  if (!row) throw new AppError(404, 'rule_not_found', 'This alarm does not exist any more.')
  return c.json(toAlarmRule(row, nowSec()))
})

// DELETE /v1/alarms/:id 🔒 — removing the last rule of a token frees its slot.
alarmRoutes.delete('/:id', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(writeLimiter, wallet, (n, v) => c.header(n, v))
  const deleted = await deleteRule(c.env.DB, wallet, c.req.param('id'))
  if (!deleted) throw new AppError(404, 'rule_not_found', 'This alarm does not exist any more.')
  return c.body(null, 204)
})

// POST /v1/alarms/test 🔒 — a real push through FCM to every phone of the wallet, at alarm level.
alarmRoutes.post('/test', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(testLimiter, wallet, (n, v) => c.header(n, v))
  const config = fcmConfigFrom(c.env)
  if (!config) {
    console.error(JSON.stringify({ msg: 'fcm_not_configured' }))
    throw new AppError(503, 'push_unavailable', 'Alarms cannot be sent right now. Try again later.')
  }
  const token = await firstArmedToken(c.env.DB, wallet)
  const content = testAlarmContent({
    eventId: crypto.randomUUID(),
    mint: token?.mint ?? null,
    symbol: token?.symbol ?? null,
    firedAt: new Date().toISOString(),
  })
  const data = pushData(content)
  // The test is always alarm level, which always has a channel.
  if (!data) throw new Error('test alarm has no channel')

  let result
  try {
    result = await deliverToWallet(c.env.DB, config, wallet, data)
  } catch (err) {
    if (!(err instanceof FcmError)) throw err
    console.error(JSON.stringify({ msg: 'fcm_unusable', kind: err.kind }))
    throw new AppError(503, 'push_unavailable', 'Alarms cannot be sent right now. Try again later.')
  }
  if (result.devices === 0) {
    throw new AppError(409, 'no_devices', 'Turn on notifications in Exit on this phone first.')
  }
  if (result.delivered === 0 && result.failed > 0) {
    throw new AppError(502, 'push_failed', 'The test alarm could not be sent. Try again in a minute.')
  }
  const body: AlarmTestResponse = { devices: result.devices, delivered: result.delivered, removed: result.removed }
  return c.json(body)
})
