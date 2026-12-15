import type { Transaction } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

import type { ExitFailure, ExitOutput, ExitPercent, ExitQuote, ExitStatusValue } from '@/lib/api/contract'
import { waitForForeground } from '@/lib/foreground'
import { queryClient } from '@/lib/query-client'
import { queryKeys } from '@/lib/query-keys'
import { useNow } from '@/lib/use-now'
import { apiProblem, type ExitProblem, failureProblem, submitOutcomeUnknown, walletProblem } from '../util/exit-problem'
import { isQuoteFresh, quoteChanged, type ReceivedQuote } from '../util/exit-quote'
import { isRehearsalQuote } from '../util/rehearsal-quote'
import { decodeExitTransaction, encodeSignedTransaction, transactionIdOf } from '../util/exit-transaction'
import { useExitQuote } from './use-exit-quote'
import { useExitStatus } from './use-exit-status'
import { useSubmitExit } from './use-submit-exit'

// How long a signed exit can still land: its blockhash is good for about 150 blocks (~60–90 s). Past this, a
// transaction the network has never seen cannot land any more, so "not found" means nothing was sold.
const LAND_DEADLINE_MS = 120_000
// When no status answer arrives at all (the server keeps failing), the check gives up this long after the deadline
// and says it does not know, with the link to look the transaction up.
const STATUS_GRACE_MS = 30_000

/** The sale may still land after the screen is gone: read the position again once it can no longer change. */
function refreshWhenSettled(wallet: string, mint: string, signedAt: number) {
  setTimeout(() => refreshPosition(wallet, mint), Math.max(0, signedAt + LAND_DEADLINE_MS - Date.now()))
}

// After a signed sale the portfolio and the token screen must not keep the old balance. Not tied to the screen:
// the user may have left while the sale was still being sent.
function refreshPosition(wallet: string, mint: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.portfolios(wallet) })
  void queryClient.invalidateQueries({ queryKey: queryKeys.tokens(mint) })
}

export type ExitFlowState =
  /** Asking for a quote. */
  | { step: 'quoting' }
  /** A quote to review. `changedFrom`: the quote it replaced, when a refresh changed the payout. */
  | {
      step: 'ready'
      quoted: ReceivedQuote
      refreshed: boolean
      changedFrom: ExitQuote | null
      notice: ExitProblem | null
    }
  | { step: 'quote_failed'; problem: ExitProblem }
  /** The wallet app is on top, asking the user to approve. */
  | { step: 'signing'; quoted: ReceivedQuote }
  | { step: 'sending'; quoted: ReceivedQuote }
  /** Sent; waiting for the network to confirm or refuse it. */
  | { step: 'checking'; quoted: ReceivedQuote; signature: string }
  | { step: 'done'; quoted: ReceivedQuote; signature: string | null; receivedAmount: string | null }
  | { step: 'failed'; quoted: ReceivedQuote; signature: string | null; problem: ExitProblem }

/** Where the sale itself stands, once the user has pressed Confirm. */
type Sale =
  | { step: 'idle'; notice: ExitProblem | null }
  | { step: 'signing' | 'sending'; quoted: ReceivedQuote }
  | { step: 'checking'; quoted: ReceivedQuote; signature: string; deadline: number }
  | { step: 'done'; quoted: ReceivedQuote; signature: string | null; receivedAmount: string | null }
  | { step: 'failed'; quoted: ReceivedQuote; signature: string | null; problem: ExitProblem }

/**
 * The Exit flow (ARCHITECTURE.md §6, Path A): quote → the wallet signs the aggregator's transaction unchanged →
 * the backend hands it to the aggregator → confirmed or failed. Every failure lands in a state with a way back
 * (refresh, try again), so nothing needs a restart. The amount is asked for as a percent: the backend takes that
 * share of the on-chain balance, so the app never works out how much to sell.
 */
