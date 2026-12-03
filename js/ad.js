// "A word from our sponsor": a full-screen ad for Premier Duo Permanent Lighting.
// - Shows at a random time, about once an hour (45–75 min apart), remembered
//   across reloads in localStorage.
// - Has to be watched for 10 seconds (time only counts while the page is
//   visible) before it can be closed.
// - Tapping anywhere on the ad opens the website in a new tab.
// - Add ?ad to the URL to see it right away.

const SITE = 'https://www.premierduopermanentlighting.com/';
const KEY = 'pb.ad.next';
const MIN = 60 * 1000;
const WATCH_MS = 10 * 1000;
const SLIDE_MS = 2600;

const SLIDES = [
  { src: 'img/ad/house-hero.jpg', caption: 'Warm white, every night' },
  { src: 'img/ad/house-color.jpg', caption: 'Any color you want' },
  { src: 'img/ad/house-purple.jpg', caption: 'Run it all from your phone' },
  { src: 'img/ad/daytime.jpg', caption: 'Tucked out of sight by day' },
  { src: 'img/ad/free-quotes.jpg', caption: 'Free quotes · Locally owned in Macomb' },
];

let busyUntil = 0;
let showing = false;
let preloaded = false;

const rand = (a, b) => a + Math.random() * (b - a);

// The game calls this while the camera is open, so the ad never lands mid-photo.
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

function preload() {
  if (preloaded) return;
  preloaded = true;
  for (const s of [...SLIDES, { src: 'img/ad/logo.jpg' }]) {
    const i = new Image();
    i.src = s.src;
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
  if (new URLSearchParams(location.search).has('ad')) {
    preload();
    setTimeout(showAd, 1500);
  }
  setInterval(() => {
    const due = nextTime() - Date.now();
    if (due < 2 * MIN) preload();
    if (due <= 0 && canShowNow()) showAd();
  }, 15 * 1000);
}

export function showAd() {
  if (showing) return;
  showing = true;
  scheduleNext(rand(45, 75) * MIN);
  preload();

  const el = document.createElement('div');
  el.className = 'ad-overlay';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Advertisement: Premier Duo Permanent Lighting');
  const R = 15;
  const C = 2 * Math.PI * R;
  el.innerHTML = `
    <div class="ad-top">
      <span class="ad-label">📺 A word from our sponsor</span>
      <button class="ad-close" disabled aria-label="Close ad in 10 seconds">
        <svg viewBox="0 0 36 36" class="ad-ring"><circle cx="18" cy="18" r="${R}" class="ad-ring-bg"/><circle cx="18" cy="18" r="${R}" class="ad-ring-fg" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>
        <span class="ad-count">10</span>
      </button>
    </div>
    <a class="ad-body" href="${SITE}" target="_blank" rel="noopener">
      <img class="ad-logo" src="img/ad/logo.jpg" alt="Premier Duo Permanent Lighting">
      <div class="ad-stage">
        ${SLIDES.map((s, i) => `<figure class="ad-slide${i === 0 ? ' on' : ''}"><img src="${s.src}" alt=""><figcaption>${s.caption}</figcaption></figure>`).join('')}
        <div class="ad-dots">${SLIDES.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>
      </div>
      <h2 class="ad-head">Your home, in a <em>new light.</em></h2>
      <p class="ad-sub">Permanent roofline lighting for Macomb and Western Illinois. One install, any color, run from your phone.</p>
      <span class="ad-cta">Request my lighting quote <span aria-hidden="true">↗</span></span>
      <span class="ad-url">premierduopermanentlighting.com</span>
    </a>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));

  // Slideshow
  const slides = [...el.querySelectorAll('.ad-slide')];
  const dots = [...el.querySelectorAll('.ad-dots i')];
  let cur = 0;
  const slideTimer = setInterval(() => {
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
      el.querySelector('.ad-label').textContent = '📺 Sponsored';
    }
  }, 100);

  const close = () => {
    if (btn.disabled) return;
    clearInterval(slideTimer);
    document.removeEventListener('keydown', onKey);
    el.classList.remove('in');
    setTimeout(() => el.remove(), 250);
    showing = false;
    window.dispatchEvent(new Event('pb:adclosed'));
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  btn.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
}
