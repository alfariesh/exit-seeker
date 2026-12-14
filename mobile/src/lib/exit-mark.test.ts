import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { EXIT_MARK_PATH } from './exit-mark'

describe('EXIT_MARK_PATH', () => {
  it('is the path of the brand source that every icon is built from', () => {
    const source = readFileSync(join(__dirname, '../../assets/brand/exit-mark.svg'), 'utf8')
    expect(/\sd="([^"]+)"/.exec(source)?.[1]).toBe(EXIT_MARK_PATH)
  })
})
