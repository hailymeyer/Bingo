import { PATTERNS, PATTERN_KEYS, progress, previewSet } from './patterns.js';
import { downscale } from './image.js';
import { sound, confetti, unlockAudio, isMuted, setMuted, buzz } from './fx.js';
import { setScene, setMusicOn, musicOn, jingle } from './music.js';
import { LOGO_SVG } from './logo.js';
import { initAds, adBusy } from './ad.js';
import { initTexts, showText, MESSAGES } from './textmsg.js';

// ---------------------------------------------------------------------------
// Small DOM helpers
// ---------------------------------------------------------------------------
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const initial = (name) => (String(name || '?').trim()[0] || '?').toUpperCase();
const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const MIN_POOL = 24;
const MAX_SQUARES = 10;
const TARGET_SQUARES = 8;

// Firestore waits forever when it can't reach the server (or the database
// doesn't exist), so give up after a while with a clear message.
function withTimeout(promise, ms = 15000) {
  let t;
  const timeout = new Promise((_, reject) => {
    t = setTimeout(
      () =>
        reject(
          Object.assign(new Error('timeout'), {
            code: 'timeout',
            userMessage: navigator.onLine
              ? "Couldn't reach the game server. Check your connection and try again. (If this keeps happening, the Firebase database may not be set up.)"
              : 'No connection. Try again when you have signal.',
          }),
        ),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t));
}

function show(screen) {
  for (const el of document.querySelectorAll('.screen')) el.classList.toggle('hidden', el.id !== `screen-${screen}`);
  if (screen === 'home' || screen === 'join') setScene('theme');
  else if (screen === 'loading') setScene('quiet');
}

// ---------------------------------------------------------------------------
// Toasts, modals, banner
// ---------------------------------------------------------------------------
function toast(msg, opts = {}) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast' + (opts.kind ? ` toast-${opts.kind}` : '');
  el.innerHTML = `<span>${esc(msg)}</span>`;
  if (opts.action) {
    const b = document.createElement('button');
    b.textContent = opts.action;
    b.onclick = () => {
      el.remove();
      opts.onAction();
    };
    el.appendChild(b);
  }
  box.appendChild(el);
  const t = setTimeout(() => el.remove(), opts.duration || 3500);
  el.addEventListener('click', (e) => {
    if (e.target.tagName !== 'BUTTON') {
      clearTimeout(t);
      el.remove();
    }
  });
  while (box.children.length > 4) box.firstChild.remove();
}

function errorToast(e, fallback = 'Something went wrong. Try again.') {
  console.error(e);
  let msg = fallback;
  const code = e && e.code ? String(e.code) : '';
  if (e && e.code === 'timeout') msg = e.userMessage;
  else if (code.includes('permission-denied') || code.includes('unauthorized')) msg = "That isn't allowed right now.";
  else if (code.includes('unavailable') || code.includes('retry-limit') || !navigator.onLine)
    msg = 'No connection. Try again when you have signal.';
  else if (e && e.userMessage) msg = e.userMessage;
  toast(msg, { kind: 'error', duration: 5000 });
}

let modalClose = null;
function openModal(html, cls = '') {
  closeModal();
  const m = $('#modal');
  m.className = `modal ${cls}`;
  m.innerHTML = `<div class="sheet">${html}</div>`;
  m.onclick = (e) => {
    if (e.target === m) closeModal();
  };
  return new Promise((resolve) => {
    modalClose = resolve;
  });
}
function closeModal(value) {
  const m = $('#modal');
  m.className = 'modal hidden';
  m.innerHTML = '';
  const c = modalClose;
  modalClose = null;
  if (c) c(value);
}

function ask(title, body, okLabel = 'OK', danger = false) {
  const p = openModal(`
    <h3>${esc(title)}</h3>
    ${body ? `<p class="muted">${esc(body)}</p>` : ''}
    <div class="row">
      <button class="btn ghost" data-act="no">Cancel</button>
      <button class="btn ${danger ? 'danger' : 'primary'}" data-act="yes">${esc(okLabel)}</button>
    </div>`);
  $('#modal [data-act="no"]').onclick = () => closeModal(false);
  $('#modal [data-act="yes"]').onclick = () => closeModal(true);
  return p.then((v) => v === true);
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
let F; // firebase module
let db, auth, storage, fs, st;

const S = {
  uid: null,
  code: null,
  game: null,
  players: new Map(),
  squares: new Map(),
  marks: new Map(),
  winners: new Map(),
  ready: {},
  live: {},
  fromCache: {},
  unsubs: [],
  marksUnsub: null,
  marksRound: null,
  uploads: new Map(), // card index -> {status, blob, targets, squareId, groupId, path, uploaded}
  urlCache: new Map(),
  creatingWinner: new Set(),
  deletingWinner: new Set(),
  myDeletes: new Set(),
  bannerSeen: new Set(),
  shownTexts: new Set(),
  revealOpen: null,
};

async function boot() {
  setupStatic();
  initAds();
  initTexts();
  try {
    F = await import('./firebase.js');
  } catch (e) {
    console.error(e);
    $('#screen-loading').innerHTML =
      '<p>Could not load the game. Check your connection and <a href="">reload</a>.</p>';
    return;
  }
  ({ db, auth, storage, fs, st } = F);

  F.authMod.onAuthStateChanged(auth, (user) => {
    if (user) {
      const first = !S.uid;
      S.uid = user.uid;
      if (first) route();
    }
  });
  try {
    await F.authMod.signInAnonymously(auth);
  } catch (e) {
    console.error(e);
    $('#screen-loading').innerHTML =
      `<p>Could not sign in (${esc(e.code || e.message)}).</p><p class="muted">If you're the organiser, check that Anonymous sign-in is turned on and this site's domain is in Firebase Auth → Authorized domains.</p>`;
  }
  window.addEventListener('hashchange', route);
}

function codeFromUrl() {
  const h = location.hash.replace(/^#\/?/, '').trim().toUpperCase();
  if (/^[A-Z0-9]{4,6}$/.test(h)) return h;
  const q = new URLSearchParams(location.search).get('g');
  if (q && /^[A-Za-z0-9]{4,6}$/.test(q)) return q.toUpperCase();
  return null;
}

async function route() {
  if (!S.uid) return;
  const code = codeFromUrl();
  if (!code) {
    leaveGame();
    showHome();
    return;
  }
  if (S.code === code) return;
  leaveGame();
  show('loading');
  $('#screen-loading').innerHTML = '<div class="spinner big"></div>';
  try {
    const g = await withTimeout(fs.getDoc(fs.doc(db, 'games', code)));
    if (!g.exists()) {
      toast(`No game with code ${code}.`, { kind: 'error' });
      history.replaceState(null, '', location.pathname);
      showHome();
      return;
    }
    const me = await withTimeout(fs.getDoc(fs.doc(db, 'games', code, 'players', S.uid)));
    if (me.exists()) enterGame(code);
    else showJoin(code, g.data());
  } catch (e) {
    errorToast(e, 'Could not open that game.');
    showHome();
  }
}

// ---------------------------------------------------------------------------
// Home / create / join  (phase 1)
// ---------------------------------------------------------------------------
function savedName() {
  return localStorage.getItem('pb.name') || '';
}
function cleanName(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 20);
}

function showHome() {
  show('home');
  $('#codeChip').textContent = '';
  $('#homeName').value = savedName();
  const last = localStorage.getItem('pb.lastGame');
  const lastBox = $('#lastGame');
  if (last) {
    lastBox.classList.remove('hidden');
    lastBox.innerHTML = `<button class="btn ghost wide" id="rejoinBtn">Back to game ${esc(last)}</button>`;
    $('#rejoinBtn').onclick = () => (location.hash = last);
  } else lastBox.classList.add('hidden');
  renderInstallTip();
}

// "Add to Home Screen" tip on the start screen (hidden once installed or dismissed).
let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  if (!$('#screen-home').classList.contains('hidden')) renderInstallTip();
});

