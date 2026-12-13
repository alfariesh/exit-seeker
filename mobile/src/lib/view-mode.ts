import { useStore } from '@nanostores/react'
import { z } from 'zod'

import { persistentAtom } from './storage'

// Whose wallet the app is showing, and with what rights (ARCHITECTURE.md §3.3). `null` means nobody yet: the
// Welcome screen. Exit and alarm creation need `owner`; `watch` and `sample` are read only.
export const viewModeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('owner'), address: z.string() }),
  z.object({ kind: z.literal('watch'), address: z.string() }),
  z.object({ kind: z.literal('sample'), address: z.string(), label: z.string() }),
])
export type ViewMode = z.infer<typeof viewModeSchema>

export const $viewMode = persistentAtom<ViewMode | null>('view-mode', viewModeSchema.nullable(), null)

export function useViewMode(): ViewMode | null {
  return useStore($viewMode)
}

export function setViewMode(mode: ViewMode | null) {
  $viewMode.set(mode)
}

export function isReadOnly(mode: ViewMode | null): boolean {
  return mode?.kind !== 'owner'
}
