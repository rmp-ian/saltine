/* CRACKER POOL, 8-ball. Ian's picks: 8-ball, shoot until you miss, a short guide line, pull the breadstick back for power,
   and after a scratch the cue cracker goes behind the line, where crackers behind the line can't be hit.
   Cracker 0 is the cue, 1 to 7 are plain, 8 is burnt, 9 to 15 are seeded. The table is 1 wide and 1.72 long, with the line at 1.29.
   A turn is its shots, then where everything ended up: "<shot>,<shot>;<places>". A shot is the aim (3), the power (2), what the cue hit first (1), what went in, and "@" and a place if the cue was moved.
   The roll only uses + - * / and square roots, so both phones see the same thing. Results are saved too, so changing the dials never changes an old match. */
export const SPEC = {W: 1, L: 1.72, r: .036, line: 1.29, foot: .46,
  top: 4.8, slow: .2, drag: .2,            /* hardest shot, how crackers slow down */
  rail: .82, hit: .95, follow: .1,         /* bounce off a rail, off each other, and how much the cue keeps rolling */
  corner: .108, side: .082                 /* how wide the pockets are */
};
const S = SPEC, HL = S.L / 2, QN = 11664, U = 2000, p36 = (n, l) => n.toString(36).padStart(l, '0'), un = s => parseInt(s, 36), spot3 = v => p36(Math.round(v * U) + 200, 3), back3 = w => (un(w) - 200) / U;
export const POCKETS = [[-.012, -.012, .073], [1.012, -.012, .073], [-.04, HL, .06], [1.04, HL, .06], [-.012, S.L + .012, .073], [1.012, S.L + .012, .073]];
const TIPS = [[S.corner, 0], [1 - S.corner, 0], [S.corner, S.L], [1 - S.corner, S.L], ...[0, 1].flatMap(x => [[x, S.corner], [x, HL - S.side], [x, HL + S.side], [x, S.L - S.corner]])];
const onSide = y => y > S.corner && y < HL - S.side || y > HL + S.side && y < S.L - S.corner, onEnd = x => x > S.corner && x < 1 - S.corner;
/* a direction as a whole number, so it saves exactly. Built without sines, which differ between phones */
export function dirOf(a) {const q = Math.floor(a / QN), t = a % QN / QN, m = 1 + t * t, c = (1 - t * t) / m, s = 2 * t / m; return q === 0 ? [c, s] : q === 1 ? [-s, c] : q === 2 ? [-c, -s] : [s, -c]}
export function toAim(x, y) {const m = Math.sqrt(x * x + y * y) || 1; x /= m; y /= m; let q = 0; while (!(x > 0 && y >= 0) && q < 3) {[x, y] = [y, -x]; q++} return (q * QN + Math.round(y / (1 + x) * QN)) % (4 * QN)}
export const snap = v => Math.round(v * U) / U;
const hash = n => {n = (n ^ 61 ^ n >>> 16) + (n << 3) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return (n ^ n >>> 15) >>> 0};