function renderInstallTip() {
  const box = $('#installTip');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone || localStorage.getItem('pb.install.hide')) return box.classList.add('hidden');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  if (!ios && !android) return box.classList.add('hidden');
  const share = '<svg class="ios-share" viewBox="0 0 24 24" aria-label="Share"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let how;
  if (ios) how = `<ol><li>Tap ${share} <b>Share</b> (bottom of Safari, or ⋯ first)</li><li>Tap <b>Add to Home Screen</b></li><li>Tap <b>Add</b>, then open it from your Home Screen</li></ol>`;
  else if (installEvent) how = '<button id="installBtn" class="btn primary wide" type="button">Install the app</button>';
  else how = '<ol><li>Tap <b>⋮</b> in your browser</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b></li></ol>';
  box.innerHTML = `<div class="panel-head"><h3>📲 Make it an app</h3><button id="installHide" class="icon-btn" type="button" aria-label="Hide this tip">✕</button></div>
    <p class="muted small">Add Judgy BINGO to your Home Screen so it opens full screen like a real app. Do this <b>before</b> joining a game: the app starts fresh.</p>${how}`;
  box.classList.remove('hidden');
  $('#installHide').onclick = () => {
    localStorage.setItem('pb.install.hide', '1');
    box.classList.add('hidden');
  };
  const btn = $('#installBtn');
  if (btn) btn.onclick = async () => {
    installEvent.prompt();
    await installEvent.userChoice.catch(() => {});
    installEvent = null;
    renderInstallTip();
  };
}

function showJoin(code, game) {
  show('join');
  $('#codeChip').textContent = code;
  $('#joinTitle').textContent = `Join game ${code}`;
  $('#joinHost').textContent = game.hostName ? `Hosted by ${game.hostName}` : '';
  $('#joinName').value = savedName();
  $('#joinForm').onsubmit = async (e) => {
    e.preventDefault();
    unlockAudio();
    const name = cleanName($('#joinName').value);
    if (!name) return toast('Enter your name first.');
    const btn = $('#joinForm button');
    btn.disabled = true;
    try {
      await joinGame(code, name);
      enterGame(code);
    } catch (err) {
      errorToast(err, 'Could not join.');
    } finally {
      btn.disabled = false;
    }
  };
}

function newCode() {
  let c = '';
  const a = new Uint32Array(4);
  crypto.getRandomValues(a);
  for (const n of a) c += CODE_CHARS[n % CODE_CHARS.length];
  return c;
}

async function createGame(name) {
  // Clean up photos of the last game this device hosted.
  const prev = localStorage.getItem('pb.lastHosted');
  if (prev) deleteGameFolder(prev).catch((e) => console.warn('cleanup', e));

  for (let attempt = 0; attempt < 6; attempt++) {
    const code = newCode();
    const ref = fs.doc(db, 'games', code);
    const existing = await withTimeout(fs.getDoc(ref));
    if (existing.exists()) continue;
    try {
      await withTimeout(fs.setDoc(ref, {
        hostId: S.uid,
        hostName: name,
        status: 'lobby',
        pattern: 'line',
        round: 0,
        createdAt: fs.serverTimestamp(),
      }));
    } catch (e) {
      if (String(e.code).includes('permission-denied')) continue; // code was taken
      throw e;
    }
    await joinGame(code, name);
    localStorage.setItem('pb.lastHosted', code);
    return code;
  }
  throw Object.assign(new Error('no code'), { userMessage: 'Could not create a game. Try again.' });
}

async function joinGame(code, name) {
  localStorage.setItem('pb.name', name);
  const ref = fs.doc(db, 'games', code, 'players', S.uid);
  const snap = await withTimeout(fs.getDoc(ref));
  if (snap.exists()) {
    if (snap.data().name !== name) await withTimeout(fs.updateDoc(ref, { name }));
  } else {
    await withTimeout(fs.setDoc(ref, { name, joinedAt: fs.serverTimestamp(), card: [], round: 0 }));
  }
}

// ---------------------------------------------------------------------------
// Live game state
// ---------------------------------------------------------------------------
function leaveGame() {
  for (const u of S.unsubs) u();
  if (S.marksUnsub) S.marksUnsub();
  S.unsubs = [];
  S.marksUnsub = null;
  S.marksRound = null;
  S.code = null;
  S.game = null;
  S.players.clear();
  S.squares.clear();
  S.marks.clear();
  S.winners.clear();
  S.uploads.clear();
  S.ready = {};
  S.live = {};
  S.fromCache = {};
  S.bannerSeen.clear();
  $('#banner').innerHTML = '';
  closeModal();
}

function enterGame(code) {
  leaveGame();
  S.code = code;
  localStorage.setItem('pb.lastGame', code);
  show('game');
  $('#codeChip').textContent = code;
  $('#view-lobby').classList.add('hidden');
  $('#view-play').classList.add('hidden');
  $('#gameLoading').classList.remove('hidden');
  const opts = { includeMetadataChanges: true };
  const gref = fs.doc(db, 'games', code);

  S.unsubs.push(
    fs.onSnapshot(
      gref,
      opts,
      (snap) => {
        S.fromCache.game = snap.metadata.fromCache;
        if (!snap.exists()) {
          if (!snap.metadata.fromCache) {
            toast('That game no longer exists.', { kind: 'error' });
            location.hash = '';
          }
          return;
        }
        const prev = S.game;
        S.game = snap.data();
        S.ready.game = true;
        if (S.marksRound !== S.game.round) subscribeMarks(S.game.round);
        if (prev && prev.status !== S.game.status) onStatusChange(prev, S.game);
        schedule();
      },
      (e) => errorToast(e, 'Lost connection to the game.'),
    ),
  );

  S.unsubs.push(
    fs.onSnapshot(
      fs.collection(db, 'games', code, 'players'),
      opts,
      (snap) => {
        S.fromCache.players = snap.metadata.fromCache;
        S.players.clear();
        for (const d of snap.docs) S.players.set(d.id, { id: d.id, ...d.data({ serverTimestamps: 'estimate' }) });
        S.ready.players = true;
        schedule();
      },
      (e) => console.error(e),
    ),
  );

  S.unsubs.push(
    fs.onSnapshot(
      fs.collection(db, 'games', code, 'squares'),
      opts,
      (snap) => {
        S.fromCache.squares = snap.metadata.fromCache;
        S.squares.clear();
        for (const d of snap.docs) S.squares.set(d.id, { id: d.id, ...d.data({ serverTimestamps: 'estimate' }) });
        S.ready.squares = true;
        schedule();
      },
      (e) => console.error(e),
    ),
  );

  // Texts "from Emmett" sent to me by the host. Show each once, then delete it.
  S.unsubs.push(
    fs.onSnapshot(
      fs.query(fs.collection(db, 'games', code, 'texts'), fs.where('to', '==', S.uid)),
      (snap) => {
        for (const d of snap.docs) {
          if (S.shownTexts.has(d.id)) continue;
          S.shownTexts.add(d.id);
          const t = d.data({ serverTimestamps: 'estimate' });
          const age = t.at && t.at.toMillis ? Date.now() - t.at.toMillis() : 0;
          if (age < 60 * 60 * 1000) showText(t.text || '');
          fs.deleteDoc(d.ref).catch(() => {});
        }
      },
      (e) => console.warn('texts', e),
    ),
  );

  S.unsubs.push(
    fs.onSnapshot(
      fs.collection(db, 'games', code, 'winners'),
      opts,
      (snap) => {
        S.fromCache.winners = snap.metadata.fromCache;
        const prev = new Map(S.winners);
        S.winners.clear();
        for (const d of snap.docs) S.winners.set(d.id, { id: d.id, ...d.data({ serverTimestamps: 'estimate' }) });
        // Only announce changes once we've had one up-to-date snapshot from
        // the server; anything before that is old news.
        if (S.live.winners) onWinnerChanges(prev);
        else for (const id of S.winners.keys()) S.bannerSeen.add(id);
        S.ready.winners = true;
        if (!snap.metadata.fromCache) S.live.winners = true;
        schedule();
      },
      (e) => console.error(e),
    ),
  );
}

