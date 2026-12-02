import {HEROES,MISSIONS,MODULES,TILES,ENDING,MAP_NODES} from './content.js';import * as E from './engine.js';import * as Store from './storage.js';import {command,battleView,boardHTML,briefingInnerHTML,playerStatsHTML,enemyStatsHTML,boardHeadHTML,skillListHTML,tileLabel,portrait,esc,icon} from './views.js';import {createEffects} from './effects.js';
let storage;try{storage=window.localStorage;}catch{storage={getItem(){throw Error('Storage blocked');},setItem(){throw Error('Storage blocked');}};}
const $=id=>document.getElementById(id),loaded=Store.load(storage);let rawBlocked=!!loaded.blocked;let profile=loaded.profile,blocked=!!loaded.blocked,view='command',mobileTab='map',selected=profile.unlocked,busy=false,paused=false,cell=-1,aiTimer=null,toastTimer,dialogAction=null,epoch=0;
const fx=createEffects(()=>profile.settings,()=>paused);
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4000);}
function persist(){try{Store.save(storage,profile);return true;}catch{blocked=true;paused=true;fx.stop();toast('Không ghi được tiến trình. Hãy xuất bản lưu và kiểm tra dung lượng trình duyệt.');return false;}}

export function syncBoardDOM(boardEl,board,disabled,selectedCell=-1,specials=null,falls=null){
 if(!boardEl)return;
 if(boardEl.children.length!==64){boardEl.innerHTML=boardHTML(board,disabled,selectedCell,false,specials);return;}
 for(let i=0;i<64;i++){
  const el=boardEl.children[i],t=board[i],spec=specials?.[i]||0;
  el.classList.remove('pop','drop','tile-fall','swap-slide','swap-lead','invalid-swap','ai-focus','skill-hit','crystallize-pop','hinted');
  el.style.removeProperty('--sx');el.style.removeProperty('--sy');el.style.removeProperty('--fall');
  if(el.dataset.tileType!==String(t)){
   const img=el.querySelector('img');if(img)img.setAttribute('src',`assets/${TILES[t].icon}.svg`);
   el.dataset.tileType=String(t);
  }
  el.style.setProperty('--tile',TILES[t].color);
  el.disabled=disabled;
  el.classList.toggle('selected',i===selectedCell);
  el.setAttribute('aria-selected',String(i===selectedCell));
  el.setAttribute('aria-label',tileLabel(t,Math.floor(i/8),i%8,spec));
  el.classList.remove('special','special-1','special-2','special-3');
  if(spec)el.classList.add('special',`special-${spec}`);
  let badge=el.querySelector('.spec-badge');
  if(spec){
   if(!badge){badge=document.createElement('em');badge.className='spec-badge';badge.setAttribute('aria-hidden','true');el.append(badge);}
   badge.textContent=['','↔','↕','✦'][spec];
  }else if(badge)badge.remove();
  el.dataset.spec=String(spec);
 }
 if(falls&&!fx.reduced()){
  void boardEl.offsetWidth;
  for(let i=0;i<64;i++)if(falls[i]>0){
   boardEl.children[i].style.setProperty('--fall',String(falls[i]));
   boardEl.children[i].classList.add('tile-fall');
  }
 }
}

function patchFighter(el,nextStatsHTML,shielded,burning){
 if(!el)return;
 const stats=el.querySelector('.fighter-stats');if(!stats)return;
 const oldWidths=[...stats.querySelectorAll('.meter i')].map(n=>n.style.getPropertyValue('--value'));
 stats.innerHTML=nextStatsHTML;
 el.classList.toggle('shielded',shielded);
 el.classList.toggle('burning',burning);
 const nextBars=[...stats.querySelectorAll('.meter i')];
 if(oldWidths.length===nextBars.length&&!fx.reduced()){
  const targets=nextBars.map(n=>n.style.getPropertyValue('--value'));
  nextBars.forEach((n,idx)=>n.style.setProperty('--value',oldWidths[idx]));
  void stats.offsetWidth;
  nextBars.forEach((n,idx)=>n.style.setProperty('--value',targets[idx]));
 }
}

