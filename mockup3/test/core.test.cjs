// 자료와 규칙 검사(화면 없이): node test/core.test.cjs
const { DATA, CORE } = require('./load.cjs')(), { UNITS, ORDER, PAIRS, SIX, COL, ROUNDS, FOES } = DATA, { K } = CORE;
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) bad.push(m); }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// ---------- 자료: 아래 표는 data.js 와 따로 적은 것이다 ----------
const T = `手太陰肺經 가슴 손 多氣少血 大腸 大腸 脾 寅
手陽明大腸經 손 머리 多氣多血 肺 胃 胃 卯
足陽明胃經 머리 발 多氣多血 脾 脾 大腸 辰
足太陰脾經 발 가슴 多氣少血 胃 心 肺 巳
手少陰心經 가슴 손 多氣少血 小腸 小腸 腎 午
手太陽小腸經 손 머리 少氣多血 心 膀胱 膀胱 未
足太陽膀胱經 머리 발 少氣多血 腎 腎 小腸 申
足少陰腎經 발 가슴 多氣少血 膀胱 心包 心 酉
手厥陰心包經 가슴 손 少氣多血 三焦 三焦 肝 戌
手少陽三焦經 손 머리 多氣少血 心包 膽 膽 亥
足少陽膽經 머리 발 多氣少血 肝 肝 三焦 子
足厥陰肝經 발 가슴 少氣多血 膽 肺 心包 丑`.split('\n').map(l => l.split(' '));      // 이름 · 走向(어디서 어디로) · 氣血多少 · 表裏 · 유주 다음 · 이름이 같은 경 · 때
const mate = (id, k) => { const p = PAIRS.find(p => p.k === k && (p.a === id || p.b === id)); return UNITS[p.a === id ? p.b : p.a].han; };
eq(ORDER.length, 12, '경락 수'); T.forEach((t, i) => { const id = ORDER[i], u = UNITS[id]; eq([u.full, ...COL[u.col].way, SIX[u.six].gb, mate(id, 'in'), UNITS[u.next].han, mate(id, 'six'), u.hour], t, u.han); ok(UNITS[u.next].prev === id, u.han + ' 앞뒤'); });
eq(Object.fromEntries(ORDER.filter(id => UNITS[id].own).map(id => [UNITS[id].han, UNITS[id].own])), { 大腸: '津', 胃: '血', 小腸: '液', 膀胱: '筋', 心包: '脈', 三焦: '氣', 膽: '骨' }, '是主');
eq(PAIRS.length, 12, '짝 수'); eq(Object.keys(FOES).map(k => FOES[k].n).join(''), '風寒暑濕燥火', '六淫'); eq(ROUNDS.length, 9, '싸움 수');

