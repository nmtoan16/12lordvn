import {test} from 'node:test';import assert from 'node:assert/strict';
import * as E from '../src/engine.js';import {HEROES,MISSIONS} from '../src/content.js';
test('100 seeded boards are stable and have legal adjacent moves',()=>{for(let seed=1;seed<=100;seed++){const s=E.newBattle(E.newProfile(),0,seed);assert.equal(E.matches(s.board).length,0);assert.ok(E.moves(s.board).length);assert.equal(s.board.length,64);}});
test('invalid swaps are inert; legal moves resolve and keep playable board',()=>{const s=E.newBattle(E.newProfile(),0,42),before=E.clone(s);assert.equal(E.swap(s,0,63),false);assert.deepEqual(s,before);const m=E.bestMove(s);assert.equal(E.swap(s,m.a,m.b),true);assert.equal(E.matches(s.board).length,0);assert.ok(E.moves(s.board).length);});
test('all 18 skills charge once, apply effects and reject insufficient mana',()=>{for(const hero of HEROES)for(let i=0;i<3;i++){const p=E.newProfile();p.team=[hero.id];const s=E.newBattle(p,0,12);s.player.mana=0;const old=E.clone(s);assert.equal(E.cast(s,i),false);assert.deepEqual(s,old);s.player.mana=40;s.player.hp=120;assert.equal(E.cast(s,i),true);assert.ok(s.player.mana<=40);assert.ok(s.enemy.hp<160||s.player.hp>120||s.player.shield>0||s.enemy.burn);}});
test('frozen equipment, max three, free shortfall and one-time reward',()=>{const p=E.newProfile();p.credits=0;for(let i=0;i<4;i++){assert.equal(E.purchase(p,i).charged,0);if(i<3)E.equip(p,i);}assert.throws(()=>E.equip(p,3));p.battle=E.newBattle(p,0,1);p.modules[0]=3;assert.equal(p.battle.tiers[0],1);p.battle.status='won';const r=E.reward(p),gold=p.credits;assert.ok(r.credits>0);assert.equal(E.reward(p),null);assert.equal(p.credits,gold);});
test('boss phase transitions and terminal states, all missions have a deterministic combat path',()=>{for(const m of MISSIONS){const p=E.newProfile();p.unlocked=11;p.xp=800;p.battle=E.newBattle(p,m.id,m.id+1);const s=p.battle;for(let n=0;n<600&&s.status==='playing';n++){if(s.turn)E.enemyStep(s);else if(s.player.mana>=10)E.cast(s,0);else{const move=E.bestMove(s);E.swap(s,move.a,move.b);}}assert.notEqual(s.status,'playing',m.name);assert.ok(s.player.hp>=0&&s.enemy.hp>=0);if(m.id===11)assert.ok(s.phase>=1);}});
test('match events emit exact per-cell gravity falls so untouched columns stay stationary',()=>{
 const s=E.newBattle(E.newProfile(),0,99);
 s.board=[...Array(64)].map((_,i)=>(i*2+Math.floor(i/8))%6);
 // Force a clean horizontal 3-match at row 2, cols 0..2 by swapping cell 18 (row 2, col 2) with cell 26 (row 3, col 2)
 s.board[16]=0;s.board[17]=0;s.board[18]=1;s.board[26]=0;
 // Ensure no accidental extra matches before swap
 s.board[19]=2;s.board[24]=3;s.board[25]=4;s.board[27]=5;s.board[10]=3;s.board[34]=4;
 assert.equal(E.swap(s,18,26),true);
 const firstWave=s.events.find(e=>e.type==='match');
 assert.ok(firstWave&&Array.isArray(firstWave.falls)&&firstWave.falls.length===64,'match event includes 64-cell falls array');
 assert.ok(Array.isArray(firstWave.postBoard)&&firstWave.postBoard.length===64,'match event includes postBoard snapshot');
 // Columns 3..7 were untouched in wave 1 -> falls must be 0
 for(let r=0;r<8;r++)for(let c=3;c<8;c++)assert.equal(firstWave.falls[r*8+c],0,`untouched cell (${r},${c}) must have fall=0`);
 // Rows 3..7 of cols 0..2 are below row 2 -> falls must be 0
 for(let r=3;r<8;r++)for(let c=0;c<3;c++)assert.equal(firstWave.falls[r*8+c],0,`cell below match (${r},${c}) must have fall=0`);
 // Rows 0..2 of cols 0..2 fell by 1 row
 for(let r=0;r<=2;r++)for(let c=0;c<3;c++)assert.equal(firstWave.falls[r*8+c],1,`cell above/at match (${r},${c}) must fall by 1`);
});
test('campaign map defines 12 stronghold nodes with valid routes and sequential unlock/replay progression',async()=>{
 const C=await import('../src/content.js');
 assert.ok(Array.isArray(C.MAP_NODES)&&C.MAP_NODES.length===12,'12 map nodes matching 12 missions');
 for(let i=0;i<12;i++){
  const n=C.MAP_NODES[i];
  assert.equal(n.id,i);
  assert.ok(n.x>=8&&n.x<=92&&n.y>=10&&n.y<=92,`node ${i} within safe map bounds`);
  if(i>0)assert.ok(Array.isArray(n.path)&&n.path.length>=2,`node ${i} has route waypoints from node ${i-1}`);
 }
 const p=E.newProfile();
 for(let i=0;i<12;i++){
  assert.equal(p.unlocked,i);
  if(i<11)assert.throws(()=>E.newBattle(p,i+1,1),'locked future mission must throw');
  p.battle=E.newBattle(p,i,10+i);p.battle.enemy.hp=0;p.battle.status='won';
  const r1=E.reward(p);assert.ok(r1.credits>0&&r1.xp>0);
  assert.ok(p.cleared.includes(i));
  assert.equal(p.unlocked,Math.min(11,i+1));
 }
 assert.equal(p.cleared.length,12);
 // Replay mission 0 yields 50% reward and keeps unlocked=11 and cleared unique
 p.battle=E.newBattle(p,0,99);p.battle.enemy.hp=0;p.battle.status='won';
 const rReplay=E.reward(p);
 assert.equal(rReplay.credits,50);assert.equal(rReplay.xp,35);
 assert.equal(p.unlocked,11);assert.equal(p.cleared.length,12);
});
