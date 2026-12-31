/* CRACKING POINT: the rules. No drawing here, so simulate.js can play it without a screen.
   Six areas in a row. Each has a job you do by hand. Max out its spots, automate it, and the next area opens.
   Finish the row and a new cracker starts it all over. Everything you'd tune is in SPEC. */
(() => {
const SPEC = {
  types: 3,                                       // saltine, cheese, rye
  pay: [5, 8, 10, 15, 26, 36], richer: 3.4,       // dollars a unit at each area, times this for each new cracker
  base: [.76, .8, .84, .88, .95, 1.3],            // units a second for each spot once it's automatic. Each area keeps up with the one before it, until you speed that one up
  spots: [4, 4, 4, 4, 3, 2],                      // spots to buy before you can automate. Trucks and docks grow by one later
  faster: 1.25, speeds: [8, 14], old: .6,         // each speed level, how many there are (lines, then trucks and docks), and how fast an untrained crew works
  wait: [[11, 16, 21], 19, 3, 1.7],              // seconds of income: each spot, automating, first speed, times this for each one after
  slower: [.3, .1, .2], boom: 1.35,               // later areas take longer: a share per area in round one, per area after that, and per round; income grows this much a round
  hold: [0, 60, 60, 60, 130, 130],                // how much can pile up in front of each area
  share: .75, start: 45,                          // the docks' share of boxes while you work them, and what's waiting when an area opens
  fall: 5, clean: 14, sweep: 1.2,                 // seconds over the limit before a stack falls, to clean up, saved by each tap
  wheat: {n: 6, cell: .68, plots: [[-2.35, -3.1], [2.35, -3.1], [-2.35, 1.6], [2.35, 1.6]], grow: 6.5, unit: .175, reach: .8},
  /* - is a chop, o is a stone. One pattern for each cracker, the same every time */
  dough: {gap: 1.6, blades: [-2.4, -.8, .8, 2.4], log: ['----o----o--', '---o--o---o--', '--o---o--o-o--'], unit: .2, stun: .55, hot: 24, cool: .75},
  bake: {gold: [3.1, 4.5], burn: 5.9, unit: 3.1, load: .45},
  pack: {pattern: [['left', 'up', 'right', 'down'], ['right', 'up', 'left', 'down'], ['left', 'right', 'up', 'down']], unit: 1.15, next: .24, fast: 1.5, hot: 6},
  truck: {fill: 7, size: [6, 12], come: 1.5, full: .88, over: 1.12},
  dock: {grab: 9, sweep: 1.9, reach: 2.6, along: 2.3, down: .25, carry: .6, drop: .3, back: .45, boat: 2.4, boats: [1, 1.3, 1.55], near: 1.15, great: .45}
};
const rng = s => () => {s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1), swing = p => 2 / Math.PI * Math.asin(.97 * Math.sin(p)) / .844, sum = a => a.reduce((x, y) => x + y, 0);
const nice = n => {const d = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / d) * d};

class Game {
  constructor(save, tell = () => {}) {
    this.r = rng(Math.random() * 1e9 | 0); this.tell = tell;
    const area = open => ({open, spots: 1, speed: 0, auto: false, stock: [0, 0, 0], shut: 0, over: 0});
    Object.assign(this, {v: 2, t: 0, cash: 0, earned: 0, type: 0, made: [0, 0, 0], falls: 0, done: false, lines: [[area(true), area(false), area(false), area(false)]], yard: [area(false), area(false)]});
    if (save && save.v === 2) for (const k of ['t', 'cash', 'earned', 'type', 'made', 'falls', 'done', 'lines', 'yard']) this[k] = save[k];
    this.rate = 0; this.look(...this.now());
  }
  save() {const o = {}; for (const k of ['v', 't', 'cash', 'earned', 'type', 'made', 'falls', 'done', 'lines', 'yard']) o[k] = this[k]; return JSON.stringify(o)}
  area(k, p) {return k < 4 ? this.lines[p][k] : this.yard[k - 4]}
  /* where the hand work is right now: [area, cracker] */
  now() {const p = this.type, l = this.lines[p]; for (let k = 0; k < 4; k++) if (!l[k].auto) return [k, p]; for (let k = 4; k < 6; k++) if (this.yard[k - 4].open && !this.yard[k - 4].auto) return [k, p]; return [5, p]}
  kinds(k) {return k < 4 ? 1 : this.yard[k - 4].kinds || 1}
  max(k) {return SPEC.spots[k] + (k < 4 ? 0 : Math.min(this.kinds(k) - 1, k === 4 ? 2 : 1))}
  top(k) {return SPEC.speeds[k < 4 ? 0 : 1]}
  power(k, p) {const a = this.area(k, p); return SPEC.faster ** a.speed}
  speed(k, p) {const a = this.area(k, p); return SPEC.base[k] * a.spots * this.power(k, p) * (k < 4 ? 1 : 1 + .3 * (this.kinds(k) - 1))}
  worth(k, p) {return SPEC.pay[k] * SPEC.richer ** p}
  /* prices follow what you should be earning by then */
  scale(k, p) {const r = 3.4 * SPEC.boom ** p; let v = 0; for (let q = 0; q < p; q++) v += sum(SPEC.pay) * .8 * SPEC.richer ** q; for (let j = 0; j < k; j++) v += this.worth(j, p); return (v + this.worth(k, p) * .6) * r * (1 + SPEC.slower[p ? 1 : 0] * k + SPEC.slower[2] * p)}
  price(k, p, what) {
    const a = this.area(k, p), W = SPEC.wait, q = k < 4 ? p : this.kinds(k) - 1;
    if (what === 'spot') return a.spots >= this.max(k) ? Infinity : nice(this.scale(k, q) * W[0][Math.min(2, k < 4 ? a.spots - 1 : 1)] * (k + p ? 1 : .6));
    if (what === 'auto') return a.auto ? Infinity : nice(this.scale(k, q) * W[1] * (k + p ? 1 : .6));
    return a.speed >= this.top(k) ? Infinity : nice(this.scale(k, k < 4 ? p : 0) * W[2] * W[3] ** a.speed);
  }
  ready(k, p) {return this.area(k, p).spots >= this.max(k)}
  buy(k, p, what) {
    const c = this.price(k, p, what), a = this.area(k, p); if (!a.open || this.cash < c || what === 'auto' && !this.ready(k, p)) return false; this.cash -= c;
    if (what === 'spot') {a.spots++; if (this.at[0] === k && this.at[1] === p) this.mini.grow?.()} else if (what === 'speed') a.speed++; else {a.auto = true; if (this.at[0] === k) this.look(k, p); this.next(k, p)} this.tell('buy', what, k, p); return true;
  }
  next(k, p) {
    if (k < 3) {const n = this.lines[p][k + 1]; n.open = true; n.stock[p] = Math.max(n.stock[p], SPEC.start * .6); this.tell('open', k + 1, p)}
    else if (k === 3) {const y = this.yard[0]; y.open = true; y.kinds = p + 1; y.auto = false; y.stock[p] += SPEC.start; this.tell('open', 4, p)}
    else if (k === 4) {const y = this.yard[1]; y.open = true; y.kinds = this.yard[0].kinds; y.auto = false; y.stock[this.type] += SPEC.start; this.tell('open', 5, this.type)}
    else if (this.type + 1 < SPEC.types) {this.type++; const area = open => ({open, spots: 1, speed: 0, auto: false, stock: [0, 0, 0], shut: 0, over: 0}); this.lines.push([area(true), area(false), area(false), area(false)]); this.tell('cracker', this.type)}
    else {this.done = true; this.tell('done')}
  }
  look(k, p) {this.at = [k, k < 4 ? p : 0]; const a = this.area(k, this.at[1]); this.mini = new MINI[k](this, k, this.at[1]); this.mini.show = a.auto}
  stock(k, p) {const a = this.area(k, p); return sum(a.stock)}
  full(k, p) {return this.stock(k, p) / this.limit(k, p)}
  /* room grows with whatever feeds it, so you always get about the same time to react */
  limit(k, p) {return SPEC.hold[k] * (k < 1 ? 1 : k < 4 ? this.power(k - 1, p) : Math.max(1, sum(this.lines.map((l, q) => l[3].auto ? this.speed(3, q) : 0)) / 3.4)) || 1}
  /* can area k hand its work on? Lines back up. Trucks and docks don't: they just get buried */
  room(k, p) {return k > 2 || !this.lines[p][k + 1].open || this.full(k + 1, p) < 1}
  /* the one area holding everything up: the furthest one along that's full. Areas before it are only waiting on it */
  slow() {const L = []; this.lines.forEach((l, p) => {for (let k = 3; k > 0; k--) if (l[k].open && this.full(k, p) > .9) {L.push([k, p]); break}}); return L}
  /* area k finishes n units of cracker p. Pays, and passes them on. Returns what it paid */
  make(k, p, n, q = 1) {
    if (k > 0) {const a = this.area(k, p); n = Math.min(n, a.stock[p]); a.stock[p] -= n} if (n <= 0) return 0; if (n > .0005) this.area(k, p).busy = this.t;
    const pay = n * this.worth(k, p) * q; this.cash += pay; this.earned += pay; this.paid = (this.paid || 0) + pay;
    if (k < 3) {const to = this.lines[p][k + 1]; if (to.open) to.stock[p] += n} else if (k === 3) {const [t, d] = this.yard, D = d.open && (d.kinds || 1) > p; if (t.open && (t.kinds || 1) > p) {/* while you work the docks by hand they get most of the boxes. After that, whoever has fewer */ let q = !D ? 0 : !d.auto && !(d.shut > 0) && this.full(5) < .85 ? SPEC.share : this.full(5) < this.full(4) || t.shut > 0 ? 1 : 0; if (this.full(5) > .85 && q) q = .5; d.stock[p] += n * q; t.stock[p] += n * (1 - q)}} else this.made[p] += n;
    return pay;
  }
  step(dt, tempo = 1) {
    this.t += dt; const was = this.earned;
    this.lines.forEach((l, p) => l.forEach((a, k) => {if (a.auto && this.room(k, p)) this.make(k, p, this.speed(k, p) * dt)}));
    this.yard.forEach((a, i) => {const k = 4 + i; if (!a.open) return;
      if (a.shut > 0) {a.shut -= dt; if (a.shut <= 0) this.tell('swept', k); return}
      /* a crew that hasn't learned the new cracker still handles the old ones, slowly */
      const old = a.auto ? 9 : (a.kinds || 1) - 1; {const n = this.speed(k, 0) * dt * (a.auto ? 1 : SPEC.old), S = sum(a.stock.slice(0, old)); if (S > 0) a.stock.slice(0, old).forEach((s, p) => s > 0 && this.make(k, p, n * s / S))}
      if (this.full(k) > 1) {if (!a.over) this.tell('teeter', k); a.over += dt; if (a.over > SPEC.fall) {a.over = 0; a.shut = SPEC.clean; this.falls++; this.tell('fall', k, a.stock.slice()); a.stock = [0, 0, 0]; if (this.at[0] === k) this.look(k, 0)}} else a.over = Math.max(0, a.over - dt * 2)});
    const A = this.area(...this.at); if (!(A.shut > 0)) {if (this.mini.show) {if (this.t - (A.busy ?? -9) < .5) {const d = dt * Math.min(2.2, 1 + A.speed * .12); this.mini.bot(d, 1); this.mini.step(d)}} else this.mini.step(dt)}
    this.rate += ((this.earned - was) / Math.max(dt, .001) - this.rate) * Math.min(1, dt / 4);
  }
  sweepUp() {const a = this.area(...this.at); if (a.shut > 0) {a.shut = Math.max(.01, a.shut - SPEC.sweep); this.tell('sweep'); return true} return false}
}

/* ---------- the hand jobs. Each has step(dt), its own controls, and a bot that can play it ---------- */
class Mini {
  constructor(G, k, p) {this.G = G; this.k = k; this.p = p; this.a = G.area(k, p); this.r = G.r; this.quick = 1 + .12 * (k < 4 ? p : G.kinds(k) - 1); this.init()}
  get m() {return this.G.power(this.k, this.p)}
  has(n, p = this.p) {return this.show || this.k === 0 || this.a.stock[p] >= n}
  out(n, q, e, p = this.p) {if (this.show) {this.G.tell('fx', e, 0, n); return 0} const pay = this.G.make(this.k, p, n, q); this.G.tell('fx', e, pay, n); return pay}
  bot() {} step() {}
}
/* Wheat: drag across it */
class Wheat extends Mini {
  init() {const n = SPEC.wheat.n; this.cells = SPEC.wheat.plots.map(() => Array.from({length: n * n}, () => .55 + this.r() * .6)); this.b = 0; this.x = 0; this.z = 0}
  grow() {this.cells[this.a.spots - 1].fill(.95)}
  step(dt) {const g = dt / SPEC.wheat.grow * this.quick; for (let i = 0; i < this.a.spots; i++) {const c = this.cells[i]; for (let j = 0; j < c.length; j++) c[j] = Math.min(1.15, c[j] + g)}}
  spot(i, j) {const W = SPEC.wheat, [x, z] = W.plots[i]; return [x + (j % W.n - (W.n - 1) / 2) * W.cell, z + ((j / W.n | 0) - (W.n - 1) / 2) * W.cell]}
  reap(x, z) {const W = SPEC.wheat; let n = 0; const hit = []; if (!this.G.room(0, this.p)) return 0; for (let i = 0; i < this.a.spots; i++) {const [px, pz] = W.plots[i]; if (Math.abs(x - px) > 3 || Math.abs(z - pz) > 3) continue; this.cells[i].forEach((g, j) => {if (g < .8) return; const [cx, cz] = this.spot(i, j); if ((cx - x) ** 2 + (cz - z) ** 2 < W.reach ** 2) {this.cells[i][j] = 0; n++; hit.push([cx, cz])}})} if (n) this.out(n * W.unit * this.m, 1, {k: 0, hit, x, z}); return n}
  bot(dt, s) {const W = SPEC.wheat, L = W.n * W.cell, rows = 3, len = rows * L; this.b += dt * (this.show ? 3.2 + this.a.spots * 1.3 : 9 * s); const per = len, i = Math.floor(this.b / per) % this.a.spots, d = this.b % per, row = Math.floor(d / L), f = d % L / L, [x, z] = W.plots[i]; this.x = x + ((row % 2 ? 1 - f : f) - .5) * L; this.z = z + (row - 1) * L / 3; this.dir = row % 2 ? -1 : 1; this.reap(this.x, this.z)}
}
/* Dough: tap as fast as you like to chop. The stones are always in the same places: flick those out.
   Once it's automatic, a belt of saws takes over (d, cut, chop) */
class Dough extends Mini {
  init() {this.d = 0; this.cut = {}; this.chop = 0; this.aimed = -1; this.n = 0; this.logs = 0; this.streak = 0; this.idle = 9; this.stun = 0; this.b = 0; this.slide = 0; this.pat = SPEC.dough.log[this.p]}
  mark(j) {return this.d - j * SPEC.dough.gap - 4}
  solid(j) {return ((j % 6) + 6) % 6 !== 0}
  get stone() {return this.pat[this.n] === 'o'}
  get hot() {return Math.min(1, this.streak / SPEC.dough.hot)}
  step(dt) {if (this.show) this.d += dt * 1.75; this.chop = Math.max(0, this.chop - dt * (this.show ? 5 : 9)); this.slide = Math.max(0, this.slide - dt * 9); this.stun = Math.max(0, this.stun - dt); if ((this.idle += dt) > SPEC.dough.cool) this.streak = 0}
  on() {this.n++; this.slide = 1; this.idle = 0; this.streak++; if (this.n >= this.pat.length) {this.n = 0; this.logs++; this.slide = 2.2}}
  tap() {
    if (this.show || this.stun > 0) return; const D = SPEC.dough; if (this.stone) {this.stun = D.stun; this.streak = 0; this.chop = 1; return this.G.tell('fx', {k: 1, clang: 1}, 0, 0)}
    const u = this.a.spots * D.unit * this.m; if (!this.G.room(1, this.p)) return this.G.tell('stuck', 1); if (!this.has(Math.min(u, .5))) return this.G.tell('short', 1); this.chop = 1; const q = 1 + .6 * this.hot; this.on(); this.out(u, q, {k: 1, streak: this.streak, end: this.n === 0});
  }
  flick() {if (this.show || this.stun > 0 || !this.stone) return false; this.on(); this.G.tell('fx', {k: 1, flick: 1}, 0, 0); return true}
  bot(dt, s) {
    if (this.show) {const g = SPEC.dough.gap, n = Math.floor((this.d - 4 + 2.4) / g + .5); if (n !== this.aimed) {this.aimed = n; this.chop = 1; for (let i = 0; i < this.a.spots; i++) {const j = Math.round((this.d - 4 - SPEC.dough.blades[i]) / g); if (this.solid(j)) this.cut[j] = (this.cut[j] || 0) | 1 << i} for (const j in this.cut) if (j < n - 14) delete this.cut[j]} return}
    if ((this.b -= dt) > 0 || this.stun > 0) return; this.b = .16 + (1 - s) * .22; if (this.stone && this.r() > (1 - s) * .5) {this.b += .12; this.flick()} else this.tap()}
}
/* Ovens: pull each tray while it's golden */
class Bake extends Mini {
  init() {this.o = Array.from({length: SPEC.spots[2]}, (_, i) => ({t: -SPEC.bake.load - i * .75, on: false, err: 0, out: 0}))}
  grow() {this.o[this.a.spots - 1].t = -SPEC.bake.load}
  get batch() {return SPEC.bake.unit * this.m}
  step(dt) {for (let i = 0; i < this.a.spots; i++) {const o = this.o[i]; o.out = Math.max(0, o.out - dt * 2.5); if (!o.on) {o.t += dt; if (o.t >= 0) {const busy = this.o.filter(q => q.on).length; if (this.has(this.batch * (busy + 1) * .98) || !busy && this.a.stock[this.p] > .5) {o.on = true; o.t = 0} else o.t = 0}} else {o.t += dt * this.quick; if (o.t > SPEC.bake.burn) this.pull(i)}}}
  state(i) {const t = this.o[i].t, B = SPEC.bake; return !this.o[i].on ? 'empty' : t < B.gold[0] ? 'raw' : t <= B.gold[1] ? 'gold' : t < B.burn ? 'dark' : 'burnt'}
  pull(i) {const o = this.o[i]; if (!o || i >= this.a.spots || !o.on) return; const s = this.state(i); if (s === 'raw' && o.t < 1) return; if (!this.G.room(2, this.p) && s !== 'burnt') return this.G.tell('stuck', 2); o.on = false; o.t = -SPEC.bake.load; o.out = 1; o.how = s; const q = {raw: .4, gold: 1.2, dark: .7, burnt: 0}[s]; this.out(this.batch, q, {k: 2, i, s})}
  bot(dt, s) {for (let i = 0; i < this.a.spots; i++) {const o = this.o[i]; if (!o.on) {o.err = (this.r() + this.r() - .7) * (1 - s) * 2.6; continue} if (o.t > SPEC.bake.gold[0] + .35 + o.err) this.pull(i)}}
}
/* Packing: the same four swipes every time, so you can learn them and go fast */
class Pack extends Mini {
  init() {this.wait = 0; this.b = 0; this.slip = 0; this.flaps = SPEC.pack.pattern[this.p]; this.at = 0; this.fold = [0, 0, 0, 0]; this.took = 0; this.streak = 0; this.next = null}
  get units() {return SPEC.pack.unit * this.a.spots * this.m}
  get gap() {return this.show ? .4 : SPEC.pack.next}
  get hot() {return Math.min(1, this.streak / SPEC.pack.hot)}
  step(dt) {this.slip = Math.max(0, this.slip - dt); if (this.at || this.wait <= 0) this.took += dt; if (this.wait > 0 && (this.wait -= dt) <= 0) {this.at = 0; this.took = 0; if (this.next) {const d = this.next; this.next = null; this.flap(d)}} for (let i = 0; i < 4; i++) this.fold[i] = i < this.at ? Math.min(1, this.fold[i] + dt * 14) : 0}
  /* a swipe made while the next box slides in counts for that box. A wrong one costs the streak, nothing else */
  flap(dir) {
    if (this.wait > 0) {if (dir === this.flaps[0]) this.next = dir; return false} if (!this.has(Math.min(.5, this.units))) return this.G.tell('short', 3), false;
    if (dir !== this.flaps[this.at]) {this.slip = .2; this.streak = 0; this.G.tell('fx', {k: 3, bad: 1}, 0, 0); return false}
    this.at++; if (this.at < 4) {this.G.tell('fx', {k: 3, fold: 1}, 0, 0); return true}
    const fast = this.took < SPEC.pack.fast; this.streak = fast ? this.streak + 1 : 0; this.wait = this.gap; this.out(this.units, 1 + .6 * this.hot, {k: 3, box: 1, c: fast, streak: this.streak}); return true}
  bot(dt, s) {if ((this.b -= dt) > 0 || this.wait > 0) return; this.b = this.show ? .24 : .14 + (1 - s) * .5 + this.r() * .1; const right = this.flaps[this.at]; this.flap(this.r() < (1 - s) * .15 ? ['left', 'right', 'up', 'down'].find(d => d !== right) : right)}
}
/* Truck stop: hold a truck to fill it, let go in the green. Later, pick the right crackers first */
class Truck extends Mini {
  init() {this.pick = 0; this.on = -1; this.t = Array.from({length: 5}, (_, i) => ({s: 'gone', t: i * .35, got: 0}))}
  grow() {this.t[this.a.spots - 1] = {s: 'gone', t: 0, got: 0}}
  get kinds() {return this.G.kinds(4)}
  call(q) {const have = []; for (let p = 0; p < this.kinds; p++) have.push(p); const want = have[this.r() * have.length | 0]; Object.assign(q, {s: 'come', t: .55, got: 0, want, id: (this.id = (this.id || 0) + 1), size: mix(...SPEC.truck.size, this.r()) * this.m})}
  step(dt) {
    for (let i = 0; i < this.a.spots; i++) {const q = this.t[i]; q.no = Math.max(0, (q.no || 0) - dt); if (q.s === 'gone') {if ((q.t -= dt * this.quick) <= 0) this.call(q)} else if (q.s === 'come') {if ((q.t -= dt) <= 0) q.s = 'here'} else if (q.s === 'go' && (q.t -= dt) <= 0) {q.s = 'gone'; q.t = SPEC.truck.come * .35}}
    const q = this.t[this.on]; if (q && q.s === 'here') {const n = Math.min(SPEC.truck.fill * this.m * this.quick * dt, this.show ? 1e9 : this.a.stock[q.want] - q.got); if (n <= .0001) {if (!this.dry) {this.dry = true; this.G.tell('short', 4)}} else {this.dry = false; q.got += n} this.flow = n > .0001; if (q.got > q.size * SPEC.truck.over) this.off()} else this.flow = false;
  }
  hold(i) {const q = this.t[i]; if (!q || i >= this.a.spots || q.s !== 'here') return false; if (this.kinds > 1 && this.pick !== q.want) {q.no = .8; this.G.tell('wrong', 4, i, q.want); return false} this.on = i; this.dry = false; return true}
  off() {const q = this.t[this.on], i = this.on; this.on = -1; if (!q || q.s !== 'here') return; const f = q.got / q.size; if (f < SPEC.truck.full) return; const spill = f > 1.02; this.out(q.got, spill ? .75 : 1.2, {k: 4, i, spill}, q.want); q.s = 'go'; q.t = .8}
  bot(dt, s) {
    if (this.on >= 0) {const q = this.t[this.on]; if (!q || q.s !== 'here' || q.got >= q.size * this.stop || this.dry) this.off(), this.on = -1, this.b = (1 - s) * .8; return} if ((this.b = (this.b || 0) - dt) > 0) return;
    const i = this.t.findIndex((q, i) => i < this.a.spots && q.s === 'here' && (this.show || this.a.stock[q.want] > q.size)); if (i < 0) return; const q = this.t[i]; if (this.pick !== q.want) {this.pick = q.want; this.b = .15 + (1 - s) * .5; return} this.stop = .95 + (this.r() - .4) * (1 - s) * .35; this.hold(i)}
}
/* Docks: tap to grab, tap to drop on a boat. Later, match the crackers to the boat */
class Dock extends Mini {
  init() {this.s = 'sweep'; this.t = 0; this.ph = -1; this.x = 0; this.load = 0; this.kind = 0; this.err = 0; this.boats = [{s: 'gone', t: .2}]}
  /* one boat at a time. Each spot you buy makes it bigger: more room, easier to hit, bigger grabs */
  get wide() {return SPEC.dock.boats[this.a.spots - 1]}
  grow() {const b = this.boats[0]; if (b.s === 'here' || b.s === 'come') b.need = this.size * SPEC.dock.boat * this.wide}
  get kinds() {return this.G.kinds(5)}
  pile(p) {return this.kinds === 1 ? 0 : this.kinds === 2 ? [-1.35, 1.35][p] : [-1.8, 0, 1.8][p]}
  get size() {return SPEC.dock.grab * this.m * (1 + .45 * (this.a.spots - 1))}
  under() {let b = 0; for (let p = 1; p < this.kinds; p++) if (Math.abs(this.x - this.pile(p)) < Math.abs(this.x - this.pile(b))) b = p; return b}
  boatX(i) {const b = this.boats[i]; return b.s === 'here' ? Math.sin(b.p) * .7 : 0}
  step(dt) {
    const D = SPEC.dock; this.t += dt; const go = s => {this.s = s; this.t = 0};
    for (let i = 0; i < 1; i++) {const b = this.boats[i]; b.t -= dt; if (b.s === 'gone' && b.t <= 0) Object.assign(b, {s: 'come', t: 1, got: 0, p: this.r() * 6, want: this.r() * this.kinds | 0, need: this.size * D.boat * this.wide, id: (this.id = (this.id || 0) + 1), loads: []}); else if (b.s === 'come' && b.t <= 0) b.s = 'here'; else if (b.s === 'here') b.p += dt * 1.1 * this.quick; else if (b.s === 'go' && b.t <= 0) {b.s = 'gone'; b.t = .3}}
    if (this.s === 'sweep') {this.ph += dt * this.quick * Math.PI / D.sweep; this.x = swing(this.ph) * D.reach} else if (this.s === 'down' && this.t > D.down) go('carry'); else if (this.s === 'carry' && this.t > D.carry) {go('hold'); this.ph2 = 0; this.hx = 0} else if (this.s === 'hold') {this.ph2 += dt * this.quick * Math.PI / D.along; this.hx = swing(this.ph2) * 2.6} else if (this.s === 'drop' && this.t > D.drop) go('back'); else if (this.s === 'back' && this.t > D.back) go('sweep');
  }
  tap() {
    const D = SPEC.dock; if (this.s === 'sweep') {const p = this.under(), c = 1 - clamp(Math.abs(this.x - this.pile(p)) - .35, 0, 1.4) * .4, n = this.show ? this.size * c : Math.min(this.size * c, this.a.stock[p]); if (n < .8) return this.G.tell('short', 5); this.load = n; this.kind = p; this.s = 'down'; this.t = 0; this.gx = this.x; if (!this.show) {this.a.stock[p] -= n} this.G.tell('fx', {k: 5, grab: 1}, 0, 0); return}
    if (this.s !== 'hold') return; let best = -1, d = 9; for (let i = 0; i < 1; i++) if (this.boats[i].s === 'here' && Math.abs(this.boatX(i) - this.hx) < d) {d = Math.abs(this.boatX(i) - this.hx); best = i} this.s = 'drop'; this.t = 0; this.dx = this.hx; const n = this.load, b = this.boats[best], hit = b && d < D.near * this.wide, right = hit && b.want === this.kind; this.load = 0; if (!this.show) this.a.stock[this.kind] += right ? n : n * .5;
    if (!hit) return this.G.tell('fx', {k: 5, miss: 1, x: this.hx, n}, 0, 0); if (!right) return this.G.tell('fx', {k: 5, no: 1, i: best, n, want: b.want}, 0, 0); b.got += n; b.loads.push([n, this.hx - this.boatX(best)]); const great = d < D.great * this.wide; this.out(n, great ? 1.25 : 1, {k: 5, i: best, great, n}, this.kind); if (b.got >= b.need) {b.s = 'go'; b.t = 1.5; this.G.tell('fx', {k: 5, sail: 1, i: best}, 0, 0)}
  }
  bot(dt, s) {
    if (this.s === 'sweep') {const w = this.boats.filter(b => b.s === 'here' && (this.show || this.a.stock[b.want] > 3)); if (!w.length) return; if (Math.abs(this.x + this.err - this.pile(w[0].want)) < .15) {this.tap(); this.err = (this.r() - .5) * (1 - s) * 2.4}}
    else if (this.s === 'hold') {for (let i = 0; i < 1; i++) if (this.boats[i].s === 'here' && this.boats[i].want === this.kind && Math.abs(this.boatX(i) - this.hx + this.err) < .15) {this.tap(); this.err = (this.r() - .5) * (1 - s) * 2.4; return}}
  }
}
const MINI = [Wheat, Dough, Bake, Pack, Truck, Dock];
const api = {SPEC, Game, rng, swing, clamp, mix, sum}; if (typeof module !== 'undefined') module.exports = api; else window.CRACKING = api;
})();
