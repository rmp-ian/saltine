/* SOUP OR BUST: the rules. No drawing in here, so it can be tested with node (see simulate.js in the private repo).
   z is distance down the stairs, y is height, x is sideways. Everything is in metres and seconds. */
(function(root){
/* What each step is made of. hop: how much of the fall comes back up. keep: how much forward speed survives. grip: how fast he stops when rolling. */
const FOODS={
  lettuce:{name:'Lettuce',hop:.60,keep:0.71,grip:5},
  marsh:{name:'Marshmallow',hop:.92,keep:0.88,grip:7,up:1.6},
  butter:{name:'Butter',hop:.42,keep:1.01,grip:.6},
  toast:{name:'Toast',hop:.46,keep:0.5,grip:8},
  brittle:{name:'Peanut brittle',hop:.66,keep:0.74,grip:6,kick:1.7}};
/* Everything you'd tune. */
const SPEC={steps:[23,29],g:15,r:.42,width:7,tee:5.5,
  perfect:.054,good:.17,late:.1,              /* seconds between your tap and the landing */
  boost:{perfect:{up:2.3,on:.96},good:{up:1.15,on:.42},none:{up:0,on:0},bad:{up:0,on:0}},
  minHop:1.5,maxHop:9.5,maxOn:7.7,
  sauce:{wait:2.2,tight:1.08,vary:.16},        /* the ketchup: head start, then how long it takes compared with a perfect run (1.1 is 10% longer) */
  bowl:6.5,crumbs:20,
  pts:{step:50,perfect:25,soup:1000,ring:[[.8,3000,'Dead center'],[2.2,1500,'Inner ring'],[4.2,700,'Outer ring'],[99,200,'Edge of the bowl']],crumb:20}};
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

function build(seed){
  const R=rng(seed),mood={};for(const k in FOODS)mood[k]=.6+R()*.8;
  const W={lettuce:.34*mood.lettuce,marsh:.15*mood.marsh,butter:.17*mood.butter,toast:.19*mood.toast,brittle:.15*mood.brittle};
  const n=SPEC.steps[0]+Math.floor(R()*(SPEC.steps[1]-SPEC.steps[0]+1)),steps=[];let z=0,y=0,last='',lastBad=false;
  for(let i=0;i<n;i++){let f;do{let t=R()*Object.values(W).reduce((a,b)=>a+b);for(f in W)if((t-=W[f])<0)break}while(f===last||(f==='toast'&&lastBad));
    lastBad=f==='toast'||last==='toast';last=f;const len=3.3+R()*1.5,drop=.75+R()*.6;
    steps.push({f,z0:z,z1:z+len,y,kick:R()<.5?-1:1});z+=len;y-=drop}
  return{seed,steps,end:z,bowl:{z:z+.6+SPEC.bowl,y:y-1.2,r:SPEC.bowl},rush:SPEC.sauce.tight+(R()-.5)*SPEC.sauce.vary,sauce:{from:0,to:0}}}
/* Every staircase is run by a perfect player before you see it. If they can't make it, it's thrown away.
   How long they took sets the speed of the ketchup, so a slow staircase gets slow ketchup. */
const made=new Map;
function stairs(seed){if(made.has(seed))return made.get(seed);
  for(let k=0;;k++){const m=build(seed+k*99991);let T=0;for(const p of [1,.85,.7]){const r=new Run(m);r.launch(p,0);while(r.phase==='run'&&r.t<60){if(r.air&&r.land&&r.tapped==null&&!r.sunk&&r.t>=r.land.time-1/90)r.tap();r.step(1/120)}if(r.result==='soup'&&(!T||r.t<T))T=r.t}
    if(!T&&k<60)continue;const S=SPEC.sauce,run=(T||25)*m.rush-S.wait,v=(m.end+3)/run;m.par=T;m.seed=seed;m.sauce={from:v*.84,to:v*1.16,over:run};made.set(seed,m);if(made.size>40)made.delete(made.keys().next().value);return m}}

class Run{
  constructor(seed){this.map=typeof seed==='object'?seed:stairs(seed);this.seed=seed;this.on=e=>{};this.reset()}
  reset(){Object.assign(this,{phase:'aim',t:0,x:0,y:SPEC.tee+SPEC.r,z:-2,vx:0,vy:0,vz:0,air:true,tapped:null,back:null,land:null,at:-1,far:0,streak:0,best:0,perfects:0,score:0,crumbs:SPEC.crumbs,sauce:-14,rest:0,result:null,bounces:0})}
  index(z){const S=this.map.steps;if(z<0||z>=this.map.end)return -1;let i=0;while(z>=S[i].z1)i++;return i}
  /* power 0 to 1, aim -1 to 1 */
  speed(power,aim){return{vz:3.2+power*5.6,vy:4.5+power*3.2,vx:aim*1.3}}
  launch(power,aim){if(this.phase!=='aim')return;Object.assign(this,this.speed(power,aim));this.phase='run';this.t=0;this.predict()}
  /* Where he comes down if nothing changes. The ring on the stairs uses this, so it is always right. */
  predict(from){const s=from||this;let{x,y,z,vx,vy,vz}=s,t=0;const h=1/120;while(t<8){vy-=SPEC.g*h;x+=vx*h;y+=vy*h;z+=vz*h;t+=h;const hit=this.floor(x,z);if(hit&&vy<0&&y-SPEC.r<=hit.y)break;if(y<this.map.bowl.y-6)break}
    const L={x,y:y-SPEC.r,z,in:t,time:this.t+t};if(!from)this.land=L;return L}
  floor(x,z){const b=this.map.bowl;if(z>=this.map.end)return Math.hypot(x,z-b.z)<=b.r+.7?{y:b.y,soup:true}:null;if(z<0)return z>-4?null:null;if(Math.abs(x)>SPEC.width/2+.15)return null;const i=this.index(z);return{y:this.map.steps[i].y,i}}
  /* ahead: how long after the last step the tap really happened, so a slow screen doesn't cost you */
  tap(ahead=0){if(this.phase!=='run')return;
    if(this.back&&this.t-this.back.t<=SPEC.late){const b=this.back;this.back=null;Object.assign(this,b.was);this.bounce(b.i,this.judge(this.t+ahead-b.t),b.vin,true);return}
    if(this.air&&this.tapped==null&&this.land&&!this.sunk){this.tapped=this.t+ahead;this.on({e:'tap'})}}
  judge(d){d=Math.abs(d);return d<=SPEC.perfect?'perfect':d<=SPEC.good?'good':'bad'}
  bounce(i,q,vin,redo){const s=this.map.steps[i],f=FOODS[s.f],b=SPEC.boost[q];
    if(!redo)this.back=q==='none'?{t:this.t,i,vin,was:{vx:this.vx,vz:this.vz,streak:this.streak,crumbs:this.crumbs,score:this.score}}:null;
    this.vz=Math.max(.0,Math.min(SPEC.maxOn,this.vz*f.keep+b.on));this.vy=Math.min(SPEC.maxHop,vin*f.hop+(f.up||0)+b.up);
    if(f.kick&&q!=='perfect')this.vx+=s.kick*f.kick*(q==='good'?.6:1);
    /* a clean tap steers him back to the middle */
    if(q==='perfect')this.vx=-this.x*.7;else if(q==='good')this.vx=this.vx*.4-this.x*.35;else this.vx*=.8;
    if(q==='perfect'){this.streak++;this.perfects++;this.best=Math.max(this.best,this.streak);this.score+=SPEC.pts.perfect*this.streak}else{this.streak=q==='good'?this.streak:0;this.crumbs=Math.max(0,this.crumbs-(q==='bad'?3:q==='none'?2:1))}
    this.air=this.vy>=SPEC.minHop;if(!this.air)this.vy=0;this.tapped=null;if(!redo)this.bounces++;
    if(this.air)this.predict();else this.land=null;this.on({e:'bounce',q,food:s.f,i,streak:this.streak,redo:!!redo,roll:!this.air})}
  pass(i){while(this.far<=i){this.far++;this.score+=SPEC.pts.step;this.on({e:'step',n:this.far})}}
  finish(r){if(this.phase==='over')return;const p=SPEC.pts;this.phase='over';this.result=r;
    if(r==='soup'){const b=this.map.bowl,d=Math.hypot(this.x,this.z-b.z),k=p.ring.find(k=>d<=k[0]);this.pass(this.map.steps.length-1);this.ring=k[2];this.ringPts=k[1];this.off=d;this.score+=p.soup+k[1]+this.crumbs*p.crumb}
    this.short=this.map.steps.length-Math.max(0,this.index(this.z));this.on({e:'over',r})}
  step(h){if(this.phase!=='run')return;this.t+=h;const S=this.map.sauce;
    if(S.from&&this.t>SPEC.sauce.wait){const k=Math.min(1,(this.t-SPEC.sauce.wait)/S.over),v=S.from+(S.to-S.from)*k;this.sauce=Math.max(this.sauce,-3)+(this.rest?Math.max(v,7):v)*h}
    if(this.air){this.vy-=SPEC.g*h;this.x+=this.vx*h;this.y+=this.vy*h;this.z+=this.vz*h;const b=this.map.bowl;
      if(this.z>=this.map.end){if(this.z>b.z+b.r-SPEC.r){this.z=b.z+b.r-SPEC.r;this.vz*=-.3}const w=Math.sqrt(Math.max(0,b.r*b.r-(this.z-b.z)**2));if(Math.abs(this.x)>w&&w>1){this.x=Math.sign(this.x)*w;this.vx*=-.3}
        if(this.y-SPEC.r<=b.y){this.y=b.y;this.finish('soup');return}}
      else{const f=this.floor(this.x,this.z);if(this.z>=0)this.pass(this.index(this.z)-1);
        if(f&&!this.sunk&&this.y-SPEC.r<=f.y&&this.vy<0){if(f.y-this.y>1.2){this.sunk=true}else{this.y=f.y+SPEC.r;if(this.sauce>=this.z){this.finish('sauce');return}const q=this.tapped==null?'none':this.judge(this.t-this.tapped);this.bounce(f.i,q,-this.vy)}}
        else if(!f&&this.z>=0){const i=this.index(this.z);if(this.y<this.map.steps[i].y)this.sunk=true;if(this.y<this.map.steps[i].y-5){this.finish('side');return}}}}
    else{const i=this.index(this.z);if(i<0||Math.abs(this.x)>SPEC.width/2+.15){this.air=true;this.tapped=null;this.vy=0;this.predict();return}
      const s=this.map.steps[i];if(this.y>s.y+SPEC.r+.02){this.air=true;this.vy=0;this.tapped=null;this.pass(i-1);this.predict();return}
      const g=FOODS[s.f].grip*h;this.vz=Math.max(0,this.vz-g);this.vx*=1-3*h;this.x+=this.vx*h;this.z+=this.vz*h;
      if(this.vz<=0){if(!this.rest)this.on({e:'stuck'});this.rest+=h}}
    /* Ketchup only gets him when he touches it. If it runs past underneath him, he's fine until he lands. */
    if(!this.air&&this.sauce>=this.z&&this.z>=0)this.finish(this.rest?'stuck':'sauce')}
}
const api={FOODS,SPEC,stairs,Run,rng};if(typeof module!=='undefined')module.exports=api;else root.SOUP=api;
})(this);
