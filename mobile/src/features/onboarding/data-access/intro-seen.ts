import { useStore } from '@nanostores/react'
import { z } from 'zod'

import { persistentAtom } from '@/lib/storage'
import { $viewMode } from '@/lib/view-mode'

// Whether this phone has seen the introduction (DESIGN.md §6.0). It shows once, before the first Welcome; Settings
// can open it again. A phone that already shows a wallet (an update from a build without it) counts as having seen it.
const $introSeen = persistentAtom('intro-seen', z.boolean(), $viewMode.get() !== null)

export function useIntroSeen(): boolean {
  return useStore($introSeen)
}

export function markIntroSeen() {
  $introSeen.set(true)
}
