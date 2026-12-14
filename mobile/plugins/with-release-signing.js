// Signs the release APK with Exit's own key instead of the debug key Expo's prebuild wires in (ARCHITECTURE.md §11,
// Phase 6.1). The keystore and its passwords live outside the repository: the EXIT_RELEASE_* Gradle properties come
// from ~/.gradle/gradle.properties (written by scripts/create-release-key.sh) or the environment.
//
// A release build without those properties fails instead of quietly signing with the debug key, and the plugin
// itself throws when the generated build.gradle no longer has the line it replaces: either silent case would ship
// a debug-signed APK. Debug builds never need the key.
//
// It also adds R8 keep rules for Mobile Wallet Adapter, which is reached by name at runtime.
const fs = require('fs')
const path = require('path')
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins')

const MARKER = '// exit-release-signing'
const DEBUG_SIGNING_IN_RELEASE = /(release \{\n(?:[ \t]*\/\/[^\n]*\n)*)([ \t]*)signingConfig signingConfigs\.debug\n/

const SIGNING_CONFIG = `
        ${MARKER}
        release {
            def exitStoreFile = findProperty('EXIT_RELEASE_STORE_FILE') ?: System.getenv('EXIT_RELEASE_STORE_FILE')
            if (exitStoreFile) {
                storeFile file(exitStoreFile)
                storePassword findProperty('EXIT_RELEASE_STORE_PASSWORD') ?: System.getenv('EXIT_RELEASE_STORE_PASSWORD')
                keyAlias findProperty('EXIT_RELEASE_KEY_ALIAS') ?: System.getenv('EXIT_RELEASE_KEY_ALIAS')
                keyPassword findProperty('EXIT_RELEASE_KEY_PASSWORD') ?: System.getenv('EXIT_RELEASE_KEY_PASSWORD')
            }
        }`

// Checked when a release task runs, not while Gradle configures, so debug builds work without the key.
const RELEASE_GUARD = `
${MARKER}
gradle.taskGraph.whenReady { graph ->
    def wantsRelease = graph.allTasks.any { it.project == project && it.name.toLowerCase().contains('release') }
    def storeFile = android.signingConfigs.release.storeFile
    if (wantsRelease && (storeFile == null || !storeFile.exists())) {
        throw new GradleException('Exit release signing is not set up: EXIT_RELEASE_STORE_FILE is missing or points ' +
            'to no file. Run scripts/create-release-key.sh once (see ARCHITECTURE.md §11). Refusing to sign a ' +
            'release with the debug key.')
    }
}
`

const KEEP_RULES = `
${MARKER.replace('//', '#')}
# Mobile Wallet Adapter classes are reached by name at runtime (solana-mobile-publishing, signing.md).
-keep class com.solana.mobilewalletadapter.** { *; }
-keep class com.solanamobile.** { *; }
`

function applySigning(contents) {
  if (contents.includes(MARKER)) return contents
  if (!DEBUG_SIGNING_IN_RELEASE.test(contents)) {
    throw new Error(
      'with-release-signing: the release build type in android/app/build.gradle no longer has ' +
        '"signingConfig signingConfigs.debug". Update the plugin; refusing to build an APK that may be debug-signed.',
    )
  }
  const signingConfigsOpen = contents.indexOf('signingConfigs {')
  if (signingConfigsOpen === -1) {
    throw new Error('with-release-signing: no signingConfigs block in android/app/build.gradle. Update the plugin.')
  }
  const insertAt = signingConfigsOpen + 'signingConfigs {'.length
  const withConfig = contents.slice(0, insertAt) + SIGNING_CONFIG + contents.slice(insertAt)
  return withConfig.replace(DEBUG_SIGNING_IN_RELEASE, '$1$2signingConfig signingConfigs.release\n') + RELEASE_GUARD
}

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('with-release-signing: expected a Groovy build.gradle.')
    }
    mod.modResults.contents = applySigning(mod.modResults.contents)
    return mod
  })
}

function withKeepRules(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const rulesPath = path.join(mod.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro')
      const current = fs.readFileSync(rulesPath, 'utf8')
      if (!current.includes('-keep class com.solana.mobilewalletadapter.**')) {
        fs.writeFileSync(rulesPath, current + KEEP_RULES)
      }
      return mod
    },
  ])
}

module.exports = function withExitRelease(config) {
  return withKeepRules(withReleaseSigning(config))
}
module.exports.applySigning = applySigning
