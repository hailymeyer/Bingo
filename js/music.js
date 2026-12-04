// Corny game-show music, generated with Web Audio (no files, all original).
// - A swingy "waiting for contestants" theme loops on the start, join and lobby
//   screens. It stops while cards are being played (phones are out in public).
// - Stingers: dun-dun-DUNNN when cards are dealt, a brass fanfare for a bingo,
//   and a sad trombone when the host rejects a bingo.
// The 🎵 button turns the theme on/off; 🔇 silences everything.
import { audioCtx, isMuted } from './fx.js';

const KEY = 'pb.music';
const BPM = 128;
const BEAT = 60 / BPM;
const BAR = 4 * BEAT;
const swing = (b) => (b % 1 === 0.5 ? Math.floor(b) + 0.62 : b); // shuffle the off-beats
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// 8 bars: F6 | D7 | Gm7 | C7 | F6 | D7 | Gm7 C7 | F6 (with a judgy rimshot)
const CHORDS = [
  [[53, 57, 60, 62]], [[54, 57, 60, 62]], [[53, 55, 58, 62]], [[52, 55, 58, 60]],
  [[53, 57, 60, 62]], [[54, 57, 60, 62]], [[53, 55, 58, 62], [52, 55, 58, 60]], [[53, 57, 60, 62]],
];
const BASS = [
  [41, 45, 48, 50], [38, 42, 45, 48], [43, 46, 50, 48], [36, 40, 43, 46],
  [41, 45, 48, 50], [38, 42, 45, 48], [43, 46, 36, 40], [41, 48, 41, null],
];
// [beat, midi, length in beats]
const MELODY = [
  [[0, 72, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 69, 1], [3, 65, 1]],
  [[0, 66, 0.5], [0.5, 69, 0.5], [1, 72, 1], [2, 74, 1.5]],
  [[0, 70, 1], [1, 69, 0.5], [1.5, 67, 0.5], [2, 65, 0.5], [2.5, 67, 0.5], [3, 70, 1]],
  [[0, 72, 2], [2, 76, 1], [3, 72, 1]],
  [[0, 77, 1], [1, 76, 0.5], [1.5, 74, 0.5], [2, 72, 1], [3, 69, 1]],
  [[0, 72, 0.5], [0.5, 72, 0.5], [1, 74, 1], [2, 78, 1], [3, 74, 1]],
  [[0, 79, 1], [1, 77, 0.5], [1.5, 74, 0.5], [2, 76, 1], [3, 79, 1]],
  [],
];

let on = localStorage.getItem(KEY) !== '0';
let want = false; // does the current screen want the theme?
let master = null;
let timer = null;
let nextBar = 0;
let barIndex = 0;

export const musicOn = () => on;
export function setMusicOn(v) {
  on = v;
  localStorage.setItem(KEY, v ? '1' : '0');
  update();
}
// 'theme' on start/join/lobby, 'quiet' while playing.
export function setScene(scene) {
  want = scene === 'theme';
  update();
}

function update() {
  const ctx = audioCtx();
  const play = on && want && !isMuted() && ctx && document.visibilityState === 'visible';
  if (play && !timer) start(ctx);
  else if (!play && timer) stop();
}
window.addEventListener('pb:audio', update);
window.addEventListener('pb:mute', update);
document.addEventListener('visibilitychange', update);

function start(ctx) {
  if (ctx.state === 'suspended') ctx.resume();
  master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 0.8);
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  nextBar = ctx.currentTime + 0.1;
  barIndex = 0;
  timer = setInterval(() => {
    while (nextBar < ctx.currentTime + 0.6) {
      scheduleBar(ctx, master, barIndex % 8, nextBar);
      nextBar += BAR;
      barIndex++;
    }
  }, 100);
}

function stop() {
  clearInterval(timer);
  timer = null;
  const ctx = audioCtx();
  const m = master;
  master = null;
  if (!ctx || !m) return;
  m.gain.cancelScheduledValues(ctx.currentTime);
  m.gain.setValueAtTime(m.gain.value, ctx.currentTime);
  m.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
  setTimeout(() => m.disconnect(), 800);
}

// ---------- instruments ----------
function env(ctx, out, t, dur, peak, attack = 0.01) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, t + Math.max(attack, dur - 0.05));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
  g.connect(out);
  return g;
}
function osc(ctx, type, f, t, dur, dest) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.15);
  return o;
}

