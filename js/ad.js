// Fake "commercial breaks". Three ads take turns, always in this order:
//   1. Premier Duo Permanent Lighting
//   2. Goose & Meyer, a (fake) soffit-injury law firm
//   3. The Cash-Only Yard Sale Society, a (fake) secret group (js/groupad.js)
// - An ad shows at a random time, about once an hour (45–75 min apart),
//   remembered across reloads in localStorage. The law firm ad only ever shows
//   after the lighting ad, and the yard sale group only after the law firm.
// - Each ad has to be watched for 10 seconds (time only counts while the page
//   is visible) before it can be closed.
// - Neither ad is a link: tapping them does nothing.
// - Add ?ad to the URL to see the lighting ad right away, ?ad2 for the law firm,
//   ?ad3 for the yard sale group.

import { groupBody, GROUP_IMAGES } from './groupad.js';

const KEY = 'pb.ad.next';
const LAST = 'pb.ad.last'; // which ad played last: 'light', 'law' or 'group'
const ORDER = ['light', 'law', 'group'];
const MIN = 60 * 1000;
const WATCH_MS = 10 * 1000;
const SLIDE_MS = 2600;

const LIGHT_SLIDES = [
  { src: 'img/ad/house-hero.jpg', caption: 'Warm white, every night' },
  { src: 'img/ad/house-color.jpg', caption: 'Any color you want' },
  { src: 'img/ad/house-purple.jpg', caption: 'Run it all from your phone' },
  { src: 'img/ad/daytime.jpg', caption: 'Tucked out of sight by day' },
  { src: 'img/ad/free-quotes.jpg', caption: 'Free quotes · Locally owned in Macomb' },
];
const LAW_SLIDES = [
  { src: 'img/ad/law/soffit-hole.jpg', caption: 'Holes in your soffit?' },
  { src: 'img/ad/law/dangling.jpg', caption: 'Lights left dangling?' },
  { src: 'img/ad/law/jagged-hole.jpg', caption: 'Jagged holes & exposed wiring?' },
  { src: 'img/ad/law/spray-foam.jpg', caption: 'Spray-foam “repairs”?' },
  { src: 'img/ad/law/wires-hanging.jpg', caption: 'Wires hanging off your house?' },
  { src: 'img/ad/law/taped-box.jpg', caption: 'Electrical tape “junction boxes”?' },
];

// Cheesy law firm logo, with the firm's mascot: Attorney R. Goose.
const LAW_LOGO = `<svg class="law-logo" viewBox="0 0 360 214" role="img" aria-label="Goose and Meyer, Attorneys at Law">
  <defs>
    <linearGradient id="gm-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd34d"/><stop offset=".55" stop-color="#e0a100"/><stop offset="1" stop-color="#ffe680"/>
    </linearGradient>
    <linearGradient id="gm-navy" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b3a8a"/><stop offset="1" stop-color="#0a1a4a"/>
    </linearGradient>
    <clipPath id="gm-badge"><circle cx="72" cy="104" r="54"/></clipPath>
  </defs>
  <rect x="4" y="4" width="352" height="176" rx="18" fill="url(#gm-navy)" stroke="url(#gm-gold)" stroke-width="6"/>
  <rect x="14" y="14" width="332" height="156" rx="12" fill="none" stroke="#ffd34d" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round"/>
  <!-- mascot badge -->
  <circle cx="72" cy="104" r="58" fill="url(#gm-gold)"/>
  <g clip-path="url(#gm-badge)">
    <rect x="10" y="40" width="130" height="130" fill="#c8102e"/>
    <path d="M10,52 L134,52" stroke="#e8354f" stroke-width="10"/><path d="M10,72 L134,72" stroke="#e8354f" stroke-width="10"/>
    <!-- suit -->
    <path d="M18,170 Q22,126 72,122 Q122,126 126,170Z" fill="#0f1f4f"/>
    <path d="M58,124 L72,150 L86,124Z" fill="#fff"/>
    <path d="M68,128 L76,128 L79,152 L72,160 L65,152Z" fill="#ffd34d" stroke="#8a6200" stroke-width="1.2"/>
    <path d="M52,124 L72,150 L60,160 L44,130Z" fill="#1b3a8a"/><path d="M92,124 L72,150 L84,160 L100,130Z" fill="#1b3a8a"/>
    <!-- neck & head -->
    <path d="M64,128 Q60,100 66,82 L80,82 Q82,104 82,128Z" fill="#fff" stroke="#1d1155" stroke-width="2.5"/>
    <ellipse cx="76" cy="72" rx="21" ry="18" fill="#fff" stroke="#1d1155" stroke-width="2.5"/>
    <path d="M93,66 Q114,68 116,74 Q110,80 93,80Z" fill="#ff9a1f" stroke="#1d1155" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M94,73 L113,74" stroke="#1d1155" stroke-width="1.6"/>
    <circle cx="82" cy="66" r="3.4" fill="#1d1155"/>
    <path d="M74,58 L90,55" stroke="#1d1155" stroke-width="3" stroke-linecap="round"/>
    <!-- slicked-back hair -->
    <path d="M58,64 Q64,46 84,52 Q72,52 66,62Z" fill="#1d1155"/>
  </g>
  <circle cx="72" cy="104" r="58" fill="none" stroke="#1d1155" stroke-width="3"/>
  <!-- name -->
  <text x="236" y="46" class="gm-small">★ THE LAW OFFICES OF ★</text>
  <text x="236" y="96" class="gm-name">GOOSE</text>
  <text x="236" y="140" class="gm-name gm-name2">&amp; MEYER</text>
  <text x="236" y="162" class="gm-small">ATTORNEYS AT LAW</text>
  <!-- lightning bolt -->
  <path transform="translate(346 18) scale(.62) translate(-332 -20)" d="M332,20 L314,58 L328,58 L316,92 L344,48 L330,48 L342,20Z" fill="url(#gm-gold)" stroke="#1d1155" stroke-width="2" stroke-linejoin="round"/>
  <!-- ribbon -->
  <path d="M20,186 l18,-6 v26 l-18,6 l8,-13z" fill="#8f0b20" stroke="#1d1155" stroke-width="2"/>
  <path d="M340,186 l-18,-6 v26 l18,6 l-8,-13z" fill="#8f0b20" stroke="#1d1155" stroke-width="2"/>
  <rect x="34" y="176" width="292" height="30" rx="4" fill="#c8102e" stroke="#1d1155" stroke-width="2.5"/>
  <text x="180" y="197" class="gm-ribbon">SOFFIT · WIRING · LIGHTING CLAIMS</text>
</svg>`;

