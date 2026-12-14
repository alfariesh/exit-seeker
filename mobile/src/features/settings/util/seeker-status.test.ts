import { describe, expect, it } from 'vitest'

import { seekerStatus } from './seeker-status'

const ADDRESS = 'DKL92bc1PSzTTpaTX3qpN8zMRQZrwdtUFfjomXCDKimr'
const owner = { kind: 'owner' as const, address: ADDRESS }

describe('seekerStatus', () => {
  it('has nothing to show before sign-in', () => {
    expect(seekerStatus(null, undefined, false)).toEqual({ kind: 'signed_out', watchedName: null })
    expect(seekerStatus({ kind: 'sample', address: ADDRESS, label: 'A' }, undefined, false)).toEqual({
      kind: 'signed_out',
      watchedName: null,
    })
  })

  it('keeps the .skr name a watched wallet was opened by', () => {
    expect(seekerStatus({ kind: 'watch', address: ADDRESS, name: 'alice.skr' }, undefined, false)).toEqual({
      kind: 'signed_out',
      watchedName: 'alice.skr',
    })
  })

  it('shows a verified Seeker owner with 10 slots', () => {
    const profile = { address: ADDRESS, skrName: 'alice.skr', isSeeker: true, slotLimit: 10 }
    expect(seekerStatus(owner, profile, false)).toEqual({
      kind: 'checked',
      isSeeker: true,
      skrName: 'alice.skr',
      slotLimit: 10,
    })
  })

  it('shows a wallet without a Genesis Token with the normal limit', () => {
    const profile = { address: ADDRESS, skrName: null, isSeeker: false, slotLimit: 3 }
    expect(seekerStatus(owner, profile, false)).toEqual({
      kind: 'checked',
      isSeeker: false,
      skrName: null,
      slotLimit: 3,
    })
  })

  it('waits for the profile, and ignores one for another wallet', () => {
    expect(seekerStatus(owner, undefined, true)).toEqual({ kind: 'unknown', isLoading: true })
    const other = {
      address: 'FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo',
      skrName: null,
      isSeeker: true,
      slotLimit: 10,
    }
    expect(seekerStatus(owner, other, false)).toEqual({ kind: 'unknown', isLoading: false })
  })
})
