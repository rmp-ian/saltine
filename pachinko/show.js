/* Everything you see and hear. The rules live in machine.js. */
{
const $=i=>document.getElementById(i),fmt=n=>Math.floor(n).toLocaleString('en-US'),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TINT={'':'#8d7bb5',blue:'#39a0ff',green:'#2fd36b',red:'#ff2f4d',gold:'#ffc21a',rainbow:'#fff'},hue=t=>`hsl(${t*260%360} 95% 62%)`,tint=(k,t)=>k==='rainbow'?hue(t):TINT[k];
const NUM=['','#39a0ff','#2fd36b','#ff8a1f','#b765ff','#17c9c4','#ff5fa8','#ff2f4d'];
let save={balls:0,prizes:{},steel:false,mute:false,power:.22,stats:null};try{Object.assign(save,JSON.parse(localStorage.getItem('pachinko.v1')||'{}'))}catch(e){}
const oops=[];addEventListener('error',e=>e.message&&oops.push(e.message));

/* ---------- sound: all made here, no files ---------- */
let ac,out,noise,lastTick=0;
function wake(){if(!ac){try{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();out.gain.value=.5;const c=ac.createDynamicsCompressor();out.connect(c);c.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){}}ac?.resume?.()}
function tone(f,d=.1,v=.15,type='triangle',at=0,to){if(!ac||save.mute)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.02)}
function hiss(d,v,f,at=0){if(!ac||save.mute)return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(out);s.start(t);s.stop(t+d)}
const tune=(n,gap,v=.14,type='square')=>n.forEach((f,i)=>f&&tone(f,gap*1.7,v,type,i*gap));

/* ---------- the cracker ragdoll on the screen ---------- */
class Doll{
  constructor(x,y,s=1){this.s=s;const P=(a,b)=>({x:x+a*s,y:y+b*s,px:x+a*s,py:y+b*s});this.p=[P(-15,-15),P(15,-15),P(15,15),P(-15,15),P(-27,-3),P(-38,6),P(27,-3),P(38,6),P(-9,27),P(-10,40),P(9,27),P(10,40)];
    this.L=[[0,1],[1,2],[2,3],[3,0],[0,2],[1,3],[0,4,1],[3,4,1],[4,5],[1,6,1],[2,6,1],[6,7],[3,8,1],[2,8,1],[8,9],[2,10,1],[3,10,1],[10,11]].map(([a,b,soft])=>({a,b,soft,l:Math.hypot(this.p[a].x-this.p[b].x,this.p[a].y-this.p[b].y)}));this.face='calm'}
  mid(){const p=this.p;return{x:(p[0].x+p[1].x+p[2].x+p[3].x)/4,y:(p[0].y+p[1].y+p[2].y+p[3].y)/4}}
  kick(vx,vy,j=0){this.p.forEach(p=>{p.px=p.x-(vx+rnd(-j,j))/120;p.py=p.y-(vy+rnd(-j,j))/120})}
  step(g,floor,drag=.999){for(const p of this.p){const vx=(p.x-p.px)*drag,vy=(p.y-p.py)*drag;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+g/14400}
    for(let k=0;k<5;k++){for(const l of this.L){const a=this.p[l.a],b=this.p[l.b],x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1,q=(d-l.l)/d*(l.soft?.16:.5);a.x+=x*q;a.y+=y*q;b.x-=x*q;b.y-=y*q}
      if(floor!=null)for(const p of this.p)if(p.y>floor){p.y=floor;p.px+=(p.x-p.px)*.35}}}
  draw(c){const p=this.p,s=this.s,m=this.mid(),a=Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x);c.lineCap=c.lineJoin='round';
    for(const [k,w]of[['#8a4b14',9],['#f0bd6a',6]]){c.strokeStyle=k;c.lineWidth=w*s;for(const [i,j,h,o]of[[0,4,5,3],[1,6,7,2],[3,8,9,3],[2,10,11,2]]){const r=j<7?{x:(p[i].x+p[o].x)/2,y:(p[i].y+p[o].y)/2}:{x:p[i].x*.75+p[j<10?2:3].x*.25,y:p[i].y*.75+p[j<10?2:3].y*.25};c.beginPath();c.moveTo(r.x,r.y);c.lineTo(p[j].x,p[j].y);c.lineTo(p[h].x,p[h].y);c.stroke()}}
    c.save();c.translate(m.x,m.y);c.rotate(a);c.scale(s,s);cracker(c,18,this.face);c.restore()}
}
function cracker(c,r,face){c.fillStyle='#b8752a';c.beginPath();c.roundRect(-r,-r+2,2*r,2*r,5);c.fill();c.fillStyle='#ffdf9c';c.beginPath();c.roundRect(-r,-r,2*r,2*r-1,5);c.fill();
  c.fillStyle='#c98a3a';for(const x of[-.62,0,.62])for(const y of[-.68,.7])c.fillRect(x*r-1,y*r-1,2,2);
  c.fillStyle='#2b1608';c.strokeStyle='#2b1608';c.lineWidth=2;const e=face==='scared'?4:3;if(face==='dizzy'){for(const x of[-6,6]){c.beginPath();c.moveTo(x-3,-6);c.lineTo(x+3,0);c.moveTo(x+3,-6);c.lineTo(x-3,0);c.stroke()}}else for(const x of[-6,6]){c.beginPath();c.ellipse(x,-3,e*.8,e,0,0,TAU);c.fill();c.fillStyle='#fff';c.fillRect(x,-5,1.6,1.6);c.fillStyle='#2b1608'}
  c.beginPath();if(face==='happy'){c.arc(0,4,5.5,0,Math.PI);c.fill()}else if(face==='scared'){c.ellipse(0,8,3.5,4.5,0,0,TAU);c.fill()}else if(face==='dizzy'){c.moveTo(-5,8);c.lineTo(5,8);c.stroke()}else{c.arc(0,4,4.5,.2,Math.PI-.2);c.stroke()}}

