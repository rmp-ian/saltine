/* ANTS!: versus rules. Two players each hold their own gate. Opening crates fills your attack meter, and letting it go sends a rush of ants down
   the other player's trail. The normal ants keep getting stronger, so a match always ends. Nothing in here knows about the internet. */
(function(root){
const A=typeof module!=='undefined'?require('./rules.js'):root.ANTS;
/* Everything you'd tune. */
const VS={full:6,                                        /* size of the attack meter */
  pips:{cannon:1,crowd:1,jam:1,pepper:1,rush:2,gate:2,nest:2,giant:2,jackpot:3},   /* what each crate adds */
  start:.8,double:30,late:82,rush:15,                    /* strength of the normal ants, seconds for them to double, and after 'late' seconds they double every 'rush' */
  wave:17,save:1.3,quick:1.75,early:.3};                              /* size of an attack, how much saving up pays (1 would be nothing), how fast sent ants run, how weak a wave is at the very start (full strength from 1:00) */
const small=['cannon','cannon','crowd','jam','pepper'],big=['jackpot','rush','gate','nest','giant','rush'];
function arena(seed){const R=A.rng(seed),L=l=>{const o=[];for(let i=0;i<40;i++){let k;do k=l[Math.floor(R()*l.length)];while(l===big&&k===o[i-1]);o.push(k)}return o},sides=[L(small),L(big)];sides[0][0]='cannon';if(R()<.5)sides.reverse();
  const shape=[];let v=1;for(let t=0;t<400;){const d=3+R()*5,q=R();v=q<.2&&t>8?.4:q<.38&&t>14?1.5:.85+R()*.4;for(let i=0;i<d*2;i++)shape.push(v);t+=d}
  return{n:0,seed,long:9999,boss:0,sides,shape,grow:1,hard:1,look:Math.floor(R()*5)}}
class Versus extends A.Game{
  /* ease: softer numbers for this match, used against the bot */
  constructor(seed,ease){const L=arena(seed);L.ease={...VS,...ease};super(L);this.kind='vs';this.deep=true;this.charge=0;this.sent=0;this.took=0}
  base(t){const e=this.L.ease;return 17*e.start*2**(t/e.double+Math.max(0,t-e.late)/e.rush)}
  power(t){return this.base(t)*(this.L.shape[Math.floor(t*2)]||1)}
  open(i){const k=this.crates[i].k;super.open(i);this.charge=Math.min(VS.full,this.charge+(VS.pips[k]||1));this.on('charge',this.charge)}
  /* let go of the meter. Returns how many pips went. */
  attack(){const n=this.charge;if(!n||this.over)return 0;this.charge=0;this.sent+=n;this.on('attack',n);return n}
  /* a rush sent by the other player. It grows with the match, but skips the steep climb at the end: a full one at 2:00 is 4 times the 1:00 one */
  hit(n){this.took+=n;const secs=1.5+n*.55,e=this.L.ease,total=17*e.start*2**(this.t/e.double)*Math.min(1,VS.early+(1-VS.early)*this.t/60)*e.wave*n**VS.save;const rows=Math.ceil(secs/(A.SPEC.gap/A.SPEC.antSpeed)),per=total/rows/(A.SPEC.gap/A.SPEC.antSpeed);for(let i=0;i<rows;i++)this.row(A.SPEC.trail+i*A.SPEC.gap*.8,per,VS.quick);this.on('wave',n)}
}
/* A pretend player, for practice and for testing the balance.
   guard: how close the ants get before it defends. slip: how sloppy it is. save: attacks once the meter has this many. sly: attacks when you're away from your gate. */
class Bot{constructor(o,seed){Object.assign(this,{guard:9,slip:.4,save:3,sly:0},o);this.R=A.rng(seed);this.think=0;this.want=1}
  act(g,foe){this.think-=A.SPEC.step;if(this.think<=0){const R=this.R;this.think=.22+this.slip*R()*1.1;if(g.t<(this.hold||0))g.charge=Math.min(g.charge,1);const f=g.front+(R()-.5)*this.slip*9;
      if(f<this.guard||this.want===1&&f<this.guard+3)this.want=1;else{let b=1,bv=0;for(let i=0;i<2;i++){const c=g.crates[i];if(!c)continue;const s=c.hp/g.fire();let v=(c.up||0)*1.6+(c.gate?4:0)+(c.giant?2.4:0)+(c.crowd?1:0)+(c.jam?1:0)+(c.pepper?1.6:0)+(VS.pips[c.k]||1)*.7;if(c.fuse&&s>c.left-.3)v=0;if(c.ants&&f<this.guard+6)v=0;v=v/(s+1.2)*(1+this.slip*(R()-.5));if(v>bv){bv=v;b=i?2:0}}this.want=b}
      if(g.charge>=this.save&&(!this.sly||g.charge>=6||foe.lane(foe.x)!==1&&foe.front<16))return g.attack()}
    g.move([-3.3,0,3.3][this.want]);return 0}}
/* How hard the bot is, level by level. The first ones give you time to build. Beating it moves you up, losing moves you down.
   ease is the match (ants and waves), brain is the bot. hold: seconds before it may save up an attack. */
A.botLevel=n=>{const k=Math.min(1,(n-1)/9),mix=(a,b)=>a+(b-a)*k;return{
  ease:{start:mix(.35,VS.start),double:mix(60,VS.double),late:mix(170,VS.late),rush:mix(22,VS.rush),wave:mix(6,VS.wave)},   /* your field */
  its:{start:mix(1,VS.start),double:mix(34,VS.double),late:mix(70,VS.late),rush:VS.rush,wave:mix(21,VS.wave)},                  /* the bot's field */
  brain:{slip:mix(2.4,.2),guard:mix(6,9),save:n<3?2:3,hold:mix(45,0),sly:n>6?1:0}}};
A.Bot=Bot;A.Versus=Versus;A.VS=VS;if(typeof module!=='undefined')module.exports=A;
})(this);
