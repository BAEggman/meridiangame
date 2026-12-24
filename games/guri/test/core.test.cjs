// 구리 사람 규칙 · 자료 검사(화면 없이).   node test/core.test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const here = p => path.resolve(__dirname, p), rd = p => fs.readFileSync(here(p), 'utf8');
const box = vm.createContext({ console }); vm.runInContext(rd('../src/core.js'), box);
const GU = box.GU, DATA = JSON.parse(rd('../../kit/saam.json')), D = GU.load(DATA), F = D.F;
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m); };
const name = f => `${D.mer[f.m].ko} ${f.g > 0 ? '정격' : '승격'}`, pt = i => DATA.pts[i], M = id => DATA.mer.find(m => m.id === id);

// ---------- 처방 스물넷 ----------
eq(F.length, 24, '처방 스물넷'); eq(new Set(F.map(f => f.m + f.g)).size, 24, '겹치지 않는다');
eq(F.map(f => f.el), [0, 1, 1, 2, 3, 4, 0, 1, 1, 2, 3, 4].flatMap(e => [e, e]), '음경 여섯 · 양경 여섯이 저마다 오행 차례(심포 · 삼초는 화의 둘째 칸)'); ok(F.every((f, i) => f.i === i && f.yy === (i >= 12 ? 1 : 0) && f.g === (i % 2 ? -1 : 1)), '번호 = 음양 · 칸 · 격');
F.forEach(f => {
  const r = DATA.rx.find(x => x.m === f.m && x.g === f.g), p = r.p.map(pt), jok = i => M(pt(i).m).full.startsWith('足') ? 1 : 0;
  eq([f.p, f.bo, f.sa, f.bp, f.sp], [r.p, p[0].el, p[2].el, p[0].pos, p[2].pos], name(f) + ': 네 혈 · 보하고 사하는 오행과 자리');
  ok(p[1].el === p[0].el && p[3].el === p[2].el && p[1].pos === p[0].pos && p[3].pos === p[2].pos, name(f) + ': 짝을 이룬 두 혈은 오행도 자리도 같다(그래서 조건 하나로 물을 수 있다)');
  eq([f.foot, f.bf, f.sf], [M(f.m).full.startsWith('足') ? 1 : 0, jok(r.p[0]), jok(r.p[2])], name(f) + ': 제 경과 두 본혈이 손에 있나 발에 있나');
  eq((f.el + 4) % 5 === f.bo && (f.el + 3) % 5 === f.sa, f.g > 0, name(f) + ': 정격은 어미를 보하고 관을 사한다'); eq((f.el + 3) % 5 === f.bo && (f.el + 1) % 5 === f.sa, f.g < 0, name(f) + ': 승격은 관을 보하고 자식을 사한다');
  ok(M(f.m).full.indexOf(GU.SIX[f.m]) === 1, name(f) + ': 삼음삼양 이름이 경의 온이름과 같다 ' + M(f.m).full);
});