/* ---------- the machine and what it reports ---------- */
const fx=[],pops=[];let shake=0,flash=0,banner=null,cap=null,scene=null,dancer=new Doll(56,96,1),lastDigits=[3,5,7],cut=null;
const say=(t,s=2.6)=>banner={t,s,m:s};
const H={
  shoot(){hiss(.05,.1,900);tone(170,.05,.06,'square',0,90)},
  tick({b,p,v}){const n=performance.now();if(n-lastTick<16)return;lastTick=n;tone(2300+p[0]*2.2+rnd(-90,90),.035,cl(v/5200,.008,.05),'sine')},
  foul(){},lost(){},full(){tone(150,.08,.06,'square')},
  start(b){burst(b,'#ff5fa8',10);tone(880,.12,.13);tone(1320,.16,.12,'triangle',.07)},side(b){burst(b,'#39a0ff',5);tone(660,.09,.08)},
  pay({n,x,y}){pops.push({x,y,t:0,s:'+'+n});for(let i=0;i<Math.min(n,6);i++)hiss(.03,.035,3200+i*200,i*.035)},
  hold({tint:k}){if(k){tone({blue:620,green:740,red:930,gold:1100,rainbow:1300}[k],.3,.12,'triangle',.18);if(k==='red'||k==='gold'||k==='rainbow'){flash=.5;tune([1100,1400,1750],.07,.08)}}},
  spin(s){scene=null;cap=null;hiss(.18,.03,1500)},
  stop(s){lastDigits=s.d;scene=null;tone(s.win?520:210,.12,.1,'square')},
  jackpot(j){flash=1;shake=still?0:1;say('JACKPOT',3);dancer=new Doll(56,96,1);dancer.face='happy';tune([523,659,784,1047,784,1047,1319,1568],.12,.12);for(let i=0;i<60;i++)conf();state()},
  round(j){tune([660,880],.09,.09);state()},shut(){tone(300,.15,.09,'square',0,180)},
  big(b){burst(b,'#ffd23f',8);tone(990+(M.jack?M.jack.n*60:0),.11,.11,'square')},flap(){tone(1500,.05,.05)},
  rush(r){say(r.first?'RUSH':'RUSH AGAIN',2.6);flash=.8;tune([784,784,1047,1047,1319,1568,2093],.09,.11);state()},
  jackend(r){say('+'+fmt(r.won)+' balls',2.8);state()},rushend(r){say(r.chain+(r.chain===1?' jackpot':' jackpots')+', +'+fmt(r.won),3.8);tune([1047,880,784,659],.16,.1,'triangle');state()},
  empty(){stopFire();$('fire').textContent='Take 250 more free balls'}
};
const M=new Machine((k,d)=>H[k]?.(d));M.balls=Math.max(0,save.balls|0);M.power=cl(+save.power||.22,0,1);if(save.stats)Object.assign(M.stats,save.stats);
const store=()=>{save.balls=M.balls+M.live.length;save.power=M.power;save.stats=M.stats;try{localStorage.setItem('pachinko.v1',JSON.stringify(save))}catch(e){}};
setInterval(store,3000);addEventListener('pagehide',store);
function burst(b,k,n){if(!still)for(let i=0;i<n;i++)fx.push({x:b.x,y:b.y,vx:rnd(-90,90),vy:rnd(-170,-20),t:rnd(.3,.6),k,r:rnd(1.5,3.5)})}
function conf(){if(!still)fx.push({x:rnd(60,540),y:rnd(20,120),vx:rnd(-60,60),vy:rnd(-60,120),t:rnd(1.4,2.6),k:hue(Math.random()*9),r:rnd(3,6)})}

/* ---------- drawing the board once ---------- */
const cv=$('f'),c=cv.getContext('2d'),TOP=48,VH=572,X0=8,VW=584;let K=1,bg=document.createElement('canvas');
function size(){const wide=innerWidth>=900&&innerHeight>=520||innerHeight<=560&&innerWidth>innerHeight,h=innerHeight-$('bHow').parentNode.offsetHeight-(wide?14:250),w=wide?innerWidth-400:Math.min(innerWidth,600),s=Math.min(w/VW,h/VH),d=Math.min(2.5,devicePixelRatio||1);
  cv.style.width=VW*s+'px';cv.style.height=VH*s+'px';cv.width=VW*s*d;cv.height=VH*s*d;K=s*d;bg.width=cv.width;bg.height=cv.height;board(bg.getContext('2d'));trayPaint(true)}
