/* Drawing, sound, controls and the store. Rules are in machine.js. The cracker, balls and scenes are in scenes.js. */
{
const $=i=>document.getElementById(i),fmt=n=>Math.floor(n).toLocaleString('en-US'),still=matchMedia('(prefers-reduced-motion:reduce)').matches,mouse=matchMedia('(hover:hover) and (pointer:fine)').matches;
document.querySelectorAll(mouse?'.ph':'.pc').forEach(e=>e.hidden=true);
const TINT={'':'#8d7bb5',blue:'#39a0ff',green:'#2fd36b',red:'#ff2f4d',gold:'#ffc21a',rainbow:'#fff'},hue=t=>`hsl(${t*260%360} 95% 62%)`,tint=(k,t)=>k==='rainbow'?hue(t):TINT[k];
const NUM=['','#39a0ff','#2fd36b','#ff8a1f','#b765ff','#17c9c4','#ff5fa8','#ff2f4d'];
const save={balls:0,prizes:{},own:{},up:{},off:{},ball:'cracker',easy:false,aim:.25,vol:{},stats:null,name:'',stars:0,trouble:false};
try{const o=JSON.parse(localStorage.getItem('pachinko.v1')||'{}');Object.assign(save,o);if(o.steel&&!o.ball)save.ball='steel';if(o.mute)save.vol.all=0;delete save.steel;delete save.mute}catch(e){}
for(const k of['duck','tv','gold','machine'])if(save.prizes[k]){SaltineTrophies.add(k);delete save.prizes[k]}
if(!BALLS[save.ball])save.ball='cracker';
const oops=[];addEventListener('error',e=>e.message&&oops.push(e.message));

/* ---------- sound: all made here, no files. Every sound belongs to a channel you can turn down. ---------- */
const CHAN={all:'Everything',pins:'Pins',launch:'Launching',cups:'Cups and gates',screen:'The screen',wins:'Wins and jackpots',heat:'Heat'},vol=k=>save.vol[k]??1;
let ac,out,noise,lastTick=0,crackle;const bus={};
function wake(){if(!ac){try{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();const c=ac.createDynamicsCompressor();out.connect(c);c.connect(ac.destination);for(const k in CHAN)if(k!=='all'){bus[k]=ac.createGain();bus[k].connect(out)}noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;levels()}catch(e){ac=null}}ac?.resume?.()}
function levels(){if(!ac)return;out.gain.value=.5*vol('all')**1.6;for(const k in bus)bus[k].gain.value=vol(k)**1.6}
function tone(ch,f,d=.1,v=.15,type='triangle',at=0,to){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(bus[ch]);o.start(t);o.stop(t+d+.02)}
function hiss(ch,d,v,f,at=0){if(!ac)return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(bus[ch]);s.start(t);s.stop(t+d)}
const tune=(ch,n,gap,v=.14,type='square')=>n.forEach((f,i)=>f&&tone(ch,f,gap*1.7,v,type,i*gap));

/* ---------- what the machine reports ---------- */
const fx=[],pops=[];let shake=0,flash=0,banner=null,cap=null,scene=null,last=[3,5,7],zoom=0;
const dancer=new Doll(56,96,1),chef=new Doll(140,70,.85);dancer.face='happy';
const say=(t,s=2.4,sub='')=>banner={t,s,m:s,sub};
const HOT=['','HEATING UP','COOKING','SIZZLING','ON FIRE'];
const H={
  shoot(){hiss('launch',.05,.09,900);tone('launch',170,.05,.05,'square',0,90)},
  tick({p,v}){const n=performance.now();if(n-lastTick<18)return;lastTick=n;tone('pins',2300+p[0]*2.2+rnd(-90,90),.035,cl(v/5200,.008,.05),'sine')},
  full(){tone('cups',150,.08,.05,'square')},
  start(b){other=b.o!==M.me;burst(b,'#ff5fa8',10);tone('cups',other?700:880,.12,other?.05:.12);tone('cups',other?1050:1320,.16,other?.05:.11,'triangle',.07)},side(b){burst(b,'#39a0ff',4);if(b.o===M.me)tone('cups',660,.09,.07)},
  pay({n,x,y,o}){if(pops.length<30)pops.push({x,y,t:0,s:'+'+fmt(n),z:n>=60?30:n>=20?25:20,k:M.duo?CO[o]:''});if(o===M.me)for(let i=0;i<Math.min(n,5);i++)hiss('cups',.03,.03,3200+i*200,i*.035)},
  hold({tint:k}){if(k){tone('screen',{blue:620,green:740,red:930,gold:1100,rainbow:1300}[k],.3,.12,'triangle',.18);if(k==='red'||k==='gold'||k==='rainbow'){flash=.5;tune('screen',[1100,1400,1750],.07,.08)}}},
  spin(){scene=null;cap=null;hiss('screen',.18,.03,1500)},
  stop(s){last=s.d;scene=null;if(!s.mini)tone('screen',s.win?520:210,.12,.09,'square')},
  mini({n,show}){say(show?'SCENE WIN':'SOUP x3',1.8,'+'+fmt(n[M.me]));tune('wins',[659,784,988,1319],.08,.12);confetti(24);flash=.35},
  open(){tone('cups',1175,.1,.07);tone('cups',1568,.14,.07,'triangle',.09)},close(){tone('cups',420,.1,.04,'triangle',0,300)},
  catch(b){burst(b,'#fff',12);tune('cups',[988,1319,1568],.06,.1)},
  drip(b){tone('cups',300+M.bowl/M.bowlMax*500,.14,.1,'sine',0,520+M.bowl/M.bowlMax*700);if(!still)for(let i=0;i<4;i++)fx.push({x:b.x,y:b.y,vx:rnd(-40,40),vy:rnd(-110,-40),t:.4,k:'#ff8a4d',r:3})},
  soup({n,name,x,y}){const big=name!=='MINI';say(name+' SOUP',big?2.8:2,'+'+fmt(n[M.me]));flash=big?.8:.4;shake=still?0:big?.8:.35;tune('wins',big?[523,659,784,1047,1319,1568]:[523,784,1047],.09,.13);if(!still)for(let i=0;i<(big?90:45);i++)fx.push({x:x+rnd(-18,18),y,vx:rnd(-220,120),vy:rnd(-620,-240),t:rnd(.8,1.7),k:['#ff6a3d','#d7263d','#ffb45e'][i%3],r:rnd(3,8)})},
  jackpot(){flash=1;shake=still?0:1;say('JACKPOT',2.8);tune('wins',[523,659,784,1047,784,1047,1319,1568],.12,.12);confetti(60)},
  round(){tune('wins',[660,880],.09,.09)},shut(){tone('cups',300,.15,.08,'square',0,180)},
  big(b){burst(b,'#ffd23f',10);tone('wins',990+(M.jack?M.jack.n*60:0),.11,.11,'square')},flap(){tone('cups',1500,.05,.05)},
  rush(r){say(r.first?'RUSH':'RUSH AGAIN',2.4);flash=.8;tune('wins',[784,784,1047,1047,1319,1568,2093],.09,.11)},
  jackend(r){say('+'+fmt(r.won),2.6,'balls')},rushend(r){say('+'+fmt(r.won),3.4,r.chain+(r.chain===1?' jackpot':' jackpots'));tune('wins',[1047,880,784,659],.16,.1,'triangle')},
  heat({s:n,o}){if(o!==M.me){note(mateName()+' is '+['','heating up','cooking','sizzling','ON FIRE'][n]);tone('heat',440+n*90,.12,.05,'triangle');return}if(M.ghost&&n===4)M.stats.fires++;if(n===1){chef.p=new Doll(140,70,.85).p}say(HOT[n],1.7,'everything x'+SPEC.mult[n]);flash=.2*n;if(n===4)shake=still?0:.8;tune('heat',[330,440,554,659,880].slice(0,n+1).map(f=>f*(1+n*.12)),.07,.12,'sawtooth')},
  chill({o}){if(o!==M.me)return;tone('heat',600,.7,.12,'sawtooth',0,90);hiss('heat',.9,.14,3000)},ready({o}){if(o===M.me)tune('heat',[660,990],.08,.08,'triangle')},
  empty({o}){if(o===M.me)release()},
  bothhot(){say('DOUBLE HEAT',2,'everything x2 again');tune('heat',[660,880,1100,1320],.07,.12,'sawtooth');flash=.5},
  bothfire(){award('doubleburn')},
  thief(){tone('cups',200,.25,.08,'sawtooth',0,120)},
  eaten({x,y,n,o}){burst({x,y},'#ff2f4d',9);pops.push({x,y,t:0,s:'-'+fmt(n),z:26,k:'#ff6f7f'});if(o===M.me){tone('cups',240,.18,.12,'square',0,90);hiss('cups',.1,.12,500)}},
  goal(){tune('wins',[660,660,880],.09,.09)},
  goalwin({k}){say(M.duo?'TEAMWORK':'GOAL',1.8,M.duo?'+1 star':'');tune('wins',[784,988,1175,1568],.08,.12);confetti(26);star(1);if(M.duo){award('friends');if(k==='five')award('highfive')}},
  goalfail({lost}){note('Out of time.'+(lost[M.me]?` You lost ${fmt(lost[M.me])} balls.`:''));tune('wins',[330,262],.16,.09,'triangle')},
  boss({i}){say(BOSSES[i].n,2,'Land balls to hurt him');flash=.5;shake=still?0:.6;tune('wins',[196,185,175,165,156],.13,.13,'sawtooth')},
  bosshit(b){burst(b,'#ff2f4d',3);hiss('wins',.05,.08,1200);tone('wins',180,.07,.08,'square',0,110)},
  bite({got}){shake=still?0:.3;hiss('wins',.14,.2,600);tone('wins',140,.2,.13,'sawtooth',0,70);if(got[M.me])pops.push({x:300,y:380,t:0,s:'-'+fmt(got[M.me]),z:34,k:'#ff6f7f'})},
  bosswin({i}){flash=1;shake=still?0:.8;tune('wins',[523,659,784,1047,1319,1047,1568],.1,.13);confetti(80);star(3);if(M.duo)award(BOSSES[i].id)},
  bosslose(){tune('wins',[392,330,262,196],.18,.11,'triangle')}
};
let other=false,M,net=null,adj=0,seq=0,evq=[],evn=0,evSeen=0,tapped=0,mateGone=false;const CO=['#ffd23f','#5ff0ea'];
const mate=()=>M.duo?M.players[1-M.me]:null,mateName=()=>mate()?.name||'Your friend';
/* Moments worth telling the guest about. Pin ticks and launches happen on their own side. */
const QUIET={tick:1,shoot:1,foul:1,lost:1,open:1,close:1};
const wire=m=>(k,d)=>{H[k]?.(d||{});if(net?.role==='host'&&m.duo&&!QUIET[k])evq.push([++evn,performance.now(),k,d&&JSON.parse(JSON.stringify(d,(q,v)=>typeof v==='number'?Math.round(v*100)/100:v))])};
function solo(balls=Math.max(0,save.balls|0)){M=new Machine((k,d)=>m(k,d));const m=wire(M);M.balls=balls;M.aim=cl(+save.aim||.25,0,1);if(save.stats)Object.assign(M.stats,save.stats);M.p.ball=save.ball;M.trouble=save.trouble&&save.stars>=STARS.trouble;window.PM=M}
function pair(me,hard){const b=mine();M=new Machine((k,d)=>m(k,d),Math.random,2);const m=wire(M);M.me=me;M.ghost=me===1;M.trouble=true;M.hard=hard;M.balls=b;M.aim=.25;if(save.stats)Object.assign(M.stats,save.stats);M.p.ball=save.ball;M.p.name=save.name;scene=null;last=[3,5,7];window.PM=M}
const mine=()=>M.balls+M.live.filter(b=>b.o===M.me).length;
/* Balls that move for reasons outside the machine, like shopping. The host has to hear about them. */
const change=n=>{M.balls+=n;if(net?.role==='guest')adj+=n};
const STARS={trouble:10,nightmare:30};
const note=t=>{memo=t;memoT=3.2};let memo='',memoT=0;
function award(id){if(SaltineTrophies.has(id))return;SaltineTrophies.add(id);setTimeout(()=>{say('TROPHY',2.8,SaltineTrophies.LIST[id][0]);tune('wins',[784,988,1175,1568,1976],.1,.12)},1900)}
function star(n){if(!M.duo)return;const a=save.stars;save.stars+=n;for(const [k,t]of[[STARS.trouble,'Trouble table unlocked in solo'],[STARS.nightmare,'Nightmare table unlocked'],...Object.values(BALLS).filter(b=>b[5]).map(b=>[b[5],b[0]+' unlocked in the store'])])if(a<k&&save.stars>=k)setTimeout(()=>say('UNLOCKED',3,t),1900);store()}
const myUps=()=>{const u={};for(const k in UPS)if(save.up[k]&&!save.off[k])u[k]=1;return u};
/* At a shared machine everyone gets the benefit of both players' upgrades. */
const gear=()=>{if(!M.ghost)M.up={...myUps(),...(M.duo&&net?.last?.up||{})};M.easy=save.easy;M.p.ball=save.ball};
solo();
const store=()=>{save.balls=mine();save.aim=M.aim;save.stats=M.stats;try{localStorage.setItem('pachinko.v1',JSON.stringify(save))}catch(e){}};
setInterval(store,3000);addEventListener('pagehide',()=>{store();net?.end()});
function burst(b,k,n){if(!still&&fx.length<260)for(let i=0;i<n;i++)fx.push({x:b.x,y:b.y,vx:rnd(-90,90),vy:rnd(-170,-20),t:rnd(.3,.6),k,r:rnd(1.5,3.5)})}
function confetti(n){if(!still)for(let i=0;i<n;i++)fx.push({x:rnd(60,540),y:rnd(20,120),vx:rnd(-60,60),vy:rnd(-60,120),t:rnd(1.4,2.6),k:hue(Math.random()*9),r:rnd(3,6)})}

/* ---------- the board, drawn once ---------- */
const cv=$('f'),c=cv.getContext('2d'),TOP=48,VH=572,X0=8,VW=584;let K=1;const bg=document.createElement('canvas');
function size(){const wide=innerWidth>=900&&innerHeight>=520||innerHeight<=560&&innerWidth>innerHeight,h=innerHeight-$('bHow').parentNode.offsetHeight-(wide?14:206+(M.duo?52:0)),w=wide?innerWidth-390:Math.min(innerWidth,600),s=Math.min(w/VW,h/VH),d=Math.min(2.5,devicePixelRatio||1);
  cv.style.width=VW*s+'px';cv.style.height=VH*s+'px';cv.width=VW*s*d;cv.height=VH*s*d;K=s*d;document.documentElement.style.setProperty('--used',$('bHow').parentNode.offsetHeight+VH*s+96+(M.duo?52:0)+'px');bg.width=cv.width;bg.height=cv.height;board(bg.getContext('2d'));trayPaint(true)}
const frame=g=>g.setTransform(K,0,0,K,-X0*K,-TOP*K);
function board(g){frame(g);const wall=()=>{g.beginPath();for(let a=0;a<=360;a+=2){const l=limit(a*D);g[a?'lineTo':'moveTo'](CX+l*Math.cos(a*D),CY+l*Math.sin(a*D))}g.closePath()};
  g.fillStyle='#8f1226';g.beginPath();g.roundRect(X0,TOP,VW,VH,26);g.fill();g.fillStyle='#d7263d';g.beginPath();g.roundRect(X0+4,TOP+4,VW-8,VH-14,24);g.fill();
  // crackers sunk into the corners
  for(const [x,y,r]of[[42,88,-.3],[558,88,.25],[44,574,.2],[556,574,-.25]]){g.save();g.translate(x,y);g.rotate(r);g.scale(1.45,1.45);cracker(g,18,'happy');g.restore()}
  ell(g,CX,CY,R+7,R+7,'#ffd23f');ell(g,CX,CY,R+1,R+1,'#241046');
  g.save();wall();g.clip();for(let i=0;i<28;i++){g.fillStyle=['#5a1a86','#7a1f8f','#5a1a86','#962a7d'][i%4];g.beginPath();g.moveTo(CX,CY-30);g.arc(CX,CY-30,460,i*TAU/28,(i+1)*TAU/28);g.fill()}
  const q=g.createRadialGradient(CX,CY,120,CX,CY,R);q.addColorStop(0,'#ff5f8f66');q.addColorStop(.6,'#24104600');q.addColorStop(1,'#14052acc');g.fillStyle=q;g.fillRect(0,0,600,660);g.restore();
  g.strokeStyle='#ffd23f';g.lineWidth=3;g.beginPath();for(let a=134;a<=216;a+=2)g[a>134?'lineTo':'moveTo'](CX+R2*Math.cos(a*D),CY+R2*Math.sin(a*D));g.stroke();
  ell(g,CX,612,74,15,'#14052a');
  g.lineCap='round';for(const s of[...RAILS,segs[BOX.length]])for(const [k,w,o]of[['#5b3305',7,2],['#ffd23f',5,0],['#fff3c4',1.6,-1]]){g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.moveTo(s[0],s[1]+o);g.lineTo(s[2],s[3]+o);g.stroke()}
  for(const [x,y]of pins){ell(g,x+2,y+3,PR+.6,PR+.6,'#0005');ell(g,x,y,PR+.6,PR+.6,'#c98a1b');ell(g,x-.9,y-.9,1.3,1.3,'#fff6cf')}
  for(const p of POCKETS)if(p.k==='side')cup(g,p.x,p.y,13,'#39a0ff');
  g.fillStyle='#14052a';g.beginPath();g.roundRect(394,453,152,26,8);g.fill();
  g.beginPath();BOX.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath();g.fillStyle='#6b0f1e';g.fill();g.lineWidth=5;g.strokeStyle='#ffd23f';g.stroke();poly(g,'#d7263d',300,143,424,186,176,186);
  g.fillStyle='#ffe9bd';g.font=CH(21);g.textAlign='center';g.textBaseline='alphabetic';g.fillText('SALTINE',300,181)}
function cup(g,x,y,w,k){ell(g,x,y,w,4.5,'#14052a');g.fillStyle=k;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w+2,y+17,x,y+18);g.quadraticCurveTo(x+w-2,y+17,x+w,y);g.quadraticCurveTo(x,y+9,x-w,y);g.fill();g.fillStyle='#ffffff66';g.fillRect(x-w+4,y+7,3,5)}

