// Can You Even Shoot?, phone version: menus, ranks, taps, sound and the bits that fly. The rules are in rules.js and the drawing is in art.js.
import {RANKS, W, H, GAMES} from './rules.js?v=1';
import * as art from './art.js?v=1';
const $ = id => document.getElementById(id), ALL = new URLSearchParams(location.search).has('all'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, props = {}, ...kids) => {const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n};
const save = Object.assign({rank: 0, best: {}, seen: {}, mute: false, done: false}, (() => {try {return JSON.parse(localStorage.getItem('cyes.phone'))} catch (e) {}})());
const keep = () => {try {localStorage.setItem('cyes.phone', JSON.stringify(save))} catch (e) {}};
const top = () => ALL ? RANKS.length - 1 : save.rank, num = n => n.toLocaleString('en-US'), pick = a => a[Math.random() * a.length | 0];
const oops = []; addEventListener('error', e => e.message && oops.push(e.message));

/* ---------- sound: made here, no files ---------- */
let ac, out, noise;
function wake() {if (save.mute) return; try {if (!ac) {ac = new (window.AudioContext || webkitAudioContext); out = ac.createGain(); out.gain.value = .34; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1} if (ac.state !== 'running') ac.resume()} catch (e) {}}
function beep(f0, f1, len, type = 'sine', vol = .5, wait = 0) {if (!ac || save.mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02)}
function hiss(len, freq, vol = .4, q = 1, wait = 0, type = 'bandpass') {if (!ac || save.mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .8); s.stop(t + len + .02)}
const crunch = () => {beep(210, 60, .1, 'sine', .9); hiss(.05, 2600, 1.6, .6); for (let i = 0; i < 6; i++) hiss(.03, 1800 + Math.random() * 3600, .9 - i * .12, 1.4, .02 + i * .022 + Math.random() * .012)};
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];

/* ---------- the screen ---------- */
const cv = $('c'), g = cv.getContext('2d'); let scale = 1, ox = 0, oy = 0;
function fit() {const b = $('stage').getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d); const k = Math.min(b.width / W, b.height / H); scale = k * d; ox = (b.width - W * k) / 2 * d; oy = Math.min((b.height - H * k) * d, (b.height - H * k) / 2 * d + 14 * d); art.setScale(Math.max(1, scale)); $('pause').style.top = `calc(env(safe-area-inset-top) + ${(oy + 12 * scale) / d}px)`; $('pause').style.right = ox / d + 14 * k + 'px'}
new ResizeObserver(fit).observe($('stage'));