const frame=g=>g.setTransform(K,0,0,K,-X0*K,-TOP*K);
function board(g){frame(g);const wall=()=>{g.beginPath();for(let a=0;a<=360;a+=2){const l=limit(a*D);g[a?'lineTo':'moveTo'](CX+l*Math.cos(a*D),CY+l*Math.sin(a*D))}g.closePath()};
  g.fillStyle='#8f1226';g.beginPath();g.roundRect(X0,TOP,VW,VH,26);g.fill();g.fillStyle='#d7263d';g.beginPath();g.roundRect(X0+4,TOP+4,VW-8,VH-14,24);g.fill();
  g.fillStyle='#ffd23f';g.beginPath();g.arc(CX,CY,R+7,0,TAU);g.fill();g.fillStyle='#241046';g.beginPath();g.arc(CX,CY,R+1,0,TAU);g.fill();
  g.save();wall();g.clip();for(let i=0;i<28;i++){g.fillStyle=['#5a1a86','#7a1f8f','#5a1a86','#962a7d'][i%4];g.beginPath();g.moveTo(CX,CY-30);g.arc(CX,CY-30,460,i*TAU/28,(i+1)*TAU/28);g.fill()}
  const q=g.createRadialGradient(CX,CY,120,CX,CY,R);q.addColorStop(0,'#ff5f8f66');q.addColorStop(.6,'#24104600');q.addColorStop(1,'#14052acc');g.fillStyle=q;g.fillRect(0,0,600,660);
  g.globalAlpha=.16;for(const [x,y,r,s]of[[92,330,-.3,1.7],[512,250,.4,1.6],[250,585,.1,1.5],[430,585,-.2,1.3],[236,106,.2,1.2]]){g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);cracker(g,18,'calm');g.restore()}g.restore();
  g.strokeStyle='#ffd23f';g.lineWidth=3;g.beginPath();for(let a=134;a<=216;a+=2){const l=R2;g[a>134?'lineTo':'moveTo'](CX+l*Math.cos(a*D),CY+l*Math.sin(a*D))}g.stroke();
  // the way out
  g.fillStyle='#14052a';g.beginPath();g.ellipse(CX,612,74,15,0,0,TAU);g.fill();
  // brass rails and stopper
  g.lineCap='round';for(const s of[...RAILS,segs[BOX.length]]){for(const [k,w,o]of[['#5b3305',7,2],['#ffd23f',5,0],['#fff3c4',1.6,-1]]){g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.moveTo(s[0],s[1]+o);g.lineTo(s[2],s[3]+o);g.stroke()}}
  for(const [x,y]of pins){g.fillStyle='#0005';g.beginPath();g.arc(x+2,y+3,PR+.6,0,TAU);g.fill();g.fillStyle='#c98a1b';g.beginPath();g.arc(x,y,PR+.6,0,TAU);g.fill();g.fillStyle='#fff6cf';g.beginPath();g.arc(x-.9,y-.9,1.3,0,TAU);g.fill()}
  for(const p of POCKETS){if(p.k==='side')cup(g,p.x,p.y,13,'#39a0ff');if(p.k==='gate'){g.fillStyle='#17c9c4';g.beginPath();g.roundRect(p.x-24,p.y-6,6,14,2);g.roundRect(p.x+18,p.y-6,6,14,2);g.fill()}}
  // the screen's frame, shaped like a cracker box
  g.beginPath();BOX.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath();g.fillStyle='#6b0f1e';g.fill();g.lineWidth=5;g.strokeStyle='#ffd23f';g.stroke();g.fillStyle='#d7263d';g.beginPath();g.moveTo(300,143);g.lineTo(424,186);g.lineTo(176,186);g.fill();
  g.fillStyle='#ffe9bd';g.font='400 21px Chango,"Arial Black",sans-serif';g.textAlign='center';g.fillText('SALTINE',300,180)}
function cup(g,x,y,w,k){g.fillStyle='#14052a';g.beginPath();g.ellipse(x,y,w,4.5,0,0,TAU);g.fill();g.fillStyle=k;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w+2,y+17,x,y+18);g.quadraticCurveTo(x+w-2,y+17,x+w,y);g.quadraticCurveTo(x,y+9,x-w,y);g.fill();g.fillStyle='#ffffff66';g.fillRect(x-w+4,y+7,3,5)}
const trim=(g,t,x,y,f,k,w=6,s='#2b0a14')=>{g.font=f;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=s;g.strokeText(t,x,y);g.fillStyle=k;g.fillText(t,x,y)},CH=n=>`400 ${n}px Chango,"Arial Black",sans-serif`,OF=n=>`600 ${n}px Outfit,sans-serif`;

/* ---------- balls ---------- */
const limbs=new WeakMap;
function doll(b,dt){
  if(save.steel){const g=c.createRadialGradient(b.x-2,b.y-3,1,b.x,b.y,BR);g.addColorStop(0,'#fff');g.addColorStop(.5,'#b9c2d0');g.addColorStop(1,'#5f6b80');c.fillStyle=g;c.beginPath();c.arc(b.x,b.y,BR,0,TAU);c.fill();return}
  let l=limbs.get(b);if(!l)limbs.set(b,l=[0,1,2,3].map(()=>({x:b.x,y:b.y,vx:0,vy:0})));
  const cs=Math.cos(b.rot),sn=Math.sin(b.rot);c.lineCap='round';c.lineWidth=3.2;c.strokeStyle='#f0bd6a';
  l.forEach((p,i)=>{const ax=i%2?4.6:-4.6,ay=i<2?-1:5,X=b.x+ax*cs-ay*sn,Y=b.y+ax*sn+ay*cs;p.vy+=700*dt;p.vx*=.95;p.vy*=.95;p.x+=p.vx*dt;p.y+=p.vy*dt;let x=p.x-X,y=p.y-Y,d=Math.hypot(x,y)||1;const m=i<2?10:11;if(d>m||d<5){const w=d>m?m:5,nx=X+x/d*w,ny=Y+y/d*w;if(dt){p.vx=cl(p.vx+(nx-p.x)/dt*.3,-500,500);p.vy=cl(p.vy+(ny-p.y)/dt*.3,-500,500)}p.x=nx;p.y=ny}
    c.beginPath();c.moveTo(X,Y);c.lineTo(p.x,p.y);c.stroke()});
  c.save();c.translate(b.x,b.y);c.rotate(b.rot);c.fillStyle='#a8641f';c.beginPath();c.roundRect(-7,-7,14,14.5,3);c.fill();c.fillStyle='#ffe2a3';c.beginPath();c.roundRect(-6.6,-7,13.2,13,3);c.fill();c.fillStyle='#2b1608';c.beginPath();c.arc(-2.6,-1.5,1.4,0,TAU);c.arc(2.6,-1.5,1.4,0,TAU);c.fill();c.fillRect(-1.8,2,3.6,1.6);c.restore()}

