/* TWO PLAYERS, ONE MACHINE.
   The host's browser runs the machine. Ten times a second it sends where everything is, and the guest's browser fills in the motion between.
   The guest sends back only what their hands are doing. It all goes through the same Firebase "rooms" that the roulette tables use. */
const DUO_FB={apiKey:'AIzaSyDyRaCnNSoie7FF62-KmFIjrozEXEa3_s0',authDomain:'eastlin-roulette.firebaseapp.com',databaseURL:'https://eastlin-roulette-default-rtdb.firebaseio.com',projectId:'eastlin-roulette',storageBucket:'eastlin-roulette.firebasestorage.app',messagingSenderId:'967692604618',appId:'1:967692604618:web:2180048ed8a7f0f9571033'};
let duoApi=null;
async function duoConnect(){if(duoApi)return duoApi;if(window.__DUOMOCK)return duoApi=window.__DUOMOCK;
  const B='https://www.gstatic.com/firebasejs/10.14.1/',[A,U,Db]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-database.js')]);
  const app=A.initializeApp(DUO_FB),auth=U.initializeAuth(app,{persistence:U.browserSessionPersistence}),cred=await U.signInAnonymously(auth),db=Db.getDatabase(app),R=p=>Db.ref(db,p);
  return duoApi={uid:cred.user.uid,get:async p=>{const s=await Db.get(R(p));return s.exists()?s.val():null},set:(p,v)=>Db.set(R(p),v),remove:p=>Db.remove(R(p)),on:(p,cb)=>Db.onValue(R(p),s=>cb(s.val()),()=>cb(null)),gone:p=>Db.onDisconnect(R(p)).remove(),stay:p=>Db.onDisconnect(R(p)).cancel()}}

class Duo{
  /* hooks: seat(hands) a partner sat down, hands(new, old), left(), snap(data), over(reason) */
  constructor(hooks){this.k=hooks;this.off=[];this.role='';this.code='';this.partner=null;this.last=null;this.mine={};this.sent='';this.sentAt=0;this.busy=0;this.heard=0;this.dead=false}
  path(p){return`rooms/PK${this.code}/${p}`}
  async host(name,hard){const f=this.f=await duoConnect();this.role='host';this.code=[...crypto.getRandomValues(new Uint32Array(5))].map(x=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x%31]).join('');
    await f.set(this.path('lease'),{uid:f.uid,until:Date.now()+43200000});await f.set(this.path('meta'),{g:'pachinko',n:name,hard:!!hard,at:Date.now()});f.gone(this.path('live'));f.gone(this.path('lease'));
    this.off.push(f.on(this.path('players'),v=>{if(this.dead)return;const L=Object.entries(v||{}).filter(([u])=>u!==f.uid);let me=L.find(([u])=>u===this.partner);
      if(this.partner&&!me){this.partner=null;this.last=null;this.k.left()}
      if(!this.partner&&L.length){me=L.sort((a,b)=>(a[1].j||0)-(b[1].j||0))[0];this.partner=me[0];this.last=me[1];this.k.seat(me[1]);return}
      if(me){const o=this.last;this.last=me[1];this.k.hands(me[1],o)}}));return this.code}
  async look(code){const f=this.f=await duoConnect();this.code=code;const m=await f.get(this.path('meta')),l=m&&await f.get(this.path('lease'));return m&&l?m:null}
  async join(hands){const f=this.f;this.role='guest';const L=Object.keys(await f.get(this.path('players'))||{}).filter(u=>u!==f.uid);if(L.length)return'full';
    f.gone(this.path('players/'+f.uid));this.mine={...hands,j:Date.now()};await f.set(this.path('players/'+f.uid),this.mine);this.heard=performance.now();let seen=false;
    this.off.push(f.on(this.path('live'),v=>{if(this.dead)return;if(v==null){if(seen)this.k.over('left');return}seen=true;this.heard=performance.now();let d;try{d=JSON.parse(v)}catch(e){return}if(d.u&&d.u!==f.uid)return this.k.over('full');this.k.snap(d)}));return'ok'}
  /* Host: send the machine. Skipped while the connection is behind, so it never piles up. */
  send(d){if(this.dead||this.busy>3||!this.partner)return;d.u=this.partner;this.busy++;this.f.set(this.path('live'),JSON.stringify(d)).catch(()=>{}).finally(()=>this.busy--)}
  /* Guest: send your hands when they change, or every two seconds. */
  hands(h){if(this.dead||this.busy>3)return;const s=JSON.stringify(h),n=performance.now();if(s===this.sent&&n-this.sentAt<2000)return;this.sent=s;this.sentAt=n;this.busy++;this.f.set(this.path('players/'+this.f.uid),{...h,j:this.mine.j}).catch(()=>{}).finally(()=>this.busy--)}
  quiet(){return this.role==='guest'&&performance.now()-this.heard>4000}
  end(){if(this.dead)return;this.dead=true;this.off.forEach(u=>u&&u());const f=this.f,q=p=>f.remove(this.path(p)).catch(()=>{});if(!f)return;if(this.role==='host'){q('live');setTimeout(()=>q('lease'),400)}else if(this.role==='guest')q('players/'+f.uid)}
}

