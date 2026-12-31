/* BREADSTICK DERBY, the rules and the pitches. Ian's picks: 10 pitches, tap to swing, hit +1, foul -1, home run +2, distance breaks ties, watch each other's turn.
   A turn is "D" and 5 letters a pitch: when they swung after the ball left the hand (2, or zz for no swing), what happened (1), and how far in feet (2). Time is in steps of 1/120 of a second. */
export const SPEC = {
  pitches: 10, best: 1,               /* the perfect tap is this many steps after the ball crosses the plate, to allow for the screen's lag */
  homer: 3, hit: 7, foul: 12,         /* how many steps early or late still counts. 1 step is 8 thousandths of a second */
  fence: 360, foot: .11               /* feet to the fence, and the size of a foot on the field */
};
export const KINDS = {plain: 'Straight one', fast: 'Fastball', slow: 'Floater', curve: 'Curveball', wild: 'Wobbler'}, WORTH = {H: 2, h: 1, f: -1, m: 0};
const hash = n => {n = (n ^ 61 ^ n >>> 16) + (n << 3) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return (n ^ n >>> 15) >>> 0}, rnd = (s, i, k) => hash(s * 911 + i * 37 + k * 7 + 5) % 1000 / 1000;
/* pitch i: the wind-up, how long it's in the air, and how it moves. Later ones are faster and stranger. Both players get the same ten */
export function pitch(seed, i) {const q = k => rnd(seed, i, k), pool = i < 2 ? ['plain'] : i < 4 ? ['fast', 'slow'] : i < 7 ? ['fast', 'slow', 'curve', 'plain'] : ['fast', 'slow', 'curve', 'wild', 'wild'], kind = pool[Math.floor(q(1) * pool.length)], hurry = i > 6 ? .92 : 1, side = q(2) < .5 ? -1 : 1;
  const base = {plain: 82, fast: 60, slow: 128, curve: 92, wild: 88}[kind]; return {kind, wind: 100 + Math.floor(q(3) * 60), air: Math.round((base + q(4) * 8) * hurry), x: (q(5) - .5) * .3, y: .85 + q(6) * .3, bend: kind === 'curve' ? side * (1 + q(7) * .5) : 0, lob: kind === 'slow' ? 1.7 : kind === 'curve' ? .5 : .15, wob: kind === 'wild' ? side * .42 : 0}}
/* what a swing does. e is how early (minus) or late (plus) it was */
export function swing(seed, i, tick) {const S = SPEC, e = tick - pitch(seed, i).air - S.best, a = Math.abs(e), v = Math.floor(rnd(seed, i, 9 + a) * 40), r = a <= S.homer ? 'H' : a <= S.hit ? 'h' : a <= S.foul ? 'f' : 'm'; return {s: tick, r, d: r === 'H' ? 465 - a * 25 + v % 24 : r === 'h' ? 330 - (a - S.homer) * 45 + v : r === 'f' ? 110 + v * 2 : 0}}
export const late = (seed, i, w) => w.s < 0 ? 0 : w.s - pitch(seed, i).air - SPEC.best;
const p36 = (n, l) => n.toString(36).padStart(l, '0');
export const write = L => 'D' + L.map(w => (w.s < 0 ? 'zz' : p36(w.s, 2)) + w.r + p36(w.d, 2)).join('');
export const read = d => /^D([0-9a-z]{2}[Hhfm][0-9a-z]{2}){0,10}$/.test(d) ? (d.slice(1).match(/.{5}/g) || []).map(w => ({s: w.slice(0, 2) === 'zz' ? -1 : parseInt(w.slice(0, 2), 36), r: w[2], d: parseInt(w.slice(3), 36)})) : null;
export const points = L => L.reduce((n, w) => n + WORTH[w.r], 0), feet = L => L.reduce((n, w) => n + (w.r === 'H' || w.r === 'h' ? w.d : 0), 0), homers = L => L.filter(w => w.r === 'H').length;
export const opts = o => {o = +o | 0; return o > 0 && o < 10000 ? o : 1};
export const rules = {
  start: (o, r = 0) => ({seed: opts(o) + r * 10007, runs: [null, null], last: null}),
  play(st, seat, d) {const L = read(String(d)); if (!L || L.length !== SPEC.pitches || st.runs[seat]) return null; const runs = st.runs.slice(); runs[seat] = L; return {...st, runs, last: {seat, points: points(L), homers: homers(L)}}},
  over(s) {if (!s.runs[0] || !s.runs[1]) return null; const [a, b] = s.runs, p = points(a) - points(b) || feet(a) - feet(b); return {win: p > 0 ? 0 : p < 0 ? 1 : -1, cells: []}}
};
export const tell = (s, them) => `I scored ${s.last.points} with ${s.last.homers} home run${s.last.homers === 1 ? '' : 's'}. Beat that, ${them}.`;
export const seed = () => 1 + Math.floor(Math.random() * 9998);
