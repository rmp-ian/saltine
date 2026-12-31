/* SOUP BATTLE. Ian's picks: one cracker a turn, 8 by 8 or 10 by 10, soup things for ships, shuffle or place your own.
   The first turn from each player hides their fleet: "F" and five numbers. The second player also drops a cracker, after a ";".
   After that a turn is just the square, counted from the top left. The numbers are jumbled so a glance at the data shows nothing. That's all it stops. */
import {PIECE} from './four.js?v=2';
const C = 100, NS = 'http://www.w3.org/2000/svg';
export const FLEET = {8: [4, 3, 3, 2, 2], 10: [5, 4, 3, 3, 2]}, NAMES = ['celery', 'spoon', 'carrot', 'noodle', 'pea pod'];
export const opts = o => +o === 10 ? 10 : 8;
/* a ship is {c: its first square, d: 0 across or 1 down} */
export const cells = (n, s, len) => {const x = s.c % n, y = s.c / n | 0; if (s.c < 0 || s.c >= n * n || (s.d ? y : x) + len > n) return null; return Array.from({length: len}, (_, i) => s.c + i * (s.d ? n : 1))};
export function fits(n, fleet) {const seen = new Set(); for (let i = 0; i < 5; i++) {const L = cells(n, fleet[i], FLEET[n][i]); if (!L) return false; for (const c of L) {if (seen.has(c)) return false; seen.add(c)}} return true}
export function shuffle(n) {for (;;) {const f = FLEET[n].map(() => ({c: Math.random() * n * n | 0, d: Math.random() * 2 | 0})); if (fits(n, f)) return f}}
const mix = (v, i) => (v * 73 + i * 41 + 17) % 211, BACK = [0, 1, 2, 3, 4].map(i => {const m = {}; for (let v = 0; v < 211; v++) m[mix(v, i)] = v; return m});
export const pack = f => 'F' + f.map((s, i) => mix(s.c * 2 + s.d, i)).join('.');
export const unpack = t => /^F\d{1,3}(\.\d{1,3}){4}$/.test(t) ? t.slice(1).split('.').map((v, i) => {const k = BACK[i][+v] ?? 999; return {c: k >> 1, d: k & 1}}) : null;
const at = (n, f, cell) => f.findIndex((s, i) => cells(n, s, FLEET[n][i]).includes(cell));
const sunk = (n, f, shots, i) => cells(n, f[i], FLEET[n][i]).every(c => shots.includes(c));

export const rules = {
  start: o => ({n: opts(o), f: [null, null], s: [[], []], last: null, win: -1}),
  play(st, seat, d) {const {n} = st, them = 1 - seat; let shot = String(d), f = st.f;
    if (!f[seat]) {const [a, b] = shot.split(';'), mine = unpack(a); if (!mine || !fits(n, mine) || (b === undefined) !== !f[them]) return null; f = f.slice(); f[seat] = mine; if (b === undefined) return {...st, f, last: {seat, hid: true, cell: -1}}; shot = b}
    if (!/^\d{1,2}$/.test(shot) || +shot >= n * n || st.s[seat].includes(+shot)) return null;
    const cell = +shot, s = st.s.slice(); s[seat] = [...s[seat], cell]; const hit = at(n, f[them], cell), sank = hit >= 0 && sunk(n, f[them], s[seat], hit) ? hit : -1, left = FLEET[n].filter((_, i) => !sunk(n, f[them], s[seat], i)).length;
    return {n, f, s, last: {seat, hid: false, cell, hit, sank, left}, win: left ? -1 : seat}},
  over: s => s.win >= 0 ? {win: s.win, cells: []} : null
};
export const tell = (s, them) => {const l = s.last; return l.hid ? `My fleet is hidden in the soup. Your turn, ${them}.` : l.sank >= 0 ? `I sank your ${NAMES[l.sank]}! ${l.left} left. Your turn, ${them}.` : l.hit >= 0 ? `Direct hit on something of yours. Your turn, ${them}.` : `Splash. I missed. Your turn, ${them}.`};
export const setup = {name: 'Board', picks: [[8, '8 by 8'], [10, '10 by 10']], opts, say: o => `The board is ${opts(o)} by ${opts(o)}.`};