// ---------- 규칙 ----------
const lay = (S, ls) => ls.map(([id, c, r, star]) => { const u = S.give(id, star || 1); S.move(u.uid, { at: 'g', c, r }); return u; });
{ // 사기 · 돈
  const S = CORE.run({ seed: 3, first: ['lu', 'li', 'st', 'sp', 'lu'] }); eq(S.gold, K.start + CORE.LEVEL.mid.gold, '처음 돈'); eq(S.buy(0), 'ok', '산다'); eq(S.buy(0), 'none', '팔린 것은 못 산다'); eq(S.gold, 5, '값을 치른다'); S.gold = 0; eq(S.buy(1), 'poor', '돈이 없으면'); eq(S.roll(), false, '돈이 없으면 못 뽑는다'); eq(S.widen(), 'poor', '돈이 없으면 못 넓힌다');
  const u = S.units[0]; eq([S.sell(u.uid), S.gold, S.units.length], [1, 1, 0], '되팔면 산 값 그대로'); S.gold = 99; for (let i = 0; i < 9; i++) S.give(ORDER[i]); eq(S.bench().length, 7, '대기석은 일곱'); S.stock(['lv', 0, 0, 0, 0]); eq(S.buy(0), 'full', '대기석이 차면');
}
{ // 셋이 모이면 별
  const S = CORE.run({ seed: 1 }); lay(S, [['lu', 3, 5]]); S.give('lu'); S.give('lu'); eq(S.units.map(u => [u.id, u.star, u.at, u.c, u.r]), [['lu', 2, 'g', 3, 5]], '셋이 모이면 판의 자리에서 별 둘'); eq(S.worth(S.units[0]), 3, '별 둘의 값'); for (let i = 0; i < 6; i++) S.give('lu'); eq(S.units.map(u => u.star), [3], '아홉이면 별 셋');
}
{ // 놓기 · 자리 수 · 맞바꾸기
  const S = CORE.run({ seed: 1 }); lay(S, [['lu', 3, 5], ['li', 4, 5], ['st', 4, 4]]); const sp = S.give('sp'); eq(S.move(sp.uid, { at: 'g', c: 0, r: 3 }), 'full', '세 자리가 차면 못 올린다'); eq(S.move(sp.uid, { at: 'g', c: 4, r: 4 }), 'ok', '자리를 맞바꾸는 것은 된다'); eq(S.board().map(u => u.id).sort(), ['li', 'lu', 'sp'], '맞바꾼 뒤'); eq(S.bench().map(u => u.id), ['st'], '내려온 말'); eq(S.move(sp.uid, { at: 'g', c: 0, r: 2 }), 'none', '적의 칸에는 못 놓는다'); S.gold = 50; const g = S.price; eq([S.widen(), S.size, S.gold], ['ok', 4, 50 - g], '자리 넓히기');
}
{ // 시너지 · 유주
  const S = CORE.run({ seed: 1 }); S.size = 8; lay(S, [['lu', 1, 5], ['li', 2, 5], ['st', 2, 4], ['sp', 3, 4]]); const y = S.syn(); eq(y.pairs.map(p => p.id).sort(), ['li-st', 'lu-li', 'lu-sp', 'st-sp'], '첫 바퀴 넷이면 짝 넷'); eq(S.links().map(l => l.from), ['lu', 'li', 'st'], '유주 이음'); eq(S.longest(), 4, '네 칸 이어짐'); eq(y.on, [0, 0, 0, 0], '무리는 둘부터');
  lay(S, [['ht', 3, 5]]); eq(S.syn().on, [1, 0, 0, 0], '手三陰 둘'); eq(S.links().map(l => l.from), ['lu', 'li', 'st', 'sp'], '脾 → 心'); lay(S, [['pc', 6, 5]]); eq(S.syn().on[0], 2, '手三陰 셋'); eq(S.links().length, 4, '떨어져 있으면 안 이어진다'); lay(S, [['lv', 0, 5]]); ok(S.links().some(l => l.from === 'lv' && l.to === 'lu'), '肝 다음은 다시 肺');
}
{ // 이어 쓰기: 붙여 놓은 쪽이 기술을 더 자주 · 더 길게 잇는다
  const go = far => { let cast = 0, best = 0, t = 0; for (let s = 1; s <= 24; s++) { const F = CORE.fight([['lu', 1, 5], ['li', 2, 5], ['st', 2, 4], ['sp', 3, 4]].map(([id, c, r], i) => ({ uid: i + 1, id, star: 1, c: far ? [0, 3, 6, 1][i] : c, r: far ? [5, 5, 4, 3][i] : r })), CORE.wave(1, s, 1), { seed: s }).run(); cast += F.casts; best += F.best; t += F.t; } return { rate: cast / t, best: best / 24 }; }, a = go(false), b = go(true); ok(a.rate > b.rate * 1.15, `유주로 붙이면 기술이 잦다 ${a.rate.toFixed(3)} · ${b.rate.toFixed(3)}`); ok(a.best > 1.5 && b.best === 1, `이어 쓰기 ${a.best.toFixed(1)} · ${b.best}`);
}
{ // 같은 씨앗이면 싸움이 똑같다 · 빠르기(한 걸음의 크기)가 결과를 바꾸지 않는다
  const mk = () => CORE.fight([{ uid: 1, id: 'lu', star: 2, c: 3, r: 5 }, { uid: 2, id: 'st', star: 2, c: 3, r: 4 }], CORE.wave(2, 9, 1), { seed: 9 }), a = mk().run(), b = mk(), c = mk(); while (!b.over) b.step(1 / 60); while (!c.over) c.step(1 / 20); eq([b.win, b.t.toFixed(2)], [a.win, a.t.toFixed(2)], '같은 싸움'); eq([c.win, c.t.toFixed(2)], [a.win, a.t.toFixed(2)], '×2 로 보아도 같은 싸움');
}
{ // 덤: 답은 하나뿐이고, 맞히면 별 둘 · 틀려도 맞는 말
  const seen = {}; for (let s = 1; s <= 400; s++) { const S = CORE.run({ seed: s }), R = CORE.rng(s); for (let i = 0; i < s % 6; i++) S.give(CORE.pickOf(R, ORDER)); S.round = s % 2 ? 3 : 6; const g = S.gift(); if (!g) { ok(false, '덤이 안 나옴 ' + s); continue; } seen[g.k] = 1; const u = g.of && UNITS[g.of], right = id => g.k === 'own' ? UNITS[id].own === g.own : g.k === 'next' ? u.next === id : g.k === 'in' ? mate(g.of, 'in') === UNITS[id].han : UNITS[id].six === u.six && id !== g.of; ok(g.opts.length === 3 && new Set(g.opts).size === 3 && g.opts.filter(right).length === 1 && right(g.a), '덤 문제 ' + s + ' ' + JSON.stringify(g)); const w = s % 3 ? g.a : g.opts.find(x => x !== g.a), had = S.copies(g.a, 2), h1 = S.copies(g.a); S.open(g, w); ok(s % 3 ? S.copies(g.a, 2) + S.copies(g.a, 3) > 0 || had : S.copies(g.a) > h1 || S.copies(g.a, 2) > had, '덤을 받는다 ' + s); }
  eq(Object.keys(seen).sort(), ['in', 'next', 'own', 'six'], '덤 문제의 네 갈래');
}
{ // 판의 끝: 正氣가 바닥나면 지고, 아홉째 싸움을 이기면 이긴다. 마지막 싸움은 이길 때까지 다시
  let won = 0, lost = 0, again = 0, most = 0; for (let s = 1; s <= 60; s++) { const S = CORE.run({ seed: s, level: ['easy', 'mid', 'hard'][s % 3] }); let g = 0; while (!S.over && g++ < 60) { const was = S.round; for (let i = 0; i < (s % 2 ? 5 : 1); i++) S.buy(i); if (s % 2) { for (const u of S.units) u.star = 3; S.gold += 9; S.widen(); } S.fight(true).run(); const hp = S.hp, r = S.settle(); ok(r.win ? S.hp === hp : S.hp < hp, '지면 正氣가 준다'); if (!r.win && was === 8 && !S.over) { again++; ok(S.round === 8, '마지막 싸움은 다시'); } if (S.due()) S.open(S.gift(), 'lu'); } most = Math.max(most, g); ok(S.over, '판이 끝난다 ' + s); S.won ? won++ : lost++; } ok(won > 5 && lost > 5, `이긴 판 ${won} · 진 판 ${lost}`); ok(most <= 30, '가장 긴 판 ' + most);
}
console.log(bad.length ? bad.slice(0, 20).join('\n') + `\n✗ ${bad.length} / ${n}` : `✓ ${n}가지 모두 맞음`); process.exit(bad.length ? 1 : 0);
