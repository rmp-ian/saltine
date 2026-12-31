/* CRACKER ALLEY, skeeball. Ian's picks: nine crackers each, the Soup Pong flick, rings from 10 to 50 and two tiny corner rings worth 100, and you watch each other's turn.
   A turn is "T" and 7 letters a cracker: where it left the ramp (2), where it was headed across (2) and up the board (2), and which ring took it (1, a place in VALUE, or 0 for too short). The first night's turns were "S" and 5, with no ramp spot.
   The board is its own flat world: x across, v up the slope, z off the surface. Like the others, the roll only uses + - * / and square roots. */
export const SPEC = {
  balls: 9, r: .034, half: .38, top: 1.02,        /* crackers each, their size, half the board's width, how far up it goes */
  v0: -.07, z0: .212, time: .52, g: 3.96,         /* where the ramp lets go, seconds to land, how hard the slope pulls */
  wall: .05, thick: .008, bounce: .32, rim: .45,  /* ring height and thickness, bounce off the board and off the rings */
  mid: 1330, up: .47, feel: .68, soft: .5,       /* flick power: the middling speed, where it lands, how much speed matters, and how much too-hard counts */
  help: .08, help100: .16, reach: .16, reachBack: 1.95, lip: 1.75
};
/* value, middle, size. The big ones share a top, so a cracker always rolls down to the hole at the bottom of the ring it's in.
   The 10 is the slot along the bottom: anything that reaches the board and rolls off is worth 10. Falling short is worth nothing */
export const RINGS = [{n: 10, open: true}, {n: 20, x: 0, v: .37, R: .27}, {n: 30, x: 0, v: .455, R: .185}, {n: 40, x: 0, v: .555, R: .085, cup: true}, {n: 50, x: 0, v: .765, R: .076, cup: true}, {n: 100, x: -.305, v: .885, R: .057, cup: true, low: .034}, {n: 100, x: .305, v: .885, R: .057, cup: true, low: .034}];
export const VALUE = [0, 10, 20, 30, 40, 50, 100, 100];
const S = SPEC;
export const holeOf = q => q.cup ? {x: q.x, v: q.v, R: q.R} : {x: q.x, v: q.v - q.R + .058, R: .05};

/* the flight off the ramp and the roll down the board. Gives the path at 120 steps a second, the ring (a place in VALUE), and what it touched */
export function roll(x1, v1, x0 = x1 * .72) {const dt = 1 / 240, path = [], hits = [], T = S.time, r = S.r; let near = false, x = x0, v = S.v0, z = S.z0, vx = (x1 - x) / T, vv = (v1 - v) / T + S.g * T / 2, vz = (r - z) / T + S.g * T / 2, got = -1, k = 0, still = 0, ox = 9, ov = 9;
  for (; k < 2400; k++) {vv -= S.g * dt; vz -= S.g * dt; x += vx * dt; v += vv * dt; z += vz * dt;
    if (z < r) {z = r; if (vz < -.25) hits.push([k, 'b', -vz]); vz = vz < -.12 ? -vz * S.bounce : 0; const f = 1 - 1.1 * dt; vx *= f; vv *= f}
    if (x < r - S.half) {x = r - S.half; if (vx < -.1) hits.push([k, 'w', -vx]); vx *= -.5} else if (x > S.half - r) {x = S.half - r; if (vx > .1) hits.push([k, 'w', vx]); vx *= -.5} if (v > S.top - r) {v = S.top - r; if (vv > .1) hits.push([k, 'w', vv]); vv *= -.4}
    for (const q of RINGS) {if (q.open) continue; const dx = x - q.x, dv = v - q.v, d = Math.sqrt(dx * dx + dv * dv) || 1e-6; if (d < q.R - r - .03 || d > q.R + r + .03) continue; if (q.n === 100 && d < q.R + .004) near = true; const ux = dx / d, uv = dv / d, out = d - q.R, h = q.low || S.wall, dz = z > h ? z - h : 0, m = Math.sqrt(out * out + dz * dz), reach = r + S.thick; if (m >= reach) continue; const nr = m > 1e-6 ? out / m : 1, nz = m > 1e-6 ? dz / m : 0, push = reach - m; x += ux * nr * push; v += uv * nr * push; z += nz * push; const s = (vx * ux + vv * uv) * nr + vz * nz; if (s < 0) {const j = (1 + S.rim) * s; vx -= j * ux * nr; vv -= j * uv * nr; vz -= j * nz; if (s < -.12) hits.push([k, 'r', -s])}}
    if (z < S.wall + .035) for (let i = RINGS.length - 1; i > 0 && got < 0; i--) {if (RINGS[i].cup ? vz > 0 || z > (RINGS[i].low || S.wall) + .035 : z > S.wall) continue; const h = holeOf(RINGS[i]), dx = x - h.x, dv = v - h.v; if (dx * dx + dv * dv < (h.R - .012) * (h.R - .012)) got = i + 1}
    if (k % 2 === 0) path.push(x, v, z); if (got >= 0) break; if (v < -.05 && z < .12 || v < -.2) {got = v1 >= .03 ? 1 : 0; break}
    /* wedged on top of a ring: tip it toward the middle */
    if (k % 60 === 59) {if (Math.abs(x - ox) + Math.abs(v - ov) < .006 && z < .2) vx += (x < 0 ? 1 : -1) * (.25 + still++ * .1); ox = x; ov = v}}
  if (got < 0) {got = 1; for (let i = 1; i < RINGS.length; i++) {const q = RINGS[i], dx = x - q.x, dv = v - q.v; if (dx * dx + dv * dv < q.R * q.R) got = i + 1}}
  return {path, got, hits, near: near && VALUE[got] < 100, steps: path.length / 3, last: k, x, v}}

