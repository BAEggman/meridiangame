// 사암진법 규칙 · 자료 검사(화면 없이).   node test/core.test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const here = p => path.resolve(__dirname, p), rd = p => fs.readFileSync(here(p), 'utf8');
const box = vm.createContext({ console }); vm.runInContext(rd('../src/core.js'), box);
const SJ = box.SJ, DATA = JSON.parse(rd('../../kit/saam.json')), D = SJ.load(DATA);
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m); };

// ---------- 자료 ----------
eq(DATA.pts.length, 60, '오수혈 60'); eq(new Set(DATA.pts.map(p => p.han)).size, 60, '이름이 겹치지 않는다'); eq(DATA.mer.length, 12, '열두 경'); eq(DATA.rx.length, 24, '정격 · 승격 24');
DATA.mer.forEach(m => m.pts.forEach((i, k) => { const p = DATA.pts[i]; ok(p.m === m.id && p.pos === k && p.el === ((m.yy ? 3 : 0) + k) % 5, `${m.ko} ${p.ko}: 음경은 정혈이 목 · 양경은 정혈이 금에서 시작해 상생 차례`); }));
// 표의 네 혈이 원리와 같은가: 正格 = 어미를 보하고 관을 사한다 · 勝格 = 관을 보하고 자식을 사한다(본줄의 본혈 + 제 경의 그 오행 혈)
const bon = e => yy => { const m = DATA.mer.find(x => x.lend && x.el === e && x.yy === yy); return DATA.pts[m.pts.find(i => DATA.pts[i].el === e)]; };
DATA.rx.forEach(r => {
  const m = DATA.mer.find(x => x.id === r.m), own = e => DATA.pts[m.pts.find(i => DATA.pts[i].el === e)], E = k => (m.el + k) % 5, [a, b] = r.g > 0 ? [E(4), E(3)] : [E(3), E(1)];
  eq(r.p.map(i => DATA.pts[i].ko), [bon(a)(m.yy).ko, own(a).ko, bon(b)(m.yy).ko, own(b).ko], `${m.ko} ${r.g > 0 ? '정격' : '승격'}의 네 혈`);
  const seen = r.say.filter(s => s.length > 1).map(s => s[1]).sort(); eq(seen, [0, 1, 2, 3], `${m.ko} ${r.g > 0 ? '정격' : '승격'} 문장이 네 혈을 하나씩 가리킨다`);
});

// ---------- 판의 모양 ----------
const mod = (a, k) => ((a % k) + k) % k;
for (const N of SJ.NIGHTS) {
  const S = SJ.open(N.id, 11), rows = S.rows;
  eq(rows.length, S.side < 0 ? 5 : 6, N.id + ' 줄 수'); ok(rows.every((m, r) => r === 0 || S.el[r] >= S.el[r - 1]), N.id + ' 줄이 오행 차례'); eq(S.main.length, 5, N.id + ' 본줄 다섯');
  const shape = { 1: new Set(), '-1': new Set() };
  rows.forEach((m, r) => [1, -1].forEach(g => {
    const cs = SJ.cells(S, r, g), e = S.el[r]; ok(cs[0].bu && cs[1].bu && !cs[2].bu && !cs[3].bu, '보 둘 먼저'); ok(cs[1].r === r && cs[3].r === r, `${m}${g}: 두 침은 제 줄에`); ok(cs[0].r === S.main[cs[0].c] && cs[2].r === S.main[cs[2].c], `${m}${g}: 두 침은 본혈에`); ok(cs[0].c === cs[1].c && cs[2].c === cs[3].c, `${m}${g}: 두 칸씩 같은 오행`);
    shape[g].add([mod(cs[0].c - e, 5), mod(cs[2].c - e, 5)].join()); cs.forEach(c => ok(!SJ.wood(S, c.r, c.c), `${m}${g}: 풀 난 칸에는 안 놓는다`));
  }));
  eq([shape[1].size, shape[-1].size], [1, 1], N.id + ': 정격이 모두 한 모양 · 승격이 모두 한 모양'); eq([[...shape[1]][0], [...shape[-1]][0]], ['4,3', '3,1'], N.id + ': 정격 = 어미 · 관 / 승격 = 관 · 자식');
  if (S.side < 0) rows.forEach((m, r) => [1, -1].forEach(g => { const cs = SJ.cells(S, r, g); eq(cs.map(c => [mod(c.r - r, 5), mod(c.c - S.el[r], 5)]), g > 0 ? [[4, 4], [0, 4], [3, 3], [0, 3]] : [[3, 3], [0, 3], [1, 1], [0, 1]], `${m}${g}: 끝과 끝이 이어진 표에서 같은 모양`); }));
}
// 어디에도 안 쓰는 혈 14
{ const used = new Set([].concat(...DATA.rx.map(r => r.p))), S = SJ.open('yin', 1), T = SJ.open('yang', 1), P = SJ.open('pc', 1), E = SJ.open('te', 1), wood = new Set();
  [S, T, P, E].forEach(s => s.rows.forEach((m, r) => { for (let c = 0; c < 5; c++) if (SJ.wood(s, r, c)) wood.add(s.pt[r][c]); })); eq([...wood].sort((a, b) => a - b), DATA.pts.map((_, i) => i).filter(i => !used.has(i)), '풀 난 칸 = 정격 · 승격에 안 쓰는 혈'); eq(wood.size, 14, '열넷'); }

