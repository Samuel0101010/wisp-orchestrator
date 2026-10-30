// Generates the original, license-free BEAT-DRIVEN score for the 25s Instagram
// reel (STEREO WAV): four-on-the-floor kick, offbeat hats, claps, an 8th-note
// bass, pads from the WISP theme chords, 16th-note plucks under the live-run
// beat, a riser into the MERGED stamp (~14.73s) with an impact + short beat
// drop-out, then back in for the CTA. Synthesised, not a recording — swap it by
// replacing public/audio/reel-theme.wav.
//
// Event-based rendering (each hit writes only its own window) so it stays fast.
//
// Usage:  node scripts/make-reel-music.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '..', 'public', 'audio', 'reel-theme.wav');
mkdirSync(dirname(OUT), { recursive: true });

const SR = 44100;
const DUR = 25.1;
const N = Math.floor(SR * DUR);
const TAU = Math.PI * 2;

const BPM = 124;
const BEAT = 60 / BPM; // 0.4839s
const BAR = BEAT * 4;

// Timeline anchors (must match src/reel/reel.config.ts beat starts @30fps).
const T_CREW = 70 / 30; // 2.33
const T_RUN = 266 / 30; // 8.87
const T_STAMP = 442 / 30; // 14.73 — the MERGED moment
const T_BACK = T_STAMP + 0.72; // beat re-entry after the drop-out
const T_END_BEAT = 23.7;

const CHORDS = [
  [220.0, 261.63, 329.63], // Am
  [174.61, 220.0, 261.63], // F
  [196.0, 261.63, 329.63], // C
  [196.0, 246.94, 293.66], // G
];
const ROOTS = [55.0, 43.65, 65.41, 49.0]; // A1 F1 C2 G1
const chordIdx = (t) => Math.floor(t / BAR) % 4;

const inDrop = (t) => t >= T_STAMP && t < T_BACK;

// --- event lists -----------------------------------------------------------
const kicks = [];
for (let t = 0; t < T_END_BEAT; t += BEAT) {
  if (inDrop(t)) continue;
  kicks.push({ t, v: t < T_CREW ? 0.8 : 1 });
}
const hats = [];
for (let t = BEAT / 2; t < T_END_BEAT; t += BEAT) {
  if (inDrop(t)) continue;
  hats.push({ t, v: 0.5 });
}
for (let t = T_RUN; t < T_END_BEAT; t += BEAT / 4) {
  if (inDrop(t) || Math.abs((t / (BEAT / 2)) % 1) < 0.01) continue; // skip slots the 8ths cover
  hats.push({ t, v: 0.22 });
}
const claps = [];
for (let bar = 0; bar * BAR < T_END_BEAT; bar++) {
  for (const b of [1, 3]) {
    const t = bar * BAR + b * BEAT;
    if (t < T_CREW || t >= T_END_BEAT || inDrop(t)) continue;
    claps.push({ t, v: 0.7 });
  }
}
const basses = [];
for (let t = 0, k = 0; t < T_END_BEAT; t += BEAT / 2, k++) {
  if (inDrop(t)) continue;
  basses.push({ t, f: ROOTS[chordIdx(t)], v: (k % 2 === 0 ? 1 : 0.65) * (t < T_CREW ? 0.6 : 1) });
}
const arps = [];
{
  const pat = [0, 1, 2, 1];
  let k = 0;
  for (let t = T_RUN; t < T_END_BEAT; t += BEAT / 4, k++) {
    if (inDrop(t)) continue;
    const ch = CHORDS[chordIdx(t)];
    const inCta = t > 20.0;
    arps.push({ t, f: ch[pat[k % 4]] * 2, v: inCta ? 0.5 : 0.7 });
  }
}

// --- event renderers (write into mono float buffers) ------------------------
const perc = new Float32Array(N);
const mel = new Float32Array(N);

function addEvent(buf, t0, durS, fn) {
  const s0 = Math.max(0, Math.floor(t0 * SR));
  const s1 = Math.min(N, Math.floor((t0 + durS) * SR));
  for (let n = s0; n < s1; n++) {
    const lt = n / SR - t0;
    buf[n] += fn(lt);
  }
}

let noiseSeed = 1;
const rnd = () => {
  // deterministic LCG noise so renders are reproducible
  noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
  return noiseSeed / 4294967296 - 0.5;
};

