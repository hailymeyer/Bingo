import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, deleteObject } from 'firebase/storage';
import { readFileSync } from 'fs';

const env = await initializeTestEnvironment({
  projectId: 'demo-bingo',
  firestore: { rules: readFileSync('../firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  storage: { rules: readFileSync('../storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
});
const C = 'K7QX';
const host = env.authenticatedContext('host');
const amy = env.authenticatedContext('amy');
const bob = env.authenticatedContext('bob');
const anon = env.unauthenticatedContext();
const H = host.firestore(), A = amy.firestore(), B = bob.firestore();
let pass = 0, fail = 0;
async function t(name, p) { try { await p; pass++; console.log('ok  ', name); } catch (e) { fail++; console.log('FAIL', name, e.message.split('\n')[0]); } }

await t('anon cannot read', assertFails(getDoc(doc(anon.firestore(), 'games', C))));
await t('host creates game', assertSucceeds(setDoc(doc(H, 'games', C), { hostId: 'host', hostName: 'Hana', status: 'lobby', pattern: 'line', round: 0, createdAt: serverTimestamp() })));
await t('cannot create game as someone else', assertFails(setDoc(doc(A, 'games', 'ZZZZ'), { hostId: 'host', hostName: 'x', status: 'lobby', pattern: 'line', round: 0, createdAt: serverTimestamp() })));
await t('cannot overwrite existing game', assertFails(setDoc(doc(A, 'games', C), { hostId: 'amy', hostName: 'x', status: 'lobby', pattern: 'line', round: 0, createdAt: serverTimestamp() })));
for (const [db, uid, name] of [[H, 'host', 'Hana'], [A, 'amy', 'Amy'], [B, 'bob', 'Bob']])
  await t(`${uid} joins`, assertSucceeds(setDoc(doc(db, 'games', C, 'players', uid), { name, joinedAt: serverTimestamp(), card: [], round: 0 })));
await t('cannot create player doc for someone else', assertFails(setDoc(doc(A, 'games', C, 'players', 'zed'), { name: 'Z', joinedAt: serverTimestamp(), card: [], round: 0 })));
await t('player renames self', assertSucceeds(updateDoc(doc(A, 'games', C, 'players', 'amy'), { name: 'Amy B' })));
await t('player cannot give self a card', assertFails(updateDoc(doc(A, 'games', C, 'players', 'amy'), { card: Array(25).fill('x') })));
await t('non-host cannot change pattern', assertFails(updateDoc(doc(A, 'games', C), { pattern: 'x' })));
await t('host changes pattern', assertSucceeds(updateDoc(doc(H, 'games', C), { pattern: 'line' })));
await t('host bad pattern', assertFails(updateDoc(doc(H, 'games', C), { pattern: 'nope' })));

// squares
await t('amy adds square slot 0', assertSucceeds(setDoc(doc(A, 'games', C, 'squares', 'amy_0'), { text: 'Dog in a hat', submitterId: 'amy', createdAt: serverTimestamp() })));
await t('amy adds square slot 9', assertSucceeds(setDoc(doc(A, 'games', C, 'squares', 'amy_9'), { text: 'Ten', submitterId: 'amy', createdAt: serverTimestamp() })));
await t('amy cannot use slot 10 (11th square)', assertFails(setDoc(doc(A, 'games', C, 'squares', 'amy_10'), { text: 'Eleven', submitterId: 'amy', createdAt: serverTimestamp() })));
await t('amy cannot overwrite own slot', assertFails(setDoc(doc(A, 'games', C, 'squares', 'amy_0'), { text: 'changed', submitterId: 'amy', createdAt: serverTimestamp() })));
await t('amy cannot submit in bob slot', assertFails(setDoc(doc(A, 'games', C, 'squares', 'bob_0'), { text: 'x', submitterId: 'amy', createdAt: serverTimestamp() })));
await t('bob cannot delete amy square', assertFails(deleteDoc(doc(B, 'games', C, 'squares', 'amy_9'))));
await t('host removes amy square', assertSucceeds(deleteDoc(doc(H, 'games', C, 'squares', 'amy_9'))));
await t('amy deletes own square', assertSucceeds(deleteDoc(doc(A, 'games', C, 'squares', 'amy_0'))));
// test squares (host-only sample pool)
const ts = (text, by = 'test') => ({ text, submitterId: by, createdAt: serverTimestamp() });
await t('host adds test_0', assertSucceeds(setDoc(doc(H, 'games', C, 'squares', 'test_0'), ts('Cow'))));
await t('host adds test_29', assertSucceeds(setDoc(doc(H, 'games', C, 'squares', 'test_29'), ts('Hat'))));
await t('host cannot add test_30', assertFails(setDoc(doc(H, 'games', C, 'squares', 'test_30'), ts('x'))));
await t('test square must say submitter test', assertFails(setDoc(doc(H, 'games', C, 'squares', 'test_1'), ts('x', 'host'))));
await t('non-host cannot add test squares', assertFails(setDoc(doc(A, 'games', C, 'squares', 'test_2'), ts('x'))));
await t('host removes test square', assertSucceeds(deleteDoc(doc(H, 'games', C, 'squares', 'test_29'))));
// fill pool
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  for (let i = 0; i < 30; i++) await setDoc(doc(db, 'games', C, 'squares', `s${i}`), { text: 'sq' + i, submitterId: 'x' });
});
const card = (o) => { const ids = Array.from({ length: 24 }, (_, i) => 's' + ((i + o) % 30)); return [...ids.slice(0, 12), 'FREE', ...ids.slice(12)]; };

