/* The cracker, the balls, and the scenes on the big screen. Scenes are drawn in a 280 x 196 space.
   To add a scene: give it a name, what he has to do, win and lose words, a path for him, and a background. */
const TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),mixn=(a,b,t)=>a+(b-a)*t,ez=t=>t*t*(3-2*t);
const CH=n=>`400 ${n}px Chango,"Arial Black",sans-serif`,OF=n=>`600 ${n}px Outfit,sans-serif`;
const trim=(g,t,x,y,f,k,w=6,s='#2b0a14')=>{g.font=f;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=s;g.strokeText(t,x,y);g.fillStyle=k;g.fillText(t,x,y)};
const ell=(g,x,y,a,b,k,r=0)=>{g.fillStyle=k;g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);g.fill()},poly=(g,k,...p)=>{g.fillStyle=k;g.beginPath();for(let i=0;i<p.length;i+=2)g[i?'lineTo':'moveTo'](p[i],p[i+1]);g.fill()};

class Doll{
  constructor(x,y,s=1){this.s=s;const P=(a,b)=>({x:x+a*s,y:y+b*s,px:x+a*s,py:y+b*s});this.p=[P(-15,-15),P(15,-15),P(15,15),P(-15,15),P(-27,-3),P(-38,6),P(27,-3),P(38,6),P(-9,27),P(-10,40),P(9,27),P(10,40)];
    this.L=[[0,1],[1,2],[2,3],[3,0],[0,2],[1,3],[0,4,1],[3,4,1],[4,5],[1,6,1],[2,6,1],[6,7],[3,8,1],[2,8,1],[8,9],[2,10,1],[3,10,1],[10,11]].map(([a,b,soft])=>({a,b,soft,l:Math.hypot(this.p[a].x-this.p[b].x,this.p[a].y-this.p[b].y)}));this.face='calm';this.flat=1}
  mid(){const p=this.p;return{x:(p[0].x+p[1].x+p[2].x+p[3].x)/4,y:(p[0].y+p[1].y+p[2].y+p[3].y)/4}}
  /* Carry the body to a spot and let the limbs flop. */
  carry(x,y,spin=0,k=.35){const m=this.mid(),dx=(x-m.x)*k,dy=(y-m.y)*k;for(let i=0;i<4;i++){const q=this.p[i],rx=q.x-m.x,ry=q.y-m.y;q.x+=dx-ry*spin;q.y+=dy+rx*spin;q.px=q.x-dx*.2;q.py=q.y-dy*.2}}
  step(g,floor,drag=.999){for(const p of this.p){const vx=(p.x-p.px)*drag,vy=(p.y-p.py)*drag;p.px=p.x;p.py=p.y;p.x+=cl(vx,-9,9);p.y+=cl(vy,-9,9)+g/14400}
    for(let k=0;k<5;k++){for(const l of this.L){const a=this.p[l.a],b=this.p[l.b],x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1,q=(d-l.l)/d*(l.soft?.16:.5);a.x+=x*q;a.y+=y*q;b.x-=x*q;b.y-=y*q}
      if(floor!=null)for(const p of this.p)if(p.y>floor){p.y=floor;p.px+=(p.x-p.px)*.35}}}
  draw(c){const p=this.p,s=this.s,m=this.mid(),a=Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x);c.save();if(this.flat!==1){c.translate(m.x,m.y+16*s*(1-this.flat));c.scale(1+(1-this.flat)*.6,this.flat);c.translate(-m.x,-m.y)}c.lineCap=c.lineJoin='round';
    for(const [k,w]of[['#8a4b14',9],['#f0bd6a',6]]){c.strokeStyle=k;c.lineWidth=w*s;for(const [i,j,h,o]of[[0,4,5,3],[1,6,7,2],[3,8,9,3],[2,10,11,2]]){const r=j<7?{x:(p[i].x+p[o].x)/2,y:(p[i].y+p[o].y)/2}:{x:p[i].x*.75+p[j<10?2:3].x*.25,y:p[i].y*.75+p[j<10?2:3].y*.25};c.beginPath();c.moveTo(r.x,r.y);c.lineTo(p[j].x,p[j].y);c.lineTo(p[h].x,p[h].y);c.stroke()}}
    c.translate(m.x,m.y);c.rotate(a);c.scale(s,s);cracker(c,18,this.face,this.toast);c.restore()}
}
function cracker(c,r,face,toast=0){c.fillStyle='#b8752a';c.beginPath();c.roundRect(-r,-r+2,2*r,2*r,5);c.fill();c.fillStyle='#ffdf9c';c.beginPath();c.roundRect(-r,-r,2*r,2*r-1,5);c.fill();if(toast){c.fillStyle=`rgba(120,48,8,${toast})`;c.fill()}
  c.fillStyle='#c98a3a';for(const x of[-.62,0,.62])for(const y of[-.68,.7])c.fillRect(x*r-1,y*r-1,2,2);
  c.fillStyle='#2b1608';c.strokeStyle='#2b1608';c.lineWidth=2;const e=face==='scared'?4:3;if(face==='dizzy'){for(const x of[-6,6]){c.beginPath();c.moveTo(x-3,-6);c.lineTo(x+3,0);c.moveTo(x+3,-6);c.lineTo(x-3,0);c.stroke()}}else for(const x of[-6,6]){c.beginPath();c.ellipse(x,-3,e*.8,e,0,0,TAU);c.fill();c.fillStyle='#fff';c.fillRect(x,-5,1.6,1.6);c.fillStyle='#2b1608'}
  c.beginPath();if(face==='happy'){c.arc(0,4,5.5,0,Math.PI);c.fill()}else if(face==='scared'){c.ellipse(0,8,3.5,4.5,0,0,TAU);c.fill()}else if(face==='dizzy'){c.moveTo(-5,8);c.lineTo(5,8);c.stroke()}else{c.arc(0,4,4.5,.2,Math.PI-.2);c.stroke()}}

