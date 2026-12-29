/* RAGDOLL PACHINKO: the machine. No drawing in here, so tests can play it without a screen.
   Everything you would tune is in SPEC. The lottery is drawn the instant a ball drops in a start pocket;
   the show on the screen only reveals it, the same as a real machine. */
const SPEC={
  odds:45, rushOdds:14, rushSpins:16, rushEntry:.55,   // 1 in 45 normally. In Rush, 1 in 14 for 16 spins.
  rounds:[[4,.72],[10,.28]], perRound:8, pay:12,       // a jackpot opens the big gate 4 or 10 times, 8 balls each time, 12 balls paid for each
  mini:12, miniPay:30,                                 // 1 spin in 12 lands three soups
  soupFill:36, soup:[['MINI',30,.72],['MAJOR',75,.23],['MEGA',250,.05]],   // fill the bowl on the right and it blows
  startPay:1, sidePay:1, holdMax:4, refill:250,
  autoRate:[2,3,3.6,4.4,6.5], mult:[1,2,3,5,10],       // balls a second while holding, and what every payout is multiplied by, for each heat stage
  heat:{tap:.06,hold:.06,cool:.16,keep:.5,climb:[4,5,6],fire:10,rest:25,drop:8},
  /* How often each colour shows up, for spins that win and spins that lose. This is what makes the colours honest hints. */
  tint:{win:{blue:.07,green:.18,red:.40,gold:.25,rainbow:.10},lose:{blue:.13,green:.055,red:.0095,gold:.0011}}
};
/* Gates on their own clocks: x, y, width, seconds between openings, seconds open, start offset, balls paid. */
const TIMED=[{k:'duck',n:'DUCK',x:112,y:304,w:27,every:11,open:3.4,at:3,pay:5},{k:'hatch',n:'HATCH',x:300,y:127,w:38,every:15,open:4,at:8,pay:7},
  {k:'toast',n:'TOAST',x:512,y:352,w:30,every:13,open:3.4,at:6,pay:5},{k:'pond',n:'POND',x:300,y:566,w:66,every:21,open:4.5,at:14,pay:4}];
const CX=300,CY=340,R=280,R2=258,BR=7,PR=2.6,G=900,D=Math.PI/180;
const pick=(o,r=Math.random())=>{for(const k in o){if((r-=o[k])<0)return k}return''};
/* Balls ride the rail up the left side. Once off it, the wall narrows there so they can't fall back in. */
function limit(a){a=(a/D+360)%360;if(a>=235||a<115)return R;if(a>215)return R2+(R-R2)*(a-215)/20;if(a<135)return R2+(R-R2)*(135-a)/20;return R2}