function subscribeMarks(round) {
  if (S.marksUnsub) S.marksUnsub();
  S.marksRound = round;
  S.marks.clear();
  S.ready.marks = false;
  S.live.marks = false;
  const q = fs.query(fs.collection(db, 'games', S.code, 'marks'), fs.where('round', '==', round));
  S.marksUnsub = fs.onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      S.fromCache.marks = snap.metadata.fromCache;
      if (S.live.marks) {
        for (const ch of snap.docChanges()) {
          const m = ch.doc.data();
          if (m.owner !== S.uid) continue;
          if (ch.type === 'added' && m.markedBy !== S.uid) {
            toast(`${m.markedByName || 'Someone'} marked “${squareText(m.squareId)}” for you`, { kind: 'info' });
            sound('notify');
            buzz(40);
          } else if (ch.type === 'removed' && !S.myDeletes.has(ch.doc.id)) {
            toast(`A mark was removed from your card: “${squareText(m.squareId)}”`);
          }
        }
      }
      S.marks.clear();
      for (const d of snap.docs) S.marks.set(d.id, { id: d.id, ...d.data({ serverTimestamps: 'estimate' }) });
      S.ready.marks = true;
      if (!snap.metadata.fromCache) S.live.marks = true;
      schedule();
    },
    (e) => console.error(e),
  );
}

function onStatusChange(prev, g) {
  if (g.status === 'playing' && g.round !== prev.round) {
    toast('Cards are dealt. Good luck!', { kind: 'info' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    jingle('drama');
    buzz([20, 40, 20]);
    S.uploads.clear();
    S.bannerSeen.clear();
    $('#banner').innerHTML = '';
  } else if (g.status === 'finished') {
    toast('Game over!', { kind: 'info' });
  } else if (g.status === 'lobby' && prev.status !== 'lobby') {
    toast('Play again! Add or change squares while the host sets up.', { kind: 'info', duration: 5000 });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    $('#banner').innerHTML = '';
  }
}

function playerName(id) {
  return S.players.get(id)?.name || 'Someone';
}
function squareText(id) {
  if (id === 'FREE') return 'FREE';
  return S.squares.get(id)?.text || '(removed square)';
}
function isHost() {
  return S.game && S.game.hostId === S.uid;
}
function hasCurrentCard(p) {
  return p && S.game && p.round === S.game.round && Array.isArray(p.card) && p.card.length === 25 && S.game.round > 0;
}
function markAt(ownerId, index) {
  return S.marks.get(`${S.game.round}_${ownerId}_${index}`) || null;
}
function markedSet(ownerId) {
  const set = new Set([12]);
  for (const m of S.marks.values()) if (m.owner === ownerId && m.round === S.game.round) set.add(m.index);
  return set;
}
function playerProgress(ownerId) {
  return progress(markedSet(ownerId), S.game.pattern);
}
function currentWinners() {
  const list = [...S.winners.values()].filter((w) => w.round === S.game.round);
  const time = (w) => (w.at && w.at.toMillis ? w.at.toMillis() : Date.now());
  list.sort((a, b) => time(a) - time(b));
  let place = 0;
  for (const w of list) w.place = w.confirmed === false ? null : ++place;
  return list;
}

// ---------------------------------------------------------------------------
// Win detection (phase 6). Every phone re-checks every card after any change
// and keeps the winners collection in step: add a bingo when a card has one,
// remove it when a removed mark breaks it.
// ---------------------------------------------------------------------------
function allReady() {
  return ['game', 'players', 'squares', 'marks', 'winners'].every((k) => S.ready[k]);
}
function anyFromCache() {
  return ['game', 'players', 'marks', 'winners'].some((k) => S.fromCache[k]);
}

function reconcileWinners() {
  const g = S.game;
  if (!g || g.status !== 'playing' || !allReady() || anyFromCache()) return;
  if (S.marksRound !== g.round) return;
  for (const p of S.players.values()) {
    if (!hasCurrentCard(p)) continue;
    const wid = `${g.round}_${p.id}`;
    const has = playerProgress(p.id).away === 0;
    const w = S.winners.get(wid);
    if (has && !w && !S.creatingWinner.has(wid)) {
      S.creatingWinner.add(wid);
      const ref = fs.doc(db, 'games', S.code, 'winners', wid);
      fs.runTransaction(db, async (tx) => {
        const cur = await tx.get(ref);
        if (cur.exists()) return;
        tx.set(ref, { playerId: p.id, round: g.round, confirmed: null, at: fs.serverTimestamp() });
      })
        .catch((e) => console.warn('winner create', e))
        .finally(() => setTimeout(() => S.creatingWinner.delete(wid), 4000));
    } else if (!has && w && !S.deletingWinner.has(wid)) {
      S.deletingWinner.add(wid);
      fs.deleteDoc(fs.doc(db, 'games', S.code, 'winners', wid))
        .catch((e) => console.warn('winner delete', e))
        .finally(() => setTimeout(() => S.deletingWinner.delete(wid), 4000));
    }
  }
}

function onWinnerChanges(prev) {
  const g = S.game;
  if (!g) return;
  for (const [id, w] of S.winners) {
    const old = prev.get(id);
    if (w.round !== g.round) continue;
    if (!old && !S.bannerSeen.has(id)) {
      S.bannerSeen.add(id);
      showBingoBanner(w);
    } else if (old && old.confirmed !== w.confirmed && w.confirmed !== null) {
      const who = w.playerId === S.uid ? 'Your' : `${playerName(w.playerId)}'s`;
      if (!w.confirmed) jingle('sad');
      toast(`${who} bingo was ${w.confirmed ? 'confirmed ✅' : 'rejected ❌'} by the host`, {
        kind: w.confirmed ? 'info' : 'error',
      });
    }
  }
  for (const [id, old] of prev) {
    if (!S.winners.has(id) && old.round === g.round && g.status === 'playing') {
      S.bannerSeen.delete(id);
      const who = old.playerId === S.uid ? 'Your' : `${playerName(old.playerId)}'s`;
      toast(`${who} bingo was broken because a mark was removed. Off the winners list.`, {
        kind: 'error',
        duration: 6000,
      });
      sound('remove');
      const b = $(`#banner [data-wid="${CSS.escape(id)}"]`);
      if (b) b.remove();
    }
  }
}

function showBingoBanner(w) {
  const mine = w.playerId === S.uid;
  const name = mine ? 'You' : playerName(w.playerId);
  const el = document.createElement('div');
  el.className = 'bingo-banner';
  el.dataset.wid = w.id;
  el.innerHTML = `
    <div><strong>🎉 ${esc(name)} got BINGO!</strong><br><span class="muted small">${mine ? 'Everyone can see your card to check it.' : 'Take a look and check the photos.'}</span></div>
    <div class="banner-actions"><button class="btn small primary" data-act="view">See card</button><button class="icon-btn" data-act="x" aria-label="Dismiss">✕</button></div>`;
  el.querySelector('[data-act="view"]').onclick = () => openReveal(w.playerId);
  el.querySelector('[data-act="x"]').onclick = () => el.remove();
  $('#banner').prepend(el);
  confetti(mine ? 220 : 140);
  jingle('fanfare');
  buzz([60, 40, 60, 40, 120]);
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
let rafPending = false;
function schedule() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    try {
      render();
    } catch (e) {
      console.error(e);
    }
    reconcileWinners();
  });
}

function render() {
  if (!S.code || !S.game || !S.ready.players || !S.ready.squares) return;
  $('#gameLoading').classList.add('hidden');
  const me = S.players.get(S.uid);
  if (S.ready.players && !me && !S.fromCache.players) {
    // We were removed (or left) — offer to join again.
    const code = S.code;
    const game = S.game;
    leaveGame();
    showJoin(code, game || {});
    return;
  }
  setScene(S.game.status === 'lobby' ? 'theme' : 'quiet');
  if (S.game.status === 'lobby') {
    $('#view-lobby').classList.remove('hidden');
    $('#view-play').classList.add('hidden');
    renderLobby();
  } else {
    $('#view-lobby').classList.add('hidden');
    $('#view-play').classList.remove('hidden');
    renderPlay();
  }
  if (S.revealOpen) renderReveal();
}

function patternThumb(key, cls = '') {
  const set = previewSet(key);
  let h = `<div class="pattern-thumb ${cls}" aria-hidden="true">`;
  for (let i = 0; i < 25; i++) h += `<i class="${set.has(i) ? 'on' : ''}"></i>`;
  return h + '</div>';
}

function sortedPlayers() {
  const t = (p) => (p.joinedAt && p.joinedAt.toMillis ? p.joinedAt.toMillis() : Date.now());
  return [...S.players.values()].sort((a, b) => t(a) - t(b));
}

