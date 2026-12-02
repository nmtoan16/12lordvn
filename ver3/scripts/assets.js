import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {TILES,MISSIONS} from '../src/content.js';

const PALETTES={
 pulse:{'#':'#120b18',d:'#c44d29',m:'#ff9642',l:'#ffd27d',w:'#ffffff',a:'#ff5e57'},
 flux: {'#':'#081426',d:'#2b5fa8',m:'#5ca8ff',l:'#a8dcff',w:'#ffffff',a:'#67ebd5'},
 heart:{'#':'#1b0916',d:'#b83260',m:'#f46b94',l:'#ffb3c8',w:'#ffffff',a:'#ffe0eb'},
 shield:{'#':'#100b24',d:'#5e47b8',m:'#9c84f7',l:'#d3c6ff',w:'#ffffff',a:'#67ebd5'},
 cell: {'#':'#071b17',d:'#1f8a68',m:'#4ad9a6',l:'#9ef7d4',w:'#ffffff',a:'#fff275'},
 credit:{'#':'#1c1306',d:'#b87d1e',m:'#f4c44e',l:'#ffea94',w:'#ffffff',a:'#ff9b42'},
 star: {'#':'#071924',d:'#2488a8',m:'#56cfe1',l:'#adf3ff',w:'#ffffff',a:'#ffe680'}
};

const GRIDS={
 pulse:[
  '.......#####....',
  '......#llll#....',
  '.....#lwmml#....',
  '....#lwmmm#.....',
  '...#lwmmm#......',
  '..#lwmmmm#####..',
  '..#mmmmmmllll#..',
  '..#####mmlwml#..',
  '.....#mmmlwm#...',
  '....#mmmmlw#....',
  '....#mmmmmm#....',
  '...#dmmmm#......',
  '...#dmmm#.......',
  '..#ddmm#........',
  '..#dd#..........',
  '..###...........'
 ],
 flux:[
  '......####......',
  '.....#llll#.....',
  '....#lwmmml#....',
  '...#lwwmmmml#...',
  '..#lwmmmmmmmd#..',
  '..#lmmmaammmmd#.',
  '.#lmmmawwammmd#.',
  '.#mmmmawwammmmd#',
  '.#mmmmmaammmmmd#',
  '.#dmmmmmmmmmmdd#',
  '..#dmmmmmmmmdd#.',
  '..#ddmmmmmmdd#..',
  '...#ddmmmmdd#...',
  '....#ddmmdd#....',
  '.....#dddd#.....',
  '......####......'
 ],
 heart:[
  '................',
  '.#####....#####.',
  '#lllll#..#lllld#',
  '#lwwmml##lmmmmd#',
  '#lwwmmmmmmmmmdd#',
  '#lwmmmmmmmmmmdd#',
  '#mmmmmmmmmmmmdd#',
  '.#mmmmmmmmmmdd#.',
  '.#dmmmmmmmmmdd#.',
  '..#dmmmmmmmdd#..',
  '...#dmmmmmdd#...',
  '....#dmmmdd#....',
  '.....#dmdd#.....',
  '......#dd#......',
  '.......##.......',
  '................'
 ],
 shield:[
  '......####......',
  '..####llll####..',
  '.#llllwwwwllld#.',
  '.#lwmmmmmmmmmd#.',
  '.#lwmmawwammmd#.',
  '.#lmmmawwammmd#.',
  '.#mmmawwwwammd#.',
  '.#lmmmawwammmd#.',
  '.#dmmmawwammdd#.',
  '..#dmmmaammdd#..',
  '..#dmmmmmmmdd#..',
  '...#dmmmmmdd#...',
  '....#dmmmdd#....',
  '.....#dddd#.....',
  '......####......',
  '................'
 ],
 cell:[
  '.....######.....',
  '.....#lwwd#.....',
  '...###mmmm###...',
  '..#llllllllld#..',
  '..#lwmmmmmmmd#..',
  '..#lwmmwwmmmd#..',
  '..#lwmmawwmmd#..',
  '..#lmmwwwwmmd#..',
  '..#lmmmwmmmmd#..',
  '..#lmmwwmmmmd#..',
  '..#dmmmmmmmdd#..',
  '..#dllllllldd#..',
  '..#dmmmmmmmdd#..',
  '..#dddddddddd#..',
  '...##########...',
  '................'
 ],
 credit:[
  '....########....',
  '..##llllllll##..',
  '.#llwwmmmmmmld#.',
  '#lwwmmddddmmmmd#',
  '#lwmmddwwddmmmd#',
  '#lmmmdwwwwdmmmd#',
  '#lmmmdwmmwdmmmd#',
  '#mmmmdwwwwdmmdd#',
  '#mmmmdwmmwdmmdd#',
  '#dmmmdwwwwdmmdd#',
  '#dmmmddwwddmmdd#',
  '#ddmmmddddmmmdd#',
  '.#ddmmmmmmmmdd#.',
  '..##dddddddd##..',
  '....########....',
  '................'
 ],
 star:[
  '.......##.......',
  '......#lw#......',
  '......#lm#......',
  '.....#lwwm#.....',
  '.#####lwwm#####.',
  '#llllwwmmwwllld#',
  '.#dlwmmmmmmwmd#.',
  '..#dmmmmmmmmd#..',
  '...#lmmmmmmd#...',
  '..#lwmmmmmmmd#..',
  '.#lwmm####mmdd#.',
  '.#lmm#....#mdd#.',
  '.#dd#......#dd#.',
  '..##........##..',
  '................',
  '................'
 ]
};

function gridToSvg(rows,pal){
 assert.equal(rows.length,16);
 let rects='';
 for(let y=0;y<rows.length;y++){
  const r=rows[y];assert.equal(r.length,16,`Row ${y} length ${r.length}`);
  let x=0;
  while(x<16){
   const ch=r[x];
   if(ch==='.'){x++;continue;}
   let end=x+1;while(end<16&&r[end]===ch)end++;
   rects+=`<rect x="${x}" y="${y}" width="${end-x}" height="1" fill="${pal[ch]}"/>`;
   x=end;
  }
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
}

for(const t of TILES){
 await writeFile(`assets/${t.icon}.svg`,gridToSvg(GRIDS[t.icon],PALETTES[t.icon]));
}

for(const m of MISSIONS){
 const accent=['#67ebd5','#ff9642','#77e7bd','#b6a2fa'][m.id%4],boss=m.id===11;
 const visor=boss?'<rect x="7" y="4" width="2" height="6" fill="#fff7cc"/>':`<rect x="5" y="6" width="2" height="2" fill="${accent}"/><rect x="9" y="6" width="2" height="2" fill="${accent}"/>`;
 const crown=boss?'<rect x="4" y="1" width="2" height="3" fill="#ffb36c"/><rect x="7" y="0" width="2" height="3" fill="#ffb36c"/><rect x="10" y="1" width="2" height="3" fill="#ffb36c"/>':`<rect x="${3+(m.id%2)}" y="2" width="2" height="2" fill="${accent}"/><rect x="${11-(m.id%2)}" y="2" width="2" height="2" fill="${accent}"/>`;
 await writeFile(`assets/enemy-${m.id}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#091322"/>${crown}<rect x="4" y="3" width="8" height="7" fill="#182b42"/><rect x="5" y="4" width="6" height="5" fill="#294360"/>${visor}<rect x="3" y="10" width="10" height="5" fill="#142336"/><rect x="6" y="11" width="4" height="3" fill="${accent}"/></svg>`);
}
console.log('Generated 7 cartoon pixel-art tile SVGs + 12 pixel-art enemy crests.');
