/* ANTS!: road levels. Your squad is your firepower and your life. Bugs come down the middle; the side lanes are walled off, and behind each wall
   a line of fresh soldiers is waiting to walk down to you. x is sideways, z is distance up the road from the squad. */
(function(root){
const A=typeof module!=='undefined'?require('./rules.js'):root.ANTS;
/* Everything you'd tune. */
const ROAD={start:3,rate:3.2,shot:24,far:26,line:6,top:40,           /* soldiers, shots a second each, shot speed, how far they reach, where the walls stand */
  walk:1.45,rush:3,half:1.45,row:6,gap:.5,side:3.35,             /* bug speed, how much faster past the walls, width of the middle lane */
  walls:[{hp:4.2,men:1,name:'+1 each'},{hp:44,men:3,name:'+3 each'}], /* hp is in seconds of fire from the starting squad */
  batch:8,again:1.9,line_gap:.95,line_speed:4.6,gun:1.55,crush:.3,most:420,
  two:15,three:40}   /* soldiers left at the end for two and three stars */;
const K=A.SPEC.ranks;
class Road{
  constructor(L){this.kind='road';this.L=L;this.on=()=>{};const R=this.R=A.rng(L.seed+77);this.t=0;this.x=0;this.men=ROAD.start;this.power=1;this.gun=0;this.lost=0;this.got=ROAD.start;this.over=null;this.shots=[];this.wait=0;this.bugs=[];this.rowT=0;this.kills=0;this.things=[];this.near=99;this.hurtT=0;
    const flip=R()<.5?1:0,base=ROAD.start*ROAD.rate;this.walls=ROAD.walls.map((w,i)=>({side:(i^flip)?1:-1,men:w.men,name:w.name,hp:Math.round(w.hp*base),max:Math.round(w.hp*base),hit:0,open:false,line:[],wait:0,left:0})).sort((a,b)=>a.side-b.side);
    /* what comes down the middle besides bugs: prizes on barriers, brutes, and the beetle at the end */
    const T=L.long,list=[[.2,'gun'],[.42,'brute'],[.55,R()<.5?'men':'gun'],[.76,R()<.6?'gun':'men']];if(L.n>12)list.push([.66,'brute']);if(L.n>24)list.push([.34,'brute']);this.plan=list.map(([k,what])=>({t:T*(k+(R()-.5)*.05),what})).concat([{t:T,what:'boss'}]).sort((a,b)=>a.t-b.t);
    for(let z=19;z<ROAD.top;z+=ROAD.gap)this.row(z,this.force(0)*.8)}
  /* strength of the bugs in hits a second */
  force(t){const L=this.L;return 3.4*L.hard*(9+Math.min(26,L.n*.9))**Math.min(1.05,t/L.long)*L.shape[Math.min(L.shape.length-1,Math.floor(t*2))]}
  calm(t){return this.force(t)/L_shape(this.L,t)}
  row(z,p){const per=p*ROAD.gap/ROAD.walk/ROAD.row,k=Math.max(0,K.findIndex(h=>per<=h*1.25)),kk=per>K[K.length-1]*1.25?K.length-1:k,hi=K[kk],lo=kk?K[kk-1]:0,want=(per-lo)/(hi-lo);for(let i=0;i<ROAD.row;i++){const hp=this.R()<want?hi:lo;if(hp&&this.bugs.length<ROAD.most)this.bugs.push({x:((i+.5)/ROAD.row*2-1)*ROAD.half+(this.R()-.5)*.25,z:z+(this.R()-.5)*.25,hp,max:hp,id:this.R()*65535|0})}}
  fire(){return this.men*ROAD.rate*this.power}
  get width(){return Math.min(1.35,.18+Math.sqrt(this.men)*.17)}
  lane(x){return x<-1.75?0:x>1.75?2:1}
  move(x){this.x=Math.max(-4.1,Math.min(4.1,x))}
  lose(n,x){n=Math.min(this.men,Math.max(1,Math.round(n)));this.men-=n;this.lost+=n;this.hurtT=.25;this.on('ouch',n,x??this.x);if(this.men<=0)this.finish('lost')}
  join(n){this.men+=n;this.got+=n;this.on('join',n)}
  finish(r){if(this.over)return;this.over=r;this.stars=this.men>=ROAD.three?3:this.men>=ROAD.two?2:1;this.on('over',r)}
  surge(secs,hits){for(let i=0;i<secs/ROAD.gap*ROAD.walk;i++)this.row(ROAD.top+i*ROAD.gap,hits)}
  step(){if(this.over)return;const h=A.SPEC.step,L=this.L;this.t+=h;this.hurtT=Math.max(0,this.hurtT-h);
    if(this.t<L.long){this.rowT+=h;while(this.rowT>=ROAD.gap/ROAD.walk){this.rowT-=ROAD.gap/ROAD.walk;this.row(ROAD.top,this.force(this.t))}}
    while(this.plan.length&&this.t>=this.plan[0].t){const{what}=this.plan.shift(),f=this.calm(Math.min(this.t,L.long)),hp=Math.max(12,Math.round(f*(what==='boss'?11:what==='brute'?3.4:4.2)));this.things.push({what,x:0,z:ROAD.top,hp,max:hp,hit:0,swing:0,v:what==='boss'?1.25:ROAD.walk});this.on('coming',what)}
    /* fire: a few bright shots that stand for the whole squad */
    this.wait-=h;if(this.wait<=0){this.wait+=.13;const n=Math.min(9,this.men),d=this.fire()*.13/n,w=this.width;for(let i=0;i<n;i++)this.shots.push({x:this.x+(n>1?(i/(n-1)*2-1)*w:0),z:.9+(i%3)*.3,d});this.on('fire',n)}
    const S=this.shots,B=this.bugs,gone=new Set;for(let i=S.length-1;i>=0;i--){const q=S[i],z0=q.z;q.z+=ROAD.shot*h;let hit=null,hz=99;const l=this.lane(q.x);
      if(z0<ROAD.line||l===1)for(const b of B)if(b.hp>0&&b.z>z0-.5&&b.z<q.z+.35&&Math.abs(b.x-q.x)<(b.max>15?.5:.36)&&b.z<hz){hit=b;hz=b.z}
      for(const b of this.things)if(b.hp>0&&b.z>z0-.7&&b.z<q.z+.6&&Math.abs(b.x-q.x)<(b.what==='boss'?1.6:b.what==='brute'?1:1.5)&&b.z<hz){hit=b;hz=b.z}
      if(l!==1){const w=this.walls[l?1:0];if(!w.open&&q.z>=ROAD.line&&ROAD.line<hz){S.splice(i,1);w.hp-=q.d;w.hit=.1;this.on('wall',w);if(w.hp<=0){w.open=true;w.left=ROAD.batch;for(let k=0;k<ROAD.batch;k++)w.line.push(ROAD.line+1+k*ROAD.line_gap*ROAD.line_speed*.55);this.on('open',w)}continue}}
      if(hit){let d=q.d;while(d>0&&hit){const k=Math.min(d,hit.hp);hit.hp-=k;d-=k;hit.hit=.08;if(hit.hp<=.001&&!hit.what){gone.add(hit);this.kills++;this.on('burst',hit.x,hit.z,hit.max)}hit=null}S.splice(i,1);this.on('spark',q.x,hz)}else if(q.z>ROAD.far)S.splice(i,1)}
    /* side lanes: once a wall is down, soldiers keep walking down that lane */
    for(const w of this.walls){w.hit=Math.max(0,w.hit-h);if(!w.open)continue;if(!w.line.length){w.open=false;w.max=w.hp=Math.round(w.max*ROAD.again);this.on('rebuilt',w);continue}
      for(let i=w.line.length-1;i>=0;i--){w.line[i]-=ROAD.line_speed*h;if(w.line[i]<=.4){const here=this.lane(this.x)===(w.side>0?2:0);w.line.splice(i,1);if(here)this.join(w.men)}}}
    /* bugs march, then go for the squad once they're past the walls */
    this.near=99;for(let i=B.length-1;i>=0;i--){const b=B[i];if(gone.has(b)){B.splice(i,1);continue}if(b.hit)b.hit=Math.max(0,b.hit-h);if(b.z<ROAD.line){const dx=this.x+((b.id%7)/3-1)*this.width-b.x;b.x+=Math.sign(dx)*Math.min(Math.abs(dx),2.6*h);b.z-=ROAD.walk*ROAD.rush*h}else b.z-=ROAD.walk*h;if(b.z<this.near)this.near=b.z;
      if(b.z<.45){B.splice(i,1);if(Math.abs(b.x-this.x)<this.width+.7)this.lose(b.max>15?3:b.max>2?2:1,b.x);else this.on('burst',b.x,b.z,1);if(this.over)return}}
    for(let i=this.things.length-1;i>=0;i--){const b=this.things[i];b.hit=Math.max(0,b.hit-h);
      if(b.hp<=0){this.things.splice(i,1);this.on('down',b);this.kills++;if(b.what==='gun'){this.gun++;this.power*=ROAD.gun}else if(b.what==='men')this.join(4+Math.round(this.men*.3));continue}
      const mean=b.what==='boss'||b.what==='brute';if(mean&&b.z<ROAD.line){const dx=this.x-b.x;b.x+=Math.sign(dx)*Math.min(Math.abs(dx),1.5*h)}
      if(mean&&b.z<1.9){b.swing+=h;if(b.swing>=(b.what==='boss'?1:1.2)){b.swing=0;this.on('swing',b);if(Math.abs(b.x-this.x)<1.7)this.lose(2+this.men*(b.what==='boss'?.4:.22),b.x);if(this.over)return}}else b.z-=b.v*h;
      this.near=Math.min(this.near,b.z);
      if(!mean&&b.z<.5){this.things.splice(i,1);const hit=Math.abs(this.x)<1.5+this.width;this.on('passed',b,hit);if(hit){this.lose(1+this.men*ROAD.crush,0);if(this.over)return}}}
    if(this.t>=L.long&&!this.plan.length&&!this.things.length&&!B.length)this.finish('won')}
  get done(){return Math.min(1,this.t/(this.L.long+26))}
  get front(){return this.near}
}
const L_shape=(L,t)=>L.shape[Math.min(L.shape.length-1,Math.floor(t*2))]||1;
A.Road=Road;A.ROAD=ROAD;
/* Which levels are roads: random, but at least one in any three in a row and never more than two together. The first few are fixed so each kind gets taught.
   The order is the same for everyone, and past 100 it follows the difficulty, which repeats levels 56 to 100. Changing SEED means tuning levels.js again. */
const SEED=10,ROADS=(()=>{const R=A.rng(SEED),L=[0,0,0,0,1,0,0,1,0];for(let n=9;n<=100;n++){const a=L[n-1],b=L[n-2];L.push(!a&&!b?1:a&&b?0:R()<.4?1:0)}return L})();
A.isRoad=n=>!!ROADS[n>100?56+(n-101)%45:n];A.start=n=>new(A.isRoad(n)?Road:A.Game)(A.level(n));
if(typeof module!=='undefined')module.exports=A;
})(this);
