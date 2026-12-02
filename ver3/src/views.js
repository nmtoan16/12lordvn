import {HEROES,MISSIONS,MODULES,CHAPTERS,TILES,MAP_NODES} from './content.js';import {level,enemyIntent} from './engine.js';
export const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const icon=(name,alt='')=>`<img src="assets/${name}.svg" alt="${alt}">`;
export function portrait(id){const i=HEROES.findIndex(h=>h.id===id);return `<span class="portrait" role="img" aria-label="${HEROES[i].name}" style="--px:${i%3*50}%;--py:${Math.floor(i/3)*100}%"></span>`;}
export function enemyPortrait(id){const col=id%3,row=Math.floor(id/3);return `<span class="enemy-art" role="img" aria-label="${MISSIONS[id].enemy}" style="--ex:${col*50}%;--ey:${row*100/3}%;--eh:400%"></span>`;}
export const traitText=t=>({burn:'Đốt 8 HP ×3 lượt.',heal:'Hồi 40 HP.',shield:'Tạo lá chắn.',drain:'Rút 8 năng lượng.',stun:'Choáng một lượt.',reflect:'Phản lại 35% sát thương HP.',boss:'Sát thương mạnh, tạo khiên và hút năng lượng.'}[t]);

const lockSvg=`<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="1" width="6" height="4" fill="#8ea4b8"/><rect x="4" y="2" width="4" height="3" fill="#0b1628"/><rect x="2" y="5" width="8" height="6" fill="#d9a441"/><rect x="2" y="5" width="8" height="1" fill="#ffe680"/><rect x="5" y="7" width="2" height="2" fill="#0b1628"/></svg>`;
const swordSvg=`<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="1" width="2" height="2" fill="#fff"/><rect x="3" y="3" width="2" height="2" fill="#ffb36c"/><rect x="5" y="5" width="2" height="2" fill="#fff"/><rect x="7" y="7" width="2" height="2" fill="#ffb36c"/><rect x="9" y="9" width="2" height="2" fill="#c44d29"/><rect x="9" y="1" width="2" height="2" fill="#fff"/><rect x="7" y="3" width="2" height="2" fill="#ffb36c"/><rect x="3" y="7" width="2" height="2" fill="#ffb36c"/><rect x="1" y="9" width="2" height="2" fill="#c44d29"/></svg>`;
const checkSvg=`<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="9" y="2" width="2" height="2" fill="#67ebd5"/><rect x="7" y="4" width="2" height="2" fill="#67ebd5"/><rect x="5" y="6" width="2" height="2" fill="#fff"/><rect x="3" y="8" width="2" height="2" fill="#67ebd5"/><rect x="1" y="6" width="2" height="2" fill="#67ebd5"/></svg>`;
const crownSvg=`<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="3" width="2" height="6" fill="#ffb36c"/><rect x="5" y="1" width="2" height="8" fill="#ffe680"/><rect x="9" y="3" width="2" height="6" fill="#ffb36c"/><rect x="1" y="8" width="10" height="2" fill="#ff9642"/><rect x="5" y="5" width="2" height="2" fill="#fff"/></svg>`;

export function briefingInnerHTML(p,selected,blocked){
 const m=MISSIONS[selected],isCleared=p.cleared.includes(selected);
 return `<div class="brief-top">${enemyPortrait(selected)}<div class="brief-meta"><span class="eyebrow">KV ${String(selected+1).padStart(2,'0')} · ${MAP_NODES[selected].zone.toUpperCase()} · ${selected===11?'TRẬN CUỐI':isCleared?'CHƠI LẠI 50%':'MỤC TIÊU'}</span><h2>${m.name}</h2><p class="brief-desc">${m.brief}</p></div></div><div class="brief-stats"><span>ĐỐI THỦ<b>${m.hp} HP · ${m.attack} ⚔</b></span><span>THƯỞNG<b>${m.reward} ◈</b></span><span>DỮ LIỆU<b>${m.xp} XP</b></span></div><p class="passive">${m.id===11?'Ba khóa: dưới ⅔ và ⅓ HP, Varkhos tăng Công, nhận khiên và rút năng lượng của bạn.':'Giao thức: '+traitText(m.trait)} Đối thủ dùng kỹ năng khi có 18 năng lượng.</p><button class="primary" data-action="launch" ${blocked?'disabled':''}>Triển khai biệt đội →</button>${p.battle?.status==='playing'?'<p class="save-note">Trận đang lưu được giữ cho đến khi xác nhận triển khai trận khác.</p>':''}`;
}

