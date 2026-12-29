/* ANTS!: hands, sound and screens. Rules are in rules.js, drawing is in look.js, difficulty is in levels.js. */
import {Look, PLACES, spot} from './look.js?v=1';
const {Game, SPEC, level} = window.ANTS, $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const save = Object.assign({top: 1, stars: {}, mute: false, runs: 0}, (() => {try {return JSON.parse(localStorage.getItem('ants.v1')) || {}} catch (e) {return {}}})()), keep = () => {try {localStorage.setItem('ants.v1', JSON.stringify(save))} catch (e) {}};
let look; try {look = new Look($('c'))} catch (e) {$('card').innerHTML = '<h2>This browser can\'t draw it</h2><p>Ants! needs 3D graphics (WebGL), and they\'re off or missing here. Try another browser.</p>'; throw e}
let G, mode = 'menu', at = save.top, keys = 0, slow = 1;

/* ---------- sound, all made here ---------- */
let ac = null, out, noise;
function wake() {if (save.mute) return; try {if (!ac) {ac = new (window.AudioContext || webkitAudioContext); out = ac.createGain(); out.gain.value = .3; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1} if (ac.state !== 'running') ac.resume()} catch (e) {}}
function beep(f0, f1, len, type = 'sine', vol = .5, wait = 0) {if (!ac || save.mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02)}
function hiss(len, freq, vol = .4, q = 1, type = 'bandpass', wait = 0) {if (!ac || save.mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len)}
const tune = (L, gap = .09, len = .25, vol = .4) => L.forEach((f, i) => beep(f, f, len, 'triangle', vol, i * gap));
const now = () => performance.now(), gapTo = {}; const every = (k, ms) => {const n = now(); if (n - (gapTo[k] || 0) < ms) return false; gapTo[k] = n; return true};