/* ---------- the screen: drawn in a 280 x 196 space ---------- */
const SCENES=[{n:'SOUP JUMP',sky:['#ffb45e','#ff6f61'],a:'#c71f2d',b:'#ff6a3d',home:'the plate'},{n:'DUCK POND',sky:['#8fe3ff','#4fb7e8'],a:'#1f7fae',b:'#6fd0ea',home:'the picnic'}];
function reel(g,x,v,big,t){const n=((Math.round(v)-1)%7+7)%7+1,off=v-Math.round(v);g.save();g.beginPath();g.rect(x-44,38,88,112);g.clip();for(const k of[-1,0,1]){const m=((n+k-1)%7+7)%7+1;trim(g,String(m),x,96+(k-off)*-84,CH(big),NUM[m],9,'#fff')}g.restore()}
function lcd(g,t){const s=M.spin,rush=M.mode==='rush'||s?.rush;let k=s?s.tint:'';
  const bgc=M.jack?['#ffcf3f','#ff5f3f']:rush?['#7b1fff','#ff2f8e']:['#2b2a86','#5b2da8'],q=g.createLinearGradient(0,0,0,196);q.addColorStop(0,bgc[0]);q.addColorStop(1,bgc[1]);g.fillStyle=q;g.fillRect(0,0,280,196);
  g.globalAlpha=.14;g.fillStyle='#fff';for(let i=0;i<12;i++){const a=i*TAU/12+t*(rush||M.jack?.7:.12);g.beginPath();g.moveTo(140,98);g.arc(140,98,240,a,a+TAU/24);g.fill()}g.globalAlpha=1;
  if(M.jack)return party(g,t);
  if(s&&scene){show(g,t,s);return}
  // reels
  const T=s?s.t:0,d=s?s.d:lastDigits,e=s?.dur,mis=s?.kind==='miss',st=s?mis?[e*.45,e*.8,e*.62]:s.rush?[.5,s.kind==='reach'?e-.7:e-.9,.9]:[.9,s.kind==='reach'?e-.9:e-1.1,1.5]:[0,0,0];
  const reach=s&&!mis&&T>st[2];
  for(const i of[0,1,2]){let v=d[i];if(s&&T<st[i]){const left=st[i]-T,slow=reach&&i===1;v=d[i]-(slow?left*1.6+(left>1?(left-1)*4:0):left*13)}else if(s&&T<st[i]+.16)v+=Math.sin((T-st[i])/.16*Math.PI)*-.12;reel(g,58+i*82,v,s?.win&&T>st[1]?82+Math.sin(t*14)*5:78,t)}
  if(s)for(const i of[0,1,2])if(T>=st[i]&&!(s['x'+i])){s['x'+i]=1;tone(i===1&&reach?660:330,.07,.09,'square');if(i===2&&!mis){tune([740,988],.1,.12);cap={t:'REACH',at:T}}if(i===1&&s.win)tune([1047,1319,1568],.08,.12)}
  if(cap&&s&&T-cap.at<1){const z=1+Math.max(0,.25-(T-cap.at))*5;g.save();g.translate(140,96);g.rotate(-.08);g.scale(z,z);trim(g,'REACH',0,0,CH(48),tint(k,t),12,'#fff');g.restore()}
  // spins waiting
  for(let i=0;i<SPEC.holdMax;i++){const h=M.hold[i];g.save();g.translate(96+i*30,176);g.fillStyle=h?tint(h.tint,t):'#0004';g.beginPath();g.roundRect(-11,-11,22,22,5);g.fill();if(h){g.scale(.46,.46);g.translate(0,Math.sin(t*7+i)*3);cracker(g,17,h.tint==='gold'||h.tint==='rainbow'?'happy':h.tint==='red'?'scared':'calm')}g.restore()}
  if(rush){trim(g,'RUSH',52,20,CH(24),'#ffd23f',6);trim(g,M.rush+(M.rush===1?' spin left':' spins left'),196,20,OF(19),'#fff',5)}
  else if(!s&&!M.live.length&&!M.firing)trim(g,'Start shooting to play',140,20,OF(18),'#fff',5);
  if(k){g.strokeStyle=tint(k,t);g.lineWidth=9+Math.sin(t*9)*3;g.strokeRect(0,0,280,196)}}