function render(opts={}){
 document.body.classList.toggle('reduced',profile.settings.reduced);
 document.body.classList.toggle('paused',paused);
 document.body.dataset.view=view;
 const sndBtn=$('sound-toggle');
 if(sndBtn){
  sndBtn.classList.toggle('sound-on',profile.settings.sound);
  sndBtn.classList.toggle('sound-off',!profile.settings.sound);
  sndBtn.setAttribute('aria-pressed',String(profile.settings.sound));
  sndBtn.title=profile.settings.sound?'Âm thanh: Đang bật (nhấn để tắt)':'Âm thanh: Đang tắt (nhấn để bật)';
 }
 $('level').textContent='CẤP '+E.level(profile.xp);
 $('credits').textContent=profile.credits.toLocaleString('vi-VN')+' ◈';
 if(view==='battle'&&profile.battle){
  const s=profile.battle,isLocked=busy||blocked,existing=$('app').querySelector('.battle');
  if(!existing||existing.dataset.mission!==String(s.mission)){
   $('app').innerHTML=battleView(s,isLocked,paused);
   return;
  }
  const h=HEROES.find(x=>x.id===s.team[s.active]),pEl=$('player'),eEl=$('enemy');
  if(pEl&&pEl.dataset.hero!==h.id){
   const oldP=pEl.querySelector('.portrait');
   if(oldP){const tmp=document.createElement('div');tmp.innerHTML=portrait(h.id);oldP.replaceWith(tmp.firstElementChild);}
   pEl.dataset.hero=h.id;
  }
  patchFighter(pEl,playerStatsHTML(s,isLocked,paused),s.player.shield>0,s.player.burn>0);
  patchFighter(eEl,enemyStatsHTML(s),s.enemy.shield>0,s.enemy.burn>0);
  const bHead=existing.querySelector('.board-head');if(bHead)bHead.innerHTML=boardHeadHTML(s,paused);
  const pBtn=$('pause-btn');if(pBtn)pBtn.textContent=paused?'Tiếp tục':'Tạm dừng';
  const sList=existing.querySelector('.skill-list');if(sList)sList.innerHTML=skillListHTML(s,isLocked,paused);
  const mFeed=$('mobile-feed-text');if(mFeed)mFeed.textContent=s.log[0]||'Sẵn sàng chiến đấu.';
  if(!opts.skipBoard){
   const boardEl=existing.querySelector('.board');
   const bData=opts.boardOverride||s.board,spData=opts.specialsOverride||s.specials;
   syncBoardDOM(boardEl,bData,isLocked||paused||s.turn===1||s.status!=='playing',cell,spData);
  }
 }else{
  $('app').innerHTML=command(profile,selected,blocked,mobileTab);
 }
}

function close(){if($('dialog').open)$('dialog').close();dialogAction=null;}
function modal(html,action=null){close();$('dialog-body').innerHTML=html;dialogAction=action;$('dialog').showModal();}
function stopAI(){clearTimeout(aiTimer);aiTimer=null;}
function scheduleAI(){stopAI();if(view!=='battle'||paused||busy||blocked||$('dialog').open||profile.battle?.turn!==1||profile.battle.status!=='playing')return;aiTimer=setTimeout(()=>perform(()=>E.enemyStep(profile.battle),true),650);}
function wait(ms,token){return new Promise(resolve=>{let last=performance.now(),remaining=ms;function tick(now){if(token!==epoch){resolve(false);return;}if(!paused)remaining-=now-last;last=now;if(remaining<=0)resolve(true);else requestAnimationFrame(tick);}requestAnimationFrame(tick);});}

