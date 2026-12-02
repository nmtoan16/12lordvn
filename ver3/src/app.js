import {HEROES,MISSIONS,MODULES,TILES,ENDING} from './content.js';import * as E from './engine.js';import * as Store from './storage.js';import {command,battleView,boardHTML,portrait,esc,icon} from './views.js';import {createEffects} from './effects.js';
let storage;try{storage=window.localStorage;}catch{storage={getItem(){throw Error('Storage blocked');},setItem(){throw Error('Storage blocked');}};}
const $=id=>document.getElementById(id),loaded=Store.load(storage);let rawBlocked=!!loaded.blocked;let profile=loaded.profile,blocked=!!loaded.blocked,view='command',selected=profile.unlocked,busy=false,paused=false,cell=-1,aiTimer=null,toastTimer,dialogAction=null,epoch=0;
const fx=createEffects(()=>profile.settings,()=>paused);
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4000);}
function persist(){try{Store.save(storage,profile);return true;}catch{blocked=true;paused=true;fx.stop();toast('Không ghi được tiến trình. Hãy xuất bản lưu và kiểm tra dung lượng trình duyệt.');return false;}}
function render(){document.body.classList.toggle('reduced',profile.settings.reduced);document.body.classList.toggle('paused',paused);$('level').textContent='CẤP '+E.level(profile.xp);$('credits').textContent=profile.credits.toLocaleString('vi-VN')+' ◈';$('app').innerHTML=view==='battle'&&profile.battle?battleView(profile.battle,busy||blocked,paused):command(profile,selected,blocked);}
function close(){if($('dialog').open)$('dialog').close();dialogAction=null;}
function modal(html,action=null){close();$('dialog-body').innerHTML=html;dialogAction=action;$('dialog').showModal();}
function stopAI(){clearTimeout(aiTimer);aiTimer=null;}
function scheduleAI(){stopAI();if(view!=='battle'||paused||busy||blocked||$('dialog').open||profile.battle?.turn!==1||profile.battle.status!=='playing')return;aiTimer=setTimeout(()=>perform(()=>E.enemyStep(profile.battle),true),650);}
function wait(ms,token){return new Promise(resolve=>{let last=performance.now(),remaining=ms;function tick(now){if(token!==epoch){resolve(false);return;}if(!paused)remaining-=now-last;last=now;if(remaining<=0)resolve(true);else requestAnimationFrame(tick);}requestAnimationFrame(tick);});}
async function perform(action,enemy=false){
 if(busy||paused||blocked||view!=='battle'||(!enemy&&profile.battle.turn!==0))return;
 const s=profile.battle;const ok=action();
 if(!ok){
  render();
  const inv=s.events?.find(e=>e.type==='invalid');
  if(inv&&!fx.reduced()){for(const c of inv.cells)document.querySelector(`[data-cell="${c}"]`)?.classList.add('invalid-shake');fx.play(s.events);}
  toast(s.log[0]||'Hành động chưa sẵn sàng.');return;
 }
 cell=-1;busy=true;const token=epoch,events=s.events.slice();
 if(s.status==='won')E.reward(profile);
 if(!persist()){busy=false;render();return;}
 render();
 const waves=events.filter(e=>e.type==='match'),sw=events.find(e=>e.type==='swap');
 const skillClears=events.filter(e=>e.type==='skillClear'),specBlasts=events.filter(e=>e.type==='special'),crystals=events.filter(e=>e.type==='crystallize');
 if(!fx.reduced()){
  if(sw&&waves.length){
   const board=document.querySelector('.board');
   if(board){
    board.innerHTML=boardHTML(waves[0].board,true,-1,false,waves[0].specials);
    const [a,b]=sw.cells,elA=board.children[a],elB=board.children[b],dx=(b%8-a%8)*100,dy=(Math.floor(b/8)-Math.floor(a/8))*100;
    if(enemy){elA?.classList.add('ai-focus');elB?.classList.add('ai-focus');if(!await wait(120,token))return;}
    elA?.style.setProperty('--sx',dx+'%');elA?.style.setProperty('--sy',dy+'%');elA?.classList.add('swap-slide');
    elB?.style.setProperty('--sx',-dx+'%');elB?.style.setProperty('--sy',-dy+'%');elB?.classList.add('swap-slide');
    if(!await wait(95,token))return;
   }
  }
  if(skillClears.length){
   const board=document.querySelector('.board');
   if(board){
    for(const sc of skillClears){
     const rects=sc.cells.map(i=>{const el=board.children[i];el?.classList.add('skill-hit');return el?.getBoundingClientRect();}).filter(Boolean);
     fx.boardBlast(rects,sc.color||'#67ebd5',sc.clearType);
    }
    if(!await wait(130,token))return;
   }
  }
  for(const [wi,wave] of waves.entries()){
   if(token!==epoch||view!=='battle')break;
   const board=document.querySelector('.board');if(!board)break;
   board.innerHTML=boardHTML(wave.board,true,-1,false,wave.specials);
   if(wi===0&&specBlasts.length){
    for(const sp of specBlasts){
     const rects=sp.cells.map(i=>board.children[i]?.getBoundingClientRect()).filter(Boolean);
     fx.boardBlast(rects,sp.kind===3?'#ffe680':'#67ebd5',sp.kind);
    }
   }
   for(const i of wave.cells){
    const el=board.children[i];el?.classList.add('pop');
    const r=el?.getBoundingClientRect();if(r)fx.burst(r.x+r.width/2,r.y+r.height/2,TILES[wave.board[i]]?.color||'#67ebd5',6);
   }
   if(!await wait(175,token))return;
  }
 }
 if(token!==epoch)return;
 busy=false;render();
 if(!fx.reduced()){
  document.querySelectorAll('.tile').forEach(el=>el.classList.add('drop'));
  for(const cr of crystals){
   const el=document.querySelector(`[data-cell="${cr.cell}"]`);
   el?.classList.add('crystallize-pop');
   const r=el?.getBoundingClientRect();if(r)fx.burst(r.x+r.width/2,r.y+r.height/2,'#ffe680',14,'cross');
  }
 }
 fx.play(events);
 if(s.status!=='playing')showResult();else scheduleAI();
}
function showResult(){const s=profile.battle,m=MISSIONS[s.mission];stopAI();if(s.status==='won'){
 const r=s.receipt;modal(`<span class="eyebrow">NHIỆM VỤ HOÀN THÀNH</span><h2 class="victory">${m.id===11?'BÌNH MINH TRỞ LẠI.':'TÍN HIỆU ĐÃ SÁNG.'}</h2><p>${m.outro}</p><div class="brief-stats"><span>TÍN DỤNG<b>+${r?.credits||0} ◈</b></span><span>KINH NGHIỆM<b>+${r?.xp||0} XP</b></span></div>${m.id===11?ENDING.map(line=>dialogLine(line)).join(''):''}<div class="dialog-actions"><button class="primary" data-dialog="claim">${m.id===11?'Trở về thành phố':'Về trung tâm →'}</button></div>`,()=>{if(m.id===11)profile.endingSeen=true;profile.battle=null;persist();goHome();});
 }else modal('<span class="eyebrow">TÍN HIỆU GIÁN ĐOẠN</span><h2>Chúng ta vẫn còn cơ hội.</h2><p>Không mất tín dụng hoặc EXP đã có. Đổi thành viên, nâng module hoặc thử một hướng ghép khác.</p><div class="dialog-actions"><button class="primary" data-dialog="claim">Về trung tâm</button></div>',()=>{profile.battle=null;persist();goHome();});}