// ---- lobby (phases 1-2) ----
function renderLobby() {
  const g = S.game;
  const host = isHost();
  const counts = new Map();
  for (const sq of S.squares.values()) counts.set(sq.submitterId, (counts.get(sq.submitterId) || 0) + 1);
  const total = S.squares.size;
  $('#bigCode').textContent = S.code;

  $('#lobbyPlayers').innerHTML = sortedPlayers()
    .map((p) => {
      const n = counts.get(p.id) || 0;
      const done = n >= TARGET_SQUARES;
      return `<li><span class="avatar">${esc(initial(p.name))}</span><span class="pname">${esc(p.name)}${p.id === S.uid ? ' <span class="muted">(you)</span>' : ''}${p.id === g.hostId ? ' <button type="button" class="tag host-secret">host</button>' : ''}</span><span class="count ${done ? 'ok' : ''}">${n}/${MAX_SQUARES}${done ? ' ✓' : ''}</span></li>`;
    })
    .join('');
  $('#playerCount').textContent = `${S.players.size} player${S.players.size === 1 ? '' : 's'}`;

  const pct = Math.min(100, Math.round((total / MIN_POOL) * 100));
  $('#poolStatus').innerHTML = `
    <div class="pool-line"><strong>${total}</strong> square${total === 1 ? '' : 's'} in the pool <span class="muted">(at least ${MIN_POOL} needed)</span></div>
    <div class="bar"><div style="width:${pct}%" class="${total >= MIN_POOL ? 'full' : ''}"></div></div>`;

  // My squares
  const mine = [...S.squares.values()]
    .filter((s) => s.submitterId === S.uid)
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  $('#mySquareCount').textContent = `${mine.length}/${MAX_SQUARES}`;
  $('#mySquareHint').textContent =
    mine.length >= MAX_SQUARES
      ? 'That’s the max. Delete one to add another.'
      : mine.length >= TARGET_SQUARES
        ? 'Nice! You can add up to 10.'
        : `Add ${TARGET_SQUARES - mine.length} more (aim for 8–10). Things you might see or do, e.g. “Dog in a sweater”.`;
  $('#mySquares').innerHTML = mine
    .map(
      (s) =>
        `<li><span>${esc(s.text)}</span><button class="icon-btn" data-del="${esc(s.id)}" aria-label="Delete">✕</button></li>`,
    )
    .join('');
  const full = mine.length >= MAX_SQUARES;
  $('#squareInput').disabled = full;
  $('#squareForm button').disabled = full;

  // Pattern
  const p = PATTERNS[g.pattern] || PATTERNS.line;
  $('#lobbyPattern').innerHTML = `${patternThumb(g.pattern)}<div><strong>${esc(p.name)}</strong><br><span class="muted small">${esc(p.desc)}</span></div>`;

  // Host panel
  $('#hostLobby').classList.toggle('hidden', !host);
  $('#guestWait').classList.toggle('hidden', host);
  if (host) {
    const sel = $('#patternSelect');
    if (!sel.options.length) {
      sel.innerHTML = PATTERN_KEYS.map((k) => `<option value="${k}">${esc(PATTERNS[k].name)}</option>`).join('');
    }
    if (document.activeElement !== sel) sel.value = g.pattern;

    const norm = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const seen = new Map();
    for (const s of S.squares.values()) seen.set(norm(s.text), (seen.get(norm(s.text)) || 0) + 1);
    const all = [...S.squares.values()].sort((a, b) => norm(a.text).localeCompare(norm(b.text)));
    const dupes = all.filter((s) => seen.get(norm(s.text)) > 1).length;
    $('#reviewHint').textContent = all.length
      ? dupes
        ? `${dupes} look like duplicates (highlighted). Tap ✕ to remove a square.`
        : 'Tap ✕ to remove a duplicate or inappropriate square.'
      : 'Squares will appear here as people add them.';
    $('#reviewList').innerHTML = all
      .map(
        (s) =>
          `<li class="${seen.get(norm(s.text)) > 1 ? 'dupe' : ''}"><span>${esc(s.text)}</span><button class="icon-btn" data-del="${esc(s.id)}" aria-label="Remove">✕</button></li>`,
      )
      .join('');
    const dealBtn = $('#dealBtn');
    dealBtn.disabled = total < MIN_POOL;
    dealBtn.textContent =
      total < MIN_POOL ? `Create cards (need ${MIN_POOL - total} more)` : `Create cards for ${S.players.size} player${S.players.size === 1 ? '' : 's'}`;
  } else {
    $('#guestWait').innerHTML =
      total < MIN_POOL
        ? `Waiting for more squares, then ${esc(S.game.hostName || 'the host')} will deal the cards.`
        : `Waiting for ${esc(S.game.hostName || 'the host')} to deal the cards…`;
  }
}

// ---- play (phases 3-7) ----
function renderPlay() {
  const g = S.game;
  const me = S.players.get(S.uid);
  const finished = g.status === 'finished';
  const p = PATTERNS[g.pattern] || PATTERNS.line;
  const haveCard = hasCurrentCard(me);
  const prog = haveCard && S.ready.marks ? playerProgress(S.uid) : null;

  let status = '';
  if (!haveCard) status = '';
  else if (prog && prog.away === 0) status = '<span class="status-bingo">BINGO!</span>';
  else if (prog) status = `<span class="status-away">${prog.away} away</span>`;
  $('#playHeader').innerHTML = `
    ${patternThumb(g.pattern)}
    <div class="grow"><div class="small muted">${finished ? 'Game over' : 'Playing'}: </div><strong>${esc(p.name)}</strong></div>
    <div>${status}</div>`;

  // My card
  const cardEl = $('#myCard');
  if (!haveCard) {
    cardEl.className = 'no-card';
    cardEl.innerHTML = `<p>You joined after the cards were dealt.</p><p class="muted">${isHost() ? 'Use “Deal in new players” below.' : 'Ask the host to deal you in. Meanwhile you can watch.'}</p>`;
  } else {
    cardEl.className = 'bingo-card' + (finished ? ' finished' : '');
    const win = prog && prog.away === 0 ? new Set(prog.set) : new Set();
    let h = '';
    for (let i = 0; i < 25; i++) {
      const sid = me.card[i];
      const up = S.uploads.get(i);
      const m = i === 12 ? null : markAt(S.uid, i);
      let cls = 'cell';
      let extra = '';
      if (i === 12) {
        cls += ' free marked';
        extra = '<span class="star">★</span>';
      } else if (m) {
        cls += ' marked';
        if (m.markedBy !== S.uid) extra = `<span class="by" title="${esc(m.markedByName)}">${esc(initial(m.markedByName))}</span>`;
      } else if (up && up.status === 'uploading') {
        cls += ' uploading';
        extra = '<span class="spinner"></span>';
      } else if (up && up.status === 'failed') {
        cls += ' failed';
        extra = '<span class="retry">Retry</span>';
      }
      if (win.has(i)) cls += ' win';
      h += `<button class="${cls}" data-i="${i}"><span class="txt">${esc(i === 12 ? 'FREE' : squareText(sid))}</span>${extra}</button>`;
    }
    cardEl.innerHTML = h;
  }

  // Winners
  const winners = currentWinners();
  const host = isHost();
  $('#winnersBox').classList.toggle('hidden', winners.length === 0);
  $('#winnersList').innerHTML = winners
    .map((w) => {
      const st =
        w.confirmed === true
          ? '<span class="tag ok">confirmed</span>'
          : w.confirmed === false
            ? '<span class="tag bad">rejected</span>'
            : '<span class="tag pending">checking…</span>';
      const hostBtns =
        host && !finished
          ? `${w.confirmed !== true ? `<button class="btn small primary" data-confirm="${esc(w.id)}">Confirm</button>` : ''}${w.confirmed !== false ? `<button class="btn small ghost" data-reject="${esc(w.id)}">Reject</button>` : ''}`
          : '';
      return `<li class="${w.confirmed === false ? 'rejected' : ''}">
        <span class="place">${w.place ? ordinal(w.place) : '–'}</span>
        <span class="pname">${esc(w.playerId === S.uid ? 'You' : playerName(w.playerId))}</span>
        ${st}
        <span class="wbtns"><button class="btn small ghost" data-view="${esc(w.playerId)}">Card</button>${hostBtns}</span>
      </li>`;
    })
    .join('');

  // Mini boards of the other players (phase 5): dots only, no text or photos.
  const others = sortedPlayers().filter((pl) => pl.id !== S.uid);
  const winnerIds = new Set(winners.filter((w) => w.confirmed !== false).map((w) => w.playerId));
  $('#miniBoards').innerHTML = others.length
    ? others
        .map((pl) => {
          if (!hasCurrentCard(pl))
            return `<div class="mini"><div class="mini-name">${esc(pl.name)}</div><div class="mini-empty">no card yet</div></div>`;
          const set = markedSet(pl.id);
          const pr = progress(set, g.pattern);
          let dots = '';
          for (let i = 0; i < 25; i++) dots += `<i class="${set.has(i) ? 'on' : ''}"></i>`;
          return `<div class="mini ${winnerIds.has(pl.id) ? 'won' : ''}">
            <div class="mini-name">${winnerIds.has(pl.id) ? '🏆 ' : ''}${esc(pl.name)}</div>
            <div class="mini-grid">${dots}</div>
            <div class="mini-away">${pr.away === 0 ? 'BINGO' : `${pr.away} away`}</div>
          </div>`;
        })
        .join('')
    : '<p class="muted small">No one else here yet.</p>';

  // Host controls
  $('#hostPlay').classList.toggle('hidden', !host);
  if (host) {
    const newbies = [...S.players.values()].filter((pl) => !hasCurrentCard(pl));
    const dealIn = $('#dealInBtn');
    dealIn.classList.toggle('hidden', finished || newbies.length === 0);
    dealIn.textContent = `Deal in ${newbies.length} new player${newbies.length === 1 ? '' : 's'}`;
    $('#endBtn').classList.toggle('hidden', finished);
  }
  $('#finishedBox').classList.toggle('hidden', !finished);
}