async function perform(action,enemy=false){
 if(busy||paused||blocked||view!=='battle'||(!enemy&&profile.battle.turn!==0))return;
 const s=profile.battle,preBoard=s.board.slice(),preSpecials=(s.specials||[]).slice();
 const ok=action();
 if(!ok){
  const inv=s.events?.find(e=>e.type==='invalid');
  if(inv&&!fx.reduced()){
   cell=-1;busy=true;const token=epoch;
   render({boardOverride:preBoard,specialsOverride:preSpecials});
   const boardEl=document.querySelector('.board'),[a,b]=inv.cells;
   const elA=boardEl?.children[a],elB=boardEl?.children[b],dx=(b%8-a%8)*100,dy=(Math.floor(b/8)-Math.floor(a/8))*100;
   elA?.style.setProperty('--sx',dx+'%');elA?.style.setProperty('--sy',dy+'%');elA?.classList.add('invalid-swap','swap-lead');
   elB?.style.setProperty('--sx',-dx+'%');elB?.style.setProperty('--sy',-dy+'%');elB?.classList.add('invalid-swap');
   fx.sfx('invalid');fx.play(s.events,{synced:true});toast(s.log[0]||'Chưa tạo được bộ 3.');
   if(!await wait(380,token))return;
   busy=false;render();return;
  }
  fx.sfx('invalid');render();toast(s.log[0]||'Hành động chưa sẵn sàng.');return;
 }
 cell=-1;busy=true;const token=epoch,events=s.events.slice();
 if(s.status==='won')E.reward(profile);
 if(!persist()){busy=false;render();return;}

 const waves=events.filter(e=>e.type==='match'),sw=events.find(e=>e.type==='swap'),castEv=events.find(e=>e.type==='cast');
 const skillClears=events.filter(e=>e.type==='skillClear'),specBlasts=events.filter(e=>e.type==='special'),crystals=events.filter(e=>e.type==='crystallize');
 const hasBoardAnim=!fx.reduced()&&(sw||skillClears.length||waves.length);

 if(castEv)fx.sfx(castEv.hero==='enemy'?'enemyCast':'heroCast',castEv);
 render(hasBoardAnim?{boardOverride:preBoard,specialsOverride:preSpecials}:{});

 if(hasBoardAnim){
  const boardEl=document.querySelector('.board');
  if(sw&&boardEl){
   const [a,b]=sw.cells,elA=boardEl.children[a],elB=boardEl.children[b],dx=(b%8-a%8)*100,dy=(Math.floor(b/8)-Math.floor(a/8))*100;
   if(enemy){elA?.classList.add('ai-focus');elB?.classList.add('ai-focus');fx.sfx('aiFocus');if(!await wait(290,token))return;}
   elA?.style.setProperty('--sx',dx+'%');elA?.style.setProperty('--sy',dy+'%');elA?.classList.add('swap-slide','swap-lead');
   elB?.style.setProperty('--sx',-dx+'%');elB?.style.setProperty('--sy',-dy+'%');elB?.classList.add('swap-slide');
   fx.sfx('swap');
   if(!await wait(250,token))return;
  }
  if(skillClears.length&&boardEl){
   fx.sfx('skillClear');
   for(const sc of skillClears){
    const rects=sc.cells.map(i=>{const el=boardEl.children[i];el?.classList.add('skill-hit');return el?.getBoundingClientRect();}).filter(Boolean);
    fx.boardBlast(rects,sc.color||'#67ebd5',sc.clearType);
   }
   if(!await wait(160,token))return;
  }
  for(const [wi,wave] of waves.entries()){
   if(token!==epoch||view!=='battle'||!boardEl)break;
   syncBoardDOM(boardEl,wave.board,true,-1,wave.specials);
   if(wi===0&&specBlasts.length){
    for(const sp of specBlasts){
     fx.sfx('special',sp);
     const rects=sp.cells.map(i=>boardEl.children[i]?.getBoundingClientRect()).filter(Boolean);
     fx.boardBlast(rects,sp.kind===3?'#ffe680':'#67ebd5',sp.kind);
    }
   }
   fx.sfx('match',{wave:wi+1,counts:wave.counts,side:wave.side});
   for(const i of wave.cells){
    const el=boardEl.children[i];el?.classList.add('pop');
    const r=el?.getBoundingClientRect();if(r)fx.burst(r.x+r.width/2,r.y+r.height/2,TILES[wave.board[i]]?.color||'#67ebd5',6);
   }
   if(!await wait(200,token))return;
   if(wave.postBoard){
    syncBoardDOM(boardEl,wave.postBoard,true,-1,wave.postSpecials,wave.falls);
    if(wave.falls?.some(f=>f>0))setTimeout(()=>{if(!paused&&token===epoch)fx.sfx('land');},135);
    if(!await wait(225,token))return;
   }
  }
 }
 if(token!==epoch)return;
 busy=false;render();
 if(crystals.length)fx.sfx('crystallize');
 if(!fx.reduced()){
  for(const cr of crystals){
   const el=document.querySelector(`[data-cell="${cr.cell}"]`);
   el?.classList.add('crystallize-pop');
   const r=el?.getBoundingClientRect();if(r)fx.burst(r.x+r.width/2,r.y+r.height/2,'#ffe680',14,'cross');
  }
 }
 fx.play(events,{synced:hasBoardAnim,preCast:!!castEv});
 if(s.status!=='playing')showResult();else scheduleAI();
}