/* ---------- balls ---------- */
const limbs=new WeakMap,sprite={},spr=(id,t)=>{let s=sprite[id];if(!s||id==='disco'&&t-s.t>.09){s=sprite[id]??={c:document.createElement('canvas')};s.t=t;s.c.width=s.c.height=84;const g=s.c.getContext('2d');g.translate(42,45);g.scale(2.9,2.9);BALLS[id][4](g,t)}return s.c};
function thing(b,dt,t){const own=M.players[b.o]||M.p,id=BALLS[own.ball]?own.ball:'cracker',k=BALLS[id][3];
  if(M.duo){c.strokeStyle=CO[b.o];c.lineWidth=2.4;c.beginPath();c.arc(b.x,b.y,11.5,0,TAU);c.stroke()}
  if(own.stage){const r=5+own.stage*2.2;for(let i=0;i<2;i++)ell(c,b.x-b.vx*.012*(i+1)+rnd(-2,2),b.y-b.vy*.012*(i+1)+rnd(-2,2),r-i*2,r-i*2,i?'#ffd23f88':'#ff6a1f77')}
  if(k){let l=limbs.get(b);if(!l)limbs.set(b,l=[0,1,2,3].map(()=>({x:b.x,y:b.y,vx:0,vy:0})));const cs=Math.cos(b.rot),sn=Math.sin(b.rot);c.lineCap='round';c.lineWidth=3.2;c.strokeStyle=k;c.beginPath();
    l.forEach((p,i)=>{const ax=i%2?4.6:-4.6,ay=i<2?-1:5,X=b.x+ax*cs-ay*sn,Y=b.y+ax*sn+ay*cs;p.vy+=700*dt;p.vx*=.95;p.vy*=.95;p.x+=p.vx*dt;p.y+=p.vy*dt;const x=p.x-X,y=p.y-Y,d=Math.hypot(x,y)||1,m=i<2?10:11;if(d>m||d<5){const w=d>m?m:5,nx=X+x/d*w,ny=Y+y/d*w;if(dt){p.vx=cl(p.vx+(nx-p.x)/dt*.3,-500,500);p.vy=cl(p.vy+(ny-p.y)/dt*.3,-500,500)}p.x=nx;p.y=ny}c.moveTo(X,Y);c.lineTo(p.x,p.y)});c.stroke()}
  c.save();c.translate(b.x,b.y);c.rotate(b.rot);c.drawImage(spr(id,t),-10.6,-11.4,21.2,21.2);c.restore()}

