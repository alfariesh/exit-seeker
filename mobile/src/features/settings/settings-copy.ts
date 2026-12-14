import type { DevDataState } from '@/lib/dev-data-state'

export const settingsCopy = {
  title: 'Settings',

  wallet: 'Wallet',
  walletOwner: 'Signed in',
  walletWatch: 'Watching, read only',
  walletSample: 'Sample wallet, read only',
  walletLeaveOwner: 'Sign out',
  walletLeaveOwnerDescription: 'Disconnects the wallet from Exit on this phone',
  walletLeaveWatch: 'Stop watching',
  walletLeaveSample: 'Leave the sample wallet',
  walletLeaveDescription: 'Back to the start screen',

  seeker: 'Seeker',
  seekerToken: 'Seeker Genesis Token',
  seekerName: '.skr name',
  seekerSlots: 'Alarm slots',
  seekerVerified: 'Verified',
  seekerNotFound: 'Not in this wallet',
  seekerChecking: 'Checking',
  seekerSignIn: 'Sign in to check',
  seekerNoName: 'None',
  seekerNoteVerified: (slots: number) =>
    `This wallet holds a Seeker Genesis Token, so it gets ${slots} alarm slots. Checked each time you sign in.`,
  seekerNoteNotFound: (slots: number, seekerSlots: number) =>
    `No Seeker Genesis Token was found in this wallet, so it has the normal ${slots} alarm slots. Verified Seeker owners get ${seekerSlots}: sign in with the wallet that holds your Seeker's Genesis Token. Checked each time you sign in.`,
  seekerNoteUnknown: 'The Seeker check shows here once Exit reaches its server.',
  seekerNoteSignedOut: (slots: number, seekerSlots: number) =>
    `Sign in with your wallet to check for a Seeker Genesis Token. Verified Seeker owners get ${seekerSlots} alarm slots instead of ${slots}.`,

  delivery: 'Alarm delivery',
  deliveryNote: 'Read from the phone settings each time you come back to Exit. Tap a row to fix it.',
  soundNote: 'Used by the full-screen alarm, also when Exit is closed.',
  displayNote: 'Hidden holdings still count in the totals.',

  sound: 'Sound and voice',
  soundAlarm: 'Alarm sound',
  soundAlarmDescription: 'Rings at alarm volume, even on silent',
  soundVoice: 'Speak the alarm',
  soundVoiceDescription: 'Reads out which token and what happened',

  display: 'Display',
  hideDust: 'Hide dust',
  hideDustDescription: 'Hide holdings worth less than $1',

  samples: 'Sample wallets',
  samplesDescription: 'Public wallets with live data, opened read only.',

  about: 'About',
  aboutData: 'Market data',
  aboutVersion: 'Version',
  aboutLicences: 'Open-source licences',
  aboutPrivacy: 'Privacy',
  aboutLater: 'Added before release',

  developer: 'Developer',
  developerNote: 'Development builds only.',
  dataState: 'Data screens show',
  dataStateDescription: 'Applies to Portfolio and Token until the app is restarted.',
  dataStateOpenToken: 'Open the example token',
  exitRehearsal: 'Exit rehearsal',
  exitRehearsalDescription: 'Sample quotes with a memo-only transaction. Never sent.',
  exitRehearsalOpen: 'Open Exit for the example token',
  devGallery: 'Component gallery',
  devDiagnostics: 'Diagnostics',
  devWalletTools: 'Wallet tools',
  devCluster: 'Cluster',
}

export const dataStateCopy: Record<DevDataState, string> = {
  ready: 'Data',
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
  offline: 'Offline',
}
