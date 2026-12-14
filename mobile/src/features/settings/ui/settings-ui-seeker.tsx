import { ListDivider } from '@/components/list-divider'
import { SettingRow } from '@/components/setting-row'
import { useOwnerProfile } from '@/features/auth'
import { apiErrorMessage, commonCopy } from '@/lib/copy'
import { UNKNOWN } from '@/lib/format'
import { DEFAULT_SLOT_LIMIT, SEEKER_SLOT_LIMIT } from '@/lib/slots'
import { useViewMode } from '@/lib/view-mode'
import { settingsCopy } from '../settings-copy'
import { type SeekerStatus, seekerStatus } from '../util/seeker-status'
import { SettingsUiSection } from './settings-ui-section'

/** Settings → Seeker (DESIGN.md §6.8): Genesis Token, `.skr` name and the slot limit they give. */
export function SettingsUiSeeker() {
  const mode = useViewMode()
  const { query } = useOwnerProfile()
  const status = seekerStatus(mode, query.data, query.isLoading)
  // The check is read from the server; when that failed and nothing is cached, say so and offer to ask again.
  const failed = status.kind === 'unknown' && !status.isLoading && query.isError

  return (
    <SettingsUiSection
      note={failed ? settingsCopy.seekerNoteFailed(apiErrorMessage(query.error)) : noteFor(status)}
      title={settingsCopy.seeker}
    >
      <SettingRow
        icon="phone"
        title={settingsCopy.seekerToken}
        tone={status.kind === 'checked' && status.isSeeker ? 'success' : 'default'}
        trailing={{ kind: 'value', text: tokenText(status) }}
      />
      <ListDivider inset="icon" />
      <SettingRow icon="link" title={settingsCopy.seekerName} trailing={{ kind: 'value', text: nameText(status) }} />
      <ListDivider inset="icon" />
      <SettingRow
        icon="bell"
        title={settingsCopy.seekerSlots}
        trailing={{ kind: 'value', text: status.kind === 'checked' ? String(status.slotLimit) : UNKNOWN }}
      />
      {failed ? (
        <>
          <ListDivider inset="icon" />
          <SettingRow icon="refresh" onPress={() => void query.refetch()} title={commonCopy.retry} />
        </>
      ) : null}
    </SettingsUiSection>
  )
}

function tokenText(status: SeekerStatus): string {
  if (status.kind === 'signed_out') return settingsCopy.seekerSignIn
  if (status.kind === 'unknown') return status.isLoading ? settingsCopy.seekerChecking : UNKNOWN
  return status.isSeeker ? settingsCopy.seekerVerified : settingsCopy.seekerNotFound
}

function nameText(status: SeekerStatus): string {
  if (status.kind === 'signed_out') return status.watchedName ?? UNKNOWN
  if (status.kind === 'unknown') return UNKNOWN
  return status.skrName ?? settingsCopy.seekerNoName
}

function noteFor(status: SeekerStatus): string {
  if (status.kind === 'signed_out') return settingsCopy.seekerNoteSignedOut(DEFAULT_SLOT_LIMIT, SEEKER_SLOT_LIMIT)
  if (status.kind === 'unknown') return settingsCopy.seekerNoteUnknown
  return status.isSeeker
    ? settingsCopy.seekerNoteVerified(status.slotLimit)
    : settingsCopy.seekerNoteNotFound(status.slotLimit, SEEKER_SLOT_LIMIT)
}
