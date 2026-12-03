// Fake iPhone texts from Emmett Hall. The host sends them to chosen players
// from a hidden panel (tap the HOST badge); see sendEmmettPanel in app.js.
// Add ?text to the URL to preview one.
import { sound, buzz } from './fx.js';

const SEEN = 'pb.text.seen';
const SHOW_MS = 9000;

// {name} is replaced with the recipient's name.
export const MESSAGES = [
  // Ladders, skills, freeloading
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
  '{name}, it’s me again. Do your lights still work? Great, I’ll take the credit.',
  'I’ll be there at 9. AM or PM is between me and God.',
  'Can you Venmo me a deposit? Not for your lights. For the deposit I owe the last guy.',
  // Parole & a colorful record
  'Hey {name}, I can install lights anywhere in the state. ONLY this state. My parole officer was very clear.',
  'Can’t make it to your out-of-state Christmas, {name}. Me and state lines are on a court-ordered break.',
  'My parole officer says I need steady employment. Can you hire me to light your house? Asking legally.',
  'Sorry I missed your call, I was checking in with my parole officer. He says hi. He also wants lights.',
  'Lots of misdemeanors, zero felonies. In this business we call that attention to detail. 💡',
  'My record is like my lights, {name}: long, colorful, and visible from the street.',
  'I’m a professional: a dozen misdemeanors and not ONE felony. Ask about our warranty!',
  '{name}, quick favor. If anyone asks, I was installing lights at your house Tuesday night.',
  'Fun fact: I’m the only lighting installer in Western Illinois who’s been arrested at a Dairy Queen. That’s called brand awareness. 🍦',
  // Power couple
  'We’re a power couple, {name}. She handles the lights. I handle the power… naps.',
  'Power couple tip: one of us climbs the ladder, the other one films it for content. Guess which one I am.',
  'People call us a power couple. Mostly because I keep borrowing their outlets.',
  'Premier DUO. She’s the premier. I’m the duo.',
  // Work ethic & job hopping
  'New job update: I install permanent lighting now! Previous job: 3 weeks. Job before that: one lunch break.',
  'My résumé is longer than your roofline, {name}. I’ve had 40 jobs since June.',
  'Permanent lighting: the first permanent thing in my entire career. 🙏',
  'I’ve been at this job 11 days. That’s a personal record. Treat yourself to lights to celebrate.',
  '{name}, I’d give you a reference from my last boss, but I can’t remember which one that was.',
  'I give my two weeks’ notice on my first day. Saves everyone time.',
  'Work-life balance: I work, then I take a life-sized break. Book your install today!',
  'My LinkedIn says “Serial Entrepreneur.” My mom says “can’t hold a job.” Tomato, tomahto.',
  'Hey {name}, I’d come install today, but I’m in a “creative season” and it’s mostly naps.',
  // Social media "celebrity"
  'Did you see my last TikTok, {name}? 14 views. Basically viral. Like and subscribe for lighting tips.',
  'Heads up {name}: I’m filming your install for my followers. All 37 of them are VERY invested.',
  'Influencer discount! Tag me in your Christmas lights post and I’ll consider it payment. (I still need cash.)',
  'I’m kind of a big deal online, {name}. My mom shared my reel TWICE.',
  'Can’t talk, going live for my fans. It’s me, a ladder, and a lot of hesitation. 🎥',
  'Can you leave me a 5-star review? I’m building my personal brand. Also my ladder skills. Mostly my brand.',
  'Blue check pending ✔️ Lights pending 💡 Both will happen once someone else does the work.',
];

let showing = false;
const queue = [];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// A random message this player hasn't seen yet (repeats only after all are seen).
function randomTemplate() {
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
  return MESSAGES[i];
}

export function initTexts() {
  localStorage.removeItem('pb.text.next'); // old auto-after-ad schedule
  if (new URLSearchParams(location.search).has('text')) setTimeout(() => showText(''), 1500);
}

// Show a text. An empty template means "pick a random one".
export function showText(template) {
  queue.push(template);
  if (!showing) next();
}

function next() {
  if (!queue.length) return;
  showing = true;
  const template = queue.shift() || randomTemplate();
  const name = (localStorage.getItem('pb.name') || '').trim() || 'buddy';
  const text = template.replaceAll('{name}', name);

  const el = document.createElement('div');
  el.className = 'ios-note';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <div class="ios-avatar" aria-hidden="true">EH<span class="ios-badge"><svg viewBox="0 0 20 20"><path d="M10 3.2c-4.3 0-7.6 2.8-7.6 6.3 0 2 1.1 3.8 2.9 4.9-.2 1-.8 2-1.6 2.6 1.6 0 3-.6 4-1.4.7.2 1.5.3 2.3.3 4.3 0 7.6-2.8 7.6-6.4S14.3 3.2 10 3.2z" fill="#fff"/></svg></span></div>
    <div class="ios-main">
      <div class="ios-head"><strong>Emmett Hall</strong><span>now</span></div>
      <div class="ios-body">${esc(text)}</div>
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
      if (queue.length) setTimeout(next, 500);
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
