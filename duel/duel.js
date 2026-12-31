/* DUELING CRACKERS: everything the games share. Inviting, taking turns, holding matches, sending the text, rematches and the list of matches.
   A game file gives: rules.start(options), rules.play(state, seat, turn) and rules.over(state), plus mount() to draw it. A turn is a short string.
   Nobody's browser is in charge. Each player saves only their own turns, and every browser replays them all to work out the board. */
import {connect, newCode, NOW, WHO} from './net.js?v=2';
import {talk, tidy, words} from './talk.js?v=4';
import {line} from './bot-talk.js?v=1';
import * as four from './four.js?v=2';
import * as pong from './pong-rules.js?v=1';
import * as sea from './sea.js?v=1';
import * as hoops from './hoops-rules.js?v=1';
import * as derby from './derby-rules.js?v=1';
import * as pool from './pool-rules.js?v=1';
import * as poolArt from './pool-art.js?v=1';
import * as alley from './alley-rules.js?v=3';
const GAMES = {four: {name: 'Four in a Row', how: 'Get four of your crackers in a line, any direction.', did: 'dropped a cracker', go: 'Drop it', pick: 'Tap a column', ...four},
  pong: {name: 'Soup Pong', how: 'Flick crackers into their soup. Clear every bowl to win.', ...pongFace()},
  sea: {name: 'Soup Battle', how: 'Hide your fleet in the soup. Sink theirs with crackers.', icon: four.icon, ...sea},
  hoops: {name: 'Cracker Hoops', how: 'Make as many as you can in 45 seconds.', icon: four.icon, art: hoopArt(), rules: hoops.rules, tell: hoops.tell, setup: hoops.setup, load: async () => (await import('./hoops.js?v=1')).mount},
  derby: {name: 'Breadstick Derby', how: 'Ten pitches. Tap to swing for the fence.', icon: four.icon, art: derbyArt(), rules: derby.rules, tell: derby.tell, seed: derby.seed, load: async () => (await import('./derby.js?v=1')).mount},
  pool: {name: 'Cracker Pool', how: '8-ball. Sink your kind, then the burnt one.', icon: four.icon, art: poolArt.art, tag: poolArt.tag, rules: pool.rules, tell: pool.tell, seed: pool.seed, load: async () => (await import('./pool.js?v=2')).mount},
  alley: {name: 'Cracker Alley', how: 'Skeeball. Nine crackers up the ramp.', icon: four.icon, art: `<svg viewBox="-60 -46 120 92" aria-hidden="true"><path d="M-34 42L-26-40h52l8 82z" fill="#1c7a72" stroke="#b8232f" stroke-width="6" stroke-linejoin="round"/><circle cy="4" r="23" fill="#fff3d6"/><circle r="16" fill="#ff9a5c"/><circle cy="-6" r="8" fill="#0a1211" stroke="#d7263d" stroke-width="4"/><circle cy="-27" r="6" fill="#0a1211" stroke="#ffd23f" stroke-width="4"/><circle cx="-18" cy="-32" r="4" fill="#0a1211" stroke="#ffd23f" stroke-width="3"/><circle cx="18" cy="-32" r="4" fill="#0a1211" stroke="#ffd23f" stroke-width="3"/><path d="M34 20l9-3 8 5 1 9-7 7-10-2-5-8z" fill="#fff0c4" stroke="#b87530" stroke-width="4" stroke-linejoin="round"/></svg>`, rules: alley.rules, tell: alley.tell, load: async () => (await import('./alley.js?v=3')).mount}};