export function campaignMapHTML(p,selected){
 const chapCounts=[0,1,2].map(c=>MISSIONS.filter(m=>m.chapter===c&&p.cleared.includes(m.id)).length);
 const curNode=MAP_NODES[selected]||MAP_NODES[0],pct=Math.round(p.cleared.length/12*100);
 const routes=MAP_NODES.slice(1).map(n=>{
  const pts=n.path.map(([x,y])=>`${x},${y}`).join(' ');
  const state=n.id<=p.unlocked?(p.cleared.includes(n.id-1)&&p.cleared.includes(n.id)?'cleared':'frontier'):'locked';
  const dots=n.id<=p.unlocked?n.path.slice(1,-1).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1" class="route-dot ${state}"/>`).join(''):'';
  return `<polyline points="${pts}" class="route-casing"/><polyline points="${pts}" class="route-line ${state}"/>${dots}`;
 }).join('');
 const pins=MISSIONS.map((m,i)=>{
  const n=MAP_NODES[i],locked=i>p.unlocked,cleared=p.cleared.includes(i),frontier=i===p.unlocked&&!cleared,boss=i===11;
  const stateCls=locked?'locked':cleared?'cleared':frontier?'frontier':'open';
  const badge=locked?lockSvg:boss?crownSvg:cleared?checkSvg:swordSvg;
  return `<button class="map-node ${stateCls} ${boss?'boss-node':''} ${i===selected?'selected':''} align-${n.align}" style="--nx:${n.x}%;--ny:${n.y}%" data-action="mission" data-id="${i}" title="${String(i+1).padStart(2,'0')}. ${m.name} — ${m.enemy} (${m.hp} HP)" aria-label="Khu vực ${i+1}: ${m.name} (${locked?'Đang phong tỏa':cleared?'Đã giải phóng':'Sẵn sàng'})" ${locked?'disabled':''}>${frontier?'<em class="quest-bang" aria-hidden="true">!</em>':''}<span class="node-pin">${badge}</span><span class="node-label"><b>${String(i+1).padStart(2,'0')}</b> ${n.zone}</span></button>`;
 }).join('');
 return `<div class="map-progress">
  <div class="map-chapters">${['HỒI I · BẾN CẢNG','HỒI II · NỘI ĐÔ','HỒI III · VÀNH ĐAI'].map((t,c)=>`<span class="chap-chip ${chapCounts[c]===4?'done':p.unlocked>=c*4?'active':''}"><b>${t}</b> <small>${chapCounts[c]}/4</small></span>`).join('')}</div>
  <div class="meter map-meter" role="progressbar" aria-valuemin="0" aria-valuemax="12" aria-valuenow="${p.cleared.length}" aria-label="Tiến độ giải phóng"><i style="--value:${pct}%"></i></div>
 </div>
 <div class="map-stage"><div class="world-map" id="world-map" role="region" aria-label="Bản đồ chiến dịch Sao Trầm">
  <img src="assets/map.png" alt="Bản đồ thành phố Sao Trầm" class="map-bg">
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="map-svg" aria-hidden="true">${routes}</svg>
  ${pins}
  <div class="map-walker" id="map-walker" style="--wx:${curNode.x}%;--wy:${curNode.y}%" aria-hidden="true"><i class="walker-arrow">▼</i><div class="walker-avatar">${portrait(p.team[0])}</div></div>
 </div></div>
 <div class="map-legend"><span><i class="dot cleared"></i> Đã giải phóng (${p.cleared.length})</span><span><i class="dot frontier"></i> Mục tiêu kế tiếp</span><span><i class="dot locked"></i> Đang phong tỏa</span></div>`;
}