function tacticalLog(){
 const s=profile.battle;if(!s)return;stopAI();fx.sfx('uiOpen');
 const h=HEROES.find(x=>x.id===s.team[s.active]),bench=s.team.filter((_,i)=>i!==s.active).map(id=>HEROES.find(x=>x.id===id));
 modal(`<span class="eyebrow">BẢNG CHIẾN THUẬT TRỰC TIẾP</span><h2>${h.name} · ${h.role}</h2><p><b>Nội tại chính:</b> ${h.passive}${bench.length?`<br><b>Chi viện dự bị:</b> ${bench.map(b=>`${b.name} (${b.subPassive.replace('Dự bị: ','')})`).join(' · ')}`:''}</p><div class="skill-description"><b>Module đang hiệu lực:</b><br>${s.loadout.map(i=>`${MODULES[i].name} ${['','I','II','III'][s.tiers[i]]}${s.tiers[i]===3?' (✦ '+MODULES[i].awakened+')':''}`).join('<br>')||'Chưa lắp module.'}</div><div class="legend" style="justify-content:flex-start;margin-top:12px">${TILES.map(t=>`<span>${icon(t.icon)}${t.short}</span>`).join('')}</div><h3 style="margin-top:14px">Nhật ký giao tranh gần nhất</h3><ul style="padding-left:18px;font-size:12px;color:#b4c3ce;line-height:1.6">${s.log.slice(0,8).map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`);
}

let walkToken=0;
async function travelToMission(targetId,fromOverride=null){
 const from=fromOverride!==null?fromOverride:selected;
 selected=targetId;
 document.querySelectorAll('.map-node').forEach(el=>el.classList.toggle('selected',+el.dataset.id===selected));
 const brief=$('briefing-card');if(brief)brief.innerHTML=briefingInnerHTML(profile,selected,blocked);
 const walker=$('map-walker');
 if(!walker||from===targetId||fx.reduced()){
  if(from===targetId)fx.sfx('uiTap');else fx.sfx('mapStep',{step:2});
  if(walker){walker.style.setProperty('--wx',MAP_NODES[selected].x+'%');walker.style.setProperty('--wy',MAP_NODES[selected].y+'%');}
  return;
 }
 const myToken=++walkToken,pts=[];
 if(targetId>from){for(let k=from+1;k<=targetId;k++)pts.push(...MAP_NODES[k].path.slice(1));}
 else{for(let k=from;k>targetId;k--)pts.push(...[...MAP_NODES[k].path].reverse().slice(1));}
 const steps=pts.length>8?pts.filter((_,idx)=>idx%Math.ceil(pts.length/8)===0||idx===pts.length-1):pts;
 walker.classList.add('walking');
 for(let i=0;i<steps.length;i++){
  if(myToken!==walkToken||view!=='command')return;
  walker.style.setProperty('--wx',steps[i][0]+'%');
  walker.style.setProperty('--wy',steps[i][1]+'%');
  fx.sfx('mapStep',{step:i});
  await new Promise(r=>setTimeout(r,68));
 }
 if(myToken===walkToken)walker.classList.remove('walking');
}