// ---------------------------------------------------------------------------
// Lobby actions (phase 2-3)
// ---------------------------------------------------------------------------
async function addSquare(text) {
  const mine = new Set([...S.squares.values()].filter((s) => s.submitterId === S.uid).map((s) => s.id));
  let slot = -1;
  for (let i = 0; i < MAX_SQUARES; i++) {
    if (!mine.has(`${S.uid}_${i}`)) {
      slot = i;
      break;
    }
  }
  if (slot < 0) return toast('You already have 10 squares.');
  await fs.setDoc(fs.doc(db, 'games', S.code, 'squares', `${S.uid}_${slot}`), {
    text,
    submitterId: S.uid,
    createdAt: fs.serverTimestamp(),
  });
}

// TESTING: sample squares so one person can try the whole game alone.
// Remove this, the #testSquaresBtn button and its wiring when no longer needed.
const TEST_SQUARES = [
  // On a trip
  'Someone asleep with their mouth open',
  'Out-of-state license plate',
  'Billboard for a personal injury lawyer',
  'Gas station snack haul',
  'Road construction slowdown',
  'Someone singing along to the radio',
  'Cows in a field',
  '“Are we there yet?”',
  // At a nice dinner
  'Someone takes a photo of their food',
  'Wine glass toast',
  'Staff sings happy birthday',
  'Someone sends food back',
  'Phone face-down on the table',
  'Dessert with a sparkler or candle',
  'Someone mispronounces a menu item',
  'Fight over who pays the bill',
  // At a Christmas country concert
  'Cowboy hat with Christmas lights',
  'Ugly Christmas sweater',
  'Santa hat on a cowboy',
  'Someone line dancing in the aisle',
  'Fan singing louder than the band',
  'Boots with jingle bells',
  'Fake snow falling on stage',
  'Light-up necklace or headband',
];

