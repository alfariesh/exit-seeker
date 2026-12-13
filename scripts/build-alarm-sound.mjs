#!/usr/bin/env node
// Writes mobile/assets/sounds/alarm.wav, the alarm channel's sound (ARCHITECTURE.md §7). It is synthesised here, so
// the repository holds no third-party audio and needs no licence for it. The output is deterministic: running the
// script again gives the same bytes. Run it after changing the pattern below, then rebuild the app — and give the
// alarm channel a new id, because Android never changes the sound of a channel that already exists.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "mobile/assets/sounds/alarm.wav");

const SAMPLE_RATE = 22_050;
const PEAK = 0.89; // about -1 dBFS
const FADE_S = 0.006; // short ramps so no beep starts or ends with a click

// One bar: two quick high-low beeps, a third longer high beep, then a breath. Eight bars, about 10 seconds.
const HIGH = 1_319; // E6
const LOW = 988; // B5
const bar = [
  [HIGH, 0.14],
  [0, 0.04],
  [LOW, 0.14],
  [0, 0.04],
  [HIGH, 0.14],
  [0, 0.04],
  [LOW, 0.14],
  [0, 0.04],
  [HIGH, 0.32],
];
const BAR_REST_S = 0.22;
const BARS = 8;

function tone(frequency, seconds) {
  const length = Math.round(seconds * SAMPLE_RATE);
  const samples = new Float64Array(length);
  if (frequency === 0) return samples;
  const fade = Math.round(FADE_S * SAMPLE_RATE);
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    // A bright, piercing timbre: the fundamental plus odd harmonics, like a soft square wave.
    const wave =
      Math.sin(2 * Math.PI * frequency * t) +
      Math.sin(2 * Math.PI * 3 * frequency * t) / 3 +
      Math.sin(2 * Math.PI * 5 * frequency * t) / 5;
    const envelope = Math.min(1, i / fade, (length - 1 - i) / fade);
    samples[i] = wave * envelope;
  }
  return samples;
}

const parts = [];
for (let b = 0; b < BARS; b++) {
  for (const [frequency, seconds] of bar) parts.push(tone(frequency, seconds));
  parts.push(tone(0, BAR_REST_S));
}
const total = parts.reduce((sum, p) => sum + p.length, 0);
const mixed = new Float64Array(total);
let offset = 0;
for (const p of parts) {
  mixed.set(p, offset);
  offset += p.length;
}
const max = mixed.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

// 16-bit PCM, mono, little endian.
const dataBytes = total * 2;
const wav = Buffer.alloc(44 + dataBytes);
wav.write("RIFF", 0, "ascii");
wav.writeUInt32LE(36 + dataBytes, 4);
wav.write("WAVE", 8, "ascii");
wav.write("fmt ", 12, "ascii");
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(SAMPLE_RATE, 24);
wav.writeUInt32LE(SAMPLE_RATE * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36, "ascii");
wav.writeUInt32LE(dataBytes, 40);
for (let i = 0; i < total; i++) {
  wav.writeInt16LE(Math.round((mixed[i] / max) * PEAK * 32_767), 44 + i * 2);
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, wav);
console.log(
  `build-alarm-sound: ${out} (${(total / SAMPLE_RATE).toFixed(1)} s, ${Math.round(wav.length / 1024)} KB)`,
);
