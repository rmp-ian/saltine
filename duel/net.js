/* DUELING CRACKERS: where matches live between turns. Same Firebase "rooms" as the other Saltine games, under the rules already published.
   rooms/DC<code>/meta          who started it and which game (can only be written once)
   rooms/DG<code>/meta          who took the second seat (can only be written once, so two people can't both get it)
   rooms/DC<code>/players/<uid> that person's seat, name and turns. You can only write your own.
   rooms/DC<code>/chat/<id>     trash talk (talk.js). Anyone in the match can add, nobody can change what's there
   These settings are meant to be public. */
const FB = {apiKey: 'AIzaSyDyRaCnNSoie7FF62-KmFIjrozEXEa3_s0', authDomain: 'eastlin-roulette.firebaseapp.com', databaseURL: 'https://eastlin-roulette-default-rtdb.firebaseio.com', projectId: 'eastlin-roulette', storageBucket: 'eastlin-roulette.firebasestorage.app', messagingSenderId: '967692604618', appId: '1:967692604618:web:2180048ed8a7f0f9571033'};
/* ?p=2 is a second person in the same browser, for testing alone */
export const WHO = new URLSearchParams(location.search).get('p') === '2' ? '2' : '';
const soon = (p, ms = 12000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
let going = null;
export const connect = () => window.__DUELMOCK ? Promise.resolve(window.__DUELMOCK) : going ??= open().catch(e => {going = null; throw e});
async function open() {
  const B = 'https://www.gstatic.com/firebasejs/10.14.1/', [A, U, D] = await soon(Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-database.js')]));
  /* the sign-in is filed under the app's name, so the name has to be the same on every visit */
  const name = 'duel' + WHO, app = A.getApps().find(a => a.name === name) || A.initializeApp(FB, name);
  const auth = (() => {try {return U.initializeAuth(app, {persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence]})} catch (e) {return U.getAuth(app)}})();
  await soon(auth.authStateReady());
  const user = auth.currentUser || (await soon(U.signInAnonymously(auth))).user, db = D.getDatabase(app), R = p => D.ref(db, p);
  return {uid: user.uid,
    get: async p => {const s = await soon(D.get(R(p))); return s.exists() ? s.val() : null},
    set: (p, v) => soon(D.set(R(p), v)),
    on: (p, cb) => D.onValue(R(p), s => cb(s.val()), () => {}),
    gone: (p, v) => D.onDisconnect(R(p)).set(v),
    up: cb => D.onValue(R('.info/connected'), s => cb(!!s.val()))};
}
/* the server's clock, so two phones agree on what was said first */
export const NOW = {'.sv': 'timestamp'};
export const newCode = () => [...crypto.getRandomValues(new Uint32Array(6))].map(x => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x % 31]).join('');