/* ---------- bits, rings and words ---------- */
let fx = [], shake = 0, stop = 0;
const add = f => fx.push(Object.assign({t: 0}, f));
function crumble(x, y, a, size) {art.bits.forEach((b, i) => {const c = Math.cos(a), s = Math.sin(a), px = (b.x * c - b.y * s) * size, py = (b.x * s + b.y * c) * size; add({k: 'bit', i, size, x: x + px, y: y + py, vx: px * 7 + Math.random() * 60 - 30, vy: py * 6 - 150 - Math.random() * 90, a, va: Math.random() * 16 - 8, life: key === 'numbers' ? .42 : .7})}); for (let i = 0; i < 14; i++) {const d = Math.random() * 6.28, v = 90 + Math.random() * 260; add({k: 'crumb', x, y, vx: Math.cos(d) * v, vy: Math.sin(d) * v - 110, r: 2 + Math.random() * 3.4, c: pick(['#ffe9b8', '#e9b765', '#c98a3a']), life: .5 + Math.random() * .25})}}
const word = (text, x, y, c, size = 24) => add({k: 'word', text, x: Math.max(66, Math.min(W - 66, x)), y: Math.max(size < 20 ? 134 : 162, y), c, size, life: key === 'numbers' ? .5 : .75}), ring = (x, y, c, r = 54) => add({k: 'ring', x, y, c, r, life: .28});
function splash(x) {for (let i = 0; i < 12; i++) add({k: 'crumb', x: x + Math.random() * 30 - 15, y: 516, vx: Math.random() * 200 - 100, vy: -120 - Math.random() * 190, r: 3 + Math.random() * 4, c: pick(['#ff8a4d', '#e8512a', '#ffb27a']), life: .6})}
function effects(dt) {if (dt) fx = fx.filter(f => (f.t += dt) < f.life); for (const f of fx) if (f.vx !== undefined) {f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.va) f.a += f.va * dt}}
function debris() {for (const f of fx) {const k = f.t / f.life; if (f.k === 'bit') art.bit(g, f.i, f.size, f.x, f.y, f.a, k > .6 ? (1 - k) / .4 : 1); else if (f.k === 'crumb') {g.fillStyle = f.c; const r = f.r * (1 - k * k); g.fillRect(f.x - r, f.y - r, r * 2, r * 2)} else if (f.k === 'ring') {g.globalAlpha = 1 - k; g.strokeStyle = f.c; g.lineWidth = 9 * (1 - k) + 1; g.beginPath(); g.arc(f.x, f.y, 20 + (f.r - 20) * Math.sqrt(k), 0, 7); g.stroke(); g.globalAlpha = 1}}}
function words() {for (const f of fx) if (f.k === 'word') {const k = f.t / f.life; g.globalAlpha = Math.min(1, (1 - k) * 3); label(f.text, f.x, f.y - 26 * Math.sqrt(k), f.size, f.c); g.globalAlpha = 1}}
function label(t, x, y, size, c, align = 'center') {g.font = `400 ${size}px Chango,"Arial Black",sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .26; g.strokeStyle = art.INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y)}

/* ---------- a game ---------- */
let game = null, key = '', state = 'menu', count = 0, last = 0, test = null, bumpT = 0;
const TAUNT = ['Glug', 'Soggy', 'Too slow', 'He had a family', 'Splash', 'Nice nap?', 'Soup wins', 'Oh well'];
function heard(e) {const size = game.S.size;
  if (e.e === 'hit') {crumble(e.x, e.y, e.a ?? e.it.a, size); ring(e.x, e.y, e.big ? '#ffd23f' : '#fff', e.big ? 84 : 60); crunch(); const n = SCALE[Math.min(SCALE.length - 1, key === 'numbers' ? game.next - 2 : game.streak - 1)] || 523; beep(n, n, e.big ? .26 : .14, 'triangle', e.big ? .5 : .28, .02); word('+' + e.points, e.x, key === 'numbers' ? e.y : e.y - 46, e.big ? '#ffd23f' : '#fff', key === 'numbers' ? 18 : 24); if (e.word && key !== 'numbers') word(e.word, e.x, e.y - 72, '#ffd23f', 17); shake = e.big ? 7 : 4; stop = calm ? 0 : .03; navigator.vibrate?.(e.big ? 22 : 12)}
  else if (e.e === 'wrong') {ring(e.x, e.y, '#ff3b4e', 80); beep(150, 90, .28, 'sawtooth', .35); hiss(.12, 400, .5); word(String(e.points), e.x, e.y - 46, '#ff6b74'); word(e.it.butter ? 'Not the butter!' : `That's ${e.it.n}`, e.x, e.y - 74, '#ff6b74', 17); if (e.it.butter) for (let i = 0; i < 14; i++) add({k: 'crumb', x: e.x, y: e.y, vx: Math.random() * 300 - 150, vy: -Math.random() * 260, r: 4 + Math.random() * 4, c: pick(['#ffe14d', '#ffd23f', '#fff2a8']), life: .6}); shake = 10; navigator.vibrate?.([30, 40, 30])}
  else if (e.e === 'miss') {ring(e.x, e.y, '#ffffffaa', 34); hiss(.07, 900, .5); if (key === 'toaster') word('Air', e.x, e.y - 40, '#fff', 17)}
  else if (e.e === 'locked') ring(e.x, e.y, '#00000055', 26);
  else if (e.e === 'drop') {splash(e.x); hiss(.3, 420, .8, .6, 0, 'lowpass'); beep(260, 70, .2, 'sine', .5); word(pick(TAUNT), e.x, 478, '#ff9a6b', 17)}
  else if (e.e === 'plop') {splash(e.x); hiss(.2, 420, .35, .6, 0, 'lowpass')}
  else if (e.e === 'throw') {beep(180, 620, .13, 'square', .13); hiss(.08, 1400, .25)}
  else if (e.e === 'deal') hiss(.25, 700, .4, .5);
  else if (e.e === 'clear') {[784, 988, 1175].forEach((f, i) => beep(f, f, .22, 'triangle', .4, .08 + i * .07)); word('Tray clear!', 180, 300, '#ffd23f', 34); word('+' + e.points, 180, 342, '#fff', 26)}
  else if (e.e === 'time') {beep(300, 110, .5, 'sawtooth', .28); word('Too slow!', 180, 320, '#ff6b74', 38)}
  else if (e.e === 'bump') {bumpT = .4; hiss(.3, 300, .9, .6, 0, 'lowpass'); word('Bump!', 180, 330, '#fff', 34)}
  else if (e.e === 'over') {state = 'ending'; count = .9}}
