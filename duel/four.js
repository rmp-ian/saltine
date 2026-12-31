/* FOUR IN A ROW. A turn is one column, 0 to 6. The board is 7 wide and 6 tall, cell 0 is the top left. */
const W = 7, H = 6, C = 100, NS = 'http://www.w3.org/2000/svg';
const at = (c, r) => r * W + c, X = i => (i % W) * C + 50, Y = i => (i / W | 0) * C + 150;
export const land = (b, c) => {for (let r = H - 1; r >= 0; r--) if (b[at(c, r)] < 0) return at(c, r); return -1};

export const rules = {
  start: () => ({b: Array(W * H).fill(-1), last: -1, n: 0}),
  play(s, seat, d) {if (!/^[0-6]$/.test(d)) return null; const i = land(s.b, +d); if (i < 0) return null; const b = s.b.slice(); b[i] = seat; return {b, last: i, n: s.n + 1}},
  over({b, last, n}) {if (last < 0) return null; const who = b[last], c0 = last % W, r0 = last / W | 0, hit = new Set();
    for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {const line = [last];
      for (const s of [1, -1]) for (let c = c0 + dc * s, r = r0 + dr * s; c >= 0 && c < W && r >= 0 && r < H && b[at(c, r)] === who; c += dc * s, r += dr * s) line.push(at(c, r));
      if (line.length > 3) line.forEach(i => hit.add(i))}
    return hit.size ? {win: who, cells: [...hit]} : n === W * H ? {win: -1, cells: []} : null}
};

