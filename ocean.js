'use strict';
(() => {
 const $=s=>document.querySelector(s), {sin,cos,PI,abs}=Math, TWO_PI=PI*2;
 const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.documentElement, surface=$('#surface'), title=$('h1'), boat=$('.ship');
 const front=$('#front').getContext('2d'), back=$('#back').getContext('2d'), sea=$('#sea').getContext('2d');
 const sections=Array.from(document.querySelectorAll('section[data-depth]'));
 const workIndex=sections.findIndex(el=>el.id==='work');
 const codingIndex=sections.findIndex(el=>el.id==='numbers');
 const gauge=[$('.gauge b'),$('.gauge strong'),$('.gauge span')];
 const ruler=$('.ruler i');
 let priorZone=-1,priorDepth=-1;
 let w,h,vh,water,amp,font,sectionsY,maxScroll,ratio,scroll=0,depth=0,force=true;
 let pointer={x:-1e4,y:-1e4};
 const ship={x:0,v:0,width:0,height:0,grab:false,offset:0};
 const letters=Array.from(title.textContent).map(c=>{
   const el=document.createElement('span');
   if(c===' ')el.className='space';
   el.textContent=c;
   return {el,x:0,y:0,vy:0};
 });
 title.replaceChildren(...letters.map(o=>o.el));
 function setup(ctx,width,height){
   const d=ctx===sea ? Math.min(1.35,window.devicePixelRatio||1) : Math.min(1.5,window.devicePixelRatio||1);
   ctx.canvas.width=Math.round(width*d);ctx.canvas.height=Math.round(height*d);
   ctx.setTransform(d,0,0,d,0,0);
 }
 function measure(){
   const lastW=w;
   w=surface.clientWidth;h=surface.clientHeight;vh=innerHeight;
   ratio=w/h;
   water=parseFloat(getComputedStyle(surface).getPropertyValue('--line'))/100*h;
   amp=Math.min(w*.012,h*.017);
   setup(back,w,h*.35);setup(front,w,h*.35);setup(sea,w,vh);
   back.translate(0,-h*.65);front.translate(0,-h*.65);
   title.style.fontSize='90px';
   const total=letters.reduce((sum,l)=>sum+l.el.getBoundingClientRect().width,0);
   font=Math.min(90*w*.948/total,h*.323);
   title.style.fontSize=font+'px';
   letters.forEach(l=>{l.x=l.el.offsetLeft+l.el.offsetWidth*.5});
   ship.width=boat.offsetWidth;ship.height=boat.offsetHeight;
   ship.x=lastW?ship.x*w/lastW:letters[6].x;
   maxScroll=Math.max(1,document.documentElement.scrollHeight-vh);
   sectionsY=sections.map(s=>Math.min(s.offsetTop,maxScroll));
   mapReef();update();force=true;
 }
 function update(){
   scroll=clamp(scrollY,0,maxScroll);
   const progress=scroll/maxScroll;
   root.classList.toggle('deep',scroll>water-85);
   let i=0;
   while(i<sections.length-1 && scroll>=sectionsY[i+1]-1)i++;
   const j=Math.min(sections.length-1,i+1);
   const t=clamp((scroll-sectionsY[i])/Math.max(1,sectionsY[j]-sectionsY[i]));
   depth=Math.round(+sections[i].dataset.depth*(1-t)+(+sections[j].dataset.depth)*t);
   if(depth!==priorDepth||i!==priorZone){
     gauge[0].textContent=depth.toLocaleString('en-US');
     gauge[1].textContent=sections[i].dataset.zone;
     gauge[2].textContent=(1+depth/10).toLocaleString('en-US',{maximumFractionDigits:1})+' atm';
     priorDepth=depth;priorZone=i;
   }
   ruler.style.top=progress*100+'%';
   force=true;
 }
 const wave=(x,t)=>amp*(.58*sin(x*.0067+1.14*t)+.45*sin(x*.0123-1.33*t)+.22*cos(x*.021+.63*t)+.11*sin(x*.047+.8*t));
 const waterY=(x,t,far)=>far?water-amp*1.55+wave(x*.82+512,t*.84)*.85:water+wave(x,t);
 function crest(ctx,t,far){
   ctx.clearRect(0,water-amp*4-8,w,h-water+amp*4+10);
   const y=x=>waterY(x,t,far);
   ctx.beginPath();ctx.moveTo(-1,y(-1));
   for(let x=0;x<w+8;x+=6)ctx.lineTo(x,y(x));
   ctx.strokeStyle=far?'#fffdeacd':'#ffffffee';ctx.lineWidth=far?2:2.7;ctx.stroke();
   ctx.lineTo(w+8,h);ctx.lineTo(-1,h);ctx.closePath();
   const g=ctx.createLinearGradient(0,water-amp*2,0,h);
   if(far){g.addColorStop(0,'#38bcd5');g.addColorStop(.45,'#0d89b8');g.addColorStop(1,'#0980b300')}
   else {g.addColorStop(0,'#45c9d28c');g.addColorStop(.36,'#119bcaad');g.addColorStop(1,'#0a77b100')}
   ctx.fillStyle=g;ctx.fill();
   ctx.save();ctx.clip();
   for(let k=0;k<72;k++){
     const p=((k*.5839)%1), x=(k*119.45+t*7+cos(t+k)*12)%(w+50)-25;
     ctx.fillStyle='rgba(235,255,255,'+(.16+.10*sin(k+t))*(1-p)+')';
     ctx.fillRect(x,y(x)+p*p*80+4,4+14*(1+cos(t+k)),1);
   }
   ctx.restore();
 }
 function surfaceFrame(t,dt){
   crest(back,t,true);
   crest(front,t,false);
   shallows(t,dt);
   for(const l of letters){
     const dy=water+wave(l.x,t)-font*.23;
     const dist=Math.hypot(l.x-pointer.x,dy-pointer.y);
     const lift=motion.matches?0:Math.max(0,1-dist/(font*.82))*Math.min(font*.21,44);
     l.vy+=(lift-l.y)*115*dt;l.vy*=Math.exp(-12*dt);l.y+=l.vy*dt;
     const turn=(wave(l.x+24,t)-wave(l.x-24,t))*.18;
     l.el.style.transform='translateY('+(wave(l.x,t)-l.y).toFixed(1)+'px) rotate('+turn.toFixed(2)+'deg)';
   }
   if(!ship.grab){
     ship.x+=ship.v*dt;
     ship.v*=Math.exp(-1.06*dt);
     if(ship.x<ship.width*.55||ship.x>w-ship.width*.55)ship.v*=-.58;
   }
   ship.x=clamp(ship.x,ship.width*.55,w-ship.width*.55);
   const tilt=clamp((wave(ship.x+20,t)-wave(ship.x-20,t))*.64+ship.v*.019,-15,15);
   boat.style.transform='translate3d('+(ship.x-ship.width*.5)+'px,'+(water+wave(ship.x,t)-ship.height*.87)+'px,0) rotate('+tilt+'deg)';
 }
 surface.addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY+scroll};force=true});
 surface.addEventListener('pointerleave',()=>{pointer.x=-1e4});
 boat.addEventListener('pointerdown',e=>{
   ship.offset=e.clientX-ship.x;ship.grab=true;ship.v=0;ship.down=e.clientX;
   boat.setPointerCapture(e.pointerId)
 });
 boat.addEventListener('pointermove',e=>{
   if(!ship.grab)return;
   const next=e.clientX-ship.offset;
   ship.v=clamp((next-ship.x)*30,-620,620);ship.x=next;force=true;
 });
 function push(){const dir=ship.x>w*.5?-1:1;if(motion.matches)ship.x+=dir*w*.22;else ship.v=dir*Math.min(w*.46,490);force=true}
 boat.addEventListener('pointerup',e=>{ship.grab=false;if(abs(ship.down-e.clientX)<7)push()});
 boat.addEventListener('pointercancel',()=>{ship.grab=false});
 boat.addEventListener('click',e=>{if(!e.detail)push()});

 // Underwater layers. Light follows depth, particles move at different distances.
 const stops=[[0,[33,170,199],[13,116,171]],[60,[12,126,175],[8,74,141]],[200,[5,92,153],[8,48,119]],[500,[24,60,140],[10,18,75]],[2000,[14,29,84],[4,12,39]],[7000,[4,9,30],[5,10,27]],[10935,[2,6,19],[16,28,82]]];
 const particles=Array.from({length:188},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28]);
 const mix=(x,y,a)=>x.map((v,i)=>Math.round(v+(y[i]-v)*a)).join(',');
 function bubble(c,x,y,r,alpha){
   c.save();c.translate(x,y);
   c.strokeStyle='rgba(197,252,255,'+alpha+')';c.lineWidth=1.1;
   c.beginPath();c.arc(0,0,r,0,TWO_PI);c.stroke();
   c.beginPath();c.lineWidth=r*.14;c.arc(0,0,r*.74,3.6,4.4);c.stroke();
   c.restore();
 }
 // A small atlas of original fish. Each phase changes the caudal fork, the
 // taper of the back and the angle of the near fin. Only the visible fish
 // are composited during a frame, including on high-density phone screens.
 const frames=new Map(), phaseCount=16;
 const palettes=[
   ['#002753','#006fb5','#54d5ec','#f7fffa','#83cdec','#ffd35d','#f6a131'],
   ['#082552','#155fc8','#226fe9','#72dafa','#06599b','#fff263','#ffb422'],
   ['#ab3426','#ff722b','#ffa12d','#ffca83','#ef6319','#ff9940','#f45124'],
   ['#053859','#007d9b','#17beba','#ceffed','#60accb','#8cf9f2','#169abf']
 ];
 function fishFrame(kind,phase){
   const index=kind*phaseCount+phase;
   if(frames.has(index))return frames.get(index);
   const bmp=document.createElement('canvas');
   bmp.width=336;bmp.height=176;
   const c=bmp.getContext('2d'), colors=palettes[kind];
   c.scale(2,2);c.translate(86,44);
   const beat=sin(phase*TWO_PI/phaseCount), flex=cos(phase*TWO_PI/phaseCount);
   const deep=kind===1?1.42:kind===2?1.19:1;
   function shape(d,fill,edge,width=1){
     const p=new Path2D(d);
     if(fill){c.fillStyle=fill;c.fill(p)}
     if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
     return p;
   }
   function oval(x,y,rx,ry,fill){
     c.beginPath();c.ellipse(x,y,rx,ry,0,0,TWO_PI);c.fillStyle=fill;c.fill()
   }
   const shell=c.createLinearGradient(0,-20,0,20);
   [0,.24,.48,.69,1].forEach((v,i)=>shell.addColorStop(v,colors[i]));
   const fin=c.createLinearGradient(0,-21,6,25);
   fin.addColorStop(0,colors[5]);fin.addColorStop(1,colors[6]);
   c.save();c.translate(-40,beat*1.9);c.scale(.83+.17*flex,1);c.rotate(.12*beat);
   if(kind===2){
     shape('M3 -3 Q-19 -23 -31 -16 Q-40 0 -31 16 Q-20 21 3 3Z',fin,'#421e2b',3.5);
     shape('M-30 -15 Q-37 0 -30 15',null,'#fff3d8',2);
   }else{
     shape('M4 -3 C-8 -4 -22 -20 -37 -23 Q-30 -11 -19 0 Q-29 10 -37 23 C-21 19 -9 5 4 3Z',fin,'#063b673b');
     shape('M-30 -19L-7 -3 M-30 19L-7 3 M-25 -11L-8 -2',null,'#fff7c19c',1.2)
   }
   c.restore();
   c.scale(1,deep);
   const bend=(beat*1.9/deep).toFixed(2);
   shape('M-33 -6 Q-20 -14 -20 -21 L-12 -19 Q-4 -27 11 -25 L28 -15Z',kind===2?fin:colors[1],kind===2?'#361a2b':'#82f7ff9d',1.6);
   shape('M-30 6 L-20 16 L-9 14 L-4 23 L13 17 L26 10Z',kind===2?fin:colors[1]);
   const outline='M-46 '+(+bend-3)+' C-26 -5 -7 -23 21 -20 C44 -19 60 -9 70 0 Q67 1 69 3 C55 13 42 20 19 20 C-9 21 -25 4 -46 '+(+bend+3)+'Z';
   c.save();c.clip(shape(outline,shell));
   if(kind===2){
     ['M-38 -16 Q-29 -3 -36 17','M0 -26 Q-11 -7 1 2 Q6 11 2 22','M44 -24 Q29 -8 38 21'].forEach((path,i)=>{
       shape(path,null,'#372131',i===0?9:17);shape(path,null,'#fff7e9',i===0?6:12)
     });
   }else if(kind===1){
     shape('M-46 -2 Q-7 -23 31 -14 Q49 -8 51 -5 C21 -16 19 6 -4 8 L-29 6Z','#092859');
     oval(13,-4,9,5,'#247ce1');
     shape('M-48 -6 L-17 1 L-48 7Z',fin);
   }else{
     shape('M-42 0 Q5 -13 43 -4 Q18 -5 -38 4Z',kind===3?'#74fae4':'#fdda56');
     shape('M-40 3 C8 1 22 -7 61 1 Q30 -4 -40 5Z','#f7ffffbd');
     for(let i=0;i<8;i++)shape('M'+(i*7-19)+' -22 l-5 16',null,'#02295547',3.7);
   }
   shape('M-28 -11 Q21 -28 57 -10 Q25 -18 -9 -10Z','#d6faff88');
   shape('M-30 7 Q24 22 62 7 Q26 25 -30 7Z','#ffffff63');
   shape('M40 -10 Q33 1 42 11',null,'#03254894',1.4);
   shape('M41 -10 Q36 0 44 10',null,'#fff9dcac',1.1);
   shape('M57 5 Q64 6 69 2',null,'#002753b3',1.1);
   c.restore();
   c.save();c.translate(31,3);c.rotate(.18*flex);
   shape('M0 0 Q-9 -3 -25 7 Q-10 14 0 3Z',kind===0?'#1c6fa7bd':fin,kind===2?'#392334':'#063b6744',1);
   c.restore();
   c.scale(1,1/deep);
   oval(53,-4,5.3,5.3,'#061732');oval(53,-4,4.2,4.2,'#ffefad');oval(53.6,-4,3.1,3.1,'#001737');oval(54.6,-5.5,1,1,'#fff');
   frames.set(index,bmp);return bmp;
 }

 const hand={x:-1e4,y:-1e4,until:0}, dart={x:0,y:0,at:-10};
 const wake=e=>{
   if(motion.matches)return;
   hand.x=e.clientX;hand.y=e.clientY;hand.until=performance.now()+1200;
 };
 window.addEventListener('pointermove',wake,{passive:true});
 window.addEventListener('pointerdown',e=>{
   wake(e);dart.x=e.clientX;dart.y=e.clientY;dart.at=time;
 },{passive:true});
 const fishStates=new Map();
 function swimmer(ctx,key,kind,x,y,length,dir,tilt,alpha,t,dt,atSurface=false){
   if(x < -length||x>w+length||alpha<.018)return;
   let state=fishStates.get(key);
   if(!state){state={dx:0,dy:0};fishStates.set(key,state)}
   let dx=0,dy=0;
   const py=atSurface?y-scroll:y;
   if(!motion.matches){
     const hx=x-hand.x,hy=py-hand.y;
     const repel=clamp(1-Math.hypot(hx,hy)/(length+80))*clamp((hand.until-performance.now())/550);
     const age=t-dart.at,dist=Math.hypot(x-dart.x,py-dart.y);
     const surge=age<1.35?clamp(1-dist/260)*Math.sin(Math.PI*age/1.35):0;
     dy=(hy<0?-1:1)*repel*45+(py<dart.y?-1:1)*surge*72;
     dx=(hx<0?-1:1)*repel*22+(x<dart.x?-1:1)*surge*56;
   }
   const smoothing=1-Math.exp(-dt*6);
   state.dx+=(dx-state.dx)*smoothing;
   state.dy+=(dy-state.dy)*smoothing;
   if(atSurface)state.dy=clamp(state.dy,-h*.035,h*.035);
   const phase=Math.floor((t*(1.12+((key*17)%9)/17)+key*.618)%1*phaseCount);
   ctx.save();
   ctx.translate(x+state.dx,y+state.dy);
   ctx.scale(dir,1);ctx.rotate(tilt+clamp((dy-state.dy)*.009,-.36,.36));
   ctx.globalAlpha=clamp(alpha);
   ctx.drawImage(fishFrame(kind,phase),-length*.52,-length*.265,length,length*.53);
   ctx.restore();
 }
 // Two staggered groups cruise in the shallows, visible before the first scroll.
 function shallows(t,dt){
   const small=w<760, s=clamp(Math.min(w/1380,h/860),.56,1.3);
   const formation=[[0,3,82,0],[-79,-27,59,0],[-91,27,69,1],[-154,1,67,0],[-200,-35,56,0],[-228,28,52,0],[-279,-3,45,1]];
   const stride=small?w*.92:w*.66;
   const travel=(t*(small?24:37)+(small ? .69 : .36)*w)%stride;
   for(let g=-1;g<=2;g++){
     const x0=travel+stride*g;
     for(const [j,[off,band,l,kind]] of formation.entries()){
       if(small&&j>4)break;
       const x=x0+off*s+6*sin(j*3+t);
       const y=h*.924+s*(band+sin(x*.012+t*.87)*10+4*sin(j+t*2.5));
       const crowd=small?(x<w*.34||x>w*.7):abs(x-w*.5)<76||x>w-155;
       const a=crowd ? .29 : .95;
       swimmer(front,100+7*(g+1)+j,kind,x,y,l*s,1,.105*cos(x*.012+t*.87),a,t,dt,true);
     }
   }
 }
 // Read actual content positions after layout changes. Leave a clear lane for
 // the reader. Fish return to full colour in the open water between sections.
 let exclusions=[];
 function mapReef(){
   const s='section:not(#surface) h2, .bio, .history, .subjects, .principles, .life-cols, .stats, .skills-info, .tag, .inner>p, .inner>.actions, #contact .inner, #numbers .trace, .current';
   exclusions=Array.from(document.querySelectorAll(s),el=>{
     const r=el.getBoundingClientRect();
     return [r.left,r.right,r.top+scrollY,r.bottom+scrollY];
   });
 }
 function shoal(t,dt){
   const small=w<760,s=clamp(Math.min(w/1370,vh/800),.65,1.3);
   const fade=clamp((depth-3)/23)*clamp((1920-depth)/680);
   if(!fade)return;
   const open=exclusions.filter(r=>r[2]<scroll+vh+120&&r[3]>scroll-120);
   const work={top:sectionsY[workIndex]-scroll,bottom:sectionsY[workIndex+1]-scroll};
   function clear(x,y,l){
     const Y=y+scroll;
     let distance=150;
     for(const [a,b,c,d] of open)distance=Math.min(distance,Math.max(a-x,x-b,c-Y,Y-d));
     if(y>work.top+90&&y<work.bottom-65)distance=0;
     return .13+.87*clamp((distance-l*.25)/38);
   }
   // A distant bank of blue-green silver fish.
   const space=w+420*s;
   for(let n=0;n<(small?16:38);n++){
     const x=((t*31+scroll*.18+space*.72+sin(n*31.7)*(170+6*n)*s)%space)-210*s;
     const y=vh*(.28+.18*sin(x*.005-t*.38+scroll*.002))+(n%7-3)*22*s+7*cos(n+t*1.8);
     swimmer(sea,n,n%3?0:3,x,y,(31+n%5*6)*s,1,.24*cos(x*.005-t*.38+scroll*.002),fade*(.16+.08*(n%4)),t,dt)
   }
   const formation=[[0,0,115],[-102,-50,91],[-122,51,100],[-180,-5,78],[-214,-90,70],[-232,82,86],[-300,30,84],[-342,-35,65],[-403,7,68],[-428,69,60]];
   for(let row=0;row<3;row++){
     const dir=row===1?-1:1;
     const cycle=w+(small?315:535)*s;
     const z=((t*[58,43,65][row]+cycle*[.28,.43,.77][row]+scroll*(row===1?.19:.12))%cycle);
     const head=dir===1?z-65*s:w+65*s-z;
     const base=[.22,.55,.83][row]*vh;
     const size=(row===1?1.03:.85)*s;
     const count=small?[4,5,4][row]:[8,10,7][row];
     for(let n=0;n<count;n++){
       const [offset,level,l]=formation[n];
       const x=head+dir*(offset*size+9*sin(t*.67+n*3.3));
       const a=x*.0048+t*.44+row*2.2+scroll*.0019;
       const y=base+size*(level+12*sin(t*.96+n*1.1))+vh*.083*sin(a);
       const kind=row===0?(n%4===0?1:0):row===1?(n%4===2?3:0):(n%3===0?2:1);
       const alpha=fade*clear(x,y,l*size);
       swimmer(sea,40+row*12+n,kind,x,y,l*size,dir,dir*.24*cos(a)+.05*sin(t*1.8+n),alpha,t,dt);
     }
   }
 }
 function jelly(x,y,r,t,alpha,hue){
   const c=sea;
   c.save();c.translate(x,y);c.scale(r/120,r/120);c.rotate(.14*sin(t*.65)-.22);
   c.globalAlpha=alpha;
   const mist=c.createRadialGradient(0,-24,4,0,-24,223);
   mist.addColorStop(0,'rgba('+hue+',.28)');mist.addColorStop(1,'rgba('+hue+',0)');
   c.fillStyle=mist;c.fillRect(-240,-260,480,480);
   const a=109+7*sin(t*1.9);
   for(let n=0;n<28;n++){
     const u=n/27-.5,length=140+145*(.5+.5*sin(n*28.3));
     c.beginPath();c.moveTo(a*u*1.55,-28);
     for(let k=1;k<65;k++){
       const f=k/64;
       c.lineTo(u*a*(1.55-f)+f*(27*sin(8*f-t+u*4)+10*cos(t+f*20+n)+20*f),-28+length*f);
     }
     c.lineWidth=n%4===0?3:.9;
     const g=c.createLinearGradient(0,-30,0,length);
     g.addColorStop(0,'rgba('+hue+',.7)');g.addColorStop(1,'rgba('+hue+',0)');
     c.strokeStyle=g;c.stroke();
   }
   c.beginPath();c.moveTo(-a,0);c.bezierCurveTo(-a,-155,a,-155,a,0);
   for(let i=0;i<12;i++)c.quadraticCurveTo(a-(i+.5)*a/6,19+sin(t+i)*4,a-(i+1)*a/6,0);
   const cap=c.createRadialGradient(0,-8,3,0,-8,117);
   cap.addColorStop(0,'rgba('+hue+',.08)');cap.addColorStop(.7,'rgba('+hue+',.32)');cap.addColorStop(1,'rgba('+hue+',.92)');
   c.fillStyle=cap;c.fill();c.strokeStyle='#ebffffbd';c.lineWidth=2;c.stroke();
   for(let n=-6;n<=6;n++){
     c.beginPath();c.moveTo(0,-115);
     c.quadraticCurveTo(n*18,-94,n*a/6,1);c.strokeStyle='rgba('+hue+',.34)';c.lineWidth=1.1;c.stroke();
   }
   c.restore();
 }
 function underwater(t,dt){
   let k=1;
   while(k<stops.length-1&&depth>stops[k][0])k++;
   const a=stops[k-1],b=stops[k],f=(depth-a[0])/(b[0]-a[0]);
   const g=sea.createLinearGradient(0,0,0,vh);
   g.addColorStop(0,'rgb('+mix(a[1],b[1],f)+')');g.addColorStop(1,'rgb('+mix(a[2],b[2],f)+')');
   sea.fillStyle=g;sea.fillRect(0,0,w,vh);
   const bright=clamp(1-depth/870);
   if(bright>0){
     for(let n=0;n<19;n++){
       const x=w*(.16+sin(15.134*n)*.91+.05*cos(.21*t+n));
       const left=x*.62+.34*w;
       const width=w*(.03+.025*sin(n*13.19+t*.36));
       const gradient=sea.createLinearGradient(0,0,0,vh);
       gradient.addColorStop(0,'rgba(169,255,253,'+bright*(.021+.019*sin(n*2+t*.47))+')');
       gradient.addColorStop(1,'rgba(198,247,255,0)');
       sea.fillStyle=gradient;
       sea.beginPath();sea.moveTo(left,0);sea.lineTo(left+width,0);
       sea.lineTo(x+width*2.4,vh);sea.lineTo(x,vh);sea.fill();
     }
   }
   if(depth>3&&depth<1920)shoal(t,dt);
   const glow=clamp((depth-850)/980)*clamp((2800-depth)/550);
   if(glow>0){
     // Let the jellyfish brighten between sections, then recede behind the search.
     const offset=(scroll-sectionsY[codingIndex])/vh;
     const lift=clamp(1-Math.abs(offset-.08)*1.45);
     const d=w<=850 ? .21 : .76-.57*lift;
     jelly(w*.86+sin(t*.39)*21,vh*(.29+.06*sin(t*.68)),Math.min(w*.117,155),t,glow*d,'123,238,251');
     jelly(w*.69,vh*.73+21*sin(t*.72),Math.min(w*.049,65),t+4,glow*d*.67,'252,159,220');
   }
   if(depth>6000){
     const final=clamp((depth-6000)/4935);
     for(let j=0;j<3;j++){
       sea.fillStyle=['#101b45','#0a1030','#040a1f'][j];
       sea.beginPath();sea.moveTo(0,vh);
       for(let x=0;x<=w+8;x+=8){
         sea.lineTo(x,vh-final*vh*(.175-j*.048+.03*sin(x*.012+j)+.019*sin(x*.005+j*5)+.006*sin(x*.07)));
       }
       sea.lineTo(w,vh);sea.fill();
     }
   }
   for(let i=0;i<particles.length;i++){
     const [x,y,z,o]=particles[i],px=x*w+9*sin(t*.43+o);
     const py=((y*(vh+65)-t*(4+z*10)-scroll*(.03+z*.23))%(vh+65)+vh+65)%(vh+65)-32;
     if(i<17)bubble(sea,px,py,2+z*10,.12+.18*z);
     else{sea.fillStyle='rgba(200,252,255,'+(.16+.12*sin(t+o)+.22*z)+')';sea.beginPath();sea.arc(px,py,.4+z*1.35,0,TWO_PI);sea.fill()}
   }
 }
 let last=0,time=0;
 function frame(now){
   requestAnimationFrame(frame);
   if(document.hidden||(!force&&(motion.matches||now-last<31||root.classList.contains('menu-open')||document.querySelector('dialog[open]'))))return;
   const dt=clamp((now-last)/1000,.001,.09);last=now;
   if(!motion.matches)time+=dt;
   if(scroll>0||force) underwater(time,dt);
   if(scroll<h)surfaceFrame(time,dt);
   force=false;
 }
 window.addEventListener('resize',measure);
 window.addEventListener('scroll',update,{passive:true});
 window.addEventListener('load',measure);
 motion.addEventListener('change',measure);
 let prevHeight=0;
 new ResizeObserver(entries=>{const height=entries[0].contentRect.height;if(height!==prevHeight){prevHeight=height;measure()}}).observe(document.querySelector('main'));
 document.fonts.ready.then(measure);
 measure();frame(0);
})();
