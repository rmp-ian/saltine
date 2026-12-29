/* ANTS!: the rules. No drawing in here, so it can be tested with node.
   The yard is at the bottom: your cannon slides along it and fires up at three lanes. The middle lane is the gate, the sides are crates.
   Past the gate is the trail. s is distance up the trail from the gate, u is sideways on it (-1 to 1). */
(function(root){
/* Everything you'd tune. */
const SPEC={step:1/30,trail:34,yard:6,lane:1.7,edge:4.6,        /* sizes */
  rate:5,gate:8,cold:.25,warm:2.6,cool:3.5,line:4,volley:[1,1.4,2,2.8,4,5.6,8,11,15,21,29,40,56,78],   /* shots a second, the first gate, how weak a cold gate is, seconds to warm up and cool down, the red line (ants past it clog the gate), soldiers per shot at each cannon size */
  crackerSpeed:5.2,antSpeed:1.2,row:7,gap:.42,                  /* marching */
  most:900,shotsShown:5,
  ranks:[1,3,8,20,50,120,300],                                  /* how tough each size of ant is */
  boss:{speed:.72,held:.3,stomp:3.2,reach:3.4,kill:.55}};
/* What can be in a crate. secs is how many seconds of nonstop fire it takes to open. */
const CRATES={
  cannon:{name:'Bigger cannon',secs:4,up:1,w:5},
  crowd:{name:'Reinforcements',secs:2.6,crowd:5,w:2},
  jam:{name:'Tar pit',secs:2.4,jam:7,w:2},
  pepper:{name:'Air strike',secs:4.2,pepper:.6,w:1.5},
  jackpot:{name:'Big guns',secs:13,up:4,big:1,w:4},
  gate:{name:'Better gate',secs:9,gate:2,big:1,w:3},
  giant:{name:'Heavy armor',secs:8,giant:16,big:1,w:2},
  rush:{name:'Short fuse',secs:5,up:2,fuse:9,big:1,w:3},     /* gone when the fuse runs out */
  nest:{name:'Raid the nest',secs:4,up:3,ants:14,big:1,w:3}};    /* opening it lets out a rush of ants */
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- the level maker ---------- */
/* HARD is how strong each level's ants are. simulate.js works these out by having pretend players try them. */
let HARD=[1];
function level(n,hard){const R=rng(n*7919+17),boss=n>=3&&n%5===0||n===3,long=Math.min(62,34+n*1.6),k=n>100?56+(n-101)%45:n;
  const pick=(L)=>{let t=R()*L.reduce((a,c)=>a+CRATES[c].w,0);for(const c of L)if((t-=CRATES[c].w)<0)return c;return L[0]};
  const small=n<2?['cannon']:n<4?['cannon','crowd']:n<6?['cannon','crowd','jam']:['cannon','crowd','jam','pepper'],big=n<2?[]:n<4?['jackpot']:n<6?['jackpot','rush']:n<8?['jackpot','rush','gate']:n<10?['jackpot','rush','gate','nest']:['jackpot','rush','gate','nest','giant'];
  const flip=R()<.5&&n>2,sides=[[],[]];for(let i=0;i<14;i++){sides[flip?1:0].push(pick(small));if(big.length){let c;do c=pick(big);while(big.length>1&&i&&c===sides[flip?0:1][i-1]);sides[flip?0:1].push(n>12&&R()<.18?pick(small):c)}}
  /* lulls and rushes, as a list of how strong the column is second by second */
  const shape=[];let v=1;for(let t=0;t<long;){const d=3+R()*5,q=R();v=q<.24&&t>6?.25:q<.44&&t>10?1.75:.8+R()*.5;for(let i=0;i<d*2;i++)shape.push(v);t+=d}
  return{n,seed:n*104729+3,long,boss:boss?1:0,sides,shape,grow:n<2?5:Math.min(30,10+n),hard:hard??HARD[Math.min(k,HARD.length)-1]??1,look:Math.floor((n-1)/5)}}

class Game{
  constructor(L){this.L=L;this.on=()=>{};const N=SPEC.most+500;
    /* ants and crackers are kept as columns of numbers, because there can be a thousand of each */
    const team=()=>({n:0,s:new Float32Array(N),u:new Float32Array(N),hp:new Float32Array(N),v:new Float32Array(N),id:new Uint16Array(N)});this.A=team();this.C=team();
    this.R=rng(L.seed);this.t=0;this.x=0;this.size=0;this.gate=SPEC.gate;this.heat=1;this.food=100;this.over=null;this.shots=[];this.wait=0;this.jam=0;this.rowT=0;this.owed=0;this.boss=null;this.bossDue=L.boss?L.long*.5:0;this.kills=0;this.crates=[null,null];this.next=[0,0];this.back=[.6,L.sides[1].length&&L.n<3?6:.6];this.late=0;this.spawned=0;
    /* some of the column is already on its way */
    for(let s=14;s<SPEC.trail;s+=SPEC.gap)this.row(s,this.power(0)*.8)}
  add(T,s,u,hp,v){if(T.n>=T.s.length)return;const i=T.n++;T.s[i]=s;T.u[i]=u;T.hp[i]=hp;T.v[i]=v;T.id[i]=this.R()*65535}
  drop(T,i){const j=--T.n;T.s[i]=T.s[j];T.u[i]=T.u[j];T.hp[i]=T.hp[j];T.v[i]=T.v[j];T.id[i]=T.id[j]}
  /* strength of the column in hits a second. It snowballs: grow is how many times stronger it is by the end */
  power(t){const L=this.L;return 17*L.hard*L.grow**Math.min(1.1,t/L.long)*(L.shape[Math.min(L.shape.length-1,Math.floor(t*2))])}
  row(s,p,fast){const per=p*SPEC.gap/SPEC.antSpeed/SPEC.row,K=SPEC.ranks;let k=0;while(k<K.length-1&&per>K[k]*1.25)k++;const hi=this.deep&&per>K[k]?per:K[k],lo=k?K[k-1]:0,want=(per-lo)/(hi-lo);
    for(let i=0;i<SPEC.row;i++){const hp=this.R()<want?hi:lo;if(hp)this.add(this.A,s+(this.R()-.5)*.2,(i+.5)/SPEC.row*1.8-.9+(this.R()-.5)*.1,hp,fast||1);this.spawned+=hp}}
  /* what the gate multiplies by right now: it warms up while you feed it */
  get times(){return Math.max(1,Math.round(this.gate*(SPEC.cold+(1-SPEC.cold)*this.heat)))}
  fire(){return SPEC.rate*SPEC.volley[this.size]}
  crate(i){const k=this.L.sides[i][this.next[i]++%Math.max(1,this.L.sides[i].length)];if(!k)return null;const c=CRATES[k],hp=Math.max(6,Math.round(c.secs*this.fire()));return{k,...c,hp,max:hp,left:c.fuse||0,hit:0,age:0}}
  /* A rush of ants from the top of the trail. A versus mode would call this when the other player sends some. */
  surge(secs,hits){const n=Math.ceil(secs/1.6/(SPEC.gap/SPEC.antSpeed));for(let i=0;i<n;i++)this.row(SPEC.trail+i*SPEC.gap,hits*1.6,1.7)}
  open(i){const c=this.crates[i];this.crates[i]=null;this.back[i]=c.big?4.5:3.2;
    if(c.up)this.size=Math.min(SPEC.volley.length-1,this.size+c.up);if(c.gate)this.gate=Math.round(this.gate*c.gate);if(c.jam)this.jam=c.jam;if(c.crowd)this.crowd(this.fire()*this.gate*c.crowd*.5,90);
    if(c.pepper){let far=99;for(let j=0;j<this.A.n;j++)far=Math.min(far,this.A.s[j]);for(let j=this.A.n-1;j>=0;j--)if(this.A.s[j]<far+13){this.kills++;this.on('burst',this.A.s[j],this.A.u[j],1);this.drop(this.A,j)}if(this.boss)this.hurt(this.boss.max*.2)}
    if(c.giant){this.add(this.C,0,0,this.fire()*this.gate*c.giant*.55,.55)}
    if(c.ants)this.surge(3.2,this.power(Math.min(this.t,this.L.long))*c.ants/3.2);
    this.on('open',i,c)}
  crowd(total,n){n=Math.min(n,Math.max(8,SPEC.most-this.C.n));for(let i=0;i<n;i++)this.add(this.C,-this.R()*2.2,(this.R()-.5)*1.8,total/n,.9+this.R()*.2)}
  hurt(d){const b=this.boss;b.hp-=d;b.hit=.12;b.held=.3;if(b.hp<=0){this.on('bossdead',b.s);this.boss=null;this.kills+=50}}
  move(x){this.x=Math.max(-SPEC.edge,Math.min(SPEC.edge,x))}
  lane(x){return x<-SPEC.lane?0:x>SPEC.lane?2:1}
  step(){if(this.over)return;const h=SPEC.step,A=this.A,C=this.C,L=this.L;this.t+=h;this.jam=Math.max(0,this.jam-h);
    /* the column */
    const slow=this.jam>0?.25:1;if(this.t<L.long){this.rowT+=h*slow;const every=SPEC.gap/SPEC.antSpeed;while(this.rowT>=every){this.rowT-=every;this.row(SPEC.trail+.3,this.power(this.t))}}
    if(this.bossDue&&this.t>=this.bossDue){this.bossDue=0;const hp=this.power(this.t)/(L.shape[Math.floor(this.t*2)]||1)*8.5;this.boss={s:SPEC.trail,hp,max:hp,t:0,hit:0,held:0};this.on('boss')}
    this.near=this.front;this.clogged=this.near<SPEC.line;this.heat=Math.max(0,Math.min(1,this.heat+(this.clogged?-h/1.2:this.lane(this.x)===1?h/SPEC.warm:-h/SPEC.cool)));
    /* fire */
    this.wait-=h;if(this.wait<=0){this.wait+=1/SPEC.rate;const v=SPEC.volley[this.size],n=Math.min(Math.ceil(v),SPEC.shotsShown);for(let i=0;i<n;i++)this.shots.push({x:this.x+(i-(n-1)/2)*.3,y:.7+(i%2)*.25,n:v/n,l:this.lane(this.x)});this.on('fire',n)}
    for(let i=this.shots.length-1;i>=0;i--){const q=this.shots[i];q.y+=15*h;if(q.y<SPEC.yard)continue;this.shots.splice(i,1);
      if(q.l===1){let m=this.times,w=q.n;const full=C.n>SPEC.most*.6?4:C.n>SPEC.most*.3?2:1,c=Math.max(1,Math.round(m/full/(m>16?m/16:1)));for(let j=0;j<c;j++)this.add(C,-this.R()*.7,Math.max(-.92,Math.min(.92,q.x/1.7*.5+(this.R()-.5)*1.3)),w*m/c,.92+this.R()*.16);this.on('gate')}
      else{const j=q.l?1:0,c=this.crates[j];if(c){c.hp-=q.n;c.hit=.1;this.on('hit',j,c);if(c.hp<=0)this.open(j)}else this.on('miss',j)}}
    for(let i=0;i<2;i++){const c=this.crates[i];if(c){c.age+=h;c.hit=Math.max(0,c.hit-h);if(c.fuse&&(c.left-=h)<=0){this.crates[i]=null;this.back[i]=2.5;this.on('gone',i,c)}}else if((this.back[i]-=h)<=0&&L.sides[i].length){this.crates[i]=this.crate(i);this.on('crate',i,this.crates[i])}}
    /* march */
    for(let i=0;i<A.n;i++)A.s[i]-=SPEC.antSpeed*A.v[i]*(A.s[i]<0?2.2:slow)*h;
    for(let i=C.n-1;i>=0;i--){C.s[i]+=SPEC.crackerSpeed*C.v[i]*h;if(C.s[i]>SPEC.trail+1)this.drop(C,i)}
    /* fight: sort the ants into little squares, then each cracker hits whoever is in its square or next to it */
    const B=80,W=6,cell=this.cell??=new Int32Array((B+2)*W),link=this.link??=new Int32Array(A.s.length),sq=(s,u)=>{const a=Math.floor(s/.45)+1,b=Math.max(0,Math.min(W-1,Math.floor((u+1)/2*W)));return a<0||a>=B?-1:a*W+b};cell.fill(-1);
    for(let i=0;i<A.n;i++){const k=sq(A.s[i],A.u[i]);if(k<0)link[i]=-1;else{link[i]=cell[k];cell[k]=i}}
    for(let i=C.n-1;i>=0;i--){const k=sq(C.s[i],C.u[i]);if(k<0)continue;const c=k%W;let left=C.hp[i];
      for(const o of[0,W,-1,1,W-1,W+1]){if((o%W===-1||o===W-1)&&c===0||(o===1||o===W+1)&&c===W-1)continue;let j=cell[k+o];while(j>=0&&left>0){if(A.hp[j]>0){const d=Math.min(left,A.hp[j]);A.hp[j]-=d;left-=d}j=link[j]}if(left<=0)break}
      if(left<=.001){this.on('pop',C.s[i],C.u[i]);this.drop(C,i)}else C.hp[i]=left}
    /* shots also squash ants that got into the yard */
    for(let i=A.n-1;i>=0;i--){if(A.hp[i]<=.001){this.kills++;this.on('burst',A.s[i],A.u[i],0);this.drop(A,i);continue}
      if(A.s[i]<-.2){const x=A.u[i]*1.5,y=SPEC.yard+A.s[i];const q=this.shots.findIndex(q=>Math.abs(q.x-x)<.5&&Math.abs(q.y-y)<.6);if(q>=0){const d=Math.min(A.hp[i],this.shots[q].n*3);A.hp[i]-=d;this.shots.splice(q,1);if(A.hp[i]<=.001){this.kills++;this.on('burst',A.s[i],A.u[i],0);this.drop(A,i);continue}}
        if(A.s[i]<=-SPEC.yard+.4){this.food-=2.5;this.on('eat',A.u[i]);this.drop(A,i)}}}
    /* the beetle */
    const b=this.boss;if(b){b.t+=h;b.hit=Math.max(0,b.hit-h);b.held=Math.max(0,b.held-h);b.s-=SPEC.boss.speed*(b.held>0?SPEC.boss.held:1)*slow*h;let dmg=0;for(let i=C.n-1;i>=0;i--)if(C.s[i]>b.s-1.1&&C.s[i]<b.s+1.5){dmg+=C.hp[i];this.on('pop',C.s[i],C.u[i]);this.drop(C,i)}if(dmg)this.hurt(dmg);
      if(this.boss&&b.t>=SPEC.boss.stomp){b.t=0;for(let i=C.n-1;i>=0;i--)if(C.s[i]<b.s&&C.s[i]>b.s-SPEC.boss.reach&&this.R()<SPEC.boss.kill){this.on('pop',C.s[i],C.u[i]);this.drop(C,i)}this.on('stomp',b.s)}
      if(this.boss&&b.s<-2.5){this.food=0}}
    if(this.food<=0){this.food=0;this.over='lost';this.on('over','lost')}
    else if(this.t>=L.long&&!A.n&&!this.boss&&!this.bossDue){this.over='won';this.stars=this.food>=95?3:this.food>=60?2:1;this.on('over','won')}}
  /* how far through the level you are, 0 to 1 */
  get done(){return Math.min(1,this.t/(this.L.long+18))}
  get front(){let f=99;for(let i=0;i<this.A.n;i++)if(this.A.s[i]<f)f=this.A.s[i];return Math.min(f,this.boss?this.boss.s-3:99)}
}
const api={SPEC,CRATES,level,Game,rng,setHard:h=>{HARD=h}};if(typeof module!=='undefined')module.exports=api;else root.ANTS=api;
})(this);