/* The super reach: he jumps for it. Land on the target and you win. */
function show(g,t,s){const S=SCENES[s.scene],o=scene,T=s.t-o.t0,sky=g.createLinearGradient(0,0,0,150);sky.addColorStop(0,S.sky[0]);sky.addColorStop(1,S.sky[1]);g.fillStyle=sky;g.fillRect(0,0,280,196);
  if(s.scene)for(const [x,y]of[[50,26],[200,40]]){g.fillStyle='#fff';g.beginPath();g.ellipse(x+Math.sin(t*.3)*8,y,26,9,0,0,TAU);g.ellipse(x+10+Math.sin(t*.3)*8,y-6,14,10,0,0,TAU);g.fill()}else{g.fillStyle='#ffffff30';for(let i=0;i<4;i++){g.beginPath();g.ellipse(120+i*22+Math.sin(t*2+i)*6,96-((t*22+i*30)%70),7,15,.3,0,TAU);g.fill()}}
  // home side, table and danger
  g.fillStyle=s.scene?'#4aa84f':'#e9d3ae';g.fillRect(0,150,280,46);g.fillStyle='#7a3b12';g.fillRect(18,108,44,8);g.fillRect(24,116,6,42);g.fillRect(50,116,6,42);
  const wob=Math.sin(t*3)*1.5;g.fillStyle='#fff6e0';g.beginPath();g.ellipse(142,158,62,s.scene?16:22,0,0,TAU);g.fill();g.fillStyle=S.a;g.beginPath();g.ellipse(142,154,54,13,0,0,TAU);g.fill();g.fillStyle=S.b;g.beginPath();g.ellipse(142,153+wob,48,9,0,0,TAU);g.fill();
  if(s.scene)for(const x of[112,168]){const y=147+Math.sin(t*4+x)*2,open=T>1.6?Math.abs(Math.sin(t*11))*5:0;g.fillStyle='#ffe14d';g.beginPath();g.ellipse(x,y+4,13,8,0,0,TAU);g.arc(x-6,y-6,7,0,TAU);g.fill();g.fillStyle='#ff8a1f';g.beginPath();g.moveTo(x-12,y-7-open);g.lineTo(x-24,y-6-open);g.lineTo(x-12,y-3);g.lineTo(x-24,y-2+open/2);g.lineTo(x-11,y-1);g.fill();g.fillStyle='#2b1608';g.fillRect(x-9,y-9,2.5,2.5)}
  g.fillStyle='#fff';g.beginPath();g.ellipse(240,160,34,9,0,0,TAU);g.fill();g.fillStyle=s.scene?'#ff5f6e':'#39a0ff';g.beginPath();g.ellipse(240,158,26,6,0,0,TAU);g.fill();
  o.d.draw(g);for(const p of o.sp){g.fillStyle=S.b;g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill()}
  if(o.wet){g.fillStyle=S.a;g.globalAlpha=.94;g.beginPath();g.ellipse(142,163,54,11,0,0,TAU);g.fill();g.globalAlpha=1}
  if(T<1){const z=Math.min(1,T*5);g.fillStyle='#1a0330cc';g.fillRect(0,62,280*z,60);if(z===1){trim(g,S.n,140,86,CH(32),tint(s.tint,t),8,'#fff');trim(g,'Land on '+S.home+' to win',140,111,OF(15),'#fff',4)}}
  if(o.msg)trim(g,o.msg,140,46,CH(34),o.ok?'#ffd23f':'#fff',9);
  g.strokeStyle=tint(s.tint,t);g.lineWidth=8;g.strokeRect(0,0,280,196)}
function sceneTick(dt){const s=M.spin;if(!s||s.kind!=='super'){scene=null;return}
  if(!scene&&s.t>2.2&&!s.shown){s.shown=1;scene={t0:s.t,d:new Doll(40,66,.8),sp:[],n:0,acc:0,home:120};scene.d.face='scared';tune([392,392,523,392,523,659],.13,.09)}
  if(!scene)return;const o=scene,T=s.t-o.t0,leap=(to,ty,T2)=>{const m=o.d.mid();o.d.kick((to-m.x)/T2,(ty-m.y)/T2-430*T2/2,34);o.air=T2;o.home=null;o.wet=false;o.d.face='scared';tone(300,.5,.12,'sine',0,900)};
  const good=s.win&&!s.again;
  if(o.n===0&&T>1.35){o.n=1;leap(good?240:142,good?140:150,1.45);o.a0=T}
  if(o.n===1&&T>o.a0+1.42){o.n=2;land(good)}
  if(o.n===2&&s.again&&T>4.6){o.n=3;o.msg='';leap(240,140,1.3);o.a0=T;flash=.7;tune([523,784,1047,1319],.07,.12);splash()}
  if(o.n===3&&T>o.a0+1.28){o.n=4;land(true)}
  if(s.t>s.dur-1.1){scene=null;return}
  function splash(){for(let i=0;i<26;i++)o.sp.push({x:142+rnd(-14,14),y:150,vx:rnd(-90,90),vy:rnd(-210,-60),r:rnd(1.5,5)});hiss(.4,.25,700)}
  function land(ok){o.ok=ok;o.home=ok?158:172;o.wet=!ok;o.d.face=ok?'happy':'dizzy';o.msg=ok?'MADE IT':s.scene?'DUCKED':'SOUPED';if(ok){o.d.p.forEach(p=>{p.px=p.x-(p.x-p.px)*.1});tune([784,1047,1319,1568],.08,.13);shake=still?0:.5}else{o.d.p.forEach(p=>{p.px=p.x-(p.x-p.px)*.15});splash();tune([330,262,208],.16,.1,'triangle')}}
  o.acc=Math.min(o.acc+dt,.05);while(o.acc>=1/120){o.acc-=1/120;o.d.step(o.home===172?200:430,o.home,o.home===172?.96:.9995);
    if(o.home===120||o.home===158||o.home===172){const m=o.d.mid(),x=o.home===120?40:o.home===158?240:142,p=(x-m.x)*.012;for(const q of o.d.p){q.x+=p}}}
  for(const p of o.sp){p.vy+=420*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}o.sp=o.sp.filter(p=>p.y<200)}
function party(g,t){const j=M.jack;dancer.draw(g);const f=Math.floor(t*3)%2;trim(g,'JACKPOT',160,28,CH(30),f?'#fff':'#ffe14d',8);
  trim(g,'Shoot right',188,72,OF(26),'#fff',7);for(let i=0;i<3;i++){g.fillStyle=(t*5%3|0)===i?'#fff':'#ffffff55';g.beginPath();g.moveTo(146+i*30,92);g.lineTo(166+i*30,104);g.lineTo(146+i*30,116);g.fill()}
  trim(g,'+'+fmt(M.won),188,140,CH(34),'#ffe14d',8);trim(g,j.round?`Round ${j.round} of ${j.total}`:'Get ready',140,178,OF(20),'#fff',5)}

