// Sounds (generated with Web Audio, no files) and confetti.

let ctx = null;
let muted = localStorage.getItem('pb.muted') === '1';

export function audioCtx() {
  return ctx;
}
export function isMuted() {
  return muted;
}
export function setMuted(m) {
  muted = m;
  localStorage.setItem('pb.muted', m ? '1' : '0');
  window.dispatchEvent(new Event('pb:mute'));
}

// Browsers only allow audio after a user gesture; call this from a tap.
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    window.dispatchEvent(new Event('pb:audio'));
  } catch (e) {
    ctx = null;
  }
}

function tone(freq, start, dur, type = 'sine', gain = 0.15) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function sound(name) {
  if (muted || !ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  switch (name) {
    case 'mark':
      tone(660, 0, 0.12, 'triangle');
      tone(990, 0.08, 0.15, 'triangle');
      break;
    case 'notify':
      tone(520, 0, 0.12, 'sine', 0.1);
      tone(780, 0.1, 0.14, 'sine', 0.1);
      break;
    case 'remove':
      tone(440, 0, 0.12, 'sine', 0.1);
      tone(330, 0.1, 0.16, 'sine', 0.1);
      break;
    case 'bingo':
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22, 'square', 0.08));
      break;
    case 'text':
      tone(1320, 0, 0.09, 'sine', 0.12);
      tone(1760, 0.11, 0.12, 'sine', 0.12);
      break;
    case 'deal':
      for (let i = 0; i < 5; i++) tone(300 + i * 60, i * 0.05, 0.06, 'triangle', 0.08);
      break;
  }
}

// ---------- confetti ----------
const COLORS = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#7b5cff', '#ff8fab'];
let pieces = [];
let raf = null;

export function confetti(amount = 160) {
  const canvas = document.getElementById('confetti');
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let i = 0; i < amount; i++) {
    pieces.push({
      x: innerWidth / 2 + (Math.random() - 0.5) * innerWidth * 0.4,
      y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 14 - 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      life: 0,
    });
  }
  if (raf) return;
  const step = () => {
    c.clearRect(0, 0, innerWidth, innerHeight);
    pieces = pieces.filter((p) => p.y < innerHeight + 40 && p.life < 400);
    for (const p of pieces) {
      p.life++;
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.r);
      c.fillStyle = p.color;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      c.restore();
    }
    if (pieces.length) raf = requestAnimationFrame(step);
    else {
      raf = null;
      c.clearRect(0, 0, innerWidth, innerHeight);
    }
  };
  raf = requestAnimationFrame(step);
}

export function buzz(pattern = 30) {
  if (navigator.vibrate) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {}
  }
}
