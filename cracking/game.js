/* CRACKING POINT: hands, sound and screens. Rules are in rules.js, drawing is in look.js. */
import {Look, bayX} from './look.js?v=2';
const {Game, SPEC, clamp} = window.CRACKING, $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, KEY = 'cracking.v2';
const disk = {game: null, mute: false, learned: {}}; try {Object.assign(disk, JSON.parse(localStorage.getItem(KEY)) || {})} catch (e) {}
const keep = () => {try {localStorage.setItem(KEY, JSON.stringify(disk))} catch (e) {}}, store = () => {if (G) {disk.game = G.save(); keep()}};
let look; try {look = new Look($('c'))} catch (e) {$('card').innerHTML = '<h2>This browser can\'t draw it</h2><p>Cracking Point needs 3D graphics (WebGL), and they\'re off or missing here. Try another browser.</p>'; throw e}
let G, mode = 'menu', line = 0;

/* ---------- the six areas, in words ---------- */
const CRACKER = ['Saltine', 'Cheese', 'Rye'], AREA = [
  {tab: 'Wheat', name: 'Wheat field', tip: 'Drag across the wheat to cut it.', spot: 'Another plot', left: 'plot', speed: 'Better seed', auto: 'Buy a combine', pile: ''},
  {tab: 'Dough', name: 'Dough line', tip: 'Tap when the lines on the dough turn green.', spot: 'Another cutter', left: 'cutter', speed: 'Bigger dough', auto: 'Motor saws', pile: 'Flour waiting'},
  {tab: 'Ovens', name: 'Ovens', tip: 'Tap a tray when its marker is in the green.', spot: 'Another oven', left: 'oven', speed: 'Hotter ovens', auto: 'Oven robots', pile: 'Dough waiting'},
  {tab: 'Packing', name: 'Packing', tip: 'Swipe the way the arrow points.', spot: 'Another table', left: 'table', speed: 'Bigger boxes', auto: 'Folding robots', pile: 'Crackers waiting'},
  {tab: 'Trucks', name: 'Truck stop', tip: 'Hold a truck to fill it. Let go in the green.', spot: 'Another bay', left: 'bay', speed: 'Faster loading', auto: 'Hire loaders', pile: 'Boxes stacked'},
  {tab: 'Docks', name: 'Docks', tip: 'Tap to grab. Tap again over a boat.', spot: 'Another berth', left: 'berth', speed: 'Bigger claw', auto: 'Hire an operator', pile: 'Boxes stacked'}];

/* ---------- sound, all made here ---------- */
let ac = null, out, noise, hum, humO, creak;
function wake() {if (disk.mute) return; try {if (!ac) {ac = new (window.AudioContext || webkitAudioContext); out = ac.createGain(); out.gain.value = .3; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; hum = ac.createGain(); hum.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; humO = [1, 1.503].map(k => {const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 46 * k; o.connect(lp); o.start(); return [o, k]}); lp.connect(hum).connect(out)} if (ac.state !== 'running') ac.resume()} catch (e) {}}
function beep(f0, f1, len, type = 'sine', vol = .5, wait = 0) {if (!ac || disk.mute) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02)}
function hiss(len, freq, vol = .4, q = 1, type = 'bandpass', wait = 0) {if (!ac || disk.mute) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len)}
const gap = {}, every = (k, ms) => {const n = performance.now(); if (n - (gap[k] || 0) < ms) return false; gap[k] = n; return true}, tune = (L, d = .1, v = .4) => L.forEach((f, i) => beep(f, f, .28, 'triangle', v, i * d));
const crunch = (n, v = .35) => {for (let i = 0; i < n; i++) hiss(.03, 1700 + Math.random() * 2400, v, 3, 'bandpass', i * .028 + Math.random() * .02)}, honk = (k = 1, wait = 0) => {beep(330 * k, 325 * k, .22, 'square', .13, wait); beep(415 * k, 410 * k, .22, 'square', .1, wait)}, creakNow = () => {const f = 70 + Math.random() * 60; beep(f, f * (1.4 + Math.random()), .35, 'sawtooth', .2)};