function goHome(){epoch++;busy=false;paused=false;stopAI();fx.stop();close();view='command';render();window.scrollTo(0,0);}
function resume(){if(!profile.battle)return;epoch++;busy=false;paused=false;view='battle';close();render();window.scrollTo(0,0);if(profile.battle.status!=='playing')showResult();else scheduleAI();}
const dialogLine=line=>{const [speaker,...words]=line.split('|');return `<div class="dialog-line"><b>${esc(speaker)}</b>${esc(words.join('|'))}</div>`;};
function launch(){if(blocked)return;if(profile.battle?.status==='playing'&&!confirm('Thay trận đang lưu bằng nhiệm vụ mới? Tiến trình chiến dịch đã hoàn thành vẫn được giữ.'))return;
 const m=MISSIONS[selected];modal(`<span class="eyebrow">TRUYỀN TIN / ${String(selected+1).padStart(2,'0')}</span><h2>${m.name}</h2>${m.dialogue.map(dialogLine).join('')}<p>${m.brief}</p><div class="dialog-actions"><button class="primary" data-dialog="claim">Bắt đầu trận →</button></div>`,()=>{profile.battle=E.newBattle(profile,selected);if(persist())resume();});}
function codex(){stopAI();modal(`<span class="eyebrow">LƯU TRỮ DƯ QUANG</span><h2>Những người ở lại</h2>${HEROES.map(h=>`<div class="codex-hero">${portrait(h.id)}<div><h3>${h.name} · ${h.title}</h3><p>${h.bio}</p><p><b>${h.hp} HP · ${h.attack} Công</b><br><b>Nội tại chính:</b> ${h.passive}<br><b>Nội tại dự bị:</b> ${h.subPassive}<br><b>Chi viện đổi người:</b> ${h.assist.name} (${h.assist.short})</p>${h.skills.map(k=>`<div class="skill-description"><b>${k.name} / ${k.cost} NL</b><br>${k.text}</div>`).join('')}</div></div>`).join('')}<h2 style="margin-top:30px">Varkhos</h2><p>Một kiến trúc sư máy móc đã mất quê hương, giờ giam những thế giới khác trong đêm bất biến. Varkhos mang một mặt nạ rỗng và điều khiển các khối dẫn độc lập; sức mạnh đến từ mạng lưới, không phải cổ vật đeo trên người.</p>`);}
function help(){stopAI();modal(`<span class="eyebrow">SỔ TAY CHIẾN THUẬT</span><h2>Mỗi nước đi đều có ý nghĩa.</h2><p>Chạm hai ô kề nhau hoặc vuốt để tạo bộ 3 cùng loại. Ghép 4 tạo <b>Ô Xung Tuyến (↔/↕)</b> quét cả hàng/cột và được thêm lượt; ghép 5 hoặc giao chữ L/T tạo <b>Lõi Siêu Tân Tinh (✦)</b> nổ vùng 3×3 (+18 ST, +6 NL, +6 Pin). Chuỗi rơi liên hoàn tăng +15% sát thương & hồi phục mỗi đợt.</p>${TILES.map(t=>`<div class="skill-description"><b>${t.name}</b> · ${t.help}</div>`).join('')}<p>Kỹ năng tiêu 10/18/28 năng lượng, tăng tiến theo Công của đội và kết thúc lượt. Tuyệt kỹ hồi sau 4 lượt người chơi. Đổi chỉ huy 1 lần mỗi lượt để kích hoạt đòn <b>Chi Viện Nhập Trường</b>; 2 thành viên dự bị vẫn đóng góp 50% nội tại phụ. Nâng Module lên <b>Bậc III</b> mở khóa Đặc tính Thức Tỉnh.</p><p>Phím mũi tên di chuyển trên bàn, Enter/Space chọn ô, 1/2/3 dùng kỹ năng, H gợi ý, P tạm dừng.</p><p>Tự lưu sau mỗi hành động đã giải quyết. Trận thắng chơi lại nhận 50% thưởng.</p>`);}
function settings(){stopAI();modal(`<span class="eyebrow">CẤU HÌNH TRẠM</span><h2>Dữ liệu & trải nghiệm</h2><div class="setting-row"><span>Âm thanh tổng hợp</span><button data-dialog="sound">${profile.settings.sound?'Đang bật':'Đang tắt'}</button></div><div class="setting-row"><span>Giảm chuyển động</span><button data-dialog="reduced">${profile.settings.reduced?'Đang bật':'Đang tắt'}</button></div><p>Bản lưu ver3 độc lập với v1/ver2. Không xóa dữ liệu trình duyệt nếu chưa xuất bản lưu. Dùng cùng trình duyệt và tên miền để chơi tiếp.</p>${blocked?'<p class="accent">Dữ liệu đang bị khóa do lỗi lưu. Xuất bản gốc trước khi tạo hành trình mới.</p>':''}<div class="dialog-actions"><button data-dialog="export">Xuất bản lưu ↓</button><button data-dialog="import">Nhập bản lưu ↑</button><input type="file" id="import-file" accept="application/json" hidden><button data-dialog="reset" class="danger">Hành trình mới</button></div>`);}
function exportSave(){let text;try{text=rawBlocked?(storage.getItem(Store.KEY)||Store.serialize(profile)):Store.serialize(profile);}catch{text=Store.serialize(profile);}const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='du-quang-ver3-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Đã tải bản lưu.');}
function hint(){if(view!=='battle'||busy||paused||profile.battle.turn||profile.battle.status!=='playing')return;const m=E.bestMove(profile.battle);if(m){for(const i of [m.a,m.b])document.querySelector(`[data-cell="${i}"]`)?.classList.add('hinted');toast('Hai ô phát sáng tạo được một nước hợp lệ.');}}
function selectCell(i){const s=profile.battle;if(!s||s.status!=='playing'||busy||paused||s.turn||blocked)return;if(cell<0){cell=i;}else if(cell===i)cell=-1;else if(E.adjacent(cell,i)){const from=cell;cell=-1;perform(()=>E.swap(s,from,i));return;}else cell=i;
 document.querySelectorAll('[data-cell]').forEach(el=>{el.classList.toggle('selected',+el.dataset.cell===cell);el.setAttribute('aria-selected',String(+el.dataset.cell===cell));});}
