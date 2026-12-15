// Narration, one clip per part of the video (D-058). The text is what the voice says; the files are made once with
// HeyGen Voice text to speech and saved in public/voiceover/. Each chapter lasts at least as long as its clip plus a
// short pause, so the picture never cuts the voice off.
export type VoicePart = 'hook' | 'connect' | 'portfolio' | 'token' | 'alarm' | 'exit' | 'widget' | 'outro'

export const VOICEOVER: Record<VoicePart, string> = {
  hook:
    'Your wallet says this position is worth one thousand four hundred and sixty-eight dollars. ' +
    'If you sold it right now, the pools would pay about one thousand one hundred and fifty-four. ' +
    'This is Exit.',
  connect:
    'Exit connects to the wallet you already use, through Mobile Wallet Adapter. ' +
    'You approve the connection in your wallet, then sign one message to sign in. ' +
    'A message, never a transaction. Exit never holds your keys.',
  portfolio:
    'Every holding shows two numbers. Paper value is price times balance, the number most wallets show. ' +
    "Exit value estimates what the pools would actually pay if you sold now, from CoinGecko's on-chain data. " +
    'The gap becomes a grade, from Liquid to No exit.',
  token:
    'Open a token, and Exit shows why the gap is there. ' +
    'How much money sits on the sell side of its pools. Sells against buys in the last hour. ' +
    'How much the top ten wallets hold, and where you rank. And the GeckoTerminal trust score.',
  alarm:
    'Liquidity can leave in minutes. Our server checks the pools behind your tokens every minute. ' +
    'When liquidity drops past your rule, the phone rings over the lock screen and reads the alert aloud. ' +
    'This one is a simulated alarm, for the demo.',
  exit:
    'One tap opens the exit. You get an exact quote from Jupiter: what you receive, the price impact, the route and the fees. ' +
    'Exit adds no fee of its own. Your wallet signs, and the sale settles on Solana mainnet.',
  widget:
    'A home-screen widget keeps your exit value in sight. ' +
    'And on a Seeker, Exit shows your dot S K R name and checks for the Genesis Token.',
  outro: 'Exit. Know what you can get out, before the door closes. Data by CoinGecko. Built for Seeker.',
}

// Measured lengths of the saved clips (ffprobe), in seconds. exit-demo.tsx refuses a chapter shorter than its clip.
export const VOICE_SECONDS: Record<VoicePart, number> = {
  hook: 10.48,
  connect: 13.32,
  portfolio: 15.88,
  token: 13.53,
  alarm: 14.47,
  exit: 14.03,
  widget: 8.54,
  outro: 6.97,
}
