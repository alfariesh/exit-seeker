import { describe, expect, it } from 'vitest'

import { licences } from './licences.generated'

describe('open-source licence list', () => {
  it('names a known licence and a version for every package', () => {
    for (const item of licences) {
      expect(item.version, item.name).toMatch(/^\d+\.\d+\.\d+/)
      expect(item.licence, item.name).not.toBe('See the package')
    }
  })

  it('links only to https sources', () => {
    for (const item of licences) {
      if (item.url) expect(item.url, item.name).toMatch(/^https:\/\//)
    }
  })

  it('is sorted by name, so the screen lists it alphabetically', () => {
    const names = licences.map((item) => item.name)
    expect(names).toEqual([...names].sort())
  })
})
