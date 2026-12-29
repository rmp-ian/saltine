/* RAGDOLL PACHINKO: the machine. No drawing in here, so tests can play it without a screen.
   Everything you would tune is in SPEC. The lottery is drawn the instant a ball drops in a start pocket;
   the show on the screen only reveals it, the same as a real machine. */
const SPEC={
  odds:49, rushOdds:14, rushSpins:16, rushEntry:.55,   // 1 in 49 normally. In Rush, 1 in 14 for 16 spins.
  rounds:[[4,.72],[10,.28]], perRound:8, pay:12,       // a jackpot opens the gate 4 or 10 times, 8 balls each time, 12 balls paid for each
  startPay:3, sidePay:4, holdMax:4, fireEvery:.5, refill:250,
  /* How often each colour shows up, for spins that win and spins that lose. This is what makes the colours honest hints. */
  tint:{win:{blue:.07,green:.18,red:.40,gold:.25,rainbow:.10},lose:{blue:.13,green:.055,red:.0095,gold:.0011}}
};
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
  [[178,128],[204,112],[230,98],[196,150],[222,134],[248,118],[150,158],[166,184],[136,190]].forEach(p=>pin(...p));
  [[352,98],[378,112],[404,128],[364,130],[390,146],[418,160],[442,178]].forEach(p=>pin(...p));
  // left lane
  for(let r=0;r<7;r++)for(let c=0;c<4;c++){const x=66+c*27+(r%2?13.5:0),y=222+r*27;if(x>140||Math.hypot(x-CX,y-CY)>R2-12)continue;pin(x,y)}
  // the guide line that carries balls to the start pocket, with two leaks in it
  for(const g of RAILS)segs.push(g);
  pin(196,416);pin(232,424);
  pin(319,464);pin(322,446);pin(341,470);pin(356,456);
  // below the guide
  [[84,444],[112,462],[140,470],[170,478],[200,492],[232,500],[262,506],[100,500],[152,512],[182,526],[214,534],[246,540],[338,506],[366,498],[354,536],[386,528],[270,532],[330,540]].forEach(p=>pin(...p));
  // right lane: open, so strong shots get down to the big gate
  [[470,226],[498,244],[526,262],[482,276],[512,296],[540,312],[474,326],[540,362],[470,376],[552,402]].forEach(p=>pin(...p));
  row(552,428,524,446,3);row(436,424,414,446,3);
  [[402,470],[520,480],[538,470],[500,512],[402,560]].forEach(p=>pin(...p));
}
layout();
/* pockets: x, y is the middle of the mouth, w the width. `open` ones only catch while the door is open. */
const POCKETS=[{k:'start',x:300,y:474,w:25},{k:'side',x:126,y:492,w:13},{k:'side',x:214,y:514,w:13},{k:'side',x:368,y:516,w:13},
  {k:'gate',x:506,y:338,w:36},{k:'big',x:470,y:456,w:92,open:true},{k:'flap',x:448,y:508,w:46,open:true}];
const cell=34,grid=new Map;pins.forEach(p=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=((p[0]/cell|0)+i)*100+(p[1]/cell|0)+j;(grid.get(k)||grid.set(k,[]).get(k)).push(p)}});