/* ---------- the screen ---------- */
function sym(g,m,x,y,z){if(m===8){const s=z/78;g.save();g.translate(x,y);g.scale(s,s);ell(g,0,4,34,26,'#fff');g.fillStyle='#d7263d';g.beginPath();g.moveTo(-29,-4);g.quadraticCurveTo(-24,26,0,26);g.quadraticCurveTo(24,26,29,-4);g.fill();ell(g,0,-4,29,9,'#ff8a4d');ell(g,-8,-5,4,2.4,'#ffe2a3');ell(g,9,-3,4,2.4,'#ffe2a3');g.restore()}else trim(g,String(m),x,y,CH(z),NUM[m],z*.115,'#fff')}
function reels(g,t,small){const s=M.spin,T=s?s.t:0,d=s?s.d:last,e=s?.dur,mis=s&&(s.kind==='miss'||s.kind==='mini'),st=s?mis?[e*.42,e*.78,e*.6]:s.rush?[.5,s.kind==='reach'?e-.7:e-.9,.9]:[.9,s.kind==='reach'?e-.9:e-1.1,1.5]:[0,0,0],reach=s&&!mis&&T>st[2];
  const Y=small?159:96,Z=small?46:78,W=small?62:82,X=small?78:58,hh=small?33:56;
  for(const i of[0,1,2]){let v=d[i];if(s&&T<st[i]){const l=st[i]-T,slow=reach&&i===1;v=d[i]-(slow?l*1.6+(l>1?(l-1)*4:0):l*13)}else if(s&&T<st[i]+.16)v+=Math.sin((T-st[i])/.16*Math.PI)*-.12;
    const n=Math.round(v),off=v-n,x=X+i*W,hit=(s?.win||s?.mini)&&T>st[1];g.save();g.beginPath();g.rect(x-W/2,Y-hh,W,hh*2);g.clip();for(const k of[-1,0,1])sym(g,((n+k-1)%8+8)%8+1,x,Y+(k-off)*-Z*1.08,hit&&!k?Z*(1.06+Math.sin(t*14)*.06):Z);g.restore()}
  if(s)for(const i of[0,1,2])if(T>=st[i]&&!s['x'+i]){s['x'+i]=1;tone('screen',i===1&&reach?660:330,.07,.08,'square');if(i===2&&!mis){tune('screen',[740,988],.1,.11);cap=T}if(i===1&&s.win)tune('screen',[1047,1319,1568],.08,.12)}
  if(cap!=null&&s&&T-cap<1){const z=(1+Math.max(0,.25-(T-cap))*5)*(small?.7:1);g.save();g.translate(140,Y);g.rotate(-.08);g.scale(z,z);trim(g,'REACH',0,0,CH(48),tint(s.tint,t),12,'#fff');g.restore()}}
function lcd(g,t){const s=M.spin,rush=M.mode==='rush'||s?.rush,k=s?s.tint:'';if(s&&scene)return show(g,t,s);if(M.boss)return bossArt(g,t,M.boss,BOSSES[M.boss.i].n,M.boss.stole[M.me]||0);
  const b=M.jack?['#ffcf3f','#ff5f3f']:rush?['#7b1fff','#ff2f8e']:['#2b2a86','#5b2da8'],q=g.createLinearGradient(0,0,0,196);q.addColorStop(0,b[0]);q.addColorStop(1,b[1]);g.fillStyle=q;g.fillRect(0,0,280,196);
  g.globalAlpha=.14;g.fillStyle='#fff';for(let i=0;i<12;i++){const a=i*TAU/12+t*(rush||M.jack?.7:.12);g.beginPath();g.moveTo(140,98);g.arc(140,98,240,a,a+TAU/24);g.fill()}g.globalAlpha=1;
  if(M.jack)return party(g,t);
  const hot=M.stage>0;reels(g,t,hot);
  if(hot){pan(g,t,chef,M.stage);trim(g,'x'+M.mult,M.stage===4||M.mult>9?232:248,26,CH(M.stage===4||M.mult>9?35:32),M.stage===4?hue(t):'#ffe14d',9);trim(g,M.stage===4?'ON FIRE '+Math.ceil(M.stageT):HOT[M.stage],100,24,CH(22),'#fff',8)}
  const n=M.slots;for(let i=0;i<n;i++){const h=M.hold[i],x=hot?262:140+(i-(n-1)/2)*30,y=hot?188-i*(n>4?12:16):177,z=hot?.55:1;g.save();g.translate(x,y);g.scale(z,z);g.fillStyle=h?tint(h.tint,t):'#0005';g.beginPath();g.roundRect(-11,-11,22,22,5);g.fill();if(h?.show){g.fillStyle='#ffd23f';g.beginPath();g.roundRect(-11,-11,22,22,5);g.fill();poly(g,'#d7263d',-4,-6,6,0,-4,6)}else if(h){g.scale(.46,.46);g.translate(0,Math.sin(t*7+i)*3);cracker(g,17,h.tint==='gold'||h.tint==='rainbow'?'happy':h.tint==='red'?'scared':'calm')}g.restore()}
  if(rush&&!hot){trim(g,'RUSH',52,20,CH(24),'#ffd23f',6);trim(g,M.rush+(M.rush===1?' spin left':' spins left'),196,20,OF(19),'#fff',5)}
  if(!rush&&!hot){const n=M.toShow,q=M.hold.some(h=>h.show);trim(g,q?'Scene coming up':n===1?'Scene on the next spin':'Scene in '+n+' spins',140,18,OF(18),q||n<3?'#ffe14d':'#fff',5)}
  if(k){g.strokeStyle=tint(k,t);g.lineWidth=9+Math.sin(t*9)*3;g.strokeRect(0,0,280,196)}}