// ---------- 침 넷이 하는 일 ----------
const blank = id => { const S = SJ.clone(SJ.open(id, 3)); S.foes = []; S.marks = []; S.plan = [[], [], [], [], []]; S.g = S.rows.map(() => 0); return S; };
const foe = (S, id, kind, hp, r, c, go) => { const f = { id, kind, hp, go: go || 2, r, c }; S.foes.push(f); return f; };
{ // 폐 정격: 태백(비 · 토) 태연(폐 · 토) 보, 소부(심 · 화) 어제(폐 · 화) 사
  const S = blank('yin'), LU = S.rows.indexOf('LU'), SP = S.rows.indexOf('SP'), HT = S.rows.indexOf('HT'), KI = S.rows.indexOf('KI'); eq(SJ.cells(S, LU, 1).map(c => D.pts[c.pt].ko), ['태백', '태연', '소부', '어제'], '폐 정격');
  foe(S, 1, 1, 1, SP, 2); foe(S, 2, -1, 2, HT, 1); S.marks = [{ id: 9, kind: 1, hp: 1, go: 2, r: LU, c: 2 }];
  const ev = SJ.strike(S, LU, 1); eq(ev.map(e => e.t), ['block', 'push', 'hurt', 'tilt'], '솟을 자리를 막고 · 밀고 · 빼고 · 채운다'); eq([S.foes[0].r, S.foes[0].c], [LU, 2], '보한 자리의 사기는 자식 장부(금)의 줄로'); eq([S.foes[1].hp, S.g[LU], S.marks.length, S.acts, S.blocked], [1, 1, 0, 1, 1], '사한 자리의 사기는 한 눈 · 폐는 한 칸 찬다'); void KI; }
{ // 부딪침: 앞이 막혀 있으면 둘 다 한 눈
  const S = blank('yin'), SP = S.rows.indexOf('SP'), LU = S.rows.indexOf('LU'), a = foe(S, 1, 1, 2, SP, 2), KI = S.rows.indexOf('KI'); foe(S, 2, 1, 1, LU, 2); foe(S, 3, 1, 1, KI, 2);
  const ev = SJ.strike(S, LU, 1); eq(ev.map(e => e.t), ['bump', 'hurt', 'hurt', 'push', 'tilt'], '둘 다 밀리는데 앞에 선 것이 먼저 간다: 폐의 것이 신의 것과 부딪친다'); ok(a.r === LU && !S.foes.some(f => f.id === 2 || f.id === 3), '비켜난 자리로 비의 것이 들어온다'); eq(S.kills, 2, '둘 물리침'); }
{ // 하나라도 헛찌르면 장부가 안 움직이고, 맞은 침은 제 일을 한다
  const S = blank('yin'), LU = S.rows.indexOf('LU'), SP = S.rows.indexOf('SP'), HT = S.rows.indexOf('HT'); foe(S, 1, 1, 1, SP, 2); foe(S, 2, 1, 1, HT, 1); const ev = SJ.strike(S, LU, 1, [1, 1, 0, 1]); eq([ev.map(e => e.t), S.g[LU], S.foes.length], [['push'], 0, 2], '소부를 헛찌름: 심의 사기는 그대로 · 폐도 그대로'); }
{ // 찬 장부를 더 채우면(實實) · 빈 장부를 더 비우면(虛虛) 원기가 꺼진다
  const S = blank('yin'); S.g[0] = 1; const ev = SJ.strike(S, 0, 1); eq([ev[0].loss, S.lamps, S.g[0]], [1, 2, 1], '실실'); S.g[1] = -1; SJ.strike(S, 1, -1); eq([S.lamps, S.lost, S.acts], [1, 2, 0], '허허'); eq(SJ.strike(S, 2, 1), null, '한 경에 처방 둘까지'); }
{ // 사 침 둘은 본혈과 제 줄에 하나씩 든다. 기운이 다하면 물리친다
  const S = blank('yin'), LU = S.rows.indexOf('LU'), HT = S.rows.indexOf('HT'); foe(S, 1, -1, 2, HT, 1); foe(S, 2, 1, 1, LU, 1); const ev = SJ.strike(S, LU, 1); eq(ev.filter(e => e.t === 'hurt').map(e => [e.id, e.by, e.hp, e.dead]), [[1, 'xie', 1, false], [2, 'xie', 0, true]], '소부의 것과 어제의 것이 저마다 한 눈'); eq(S.foes.map(f => f.id), [1], '기운이 다한 것은 사라진다'); }