// ---------- 조건 ----------
// 조건 하나하나를 자료에서 따로 셈해 본 답과 견준다
const LAW = {
  jeong: f => f.g > 0, seung: f => f.g < 0, eum: f => !M(f.m).yy, yang: f => !!M(f.m).yy, su: f => M(f.m).full[0] === '手', jok: f => M(f.m).full[0] === '足',
  bf0: f => M(pt(f.p[0]).m).full[0] === '手', bf1: f => M(pt(f.p[0]).m).full[0] === '足', sf0: f => M(pt(f.p[2]).m).full[0] === '手', sf1: f => M(pt(f.p[2]).m).full[0] === '足',
  tipb: f => pt(f.p[0]).pos < pt(f.p[2]).pos, tips: f => pt(f.p[2]).pos < pt(f.p[0]).pos,
};
const cnt = (f, ...cs) => f.p.filter(i => cs.some(c => pt(i).han.includes(c))).length;
Object.assign(LAW, { gok0: f => cnt(f, '谷') === 0, gok1: f => cnt(f, '谷') === 1, gok2: f => cnt(f, '谷') === 2, eyn0: f => !cnt(f, '陰', '陽'), eyn1: f => cnt(f, '陰', '陽') > 0, so0: f => !cnt(f, '少'), so1: f => cnt(f, '少') > 0, gye0: f => !cnt(f, '谿'), gye1: f => cnt(f, '谿') > 0, td0: f => !cnt(f, '太', '大'), td1: f => cnt(f, '太', '大') > 0 });
[0, 1, 2, 3, 4].forEach(e => { LAW['je' + e] = f => M(f.m).el === e; LAW['bo' + e] = f => pt(f.p[0]).el === e; LAW['sa' + e] = f => pt(f.p[2]).el === e; LAW['bp' + e] = f => pt(f.p[1]).pos === e; LAW['sp' + e] = f => pt(f.p[3]).pos === e; });
GU.CARDS.filter(c => /^yuk/.test(c.id)).forEach(c => c.o.forEach(o => { LAW[o.id] = f => M(f.m).full.slice(1, 3) === o.t.h; }));
GU.CARDS.forEach(c => {
  c.o.forEach(o => { ok(LAW[o.id], '셈해 볼 답이 있다 ' + o.id); F.forEach(f => eq(GU.fits(o.id, f.i), LAW[o.id](f), `${c.t} ${o.id}: ${name(f)}`)); });
  for (const side of c.side || (c.kind === 'name' ? [-1] : [0, 1, -1])) { const pool = F.filter(f => side < 0 || f.yy === side); ok(pool.every(f => c.o.filter(o => GU.fits(o.id, f.i)).length === 1), `${c.t}(${side}): 어느 처방이든 조건 하나에만 맞는다`); ok(c.o.every(o => pool.some(f => GU.fits(o.id, f.i))), `${c.t}(${side}): 아무도 안 맞는 조건은 없다`); }
});
// 음경만 · 양경만 놓고 보면 오행과 자리는 같은 말이다: 그래서 같은 갈래로 묶어 한 문제에 하나만 낸다
for (const yy of [0, 1]) { const S = F.filter(f => f.yy === yy); ok(S.every(a => S.every(b => (a.bo === b.bo) === (a.bp === b.bp) && (a.sa === b.sa) === (a.sp === b.sp))), '한쪽 경만 보면 보하는 오행 = 보하는 자리'); }
const lump = id => GU.CARD[id].lump; ok(lump('bo') === lump('bp') && lump('sa') === lump('sp'), '같은 말은 같은 갈래');