function show(g,t,s){const o=scene,S=SCENES[s.scene];S.back(g,t,o);if(!(S.shatter&&o.done&&!o.ok&&!o.back))o.d.draw(g);S.front(g,t,o);for(const p of o.sp){g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.k;g.fillRect(-p.r,-p.r,p.r*2,p.r*2);g.restore()}
  if(o.T<1.1){const z=Math.min(1,o.T*6);g.fillStyle='#1a0330d9';g.fillRect(0,62,280*z,62);if(z===1){trim(g,S.n,140,86,CH(S.n.length>10?27:32),tint(s.tint,t),8,'#fff');trim(g,S.goal,140,112,OF(16),'#fff',4)}}
  if(o.msg)trim(g,o.msg,140,40,CH(o.msg.length>10?24:36),o.ok?'#ffd23f':'#fff',9);g.strokeStyle=tint(s.tint,t);g.lineWidth=8;g.strokeRect(0,0,280,196)}
function sceneTick(dt){const s=M.spin;if(!s||s.kind!=='super'){scene=null;return}
  const S=SCENES[s.scene];if(!scene&&s.t>2.2&&!s.shown){s.shown=1;scene={t0:s.t,T:0,u:0,w:0,d:new Doll(...S.start,.8),sp:[],acc:0,ok1:s.win&&!s.again,done:false,ok:false};scene.d.face='scared';tune('screen',[392,392,523,392,523,659],.13,.08)}
  if(!scene)return;if(s.t>s.dur-1.1){scene=null;return}
  const o=scene,go=1.3,len=1.55;o.T=s.t-o.t0;o.u=cl((o.T-go)/len,0,1);if(o.done)o.w=o.T-go-len;
  if(o.T>=go&&!o.went){o.went=1;tone('screen',260,.6,.11,'sine',0,820);if(S.run)tune('screen',[196,196,220,196,247,196,262,196],.17,.08)}
  if(o.u>=1&&!o.done){o.done=true;land(o.ok1)}
  let P;if(!o.done)P=o.T<go?S.start:S.path(o.u,o.ok1);else if(o.back){const v=cl((o.T-o.back)/1.15,0,1),a=S.rest(false,9),b=S.rest(true,0);if(v<1)P=[mixn(a[0],b[0],ez(v)),mixn(a[1],b[1],ez(v))-Math.sin(v*Math.PI)*62];else{if(!o.ok){land(true);o.w2=o.T}P=S.rest(true,o.T-o.w2)}}else P=S.rest(o.ok,o.w);
  if(o.done&&!o.ok&&s.again&&!o.back&&o.T>4.5){o.back=o.T;o.msg='';o.d.face='happy';o.d.flat=1;flash=.7;o.sp=[];tune('screen',[523,784,1047,1319],.07,.12)}
  o.acc=Math.min(o.acc+dt,.05);const wild=o.went&&(!o.done||o.back&&!o.ok);while(o.acc>=1/120){o.acc-=1/120;o.d.step(300,null,.985);o.d.carry(P[0],P[1],wild?(S.spin||.012):0,.3);if(!wild&&!(o.done&&!o.ok)){const q=o.d.p,a=Math.atan2(q[1].y-q[0].y,q[1].x-q[0].x);o.d.carry(P[0],P[1],-a*.12,.1)}}
  for(const p of o.sp){p.vy+=420*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.va*dt}o.sp=o.sp.filter(p=>p.y<205);
  function land(ok){o.ok=ok;o.d.face=ok?'happy':'dizzy';o.msg=ok?S.win:S.lose;o.d.flat=!ok&&S.flat||1;if(ok){tune('screen',[784,1047,1319,1568],.08,.13);shake=still?0:.4}else{const m=o.d.mid();for(let i=0;i<(S.shatter?44:24);i++)o.sp.push({x:m.x+rnd(-14,14),y:m.y+rnd(-8,14),vx:rnd(-120,120)*(S.shatter?1.5:1),vy:rnd(-230,-40),r:rnd(1.5,S.shatter?6:3.5),k:S.crumbs,a:rnd(0,6),va:rnd(-9,9)});hiss('screen',.4,.24,S.shatter?2400:700);tune('screen',[330,262,208],.16,.09,'triangle')}}}
function party(g,t){const j=M.jack;dancer.draw(g);trim(g,'JACKPOT',160,28,CH(30),Math.floor(t*3)%2?'#fff':'#ffe14d',8);trim(g,'Follow the gate',184,72,OF(23),'#fff',7);for(let i=0;i<3;i++)poly(g,(t*5%3|0)===i?'#fff':'#ffffff55',146+i*30,92,166+i*30,104,146+i*30,116);
  trim(g,'+'+fmt(M.won),184,140,CH(M.won>9999?27:34),'#ffe14d',8);trim(g,j.round?`Round ${j.round} of ${j.total}`:'Get ready',140,178,OF(20),'#fff',5);if(M.stage)trim(g,'x'+M.mult,40,30,CH(30),'#fff',8)}

/* ---------- things that move on the board ---------- */
const GC={duck:'#ffd23f',hatch:'#ff5fa8',toast:'#ff8a1f',pond:'#39a0ff'};
function gates(t){for(const g of TIMED){const o=M.isOpen(g),ph=M.phase(g),open=g.open+(M.up.gates?1.5:0),f=o?(g.every-ph)/open:ph/(g.every-open),w=g.w/2,k=GC[g.k],y=g.y;
    if(o){c.globalAlpha=.35+.25*Math.sin(t*12);ell(c,g.x,y+4,w+9,17,k);c.globalAlpha=1;ell(c,g.x,y+2,w+2,7,'#14052a');c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.ellipse(g.x,y+2,w+2,7,0,0,TAU);c.stroke();c.lineWidth=5;c.lineCap='round';c.strokeStyle=k;for(const s of[-1,1]){c.beginPath();c.moveTo(g.x+s*w,y+3);c.lineTo(g.x+s*(w+8),y-9);c.stroke()}trim(c,g.n,g.x,y+(g.k==='hatch'?-15:21),OF(17),'#fff',5)}
    else{c.fillStyle='#14052a';c.beginPath();c.roundRect(g.x-w,y-1,w*2,9,4);c.fill();c.fillStyle=k;c.beginPath();c.roundRect(g.x-w+1.5,y+.5,Math.max(3,(w*2-3)*f),6,3);c.fill()}}}
function bowlDraw(t){const p=POCKETS.find(p=>p.k==='soup'),f=M.bowl/M.bowlMax,x=p.x,y=p.y,hot=f>.8;if(hot){c.globalAlpha=.4+.3*Math.sin(t*10);ell(c,x,y+10,42,26,'#ffd23f');c.globalAlpha=1}
  ell(c,x,y,30,7,'#14052a');c.fillStyle='#fff6e0';c.beginPath();c.moveTo(x-31,y);c.quadraticCurveTo(x-26,y+33,x,y+33);c.quadraticCurveTo(x+26,y+33,x+31,y);c.quadraticCurveTo(x,y+13,x-31,y);c.fill();
  c.save();c.beginPath();c.moveTo(x-26,y+6);c.quadraticCurveTo(x-20,y+29,x,y+29);c.quadraticCurveTo(x+20,y+29,x+26,y+6);c.quadraticCurveTo(x,y+15,x-26,y+6);c.clip();c.fillStyle='#6b0f1e';c.fillRect(x-32,y,64,34);c.fillStyle=hot?hue(t):'#ff5a2f';c.fillRect(x-32,y+30-f*24,64,34);c.restore();trim(c,'SOUP',x,y+20,OF(16),'#fff',4)}