function start(k, level, seed = Math.random() * 2 ** 32 >>> 0) {key = k; game = new GAMES[k].make(seed, level); game.on = heard; fx = []; shake = stop = bumpT = 0; state = 'count'; count = 1.6; last = 0; document.body.dataset.room = k; card(); $('pause').hidden = false; wake()}
function tick(dt) {if (state === 'count') {const n = Math.ceil(count / .8); count -= dt; if (count <= 0) state = 'play'; else if (Math.ceil(count / .8) !== n) beep(440, 440, .09, 'square', .15)} else if (state === 'play') {if (stop > 0) stop -= dt; else game.tick(dt)} else if (state === 'ending' && (count -= dt) <= 0) finish()}
function step(now) {const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (state !== 'paused' && state !== 'menu') tick(dt); return dt}
function draw(dt) {const room = key || 'numbers'; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = art.ROOM[room]; g.fillRect(0, 0, cv.width, cv.height); if (!game) return;
  effects(state === 'paused' ? 0 : dt); shake = Math.max(0, shake - dt * 40); const j = calm ? 0 : shake; g.setTransform(scale, 0, 0, scale, ox + (Math.random() - .5) * j * scale, oy + (Math.random() - .5) * j * scale); const t = game.t;
  if (key === 'numbers') {art.counter(g); debris(); bumpT = Math.max(0, bumpT - dt); const slide = game.wait > 0 ? (game.wait / game.S.deal) ** 2 : 0; g.save(); g.beginPath(); g.roundRect(22, 130, 316, 442, 18); g.clip(); g.translate(Math.sin(bumpT * 60) * bumpT * 24, slide * 460); if (state !== 'count') for (const i of game.items) if (!i.gone) art.numbered(g, i, game.S.size, game.lock > 0); g.restore()}
  else {art.stove(g, game.spots); g.save(); for (const i of game.items) if (i.state === 'air') {const p = game.where(i); if (i.butter) art.butter(g, p); else art.flying(g, p, game.S.size, i.i + (i.v | 0), p.top)} g.restore(); game.spots.forEach((x, n) => {const soon = game.items.some(i => i.state === 'wait' && i.i === n && i.at - t < game.S.tell && i.at > t); art.toaster(g, x, soon ? Math.sin(t * 90) * 3 : 0)}); art.soup(g, t)}
  if (key !== 'numbers') debris(); words(); g.setTransform(scale, 0, 0, scale, ox, oy); hud();
  if (state === 'count') label(count > .8 ? 'Ready' : 'Go', 180, 330, 62, '#ffd23f')}