/* ---------- drawing ---------- */
const INK = 'stroke="#3a1408" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const SHIP = [
  L => {const a = -L * 50 + 9, b = L * 50 - 34; return `<path d="M${a} -24Q${a - 5} 0 ${a} 24L${b} 20V-20z" fill="#a9cf5e" ${INK}/><path d="M${a + 14} -9H${b - 6}M${a + 14} 7H${b - 6}" stroke="#7da93a" stroke-width="5" stroke-linecap="round"/><path d="M${b} -20q14-18 24-6q12 2 5 13q10 13-4 19q-6 18-25 14z" fill="#5d9a34" ${INK}/>`},
  L => {const a = -L * 50 + 8, b = L * 50 - 10; return `<path d="M${a + 78} -7H${b}a7 7 0 0 1 0 14H${a + 78}z" fill="#c8d2d6" ${INK}/><ellipse cx="${a + 44}" rx="43" ry="29" fill="#dfe7ea" ${INK}/><ellipse cx="${a + 42}" cy="2" rx="29" ry="18" fill="#aab8be"/>`},
  L => {const a = -L * 50 + 10, b = L * 50 - 42; return `<path d="M${b} -18q18-18 34-10l-14 13q22-3 22 7l-22 4q14 10 4 20q-14 4-24-14z" fill="#5d9a34" ${INK}/><path d="M${a} 3Q${a + 40} -26 ${b} -25q15 25 0 50Q${a + 40} 26 ${a} 3z" fill="#ffa235" ${INK}/><path d="M${a + 70} -18l6 13M${b - 50} 20l5-12M${b - 26} -20l5 12" stroke="#d9741a" stroke-width="5" stroke-linecap="round"/>`},
  L => {const a = -L * 50 + 16, w = (L * 100 - 32) / (L * 2); let d = `M${a} 0`; for (let i = 0; i < L * 2; i++) d += `q${w / 2} ${i % 2 ? 40 : -40} ${w} 0`; return `<path d="${d}" fill="none" stroke="#3a1408" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffe39a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`},
  L => {const a = L * 50 - 8; let p = ''; const k = L * 2 - 1; for (let i = 0; i < k; i++) p += `<circle cx="${(i - (k - 1) / 2) * (a * 2 - 50) / k}" r="15" fill="#b6e06a" stroke="#4f8a28" stroke-width="3"/>`; return `<path d="M${-a} 0Q${-a * .5} -34 0 -33Q${a * .5} -34 ${a} 0Q${a * .5} 34 0 33Q${-a * .5} 34 ${-a} 0z" fill="#5fae38" ${INK}/>${p}`}];
const BURST = '<path d="M0-49l12 20 22-14-3 25 25 2-20 16 20 16-25 2 3 25-22-14L0 49l-12-20-22 14 3-25-25-2 20-16-20-16 25-2-3-25 22 14z" fill="#ffd23f"/>';
export const art = `<svg viewBox="-60 -46 120 92" aria-hidden="true"><circle r="45" fill="#fffdf6"/><circle r="37" fill="#c93a18"/><g transform="translate(-4 14) rotate(-14) scale(.21)">${SHIP[2](3)}</g><g transform="translate(9 -14) rotate(12) scale(.52)">${PIECE[0]}</g></svg>`;
const calm = matchMedia('(prefers-reduced-motion:reduce)'), wait = ms => new Promise(r => setTimeout(r, ms));

