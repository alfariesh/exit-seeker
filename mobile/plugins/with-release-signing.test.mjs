import { describe, expect, it } from 'vitest'

import plugin from './with-release-signing.js'

const { applySigning } = plugin

// Trimmed from the build.gradle that Expo 58's prebuild generates.
const GENERATED = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
}
`

describe('applySigning', () => {
  it('signs only the release build type with the release config', () => {
    const out = applySigning(GENERATED)
    expect(out).toContain('release {\n            // Caution!')
    expect(out).toMatch(
      /\/\/ see https:\/\/reactnative\.dev\/docs\/signed-apk-android\.\n {12}signingConfig signingConfigs\.release\n/,
    )
    expect(out).toContain('debug {\n            signingConfig signingConfigs.debug\n        }')
    expect(out.match(/signingConfig signingConfigs\.debug/g)).toHaveLength(1)
    expect(out).toContain("findProperty('EXIT_RELEASE_STORE_FILE')")
    expect(out).toContain('minifyEnabled enableMinifyInReleaseBuilds')
  })

  it('adds the release guard and never a password literal', () => {
    const out = applySigning(GENERATED)
    expect(out).toContain('throw new GradleException')
    expect(out).not.toMatch(/storePassword '(?!android')/)
  })

  it('is idempotent', () => {
    const once = applySigning(GENERATED)
    expect(applySigning(once)).toBe(once)
  })

  it('fails loudly when the debug signing line is gone', () => {
    const changed = GENERATED.replace(/ {12}signingConfig signingConfigs\.debug\n {12}minify/, '            minify')
    expect(() => applySigning(changed)).toThrow(/refusing/)
  })
})