function derbyArt() {return `<svg viewBox="-60 -46 120 92" aria-hidden="true"><g stroke-linecap="round"><path d="M-36 34L26-20" stroke="#7a4313" stroke-width="21"/><path d="M-36 34L26-20" stroke="#e9b468" stroke-width="15"/><path d="M-14 6l8 9M2-8l8 9M16-20l7 8" stroke="#b87530" stroke-width="4"/><path d="M22 22l12 8M10 32l6 11M46-40l5-4" stroke="#f2b632" stroke-width="5"/></g><path d="M38-36l11 1 6 9-5 10-11 1-7-9z" fill="#fff0c4" stroke="#b87530" stroke-width="4" stroke-linejoin="round"/></svg>`}
function hoopArt() {return `<svg viewBox="-60 -46 120 92" aria-hidden="true"><rect x="-44" y="-42" width="88" height="56" rx="6" fill="#fffaf0" stroke="#d7263d" stroke-width="5"/><rect x="-16" y="-20" width="32" height="24" fill="none" stroke="#d7263d" stroke-width="4"/><path d="M-24 14l8 28M24 14l-8 28M-9 14l-5 28M9 14l5 28M-20 26h40M-17 38h34" stroke="#c9b48c" stroke-width="3"/><path d="M-27 13h54" stroke="#f2621d" stroke-width="7" stroke-linecap="round"/><g transform="translate(24 -16) rotate(16) scale(.5)">${four.PIECE[0]}</g></svg>`}
/* the 3D table is only fetched when someone plays Soup Pong */
function pongFace() {const bowl = `<svg viewBox="-60 -46 120 92" aria-hidden="true"><path d="M-46 2h92q-4 38-30 38h-32q-26 0-30-38z" fill="#f3dfb4"/><ellipse cy="2" rx="46" ry="13" fill="#fffdf6"/><ellipse cy="3" rx="39" ry="9.5" fill="#d9431f"/><g transform="translate(6 -20) rotate(14) scale(.6)">${four.PIECE[0]}</g></svg>`;
  return {rules: pong.rules, icon: four.icon, art: bowl, setup: {name: 'Bowls each', picks: [[6, '6 bowls'], [10, '10 bowls']], opts: pong.opts, say: o => pong.opts(o) + ' bowls each.'}, tell: pong.tell, load: async () => (await import('./pong.js?v=2')).mount}}

const $ = i => document.getElementById(i), KEY = 'duel' + WHO + '.', clean = n => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);
const el = (t, p = {}, ...k) => {const n = Object.assign(document.createElement(t), p); n.append(...k.filter(x => x != null && x !== false)); return n};
const btn = (text, onclick, main) => el('button', {type: 'button', className: 'b' + (main ? ' y' : ''), textContent: text, onclick});
const load = (k, d) => {try {return JSON.parse(localStorage.getItem(KEY + k)) ?? d} catch (e) {return d}}, store = (k, v) => {try {localStorage.setItem(KEY + k, JSON.stringify(v))} catch (e) {}};
let myName = clean(load('name', '')), M = null, stops = [], place = 0;
const list = () => load('matches', []).filter(m => m && /^[A-Z0-9]{6}$/.test(m.c) && GAMES[m.k]);
const remember = m => store('matches', [m, ...list().filter(x => x.c !== m.c)].slice(0, 40));
const forget = c => {store('matches', list().filter(x => x.c !== c)); try {for (const k of ['bot.', 'talk.']) localStorage.removeItem(KEY + k + c)} catch (e) {}};
/* a match against a bot never leaves this phone. Its code starts with 0, which real codes can't */
const LEVELS = ['', 'Easy bot', 'Medium bot', 'Hard bot'], botCode = () => '0' + newCode().slice(1), botMatch = c => {const b = c[0] === '0' && load('bot.' + c); return b && GAMES[b.k] && LEVELS[b.b] ? b : null};
const DC = c => `rooms/DC${c}`, DG = c => `rooms/DG${c}/meta`, query = q => location.pathname + (q || WHO ? '?' : '') + [q, WHO && 'p=' + WHO].filter(Boolean).join('&');

