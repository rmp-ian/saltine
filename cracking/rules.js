/* CRACKING POINT: the rules. No drawing here, so simulate.js can play it without a screen.
   Everything you'd tune is in SPEC. One "slab" is one layer of one section of the tower: 6 crackers. */
(() => {
const SPEC = {
  sections: 5, start: [8, 9, 10, 9, 8], per: 6,
  /* what each level of each upgrade gives you */
  oven: [1.9, 2.4, 3, 3.7, 4.5, 5.4, 6.4],      // slabs a second
  claw: [8, 10, 13, 16, 20, 25],                // slabs in one grab
  wide: 2,                                      // from this claw level it also reaches the sections next door
  lanes: [2, 1, 3, 0, 4],                       // the order truck lanes open in. A lane eats the section beside it
  cost: {oven: [250, 1.9], claw: [250, 2.3], lane: [300, 2.2], glue: [200, 1.55]},   // first price, then times this
  yeast: [.0008, 400, .75],                     // the dough rises: a steady share a second, then a cube that takes off around this second
  crane: {sweep: 1.75, reach: 2.45, down: .26, carry: .62, drop: .26, back: .5, faster: .0011},
  boat: {need: 2.7, wait: [30, 15], swing: 2.7, speed: [1.75, 3.5], perfect: .42, ok: 1.15, clip: 1.75, gold: 4},
  truck: {load: 5, time: 4.2, every: 8, rush: 62, wait: [30, 15], most: 26},
  hard: 420,                                    // seconds until patience and boats are as bad as they get
  pay: {boat: 10, truck: 7, streak: .1, most: 10},
  anger: {truck: 13, boat: 17, miss: 9, clip: 3, fed: -2, full: -6},
  lean: 58, tall: 41, crack: 3,                 // uneven slabs that tip it, layers that tip it, seconds you get to fix it
  glue: 11, gull: {from: 75, every: [26, 15], stay: 13, weight: 17, eats: .35},
  shift: 45
};
const rng = s => () => {s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
/* back and forth between -1 and 1 at an even speed, soft at the ends */
const swing = p => 2 / Math.PI * Math.asin(.97 * Math.sin(p)) / .844;

class Game {
  constructor(seed = Math.random() * 1e9 | 0, tell = () => {}) {
    this.r = rng(seed); this.tell = tell; this.t = 0; this.cash = 0; this.shipped = 0; this.anger = 0; this.over = null;
    this.h = SPEC.start.slice(); this.lv = {oven: 0, claw: 0, lane: 1, glue: 0};
    this.lean = 0; this.leanV = 0; this.strain = 0; this.crack = 0; this.sticky = 0;
    this.aim = 2; this.aimTo = 2; this.aimT = 5;
    this.crane = {s: 'sweep', t: 0, p: -1.2, x: 0, load: 0, at: 2}; this.streak = 0; this.bestStreak = 0; this.perfects = 0;
    this.trucks = []; this.nextTruck = 1; this.id = 1; this.boat = null; this.boats = 0; this.boatIn = .4;
    this.gulls = null; this.gullIn = SPEC.gull.from; this.shift = 1; this.lost = 0;
  }
  get hard() {return clamp(this.t / SPEC.hard, 0, 1)}
  get rate() {return SPEC.oven[this.lv.oven] * (1 + SPEC.yeast[0] * this.t + SPEC.yeast[2] * (this.t / SPEC.yeast[1]) ** 3)}
  get total() {return this.h.reduce((a, b) => a + b, 0)}
  get avg() {return this.total / SPEC.sections}
  get size() {return SPEC.claw[this.lv.claw]}
  /* uneven weight. Minus is left, plus is right */
  get moment() {let m = 0; this.h.forEach((v, i) => m += (i - 2) * v); if (this.gulls) m += (this.gulls.at - 2) * SPEC.gull.weight / 2; return m}
  max(k) {return k === 'oven' ? SPEC.oven.length - 1 : k === 'claw' ? SPEC.claw.length - 1 : k === 'lane' ? SPEC.lanes.length : 99}
  price(k) {const [a, b] = SPEC.cost[k], n = this.lv[k] - (k === 'lane' ? 1 : 0); return this.lv[k] >= this.max(k) ? Infinity : Math.round(a * b ** n / 10) * 10}
  buy(k) {
    const c = this.price(k); if (this.over || this.cash < c || k === 'glue' && this.sticky > 0) return false;
    this.cash -= c; this.lv[k]++; if (k === 'glue') {this.sticky = SPEC.glue; this.crack = 0} this.tell('buy', k, this.lv[k]); return true;
  }
  section(x) {return clamp(Math.round(x), -2, 2) + 2}
  reach(s) {return this.lv.claw >= SPEC.wide ? [s - 1, s, s + 1].filter(i => i >= 0 && i < SPEC.sections) : [s]}
  /* The one button: grab off the tower, or let go over the boat. */
  tap() {
    const c = this.crane; if (this.over) return false;
    if (c.s === 'sweep') {
      const s = this.section(c.x), span = this.reach(s), was = Math.abs(this.moment); let left = Math.min(this.size, span.reduce((a, i) => a + this.h[i], 0)), n = 0;
      if (left < 1.5) {this.tell('empty'); return false}
      while (left > .01) {const i = span.reduce((a, b) => this.h[b] > this.h[a] ? b : a), q = Math.min(1, left, this.h[i]); if (q <= 0) break; this.h[i] -= q; n += q; left -= q}
      c.load = n; c.at = s; c.s = 'down'; c.t = 0; const worse = Math.abs(this.moment) - was; this.leanV += (worse > 3 ? .5 : .12) * Math.sign(this.moment || 1);
      if (this.gulls && span.includes(this.gulls.at)) {this.tell('shoo', this.gulls.at); this.gulls = null; this.gullIn = this.gullGap()}
      this.tell('grab', s, n, worse); return true;
    }
    if (c.s === 'hold') {
      const b = this.boat; if (!b || b.s !== 'here') {this.tell('wait'); return false}
      const B = SPEC.boat, off = Math.abs(b.x), q = off < B.perfect ? 'perfect' : off < B.ok ? 'ok' : off < B.clip ? 'clip' : 'miss', share = {perfect: 1, ok: 1, clip: .45, miss: 0}[q], got = c.load * share;
      this.streak = q === 'perfect' ? this.streak + 1 : 0; this.bestStreak = Math.max(this.bestStreak, this.streak); if (q === 'perfect') this.perfects++;
      const pay = Math.round(got * SPEC.pay.boat * (q === 'perfect' ? 1.4 + SPEC.pay.streak * Math.min(this.streak - 1, SPEC.pay.most) : 1) * (b.gold ? 2 : 1));
      this.cash += pay; this.shipped += got; b.got += got; c.s = 'drop'; c.t = 0; c.off = -b.x; this.tell('drop', q, pay, got, c.load); c.load = 0;
      if (SPEC.anger[q]) this.mad(SPEC.anger[q], q); if (this.over) return true;
      if (b.got >= b.need) {b.s = 'go'; b.t = 0; this.soothe(SPEC.anger.full); this.tell('full', b.gold); this.boatIn = 1.1} return true;
    }
    return false;
  }
  gullGap() {return mix(...SPEC.gull.every, this.hard) * (.8 + this.r() * .4)}
  soothe(n) {this.anger = Math.max(0, this.anger + n)}
  mad(n, why) {this.anger = Math.min(100, this.anger + n); if (why === 'truck' || why === 'boat') this.lost++; this.tell('mad', why); if (this.anger >= 100 && !this.over) this.end('contract')}
  end(why) {this.over = why; this.tell('over', why)}
  step(dt) {
    if (this.over) return; this.t += dt; const S = SPEC, r = this.r;
    if (this.t > this.shift * S.shift) {this.shift++; this.tell('shift', this.shift)}
    /* baking: the toaster's aim wanders, so one side always grows faster */
    this.aimT -= dt; if (this.aimT <= 0) {this.aimTo = r() * 4.6 - .3; this.aimT = 5 + r() * 6} this.aim += clamp(this.aimTo - this.aim, -dt, dt);
    const w = this.h.map((_, i) => .16 + Math.exp(-((i - this.aim) ** 2) / 1.3)), W = w.reduce((a, b) => a + b); this.h = this.h.map((v, i) => v + this.rate * dt * w[i] / W);
    for (let i = 0; i < 4; i++) {const d = this.h[i] - this.h[i + 1]; if (Math.abs(d) > 13) {const q = Math.sign(d) * Math.min(5 * dt, Math.abs(d) - 13); this.h[i] -= q; this.h[i + 1] += q}}
    this.gull(dt); this.craneStep(dt); this.boatStep(dt); this.truckStep(dt);
    /* does it stand? */
    this.sticky = Math.max(0, this.sticky - dt); const k = this.sticky ? .55 : 1, avg = this.avg, to = this.moment / S.lean * (.45 + .55 * clamp(avg / 20, 0, 1.6));
    this.leanV += ((to * k - this.lean) * 16 - this.leanV * 3.2) * dt; this.lean += this.leanV * dt;
    const want = (Math.abs(to) + (avg / S.tall) ** 2.6) * k; this.strain += (want - this.strain) * Math.min(1, dt * 4);
    if (this.strain > 1) {if (!this.crack) this.tell('crack'); this.crack += dt * (1 + (this.strain - 1) * 2); if (this.crack > S.crack) this.end('tower')} else this.crack = Math.max(0, this.crack - dt * 1.5);
  }
  gull(dt) {
    const S = SPEC.gull; if (this.gulls) {const g = this.gulls; g.t += dt; this.h[g.at] = Math.max(0, this.h[g.at] - S.eats * dt); if (g.t > S.stay) {this.gulls = null; this.gullIn = this.gullGap(); this.tell('gullsgo')}}
    else if ((this.gullIn -= dt) <= 0) {const m = this.moment; this.gulls = {at: Math.abs(m) < 4 ? (this.r() < .5 ? 0 : 4) : m > 0 ? 4 : 0, t: 0}; this.tell('gulls', this.gulls.at)}
  }
  craneStep(dt) {
    const c = this.crane, C = SPEC.crane, k = 1 + C.faster * this.t; c.t += dt; const next = s => {c.s = s; c.t = 0};
    if (c.s === 'sweep') {c.p += dt * k * Math.PI / C.sweep; c.x = swing(c.p) * C.reach}
    else if (c.s === 'down') {if (c.t > C.down) next('carry')} else if (c.s === 'carry') {if (c.t > C.carry / k) next('hold')} else if (c.s === 'drop') {if (c.t > C.drop) next('back')} else if (c.s === 'back' && c.t > C.back / k) next('sweep');
  }
  boatStep(dt) {
    const B = SPEC.boat, b = this.boat; if (!b) {if ((this.boatIn -= dt) <= 0) {this.boats++; const gold = this.boats % B.gold === 0; this.boat = {s: 'come', t: 0, x: -9, p: -1.35, got: 0, gold, need: this.size * B.need, wait: mix(...B.wait, this.hard) * (gold ? .8 : 1), left: 1}; this.tell('boat', gold)} return}
    b.t += dt; if (b.s === 'come') {const q = Math.min(1, b.t / 1.1), e = 1 - (1 - q) ** 2; b.x = mix(-9, swing(b.p) * B.swing, e); if (q === 1) {b.s = 'here'; b.t = 0}}
    else if (b.s === 'here') {b.p += dt * mix(...B.speed, this.hard) * (b.gold ? 1.2 : 1) * Math.PI / 2 / B.swing; b.x = swing(b.p) * B.swing; b.left = 1 - b.t / b.wait; if (b.left <= 0) {b.s = 'huff'; b.t = 0; this.boatIn = 1.1; this.mad(SPEC.anger.boat, 'boat')}}
    else {b.x += dt * (3 + b.t * 14); if (b.t > 1.2) this.boat = null}
  }
  truckStep(dt) {
    const K = SPEC.truck, wait = mix(...K.wait, this.hard); this.nextTruck -= dt;
    if (this.nextTruck <= 0) {this.nextTruck = K.every / (1 + this.t / K.rush) * (.75 + this.r() * .5); if (this.trucks.length < K.most) this.trucks.push({id: this.id++, lane: -1, t: 0, left: 1, got: 0, s: 'queue'})}
    for (let n = 0; n < this.lv.lane; n++) {const lane = SPEC.lanes[n]; if (this.trucks.some(q => q.lane === lane)) continue; const q = this.trucks.find(q => q.lane < 0); if (q) {q.lane = lane; q.s = 'in'; q.t = 0}}
    for (const q of [...this.trucks]) {
      q.t += dt; if (q.s === 'in' && q.t > .7) {q.s = 'load'; q.t = 0} let fed = false;
      if (q.s === 'load') {const n = Math.min(K.load / K.time * dt, K.load - q.got, Math.max(0, this.h[q.lane] - .3)); if (n > 0) {fed = true; this.h[q.lane] -= n; q.got += n; this.shipped += n}
        if (q.got >= K.load - .01) {const pay = K.load * SPEC.pay.truck; this.cash += pay; this.soothe(SPEC.anger.fed); this.trucks.splice(this.trucks.indexOf(q), 1); this.tell('truck', q, pay); continue}}
      if (!fed && q.s !== 'in') {q.left -= dt / wait; if (q.left <= 0) {this.trucks.splice(this.trucks.indexOf(q), 1); this.tell('storm', q); this.mad(SPEC.anger.truck, 'truck'); if (this.over) return}}
    }
  }
}
const api = {SPEC, Game, rng, swing, clamp, mix}; if (typeof module !== 'undefined') module.exports = api; else window.CRACKING = api;
})();