for (const k of kicks) {
  addEvent(perc, k.t, 0.32, (lt) => {
    const ph = 45 * lt + ((120 - 45) / 30) * (1 - Math.exp(-30 * lt));
    return (Math.sin(TAU * ph) * Math.exp(-lt * 16) + 0.25 * rnd() * Math.exp(-lt * 300)) * 0.85 * k.v;
  });
}
let hp = 0;
for (const h of hats) {
  addEvent(perc, h.t, 0.07, (lt) => {
    const w = rnd();
    const out = w - hp; // crude one-pole highpass
    hp = w * 0.4;
    return out * Math.exp(-lt * 70) * 0.32 * h.v;
  });
}
for (const c of claps) {
  addEvent(perc, c.t, 0.22, (lt) => {
    const burst = 1 + 0.5 * Math.sin(TAU * 50 * lt) * Math.exp(-lt * 60);
    return (rnd() * Math.exp(-lt * 22) * burst + 0.3 * Math.sin(TAU * 190 * lt) * Math.exp(-lt * 30)) * 0.5 * c.v;
  });
}
for (const b of basses) {
  addEvent(mel, b.t, 0.26, (lt) => {
    const env = (1 - Math.exp(-lt * 600)) * Math.exp(-lt * 9);
    const x = Math.sin(TAU * b.f * lt) + 0.35 * Math.sin(TAU * 2 * b.f * lt);
    return Math.tanh(x * 1.6) * env * 0.5 * b.v;
  });
}
for (const a of arps) {
  addEvent(mel, a.t, 0.3, (lt) => {
    const env = (1 - Math.exp(-lt * 500)) * Math.exp(-lt * 11);
    return (Math.sin(TAU * a.f * lt) + 0.25 * Math.sin(TAU * 2 * a.f * lt)) * env * 0.22 * a.v;
  });
}
// riser into the stamp + impact on it
addEvent(perc, T_STAMP - 1.45, 1.45, (lt) => {
  const p = lt / 1.45;
  return rnd() * p * p * 0.5 + 0.1 * Math.sin(TAU * (300 + 600 * p) * lt) * p;
});
addEvent(perc, T_STAMP, 1.4, (lt) => {
  const boomPh = 32 * lt + ((70 - 32) / 8) * (1 - Math.exp(-8 * lt));
  return Math.sin(TAU * boomPh) * Math.exp(-lt * 4) * 0.9 + rnd() * Math.exp(-lt * 6) * 0.4;
});

// --- pads (cheap per-sample), Freeverb, mixdown ------------------------------
function padVoice(ch, t) {
  let s = 0;
  for (const f of ch) for (const d of [0.995, 1.005]) for (let h = 1; h <= 3; h++) s += Math.sin(TAU * f * d * h * t) / (h * 1.4);
  return s / (ch.length * 2 * 1.9);
}
function pad(t) {
  const pos = t / BAR;
  const i = Math.floor(pos);
  const frac = pos - i;
  const xf = 0.1;
  let g = 1;
  let gn = 0;
  if (frac > 1 - xf) {
    const k = (frac - (1 - xf)) / xf;
    g = Math.cos((k * Math.PI) / 2);
    gn = Math.sin((k * Math.PI) / 2);
  }
  return g * padVoice(CHORDS[i % 4], t) + gn * padVoice(CHORDS[(i + 1) % 4], t);
}

const COMB = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
const AP = [556, 441, 341, 225];
const SPREAD = 23;
const ROOM = 0.78;
const DAMP = 0.25;
function makeComb(size) {
  const buf = new Float32Array(size);
  let idx = 0;
  let store = 0;
  return (x) => {
    const out = buf[idx];
    store = out * (1 - DAMP) + store * DAMP;
    buf[idx] = x + store * ROOM;
    idx = idx + 1 === size ? 0 : idx + 1;
    return out;
  };
}
function makeAllpass(size) {
  const buf = new Float32Array(size);
  let idx = 0;
  return (x) => {
    const bo = buf[idx];
    const out = -x + bo;
    buf[idx] = x + bo * 0.5;
    idx = idx + 1 === size ? 0 : idx + 1;
    return out;
  };
}
const combsL = COMB.map((s) => makeComb(s));
const combsR = COMB.map((s) => makeComb(s + SPREAD));
const apsL = AP.map((s) => makeAllpass(s));
const apsR = AP.map((s) => makeAllpass(s + SPREAD));
function reverb(x) {
  const inp = x * 0.015;
  let l = 0;
  let r = 0;
  for (const c of combsL) l += c(inp);
  for (const c of combsR) r += c(inp);
  for (const a of apsL) l = a(l);
  for (const a of apsR) r = a(r);
  return [l, r];
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));
function ramp(t, a, b, va, vb) {
  if (t <= a) return va;
  if (t >= b) return vb;
  return va + ((t - a) / (b - a)) * (vb - va);
}

const data = Buffer.alloc(N * 2 * 2);
let peak = 0;
for (let n = 0; n < N; n++) {
  const t = n / SR;
  // sidechain duck keyed to the kick grid (off during the drop-out)
  const beatPhase = (t % BEAT) / BEAT;
  const ducking = t < T_END_BEAT && !inDrop(t) ? 1 - 0.38 * Math.exp(-beatPhase * 11) : 1;
  const padLvl = inDrop(t) ? 0.62 : 0.42; // pads swell up in the gap
  const dry = pad(t) * padLvl * ducking + mel[n] * ducking + perc[n];
  const [wl, wr] = reverb(pad(t) * 0.3 + mel[n] * 0.35 + perc[n] * 0.05);
  const fade = clamp01(ramp(t, 0, 0.1, 0, 1)) * clamp01(ramp(t, DUR - 0.9, DUR, 1, 0));
  let L = (dry * 0.7 + wl * 0.85) * fade;
  let R = (dry * 0.7 + wr * 0.85) * fade;
  L = Math.tanh(L * 1.15) * 0.72;
  R = Math.tanh(R * 1.15) * 0.72;
  peak = Math.max(peak, Math.abs(L), Math.abs(R));
  data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L * 32767))), n * 4);
  data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R * 32767))), n * 4 + 2);
}

const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);

writeFileSync(OUT, Buffer.concat([header, data]));
console.log(`wrote ${OUT}\n  ${DUR}s STEREO @ ${SR}Hz · ${((44 + data.length) / 1024 / 1024).toFixed(2)} MB · peak ${peak.toFixed(2)}`);