function showResult(){const s=profile.battle,m=MISSIONS[s.mission];stopAI();fx.sfx(s.status==='won'?'victory':'defeat');if(s.status==='won'){
 const r=s.receipt;modal(`<span class="eyebrow">NHIỆM VỤ HOÀN THÀNH</span><h2 class="victory">${m.id===11?'BÌNH MINH TRỞ LẠI.':'TÍN HIỆU ĐÃ SÁNG.'}</h2><p>${m.outro}</p><div class="brief-stats"><span>TÍN DỤNG<b>+${r?.credits||0} ◈</b></span><span>KINH NGHIỆM<b>+${r?.xp||0} XP</b></span></div>${m.id===11?ENDING.map(line=>dialogLine(line)).join(''):''}<div class="dialog-actions"><button class="primary" data-dialog="claim">${m.id===11?'Trở về thành phố':'Về trung tâm →'}</button></div>`,()=>{const prev=m.id;if(m.id===11)profile.endingSeen=true;profile.battle=null;selected=prev;persist();goHome();if(profile.unlocked!==prev)setTimeout(()=>travelToMission(profile.unlocked,prev),120);});
 }else modal('<span class="eyebrow">TÍN HIỆU GIÁN ĐOẠN</span><h2>Chúng ta vẫn còn cơ hội.</h2><p>Không mất tín dụng hoặc EXP đã có. Đổi thành viên, nâng module hoặc thử một hướng ghép khác.</p><div class="dialog-actions"><button class="primary" data-dialog="claim">Về trung tâm</button></div>',()=>{profile.battle=null;persist();goHome();});}
function goHome(){epoch++;busy=false;paused=false;stopAI();fx.stop();close();view='command';mobileTab='map';render();window.scrollTo(0,0);}
function resume(){if(!profile.battle)return;epoch++;busy=false;paused=false;view='battle';close();$('app').innerHTML='';render();window.scrollTo(0,0);if(profile.battle.status!=='playing')showResult();else scheduleAI();}
const dialogLine=line=>{const [speaker,...words]=line.split('|');return `<div class="dialog-line"><b>${esc(speaker)}</b>${esc(words.join('|'))}</div>`;};
function launch(){if(blocked)return;if(profile.battle?.status==='playing'&&!confirm('Thay trận đang lưu bằng nhiệm vụ mới? Tiến trình chiến dịch đã hoàn thành vẫn được giữ.'))return;
 fx.sfx('uiOpen');
 const m=MISSIONS[selected];modal(`<span class="eyebrow">TRUYỀN TIN / ${String(selected+1).padStart(2,'0')}</span><h2>${m.name}</h2>${m.dialogue.map(dialogLine).join('')}<p>${m.brief}</p><div class="dialog-actions"><button class="primary" data-dialog="claim">Bắt đầu trận →</button></div>`,()=>{fx.sfx('launch');profile.battle=E.newBattle(profile,selected);if(persist())resume();});}