/* Scenes. path(u, ok) is where he is during the action, u from 0 to 1. rest(ok) is where he ends up.
   back() draws behind him, front() in front. T is seconds since it started, w is how far the result has played. */
const sky=(g,a,b)=>{const q=g.createLinearGradient(0,0,0,170);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,280,196)};
const table=g=>{g.fillStyle='#7a3b12';g.fillRect(18,108,44,8);g.fillRect(24,116,6,42);g.fillRect(50,116,6,42)};
const jump=(x1,y1,h)=>u=>[mixn(40,x1,u),mixn(84,y1,u)-Math.sin(u*Math.PI)*h];
const bowl=(g,t,a,b,deep)=>{ell(g,142,158,62,deep,'#fff6e0');ell(g,142,154,54,13,a);ell(g,142,153+Math.sin(t*3)*1.5,48,9,b)};
const plate=(g,k)=>{ell(g,240,160,34,9,'#fff');ell(g,240,158,26,6,k)};
const SCENES=[
{n:'SOUP JUMP',goal:'Land on the plate to win',win:'MADE IT',lose:'SOUPED',crumbs:'#ff6a3d',start:[40,84],path:(u,ok)=>jump(ok?240:142,ok?136:150,66)(u),rest:ok=>ok?[240,136]:[142,152],
  back(g,t){sky(g,'#ffb45e','#ff6f61');for(let i=0;i<4;i++)ell(g,120+i*22+Math.sin(t*2+i)*6,96-((t*22+i*30)%70),7,15,'#ffffff30',.3);g.fillStyle='#e9d3ae';g.fillRect(0,150,280,46);table(g);bowl(g,t,'#c71f2d','#ff6a3d',22);plate(g,'#39a0ff')},front(g,t,o){if(o.done&&!o.ok)ell(g,142,166,54,11,'#c71f2d')}},
{n:'DUCK POND',goal:'Land on the picnic to win',win:'MADE IT',lose:'DUCKED',crumbs:'#6fd0ea',start:[40,84],path:(u,ok)=>jump(ok?240:142,ok?136:150,66)(u),rest:ok=>ok?[240,136]:[142,152],
  back(g,t,o){sky(g,'#8fe3ff','#4fb7e8');for(const [x,y]of[[50,26],[200,40]]){ell(g,x+Math.sin(t*.3)*8,y,26,9,'#fff');ell(g,x+10+Math.sin(t*.3)*8,y-6,14,10,'#fff')}g.fillStyle='#4aa84f';g.fillRect(0,150,280,46);table(g);bowl(g,t,'#1f7fae','#6fd0ea',16);
    for(const x of[112,168]){const y=147+Math.sin(t*4+x)*2,op=o.T>1.3?Math.abs(Math.sin(t*11))*5:0;ell(g,x,y+4,13,8,'#ffe14d');ell(g,x-6,y-6,7,7,'#ffe14d');poly(g,'#ff8a1f',x-12,y-7-op,x-24,y-6-op,x-12,y-3,x-24,y-2+op/2,x-11,y-1);g.fillStyle='#2b1608';g.fillRect(x-9,y-9,2.5,2.5)}plate(g,'#ff5f6e')},front(g,t,o){if(o.done&&!o.ok)ell(g,142,166,54,11,'#1f7fae')}},
{n:'THE BOULDER',goal:'Reach the door to win',win:'ESCAPED',lose:'FLATTENED',crumbs:'#f0bd6a',flat:.22,run:true,start:[96,140],path:(u,ok)=>ok?[mixn(96,252,ez(u)),140-Math.abs(Math.sin(u*22))*6]:[mixn(96,168,u),140-Math.abs(Math.sin(u*22))*6],rest:ok=>ok?[252,140]:[168,152],
  back(g,t,o){sky(g,'#6b4526','#3b2414');g.fillStyle='#53341c';for(let i=0;i<7;i++){const x=((i*48-t*(o.done?0:120))%336+336)%336-30;g.beginPath();g.ellipse(x,0,24,30+i%3*12,0,0,TAU);g.fill()}g.fillStyle='#8a5f35';g.fillRect(0,164,280,32);g.fillStyle='#6b4526';for(let i=0;i<8;i++)g.fillRect(((i*44-t*(o.done?0:120))%352+352)%352-30,172+i%2*9,22,4);
    ell(g,254,132,24,34,'#ffe9a8');g.fillStyle='#ffe9a8';g.fillRect(230,132,48,32);g.fillStyle='#ffffff66';g.fillRect(240,120,28,44)},
  front(g,t,o){const u=o.u,x=o.ok1?mixn(6,196,ez(u)):o.done?mixn(168,330,Math.min(1,o.w*1.6)):mixn(6,168,ez(u)),r=44;g.save();g.translate(x,122);g.rotate(x/r);ell(g,0,0,r,r,'#7d6c5a');ell(g,-4,-5,r-7,r-8,'#94826d');g.strokeStyle='#5f5142';g.lineWidth=4;g.beginPath();g.moveTo(-26,-12);g.lineTo(-8,-6);g.lineTo(2,-24);g.moveTo(-14,22);g.lineTo(4,10);g.lineTo(24,18);g.stroke();g.restore()}},
{n:'SKYDIVE',goal:'Hit the trampoline to win',win:'BOING',lose:'SPLAT',crumbs:'#ffdf9c',flat:.3,start:[140,40],path:(u,ok)=>[140+Math.sin(u*9)*46*(1-u)+(ok?0:78)*u,mixn(40,ok?134:160,u*u)],rest:(ok,w)=>ok?[140,130-Math.abs(Math.sin(w*3.4))*78]:[218,166],
  back(g,t,o){sky(g,'#5fc4ff','#c6efff');const k=o.done||o.T<1.3?0:1;o.fall=(o.fall||0)+(o.T<1.3?3:k?mixn(3,0,o.u):0);for(let i=0;i<6;i++){const y=((i*52-o.fall*1.6)%300+300)%300-40;ell(g,(i*97)%280,y,30,8,'#ffffffcc');ell(g,(i*97)%280+12,y-6,16,9,'#ffffffcc')}
    const up=o.T<1.3?60:mixn(60,0,o.u);g.save();g.translate(0,up);g.fillStyle='#4aa84f';g.fillRect(0,168,280,90);g.strokeStyle='#2b2a86';g.lineWidth=5;g.beginPath();for(const x of[96,184]){g.moveTo(x,152);g.lineTo(x,176)}g.stroke();const dip=o.done&&o.ok?Math.max(0,1-Math.abs(Math.sin(o.w*3.4))*3)*12:0;g.strokeStyle='#ff2f8e';g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(92,150);g.quadraticCurveTo(140,150+dip*2,188,150);g.stroke();if(o.done&&!o.ok)ell(g,218,176,38,9,'#2f7a35');g.restore()},front(){}},
{n:'SLAM DUNK',goal:'Go through the hoop to win',win:'NOTHING BUT NET',lose:'BRICK',crumbs:'#ff8a1f',spin:.05,start:[46,140],path:(u,ok)=>[mixn(46,ok?206:176,u),mixn(140,ok?82:74,u)-Math.sin(u*Math.PI)*76],rest:(ok,w)=>ok?[206,mixn(82,150,Math.min(1,w*1.5))]:[mixn(176,120,Math.min(1,w*1.3)),mixn(74,156,Math.min(1,w*w*2.2))],
  back(g,t){sky(g,'#3a1a6e','#7a2f9e');for(let i=0;i<26;i++)ell(g,(i*47)%280,34+(i%4)*15+Math.abs(Math.sin(t*5+i))*-5,8,9,['#ff5fa8','#ffd23f','#39a0ff','#2fd36b'][i%4]+'99');g.fillStyle='#d98a45';g.fillRect(0,160,280,36);g.strokeStyle='#fff6';g.lineWidth=3;g.beginPath();g.ellipse(60,178,46,10,0,0,TAU);g.stroke();
    g.fillStyle='#c9d2de';g.fillRect(250,60,7,104);g.fillStyle='#fff';g.fillRect(238,30,9,60);g.strokeStyle='#ff2f4d';g.lineWidth=4;g.strokeRect(238,30,9,60);g.strokeStyle='#ff5a1f';g.lineWidth=5;g.beginPath();g.ellipse(208,88,28,7,0,Math.PI,TAU);g.stroke()},
  front(g,t,o){const s=o.done&&o.ok?Math.sin(o.w*16)*5*Math.max(0,1-o.w):0;g.strokeStyle='#ff5a1f';g.lineWidth=5;g.beginPath();g.ellipse(208,88,28,7,0,0,Math.PI);g.stroke();g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();for(let i=0;i<=5;i++){g.moveTo(182+i*10.4,91);g.lineTo(192+i*6.4+s,126);if(i<5){g.moveTo(182+i*10.4,91);g.lineTo(198+i*6.4+s,126)}}g.stroke()}},
{n:'HOME RUN',goal:'Leave the ballpark to win',win:'HOME RUN',lose:'SHATTERED',crumbs:'#ffdf9c',shatter:true,start:[22,116],spin:.03,path:(u,ok)=>u<.62?[mixn(22,176,u/.62),116-Math.sin(u/.62*Math.PI)*10]:ok?[mixn(176,30,(u-.62)/.38),mixn(116,26,(u-.62)/.38)]:[176,116],rest:(ok,w)=>ok?[mixn(30,-60,Math.min(1,w)),mixn(26,-40,Math.min(1,w))]:[176,116],
  back(g,t,o){sky(g,'#14235e','#3f63c0');for(const x of[30,250]){g.fillStyle='#8b9aa3';g.fillRect(x-2,20,4,120);g.fillStyle='#fffbd0';g.fillRect(x-16,10,32,14)}for(let i=0;i<34;i++)ell(g,(i*41)%280,92+(i%3)*11-Math.abs(Math.sin(t*(o.done&&o.ok?9:3)+i))*5,6,7,['#ff5fa8','#ffd23f','#8fe3ff'][i%3]+'88');g.fillStyle='#2f8f45';g.fillRect(0,126,280,70);poly(g,'#c98a4a',120,196,280,196,280,150,190,146)},
  front(g,t,o){const hit=o.T>=1.3?cl((o.u-.45)/.25,0,1):0,a=mixn(-2.2,.9,ez(hit));g.save();g.translate(214,136);g.rotate(-a-1.2);g.strokeStyle='#8a4b14';g.lineCap='round';g.lineWidth=15;g.beginPath();g.moveTo(0,-26);g.lineTo(0,-58);g.stroke();g.strokeStyle='#e0a05a';g.lineWidth=11;g.stroke();g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(0,-26);g.stroke();g.restore();ell(g,220,142,15,19,'#d7263d');ell(g,220,116,11,11,'#8a4b14');g.fillStyle='#d7263d';g.beginPath();g.arc(220,113,12,Math.PI,TAU);g.fill();g.fillRect(204,111,16,4);g.fillStyle='#fff';g.fillRect(211,160,7,22);g.fillRect(223,160,7,22)}}
];
/* The pan: plays while you have heat. */
function pan(g,t,d,stage){const F=['','#ff8a1f','#ff6a1f','#ff3f2f','#fff'][stage];g.save();g.beginPath();g.rect(0,0,280,122);g.clip();const q=g.createLinearGradient(0,0,0,122);q.addColorStop(0,stage===4?'#ff2f4d':'#4a0f1e');q.addColorStop(1,stage===4?'#ffd23f':'#d7462a');g.fillStyle=q;g.fillRect(0,0,280,122);
  for(let i=0;i<15;i++){const h=(20+stage*13)*(1+.4*Math.sin(t*9+i*1.9)),x=i*20;poly(g,i%2?'#ffd23f':F,x-13,124,x+Math.sin(t*7+i)*6,124-h,x+13,124)}
  g.fillStyle='#17181f';g.fillRect(186,100,94,8);ell(g,140,104,66,13,'#17181f');ell(g,140,101,58,9,'#3a3d4a');d.draw(g);
  for(let i=0;i<stage*2;i++)ell(g,100+(i*37)%90,70-((t*46+i*23)%70),5,8,'#ffffff44',.3);g.restore()}

