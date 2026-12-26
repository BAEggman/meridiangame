// 판 풀이 찾기: node test/solve.cjs [판 이름…] — 가장 짧은 풀이, 켜지는 문장, 그 문장을 하나씩 끄면 정말 안 풀리는지
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of require('./src.cjs').map(f => f + '.js')) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f });
const want = process.argv.slice(2).filter(a => a[0] !== '-'), deep = process.argv.includes('--ban'), show = process.argv.includes('--show');
const draw = (L, s) => { const g = Array.from({ length: L.H }, () => Array(L.W).fill('· ')); const put = (c, x) => { g[Math.floor(c / L.W)][c % L.W] = x; };
  L.wall.forEach((w, i) => w && put(i, '██')); L.tubes.forEach((T, k) => { T.cells.forEach((c, i) => put(c, s.d[k][i] ? (T.k === '血' ? '● ' : T.k === '津' ? '○ ' : '◎ ') : T.tear[i] ? 'x ' : '= ')); if (T.pot >= 0) put(T.pot, '솥'); if (T.end >= 0) put(T.end, T.organ[0]); });
  if (L.sea >= 0) put(L.sea, '海'); s.p.forEach(c => put(c, '~~')); s.o.forEach(c => put(c, '瘀')); s.t.forEach((c, i) => put(c < 0 ? -1 - c : c, L.w[i])); if (s.me >= 0) put(s.me, '@ '); return g.map(r => r.join('')).join('\n'); };
for (const raw of HW.LEVELS) {
  if (want.length && !want.includes(raw.id)) continue;
  const L = HW.parse(raw), t = Date.now(), r = HW.solve(L, { max: +process.env.MAX || 3e6 });
  const p = r.path === null ? null : HW.play(L, r.path);
  console.log(`\n[${L.id}] ${L.name}  ${r.path === null ? (r.full ? '풀 수 없음' : '못 찾음(한도)') : r.path.length + '걸음'}  본 상태 ${r.seen}  ${Date.now() - t}ms`);
  if (show || r.path === null) console.log(draw(L, HW.start(L)));
  if (!p) continue;
  console.log('  ' + r.path + '\n  켜진 문장: ' + p.lit.join(' · ') + (p.bad.length ? '   꼴만: ' + p.bad.join(' · ') : ''));
  if (show) console.log(draw(L, p.s));
  if (deep) for (const s of p.lit) { if (s === '氣爲我') continue; const q = HW.solve(L, { ban: [s], max: +process.env.MAX || 3e6 }); console.log(`  ${s} 를 끄면: ${q.path === null ? (q.full ? '안 풀림' : '한도까지 못 찾음') : '풀림 ' + q.path.length + '걸음 ' + q.path}  (${q.seen})`); }
}