function hud() {g.fillStyle = art.INK; g.beginPath(); g.roundRect(12, 98, 336, 14, 7); g.fill(); const left = key === 'numbers' ? game.clock / game.window : 1 - game.t / game.length, k = Math.max(0, Math.min(1, left)); g.fillStyle = k < .25 ? '#ff3b4e' : '#fffaf0'; if (k > .02) {g.beginPath(); g.roundRect(15, 101, 330 * k, 8, 4); g.fill()}
  label(num(game.score), 14, 30, 30, '#fffaf0', 'left'); g.font = '600 15px Outfit,system-ui,sans-serif'; g.textAlign = 'left'; g.fillStyle = key === 'numbers' ? art.INK : '#fff6e0'; g.fillText(game.passed ? `${game.hits} hits, passed` : `${game.hits} of ${game.need} hits to pass`, 14, 66); g.fillText(key === 'numbers' ? `Tray ${game.round + 1} of ${game.S.rounds}` : RANKS[game.level], 14, 85);
  if (key === 'numbers') {g.fillStyle = '#d7263d'; g.beginPath(); g.roundRect(196, 10, 92, 78, 18); g.fill(); g.fillStyle = '#ffe9bd'; g.font = '600 13px Outfit,system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('Next', 242, 24); g.font = '400 44px Chango,"Arial Black",sans-serif'; g.fillStyle = '#fff'; g.fillText(state === 'count' ? '1' : Math.min(game.next, game.n), 242, 59)}}
function frame(now) {draw(step(now)); requestAnimationFrame(frame)}
cv.addEventListener('pointerdown', e => {e.preventDefault(); wake(); if (state !== 'play') return; step(performance.now()); const b = cv.getBoundingClientRect(), d = cv.width / b.width; if (state === 'play') game.tap(((e.clientX - b.left) * d - ox) / scale, ((e.clientY - b.top) * d - oy) / scale)});
for (const t of ['touchstart', 'gesturestart', 'contextmenu']) cv.addEventListener(t, e => e.preventDefault(), {passive: false});
let was; function pause() {if (!['count', 'play', 'ending'].includes(state)) return; was = state; state = 'paused'; card(el('h2', {textContent: 'Paused'}), row(btn('Keep going', () => {card(); state = was === 'play' ? 'play' : was; last = 0}, 1)), row(btn('Quit', () => {test = null; menu()}), soundBtn()))}
$('pause').onclick = pause; addEventListener('visibilitychange', () => {if (document.hidden) pause()});

/* ---------- cards ---------- */
function card(...kids) {const c = $('card'); c.replaceChildren(...kids.filter(Boolean)); c.hidden = !kids.length; c.scrollTop = 0}
const btn = (textContent, onclick, main) => el('button', {type: 'button', className: 'b' + (main ? ' y' : ''), textContent, onclick}), row = (...b) => el('div', {className: 'row'}, ...b), p = (textContent, className = '') => el('p', {textContent, className});
function soundBtn() {const b = btn(save.mute ? 'Sound is off' : 'Sound is on', () => {save.mute = !save.mute; keep(); wake(); b.textContent = save.mute ? 'Sound is off' : 'Sound is on'}); return b}
const bug = () => 'https://saltine.wtf/report/?' + new URLSearchParams({g: 'shoot', v: document.lastModified, x: ['phone version', key && `${key} at rank ${(game?.level ?? 0) + 1}`, `${innerWidth}x${innerHeight}`, ...oops.slice(-3).map(t => 'error: ' + t.slice(0, 80))].filter(Boolean).join(', ')});
function menu() {state = 'menu'; game = null; key = ''; document.body.dataset.room = 'menu'; $('pause').hidden = true; const r = top();
  card(el('h1', {textContent: 'Can You Even Shoot?'}), el('div', {className: 'rank'}, el('span', {textContent: 'Your rank'}), el('b', {textContent: save.done ? 'Sharpshooter, certified' : RANKS[r]}), el('div', {className: 'pips', ariaHidden: 'true'}, ...RANKS.map((_, i) => el('i', {className: i <= r ? 'on' : ''})))),
    row(btn(r + 1 < RANKS.length ? `Test for ${RANKS[r + 1]}` : 'Take the final test', () => begin(r), 1)), el('h2', {textContent: 'Quick play'}),
    el('div', {className: 'games'}, ...Object.entries(GAMES).map(([k, G]) => el('button', {type: 'button', className: 'game', onclick: () => intro(k, r)}, el('b', {textContent: G.name}), el('span', {textContent: G.blurb}), el('small', {textContent: save.best[k] ? 'Best ' + num(Math.max(...save.best[k].map(x => x || 0))) : 'Not played yet'})))),
    p('Four more are in the oven.', 'fine'), row(el('a', {className: 'b', href: '/', textContent: 'Saltine'}), soundBtn()), el('p', {className: 'fine'}, el('a', {href: bug(), target: '_blank', rel: 'noopener', textContent: 'Report a bug'})))}
const twist = (G, level) => {for (let i = level; i > 0; i--) if (G.twist[i]) return i === level ? G.twist[i] : null; return null};
function intro(k, level) {const G = GAMES[k], d = new G.make(1, level); document.body.dataset.room = k; const lv = el('b', {textContent: RANKS[level]});
  card(el('h2', {textContent: G.name}), el('ul', {}, ...G.how.map(t => el('li', {textContent: t}))), twist(G, level) && p(twist(G, level), 'new'), p(`Hit ${d.need} of ${d.total} ${G.unit} to pass.`),
    test ? p(strikes(), 'fine') : el('div', {className: 'pickrank'}, el('button', {type: 'button', className: 'b', textContent: '‹', ariaLabel: 'Easier rank', disabled: !level, onclick: () => intro(k, level - 1)}), lv, el('button', {type: 'button', className: 'b', textContent: '›', ariaLabel: 'Harder rank', disabled: level >= top(), onclick: () => intro(k, level + 1)})),
    !test && save.best[k]?.[level] ? p('Your best here: ' + num(save.best[k][level]), 'fine') : null, row(btn('Back', () => {test = null; menu()}), btn('Go', () => {start(k, level)}, 1)))}

/* ---------- the rank test: every game at your rank, three strikes ---------- */
const strikes = () => `Game ${test.i + 1} of ${test.list.length}. ` + (test.left === 3 ? 'Three strikes and you start the test over.' : `${test.left} strike${test.left === 1 ? '' : 's'} left.`);
function begin(level) {test = {level, i: 0, left: 3, score: 0, list: Object.keys(GAMES).sort(() => Math.random() - .5)}; intro(test.list[0], level)}
const YES = ['Okay, you can shoot', 'Not bad at all', 'Who taught you that?', 'Lucky. Do it again'], NO = ['So that\'s a no', 'The counter is fine, thanks', 'Close. Ish', 'Were your eyes open?'];
function finish() {const ok = game.passed, G = GAMES[key], L = game.level, b = save.best[key] ||= [], record = game.score > (b[L] || 0); if (record) b[L] = game.score; const acc = game.taps ? Math.round(100 * game.hits / game.taps) : 0; state = 'done'; $('pause').hidden = true; let next = null, note = null, title = pick(ok ? YES : NO);
  if (ok) [523, 659, 784, 1047].forEach((f, i) => beep(f, f, .22, 'triangle', .4, i * .08)); else [330, 262, 196].forEach((f, i) => beep(f, f * .94, .3, 'triangle', .4, i * .16));
  if (test) {if (ok) {test.score += game.score; if (++test.i >= test.list.length) {const last = test.level >= RANKS.length - 1; if (!ALL) {if (last) save.done = true; else save.rank = Math.max(save.rank, test.level + 1)} title = last ? 'Certified' : RANKS[test.level + 1]; note = last ? 'You passed the last test. Nobody can say shit now.' : 'You passed. That\'s your new rank.'; next = btn('Nice', () => {test = null; menu()}, 1); [784, 988, 1175, 1568].forEach((f, i) => beep(f, f, .35, 'triangle', .4, .4 + i * .1))} else {note = `Next up: ${GAMES[test.list[test.i]].name}.`; next = btn('Next game', () => intro(test.list[test.i], test.level), 1)}}
    else if (--test.left > 0) {note = strikes(); next = btn('Try again', () => start(key, L), 1)} else {note = 'Strike three. The test starts over.'; next = btn('Start over', () => begin(test.level), 1)}} else next = btn('Again', () => start(key, L), 1);
  keep(); card(el('h2', {textContent: title}), el('div', {className: 'big', textContent: num(game.score)}), record && b[L] ? p('New best at this rank', 'new') : p('Your best here: ' + num(b[L] || 0), 'fine'), p(`${game.hits} of ${game.total} hit, ${acc}% of taps on target. ${ok ? 'Passed.' : `You needed ${game.need}.`}`), note && p(note), row(btn(test ? 'Quit' : 'Menu', () => {test = null; menu()}), next))}

fit(); menu(); requestAnimationFrame(frame); document.fonts?.load('400 30px Chango').then(() => {art.setScale(Math.max(1, scale))}).catch(() => {});
window.__cyes = () => ({game, state, key, scale, ox, oy, save, test});
