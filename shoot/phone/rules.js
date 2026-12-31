// The rules of each phone game, with no drawing in them, so a test can play them without a screen.
// The field is always 360 by 600, whatever the phone, so everyone gets the same board.
export const RANKS = ['Butterfingers', 'Warming Up', 'Kinda Okay', 'Decent Shot', 'Show-Off', 'Sharpshooter'];
export const W = 360, H = 600;
const NEED = [.65, .72, .79, .85, .9, .94]; // share of the crackers you have to hit to pass, by rank

export function dice(seed) {let a = seed >>> 0; const f = () => {a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296};
  return {f, range: (a, b) => a + (b - a) * f(), int: n => f() * n | 0, mix: list => {const l = [...list]; for (let i = l.length - 1; i > 0; i--) {const j = f() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]} return l}}}

class Drill {
  constructor(seed, level) {this.level = level; this.r = dice(seed); this.t = 0; this.lock = 0; this.score = 0; this.hits = 0; this.taps = 0; this.good = 0; this.over = false; this.on = () => {}}
  add(points, e) {this.score = Math.max(0, this.score + points); this.on({points, ...e})}
  get passed() {return this.hits >= this.need}
  end() {if (!this.over) {this.over = true; this.on({e: 'over'})}}
}

/* ---------- Number Run: numbered crackers on a tray, tapped in order ---------- */
export class Numbers extends Drill {
  static SPEC = {rounds: 4, size: 68, reach: 46, per: [1.3, 1.1, .96, .86, .78, .71], deal: .55, slide: .45, lock: .55, bumpFrom: 2};
  constructor(seed, level) {super(seed, level); const S = this.S = Numbers.SPEC; this.n = 9 + level; this.window = this.n * S.per[level]; this.total = S.rounds * this.n; this.need = Math.ceil(this.total * NEED[level]);
    this.boards = Array.from({length: S.rounds}, () => [this.lay(), this.lay()]); this.round = -1; this.deal()}
  lay() {const r = this.r, cells = r.mix([...Array(15).keys()]).slice(0, this.n); return cells.map(c => ({x: 74 + c % 3 * 106 + r.range(-13, 13), y: 178 + (c / 3 | 0) * 87 + r.range(-6, 6), a: r.range(-.22, .22)}))}
  deal() {this.round++; if (this.round >= this.S.rounds) {this.round = this.S.rounds - 1; return this.end()}
    this.next = 1; this.clock = this.window; this.wait = this.S.deal; this.bumped = false; this.since = 0; this.slide = 0;
    this.items = this.boards[this.round][0].map((p, i) => ({n: i + 1, ...p, ox: p.x, oy: p.y, oa: p.a, to: null, gone: false})); this.on({e: 'deal', round: this.round})}
  tick(dt) {if (this.over) return; this.t += dt; this.lock = Math.max(0, this.lock - dt); if (this.wait > 0) {this.wait -= dt; return}
    this.since += dt; this.clock -= dt;
    if (this.slide > 0) {this.slide = Math.max(0, this.slide - dt); const k = 1 - this.slide / this.S.slide, e = k * k * (3 - 2 * k); for (const i of this.items) if (i.to) {i.x = i.ox + (i.to.x - i.ox) * e; i.y = i.oy + (i.to.y - i.oy) * e; i.a = i.oa + (i.to.a - i.oa) * e}}
    if (this.clock <= 0) {this.on({e: 'time'}); this.deal()}}
  tap(x, y) {if (this.over || this.wait > 0) return; if (this.lock > 0) return this.on({e: 'locked', x, y}); this.taps++;
    let hit, near = this.S.reach; for (const i of this.items) {const d = Math.hypot(i.x - x, i.y - y); if (!i.gone && d < near) {near = d; hit = i}}
    if (!hit) return this.on({e: 'miss', x, y});
    if (hit.n !== this.next) {this.lock = this.S.lock; return this.add(-60, {e: 'wrong', x: hit.x, y: hit.y, it: hit})}
    this.hits++; this.good++; hit.gone = true; const quick = Math.round(60 * Math.max(0, 1 - this.since / 1.8)); this.since = 0; this.next++; this.add(80 + quick, {e: 'hit', x: hit.x, y: hit.y, it: hit, big: quick > 38, word: quick > 38 ? 'Quick' : ''});
    if (this.next > this.n) {const bonus = 150 + Math.round(this.clock * 40); this.add(bonus, {e: 'clear', x: 180, y: 330}); return this.deal()}
    if (this.level >= this.S.bumpFrom && !this.bumped && this.next > this.n / 2) {this.bumped = true; this.slide = this.S.slide; const to = this.boards[this.round][1]; this.items.forEach((i, k) => {i.ox = i.x; i.oy = i.y; i.oa = i.a; i.to = to[k]}); this.on({e: 'bump'})}}
}

