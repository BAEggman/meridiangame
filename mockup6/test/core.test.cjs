// 규칙 검사: node test/core.test.cjs [sketchy 의 table.json]
//   처방과 혈을 한의학 덱의 사암 표(정본)와 맞대고, 마디 · 판정 · 단계가 약속대로인지 본다
const fs = require('fs'), path = require('path'), { SAAM, CORE } = require('./load.cjs')();
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const file = process.argv[2] || path.join(__dirname, '../../../sketchy/src/saam/table.json');
const { RX, WHO, STAGES, GOOD } = CORE;

// 1. 정본과 맞대기
if (fs.existsSync(file)) {
  const T = JSON.parse(fs.readFileSync(file, 'utf8')), yin = T.meridians.filter(m => m.yy === '陰'); eq(yin.length, 6, '음경 여섯');
  eq(SAAM.line.map(l => [l.han, l.m]), ['木', '火', '土', '金', '水'].map(e => { const id = T.lender['陰'][e]; return [T.meridians.find(m => m.id === id).ben, id]; }), '다섯 이름과 주인');
  eq(SAAM.foreign.map(l => l.han), ['木', '火', '土', '金', '水'].map(e => T.meridians.find(m => m.id === T.lender['陽'][e]).ben), '끼어드는 이름(양경 本穴)');
  for (const m of yin) { const o = SAAM.mer[m.id]; eq([o.han, o.ko, CORE.EL[o.el]], [m.hanja, m.ko, m.el], m.id); eq(o.pts.map(p => [p.han, p.ko]), T.elements.map(e => { const s = m.shu.find(x => x.el === e); return [s.hanja, s.ko]; }), m.id + ' 다섯 혈'); }
  for (const c of T.cells.filter(c => SAAM.mer[c.meridian])) {
    const x = RX[c.meridian + (c.ge === '正格' ? '+' : '-')], f = CORE.four(x); eq([f.bu.map(p => p.han), f.sa.map(p => p.han)], [[c.bu.other, c.bu.own], [c.xie.other, c.xie.own]], c.key); eq([CORE.EL[x.bu], CORE.EL[x.sa]], [c.bu.el, c.xie.el], c.key + ' 오행');
    eq(SAAM.say[x.key].map(s => s[0]).join(''), c.sentence.text, c.key + ' 문장');
    const flat = [...f.bu, ...f.sa]; for (const s of SAAM.say[x.key]) if (s.length > 1) eq(c.sentence.hits[flat[s[1]].han], s[0], c.key + ' 문장 속 ' + s[0]);
  }
} else ok(false, '사암 표를 못 찾음: ' + file);

// 2. 처방 열둘이 장단 둘
const beats = (key, lv) => { const b = CORE.rxBar(key, lv, 0, CORE.rnd(3)), me = b.notes.find(x => x.big).e8 / 2; return [-2, -1, 0, 1, 2].map(d => { const at = ((me + d) % 5 + 5) % 5; return b.notes.filter(x => Math.floor(x.e8 / 2) === at).map(x => x.kind).join(''); }).join(' '); };
for (const m of WHO) { eq(beats(m + '+', 0), 'RR LL B -- --', m + ' 정격은 사 보 나'); eq(beats(m + '-', 0), 'LL -- B RR --', m + ' 승격은 보 · 나 사'); }
for (const k of Object.keys(RX)) for (let s = 0; s < 30; s++) { const b = CORE.rxBar(k, 3, 0, CORE.rnd(s)), f = CORE.four(RX[k]); eq(b.notes.filter(x => x.kind === 'L').map(x => x.han).sort(), f.bu.map(p => p.han).sort(), k + ' 섞어도 보는 그대로'); eq(b.notes.filter(x => x.kind === 'R').map(x => x.han).sort(), f.sa.map(p => p.han).sort(), k + ' 섞어도 사는 그대로'); ok(b.ord.filter((e, i) => e !== i).length > 3, k + ' 차례가 섞였다'); eq(b.notes.length, 9, '음 아홉'); }

// 3. 첫째 판: 끼어든 이름은 정말 틀린 이름이고, 맞는 이름은 정말 맞다
for (let s = 0; s < 400; s++) for (const f of [0, 1, 2]) { const b = CORE.lineBar('', f, CORE.rnd(s * 7 + f)); eq(b.notes.filter(x => x.fake).length, f, '끼어든 수'); for (const x of b.notes) { const w = SAAM.line[x.e8 >> 1], right = x.e8 % 2 ? SAAM.mer[w.m] : w; ok((x.han === right.han) === (x.kind === 'A'), '맞는 이름만 친다 ' + x.ko); if (x.fake) eq(x.want.han, right.han, '본디 이름'); } }