function togglePause(){if(view!=='battle')return;paused=!paused;document.body.classList.toggle('paused',paused);if(paused){stopAI();fx.stop();}if(!busy)render();if(!paused)scheduleAI();}
document.addEventListener('click',event=>{const button=event.target.closest('button');if(!button||button.disabled)return;if(button.dataset.cell!==undefined){if(performance.now()<ignoreClickUntil)return;selectCell(+button.dataset.cell);return;}const id=button.dataset.id,action=button.dataset.action,d=button.dataset.dialog;
 try{if(d){if(d==='claim'){const fn=dialogAction;close();fn?.();}else if(d==='sound'||d==='reduced'){profile.settings[d]=!profile.settings[d];if(!blocked)persist();render();settings();if(d==='sound')fx.tone();}else if(d==='export')exportSave();else if(d==='import')$('import-file').click();else if(d==='reset'&&confirm('Tạo hành trình mới? Bản lưu hiện tại sẽ được thay thế; hãy xuất bản lưu trước nếu cần giữ.')){epoch++;profile=E.newProfile();blocked=false;rawBlocked=false;selected=0;persist();goHome();}return;}
  if(action==='campaign')$('campaign')?.scrollIntoView({behavior:fx.reduced()?'instant':'smooth'});
  if(action==='jump')$(id)?.scrollIntoView({behavior:fx.reduced()?'instant':'smooth'});
  if(action==='team'){if(blocked)return;const at=profile.team.indexOf(id);if(at>=0){if(profile.team.length===1)throw Error('Cần ít nhất một anh hùng.');profile.team.splice(at,1);}else{if(profile.team.length===3)throw Error('Đội đã đủ 3 người. Bỏ chọn một người trước.');profile.team.push(id);}persist();render();}
  if(action==='mission'){selected=+id;render();$('campaign')?.scrollIntoView({block:'start'});}
  if(action==='launch')launch();if(action==='resume')resume();
  if(action==='buy'){const i=+id,m=MODULES[i],price=m.price[profile.modules[i]],charge=Math.min(price,profile.credits);modal(`<span class="eyebrow">XƯỞNG CỘNG HƯỞNG</span><h2>${m.name}</h2><p>${m.desc}</p><p class="accent">✦ ${m.awakened}</p><p>Giá ${price} ◈ · Thực trừ <b>${charge} ◈</b>. ${charge<price?'Phần thiếu được miễn.':''} Mua không tự lắp.</p><div class="dialog-actions"><button class="primary" data-dialog="claim">Xác nhận nâng cấp</button></div>`,()=>{E.purchase(profile,i);persist();render();toast('Đã nâng cấp. Chọn Lắp để mang module vào trận mới.');});}
  if(action==='equip'){E.equip(profile,+id);persist();render();}
  if(action==='switch'){if(E.switchHero(profile.battle,+id)){const ev=profile.battle.events.slice();persist();render();fx.play(ev);}}
  if(action==='cast')perform(()=>E.cast(profile.battle,+id));if(action==='hint')hint();if(action==='pause')togglePause();
 }catch(error){toast(error.message);}
});
document.addEventListener('change',async event=>{if(event.target.id!=='import-file')return;const file=event.target.files[0];if(!file)return;try{if(file.size>200000)throw Error('Bản lưu quá lớn.');const next=Store.deserialize(await file.text());if(!confirm('Thay tiến trình ver3 hiện có bằng bản lưu này?'))return;stopAI();epoch++;profile=next;blocked=false;rawBlocked=false;selected=profile.unlocked;if(persist())goHome();toast('Đã nhập bản lưu. Chọn Tiếp tục trận nếu có.');}catch(error){toast(error.message);}});
let pointerStart=null,ignoreClickUntil=0;
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-cell]');if(b)pointerStart={i:+b.dataset.cell,x:e.clientX,y:e.clientY};});
document.addEventListener('pointerup',e=>{if(!pointerStart)return;const start=pointerStart;pointerStart=null;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.hypot(dx,dy)<18)return;ignoreClickUntil=performance.now()+400;const next=start.i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):8*Math.sign(dy));if(E.adjacent(start.i,next)){cell=-1;perform(()=>E.swap(profile.battle,start.i,next));}});
document.addEventListener('pointercancel',()=>{pointerStart=null;});
document.addEventListener('keydown',e=>{if($('dialog').open||e.target.matches('input'))return;if(e.key.toLowerCase()==='p'){e.preventDefault();togglePause();return;}if(view!=='battle')return;if(['1','2','3'].includes(e.key)){perform(()=>E.cast(profile.battle,+e.key-1));return;}if(e.key.toLowerCase()==='h'){hint();return;}const b=e.target.closest('[data-cell]');if(b&&e.key.startsWith('Arrow')){e.preventDefault();const i=+b.dataset.cell,next=i+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key]||0);if(E.adjacent(i,next)){b.tabIndex=-1;const to=document.querySelector(`[data-cell="${next}"]`);to.tabIndex=0;to.focus();}}});
$('home').onclick=()=>{if(busy){toast('Hãy chờ giải quyết hành động rồi về trung tâm.');return;}if(!blocked)persist();goHome();};$('codex').onclick=codex;$('help').onclick=help;$('settings').onclick=settings;
$('close-dialog').onclick=()=>{close();scheduleAI();};$('dialog').addEventListener('close',scheduleAI);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='battle'&&!paused)togglePause();});
render();if(loaded.warning)toast(loaded.warning);
// Read-only diagnostics for reproducible browser verification; no mutation API.
window.Afterglow={state:()=>E.clone(profile),view:()=>view,paused:()=>paused,busy:()=>busy,effectCount:()=>fx.count()};