/* roll it. film keeps every other step (120 a second) for drawing */
export function roll(balls, a, power, film) {const n = 16, X = [], Y = [], VX = Array(n).fill(0), VY = Array(n).fill(0), on = [], r = S.r, d2 = 4 * r * r, dt = 1 / 240, reel = film ? [] : null, pots = [], hits = []; for (let i = 0; i < n; i++) {on[i] = !!balls[i]; X[i] = on[i] ? balls[i][0] : 0; Y[i] = on[i] ? balls[i][1] : 0}
  const [ux, uy] = dirOf(a), v0 = S.top * (.05 + .95 * (power / 100) * (.35 + .65 * power / 100)); VX[0] = ux * v0; VY[0] = uy * v0; let first = -1, crossed = Y[0] <= S.line, k = 0, firstCrossed = true, rails = 0;
  for (; k < 3600; k++) {let any = false;
    for (let i = 0; i < n; i++) {if (!on[i]) continue; let vx = VX[i], vy = VY[i]; if (!vx && !vy) continue; const sp = Math.sqrt(vx * vx + vy * vy), ns = sp - (S.slow + S.drag * sp) * dt; if (ns <= 0) {VX[i] = VY[i] = 0; continue} any = true; vx *= ns / sp; vy *= ns / sp; let x = X[i] + vx * dt, y = Y[i] + vy * dt;
      if (x < .14 || x > .86 || y < .14 || y > S.L - .14) {let hit = 0; if (x < r && vx < 0 && onSide(y)) {x = r; hit = -vx; vx *= -S.rail} else if (x > 1 - r && vx > 0 && onSide(y)) {x = 1 - r; hit = vx; vx *= -S.rail} if (y < r && vy < 0 && onEnd(x)) {y = r; hit = -vy; vy *= -S.rail} else if (y > S.L - r && vy > 0 && onEnd(x)) {y = S.L - r; hit = vy; vy *= -S.rail}
        for (const [tx, ty] of TIPS) {const dx = x - tx, dy = y - ty, q = dx * dx + dy * dy; if (q >= r * r || q === 0) continue; const m = Math.sqrt(q), nx = dx / m, ny = dy / m, v = vx * nx + vy * ny; x = tx + nx * r; y = ty + ny * r; if (v < 0) {vx -= (1 + S.rail) * v * nx; vy -= (1 + S.rail) * v * ny; hit = -v}}
        let down = -1; for (let p = 0; p < 6; p++) {const dx = x - POCKETS[p][0], dy = y - POCKETS[p][1]; if (dx * dx + dy * dy < POCKETS[p][2] * POCKETS[p][2]) down = p} if (down < 0 && (x < -.05 || x > 1.05 || y < -.05 || y > S.L + .05)) down = (y > S.L * .75 ? 4 : y > S.L * .25 ? 2 : 0) + (x > .5 ? 1 : 0);
        if (down >= 0) {on[i] = false; VX[i] = VY[i] = 0; X[i] = x; Y[i] = y; pots.push({i, p: down, k}); hits.push([k, 'p', sp]); continue} if (hit > .12) {hits.push([k, 'r', hit]); rails++}}
      X[i] = x; Y[i] = y; VX[i] = vx; VY[i] = vy; if (i === 0 && y <= S.line) crossed = true}
    if (!any) break;
    for (let i = 0; i < n; i++) {if (!on[i]) continue; for (let j = i + 1; j < n; j++) {if (!on[j] || !VX[i] && !VY[i] && !VX[j] && !VY[j]) continue; const dx = X[j] - X[i], dy = Y[j] - Y[i], q = dx * dx + dy * dy; if (q >= d2 || q === 0) continue; const m = Math.sqrt(q), nx = dx / m, ny = dy / m, push = (2 * r - m) / 2; X[i] -= nx * push; Y[i] -= ny * push; X[j] += nx * push; Y[j] += ny * push; const v = (VX[i] - VX[j]) * nx + (VY[i] - VY[j]) * ny; if (v <= 0) continue;
      const c = v * (1 + S.hit) / 2, keep = i === 0 ? (VX[0] * nx + VY[0] * ny) * S.follow : 0; VX[i] += (keep - c) * nx; VY[i] += (keep - c) * ny; VX[j] += c * nx; VY[j] += c * ny; if (i === 0 && first < 0) {first = j; firstCrossed = crossed} if (v > .05) hits.push([k, 'c', v])}}
    if (film && k % 2 === 0) for (let i = 0; i < n; i++) reel.push(X[i], Y[i])}
  return {first, blocked: first >= 0 && !firstCrossed && balls[first][1] > S.line, pots, hits, steps: k, reel, rails, end: X.map((x, i) => on[i] ? [snap(x), snap(Y[i])] : null)}}

export const kindOf = i => i === 0 ? -1 : i < 8 ? 0 : i > 8 ? 1 : 8, leftOf = (b, g) => b.filter((p, i) => p && i && kindOf(i) === g).length;
export const free = (b, x, y, skip = 0) => b.every((p, i) => !p || i === skip || (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y) >= 4 * S.r * S.r + 1e-6);
/* somewhere legal behind the line, as near as possible to where it's wanted */
export function behind(b, x, y) {const cx = v => Math.max(S.r + .004, Math.min(1 - S.r - .004, v)), cy = v => Math.max(S.line + .001, Math.min(S.L - S.r - .004, v)); x = snap(cx(x)); y = snap(cy(y)); if (free(b, x, y)) return [x, y]; let best = null, bd = 9; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 18; j++) {const px = snap(cx(i / 40)), py = snap(cy(S.line + j * .022)), d = (px - x) * (px - x) + (py - y) * (py - y); if (d < bd && free(b, px, py)) {bd = d; best = [px, py]}} return best}