// ---------- 문제 ----------
// 시험마다 [대롱 수, 한 차례에 여는 수, 없어도 되는 대롱, 조건의 수]. 느슨하게 풀면 한두 차례에 끝나 버린다
eq(GU.EXAMS.map(E => [E.id, E.tubes, E.open, E.spare, E.wide].join()), ['eum,3,2,2,11', 'yang,3,2,2,11', 'bok,4,2,2,12', 'chwi,5,3,2,15'], '시험의 크기'); eq([GU.RULE.tries, GU.RULE.long], [2, 8], '답 낼 기회와 차례');
let slow = 0; const secrets = {}, cards = {};
for (const E of GU.EXAMS) {
  const pool = F.filter(f => E.side < 0 || f.yy === E.side).map(f => f.i), seen = new Set(), used = new Set();
  for (let seed = 1; seed <= 150; seed++) {
    const t0 = Date.now(), P = GU.make(E.id, seed * 7919); slow = Math.max(slow, Date.now() - t0); const at = `${E.id} ${seed}`;
    ok(P && P.tubes.length === E.tubes, at + ': 문제가 나온다'); eq(P.pool, pool, at + ': 나올 수 있는 처방'); ok(pool.includes(P.secret), at + ': 품은 처방'); seen.add(P.secret);
    const laws = P.tubes.map(t => t.act), fit = ls => pool.filter(i => ls.every(l => GU.fits(l, i)));
    eq(fit(laws), [P.secret], at + ': 모든 진짜 조건에 맞는 처방은 하나뿐'); ok(P.tubes.every(t => t.o.includes(t.act) && new Set(t.o).size === t.o.length), at + ': 진짜 조건이 대롱에 적혀 있다');
    ok(laws.filter((_, k) => fit(laws.filter((_, j) => j !== k)).length === 1).length <= E.spare, at + ': 헛대롱은 정해진 수까지'); ok(P.tubes.reduce((a, t) => a + t.o.length, 0) >= E.wide, at + ': 조건의 수');
    P.tubes.forEach(t => { used.add(t.card); if (t.card === 'mix') { eq(t.o.length, 3, at + ': 섞인 대롱의 조건 셋'); const from = t.o.map(o => GU.OPT[o].card); ok(new Set(from).size === 3 && !from.some(c => P.tubes.some(q => q.card === c)), at + ': 섞인 대롱에는 다른 대롱에 없는 조건만'); } else { eq(t.o, GU.CARD[t.card].o.map(o => o.id), at + ': 조건이 빠짐없이'); ok(E.kinds.includes(GU.CARD[t.card].kind) && (!GU.CARD[t.card].side || GU.CARD[t.card].side.includes(E.side)), at + ': 이 시험에 나오는 대롱'); } });
    if (E.side >= 0) { const ls = P.tubes.map(t => lump(t.card)); eq(new Set(ls).size, ls.length, at + ': 같은 말을 두 번 안 묻는다'); } ok(P.tubes.filter(t => t.card !== 'mix' && GU.CARD[t.card].kind === 'seat').length <= E.seat, at + ': 자리를 묻는 대롱 수');
    ok(P.tubes.filter(t => t.card === 'mix').length === (E.kinds.includes('mix') ? 1 : 0), at + ': 섞인 대롱은 취재에만 하나'); if (seed <= 12) eq(JSON.stringify(GU.make(E.id, seed * 7919)), JSON.stringify(P), at + ': 같은 씨앗이면 같은 문제');
    // 아무렇게나 물어도: 진짜 조건은 안 지워지고, 품은 처방은 끝까지 남고, 다 물으면 하나로 좁혀진다
    const rnd = GU.rng(seed * 31 + 5), log = []; let before = pool.length;
    for (let t = 0; t < 6; t++) { const i = pool[Math.floor(rnd() * pool.length)], k = Math.floor(rnd() * P.tubes.length), wet = GU.water(P, i, k); eq(wet, GU.fits(P.tubes[k].act, i), at + ': 물은 진짜 조건에 맞을 때만'); log.push({ f: i, k, wet }); const L = GU.left(P, log), C = GU.cands(P, log, false); ok(L.every((os, q) => os.includes(P.tubes[q].act)) && C.includes(P.secret) && C.length <= before, at + ': 셈이 진짜를 지우지 않는다'); before = C.length; if (seed <= 25) { const S = GU.cands(P, log, true); ok(S.includes(P.secret) && S.every(x => C.includes(x)), at + ': 답은 하나뿐까지 써서 좁힌 셈'); } }
    if (seed <= 25) { const all = []; pool.forEach(i => P.tubes.forEach((_, k) => all.push({ f: i, k, wet: GU.water(P, i, k) }))); eq(GU.cands(P, all, false), [P.secret], at + ': 다 물으면 하나'); }
  }
  secrets[E.id] = seen.size; cards[E.id] = used; eq(seen.size, pool.length, E.id + ': 어느 처방이든 답으로 나온다');
}
ok(GU.CARDS.every(c => [...Object.values(cards)].some(s => s.has(c.id)) || /^yuk/.test(c.id)), '안 나오는 대롱은 없다 ' + GU.CARDS.filter(c => ![...Object.values(cards)].some(s => s.has(c.id))).map(c => c.id));
// 아직 못 맞힌 처방이 더 자주 나온다
{ const want = pool => pool[0]; let hit = 0; for (let s = 1; s <= 20; s++) if (GU.make('eum', s, want).secret === 0) hit++; ok(hit >= 18, '바라는 처방이 답으로 나온다 ' + hit); }

// ---------- 상대 ----------
{ const mean = {}; for (const E of GU.EXAMS) { mean[E.id] = [0, 1, 2].map(foe => { let sum = 0; const N = 24; for (let s = 1; s <= N; s++) { const P = GU.make(E.id, s * 104729), rv = GU.rival(P, foe); eq(GU.rival(P, foe), rv, '같은 문제에는 같은 상대'); ok(rv.every((x, i) => !i || x.left <= rv[i - 1].left) && rv.length <= GU.RULE.long && rv.slice(0, -1).every(x => !x.say && x.ks.length <= Math.max(1, E.open - GU.FOES[foe].less)), `${E.id} 상대 ${foe}: 남은 처방이 늘지 않고, 여는 대롱 수를 지킨다`); const at = rv.findIndex(x => x.say); if (at >= 0) eq(rv[at].left, 1, '답을 낼 때는 하나'); sum += at < 0 ? GU.RULE.long + 1 : at + 1; } return sum / N; }); ok(mean[E.id][0] > mean[E.id][2] && mean[E.id][1] >= mean[E.id][2] - .01, `${E.id}: 어의가 가장 빠르다 ${mean[E.id].map(x => x.toFixed(1))}`); } console.log('상대가 걸리는 차례(의생 · 의관 · 어의): ' + Object.keys(mean).map(k => k + ' ' + mean[k].map(x => x.toFixed(1)).join(' / ')).join(' · ')); }