const pins=[],segs=[];
const pin=(x,y)=>pins.push([x,y]),row=(x0,y0,x1,y1,n)=>{for(let i=0;i<n;i++)pin(x0+(x1-x0)*i/(n-1),y0+(y1-y0)*i/(n-1))};
const BOX=[[300,136],[432,184],[446,200],[446,378],[428,394],[172,394],[154,378],[154,200],[168,184]];
const RAILS=[[58,392,150,422],[176,431,212,443],[238,452,282,467]];
function layout(){
  BOX.forEach((p,i)=>{const q=BOX[(i+1)%BOX.length];segs.push([...p,...q])});
  const s=318*D;segs.push([CX+R*Math.cos(s),CY+R*Math.sin(s),CX+(R-34)*Math.cos(s+.05),CY+(R-34)*Math.sin(s+.05)]);
  // top of the board, either side of the roof
  [[178,122],[212,106],[240,92],[204,138],[238,122],[112,186]].forEach(p=>pin(...p));
  [[352,98],[378,112],[404,128],[364,130],[390,146],[418,160],[442,178]].forEach(p=>pin(...p));
  // left lane, with room for the duck gate
  for(let r=0;r<7;r++)for(let c=0;c<4;c++){const x=66+c*27+(r%2?13.5:0),y=222+r*27;if(x>140||Math.hypot(x-CX,y-CY)>R2-12||Math.abs(x-112)<24&&Math.abs(y-304)<16)continue;pin(x,y)}
  // the guide line that carries balls to the start pocket, with two leaks in it
  for(const g of RAILS)segs.push(g);
  pin(196,416);pin(232,424);
  pin(319,464);pin(322,446);pin(341,470);pin(356,456);
  // below the guide
  [[84,444],[112,462],[140,470],[170,478],[200,492],[232,500],[262,506],[100,500],[152,512],[182,526],[214,534],[246,540],[338,506],[366,498],[354,536],[386,528],[270,532],[330,540]].forEach(p=>pin(...p));
  // right lane: open, so strong shots get down to the big gate
  [[470,226],[498,244],[526,262],[482,276],[512,296],[540,312],[474,326],[540,362],[470,376],[552,402]].forEach(p=>pin(...p));
  row(552,428,524,446,3);row(436,424,414,446,3);
  [[402,470],[520,480],[538,470],[500,512],[398,520]].forEach(p=>pin(...p));
}
layout();
/* pockets: x, y is the middle of the mouth, w the width. `open` ones only catch while the door is open. */
const POCKETS=[{k:'start',x:300,y:474,w:25},{k:'side',x:126,y:492,w:13},{k:'side',x:214,y:514,w:13},{k:'side',x:368,y:516,w:13},
  {k:'gate',x:492,y:312,w:44},{k:'big',x:470,y:456,w:56,open:true},{k:'flap',x:448,y:504,w:46,open:true},{k:'soup',x:452,y:548,w:46}];
const cell=34,grid=new Map;pins.forEach(p=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=((p[0]/cell|0)+i)*100+(p[1]/cell|0)+j;(grid.get(k)||grid.set(k,[]).get(k)).push(p)}});

