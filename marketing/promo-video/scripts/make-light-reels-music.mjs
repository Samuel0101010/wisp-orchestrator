// Original, license-free scores for the two LIGHT-MODE reels (stereo WAV).
// Major-key, brighter than the dark reel's track: soft four-on-the-floor,
// shaker hats, claps, an 8th-note bass, sunny pads, plucked arps, and a riser
// + impact landing exactly on each reel's payoff moment (then a short beat
// drop-out). The speed reel adds a clock-tick rim click — its whole theme.
//
// Anchors mirror the beat configs:
//   idea : crew @204f → 6.80s,  payoff @486f → 16.20s
//   speed: build @230f → 7.67s, stamp @476f  → 15.87s
//
// Usage:  node scripts/make-light-reels-music.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const AUDIO_DIR = resolve(__dirname, '..', 'public', 'audio');
mkdirSync(AUDIO_DIR, { recursive: true });

const SR = 44100;
const DUR = 25.1;
const N = Math.floor(SR * DUR);
const TAU = Math.PI * 2;

// I–V–vi–IV in C — the bright pop progression.
const MAJOR_CHORDS = [
  [261.63, 329.63, 392.0], // C
  [196.0, 246.94, 293.66], // G
  [220.0, 261.63, 329.63], // Am
  [174.61, 220.0, 261.63], // F
];
const MAJOR_ROOTS = [65.41, 49.0, 55.0, 43.65]; // C2 G1 A1 F1

const REELS = [
  {
    name: 'idea',
    file: 'reel-idea-theme.wav',
    bpm: 116,
    chords: MAJOR_CHORDS,
    roots: MAJOR_ROOTS,
    tLift: 204 / 30, // crew beat — claps + arps join
    tStamp: 486 / 30, // payoff reveal — riser, impact, drop-out
    dropLen: 0.62,
    tEndBeat: 23.8,
    tick: false,
    kickLevel: 0.72,
  },
  {
    name: 'speed',
    file: 'reel-speed-theme.wav',
    bpm: 132,
    // vi–IV–I–V — same palette, urgent rotation
    chords: [MAJOR_CHORDS[2], MAJOR_CHORDS[3], MAJOR_CHORDS[0], MAJOR_CHORDS[1]],
    roots: [MAJOR_ROOTS[2], MAJOR_ROOTS[3], MAJOR_ROOTS[0], MAJOR_ROOTS[1]],
    tLift: 230 / 30, // build beat — 16th hats + arps join
    tStamp: 476 / 30, // MERGED stamp + clock freeze
    dropLen: 0.7,
    tEndBeat: 23.9,
    tick: true,
    kickLevel: 0.85,
  },
];

