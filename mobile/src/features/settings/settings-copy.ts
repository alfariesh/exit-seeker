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
  seekerNote: 'Checked when you sign in, from a later build.',

  delivery: 'Alarm delivery',
  deliveryNotifications: 'Notifications',
  deliveryBattery: 'Battery optimisation',
  deliveryFullScreen: 'Full-screen alarms',
  deliveryNote: 'These checks start with alarms, in a later build.',
  soundNote: 'Saved now. Alarms start using them in a later build.',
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