/* ---------- each frame ---------- */
let was=performance.now(),clock=0,zoom=0;
function paint(now){const dt=Math.min(.05,(now-was)/1000);was=now;clock+=dt;const t=clock;
  if(!document.querySelector('dialog[open]')||window.TESTING)M.update(dt);sceneTick(dt);
  if(M.jack){for(const i of[5,7]){const p=dancer.p[i];p.y+=Math.sin(t*9+(i===5?0:2))*1.3-.4}const m=dancer.mid();dancer.p.slice(0,4).forEach(p=>{p.x+=(56+Math.sin(t*5)*10-m.x)*.06;p.y+=(98+Math.abs(Math.sin(t*9))*-10-m.y)*.09});dancer.step(300,168,.97);if(Math.random()<.25)conf()}
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);frame(c);if(shake>0){shake-=dt;c.translate(rnd(-5,5)*shake,rnd(-5,5)*shake)}c.drawImage(bg,X0,TOP,VW,VH);
  // rim lights
  const hot=M.jack||M.mode==='rush';for(let i=0;i<40;i++){const a=i*TAU/40,on=hot?(i+Math.floor(t*12))%4<2:(i+Math.floor(t*2.5))%5===0;c.fillStyle=on?hot?hue(t+i*.05):'#fff':'#a86b00';c.beginPath();c.arc(CX+(R+4)*Math.cos(a),CY+(R+4)*Math.sin(a),2.6,0,TAU);c.fill()}
  // right side arrows
  if(hot)for(let i=0;i<4;i++){c.fillStyle=(t*6%4|0)===i?'#fff':'#ffffff44';c.beginPath();c.moveTo(490,214+i*26);c.lineTo(520,214+i*26);c.lineTo(505,230+i*26);c.fill()}
  // start cup
  const sp=POCKETS[0],gl=.5+.5*Math.sin(t*6);c.fillStyle=`rgba(255,95,168,${.25+gl*.3})`;c.beginPath();c.arc(sp.x,sp.y+8,25+gl*4,0,TAU);c.fill();cup(c,sp.x,sp.y,17,'#ff3f8e');trim(c,'START',sp.x,sp.y+31,OF(15),'#fff',4);
  // right gate that opens in Rush
  const fl=POCKETS.find(p=>p.k==='flap'),op=M.flap>0;c.strokeStyle='#17c9c4';c.lineWidth=6;c.lineCap='round';for(const s of[-1,1]){c.beginPath();c.moveTo(fl.x+s*13,fl.y+8);c.lineTo(fl.x+s*(op?27:11),fl.y-(op?6:10));c.stroke()}cup(c,fl.x,fl.y+8,13,'#17c9c4');
  // the big gate
  const b=POCKETS.find(p=>p.k==='big'),o=M.bigOpen;c.fillStyle='#14052a';c.beginPath();c.roundRect(b.x-50,b.y-3,100,26,6);c.fill();if(o){c.fillStyle='#ff8a1f';c.beginPath();c.moveTo(b.x-46,b.y+20);c.lineTo(b.x+46,b.y+20);c.lineTo(b.x+52,b.y+28);c.lineTo(b.x-52,b.y+28);c.fill();trim(c,`${Math.min(M.jack.n,SPEC.perRound)}/${SPEC.perRound}`,b.x,b.y+10,OF(16),'#ffe14d',4)}else{c.fillStyle='#ff8a1f';c.beginPath();c.roundRect(b.x-48,b.y,96,21,5);c.fill();trim(c,'BIG GATE',b.x,b.y+11,OF(14),'#fff',4)}
  for(const q of M.live)doll(q,dt);
  // the screen. A super reach blows it up across the board.
  const want=scene?1:0;zoom+=(want-zoom)*Math.min(1,dt*7);const z=zoom<.01?0:zoom,x=160-z*122,y=190-z*52,w=280+z*244,h=196+z*171;
  if(z){c.fillStyle=`rgba(20,3,42,${.6*z})`;c.beginPath();c.arc(CX,CY,R,0,TAU);c.fill()}
  c.save();c.beginPath();c.roundRect(x,y,w,h,9);c.clip();c.translate(x,y);c.scale(w/280,h/196);lcd(c,t);c.restore();if(z){c.strokeStyle='#ffd23f';c.lineWidth=5*z;c.beginPath();c.roundRect(x,y,w,h,9);c.stroke()}
  for(const p of fx){p.t-=dt;p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;c.fillStyle=p.k;c.fillRect(p.x,p.y,p.r,p.r)}for(let i=fx.length;i--;)if(fx[i].t<=0)fx.splice(i,1);
  for(const p of pops){p.t+=dt;c.globalAlpha=cl(1.6-p.t*2,0,1);trim(c,p.s,p.x,p.y-14-p.t*34,CH(19),'#ffe14d',5);c.globalAlpha=1}for(let i=pops.length;i--;)if(pops[i].t>.8)pops.splice(i,1);
  if(banner){banner.s-=dt;const a=banner.m-banner.s,q=still?1:1+Math.max(0,.2-a)*6;c.save();c.globalAlpha=cl(banner.s*3,0,1);c.translate(CX,CY+110);c.scale(q,q);const n=banner.t.length>11?38:58;trim(c,banner.t,0,0,CH(n),hue(t*.7),14,'#fff');trim(c,banner.t,0,0,CH(n),hue(t*.7),5,'#2b0a14');c.restore();if(banner.s<=0)banner=null}
  if(flash>0){flash-=dt*2;c.fillStyle=`rgba(255,255,255,${cl(flash,0,1)*(still?.15:.45)})`;c.beginPath();c.roundRect(X0,TOP,VW,VH,26);c.fill()}
  hud();requestAnimationFrame(paint)}