function aimMark(t,p,k){const x=mixn(92,508,p.aim),dx=x-CX,y=CY-Math.sqrt(Math.max(0,(R-6)**2-dx*dx));c.save();c.translate(x,y);c.rotate(Math.atan2(dx,CY-y)*.9);const b=Math.sin(t*6)*2;c.lineJoin='round';c.fillStyle=k;c.strokeStyle='#2b0a14';c.lineWidth=4;c.beginPath();c.moveTo(-11,b);c.lineTo(11,b);c.lineTo(0,16+b);c.closePath();c.stroke();c.fill();c.restore()}

function thiefDraw(t){for(let i=0;i<THIEVES.length;i++){const on=M.thief?.i===i,h=THIEVES[i];if(!on)continue;const w=h.w/2+5,o=5+Math.abs(Math.sin(t*9))*9,y=h.y;c.globalAlpha=.4+.25*Math.sin(t*14);ell(c,h.x,y,w+8,o+15,'#ff2f4d');c.globalAlpha=1;ell(c,h.x,y,w+3,o+6,'#5a0a18');ell(c,h.x,y,w,o,'#14052a');for(let k=-2;k<=2;k++){const x=h.x+k*w*.38,e=o*Math.sqrt(Math.max(0,1-(k*.38)**2));poly(c,'#fff',x-4,y-e,x+4,y-e,x,y-e+7);poly(c,'#fff',x-4,y+e,x+4,y+e,x,y+e-7)}for(const s of[-1,1]){ell(c,h.x+s*8,y-o-8,5,5,'#fff');ell(c,h.x+s*8,y-o-7,2.3,2.3,'#2b1608')}trim(c,'THIEF',h.x,y+o+16,OF(15),'#fff',4)}}
function goalDraw(t){const g=M.goal;if(!g||scene)return;const w=250,x=CX-w/2,y=402,late=g.t<6&&Math.floor(t*5)%2;c.fillStyle='#14052ae6';c.beginPath();c.roundRect(x,y,w,38,11);c.fill();c.fillStyle='#2fd36b';if(g.need>1){c.beginPath();c.roundRect(x+3,y+3,Math.max(8,(w-6)*Math.min(1,g.n/g.need)),32,9);c.globalAlpha=.55;c.fill();c.globalAlpha=1}c.fillStyle=late?'#ff2f4d':'#ffd23f';c.fillRect(x+10,y+33,(w-20)*Math.max(0,g.t/g.s),3);trim(c,g.text,CX,y+17,OF(g.text.length>27?15:17),'#fff',4);if(g.need>1)trim(c,Math.min(g.n,g.need)+'/'+g.need,x+w-3,y-2,OF(16),'#ffe14d',4)}

/* ---------- each frame ---------- */
let was=performance.now(),clock=0;
function paint(now){const dt=Math.min(.05,(now-was)/1000);was=now;clock+=dt;const t=clock;
  if(M.duo||!document.querySelector('dialog[open]'))M.update(dt);sceneTick(dt);if(memoT>0)memoT-=dt;
  if(M.jack){for(const i of[5,7])dancer.p[i].y+=Math.sin(t*9+(i===5?0:2))*1.3-.4;const m=dancer.mid();dancer.p.slice(0,4).forEach(p=>{p.x+=(52+Math.sin(t*5)*10-m.x)*.06;p.y+=(100+Math.abs(Math.sin(t*9))*-10-m.y)*.09});dancer.step(300,168,.97);if(Math.random()<.25)confetti(1)}
  if(M.stage){const b=Math.abs(Math.sin(t*(5+M.stage)));chef.face=M.stage===4?'happy':M.stage>1?'scared':'calm';chef.toast=M.stage*.13;for(let i=0;i<2;i++){chef.step(400,99,.98);chef.carry(140+Math.sin(t*3)*16,74-b*(10+M.stage*6),Math.sin(t*4)*.01,.2)}if(Math.random()<.06*M.stage)hiss('heat',.05,.03*M.stage,rnd(2000,5000))}
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);frame(c);if(shake>0){shake-=dt;c.translate(rnd(-5,5)*shake,rnd(-5,5)*shake)}c.drawImage(bg,X0,TOP,VW,VH);
  const hot=M.jack||M.mode==='rush'||M.stage===4,lit=Math.round(M.heat*48);
  for(let i=0;i<48;i++){const a=-Math.PI/2+(i+.5)*TAU/48,heat=i<lit,on=hot?(i+Math.floor(t*12))%4<2:heat||(i+Math.floor(t*2.5))%6===0;ell(c,CX+(R+4)*Math.cos(a),CY+(R+4)*Math.sin(a),heat?3.4:2.6,heat?3.4:2.6,on?hot?hue(t+i*.05):heat?`hsl(${50-i} 100% 55%)`:'#fff':'#a86b00')}
  gates(t);thiefDraw(t);const sp=POCKETS[0],gl=.5+.5*Math.sin(t*6);ell(c,sp.x,sp.y+8,25+gl*4,25+gl*4,`rgba(255,95,168,${.25+gl*.3})`);cup(c,sp.x,sp.y,M.up.cup?21:17,'#ff3f8e');trim(c,'START',sp.x,sp.y+32,OF(17),'#fff',5);
  const fl=POCKETS.find(p=>p.k==='flap'),op=M.flap>0;if(M.mode==='rush'||op){c.strokeStyle='#17c9c4';c.lineWidth=6;c.lineCap='round';for(const s of[-1,1]){c.beginPath();c.moveTo(fl.x+s*13,fl.y+8);c.lineTo(fl.x+s*(op?27:11),fl.y-(op?6:10));c.stroke()}cup(c,fl.x,fl.y+8,13,'#17c9c4')}
  bowlDraw(t);const b=POCKETS.big,o=M.bigOpen;if(o){c.globalAlpha=.4+.3*Math.sin(t*12);ell(c,b.x,b.y+6,44,26,'#ffd23f');c.globalAlpha=1;c.fillStyle='#ff8a1f';c.beginPath();c.roundRect(b.x-32,b.y-4,64,30,8);c.fill();ell(c,b.x,b.y+1,27,6,'#14052a');trim(c,Math.min(M.jack.n,M.perRound)+'/'+M.perRound,b.x,b.y+15,OF(18),'#fff',5)}else{c.fillStyle='#8a4b14';c.beginPath();c.roundRect(b.x-32,b.y,64,21,6);c.fill();trim(c,'BIG GATE',b.x,b.y+11,OF(13),'#ffd9a8',3)}
  if(M.duo&&!mateGone)aimMark(t,mate(),CO[1-M.me]);aimMark(t,M.p,M.duo?CO[M.me]:'#fff');for(const q of M.live)thing(q,dt,t);
  goalDraw(t);zoom+=((scene?1:M.boss?.5:0)-zoom)*Math.min(1,dt*7);const z=zoom<.01?0:zoom,x=160-z*122,y=190-z*52,w=280+z*244,h=196+z*171;
  if(z)ell(c,CX,CY,R,R,`rgba(20,3,42,${.6*z})`);
  c.save();c.beginPath();c.roundRect(x,y,w,h,9);c.clip();c.translate(x,y);c.scale(w/280,h/196);lcd(c,t);c.restore();if(z){c.strokeStyle='#ffd23f';c.lineWidth=5*z;c.beginPath();c.roundRect(x,y,w,h,9);c.stroke()}
  for(const p of fx){p.t-=dt;p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.fillStyle=p.k;c.fillRect(p.x,p.y,p.r,p.r)}for(let i=fx.length;i--;)if(fx[i].t<=0)fx.splice(i,1);
  for(const p of pops){p.t+=dt;c.globalAlpha=cl(1.6-p.t*2,0,1);trim(c,p.s,p.x,p.y-14-p.t*38,CH(p.z),p.k||'#ffe14d',5);c.globalAlpha=1}for(let i=pops.length;i--;)if(pops[i].t>.8)pops.splice(i,1);
  if(banner){banner.s-=dt;const a=banner.m-banner.s,q=still?1:1+Math.max(0,.2-a)*6;c.save();c.globalAlpha=cl(banner.s*3,0,1);c.translate(CX,CY+100);c.scale(q,q);const n=banner.t.length>9?44:60;trim(c,banner.t,0,0,CH(n),hue(t*.7),14,'#fff');trim(c,banner.t,0,0,CH(n),hue(t*.7),5,'#2b0a14');if(banner.sub)trim(c,banner.sub,0,n*.78,CH(27),'#fff',8);c.restore();if(banner.s<=0)banner=null}
  if(flash>0){flash-=dt*2;c.fillStyle=`rgba(255,255,255,${cl(flash,0,1)*(still?.15:.45)})`;c.beginPath();c.roundRect(X0,TOP,VW,VH,26);c.fill()}
  hud();requestAnimationFrame(paint)}

