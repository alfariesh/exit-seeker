/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { existsSync } from 'node:fs'
import path from 'node:path'
import { Config } from '@remotion/cli/config'

Config.setRspack(true)
Config.setVideoImageFormat('jpeg')
Config.setOverwriteOutput(true)
Config.setDefaultPremountInSeconds(2)

// Remotion's bundled Chrome Headless Shell 158 never loads the root component on this Mac (macOS 27): even an
// empty composition times out. The installed Google Chrome renders fine, so use it when it is there,
// through scripts/chrome.sh, which adds the flags that keep zooms from blinking.
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
if (existsSync(systemChrome)) {
  Config.setBrowserExecutable(path.join(process.cwd(), 'scripts/chrome.sh'))
}
