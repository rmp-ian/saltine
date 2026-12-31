/* SOUP PONG, the rules and the throw. Ian's picks: flick up, 6 or 10 bowls, two crackers a turn, sink both and get two more, and a rebuttal after the winning shot.
   A turn is every throw in it, like "12_1980_4,-60_2210_x": where the cracker was headed (across, away, in thousandths) and the bowl it sank, or x.
   The flight only uses + - * / and square roots, which come out the same on every phone, so both players see the same bounce. */
export const SPEC = {
  z: 2, gap: .225, R: .1, tall: .1, r: .036,      /* where the middle of the rack is, how far apart the bowls are, bowl size, cracker size */
  high: .3, time: .84, g: 5.6, wide: .72, end: 2.75, /* start height, flight time, gravity, half the table's width, its far end */
  help: .12, reach: .17,                          /* a throw landing within reach of a bowl is nudged this much of the way to it */
  mid: 1500, feel: 1, near: .7, far: 3.1,       /* flick speed that reaches the middle, how much faster means farther, limits */
  rim: .42, table: .5, overtime: 3
};
const ROWS = {10: 4, 6: 3, 3: 2, 1: 1};
export const layout = n => {const rows = ROWS[n], out = [], dz = SPEC.gap * .866; for (let i = 0; i < rows; i++) for (let j = 0; j <= i; j++) out.push({x: (j - i / 2) * SPEC.gap, z: SPEC.z + (i - (rows - 1) / 2) * dz}); return out};
const rack = n => ({n, up: Array(n).fill(true)}), count = t => t.up.filter(Boolean).length;
export const opts = o => +o === 10 ? 10 : 6;

export const tell = (s, them) => {const l = s.last; return l.tie ? `I tied it up on the rebuttal. Overtime, ${SPEC.overtime} bowls each. Your turn, ${them}.` : s.reb ? `I sank your last bowl. You get a rebuttal, ${them}.` : (l.sank ? `I sank ${l.sank}. ` : 'I missed everything. ') + `${l.left} to go. Your turn, ${them}.`};

/* one person's turn, throw by throw */
export const begin = (st, seat) => ({up: st.t[seat].up.slice(), left: count(st.t[seat]), reb: st.reb, pair: 0, hits: 0, all: 0, sank: 0, more: false, done: false});
export function step(T, b) {if (T.done || b >= 0 && !T.up[b]) return false; T.all++; T.more = false; if (b >= 0) {T.up[b] = false; T.left--; T.sank++}
  if (!T.left) T.done = true; else if (T.reb) T.done = b < 0; else {T.pair++; if (b >= 0) T.hits++; if (T.pair === 2) {if (T.hits === 2) {T.pair = T.hits = 0; T.more = true} else T.done = true}} return true}
export const parse = d => {const L = String(d).split(',').map(s => /^(-?\d{1,4})_(\d{1,4})_(\d|x)$/.exec(s)); return L.every(Boolean) ? L.map(m => ({x: +m[1], z: +m[2], b: m[3] === 'x' ? -1 : +m[3]})) : null};

export const rules = {
  start: o => ({t: [rack(opts(o)), rack(opts(o))], reb: false, ot: 0, win: -1, last: null}),
  play(st, seat, d) {const L = parse(d); if (!L) return null; const T = begin(st, seat); for (const w of L) if (!step(T, w.b)) return null; if (!T.done) return null;
    const t = st.t.slice(), s = {t, reb: false, ot: st.ot, win: -1, last: {seat, sank: T.sank, reb: st.reb, left: T.left, tie: false}}; t[seat] = {n: st.t[seat].n, up: T.up};
    if (st.reb) {if (T.left) s.win = 1 - seat; else {s.ot++; s.last.tie = true; t[0] = rack(SPEC.overtime); t[1] = rack(SPEC.overtime)}}
    else if (!T.left) s.reb = true; else if (T.left < t[seat].n && ROWS[T.left]) t[seat] = rack(T.left); /* tidy up at 6, 3 and 1 */
    return s},
  over: s => s.win >= 0 ? {win: s.win, cells: []} : null
};

/* the flight. up says which bowls are standing. Gives the path at 120 steps a second, the bowl it sank (or -1) and what it touched */
export function fly(n, up, x, z) {const S = SPEC, B = layout(n), dt = 1 / 120, path = [], hits = []; let px = 0, py = S.high, pz = 0, vx = x / S.time, vz = z / S.time, vy = S.g * S.time / 2 + (S.tall - S.high) / S.time, sunk = -1, spot = null, still = 0;
  for (let k = 0; k < 420; k++) {vy -= S.g * dt; px += vx * dt; py += vy * dt; pz += vz * dt; path.push(px, py, pz);
    if (py < S.r && py > -.05 && px < S.wide && px > -S.wide && pz < S.end && pz > -.3) {py = S.r; if (vy < 0) {if (vy < -.35) hits.push([k, 't', -vy]); vy *= -S.table; vx *= .72; vz *= .72; spot ??= {x: px, z: pz, k}; if (vy < .25) {vy = 0; if (++still > 30) break}}}
    for (let i = 0; i < n; i++) {if (!up[i]) continue; const dx = px - B[i].x, dz = pz - B[i].z, q = Math.sqrt(dx * dx + dz * dz); if (q > S.R + S.r || py > S.tall + S.r) continue;
      if (q < S.R - .012 && py < S.tall - .012) {sunk = i; break}
      if (py >= S.tall - .02) {/* the rim */ const u = q || 1e-6, ex = dx - dx / u * S.R, ez = dz - dz / u * S.R, ey = py - S.tall, m = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6; if (m >= S.r) continue; const nx = ex / m, ny = ey / m, nz = ez / m, v = vx * nx + vy * ny + vz * nz; px += nx * (S.r - m); py += ny * (S.r - m); pz += nz * (S.r - m); if (v < 0) {vx -= (1 + S.rim) * v * nx; vy -= (1 + S.rim) * v * ny; vz -= (1 + S.rim) * v * nz; if (v < -.3) hits.push([k, 'r', -v])}}
      else {/* the side */ const wall = S.R * (.6 + .4 * py / S.tall) + S.r; if (q >= wall || q < S.R - .012) continue; const nx = dx / q, nz = dz / q, v = vx * nx + vz * nz; px += nx * (wall - q); pz += nz * (wall - q); if (v < 0) {vx -= 1.4 * v * nx; vz -= 1.4 * v * nz; if (v < -.3) hits.push([k, 'r', -v])}}}
    if (sunk >= 0 || py < -.7) break}
  return {path, sunk, hits, spot}}

/* a flick (which way, in table terms, and how fast in points a second) becomes a place to land */
export function aim(st, side, speed) {const S = SPEC, B = layout(st.n); let z = Math.max(S.near, Math.min(S.far, S.z + S.feel * Math.log(speed / S.mid))), x = Math.max(-1, Math.min(1, side * z)), best = null, d = S.reach;
  B.forEach((b, i) => {if (!st.up[i]) return; const q = Math.hypot(b.x - x, b.z - z); if (q < d) {d = q; best = b}}); if (best) {x += (best.x - x) * S.help; z += (best.z - z) * S.help} return [Math.round(x * 1000), Math.round(z * 1000)]}
