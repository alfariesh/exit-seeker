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
The recordings in `public/recordings/` are already cut to their chapters (see "Recordings" below), so
`trimBefore` and `playbackRate` in `src/shots.ts` stay at their defaults.

## Narration

Eight clips, one per part, in a calm US male voice ("Wade", HeyGen Voice text to speech, made once on
2026-12-15 with the owner's HeyGen account): the words are in `src/voiceover.ts`, the files in
`public/voiceover/`. Each clip starts 0.8 s into its chapter, and each line of chapter text appears when the
voice reaches it (times found from the pauses in the audio). `VOICE_SECONDS` holds the measured lengths; the
video refuses to build if a chapter is shortened below its clip. Changing a line means making that clip again.

## Recordings (made 2026-12-15 on the Galaxy S23+)

Each take is one `adb -s RRCW3043Z7L shell screenrecord --bit-rate 12000000` file (no sound), pulled as
`public/recordings/raw-NN.mp4`. Claude did the taps inside Exit; **the owner unlocked the phone and approved in
the wallet apps** (D-013). The chapter files are cut from the raw takes with ffmpeg (`fps=30`, then `trim` and
`concat`; H.264 CRF 18). Both kinds of file are git-ignored.

| File | From | Kept (seconds of the raw take) | What it shows |
|---|---|---|---|
| `01-connect-sign.mp4` | `raw-01` | 0–2.6 · 6.3–12.3 · 38.8–56 (waiting for the owner removed; the wallet's sign-in sheet shown at half speed) | Connect → Solflare → Sign in screen → Solflare "Sign in" message → Portfolio of `DVLt…WVuy` |
| `02-portfolio.mp4` | `raw-02` | 0–24 | Sample wallet B: exit $1,200, paper $1,464, VJRA Tight, SOL Liquid |
| `03-token.mp4` | `raw-23` | 10.5–17 · 23–39 | VJRA token, the four Why signals, the "Why the exit looks like this" sheet |
| `04-alarm.mp4` | `raw-04` | 2–29.5, minus one frame of the wallpaper as the screen woke | Phone locked → simulated Bonk alarm (`scripts/simulate-alarm.sh`) over the lock screen |
| `05-exit.mp4` | `raw-05` | 0.8–6.3 · 11.2–16 · 66–68 · 73.5–81 · 87–93 | Phantom wallet: SOL → Exit position → 25 % → Jupiter quote → Confirm in wallet → Phantom confirm → Sold → explorer "Success, Finalized" |
| `06-widget-seeker.mp4` | `raw-06` | 2.5–23.3 | Settings → Seeker section (Genesis Token, `.skr` name, alarm slots) |

Shot 5 is a **real sale** the owner approved: 0.01201 SOL → 0.6668 USDC on mainnet, transaction
`pTo3KasNoM2pJmPVZFhejwkmQgzygfzzBoyUeid15KeMZxMB1KEPfYYYySa2YFh6umAL1aSqemZFSAjRLCzsf8R`
(`docs/evidence/phase-6.4-real-exit-explorer.png`). The first try in that take was declined in the wallet and is
cut out; the kept part shows Exit's "The quote changed" notice from the retry. Solflare blocks Exit's
transactions ("Scam site detected", known since 3.4), so the sale was made with Phantom. The widget chapter shows
the real widget screenshot beside the phone rather than a recording of the home screen.

## Music

`public/music/demo-bed.mp3`: one Suno instrumental ("Exit — demo bed", 77.9 s) from the owner's Suno Pro plan,
which allows commercial use. It plays twice with a cross-fade and drops under the narration
(`src/components/music.tsx`).

## Rendering

`npm run render` starts the installed Google Chrome through `scripts/chrome.sh`, which makes it paint every layer
before a frame is captured; without those flags the zooms blink. A full render takes about 9 minutes.

## Upload and link

Uploaded on 2026-12-15 to the owner's YouTube channel as **Unlisted** (anyone with the link can view):
https://youtu.be/48ZTtkyfpqI. The same link is in the main README.

Fonts: Inter and Zen Dots, SIL Open Font License (`public/fonts/*-OFL.txt`).
