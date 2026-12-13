import { useQuery } from '@tanstack/react-query'
import { useRef } from 'react'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { apiClient } from '@/lib/api/client'
import type { ExitOutput, ExitPercent } from '@/lib/api/contract'
import { useDevExitRehearsal } from '@/lib/dev-exit-rehearsal'
import { queryKeys } from '@/lib/query-keys'
import { receiveQuote } from '../util/exit-quote'
import { rehearsalQuote } from '../util/rehearsal-quote'

/**
 * An exact quote (`POST /v1/exits/quote`) for selling `percent` of the session wallet's position. A quote lives
 * 20 seconds, so it is never cached past the screen (gcTime 0), never refetched behind the user's back (focus,
 * reconnect) and never persisted; a new one is asked for only when the choice changes or the user refreshes.
 */
export function useExitQuote({
  wallet,
  mint,
  percent,
  output,
}: {
  wallet: string
  mint: string
  percent: ExitPercent
  output: ExitOutput
}) {
  const rehearsal = useDevExitRehearsal()
  const { client } = useAppCluster()
  const round = useRef(0)
  return useQuery({
    queryKey: [...queryKeys.exitQuote(wallet, mint, percent, output), { rehearsal }],
    queryFn: async ({ signal }) => {
      if (!rehearsal) return receiveQuote(await apiClient.quoteExit({ mint, output, percent }, signal), Date.now())
      // Development rehearsal (Settings → Developer): a labelled sample quote on a real blockhash, never sent.
      const { value } = await client.rpc.getLatestBlockhash().send({ abortSignal: signal })
      round.current += 1
      const quote = rehearsalQuote({ wallet, mint, percent, output, ...value, round: round.current, now: Date.now() })
      return receiveQuote(quote, Date.now())
    },
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