function renderReel(cfg) {
  const BEAT = 60 / cfg.bpm;
  const BAR = BEAT * 4;
  const chordIdx = (t) => Math.floor(t / BAR) % 4;
  const inDrop = (t) => t >= cfg.tStamp && t < cfg.tStamp + cfg.dropLen;

  // --- event lists ---------------------------------------------------------
  const kicks = [];
  for (let t = 0; t < cfg.tEndBeat; t += BEAT) {
    if (inDrop(t)) continue;
    kicks.push({ t, v: (t < cfg.tLift ? 0.8 : 1) * cfg.kickLevel });
  }
  const hats = [];
  for (let t = BEAT / 2; t < cfg.tEndBeat; t += BEAT) {
    if (inDrop(t)) continue;
    hats.push({ t, v: 0.45 });
  }
  for (let t = cfg.tLift; t < cfg.tEndBeat; t += BEAT / 4) {
    if (inDrop(t) || Math.abs((t / (BEAT / 2)) % 1) < 0.01) continue;
    hats.push({ t, v: 0.2 });
  }
  const ticks = [];
  if (cfg.tick) {
    for (let t = 0; t < cfg.tEndBeat; t += BEAT) {
      if (inDrop(t)) continue;
      ticks.push({ t, v: t < cfg.tLift ? 0.8 : 0.55 });
    }
  }
  const claps = [];
  for (let bar = 0; bar * BAR < cfg.tEndBeat; bar++) {
    for (const b of [1, 3]) {
      const t = bar * BAR + b * BEAT;
      if (t < cfg.tLift || t >= cfg.tEndBeat || inDrop(t)) continue;
      claps.push({ t, v: 0.6 });
    }
  }
  const basses = [];
  for (let t = 0, k = 0; t < cfg.tEndBeat; t += BEAT / 2, k++) {
    if (inDrop(t)) continue;
    basses.push({ t, f: cfg.roots[chordIdx(t)], v: (k % 2 === 0 ? 1 : 0.65) * (t < cfg.tLift ? 0.55 : 0.95) });
  }
  const arps = [];
  {
    const pat = [0, 2, 1, 2];
    let k = 0;
    for (let t = cfg.tLift; t < cfg.tEndBeat; t += BEAT / 4, k++) {
      if (inDrop(t)) continue;
      const ch = cfg.chords[chordIdx(t)];
      const late = t > cfg.tStamp + cfg.dropLen + 2;
      arps.push({ t, f: ch[pat[k % 4]] * 2, v: late ? 0.45 : 0.62 });
    }
  }

  // --- render events into mono buffers --------------------------------------
  const perc = new Float32Array(N);
  const mel = new Float32Array(N);

  function addEvent(buf, t0, durS, fn) {
    const s0 = Math.max(0, Math.floor(t0 * SR));
    const s1 = Math.min(N, Math.floor((t0 + durS) * SR));
    for (let n = s0; n < s1; n++) buf[n] += fn(n / SR - t0);
  }

  let noiseSeed = 1;
  const rnd = () => {
    noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
    return noiseSeed / 4294967296 - 0.5;
  };

  for (const k of kicks) {
    addEvent(perc, k.t, 0.3, (lt) => {
      const ph = 48 * lt + ((118 - 48) / 28) * (1 - Math.exp(-28 * lt));
      return (Math.sin(TAU * ph) * Math.exp(-lt * 17) + 0.2 * rnd() * Math.exp(-lt * 300)) * 0.85 * k.v;
    });
  }
  let hp = 0;
  for (const h of hats) {
    addEvent(perc, h.t, 0.06, (lt) => {
      const w = rnd();
      const out = w - hp;
      hp = w * 0.4;
      return out * Math.exp(-lt * 80) * 0.3 * h.v;
    });
  }
  for (const tk of ticks) {
    // woodblock-ish clock tick: short resonant ping
    addEvent(perc, tk.t, 0.05, (lt) => {
      return (Math.sin(TAU * 1750 * lt) * 0.7 + Math.sin(TAU * 2640 * lt) * 0.3) * Math.exp(-lt * 150) * 0.5 * tk.v;
    });
  }
  for (const c of claps) {
    addEvent(perc, c.t, 0.2, (lt) => {
      const burst = 1 + 0.5 * Math.sin(TAU * 55 * lt) * Math.exp(-lt * 60);
      return (rnd() * Math.exp(-lt * 24) * burst + 0.25 * Math.sin(TAU * 210 * lt) * Math.exp(-lt * 32)) * 0.48 * c.v;
    });
  }
  for (const b of basses) {
    addEvent(mel, b.t, 0.24, (lt) => {
      const env = (1 - Math.exp(-lt * 600)) * Math.exp(-lt * 10);
      const x = Math.sin(TAU * b.f * lt) + 0.3 * Math.sin(TAU * 2 * b.f * lt);
      return Math.tanh(x * 1.5) * env * 0.46 * b.v;
    });
  }
  for (const a of arps) {
    addEvent(mel, a.t, 0.28, (lt) => {
      const env = (1 - Math.exp(-lt * 500)) * Math.exp(-lt * 12);
      return (Math.sin(TAU * a.f * lt) + 0.3 * Math.sin(TAU * 3 * a.f * lt)) * env * 0.2 * a.v;
    });
  }
  // riser into the payoff + warm impact on it
  addEvent(perc, cfg.tStamp - 1.4, 1.4, (lt) => {
    const p = lt / 1.4;
    return rnd() * p * p * 0.45 + 0.09 * Math.sin(TAU * (320 + 640 * p) * lt) * p;
  });
  addEvent(perc, cfg.tStamp, 1.3, (lt) => {
    const boomPh = 36 * lt + ((76 - 36) / 8) * (1 - Math.exp(-8 * lt));
    return Math.sin(TAU * boomPh) * Math.exp(-lt * 4.5) * 0.85 + rnd() * Math.exp(-lt * 7) * 0.35;
  });

  // --- pads, Freeverb, mixdown ----------------------------------------------
  function padVoice(ch, t) {
    let s = 0;
    for (const f of ch) for (const d of [0.996, 1.004]) for (let h = 1; h <= 3; h++) s += Math.sin(TAU * f * d * h * t) / (h * 1.4);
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
    return g * padVoice(cfg.chords[i % 4], t) + gn * padVoice(cfg.chords[(i + 1) % 4], t);
  }

  const COMB = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const AP = [556, 441, 341, 225];
  const SPREAD = 23;
  const ROOM = 0.74;
  const DAMP = 0.3;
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
  const ramp = (t, a, b, va, vb) => (t <= a ? va : t >= b ? vb : va + ((t - a) / (b - a)) * (vb - va));

  const data = Buffer.alloc(N * 2 * 2);
  let peak = 0;
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const beatPhase = (t % BEAT) / BEAT;
    const ducking = t < cfg.tEndBeat && !inDrop(t) ? 1 - 0.34 * Math.exp(-beatPhase * 11) : 1;
    const padLvl = inDrop(t) ? 0.58 : 0.4;
    const dry = pad(t) * padLvl * ducking + mel[n] * ducking + perc[n];
    const [wl, wr] = reverb(pad(t) * 0.28 + mel[n] * 0.33 + perc[n] * 0.05);
    const fade = clamp01(ramp(t, 0, 0.1, 0, 1)) * clamp01(ramp(t, DUR - 0.9, DUR, 1, 0));
    let L = (dry * 0.7 + wl * 0.85) * fade;
    let R = (dry * 0.7 + wr * 0.85) * fade;
    L = Math.tanh(L * 1.12) * 0.7;
    R = Math.tanh(R * 1.12) * 0.7;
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

  const out = resolve(AUDIO_DIR, cfg.file);
  writeFileSync(out, Buffer.concat([header, data]));
  console.log(`wrote ${out}\n  ${DUR}s STEREO @ ${SR}Hz · ${((44 + data.length) / 1024 / 1024).toFixed(2)} MB · peak ${peak.toFixed(2)}`);
}

for (const cfg of REELS) renderReel(cfg);