function codex(){stopAI();fx.sfx('uiOpen');modal(`<span class="eyebrow">LƯU TRỮ DƯ QUANG</span><h2>Những người ở lại</h2>${HEROES.map(h=>`<div class="codex-hero">${portrait(h.id)}<div><h3>${h.name} · ${h.title}</h3><p>${h.bio}</p><p><b>${h.hp} HP · ${h.attack} Công</b><br><b>Nội tại chính:</b> ${h.passive}<br><b>Nội tại dự bị:</b> ${h.subPassive}<br><b>Chi viện đổi người:</b> ${h.assist.name} (${h.assist.short})</p>${h.skills.map(k=>`<div class="skill-description"><b>${k.name} / ${k.cost} NL</b><br>${k.text}</div>`).join('')}</div></div>`).join('')}<h2 style="margin-top:30px">Varkhos</h2><p>Một kiến trúc sư máy móc đã mất quê hương, giờ giam những thế giới khác trong đêm bất biến. Varkhos mang một mặt nạ rỗng và điều khiển các khối dẫn độc lập; sức mạnh đến từ mạng lưới, không phải cổ vật đeo trên người.</p>`);}
function help(){stopAI();fx.sfx('uiOpen');modal(`<span class="eyebrow">SỔ TAY CHIẾN THUẬT</span><h2>Mỗi nước đi đều có ý nghĩa.</h2><p>Chạm hai ô kề nhau hoặc vuốt để tạo bộ 3 cùng loại. Ghép 4 tạo <b>Ô Xung Tuyến (↔/↕)</b> quét cả hàng/cột và được thêm lượt; ghép 5 hoặc giao chữ L/T tạo <b>Lõi Siêu Tân Tinh (✦)</b> nổ vùng 3×3 (+18 ST, +6 NL, +6 Pin). Chuỗi rơi liên hoàn tăng +15% sát thương & hồi phục mỗi đợt.</p>${TILES.map(t=>`<div class="skill-description"><b>${t.name}</b> · ${t.help}</div>`).join('')}<p>Kỹ năng tiêu 10/18/28 năng lượng, tăng tiến theo Công của đội và kết thúc lượt. Tuyệt kỹ hồi sau 4 lượt người chơi. Đổi chỉ huy 1 lần mỗi lượt để kích hoạt đòn <b>Chi Viện Nhập Trường</b>; 2 thành viên dự bị vẫn đóng góp 50% nội tại phụ. Nâng Module lên <b>Bậc III</b> mở khóa Đặc tính Thức Tỉnh.</p><p>Phím mũi tên di chuyển trên bàn, Enter/Space chọn ô, 1/2/3 dùng kỹ năng, H gợi ý, P tạm dừng.</p><p>Tự lưu sau mỗi hành động đã giải quyết. Trận thắng chơi lại nhận 50% thưởng.</p>`);}
function settings(){stopAI();fx.sfx('uiOpen');modal(`<span class="eyebrow">CẤU HÌNH TRẠM</span><h2>Dữ liệu & trải nghiệm</h2><div class="setting-row"><span>Âm thanh tổng hợp</span><button data-dialog="sound">${profile.settings.sound?'Đang bật':'Đang tắt'}</button></div><div class="setting-row"><span>Giảm chuyển động</span><button data-dialog="reduced">${profile.settings.reduced?'Đang bật':'Đang tắt'}</button></div><p>Bản lưu ver3 độc lập với v1/ver2. Không xóa dữ liệu trình duyệt nếu chưa xuất bản lưu. Dùng cùng trình duyệt và tên miền để chơi tiếp.</p>${blocked?'<p class="accent">Dữ liệu đang bị khóa do lỗi lưu. Xuất bản gốc trước khi tạo hành trình mới.</p>':''}<div class="dialog-actions"><button data-dialog="export">Xuất bản lưu ↓</button><button data-dialog="import">Nhập bản lưu ↑</button><input type="file" id="import-file" accept="application/json" hidden><button data-dialog="reset" class="danger">Hành trình mới</button></div>`);}
function exportSave(){let text;try{text=rawBlocked?(storage.getItem(Store.KEY)||Store.serialize(profile)):Store.serialize(profile);}catch{text=Store.serialize(profile);}const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='du-quang-ver3-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);fx.sfx('uiTap');toast('Đã tải bản lưu.');}
function hint(){if(view!=='battle'||busy||paused||profile.battle.turn||profile.battle.status!=='playing')return;const m=E.bestMove(profile.battle);if(m){fx.sfx('hint');for(const i of [m.a,m.b])document.querySelector(`[data-cell="${i}"]`)?.classList.add('hinted');toast('Hai ô phát sáng tạo được một nước hợp lệ.');}}
function selectCell(i){const s=profile.battle;if(!s||s.status!=='playing'||busy||paused||s.turn||blocked)return;if(cell<0){cell=i;fx.sfx('select',{off:false});}else if(cell===i){cell=-1;fx.sfx('select',{off:true});}else if(E.adjacent(cell,i)){const from=cell;cell=-1;perform(()=>E.swap(s,from,i));return;}else{cell=i;fx.sfx('select',{off:false});}
 document.querySelectorAll('[data-cell]').forEach(el=>{el.classList.toggle('selected',+el.dataset.cell===cell);el.setAttribute('aria-selected',String(+el.dataset.cell===cell));});}
function togglePause(){if(view!=='battle')return;paused=!paused;document.body.classList.toggle('paused',paused);if(paused){stopAI();fx.stop();}else fx.sfx('uiTap');if(!busy)render();if(!paused)scheduleAI();}
function toggleSound(){
 profile.settings.sound=!profile.settings.sound;
 if(!blocked)persist();
 render();
 if(profile.settings.sound){fx.sfx('soundOn');toast('Đã bật âm thanh hiệu ứng.');}
 else{fx.stop();toast('Đã tắt âm thanh.');}
}
document.addEventListener('click',event=>{fx.unlock();const button=event.target.closest('button');if(!button||button.disabled)return;if(button.dataset.cell!==undefined){if(performance.now()<ignoreClickUntil)return;selectCell(+button.dataset.cell);return;}const id=button.dataset.id,action=button.dataset.action,d=button.dataset.dialog;
 try{if(d){if(d==='claim'){const fn=dialogAction;close();fn?.();}else if(d==='sound'||d==='reduced'){profile.settings[d]=!profile.settings[d];if(!blocked)persist();render();settings();if(d==='sound'&&profile.settings.sound)fx.sfx('soundOn');else if(d==='sound')fx.stop();}else if(d==='export')exportSave();else if(d==='import')$('import-file').click();else if(d==='reset'&&confirm('Tạo hành trình mới? Bản lưu hiện tại sẽ được thay thế; hãy xuất bản lưu trước nếu cần giữ.')){epoch++;profile=E.newProfile();blocked=false;rawBlocked=false;selected=0;persist();goHome();}return;}
  if(action==='mob-tab'){
   fx.sfx('uiTap');
   mobileTab=id;
   const cmd=document.querySelector('.command');if(cmd)cmd.dataset.tab=mobileTab;
   document.querySelectorAll('.mobile-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.id===mobileTab));
   return;
  }
  if(action==='campaign'){fx.sfx('uiTap');$('campaign')?.scrollIntoView({behavior:fx.reduced()?'instant':'smooth'});}
  if(action==='jump'){
   fx.sfx('uiTap');
   if(innerWidth<=760){mobileTab=id==='crew-sec'?'crew':'modules';render();return;}
   $(id)?.scrollIntoView({behavior:fx.reduced()?'instant':'smooth'});
  }
  if(action==='team'){if(blocked)return;const at=profile.team.indexOf(id);if(at>=0){if(profile.team.length===1)throw Error('Cần ít nhất một anh hùng.');profile.team.splice(at,1);fx.sfx('teamRemove');}else{if(profile.team.length===3)throw Error('Đội đã đủ 3 người. Bỏ chọn một người trước.');profile.team.push(id);fx.sfx('teamAdd');}persist();render();}
  if(action==='mission'){travelToMission(+id);}
  if(action==='launch')launch();if(action==='resume'){fx.sfx('launch');resume();}
  if(action==='buy'){fx.sfx('uiOpen');const i=+id,m=MODULES[i],price=m.price[profile.modules[i]],charge=Math.min(price,profile.credits);modal(`<span class="eyebrow">XƯỞNG CỘNG HƯỞNG</span><h2>${m.name}</h2><p>${m.desc}</p><p class="accent">✦ ${m.awakened}</p><p>Giá ${price} ◈ · Thực trừ <b>${charge} ◈</b>. ${charge<price?'Phần thiếu được miễn.':''} Mua không tự lắp.</p><div class="dialog-actions"><button class="primary" data-dialog="claim">Xác nhận nâng cấp</button></div>`,()=>{E.purchase(profile,i);persist();render();fx.sfx('upgrade',{tier:profile.modules[i]});toast('Đã nâng cấp. Chọn Lắp để mang module vào trận mới.');});}
  if(action==='equip'){E.equip(profile,+id);persist();render();fx.sfx('equip',{on:profile.equipped.includes(+id)});}
  if(action==='switch'){if(E.switchHero(profile.battle,+id)){const ev=profile.battle.events.slice();persist();render({skipBoard:true});fx.play(ev);}}
  if(action==='cast')perform(()=>E.cast(profile.battle,+id));if(action==='hint')hint();if(action==='pause')togglePause();if(action==='tactical-log')tacticalLog();
 }catch(error){fx.sfx('invalid');toast(error.message);}
});
document.addEventListener('change',async event=>{if(event.target.id!=='import-file')return;const file=event.target.files[0];if(!file)return;try{if(file.size>200000)throw Error('Bản lưu quá lớn.');const next=Store.deserialize(await file.text());if(!confirm('Thay tiến trình ver3 hiện có bằng bản lưu này?'))return;stopAI();epoch++;profile=next;blocked=false;rawBlocked=false;selected=profile.unlocked;if(persist())goHome();fx.sfx('soundOn');toast('Đã nhập bản lưu. Chọn Tiếp tục trận nếu có.');}catch(error){fx.sfx('invalid');toast(error.message);}});
let pointerStart=null,ignoreClickUntil=0;
document.addEventListener('pointerdown',e=>{fx.unlock();const b=e.target.closest('[data-cell]');if(b)pointerStart={i:+b.dataset.cell,x:e.clientX,y:e.clientY};});
document.addEventListener('pointerup',e=>{if(!pointerStart)return;const start=pointerStart;pointerStart=null;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.hypot(dx,dy)<18)return;ignoreClickUntil=performance.now()+400;const next=start.i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):8*Math.sign(dy));if(E.adjacent(start.i,next)){cell=-1;perform(()=>E.swap(profile.battle,start.i,next));}});
document.addEventListener('pointercancel',()=>{pointerStart=null;});
document.addEventListener('keydown',e=>{fx.unlock();if($('dialog').open||e.target.matches('input'))return;if(e.key.toLowerCase()==='p'){e.preventDefault();togglePause();return;}if(view!=='battle')return;if(['1','2','3'].includes(e.key)){perform(()=>E.cast(profile.battle,+e.key-1));return;}if(e.key.toLowerCase()==='h'){hint();return;}const b=e.target.closest('[data-cell]');if(b&&e.key.startsWith('Arrow')){e.preventDefault();const i=+b.dataset.cell,next=i+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key]||0);if(E.adjacent(i,next)){b.tabIndex=-1;const to=document.querySelector(`[data-cell="${next}"]`);to.tabIndex=0;to.focus();fx.sfx('select',{off:false});}}});
$('home').onclick=()=>{if(busy){toast('Hãy chờ giải quyết hành động rồi về trung tâm.');return;}fx.sfx('uiTap');if(!blocked)persist();goHome();};$('codex').onclick=codex;$('help').onclick=help;$('sound-toggle').onclick=toggleSound;$('settings').onclick=settings;
$('close-dialog').onclick=()=>{fx.sfx('uiClose');close();scheduleAI();};$('dialog').addEventListener('close',scheduleAI);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='battle'&&!paused)togglePause();});
render();if(loaded.warning)toast(loaded.warning);
// Read-only diagnostics for reproducible browser verification; no mutation API.
window.Afterglow={state:()=>E.clone(profile),view:()=>view,paused:()=>paused,busy:()=>busy,effectCount:()=>fx.count(),soundCount:()=>fx.soundCount(),lastSound:()=>fx.lastSound()};