/* What you can launch. Everything here is drawn at a radius of 10. Limbs are added by the board. */
const face=(g,y=0,s=1)=>{g.fillStyle='#2b1608';ell(g,-3.4*s,y-1,1.7*s,1.9*s,'#2b1608');ell(g,3.4*s,y-1,1.7*s,1.9*s,'#2b1608');g.fillRect(-2.2*s,y+3*s,4.4*s,1.8*s)};
const disc=(g,k,e)=>{ell(g,0,0,10,10,e);ell(g,-.4,-.6,8.9,8.9,k)};
const BALLS={
  cracker:['Cracker Guy','The original. Fine with it.',0,'#f0bd6a',g=>{g.fillStyle='#a8641f';g.beginPath();g.roundRect(-9.6,-9.6,19.2,20,4);g.fill();g.fillStyle='#ffe2a3';g.beginPath();g.roundRect(-9,-9.6,18,18,4);g.fill();face(g,0,1.1)}],
  steel:['Steel Ball','No feelings at all.',0,'',g=>{disc(g,'#aab4c4','#5f6b80');ell(g,-3,-4,4,3,'#fff')}],
  toast:['Toast','A cousin. Doesn\'t like to talk about it.',1500,'#c98a4a',g=>{g.fillStyle='#8a4b14';g.beginPath();g.roundRect(-9,-6,18,16,3);g.fill();ell(g,-5,-5,5.5,4.6,'#8a4b14');ell(g,5,-5,5.5,4.6,'#8a4b14');g.fillStyle='#f0bd6a';g.beginPath();g.roundRect(-7,-5,14,13,2);g.fill();ell(g,-4,-4.5,4,3.4,'#f0bd6a');ell(g,4,-4.5,4,3.4,'#f0bd6a');face(g,1)}],
  meatball:['Meatball','Came out of the soup wrong.',3000,'#8a4a2a',g=>{disc(g,'#8f4b2c','#5a2a15');for(const [x,y]of[[-5,-5],[4,-6],[6,4],[-6,5],[0,7]])ell(g,x,y,1.8,1.4,'#5a2a15');face(g)}],
  duck:['Rubber Duck','Switched sides.',5000,'#ff8a1f',g=>{ell(g,1,3,9.5,7,'#ffd23f');ell(g,-3,-4,6,6,'#ffd23f');poly(g,'#ff8a1f',-8,-5,-14,-3,-8,-1);ell(g,-4,-5,1.6,1.8,'#2b1608');ell(g,4,3,4.5,3,'#f0b400')}],
  donut:['Donut','Technically a wheel.',8000,'#e0a05a',g=>{disc(g,'#ff8ac0','#c98a4a');for(const [x,y,k]of[[-6,-3,'#fff'],[-2,-7,'#39a0ff'],[5,-5,'#ffd23f'],[7,2,'#fff'],[2,7,'#2fd36b'],[-5,5,'#ffd23f']]){g.fillStyle=k;g.fillRect(x-1.4,y-.7,2.8,1.5)}ell(g,0,0,3.2,3.2,'#5b2487')}],
  eye:['Eyeball','Has seen the odds.',12000,'#ff8f8f',g=>{disc(g,'#fff','#d9b8b8');g.strokeStyle='#ff5f6e';g.lineWidth=.8;g.beginPath();g.moveTo(-9,-2);g.lineTo(-5,-1);g.moveTo(-8,4);g.lineTo(-4,3);g.moveTo(8,5);g.lineTo(5,3);g.stroke();ell(g,1,0,5,5,'#2f9fd8');ell(g,1,0,2.6,2.6,'#14052a');ell(g,-.4,-1.8,1.2,1.2,'#fff')}],
  eight:['Eight Ball','Ask it anything. It says no.',18000,'#4a4d5c',g=>{disc(g,'#1b1c24','#000');ell(g,0,0,5.4,5.4,'#fff');g.fillStyle='#14052a';g.font='700 9px Outfit,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('8',0,.6);ell(g,-4,-6,2,1.2,'#ffffff99')}],
  cat:['Loaf Cat','Chose to be here. Won\'t explain.',26000,'#ff9a3f',g=>{poly(g,'#e07a1f',-9,-3,-8,-12,-1,-8);poly(g,'#e07a1f',9,-3,8,-12,1,-8);disc(g,'#ffa64d','#e07a1f');g.fillStyle='#e07a1f';g.fillRect(-1,-9,2,4);g.fillRect(-5,-8,1.6,3);g.fillRect(3.4,-8,1.6,3);face(g,0);g.strokeStyle='#fff';g.lineWidth=.7;g.beginPath();g.moveTo(-5,3);g.lineTo(-10,2);g.moveTo(5,3);g.lineTo(10,2);g.stroke()}],
  disco:['Disco Ball','Brought its own lighting.',40000,'#c9d2de',(g,t=0)=>{disc(g,'#9fb0c6','#4b5a75');for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=-7+i*3.5,y=-7+j*3.5;if(x*x+y*y<74){g.fillStyle=`hsl(${(i*70+j*47+t*200)%360} 90% ${62+(i+j)%3*11}%)`;g.fillRect(x-1.4,y-1.4,2.8,2.8)}}}],
  planet:['Tiny Planet','Population: falling.',60000,'#7fd6a0',g=>{disc(g,'#2f8fd8','#174a86');ell(g,-4,-3,4.4,3.2,'#4fc06a',.4);ell(g,4,3,3.8,4.4,'#4fc06a',-.3);ell(g,2,-7,3,1.4,'#fff');face(g,1,.9)}],
  golden:['Gold Cracker Guy','He changed. He says he didn\'t.',100000,'#ffc21a',g=>{g.fillStyle='#a86b00';g.beginPath();g.roundRect(-9.6,-9.6,19.2,20,4);g.fill();g.fillStyle='#ffd23f';g.beginPath();g.roundRect(-9,-9.6,18,18,4);g.fill();poly(g,'#fff3b0',-9,-3,-2,-9.6,2,-9.6,-9,2);face(g,1,1.1);poly(g,'#ff2f4d',-6,-9,-7,-15,-3,-12,0,-16,3,-12,7,-15,6,-9)}]
};