// deal
{
  const b = writeBatch(A);
  b.update(doc(A, 'games', C), { status: 'playing', round: 1 });
  b.update(doc(A, 'games', C, 'players', 'amy'), { card: card(0), round: 1 });
  await t('non-host cannot deal', assertFails(b.commit()));
}
await t('host cannot give card without new round', assertFails(updateDoc(doc(H, 'games', C, 'players', 'amy'), { card: card(0), round: 0 })));
{
  const b = writeBatch(H);
  b.update(doc(H, 'games', C), { status: 'playing', round: 1 });
  b.update(doc(H, 'games', C, 'players', 'host'), { card: card(0), round: 1 });
  b.update(doc(H, 'games', C, 'players', 'amy'), { card: card(1), round: 1 });
  b.update(doc(H, 'games', C, 'players', 'bob'), { card: card(2), round: 1 });
  await t('host deals', assertSucceeds(b.commit()));
}
await t('squares locked while playing', assertFails(setDoc(doc(A, 'games', C, 'squares', 'amy_1'), { text: 'late', submitterId: 'amy', createdAt: serverTimestamp() })));
await t('host cannot delete squares while playing', assertFails(deleteDoc(doc(H, 'games', C, 'squares', 's1'))));

// marks. amy card(1): index 0 = s1. bob card(2): index 0 = s2; s1 at index ... card(2) has s1 at position 23 -> index 24
const mk = (owner, index, squareId, by, extra = {}) => ({ owner, index, squareId, round: 1, markedBy: by, markedByName: 'N', photoPath: `games/${C}/${by}/123.jpg`, groupId: 'g1', at: serverTimestamp(), ...extra });
await t('amy marks own index 0', assertSucceeds(setDoc(doc(A, 'games', C, 'marks', '1_amy_0'), mk('amy', 0, 's1', 'amy'))));
await t('mark with wrong squareId fails', assertFails(setDoc(doc(A, 'games', C, 'marks', '1_amy_1'), mk('amy', 1, 's9', 'amy'))));
await t('mark FREE index fails', assertFails(setDoc(doc(A, 'games', C, 'marks', '1_amy_12'), mk('amy', 12, 'FREE', 'amy'))));
await t('markedBy must be caller', assertFails(setDoc(doc(A, 'games', C, 'marks', '1_amy_2'), mk('amy', 2, 's3', 'bob'))));
await t('mark id must match', assertFails(setDoc(doc(A, 'games', C, 'marks', '1_amy_5'), mk('amy', 2, 's3', 'amy'))));
await t('photoPath must be own folder', assertFails(setDoc(doc(A, 'games', C, 'marks', '1_amy_2'), mk('amy', 2, 's3', 'amy', { photoPath: `games/${C}/bob/1.jpg` }))));
await t('amy marks for bob (index 0 = s2)', assertSucceeds(setDoc(doc(A, 'games', C, 'marks', '1_bob_0'), mk('bob', 0, 's2', 'amy'))));
await t('amy marks for host (s1 at index 1)', assertSucceeds(setDoc(doc(A, 'games', C, 'marks', '1_host_1'), mk('host', 1, 's1', 'amy'))));
await t('cannot overwrite a mark', assertFails(setDoc(doc(B, 'games', C, 'marks', '1_bob_0'), mk('bob', 0, 's2', 'bob', { photoPath: `games/${C}/bob/9.jpg` }))));
await t('wrong round fails', assertFails(setDoc(doc(A, 'games', C, 'marks', '2_amy_3'), mk('amy', 3, 's4', 'amy', { round: 2 }))));
await t('non-player cannot mark', assertFails(setDoc(doc(env.authenticatedContext('eve').firestore(), 'games', C, 'marks', '1_amy_3'), mk('amy', 3, 's4', 'eve', { photoPath: `games/${C}/eve/1.jpg` }))));

