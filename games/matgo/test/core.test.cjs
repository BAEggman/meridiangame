// 규칙 검사(브라우저 없이).   node test/core.test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/core.js'), 'utf8') + ';this.MG = MG;', ctx);
const MG = ctx.MG, D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../munjigi/data.json'), 'utf8')), claims = D.claims.map(c => ({ id: c.id, camp: c.camp || c.t }));
const j = x => JSON.parse(JSON.stringify(x)); let n = 0; const is = (a, b, m) => { n++; assert.deepStrictEqual(j(a), j(b), m); };

// 패 나누기: 단마다 스무 판. 편마다 셋 · 광과 쌍피의 수 · 바닥에 한 학설 셋이 안 깔리고 한 손에 넉 장이 안 든다
for (const lv of [1, 2, 3, 4]) for (let s = 0; s < 20; s++) {
  const S = MG.deal(claims, lv, MG.rng(s * 7 + lv), { near: D.near }), R = S.R, all = [].concat(...S.hands, S.floor, S.stock), by = cs => Object.values(cs.reduce((m, c) => { const i = S.cards[c].id; m[i] = (m[i] || 0) + 1; return m; }, {}));
  is([new Set(all).size, S.ids.length, S.use.length], [R.camps * 12, R.camps * 3, R.camps]); is([S.hands[0].length, S.hands[1].length, S.floor.length], [R.hand, R.hand, R.floor]); is(S.stock.length, 2 * R.hand, '더미가 차례 수와 같다');
  is([Math.max(...by(S.floor)) < 3, Math.max(...by(S.hands[0])) < 4, Math.max(...by(S.hands[1])) < 4], [true, true, true]);
  const v = k => all.filter(c => S.cards[c].v === k).length; is([v('gwang'), v('yeol'), v('tti'), all.filter(c => S.cards[c].two).length, all.filter(c => S.cards[c].bird).length], [R.gw, R.camps * 3, R.camps * 3, R.two, 3]); is(S.ids.includes(S.mission), true);
}