export function command(p,selected,blocked,mobileTab='map'){
 const lv=level(p.xp),lead=HEROES.find(h=>h.id===p.team[0])||HEROES[0];
 const teamHp=lead.hp+(lv-1)*24,teamAtk=lead.attack+(lv-1)*2;
 return `<section class="hero"><div class="hero-copy"><span class="eyebrow">CHIẾN DỊCH 01 / ĐÊM CUỐI CÙNG</span><h1>GIỮ LẤY<br><em>BÌNH MINH.</em></h1><p>Thành phố đã quên màu nắng. Sáu người ở lại, một lời hứa chưa tắt. Mỗi nước đi của bạn là một cơ hội đưa tất cả trở về.</p><div class="actions"><button class="primary" data-action="campaign">Vào chiến dịch <span>↗</span></button></div><div class="hero-stats"><span><strong>06</strong>ANH HÙNG</span><span><strong>18</strong>KỸ NĂNG</span><span><strong>${String(p.cleared.length).padStart(2,'0')}/12</strong>KHU VỰC GIẢI PHÓNG</span></div></div><span class="hero-coordinate">SAO TRẦM // 04:58 // ĐÊM THỨ 109</span></section>
<div class="command" data-tab="${mobileTab}">
 ${p.battle?'<div class="resume-bar"><span class="resume-info">⚡ Đang có nhiệm vụ dở dang được lưu tự động</span><button class="ghost resume-btn" data-action="resume">Tiếp tục trận →</button></div>':''}
 <div class="loadout-strip" aria-label="Tóm tắt biên chế">
  <div class="loadout-group"><span class="eyebrow">BIÊN CHẾ HIỆN TẠI · CẤP ${lv}</span><strong>${teamHp} HP · ${teamAtk} CÔNG · ${p.credits.toLocaleString('vi-VN')} ◈</strong></div>
  <div class="loadout-pills">${p.team.map((id,idx)=>{const h=HEROES.find(x=>x.id===id);return `<span class="squad-pill ${idx===0?'leader':''}"><b>0${idx+1}</b> ${h.name} <small>${idx===0?'Chỉ huy':'Chi viện'}</small></span>`;}).join('')}</div>
  <div class="loadout-nav"><button data-action="campaign">Bản đồ</button><button data-action="jump" data-id="crew-sec">Đội hình</button><button data-action="jump" data-id="workshop-sec">Xưởng Module</button></div>
 </div>
 <div class="cmd-panel panel-map"><div class="campaign" id="campaign"><div class="map-col"><div class="section-head"><div><span class="eyebrow">BẢN ĐỒ HÀNH QUÂN SAO TRẦM</span><h2>Đường tới bình minh</h2></div><p>Đã mở ${p.unlocked+1}/12 khu vực</p></div>${campaignMapHTML(p,selected)}</div>
 <aside class="briefing" id="briefing-card">${briefingInnerHTML(p,selected,blocked)}</aside></div></div>
 <div class="cmd-panel panel-crew"><div class="section-head" id="crew-sec"><div><span class="eyebrow">CHỌN NHỮNG NGƯỜI ĐỒNG HÀNH</span><h2>Biệt đội của bạn</h2></div><p>${p.team.length}/3 · Cấp ${lv} · ${teamHp} HP · ${teamAtk} ⚔</p></div>
 <div class="crew">${HEROES.map(h=>{const idx=p.team.indexOf(h.id),sel=idx>=0;return `<button class="hero-card ${sel?'selected':''}" data-action="team" data-id="${h.id}" aria-pressed="${sel}" title="${h.passive} (${h.subPassive})"><span class="hero-art-box">${portrait(h.id)}</span>${sel?`<span class="mark">0${idx+1} · ${idx===0?'CHỈ HUY':'CHI VIỆN'}</span>`:''}<span class="card-label"><b>${h.name}</b><small>${h.title} / ${h.role}</small><small class="card-sub">${h.passive}</small><small class="card-assist">⚡ Chi viện: ${h.assist.short}</small></span></button>`;}).join('')}</div>
 <p class="hint-box">Chọn tối đa 3 người. Người đứng đầu (01) quyết định HP/Công và Nội tại chính; 2 thành viên dự bị (02, 03) đóng góp 50% Nội tại phụ và tung đòn Chi viện khi đổi Chỉ huy.</p></div>
 <div class="cmd-panel panel-modules"><div class="section-head" id="workshop-sec"><div><span class="eyebrow">XƯỞNG CỘNG HƯỞNG</span><h2>Module chiến thuật</h2></div><p>${p.equipped.length}/3 đang lắp · ${p.credits.toLocaleString('vi-VN')} ◈</p></div>
 <div class="module-list">${MODULES.map((x,i)=>{const tier=p.modules[i],eq=p.equipped.includes(i);return `<article class="module ${eq?'equipped':''} ${tier===3?'awakened':''}">${icon(x.icon)}<small>${eq?'ĐANG LẮP':'TRONG KHO'} · BẬC ${['0','I','II','III'][tier]}${tier===3?' ✦':''}</small><h3>${x.name}</h3><p>${x.desc}</p><p class="module-awaken">✦ ${x.awakened}</p><div class="actions"><button data-action="buy" data-id="${i}" ${tier>=3||blocked?'disabled':''}>${tier>=3?'Tối đa':`Nâng · ${x.price[tier]} ◈`}</button><button data-action="equip" data-id="${i}" ${!tier||blocked?'disabled':''}>${eq?'Tháo':'Lắp'}</button></div></article>`;}).join('')}</div>
 <p class="hint-box">Có thể mua khi thiếu tín dụng: trừ tối đa số đang có, phần thiếu được miễn. Nâng lên Bậc III mở khóa Đặc tính Thức Tỉnh trong chiến đấu.</p></div>
 <nav class="mobile-tabs" aria-label="Điều hướng trạm chỉ huy">
  <button type="button" class="${mobileTab==='map'?'active':''}" data-action="mob-tab" data-id="map">${icon('star')}<span>Chiến dịch</span></button>
  <button type="button" class="${mobileTab==='crew'?'active':''}" data-action="mob-tab" data-id="crew">${icon('shield')}<span>Biệt đội (${p.team.length}/3)</span></button>
  <button type="button" class="${mobileTab==='modules'?'active':''}" data-action="mob-tab" data-id="modules">${icon('flux')}<span>Module (${p.equipped.length}/3)</span></button>
 </nav>
</div>`;
}
const bar=(value,max,cls='',label='')=>`<div class="meter ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" aria-label="${label||(cls==='mana'?'Năng lượng':cls==='shield'?'Lá chắn':cls==='battery'?'Pin hỗ trợ':'Sinh lực')}"><i style="--value:${Math.min(100,Math.max(0,value/max*100))}%"></i></div>`;
const effects=(f,isPlayer=false,s=null)=>{
 const badges=[];
 if(f.burn)badges.push(`<span class="status-pill burn">Đốt ×${f.burn}</span>`);
 if(f.stun)badges.push(`<span class="status-pill stun">Choáng ×${f.stun}</span>`);
 if(f.reflect)badges.push(`<span class="status-pill reflect">Phản ×${f.reflect}</span>`);
 if(isPlayer&&s&&s.loadout.includes(3)&&s.tiers[3]===3&&!s.seedSaved)badges.push(`<span class="status-pill seed">✦ Cấp Cứu</span>`);
 return badges.join('')||`<span class="status-idle">Trạng thái ổn định</span>`;
};
export function tileLabel(t,row,col,spec=0){
 const specLabel=spec===1?' (Ô Xung Ngang)':spec===2?' (Ô Xung Dọc)':spec===3?' (Lõi Siêu Tân Tinh)':'';
 return `Hàng ${row+1}, cột ${col+1}: ${TILES[t].name}${specLabel}`;
}
export function boardHTML(board,disabled=false,selected=-1,drop=false,specials=null){
 return board.map((t,i)=>{
  const spec=specials?.[i]||0,specCls=spec?`special special-${spec}`:'',specBadge=spec?`<em class="spec-badge" aria-hidden="true">${['','↔','↕','✦'][spec]}</em>`:'';
  return `<button class="tile ${i===selected?'selected':''} ${drop?'drop':''} ${specCls}" data-tile-type="${t}" data-spec="${spec}" style="--tile:${TILES[t].color};--row:${Math.floor(i/8)}" data-cell="${i}" role="gridcell" aria-label="${tileLabel(t,Math.floor(i/8),i%8,spec)}" aria-selected="${i===selected}" tabindex="${i===0?'0':'-1'}" ${disabled?'disabled':''}>${icon(TILES[t].icon)}${specBadge}</button>`;
 }).join('');
}
export function playerStatsHTML(s,busy,paused){
 const h=HEROES.find(x=>x.id===s.team[s.active]),p=s.player,bench=s.team.filter((_,i)=>i!==s.active).map(id=>HEROES.find(x=>x.id===id));
 return `<span class="tag">${h.role} · ⚔ ${p.attack}</span><h3>${h.name}</h3>
 <div class="health-head"><span>SINH LỰC</span><b>${p.hp}/${p.maxHp}</b></div>${bar(p.hp,p.maxHp,'','Sinh lực')}
 <div class="mana"><div class="health-head"><span>NĂNG LƯỢNG</span><b>${p.mana}/40</b></div>${bar(p.mana,40,'mana','Năng lượng')}</div>
 <div class="sub-meters">
  <div><div class="health-head"><span>◇ KHIÊN</span><b>${p.shield}</b></div>${bar(p.shield,100,'shield','Lá chắn')}</div>
  <div class="${p.battery<=24?'low-battery':''}"><div class="health-head"><span>▰ PIN</span><b>${p.battery}</b></div>${bar(p.battery,160,'battery','Pin hỗ trợ')}</div>
 </div>
 <div class="resources"><span>◇ <b>${p.shield}</b> khiên</span><span>▰ <b>${p.battery}</b> pin</span><span>◈ <b>+${s.loot}</b></span></div>
 <div class="effects">${effects(p,true,s)}</div>
 <div class="crew-switch">${s.team.map((id,i)=>{const ch=HEROES.find(x=>x.id===id);return `<button class="${i===s.active?'active':''}" data-action="switch" data-id="${i}" title="${i===s.active?ch.name+' (Đang chỉ huy)':`Đổi sang ${ch.name} · Chi viện: ${ch.assist.short}`}" aria-label="Đổi chỉ huy sang ${id}" ${busy||paused||s.turn||s.switched||s.status!=='playing'?'disabled':''}>${portrait(id)}<small class="switch-tag">${i===s.active?'★':s.switched?'·':'⚡'}</small></button>`;}).join('')}</div>
 <p class="passive"><b>Nội tại:</b> ${h.passive}${bench.length?`<br><b>Chi viện:</b> ${bench.map(b=>`${b.name} (${b.subPassive.replace('Dự bị: ','')})`).join(' · ')}`:''}<br><small>Đổi chỉ huy 1 lần/lượt để kích hoạt kỹ năng Chi Viện.</small></p>
 <div class="journal"><h4>MODULE ĐANG HIỆU LỰC</h4><ul>${s.loadout.map(i=>`<li>${MODULES[i].name} ${['','I','II','III'][s.tiers[i]]}${s.tiers[i]===3?' ✦':''}</li>`).join('')||'<li>Không có module. Thu tài nguyên để tự tạo lợi thế.</li>'}</ul></div>`;
}
export function enemyStatsHTML(s){
 const m=MISSIONS[s.mission],e=s.enemy,intent=enemyIntent(s);
 return `<span class="tag">${m.id===11?'KHÓA BÌNH MINH':'HẮC ĐIỆN'}</span><h3 title="${m.enemy}">${m.enemy}</h3>
 <div class="health-head"><span>SINH LỰC</span><b>${e.hp}/${e.maxHp}</b></div>${bar(e.hp,e.maxHp,'','Sinh lực đối thủ')}
 <div class="mana"><div class="health-head"><span>NĂNG LƯỢNG</span><b>${e.mana}/40</b></div>${bar(e.mana,40,'mana','Năng lượng đối thủ')}</div>
 <div class="sub-meters">
  <div><div class="health-head"><span>◇ KHIÊN</span><b>${e.shield}</b></div>${bar(e.shield,100,'shield','Lá chắn đối thủ')}</div>
  <div><div class="health-head"><span>⚔ CÔNG</span><b>${e.attack}</b></div>${bar(e.attack,25,'attack','Sức công đối thủ')}</div>
 </div>
 <div class="resources"><span>◇ <b>${e.shield}</b> khiên</span><span>⚡ <b>${e.attack}</b> Công</span></div>
 <div class="effects">${effects(e)}</div>
 ${m.id===11?`<div class="boss-phases" aria-label="Khóa ${s.phase} trên 3">${[1,2,3].map(i=>`<span class="${i<=s.phase?'on':''}"></span>`).join('')}</div>`:''}
 <div class="enemy-intent ${intent.ready?'intent-ready':''}"><b>${intent.ready?'⚠ SẮP RA CHIÊU':'⚡ '+e.mana+'/18 NL'}</b> · ${traitText(m.trait)}</div>
 <div class="journal"><h4>NHẬT KÝ GIAO TRANH</h4><ul>${s.log.slice(0,6).map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>`;
}
export function boardHeadHTML(s,paused){
 const specialCount=(s.specials||[]).filter(x=>x>0).length;
 return `<span class="turn ${s.turn?'enemy-turn':''}" role="status">${paused?'ĐÃ TẠM DỪNG':s.status==='won'?'CHIẾN THẮNG':s.status==='lost'?'TÍN HIỆU THẤT BẠI':s.turn?'LƯỢT ĐỐI THỦ':'ĐẾN LƯỢT BẠN'}</span><span>LƯỢT ${String(s.round).padStart(2,'0')}${s.chain>1?' · CHUỖI ×'+s.chain:''}${specialCount?` · ✦${specialCount} QUÁ TẢI`:''}</span>`;
}
export function skillListHTML(s,busy,paused){
 const h=HEROES.find(x=>x.id===s.team[s.active]),hi=HEROES.indexOf(h),p=s.player;
 return h.skills.map((k,i)=>{const cd=i===2?s.cooldowns[hi]:0,ready=!cd&&p.mana>=k.cost;return `<button class="skill ${ready?'ready':''}" style="--ready:${Math.min(100,Math.floor(p.mana/k.cost*100))}%" data-action="cast" data-id="${i}" title="${k.text}" ${busy||paused||s.turn||s.status!=='playing'||!ready?'disabled':''}><small class="skill-number">${i+1}</small><span>⚡${k.cost} NL</span><strong>${k.name}</strong><small class="skill-desc">${cd?'CD '+cd+' lượt':(k.short||'KÍCH HOẠT')}</small></button>`;}).join('');
}
export function battleView(s,busy,paused){
 const h=HEROES.find(x=>x.id===s.team[s.active]),m=MISSIONS[s.mission],p=s.player,e=s.enemy;
 return `<section class="battle" data-mission="${s.mission}"><div class="battle-title"><div><span class="eyebrow">${CHAPTERS[m.chapter]} · KV ${String(m.id+1).padStart(2,'0')}</span><h2>${m.name}</h2></div><div class="tools"><button data-action="tactical-log" class="mob-only-btn">Chi tiết</button><button data-action="hint">Gợi ý [H]</button><button data-action="pause" id="pause-btn">${paused?'Tiếp tục':'Tạm dừng'}</button></div></div><div class="arena">
<aside class="fighter player ${p.shield>0?'shielded':''} ${p.burn>0?'burning':''}" id="player" data-hero="${h.id}">${portrait(h.id)}<div class="fighter-stats">${playerStatsHTML(s,busy,paused)}</div></aside>
<div class="board-column">
 <div class="board-head">${boardHeadHTML(s,paused)}</div>
 <div class="board-stage"><div class="board-shell"><div class="board" role="grid" aria-label="Sàn đấu 8 hàng 8 cột">${boardHTML(s.board,busy||paused||s.turn===1||s.status!=='playing',-1,false,s.specials)}</div></div></div>
 <p class="board-caption">Ghép 3 để thu · Ghép 4 tạo <b>Ô Xung Tuyến (↔/↕)</b> · Ghép 5/L-T tạo <b>Lõi Siêu Tân Tinh (✦)</b></p>
 <div class="skill-list">${skillListHTML(s,busy,paused)}</div>
 <div class="mobile-feed" aria-live="polite"><span id="mobile-feed-text">${esc(s.log[0]||'Sẵn sàng chiến đấu.')}</span></div>
 <div class="legend">${TILES.map(t=>`<span title="${t.help}">${icon(t.icon)}${t.short}</span>`).join('')}</div>
</div>
<aside class="fighter enemy ${e.shield>0?'shielded':''} ${e.burn>0?'burning':''}" id="enemy">${enemyPortrait(m.id)}<div class="fighter-stats">${enemyStatsHTML(s)}</div></aside></div></section>`;
}
