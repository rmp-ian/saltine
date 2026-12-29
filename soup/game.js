/* SOUP OR BUST: hands, sound, screens and challenges. Rules are in run.js, drawing is in look.js. */
import {Look, CRUMBS} from './look.js?v=2';
import {connect, newCode} from './friends.js?v=3';
const {Run, SPEC, FOODS} = window.SOUP, $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const save = Object.assign({best: 0, runs: 0, soups: 0, mute: false, name: ''}, (() => {try {return JSON.parse(localStorage.getItem('soup.v1')) || {}} catch (e) {return {}}})());
const keep = () => {try {localStorage.setItem('soup.v1', JSON.stringify(save))} catch (e) {}};
const num = n => Math.round(n).toLocaleString('en-US'), seedNow = () => crypto.getRandomValues(new Uint32Array(1))[0] % 1e9;
let look; try {look = new Look($('c'))} catch (e) {$('card').innerHTML = '<h2>This browser can\'t draw it</h2><p>Soup or Bust needs 3D graphics (WebGL), and they\'re off or missing here. Try another browser.</p>'; throw e}
let run, mode = 'menu', game = null, power = 0, aim = 0, drag = null, charge = null, slow = 1; /* game is null, or a challenge */

/* ---------- sound, all made here ---------- */
let ac = null, out;
function wake() {if (save.mute) return; try {if (!ac) {ac = new (window.AudioContext || webkitAudioContext); out = ac.createGain(); out.gain.value = .32; out.connect(ac.destination)} if (ac.state !== 'running') ac.resume()} catch (e) {}}
function beep(f0, f1, len, type = 'sine', vol = .5, wait = 0) {if (!ac || save.mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02)}
let noise; function hiss(len, freq, vol = .4, q = 1, wait = 0, type = 'bandpass') {if (!ac || save.mute) return; if (!noise) {noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1} const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len)}
const HIT = {lettuce: () => {hiss(.12, 3200, .5); beep(190, 120, .1, 'triangle', .3)}, toast: () => {hiss(.09, 1500, .7, .7); beep(130, 80, .08, 'square', .12)}, butter: () => {beep(170, 60, .16, 'sine', .6); hiss(.08, 500, .3)}, brittle: () => {hiss(.05, 5200, .8, 3); hiss(.06, 3900, .6, 3, .04)}, marsh: () => beep(150, 520, .24, 'sine', .55)};
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];