let busyUntil = 0;
let showing = false;
const preloaded = new Set();

const rand = (a, b) => a + Math.random() * (b - a);

// The game calls this while the camera is open, so an ad never lands mid-photo.
export function adBusy(ms = 2 * MIN) {
  busyUntil = ms ? Date.now() + ms : 0;
}

function nextTime() {
  const v = Number(localStorage.getItem(KEY));
  return Number.isFinite(v) && v > 0 ? v : 0;
}
function scheduleNext(fromNow) {
  localStorage.setItem(KEY, String(Date.now() + fromNow));
}
// Always in ORDER: lighting, then the law firm, then the yard sale group, then lighting again.
function nextKind() {
  const i = ORDER.indexOf(localStorage.getItem(LAST));
  return ORDER[(i + 1) % ORDER.length]; // nothing played yet (-1) → lighting
}

function preload(kind) {
  if (preloaded.has(kind)) return;
  preloaded.add(kind);
  const srcs =
    kind === 'group' ? GROUP_IMAGES : kind === 'law' ? LAW_SLIDES.map((s) => s.src) : [...LIGHT_SLIDES.map((s) => s.src), 'img/ad/logo.jpg'];
  for (const src of srcs) {
    const i = new Image();
    i.src = src;
  }
}

function canShowNow() {
  if (showing || document.visibilityState !== 'visible') return false;
  if (Date.now() < busyUntil) return false;
  const modal = document.getElementById('modal');
  if (modal && !modal.classList.contains('hidden')) return false; // photo preview, share sheet…
  const loading = document.getElementById('screen-loading');
  if (loading && !loading.classList.contains('hidden')) return false;
  return true;
}

export function initAds() {
  if (!nextTime()) scheduleNext(rand(30, 75) * MIN); // first ad: 30–75 min after first visit
  const q = new URLSearchParams(location.search);
  if (q.has('ad') || q.has('ad2') || q.has('ad3')) {
    const kind = q.has('ad3') ? 'group' : q.has('ad2') ? 'law' : 'light';
    preload(kind);
    setTimeout(() => showAd(kind, true), 1500);
  }
  setInterval(() => {
    const due = nextTime() - Date.now();
    if (due < 2 * MIN) preload(nextKind());
    if (due <= 0 && canShowNow()) showAd();
  }, 15 * 1000);
}

const slideMarkup = (slides) => `
  ${slides.map((s, i) => `<figure class="ad-slide${i === 0 ? ' on' : ''}">${s.svg || `<img src="${s.src}" alt="">`}<figcaption>${s.caption}</figcaption></figure>`).join('')}
  <div class="ad-dots">${slides.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>`;

function lightBody() {
  return `
    <div class="ad-body">
      <img class="ad-logo" src="img/ad/logo.jpg" alt="Premier Duo Permanent Lighting">
      <div class="ad-stage">${slideMarkup(LIGHT_SLIDES)}</div>
      <h2 class="ad-head">Your home, in a <em>new light.</em></h2>
      <p class="ad-sub">Permanent roofline lighting for Macomb and Western Illinois. One install, any color, run from your phone.</p>
      <span class="ad-cta">Request my lighting quote</span>
      <span class="ad-url">premierduopermanentlighting.com</span>
    </div>`;
}

