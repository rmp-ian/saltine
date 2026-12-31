/* CRACKER HOOPS, the rules and the flight. Ian's picks: 45 seconds each, watch the other player's turn, three modes, a plain basketball hoop.
   A turn is "H" and 8 letters a shot: when it left (3), across (2), how far (2), and 1 if it went in. Time is in steps of 1/120 of a second.
   Like Soup Pong, the flight sticks to + - * / and square roots, so every phone shows the same bounce. */
export const SPEC = {
  secs: 45, gap: 78, most: 70,                 /* length, shortest wait between shots (in steps), most shots a turn can hold */
  x: 0, y: .95, z: 1.65, R: .13, r: .05,      /* the regular hoop, its rim, the cracker's size */
  high: .3, time: 1, g: 5.6,                   /* where the cracker starts, how long it flies to the rim, gravity */
  board: {w: .29, lo: -.04, hi: .37, back: .04}, wall: 2.75,
  sweep: .36, lap: 4.6, late: 1.5,             /* moving: how far, seconds for a full trip, how much faster in the last 15 */
  mid: 1500, feel: 1, help: .1, reach: .24,   /* the flick, same idea as Soup Pong */
  bounce: .5, glass: .5
};
export const END = SPEC.secs * 120, MODES = ['Regular', 'Moving', 'Changing'];
export const opts = o => {o = +o | 0; return o >= 10000 && o < 40000 ? o : 10000 * (o >= 1 && o <= 3 ? o : 1)}, modeOf = o => opts(o) / 10000 | 0;
const hash = n => {n = (n ^ 61 ^ n >>> 16) + (n << 3) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return (n ^ n >>> 15) >>> 0};
/* where the hoop is. i is which shot this is, for the changing hoop */
export function hoopAt(c, t, i) {const S = SPEC; if (c.mode === 2) {const late = END - 1800, w = (t <= late ? t : late + (t - late) * S.late) / (S.lap * 120), p = w - Math.floor(w), u = p < .25 ? p * 4 : p < .75 ? 2 - p * 4 : p * 4 - 4; return {x: S.sweep * u * (1.5 - .5 * u * u), y: S.y, z: S.z}}
  if (c.mode === 3 && i > 0) {const h = k => hash(c.seed * 977 + i * 31 + k) % 1000 / 1000; return {x: -.4 + .8 * h(1), y: .72 + .4 * h(2), z: 1.3 + .7 * h(3)}} return {x: S.x, y: S.y, z: S.z}}
const p36 = (n, l) => n.toString(36).padStart(l, '0');
export const write = L => 'H' + L.map(s => p36(s.t, 3) + p36(s.x + 648, 2) + p36((s.z - 700) / 2, 2) + (s.made ? 1 : 0)).join('');
export const read = d => /^H([0-9a-z]{7}[01])*$/.test(d) ? (d.slice(1).match(/.{8}/g) || []).map(w => ({t: parseInt(w.slice(0, 3), 36), x: parseInt(w.slice(3, 5), 36) - 648, z: parseInt(w.slice(5, 7), 36) * 2 + 700, made: w[7] === '1'})) : null;
export const points = L => L.filter(s => s.made).length;

export const rules = {
  start: (o, r = 0) => ({mode: modeOf(o), seed: opts(o) % 10000 + r * 7, runs: [null, null], last: null}),
  play(st, seat, d) {const L = read(String(d)); if (!L || st.runs[seat] || L.length > SPEC.most) return null; let was = -SPEC.gap; for (const s of L) {if (s.t - was < SPEC.gap || s.t > END) return null; was = s.t} const runs = st.runs.slice(); runs[seat] = L; return {...st, runs, last: {seat, made: points(L), shots: L.length}}},
  over(s) {if (!s.runs[0] || !s.runs[1]) return null; const [a, b] = s.runs.map(points); return {win: a > b ? 0 : b > a ? 1 : -1, cells: []}}
};
export const tell = (s, them) => `I made ${s.last.made} in ${SPEC.secs} seconds. Beat that, ${them}.`;
const SAY = ['The hoop stays put.', 'The hoop slides side to side.', 'The hoop jumps to a new spot after every shot.'];
export const setup = {name: 'Hoop', picks: MODES.map((m, i) => [(i + 1) * 10000, m]), opts: o => modeOf(o) * 10000, seed: o => modeOf(o) * 10000 + (Math.random() * 1400 | 0), say: o => `${SPEC.secs} seconds each. ${SAY[modeOf(o) - 1]}`};

/* the whole flight of one shot: its path at 120 steps a second, when it dropped through, and what it touched */
export function fly(c, t, i, x, z) {const S = SPEC, B = S.board, dt = 1 / 120, path = [], hits = [], T = S.time, h0 = hoopAt(c, t, i); let px = 0, py = S.high, pz = 0, vx = x / T, vz = z / T, vy = S.g * T / 2 + (h0.y - S.high) / T, made = -1, clean = true, stop = 400;
  for (let k = 0; k < stop; k++) {const h = hoopAt(c, t + k, i), oy = py; vy -= S.g * dt; px += vx * dt; py += vy * dt; pz += vz * dt;
    if (made < 0) {const dx = px - h.x, dz = pz - h.z, q = Math.sqrt(dx * dx + dz * dz), ry = py - h.y;
      if (oy >= h.y && py < h.y && q < S.R - .015) {made = k; vx *= .25; vz *= .25; vy *= .55; stop = Math.min(400, k + 70)}
      else {const u = q || 1e-6, ex = dx - dx / u * S.R, ez = dz - dz / u * S.R, m = Math.sqrt(ex * ex + ry * ry + ez * ez) || 1e-6;
        if (m < S.r) {const nx = ex / m, ny = ry / m, nz = ez / m, v = vx * nx + vy * ny + vz * nz; px += nx * (S.r - m); py += ny * (S.r - m); pz += nz * (S.r - m); if (v < 0) {vx -= (1 + S.bounce) * v * nx; vy -= (1 + S.bounce) * v * ny; vz -= (1 + S.bounce) * v * nz; clean = false; if (v < -.25) hits.push([k, 'r', -v])}}
        const zb = h.z + S.R + B.back; if (vz > 0 && pz + S.r > zb && pz - vz * dt < zb && px - h.x < B.w + .02 && px - h.x > -B.w - .02 && ry > B.lo - .02 && ry < B.hi + .02) {pz = zb - S.r; hits.push([k, 'b', vz]); vz *= -S.glass; clean = false}}}
    if (pz > S.wall - S.r && vz > 0) {pz = S.wall - S.r; vz *= -.4}
    if (py < S.r) {py = S.r; if (vy < -.5) hits.push([k, 'f', -vy]); vy *= -.45; vx *= .8; vz *= .8; stop = Math.min(stop, k + 45)}
    path.push(px, py, pz)}
  return {path, made, hits, clean, steps: path.length / 3}}

/* a flick becomes a spot at the height of the rim */
export function aim(c, t, i, side, speed) {const S = SPEC; let z = Math.max(.7, Math.min(3, S.z + S.feel * Math.log(speed / S.mid))), x = side * z; const h = hoopAt(c, t + 120 * S.time, i), q = Math.hypot(h.x - x, h.z - z); if (q < S.reach) {x += (h.x - x) * S.help; z += (h.z - z) * S.help} return [Math.max(-648, Math.min(647, Math.round(x * 1000))), 700 + 2 * Math.round((z * 1000 - 700) / 2)]}
