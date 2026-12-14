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
  seekerNoteFailed: (reason: string) => `The Seeker check could not be loaded. ${reason}`,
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
  aboutIntro: 'How Exit works',
  aboutIntroDescription: 'The three-page introduction',
  aboutTips: 'Show tips again',
  aboutTipsDescription: 'Short tips on the portfolio and token screens',
  aboutData: 'Market data',
  aboutVersion: 'Version',
  aboutLicences: 'Open-source licences',
  aboutLicencesDescription: (count: number) => `${count} packages the app is built with`,
  aboutPrivacy: 'Privacy',
  aboutPrivacyDescription: 'What Exit keeps and what it never sees',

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

export const licencesCopy = {
  title: 'Open-source licences',
  intro:
    'Exit is built on these open-source packages. Each name opens its source, where the full licence text and the licences of its own dependencies are kept.',
  packages: 'Packages',
  noLink: 'No public source link',
  a11yRow: (name: string, version: string, licence: string) => `${name}, version ${version}, ${licence} licence`,
  a11yHint: 'Opens the source in the browser',
  fontsTitle: 'Fonts',
  fontsBody: 'Inter and Zen Dots, under the SIL Open Font License 1.1.',
  iconsTitle: 'Icons',
  iconsBody: 'Hugeicons Pro, used under a paid licence. Not open source; not included in the public source code.',
}

// The privacy note (Settings → About → Privacy). Every sentence must stay true to the code: ARCHITECTURE.md §4.2
// (what the server stores) and §10 (security model).
export const privacyCopy = {
  title: 'Privacy',
  intro: 'Exit has no accounts, no email, no ads and no analytics. This is everything it handles.',
  sections: [
    {
      title: 'Your wallet keys',
      body: 'Exit never sees your seed phrase or private keys. Signing happens in your wallet app, and only after you approve it there.',
    },
    {
      title: 'What Exit stores on its server',
      body: 'When you sign in: your wallet address, whether it holds a Seeker Genesis Token, its .skr name, the alarm rules you arm (token, rule and your position size), the alarms that fired, and this phone’s push token, model and app version. Sign-in proves the wallet is yours; it moves nothing and costs nothing.',
    },
    {
      title: 'Watching and sample wallets',
      body: 'A watched or sample address is sent to the Exit server to load its holdings. The answer is kept for about a minute to save requests, then thrown away. It is not stored with anything about you.',
    },
    {
      title: 'Who else is involved',
      body: 'To answer, the Exit server sends the address to CoinGecko for holdings, prices and pool data, to a Solana RPC provider to check for a Seeker Genesis Token and to send a sale, and to Jupiter for a sale quote. Firebase Cloud Messaging delivers alarms; an alarm carries no wallet address.',
    },
    {
      title: 'On this phone',
      body: 'Your sign-in session is kept in the phone’s secure storage. The last portfolio, your settings and the widget’s numbers are kept in the app’s own storage.',
    },
    {
      title: 'Removing your data',
      body: 'Deleting a rule on the Alarms tab removes it from the server. Signing out stops alarms reaching this phone and removes its push token. Uninstalling Exit removes everything kept on the phone.',
    },
  ],
}

export const dataStateCopy: Record<DevDataState, string> = {
  ready: 'Data',
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
  offline: 'Offline',
}