/* ---------- controls ---------- */
let shown=-1,st='',trayN=-1;
function hud(){const n=M.balls;if(n!==shown){$('count').textContent=fmt(n);shown=n;trayPaint()}state();
  const right=!!M.jack||M.mode==='rush',P=M.power;$('aL').setAttribute('aria-pressed',P>=.08&&P<=.37);$('aR').setAttribute('aria-pressed',P>=.55);$('aR').classList.toggle('nudge',right&&P<.55);$('aL').classList.toggle('nudge',!right&&P>.37&&M.firing)}
function state(){const s=M.jack?'Jackpot. Turn the knob right and fill the big gate.':M.mode==='rush'?`Rush. Keep shooting right. ${M.rush} left.`:M.hold.length>=SPEC.holdMax?'Spins full. Pause and save your balls.':M.power<.08&&M.firing?'Too soft. Turn it up a little.':!M.firing&&M.live.length===0&&M.balls>0?'Ready when you are.':`1 in ${SPEC.odds} to win. ${M.stats.since} ${M.stats.since===1?'spin':'spins'} ${M.stats.jackpots?'since the last jackpot':'so far'}.`;if(s!==st)$('state').textContent=st=s}
function setPower(p){M.power=cl(p,0,1);$('turn').setAttribute('transform',`rotate(${-120+M.power*240})`);$('knob').setAttribute('aria-valuenow',Math.round(M.power*100));$('knob').setAttribute('aria-valuetext',M.power<.08?'too soft':M.power<=.37?'left':M.power<.55?'over the middle':'right')}
const arc=(a,b,k)=>{const q=v=>{const r=(-210+v*240)*D;return`${66*Math.cos(r)} ${66*Math.sin(r)}`};return`<path d="M${q(a)}A66 66 0 0 1 ${q(b)}" stroke="${k}"/>`};$('arc').innerHTML=arc(.02,.05,'#5b2487')+arc(.11,.34,'#ff5fa8')+arc(.41,.51,'#5b2487')+arc(.59,.97,'#ffd23f');
let grab=null;const kn=$('knob');kn.onpointerdown=e=>{kn.setPointerCapture(e.pointerId);const r=kn.getBoundingClientRect();grab={x:r.x+r.width/2,y:r.y+r.height/2,a:Math.atan2(e.clientY-r.y-r.height/2,e.clientX-r.x-r.width/2)};wake()};
kn.onpointermove=e=>{if(!grab)return;const a=Math.atan2(e.clientY-grab.y,e.clientX-grab.x);let d=a-grab.a;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;grab.a=a;setPower(M.power+d/(240*D))};kn.onpointerup=kn.onpointercancel=()=>grab=null;
kn.onwheel=e=>{e.preventDefault();setPower(M.power-Math.sign(e.deltaY)*.02)};
const keyTurn=e=>{const d={ArrowRight:.02,ArrowUp:.02,ArrowLeft:-.02,ArrowDown:-.02}[e.key];if(d){e.preventDefault();setPower(M.power+d)}};
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;keyTurn(e);if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();toggle()}});
$('aL').onclick=()=>{wake();setPower(.22)};$('aR').onclick=()=>{wake();setPower(.72)};
function startFire(){wake();if(M.balls<=0&&!M.live.length)refill();M.firing=true;$('fire').textContent='Stop shooting';$('fire').classList.add('on')}
function stopFire(){M.firing=false;$('fire').textContent='Start shooting';$('fire').classList.remove('on')}
const toggle=()=>M.firing?stopFire():startFire();$('fire').onclick=toggle;
function refill(){M.balls+=SPEC.refill;for(let i=0;i<14;i++)hiss(.05,.06,2400+i*120,i*.045);store()}
/* the tray: a heap that grows with your balls */
const tr=$('tray'),tc=tr.getContext('2d');function trayPaint(force){const n=Math.min(260,Math.ceil(M.balls/6));if(n===trayN&&!force)return;trayN=n;const w=tr.clientWidth,h=tr.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w||h<30)return;tr.width=w*d;tr.height=h*d;tc.setTransform(d,0,0,d,0,0);tc.fillStyle='#17042a';tc.beginPath();tc.roundRect(0,0,w,h,14);tc.fill();
  let i=0;const q=13,per=Math.floor((w-14)/q);for(let r=0;i<n;r++){const m=Math.max(1,per-r*2);if(r*11>h-14)break;for(let k=0;k<m&&i<n;k++,i++){const j=(k%2?1:-1)*Math.ceil(k/2)*q,x=w/2+j+(m%2?0:q/2)*0,y=h-11-r*11,a=(i*2.4)%TAU;tc.save();tc.translate(x,y);tc.rotate(save.steel?0:a);if(save.steel){tc.fillStyle='#aab4c4';tc.beginPath();tc.arc(0,0,6,0,TAU);tc.fill();tc.fillStyle='#fff';tc.fillRect(-3,-3,2,2)}else{tc.strokeStyle='#f0bd6a';tc.lineWidth=2.6;tc.beginPath();tc.moveTo(-9,3);tc.lineTo(9,-3);tc.stroke();tc.fillStyle='#ffe2a3';tc.beginPath();tc.roundRect(-5.5,-5.5,11,11,2.5);tc.fill();tc.fillStyle='#2b1608';tc.fillRect(-3,-2,2,2);tc.fillRect(1,-2,2,2)}tc.restore()}}}