/* ---------- words on the screen ---------- */
const set = (n, v) => {if (n.textContent !== v) n.textContent = v}, el = (tag, props = {}, ...kids) => {const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n};
function pop(text, color = '#fff') {const p = $('pop'); p.textContent = text; p.style.color = color; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go')}
const floats = [...Array(10)].map(() => {const n = el('div', {className: 'fl', ariaHidden: 'true'}, el('i')); document.body.insertBefore(n, $('card')); return n}); let fi = 0;
function float(at, text, color = '#fff', size = 20) {const n = floats[fi++ % 10], [x, y] = look.spot(...at); n.style.transform = `translate(${clamp(x, 50, innerWidth - 50)}px,${y}px)`; n.style.color = color; n.style.fontSize = size + 'px'; n.firstChild.textContent = text; n.classList.remove('go'); void n.offsetWidth; n.classList.add('go')}
function card(...kids) {const c = $('card'); c.replaceChildren(...kids.filter(Boolean)); c.hidden = !kids.length; c.scrollTop = 0; c.querySelector('.y')?.focus({preventScroll: true})}
const btn = (text, fn, main) => el('button', {type: 'button', className: 'b' + (main ? ' y' : ''), textContent: text, onclick: fn}), row = (...b) => el('div', {className: 'row'}, ...b), h2 = t => el('h2', {textContent: t}), p = (t, c = '') => el('p', {textContent: t, className: c});
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), num = n => n < 1e5 ? Math.round(n).toLocaleString() : n < 1e6 ? Math.floor(n / 1e3) + 'K' : (n / 1e6).toFixed(n < 1e7 ? 2 : 1) + 'M';
const bug = () => el('p', {className: 'fine'}, el('a', {href: '/report/?g=cracking&x=' + encodeURIComponent(`${mmss(G.t)} in, ${AREA[G.at[0]].name}, cracker ${G.type + 1}, $${num(G.cash)}`), target: '_blank', textContent: 'Report a bug'}));
const sound = () => btn(disk.mute ? 'Sound off' : 'Sound on', e => {disk.mute = !disk.mute; if (disk.mute) ac?.suspend(); else wake(); keep(); e.target.textContent = disk.mute ? 'Sound off' : 'Sound on'});