/* ---------- words on the screen ---------- */
function pop(text, color) {const p = $('pop'); p.textContent = text; p.style.color = color; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go')}
const tip = t => {if ($('tip').textContent !== t) $('tip').textContent = t};
const el = (tag, props = {}, ...kids) => {const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n};
function card(...kids) {const c = $('card'); c.replaceChildren(...kids.filter(Boolean)); c.hidden = !kids.length; c.scrollTop = 0}
const btn = (text, fn, main) => el('button', {type: 'button', className: 'b' + (main ? ' y' : ''), textContent: text, onclick: fn}), row = (...b) => el('div', {className: 'row'}, ...b);

/* ---------- a run ---------- */
function setUp(seed) {run = new Run(seed); look.build(run.map); run.on = heard; power = aim = 0; drag = charge = null; slow = 1; hud(); mode = 'aim'; document.body.classList.remove('run'); card(); tip('Pull down and let go')}
function heard(e) {
  if (e.e === 'bounce') {const y = run.map.steps[e.i].y; look.land(e.q, e.food); if (!e.redo) {HIT[e.food](); look.burst(run.x, y + .1, run.z, CRUMBS[e.food], e.q === 'perfect' ? 14 : 7, e.q === 'perfect' ? 5 : 3)}
    if (e.q === 'perfect') {beep(SCALE[Math.min(e.streak, SCALE.length) - 1], SCALE[Math.min(e.streak, SCALE.length) - 1], .28, 'triangle', .5); pop(e.streak > 1 ? 'Perfect x' + e.streak : 'Perfect', '#5dfc92'); navigator.vibrate?.(15)} else if (e.q === 'good') {beep(440, 440, .12, 'triangle', .3); pop('Good', '#ffd23f')} else if (e.q === 'bad') {look.burst(run.x, y + .4, run.z, ['#ffe2a3', '#c98a3a'], 12, 3.5); beep(220, 110, .2, 'sawtooth', .2); pop('Too early', '#ff8a7d')}
    if (save.runs < 3 && run.bounces < 4) tip('Tap when the ring closes'); else if (run.bounces === 4) tip('')}
  else if (e.e === 'stuck') {tip(''); hiss(1.2, 260, .5, 2)}
  else if (e.e === 'over') over(e.r)}
function go() {if (mode !== 'aim' || power < .1) {power = 0; look.letGo(); look.lever.position.y = -.45; tip('Pull down and let go'); return}
  if (game) {game.scores[game.round] = 0; game.store()} run.launch(power, aim); look.letGo(); mode = 'run'; document.body.classList.add('run'); beep(180, 700, .22, 'square', .18); hiss(.2, 900, .4); tip(save.runs < 3 ? 'Tap when the ring closes' : '')}
function tapNow() {if (mode === 'run') {const n = performance.now(); run.tap(Math.min(.034, Math.max(0, (n - last) / 1000)) * slow)}}
function over(r) {mode = 'over'; tip(''); save.runs++; const best = run.score > save.best; if (best) save.best = run.score; if (r === 'soup') save.soups++; keep(); $('score').textContent = num(run.score);
  if (r === 'soup') {const b = run.map.bowl; look.burst(run.x, b.y + .2, run.z, ['#ffb02e', '#ffd97d', '#fff6d8'], 60, 9); hiss(.7, 700, .9, .6, 0, 'lowpass'); beep(300, 90, .3, 'sine', .7); [784, 988, 1175, 1568].forEach((f, i) => beep(f, f, .35, 'triangle', .4, .2 + i * .09)); pop(run.ring === 'Dead center' ? 'Dead center!' : 'Soup!', '#ffd23f'); navigator.vibrate?.([30, 40, 60])}
  else if (r === 'side') beep(900, 120, .9, 'sine', .35); else {look.burst(run.x, run.y, run.z, ['#d3121f', '#ff4a4a'], 24, 4.5); hiss(.5, 420, .9, .8, 0, 'lowpass'); beep(240, 70, .6, 'sawtooth', .22)}
  if (game) {game.scores[game.round] = run.score; game.store(); if (game.scores.length === 3) game.send()}
  setTimeout(() => showEnd(r, best), r === 'soup' ? 1500 : 850)}
function showEnd(r, best) {if (mode !== 'over') return; const n = run.short, S = run.map.steps.length, words = {soup: [run.ring === 'Dead center' ? 'Dead center!' : 'He made it!', `${run.ring}: +${num(run.ringPts)}. Crumbs he kept: +${num(run.crumbs * SPEC.pts.crumb)}.`], side: ['Off the side', 'Clean taps pull him back to the middle.'], sauce: ['Ketchup got him', n <= 3 ? `${n === 1 ? 'One step' : n + ' steps'} from the soup.` : `He made it down ${run.far} of ${S} steps.`], stuck: n <= 3 ? [n === 1 ? 'One step short' : n + ' steps short', 'So close he could smell it.'] : ['He ran out of bounce', `He made it down ${run.far} of ${S} steps.`]}[r];
  const head = [el('h2', {textContent: words[0]}), el('p', {textContent: words[1]}), el('p', {className: 'big', textContent: num(run.score)})];
  if (game) {const left = 3 - game.scores.length, sum = game.scores.reduce((a, b) => a + b, 0); card(...head, el('p', {textContent: left ? `Round ${game.round + 1} of 3 done. Total so far: ${num(sum)}.` : `All three done. Total: ${num(sum)}.`}), row(btn(left ? 'Next stairs' : 'See the scores', () => left ? nextRound() : board(), true)))}
  else card(...head, el('p', {textContent: best && save.runs > 1 ? 'New best!' : 'Best: ' + num(save.best)}), row(btn('New stairs', () => setUp(seedNow()), true), btn('Same stairs', () => setUp(run.seed))));
  $('card').querySelector('.y')?.focus({preventScroll: true})}
function hud() {$('score').textContent = num(run.score); const e = run.map.end + 1, pc = z => Math.max(0, Math.min(100, 100 * z / e)); $('red').style.width = pc(run.sauce) + '%'; $('me').style.left = pc(run.z) + '%'}
function menu() {mode = 'menu'; tip(''); document.body.classList.remove('run'); card(el('h1', {textContent: 'Soup or Bust'}), el('p', {textContent: 'Get him down the stairs and into the soup before the ketchup catches him.'}), el('ul', {}, el('li', {innerHTML: '<b>Launch:</b> pull down and let go.'}), el('li', {innerHTML: '<b>Bounce:</b> tap when the ring closes, just as he lands.'}), el('li', {innerHTML: '<b>Marshmallow</b> launches him, <b>butter</b> slides, <b>toast</b> slows him down, <b>peanut brittle</b> kicks him sideways.'})), row(btn('Play', () => {wake(); game = null; setUp(run.seed)}, true), btn('Challenge friends', () => {wake(); invite()})), el('p', {className: 'fine', innerHTML: '<a href="/report/?g=soup">Report a bug</a>'}))}

/* ---------- challenges: three staircases, the same for everyone, one try each ---------- */
class Challenge {constructor(code, meta) {this.code = code; this.meta = meta; let s = {}; try {s = JSON.parse(localStorage.getItem('soup.c.' + code)) || {}} catch (e) {} this.scores = s.scores || []; this.sent = !!s.sent}
  store() {try {localStorage.setItem('soup.c.' + this.code, JSON.stringify({scores: this.scores, sent: this.sent}))} catch (e) {}}
  get round() {return this.at} seed(i) {return this.meta.seed + i * 7777}
  get link() {return location.origin + location.pathname + '?c=' + this.code}
  async send() {try {const f = await connect(); await f.set(`rooms/SP${this.code}/players/${f.uid}`, {n: save.name || 'Cracker', s: this.scores.join(','), t: this.scores.reduce((a, b) => a + b, 0)}); this.sent = true; this.store(); this.fail = false} catch (e) {this.fail = true} if (mode === 'board') board()}}
function nextRound() {if (game.scores.length >= 3) return board(); game.at = game.scores.length; setUp(game.seed(game.at)); tip(`Round ${game.at + 1} of 3. Pull down and let go`)}
const nameBox = () => el('label', {textContent: 'Your name'}, el('input', {id: 'nm', maxLength: 16, value: save.name, autocomplete: 'nickname', enterKeyHint: 'done'}));
const takeName = () => {const v = $('nm').value.trim().slice(0, 16); if (!v) {$('nm').focus(); $('err').textContent = 'Type a name first, so they know who to beat.'; return false} save.name = v; keep(); return true};
const err = () => el('p', {id: 'err', className: 'bad', role: 'alert'});
function invite() {mode = 'menu'; tip(''); document.body.classList.remove('run'); const make = btn('Make a challenge', async () => {if (!takeName()) return; make.disabled = true; make.textContent = 'Making it...'; try {const f = await connect(), code = newCode(), meta = {g: 'soup', seed: seedNow(), n: save.name, at: Date.now()}; await f.set(`rooms/SP${code}/meta`, meta); game = new Challenge(code, meta); game.store(); share()} catch (e) {make.disabled = false; make.textContent = 'Make a challenge'; $('err').textContent = 'Couldn\'t reach the server. Check your connection and try again.'}}, true);
  card(el('h2', {textContent: 'Challenge friends'}), el('p', {textContent: 'Three staircases, one try each. Everyone with your link gets the same three. Highest total wins.'}), nameBox(), err(), row(make, btn('Back', () => {game = null; menu()})))}
function sendLink(b) {const u = game.link, done = () => {b.textContent = 'Link copied'; setTimeout(() => b.textContent = 'Send the link', 1800)}; if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({title: 'Soup or Bust', text: `${save.name} thinks you can't beat this.`, url: u}).catch(() => {}); else (navigator.clipboard?.writeText(u) || Promise.reject()).then(done).catch(() => {const i = $('lk'); if (i) {i.focus(); i.select(); b.textContent = 'Copy it from the box'}})}
const linkBox = () => el('label', {textContent: 'Your link'}, el('input', {id: 'lk', readOnly: true, value: game.link, onfocus: e => e.target.select()}));
function share() {const s = btn('Send the link', () => sendLink(s)); card(el('h2', {textContent: 'Challenge ready'}), el('p', {textContent: 'Send the link, then set the score to beat. Leaving partway through a run counts as zero.'}), linkBox(), row(btn('Play round 1', () => {wake(); nextRound()}, true), s))}
let stop = null, rows = null;
async function board() {mode = 'board'; tip(''); const g = game, s = btn('Send the link', () => sendLink(s)); const box = el('div', {id: 'bd'}, el('p', {textContent: 'Loading scores...'}));
  card(el('h2', {textContent: 'The scores'}), box, linkBox(), row(btn('New challenge', () => {quit(); invite()}, true), s), row(btn('Back to endless', () => {quit(); setUp(seedNow())})));
  try {const f = await connect(); if (!g.sent && !g.fail) await g.send(); stop?.(); stop = f.on(`rooms/SP${g.code}/players`, v => {if (game !== g || !$('bd')) return; rows = Object.entries(v || {}).map(([u, p]) => ({me: u === f.uid, n: String(p?.n || '?').slice(0, 16), s: String(p?.s || '').split(',').map(x => +x || 0), t: +p?.t || 0})); if (!rows.some(r => r.me)) rows.push({me: true, n: save.name, s: g.scores, t: g.scores.reduce((a, b) => a + b, 0)}); rows.sort((a, b) => b.t - a.t);
    $('bd').replaceChildren(el('table', {}, el('tr', {}, ...['', '1', '2', '3', 'Total'].map(t => el('th', {textContent: t}))), ...rows.slice(0, 30).map(r => el('tr', {className: r.me ? 'me' : ''}, el('td', {textContent: r.n}), ...[0, 1, 2].map(i => el('td', {textContent: num(r.s[i] || 0)})), el('td', {textContent: num(r.t)})))), rows.length < 2 ? el('p', {textContent: 'Nobody else has finished yet. New scores show up here on their own.'}) : '', g.fail ? el('p', {className: 'bad', textContent: 'Your score hasn\'t been sent yet. Open the link again when you\'re online.'}) : '')})}
  catch (e) {$('bd')?.replaceChildren(el('p', {className: 'bad', textContent: 'Couldn\'t load the scores. Your runs are saved on this device, so open the link again later.'}))}}
function quit() {stop?.(); stop = null; game = null; history.replaceState(null, '', location.pathname)}
async function arrive(code) {mode = 'menu'; card(el('h2', {textContent: 'Finding the challenge...'})); let meta; try {const f = await connect(); meta = await f.get(`rooms/SP${code}/meta`)} catch (e) {return card(el('h2', {textContent: 'Can\'t reach the server'}), el('p', {textContent: 'Check your connection, then try again.'}), row(btn('Try again', () => arrive(code), true), btn('Play solo', () => {quit(); menu()})))}
  if (!meta || meta.g !== 'soup' || !Number.isFinite(meta.seed)) return card(el('h2', {textContent: 'No challenge here'}), el('p', {textContent: 'The link may be missing a letter. You can still play solo or start your own.'}), row(btn('Play solo', () => {quit(); menu()}, true)));
  game = new Challenge(code, meta); if (game.scores.length >= 3) return board(); const again = game.scores.length;
  card(el('h2', {textContent: again ? 'Welcome back' : `${String(meta.n).slice(0, 16)} challenged you`}), el('p', {textContent: again ? `You've done ${again} of 3 rounds.` : 'Get the cracker into the soup before the ketchup catches him. Three staircases, one try each, highest total wins.'}), el('ul', {}, el('li', {innerHTML: '<b>Launch:</b> pull down and let go.'}), el('li', {innerHTML: '<b>Bounce:</b> tap when the ring closes, just as he lands.'})), nameBox(), err(), row(btn(again ? 'Keep going' : 'Start round 1', () => {if (takeName()) {wake(); nextRound()}}, true), ...(again ? [] : [btn('Practice first', () => {if (!takeName()) return; wake(); const g = game; game = null; practice = g; setUp(seedNow())})])))}
let practice = null;

/* ---------- hands ---------- */
const C = $('c'); const pull = e => {const h = innerHeight * .27; power = Math.max(0, Math.min(1, (e.clientY - drag.y) / h)); aim = Math.max(-1, Math.min(1, (drag.x - e.clientX) / Math.min(150, innerWidth * .3))); if (Math.abs(aim) < .06) aim = 0};
C.addEventListener('pointerdown', e => {if (e.button) return; wake(); if (mode === 'aim' && !drag) {drag = {id: e.pointerId, x: e.clientX, y: e.clientY}; try {C.setPointerCapture(e.pointerId)} catch (x) {}} else tapNow()});
C.addEventListener('pointermove', e => {if (drag && e.pointerId === drag.id) pull(e)});
const up = e => {if (!drag || e.pointerId !== drag.id) return; if (e.type === 'pointerup') pull(e); else power = 0; drag = null; go()}; C.addEventListener('pointerup', up); C.addEventListener('pointercancel', up); C.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {if (e.code !== 'Space' || e.target.closest('input,button,a')) return; e.preventDefault(); if (e.repeat) return; wake(); if (mode === 'aim') charge = 0; else tapNow()});
addEventListener('keyup', e => {if (e.code === 'Space' && charge != null) {charge = null; go()}});
$('bS').onclick = () => {save.mute = !save.mute; keep(); sound(); if (!save.mute) {wake(); beep(660, 880, .15, 'triangle', .4)}}; const sound = () => {$('bS').textContent = save.mute ? 'Sound off' : 'Sound on'; $('bS').setAttribute('aria-pressed', !save.mute)}; sound();
$('bF').onclick = () => {if (practice) {game = practice; practice = null; return nextRound()} if (game && mode !== 'menu') return; if (mode === 'run') return; quit(); invite()};