/* ---------- readouts ---------- */
let shown=-1,st='',mt='',ht='',trayN=-1;const bar=$('heat').firstElementChild,lab=$('heat').lastElementChild;
function hud(){if(M.balls!==shown){$('count').textContent=fmt(shown=M.balls);trayPaint()}
  const broke=M.balls<=0&&!M.live.length;if($('refill').hidden===broke){$('refill').hidden=!broke;$('pad').hidden=broke}
  bar.style.transform=`scaleX(${M.rest?M.rest/M.restMax:M.heat})`;const h=M.rest?`Cooling down ${Math.ceil(M.rest)}`:M.stage?`${HOT[M.stage]} x${M.mult}`:M.heat>.05?'Faster':'Heat';if(h!==ht){lab.textContent=ht=h;$('heat').className=M.rest?'rest':M.stage===4?'fire':''}
  const m=mate();if($('mate').hidden===!!m){$('mate').hidden=!m;size()}if(m){const q=mateGone?`${m.name||'Your friend'} left. Waiting for them to come back.`:`${m.name||'Your friend'}: ${fmt(m.balls)} balls${m.stage?', x'+SPEC.mult[m.stage]:''}`;if(q!==mt)$('mate').firstElementChild.textContent=mt=q;$('mate').querySelector('i').style.transform=`scaleX(${mateGone?0:m.heat})`}
  const s=net?.quiet?.()&&M.ghost?`Waiting for ${mateName()}. Their tab may be hidden.`:memoT>0?memo:broke?'Out of balls. They\'re free.':M.boss&&!M.boss.over?'Boss. Land balls anywhere that pays to hurt him.':M.jack?'Jackpot. Aim right and follow the big gate.':M.mode==='rush'?`Rush. Keep shooting right. ${M.rush} ${M.rush===1?'spin':'spins'} left.`:M.hold.length>=M.slots&&M.aim<.5?'Spins are full. Try the soup on the right.':TIMED.some(g=>M.isOpen(g))?(L=>L.length>1?L.length+' gates are open.':L[0].n[0]+L[0].n.slice(1).toLowerCase()+' gate is open.')(TIMED.filter(g=>M.isOpen(g))):`Scene in ${M.toShow} ${M.toShow===1?'spin':'spins'}. Any spin can be the jackpot, 1 in ${SPEC.odds}.`;if(s!==st)$('state').textContent=st=s}
const tr=$('tray'),tc=tr.getContext('2d');function trayPaint(force){const n=Math.min(240,Math.ceil(Math.sqrt(M.balls)*3));if(n===trayN&&!force)return;trayN=n;const w=tr.clientWidth,h=tr.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w||h<30)return;tr.width=w*d;tr.height=h*d;tc.setTransform(d,0,0,d,0,0);tc.fillStyle='#17042a';tc.beginPath();tc.roundRect(0,0,w,h,16);tc.fill();
  const im=spr(save.ball,0),q=15,per=Math.floor((w-16)/q);let i=0;for(let r=0;i<n&&r*12<h-46;r++)for(let k=0;k<Math.max(1,per-r*2)&&i<n;k++,i++){tc.save();tc.translate(w/2+(k%2?1:-1)*Math.ceil(k/2)*q,h-12-r*12);tc.rotate(i*2.4%TAU);tc.drawImage(im,-9.5,-10,19,19);tc.restore()}}

/* ---------- aiming and firing ---------- */
/* A guest's click goes to the host. It makes its sound here right away. */
const shootNow=()=>{if(!M.ghost)return M.tap();if(M.balls>0&&M.p.sinceTap>=.11){M.p.sinceTap=0;tapped++;M.stats.shot++;H.shoot()}};
const keys={},fingers=new Map;let main=null,held=0;
const release=()=>{for(const k in keys)delete keys[k];fingers.clear();main=null;held=0};
const point=(e,el)=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.x)/r.width;M.aim=cl(el===cv?(x*VW+X0-92)/416:(x-.06)/.88,0,1)};
for(const el of[cv,$('pad')]){
  el.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();wake();try{el.setPointerCapture(e.pointerId)}catch(x){}fingers.set(e.pointerId,1);if(main==null){main=e.pointerId;held=performance.now();point(e,el)}shootNow()});
  el.addEventListener('pointermove',e=>{if(e.pointerId===main||e.pointerType==='mouse'&&(el===cv||fingers.size))point(e,el)});
  for(const k of['pointerup','pointercancel'])el.addEventListener(k,e=>{fingers.delete(e.pointerId);if(e.pointerId===main){main=null;const [n]=fingers.keys();if(n!=null){main=n;held=performance.now()}}});
  el.addEventListener('contextmenu',e=>e.preventDefault())}
setInterval(()=>{const busy=document.querySelector('dialog[open]');if(!busy){const d=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);if(d)M.aim=cl(M.aim+d*.018,0,1)}M.p.holding=!busy&&(!!keys[' ']||main!=null&&performance.now()-held>170)},30);
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if([' ','ArrowLeft','ArrowRight','a','d','f'].includes(k)){if(k===' '&&e.target.closest?.('button,a')&&e.target.matches(':focus-visible')&&!keys[' '])return;e.preventDefault();wake();if(k==='f'){if(!e.repeat)shootNow()}else keys[k]=1}});
addEventListener('keyup',e=>delete keys[e.key.length===1?e.key.toLowerCase():e.key]);addEventListener('blur',release);
function refill(){change(SPEC.refill);M.broke=false;for(let i=0;i<14;i++)hiss('cups',.05,.06,2400+i*120,i*.045);store()}
$('refill').onclick=()=>{wake();refill()};$('hint').textContent=mouse?'Hold space, click, or both':'Hold and slide. Tap to go faster';

