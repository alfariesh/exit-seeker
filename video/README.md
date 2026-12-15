# Exit — demo video (Phase 6.4)

A Remotion project that renders the submission's demo video, 1920 × 1080, 30 fps, **2 min 35 s** (the listing
allows 3 minutes), with an English voiceover. Everything around the phone is drawn in code: the opening numbers, the chapter text, the
Galaxy S25 frame (146.9 × 70.5 mm body, 1080 × 2340 panel, punch-hole camera), the room, the outro. What plays
**on the phone's screen is real**: screen recordings from the owner's Galaxy S23+, which has the same 1080 × 2340
panel, so a recording fills the S25 screen exactly. This keeps the video clear of the listing's "mock-ups or
concept videos" rule and shows the wallet flow on a real Android device, as the listing asks (D-058).

Until a recording is in `public/recordings/`, its chapter shows real screenshots from earlier phases and the
caption under the phone says "Still frames … screen recording to come".

```bash
cd video
npm install
npm run dev       # Remotion Studio at http://localhost:3000
npm run check     # tsc + eslint + prettier
npm run render    # out/exit-demo.mp4
```

Rendering uses the installed Google Chrome when it exists (`remotion.config.ts`): Remotion's own headless shell
never loads the root component on this Mac.

## Timeline

| Time | Chapter | Screen | Text beside the phone |
|---|---|---|---|
| 0:00–0:14 | Hook (code only) | — | "Your wallet says $1,468" → "Exit value $1,154", the meter, "You would leave $313.52 (21.4 %) behind", then the Exit mark |
| 0:14–0:40 | 01 Connect and sign in | `01-connect-sign.mp4` | Mobile Wallet Adapter · one message, never a transaction · Exit never holds a key |
| 0:40–1:02 | 02 Two numbers, one gap | `02-portfolio.mp4` | paper vs exit · the five grades |
| 1:02–1:24 | 03 Why the door is closing | `03-token.mp4` | liquidity · sells vs buys · top 10 holders · trust score |
| 1:24–1:48 | 04 An alarm you cannot miss | `04-alarm.mp4` | every minute · rings over the lock screen · "Simulated alarm" badge |
| 1:48–2:14 | 05 Exit in one flow | `05-exit.mp4` | Jupiter quote · wallet signs · explorer link · "Real sale on mainnet" badge |
| 2:14–2:27 | 06 Made for Seeker | `06-widget-seeker.mp4` | widget · `.skr` names and Genesis Token check |
| 2:27–2:35 | Outro (code only) | — | Data by Coingecko API · Built for Solana Seeker · github.com/alfariesh/exit-seeker |

Chapter lengths and the moment each line of text appears are in `src/scenes/chapters.tsx` (`frames`, `at`).
After the recordings are in, set each shot's `trimBefore` (seconds to skip) and, for slow waits only,
`playbackRate` ≤ 1.5 in `src/shots.ts`, so the screen matches the text.

## Narration

Eight clips, one per part, in a calm US male voice ("Wade", HeyGen Voice text to speech, made once on
2026-12-15 with the owner's HeyGen account): the words are in `src/voiceover.ts`, the files in
`public/voiceover/`. Each clip starts 0.8 s into its chapter, and each line of chapter text appears when the
voice reaches it (times found from the pauses in the audio). `VOICE_SECONDS` holds the measured lengths; the
video refuses to build if a chapter is shortened below its clip. Changing a line means making that clip again.

## Shot list — recording on the Galaxy S23+

Each shot is one `adb shell screenrecord` file, a little longer than its chapter (the extra is trimmed).
Recordings have no sound; the narration and the chapter text carry the words. Claude starts and stops each recording and does
the taps inside Exit; **the owner unlocks the phone and approves in the wallet apps** (Claude never taps
"approve" in a real wallet, D-013).

Before the first shot: phone on USB, unlocked, screen timeout 10 min, Do Not Disturb off, notifications cleared,
battery above 50 %, media volume up (the alarm speaks), the release APK 1.0.0 installed, a clean status bar.

```bash
# start (max 180 s per file), then stop with Ctrl+C, then pull
adb -s RRCW3043Z7L shell screenrecord --bit-rate 12000000 /sdcard/exit-01.mp4
adb -s RRCW3043Z7L pull /sdcard/exit-01.mp4 video/public/recordings/01-connect-sign.mp4
```

### 1 · Connect and sign in — `01-connect-sign.mp4` (record ~40 s)
Start state: Exit signed out, on Welcome.
1. Tap **Connect wallet** → the chooser → **Phantom** (owner: **Connect**).
2. Exit asks to sign → Phantom shows the message (owner: **Sign**). Hold 2 s on the message so it can be read.
3. Exit lands on Portfolio with the owner's wallet. Hold 3 s.

### 2 · Portfolio — `02-portfolio.mp4` (record ~30 s)
Start state: signed out again → Welcome → **Sample wallet B** (VJRA Trapped + SOL Liquid; the biggest gap).
1. Let the exit value roll in and the meter grow. Hold 5 s on the header.
2. Scroll slowly to the holdings and back up. Hold on the gap line.

### 3 · Token — `03-token.mp4` (record ~32 s)
Start state: Sample wallet B portfolio.
1. Tap the **VJRA** row (shared-element move into the arc).
2. Hold 4 s on the hero, scroll slowly through **Why** (all four signals), stop on the chart. Tap one ⓘ, hold 3 s,
   close.

### 4 · Simulated alarm — `04-alarm.mp4` (record ~32 s)
Start state: signed in with **Solflare `DVLt…WVuy`** (holds Bonk, Bonk liquidity rule armed). Screen **locked**
(the owner unlocks only after the alarm has shown).
1. Start recording, lock the phone.
2. Claude runs `scripts/simulate-alarm.sh <wallet> <bonk mint> 60` (labelled **Simulated** end to end).
3. The full-screen alarm rises over the lock screen and speaks. Hold 8 s. Owner taps **Snooze 15 min** or keeps it
   for shot 5 (**Exit now**).

### 5 · Exit — `05-exit.mp4` (record ~40 s) — a real sale, the owner's decision
Start state: the Solflare wallet, Bonk token screen (or from the alarm's **Exit now**).
1. **Exit position** → choose a small percent → the exact Jupiter quote. Hold 4 s on "You receive".
2. **Confirm in wallet** → Solflare opens (owner: **Approve**).
3. "Sold" → tap **View on explorer**, hold 3 s.
This sells part of the owner's Bonk for USDC on mainnet and costs a network fee. If the owner prefers not to
sell, record up to the wallet request and cancel; the badge "Real sale on mainnet" is then removed and the
exit narration clip is made again without "the sale settles on Solana mainnet".

### 6 · Widget and Seeker — `06-widget-seeker.mp4` (record ~18 s)
1. Home screen page 4 with the wide Exit widget. Hold 3 s, tap the widget → Exit opens.
2. Settings → **Seeker** section (`.skr` name lookup, Genesis Token explanation). Hold 3 s.

## Upload and link

The owner uploads `out/exit-demo.mp4` to YouTube as **Unlisted** (anyone with the link can view), then the link
goes in the README's "Demo video" line.

Fonts: Inter and Zen Dots, SIL Open Font License (`public/fonts/*-OFL.txt`).