/* one person's turn, shot by shot */
export const begin = (st, seat) => ({b: st.b.slice(), seat, grp: st.grp, hand: st.hand, brk: st.brk, shots: 0, sank: [], done: false, win: -1, why: '', foul: ''});
/* what the shooter is after: 0 plain, 1 seeded, 8 the burnt one, -1 anything */
export const goal = T => {if (T.grp < 0) return -1; const g = T.seat ? 1 - T.grp : T.grp; return leftOf(T.b, g) ? g : 8};
export function step(T, first, pots, end) {if (T.done) return false; const want = goal(T), open = T.grp < 0, scratch = pots.includes(0), eight = pots.includes(8), objs = pots.filter(i => i && i !== 8); for (const i of pots) if (i && !T.b[i]) return false; T.shots++;
  T.foul = scratch ? 'scratch' : first < 0 ? 'nothing' : T.brk ? '' : open ? first === 8 ? 'wrong' : '' : (want === 8 ? first !== 8 : kindOf(first) !== want) ? 'wrong' : '';
  T.b = end ? end.slice() : T.b.map((p, i) => pots.includes(i) ? null : p); let spot = eight && T.brk;
  if (eight && !T.brk) {T.done = true; T.win = !T.foul && want === 8 ? T.seat : 1 - T.seat; T.why = T.win === T.seat ? 'eight' : T.foul === 'scratch' && want === 8 ? 'eightscratch' : 'early'; return true}
  if (spot && end) {let y = S.foot; while (!free(T.b, .5, y, 8) && y > .05) y -= .01; T.b[8] = [.5, snap(y)]} else if (spot) T.b[8] = [.5, S.foot];
  T.sank.push(...objs); if (open && !T.brk && !T.foul && objs.length) {const g = kindOf(objs[0]); T.grp = T.seat ? 1 - g : g; T.took = g}
  const mine = T.seat ? 1 - T.grp : T.grp, good = !T.foul && objs.some(i => T.grp < 0 || kindOf(i) === mine); T.brk = false; T.hand = scratch; if (!good) T.done = true; return true}

export const writeShot = s => p36(s.a, 3) + p36(s.p, 2) + (s.first < 0 ? 'x' : s.first.toString(16)) + s.pots.map(i => i.toString(16)).join('') + (s.at ? '@' + spot3(s.at[0]) + spot3(s.at[1]) : '');
export const write = (L, b) => L.map(writeShot).join(',') + ';' + b.map(p => p ? spot3(p[0]) + spot3(p[1]) : 'zzzzzz').join('');
export function read(d) {const [a, z] = String(d).split(';'); if (!/^([0-9a-z]{6}){16}$/.test(z || '')) return null; const L = a.split(',').map(w => /^([0-9a-z]{3})([0-9a-z]{2})([0-9a-fx])([0-9a-f]*)(?:@([0-9a-z]{3})([0-9a-z]{3}))?$/.exec(w)); if (!L.every(Boolean)) return null;
  return {L: L.map(m => ({a: un(m[1]) % (4 * QN), p: Math.min(100, un(m[2])), first: m[3] === 'x' ? -1 : parseInt(m[3], 16), pots: [...m[4]].map(c => parseInt(c, 16)), at: m[5] ? [back3(m[5]), back3(m[6])] : null})), b: z.match(/.{6}/g).map(w => w === 'zzzzzz' ? null : [back3(w.slice(0, 3)), back3(w.slice(3))])}}

export const opts = o => {o = +o | 0; return o > 0 && o < 10000 ? o : 1}, seed = () => 1 + Math.floor(Math.random() * 9998);
export const rules = {
  start(o, r = 0) {const sd = opts(o) + r * 10007, rnd = k => hash(sd * 131 + k * 17) % 1000 / 1000, b = Array(16).fill(null), d = 2 * S.r + .0008, spots = []; for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) spots.push([.5 + (j - i / 2) * d, S.foot - i * d * .8661]);
    const rest = [2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15, 1, 9].slice(0, 12).concat(); for (let i = rest.length - 1; i > 0; i--) {const j = Math.floor(rnd(i) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]} const flip = rnd(50) < .5; spots.forEach(([x, y], i) => {const w = i === 4 ? 8 : i === 10 ? (flip ? 1 : 9) : i === 14 ? (flip ? 9 : 1) : rest.pop(); b[w] = [snap(x), snap(y)]}); b[0] = [.5, 1.42]; return {b, grp: -1, hand: true, brk: true, win: -1, last: null}},
  play(st, seat, d) {const R = read(d); if (!R) return null; const T = begin(st, seat); for (const s of R.L) if (!step(T, s.first, s.pots)) return null; if (!T.done) return null; for (let i = 1; i < 16; i++) if (!R.b[i] !== !T.b[i]) return null; return {b: R.b, grp: T.grp, hand: T.hand, brk: false, win: T.win, last: {seat, sank: T.sank.length, foul: T.foul, why: T.why, grp: T.grp}}},
  over: s => s.win >= 0 ? {win: s.win, cells: []} : null
};
export const NAMES = ['plain', 'seeded'];
export const tell = (s, them) => {const l = s.last, g = l.grp < 0 ? -1 : l.seat ? l.grp : 1 - l.grp; return (l.sank ? `I sank ${l.sank}. ` : '') + (l.foul === 'scratch' ? 'I scratched, so the cue cracker is yours behind the line. ' : l.sank ? '' : 'I didn\'t sink any. ') + (g >= 0 ? `You're ${NAMES[g]}. ` : 'The table\'s still open. ') + `Your turn, ${them}.`};
