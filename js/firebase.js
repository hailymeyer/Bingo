// Firebase setup. The web config is not secret; access is controlled by
// firestore.rules and storage.rules.
const V = '12.19.0';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;

const { initializeApp } = await import(`${CDN}/firebase-app.js`);
export const authMod = await import(`${CDN}/firebase-auth.js`);
export const fs = await import(`${CDN}/firebase-firestore.js`);
export const st = await import(`${CDN}/firebase-storage.js`);

const firebaseConfig = {
  apiKey: 'AIzaSyBayBRhbAzeHbW2lNtXJliyYD6oL-4lZA8',
  authDomain: 'photo-bingo-e8ad1.firebaseapp.com',
  projectId: 'photo-bingo-e8ad1',
  storageBucket: 'photo-bingo-e8ad1.firebasestorage.app',
  messagingSenderId: '38697799090',
  appId: '1:38697799090:web:78d4cbd713fd83b5e468ab',
  measurementId: 'G-G5Q07EQ7GZ',
};

export const app = initializeApp(firebaseConfig);
// initializeAuth (not getAuth) so the Google sign-in popup helper isn't
// downloaded: we only use anonymous sign-in.
export const auth = authMod.initializeAuth(app, {
  persistence: [authMod.indexedDBLocalPersistence, authMod.browserLocalPersistence],
});

let db;
try {
  // Offline cache: writes made with no signal are queued and sent later.
  db = fs.initializeFirestore(app, {
    localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
  });
} catch (e) {
  db = fs.getFirestore(app);
}
export { db };
export const storage = st.getStorage(app);

// Optional local testing against the Firebase emulators: add ?emulator to the URL.
if (new URLSearchParams(location.search).has('emulator')) {
  const host = location.hostname;
  authMod.connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  fs.connectFirestoreEmulator(db, host, 8080);
  st.connectStorageEmulator(storage, host, 9199);
}