/* ---------- what the game tells us ---------- */
let purse = 0, purseAt = null, purseT = 0;
function heard(e, a, b, c) {
  if (e === 'fx') {const at = look.fx(G, a, c); if (G.mini.show || mode !== 'play') return; learn(a);
    if (a.k === 0) {purse += b; purseAt = at; if (every('cut', 45)) hiss(.07, 3200 + Math.random() * 1500, .22, 2)}
    else if (a.k === 1) {hiss(.05, 900, .5, 1); beep(a.q === 2 ? 190 : 120, 60, .1, 'triangle', .5); if (a.q === 2) beep(1200, 1210, .09, 'triangle', .18, .03); if (b) float(at, '+$' + num(b), a.q === 2 ? '#7dff94' : a.q ? '#ffe14d' : '#ff9b7d', a.q === 2 ? 25 : 20); else float(at, a.n ? 'Nothing waiting' : 'Missed', '#ff9b7d')}
    else if (a.k === 2) {if (a.s === 'burnt') {hiss(.6, 500, .5, .6, 'lowpass'); float(at, 'Burnt', '#ff9b7d', 25)} else {crunch(5); if (a.s === 'gold') tune([784, 1046], .06, .3); float(at, (a.s === 'raw' ? 'Too soon ' : a.s === 'dark' ? 'Too dark ' : '') + '+$' + num(b), a.s === 'gold' ? '#7dff94' : '#ffe14d', a.s === 'gold' ? 25 : 20)}}
    else if (a.k === 3) {if (a.bad) {beep(160, 90, .18, 'square', .16)} else if (a.fold) {hiss(.06, 700, .45, 1); beep(260 + G.mini.at * 70, 280 + G.mini.at * 70, .07, 'triangle', .3)} else {hiss(.1, 500, .5, 1); tune([523, 784], .05, .35); float(at, '+$' + num(b), a.c ? '#7dff94' : '#ffe14d', 25)}}
    else if (a.k === 4) {if (a.spill) hiss(.3, 600, .5, 1); honk(1.2); beep(880, 890, .06, 'triangle', .2); beep(1180, 1180, .1, 'triangle', .2, .06); float(at, (a.spill ? 'Spilled ' : '') + '+$' + num(b), a.spill ? '#ff9b7d' : '#7dff94', 25)}
    else if (a.grab) {crunch(4); beep(210, 130, .12, 'triangle', .3)} else if (a.miss) {hiss(.5, 700, .55, .6, 'lowpass'); float(at, 'In the soup', '#ff9b7d', 23)} else if (a.no) {honk(.7); float(at, 'They wanted ' + CRACKER[a.want].toLowerCase(), '#ff9b7d', 21)} else if (a.sail) {beep(160, 158, .5, 'sawtooth', .16); beep(202, 200, .5, 'sawtooth', .12)} else {crunch(5); if (a.great) tune([523, 784], .07); float(at, '+$' + num(b), a.great ? '#7dff94' : '#ffe14d', a.great ? 25 : 20)}}
  else if (e === 'short') {if (every('short', 600)) {beep(180, 120, .12, 'square', .1); float(mid(), 'Nothing waiting', '#ff9b7d')}} else if (e === 'stuck') {if (every('stuck', 600)) float(mid(), 'The next area is full', '#ff9b7d')}
  else if (e === 'wrong') {honk(.7); float([bayX(b, G.max(4)), 2.4, 2.7], 'Wants ' + CRACKER[c].toLowerCase(), '#ff9b7d', 21)}
  else if (e === 'open') {pop(AREA[a].name + (b && a > 3 ? ' needs you' : ' open')); tune([392, 494, 587, 784], .09, .4); hop(a, b)} else if (e === 'cracker') {setTimeout(() => fresh(a), 900)} else if (e === 'done') setTimeout(finale, 900)
  else if (e === 'buy') tune(a === 'auto' ? [440, 554, 659, 880] : [440, 659], .06, .35)
  else if (e === 'teeter') {pop(AREA[a].name + ': too many boxes', '#ff9b7d'); for (let i = 0; i < 3; i++) beep(620, 610, .12, 'square', .16, i * .2)}
  else if (e === 'fall') {look.topple(G, a, b); pop('The ' + AREA[a].tab.toLowerCase() + ' stack fell', '#ff7a5c'); hiss(1.6, 500, .8, .5, 'lowpass'); for (let i = 0; i < 26; i++) hiss(.05, 400 + Math.random() * 900, .4, 2, 'bandpass', Math.random() * 1.1); navigator.vibrate?.(150)}
  else if (e === 'sweep') {hiss(.12, 1800, .35, 1); for (let i = 0; i < 1; i++) look.chipAt((Math.random() - .5) * 6, .6, -1, 8, [.9, .7, .4], 4, .1)} else if (e === 'swept') pop(AREA[a].name + ' is back')
}
const mid = () => [0, 2, G.at[0] > 3 ? 1 : 0], learn = a => {const k = a.k; if (a.bad || a.miss || a.no) return; disk.learned[k] = (disk.learned[k] || 0) + (k ? 1 : .1)};
let hopT = 0, hopTo = null; const hop = (k, p) => {hopTo = [k, p]; hopT = 1.3};