/* a flick becomes a spot on the board */
export const away = v => S.reachBack + v * .7071;
const TOP = .885; export const height = speed => {const v = S.up + S.feel * Math.log(speed / S.mid); return Math.max(0, Math.min(1.1, v > TOP ? TOP + (v - TOP) * S.soft : v))}, speedFor = v => S.mid * Math.exp(((v > TOP ? TOP + (v - TOP) / S.soft : v) - S.up) / S.feel);
/* a cracker let go at (px, d) on the lane and headed for (x, v). Close to a cup it gets a nudge, a bigger one for the 100s */
export function aim(x, v, px = 0, d = 0) {let best = null, m = S.reach; for (const q of RINGS) {if (!q.cup) continue; const e = Math.hypot(q.x - x, q.v - v); if (e < m) {m = e; best = q}} if (best) {const h = best.n === 100 ? S.help100 : S.help; x += (best.x - x) * h; v += (best.v - v) * h}
  x = Math.max(-.5, Math.min(.5, x)); const e = S.half - S.r, x0 = Math.max(-e, Math.min(e, px + (x - px) * (S.lip - d) / (away(v) - d))); return {x: Math.round(x * 1000), v: Math.round(v * 1000), x0: Math.round(x0 * 1000)}}
export const send = s => roll(s.x / 1000, s.v / 1000, s.x0 / 1000);

const p36 = (n, l) => n.toString(36).padStart(l, '0');
export const write = L => 'T' + L.map(s => p36(s.x0 + 648, 2) + p36(s.x + 648, 2) + p36(s.v, 2) + s.got).join('');
const num = (w, i) => parseInt(w.slice(i, i + 2), 36);
export const read = d => /^T([0-9a-z]{6}[0-7]){0,9}$/.test(d) ? (d.slice(1).match(/.{7}/g) || []).map(w => ({x: num(w, 2) - 648, v: num(w, 4), x0: num(w, 0) - 648, got: +w[6]})) : /^S([0-9a-z]{4}[0-7]){0,9}$/.test(d) ? (d.slice(1).match(/.{5}/g) || []).map(w => ({x0: Math.round((num(w, 0) - 648) * .72), x: num(w, 0) - 648, v: num(w, 2), got: +w[4]})) : null;
export const points = L => L.reduce((n, s) => n + VALUE[s.got], 0), count = (L, n) => L.filter(s => VALUE[s.got] === n).length;
export const rules = {
  start: () => ({runs: [null, null], last: null}),
  play(st, seat, d) {const L = read(String(d)); if (!L || L.length !== S.balls || st.runs[seat]) return null; const runs = st.runs.slice(); runs[seat] = L; return {runs, last: {seat, points: points(L), big: count(L, 100)}}},
  /* most points, then most hundreds, then most fifties */
  over(s) {const [a, b] = s.runs; if (!a || !b) return null; const w = points(a) - points(b) || count(a, 100) - count(b, 100) || count(a, 50) - count(b, 50); return {win: w > 0 ? 0 : w < 0 ? 1 : -1, cells: []}}
};
export const tell = (s, them) => `I rolled ${s.last.points}${s.last.big ? ` with ${s.last.big === 1 ? 'a hundred' : s.last.big + ' hundreds'}` : ''}. Beat that, ${them}.`;