// ---------- 경이 끝날 때 ----------
{ // 솟을 자리에 누가 서 있으면 합쳐진다: 기운이 하나 늘고 셋을 넘지 않는다
  for (const [hp, want] of [[1, 2], [3, 3]]) { const S = blank('yin'); foe(S, 1, 1, hp, 0, 0); S.marks = [{ id: 7, kind: 1, hp: 2, go: 2, r: SJ.goal(S, 0, 2), c: 0 }]; const ev = SJ.end(S); eq([S.foes.length, S.foes[0].hp, ev.filter(e => e.t === 'merge').map(e => [e.id, e.from, e.hp])], [1, want, [[1, 7, want]]], `기운 ${hp} 인 것과 합쳐지면 ${want}`); }
  // 원기는 일이 벌어진 차례로 줄어든다(화면이 이 숫자대로 등불을 끈다)
  const S = blank('yin'); S.g[0] = 1; S.g[3] = 1; foe(S, 1, 1, 1, 0, 0); foe(S, 2, 1, 1, 3, 2); eq(SJ.end(S).filter(e => e.t === 'tilt').map(e => [e.r, e.loss, e.lamps]), [[0, 1, 2], [3, 1, 1]], '두 줄에서 하나씩 꺼지면 둘, 하나 차례로 남는다'); }
{ const S = blank('yin'); foe(S, 1, 1, 1, 0, 0); foe(S, 2, -1, 1, 0, 1); foe(S, 3, -1, 1, 3, 1); eq(SJ.forecast(S).map(x => [x.net, x.to, x.loss]), [[0, 0, 0], [0, 0, 0], [0, 0, 0], [-1, -1, 0], [0, 0, 0]], '미리 보기: 허와 실이 맞비긴다');
  S.plan = [[], [{ id: 8, kind: 1, hp: 1, go: 2, r: 4, c: 4 }], [], [], []]; const ev = SJ.end(S); eq(S.g, [0, 0, 0, -1, 0], '친다'); eq(S.foes.map(f => f.r), [2, 2, 0], '저마다 이기는 장부로(목 → 토, 금 → 목)'); eq([S.turn, S.acts, S.marks.length, ev.filter(e => e.t === 'move').length], [1, 2, 1, 3], '다음 경 · 처방 둘 · 솟을 자리'); SJ.end(S); ok(S.foes.some(f => f.id === 8), '솟는다'); }
{ const S = blank('yin'); S.g[2] = -1; foe(S, 1, -1, 1, 2, 0); foe(S, 2, -1, 1, 2, 1); eq(SJ.forecast(S)[2], { from: -1, net: -2, to: -1, loss: 2 }, '빈 데에 둘이 치면 둘을 잃는다'); SJ.end(S); eq([S.lamps, S.over], [1, ''], '원기 둘'); }
{ const S = blank('pc'), LR = S.rows.indexOf('LR'), KI = S.rows.indexOf('KI'), PC = S.rows.indexOf('PC'), HT = S.rows.indexOf('HT'); foe(S, 1, 1, 1, KI, 0); foe(S, 2, 1, 1, LR, 1, 1); SJ.end(S); eq(S.foes.map(f => f.r), [PC, PC], '심장으로 갈 사기는 심포로(이기는 쪽 신 → 심 · 자식 쪽 간 → 심)'); ok(HT !== PC, '심과 심포는 다른 줄'); }
{ const S = blank('te'), TE = S.rows.indexOf('TE'), SI = S.rows.indexOf('SI'), BL = S.rows.indexOf('BL'); foe(S, 1, 1, 1, BL, 0); foe(S, 2, 1, 1, TE, 1); SJ.end(S); eq(S.foes.map(f => f.r), [SI, S.rows.indexOf('LI')], '삼초의 밤: 방광 → 소장(본줄), 삼초 → 대장'); }
{ const S = blank('yin'); foe(S, 1, 1, 1, 0, 0); foe(S, 2, 1, 1, 2, 0); const ev = SJ.end(S), mv = ev.filter(e => e.t === 'move' || e.t === 'stay'); eq(mv.map(e => e.t), ['stay', 'move'], '갈 자리가 막혀 있으면 그대로 있다'); S.marks = [{ id: 7, kind: 1, hp: 1, go: 2, r: S.foes[0].r, c: S.foes[0].c }]; S.foes[0].hp = 3; S.foes[1].hp = 1; const T = SJ.clone(S); T.marks[0].r = 0; T.marks[0].c = 3; SJ.end(T); ok(T.foes.length === 3, '빈 자리에서는 솟는다'); }
{ const S = blank('yin'); for (let t = 0; t < 5; t++) { ok(!S.over, '아직 밤'); SJ.end(S); } eq([S.over, SJ.stars(S, true), SJ.stars(S, false)], ['win', [true, true, true], [true, true, false]], '다섯 경을 버티면 날이 샌다'); eq(SJ.end(S), null, '끝난 밤은 더 안 간다'); }
{ const S = blank('yin'); S.lamps = 1; S.g[0] = 1; foe(S, 1, 1, 1, 0, 0); SJ.end(S); eq([S.over, SJ.stars(S, true)], ['lose', [false, false, false]], '원기가 다 꺼지면 진다'); }
{ const S = SJ.open('te', 5), before = JSON.stringify(S), T = SJ.clone(S); SJ.strike(T, 0, 1); SJ.end(T); eq(JSON.stringify(S), before, '복사본을 굴려도 본판은 그대로(무르기)'); }