class Machine{
  constructor(on=()=>{},rnd=Math.random){this.on=on;this.rnd=rnd;this.balls=0;this.live=[];this.power=.42;this.firing=false;this.clock=0;this.hold=[];this.spin=null;
    this.mode='normal';this.rush=0;this.jack=null;this.flap=0;this.cool=0;this.acc=0;this.wait=0;this.chain=0;this.won=0;
    this.stats={shot:0,spins:0,since:0,jackpots:0,bestWin:0,bestChain:0,paid:0}}
  get bigOpen(){return !!this.jack&&this.jack.open}
  pay(n,b){this.balls+=n;this.stats.paid+=n;if(this.jack)this.won+=n;this.on('pay',{n,x:b.x,y:b.y})}
  shoot(){this.balls--;this.stats.shot++;const v=785+this.power*440+(this.rnd()-.5)*26,a=135*D;
    const b={x:CX+(R-BR)*Math.cos(a),y:CY+(R-BR)*Math.sin(a),vx:0,vy:0,rail:true,slow:0,rot:0,vr:0,id:this.stats.shot};
    b.vx=v*Math.sin(a)*-1;b.vy=v*Math.cos(a);b.x+=0;this.live.push(b);this.on('shoot',b)}
  /* One ball has reached a start pocket. The result is settled right here. */
  draw(){if(this.hold.length>=SPEC.holdMax)return this.on('full');
    const win=this.rnd()<1/(this.mode==='rush'?SPEC.rushOdds:SPEC.odds),tint=pick(SPEC.tint[win?'win':'lose'],this.rnd());
    this.hold.push({win,tint});this.on('hold',{win,tint})}
  next(){const h=this.hold.shift(),r=this.rnd,rush=this.mode==='rush';let kind='miss';
    if(h.win)kind=r()<(rush?.3:.82)?'super':'reach';
    else if(h.tint==='red'||h.tint==='gold')kind='super';else if(h.tint==='green')kind=r()<.35?'super':'reach';else if(h.tint==='blue')kind=r()<.5?'reach':'miss';else if(r()<.05)kind='reach';
    if(rush&&!h.win&&kind==='super')kind='reach';
    const n=()=>1+Math.floor(r()*7),a=n();let d;
    if(h.win)d=[a,a,a];else if(kind==='miss'){let b;do b=n();while(b===a);d=[a,n(),b]}else{let m;do m=n();while(m===a);d=[a,m,a]}
    const again=h.win&&kind==='super'&&r()<.3;
    const dur=rush?(kind==='miss'?1.15:kind==='reach'?3:8.4):kind==='miss'?[3.4,3,2.5,1.9][Math.min(3,this.hold.length)]:kind==='reach'?6:again?11:8.4;
    if(rush)this.rush--;this.stats.spins++;this.stats.since++;
    this.spin={...h,kind,d,dur,again,t:0,rush,scene:r()<.5?0:1};this.on('spin',this.spin)}
  finish(){const s=this.spin;this.spin=null;this.on('stop',s);
    if(s.win){const first=!this.chain;this.stats.jackpots++;this.stats.since=0;this.chain++;this.stats.bestChain=Math.max(this.stats.bestChain,this.chain);if(first)this.won=0;
      const toRush=!first||this.rnd()<SPEC.rushEntry,total=+pick(Object.fromEntries(SPEC.rounds),this.rnd())||4;
      this.jack={round:0,total,n:0,open:false,t:0,wait:3,toRush,first};this.on('jackpot',this.jack)}
    else if(this.mode==='rush'&&this.rush<=0&&!this.hold.length)this.endRush();else this.wait=.35}
  endRush(){this.mode='normal';this.stats.bestWin=Math.max(this.stats.bestWin,this.won);this.on('rushend',{won:this.won,chain:this.chain});this.chain=0;this.wait=3.5}
  tickJack(dt){const j=this.jack;j.t+=dt;
    if(!j.open){if(j.t<j.wait)return;if(j.round>=j.total){this.jack=null;this.stats.bestWin=Math.max(this.stats.bestWin,this.won);
        if(j.toRush){this.mode='rush';this.rush=SPEC.rushSpins;this.on('rush',{first:j.first,won:this.won});this.wait=1.6}else{this.on('jackend',{won:this.won});this.chain=0;this.wait=2.5}return}
      j.round++;j.n=0;j.open=true;j.t=0;this.on('round',j)}
    else if(j.n>=SPEC.perRound||j.t>22){j.open=false;j.t=0;j.wait=j.round>=j.total?2.2:.8;this.on('shut',j)}}
  land(p,b){switch(p.k){
    case'start':this.pay(SPEC.startPay,b);this.on('start',b);this.draw();return true;
    case'side':this.pay(SPEC.sidePay,b);this.on('side',b);return true;
    case'gate':if(!b.gated){b.gated=true;if(this.mode==='rush'&&this.flap<=0){this.flap=1.5;this.on('flap')}}return false;
    case'big':this.jack.n++;this.pay(SPEC.pay,b);this.on('big',b);return true;
    case'flap':this.pay(1,b);this.on('start',b);this.draw();return true}}
  update(dt){this.clock+=dt;this.flap-=dt;
    this.cool-=dt;if(this.firing&&this.cool<=0){if(this.balls>0){this.shoot();this.cool=SPEC.fireEvery}else if(!this.live.length&&!this.spin&&!this.hold.length&&!this.jack){this.firing=false;this.on('empty')}}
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
        for(const p of POCKETS){if(p.k==='big'&&!this.bigOpen||p.k==='flap'&&this.flap<=0)continue;if(py<=p.y&&b.y>p.y&&Math.abs(b.x-p.x)<p.w/2&&this.land(p,b)){out=true;break}}}
      const v=b.vx*b.vx+b.vy*b.vy;b.slow=v<400?b.slow+h:0;if(b.slow>.5){b.vx+=(this.rnd()-.5)*160;b.vy-=60;b.slow=0}
      if(!out&&b.y>604){out=true;this.on('lost',b)}
      if(out)L.splice(i,1)}
    for(let i=0;i<L.length;i++)for(let k=i+1;k<L.length;k++){const a=L[i],b=L[k],x=b.x-a.x,y=b.y-a.y,q=x*x+y*y;if(q<4*BR*BR&&q>0&&!a.rail&&!b.rail){const l=Math.sqrt(q),nx=x/l,ny=y/l,o=BR-l/2,vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;if(vn<0){const j=vn*.75;a.vx+=j*nx;a.vy+=j*ny;b.vx-=j*nx;b.vy-=j*ny}}}}
}
/* Chance that a spin showing this colour wins, from the same numbers the machine uses. */
const trust=(c,o=SPEC.odds)=>{const w=(SPEC.tint.win[c]||0)/o,l=(SPEC.tint.lose[c]||0)*(1-1/o);return w/(w+l)};
if(typeof module!=='undefined')module.exports={SPEC,Machine,trust,pins,segs,POCKETS,BOX,limit,RAILS};