// removal
await t('HOST CANNOT remove amy mark', assertFails(deleteDoc(doc(H, 'games', C, 'marks', '1_amy_0'))));
await t('HOST CANNOT remove mark on bob card made by amy', assertFails(deleteDoc(doc(H, 'games', C, 'marks', '1_bob_0'))));
await t('bob (not owner/marker) cannot remove amy mark', assertFails(deleteDoc(doc(B, 'games', C, 'marks', '1_amy_0'))));
await t('card owner bob removes amy-made mark', assertSucceeds(deleteDoc(doc(B, 'games', C, 'marks', '1_bob_0'))));
await t('marker amy removes mark on host card', assertSucceeds(deleteDoc(doc(A, 'games', C, 'marks', '1_host_1'))));
await t('owner amy removes own mark', assertSucceeds(deleteDoc(doc(A, 'games', C, 'marks', '1_amy_0'))));
await t('host can mark own card', assertSucceeds(setDoc(doc(H, 'games', C, 'marks', '1_host_0'), mk('host', 0, 's0', 'host'))));
await t('host removes own card mark', assertSucceeds(deleteDoc(doc(H, 'games', C, 'marks', '1_host_0'))));

// winners
const w = (pid) => ({ playerId: pid, round: 1, confirmed: null, at: serverTimestamp() });
await t('bob records amy bingo', assertSucceeds(setDoc(doc(B, 'games', C, 'winners', '1_amy'), w('amy'))));
await t('winner cannot be pre-confirmed', assertFails(setDoc(doc(B, 'games', C, 'winners', '1_bob'), { ...w('bob'), confirmed: true })));
await t('winner id must match', assertFails(setDoc(doc(B, 'games', C, 'winners', '1_xx'), w('bob'))));
await t('non-host cannot confirm', assertFails(updateDoc(doc(A, 'games', C, 'winners', '1_amy'), { confirmed: true })));
await t('host confirms', assertSucceeds(updateDoc(doc(H, 'games', C, 'winners', '1_amy'), { confirmed: true })));
await t('host cannot edit other winner fields', assertFails(updateDoc(doc(H, 'games', C, 'winners', '1_amy'), { round: 5 })));
await t('player removes broken bingo', assertSucceeds(deleteDoc(doc(B, 'games', C, 'winners', '1_amy'))));

