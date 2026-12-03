// A fake iPhone text from Emmett Hall that drops in about 5 minutes after the
// sponsor ad closes. Each player gets a random message, addressed to them.
// Add ?text to the URL to see one right away.
import { sound, buzz } from './fx.js';

const KEY = 'pb.text.next';
const SEEN = 'pb.text.seen';
const MIN = 60 * 1000;
const SHOW_MS = 9000;

// {name} is replaced with the player's name.
const MESSAGES = [
  'Hey {name}, are you ready to light up your life? 💡',
  'I have a degree in car sales, which qualifies me to drill jagged holes in your soffit.',
  '{name}! Quick question: how tall is your house? Asking for my ladder anxiety.',
  'Good news, {name}: I can install your lights. Bad news: you’ll have to hold the ladder. And climb it.',
  'Permanent lighting, temporary courage. When are you free, {name}?',
  'I don’t do heights, but I’m GREAT at pointing up at where the lights should go 👆',
  'Hey {name}, I’ll swing by around dinner time to “look at your roofline.” What are we having?',
  'Free quote! Also, can I borrow your drill? And your ladder? And your truck? And your fridge?',
  'Reminder: my lights are permanent. My work ethic is seasonal.',
  '{name}, I can make your house visible from space. I just can’t make myself go past the second rung.',
  'Do you have a teenager who isn’t scared of ladders? Asking for a business.',
  'Just watched my 3rd YouTube video on electrical work. Basically certified. When can I start, {name}?',
  'I’ll do your lights for free if I can crash on your couch until spring.',
  'Every color of the rainbow, controlled from your phone! Speaking of phones, mine’s at 2%. Can I come charge it at your place?',
  '{name}, your roof is looking dark. So is my future. Let’s fix one of them.',
  'Want lights that last forever? So does my tab at your house. I’ll Venmo you later 😇',
];

let showing = false;

const rand = (a, b) => a + Math.random() * (b - a);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function pickMessage() {
  // Random for each player, without repeats until they've seen them all.
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN) || '[]');
  } catch (e) {}
  let pool = MESSAGES.map((_, i) => i).filter((i) => !seen.includes(i));
  if (!pool.length) {
    seen = [];
    pool = MESSAGES.map((_, i) => i);
  }
  const i = pool[Math.floor(Math.random() * pool.length)];
  seen.push(i);
  localStorage.setItem(SEEN, JSON.stringify(seen));
  const name = (localStorage.getItem('pb.name') || '').trim() || 'buddy';
  return MESSAGES[i].replaceAll('{name}', name);
}

function canShowNow() {
  if (showing || document.visibilityState !== 'visible') return false;
  if (document.querySelector('.ad-overlay')) return false;
  const modal = document.getElementById('modal');
  if (modal && !modal.classList.contains('hidden')) return false;
  return true;
}

export function initTexts() {
  // The sponsor ad announces when it's closed; the text follows ~5 min later.
  window.addEventListener('pb:adclosed', () => {
    localStorage.setItem(KEY, String(Date.now() + rand(4, 6) * MIN));
  });
  if (new URLSearchParams(location.search).has('text')) setTimeout(showText, 1500);
  setInterval(() => {
    const due = Number(localStorage.getItem(KEY)) || 0;
    if (!due || Date.now() < due || !canShowNow()) return;
    localStorage.removeItem(KEY);
    // Skip it if the app was closed for ages and it's long overdue.
    if (Date.now() - due < 30 * MIN) showText();
  }, 10 * 1000);
}

export function showText() {
  if (showing) return;
  showing = true;
  const el = document.createElement('div');
  el.className = 'ios-note';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <div class="ios-avatar" aria-hidden="true">EH<span class="ios-badge"><svg viewBox="0 0 20 20"><path d="M10 3.2c-4.3 0-7.6 2.8-7.6 6.3 0 2 1.1 3.8 2.9 4.9-.2 1-.8 2-1.6 2.6 1.6 0 3-.6 4-1.4.7.2 1.5.3 2.3.3 4.3 0 7.6-2.8 7.6-6.4S14.3 3.2 10 3.2z" fill="#fff"/></svg></span></div>
    <div class="ios-main">
      <div class="ios-head"><strong>Emmett Hall</strong><span>now</span></div>
      <div class="ios-body">${esc(pickMessage())}</div>
    </div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  sound('text');
  buzz([30, 60, 30]);

  let gone = false;
  const dismiss = () => {
    if (gone) return;
    gone = true;
    clearTimeout(timer);
    el.classList.remove('in');
    setTimeout(() => {
      el.remove();
      showing = false;
    }, 400);
  };
  const timer = setTimeout(dismiss, SHOW_MS);
  // Tap or swipe up to dismiss, like the real thing.
  let startY = null;
  el.addEventListener('pointerdown', (e) => (startY = e.clientY));
  el.addEventListener('pointerup', (e) => {
    if (startY !== null && startY - e.clientY > 20) dismiss();
    startY = null;
  });
  el.addEventListener('click', dismiss);
}