/* ---------- packing the machine into a small message, and back ---------- */
const r0=Math.round,r1=v=>Math.round(v*100)/100;
function pack(M,seq,ev,hid){const s=M.spin,j=M.jack,b=M.boss,g=M.goal;return{q:seq,c:r1(M.clock),b:M.live.flatMap(b=>[b.id,b.o+(b.rail?2:0),r0(b.x),r0(b.y),r0(b.vx/4),r0(b.vy/4)]),
  p:M.players.map(p=>({b:p.balls,a:r1(p.aim),h:r1(p.heat),s:p.stage,T:r1(p.stageT),r:r1(p.rest),R:r1(p.restMax),n:p.name,k:p.ball,c:p.acked|0,e:p.easy?1:0})),
  h:M.hold.map(h=>[h.tint,h.show?1:0]),s:s&&{id:s.id,win:s.win,mini:s.mini,prize:s.prize,show:s.show,tint:s.tint,kind:s.kind,d:s.d,dur:s.dur,again:s.again,rush:s.rush,scene:s.scene,t:r1(s.t)},
  j:j&&{round:j.round,total:j.total,n:j.n,open:j.open,t:r1(j.t),first:j.first},m:M.mode,r:M.rush,w:M.bowl,W:M.won,f:r1(M.flap),S:M.toShow,H:M.bothHot,o:M.stats.since,
  B:b&&{i:b.i,hp:b.hp,max:b.max,t:r1(b.t),stole:b.stole,over:b.over,chomp:r1(b.chomp),hit:r1(b.hit)},G:g&&{k:g.k,n:g.n,need:g.need,t:r1(g.t),s:g.s,text:g.text},t:M.thief&&{i:M.thief.i,t:r1(M.thief.t)},U:M.up,X:M.hard?1:0,e:ev,z:hid?1:0}}
function unpack(M,d,adj){M.clock+=Math.abs(d.c-M.clock)>1?d.c-M.clock:(d.c-M.clock)*.2;M.mode=d.m;M.rush=d.r;M.bowl=d.w;M.won=d.W;M.flap=d.f;M.toShow=d.S;M.bothHot=d.H;M.stats.since=d.o;M.up=d.U||{};M.hard=!!d.X;M.boss=d.B||null;M.goal=d.G||null;M.thief=d.t||null;M.jack=d.j||null;M.hold=(d.h||[]).map(([tint,show])=>({tint,show}));
  d.p.forEach((p,i)=>{const q=M.players[i],mine=i===M.me;q.balls=p.b+(mine?adj-p.c:0);if(!mine){q.aim=p.a}q.heat=p.h;q.stage=p.s;q.stageT=p.T;q.rest=p.r;q.restMax=p.R||1;q.name=p.n;q.ball=p.k});
  const seen=new Set;for(let i=0;i<d.b.length;i+=6){const [id,o,x,y,vx,vy]=d.b.slice(i,i+6);seen.add(id);let b=M.live.find(b=>b.id===id);if(!b){b={id,o:o%2,x,y,rail:o>1,slow:0,rot:0,vr:0,vx:vx*4,vy:vy*4,born:M.clock};M.live.push(b);continue}
    const dx=x-b.x,dy=y-b.y,far=dx*dx+dy*dy>1600;b.x+=dx*(far?1:.4);b.y+=dy*(far?1:.4);b.vx=vx*4;b.vy=vy*4;b.rail=o>1}
  M.live=M.live.filter(b=>seen.has(b.id));const s=d.s;let fresh=null;if(!s)M.spin=null;else if(M.spin?.id!==s.id){M.spin=s;fresh=s}else if(Math.abs(M.spin.t-s.t)>.3)M.spin.t=s.t;return fresh}