export function useExitFlow({ mint, wallet }: { mint: string; wallet: string }) {
  const { signTransactions } = useMobileWallet()
  const submit = useSubmitExit()
  const [percent, setPercent] = useState<ExitPercent>(100)
  const [output, setOutput] = useState<ExitOutput>('USDC')
  const [sale, setSale] = useState<Sale>({ step: 'idle', notice: null })
  // The quote a refresh replaces, so the new one can say whether it changed (DESIGN.md §6.5).
  const [replaced, setReplaced] = useState<ReceivedQuote | null>(null)
  const quote = useExitQuote({ wallet, mint, percent, output })
  const status = useExitStatus(
    sale.step === 'checking' ? sale.signature : null,
    sale.step === 'checking' ? sale.deadline : 0,
  )
  const now = useNow(1_000)

  const state = flowState(sale, quote, status.data?.status, status.data?.failure ?? null, replaced, now)
  const isDone = state.step === 'done'

  // A sale that landed while this screen was checking it.
  useEffect(() => {
    if (isDone) refreshPosition(wallet, mint)
  }, [isDone, mint, wallet])

  /** A new amount or output: the old quote no longer applies; the query asks for the new one. */
  function choose(next: { percent?: ExitPercent; output?: ExitOutput }) {
    if (next.percent !== undefined) setPercent(next.percent)
    if (next.output !== undefined) setOutput(next.output)
    setReplaced(null)
    setSale({ step: 'idle', notice: null })
  }

  /**
   * A fresh quote for the same choice: the card's refresh button, or "Try again" after a failure. `compare` is set
   * only when an expired quote is refreshed on Confirm, so the new one says whether the payout changed (§6.5).
   */
  function refresh({ compare = false }: { compare?: boolean } = {}) {
    setReplaced(compare ? (quote.data ?? null) : null)
    setSale({ step: 'idle', notice: null })
    void quote.refetch()
  }

  async function confirm() {
    if (state.step !== 'ready') return
    const { quoted } = state
    // DESIGN.md §6.5: never go on with a quote past its 20 seconds; refresh it and let the user look again.
    if (!isQuoteFresh(quoted, Date.now())) {
      refresh({ compare: true })
      return
    }

    // The "quote changed" note was for the review before this Confirm; whatever the wallet says replaces it.
    setReplaced(null)
    setSale({ step: 'signing', quoted })
    let signed: Transaction
    try {
      signed = await signTransactions(decodeExitTransaction(quoted.quote.transaction))
    } catch (error) {
      setSale({ step: 'idle', notice: walletProblem(error) })
      return
    }

    if (isRehearsalQuote(quoted.quote)) {
      setSale({ step: 'failed', quoted, signature: null, problem: 'rehearsal_signed' })
      return
    }

    const signedAt = Date.now()
    const localId = transactionIdOf(signed)
    setSale({ step: 'sending', quoted })
    await waitForForeground(AppState)
    try {
      const result = await submit.mutateAsync({
        requestId: quoted.quote.requestId,
        signedTransaction: encodeSignedTransaction(signed),
      })
      const signature = result.signature ?? localId
      if (result.status === 'confirmed') {
        setSale({ step: 'done', quoted, signature, receivedAmount: result.receivedAmount })
        refreshPosition(wallet, mint)
      } else if (result.status === 'failed') {
        setSale({ step: 'failed', quoted, signature, problem: failureProblem(result.failure) })
      } else {
        if (signature) setSale({ step: 'checking', quoted, signature, deadline: signedAt + LAND_DEADLINE_MS })
        else setSale({ step: 'failed', quoted, signature: null, problem: 'unknown_outcome' })
        refreshWhenSettled(wallet, mint, signedAt)
      }
    } catch (error) {
      if (submitOutcomeUnknown(error)) {
        // The request failed after the wallet signed (connection lost, or the server answered with an error it
        // could not explain): the sale may have gone out. Look it up instead of guessing.
        if (localId) setSale({ step: 'checking', quoted, signature: localId, deadline: signedAt + LAND_DEADLINE_MS })
        else setSale({ step: 'failed', quoted, signature: null, problem: 'unknown_outcome' })
        refreshWhenSettled(wallet, mint, signedAt)
      } else {
        setSale({ step: 'failed', quoted, signature: null, problem: apiProblem(error) })
      }
    }
  }

  return { state, percent, output, choose, refresh, confirm }
}

type QuoteQuery = ReturnType<typeof useExitQuote>

/** The screen's state, worked out on every render from the sale, the quote request and the status check. */
function flowState(
  sale: Sale,
  quote: QuoteQuery,
  chainStatus: ExitStatusValue | undefined,
  chainFailure: ExitFailure | null,
  replaced: ReceivedQuote | null,
  now: number,
): ExitFlowState {
  if (sale.step === 'checking') {
    if (chainStatus === 'confirmed') {
      return { step: 'done', quoted: sale.quoted, signature: sale.signature, receivedAmount: null }
    }
    if (chainStatus === 'failed') {
      return { step: 'failed', quoted: sale.quoted, signature: sale.signature, problem: failureProblem(chainFailure) }
    }
    if (chainStatus === 'not_found' && now > sale.deadline) {
      return { step: 'failed', quoted: sale.quoted, signature: null, problem: 'not_landed' }
    }
    // No answer at all, well past the deadline: stop the spinner and say that the outcome is not known.
    if (chainStatus === undefined && now > sale.deadline + STATUS_GRACE_MS) {
      return { step: 'failed', quoted: sale.quoted, signature: sale.signature, problem: 'unknown_outcome' }
    }
    return { step: 'checking', quoted: sale.quoted, signature: sale.signature }
  }
  if (sale.step !== 'idle') return sale

  // Offline, React Query pauses the request instead of failing it: say so, with a way to try again.
  if (quote.fetchStatus === 'paused') return { step: 'quote_failed', problem: 'network' }
  if (quote.isFetching) return { step: 'quoting' }
  // A failed refresh keeps the old data in React Query; that quote is gone, so the failure wins.
  if (quote.status === 'error') return { step: 'quote_failed', problem: apiProblem(quote.error) }
  if (quote.data) {
    const isRefresh = replaced !== null && replaced !== quote.data
    return {
      step: 'ready',
      quoted: quote.data,
      refreshed: isRefresh,
      changedFrom: isRefresh && quoteChanged(replaced.quote, quote.data.quote) ? replaced.quote : null,
      notice: sale.notice,
    }
  }
  return { step: 'quoting' }
}