// 판을 손으로 짜서 사건을 하나씩 본다
const set = (o = {}) => { const S = MG.deal(claims, o.lv || 1, MG.rng(3), {}); S.hands = [[], []]; S.floor = []; S.stock = []; S.piles = [[], []]; S.ids.slice(5).forEach(i => S.stock.push(i + ':pic')); return S; };
const c = (S, i, k) => S.ids[i] + ':' + k;
const go = (S, p, put, to, flip, fto) => { S.stock.unshift(flip); if (put) S.hands[p].push(put); const st = MG.put(S, p, put, to); MG.flip(S); return MG.settle(S, st, flip, fto); };
{ const S = set(); S.floor = [c(S, 0, 'pic')]; const r = go(S, 0, c(S, 0, 'name'), c(S, 0, 'pic'), c(S, 1, 'book'), null); is([r.ev, S.piles[0].length, S.floor], [[], 2, [c(S, 1, 'book')]], '짝을 먹고 뒤집은 패는 남는다'); }
{ const S = set(); S.floor = [c(S, 2, 'pic')]; S.piles[1] = [c(S, 4, 'book')]; const r = go(S, 0, c(S, 0, 'name'), null, c(S, 0, 'text'), c(S, 0, 'name')); is([r.ev, r.stole, S.piles[0].length], [['jjok'], [c(S, 4, 'book')], 3], '쪽: 피 한 장'); }
{ const S = set(); S.floor = [c(S, 0, 'pic'), c(S, 2, 'pic')]; const r = go(S, 0, c(S, 0, 'name'), c(S, 0, 'pic'), c(S, 0, 'text'), null); is([r.ev, S.piles[0], S.stuck[S.ids[0]], S.floor.length], [['ppuk'], [], 0, 4], '뻑: 셋이 눌러앉는다');
  S.piles[0] = [c(S, 4, 'book')]; const q = go(S, 1, c(S, 0, 'book'), c(S, 0, 'pic'), c(S, 3, 'pic'), null); is([q.ev, S.piles[1].length, q.stole.length, S.stuck[S.ids[0]]], [['ppukeat'], 5, 1, undefined], '남의 뻑을 먹으면 넉 장 + 피 한 장'); }
{ const S = set(); S.floor = [c(S, 0, 'pic'), c(S, 2, 'pic')]; go(S, 0, c(S, 0, 'name'), c(S, 0, 'pic'), c(S, 0, 'text'), null); S.piles[1] = [c(S, 4, 'book'), c(S, 3, 'book')]; const q = go(S, 0, c(S, 0, 'book'), c(S, 0, 'pic'), c(S, 3, 'pic'), null); is([q.ev, q.stole.length], [['jappuk'], 2], '제 뻑을 먹으면 피 두 장'); }
{ const S = set(); S.floor = [c(S, 0, 'pic'), c(S, 0, 'name'), c(S, 2, 'pic')]; const r = go(S, 0, c(S, 0, 'text'), c(S, 0, 'pic'), c(S, 0, 'book'), null); is([r.ev, S.piles[0].length], [['ttadak'], 4], '따닥'); }
{ const S = set(); S.floor = [c(S, 0, 'pic'), c(S, 1, 'pic')]; const r = go(S, 0, c(S, 0, 'name'), c(S, 0, 'pic'), c(S, 1, 'name'), c(S, 1, 'pic')); is([r.ev, S.floor.length], [['sweep'], 0], '쓸'); }
// 흔들기 · 폭탄
{ const S = set({ lv: 3 }), three = ['pic', 'name', 'text'].map(k => c(S, 0, k)); S.hands[0] = three.concat(c(S, 1, 'pic')); S.floor = [c(S, 2, 'pic')]; is(MG.triples(S, 0).map(t => [t.id, t.four]), [[S.ids[0], null]]);
  is(MG.shake(S, 0, [three[0], three[1], c(S, 1, 'pic')], null).ok, false); is([S.fines[0], MG.score(S, 0).pt], [1, -1], '헛흔들기는 1점을 깎는다'); is(MG.shake(S, 0, three, null).ok, true); is([S.shook[0].length, S.hands[0].length, MG.shake(S, 0, three, null).again], [1, 4, true], '흔들기는 한 번만');
  S.floor.push(c(S, 0, 'book')); S.piles[1] = [c(S, 4, 'book')]; const r = MG.shake(S, 0, three, c(S, 0, 'book')); is([r.bomb, S.hands[0].length, S.free[0], S.shook[0].length], [true, 1, 2, 1]); S.stock.unshift(c(S, 3, 'pic')); const s = MG.flip(S), e = MG.settle(S, r.st, s, null); is([e.ev, S.piles[0].length, e.stole.length], [['bomb'], 5, 1], '폭탄: 넉 장 + 피 한 장'); }
{ const S = set({ lv: 1 }); S.hands[0] = [c(S, 0, 'pic'), c(S, 0, 'name'), c(S, 1, 'pic')]; MG.shake(S, 0, S.hands[0].slice(), null); is(S.fines[0], 0, '입문에서는 헛흔들기를 깎지 않는다'); }
// 셈
{ const S = set({ lv: 3 }), camp = S.use[0], ids = S.sets[camp]; S.piles[0] = ids.map(i => i + ':name'); is(MG.score(S, 0).pt, 3, '단'); S.piles[0] = S.sets[S.godori].map(i => i + ':pic'); is(MG.score(S, 0).pt, 5, '고도리'); S.piles[0] = S.light.slice(0, 3).map(i => i + ':text'); is(MG.score(S, 0).pt, 3); is(MG.final(S, 0).x, ['광박 ×2']);
  const pi = S.ids.map(i => i + ':book'); S.piles[0] = pi; is([MG.count(S, 0, 'pi'), MG.score(S, 0).pt], [14, 5], '쌍피 둘을 둘로 센다'); const f = MG.final(S, 0); is([f.total, f.x], [10, ['피박 ×2']]); S.goes = [3, 1]; S.stake = 2; S.shook[0] = ['a']; const g = MG.final(S, 0); is(g.total, (5 + 3) * 2 * 2 * 2 * 2 * 2, '3고 · 흔들기 · 피박 · 고박 · 나가리'); }
{ const S = set(); const m = S.mission; S.piles[0] = ['pic', 'name', 'text', 'book'].map(k => m + ':' + k); is(MG.missionOf(S), 'yes'); is(MG.final(S, 0).x.includes('미션 ×2'), true); S.piles = [[], [m + ':pic']]; is(MG.missionOf(S), 'no'); }
// 고 · 스톱 · 차례
{ const S = set(); S.piles[0] = S.sets[S.godori].map(i => i + ':pic'); is(MG.canStop(S, 0), true); MG.go(S, 0); is(MG.canStop(S, 0), false, '고를 부른 뒤에는 점수가 늘어야 다시 멈춘다'); is(MG.next(S, 0), -1); S.free[0] = 1; is(MG.next(S, 0), 0); S.hands[1] = ['x']; is(MG.next(S, 0), 1); }
// 엽전
is(MG.pay(0, 7, 1, 50, 100), { want: 14, got: 14, mine: 64, left: 86, bust: false, alms: 0 }); is(MG.pay(0, 99, 0, 50, 12), { want: 99, got: 12, mine: 62, left: 0, bust: true, alms: 0 }); is(MG.pay(1, 30, 1, 50, 60), { want: 60, got: -50, mine: 20, left: 100, bust: false, alms: 20 }, '빈 주머니에는 개평'); is(MG.pay(-1, 0, 2, 50, 60).mine, 50);
// 맞춤 난이도
is(MG.fit(1, 0, 1, 6), { lv: 1, run: 1 }); is(MG.fit(1, 1, 1, 6), { lv: 2, run: 0 }); is(MG.fit(3, 1, .5, 6), { lv: 2, run: 0 }); is(MG.fit(1, 0, .2, 6), { lv: 1, run: 0 }); is(MG.fit(4, 1, 1, 9).lv, 4); is(MG.fit(2, 1, 1, 2), { lv: 2, run: 0 }, '짚은 것이 적으면 안 오른다');
// 내리 지면 상대가 한잔
is([0, 1, 2, 3, 9].map(MG.cups), [0, 0, 1, 2, 2]); is([MG.dull(.6, 0), +MG.dull(.6, 1).toFixed(2), +MG.dull(.6, 2).toFixed(2), MG.dull(.35, 2), MG.dull(.2, 1)], [.6, .47, .34, .3, .2]);
// 약한 학설이 더 자주 · 먼저 뽑힌다
{ const weak = claims.filter(x => x.camp === 'mm')[0].id, need = i => i === weak ? 3 : .4; let a = 0, b = 0; for (let s = 0; s < 400; s++) { const S = MG.deal(claims, 3, MG.rng(s), { need }); if (S.ids.includes(weak)) { a++; if (S.mission === weak) b++; } } n++; assert(a > 280 && b > a * .7, `약한 학설 ${a}/400 · 미션 ${b}`); }
console.log(`규칙 ${n}가지 통과`);