// 4. 판마다의 마디
for (const st of STAGES) for (let s = 0; s < 20; s++) { const G = CORE.Game(st.id, { seed: s }), sec = G.len; ok(G.notes.every((x, i) => !i || x.t > G.notes[i - 1].t), '때 차례'); ok(sec > 25 && sec < 90, `${st.name} 길이 ${sec.toFixed(0)}초`); if (st.id === 'mix') { ok(new Set(G.bars.slice(0, 12).map(b => b.key)).size === 12 && new Set(G.bars.slice(12).map(b => b.key)).size === 12, '열두 처방이 두 바퀴'); ok(G.bars.every((b, i) => !i || i === 12 || b.key.slice(0, 2) !== G.bars[i - 1].key.slice(0, 2)), '같은 경이 잇달아 안 온다'); } if (st.g) ok(WHO.every(m => G.bars.filter(b => b.key === m + (st.g > 0 ? '+' : '-')).length === 4), '처방마다 네 번'); }

// 5. 판정
const run = (id, o, f) => { const G = CORE.Game(id, o), ev = []; for (let t = -1; t < G.len + 1; t += 1 / 120) { f(G, t); G.tick(t); ev.push(...G.take()); } return { G, ev }; };
const perfect = (G, t) => { for (const x of G.notes) if (!x.done && x.kind !== '-' && Math.abs(x.t - t) < 1 / 240 + 1e-6) G.hit(x.kind === 'R' ? 'R' : 'L', t); };
for (const st of STAGES) { const { G, ev } = run(st.id, { seed: 5 }, perfect); eq([G.miss, G.wrong, G.stray, G.right, G.stars()], [0, 0, 0, G.total, 3], st.name + ' 다 맞히면 별 셋'); ok(ev.filter(e => e.type === 'bar').length === G.bars.length && ev.filter(e => e.type === 'start').length === G.bars.length && G.over, '마디마다 시작과 끝'); if (st.g) ok(WHO.every(m => G.mem[m + (st.g > 0 ? '+' : '-')] === 3), '다 맞히면 셋째 단계'); if (st.id === 'mix') ok(Object.keys(RX).every(k => G.mem[k] === 4), '섞어 치기를 다 맞히면 넷째 단계'); }
{ const { G } = run('jg', { seed: 5 }, () => {}); eq([G.right, G.miss, G.stray, G.stars()], [0, G.total, 0, 0], '안 치면 0'); }
{ const { G } = run('jg', { seed: 5 }, (G, t) => { for (const x of G.notes) if (!x.done && Math.abs(x.t - t) < 1 / 240 + 1e-6) G.hit('L', t); }); ok(G.stars() === 0, `왼손으로 다 두드리면 못 넘는다 (${G.rate().toFixed(2)})`); }
{ const { G } = run('line', { seed: 5 }, (G, t) => { for (const x of G.notes) if (!x.done && Math.abs(x.t - t) < 1 / 240 + 1e-6) G.hit('L', t); }); ok(G.stars() === 0, `다섯 이름을 가리지 않고 다 치면 못 넘는다 (${G.rate().toFixed(2)})`); }
{ // 틀리면 같은 처방의 다음 마디에 색이 돌아온다
  let once = false; const { G, ev } = run('jg', { seed: 5 }, (G, t) => { const x = G.notes.find(q => !q.done && q.bar.i === 1 && q.kind === 'L'); if (!once && x && Math.abs(x.t - t) < 1 / 200) { once = true; G.hit('R', t); return; } perfect(G, t); }); eq(ev.filter(e => e.type === 'help').length, 1, '도움이 한 번 켜진다'); eq(G.bars.slice(0, 3).map(b => b.lv), [0, 1, 0], '다음 마디에 색'); eq(G.wrong, 1, '반대 손 하나'); }
{ const G = CORE.Game('jg', { seed: 1 }), b = G.notes.find(x => x.big); G.hit('L', b.t); eq(G.hit('R', b.t + .05), 'both', '두 손이면 덩'); const G2 = CORE.Game('warm', { seed: 1 }); eq(G2.hit('L', GOOD - .01), 'good', '조금 늦어도 맞음'); eq(G2.hit('L', .3), 'empty', '빈 데를 치면 아무 일도 없다'); }
console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지 모두 맞음`); process.exit(bad.length ? 1 : 0);
