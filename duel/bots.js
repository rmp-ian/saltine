/* DUELING CRACKERS: the bots. Each one takes the board as a player would see it and gives back a turn, the same string a person's turn makes.
   Level 1 is easy, 2 medium, 3 hard. They aim with shaky hands instead of being told where to miss, and the Soup Battle bot never looks at your fleet. */
import * as pong from './pong-rules.js?v=1';
import * as hoops from './hoops-rules.js?v=1';
import * as derby from './derby-rules.js?v=1';
import * as sea from './sea.js?v=1';
const N = () => {let s = 0; for (let i = 0; i < 12; i++) s += Math.random(); return s - 6}, any = a => a[Math.random() * a.length | 0];
/* the dials: how shaky each bot is */
export const DIAL = {
  four: [{look: 1, slip: .3}, {look: 3, slip: .08}, {look: 6, slip: 0}],
  pong: [[.25, .065], [.17, .045], [.11, .03]],
  sea: [{chase: .55, smart: 0}, {chase: 1, smart: 0}, {chase: 1, smart: 1}],
  hoops: [[.24, .062, 75], [.17, .045, 45], [.11, .03, 25]],
  derby: [[80, 25], [55, 10], [38, 0]]
};

/* ---------- four in a row: look ahead a few drops ---------- */
const LINES = (() => {const L = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {const l = [0, 1, 2, 3].map(k => [c + a * k, r + b * k]); if (l.every(([x, y]) => x < 7 && y >= 0 && y < 6)) L.push(l.map(([x, y]) => y * 7 + x))} return L})(), BY = [...Array(42)].map((_, i) => LINES.filter(l => l.includes(i)));
const row = (b, c) => {for (let r = 5; r >= 0; r--) if (b[r * 7 + c] < 0) return r * 7 + c; return -1}, wins = (b, i) => BY[i].some(l => l.every(k => b[k] === b[i])), ORDER = [3, 2, 4, 1, 5, 0, 6];
const worth = (b, me) => {let s = 0; for (const l of LINES) {let a = 0, o = 0; for (const k of l) {if (b[k] === me) a++; else if (b[k] >= 0) o++} if (!o) s += [0, 1, 5, 22, 0][a]; else if (!a) s -= [0, 1, 5, 22, 0][o]} return s};
function search(b, who, depth, lo, hi) {if (!depth) return worth(b, who); let best = -1e9, moved = false; for (const c of ORDER) {const i = row(b, c); if (i < 0) continue; moved = true; b[i] = who; const v = wins(b, i) ? 10000 + depth : -search(b, 1 - who, depth - 1, -hi, -lo); b[i] = -1; if (v > best) best = v; if (best > lo) lo = best; if (lo >= hi) break} return moved ? best : 0}
function four(st, me, d) {const open = ORDER.filter(c => row(st.b, c) >= 0); if (Math.random() < d.slip) return String(any(open)); const b = st.b.slice(); let best = -1e9, picks = []; for (const c of open) {const i = row(b, c); b[i] = me; const v = wins(b, i) ? 1e6 : -search(b, 1 - me, d.look - 1, -1e9, 1e9); b[i] = -1; if (v > best) {best = v; picks = [c]} else if (v === best) picks.push(c)} return String(st.n < 2 ? any(picks.concat(3)) : any(picks))}

/* ---------- soup pong: aim for the middle of the crowd ---------- */
function pongTurn(st, me, [es, ea]) {const T = pong.begin(st, me), n = st.t[me].n, B = pong.layout(n), L = [], S = pong.SPEC; while (!T.done) {const c = B.map((b, i) => T.up[i] ? B.reduce((s, q, j) => s + (T.up[j] && Math.hypot(q.x - b.x, q.z - b.z) < .24), 0) : -1), t = B[c.indexOf(Math.max(...c))], [x, z] = pong.aim({n, up: T.up}, t.x / t.z + N() * ea, S.mid * Math.exp((t.z - S.z) / S.feel + N() * es)), hit = pong.fly(n, T.up, x / 1000, z / 1000).sunk; L.push(`${x}_${z}_${hit < 0 ? 'x' : hit}`); pong.step(T, hit)} return L.join(',')}

/* ---------- soup battle: only uses what's been hit, missed and sunk ---------- */
function seaTurn(st, me, d) {const n = st.n, S = st.s[me], F = st.f[1 - me], hide = st.f[me] ? '' : sea.pack(sea.shuffle(n)); if (!F) return hide;
  const len = sea.FLEET[n], own = F.map((h, i) => sea.cells(n, h, len[i])), down = own.map(c => c.every(x => S.includes(x))), hits = S.filter(c => own.some((o, i) => !down[i] && o.includes(c))), dead = new Set(S.filter(c => !hits.includes(c))), open = [...Array(n * n).keys()].filter(c => !S.includes(c));
  const near = []; for (const c of hits) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {const a = c % n + x, b = (c / n | 0) + y; if (a < 0 || b < 0 || a >= n || b >= n || S.includes(b * n + a)) continue; near.push(b * n + a); const p = c % n - x, q = (c / n | 0) - y; if (p >= 0 && q >= 0 && p < n && q < n && hits.includes(q * n + p)) for (let k = 0; k < 8; k++) near.push(b * n + a)}
  let shot; if (near.length && Math.random() < d.chase && !d.smart) shot = any(near); else if (d.smart) {/* count every way the ships still afloat could lie */ const w = Array(n * n).fill(0); len.forEach((l, i) => {if (down[i]) return; for (let c = 0; c < n * n; c++) for (const v of [0, 1]) {const s = sea.cells(n, {c, d: v}, l); if (!s || s.some(x => dead.has(x))) continue; const over = s.filter(x => hits.includes(x)).length, g = 1 + over * over * 40; if (hits.length && !over) continue; for (const x of s) w[x] += g}}); const top = Math.max(...open.map(c => w[c])); shot = any(open.filter(c => w[c] === top))} else {const even = open.filter(c => (c % n + (c / n | 0)) % 2 === 0); shot = any(d.chase === 1 && even.length ? even : open)}
  return hide ? hide + ';' + shot : String(shot)}

/* ---------- the two against the clock ---------- */
function hoopsTurn(st, me, [es, ea, lag]) {const S = hoops.SPEC, L = []; let t = 60 + (Math.random() * 50 | 0), i = 0; while (t <= hoops.END && L.length < S.most) {const h = hoops.hoopAt(st, t + 120 * S.time, i), [x, z] = hoops.aim(st, t, i, h.x / h.z + N() * ea, S.mid * Math.exp((h.z - S.z) / S.feel + N() * es)), f = hoops.fly(st, t, i, x / 1000, z / 1000); L.push({t, x, z, made: f.made >= 0}); t += (st.mode === 3 ? f.steps + 30 : S.gap) + Math.round(lag * (.5 + Math.random())); i++} return hoops.write(L)}
function derbyTurn(st, me, [ms, slow]) {const hard = {plain: 1, fast: 1.25, slow: 1.15, curve: 1.1, wild: 1.2}, L = []; for (let i = 0; i < 10; i++) {const p = derby.pitch(st.seed, i); L.push(derby.swing(st.seed, i, Math.max(6, Math.round(p.air + derby.SPEC.best + slow * .12 + N() * ms * .12 * hard[p.kind]))))} return derby.write(L)}

export const turn = (game, level, st, seat) => ({four, pong: pongTurn, sea: seaTurn, hoops: hoopsTurn, derby: derbyTurn})[game](st, seat, DIAL[game][level - 1]);