// ---------- 밤을 여는 셈 ----------
let slow = 0;
for (const N of SJ.NIGHTS) for (let seed = 1; seed <= 12; seed++) {
  const t0 = Date.now(), S = SJ.open(N.id, seed * 7777); slow = Math.max(slow, Date.now() - t0);
  ok(S.path && S.path.length === 5, `${N.id} ${seed}: 버티는 길이 남아 있다`); const T = SJ.clone(S); S.path.forEach(mv => { mv.forEach(([r, g]) => SJ.strike(T, r, g)); SJ.end(T); }); eq([T.over, T.lost], ['win', 0], `${N.id} ${seed}: 그 길로 가면 원기를 하나도 안 잃는다`);
  ok(S.foes.concat(...S.plan).every(f => !SJ.wood(S, f.r, f.c)), `${N.id} ${seed}: 풀 난 칸에서는 안 솟는다`); eq(JSON.stringify(SJ.open(N.id, seed * 7777).foes), JSON.stringify(S.foes), `${N.id} ${seed}: 같은 씨앗이면 같은 밤`);
}

// ---------- 화면에 쓰는 글 ----------
{ const app = rd('../src/app.js'), HAN = /[\u3400-\u9fff\uf900-\ufaff]/, C = vm.runInNewContext('(' + app.slice(app.indexOf('const CLASSIC = ') + 16, app.indexOf('};\nfunction classic') + 1) + ')'), src = rd('../src/index.tpl.html');
  Object.keys(C).forEach(k => { const q = C[k], h = Array.from(q.h).filter(c => HAN.test(c)).length; eq(Array.from(q.k.replace(/ /g, '')).length, h, `원문 ${k}: 글자 수와 독음 수`); eq(Array.from(q.book.replace(/ /g, '')).length, Array.from(q.bko.replace(/ /g, '')).length, `원문 ${k}: 책 이름의 독음 수`); });
  // Noto Serif KR 은 KS X 1001 의 한자만 있다: 거기에 없는 글자는 Noto Serif TC 를 부르는 줄에 들어 있어야 한다
  const kr = new TextDecoder('euc-kr'), has = new Set(); for (let a = 0xCA; a <= 0xFD; a++) for (let b = 0xA1; b <= 0xFE; b++) has.add(kr.decode(new Uint8Array([a, b])).normalize('NFC'));
  const extra = decodeURIComponent((src.match(/text=([%0-9A-F]+)/) || [])[1] || ''), all = new Set(Array.from(app + src + JSON.stringify(DATA) + rd('../src/icons.js')).filter(c => HAN.test(c))); const miss = [...all].filter(c => !has.has(c) && !extra.includes(c)); eq(miss, [], '글꼴에 없는 한자');
}
console.log(`core ok · 확인 ${n}개 · 밤 하나 여는 데 가장 오래 ${slow}ms`);