/* ---------- Skeet: toasters throw crackers, tapped before the soup gets them ---------- */
export class Toaster extends Drill {
  static SPEC = {size: 66, reach: 48, from: 452, soup: 520, crackers: [20, 23, 26, 30, 34, 38], air: [1.95, 1.8, 1.66, 1.52, 1.4, 1.3], gap: [1.2, 1.08, .95, .82, .71, .62], butter: [0, .15, .2, .25, .3, .34], pair: [0, .15, .28, .4, .5, .6], top: .2, lock: .5, missLock: .2, tell: .32};
  constructor(seed, level) {super(seed, level); const S = this.S = Toaster.SPEC, r = this.r; this.total = S.crackers[level]; this.need = Math.ceil(this.total * NEED[level]); this.spots = level < 2 ? [92, 268] : [66, 180, 294];
    this.g = 8 * 320 / S.air[level] ** 2; this.items = []; let t = .9, left = this.total;
    const throwOne = (at, i, butter) => {const h = r.range(235, 322), v = Math.sqrt(2 * this.g * h), x0 = this.spots[i], end = (v + Math.sqrt(v * v + 2 * this.g * (S.soup - S.from))) / this.g, x1 = Math.min(318, Math.max(42, x0 + r.range(-150, 150))); this.items.push({at, i, butter, v, x0, vx: (x1 - x0) / end, end, spin: r.range(-3.2, 3.2), state: 'wait'})};
    while (left > 0) {const order = r.mix(this.spots.map((_, i) => i)), b = left < this.total - 1 && r.f() < S.butter[level]; throwOne(t, order[0], b); if (!b) left--;
      if (left > 0 && r.f() < S.pair[level]) {const b2 = !b && r.f() < S.butter[level]; throwOne(t + .16, order[1], b2); if (!b2) left--; t += .3}
      t += S.gap[level] * r.range(.88, 1.12)}
    this.length = Math.max(...this.items.map(i => i.at + i.end)) + .5; this.dropped = 0; this.streak = 0}
  where(i) {const t = this.t - i.at; return {x: i.x0 + i.vx * t, y: this.S.from - i.v * t + this.g * t * t / 2, a: i.spin * t, top: Math.abs(t - i.v / this.g) < this.S.top * this.S.air[this.level] / 2}}
  tick(dt) {if (this.over) return; this.t += dt; this.lock = Math.max(0, this.lock - dt);
    for (const i of this.items) {if (i.state === 'wait' && this.t >= i.at) {i.state = 'air'; this.on({e: 'throw', i: i.i, butter: i.butter})}
      if (i.state === 'air' && this.t >= i.at + i.end) {i.state = 'done'; const p = this.where(i); if (i.butter) this.on({e: 'plop', x: p.x, y: this.S.soup, butter: true}); else {this.dropped++; this.streak = 0; this.add(-40, {e: 'drop', x: p.x, y: this.S.soup})}}}
    if (this.t >= this.length) this.end()}
  tap(x, y) {if (this.over) return; if (this.lock > 0) return this.on({e: 'locked', x, y}); this.taps++;
    let hit, at, near = this.S.reach; for (const i of this.items) if (i.state === 'air') {const p = this.where(i), d = Math.hypot(p.x - x, p.y - y) + (i.butter ? 8 : 0); if (d < near) {near = d; hit = i; at = p}}
    if (!hit) {this.lock = this.S.missLock; this.streak = 0; return this.on({e: 'miss', x, y})}
    hit.state = 'done'; if (hit.butter) {this.lock = this.S.lock; this.streak = 0; return this.add(-120, {e: 'wrong', x: at.x, y: at.y, it: hit, a: at.a})}
    this.hits++; this.good++; this.streak++; this.add(at.top ? 180 : 80, {e: 'hit', x: at.x, y: at.y, a: at.a, big: at.top, word: at.top ? 'Top shot' : ''})}
}

export const GAMES = {
  numbers: {name: 'Number Run', make: Numbers, blurb: 'Tap the crackers in order. Fast.', how: ['Start at 1 and tap up from there.', 'A wrong number costs points and locks you out for a moment.', 'Clear a tray early and the time left turns into points.'], twist: [, , 'New: somebody keeps bumping the tray.'], unit: 'crackers'},
  toaster: {name: 'Skeet', make: Toaster, blurb: 'Pop the crackers before the soup gets them.', how: ['The toasters throw crackers. Tap them before they land in the soup.', 'Tap one right at the top of its throw for more than double.', 'Tapping thin air locks you out for a blink, so no mashing.'], twist: [, 'New: butter. Don\'t shoot the butter.', 'New: a third toaster.'], unit: 'crackers'}
};