/* ---------- the store ---------- */
const svg=b=>`<svg viewBox="0 0 80 70" aria-hidden="true">${b}</svg>`;
const UPS={slots:['Longer line','Two more spins can wait.',10000,'<g fill="#ff5fa8"><rect x="4" y="26" width="15" height="18" rx="4"/><rect x="23" y="26" width="15" height="18" rx="4"/><rect x="42" y="26" width="15" height="18" rx="4"/></g><rect x="61" y="26" width="15" height="18" rx="4" fill="#2fd36b"/>'],cup:['Wider START cup','Catches more balls on the left.',18000,'<path d="M8 22h64q-4 34-32 34T8 22z" fill="#ff3f8e"/><ellipse cx="40" cy="22" rx="32" ry="8" fill="#14052a"/>'],ladle:['Bigger ladle','The soup bowl fills faster.',24000,'<path d="M56 6v34" stroke="#7e8899" stroke-width="7" stroke-linecap="round"/><path d="M10 38h50q0 24-25 24T10 38z" fill="#7e8899"/><ellipse cx="35" cy="38" rx="25" ry="6" fill="#ff6a3d"/>'],gates:['Lazy hinges','Timed gates stay open longer.',32000,'<circle cx="40" cy="35" r="26" fill="#ffd23f"/><path d="M40 18v18l13 8" stroke="#3a1c0c" stroke-width="6" stroke-linecap="round" fill="none"/>'],coil:['Cooling rack','Cools down 40% faster.',45000,'<g stroke="#39a0ff" stroke-width="5" stroke-linecap="round"><path d="M10 26h60M10 40h60M22 14v38M40 14v38M58 14v38"/></g>']};
const JUNK={receipt:['A receipt','For this receipt.',100,'<path d="M22 6h36v56l-6-5-6 5-6-5-6 5-6-5-6 5z" fill="#fff"/><path d="M29 18h22M29 28h22M29 38h14" stroke="#7a5532" stroke-width="3"/>'],soup:['A cup of soup','For revenge.',400,'<path d="M10 24h60l-7 38H17z" fill="#d7263d"/><ellipse cx="40" cy="24" rx="30" ry="8" fill="#ff8a4d"/>'],sleeve:['A sleeve of saltines','Family size. His family.',1800,'<rect x="6" y="20" width="68" height="34" rx="6" fill="#fff" stroke="#d7263d" stroke-width="3"/><path d="M18 20v34M30 20v34M42 20v34M54 20v34" stroke="#e8b45c" stroke-width="5"/>'],fan:['Folding fan','Moves air. Barely.',3500,'<path d="M40 64L6 30a48 48 0 0 1 68 0z" fill="#ff5fa8"/><path d="M40 64L22 20M40 64V14M40 64L58 20" stroke="#fff" stroke-width="3"/>'],nothing:['Nothing','Exactly what it says.',7500,'<rect x="16" y="10" width="48" height="48" rx="6" fill="none" stroke="#b98a4a" stroke-width="3" stroke-dasharray="6 6"/>'],box:['The mystery box','It\'s a box. Mystery solved.',20000,'<rect x="12" y="16" width="56" height="48" fill="#5b2487"/><path d="M40 16v48M12 34h56" stroke="#ffd23f" stroke-width="6"/>'],manager:['The manager','He would like to speak to you.',55000,'<circle cx="40" cy="24" r="15" fill="#ffdf9c"/><path d="M14 66q0-26 26-26t26 26z" fill="#241046"/><path d="M36 42h8l3 20-7 5-7-5z" fill="#d7263d"/><path d="M33 22h4M43 22h4M34 32h12" stroke="#2b1608" stroke-width="3"/>']};
const TABS={balls:['Balls','What you launch. They all play the same.'],trophies:['Trophies','These go on your shelf on the Saltine home page. You can arrange them there. The last six can only be earned by two people at the same machine.'],ups:['Upgrades','These change how the machine plays. None of them touch the odds.'],junk:['Junk','No use at all.']};let tab='balls';
function buy(cost,then){if(M.balls<cost)return;change(-cost);then();tune('wins',[784,988,1319],.08,.12);gear();store();shop()}
function shop(){$('wallet').textContent=`You have ${fmt(M.balls)} balls.`;$('tabs').replaceChildren(...Object.keys(TABS).map(k=>{const b=document.createElement('button');b.textContent=TABS[k][0];b.setAttribute('aria-pressed',k===tab);b.onclick=()=>{tab=k;shop()};return b}));$('tabnote').textContent=TABS[tab][1];
  const card=(art,name,note,label,off,go,use)=>{const d=document.createElement('div'),b=document.createElement('button');typeof art==='string'?d.innerHTML=art:d.append(art);const n=document.createElement('b'),s=document.createElement('small');n.textContent=name;s.textContent=note;b.textContent=label;b.disabled=off;b.setAttribute('aria-label',label+', '+name);if(use)b.className='use';b.onclick=go;d.append(n,s,b);return d},price=n=>fmt(n)+' balls',list={
  balls:()=>Object.entries(BALLS).map(([id,[n,s,p,,,need]])=>{const a=document.createElement('canvas');a.width=a.height=156;const g=a.getContext('2d');g.translate(78,82);g.scale(5,5);if(BALLS[id][3]){g.strokeStyle=BALLS[id][3];g.lineWidth=4.4;g.lineCap='round';g.beginPath();for(const [x,y,X,Y]of[[-7,-1,-13,-5],[7,-1,13,3],[-4,8,-6,14],[4,8,8,13]]){g.moveTo(x,y);g.lineTo(X,Y)}g.stroke()}BALLS[id][4](g,.3);const lock=need&&save.stars<need,own=!lock&&(!p||save.own[id]),on=save.ball===id;return card(a,n,s,lock?`${need} stars together`:on?'In the machine':own?'Use it':price(p),lock||on||!own&&M.balls<p,()=>{const set=()=>{save.ball=id;gear();trayPaint(true)};if(own){set();store();shop()}else buy(p,()=>{save.own[id]=1;set()})},own)}),
  trophies:()=>Object.entries(SaltineTrophies.LIST).map(([id,[n,s,p]])=>{const own=SaltineTrophies.has(id);return card(SaltineTrophies.svg(id),n,s,own?'On your shelf':p?price(p):'Pairs only',own||!p||M.balls<p,()=>buy(p,()=>SaltineTrophies.add(id)))}),
  ups:()=>Object.entries(UPS).map(([id,[n,s,p,a]])=>{const own=save.up[id],on=own&&!save.off[id];return card(svg(a),n,s,own?on?'On. Turn off':'Off. Turn on':price(p),!own&&M.balls<p,()=>{if(own){save.off[id]=on;gear();store();shop()}else buy(p,()=>{save.up[id]=1})},own)}),
  junk:()=>Object.entries(JUNK).map(([id,[n,s,p,a]])=>{const own=save.prizes[id]|0;return card(svg(a),n,s+(own?` You own ${own}.`:''),price(p),M.balls<p,()=>buy(p,()=>{save.prizes[id]=own+1}))})};$('shelf').replaceChildren(...list[tab]())}
$('bStore').onclick=()=>{release();shop();$('dStore').showModal()};

/* ---------- sound menu, help, start ---------- */
const TRY={all:()=>tune('wins',[784,1047],.1,.12),pins:()=>[0,1,2,3].forEach(i=>tone('pins',2500+i*300,.04,.05,'sine',i*.06)),launch:()=>H.shoot(),cups:()=>{tone('cups',880,.12,.12);tone('cups',1320,.16,.11,'triangle',.07)},screen:()=>tune('screen',[392,523,659],.13,.09),wins:()=>tune('wins',[523,659,784,1047],.1,.12),heat:()=>{tune('heat',[440,554,659,880],.07,.12,'sawtooth')}};
$('mix').replaceChildren(...Object.entries(CHAN).flatMap(([k,n])=>{const l=document.createElement('label'),r=document.createElement('input'),b=document.createElement('button');l.textContent=n;l.htmlFor=r.id='v-'+k;r.type='range';r.min=0;r.max=100;r.value=vol(k)*100;r.oninput=()=>{save.vol[k]=r.value/100;wake();levels()};r.onchange=store;b.textContent='Test';b.setAttribute('aria-label','Test '+n);b.onclick=()=>{wake();TRY[k]()};return[l,r,b]}));
$('bSnd').onclick=()=>{release();wake();$('dSnd').showModal()};
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d&&d.id!=='dStart')d.close()});
const NAME={blue:'Blue',green:'Green',red:'Red',gold:'Gold',rainbow:'Rainbow'};$('key').innerHTML=Object.keys(NAME).map(k=>{const p=trust(k);return`<i style="background:${k==='rainbow'?'linear-gradient(90deg,#ff2f4d,#ffc21a,#2fd36b,#39a0ff,#b765ff)':TINT[k]}"></i><b>${NAME[k]}</b><span>${p===1?'always wins':'wins about '+(p<.1?(p*100).toFixed(p<.02?1:0):Math.round(p*100))+'%'}</span>`}).join('');
$('odds').textContent=`A jackpot is 1 in ${SPEC.odds} on every spin, or 1 in ${SPEC.rushOdds} in Rush. Three soups come up about 1 spin in ${SPEC.mini}. The machine never remembers a losing streak and never owes you one.`;
$('bHow').onclick=()=>{release();const s=M.stats;$('life').textContent=s.shot?`You've shot ${fmt(s.shot)} balls for ${fmt(s.jackpots)} ${s.jackpots===1?'jackpot':'jackpots'}, ${fmt(s.soups)} soup ${s.soups===1?'win':'wins'} and ${fmt(s.fires)} ${s.fires===1?'time':'times'} on fire. Best win: ${fmt(s.bestWin)} balls.`:'';$('bug').href='https://saltine.wtf/report/?'+new URLSearchParams({g:'pachinko',v:document.lastModified,x:[net?'duo '+net.role:M.trouble?'solo trouble':'solo',M.jack?'jackpot':M.boss?'boss':M.mode,'heat stage '+M.stage,'aim '+M.aim.toFixed(2),M.balls+' balls',M.live.length+' in play',save.ball,...oops.slice(-3).map(t=>'error: '+t.slice(0,90))].join(', ')});$('dHow').showModal()};
$('easy').checked=save.easy;$('easy').onchange=e=>{save.easy=e.target.checked;gear();store()};
$('hello').textContent=M.balls?`Welcome back. You left ${fmt(M.balls)} balls in the tray.`:'A pachinko machine that launches tiny cracker people. They\'re fine with it.';if(M.balls)$('play').textContent='Keep playing';
$('dStart').oncancel=e=>e.preventDefault();$('play').onclick=()=>{$('dStart').close();$('play').blur();wake();if(M.balls<=0)refill()};
gear();size();addEventListener('resize',size);document.fonts?.ready?.then(size);document.addEventListener('visibilitychange',()=>{was=performance.now();release();if(document.hidden)store();if(net?.role==='host'&&M.duo)push()});