/* ---------- windows ---------- */
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d&&d.id!=='dStart')d.close()});
const snd=()=>{$('bSnd').textContent=save.mute?'Sound off':'Sound on';$('bSnd').setAttribute('aria-pressed',!save.mute)};$('bSnd').onclick=()=>{save.mute=!save.mute;wake();snd();store()};snd();
const NAME={blue:'Blue',green:'Green',red:'Red',gold:'Gold',rainbow:'Rainbow'};$('key').innerHTML=Object.keys(NAME).map(k=>{const p=trust(k);return`<i style="background:${k==='rainbow'?'linear-gradient(90deg,#ff2f4d,#ffc21a,#2fd36b,#39a0ff,#b765ff)':TINT[k]}"></i><b>${NAME[k]}</b><span>${p===1?'always wins':'wins about '+(p<.1?(p*100).toFixed(p<.02?1:0):Math.round(p*100))+'%'}</span>`}).join('');
$('odds').textContent=`Every spin is 1 in ${SPEC.odds}. In Rush it's 1 in ${SPEC.rushOdds}. The machine never remembers a losing streak and never owes you one.`;
$('bHow').onclick=()=>{const s=M.stats;$('life').textContent=s.shot?`You've shot ${fmt(s.shot)} balls for ${fmt(s.spins)} spins and ${fmt(s.jackpots)} ${s.jackpots===1?'jackpot':'jackpots'}. Best win: ${fmt(s.bestWin)} balls.`:'';$('bug').href='https://saltine.wtf/report/?'+new URLSearchParams({g:'pachinko',v:document.lastModified,x:[M.jack?'jackpot':M.mode,'power '+M.power.toFixed(2),M.balls+' balls',M.live.length+' in play',...oops.slice(-3).map(t=>'error: '+t.slice(0,90))].join(', ')});$('dHow').showModal()};
$('steel').checked=save.steel;$('steel').onchange=e=>{save.steel=e.target.checked;trayPaint(true);store()};
const PZ=[['soup','A cup of soup','For revenge.',400,'<path d="M10 24h60l-7 38H17z" fill="#d7263d"/><ellipse cx="40" cy="24" rx="30" ry="8" fill="#ff8a4d"/>'],['duck','One rubber duck','It knows what it did.',900,'<ellipse cx="42" cy="48" rx="28" ry="17" fill="#ffd23f"/><circle cx="26" cy="26" r="15" fill="#ffd23f"/><path d="M4 26l12-5v10z" fill="#ff8a1f"/><circle cx="22" cy="22" r="3" fill="#2b1608"/>'],['sleeve','A sleeve of saltines','Family size. His family.',1800,'<rect x="6" y="20" width="68" height="34" rx="6" fill="#fff" stroke="#d7263d" stroke-width="3"/><path d="M18 20v34M30 20v34M42 20v34M54 20v34" stroke="#e8b45c" stroke-width="5"/>'],['fan','Folding fan','Moves air. Barely.',3500,'<path d="M40 64L6 30a48 48 0 0 1 68 0z" fill="#ff5fa8"/><path d="M40 64L22 20M40 64V14M40 64L58 20" stroke="#fff" stroke-width="3"/>'],['tv','A very small TV','Only shows reaches.',7000,'<rect x="8" y="16" width="64" height="44" rx="6" fill="#241046"/><rect x="13" y="21" width="54" height="32" fill="#39a0ff"/><path d="M28 16L18 4M52 16L62 4" stroke="#241046" stroke-width="4"/>'],['gold','Solid gold cracker','Do not eat.',15000,'<rect x="14" y="8" width="52" height="52" rx="9" fill="#ffc21a" stroke="#a86b00" stroke-width="4"/><circle cx="31" cy="30" r="4" fill="#5b3305"/><circle cx="49" cy="30" r="4" fill="#5b3305"/><path d="M30 42q10 9 20 0" stroke="#5b3305" stroke-width="4" fill="none"/>'],['machine','This machine','You already have it.',40000,'<rect x="14" y="2" width="52" height="66" rx="7" fill="#d7263d"/><circle cx="40" cy="30" r="21" fill="#5a1a86" stroke="#ffd23f" stroke-width="3"/><rect x="29" y="22" width="22" height="16" fill="#39a0ff"/>'],['box','The mystery box','You have to earn this one.',100000,'<rect x="12" y="16" width="56" height="48" fill="#5b2487"/><path d="M40 16v48M12 34h56" stroke="#ffd23f" stroke-width="6"/>']];
function shelf(){$('shelf').replaceChildren(...PZ.map(([id,n,s,cost,art])=>{const own=save.prizes[id]|0,d=document.createElement('div');d.innerHTML=`<svg viewBox="0 0 80 70" aria-hidden="true">${art}</svg><b>${n}</b><small>${s}${own?` You own ${own}.`:''}</small>`;const b=document.createElement('button');b.textContent=fmt(cost)+' balls';b.disabled=M.balls<cost;b.onclick=()=>{if(M.balls<cost)return;M.balls-=cost;save.prizes[id]=own+1;tune([784,988,1319],.08,.12);store();shelf()};d.append(b);return d}))}
$('bPrize').onclick=()=>{shelf();$('dPrize').showModal()};
$('hello').textContent=M.balls?`Welcome back. You left ${fmt(M.balls)} balls in the tray.`:'A pachinko machine that launches tiny cracker people. They\'re fine with it.';if(M.balls)$('play').textContent='Keep playing';
$('dStart').oncancel=e=>e.preventDefault();$('play').onclick=()=>{$('dStart').close();if(M.balls<=0)refill();startFire()};
setPower(M.power);size();addEventListener('resize',size);document.fonts?.ready?.then(size);document.addEventListener('visibilitychange',()=>{was=performance.now();if(document.hidden)store()});
if(!window.TESTING)$('dStart').showModal();window.PM=M;requestAnimationFrame(paint);
}