/* ---------- the clock ---------- */
let last = performance.now(), bank = 0, clock = 0, laggy = 0;
function frame(now) {requestAnimationFrame(frame); let dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) return; laggy = dt > .03 ? laggy + 1 : Math.max(0, laggy - .5); if (laggy > 40) {laggy = 0; look.slower()}
  clock += dt; $('bF').textContent = practice ? 'Start round 1' : 'Challenge'; $('bF').hidden = !!game || (mode === 'run' && !practice);
  if (mode === 'run') {const f = run.land && run.air && run.floor(run.land.x, run.land.z); slow = f?.soup && !calm ? .55 : 1; bank += dt * slow; while (bank >= 1 / 120 && run.phase === 'run') {run.step(1 / 120); bank -= 1 / 120} if (run.phase !== 'run') bank = 0; hud()}
  if (mode === 'aim' && (drag || charge != null)) {if (charge != null) {charge += dt; power = .5 - .5 * Math.cos(charge * 2.2); aim = 0} look.aim(run, power, aim); tip(power < .1 ? 'Pull down and let go' : 'Let go to launch')}
  look.draw(run, dt, clock, calm)}
run = new Run(seedNow()); look.build(run.map); run.on = heard; requestAnimationFrame(frame);
const code = (new URLSearchParams(location.search).get('c') || '').toUpperCase(); if (/^[A-Z0-9]{6}$/.test(code)) arrive(code); else menu();
if (location.hostname === 'localhost') window.SB = {get run() {return run}, get mode() {return mode}, get game() {return game}, setUp, look, save};