// Cheesy organ: a few sine "drawbars" with a wobbly tremolo.
function organ(ctx, out, notes, t, dur, vol = 0.05) {
  const g = env(ctx, out, t, dur, vol, 0.015);
  const trem = ctx.createGain();
  trem.connect(g);
  const lfo = osc(ctx, 'sine', 6.2, t, dur, ctx.createGain());
  const depth = ctx.createGain();
  depth.gain.value = 0.25;
  lfo.disconnect();
  lfo.connect(depth).connect(trem.gain);
  for (const n of notes) {
    osc(ctx, 'sine', hz(n), t, dur, trem);
    const h = ctx.createGain();
    h.gain.value = 0.4;
    h.connect(trem);
    osc(ctx, 'sine', hz(n + 12), t, dur, h);
  }
}
function bass(ctx, out, n, t) {
  const g = env(ctx, out, t, BEAT * 0.8, 0.28, 0.005);
  osc(ctx, 'triangle', hz(n), t, BEAT * 0.8, g);
}
// Brassy lead: sawtooth through a filter that opens on each note, with vibrato.
function brass(ctx, out, n, t, dur, vol = 0.09, slideTo = null) {
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = 2;
  f.frequency.setValueAtTime(500, t);
  f.frequency.exponentialRampToValueAtTime(2600, t + 0.06);
  f.frequency.exponentialRampToValueAtTime(1300, t + dur);
  f.connect(env(ctx, out, t, dur, vol, 0.03));
  const o = osc(ctx, 'sawtooth', hz(n), t, dur, f);
  if (slideTo != null) o.frequency.exponentialRampToValueAtTime(hz(slideTo), t + dur);
  const vib = osc(ctx, 'sine', 5.5, t, dur, ctx.createGain());
  vib.disconnect();
  const vd = ctx.createGain();
  vd.gain.setValueAtTime(0, t);
  vd.gain.linearRampToValueAtTime(hz(n) * 0.012, t + Math.min(dur, 0.4));
  vib.connect(vd).connect(o.frequency);
}
let noiseBuf = null;
function noise(ctx, out, t, dur, vol, type = 'highpass', freq = 7000) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}
function kick(ctx, out, t, vol = 0.35) {
  const g = env(ctx, out, t, 0.12, vol, 0.002);
  const o = osc(ctx, 'sine', 140, t, 0.15, g);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
}
function tom(ctx, out, f, t, vol = 0.3) {
  const g = env(ctx, out, t, 0.14, vol, 0.002);
  const o = osc(ctx, 'sine', f, t, 0.18, g);
  o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.14);
}

function scheduleBar(ctx, out, i, t0) {
  const at = (b) => t0 + swing(b) * BEAT;
  // drums: kick on 1 & 3, brushy snare on 2 & 4, shuffle hi-hat
  if (i !== 7) {
    kick(ctx, out, at(0));
    kick(ctx, out, at(2));
    for (const b of [1, 3]) noise(ctx, out, at(b), 0.12, 0.12, 'bandpass', 2500);
    for (const b of [0, 1, 1.5, 2, 3, 3.5]) noise(ctx, out, at(b), 0.04, b % 1 ? 0.04 : 0.07);
  } else {
    // ba-dum-TSS
    kick(ctx, out, at(0));
    noise(ctx, out, at(2), 0.1, 0.18, 'bandpass', 2000);
    tom(ctx, out, 160, at(2.5));
    kick(ctx, out, at(3), 0.3);
    noise(ctx, out, at(3), 0.9, 0.12, 'highpass', 6000);
  }
  // walking bass
  BASS[i].forEach((n, b) => n != null && bass(ctx, out, n, at(b)));
  // organ comp: Charleston rhythm (1 and the "and" of 2)
  const ch = CHORDS[i];
  if (ch.length === 1) {
    organ(ctx, out, ch[0], at(0), BEAT * 0.9);
    if (i !== 7) organ(ctx, out, ch[0], at(1.5), BEAT * 0.8);
  } else {
    organ(ctx, out, ch[0], at(0), BEAT * 0.9);
    organ(ctx, out, ch[1], at(2), BEAT * 0.9);
  }
  // melody
  for (const [b, n, len] of MELODY[i]) brass(ctx, out, n, at(b), len * BEAT * 0.9);
  // the judgy bit: a sneering trombone "bwaaa-ohh" slide at the end of the loop
  if (i === 7) brass(ctx, out, 65, at(0), BEAT * 1.6, 0.11, 58);
}

// ---------- stingers (sound effects: follow 🔇, not 🎵) ----------
export function jingle(name) {
  const ctx = audioCtx();
  if (isMuted() || !ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const out = ctx.createGain();
  out.gain.value = 0.55;
  out.connect(ctx.destination);
  const t = ctx.currentTime + 0.03;
  if (name === 'drama') {
    // dun dun DUNNN
    brass(ctx, out, 50, t, 0.22, 0.14);
    brass(ctx, out, 49, t + 0.3, 0.22, 0.14);
    brass(ctx, out, 46, t + 0.6, 1.3, 0.16);
    organ(ctx, out, [46, 49, 53], t + 0.6, 1.3, 0.06);
    tom(ctx, out, 90, t + 0.6, 0.4);
  } else if (name === 'fanfare') {
    const notes = [[0, 60, 0.12], [0.13, 64, 0.12], [0.26, 67, 0.12], [0.4, 72, 0.3], [0.75, 67, 0.12], [0.9, 72, 0.9]];
    for (const [d, n, len] of notes) {
      brass(ctx, out, n, t + d, len, 0.11);
      brass(ctx, out, n - 12, t + d, len, 0.06);
    }
    organ(ctx, out, [60, 64, 67, 72], t + 0.9, 0.9, 0.06);
    kick(ctx, out, t + 0.9);
    noise(ctx, out, t + 0.9, 1.2, 0.12, 'highpass', 6000);
  } else if (name === 'sad') {
    // wah, wah, wah, waaaah
    [[0, 64], [0.45, 63], [0.9, 62]].forEach(([d, n]) => brass(ctx, out, n, t + d, 0.38, 0.2));
    brass(ctx, out, 61, t + 1.35, 1.4, 0.2, 59);
  }
}
