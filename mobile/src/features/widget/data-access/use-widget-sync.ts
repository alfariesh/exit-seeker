import { useEffect } from 'react'
import { AppState } from 'react-native'

import { portfolioSchema } from '@/lib/api/contract'
import { queryClient } from '@/lib/query-client'
import { queryKeys } from '@/lib/query-keys'
import type { ViewMode } from '@/lib/view-mode'
import { $viewMode } from '@/lib/view-mode'
import { summaryFromPortfolio } from '../util/widget-summary'
import { refreshWidgets } from './widget-render'
import { readWidgetSummary, writeWidgetSummary } from './widget-store'

function save(data: unknown, mode: ViewMode) {
  const portfolio = portfolioSchema.safeParse(data)
  if (!portfolio.success || portfolio.data.address !== mode.address) return
  writeWidgetSummary(summaryFromPortfolio(portfolio.data, mode))
  void refreshWidgets()
}

// The widget follows the wallet on screen. Leaving it (sign out, another wallet) must not leave the old wallet's
// numbers on the home screen: the summary is replaced by what is already cached for the new one, or cleared.
function followWallet(mode: ViewMode | null) {
  if (mode !== null && readWidgetSummary()?.address === mode.address) return
  const cached =
    mode === null ? [] : queryClient.getQueryCache().findAll({ queryKey: queryKeys.portfolios(mode.address) })
  const newest = cached
    .filter((query) => query.state.status === 'success')
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)[0]
  if (mode !== null && newest) {
    save(newest.state.data, mode)
    return
  }
  writeWidgetSummary(null)
  void refreshWidgets()
}

/**
 * Keeps the home-screen widgets in step with the app (ARCHITECTURE.md §8): after every portfolio refresh of the
 * wallet on screen, when that wallet changes, and whenever the app comes to the front.
 */
export function useWidgetSync() {
  useEffect(() => {
    followWallet($viewMode.get())
    void refreshWidgets()

    const stopCache = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return
      const mode = $viewMode.get()
      const [scope, address] = event.query.queryKey
      if (mode === null || scope !== 'portfolio' || address !== mode.address) return
      save(event.query.state.data, mode)
    })
    const stopMode = $viewMode.listen(followWallet)
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshWidgets()
    })
    return () => {
      stopCache()
      stopMode()
      appState.remove()
    }
  }, [])
}
