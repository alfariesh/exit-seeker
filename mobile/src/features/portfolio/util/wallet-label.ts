import type { Me } from '@/lib/api/contract'
import { shortAddress } from '@/lib/solana-address'
import type { ViewMode } from '@/lib/view-mode'

export type WalletLabel = { name: string; isSeeker: boolean }

/**
 * Whose wallet is on screen (DESIGN.md §6.3): a sample's name, the `.skr` name it is known by, or the short address.
 * The Seeker badge is only for the signed-in wallet, whose Genesis Token the server checked at sign-in.
 */
export function walletLabel(mode: ViewMode, profile: Pick<Me, 'address' | 'skrName' | 'isSeeker'> | undefined) {
  if (mode.kind === 'sample') return { name: mode.label, isSeeker: false }
  if (mode.kind === 'watch') return { name: mode.name ?? shortAddress(mode.address), isSeeker: false }
  const own = profile?.address === mode.address ? profile : undefined
  return { name: own?.skrName ?? shortAddress(mode.address), isSeeker: own?.isSeeker ?? false }
}