POCKETS.big=POCKETS.find(p=>p.k==='big');
/* Where you point, from 0 (far left) to 1 (far right), and how hard that shoots. */
const AIM=[[0,.11],[.36,.355],[.5,.405],[.62,.47],[.72,.56],[1,.85]];
class Machine{
  constructor(on=()=>{},rnd=Math.random){this.on=on;this.rnd=rnd;this.balls=0;this.live=[];this.aim=.28;this.holding=false;this.up={};this.easy=false;this.heat=0;this.stage=0;this.stageT=0;this.rest=0;this.restMax=1;this.sinceTap=9;this.bowl=0;this.clock=0;this.hold=[];this.spin=null;
    this.mode='normal';this.rush=0;this.jack=null;this.flap=0;this.cool=0;this.acc=0;this.wait=0;this.chain=0;this.won=0;
    this.stats={shot:0,spins:0,since:0,jackpots:0,minis:0,soups:0,fires:0,bestWin:0,bestChain:0,paid:0}}
  get bigOpen(){return !!this.jack&&this.jack.open}
  get power(){const a=this.aim;for(let i=1;i<AIM.length;i++)if(a<=AIM[i][0]){const [x0,p0]=AIM[i-1],[x1,p1]=AIM[i];return p0+(p1-p0)*(a-x0)/(x1-x0)}return AIM[AIM.length-1][1]}
  get mult(){return SPEC.mult[this.stage]}
  get slots(){return SPEC.holdMax+(this.up.slots?2:0)}
  get bowlMax(){return this.up.ladle?26:SPEC.soupFill}
  isOpen(g){return this.phase(g)>=g.every-g.open-(this.up.gates?1.5:0)}
  phase(g){return(this.clock+g.at)%g.every}
  bigX(){return 470+Math.sin(this.clock*1.5)*44}
  /* One click. Fires a ball now and builds heat. */
  tap(){if(this.sinceTap<.11||this.balls<=0)return false;this.sinceTap=0;this.shoot();if(!this.rest&&this.stage<4)this.heat=Math.min(1,this.heat+SPEC.heat.tap);return true}
  tickHeat(dt){const H=SPEC.heat;this.sinceTap+=dt;
    if(this.rest>0){this.rest=Math.max(0,this.rest-dt);this.heat=0;if(!this.rest)this.on('ready');return}
    if(this.stage===4){this.heat=1;this.stageT-=dt;if(this.stageT<=0)this.chill(H.rest);return}
    const hot=this.holding&&this.balls>0;this.heat=Math.max(0,Math.min(1,this.heat+dt*((hot?this.easy?H.cool+.13:H.hold:0)-H.cool)));
    if(!this.stage){if(this.heat>=.98){this.stage=1;this.stageT=0;this.on('heat',1)}return}
    if(this.heat<H.keep)return this.chill(H.drop);
    this.stageT+=dt;if(this.stageT>=H.climb[this.stage-1]){this.stage++;this.stageT=0;if(this.stage===4){this.stageT=H.fire;this.stats.fires++}this.on('heat',this.stage)}}
  chill(t){this.stage=0;this.heat=0;this.restMax=this.rest=t*(this.up.coil?.6:1);this.on('chill',this.rest)}
  pay(n,b){n*=this.mult;this.balls+=n;this.stats.paid+=n;if(this.jack)this.won+=n;this.on('pay',{n,x:b.x,y:b.y})}
  shoot(){this.balls--;this.stats.shot++;const v=785+this.power*440+(this.rnd()-.5)*26,a=135*D;
    const b={x:CX+(R-BR)*Math.cos(a),y:CY+(R-BR)*Math.sin(a),vx:0,vy:0,rail:true,slow:0,rot:0,vr:0,id:this.stats.shot};
    b.vx=v*Math.sin(a)*-1;b.vy=v*Math.cos(a);b.x+=0;this.live.push(b);this.on('shoot',b)}
  /* One ball has reached a start pocket. The result is settled right here. */
  draw(){if(this.hold.length>=this.slots)return this.on('full');
    const win=this.rnd()<1/(this.mode==='rush'?SPEC.rushOdds:SPEC.odds),mini=!win&&this.mode!=='rush'&&this.rnd()<1/SPEC.mini,tint=mini?'':pick(SPEC.tint[win?'win':'lose'],this.rnd());
    this.hold.push({win,mini,tint});this.on('hold',{win,tint})}
  next(){const h=this.hold.shift(),r=this.rnd,rush=this.mode==='rush';let kind='miss';
    if(h.mini)kind='mini';else if(h.win)kind=r()<(rush?.3:.82)?'super':'reach';
    else if(h.tint==='red'||h.tint==='gold')kind='super';else if(h.tint==='green')kind=r()<.35?'super':'reach';else if(h.tint==='blue')kind=r()<.5?'reach':'miss';else if(r()<.05)kind='reach';
    if(rush&&!h.win&&kind==='super')kind='reach';
    const n=()=>1+Math.floor(r()*7),a=n();let d;
    if(h.win)d=[a,a,a];else if(h.mini)d=[8,8,8];else if(kind==='miss'){let b;do b=n();while(b===a);d=[a,n(),b]}else{let m;do m=n();while(m===a);d=[a,m,a]}
    const again=h.win&&kind==='super'&&r()<.3;
    const dur=h.mini?3:rush?(kind==='miss'?1.15:kind==='reach'?3:8.4):kind==='miss'?[3.4,3,2.5,1.9][Math.min(3,this.hold.length)]:kind==='reach'?6:again?11:8.4;
    if(rush)this.rush--;this.stats.spins++;this.stats.since++;
    this.spin={...h,kind,d,dur,again,t:0,rush,scene:this.scene()};this.on('spin',this.spin)}
  /* Every scene plays once before any repeats. */
  scene(){if(!this.deck?.length)this.deck=[0,1,2,3,4,5].sort(()=>this.rnd()-.5);return this.deck.pop()}
  finish(){const s=this.spin;this.spin=null;this.on('stop',s);if(s.mini){this.stats.minis++;const n=SPEC.miniPay*this.mult;this.pay(SPEC.miniPay,{x:300,y:300});this.on('mini',n);this.wait=1.4;return}
    if(s.win){const first=!this.chain;this.stats.jackpots++;this.stats.since=0;this.chain++;this.stats.bestChain=Math.max(this.stats.bestChain,this.chain);if(first)this.won=0;
      const toRush=!first||this.rnd()<SPEC.rushEntry,total=+pick(Object.fromEntries(SPEC.rounds),this.rnd())||4;
      this.jack={round:0,total,n:0,open:false,t:0,wait:3,toRush,first};this.on('jackpot',this.jack)}
    else if(this.mode==='rush'&&this.rush<=0&&!this.hold.length)this.endRush();else this.wait=.35}
  endRush(){this.mode='normal';this.stats.bestWin=Math.max(this.stats.bestWin,this.won);this.on('rushend',{won:this.won,chain:this.chain});this.chain=0;this.wait=3.5}
  tickJack(dt){const j=this.jack;j.t+=dt;
    if(!j.open){if(j.t<j.wait)return;if(j.round>=j.total){this.jack=null;this.stats.bestWin=Math.max(this.stats.bestWin,this.won);
        if(j.toRush){this.mode='rush';this.rush=SPEC.rushSpins;this.on('rush',{first:j.first,won:this.won});this.wait=1.6}else{this.on('jackend',{won:this.won});this.chain=0;this.wait=2.5}return}
      j.round++;j.n=0;j.open=true;j.t=0;this.on('round',j)}
    else if(j.n>=SPEC.perRound||j.t>16){j.open=false;j.t=0;j.wait=j.round>=j.total?2.2:.8;this.on('shut',j)}}
  land(p,b){switch(p.k){
    case'start':this.pay(SPEC.startPay,b);this.on('start',b);this.draw();return true;
    case'side':this.pay(SPEC.sidePay,b);this.on('side',b);return true;
    case'gate':if(!b.gated){b.gated=true;if(this.mode==='rush'&&this.flap<=0){this.flap=2.4;this.on('flap')}}return false;
    case'soup':this.bowl++;this.on('drip',b);if(this.bowl>=this.bowlMax){this.bowl=0;this.stats.soups++;const q=this.rnd();let c=0;const w=SPEC.soup.find(x=>(c+=x[2])>q)||SPEC.soup[0];const n=w[1]*this.mult;this.pay(w[1],b);this.on('soup',{n,name:w[0],x:b.x,y:b.y})}return true;
    case'big':this.jack.n++;this.pay(SPEC.pay,b);this.on('big',b);return true;
    case'flap':this.pay(1,b);this.on('start',b);this.draw();return true}}
  update(dt){this.clock+=dt;this.flap-=dt;this.tickHeat(dt);POCKETS.big.x=this.bigX();POCKETS[0].w=this.up.cup?33:25;
    for(const g of TIMED){const o=this.isOpen(g);if(o!==g.was){g.was=o;this.on(o?'open':'close',g)}}
    this.cool-=dt;if((this.holding||this.stage===4)&&this.cool<=0&&this.balls>0){this.shoot();this.cool=1/SPEC.autoRate[this.stage]}
    if(this.balls<=0&&!this.live.length&&!this.spin&&!this.hold.length&&!this.jack&&!this.broke){this.broke=true;this.on('empty')}
    if(this.jack)this.tickJack(dt);
    else if(this.spin){this.spin.t+=dt;if(this.spin.t>=this.spin.dur)this.finish()}
    else if((this.wait-=dt)<=0&&this.hold.length)this.next();
    else if(this.mode==='rush'&&this.rush<=0&&!this.hold.length)this.endRush();
    this.acc=Math.min(this.acc+dt,.1);const h=1/240;while(this.acc>=h){this.acc-=h;this.step(h)}}
  step(h){const L=this.live;
    for(let i=L.length;i--;){const b=L[i],py=b.y;b.vy+=G*h;b.x+=b.vx*h;b.y+=b.vy*h;b.rot+=b.vr*h;b.vr*=.999;
      const dx=b.x-CX,dy=b.y-CY,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),lim=(b.rail?R:limit(a))-BR;
      if(r>lim){const nx=dx/r,ny=dy/r,vn=b.vx*nx+b.vy*ny;b.x=CX+nx*lim;b.y=CY+ny*lim;if(vn>0){const e=b.rail?1:1.35;b.vx-=e*vn*nx;b.vy-=e*vn*ny}}
      if(b.rail){const deg=(a/D+360)%360;if(deg>236||deg<90||deg>216&&r<R-BR-14)b.rail=false;else if(b.vy>0&&deg<137){L.splice(i,1);this.balls++;this.on('foul',b);continue}
        // the inner rail: weak shots stay in the channel and roll back to be shot again
        if(b.rail&&deg<216&&deg>125){const q=R-BR-13,l=Math.hypot(b.x-CX,b.y-CY);if(l<q){const nx=(b.x-CX)/l,ny=(b.y-CY)/l,vn=b.vx*nx+b.vy*ny;b.x=CX+nx*q;b.y=CY+ny*q;if(vn<0){b.vx-=1.1*vn*nx;b.vy-=1.1*vn*ny}}continue}}
      let out=false;
      if(!b.rail||(a/D+360)%360>215){
        for(const p of grid.get((b.x/cell|0)*100+(b.y/cell|0))||[]){const x=b.x-p[0],y=b.y-p[1],q=x*x+y*y,m=BR+PR;if(q<m*m&&q>0){const l=Math.sqrt(q),nx=x/l,ny=y/l,vn=b.vx*nx+b.vy*ny;b.x=p[0]+nx*m;b.y=p[1]+ny*m;
          if(vn<0){const e=1.42+this.rnd()*.24,j=(this.rnd()-.5)*26;b.vx-=e*vn*nx-j*ny;b.vy-=e*vn*ny+j*nx;b.vr=(b.vx*ny-b.vy*nx)*-.06;if(vn<-60)this.on('tick',{b,p,v:-vn})}}}
        for(const s of segs){const ex=s[2]-s[0],ey=s[3]-s[1],t=Math.max(0,Math.min(1,((b.x-s[0])*ex+(b.y-s[1])*ey)/(ex*ex+ey*ey))),x=b.x-s[0]-ex*t,y=b.y-s[1]-ey*t,q=x*x+y*y,m=BR+1;if(q<m*m&&q>0){const l=Math.sqrt(q),nx=x/l,ny=y/l,vn=b.vx*nx+b.vy*ny;b.x+=nx*(m-l);b.y+=ny*(m-l);if(vn<0){b.vx-=1.4*vn*nx;b.vy-=1.4*vn*ny}}}
        for(const p of POCKETS){if(p.k==='big'&&!this.bigOpen||p.k==='flap'&&this.flap<=0)continue;if(py<=p.y&&b.y>p.y&&Math.abs(b.x-p.x)<p.w/2&&this.land(p,b)){out=true;break}}
        if(!out)for(const p of TIMED)if(py<=p.y&&b.y>p.y&&Math.abs(b.x-p.x)<p.w/2&&this.isOpen(p)){this.pay(p.pay,b);this.on('catch',{g:p,b});out=true;break}}
      const v=b.vx*b.vx+b.vy*b.vy;b.slow=v<400?b.slow+h:0;if(b.slow>.5){b.vx+=(this.rnd()-.5)*160;b.vy-=60;b.slow=0}
      if(!out&&b.y>604){out=true;this.on('lost',b)}
      if(out)L.splice(i,1)}
    for(let i=0;i<L.length;i++)for(let k=i+1;k<L.length;k++){const a=L[i],b=L[k],x=b.x-a.x,y=b.y-a.y,q=x*x+y*y;if(q<4*BR*BR&&q>0&&!a.rail&&!b.rail){const l=Math.sqrt(q),nx=x/l,ny=y/l,o=BR-l/2,vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;if(vn<0){const j=vn*.75;a.vx+=j*nx;a.vy+=j*ny;b.vx-=j*nx;b.vy-=j*ny}}}}
}
/* Chance that a spin showing this colour wins, from the same numbers the machine uses. */
const trust=(c,o=SPEC.odds)=>{const w=(SPEC.tint.win[c]||0)/o,l=(SPEC.tint.lose[c]||0)*(1-1/o);return w/(w+l)};
if(typeof module!=='undefined')module.exports={SPEC,Machine,trust,pins,segs,POCKETS,BOX,limit,RAILS,TIMED};
