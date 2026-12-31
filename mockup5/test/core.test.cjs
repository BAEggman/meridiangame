// 자료와 규칙 검사(화면 없이): node test/core.test.cjs
const fs = require('fs'), path = require('path'), { DATA, CORE } = require('./load.cjs').load(), { EL, ORG, ORDER, RX, BEN, STAGE, rel, line } = DATA, { K } = CORE;
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) bad.push(m); }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`), near = (a, b, m) => ok(Math.abs(a - b) < 1e-6, `${m}: ${a} ≠ ${b}`);

// ---------- 처방: 덱의 정본(sketchy src/saam/table.json)과 견준다. 그 저장소가 곁에 없으면 이 부분만 건너뛴다 ----------
const TB = process.env.SAAM || path.join(__dirname, '../../../sketchy/src/saam/table.json'), S5 = '木火土金水', KO = { 肺: '폐', 脾: '비', 心: '심', 腎: '신', 心包: '심포', 肝: '간' };
if (fs.existsSync(TB)) {
  const T = JSON.parse(fs.readFileSync(TB, 'utf8')), cells = T.cells.filter(c => ORDER.includes(c.meridian) && (c.ge === '正格' || c.ge === '勝格')); eq(cells.length, 12, '정본의 음경 처방 수');
  for (const c of cells) { const k = c.meridian + (c.ge === '正格' ? '+' : '-'), r = RX[k]; eq([S5[r.bu], r.ben[0].han, r.own[0].han, S5[r.xi], r.ben[1].han, r.own[1].han], [c.bu.el, c.bu.other, c.bu.own, c.xie.el, c.xie.other, c.xie.own], c.key); if (c.song && c.song.line) eq(line(k), c.song.line, c.key + ' 노래'); const m = ORG[c.meridian]; eq([rel(m.el, r.bu).han, rel(m.el, r.xi).han], [c.bu.rel, c.xie.rel], c.key + ' 관계'); }
} else console.log('  (정본이 곁에 없어 노래 견주기는 건너뜀)');
// 손으로 적어 둔 표: 보 둘 · 사 둘
const HAND = { 'LU+': '太白太淵少府魚際', 'LU-': '少府魚際陰谷尺澤', 'SP+': '少府大都大敦隱白', 'SP-': '大敦隱白經渠商丘', 'HT+': '大敦少衝陰谷少海', 'HT-': '陰谷少海太白神門', 'KI+': '經渠復溜太白太谿', 'KI-': '太白太谿大敦湧泉', 'PC+': '大敦中衝陰谷曲澤', 'PC-': '陰谷曲澤太白大陵', 'LR+': '陰谷曲泉經渠中封', 'LR-': '經渠中封少府行間' };
eq(Object.keys(RX).sort(), Object.keys(HAND).sort(), '처방 열둘'); for (const k in HAND) { const r = RX[k]; eq(r.ben[0].han + r.own[0].han + r.ben[1].han + r.own[1].han, HAND[k], k); }
// 모양 둘: 正格 한 칸 뒤 채움 두 칸 뒤 쏟음 · 勝格 두 칸 뒤 채움 한 칸 앞 쏟음
for (const k in RX) { const r = RX[k], e = ORG[r.org].el, d = x => (x - e + 5) % 5; eq([d(r.bu), d(r.xi)], r.g > 0 ? [4, 3] : [3, 1], k + ' 모양'); eq([r.own[0].han, r.own[1].han], [ORG[r.org].pts[r.bu].han, ORG[r.org].pts[r.xi].han], k + ' 제 혈은 그 오행 혈'); eq([r.ben[0].han, r.ben[1].han], [BEN[r.bu].han, BEN[r.xi].han], k + ' 본혈'); }
for (const o of ORDER) eq(RX[o + '+'].xi, RX[o + '-'].bu, o + ' 正格에서 쏟는 자리를 勝格에서 채운다');
eq(BEN.map(b => b.han).join(), '大敦,少府,太白,經渠,陰谷', '본혈 다섯'); eq(EL.map(e => e.han).join(''), S5, '오행 차례'); for (const o of ORDER) eq(ORG[o].ko, KO[ORG[o].han], o + ' 이름');
eq([STAGE.jung.own.length, STAGE.seung.own.length, STAGE.all.own.length], [10, 10, 18], '판마다 제 혈 가짓수'); eq([STAGE.jung.rx.length, STAGE.seung.rx.length, STAGE.all.rx.length], [5, 5, 12], '판마다 처방 가짓수');
for (const s of [STAGE.jung, STAGE.seung]) for (let e = 0; e < 5; e++) eq(s.own.filter(x => x.e === e).length, 2, s.k + ' 자리마다 제 혈 둘');

// ---------- 규칙 ----------
{ // 뽑기 · 합치기 · 산통
  const S = CORE.run({ seed: 5, script: [2, 2, 2, 1], hold: true, first: 'LU+' }); eq([S.coins, S.price()], [K.start, K.price], '처음 엽전과 값'); for (let i = 0; i < 4; i++) S.pull(); eq(S.ben, [0, 1, 3, 0, 0], '정해 둔 첫 뽑기'); eq(S.coins, K.start - 4 * K.price, '값을 치른다'); eq(S.goal(), 'LU+', '첫 처방'); ok(S.merge(1) === null, '하나로는 못 합친다'); const g = S.merge(2); eq([g.what, g.list], ['own', [{ e: 2, org: 'LU' }]], '태백 셋이 태연이 된다(첫 연습)'); eq(S.ben[2], 0, '셋을 쓴다'); eq(S.have('LU+'), [false, true, true, false], '가진 것'); S.coins = 0; ok(S.pull() === null && S.stick() === null, '돈이 없으면 못 뽑는다');
}
{ // 합치면 같은 오행의 제 혈만 나온다 · 기다리는 처방 쪽으로 기운다
  const cnt = {}; let same = 0; for (let i = 0; i < 400; i++) { const S = CORE.run({ seed: i + 1, stage: 'all' }), e = i % 5; S.ben[e] = 3; const g = S.merge(e).list[0]; same += g.e === e; } eq(same, 400, '같은 오행');
  let hit = 0; for (let i = 0; i < 400; i++) { const S = CORE.run({ seed: i + 1 }), r = RX[S.goal()]; S.ben[r.bu] = 3; hit += S.merge(r.bu).list[0].org === r.org; } ok(hit > 250 && hit < 340, '기다리는 처방의 혈이 더 잘 나온다(둘에 하나보다 많이): ' + hit);
}
{ // 처방 놓기: 네 독을 하나씩 쓴다 · 별이 쌓인다 · 다섯까지
  const S = CORE.run({ seed: 9 }), fill = () => { const r = RX['LU+']; S.ben[r.bu]++; S.ben[r.xi]++; S.own['LU' + r.bu] = (S.own['LU' + r.bu] || 0) + 1; S.own['LU' + r.xi] = (S.own['LU' + r.xi] || 0) + 1; }; ok(!S.craft('LU+', 1), '독이 없으면 못 놓는다'); fill(); ok(S.ready('LU+') && !S.ready('LU-'), '다 모였다'); ok(S.craft('LU+', 2), '놓는다'); eq([S.ben, S.own.LU2, S.own.LU1], [[0, 0, 0, 0, 0], 0, 0], '네 독을 쓴다'); eq([S.star('LU+'), S.fill, S.spill], [2, [0, 0, 1, 0, 0], [0, 1, 0, 0, 0]], '별 · 채운 자리 · 쏟은 자리'); fill(); S.craft('LU+', 3); fill(); S.craft('LU+', 3); eq(S.star('LU+'), 5, '별은 다섯까지');
}
{ // 큰 도깨비: 처방이 없으면 껍질, 놓으면 벗겨진다. 미리 놓아 두어도 벗겨진다
  const go = pre => { const S = CORE.run({ seed: 4, first: 'HT+' }); const r = RX['HT+'], fill = () => { S.ben[r.bu]++; S.ben[r.xi]++; S.own['HT' + r.bu] = 1; S.own['HT' + r.xi] = 1; }; if (pre) { fill(); S.craft('HT+', 1); } let b = null, cured = 0; for (let i = 0; i < 1800 && !S.over; i++) { S.step(1 / 30); for (const e of S.take()) { if (e.t === 'boss' && !b) b = { k: e.k, t: S.t, f: S.foes.find(f => f.uid === e.f) }; if (e.t === 'cure') cured = cured || S.t; } if (b && !pre && !cured && S.t > b.t + 6) { ok(b.f.shut, '처방 없이는 껍질이 안 벗겨진다'); fill(); S.craft('HT+', 1); } if (cured) break; } return { b, cured }; };
  const a = go(false), c = go(true); eq(a.b.k, 'HT+', '첫 큰 도깨비'); ok(a.cured > a.b.t + 6, '놓으면 벗겨진다'); ok(c.cured > c.b.t && c.cured < c.b.t + 2.5, '미리 놓아 두면 곧 벗겨진다: ' + (c.cured - c.b.t));
}
{ // 물결 · 큰 도깨비의 차례 · 이기고 짐
  const S = CORE.run({ seed: 2, stage: 'all' }); eq([S.plan.length, S.plan.map(p => p.wave)], [6, [1, 3, 5, 7, 9, 11]], '큰 도깨비 여섯'); eq(new Set(S.plan.map(p => p.k)).size, 6, '모두 다르다'); while (!S.over && S.t < 900) { S.step(1 / 20); S.take(); } ok(S.over && !S.won, '아무것도 안 하면 진다'); ok(S.count() >= K.cap, '마당이 찬다');
  const seen = new Set(); for (let i = 1; i < 60; i++) CORE.run({ seed: i, stage: 'all' }).plan.forEach(p => seen.add(p.k)); eq(seen.size, 12, '열두 처방이 모두 나온다'); let early = 0; for (let i = 1; i <= 200; i++) early += CORE.run({ seed: i, stage: 'all', weak: k => k === 'KI-' ? 0 : 2 }).plan.some(p => p.k === 'KI-'); eq(early, 200, '덜 익은 처방은 꼭 나온다');
}
{ // 힌트가 두는 수는 늘 둘 수 있는 수
  let steps = 0; for (let s = 1; s <= 12; s++) { const S = CORE.run({ seed: s, stage: ['jung', 'seung', 'all'][s % 3], level: 'easy' }); while (!S.over && S.t < 600) { S.step(1 / 10); S.take(); if (S.over || Math.round(S.t * 10) % 7) continue; const a = S.best(); if (!a) continue; const r = a.a === 'brew' ? S.craft(a.k, 3) : a.a === 'merge' ? S.merge(a.e) : a.a === 'stick' ? S.stick() : S.pull(); ok(!!r, `둘 수 없는 수 ${JSON.stringify(a)}`); steps++; } } ok(steps > 400, '충분히 두어 봤다');
}
{ // 같은 씨는 같은 판
  const f = () => { const S = CORE.run({ seed: 77 }); for (let i = 0; i < 900; i++) { S.step(1 / 30); if (i % 20 === 0) S.pull(); S.take(); } return [S.coins, S.killed, S.ben, S.own, S.foes.map(x => [x.kind, +x.u.toFixed(3), +x.hp.toFixed(2)])]; }; eq(f(), f(), '같은 씨');
}
console.log(bad.length ? bad.slice(0, 20).map(b => '  ✗ ' + b).join('\n') : '', `\n${n - bad.length} / ${n} 통과`); process.exit(bad.length ? 1 : 0);
