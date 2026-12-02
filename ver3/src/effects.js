export function createEffects(settings,isPaused){
 const canvas=document.getElementById('fx'),ctx=canvas.getContext('2d');
 const buf=document.createElement('canvas'),bctx=buf.getContext('2d');
 const PX=3;
 let particles=[],spells=[],rings=[],beams=[],flashes=[],last=0,audio,floatOffset=0;
 const reduced=()=>settings().reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;

 function tone(f=440,type='square',dur=.2,vol=.042,delay=0){
  if(!settings().sound)return;
  try{
   audio??=new AudioContext();audio.resume();
   const t0=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
   o.type=type;o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(Math.max(55,f*.68),t0+dur);
   g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.001,t0+dur+.02);
   o.connect(g).connect(audio.destination);o.start(t0);o.stop(t0+dur+.03);
  }catch{}
 }
 function chord(notes,type='square',step=.05){notes.forEach((n,i)=>tone(n,type,.18,.038,i*step));}

 function screenShake(heavy=false){
  if(reduced())return;
  const arena=document.querySelector('.battle');if(!arena)return;
  const cls=heavy?'shake-heavy':'shake';
  arena.classList.remove('shake','shake-heavy');void arena.offsetWidth;arena.classList.add(cls);
  setTimeout(()=>arena.classList.remove(cls),heavy?360:220);
 }

 function screenFlash(color='#67ebd5',alpha=.22){
  if(reduced())return;
  flashes.push({color,life:.24,maxLife:.24,alpha});
 }

 function burst(x,y,color,count=22,style='mix'){
  if(reduced())return;
  rings.push({x,y,r:6,maxR:44+Math.min(count,48),color,life:.36,maxLife:.36});
  const kinds=['square','cross','streak','ember'];
  for(let i=0;i<count&&particles.length<260;i++){
   const angle=Math.random()*Math.PI*2,speed=45+Math.random()*195,life=.42+Math.random()*.48;
   const kind=style==='mix'?kinds[i%4]:style;
   particles.push({
    x,y,
    vx:Math.cos(angle)*speed,
    vy:Math.sin(angle)*speed-(kind==='ember'?55:0),
    size:1+Math.floor(Math.random()*2.6),
    life,maxLife:life,color,
    alt:i%5===0?'#ffffff':color,
    kind
   });
  }
 }

 function boardBlast(rects,color='#67ebd5',mode='row'){
  if(reduced()||!rects?.length)return;
  const xs=rects.map(r=>r.x+r.width/2),ys=rects.map(r=>r.y+r.height/2);
  const minX=Math.min(...rects.map(r=>r.x)),maxX=Math.max(...rects.map(r=>r.x+r.width));
  const minY=Math.min(...rects.map(r=>r.y)),maxY=Math.max(...rects.map(r=>r.y+r.height));
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  if(mode==='row'||mode==='double'||mode===1){
   const rowYs=[...new Set(ys.map(v=>Math.round(v/12)*12))];
   for(const ry of rowYs)beams.push({x1:minX-18,y1:ry,x2:maxX+18,y2:ry,w:14,color,life:.34,maxLife:.34});
  }else if(mode==='column'||mode===2){
   const colXs=[...new Set(xs.map(v=>Math.round(v/12)*12))];
   for(const cx0 of colXs)beams.push({x1:cx0,y1:minY-18,x2:cx0,y2:maxY+18,w:14,color,life:.34,maxLife:.34});
  }else if(mode==='area'||mode===3){
   rings.push({x:cx,y:cy,r:8,maxR:Math.max(maxX-minX,maxY-minY)*.75,color:'#ffe680',life:.42,maxLife:.42});
   beams.push({x1:minX-10,y1:cy,x2:maxX+10,y2:cy,w:12,color,life:.3,maxLife:.3});
   beams.push({x1:cx,y1:minY-10,x2:cx,y2:maxY+10,w:12,color:'#ffe680',life:.3,maxLife:.3});
  }else{
   const playerBox=document.getElementById('player')?.getBoundingClientRect();
   const tx=playerBox?playerBox.left+playerBox.width/2:cx,ty=playerBox?playerBox.top+Math.min(90,playerBox.height*.45):cy;
   rects.slice(0,12).forEach(r=>beams.push({x1:r.x+r.width/2,y1:r.y+r.height/2,x2:tx,y2:ty,w:6,color,life:.32,maxLife:.32}));
  }
  rects.forEach((r,idx)=>{if(idx%2===0)burst(r.x+r.width/2,r.y+r.height/2,color,6,'cross');});
 }

 function float(side,value,color){
  if(!value)return;
  const box=document.getElementById(side?'enemy':'player')?.getBoundingClientRect();if(!box)return;
  const slot=(floatOffset++%4),mob=innerWidth<=760,el=document.createElement('span');
  const rawX=box.left+box.width*(mob?.18:.34)+(slot%2)*(mob?20:32);
  const clampedX=Math.max(8,Math.min(innerWidth-(mob?118:170),rawX));
  const topY=box.top+(mob?22:40)+slot*(mob?15:22);
  el.className='damage-number';
  el.style.cssText=`left:${clampedX}px;top:${topY}px;color:${color}`;
  el.textContent=value;document.body.append(el);setTimeout(()=>el.remove(),1200);
 }

 function pulseUnit(id,cls){
  if(reduced())return;
  const el=document.getElementById(id);if(!el)return;
  el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
  setTimeout(()=>el.classList.remove(cls),380);
 }

 function banner(text,color='#67ebd5',tier=''){
  const el=document.createElement('div');el.className='cast-banner'+(tier?' '+tier:'');
  el.style.setProperty('--cast-color',color);
  el.textContent=text;document.body.append(el);setTimeout(()=>el.remove(),1400);
 }

 function spell(e){
  if(reduced())return;
  const selfCast=(e.hero==='nham'&&e.slot!==1)||(e.hero==='yen'&&e.slot!==2);
  const source=document.getElementById(e.hero==='enemy'?'enemy':'player')?.getBoundingClientRect();
  const target=document.getElementById(selfCast?'player':e.hero==='enemy'?'player':'enemy')?.getBoundingClientRect();
  if(!source||!target)return;
  const dur=e.slot===2?.95:.72;
  spells.push({
   hero:e.hero,slot:e.slot??1,trait:e.trait||'',
   x:source.left+source.width/2,y:source.top+Math.min(120,source.height*.45),
   tx:target.left+target.width/2,ty:target.top+Math.min(120,target.height*.45),
   color:e.color||'#ffb36c',life:dur,maxLife:dur
  });
 }

 function play(events){
  floatOffset=0;
  for(const e of events){
   if(e.type==='hit'){
    float(e.side,e.value?(e.pierce?'⚡-':'-')+e.value:'BỊ CHẶN',e.pierce?'#f0abfc':'#ffb36c');
    if(e.absorbed)float(e.side,'◇ -'+e.absorbed,'#c5abff');
    pulseUnit(e.side?'enemy':'player','hit-react');pulseUnit(e.side?'player':'enemy','lunge');
    if(e.value>=45)screenShake(e.value>=80);
    const hitBox=document.getElementById(e.side?'enemy':'player')?.getBoundingClientRect();
    if(hitBox&&e.value>0)burst(hitBox.left+hitBox.width/2,hitBox.top+Math.min(110,hitBox.height*.45),e.pierce?'#e879f9':'#ffb36c',Math.min(28,8+Math.floor(e.value/4)));
   }
   if(e.type==='hp'){
    float(e.side,'+'+e.value+' HP','#80f0ba');
    const hBox=document.getElementById(e.side?'enemy':'player')?.getBoundingClientRect();
    if(hBox)burst(hBox.left+hBox.width/2,hBox.top+90,'#80f0ba',12,'ember');
   }
   if(e.type==='shield')float(e.side,'+◇'+e.value,'#c4b5fd');
   if(e.type==='special'){
    const label=e.kind===3?'✦ SIÊU TÂN TINH!':'⚡ XUNG TUYẾN!';
    float(e.side?0:1,label,'#fde047');screenShake(e.kind===3);
    chord(e.kind===3?[523,659,784,1046]:[520,680,880],'square',.04);
   }
   if(e.type==='assist'){
    banner(`⚡ CHI VIỆN · ${e.name}`,e.color||'#67ebd5');
    const pBox=document.getElementById('player')?.getBoundingClientRect();
    if(pBox)burst(pBox.left+pBox.width/2,pBox.top+90,e.color||'#67ebd5',26,'cross');
    spell({...e,slot:0});chord([440,554,659],'triangle',.045);
   }
   if(e.type==='awakened'){
    banner('✦ MẦM SINH HỌC III · CẤP CỨU!','#77e7bd','ult-banner');
    screenFlash('#77e7bd',.2);chord([392,523,659,784],'triangle',.05);
   }
   if(e.type==='cast'||e.type==='phase'){
    const isUlt=e.slot===2||e.type==='phase';
    banner(e.name||'VARKHOS · KHÓA '+e.value,e.color||'#67ebd5',isUlt?'ult-banner':'');
    burst(innerWidth/2,innerHeight*.42,e.color||'#ffb36c',isUlt?75:44);
    if(isUlt){screenFlash(e.color||'#ffb36c',.24);screenShake(true);}
    spell(e.type==='phase'?{hero:'enemy',trait:'boss',slot:2,color:'#ffb36c'}:e);
    if(e.hero==='enemy')chord([220,185,146,110],'sawtooth',.055);
    else if(isUlt)chord([523,659,784,1046,1318],'square',.045);
    else chord([523,659,784],'square',.045);
   }
  }
  const matchWaves=events.filter(e=>e.type==='match');
  if(matchWaves.length){
   const maxChain=Math.max(...matchWaves.map(m=>m.chain||1));
   if(maxChain>=2)float(0,`CHUỖI ×${maxChain}!`,'#67ebd5');
   tone(330*Math.min(1.9,1+(maxChain-1)*.14),'triangle',.18,.045);
  }
  if(events.some(e=>e.type==='invalid'))tone(165,'sawtooth',.14,.038);
 }

 // Helpers for drawing crisp pixel-art primitives on the 1/PX offscreen buffer
 const snap=v=>Math.round(v/PX);
 function pxRect(x,y,w,h,c){bctx.fillStyle=c;bctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
 function pxStar(x,y,r,c){
  const cx=Math.round(x),cy=Math.round(y),rad=Math.max(1,Math.round(r));
  bctx.fillStyle=c;bctx.fillRect(cx-rad,cy,rad*2+1,1);bctx.fillRect(cx,cy-rad,1,rad*2+1);
  bctx.fillStyle='#ffffff';bctx.fillRect(cx,cy,1,1);
 }
 function pxLine(x0,y0,x1,y1,thick,c){
  let ax=Math.round(x0),ay=Math.round(y0),bx=Math.round(x1),by=Math.round(y1);
  const dx=Math.abs(bx-ax),sx=ax<bx?1:-1,dy=-Math.abs(by-ay),sy=ay<by?1:-1;
  let err=dx+dy,steps=0;bctx.fillStyle=c;
  const half=Math.floor(thick/2);
  while(steps++<400){
   bctx.fillRect(ax-half,ay-half,thick,thick);
   if(ax===bx&&ay===by)break;
   const e2=2*err;if(e2>=dy){err+=dy;ax+=sx;}if(e2<=dx){err+=dx;ay+=sy;}
  }
 }
 function pxPoly(cx,cy,r,sides,rot,thick,c){
  const pts=[];
  for(let k=0;k<=sides;k++){const a=k/sides*Math.PI*2+rot;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}
  for(let k=0;k<sides;k++)pxLine(pts[k][0],pts[k][1],pts[k+1][0],pts[k+1][1],thick,c);
 }
 function pxCrescent(cx,cy,r,ang,color){
  for(let i=-7;i<=7;i++){
   const a=ang+i*.13,rad=r-Math.abs(i)*1.1,thick=Math.max(1,4-Math.floor(Math.abs(i)/2.5));
   const x=cx+Math.cos(a)*rad,y=cy+Math.sin(a)*rad;
   pxRect(x-thick/2,y-thick/2,thick,thick,Math.abs(i)<=2?'#ffffff':color);
  }
 }

 function drawSpellPixel(p){
  const t=1-p.life/p.maxLife,alpha=Math.min(1,p.life/p.maxLife*2.2);
  const sx=snap(p.x),sy=snap(p.y),tx=snap(p.tx),ty=snap(p.ty);
  const mx=(sx+tx)/2,my=(sy+ty)/2,ult=p.slot===2;
  bctx.save();bctx.globalAlpha=Math.max(0,alpha);

  if(p.hero==='lyra'){
   const u=Math.min(1,t*1.55),cx=sx+(tx-sx)*u,cy=sy+(ty-sy)*u;
   const ang=Math.atan2(ty-sy,tx-sx);
   pxCrescent(cx,cy,ult?22:15,ang,'#6bead4');
   if(p.slot>=1)pxCrescent(cx,cy,ult?18:12,ang+.4,'#ffb36c');
   if(t>.28){
    const slashLen=ult?32:20;
    pxLine(tx-slashLen,ty-slashLen,tx+slashLen,ty+slashLen,ult?3:2,'#6bead4');
    pxLine(tx-slashLen+2,ty-slashLen,tx+slashLen+2,ty+slashLen,1,'#ffffff');
    if(p.slot>=1){
     pxLine(tx-slashLen,ty+slashLen,tx+slashLen,ty-slashLen,ult?3:2,ult?'#ffe680':'#ff9642');
     pxLine(tx-slashLen,ty+slashLen-1,tx+slashLen,ty-slashLen-1,1,'#ffffff');
    }
    if(ult){
     pxLine(0,ty,buf.width,ty,3,'#6bead4');pxLine(0,ty,buf.width,ty,1,'#ffffff');
     for(let k=0;k<6;k++){const a=k/6*Math.PI*2+t*4;pxStar(tx+Math.cos(a)*(16+t*26),ty+Math.sin(a)*(16+t*26),3,'#ffe680');}
    }
   }
  }else if(p.hero==='sora'){
   const bolts=ult?4:p.slot===1?2:1;
   for(let b=0;b<bolts;b++){
    let lx=ult?tx+(b-1.5)*14:sx,ly=ult?0:sy;
    const segs=7;
    for(let k=1;k<=segs;k++){
     const u=k/segs;
     const nx=(ult?tx+(b-1.5)*8:sx+(tx-sx)*u)+(k<segs?((k+b)%2?1:-1)*7:0);
     const ny=(ult?ty*u:sy+(ty-sy)*u)+(k<segs?((k+b)%2?-1:1)*5:0);
     pxLine(lx,ly,nx,ny,2,'#78b9ff');pxLine(lx,ly,nx,ny,1,'#ffffff');
     lx=nx;ly=ny;
    }
   }
   pxPoly(tx,ty,12+t*22,8,t*3,2,'#ffbe7d');
   if(p.slot>=1)pxPoly(tx,ty,20+t*14,6,-t*4,2,'#78b9ff');
   for(let k=0;k<4;k++){const a=k/4*Math.PI*2+t*6;pxStar(tx+Math.cos(a)*(16+t*12),ty+Math.sin(a)*10,2,'#ffe680');}
  }else if(p.hero==='nham'){
   if(p.slot===1){
    const dropY=ty-45*(1-Math.min(1,t*2.2));
    pxPoly(tx,dropY,ult?18:13,6,t*2,3,'#77e7bd');pxPoly(tx,dropY,7,6,-t*2,2,'#ffffff');
    if(t>.35)for(let i=-2;i<=2;i++){
     const sx0=tx+i*11,sh=10+(2-Math.abs(i))*6*Math.sin(Math.min(1,(t-.35)*2)*Math.PI);
     pxLine(sx0,ty+12,sx0+i*2,ty+12-sh,3,'#b5d6ad');pxLine(sx0,ty+12,sx0+i*2,ty+12-sh,1,'#ffffff');
    }
   }else{
    const layers=ult?3:2;
    for(let r=0;r<layers;r++){
     const rad=14+r*9+t*12;
     pxPoly(tx,ty,rad,6,t*(r%2?2:-2),2,r===0?'#ffffff':'#77e7bd');
    }
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2+t*3;pxStar(tx+Math.cos(a)*(22+t*10),ty+Math.sin(a)*(22+t*10),2,'#b5d6ad');}
   }
  }else if(p.hero==='da'){
   const count=ult?9:p.slot===1?3:1;
   for(let i=0;i<count;i++){
    const delay=i*.055,u=Math.min(1,Math.max(0,(t-delay)*1.9));
    if(u<=0)continue;
    const ox=ult?tx-45+(i-4)*10:sx,oy=ult?ty-65-Math.abs(i-4)*5:sy+(i-1)*10;
    const ax=ox+(tx+(ult?(i-4)*6:0)-ox)*u,ay=oy+(ty-oy)*u;
    const dx=tx-ox,dy=ty-oy,len=Math.hypot(dx,dy)||1,ux=dx/len*12,uy=dy/len*12;
    pxLine(ax-ux,ay-uy,ax,ay,2,'#c1a1ec');pxLine(ax-ux*.5,ay-uy*.5,ax,ay,1,'#ffffff');
    if(u>=.95)pxStar(ax,ay,3,'#ffe680');
   }
   if(p.slot>=1)pxPoly(tx,ty,14+Math.sin(t*8)*4,4,Math.PI/4+t*3,1,'#f0abfc');
  }else if(p.hero==='kinh'){
   const cols=['#67ebd5','#ffe680','#f472b6','#78b9ff','#c4b5fd'];
   const rays=ult?5:3;
   pxPoly(mx,my,10+t*8,3,t*4,2,'#eacb80');pxPoly(mx,my,10+t*8,3,-t*4+1,1,'#ffffff');
   for(let i=0;i<rays;i++){
    const off=(i-(rays-1)/2)*10,c=cols[i%cols.length];
    pxLine(sx,sy,mx,my+off*.5,2,'#eacb80');
    if(t>.2){pxLine(mx,my+off*.5,tx,ty+off,ult?2:1,c);pxStar(tx,ty+off,2,'#ffffff');}
   }
   if(ult)pxPoly(tx,ty,18+t*22,6,t*3,2,'#67ebd5');
  }else if(p.hero==='yen'){
   const sx0=ult?sx:tx,sy0=ult?sy:ty;
   for(let r=0;r<(ult?3:2);r++)pxPoly(sx0,sy0,12+t*24+r*9,10,t*2,2,r===0?'#91dea1':'#67ebd5');
   for(let k=0;k<7;k++){
    const a=k/7*Math.PI*2+t*4,rad=10+t*24;
    const px0=sx0+Math.cos(a)*rad,py0=sy0+Math.sin(a)*rad-t*12;
    pxStar(px0,py0,2,k%2?'#91dea1':'#ffffff');
   }
   if(ult){
    pxLine(sx,sy,tx,ty,3,'#91dea1');pxLine(sx,sy,tx,ty,1,'#ffffff');
    pxPoly(tx,ty,14+t*18,5,t*3,2,'#91dea1');
   }
  }else{
   // Enemy & Boss Varkhos protocols
   if(p.trait==='boss'){
    pxPoly(sx,sy-8,20+t*10,12,t*2,3,'#ffb36c');
    for(let m=-1;m<=1;m+=2)pxRect(sx+m*26-3,sy-18+Math.sin(t*8+m)*4,6,16,'#1a1025');
    pxLine(sx,sy,tx,ty,4,'#ff796e');pxLine(sx,sy,tx,ty,2,'#fff7cc');
    pxPoly(tx,ty,16+t*26,8,-t*3,2,'#ffb36c');
   }else{
    for(let ray=-1;ray<=1;ray++){
     pxLine(sx,sy+ray*5,tx,ty+ray*6,2,p.trait==='drain'?'#c084fc':p.trait==='heal'?'#4ade80':'#ff796e');
    }
    pxPoly(tx,ty,12+t*20,p.trait==='shield'||p.trait==='reflect'?6:8,t*3,2,p.color);
   }
  }
  bctx.restore();
 }

 function frame(time){
  const dt=Math.min(.04,(time-last)/1000||0);last=time;
  if(canvas.width!==innerWidth||canvas.height!==innerHeight){
   canvas.width=innerWidth;canvas.height=innerHeight;
   buf.width=Math.max(1,Math.ceil(innerWidth/PX));buf.height=Math.max(1,Math.ceil(innerHeight/PX));
  }
  ctx.clearRect(0,0,canvas.width,canvas.height);
  bctx.clearRect(0,0,buf.width,buf.height);

  if(!isPaused()){
   for(const f of flashes)f.life-=dt;
   for(const r of rings){r.life-=dt;r.r=r.maxR*(1-r.life/r.maxLife);}
   for(const b of beams)b.life-=dt;
   for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.kind==='ember'?-25:95)*dt;p.life-=dt;}
   for(const s of spells)s.life-=dt;
  }
  flashes=flashes.filter(f=>f.life>0);
  rings=rings.filter(r=>r.life>0);
  beams=beams.filter(b=>b.life>0);
  particles=particles.filter(p=>p.life>0);
  spells=spells.filter(s=>s.life>0);

  // 1. Draw screen tint flashes
  for(const f of flashes){
   ctx.save();ctx.globalAlpha=Math.max(0,(f.life/f.maxLife)*f.alpha);ctx.fillStyle=f.color;
   ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();
  }

  // 2. Draw pixel shockwave rings & board lasers onto pixel buffer
  for(const r of rings){
   bctx.save();bctx.globalAlpha=Math.max(0,r.life/r.maxLife*.85);
   pxPoly(snap(r.x),snap(r.y),r.r/PX,12,0,1,r.color);
   bctx.restore();
  }
  for(const b of beams){
   const u=b.life/b.maxLife,thick=Math.max(1,Math.round((b.w/PX)*u));
   bctx.save();bctx.globalAlpha=Math.min(1,u*1.6);
   pxLine(snap(b.x1),snap(b.y1),snap(b.x2),snap(b.y2),thick,b.color);
   if(thick>=2)pxLine(snap(b.x1),snap(b.y1),snap(b.x2),snap(b.y2),1,'#ffffff');
   bctx.restore();
  }

  // 3. Draw pixel particles onto pixel buffer
  for(const p of particles){
   const u=Math.min(1,p.life/p.maxLife*1.8),px=snap(p.x),py=snap(p.y);
   bctx.save();bctx.globalAlpha=u;
   if(p.kind==='cross')pxStar(px,py,p.size,p.color);
   else if(p.kind==='streak')pxLine(px,py,snap(p.x-p.vx*.04),snap(p.y-p.vy*.04),1,p.alt);
   else{pxRect(px,py,p.size,p.size,p.color);if(p.size>=2)pxRect(px,py,1,1,'#ffffff');}
   bctx.restore();
  }

  // 4. Draw hero & boss pixel spells onto pixel buffer
  for(const s of spells)drawSpellPixel(s);

  // 5. Composite pixel buffer with HD-2D crisp nearest-neighbor + subtle bloom pass
  if(rings.length||beams.length||particles.length||spells.length){
   ctx.save();
   ctx.globalCompositeOperation='lighter';
   ctx.filter='blur(6px)';ctx.globalAlpha=.45;
   ctx.drawImage(buf,0,0,canvas.width,canvas.height);
   ctx.restore();

   ctx.save();
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(buf,0,0,canvas.width,canvas.height);
   ctx.restore();
  }
  ctx.globalAlpha=1;
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
 return {
  play,burst,boardBlast,tone,reduced,
  stop(){particles=[];spells=[];rings=[];beams=[];flashes=[];audio?.suspend();},
  count:()=>particles.length+spells.length+beams.length
 };
}