/* ---------- sound ---------- */
let ac, loud = load('sound', true);
const wake = () => {try {ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume()} catch (e) {}};
addEventListener('pointerdown', wake, {passive: true}); addEventListener('pointerup', wake, {passive: true});
function note(f, t = 0, d = .12, v = .2, type = 'triangle', to = f) {if (!loud || !ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d)}
const thud = p => {note(210, 0, .09, .5 * p, 'sine', 80); note(1900, 0, .025, .12 * p, 'square', 700)}, tune = (...f) => f.forEach((x, i) => note(x, i * .1, .22, .2));
const showSound = () => {$('snd').textContent = loud ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', loud)}; $('snd').onclick = () => {loud = !loud; store('sound', loud); showSound(); wake(); setTimeout(() => tune(520), 60)}; showSound();

/* ---------- working out a match from everyone's turns ---------- */
export function replay(rules, turns, o) {
  const wins = [0, 0]; let first = 0, r = 0;
  for (;;) {let st = rules.start(o, r), before = st, i = 0, who = first, over = null, d, t;
    while (!over && (d = turns[who][r + '_' + i]) !== undefined) {const n = rules.play(st, who, d); if (!n) break; before = st; st = n; t = d; i++; who = 1 - who; over = rules.over(st)}
    if (over) {if (over.win >= 0) wins[over.win]++; const next = over.win >= 0 ? 1 - over.win : who; if (turns[next][`${r + 1}_0`] !== undefined) {first = next; r++; continue} return {r, i, st, before, d: t, who, over, next, wins}}
    return {r, i, st, before, d: t, who, over, next: -1, wins}}
}
function gather(players) {const turns = [{}, {}], names = ['', ''], on = [false, false], at = [0, 0];
  for (const [, p] of Object.entries(players || {}).sort()) {if (!p || typeof p !== 'object' || p.s !== 0 && p.s !== 1) continue; if (p.t && typeof p.t === 'object') for (const k in p.t) turns[p.s][k] ??= String(p.t[k]).slice(0, 600); if (p.on === true) on[p.s] = true; if ((+p.j || 0) >= at[p.s] && clean(p.n)) {at[p.s] = +p.j || 0; names[p.s] = clean(p.n)}}
  return {turns, names, on}}

/* ---------- getting around ---------- */
const go = q => {history.pushState(null, '', query(q)); route()};
addEventListener('popstate', () => route());
function leave() {place++; stops.forEach(f => {try {f?.()} catch (e) {}}); stops = []; if (M?.here) M.here(false); M?.B?.dispose?.(); M = null; document.title = 'Dueling Crackers | Saltine'}
function show(...k) {$('main').classList.remove('over', 'sea', 'solo'); $('main').replaceChildren(...k.filter(Boolean)); scrollTo(0, 0)}
function route() {leave(); const q = new URLSearchParams(location.search), c = (q.get('m') || '').toUpperCase(); if (c) return arrive(c); if (GAMES[q.get('new')]) return fresh(q.get('new')); home()}
const panel = (title, text, ...k) => show(el('section', {className: 'card'}, el('h2', {textContent: title}), text && el('p', {textContent: text}), ...k));
const row = (...b) => el('div', {className: 'row'}, ...b);
function askName(title, text, label, done, extra, ...more) {const i = el('input', {id: 'nm', maxLength: 14, value: myName, autocomplete: 'nickname', enterKeyHint: 'done', required: true}), err = el('p', {className: 'bad', role: 'alert'});
  const f = el('form', {onsubmit: async e => {e.preventDefault(); const v = clean(i.value); if (!v) {err.textContent = 'Type a name first.'; i.focus(); return} myName = v; store('name', v); const b = f.querySelector('.y'); b.disabled = true; try {await done()} catch (x) {b.disabled = false; err.textContent = 'Couldn\'t reach the server. Check your connection and try again.'}}}, el('label', {}, 'Your name', i), extra, err, row(el('button', {className: 'b y', textContent: label}), ...more)); panel(title, text, f)}
const lost = again => panel('Can\'t reach the server', 'Check your connection. Your matches are safe.', row(btn('Try again', again, true), btn('Your matches', () => go(''))));

/* ---------- the list ---------- */
const DUEL = `<svg viewBox="0 0 360 150" aria-hidden="true"><g transform="translate(118 82) scale(1.35)"><g class="bob">${four.PIECE[0]}<path d="M-19-15l15 6M19-15l-15 6" stroke="#2b1608" stroke-width="4" stroke-linecap="round"/><circle cx="-10" cy="-4" r="4.6" fill="#2b1608"/><circle cx="10" cy="-4" r="4.6" fill="#2b1608"/><path d="M-9 13q9-8 18 0" fill="none" stroke="#7c1f1a" stroke-width="4" stroke-linecap="round"/></g></g><g transform="translate(242 82) scale(1.35)"><g class="bob b2">${four.PIECE[1]}<path d="M-19-15l15 6M19-15l-15 6" stroke="#2b1608" stroke-width="4.5" stroke-linecap="round"/><circle cx="-10" cy="-4" r="5.4" fill="#fff6e0"/><circle cx="10" cy="-4" r="5.4" fill="#fff6e0"/><circle cx="-11" cy="-4" r="3" fill="#2b1608"/><circle cx="9" cy="-4" r="3" fill="#2b1608"/><path d="M-9 13q9-8 18 0" fill="none" stroke="#2b1608" stroke-width="4" stroke-linecap="round"/></g></g><g stroke-linecap="round"><path d="M166 128L207 34" stroke="#7a4313" stroke-width="13"/><path d="M194 128L153 34" stroke="#7a4313" stroke-width="13"/><path d="M166 128L207 34" stroke="#d99a4a" stroke-width="8"/><path d="M194 128L153 34" stroke="#e9b468" stroke-width="8"/></g></svg>`;
function home() {const mine = list(), here = place, rows = {}, box = el('div', {id: 'ms'});
  const top = el('header', {id: 'top', innerHTML: DUEL}, el('h1', {textContent: 'Dueling Crackers'}), el('p', {textContent: 'Take a turn and text it to a friend, or play a bot.'}));
  const games = el('section', {}, el('h2', {textContent: mine.length ? 'New match' : 'Pick a game'}), ...Object.entries(GAMES).map(([k, g]) => el('button', {type: 'button', className: 'game', onclick: () => go('new=' + k)}, el('span', {className: g.art ? 'art' : 'two', innerHTML: g.art || g.icon(0) + g.icon(1)}), el('span', {}, el('b', {textContent: g.name}), el('small', {textContent: g.how})))));
  const paint = () => {const order = {go: 0, new: 1, over: 2, wait: 3}; const bot = m => m.c[0] === '0'; mine.sort((a, b) => bot(a) - bot(b) || (order[a.is] ?? 4) - (order[b.is] ?? 4)); box.replaceChildren(...mine.map(m => rows[m.c])); const n = mine.filter(m => m.is === 'go' && !bot(m)).length; document.title = (n ? `(${n}) ` : '') + 'Dueling Crackers | Saltine'};
  for (const m of mine) {const say = el('small', {textContent: 'Checking...'}), nm = el('b', {textContent: m.n || 'Waiting for a friend'}); const yap = el('q', {hidden: true}); m.say = say; m.nm = nm; m.yap = yap;
    rows[m.c] = el('div', {className: 'm'}, el('button', {type: 'button', className: 'open', onclick: () => go('m=' + m.c)}, el('span', {className: 'one', innerHTML: GAMES[m.k].icon(m.s ? 0 : 1)}), el('span', {}, nm, el('em', {textContent: GAMES[m.k].name}), say, yap)), el('button', {type: 'button', className: 'x', textContent: '×', ariaLabel: `Remove the match with ${m.n || 'nobody yet'}`, onclick: e => {const b = e.target; if (b.textContent === '×') {b.textContent = 'Remove?'; setTimeout(() => b.textContent = '×', 3000); return} forget(m.c); mine.splice(mine.indexOf(m), 1); paint()}}))}
  show(top, mine.length ? el('section', {}, el('h2', {textContent: 'Your matches'}), box) : null, games, el('p', {className: 'fine foot', innerHTML: '<a href="/report/?g=duel" target="_blank" rel="noopener">Report a bug</a>'})); paint(); if (!mine.length) return;
  const update = (m, v) => {if (here !== place) return; const {turns, names} = gather(v), g = replay(GAMES[m.k].rules, turns, m.o), them = names[1 - m.s], score = g.wins[0] + g.wins[1] ? `  ${g.wins[m.s]} to ${g.wins[1 - m.s]}` : '';
    if (them && them !== m.n) {m.n = them; store('matches', list().map(x => x.c === m.c ? {...x, n: them} : x)); m.nm.textContent = them}
    [m.is, m.say.textContent] = !them ? ['new', 'Nobody has joined yet'] : g.over ? g.next === m.s ? ['go', (g.over.win < 0 ? 'A draw.' : 'You lost.') + ' Rematch?' + score] : ['over', (g.over.win < 0 ? 'A draw.' : 'You won.') + score] : g.who === m.s ? ['go', 'Your turn' + score] : ['wait', 'Their turn' + score];
    if (m.c[0] === '0' && g.over) m.is = 'over'; rows[m.c].dataset.is = m.is; paint()}, real = mine.filter(m => m.c[0] !== '0'); for (const m of mine.filter(m => m.c[0] === '0')) update(m, botMatch(m.c)?.players);
  if (real.length) connect().then(f => {if (here !== place) return; for (const m of real) stops.push(f.on(DC(m.c) + '/chat', v => {if (here !== place) return; const a = tidy(v).filter(x => x.s !== m.s); m.yap.hidden = a.length <= load('talk.' + m.c, 0); if (a.length) m.yap.textContent = words(a.at(-1))}), f.on(DC(m.c) + '/players', v => update(m, v)))}).catch(() => {if (here === place) real.forEach(m => m.say.textContent = 'No connection')})}

/* ---------- starting and joining ---------- */
function fresh(k) {const G = GAMES[k], u = G.setup; let o = u?.opts(load('o.' + k)), foe = LEVELS[load('foe')] !== undefined ? +load('foe') : 0; const start = () => {if (u) store('o.' + k, o); store('foe', foe); table({k, o: G.seed ? G.seed() : u?.seed ? u.seed(o) : o, c: foe ? botCode() : newCode(), b: foe, s: 0, made: false})};
  const group = (name, label, list, was, pick) => el('fieldset', {className: name}, el('legend', {textContent: label}), ...list.map(([v, t]) => el('label', {className: 'pick'}, el('input', {type: 'radio', name, checked: v === was, onchange: () => pick(v)}), el('span', {textContent: t}))));
  askName(G.name, G.how, 'Start', start, el('div', {}, u && group('o', u.name, u.picks, o, v => {o = v}), group('foe', 'Against', [[0, 'A friend'], [1, 'Easy bot'], [2, 'Medium bot'], [3, 'Hard bot']], foe, v => {foe = v})), btn('Back', () => go('')))}
async function arrive(c) {const here = place; if (c[0] === '0') {const b = botMatch(c); return b ? table({k: b.k, o: b.o, c, b: b.b, s: 0, made: true, players: b.players, chat: b.chat}) : panel('No match here', 'Bot matches only live on the phone they were started on.', row(btn('Dueling Crackers', () => go(''), true)))} panel('Finding the match...'); let f, meta, guest, players; const again = () => {leave(); arrive(c)};
  try {f = await connect(); [meta, guest, players] = await Promise.all([f.get(DC(c) + '/meta'), f.get(DG(c)), f.get(DC(c) + '/players')])} catch (e) {if (here === place) lost(again); return} if (here !== place) return;
  if (!meta || meta.g !== 'duel' || !GAMES[meta.k]) return panel('No match here', 'The link may be missing a letter. You can start your own.', row(btn('Dueling Crackers', () => go(''), true)));
  const k = meta.k, {names} = gather(players), host = names[0] || clean(meta.n) || 'Your friend', mine = players?.[f.uid]?.s, sit = s => table({k, o: meta.o, c, s, made: true, f, players});
  if (mine === 0 || mine === 1) return sit(mine); if (meta.uid === f.uid) return sit(0);
  const take = async s => {const me = {s, n: myName, j: Date.now()}; await f.set(`${DC(c)}/players/${f.uid}`, me); players = {...players, [f.uid]: me}; if (here === place) sit(s)};
  if (guest?.uid === f.uid) return take(1).catch(() => {if (here === place) lost(again)});
  /* a new phone, a cleared browser or a second device: ask which player they are */
  const who = () => {const other = names[1] || clean(guest?.n) || 'Player 2', as = (s, n) => btn('I\'m ' + n, async e => {e.target.disabled = true; myName = n; store('name', n); try {await take(s)} catch (x) {if (here === place) lost(again)}}); panel(guest ? `${host} vs ${other}` : `Are you ${host}?`, guest ? 'This match has its two players. If you\'re one of them on a new phone or browser, pick your name to carry on.' : 'Carry on with your match on this phone or browser.', row(as(0, host), guest && as(1, other)), row(btn(guest ? 'Neither, start my own' : 'No, go back', () => guest ? go('') : again())))};
  if (guest) return who();
  askName(`${host} challenged you`, `${GAMES[k].name}. ${GAMES[k].how}`, 'Play', async () => {try {await f.set(DG(c), {uid: f.uid, n: myName, at: Date.now()})} catch (e) {guest = await f.get(DG(c)); if (!guest) throw e; if (guest.uid !== f.uid) return who()} await take(1)}, meta.o && GAMES[k].setup ? el('p', {textContent: GAMES[k].setup.say(meta.o)}) : null, btn(`I'm ${host}`, who))}

/* ---------- the table ---------- */
async function table(m) {const here = place, G = GAMES[m.k]; M = m; Object.assign(m, {own: {}, shown: null, busy: false, bad: false, sent: ''}); const alive = () => here === place;
  const tag = s => {const n = el('div', {className: 'who'}, el('span', {className: 'one', innerHTML: G.icon(s)}), el('b'), el('i', {hidden: true})); return n}, tags = [tag(m.s), tag(1 - m.s)], score = el('div', {id: 'score'}), box = el('div', {id: 'board'}), say = el('p', {id: 'say', role: 'status'}), acts = el('div', {id: 'acts'});
  show(el('div', {id: 'vs', className: m.b ? 'bot' : ''}, tags[0], score, tags[1]), box, say, acts); m.players ??= {}; let make = G.mount;
  if (G.load) {say.textContent = 'Setting the table...'; $('main').classList.add('over'); try {make = await G.load()} catch (e) {if (alive()) lost(() => {leave(); m.made ? arrive(m.c) : fresh(m.k)}); return} if (!alive()) return}
  /* a turn with several throws keeps them on this phone until it's finished, so a refresh isn't a second try */
  const dk = 'half.' + m.c, slot = () => (m.view ? m.now.r + 1 + '_0' : m.now.r + '_' + m.now.i), half = {get: () => {const d = load(dk); return d?.at === slot() ? d.d : ''}, set: d => store(dk, {at: slot(), d})};
  const B = make(box, {commit, thud, fx: {thud, tune, note}, draft: half}); m.B = B;
  const merged = () => {const o = gather(m.players); for (const k in m.own) o.turns[m.s][k] ??= m.own[k]; o.names[m.s] ||= myName; return o}, link = () => location.origin + query('m=' + m.c);
  B.onaim = () => {if (!m.busy) paint()};

  function paint() {const {names, on} = merged(), g = m.now, them = names[1 - m.s], T = them || 'your friend', my = m.view ? true : !g.over && g.who === m.s, mark = g.r + '_' + g.i, wins = g.wins;
    [[m.s, 0], [1 - m.s, 1]].forEach(([s, i]) => {tags[i].querySelector('b').textContent = i ? them || 'Friend' : names[s] || 'You'; if (G.tag) tags[i].querySelector('.one').innerHTML = G.tag(g.st, s); tags[i].classList.toggle('up', m.view ? !i : !g.over && g.who === s); const d = tags[i].querySelector('i'); d.hidden = !i || !on[s]; d.textContent = 'here now'}); score.textContent = `${wins[m.s]} - ${wins[1 - m.s]}`;
    document.title = (my && !m.busy ? 'Your turn | ' : '') + 'Dueling Crackers'; const b = []; let s = '';
    const send = (label, words) => {const again = m.sent === mark, B = btn(again ? 'Send it again' : label, () => share(B, words, mark), !again && !on[1 - m.s]); return B};
    if (m.bad) {s = 'That turn didn\'t save. Check your connection.'; b.push(btn('Try again', save, true))}
    else if (m.busy) s = '';
    else if (m.b && g.over && g.next !== m.s) {s = g.over.win < 0 ? 'A draw. Nobody gets the crumbs.' : `You beat the ${T}!`; b.push(btn('Rematch', () => think(true), true))}
    else if (m.b && !my && !g.over) s = 'The bot is thinking...';
    else if (my && B.buttons) {s = B.say(); b.push(...B.buttons().map(([t, f, main, off]) => Object.assign(btn(t, f, main), {disabled: !!off})))}
    else if (my && !G.go) s = B.say();
    else if (my) {const a = B.aim; s = a >= 0 ? '' : m.view || !g.i ? 'You go first. ' + G.pick + '.' : `Your turn. ${G.pick}.`; b.push(Object.assign(btn(G.go, () => B.go(), true), {disabled: a < 0}))}
    else if (g.over) {const w = g.over.win; s = w < 0 ? 'A draw. Nobody gets the crumbs.' : w === m.s ? `You beat ${T}!` : `${m.b ? 'The ' : ''}${T} got you.`;
      if (g.next === m.s) b.push(btn(m.b ? 'Rematch' : 'Rematch, you go first', () => {m.view = true; B.set(G.rules.start(m.o, m.now.r + 1)); B.turn(true, m.s); paint()}, true)); else {s += on[1 - m.s] ? ' They start the rematch.' : ' Let them know.'; b.push(send(`Send it to ${T}`, w === m.s ? `I got you in ${G.name}. Rematch?` : `That's a draw in ${G.name}. Rematch?`))}}
    else if (!them) {s = m.sent === mark ? 'Sent. The match waits right here.' : 'Now send it to a friend, on any phone.'; b.push(send('Send the challenge', `${names[m.s]} challenged you to ${G.name}. Your move.`))}
    else {s = on[1 - m.s] ? `${them} is here. Waiting for their move.` : m.sent === mark ? `Sent. Waiting for ${them}.` : `${them} won't know until you send it.`; b.push(send(`Send it to ${them}`, G.tell ? G.tell(g.st, them) : `I ${G.did} in ${G.name}. Your turn, ${them}.`))}
    say.textContent = s; say.hidden = !s; const keep = document.activeElement?.closest?.('#acts') && acts.contains(document.activeElement); if (!my && m.sent === mark) b.push(btn('All matches', () => go(''))); acts.replaceChildren(...b.filter(Boolean)); if (keep) acts.firstChild?.focus({preventScroll: true})}

  function share(b, words, mark) {const u = link(), done = () => {if (!alive()) return; m.sent = mark; paint()}; if (navigator.share && matchMedia('(pointer:coarse)').matches) return void navigator.share({title: 'Dueling Crackers', text: words, url: u}).then(done).catch(() => {});
    (navigator.clipboard?.writeText(words + ' ' + u) || Promise.reject()).then(() => {done(); say.hidden = false; say.textContent = 'Copied. Paste it to them.'}).catch(() => {const i = el('input', {readOnly: true, value: words + ' ' + u, ariaLabel: 'Message to send'}); acts.prepend(i); i.focus(); i.select(); say.hidden = false; say.textContent = 'Copy this and send it.'})}

  /* catch the board up with the turns. The other player's latest move is played out so you see it. */
  async function sync(quiet) {const o = merged(), g = replay(G.rules, o.turns, m.o), id = g.r + '_' + g.i, old = m.shown; if (o.names[1 - m.s] && m.made) remember({c: m.c, k: m.k, o: m.o, b: m.b, s: m.s, n: o.names[1 - m.s]}); m.now = g;
    if (id === old) return m.busy || paint(); if (old && m.view && g.r === m.viewR) return; m.shown = id; m.view = false; const mine = g.i > 0 && (g.over ? g.who !== m.s : g.who !== m.s), t = m.turn = (m.turn || 0) + 1;
    const settled = () => {if (!alive() || t !== m.turn) return; m.busy = false; if (g.over) {B.win(g.over.cells, g.over.win === m.s); if (!quiet || !old) g.over.win === m.s ? tune(523, 659, 784, 1047) : g.over.win < 0 ? tune(440, 440) : tune(392, 330, 262)} B.turn(!g.over && g.who === m.s, m.s); paint(); if (m.b) {if (old) heckle(g); if (!g.over && g.who !== m.s) think()}};
    B.called?.(o.names[1 - m.s] || 'Friend'); B.turn(false, m.s); acts.replaceChildren(); if (!g.i || !old && mine) {B.set(g.st); return settled()}
    m.busy = true; if (!old) {B.set(g.before, 1 - m.s); paint(); await new Promise(r => setTimeout(r, 650)); if (!alive() || t !== m.turn) return} else paint(); if (!mine && old) tune(660); await B.fall(g.st, {by: g.i ? 1 - g.who : m.s, before: g.before, d: g.d, name: o.names[1 - m.s] || 'Friend'}); if (alive() && t === m.turn && G.load) B.set(g.st); settled()}

  function commit(d) {const r = m.view ? m.now.r + 1 : m.now.r, i = m.view ? 0 : m.now.i; m.own[r + '_' + i] = d; m.view = false; if (m.b) saveBot(); sync(); save()}
  /* the bot's go. again is a rematch it lost the right to refuse */
  let thinking = false;
  async function think(again) {if (thinking) return; thinking = true; try {const {turn} = await import('./bots.js?v=5'); await new Promise(r => setTimeout(r, again ? 250 : 700)); if (!alive()) return; const g = m.now, r = again ? g.r + 1 : g.r, i = again ? 0 : g.i, st = again ? G.rules.start(m.o, r) : g.st; const t = turn(m.k, m.b, st, 1 - m.s); m.players = {...m.players, bot: {...m.players.bot, t: {...m.players.bot.t, [r + '_' + i]: t}}}; keepBot(); thinking = false; sync()} finally {thinking = false}}
  const keepBot = () => store('bot.' + m.c, {k: m.k, o: m.o, b: m.b, players: m.players, chat: m.chat});
  function saveBot() {const p = m.players, me = p.me || {s: 0, n: myName, j: 1}; m.players = {me: {...me, t: {...me.t, ...m.own}}, bot: p.bot || {s: 1, n: LEVELS[m.b], j: 1, t: {}}}; keepBot(); if (!m.made) {m.made = true; remember({c: m.c, k: m.k, o: m.o, b: m.b, s: m.s, n: LEVELS[m.b]}); history.replaceState(null, '', query('m=' + m.c))}}
  async function save() {if (m.b) return; m.bad = false; try {const f = m.f ??= await connect(), at = `${DC(m.c)}/players/${f.uid}`;
      if (!m.made) {const was = await f.get(DC(m.c) + '/meta'); if (!was) await f.set(DC(m.c) + '/meta', {g: 'duel', k: m.k, ...(m.o ? {o: m.o} : {}), uid: f.uid, n: myName, at: Date.now()}); await f.set(at, {s: 0, n: myName, j: Date.now(), t: {...m.own}}); m.made = true; remember({c: m.c, k: m.k, o: m.o, s: m.s, n: ''}); if (alive()) {history.replaceState(null, '', query('m=' + m.c)); listen()}}
      else for (const k in m.own) if (m.players?.[f.uid]?.t?.[k] === undefined) await f.set(`${at}/t/${k}`, m.own[k])}
    catch (e) {m.bad = true} if (alive() && !m.busy) paint()}
  /* trash talk: opens once the match is saved */
  function chat() {const f = m.f, at = `${DC(m.c)}/chat`, k = 'talk.' + m.c, t = talk({seat: m.s, game: m.k, vs: $('vs'), button: $('tk'), fx: {note}, names: () => merged().names[1 - m.s] || 'Your friend', here: () => merged().on[1 - m.s], seen: load(k, 0), saw: n => store(k, n),
      send: v => f.set(`${at}/${Date.now().toString(36)}${newCode()}`, {...v, uid: f.uid, s: m.s, t: NOW})});
    stops.push(t.stop, f.on(at, v => {if (alive()) t.take(v)}))}
  /* bots talk too. Their chat stays on this phone with the rest of the match. The lines are in bot-talk.js */
  let T = null, quiet = 0, nag, answer;
  const bark = (when, ms) => {clearTimeout(answer); answer = setTimeout(() => {if (alive() && T) put({...line(m.b, when, tidy(m.chat), 1 - m.s), s: 1 - m.s})}, ms)};
  function put(v) {m.chat = {...m.chat, [Date.now().toString(36) + newCode()]: {...v, t: Date.now()}}; if (m.made) keepBot(); T.take(m.chat)}
  function botChat() {const k = 'talk.' + m.c; T = talk({seat: m.s, game: m.k, vs: $('vs'), button: $('tk'), fx: {note}, names: () => LEVELS[m.b], here: () => true, where: 'It\'s a bot. You can\'t hurt its feelings, but it\'ll try to hurt yours.', seen: load(k, 0), saw: n => store(k, n),
      send: async v => {put({...v, s: m.s}); bark('back', 1500)}}); stops.push(T.stop, () => {clearTimeout(nag); clearTimeout(answer)}); T.take(m.chat); if (!m.made) bark('hi', 900)}
  /* it always has something to say at the end, and about one time in three before that */
  function heckle(g) {clearTimeout(nag); if (g.over) return bark(g.over.win === m.s ? 'lose' : g.over.win < 0 ? 'ha' : 'win', 1100); if (g.who !== m.s) return;
    if (g.i && --quiet < 0 && Math.random() < .4) {quiet = 1; bark('ha', 350)} if (m.k !== 'hoops' && m.k !== 'derby') nag = setTimeout(() => {if (alive() && !document.hidden) bark('slow', 0)}, 40000)}
  function listen() {chat(); const f = m.f, me = `${DC(m.c)}/players/${f.uid}/on`; let up = false; m.here = v => {if (up) f.set(me, v).catch(() => {})};
    stops.push(f.on(DC(m.c) + '/players', v => {if (alive() && v) {m.players = v; sync()}}), f.up(u => {up = u; if (u && alive()) {f.gone(me, false); m.here(!document.hidden)}}))}
  if (m.b && !m.players.bot) m.players = {bot: {s: 1, n: LEVELS[m.b], j: 1, t: {}}}; m.now = replay(G.rules, merged().turns, m.o); if (m.made) {remember({c: m.c, k: m.k, o: m.o, b: m.b, s: m.s, n: merged().names[1 - m.s]}); if (!m.b) listen()} if (m.b) botChat(); sync(true)}
document.addEventListener('visibilitychange', () => M?.here?.(!document.hidden)); addEventListener('pagehide', () => M?.here?.(false));
$('all').onclick = e => {if (!M && !location.search.match(/m=|new=/)) return; e.preventDefault(); go('')};
route();