/* ---------- words on the screen ---------- */
function pop(text, color = '#ffd23f') {const p = $('pop'); p.textContent = text; p.style.color = color; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go')}
const set = (n, v) => {if (n.textContent !== v) n.textContent = v}, tip = t => set($('tip'), t);
const el = (tag, props = {}, ...kids) => {const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n};
function card(...kids) {const c = $('card'); c.replaceChildren(...kids.filter(Boolean)); c.hidden = !kids.length; c.scrollTop = 0; c.querySelector('.y')?.focus({preventScroll: true})}
const btn = (text, fn, main) => el('button', {type: 'button', className: 'b' + (main ? ' y' : ''), textContent: text, onclick: fn}), row = (...b) => el('div', {className: 'row'}, ...b);
const stars = n => {const p = el('p', {className: 'stars', innerHTML: '★'.repeat(n) + '<u>' + '★'.repeat(3 - n) + '</u>'}); p.setAttribute('role', 'img'); p.setAttribute('aria-label', n + ' of 3 stars'); return p};
const TIPS = {1: 'Slide to aim. Shots through the gate multiply', 2: 'The gold crate takes longer, but it\'s worth more', 3: 'A beetle is coming. Get a bigger cannon first', 4: 'Orange crates burn away. Open them in time or lose them', 6: 'Ants past the red line clog the gate', 8: 'Dark red crates let out more ants when they open'};

/* ---------- a level ---------- */
function ready(n) {at = n; G = new Game(level(n)); G.on = heard; look.build(G.L); set($('lv'), 'Level ' + n)}
function play(n) {ready(n); mode = 'play'; card(); wake(); document.body.classList.add('play'); $('bP').hidden = false; $('bS').hidden = true; G.move(0); last = now(); bank = 0; tip(TIPS[n] || (n % 5 === 0 ? 'Beetle level' : '')); if ((n - 1) % 5 === 0 && n > 1) pop(look.place.name, '#fffaf0'); setTimeout(() => {if (G.L.n === n && mode === 'play') tip('')}, 6500)}
const SHELL = ['#8a3bd6', '#3b2a7a', '#ffd23f'];
function heard(e, a, b, c) {
  if (e === 'fire') {look.kick = 1; if (every('fire', 95)) beep(330 + Math.random() * 40, 160, .06, 'square', .07)}
  else if (e === 'gate') {look.gateHit = 1; if (every('gate', 110)) beep(520 + G.heat * 420, 640 + G.heat * 420, .07, 'triangle', .13)}
  else if (e === 'hit') {const x = a ? 3.35 : -3.35; if (every('hit' + a, 60)) {beep(200 + 500 * (1 - b.hp / b.max), 150, .06, 'triangle', .22); look.burst(x, .9, SPEC.yard + .1, b.ants ? ['#8a2f1a', '#3d120a'] : b.big ? ['#ffd23f', '#fff6d8'] : ['#d39a5c', '#9a5a22'], 2, 3)}}
  else if (e === 'burst') {if (every('b', c ? 4 : 16)) look.trail(a, b, [look.place.ant, '#ff7a5a'], c ? 2 : 1, 2.4, .09); if (every('bs', 70)) hiss(.05, 2600 + Math.random() * 1500, .1, 2)}
  else if (e === 'pop') {if (every('p', 22)) look.trail(a, b, ['#fbeecb', '#ffffff'], 1, 2.2, .1)}
  else if (e === 'open') {const x = a ? 3.35 : -3.35; look.burst(x, 1.2, SPEC.yard + 1, ['#ffd23f', '#fffaf0', '#d39a5c', '#d7263d'], b.big ? 46 : 22, b.big ? 8 : 6, .17); look.shake = b.big ? .35 : .15; hiss(.25, 900, .6, .7); b.big ? tune([523, 659, 784, 1047, 1319], .07, .3, .4) : tune([659, 988], .08, .2, .35); navigator.vibrate?.(b.big ? 40 : 15);
    pop(b.up ? (b.k === 'cannon' ? 'Bigger cannon!' : b.k === 'jackpot' ? 'Party cannon!' : b.k === 'nest' ? 'Big cannon! Here they come' : 'Much bigger cannon!') : b.gate ? `Gate is x${G.gate} now!` : b.jam ? 'Sticky jam!' : b.crowd ? 'Reinforcements!' : b.pepper ? 'Achoo!' : 'The Big Cheese!', b.ants ? '#ff8a7d' : '#ffd23f'); if (b.pepper) {look.shake = .5; hiss(.6, 500, .9, .5, 'lowpass'); for (let i = 0; i < 9; i++) look.trail(Math.max(0, G.near) + Math.random() * 12, Math.random() * 2 - 1, ['#ff8a1f', '#ffd23f', '#3a3a44'], 6, 6, .2)}}
  else if (e === 'gone') {pop('Too slow!', '#ff8a7d'); beep(300, 90, .35, 'sawtooth', .18); look.burst(a ? 3.35 : -3.35, .9, SPEC.yard + 1, ['#3a3a44', '#ff8a1f'], 18, 3)}
  else if (e === 'boss') {pop('Beetle!', '#c79bff'); beep(110, 60, .9, 'sawtooth', .3); beep(90, 55, .9, 'square', .15, .15)}
  else if (e === 'stomp') {look.shake = .3; hiss(.25, 160, 1, .8, 'lowpass'); look.trail(Math.max(0, a - 1.5), 0, ['#fffaf0', '#d9ae66'], 16, 4.5, .16)}
  else if (e === 'bossdead') {pop('Squashed!'); look.trail(a, 0, SHELL, 60, 8, .24); look.shake = .5; tune([392, 523, 659, 784, 1047], .08, .3); navigator.vibrate?.(60)}
  else if (e === 'eat') {if (every('eat', 90)) {beep(180, 90, .09, 'sawtooth', .16); look.burst(a * 1.5, .3, -1.2, ['#ffe2a3', '#6cc23a', '#ff4d5e'], 3, 3)}}
  else if (e === 'over') end(a)}
function end(r) {mode = 'over'; tip(''); $('bP').hidden = true; $('bS').hidden = false; save.runs++; const n = G.L.n, won = r === 'won'; if (won) {save.stars[n] = Math.max(save.stars[n] || 0, G.stars); save.top = Math.max(save.top, n + 1); tune([523, 659, 784, 1047, 784, 1047, 1319], .1, .32); pop('Picnic saved!'); for (let i = 0; i < 4; i++) look.burst((i - 1.5) * 2.4, 1.5, 1, ['#ffd23f', '#d7263d', '#2fae5b', '#39a0ff', '#fffaf0'], 26, 8, .16)} else {tune([392, 330, 262, 196], .16, .35, .35); look.shake = .4} keep();
  setTimeout(() => {if (mode !== 'over' || G.L.n !== n) return; document.body.classList.remove('play'); if (won) card(el('h2', {textContent: 'Picnic saved!'}), stars(G.stars), el('p', {textContent: G.stars === 3 ? `Not a crumb lost. ${G.kills.toLocaleString('en-US')} ants stopped.` : `${Math.ceil(G.food)}% of the picnic is left. Keep 95% for three stars.`}), row(btn('Level ' + (n + 1), () => play(n + 1), true), btn('Again', () => play(n))));
    else {const left = Math.max(1, Math.round((1 - G.done) * 100)); card(el('h2', {textContent: G.boss ? 'The beetle ate it all' : 'They ate the picnic'}), el('p', {textContent: left <= 25 ? `So close. Only ${left}% of the level to go.` : `You got ${100 - left}% of the way through level ${n}.`}), el('p', {textContent: G.size < 4 ? 'Your cannon was still small. Grab a crate while the ants are far off.' : 'Head back to the gate before they reach the red line. It needs a moment to warm up.'}), row(btn('Try again', () => play(n), true), btn('Levels', menu)))}}, won ? 1300 : 900)}
function menu() {mode = 'menu'; tip(''); document.body.classList.remove('play'); $('bP').hidden = true; const draw = () => {ready(at); const s = save.stars[at] || 0, top = save.top;
  card(el('h1', {textContent: 'Ants!'}), save.top < 3 ? el('p', {textContent: 'Your cannon fires on its own. Slide left and right to choose what it hits.'}) : null, save.top < 3 ? el('ul', {}, el('li', {innerHTML: '<b>The gate</b> multiplies your crackers and holds back the ants. It warms up while you feed it.'}), el('li', {innerHTML: '<b>The crates</b> make you stronger, but nobody\'s guarding the picnic while you open them.'})) : null,
    el('div', {className: 'pick'}, Object.assign(btn('‹', () => {at--; draw()}), {disabled: at <= 1, ariaLabel: 'Previous level'}), el('div', {}, 'Level ' + at, stars(s)), Object.assign(btn('›', () => {at++; draw()}), {disabled: at >= top, ariaLabel: 'Next level'})), row(btn('Play', () => play(at), true)), el('p', {className: 'fine', innerHTML: '<a href="/report/?g=ants">Report a bug</a>'}))}; at = Math.min(at, save.top); draw()}
function pause() {if (mode !== 'play') return; mode = 'pause'; $('bP').hidden = true; $('bS').hidden = false; card(el('h2', {textContent: 'Paused'}), row(btn('Keep going', () => {mode = 'play'; card(); $('bP').hidden = false; $('bS').hidden = true; last = now()}, true), btn('Levels', menu)))}

/* ---------- hands ---------- */
const C = $('c'); let touch = null; const aim = e => {if (mode !== 'play') return; const [l] = look.screen(-SPEC.edge, 0, 0), [r] = look.screen(SPEC.edge, 0, 0); G.move(((e.clientX - l) / (r - l) * 2 - 1) * SPEC.edge)};
C.addEventListener('pointerdown', e => {wake(); touch = e.pointerId; try {C.setPointerCapture(e.pointerId)} catch (x) {} aim(e)}); C.addEventListener('pointermove', e => {if (e.pointerType === 'mouse' || e.pointerId === touch) aim(e)}); C.addEventListener('contextmenu', e => e.preventDefault());
const KEY = {ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1}; addEventListener('keydown', e => {if (KEY[e.code] && mode === 'play') {e.preventDefault(); wake(); if (!e.repeat) keys = KEY[e.code]} else if (e.code === 'Escape' || e.code === 'KeyP') mode === 'play' ? pause() : 0}); addEventListener('keyup', e => {if (KEY[e.code] === keys) keys = 0});
$('bP').onclick = pause; document.addEventListener('visibilitychange', () => {if (document.hidden) pause()});
const sound = () => {$('bS').textContent = save.mute ? 'Sound off' : 'Sound on'; $('bS').setAttribute('aria-pressed', !save.mute)}; $('bS').onclick = () => {save.mute = !save.mute; keep(); sound(); if (!save.mute) {wake(); beep(660, 880, .15, 'triangle', .4)}}; sound();

/* ---------- the labels over the crates, gate and beetle ---------- */
const T = [0, 1, 2].map(i => {const n = $('t' + i); return {n, b: n.children[0], s: n.children[1], e: n.children[2]}}), O = {};
const put = (n, x, y, z) => {const [a, b] = look.screen(x, y, z), w = n._w ??= 0, h = Math.max(w / 2 + 4, Math.min(innerWidth - w / 2 - 4, a)); n.style.transform = `translate(${h.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%)`};
function labels() {[0, 2].forEach(i => {const c = G.crates[i ? 1 : 0], q = T[i]; q.n.classList.toggle('on', !!c); if (!c) return; set(q.b, String(Math.max(1, Math.ceil(c.hp)))); set(q.s, c.name); const f = c.fuse ? Math.max(0, c.left).toFixed(1) + 's' : c.ants ? 'Lets out ants' : ''; q.e.hidden = !f; set(q.e, f); q.n._w = q.n.offsetWidth; put(q.n, i ? 3.35 : -3.35, .55, SPEC.yard)});
  T[1].n.classList.add('on'); set(T[1].b, 'x' + G.times); set(T[1].s, G.clogged ? 'Clogged!' : G.heat > .97 ? 'Hot' : G.heat > .5 ? 'Warm' : 'Cold'); T[1].b.style.color = G.clogged ? '#ff8a7d' : G.heat > .97 ? '#8dffb0' : '#fffaf0'; put(T[1].n, 0, .7, SPEC.yard);
  const b = G.boss, q = $('boss'); q.classList.toggle('on', !!b); if (b) {spot(b.s, 0, O); q.lastChild.style.backgroundSize = 100 * b.hp / b.max + '% 100%'; put(q, O.x, 3.4, O.z)}
  $('bf').firstChild.style.transform = `scaleX(${G.food / 100})`; $('bf').classList.toggle('low', G.food < 50); set($('bf').lastChild, `Picnic ${Math.ceil(G.food)}%`); $('ba').firstChild.style.transform = `scaleX(${1 - G.done})`; $('edge').style.opacity = mode === 'play' && G.near < 0 ? .75 : mode === 'play' && G.clogged ? .35 : 0}

/* ---------- the clock ---------- */
let last = now(), bank = 0, clock = 0, laggy = 0;
function frame(t) {requestAnimationFrame(frame); let dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; if (document.hidden) return; laggy = dt > .03 ? laggy + 1 : Math.max(0, laggy - .5); if (laggy > 40) {laggy = 0; look.slower()}
  if (mode !== 'pause') clock += dt; if (mode === 'play') {if (keys) G.move(G.x + keys * 13 * dt); bank += dt; while (bank >= SPEC.step && !G.over) {G.step(); bank -= SPEC.step} if (G.over) bank = 0}
  look.draw(G, mode === 'pause' ? 0 : dt, clock, calm, bank); if (mode !== 'menu') labels()}
ready(at); menu(); requestAnimationFrame(frame);
if (location.hostname === 'localhost') window.AB = {get G() {return G}, get mode() {return mode}, play, ready, look, save, level};
