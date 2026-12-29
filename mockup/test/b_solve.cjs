// 글도깨비의 밤: 네 단 모두 단서만으로 답이 하나인지, 그 답이 참인지, 단서 하나를 빼면 어떻게 되는지 본다
const fs = require('fs'), path = require('path'), vm = require('vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/b_core.js'), 'utf8'));
const D = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../games') + '/munjigi/data.json', 'utf8'));
let bad = 0; const no = m => { bad++; console.log('✗', m); };
// 책 이름이 자료와 같은가
Object.keys(GB.BOOK).forEach(n => { const bs = D.claims.filter(c => c.w === n).flatMap(c => c.lines).map(l => [l.book, l.bko]); const hit = bs.find(b => b[0] && (b[0] === GB.BOOK[n] || b[0].split(' ')[0] === GB.BOOK[n])); if (!hit) no('책이 자료에 없음 ' + n + ' ' + GB.BOOK[n]); else if (hit[1].split(' ')[0].replace(/ /g, '') !== GB.BKO[n]) no('독음 ' + n + ' ' + hit[1] + ' ' + GB.BKO[n]); });
for (const t of [1, 2, 3, 4]) {
  const T = GB.TIER[t], all = GB.solve(t, 50), truth = {}; T.cast.forEach(f => { truth[f] = f; });
  if (all.length !== 1) no(`단 ${t}: 답이 ${all.length}개`); if (!GB.ok(t, truth)) no(`단 ${t}: 참인 답이 단서에 안 맞음`);
  if (all.length && JSON.stringify(T.cast.map(f => all[0][f])) !== JSON.stringify(T.cast)) no(`단 ${t}: 하나뿐인 답이 참이 아님`);
  GB.LINES[t].forEach((l, i) => { if (l.by && !T.cast.includes(l.by)) no(`단 ${t}: 말한 이가 방에 없음 ${l.by}`); });
  const hatOnly = T.cast.filter(f => T.names.filter(n => GB.NAME[n].hat === GB.NAME[f].hat).length === 1);
  console.log(`단 ${t}: 도깨비 ${T.cast.length} · 이름 ${T.names.length} · 답 ${all.length}개 · 차림만으로 정해지는 이 ${hatOnly.join(' ') || '없음'} · 단서 하나를 빼면 답의 수: ${GB.LINES[t].map((l, i) => GB.solve(t, 200, i).length).join(' ')}`);
}
console.log(bad ? `틀림 ${bad}` : '모두 맞음'); process.exit(bad ? 1 : 0);