/* ---------- tables: solo, trouble, and two players ---------- */
const invite=(new URLSearchParams(location.search).get('duo')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5),el=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o);e.append(...k.filter(x=>x!=null));return e},box=$('duo');
const cleanName=s=>s.replace(/\s+/g,' ').trim().slice(0,14);if(!save.name)try{save.name=JSON.parse(localStorage.getItem('cyes.name')||'""')||''}catch(e){}
const hands=()=>({a:Math.round(M.aim*100)/100,h:!!M.p.holding,c:tapped,adj,ball:save.ball,n:save.name,easy:save.easy,up:myUps(),b:0});
const link=()=>location.origin+location.pathname+'?duo='+net.code;
function close(){if($('dDuo').open)$('dDuo').close()}
function leave(msg){const b=mine();net?.end();net=null;adj=0;evq=[];mateGone=false;scene=null;history.replaceState(null,'',location.pathname);solo(b);gear();store();if(msg)note(msg)}
function push(){const now=performance.now();evq=evq.filter(e=>now-e[1]<1600);net.send(pack(M,++seq,evq.map(([i,,k,d])=>[i,k,d]),document.hidden))}
setInterval(()=>{if(!net||net.dead)return;if(net.role==='host'&&M.duo&&!mateGone)push();else if(net.role==='guest'&&M.ghost)net.hands(hands())},100);
const hooks={
  seat(h){const back=M.duo;if(!back){pair(0,net.hard)}const p=M.players[1];Object.assign(p,{name:cleanName(String(h.n||''))||'Friend',ball:String(h.ball),balls:Math.max(0,Math.min(1e8,h.b|0)),aim:.8,stage:0,heat:0,rest:0,taps:0,acked:h.adj|0,easy:!!h.easy});M.live=M.live.filter(b=>b.o!==1);mateGone=false;gear();close();say(p.name.toUpperCase(),2.6,back?'is back':'is at your machine');tune('wins',[523,659,784,1047],.09,.12)},
  hands(h,o){const p=M.players[1];if(!p)return;p.aim=cl(+h.a||0,0,1);p.holding=!!h.h;p.easy=!!h.easy;p.ball=String(h.ball);const n=(h.c|0)-(o.c|0);if(n>0)p.taps=Math.min(8,p.taps+n);const a=(h.adj|0)-(p.acked|0);if(a){p.balls=Math.max(0,p.balls+a);p.acked=h.adj|0}if(JSON.stringify(h.up)!==JSON.stringify(o.up))gear()},
  left(){mateGone=true;const p=M.players[1];if(p){p.holding=false;p.taps=0}note(mateName()+' left the machine.')},
  snap(d){if(!M.ghost){pair(1,!!d.X);evSeen=d.e.length?d.e[d.e.length-1][0]:0;close();say((d.p[0].n||'Your friend').toUpperCase(),2.6,'has a spot for you');tune('wins',[523,659,784,1047],.09,.12)}
    const f=unpack(M,d,adj);for(const [i,k,e]of d.e)if(i>evSeen){evSeen=i;if(k==='jackpot')M.stats.jackpots++;if(k==='soup')M.stats.soups++;if(k!=='spin')H[k]?.(e||{})}if(f)H.spin(f)},
  over(why){const had=M.ghost;leave();panel(why==='full'?'That machine already has two players.':had?'Your friend closed the machine. You kept your balls.':'That machine is closed.')}};
const nameBox=()=>{const i=el('input',{className:'name',maxLength:14,value:save.name,placeholder:'Your name',autocomplete:'nickname'});i.setAttribute('aria-label','Your name');i.oninput=()=>save.name=cleanName(i.value);return i},needName=i=>{if(save.name)return false;i.focus();return true};
function panel(msg=''){const err=el('p',{className:'bad',textContent:msg});err.setAttribute('role','status');const done=el('button',{className:'go',textContent:'Back to the machine',onclick:close});
  if(net&&!M.duo&&net.role==='host'){const i=el('input',{className:'name',readOnly:true,value:link()}),b=el('button',{textContent:'Copy'});i.setAttribute('aria-label','Link for your friend');i.onfocus=()=>i.select();b.onclick=async()=>{try{await navigator.clipboard.writeText(i.value)}catch(e){i.focus();document.execCommand('copy')}b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1600)};
    box.replaceChildren(el('h1',{textContent:'Send this to a friend'}),el('p',{textContent:'The game starts when they open it. Keep this tab open, because the machine runs here.'}),el('div',{className:'linkrow'},i,b),el('p',{textContent:'Waiting for your friend…'}),el('button',{className:'go',textContent:'Cancel',onclick:()=>{net.end();net=null;panel()}}),err)}
  else if(M.duo){box.replaceChildren(el('h1',{textContent:'You and '+mateName()}),el('p',{textContent:`${M.hard?'Nightmare table. ':''}You have earned ${fmt(save.stars)} stars together with friends.`}),...(net.role==='host'&&mateGone?[el('p',{textContent:'They can come back with the same link:'}),el('div',{className:'linkrow'},el('input',{className:'name',readOnly:true,value:link()}))]:[]),done,el('p',{},el('button',{className:'go',textContent:'Leave this machine',onclick:()=>{close();leave('Back to solo. You kept your balls.')}})),err)}
  else{const nm=nameBox(),S=save.stars,row=(n,t,on,lab,off,go)=>{const b=el('button',{textContent:lab,disabled:off,onclick:go});b.setAttribute('aria-label',lab+', '+n);return el('div',{className:'tab'+(on?' on':'')},el('h2',{textContent:n}),el('p',{textContent:t}),b)},
      open=hard=>async e=>{if(needName(nm))return err.textContent='Type your name first, so your friend knows who it is.';store();e.target.disabled=true;e.target.textContent='Opening…';net=new Duo(hooks);net.hard=hard;try{await net.host(save.name,hard);panel()}catch(x){console.error(x);net=null;panel("Couldn't open a machine. Check your connection and try again.")}},
      sit=t=>()=>{save.trouble=t;store();solo(mine());gear();close();note(t?'Trouble table. Watch for thieves.':'Classic table.')};
    box.replaceChildren(el('h1',{textContent:'Tables'}),err,el('label',{},'Your name',nm),
      row('Two players','One machine, two trays. Bosses, thieves and goals.',false,'Get a link',false,open(false)),
      row('Nightmare for two',S>=STARS.nightmare?'Meaner bosses, more thieves, double rewards.':`Unlocks at ${STARS.nightmare} stars.`,false,S>=STARS.nightmare?'Get a link':'Locked',S<STARS.nightmare,open(true)),
      row('Solo classic','No trouble. Just you and the machine.',!M.trouble,M.trouble?'Play':'You\'re here',!M.trouble,sit(false)),
      row('Solo trouble',S>=STARS.trouble?'Bosses, thieves and goals, on your own.':`Unlocks at ${STARS.trouble} stars.`,M.trouble,M.trouble?'You\'re here':S>=STARS.trouble?'Play':'Locked',M.trouble||S<STARS.trouble,sit(true)),
      el('p',{textContent:`You have ${fmt(S)} ${S===1?'star':'stars'}. Earn them with a friend: one for each goal, three for each boss.`}),el('span',{className:'stars'},el('i',{style:`width:${Math.min(100,S/45*100)}%`})),done)}
  if(!$('dDuo').open)$('dDuo').showModal()}
$('bDuo').onclick=()=>{release();panel()};
async function greet(){const err=el('p',{className:'bad',textContent:''}),nm=nameBox(),go=el('button',{className:'go',textContent:'Finding the machine…',disabled:true}),h=el('h1',{textContent:'A friend wants you at their machine'}),alone=el('p',{},el('button',{className:'go',textContent:'Play alone instead',onclick:()=>{history.replaceState(null,'',location.pathname);close();if(M.balls<=0)refill();wake()}}));err.setAttribute('role','status');
  box.replaceChildren(h,el('p',{textContent:'You share one machine and keep your own tray. Balls bounce off each other, bosses steal from both of you, and wins pay you both.'}),el('p',{textContent:mouse?'Move the mouse to aim. Hold space, click, or do both to fire.':'Slide your thumb on the tray to aim, and hold to fire. Tap with your other thumb to go faster.'}),el('label',{},'Your name',nm),go,err,alone);$('dDuo').oncancel=e=>{if(!M.duo&&invite&&location.search)e.preventDefault()};$('dDuo').showModal();
  net=new Duo(hooks);let m=null;try{m=await net.look(invite)}catch(e){console.error(e);err.textContent="Couldn't reach the machine. Check your connection and refresh."}
  if(!m){net=null;go.hidden=true;if(!err.textContent)err.textContent='That machine is closed. Ask for a new link.';return}
  h.textContent=(cleanName(String(m.n||''))||'A friend')+' wants you at their machine';go.disabled=false;go.textContent='Sit down';
  go.onclick=async()=>{if(needName(nm))return err.textContent='Type your name first.';wake();if(M.balls<250)M.balls=250;store();go.disabled=true;go.textContent='Sitting down…';try{const r=await net.join({...hands(),b:mine()});if(r==='full'){net=null;go.hidden=true;err.textContent='That machine already has two players.'}}catch(e){console.error(e);err.textContent="Couldn't sit down. Try again.";go.disabled=false;go.textContent='Sit down'}}}
if(invite.length===5)greet();else $('dStart').showModal();requestAnimationFrame(paint);
}