export function mount(box, {commit, fx, draft}) {
  const main = box.parentNode, mini = document.createElement('div'); mini.id = 'mini'; main.classList.add('sea'); box.classList.add('soup'); box.innerHTML = '<svg id="pot" tabindex="0" role="application"></svg><div id="cap"></div><div id="yell" aria-live="polite"></div>'; box.after(mini);
  const svg = box.firstChild, cap = box.children[1], yell = box.children[2]; let st = rules.start(8), me = 0, mode = '', fleet = null, locked = '', pick = -1, dead = false, run = 0;
  const g = (html, x, y, parent, more = '') => {const e = document.createElementNS(NS, 'g'); e.innerHTML = html; e.setAttribute('transform', `translate(${x} ${y})${more}`); parent.append(e); return e}, X = c => c % st.n * C + 50, Y = c => (c / st.n | 0) * C + 50;
  const hull = (s, i, n) => {const L = FLEET[n][i], x = s.c % n * C, y = (s.c / n | 0) * C; return s.d ? `translate(${x + 50} ${y + L * 50}) rotate(90)` : `translate(${x + L * 50} ${y + 50})`};
  const broth = n => {let d = ''; for (let i = 1; i < n; i++) d += `M${i * C} 6V${n * C - 6}M6 ${i * C}H${n * C - 6}`; return `<rect x="-22" y="-22" width="${n * C + 44}" height="${n * C + 44}" rx="54" fill="#fff3d6"/><rect x="-4" y="-4" width="${n * C + 8}" height="${n * C + 8}" rx="38" fill="#c93a18"/><g fill="#e0532a" opacity=".55"><ellipse cx="${n * 27}" cy="${n * 22}" rx="${n * 17}" ry="${n * 8}"/><ellipse cx="${n * 72}" cy="${n * 62}" rx="${n * 20}" ry="${n * 10}"/><ellipse cx="${n * 24}" cy="${n * 82}" rx="${n * 13}" ry="${n * 6}"/></g><path d="${d}" stroke="#7d1d08" stroke-width="4" opacity=".55"/>`};
  /* one player's soup: owner's ships (all, or only what's been sunk) and the crackers dropped in it */
  function paint(to, s, owner, all, skip = -1) {const {n} = s, f = s.f[owner], shots = s.s[1 - owner]; to.setAttribute('viewBox', `-26 -26 ${n * C + 52} ${n * C + 52}`); to.innerHTML = broth(n) + '<g class="ships"></g><g class="marks"></g><g class="top"></g>'; const [ships, marks] = to.querySelectorAll('g.ships,g.marks');
    if (f) f.forEach((h, i) => {const down = sunk(n, f, shots, i); if (!all && !down) return; const e = document.createElementNS(NS, 'g'); e.innerHTML = SHIP[i](FLEET[n][i]); e.setAttribute('transform', hull(h, i, n)); ships.append(e)});
    for (const c of shots) if (c !== skip) {const h = f ? at(n, f, c) : -1; mark(marks, h >= 0, c, 1 - owner, h >= 0 && sunk(n, f, shots, h))}}
  function mark(to, hit, c, seat, small) {return g(small ? `<g transform="scale(.4)">${PIECE[seat]}</g>` : hit ? `${BURST}<g transform="scale(.68)">${PIECE[seat]}</g>` : '<circle r="25" fill="none" stroke="#ffe9bd" stroke-width="7"/><circle r="9" fill="#ffe9bd"/>', X(c), Y(c), to)}
  function little() {const on = !!st.f[me] && mode !== 'place'; main.classList.toggle('solo', !on); mini.innerHTML = on ? '<svg aria-hidden="true"></svg><span>Your soup</span>' : ''; if (on) paint(mini.firstChild, st, me, true)}
  function look(what) {mode = what; pick = -1; svg.classList.toggle('live', what === 'aim' || what === 'place'); const mine = what === 'place'; if (mine) drawFleet(); else {paint(svg, st, 1 - me, st.win >= 0); const n = st.f[1 - me] ? FLEET[st.n].filter((_, i) => !sunk(st.n, st.f[1 - me], st.s[me], i)).length : 5; cap.textContent = `Their soup: ${n} left`} if (mine) cap.textContent = 'Your soup'; svg.setAttribute('aria-label', mine ? 'Your soup. Drag things to move them, tap to turn them.' : 'Their soup. Arrow keys pick a square, Enter drops.'); little()}
  function shout(t, big) {yell.textContent = t; yell.className = ''; void yell.offsetWidth; yell.className = 'go' + (big ? ' big' : '')}

  /* a cracker falls in */
  async function plop(s, by) {const l = s.last, id = run; paint(svg, {...s, s: s.s.map((x, i) => i === by ? x.slice(0, -1) : x)}, 1 - by, by !== me, l.cell); if (!calm.matches && !document.hidden) {const e = g(`<g class="fall">${PIECE[by]}</g>`, X(l.cell), Y(l.cell), svg.querySelector('.top')); fx.note(700, 0, .4, .1, 'sine', 240); await wait(460); e.remove()} if (dead || id !== run) return;
    if (l.sank >= 0) paint(svg, s, 1 - by, by !== me); else mark(svg.querySelector('.marks'), l.hit >= 0, l.cell, by); g('<circle class="ring" r="30" fill="none" stroke="#fff6e0" stroke-width="8"/>', X(l.cell), Y(l.cell), svg.querySelector('.top'));
    if (l.hit < 0) {fx.note(300, 0, .14, .3, 'sine', 120); fx.note(520, .06, .12, .15, 'sine', 900)} else {fx.thud(1); fx.note(150, .02, .25, .4, 'square', 50); navigator.vibrate?.(l.sank >= 0 ? [40, 50, 80] : 40)} if (l.sank >= 0) fx.tune(...(by === me ? [523, 659, 784] : [392, 330, 262]));
    const w = by === me ? 'their' : 'your'; shout(l.sank >= 0 ? `Sank ${w} ${NAMES[l.sank]}!` : l.hit >= 0 ? by === me ? 'Hit!' : `Hit your ${NAMES[l.hit]}` : 'Splash. Miss', l.hit >= 0); await wait(l.sank >= 0 ? 1300 : 950)}

  /* ---------- hiding your fleet ---------- */
  let grab = null;
  function drawFleet() {const s = {...st, f: [null, null], s: [[], []]}; paint(svg, s, me, true); const to = svg.querySelector('.ships'); fleet.forEach((h, i) => {const e = document.createElementNS(NS, 'g'), L = FLEET[st.n][i]; e.innerHTML = `<rect x="${-L * 50 + 4}" y="-46" width="${L * 100 - 8}" height="92" rx="26" fill="${grab?.i === i ? grab.bad ? '#3a1408' : '#ffd23f' : '#fff3d6'}" opacity="${grab?.i === i ? .55 : .2}"/>` + SHIP[i](L); e.setAttribute('transform', hull(h, i, st.n)); to.append(e)})}
  const inside = (c, d, i) => {const n = st.n, L = FLEET[n][i]; let x = c % n, y = c / n | 0; if (d) y = Math.min(y, n - L); else x = Math.min(x, n - L); return {c: y * n + x, d}};
  function put(i, want) {const was = fleet[i], n = st.n; fleet[i] = want; if (fits(n, fleet)) return true; const wx = want.c % n, wy = want.c / n | 0; let best = null, bd = 9; for (let c = 0; c < n * n; c++) {fleet[i] = {c, d: want.d}; if (!fits(n, fleet)) continue; const q = Math.hypot(c % n - wx, (c / n | 0) - wy); if (q < bd) {bd = q; best = fleet[i]}} fleet[i] = best && bd < 3 ? best : was; return !!best && bd < 3}
  const spot = e => {const r = svg.getBoundingClientRect(), k = (st.n * C + 52) / r.width, x = ((e.clientX - r.left) * k - 26) / C, y = ((e.clientY - r.top) * k - 26) / C, q = v => Math.max(0, Math.min(st.n - 1, Math.floor(v))); return {x: q(x), y: q(y), c: q(y) * st.n + q(x)}};
  const target = c => {pick = c; const top = svg.querySelector('.top'); top.replaceChildren(); if (c >= 0) g(`<rect x="-46" y="-46" width="92" height="92" rx="22" fill="#ffd23f55" stroke="#ffd23f" stroke-width="8"/><g transform="scale(.6)" opacity=".75">${PIECE[me]}</g>`, X(c), Y(c), top); api.onaim?.()}, open = c => !st.s[me].includes(c);
  svg.onpointerdown = e => {if (mode !== 'aim' && mode !== 'place') return; e.preventDefault(); try {svg.setPointerCapture(e.pointerId)} catch (x) {} const p = spot(e);
    if (mode === 'place') {const i = at(st.n, fleet, p.c); if (i >= 0) {const h = fleet[i]; grab = {i, was: h, dx: p.x - h.c % st.n, dy: p.y - (h.c / st.n | 0), moved: false, bad: false}; drawFleet()} return}
    grab = {had: pick}; if (open(p.c)) target(p.c)};
  svg.onpointermove = e => {if (!grab) return; const p = spot(e), n = st.n; if (mode === 'aim') {if (p.c !== pick && open(p.c)) {grab.had = -2; target(p.c)} return} const x = Math.max(0, p.x - grab.dx), y = Math.max(0, p.y - grab.dy), h = inside(y * n + x, grab.was.d, grab.i); if (h.c === fleet[grab.i].c) return; grab.moved = true; fleet[grab.i] = h; grab.bad = !fits(n, fleet); drawFleet()};
  svg.onpointerup = e => {if (!grab) return; const q = grab; grab = null; if (mode === 'aim') {if (q.had === pick && spot(e).c === pick) drop(); return} if (mode !== 'place') return; if (q.moved) {if (q.bad) put(q.i, fleet[q.i])} else {const L = q.was.d ? q.dy : q.dx, n = st.n, x = q.was.c % n, y = q.was.c / n | 0; put(q.i, inside(q.was.d ? (y + L) * n + Math.max(0, x - L) : Math.max(0, y - L) * n + x + L, 1 - q.was.d, q.i)) || (fleet[q.i] = q.was)} fx.thud(.5); drawFleet()};
  svg.onpointercancel = () => {if (grab && mode === 'place') {fleet[grab.i] = grab.was; grab = null; drawFleet()} grab = null};
  svg.onkeydown = e => {if (mode !== 'aim') return; const n = st.n, d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (d) {e.preventDefault(); let x = pick < 0 ? n >> 1 : pick % n, y = pick < 0 ? n >> 1 : pick / n | 0; for (let k = 0; k < n; k++) {x = (x + d[0] + n) % n; y = (y + d[1] + n) % n; if (open(y * n + x)) return target(y * n + x)}} else if ((e.key === 'Enter' || e.key === ' ') && pick >= 0) {e.preventDefault(); drop()}};
  function lock() {if (mode !== 'place') return; const t = pack(fleet); if (!st.f[1 - me]) {look(''); return commit(t)} locked = t; draft.set(t); st = {...st, f: st.f.map((f, i) => i === me ? fleet.map(x => ({...x})) : f)}; look('aim'); shout('Hidden. Now fire'); api.onaim?.()}
  function drop() {if (mode !== 'aim' || pick < 0) return; const c = pick; mode = ''; svg.classList.remove('live'); commit(locked ? locked + ';' + c : String(c))}

  const api = {onaim: null, set(s, by) {run++; st = s; locked = ''; look(''); if (by === 1 - me && s.f[me]) {paint(svg, s, me, true); cap.textContent = 'Your soup'}},
    async fall(s, g) {run++; const by = s.last.seat; st = g.by === me ? {...s, s: s.s.map((x, i) => i === me ? x.slice(0, -1) : x), win: -1} : g.before; look(''); if (s.last.hid) {if (by !== me) {shout(`${g.name} is hiding`); await wait(900)} st = s; return} if (by !== me) cap.textContent = 'Your soup'; await plop(s, by); if (!dead) {st = s; look('')}},
    win(_, won) {shout(won ? 'You win!' : 'All sunk', won)},
    turn(on, who) {me = who; if (!on) {if (mode) look(''); return} locked = ''; if (st.f[me]) return look('aim'); const d = unpack(draft.get()); if (d && fits(st.n, d) && st.f[1 - me]) {fleet = d; mode = 'place'; return lock()} fleet = shuffle(st.n); look('place')},
    say: () => mode === 'place' ? 'Hide your fleet. Drag to move, tap to turn.' : pick >= 0 ? 'Drop it there?' : 'Tap a square to aim.',
    buttons: () => mode === 'place' ? [[st.f[1 - me] ? 'Lock it in' : 'Hide them', lock, true], ['Shuffle', () => {fleet = shuffle(st.n); fx.thud(.6); drawFleet()}]] : [['Drop it', drop, true, pick < 0]],
    dispose() {dead = true}};
  return api}
