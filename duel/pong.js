/* SOUP PONG, what you see and touch: the table, the flick, the splash. The rules and the flight are in pong-rules.js. */
import * as T3 from '/soup/three.min.js';
import {SPEC, layout, begin, step, parse, fly, aim, rules} from './pong-rules.js?v=1';
import {PIECE} from './four.js?v=2';
const reduce = matchMedia('(prefers-reduced-motion:reduce)');

function cloth() {const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#efe6d4'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2b8a8380'; g.fillRect(0, 0, 64, 128); g.fillRect(0, 0, 128, 64); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t}
function face(s, done) {const c = document.createElement('canvas'); c.width = c.height = 256; const t = new T3.CanvasTexture(c), i = new Image(); t.colorSpace = T3.SRGBColorSpace; i.onload = () => {c.getContext('2d').drawImage(i, 0, 0, 256, 256); t.needsUpdate = true; done()}; i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-46 -46 92 92">${PIECE[s].replace(/<path[^>]*translate\(2 3\)[^>]*>/, '')}</svg>`); return t}

export function mount(box, {commit, fx, draft}) {
  box.classList.add('tall'); box.innerHTML = '<canvas id="tbl" aria-label="A table with bowls of soup at the far end. Flick up to throw your cracker."></canvas><div id="cap"></div><div id="yell" aria-live="polite"></div>';
  const cv = box.firstChild, cap = box.children[1], yell = box.children[2], S = SPEC; let R; try {R = new T3.WebGLRenderer({canvas: cv, antialias: true, alpha: true})} catch (e) {box.innerHTML = '<p class="nogl">This browser can\'t draw the 3D table. Try another browser.</p>'; return {set() {}, fall: () => Promise.resolve(), win() {}, turn() {}, say: () => ' ', dispose() {}}}
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
  const W = new T3.Scene(), cam = new T3.PerspectiveCamera(40, 1, .05, 20), junk = [], keep = x => (junk.push(x), x); let dirty = 3, dead = false;
  W.add(new T3.HemisphereLight('#fdf6ea', '#3c6a64', 1.5)); const sun = new T3.DirectionalLight('#fff0d8', 1.9); sun.position.set(-1.3, 3, -.6); sun.target.position.set(0, 0, -1.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -1.6, right: 1.6, top: 1.9, bottom: -1.9, near: .5, far: 6}); sun.shadow.bias = -.0012; sun.shadow.normalBias = .01; W.add(sun, sun.target);
  const mat = (color, more = {}) => keep(new T3.MeshStandardMaterial({color, roughness: .75, ...more})), mesh = (g, m, cast = true) => {const x = new T3.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x};
  const ct = keep(cloth()), L = S.end + 1.2; ct.repeat.set(S.wide * 2 / .16, L / .16); const top = mesh(keep(new T3.PlaneGeometry(S.wide * 2, L)), keep(new T3.MeshStandardMaterial({map: ct, roughness: .95})), false); top.rotation.x = -Math.PI / 2; top.position.z = -(S.end - L / 2); W.add(top);
  const edge = mesh(keep(new T3.BoxGeometry(S.wide * 2 + .06, .09, L + .06)), mat('#8a4f1f')); edge.position.set(0, -.047, top.position.z); W.add(edge);
  /* bowls: cream china with tomato soup */
  const out = [[.05, 0], [.066, 0], [.09, .038], [.104, .084], [.107, .1], [.1, .104], [.095, .1], [.084, .06], [.06, .02], [0, .014]].map(p => new T3.Vector2(...p));
  const gBowl = keep(new T3.LatheGeometry(out, 40)), gSoup = keep(new T3.CircleGeometry(.092, 32)), mBowl = mat('#fff8e8', {roughness: .35, side: T3.DoubleSide}), mSoup = mat('#d8401c', {roughness: .28}), mFleck = mat('#5e9a3c'), gFleck = keep(new T3.CircleGeometry(.006, 6));
  function bowl(i) {const g = new T3.Group(); g.add(mesh(gBowl, mBowl)); const s = mesh(gSoup, mSoup, false); s.rotation.x = -Math.PI / 2; s.position.y = .08; g.add(s); for (let k = 0; k < 5; k++) {const a = k * 2.4 + i, r = .02 + (k * 37 + i * 13) % 50 / 1000, f = mesh(gFleck, mFleck, false); f.rotation.x = -Math.PI / 2; f.position.set(Math.cos(a) * r, .0815, Math.sin(a) * r); g.add(f)} return g}
  /* crackers */
  const redraw = () => {dirty = 3}, gSq = (() => {const h = new T3.Shape(), a = .034, n = 6, w = a * 2 / n; h.moveTo(-a, -a); let x = -a, y = -a; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let i = 0; i < n; i++) {h.quadraticCurveTo(x + dx * w / 2 + dy * .005, y + dy * w / 2 - dx * .005, x + dx * w, y + dy * w); x += dx * w; y += dy * w} return h})(), gRd = new T3.Shape().absarc(0, 0, .039, 0, 6.2832);
  const kinds = [[gSq, '#eab96a'], [gRd, '#8a4416']].map(([sh, col], s) => {const g = new T3.Group(), body = mesh(keep(new T3.ExtrudeGeometry(sh, {depth: .009, bevelEnabled: true, bevelSize: .0015, bevelThickness: .002, bevelSegments: 2, curveSegments: 28})), mat(col)); body.position.z = -.0045; const m = keep(new T3.MeshStandardMaterial({map: keep(face(s, redraw)), transparent: true, roughness: .8, emissive: '#3a3026', polygonOffset: true, polygonOffsetFactor: -2})), pl = keep(new T3.PlaneGeometry(.0875, .0875)); const a = mesh(pl, m, false), b = mesh(pl, m, false); a.position.z = .0085; b.position.z = -.0085; b.rotation.y = Math.PI; g.add(body, a, b); return g});
  const crk = new T3.Group(); W.add(crk); const rackG = new T3.Group(); W.add(rackG); const crumbs = new T3.Group(); W.add(crumbs);
  const gBit = keep(new T3.BoxGeometry(.011, .006, .009)), mBit = [mat('#f3d79a'), mat('#a2541f')], gDrop = keep(new T3.SphereGeometry(.008, 8, 6)); let drops = [];

  /* ---------- state ---------- */
  let st = rules.start(6), me = 0, view = 0, T = null, live = false, flying = false, moves = [], bowls = [], fade = [];
  const put = (x, y, z) => crk.position.set(x, y, -z);
  function hold(seat) {crk.clear(); crk.add(kinds[seat]); crk.scale.setScalar(1.25); crk.rotation.set(-.62, 0, 0); put(0, S.high, 0); crk.visible = true; dirty = 3}
  function lay(seat, up, n) {view = seat; rackG.clear(); fade = []; bowls = layout(n).map((b, i) => {if (!up[i]) return null; const g = bowl(i); g.position.set(b.x, 0, -b.z); rackG.add(g); return g}); dirty = 3}
  const label = () => {const l = bowls.filter(Boolean).length; cap.textContent = view === me ? `${l} left to sink` : `Your bowls: ${l} left`};
  function set(s, seat = me) {st = s; T = null; flying = false; live = false; crumbs.clear(); lay(seat, s.t[seat].up, s.t[seat].n); crk.visible = false; label()}
  function shout(t, big) {yell.textContent = t; yell.className = ''; void yell.offsetWidth; yell.className = 'go' + (big ? ' big' : '')}

  /* ---------- a throw, start to finish ---------- */
  function toss(seat, n, up, w) {flying = true; const F = fly(n, up, w.x / 1000, w.z / 1000), P = F.path, steps = P.length / 3; hold(seat); let k0 = performance.now(), hi = 0, last = 0; const spin = 9 + (Math.abs(w.x) % 5), b = w.b;
    fx.note(420, 0, .16, .12, 'sine', 900);
    return new Promise(done => {const tick = now => {if (dead) return; let k = Math.max(0, now - k0) / 1000 * 120; if (k - last > 14) {k0 += (k - last - 14) / 120 * 1000; k = last + 14} last = k; const i = Math.min(steps - 1, k | 0); put(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const slow = F.spot && i > F.spot.k ? .35 : 1; crk.rotation.x = -.62 - i / 120 * spin * slow; crk.rotation.z = i / 120 * 1.7 * slow; dirty = 2;
        while (hi < F.hits.length && F.hits[hi][0] <= i) {const [, what, v] = F.hits[hi++]; what === 't' ? fx.note(170, 0, .07, Math.min(.5, v * .16), 'sine', 90) : (fx.note(1500, 0, .09, Math.min(.3, v * .12), 'triangle', 1200), fx.note(2300, 0, .05, .06, 'sine'))}
        if (k < steps - 1) return requestAnimationFrame(tick);
        if (b >= 0 && bowls[b]) {const g = bowls[b]; bowls[b] = null; put(g.position.x, .086, -g.position.z); crk.rotation.set(-1.35, 0, .4); splash(g.position); fx.note(520, 0, .13, .4, 'sine', 160); fx.note(300, .07, .16, .25, 'sine', 700); if (navigator.vibrate) navigator.vibrate(30); fade.push({g, t: now + 420}); setTimeout(() => {crk.visible = false; dirty = 2}, 430)}
        else {const q = F.spot; if (q && Math.abs(q.x) < S.wide) for (let j = 0; j < 9; j++) {const a = j * 2.4, r = .012 + j * .0045, m = mesh(gBit, mBit[seat]); m.position.set(q.x + Math.cos(a) * r, .004, -q.z + Math.sin(a) * r); m.rotation.y = a * 3; crumbs.add(m)} crk.visible = false}
        label(); setTimeout(() => {if (dead) return; flying = false; done(F)}, b >= 0 ? 720 : 380)}; requestAnimationFrame(tick)})}
  function splash(p) {if (reduce.matches) return; for (let i = 0; i < 16; i++) {const m = mesh(gDrop, mSoup, false), a = i * 2.4; m.position.set(p.x + Math.cos(a) * .03, .09, p.z + Math.sin(a) * .03); W.add(m); drops.push({m, v: [Math.cos(a) * (.12 + i % 4 * .07), .75 + i % 5 * .16, Math.sin(a) * (.12 + i % 4 * .07)]})}}
  const miss = (w, F, n, up) => {if (F.hits.some(h => h[1] === 'r')) return 'Off the rim!'; const B = layout(n).filter((_, i) => up[i]), x = w.x / 1000, z = w.z / 1000, zs = B.map(b => b.z), xs = B.map(b => b.x); if (z < Math.min(...zs) - .09) return 'Short'; if (z > Math.max(...zs) + .09) return 'Long'; if (x < Math.min(...xs) - .09) return 'Wide left'; if (x > Math.max(...xs) + .09) return 'Wide right'; return 'So close'};
  async function one(seat, t, n, w) {const up = t.up.slice(), F = await toss(seat, n, up, w); if (dead) return; step(t, w.b); shout(w.b < 0 ? miss(w, F, n, up) : !t.left ? 'Last bowl!' : t.more ? 'Both in! Two more' : t.reb ? 'In! Keep going' : 'In!', w.b >= 0)}

  /* the other player's turn, played back from where they stood */
  async function fall(s, g) {if (g.by === me) return; const was = g.before, L = parse(g.d) || [], n = was.t[g.by].n, t = begin(was, g.by); set(was, g.by); shout(g.name + '\'s throw'); for (const w of L) {await new Promise(r => setTimeout(r, 420)); if (dead) return; await one(g.by, t, n, w)} await new Promise(r => setTimeout(r, 750))}
  function win(cells, won) {if (won !== undefined) shout(won ? 'You win!' : 'Soup\'s gone cold', won)}

  /* ---------- your turn ---------- */
  const api = {set: s => set(s), fall, win, onaim: null, own: true,
    turn(on, who) {me = who; if (!on) {live = false; if (!flying) crk.visible = false; dirty = 2; return} set(st); T = begin(st, me); moves = []; const d = draft.get(); if (d) for (const w of parse(d) || []) {if (T.done || !step(T, w.b)) break; moves.push(w)} if (moves.length) {lay(me, T.up, st.t[me].n); label()} if (T.done) {setTimeout(finish, 0); return} live = true; hold(me)},
    say() {if (!T) return ' '; if (T.reb) return T.all ? 'Rebuttal. Don\'t miss.' : 'Rebuttal! Clear the rest without missing.'; if (T.pair === 1) return T.hits ? 'One more. Sink it and you get two more.' : 'One more throw.'; return T.sank ? 'Two more throws.' : 'Two throws. Flick up from the cracker.'},
    dispose() {dead = true; junk.forEach(x => x.dispose?.()); R.dispose(); R.forceContextLoss?.(); ro.disconnect()}};
  function finish() {if (dead) return; live = false; crk.visible = false; commit(moves.map(w => `${w.x}_${w.z}_${w.b < 0 ? 'x' : w.b}`).join(','))}
  async function shoot(side, speed) {const n = st.t[me].n, [x, z] = aim({n, up: T.up}, side, speed), b = fly(n, T.up, x / 1000, z / 1000).sunk, w = {x, z, b}; live = false; moves.push(w); draft.set(moves.map(w => `${w.x}_${w.z}_${w.b < 0 ? 'x' : w.b}`).join(',')); await one(me, T, n, w); if (dead) return; if (T.done) {await new Promise(r => setTimeout(r, 500)); return finish()} live = true; hold(me); api.onaim?.()}

  /* ---------- the flick ---------- */
  const ray = new T3.Raycaster(), P2 = new T3.Vector2(), flat = new T3.Plane(new T3.Vector3(0, 1, 0), -S.tall), V = new T3.Vector3(); let pts = null, id = -1;
  /* the line your finger draws on the glass, carried onto the table */
  function sideOf(dx, dy) {const r = cv.getBoundingClientRect(), at = V.set(0, S.high, 0).project(cam), x0 = (at.x + 1) / 2 * r.width, y0 = (1 - at.y) / 2 * r.height, y1 = (1 - V.set(0, S.tall, -S.z).project(cam).y) / 2 * r.height, x1 = x0 + dx / -dy * (y0 - y1); P2.set(x1 / r.width * 2 - 1, 1 - y1 / r.height * 2); ray.setFromCamera(P2, cam); const q = ray.ray.intersectPlane(flat, V); return q ? q.x / -q.z : 0}
  cv.onpointerdown = e => {if (!live || pts) return; e.preventDefault(); id = e.pointerId; try {cv.setPointerCapture(id)} catch (x) {} pts = [[e.clientX, e.clientY, e.timeStamp]]};
  cv.onpointermove = e => {if (!pts || e.pointerId !== id) return; for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) pts.push([c.clientX, c.clientY, c.timeStamp || e.timeStamp]); const k = .0011, a = pts[0]; crk.position.set(Math.max(-.12, Math.min(.12, (e.clientX - a[0]) * k)), S.high + Math.max(-.05, Math.min(.1, (a[1] - e.clientY) * k)), 0); dirty = 2};
  const drop = () => {pts = null; if (live) hold(me)};
  cv.onpointercancel = drop;
  cv.onpointerup = e => {if (!pts || e.pointerId !== id) return; const L = pts; L.push([e.clientX, e.clientY, e.timeStamp]); pts = null; if (!live) return; const z = L[L.length - 1]; let i = L.length - 1; while (i > 0 && z[2] - L[i - 1][2] <= 110) i--; const a = L[i], dt = Math.max(16, z[2] - a[2]), dx = z[0] - a[0], dy = z[1] - a[1], v = Math.hypot(dx, dy) / dt * 1000; if (dy > -18 || v < 260 || Math.abs(dx) > -dy * 1.6) {hold(me); shout('Flick up'); return} shoot(sideOf(dx, dy), v)};

  /* ---------- drawing ---------- */
  function size() {const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; const tan = Math.max(.265, .17 / cam.aspect); cam.fov = 2 * Math.atan(tan) * 57.2958; cam.position.set(0, 1.95, 1.5); cam.lookAt(0, .12, -.98); cam.updateProjectionMatrix(); dirty = 2}
  const ro = new ResizeObserver(size); ro.observe(box); size(); let t0 = 0;
  (function loop(now = 0) {if (dead) return; requestAnimationFrame(loop); const dt = Math.min(.04, (now - t0) / 1000); t0 = now;
    if (drops.length) {drops = drops.filter(d => {d.v[1] -= 5 * dt; d.m.position.x += d.v[0] * dt; d.m.position.y += d.v[1] * dt; d.m.position.z += d.v[2] * dt; if (d.m.position.y > 0) return true; W.remove(d.m); return false}); dirty = 2}
    if (fade.length) {fade = fade.filter(f => {const k = (now - f.t) / 260; if (k < 0) return true; f.g.position.y = k * k * .5; f.g.scale.setScalar(Math.max(.001, 1 - k)); if (k < 1) return true; rackG.remove(f.g); return false}); dirty = 2}
    if (live && !pts && !reduce.matches) {crk.position.y = S.high + Math.sin(now / 420) * .006; dirty = 1}
    if (dirty > 0) {dirty--; R.render(W, cam)}})();
  return api}