/* ---------- drawing ---------- */
const scallop = (() => {let d = 'M-35 -35'; for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let i = 0; i < 6; i++) d += `q${x * 5.83 + y * 5} ${y * 5.83 - x * 5} ${x * 11.67} ${y * 11.67}`; return d + 'Z'})();
const rim = (() => {let d = ''; const n = 18; for (let i = 0; i <= n; i++) {const a = i / n * 6.2832, m = (i - .5) / n * 6.2832; d += i ? `Q${(44 * Math.cos(m)).toFixed(1)} ${(44 * Math.sin(m)).toFixed(1)} ${(38 * Math.cos(a)).toFixed(1)} ${(38 * Math.sin(a)).toFixed(1)}` : 'M38 0'} return d + 'Z'})();
const dots = [[-20, -20], [0, -20], [20, -20], [-20, 20], [0, 20], [20, 20], [-20, 0], [20, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.9" fill="#a9682a"/>`).join('');
const salt = [[-10, -11, 12], [11, -9, 40], [-28, 10, 25], [10, 29, 8], [28, -11, 33], [-11, 11, 50]].map(([x, y, a]) => `<rect x="${x - 2}" y="${y - 2}" width="4.4" height="4.4" rx="1" fill="#fffdf4" transform="rotate(${a} ${x} ${y})"/>`).join('');
const seeds = [[-20, -14, 30], [-4, -25, 80], [16, -20, 140], [25, -2, 60], [19, 17, 20], [1, 26, 110], [-18, 19, 150], [-27, 3, 70], [0, -7, 45], [-9, 8, 120], [10, 5, 10]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.5" fill="#ffe7b0" transform="rotate(${a} ${x} ${y})"/>`).join('');
export const PIECE = [`<path d="${scallop}" fill="#9c5f22" transform="translate(2 3)"/><path d="${scallop}" fill="#fbe3ae"/><path d="${scallop}" fill="#fff0cb" transform="scale(.8)"/>${dots}${salt}`,
  `<path d="${rim}" fill="#4a210b" transform="translate(2 3)"/><path d="${rim}" fill="#a2541f"/><circle r="31" fill="#b8652a"/>${seeds}`];
export const icon = s => `<svg viewBox="-46 -46 92 92" aria-hidden="true">${PIECE[s]}</svg>`;
const FACE = '<ellipse cx="-10" cy="-6" rx="4.5" ry="6.5" fill="#2b1608"/><ellipse cx="10" cy="-6" rx="4.5" ry="6.5" fill="#2b1608"/><circle cx="-8.5" cy="-8.5" r="1.7" fill="#fff"/><circle cx="11.5" cy="-8.5" r="1.7" fill="#fff"/><path d="M-10 6q10 15 20 0z" fill="#7c1f1a"/>';
const hole = (x, y) => `M${x - 14} ${y - 41}h28a27 27 0 0 1 27 27v28a27 27 0 0 1-27 27h-28a27 27 0 0 1-27-27v-28a27 27 0 0 1 27-27z`;
const calm = matchMedia('(prefers-reduced-motion:reduce)');

export function mount(box, {commit, thud}) {
  let holes = ''; for (let i = 0; i < W * H; i++) holes += hole(X(i), Y(i));
  box.innerHTML = `<svg id="rack" viewBox="-20 0 740 748" tabindex="0" role="application" aria-label="The rack. Left and right arrows pick a column, Enter drops."><rect x="-6" y="104" width="712" height="596" rx="30" fill="#0a3534"/><g id="lit"></g><g id="pcs"></g><path d="M14 92h672a30 30 0 0 1 30 30v562a30 30 0 0 1-30 30H14a30 30 0 0 1-30-30V122a30 30 0 0 1 30-30z${holes}" fill="#a86f0c" fill-rule="evenodd" transform="translate(0 5)"/><path d="M14 92h672a30 30 0 0 1 30 30v562a30 30 0 0 1-30 30H14a30 30 0 0 1-30-30V122a30 30 0 0 1 30-30z${holes}" fill="#f2b632" fill-rule="evenodd"/><path d="M30 714l-22 32h70l-14-32zM670 714l22 32h-70l14-32z" fill="#a86f0c"/><g id="faces"></g><g id="ghost"></g></svg>`;
  const svg = box.firstChild, q = i => svg.querySelector('#' + i), G = {}; let S = rules.start(), seat = 0, aim = -1, live = false, run = 0, had = -1, moved = false;
  const g = (html, x, y, parent) => {const n = document.createElementNS(NS, 'g'); n.innerHTML = html; n.setAttribute('transform', `translate(${x} ${y})`); parent.append(n); return n};
  function set(s) {run++; S = s; q('pcs').replaceChildren(); q('faces').replaceChildren(); s.b.forEach((w, i) => {if (w >= 0) G[i] = g(PIECE[w], X(i), Y(i), q('pcs'))}); point(-1)}
  /* let the newest cracker fall into place */
  function fall(s) {set(s); const i = s.last, n = G[i], me = run; if (i < 0 || calm.matches || document.hidden) {thud(1); return Promise.resolve()}
    return new Promise(done => {let y = 40, v = 0, t0 = performance.now(), hits = 0; const end = Y(i); n.setAttribute('transform', `translate(${X(i)} ${y})`);
      const step = t => {if (me !== run) return done(); let dt = Math.min(.034, (t - t0) / 1000); t0 = t; v += 5200 * dt; y += v * dt; if (y >= end) {y = end; thud(hits ? .3 : 1); v *= -.28; if (++hits > 2 || Math.abs(v) < 90) {n.setAttribute('transform', `translate(${X(i)} ${end})`); return done()}} n.setAttribute('transform', `translate(${X(i)} ${y.toFixed(1)})`); requestAnimationFrame(step)}; requestAnimationFrame(step)})}
  function win(cells) {if (!cells.length) return; q('pcs').childNodes.forEach(n => n.style.opacity = .4); cells.forEach((i, k) => {G[i].style.opacity = 1; const f = g(`<g class="cheer" style="animation-delay:${k * 90}ms">${PIECE[S.b[i]]}${FACE}</g>`, X(i), Y(i), q('faces')); f.dataset.i = i})}
  function point(c) {aim = c; const gh = q('ghost'), lit = q('lit'); gh.replaceChildren(); lit.replaceChildren(); if (c >= 0) {g(PIECE[seat], c * C + 50, 45, gh); const i = land(S.b, c); if (i >= 0) {const n = g(PIECE[seat], X(i), Y(i), lit); n.style.opacity = .3}} api.onaim?.(c)}
  const col = e => {const r = svg.getBoundingClientRect(); return Math.max(0, Math.min(W - 1, Math.floor(((e.clientX - r.left) / r.width * 740 - 20) / C)))}, free = c => land(S.b, c) >= 0;
  svg.onpointerdown = e => {if (!live) return; e.preventDefault(); svg.setPointerCapture?.(e.pointerId); had = aim; moved = false; const c = col(e); if (free(c)) point(c)};
  svg.onpointermove = e => {if (!live || !(e.buttons || e.pointerType === 'mouse')) return; const c = col(e); if (c !== aim && free(c)) {if (e.buttons) moved = true; else had = c; point(c)}};
  svg.onpointerup = e => {if (live && !moved && had === aim && col(e) === aim) go()};
  svg.onkeydown = e => {if (!live) return; const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) {let c = aim < 0 ? 3 - d : aim; do c = (c + d + W) % W; while (!free(c)); point(c); e.preventDefault()} else if (e.key === 'Enter' || e.key === ' ') {e.preventDefault(); go()}};
  function go() {if (!live || aim < 0) return; const c = aim; live = false; point(-1); commit(String(c))}
  const api = {set, fall, win, go, onaim: null, turn(on, who) {live = on; seat = who; if (!on) point(-1); svg.classList.toggle('live', on)}, get aim() {return aim}}; return api}
