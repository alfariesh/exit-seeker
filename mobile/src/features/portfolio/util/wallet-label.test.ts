import { describe, expect, it } from 'vitest'

import { walletLabel } from './wallet-label'

const ADDRESS = 'DKL92bc1PSzTTpaTX3qpN8zMRQZrwdtUFfjomXCDKimr'
const SHORT = 'DKL9…Kimr'

describe('walletLabel', () => {
  it('names a sample by its label', () => {
    expect(walletLabel({ kind: 'sample', address: ADDRESS, label: 'Sample A' }, undefined)).toEqual({
      name: 'Sample A',
      isSeeker: false,
    })
  })

  it('names a watched wallet by the .skr name it was opened with, else the short address', () => {
    expect(walletLabel({ kind: 'watch', address: ADDRESS, name: 'alice.skr' }, undefined).name).toBe('alice.skr')
    expect(walletLabel({ kind: 'watch', address: ADDRESS }, undefined).name).toBe(SHORT)
  })

  it('shows the signed-in wallet by its .skr name with the Seeker badge', () => {
    const profile = { address: ADDRESS, skrName: 'alice.skr', isSeeker: true }
    expect(walletLabel({ kind: 'owner', address: ADDRESS }, profile)).toEqual({ name: 'alice.skr', isSeeker: true })
  })

  it('falls back to the short address without a name, and before the profile loads', () => {
    expect(
      walletLabel({ kind: 'owner', address: ADDRESS }, { address: ADDRESS, skrName: null, isSeeker: false }),
    ).toEqual({ name: SHORT, isSeeker: false })
    expect(walletLabel({ kind: 'owner', address: ADDRESS }, undefined)).toEqual({ name: SHORT, isSeeker: false })
  })

  it("never shows another wallet's profile", () => {
    const other = { address: 'FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo', skrName: 'bob.skr', isSeeker: true }
    expect(walletLabel({ kind: 'owner', address: ADDRESS }, other)).toEqual({ name: SHORT, isSeeker: false })
  })
})
