// What plays on the phone screen in each chapter.
//
// `recording` is a screen recording from the Galaxy S23+ (`adb shell screenrecord`, 1080 × 2340), placed in
// public/recordings/. The files there are already cut for length from the raw takes (README → Recordings), so
// `trimBefore` (seconds skipped at the start) and `playbackRate` stay at their defaults unless a take is re-cut.
// `adb shell screenrecord` records no sound, so `audio` stays false. Until a recording exists, the chapter shows
// `stills` instead: real screenshots taken on the phone in earlier phases, cross-faded in order, with a small
// "still frames" note beside the phone.
export type Shot = {
  recording: string
  trimBefore: number
  playbackRate: number
  audio: boolean
  stills: string[]
}

export type ShotId = 'connect' | 'portfolio' | 'token' | 'alarm' | 'exit' | 'widget'

export const SHOTS: Record<ShotId, Shot> = {
  connect: {
    recording: 'recordings/01-connect-sign.mp4',
    trimBefore: 0,
    playbackRate: 1,
    audio: false,
    stills: ['stills/phase-3.2-phantom-connect-prompt.png', 'stills/phase-3.2-phantom-signed-in.png'],
  },
  portfolio: {
    recording: 'recordings/02-portfolio.mp4',
    trimBefore: 0,
    playbackRate: 1,
    audio: false,
    stills: ['stills/01-portfolio.png'],
  },
  token: {
    recording: 'recordings/03-token.mp4',
    trimBefore: 0,
    playbackRate: 1,
    audio: false,
    stills: ['stills/02-token.png'],
  },
  alarm: {
    recording: 'recordings/04-alarm.mp4',
    trimBefore: 0,
    playbackRate: 1,
    audio: false,
    stills: ['stills/phase-4.5-alarm-over-lock-screen.png', 'stills/03-alarm.png'],
  },
  exit: {
    recording: 'recordings/05-exit.mp4',
    trimBefore: 0,
    playbackRate: 1,
    audio: false,
    stills: [
      'stills/05-exit.png',
      'stills/phase-3.5-real-quote-bonk.png',
      'stills/phase-3.5-real-exit-sold.png',
      'stills/phase-3.5-real-exit-explorer.png',
    ],
  },
  widget: {
    recording: 'recordings/06-widget-seeker.mp4',
    trimBefore: 0,
    playbackRate: 1,
    audio: false,
    stills: ['stills/04-alarms.png', 'stills/phase-5.2-watch-alice-skr.png'],
  },
}
