/* SOUP OR BUST: the one shared thing, a list of scores per challenge. It uses the same Firebase "rooms" as the roulette tables:
   rooms/SP<code>/meta is the challenge, rooms/SP<code>/players/<you> is your three scores. These settings are meant to be public. */
const FB={apiKey:'AIzaSyDyRaCnNSoie7FF62-KmFIjrozEXEa3_s0',authDomain:'eastlin-roulette.firebaseapp.com',databaseURL:'https://eastlin-roulette-default-rtdb.firebaseio.com',projectId:'eastlin-roulette',storageBucket:'eastlin-roulette.firebasestorage.app',messagingSenderId:'967692604618',appId:'1:967692604618:web:2180048ed8a7f0f9571033'};
let going=null;
export function connect(){if(window.__SOUPMOCK)return Promise.resolve(window.__SOUPMOCK);return going??=open().catch(e=>{going=null;throw e})}
const soon=(p,ms=12000)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),ms))]);
async function open(){const B='https://www.gstatic.com/firebasejs/10.14.1/',[A,U,D]=await soon(Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-database.js')]));
  const app = A.getApps().find(a => a.name === 'soup') || A.initializeApp(FB, 'soup'),auth = (() => {try {return U.initializeAuth(app,{persistence:[U.indexedDBLocalPersistence,U.browserLocalPersistence]})} catch (e) {return U.getAuth(app)}})();await soon(auth.authStateReady());const user=auth.currentUser||(await soon(U.signInAnonymously(auth))).user,db=D.getDatabase(app),R=p=>D.ref(db,p);
  return{uid:user.uid,get:async p=>{const s=await soon(D.get(R(p)));return s.exists()?s.val():null},set:(p,v)=>soon(D.set(R(p),v)),on:(p,cb)=>D.onValue(R(p),s=>cb(s.val()))}}
export const newCode=()=>[...crypto.getRandomValues(new Uint32Array(6))].map(x=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x%31]).join('');