async function addTestSquares() {
  const todo = TEST_SQUARES.map((text, i) => ({ id: `test_${i}`, text })).filter((t) => !S.squares.has(t.id));
  if (!todo.length) return toast('The test squares are already in the pool.');
  const res = await Promise.allSettled(
    todo.map((t) =>
      fs.setDoc(fs.doc(db, 'games', S.code, 'squares', t.id), {
        text: t.text,
        submitterId: 'test',
        createdAt: fs.serverTimestamp(),
      }),
    ),
  );
  const failed = res.filter((r) => r.status === 'rejected');
  if (failed.length === todo.length) errorToast(failed[0].reason, 'Could not add the test squares.');
  else toast(`Added ${todo.length - failed.length} test squares.`);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const r = new Uint32Array(1);
    crypto.getRandomValues(r);
    const j = r[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeCard(pool) {
  const ids = shuffle(pool).slice(0, 24);
  return [...ids.slice(0, 12), 'FREE', ...ids.slice(12)];
}

// Deal fresh cards to everyone (new round), or only to players without one.
async function deal(onlyNew = false) {
  const pool = [...S.squares.keys()];
  if (pool.length < MIN_POOL) return toast(`Need at least ${MIN_POOL} squares.`);
  const g = S.game;
  const batch = fs.writeBatch(db);
  let round = g.round;
  if (!onlyNew) {
    round = g.round + 1;
    batch.update(fs.doc(db, 'games', S.code), { status: 'playing', round });
  }
  let n = 0;
  for (const p of S.players.values()) {
    if (onlyNew && hasCurrentCard(p)) continue;
    batch.update(fs.doc(db, 'games', S.code, 'players', p.id), { card: makeCard(pool), round });
    n++;
  }
  if (!n) return;
  await batch.commit();
}

// ---------------------------------------------------------------------------
// Photo marking (phase 4)
// ---------------------------------------------------------------------------
let captureIndex = null;

function startCapture(i) {
  captureIndex = i;
  adBusy(); // no ad while the camera is open
  const input = $('#cameraInput');
  input.value = '';
  input.click();
}

async function onPhotoChosen(file) {
  const i = captureIndex;
  if (i == null || !file) return;
  let blob;
  try {
    openModal('<div class="center"><div class="spinner big"></div><p class="muted">Preparing photo…</p></div>');
    blob = await downscale(file);
  } catch (e) {
    closeModal();
    return errorToast(e, e.message || 'Could not read that photo.');
  }
  const me = S.players.get(S.uid);
  if (!hasCurrentCard(me)) return closeModal();
  const sid = me.card[i];
  const url = URL.createObjectURL(blob);
  const done = openModal(
    `<h3>“${esc(squareText(sid))}”</h3>
     <img class="preview" src="${url}" alt="Your photo">
     <p class="muted small center">${Math.round(blob.size / 1024)} KB</p>
     <div class="row">
       <button class="btn ghost" data-act="retake">Retake</button>
       <button class="btn primary" data-act="use">Use photo</button>
     </div>`,
    'full',
  );
  $('#modal [data-act="retake"]').onclick = () => {
    closeModal('retake');
    startCapture(i);
  };
  $('#modal [data-act="use"]').onclick = () => closeModal('use');
  const choice = await done;
  URL.revokeObjectURL(url);
  if (choice !== 'use') return;
  const targets = await chooseTargets(i, sid);
  if (targets === null) return; // cancelled
  submitMark(i, { blob, targets, squareId: sid });
}

// Ask who else gets this square marked. Returns [] for "Just me", or null if cancelled.
async function chooseTargets(i, sid) {
  const g = S.game;
  const eligible = sortedPlayers().filter((p) => {
    if (p.id === S.uid || !hasCurrentCard(p)) return false;
    const idx = p.card.indexOf(sid);
    return idx >= 0 && idx !== 12 && !markAt(p.id, idx);
  });
  if (!eligible.length) return [];
  const done = openModal(`
    <h3>Mark it for others too?</h3>
    <p class="muted small">“${esc(squareText(sid))}” is also on ${eligible.length} other card${eligible.length === 1 ? '' : 's'}. One photo counts as proof for all of them.</p>
    <div class="choices">
      <label class="choice"><input type="radio" name="who" value="me" checked> <span>Just me</span></label>
      <label class="choice"><input type="radio" name="who" value="all"> <span>Everyone (${eligible.length + 1} cards)</span></label>
      <label class="choice"><input type="radio" name="who" value="some"> <span>Choose players</span></label>
    </div>
    <div class="pick hidden">
      ${eligible.map((p) => `<label class="choice"><input type="checkbox" value="${esc(p.id)}"> <span>${esc(p.name)}</span></label>`).join('')}
    </div>
    <div class="row">
      <button class="btn ghost" data-act="cancel">Cancel</button>
      <button class="btn primary" data-act="ok">Mark it</button>
    </div>`);
  const m = $('#modal');
  m.querySelectorAll('input[name="who"]').forEach((r) => {
    r.onchange = () => m.querySelector('.pick').classList.toggle('hidden', r.value !== 'some' || !r.checked);
  });
  m.querySelector('[data-act="cancel"]').onclick = () => closeModal(null);
  m.querySelector('[data-act="ok"]').onclick = () => {
    const who = m.querySelector('input[name="who"]:checked').value;
    if (who === 'me') closeModal([]);
    else if (who === 'all') closeModal(eligible.map((p) => p.id));
    else closeModal([...m.querySelectorAll('.pick input:checked')].map((c) => c.value));
  };
  const res = await done;
  return res === undefined ? null : res;
}

async function submitMark(i, job) {
  const g = S.game;
  const up = S.uploads.get(i) || {
    ...job,
    groupId: `${S.uid}_${Date.now()}`,
    path: `games/${S.code}/${S.uid}/${Date.now()}.jpg`,
    uploaded: false,
    round: g.round,
  };
  up.status = 'uploading';
  S.uploads.set(i, up);
  schedule();

  try {
    if (!up.uploaded) {
      await st.uploadBytes(st.ref(storage, up.path), up.blob, { contentType: 'image/jpeg' });
      up.uploaded = true;
    }
  } catch (e) {
    console.error(e);
    up.status = 'failed';
    schedule();
    toast('Photo upload failed. Tap the square to retry.', { kind: 'error', duration: 5000 });
    return;
  }

  if (S.game.round !== up.round || S.game.status !== 'playing') {
    S.uploads.delete(i);
    schedule();
    return;
  }

  const me = S.players.get(S.uid);
  const writes = [];
  for (const owner of [S.uid, ...up.targets]) {
    const p = S.players.get(owner);
    if (!hasCurrentCard(p)) continue;
    const idx = owner === S.uid ? i : p.card.indexOf(up.squareId);
    if (idx < 0 || idx === 12 || markAt(owner, idx)) continue;
    const id = `${up.round}_${owner}_${idx}`;
    writes.push(
      fs
        .setDoc(fs.doc(db, 'games', S.code, 'marks', id), {
          owner,
          index: idx,
          squareId: up.squareId,
          round: up.round,
          markedBy: S.uid,
          markedByName: me?.name || '',
          photoPath: up.path,
          groupId: up.groupId,
          at: fs.serverTimestamp(),
        })
        .then(() => owner),
    );
  }
  const results = await Promise.allSettled(writes);
  const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const mineOk = ok.includes(S.uid) || markAt(S.uid, i);
  if (!mineOk) {
    up.status = 'failed';
    schedule();
    const err = results.find((r) => r.status === 'rejected');
    errorToast(err && err.reason, 'Could not save the mark. Tap the square to retry.');
    return;
  }
  S.uploads.delete(i);
  sound('mark');
  buzz(25);
  schedule();
  if (ok.length === 0) {
    // Nothing used the photo after all (already marked) — tidy up.
    st.deleteObject(st.ref(storage, up.path)).catch(() => {});
  }
  const others = ok.filter((o) => o !== S.uid);
  if (others.length) {
    toast(`Marked for you and ${others.length} other${others.length === 1 ? '' : 's'}`, {
      action: 'Undo',
      duration: 8000,
      onAction: () => undoGroup(up.groupId),
    });
  }
}

// ---------------------------------------------------------------------------
// Removing marks (phase 7)
// ---------------------------------------------------------------------------
async function removeMarks(markList) {
  const paths = new Set(markList.map((m) => m.photoPath));
  const ids = new Set(markList.map((m) => m.id));
  for (const id of ids) S.myDeletes.add(id);
  const res = await Promise.allSettled(markList.map((m) => fs.deleteDoc(fs.doc(db, 'games', S.code, 'marks', m.id))));
  const failed = res.filter((r) => r.status === 'rejected');
  if (failed.length) errorToast(failed[0].reason, 'Could not remove the mark.');
  // Delete each photo once no remaining mark uses it.
  for (const path of paths) {
    const stillUsed = [...S.marks.values()].some((m) => m.photoPath === path && !ids.has(m.id));
    if (!stillUsed && !failed.length) st.deleteObject(st.ref(storage, path)).catch((e) => console.warn('photo delete', e));
  }
  if (!failed.length) sound('remove');
  return !failed.length;
}

async function undoGroup(groupId) {
  const list = [...S.marks.values()].filter((m) => m.groupId === groupId && m.markedBy === S.uid);
  if (!list.length) return;
  if (await removeMarks(list)) toast('Undone. Removed from every card.');
}

function canRemove(m) {
  return m && (m.owner === S.uid || m.markedBy === S.uid);
}

async function photoUrl(path) {
  if (S.urlCache.has(path)) return S.urlCache.get(path);
  const p = st.getDownloadURL(st.ref(storage, path));
  S.urlCache.set(path, p);
  p.catch(() => S.urlCache.delete(path));
  return p;
}

async function openViewer(m) {
  if (!m) return;
  const owner = S.players.get(m.owner);
  const when = m.at && m.at.toDate ? m.at.toDate().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  const group = [...S.marks.values()].filter((x) => x.groupId === m.groupId);
  openModal(
    `<button class="icon-btn close" data-act="close" aria-label="Close">✕</button>
     <h3>“${esc(squareText(m.squareId))}”</h3>
     <div class="photo-wrap"><div class="spinner big"></div></div>
     <p class="muted small center">Photo by ${esc(m.markedBy === S.uid ? 'you' : m.markedByName || 'someone')}${when ? ` · ${esc(when)}` : ''}${m.owner !== S.uid ? ` · on ${esc(owner?.name || '')}'s card` : ''}</p>
     ${
       canRemove(m) && S.game.status !== 'lobby'
         ? `<div class="row">
             <button class="btn danger" data-act="remove">Remove mark</button>
             ${m.markedBy === S.uid && group.length > 1 ? `<button class="btn ghost" data-act="removeAll">Remove from all ${group.length} cards</button>` : ''}
           </div>`
         : ''
     }`,
    'full',
  );
  $('#modal [data-act="close"]').onclick = () => closeModal();
  const rm = $('#modal [data-act="remove"]');
  if (rm)
    rm.onclick = async () => {
      if (!(await ask('Remove this mark?', 'The square goes back to empty. This can’t be undone.', 'Remove', true))) return;
      await removeMarks([m]);
    };
  const rmAll = $('#modal [data-act="removeAll"]');
  if (rmAll)
    rmAll.onclick = async () => {
      if (!(await ask(`Remove from all ${group.length} cards?`, 'Everyone you marked this for loses the mark.', 'Remove all', true)))
        return;
      await removeMarks(group.filter((x) => x.markedBy === S.uid));
    };
  try {
    const url = await photoUrl(m.photoPath);
    const wrap = $('#modal .photo-wrap');
    if (wrap) wrap.innerHTML = `<img class="preview" src="${esc(url)}" alt="Proof photo">`;
  } catch (e) {
    const wrap = $('#modal .photo-wrap');
    if (wrap) wrap.innerHTML = '<p class="muted center">Photo not available (it may have been cleaned up).</p>';
  }
}

// ---------------------------------------------------------------------------
// Bingo reveal (phase 6)
// ---------------------------------------------------------------------------
function openReveal(playerId) {
  const token = {};
  const closed = openModal('<div id="revealBody"></div>', 'full');
  S.revealOpen = playerId;
  S.revealToken = token;
  closed.then(() => {
    if (S.revealToken === token) S.revealOpen = null;
  });
  renderReveal();
}

function renderReveal() {
  const body = $('#revealBody');
  const pid = S.revealOpen;
  if (!body || !pid) return;
  const p = S.players.get(pid);
  if (!hasCurrentCard(p)) {
    body.innerHTML = '<p>Card not available.</p><div class="row"><button class="btn ghost" data-act="close">Close</button></div>';
    body.querySelector('[data-act="close"]').onclick = () => closeModal();
    return;
  }
  const pr = playerProgress(pid);
  const win = pr.away === 0 ? new Set(pr.set) : new Set();
  const w = S.winners.get(`${S.game.round}_${pid}`);
  let cells = '';
  for (let i = 0; i < 25; i++) {
    const m = i === 12 ? null : markAt(pid, i);
    const cls = ['rcell', i === 12 ? 'free' : '', m ? 'marked' : '', win.has(i) ? 'win' : ''].join(' ');
    cells += `<button class="${cls}" data-i="${i}" ${m ? `data-path="${esc(m.photoPath)}"` : ''}>
      <span class="txt">${esc(i === 12 ? 'FREE' : squareText(p.card[i]))}</span></button>`;
  }
  const host = isHost() && S.game.status === 'playing';
  body.innerHTML = `
    <button class="icon-btn close" data-act="close" aria-label="Close">✕</button>
    <h3>${esc(pid === S.uid ? 'Your' : `${p.name}'s`)} card</h3>
    <p class="muted small">${pr.away === 0 ? `Bingo with ${esc((PATTERNS[S.game.pattern] || PATTERNS.line).name)}. Tap a photo to check it.` : `${pr.away} away. The bingo was broken.`}
      ${w ? (w.confirmed === true ? ' <span class="tag ok">confirmed</span>' : w.confirmed === false ? ' <span class="tag bad">rejected</span>' : ' <span class="tag pending">waiting for host</span>') : ''}</p>
    <div class="reveal-card">${cells}</div>
    ${
      host && w
        ? `<div class="row">
            <button class="btn ghost" data-act="reject" ${w.confirmed === false ? 'disabled' : ''}>Reject</button>
            <button class="btn primary" data-act="confirm" ${w.confirmed === true ? 'disabled' : ''}>Confirm bingo</button>
          </div>`
        : ''
    }`;
  body.querySelector('[data-act="close"]').onclick = () => closeModal();
  const c = body.querySelector('[data-act="confirm"]');
  if (c) c.onclick = () => setConfirmed(w.id, true);
  const r = body.querySelector('[data-act="reject"]');
  if (r) r.onclick = () => setConfirmed(w.id, false);
  body.querySelectorAll('.rcell.marked').forEach((cell) => {
    const path = cell.dataset.path;
    photoUrl(path)
      .then((url) => {
        cell.style.backgroundImage = `url("${url}")`;
        cell.classList.add('has-photo');
      })
      .catch(() => {});
    cell.onclick = () => {
      const m = markAt(pid, Number(cell.dataset.i));
      S.revealOpen = null;
      openViewer(m);
    };
  });
}

async function setConfirmed(wid, val) {
  try {
    await fs.updateDoc(fs.doc(db, 'games', S.code, 'winners', wid), { confirmed: val });
  } catch (e) {
    errorToast(e);
  }
}

// ---------------------------------------------------------------------------
// Host's secret "Emmett's phone": send fake texts to chosen players.
// Opened by tapping the HOST badge in a host panel.
// ---------------------------------------------------------------------------
// Which texts the group has seen "tonight" (on the host's phone; resets after 12 hours),
// so Random works through the whole list before anything repeats.
const NIGHT_KEY = 'pb.text.night';
function nightLog() {
  let log = null;
  try {
    log = JSON.parse(localStorage.getItem(NIGHT_KEY) || 'null');
  } catch (e) {}
  if (!log || !Array.isArray(log.sent) || Date.now() - log.start > 12 * 3600 * 1000) log = { start: Date.now(), sent: [] };
  log.sent = log.sent.filter((t) => MESSAGES.includes(t));
  return log;
}
function saveNightLog(log) {
  localStorage.setItem(NIGHT_KEY, JSON.stringify(log));
}
// One unsent text per recipient, no two the same in one send when possible.
function pickUnsent(count) {
  const log = nightLog();
  const shuffle = (a) => a.sort(() => Math.random() - 0.5);
  let pool = shuffle(MESSAGES.filter((t) => !log.sent.includes(t)));
  const out = [];
  while (out.length < count) {
    if (!pool.length) pool = shuffle(MESSAGES.filter((t) => !out.includes(t)));
    if (!pool.length) pool = shuffle([...MESSAGES]);
    out.push(pool.pop());
  }
  return out;
}
function markSent(templates) {
  const log = nightLog();
  for (const t of templates) {
    if (!MESSAGES.includes(t)) continue;
    if (!log.sent.includes(t)) log.sent.push(t);
    if (log.sent.length >= MESSAGES.length) log.sent = []; // everyone has seen everything: start over
  }
  saveNightLog(log);
}

function openEmmettPanel() {
  if (!isHost()) return;
  const sentTonight = nightLog().sent;
  const players = sortedPlayers();
  const short = (m) => {
    const t = m.replaceAll('{name}', '___');
    return t.length > 64 ? t.slice(0, 62) + '…' : t;
  };
  openModal(
    `<button class="icon-btn close" data-act="close" aria-label="Close">✕</button>
     <h3>📱 Emmett’s phone</h3>
     <p class="muted small">Send a text as Emmett Hall. Only the players you pick see it, and they don’t see who sent it.</p>
     <h4>To</h4>
     <div class="choices">
       <label class="choice"><input type="checkbox" id="emAll"> <span><strong>Everyone</strong></span></label>
       ${players
         .map(
           (p) =>
             `<label class="choice"><input type="checkbox" class="em-to" value="${esc(p.id)}"> <span>${esc(p.name)}${p.id === S.uid ? ' <span class="muted">(you)</span>' : ''}</span></label>`,
         )
         .join('')}
     </div>
     <h4>Message</h4>
     <div class="choices">
       <p class="muted small">📊 The group has seen <strong>${sentTonight.length} of ${MESSAGES.length}</strong> texts tonight.${sentTonight.length ? ' <button type="button" class="linkish" data-act="resetnight">Start over</button>' : ''}</p>
       <label class="choice"><input type="radio" name="em" value="random" checked> <span>🎲 Random (a different unseen text for each player)</span></label>
       <label class="choice"><input type="radio" name="em" value="pick"> <span>Pick one</span></label>
       <select id="emPick" class="hidden">${MESSAGES.map((m, i) => `<option value="${i}">${sentTonight.includes(m) ? '✓ ' : ''}${esc(short(m))}</option>`).join('')}</select>
       <label class="choice"><input type="radio" name="em" value="own"> <span>Write my own</span></label>
       <textarea id="emOwn" class="hidden" maxlength="300" rows="3" placeholder="Type {name} where their name should go"></textarea>
     </div>
     <div class="row">
       <button class="btn ghost" data-act="cancel">Cancel</button>
       <button class="btn primary" data-act="send">Send text</button>
     </div>`,
    'full',
  );
  const m = $('#modal');
  const all = m.querySelector('#emAll');
  const tos = [...m.querySelectorAll('.em-to')];
  all.onchange = () => tos.forEach((c) => (c.checked = all.checked));
  tos.forEach((c) => (c.onchange = () => (all.checked = tos.every((x) => x.checked))));
  m.querySelectorAll('input[name="em"]').forEach((r) => {
    r.onchange = () => {
      const v = m.querySelector('input[name="em"]:checked').value;
      m.querySelector('#emPick').classList.toggle('hidden', v !== 'pick');
      m.querySelector('#emOwn').classList.toggle('hidden', v !== 'own');
      if (v === 'own') m.querySelector('#emOwn').focus();
    };
  });
  m.querySelector('[data-act="close"]').onclick = () => closeModal();
  m.querySelector('[data-act="cancel"]').onclick = () => closeModal();
  const reset = m.querySelector('[data-act="resetnight"]');
  if (reset) reset.onclick = () => {
    localStorage.removeItem(NIGHT_KEY);
    openEmmettPanel();
  };
  m.querySelector('[data-act="send"]').onclick = async () => {
    const to = tos.filter((c) => c.checked).map((c) => c.value);
    if (!to.length) return toast('Pick at least one player.');
    const mode = m.querySelector('input[name="em"]:checked').value;
    let text = '';
    if (mode === 'pick') text = MESSAGES[Number(m.querySelector('#emPick').value)];
    if (mode === 'own') {
      text = m.querySelector('#emOwn').value.trim().slice(0, 300);
      if (!text) return toast('Write a message first.');
    }
    const btn = m.querySelector('[data-act="send"]');
    btn.disabled = true;
    const texts = mode === 'random' ? pickUnsent(to.length) : to.map(() => text);
    const res = await Promise.allSettled(
      to.map((uid, i) =>
        withTimeout(fs.addDoc(fs.collection(db, 'games', S.code, 'texts'), { to: uid, text: texts[i], at: fs.serverTimestamp() })),
      ),
    );
    markSent(texts.filter((_, i) => res[i].status === 'fulfilled'));
    const failed = res.filter((r) => r.status === 'rejected');
    if (failed.length === res.length) {
      btn.disabled = false;
      return errorToast(failed[0].reason, 'Could not send the text.');
    }
    closeModal();
    toast(`Texted ${res.length - failed.length} player${res.length - failed.length === 1 ? '' : 's'} as Emmett 🤫`);
  };
}

// ---------------------------------------------------------------------------
// Cleanup, end, play again (phase 8)
// ---------------------------------------------------------------------------
async function deleteGameFolder(code) {
  const root = st.ref(storage, `games/${code}`);
  const res = await st.listAll(root);
  const jobs = res.items.map((it) => st.deleteObject(it));
  for (const pre of res.prefixes) {
    const sub = await st.listAll(pre);
    jobs.push(...sub.items.map((it) => st.deleteObject(it)));
  }
  await Promise.allSettled(jobs);
}

async function playAgain() {
  if (!(await ask('Play again?', 'Same squares, new cards. Everyone can add or change squares first. Photos from this round are deleted.', 'Play again')))
    return;
  try {
    await deleteGameFolder(S.code).catch((e) => console.warn('cleanup', e));
    S.urlCache.clear();
    await fs.updateDoc(fs.doc(db, 'games', S.code), { status: 'lobby' });
  } catch (e) {
    errorToast(e);
  }
}

async function endGame() {
  if (!(await ask('End the game?', 'Nobody can mark squares after this. You can still play again.', 'End game', true))) return;
  try {
    await fs.updateDoc(fs.doc(db, 'games', S.code), { status: 'finished' });
  } catch (e) {
    errorToast(e);
  }
}

// ---------------------------------------------------------------------------
// Static wiring
// ---------------------------------------------------------------------------
function shareLink() {
  return `${location.origin}${location.pathname}#${S.code}`;
}

async function share() {
  const url = shareLink();
  const text = `Join my Judgy BINGO game (code ${S.code}). Bring your judgment.`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Judgy BINGO for Shitty People', text, url });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied!');
  } catch (e) {
    prompt('Copy this link:', url);
  }
}

function setupStatic() {
  // Each copy needs its own SVG ids (a gradient in a hidden copy wouldn't render).
  document.querySelectorAll('.logo-slot').forEach((slot, i) => (slot.innerHTML = LOGO_SVG.replaceAll('lg-', `lg${i}-`)));
  document.addEventListener('pointerdown', unlockAudio, { once: true });

  const mute = $('#muteBtn');
  const paintMute = () => (mute.textContent = isMuted() ? '🔇' : '🔊');
  paintMute();
  mute.onclick = () => {
    unlockAudio();
    setMuted(!isMuted());
    paintMute();
  };
  // Emmett mode: dark colors with his face over the whole screen (taps go straight through).
  const modeSw = $('#modeSwitch');
  const paintEmmett = () => {
    const on = localStorage.getItem('pb.emmett') === '1';
    document.body.classList.toggle('emmett', on);
    modeSw.setAttribute('aria-checked', String(on));
  };
  paintEmmett();
  modeSw.onclick = () => {
    const on = localStorage.getItem('pb.emmett') !== '1';
    localStorage.setItem('pb.emmett', on ? '1' : '0');
    paintEmmett();
    if (on) toast('Emmett mode on. He’s watching. 👀');
  };
  // Keep sticky banners just under the header, whatever its height.
  const header = document.querySelector('.topbar');
  const setHeaderH = () => document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  setHeaderH();
  new ResizeObserver(setHeaderH).observe(header);
  const music = $('#musicBtn');
  const paintMusic = () => {
    music.classList.toggle('off', !musicOn());
    music.setAttribute('aria-pressed', String(musicOn()));
  };
  paintMusic();
  music.onclick = () => {
    unlockAudio();
    setMusicOn(!musicOn());
    if (musicOn() && isMuted()) {
      setMuted(false);
      paintMute();
    }
    paintMusic();
  };

  $('#homeBtn').onclick = () => {
    if (location.hash) location.hash = '';
    else showHome();
  };
  $('#codeChip').onclick = () => S.code && share();

  // Online / offline (phase 9)
  const paintOnline = () => $('#offline').classList.toggle('hidden', navigator.onLine);
  window.addEventListener('online', () => {
    paintOnline();
    toast('Back online.');
    // Retry failed uploads automatically.
    for (const [i, up] of S.uploads) if (up.status === 'failed') submitMark(i, up);
  });
  window.addEventListener('offline', paintOnline);
  paintOnline();

  $('#createForm').onsubmit = async (e) => {
    e.preventDefault();
    unlockAudio();
    const name = cleanName($('#homeName').value);
    if (!name) return toast('Enter your name first.');
    const btn = $('#createBtn');
    btn.disabled = true;
    btn.textContent = 'Creating…';
    try {
      const code = await createGame(name);
      location.hash = code;
    } catch (err) {
      errorToast(err, 'Could not create a game.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'New game';
    }
  };

  $('#joinCodeForm').onsubmit = (e) => {
    e.preventDefault();
    const code = $('#joinCode').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,6}$/.test(code)) return toast('Codes are 4 letters/numbers, like K7QX.');
    const name = cleanName($('#homeName').value);
    if (name) localStorage.setItem('pb.name', name);
    location.hash = code;
  };

  $('#shareBtn').onclick = share;

  $('#squareForm').onsubmit = async (e) => {
    e.preventDefault();
    const input = $('#squareInput');
    const text = input.value.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!text) return;
    input.value = '';
    try {
      await addSquare(text);
    } catch (err) {
      input.value = text;
      errorToast(err, 'Could not add that square.');
    }
    input.focus();
  };

  const delSquare = async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const sq = S.squares.get(b.dataset.del);
    if (sq && sq.submitterId !== S.uid && !(await ask('Remove this square?', `“${sq.text}”`, 'Remove', true))) return;
    try {
      await fs.deleteDoc(fs.doc(db, 'games', S.code, 'squares', b.dataset.del));
    } catch (err) {
      errorToast(err);
    }
  };
  $('#mySquares').onclick = delSquare;
  $('#reviewList').onclick = delSquare;

  $('#patternSelect').onchange = async (e) => {
    try {
      await fs.updateDoc(fs.doc(db, 'games', S.code), { pattern: e.target.value });
    } catch (err) {
      errorToast(err);
    }
  };

  $('#dealBtn').onclick = async () => {
    const btn = $('#dealBtn');
    btn.disabled = true;
    try {
      await deal(false);
    } catch (err) {
      errorToast(err, 'Could not deal the cards.');
    } finally {
      schedule();
    }
  };
  $('#dealInBtn').onclick = async () => {
    try {
      await deal(true);
    } catch (err) {
      errorToast(err);
    }
  };
  $('#testSquaresBtn').onclick = async () => {
    const btn = $('#testSquaresBtn');
    btn.disabled = true;
    try {
      await addTestSquares();
    } finally {
      btn.disabled = false;
    }
  };
  // The HOST badges secretly open Emmett's phone (only does anything for the host).
  document.addEventListener('click', (e) => {
    if (e.target.closest('.host-secret')) openEmmettPanel();
  });
  $('#endBtn').onclick = endGame;
  $('#againBtn').onclick = playAgain;
  $('#newGameBtn').onclick = async () => {
    if (S.game && S.game.status !== 'finished' && !(await ask('Leave this game and start a new one?', '', 'New game'))) return;
    location.hash = '';
  };

  $('#myCard').onclick = (e) => {
    const cell = e.target.closest('.cell');
    if (!cell || !S.game) return;
    unlockAudio();
    const i = Number(cell.dataset.i);
    if (i === 12) return toast('FREE space. No photo needed!');
    const m = markAt(S.uid, i);
    if (m) return openViewer(m);
    if (S.game.status !== 'playing') return;
    const up = S.uploads.get(i);
    if (up && up.status === 'uploading') return;
    if (up && up.status === 'failed') return submitMark(i, up);
    startCapture(i);
  };

  $('#cameraInput').onchange = (e) => {
    const f = e.target.files && e.target.files[0];
    adBusy(0);
    if (f) onPhotoChosen(f);
  };

  $('#winnersList').onclick = (e) => {
    const v = e.target.closest('[data-view]');
    if (v) return openReveal(v.dataset.view);
    const c = e.target.closest('[data-confirm]');
    if (c) return setConfirmed(c.dataset.confirm, true);
    const r = e.target.closest('[data-reject]');
    if (r) return setConfirmed(r.dataset.reject, false);
  };
}

boot();