function lawBody() {
  return `
    <div class="ad-body">
      <div class="law-alert">⚠️ ATTENTION WESTERN ILLINOIS HOMEOWNERS ⚠️</div>
      ${LAW_LOGO}
      <div class="ad-stage law-stage">${slideMarkup(LAW_SLIDES)}</div>
      <h2 class="law-head">Bad permanent lighting install?<br>You may be entitled to <span>COMPENSATION!</span></h2>
      <ul class="law-list">
        <li>🕳️ Holes in your soffit</li>
        <li>💡 Lights unattached</li>
        <li>⚡ Faulty wiring</li>
      </ul>
      <p class="law-sub">If a so-called “installer” left your roofline looking like this, call Goose &amp; Meyer. <strong>We’ll help you find a remedy.</strong></p>
      <p class="law-quote">“If your lights won’t stick, give us a ring QUICK!”<br><span>— Attorney R. Goose, Senior Partner</span></p>
      <span class="law-cta">📞 CALL NOW: (309) 555-0142</span>
      <div class="law-badges"><span>NO WIN<br>NO FEE*</span><span>FREE SOFFIT<br>REVIEW</span><span>SE HABLA<br>SOFFIT</span></div>
      <p class="law-fine">*Paid attorney advertisement (not really). Goose &amp; Meyer is not a real law firm and this is not legal advice. Attorney R. Goose is a bird. Past results do not guarantee future soffits.</p>
    </div>`;
}

export function showAd(kind = nextKind(), preview = false) {
  if (showing) return;
  showing = true;
  if (!preview) {
    scheduleNext(rand(45, 75) * MIN);
    localStorage.setItem(LAST, kind);
  }
  preload(kind);
  const law = kind === 'law';
  const group = kind === 'group';
  const LABELS = {
    light: ['📺 A word from our sponsor', '📺 Sponsored'],
    law: ['⚖️ A word from our lawyers', '⚖️ Attorney advertising'],
    group: ['🤫 Sponsored (anonymously)', '🤫 You didn’t see this'],
  };

  const el = document.createElement('div');
  el.className = `ad-overlay${law ? ' ad-law' : group ? ' ad-group' : ''}`;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', law ? 'Advertisement: Goose and Meyer, Attorneys at Law' : group ? 'Advertisement: The Cash-Only Yard Sale Society' : 'Advertisement: Premier Duo Permanent Lighting');
  const R = 15;
  const C = 2 * Math.PI * R;
  el.innerHTML = `
    <div class="ad-top">
      <span class="ad-label">${LABELS[kind][0]}</span>
      <button class="ad-close" disabled aria-label="Close ad in 10 seconds">
        <svg viewBox="0 0 36 36" class="ad-ring"><circle cx="18" cy="18" r="${R}" class="ad-ring-bg"/><circle cx="18" cy="18" r="${R}" class="ad-ring-fg" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>
        <span class="ad-count">10</span>
      </button>
    </div>
    ${law ? lawBody() : group ? groupBody() : lightBody()}`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));

  // Slideshow
  const slides = [...el.querySelectorAll('.ad-slide')];
  const dots = [...el.querySelectorAll('.ad-dots i')];
  let cur = 0;
  const slideTimer = setInterval(() => {
    if (!slides.length) return; // the group ad has no slideshow
    slides[cur].classList.remove('on');
    dots[cur].classList.remove('on');
    cur = (cur + 1) % slides.length;
    slides[cur].classList.add('on');
    dots[cur].classList.add('on');
  }, SLIDE_MS);

  // Forced 10-second watch (only counts while the page is on screen)
  const btn = el.querySelector('.ad-close');
  const ring = el.querySelector('.ad-ring-fg');
  const count = el.querySelector('.ad-count');
  let watched = 0;
  let last = performance.now();
  const tick = setInterval(() => {
    const now = performance.now();
    if (document.visibilityState === 'visible') watched += Math.min(now - last, 500);
    last = now;
    const left = Math.max(0, WATCH_MS - watched);
    ring.setAttribute('stroke-dashoffset', ((watched / WATCH_MS) * C).toFixed(2));
    count.textContent = String(Math.ceil(left / 1000));
    if (left <= 0) {
      clearInterval(tick);
      btn.disabled = false;
      btn.classList.add('ready');
      btn.setAttribute('aria-label', 'Close ad');
      btn.innerHTML = '<span>Back to judging</span> ✕';
      el.querySelector('.ad-label').textContent = LABELS[kind][1];
    }
  }, 100);

  const close = () => {
    if (btn.disabled) return;
    clearInterval(slideTimer);
    document.removeEventListener('keydown', onKey);
    el.classList.remove('in');
    setTimeout(() => el.remove(), 250);
    showing = false;
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  btn.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
}
