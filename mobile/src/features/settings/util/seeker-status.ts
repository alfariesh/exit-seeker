import type { Me } from '@/lib/api/contract'
import type { ViewMode } from '@/lib/view-mode'

// What Settings → Seeker shows (DESIGN.md §6.8, PRODUCT.md §6.9). The server checks the Genesis Token and the
// `.skr` name when the wallet signs in; the app only shows the result.
export type SeekerStatus =
  /** Not signed in: nothing was checked. `watchedName` is the name a watched wallet was opened by. */
  | { kind: 'signed_out'; watchedName: string | null }
  /** Signed in, profile not loaded yet (or it failed with nothing cached). */
  | { kind: 'unknown'; isLoading: boolean }
  | { kind: 'checked'; isSeeker: boolean; skrName: string | null; slotLimit: number }

export function seekerStatus(
  mode: ViewMode | null,
  profile: Pick<Me, 'address' | 'skrName' | 'isSeeker' | 'slotLimit'> | undefined,
  isLoading: boolean,
): SeekerStatus {
  if (mode?.kind !== 'owner') {
    return { kind: 'signed_out', watchedName: mode?.kind === 'watch' ? (mode.name ?? null) : null }
  }
  if (!profile || profile.address !== mode.address) return { kind: 'unknown', isLoading }
  return { kind: 'checked', isSeeker: profile.isSeeker, skrName: profile.skrName, slotLimit: profile.slotLimit }
}