/* ---------- moving between areas ---------- */
let hold = null; function go(k, p = line) {if (k < 4) line = p; hopTo = null; letGo(); look.touch = null; G.look(k, k < 4 ? p : 0); bars(); shelf()}
const ICON = ['<path d="M24 45V17M24 31q-9-1-10-10 9 1 10 10zM24 31q9-1 10-10-9 1-10 10zM24 20q-6-6 0-16 6 10 0 16z"/>', '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="4"/><path d="M24 7v7M24 34v7M7 24h7M34 24h7"/>', '<path d="M8 9h32v30H8zM14 19h20v14H14zM14 14h3M22 14h3"/>', '<path d="M8 19h32v22H8zM8 19l7-10h18l7 10M24 9v18"/>', '<path d="M4 13h24v22H4zM28 20h9l7 8v7H28z"/><circle cx="13" cy="37" r="4"/><circle cx="35" cy="37" r="4"/>', '<path d="M24 7v22M12 18h24M8 29h32l-6 12H14z"/>'];
const tabs = AREA.map((A, k) => {const b = el('button', {type: 'button'}); b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${ICON[k]}</svg><span>${A.tab}</span><i></i>`; b.onclick = () => {wake(); b.blur(); if (mode === 'play' && G.area(k, k < 4 ? line : 0).open) go(k)}; $('tabs').append(b); return b});
const chips = CRACKER.map((n, p) => {const b = el('button', {type: 'button', textContent: n, className: 't' + p}); const f = () => {if (mode !== 'play') return; if (G.at[0] < 4) {if (p < G.lines.length) {const k = G.lines[p][G.at[0]].open ? G.at[0] : 0; go(k, p)}} else if (G.at[0] === 4) {G.mini.pick = p; beep(500 + p * 120, 520 + p * 120, .07, 'triangle', .3); bars()}}; b.addEventListener('pointerdown', e => {e.preventDefault(); f()}); b.addEventListener('click', e => {if (!e.detail) f()}); $('types').append(b); return b});
const wares = ['spot', 'speed', 'auto'].map(w => {const b = el('button', {type: 'button', className: w}); b.append(el('b'), el('small'), el('em')); const f = () => {if (mode !== 'play') return; wake(); const [k, p] = G.at; if (G.buy(k, p, w)) store(); else beep(160, 110, .1, 'square', .1); shelf()}; b.addEventListener('pointerdown', e => {e.preventDefault(); f()}); b.addEventListener('click', e => {if (!e.detail) f()}); $('shop').append(b); return b});
function shelf() {
  const [k, p] = G.at, A = AREA[k], a = G.area(k, p), need = G.max(k) - a.spots; wares.forEach((b, i) => {const w = ['spot', 'speed', 'auto'][i], c = G.price(k, p, w), lock = w === 'auto' && need > 0; b.hidden = a.auto && w !== 'speed'; b.classList.toggle('can', c !== Infinity && !lock && G.cash >= c); set(b.children[0], w === 'spot' ? A.spot : w === 'speed' ? A.speed : k > 3 && G.kinds(k) > 1 ? 'Train them to sort' : A.auto);
    set(b.children[1], w === 'spot' ? `${a.spots} of ${G.max(k)}` : w === 'speed' ? `Level ${a.speed + 1}` : 'Runs without you'); set(b.children[2], c === Infinity ? 'Maxed' : lock ? `${need} more ${A.left}${need > 1 ? 's' : ''} first` : '$' + num(c)); b.classList.toggle('max', c === Infinity)});
  $('auto').hidden = !a.auto; $('shop').classList.toggle('one', a.auto);
}
function bars() {
  const [k, p] = G.at, now = G.now(); tabs.forEach((b, j) => {const q = j < 4 ? line : 0, a = G.area(j, q), f = a.open ? G.full(j, q) : 0, bad = a.shut > 0 || f > .8 && j > 0; b.disabled = !a.open; b.setAttribute('aria-current', j === k); b.classList.toggle('bad', bad); b.classList.toggle('job', !(G.done) && now[0] === j && (j > 3 || now[1] === line) && !a.auto); b.classList.toggle('did', a.auto); b.lastChild.style.transform = `scaleX(${clamp(f, 0, 1).toFixed(2)})`});
  const n = k < 4 ? G.lines.length : k === 4 && !G.mini.show ? G.kinds(4) : 1; $('types').hidden = n < 2; chips.forEach((b, i) => {b.hidden = i >= n; b.setAttribute('aria-pressed', k < 4 ? i === p : i === G.mini.pick)}); set($('typesl'), k < 4 ? 'Line' : 'Load');
}

/* ---------- screens ---------- */
function start(save) {let s = null; try {s = save && JSON.parse(save)} catch (e) {} G = new Game(s, heard); look.bodies = null; line = G.type; look.k = -1}
function play() {mode = 'play'; wake(); card(); document.body.classList.add('play'); $('bP').hidden = false; last = performance.now(); bars(); shelf()}
function pause() {if (mode !== 'play') return; letGo(); mode = 'pause'; store(); if (hum) hum.gain.value = 0; $('bP').hidden = true; const wipe = btn('Start over', e => {if (e.target.dataset.sure) {start(); go(0, 0); store(); play()} else {e.target.dataset.sure = 1; e.target.textContent = 'Lose this factory?'}}); card(h2('Paused'), p('Your factory is saved on this device. It only runs while this page is open.'), row(btn('Keep going', play, true)), row(sound(), wipe), bug())}
function fresh(t) {letGo(); mode = 'card'; if (hum) hum.gain.value = 0; store(); card(h2(CRACKER[t] + ' crackers'), p(`The ${CRACKER[t - 1].toLowerCase()} line runs itself. Now build one for ${CRACKER[t].toLowerCase()}, from the field up. They sell for more than three times as much.`), p('When they reach the truck stop and the docks, you sort. Trucks and boats only take the cracker they asked for.'), row(btn('Start the ' + CRACKER[t].toLowerCase() + ' line', () => {line = t; go(0, t); play()}, true)))}
function finale() {letGo(); mode = 'card'; if (hum) hum.gain.value = 0; store(); const d = el('dl'); for (const [a, b] of [['Time', mmss(G.t)], ['Boxes shipped', num(G.made.reduce((a, b) => a + b, 0))], ['Money made', '$' + num(G.earned)], ['Stacks that fell', G.falls]]) d.append(el('dt', {textContent: a}), el('dd', {textContent: b})); card(h2('It all runs itself'), p('Three crackers, field to boat, and nobody needs you.'), d, row(btn('Keep watching', play, true), btn('Build it again', () => {start(); go(0, 0); store(); play()})), bug())}
function menu() {mode = 'menu'; const old = disk.game && G.t > 5; card(el('h1', {textContent: 'Cracking Point'}), p(old ? `Your factory is waiting: ${CRACKER[G.type].toLowerCase()} crackers, ${mmss(G.t)} in, $${num(G.cash)}.` : 'Build a cracker factory from the wheat field to the boats. Do each job by hand until you can afford not to.'), row(btn(old ? 'Keep building' : 'Start farming', () => {go(...G.now()); play()}, true), sound()), bug())}
$('bP').onclick = pause; document.addEventListener('visibilitychange', () => {if (document.hidden) {pause(); ac?.suspend()} else if (!disk.mute) ac?.resume()}); addEventListener('pagehide', () => mode !== 'menu' && store());

/* ---------- hands ---------- */
const cut = (x, z) => {const t = look.touch, n = t ? Math.min(12, Math.ceil(Math.hypot(x - t[0], z - t[1]) / .5)) : 1, s = t || [x, z]; for (let i = 1; i <= n; i++) G.mini.reap(s[0] + (x - s[0]) * i / n, s[1] + (z - s[1]) * i / n); look.touch = [x, z]; if (!G.room(0, G.at[1])) heard('stuck')};
function letGo() {hold = null; look.touch = null; if (G?.mini.k === 4 && !G.mini.show && G.mini.on >= 0) G.mini.off()}
$('c').addEventListener('pointerdown', e => {
  e.preventDefault(); if (mode !== 'play' || hold) return; wake(); if (G.sweepUp()) return; const M = G.mini, k = G.at[0]; if (M.show) return; hold = {id: e.pointerId, x: e.clientX, y: e.clientY}; try {$('c').setPointerCapture(e.pointerId)} catch (x) {}
  if (k === 0) {look.touch = null; cut(...look.ground(e.clientX, e.clientY, .7))} else if (k === 1 || k === 5) M.tap();
  else if (k === 2) {const [x, z] = look.ground(e.clientX, e.clientY, 1); let b = -1, d = 2.9; look.plates.forEach((q, i) => {const n = Math.hypot(q.x - x, (q.z + .4 - z) * .9); if (n < d) {d = n; b = i}}); if (b >= 0) M.pull(b)}
  else if (k === 4) {const n = G.max(4), [x, z] = look.ground(e.clientX, e.clientY, .8); if (z < -.8 && M.kinds > 1) {M.pick = clamp(Math.floor((x + 4.2) / 8.4 * M.kinds), 0, M.kinds - 1); beep(560, 580, .07, 'triangle', .3); bars(); return} let b = 0; for (let i = 1; i < n; i++) if (Math.abs(bayX(i, n) - x) < Math.abs(bayX(b, n) - x)) b = i; if (z > 0) M.hold(b)}
});
addEventListener('pointermove', e => {if (!hold || e.pointerId !== hold.id || mode !== 'play') return; const k = G.at[0]; if (G.mini.show) return; if (k === 0) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) cut(...look.ground(q.clientX, q.clientY, .7)); else if (k === 3) {const x = e.clientX - hold.x, y = e.clientY - hold.y; if (Math.hypot(x, y) > 30 && !hold.used) {hold.used = true; G.mini.flap(Math.abs(x) > Math.abs(y) ? x < 0 ? 'left' : 'right' : y < 0 ? 'up' : 'down')}}});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => {if (hold && e.pointerId === hold.id) letGo()});
const ARROW = {ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down'}, down = {};
addEventListener('keydown', e => {
  if (e.code === 'Escape') {if (mode === 'play') pause(); else if (mode === 'pause') play(); return} if (mode !== 'play') return; const k = G.at[0], M = G.mini, D = /^Digit[1-5]$/.test(e.code) ? +e.code[5] - 1 : -1; if (ARROW[e.code]) {e.preventDefault(); down[e.code] = 1} if (e.repeat) {if (e.code === 'Space') e.preventDefault(); return}
  if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {e.preventDefault(); if (G.sweepUp() || M.show) return; if (k === 1 || k === 5) M.tap()} else if (M.show) return; else if (k === 2 && D >= 0) M.pull(D); else if (k === 3 && ARROW[e.code]) M.flap(ARROW[e.code]); else if (k === 4 && D >= 0) {hold = {key: e.code}; M.hold(D)}});
addEventListener('keyup', e => {delete down[e.code]; if (hold?.key === e.code) letGo()});
function walk(dt) {if (G.at[0] !== 0 || G.mini.show || !Object.keys(down).length) return; const t = look.touch || SPEC.wheat.plots[0]; cut(clamp(t[0] + ((down.ArrowRight || 0) - (down.ArrowLeft || 0)) * 11 * dt, -4.6, 4.6), clamp(t[1] + ((down.ArrowDown || 0) - (down.ArrowUp || 0)) * 11 * dt, -5.4, 3.9))}

/* ---------- the clock ---------- */
let last = performance.now(), clock = 0, slowT = 0, frames = 0, spent = 0, tipT = 0, saveT = 5;
function hint() {
  const [k, p] = G.at, a = G.area(k, p); if (a.shut > 0) return `Tap to clean up. ${Math.ceil(a.shut)} seconds left.`; for (const j of [4, 5]) if (G.area(j, 0).over > 0) return j === k ? 'Too many boxes. Ship faster before it falls.' : `The ${AREA[j].tab.toLowerCase()} stack is about to fall.`;
  if (!a.auto && (disk.learned[k] || 0) < 5) return k === 4 && G.kinds(4) > 1 ? 'Pick the cracker the truck wants, then hold the truck.' : k === 5 && G.kinds(5) > 1 ? 'Grab the crackers the boat wants.' : AREA[k].tip;
  if (!a.auto && k > 3 && G.kinds(k) > 1 && (disk.learned['s' + k] || 0) < 12) {disk.learned['s' + k] = (disk.learned['s' + k] || 0) + .35; return k === 4 ? 'Pick the cracker the truck wants, then hold the truck.' : 'Grab the crackers the boat wants.'}
  if (!a.auto && k && G.full(k, p) < .02) return `Nothing waiting. Speed up ${AREA[k - 1].name.toLowerCase()}.`; for (let q = 0; q < G.lines.length; q++) for (let j = 1; j < 4; j++) {const b = G.lines[q][j]; if (b.auto && G.full(j, q) >= .97) return j === k && q === p ? `${AREA[j].name} can't keep up. Buy ${AREA[j].speed.toLowerCase()}.` : `${AREA[j].name} ${j === 2 ? 'are' : 'is'} jammed${G.lines.length > 1 ? ' on the ' + CRACKER[q].toLowerCase() + ' line' : ''}.`}
  if (a.auto) return G.done ? '' : `This runs itself. Your job now: ${AREA[G.now()[0]].name}.`; return G.price(k, p, G.ready(k, p) ? 'auto' : 'spot') <= G.cash ? G.ready(k, p) ? 'You can afford to automate this.' : `You can afford ${AREA[k].spot.toLowerCase()}.` : '';
}
function screen(dt) {
  const [k, p] = G.at, A = AREA[k], f = G.full(k, p); set($('cash'), '$' + num(G.cash)); set($('name'), (k < 4 && G.lines.length > 1 ? CRACKER[p] + ': ' + A.name.toLowerCase() : A.name)); set($('rate'), '$' + num(G.rate) + ' a second'); const b = $('pile'); b.hidden = !k; if (k) {b.firstChild.style.transform = `scaleX(${clamp(f, 0, 1)})`; b.classList.toggle('mid', f > .5 && f <= .8); b.classList.toggle('bad', f > .8); set(b.lastChild, f >= 1 && k < 4 ? 'Jammed' : A.pile)}
  if (purse && (purseT -= dt) <= 0) {purseT = .28; float(purseAt, '+$' + num(purse), '#ffe14d'); purse = 0} if ((tipT -= dt) <= 0) {tipT = .35; set($('tip'), hint()); bars()} shelf(); if ((saveT -= dt) <= 0) {saveT = 5; store()}
  $('red').style.opacity = G.yard.some(a => a.over > 0) ? .3 + Math.sin(clock * 8) * .15 : 0; if (k === 4 && G.mini.flow && !G.mini.show && every('fill', 75)) beep(180 + G.mini.t[G.mini.on].got / G.mini.t[G.mini.on].size * 260, 190, .06, 'triangle', .25);
  if (hum) {const n = G.lines.flat().filter(a => a.auto).length; hum.gain.value += (.03 + Math.min(.1, n * .012) - hum.gain.value) * Math.min(1, dt * 3); for (const [o, q] of humO) o.frequency.value = (44 + n * 2.5) * q}
}
function tick(now) {
  requestAnimationFrame(tick); const raw = (now - last) / 1000, dt = Math.min(.05, Math.max(0, raw)); last = now; clock += dt;
  if (mode === 'play') {walk(dt); const n = dt > .02 ? 3 : 1; for (let i = 0; i < n; i++) G.step(dt / n); if (hopTo && (hopT -= dt) <= 0) go(...hopTo); screen(dt); if (raw < .2) {spent += raw; frames++} if (frames === 90) {if (spent / 90 > .024 && ++slowT < 4) look.slower(); frames = 0; spent = 0}}
  look.draw(G, dt, clock, calm, mode === 'play');
}
start(disk.game); menu(); requestAnimationFrame(tick); window.CP = {get G() {return G}, look, play, start, go, disk, get mode() {return mode}};