// texts from "Emmett" (host-only sender, recipient-only reader)
const tx = (to, text = '') => ({ to, text, at: serverTimestamp() });
await t('host texts amy', assertSucceeds(setDoc(doc(H, 'games', C, 'texts', 't1'), tx('amy', 'Hi {name}'))));
await t('host texts bob (random)', assertSucceeds(setDoc(doc(H, 'games', C, 'texts', 't2'), tx('bob'))));
await t('non-host cannot send texts', assertFails(setDoc(doc(A, 'games', C, 'texts', 't3'), tx('bob', 'x'))));
await t('cannot text a non-player', assertFails(setDoc(doc(H, 'games', C, 'texts', 't4'), tx('zed', 'x'))));
await t('text too long', assertFails(setDoc(doc(H, 'games', C, 'texts', 't5'), tx('amy', 'x'.repeat(301)))));
await t('amy reads her text', assertSucceeds(getDoc(doc(A, 'games', C, 'texts', 't1'))));
await t('bob cannot read amy text', assertFails(getDoc(doc(B, 'games', C, 'texts', 't1'))));
await t('host can read texts', assertSucceeds(getDoc(doc(H, 'games', C, 'texts', 't1'))));
await t('texts cannot be edited', assertFails(updateDoc(doc(H, 'games', C, 'texts', 't1'), { text: 'y' })));
await t('bob cannot delete amy text', assertFails(deleteDoc(doc(B, 'games', C, 'texts', 't1'))));
await t('amy deletes her text', assertSucceeds(deleteDoc(doc(A, 'games', C, 'texts', 't1'))));

// game status
await t('non-host cannot end game', assertFails(updateDoc(doc(A, 'games', C), { status: 'finished' })));
await t('host cannot change hostId', assertFails(updateDoc(doc(H, 'games', C), { hostId: 'amy' })));
await t('host cannot skip rounds', assertFails(updateDoc(doc(H, 'games', C), { round: 5 })));
await t('host ends game', assertSucceeds(updateDoc(doc(H, 'games', C), { status: 'finished' })));
await t('no marks after end', assertFails(setDoc(doc(A, 'games', C, 'marks', '1_amy_3'), mk('amy', 3, 's4', 'amy'))));
await t('host play again -> lobby', assertSucceeds(updateDoc(doc(H, 'games', C), { status: 'lobby' })));

// late joiner dealt mid-game
{
  const b = writeBatch(H);
  b.update(doc(H, 'games', C), { status: 'playing', round: 2 });
  b.update(doc(H, 'games', C, 'players', 'amy'), { card: card(3), round: 2 });
  await t('host deals round 2', assertSucceeds(b.commit()));
}
await t('host deals in bob mid-game', assertSucceeds(updateDoc(doc(H, 'games', C, 'players', 'bob'), { card: card(4), round: 2 })));
await t('host cannot re-deal bob again same round', assertFails(updateDoc(doc(H, 'games', C, 'players', 'bob'), { card: card(5), round: 2 })));

// storage
const img = new Uint8Array(1000);
const big = new Uint8Array(1024 * 1024 + 10);
await t('amy uploads own photo', assertSucceeds(uploadBytes(ref(amy.storage(), `games/${C}/amy/111.jpg`), img, { contentType: 'image/jpeg' })));
await t('amy cannot upload to bob folder', assertFails(uploadBytes(ref(amy.storage(), `games/${C}/bob/111.jpg`), img, { contentType: 'image/jpeg' })));
await t('too big rejected', assertFails(uploadBytes(ref(amy.storage(), `games/${C}/amy/112.jpg`), big, { contentType: 'image/jpeg' })));
await t('non-image rejected', assertFails(uploadBytes(ref(amy.storage(), `games/${C}/amy/113.jpg`), img, { contentType: 'text/plain' })));
await t('non-player cannot upload', assertFails(uploadBytes(ref(env.authenticatedContext('eve').storage(), `games/${C}/eve/1.jpg`), img, { contentType: 'image/jpeg' })));
await t('anon cannot upload', assertFails(uploadBytes(ref(anon.storage(), `games/${C}/amy/114.jpg`), img, { contentType: 'image/jpeg' })));
await t('outsider cannot delete', assertFails(deleteObject(ref(env.authenticatedContext('eve').storage(), `games/${C}/amy/111.jpg`))));
await t('host deletes photo (cleanup)', assertSucceeds(deleteObject(ref(host.storage(), `games/${C}/amy/111.jpg`))));
await t('amy uploads again', assertSucceeds(uploadBytes(ref(amy.storage(), `games/${C}/amy/115.jpg`), img, { contentType: 'image/jpeg' })));
await t('card owner bob deletes photo', assertSucceeds(deleteObject(ref(bob.storage(), `games/${C}/amy/115.jpg`))));

console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
