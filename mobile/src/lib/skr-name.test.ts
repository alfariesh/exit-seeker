import { describe, expect, it } from 'vitest'

import { cleanSkrName, looksLikeSkrName } from './skr-name'

describe('looksLikeSkrName', () => {
  it.each(['alice.skr', ' Alice.SKR ', 'seeker-owner_1.skr', 'ñandú.skr'])('accepts %s', (text) => {
    expect(looksLikeSkrName(text)).toBe(true)
  })

  it.each(['alice', 'alice.sol', 'a.b.skr', '.skr', 'al ice.skr', 'alice.skr.skr', 'a/b.skr', ''])(
    'refuses %s',
    (text) => {
      expect(looksLikeSkrName(text)).toBe(false)
    },
  )

  it('does not mistake an address for a name', () => {
    expect(looksLikeSkrName('DKL92bc1PSzTTpaTX3qpN8zMRQZrwdtUFfjomXCDKimr')).toBe(false)
  })
})

describe('cleanSkrName', () => {
  it('trims and lowercases', () => {
    expect(cleanSkrName('  Alice.SKR ')).toBe('alice.skr')
  })
})
