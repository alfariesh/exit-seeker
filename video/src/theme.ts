import { loadFont } from '@remotion/fonts'
import { staticFile } from 'remotion'

// Exit's dark theme (docs/DESIGN.md §2), converted from oklch to sRGB for the browser renderer.
export const color = {
  background: '#070f21',
  backgroundDeep: '#040a17',
  surface: '#0e1a32',
  surfaceSecondary: '#152241',
  foreground: '#f3f5fb',
  muted: '#a3aec8',
  border: '#25335a',
  accent: '#b4f24e',
  accentForeground: '#1d2a07',
  warning: '#ff9f2e',
  danger: '#ff5a4a',
  info: '#5fd1ff',
} as const

export const font = {
  text: 'Inter',
  amount: 'Zen Dots',
} as const

const inter: [string, string][] = [
  ['Inter_400Regular.ttf', '400'],
  ['Inter_500Medium.ttf', '500'],
  ['Inter_600SemiBold.ttf', '600'],
  ['Inter_700Bold.ttf', '700'],
]

for (const [file, weight] of inter) {
  loadFont({ family: font.text, url: staticFile(`fonts/${file}`), weight })
}
loadFont({
  family: font.amount,
  url: staticFile('fonts/ZenDots_400Regular.ttf'),
  weight: '400',
})

export const FPS = 30
export const WIDTH = 1920
export const HEIGHT = 1080
