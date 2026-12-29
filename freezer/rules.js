/* FREEZER BURN: the rules. No drawing in here, so simulate.js can play it without a screen.
   Everything you'd tune is in SPEC, PADS and LADDER.
   The camp sits at 0,0. On screen, -x-z is up, +x-z is right. */
(root => {
const SPEC = {
  world: 26,                       // half the width of the freezer
  goods: {b: {name: 'Broccoli', price: 3}, n: {name: 'Nuggets', price: 7}, f: {name: 'Fish sticks', price: 13}, i: {name: 'Ice cream', price: 24}},
  me: {speed: 4.6, boots: .42, bag: 40, bagUp: 35, blades: 2, reach: 1.55, reachUp: .13, magnet: 3.4, waste: .16},
  tree: {hp: 3, gives: 4, back: 26}, block: {hp: 26, gives: 9, back: 16}, tub: {hp: 60, gives: 9, back: 16},
  herd: {n: 16, hp: 7, gives: 4, back: 9},
  fire: {max: 100, calm: .3, wave: 1.25, perShelf: .07, broc: 2.6},
  wave: {calm: 80, warn: 9, len: 26, first: 55, slowdown: 6},   // seconds; slowdown: the wave number stops counting after this many on one shelf
  bite: {n: 3, perWave: .6, perShelf: 1.8, hp: 4.5, hpWave: .06, hpShelf: 1.5, speed: 1.7, hit: 2.8, hitShelf: 1.22, every: .9, salt: 2, melt: .06, full: 7},
  wall: {hp: 45, up: 1.65, fix: 7},
  tower: {range: 8.5, dmg: 3, every: .95, up: 1.55},
  help: {speed: 3.2, load: 14, every: .5, dmg: 2, mend: 9},
  shop: {every: .6, want: 4, wantShelf: 1.5, most: 400},
  cold: {out: 24, perShelf: .16, warm: 3},
  /* staying on one shelf: every wave past wave.slowdown is worse than the last, up to `most` steps */
  linger: {most: 10, n: .7, hp: .07, dmg: .05, fuel: .035},
  /* what you've built draws a crowd: extra frostbites per step of gear */
  crowd: .32,
  /* the one that comes when a stretch of ladder is finished. Its health is a base plus this many seconds of your own firepower. */
  boss: {hp: [0, 110, 400, 900, 1800], secs: 15, speed: .95, r: 1.55, dmg: 5, kids: 7, full: 18, salt: 60, linger: .06},
  /* what coming back with a save code costs */
  toll: {salt: .2, walls: .6, fuel: 22, wave: 20}
};
/* What you can buy. Save codes depend on this order: only add to the end. at: where the pad is. cost: one price per level. shelf: when it shows up. after: what has to exist first. */
const PADS = {
  camp:  {at: [0, 0], goods: {b: 30}, name: 'Make camp'},
  nug:   {at: [3, 5], cost: [40], shelf: 1, name: 'Nugget stand'},
  blade: {at: [5, -1.4], cost: [25, 55, 110, 200, 420, 800, 1400, 2400, 3900, 6200, 9500], shelf: 1, name: 'More blades'},
  bag:   {at: [5, 1.2], cost: [60, 160, 420, 1000, 2200, 4200, 7500], shelf: 1, after: 'nug', name: 'Bigger pack'},
  boots: {at: [2.4, -2.9], cost: [90, 300, 900, 2400, 5500], shelf: 1, after: 'nug', name: 'Better boots'},
  wall:  {at: [-1.6, -3.2], cost: [120, 420, 1200, 3200, 7000], shelf: 1, after: 't0', name: 'Thicker walls'},
  t0:    {at: [-2.4, -5.6], cost: [70], shelf: 1, after: 'nug', name: 'Toothpick launcher'},
  t1:    {at: [-5.6, -2.4], cost: [130], shelf: 1, after: 't0', name: 'Toothpick launcher'},
  t2:    {at: [5.4, -5.6], cost: [260], shelf: 1, after: 't1', name: 'Toothpick launcher'},
  t3:    {at: [-5.6, 4], cost: [420], shelf: 1, after: 't2', name: 'Toothpick launcher'},
  t4:    {at: [11.4, -5.6], cost: [700], shelf: 2, name: 'Toothpick launcher'},
  t5:    {at: [11.6, .6], cost: [1000], shelf: 2, after: 't4', name: 'Toothpick launcher'},
  t6:    {at: [-11.4, -5.6], cost: [1900], shelf: 3, name: 'Toothpick launcher'},
  t7:    {at: [-11.6, 4], cost: [2600], shelf: 3, after: 't6', name: 'Toothpick launcher'},
  aim:   {at: [-3.7, -1.2], cost: [350, 1000, 2600, 5500, 9500], shelf: 1, after: 't1', name: 'Sharper toothpicks'},
  chop:  {at: [-4.4, 1.6], cost: [80, 500, 1800], shelf: 1, after: 'nug', name: 'Hire a chopper'},
  hunt:  {at: [2.6, 2.6], cost: [150, 750, 2400], shelf: 1, after: 'chop', name: 'Hire a hunter'},
  mend:  {at: [-2, 2.6], cost: [240, 1500], shelf: 1, after: 'hunt', name: 'Hire a wall mender'},
  fish:  {at: [9.4, 5], cost: [250], shelf: 2, name: 'Fish stick stand'},
  fisher:{at: [9, 1.4], cost: [500, 1600, 4000], shelf: 2, after: 'fish', name: 'Hire a fish miner'},
  cream: {at: [-9.4, 5], cost: [600], shelf: 3, name: 'Ice cream stand'},
  scoop: {at: [-9, 1.4], cost: [1500, 3600, 7000], shelf: 3, after: 'cream', name: 'Hire a scooper'}
};
/* The way out: one stretch of ladder per shelf. */
const LADDER = [null, {b: 100, n: 60, s: 300}, {b: 200, n: 140, f: 90, s: 1800}, {b: 240, n: 170, f: 140, i: 80, s: 3200}, {b: 300, n: 240, f: 200, i: 160, s: 6000}];
const SHELVES = [null, 'The bottom shelf', 'The fish shelf', 'The ice cream shelf', 'The top shelf'];
const BOX = [null, [-7, 7], [-7, 13], [-13, 13], [-13, 13]], Z0 = -7, Z1 = 7;
const SHOPS = {b: {x: -3, pad: null}, n: {x: 3, pad: 'nug'}, f: {x: 9.4, pad: 'fish'}, i: {x: -9.4, pad: 'cream'}};
const LAD = [-3.95, -3.95], KIND = {chop: 'b', hunt: 'n', fisher: 'f', scoop: 'i'}, K = ['b', 'n', 'f', 'i'];
const rng = s => () => {s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Game {
  constructor(old, rand = Math.random) {
    this.R = rand; this.on = () => {}; this.t = 0; this.shelf = 0; this.lv = {}; this.paid = {}; this.ladder = {}; this.salt = 0; this.won = false; this.waves = 0; this.shelfWaves = 0; this.kills = 0; this.sold = 0;
    this.me = {x: 0, z: 4, vx: 0, vz: 0, a: 0, spin: 0, carry: {b: 0, n: 0, f: 0, i: 0}, cold: 0, ice: 0, safe: 0, still: 0};
    this.fuel = 70; this.phase = 'calm'; this.left = SPEC.wave.first; this.queue = []; this.foes = []; this.herd = []; this.drops = []; this.help = []; this.shots = []; this.segs = []; this.towers = []; this.shops = {};
    this.move = {x: 0, z: 0}; this.nodes = []; this.makeNodes(); this.raid = false; this.pull = 0; this.id = 0; this.tick = 0;
    for (let i = 0; i < SPEC.herd.n; i++) this.herd.push(this.nugget());
    if (old) this.load(old)}
  /* ---- the freezer ---- */
  makeNodes() {const r = rng(41), W = SPEC.world; for (let x = -W; x <= W; x += 1.75) for (let z = -W; z <= W; z += 1.75) {const px = x + (r() - .5) * .9, pz = z + (r() - .5) * .9, s = .85 + r() * .45; if (Math.hypot(px, pz - 1) < 6.4 || Math.hypot(px - 5, pz + 17) < 7.2 || Math.hypot(px - 20.5, pz - 1) < 5 || Math.hypot(px + 20.5, pz - 1) < 5) continue; this.nodes.push({k: 'b', x: px, z: pz, s, hp: SPEC.tree.hp, max: SPEC.tree.hp, r: .5, back: 0, hit: 0, need: 0})}
    for (const [k, sx, need, S] of [['f', 20.5, 2, SPEC.block], ['i', -20.5, 3, SPEC.tub]]) for (let i = 0; i < 7; i++) {const a = i * 1.047, d = i ? 2.9 : 0; this.nodes.push({k, x: sx + Math.cos(a) * d, z: 1 + Math.sin(a) * d, s: 1, hp: S.hp, max: S.hp, r: .85, back: 0, hit: 0, need})}
    this.grid = new Map; for (const n of this.nodes) {const g = this.cell(n.x, n.z); (this.grid.get(g) || this.grid.set(g, []).get(g)).push(n)}}
  cell(x, z) {return (Math.floor(x / 3) + 50) * 200 + Math.floor(z / 3) + 50}
  near(x, z, d, f) {for (let i = Math.floor((x - d) / 3); i <= Math.floor((x + d) / 3); i++) for (let j = Math.floor((z - d) / 3); j <= Math.floor((z + d) / 3); j++) {const L = this.grid.get((i + 50) * 200 + j + 50); if (L) for (const n of L) f(n)}}
  /* the camp clears its own ground, and a lane for each stand's line */
  clear() {if (!this.shelf) return; const [a, b] = BOX[this.shelf]; for (const n of this.nodes) n.gone = n.k === 'b' && ((n.x > a - 1.6 && n.x < b + 1.6 && n.z > Z0 - 1.6 && n.z < Z1 + 1) || (n.z > 6 && n.z < 20 && K.some(k => this.shops[k] && Math.abs(n.x - SHOPS[k].x) < 1.7)))}
  nugget() {const a = this.R() * 6.28, d = this.R() * 6; return {x: 5 + Math.cos(a) * d, z: -17 + Math.sin(a) * d, a: this.R() * 6, hp: SPEC.herd.hp, max: SPEC.herd.hp, hit: 0, back: 0, run: 0, tx: 5, tz: -17, wait: this.R() * 3, id: ++this.id || 1}}
  inside(p, m = 0) {if (!this.shelf) return false; const [a, b] = BOX[this.shelf]; return p.x > a - m && p.x < b + m && p.z > Z0 - m && p.z < Z1 + m}
  get box() {return BOX[this.shelf || 1]}
  wallMax() {return SPEC.wall.hp * SPEC.wall.up ** (this.lv.wall || 0) * (1 + .2 * (this.shelf - 1))}
  build() {const [a, b] = this.box, S = this.segs = [], add = (x, z, side, c) => S.push({x, z, side, gate: c === 0 || c === 2, hp: this.wallMax(), hit: 0}); for (let x = a + 1; x < b; x += 2) add(x, Z0, 'N', x); for (let z = Z0 + 1; z < Z1; z += 2) {add(a, z, 'W', z); add(b, z, 'E', z)}}
  get bag() {return SPEC.me.bag + SPEC.me.bagUp * (this.lv.bag || 0)}
  get blades() {return SPEC.me.blades + (this.lv.blade || 0)}
  get reach() {return SPEC.me.reach + SPEC.me.reachUp * (this.lv.blade || 0)}
  get load_() {const c = this.me.carry; return c.b + c.n + c.f + c.i}
  get out() {return this.shelf > 0 && this.fuel <= 0}
  get closed() {return this.out ? 'out' : this.raid ? 'raid' : ''}

  /* ---- pads ---- */
  cost(id) {const P = PADS[id], l = this.lv[id] || 0; return P.goods ? (l ? null : P.goods) : l < P.cost.length ? {s: P.cost[l]} : null}
  open(id) {const P = PADS[id]; if (id === 'camp') return this.shelf === 0; return this.shelf >= (P.shelf || 1) && !!this.cost(id) && (!P.after || this.lv[P.after] > 0)}
  pads() {return Object.keys(PADS).filter(i => this.open(i))}
  owed(id) {const c = id === 'ladder' ? LADDER[this.shelf] : this.cost(id), p = id === 'ladder' ? this.ladder : this.paid[id] || {}; const o = {}; for (const k in c) o[k] = c[k] - (p[k] || 0); return o}
  pay(id, dt) {const c = id === 'ladder' ? LADDER[this.shelf] : this.cost(id), p = id === 'ladder' ? this.ladder : this.paid[id] ??= {}, me = this.me, at = id === 'ladder' ? {x: LAD[0], z: LAD[1]} : {x: PADS[id].at[0], z: PADS[id].at[1]}; let done = true, gave = false;
    for (const k in c) {let o = c[k] - (p[k] || 0); if (o <= 0) continue; if (k === 's') {const v = Math.min(o, this.salt, Math.max(1, Math.ceil(c[k] * dt / 1.1))); if (v > 0) {this.salt -= v; p.s = (p.s || 0) + v; o -= v; gave = true; if (this.beat) this.on('fly', 's', me, at)}} else {this.owe = (this.owe || 0) + dt * 45; let v = Math.min(o, me.carry[k], Math.floor(this.owe)); if (v > 0) {this.owe = 0; me.carry[k] -= v; p[k] = (p[k] || 0) + v; o -= v; gave = true; this.on('fly', k, me, at)}} if (o > 0) done = false}
    if (gave) this.on('pay', id); if (done) {if (id === 'ladder') this.summon(); else {delete this.paid[id]; this.lv[id] = (this.lv[id] || 0) + 1; this.bought(id); this.on('buy', id, at)}}}
  bought(id) {if (id === 'camp') {this.shelf = 1; this.shops.b = this.shop('b'); this.build(); this.clear(); this.phase = 'calm'; this.left = SPEC.wave.first; this.fuel = 70}
    for (const k in SHOPS) if (SHOPS[k].pad === id) {this.shops[k] = this.shop(k); this.clear()}
    if (/^t\d$/.test(id)) this.towers.push(this.tower(id)); if (id === 'wall') for (const s of this.segs) s.hp = this.wallMax(); if (KIND[id] || id === 'mend') this.help.push(this.helper(id))}
  shop(k) {return {k, x: SHOPS[k].x, z: 5.4, stock: 0, salt: 0, t: 1, want: 3, shift: 0, n: 0}}
  tower(id) {return {id, x: PADS[id].at[0], z: PADS[id].at[1], t: 0, a: 0, kick: 0}}
  helper(job) {return {job, k: KIND[job], x: this.R() * 2 - 1, z: 2 + this.R(), a: 0, load: 0, t: 0, to: null, walk: 0, id: ++this.id}}
  /* how much you've built, and what it does per second */
  get gear() {const l = this.lv; return (l.blade || 0) + 1.5 * (l.aim || 0) + (l.wall || 0) + this.towers.length}
  get punch() {const T = SPEC.tower, b = this.lv.blade || 0; return (1 + .3 * b) * 1.25 / Math.max(.1, 1.25 / this.blades) + Math.min(4, this.towers.length) * .6 * T.dmg * T.up ** (this.lv.aim || 0) * (1 + .2 * (this.shelf - 1)) / T.every}
  get linger() {return Math.max(0, Math.min(SPEC.linger.most, this.shelfWaves - SPEC.wave.slowdown))}
  /* the ladder is done, but something heard you. Beat it to climb. */
  summon() {this.guard = true; this.wound = 1; this.on('guard'); if (this.phase === 'wave') this.spawn('boss'); else {this.phase = 'warn'; this.left = SPEC.wave.warn}}
  climb() {this.guard = this.beaten = false; this.shots = []; this.ladder = {}; this.on('climb', this.shelf); if (this.shelf === 4) {this.won = true; this.foes = []; this.queue = []; this.on('win'); return} this.shelf++; this.shelfWaves = 0; this.build(); this.clear(); this.foes = []; this.queue = []; this.raid = false; this.phase = 'calm'; this.left = SPEC.wave.calm + 25; this.fuel = SPEC.fire.max; const [a, b] = this.box; this.me.x = clamp(this.me.x, a + 1, b - 1)}

  /* ---- one moment of the game ---- */
  step(dt) {if (this.won) return; if (this.beaten) return this.climb(); this.t += dt; this.tick += dt; this.beat = false; if (this.tick > .05) {this.tick = 0; this.beat = true} this.stepMe(dt); this.stepCold(dt); this.stepShops(dt); this.stepHerd(dt); this.stepFoes(dt); this.stepTowers(dt); this.stepHelp(dt); this.stepDrops(dt);
    if (this.beat) for (const n of this.nodes) if (n.hp <= 0 && (n.back -= .05 + dt) <= 0) {n.hp = n.max; n.grow = 0}}
  stepMe(dt) {const m = this.me, S = SPEC.me; m.ice = Math.max(0, m.ice - dt); m.safe = Math.max(0, m.safe - dt); let sp = S.speed + S.boots * (this.lv.boots || 0); sp *= (1 - .42 * m.cold) * (this.out ? .8 : 1) * (m.ice ? 0 : 1); const l = Math.hypot(this.move.x, this.move.z), f = l > 1 ? 1 / l : 1; m.vx = this.move.x * f * sp; m.vz = this.move.z * f * sp; const ox = m.x, oz = m.z; m.x += m.vx * dt; m.z += m.vz * dt; const w = SPEC.world - .6; m.x = clamp(m.x, -w, w); m.z = clamp(m.z, -w, w); if (l > .05 && sp) {m.a = Math.atan2(m.vx, m.vz); m.still = 0} else m.still += dt;
    this.fence(m, ox, oz); this.near(m.x, m.z, 1.5, n => {if (n.gone || n.hp <= 0) return; const d = dist(n, m), q = n.r + .3; if (d < q && d > .001) {m.x += (m.x - n.x) / d * (q - d); m.z += (m.z - n.z) / d * (q - d)}});
    /* blades: everything in reach takes a hit, more often with more blades */
    const slow = 1 - .4 * m.cold, every = Math.max(.1, 1.25 / this.blades) / slow, dmg = 1 + .3 * (this.lv.blade || 0), R = this.reach; m.spin += dt * (3.6 + this.blades * .12) * slow * (m.ice ? 0 : 1); if (!m.ice) {
      this.near(m.x, m.z, R + 1, n => {n.hit -= 0; if (n.gone || n.hp <= 0 || n.need > this.shelf) return; if (dist(n, m) < R + n.r * .6 && this.t >= n.hit) {n.hit = this.t + every; n.shake = this.t; n.hp -= dmg; this.on('chop', n); if (n.hp <= 0) this.fell(n)}});
      for (const h of this.herd) if (h.hp > 0 && this.t >= h.hit && dist(h, m) < R + .5) {h.hit = this.t + every; this.hurtNug(h, dmg)}
      for (const e of this.foes) if (e.hp > 0 && this.t >= e.hit && dist(e, m) < R + e.r) {e.hit = this.t + every; this.hurtFoe(e, dmg * 1.25)}}
    if (this.shelf) {const c = m.carry;
      if (c.b && this.fuel < SPEC.fire.max - 2 && Math.hypot(m.x, m.z) < 2.3 && this.beat) {const v = Math.min(c.b, 2); c.b -= v; this.fuel = Math.min(SPEC.fire.max, this.fuel + v * SPEC.fire.broc); this.on('fly', 'b', m, {x: 0, z: 0}); this.on('stoke')}
      for (const k in this.shops) {const s = this.shops[k]; if (this.beat && c[k] && s.stock < SPEC.shop.most && Math.abs(m.x - s.x) < 1.25 && Math.abs(m.z - s.z) < 1.25) {const v = Math.min(c[k], 1 + Math.floor(c[k] / 25)); c[k] -= v; s.stock += v; this.on('fly', k, m, {x: s.x, z: 6.2}); this.on('stock')}
        if (s.salt && this.beat && Math.hypot(m.x - s.x - 1.9, m.z - 5.5) < 1.15) {const v = Math.min(s.salt, 2 + Math.floor(s.salt / 9)); s.salt -= v; this.salt += v; this.on('fly', 's', {x: s.x + 1.9, z: 5.5}, m); this.on('coin')}}
      /* mend a wall you're standing at, with broccoli */
      if (c.b && this.beat) {let best = null, bd = 1.7; for (const s of this.segs) if (s.hp < this.wallMax() - 1) {const d = dist(s, m); if (d < bd) {bd = d; best = s}} if (best && !this.foes.some(e => dist(e, best) < 1.1)) {c.b--; best.hp = Math.min(this.wallMax(), Math.max(0, best.hp) + SPEC.wall.fix * (1 + .4 * (this.lv.wall || 0))); this.on('fly', 'b', m, best); this.on('fix')}}}
    if (m.still > .16) {for (const id of this.pads()) {const [x, z] = PADS[id].at; if (Math.hypot(m.x - x, m.z - z) < .95) {this.pay(id, dt); break}} if (this.shelf && Math.hypot(m.x - LAD[0], m.z - LAD[1]) < 1.25 && !this.guard) this.pay('ladder', dt)}}
  fence(m, ox, oz) {if (!this.shelf) return; const [a, b] = this.box, g = .42, solid = s => s && s.hp > 0 && !s.gate; const seg = (side, c) => this.segs.find(s => s.side === side && Math.abs((side === 'N' ? s.x : s.z) - c) <= 1);
    if (m.x > a - g && m.x < b + g) {if (Math.abs(m.z - Z0) < g && solid(seg('N', clamp(m.x, a + .01, b - .01)))) m.z = oz < Z0 ? Z0 - g : Z0 + g; if (Math.abs(m.z - Z1) < g) m.z = oz > Z1 ? Z1 + g : Z1 - g}
    if (m.z > Z0 - g && m.z < Z1 + g) for (const [x, side] of [[a, 'W'], [b, 'E']]) if (Math.abs(m.x - x) < g && solid(seg(side, clamp(m.z, Z0 + .01, Z1 - .01)))) m.x = ox < x ? x - g : x + g}
  fell(n) {const S = n.k === 'b' ? SPEC.tree : n.k === 'f' ? SPEC.block : SPEC.tub; n.back = S.back * (.8 + this.R() * .5); this.on('fell', n); this.spill(n.k, this.yield(S.gives), n)}
  /* bigger blades waste less */
  yield(n) {return Math.round(n * (1 + SPEC.me.waste * (this.lv.blade || 0)))}
  hurtNug(h, d, by) {h.hp -= d; h.run = 1.1; h.shake = this.t; const a = Math.atan2(h.x - (by || this.me).x, h.z - (by || this.me).z) + (this.R() - .5); h.tx = h.x + Math.sin(a) * 3; h.tz = h.z + Math.cos(a) * 3; this.on('hitnug', h); if (h.hp <= 0) {h.back = SPEC.herd.back * (.7 + this.R() * .6); this.on('killnug', h); if (!by) this.spill('n', this.yield(SPEC.herd.gives), h)}}
  hurtFoe(e, d) {e.hp -= d; e.shake = this.t; if (e.hp <= 0 && !e.dead) {e.dead = true; this.kills++; if (e.kind === 'boss') this.beaten = true; this.on('killfoe', e); this.spill('s', e.salt, e)}}
  spill(k, n, at) {const each = Math.max(1, Math.ceil(n / 6)); for (; n > 0; n -= each) {const a = this.R() * 6.28, d = .4 + this.R() * 1.1; this.drops.push({k, n: Math.min(n, each), x: at.x, z: at.z, tx: at.x + Math.cos(a) * d, tz: at.z + Math.sin(a) * d, t: 0, id: ++this.id, got: false})} if (this.drops.length > 260) this.drops.splice(0, this.drops.length - 260)}
  stepDrops(dt) {const m = this.me; let room = this.bag - this.load_; for (const d of this.drops) {d.t += dt; if (d.t < .35) {const q = dt / .35; d.x += (d.tx - d.x) * Math.min(1, q * 2.4); d.z += (d.tz - d.z) * Math.min(1, q * 2.4); continue} const l = dist(d, m), can = d.k === 's' || room >= d.n; if (!d.got && can && l < SPEC.me.magnet) d.got = true; if (d.got) {if (!can) {d.got = false; continue} const v = dt * (9 + 12 * Math.min(1, d.t)); if (l < v + .3) {d.end = true; if (d.k === 's') this.salt += d.n; else {m.carry[d.k] += d.n; room -= d.n} this.on('get', d.k)} else {d.x += (m.x - d.x) / l * v; d.z += (m.z - d.z) / l * v}} else if (d.t > 45) d.end = true} this.drops = this.drops.filter(d => !d.end)}

  /* ---- the cold ---- */
  stepCold(dt) {if (!this.shelf) return; const F = SPEC.fire, W = SPEC.wave, B = SPEC.bite, m = this.me, wave = this.phase === 'wave', was = this.fuel;
    this.fuel = Math.max(0, this.fuel - dt * (wave ? F.wave : F.calm) * (1 + F.perShelf * (this.shelf - 1)) * (wave ? 1 + SPEC.linger.fuel * this.linger : 1)); if (was > 0 && !this.fuel) this.on('out');
    const home = this.inside(m); m.cold = clamp(m.cold + dt * (wave && !home ? (1 + SPEC.cold.perShelf * (this.shelf - 1)) / SPEC.cold.out : this.out ? (wave ? .03 : .008) : home ? -1 / SPEC.cold.warm : -.08), 0, 1);
    this.left -= dt; if (this.phase === 'calm' && this.left < W.warn) {this.phase = 'warn'; this.on('warn')}
    if (this.phase === 'warn' && this.left <= 0) {this.phase = 'wave'; this.left = W.len + 2 * this.shelf; this.waves++; if (!this.guard) this.shelfWaves++; const w = Math.min(W.slowdown, this.shelfWaves), s = this.shelf - 1, n = Math.min(32, Math.round(B.n + w * B.perWave + s * B.perShelf + this.gear * SPEC.crowd + this.linger * SPEC.linger.n)), big = Math.floor((s ? (w + s) / 3 : 0) + this.linger / 3); for (let i = 0; i < n; i++) this.queue.push([this.left - 1 - i / n * (this.left - 11), i < n - big ? (s && i % 4 === 3 ? 'fast' : 'bite') : 'big']); if (this.guard && !this.foes.some(e => e.kind === 'boss')) this.spawn('boss'); this.on('wave', this.waves)}
    if (this.phase === 'wave') {while (this.queue.length && this.queue[0][0] >= this.left) this.spawn(this.queue.shift()[1]); if (this.left <= 0) {this.phase = 'calm'; this.left = W.calm; this.queue = []; this.on('calm')}}}
  spawn(kind, near) {const B = SPEC.bite, s = this.shelf - 1, w = Math.min(SPEC.wave.slowdown, this.shelfWaves), hp = B.hp * B.hpShelf ** s * (1 + B.hpWave * w) * (1 + SPEC.linger.hp * this.linger), side = ['N', 'W', 'E'][Math.floor(this.R() * (this.shelf > 1 ? 3 : 2))], [a, b] = this.box, W = SPEC.world - 1, q = {bite: [1, 1, .42], fast: [.6, 1.7, .34], big: [5, .62, .95], boss: [1, 1, SPEC.boss.r]}[kind]; let x, z; if (side === 'N') {x = a + this.R() * (b - a); z = -W + 4 + this.R() * 3} else {z = Z0 + 1 + this.R() * 12; x = side === 'W' ? -W + 2 : W - 2; if (this.shelf === 1) x = -19} if (near) {x = near.x + this.R() * 2 - 1; z = near.z + this.R() * 2 - 1} const e = {kind, side, x, z, a: 0, hp: hp * q[0], max: hp * q[0], sp: B.speed * q[1], r: q[2], dmg: B.hit * B.hitShelf ** s * (1 + SPEC.linger.dmg * this.linger) * (kind === 'big' ? 3 : kind === 'fast' ? .7 : 1), t: this.R(), hit: 0, in: false, ate: 0, salt: Math.round(B.salt * (1 + s * 1.4) * (kind === 'big' ? 6 : 1)), id: ++this.id, chomp: 0}; if (near) e.side = near.side; if (kind === 'boss') {const X = SPEC.boss; e.hp = e.max = Math.round((X.hp[this.shelf] + this.punch * X.secs) * (1 + X.linger * this.linger)); e.hp *= this.wound ?? 1; e.sp = X.speed; e.dmg *= X.dmg; e.salt = X.salt * this.shelf ** 2; e.kids = X.kids} this.foes.push(e); this.on('spawn', e)}
  stepFoes(dt) {const m = this.me, B = SPEC.bite, was = this.raid; this.raid = false; for (const e of [...this.foes]) {if (e.dead) continue; const ox = e.x, oz = e.z; e.t -= dt; e.chomp = Math.max(0, e.chomp - dt * 4); if (e.kind === 'boss') {if ((e.kids -= dt) <= 0) {e.kids = SPEC.boss.kids; this.on('roar', e); if (this.foes.length < 34) for (let i = 0; i <= Math.ceil(this.shelf / 2); i++) this.spawn('bite', e)}} else if (this.phase !== 'wave') {e.hp -= e.max * B.melt * dt; if (e.hp <= 0) {e.dead = true; this.on('melt', e); continue}}
      e.in = this.inside(e, -.3); if (e.in) this.raid = true; let to, act = null, d = dist(e, m);
      if (d < 2 + e.r && !m.ice && !m.safe && this.inside(e) === this.inside(m)) {to = m; if (d < .75 + e.r) act = () => {m.ice = 1.3; m.safe = 4.5; const c = m.carry; for (const k of K) {const v = Math.floor(c[k] * .25); c[k] -= v; if (v) this.spill(k, v, m)} this.on('frozen')}}
      else if (!e.in) {let bd = 1e9; for (const s of this.segs) if (s.side === e.side) {const q = dist(s, e) - (s.hp <= 0 ? 5 : 0); if (q < bd) {bd = q; to = s}} if (to.hp > 0) {if (dist(e, to) < .85 + e.r) act = () => {to.hp -= e.dmg; to.hit = this.t; this.on('bitewall', to); if (to.hp <= 0) {to.hp = 0; this.on('break', to)}}} else to = {x: to.x * (e.side === 'N' ? 1 : .8), z: e.side === 'N' ? to.z + 1.4 : to.z}}
      else {let bd = Math.hypot(e.x, e.z) + 1; to = {x: 0, z: 0, fire: 1}; for (const k in this.shops) {const s = this.shops[k], q = dist(s, e); if (q < bd) {bd = q; to = s}} if (dist(e, to) < 1.15 + e.r) act = () => {if (to.fire) this.fuel = Math.max(0, this.fuel - 2.5); else {const v = Math.min(to.stock, Math.ceil(e.dmg)); to.stock -= v; to.salt -= Math.min(to.salt, Math.ceil(e.dmg / 2))} this.on('loot', to)}}
      const l = Math.max(.001, dist(e, to)); e.a = Math.atan2(to.x - e.x, to.z - e.z); if (act) {if (!e.set) {e.set = true; e.t = Math.max(e.t, to === m ? .5 : .3)} if (e.t <= 0) {e.t = B.every; e.chomp = 1; act(); if (e.in && to !== m && ++e.ate >= (e.kind === 'boss' ? SPEC.boss.full : B.full)) {e.dead = true; if (e.kind === 'boss') this.wound = Math.max(.08, e.hp / e.max); /* it comes back as hurt as it left */ this.on(e.kind === 'boss' ? 'left' : 'melt', e)}}} else {e.set = false; e.x += (to.x - e.x) / l * e.sp * dt; e.z += (to.z - e.z) / l * e.sp * dt}
      for (const o of this.foes) if (o !== e && !o.dead) {const q = dist(o, e), min = (o.r + e.r) * .85; if (q < min && q > .001) {e.x += (e.x - o.x) / q * (min - q) * .3; e.z += (e.z - o.z) / q * (min - q) * .3}}
      this.stopAtWall(e, ox, oz)}
    this.foes = this.foes.filter(e => !e.dead); if (this.raid && !was) this.on('raid'); if (!this.raid && was) this.on('safe')}
  /* nothing crosses a wall or a shut gate that's still standing */
  stopAtWall(e, ox, oz) {const was = this.inside({x: ox, z: oz}); if (was === this.inside(e)) return; let best = null, bd = 1e9; for (const s of this.segs) {const d = dist(s, e); if (d < bd) {bd = d; best = s}} const back = Math.max(oz, e.z) > Z1; if (back || (best && best.hp > 0)) {e.x = ox; e.z = oz}}
  stepTowers(dt) {const T = SPEC.tower, dmg = T.dmg * T.up ** (this.lv.aim || 0) * (1 + .2 * (this.shelf - 1)); for (const t of this.towers) {t.t -= dt; t.kick = Math.max(0, t.kick - dt * 5); let best = null, bd = T.range; for (const e of this.foes) {const d = dist(e, t); if (d < bd) {bd = d; best = e}} if (best) {t.a = Math.atan2(best.x - t.x, best.z - t.z); if (t.t <= 0 && !this.out) {t.t = T.every; t.kick = 1; this.shots.push({x: t.x, z: t.z, y: 2.3, e: best, dmg}); this.on('shoot', t)}}} for (const s of this.shots) {if (s.e.dead) {s.end = true; continue} const d = dist(s, s.e), v = 20 * dt; s.a = Math.atan2(s.e.x - s.x, s.e.z - s.z); if (d < v + .2) {s.end = true; this.hurtFoe(s.e, s.dmg)} else {s.y += (.45 - s.y) * v / d; s.x += (s.e.x - s.x) / d * v; s.z += (s.e.z - s.z) / d * v}} this.shots = this.shots.filter(s => !s.end)}

  /* ---- business ---- */
  stepShops(dt) {for (const k in this.shops) {const s = this.shops[k]; s.shift = Math.max(0, s.shift - dt * 2.2); if (this.closed) continue; s.t -= dt; if (s.t <= 0 && s.stock > 0) {const v = Math.min(s.stock, s.want), pay = v * SPEC.goods[k].price; s.stock -= v; s.salt += pay; this.sold += pay; s.t = SPEC.shop.every; s.want = Math.round((SPEC.shop.want + SPEC.shop.wantShelf * (this.shelf - 1)) * (.6 + this.R() * .8)); s.shift = 1; s.n++; this.on('fly', 's', {x: s.x, z: 7.6}, {x: s.x + 1.9, z: 5.5}); this.on('sale', s)}}}
  stepHerd(dt) {for (const h of this.herd) {if (h.hp <= 0) {if ((h.back -= dt) <= 0) {Object.assign(h, this.nugget(), {id: h.id}); h.grow = 0} continue} h.run -= dt; h.wait -= dt; if (h.wait <= 0 && h.run <= 0) {h.wait = 2 + this.R() * 4; const a = this.R() * 6.28, d = this.R() * 6; h.tx = 5 + Math.cos(a) * d; h.tz = -17 + Math.sin(a) * d} const d = Math.hypot(h.tx - h.x, h.tz - h.z), v = (h.run > 0 ? 2.3 : .7) * dt; h.moving = d > .2; if (h.moving) {h.x += (h.tx - h.x) / d * v; h.z += (h.tz - h.z) / d * v; h.a = Math.atan2(h.tx - h.x, h.tz - h.z)} h.z = Math.min(h.z, -9.2); for (const o of this.herd) if (o !== h && o.hp > 0) {const q = dist(o, h); if (q < 1.15 && q > .001) {h.x += (h.x - o.x) / q * (1.15 - q) * .15; h.z += (h.z - o.z) / q * (1.15 - q) * .15}}}}
  /* does a straight walk from p to q cut through the camp? */
  cuts(p, q, m) {const [a, b] = this.box; let lo = 0, hi = 1; for (const [s, d, l, r] of [[p.x, q.x - p.x, a - m, b + m], [p.z, q.z - p.z, Z0 - m, Z1 + m]]) {if (Math.abs(d) < 1e-6) {if (s <= l || s >= r) return false; continue} const u = (l - s) / d, v = (r - s) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v))} return hi - lo > 1e-4}
  /* outside: the shortest way around the walls. Returns [how far, the first place to head for] */
  around(p, q) {if (!this.cuts(p, q, .4)) return [dist(p, q), q]; const [a, b] = this.box, m = 1, C = [{x: a - m, z: Z0 - m}, {x: b + m, z: Z0 - m}, {x: b + m, z: Z1 + m}, {x: a - m, z: Z1 + m}]; let best = [1e9, q]; for (let i = 0; i < 4; i++) {if (this.cuts(p, C[i], .4)) continue; for (const way of [1, 3]) {let d = dist(p, C[i]), k = i; for (let n = 0; n < 4; n++) {if (!this.cuts(C[k], q, .4)) {d += dist(C[k], q); if (d < best[0]) best = [d, dist(p, C[i]) < .15 ? (k === i ? q : C[(i + way) % 4]) : C[i]]; break} const nx = (k + way) % 4; d += dist(C[k], C[nx]); k = nx}}} return best}
  /* walk toward something: around the walls, and in or out only by a gate or a hole. Once in a doorway, finish going through it. */
  go(h, to, dt) {const a = this.inside(h), b = this.inside(to), v = SPEC.help.speed * (this.out ? .4 : 1) * dt; let p = to;
    if (h.via && dist(h, h.via) < .15) h.via = null;
    if (h.via) p = h.via; else if (!this.shelf) p = to; else if (a !== b) {let bd = 1e9, door = null; for (const s of this.segs) if (s.gate || s.hp <= 0) {const n = s.side === 'N' ? [0, -1] : s.side === 'W' ? [-1, 0] : [1, 0], o = {x: s.x + n[0], z: s.z + n[1]}, i = {x: s.x - n[0], z: s.z - n[1]}, d = a ? dist(h, i) + this.around(o, to)[0] : this.around(h, o)[0] + dist(i, to); if (d < bd) {bd = d; door = [o, i]}} if (door) {const [near, far] = a ? [door[1], door[0]] : door; if (dist(h, near) < .2) p = h.via = far; else p = a ? near : this.around(h, near)[1]}} else if (!a) p = this.around(h, to)[1];
    const d = dist(h, p); h.walk = 1; if (d > .001) {h.a = Math.atan2(p.x - h.x, p.z - h.z); const q = Math.min(v, d); h.x += (p.x - h.x) / d * q; h.z += (p.z - h.z) / d * q} return dist(h, to)}
  stepHelp(dt) {const H = SPEC.help; this.help.forEach((h, i) => {h.walk = 0; h.t -= dt; h.chop = 0; const hide = this.phase === 'wave' || this.raid;
      if (h.job === 'mend') {if (!h.to || h.to.hp >= this.wallMax() || !this.segs.includes(h.to)) {h.to = null; let low = this.wallMax() - 1; for (const s of this.segs) if (s.hp < low && !this.help.some(o => o !== h && o.to === s)) {low = s.hp; h.to = s}} if (h.to) {const a = this.box, p = {x: clamp(h.to.x, a[0] + .9, a[1] - .9), z: Math.max(h.to.z, Z0 + .9)}; if (this.go(h, p, dt) < .4) {h.chop = 1; h.to.hp = Math.min(this.wallMax(), h.to.hp + H.mend * (1 + .35 * (this.lv.wall || 0)) * dt * (this.out ? .4 : 1)); h.a = Math.atan2(h.to.x - h.x, h.to.z - h.z)}} else {const p = {x: -1.6 + i * .5, z: 2}; if (dist(h, p) > .3) this.go(h, p, dt)} return}
      if (hide && this.shelf) {const a = i * 1.1, p = {x: Math.cos(a) * 1.9, z: Math.sin(a) * 1.9}; h.to = null; if (dist(h, p) > .3) this.go(h, p, dt); else h.a = a + 3.14 - 1.57; return}
      const shop = this.shops[h.k]; if (h.load >= H.load) {const fire = h.k === 'b' && this.fuel < 62, p = fire ? {x: 1.4, z: 1.2} : {x: shop.x - .8, z: shop.z - .3}; if (!fire && shop.stock >= SPEC.shop.most) return; if (this.go(h, p, dt) < .4) {if (fire) this.fuel = Math.min(SPEC.fire.max, this.fuel + h.load * SPEC.fire.broc); else shop.stock += h.load; this.on('fly', h.k, h, fire ? {x: 0, z: 0} : {x: shop.x, z: 6.2}); h.load = 0} return}
      if (!h.to || h.to.hp <= 0 || h.to.gone) {h.to = null; let bd = 1e9; const L = h.k === 'n' ? this.herd : this.nodes; for (const n of L) if (n.hp > 0 && !n.gone && (h.k === 'n' || n.k === h.k)) {const d = dist(n, h) + (this.help.some(o => o !== h && o.to === n) ? 6 : 0); if (d < bd) {bd = d; h.to = n}}} if (!h.to) return;
      if (dist(h, h.to) > .95 + (h.to.r || .4)) this.go(h, h.to, dt); else {h.chop = 1; h.a = Math.atan2(h.to.x - h.x, h.to.z - h.z); if (h.t <= 0) {h.t = H.every; const n = h.to; if (h.k === 'n') this.hurtNug(n, H.dmg, h); else {n.hp -= H.dmg * (n.k === 'b' ? 1 : 2.2); n.shake = this.t; if (n.hp <= 0) {n.back = SPEC.tree.back; this.on('fell', n)}} if (n.hp <= 0) h.load = Math.min(H.load, h.load + (h.k === 'n' ? SPEC.herd.gives : h.k === 'b' ? SPEC.tree.gives : 9))}}})}

  /* ---- what to do next, for the arrow and the line of text ---- */
  hint() {const m = this.me, c = m.carry, free = k => {let b = null, bd = 1e9; const L = k === 'n' ? this.herd : this.nodes; for (const n of L) if (n.hp > 0 && !n.gone && (k === 'n' || n.k === k)) {const d = dist(n, m); if (d < bd) {bd = d; b = n}} return b}, full = this.load_ > this.bag - 4;
    if (!this.shelf) {const o = this.owed('camp').b; return c.b >= o ? ['Stand on the pad to make camp', {x: 0, z: 0}] : ['Drag to move. Walk up to the broccoli', free('b')]}
    if (this.guard) {const e = this.foes.find(e => e.kind === 'boss'); if (e && !(this.out && c.b)) return ['Kill the big one to climb', e]}
    if (this.phase === 'warn' && this.linger && !this.guard) return ['Every wave you stay on this shelf is worse than the last', null];
    if (this.raid) {const e = this.foes.find(e => e.in); return ['They got in! Nobody buys until they\'re gone', e]}
    if (this.out) return c.b ? ['The burner is out. Feed it broccoli', {x: 0, z: 0}] : ['The burner is out. Get broccoli', free('b')];
    if (this.fuel < 28) return c.b ? ['Burner is low. Bring it broccoli', {x: 0, z: 0}] : ['Burner is low. Get broccoli', free('b')];
    if (this.phase === 'wave' && m.cold > .55) return ['You\'re freezing. Get back to the burner', {x: 0, z: 1.5}];
    if (this.phase !== 'wave') {const s = this.segs.find(s => s.hp <= 0); if (s) return c.b ? ['Stand at the hole to patch it with broccoli', s] : ['A wall is down. Get broccoli to patch it', free('b')]}
    if (!this.lv.nug) {if (this.salt >= this.owed('nug').s) return ['Stand on the pad to open the nugget stand', {x: 3, z: 5}]; const s = this.shops.b; if (s.salt > 10) return ['Pick up your salt', {x: s.x + 1.9, z: 5.5}]; return c.b > 14 ? ['Sell broccoli at the stand', s] : s.stock > 12 ? ['Crackers pay in salt', {x: s.x + 1.9, z: 5.5}] : ['Chop more broccoli', free('b')]}
    if (!this.sold || (this.lv.nug && !this.shops.n.n)) return c.n > 5 ? ['Sell nuggets at the new stand', this.shops.n] : ['Hunt the nuggets past the top right wall', free('n')];
    if (full) {const k = K.reduce((a, b) => c[b] > c[a] ? b : a); if (this.shops[k]) return ['Your pack is full. Sell some', this.shops[k]]}
    if (this.shelf === 2 && !this.lv.fish) return ['Open the fish stick stand', {x: 9.4, z: 5}]; if (this.shelf === 3 && !this.lv.cream) return ['Open the ice cream stand', {x: -9.4, z: 5}];
    if (this.shelf === 2 && !this.shops.f.n && !c.f) return ['Break the fish blocks past the right wall', free('f')]; if (this.shelf === 3 && !this.shops.i.n && !c.i) return ['Crack the ice cream tubs past the left wall', free('i')];
    if (this.guard) return ['It got away. It comes back hurt with the next wave', null]; const o = this.owed('ladder'); if (K.every(k => !(o[k] > 0) || c[k] >= o[k]) && this.salt >= o.s) return ['You can finish this stretch of ladder', {x: LAD[0], z: LAD[1]}]; return null}

  /* ---- saving ---- */
  save() {const mid = this.phase === 'wave' ? 1 : 0; return {v: 2, guard: !!this.guard, wound: (b => b ? b.hp / b.max : this.wound ?? 1)(this.foes.find(e => e.kind === 'boss')), t: this.t, shelf: this.shelf, lv: this.lv, paid: this.paid, ladder: this.ladder, salt: this.salt, waves: this.waves - mid, sw: this.shelfWaves - (this.guard ? 0 : mid), kills: this.kills, sold: this.sold, carry: this.me.carry, x: this.me.x, z: this.me.z, fuel: this.fuel, hp: this.segs.map(s => Math.round(s.hp)), shops: Object.fromEntries(Object.entries(this.shops).map(([k, s]) => [k, [s.stock, s.salt, s.n]])), left: this.phase === 'calm' ? this.left : 12, won: this.won}}
  load(o) {if (!o || !(o.v === 1 || o.v === 2)) return; this.guard = !!o.guard; this.wound = o.wound ?? 1; this.t = o.t; this.shelf = o.shelf; this.lv = {...o.lv}; this.paid = JSON.parse(JSON.stringify(o.paid || {})); this.ladder = {...o.ladder}; this.salt = o.salt; this.waves = o.waves; this.shelfWaves = o.v === 1 ? Math.min(o.sw, SPEC.wave.slowdown) : o.sw; this.kills = o.kills; this.sold = o.sold; Object.assign(this.me.carry, o.carry); this.me.x = o.x; this.me.z = o.z; if (!this.shelf) return; this.fuel = Math.max(20, o.fuel); this.left = Math.max(12, o.left); this.build(); if (o.walls) for (const s of this.segs) s.hp *= o.walls; this.segs.forEach((s, i) => {if (o.hp?.[i] != null) s.hp = Math.min(o.hp[i], this.wallMax())}); for (const k in o.shops) {const s = this.shops[k] = this.shop(k); [s.stock, s.salt, s.n] = o.shops[k]} for (const id in this.lv) {if (/^t\d$/.test(id)) this.towers.push(this.tower(id)); if (KIND[id] || id === 'mend') for (let i = 0; i < this.lv[id]; i++) this.help.push(this.helper(id))} this.clear()}

  /* ---- save codes: the whole camp in one line of text. The order of PADS is part of the format, so only add to its end. ---- */
  code() {const o = this.save(), B = [], ids = Object.keys(PADS), put = n => {n = Math.max(0, Math.round(n || 0)); while (n > 127) {B.push(n % 128 + 128); n = Math.floor(n / 128)} B.push(n)}; put(1); put(o.shelf); put(o.guard); put(o.t); put(ids.length); for (const i of ids) put(o.lv[i]); const paid = ids.filter(i => o.paid[i]?.s > 0); put(paid.length); for (const i of paid) {put(ids.indexOf(i)); put(o.paid[i].s)} for (const k of [...K, 's']) put(o.ladder[k]); for (const k of ['salt', 'waves', 'sw', 'kills', 'sold']) put(o[k]); const c = sum(B); B.push(c >> 8, c & 255); return 'FB-' + btoa(String.fromCharCode(...B)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}
  /* reads a code and takes the toll. Returns a save, or null if the code is damaged. */
  static read(text) {try {const t = String(text).replace(/\s+/g, '').match(/FB-([\w-]+)/)?.[1]; if (!t) return null; const B = [...atob(t.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0)), lo = B.pop(), hi = B.pop(); if (sum(B) !== hi * 256 + lo) return null; let at = 0; const get = () => {let n = 0, m = 1, b; do {b = B[at++]; if (b === undefined) throw 0; n += (b & 127) * m; m *= 128} while (b > 127); return n}; if (get() !== 1) return null; const ids = Object.keys(PADS), o = {v: 2, lv: {}, paid: {}, ladder: {}, carry: {b: 0, n: 0, f: 0, i: 0}, x: 0, z: 2.5, shops: {}, hp: []}; o.shelf = get(); if (o.shelf < 1 || o.shelf > 4) return null; o.guard = !!get(); o.t = get(); const n = get(); for (let i = 0; i < n; i++) {const l = get(), P = PADS[ids[i]]; if (P && l) o.lv[ids[i]] = Math.min(l, P.goods ? 1 : P.cost.length)} o.lv.camp = 1; for (let i = 0; i < 6; i++) for (const id in o.lv) {const P = PADS[id]; if ((P.after && !o.lv[P.after]) || (P.shelf || 1) > o.shelf) delete o.lv[id]} for (let i = get(); i > 0; i--) {const id = ids[get()], v = get(); if (id && id !== 'camp') o.paid[id] = {s: v}} for (const k of [...K, 's']) {const v = get(); if (v) o.ladder[k] = v} for (const k of ['salt', 'waves', 'sw', 'kills', 'sold']) o[k] = get();
      const T = SPEC.toll; o.salt = Math.floor(o.salt * (1 - T.salt)); o.fuel = T.fuel; o.left = T.wave; for (const k of K) if (k === 'b' || o.lv[SHOPS[k].pad]) o.shops[k] = [0, 0, 1]; o.walls = T.walls; return o} catch (e) {return null}}
}
const sum = B => B.reduce((a, b) => (a * 31 + b + 7) % 65521, 1);
root.FREEZER = {SPEC, PADS, LADDER, SHELVES, SHOPS, BOX, LAD, Z0, Z1, K, KIND, Game, rng, dist};
})(typeof window === 'undefined' ? globalThis : window);