// ---------- 그림: 구멍 예순 ----------
{ const icons = vm.runInContext(rd('../src/icons.js') + '; ({ HOLE, MAN, PIN, JET, FOEF, STAR })', vm.createContext({})), H = icons.HOLE, all = [];
  DATA.pts.forEach(p => { const h = H[p.m] && H[p.m][p.pos]; ok(h && h[0] > 5 && h[0] < 335 && h[1] > 130 && h[1] < 565, `${p.ko}의 구멍이 그림 안에 있다`); all.push([p, h]); });
  all.forEach(([p, a], i) => all.slice(i + 1).forEach(([q, b]) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); ok(d >= 5.5, `${p.ko}와 ${q.ko}의 구멍이 겹치지 않는다 ${d.toFixed(1)}`); }));
  // 음경은 보는 쪽 왼편, 양경은 오른편 · 손의 경은 팔에, 발의 경은 다리에 · 정혈에서 합혈로 갈수록 끝에서 멀어진다
  DATA.mer.forEach(m => { const hs = H[m.id], arm = m.full[0] === '手'; ok(hs.every(h => (h[0] > 170) === !!m.yy), `${m.ko}: ${m.yy ? '오른편' : '왼편'}`); ok(hs.every(h => arm ? h[1] < 385 : h[1] > 390), `${m.ko}: ${arm ? '팔' : '다리'}에 있다`); if (m.id !== 'KI') ok(hs.every((h, i) => !i || h[1] < hs[i - 1][1]), `${m.ko}: 정혈에서 합혈로 올라간다`); });
  eq((icons.MAN('t', '').match(/class="ho"/g) || []).length || (icons.MAN('t', '').match(/<circle/g) || []).length >= 60, 60, '구멍 예순이 그려진다'); }

// ---------- 화면에 쓰는 글 ----------
{ const app = rd('../src/app.js'), HAN = /[\u3400-\u9fff\uf900-\ufaff]/, C = vm.runInNewContext('(' + app.slice(app.indexOf('const CLASSIC = ') + 16, app.indexOf('};\nconst classic') + 1) + ')'), src = rd('../src/index.tpl.html'), kit = rd('../../kit/hanja.js');
  ok(Object.keys(C).length === 6, '원문 여섯'); Object.keys(C).forEach(k => { const q = C[k], h = Array.from(q.h).filter(c => HAN.test(c)).length; eq(Array.from(q.k.replace(/ /g, '')).length, h, `원문 ${k}: 글자 수와 독음 수`); eq(Array.from(q.book.replace(/ /g, '')).length, Array.from(q.bko.replace(/ /g, '')).length, `원문 ${k}: 책 이름의 독음 수`); });
  // 원문이 이 놀이의 자료와 같은 말을 하는가(難經 64難: 음경은 井木에서, 양경은 井金에서 떠난다)
  const six4 = C.nan64.h.replace(/[ ,.]/g, ''), P5 = ['井', '滎', '兪', '經', '合']; eq(six4, P5.map((p, k) => `陰${p}${D.el[M('LU').pts.map(i => pt(i).el)[k]]}陽${p}${D.el[M('LI').pts.map(i => pt(i).el)[k]]}`).join(''), '六十四難과 자료의 오행이 같다');
  // Noto Serif KR 은 KS X 1001 의 한자만 있다: 거기에 없는 글자는 Noto Serif TC 를 부르는 줄에 들어 있어야 한다
  const kr = new TextDecoder('euc-kr'), has = new Set(); for (let a = 0xCA; a <= 0xFD; a++) for (let b = 0xA1; b <= 0xFE; b++) has.add(kr.decode(new Uint8Array([a, b])).normalize('NFC'));
  const extra = decodeURIComponent((src.match(/text=([%0-9A-F]+)/) || [])[1] || ''), all = new Set(Array.from(app + src + JSON.stringify(DATA) + rd('../src/icons.js') + rd('../src/core.js')).filter(c => HAN.test(c))); const miss = [...all].filter(c => !has.has(c) && !extra.includes(c)); eq(miss, [], '글꼴에 없는 한자 ' + encodeURIComponent(miss.join(''))); void kit;
}
console.log(`core ok · 확인 ${n}개 · 문제 하나 만드는 데 가장 오래 ${slow}ms`);
