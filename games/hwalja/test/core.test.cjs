// 살아 있는 활자 규칙 · 판 · 글 검사(화면 없이).   node test/core.test.cjs [quick]
// quick 이면 풀이 찾기(판마다 가장 짧은 풀이 · 문장을 껐을 때 안 풀리는지)를 뺀다. 다 하면 네 갈래로 나눠 삼십 초쯤.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), WT = require('worker_threads');
const here = p => path.resolve(__dirname, p), rd = p => fs.readFileSync(here(p), 'utf8');
// 묶는 차례(build.py)와 같다: 규칙, 첫 책장의 판과 글, 그 뒤 책장들의 판과 글
const FILES = require('./src.cjs');
const box = vm.createContext({ console }); for (const f of FILES) vm.runInContext(rd(`../src/${f}.js`), box, { filename: f + '.js' });
const HW = box.HW, LV = HW.LEVELS.map(HW.parse), OLD = LV.filter(L => !L.nw), NEW = LV.filter(L => L.nw);

// ---------- 풀이 찾기는 따로 도는 일꾼이 한다 ----------
if (!WT.isMainThread) {
  WT.parentPort.on('message', ([id, ban]) => { const L = LV.find(l => l.id === id), r = HW.solve(L, { ban: ban ? [ban] : null, max: 1.2e6 }); WT.parentPort.postMessage([id, ban, r.path, r.full, r.seen]); });
} else main().catch(e => { console.error(e.message || e); process.exit(1); });

async function main() {
  let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m); };
  const mini = (map, tubes, o) => HW.parse(Object.assign({ id: 'mini', map, tubes: tubes || [] }, o)), at = (L, x, y) => y * L.W + x;
  const run = (L, path) => { let s = HW.start(L), last = null; for (const d of path) { last = HW.step(L, s, d); if (last) s = last.S; } return { s, last }; };
  const on = (L, t) => HW.read(L, t || L.t0).on.map(r => r.s), ME = '氣* 爲* 我* . . . .';

  // ---------- 문장 ----------
  eq(Object.keys(HW.SENT).filter(s => !HW.SENT[s].p).length, 27, '첫 책장의 문장 스물일곱(나를 정하는 둘 + 교재의 스물다섯)');
  { const f = s => HW.effect([].concat(s)); eq(f('氣爲血之帥'), f(['氣能生血', '氣能行血', '氣能攝血']), '帥 = 生 · 行 · 攝'); eq(f('血爲氣之母'), f(['血能養氣', '血能載氣']), '母 = 養 · 載'); eq(f('津血同源'), f(['津可化爲血', '血可化爲津']), '津血同源 = 양쪽으로 바뀜'); eq(f('乙癸同源'), f('精血同源'), '乙癸 = 精血'); eq(f('肝腎同源'), f('精血同源'), '肝腎 = 精血'); eq(f('氣行則血行'), f('氣能行血'), '氣行則血行');
    ok(!f(['氣能行血', '氣滯則血瘀'])['行血'] && !f(['氣爲血之帥', '氣滯則血瘀'])['行血'] && f(['氣爲血之帥', '氣滯則血瘀'])['生血'], '滯가 서면 行이 꺼진다'); ok(!f(['氣能攝血', '氣不攝血'])['攝血'], '不攝이 이긴다'); ok(!f(['氣能行津', '水停則氣阻'])['行津'], '물이 고이면 行津이 꺼진다'); }
  { const L = mini(['氣* 爲* 我* . 氣 能* 行*', '. . . . 能 . 血*', '. @ . . 行 . .', '. . . . 血 . .']); eq(on(L), ['氣爲我', '氣能行血'], '가로와 세로로 읽는다'); ok(HW.read(L, L.t0).on[1].side === 'v', '세로 문장'); const t = L.t0.slice(); t[4] = at(L, 4, 1); }
  { const L = mini(['氣* 能* 行* 血* 能* 載* 氣*', '. . . . . . .', '. @ . . . . .']); eq(on(L), ['氣能行血', '血能載氣'], '한 글자를 두 문장이 나눠 쓴다'); eq(HW.read(L, L.t0).bad, [], '이어진 줄에서 헛것을 안 읽는다'); }
  { const L = mini(['氣* 能* 行* .', '血* . . .', '@ . . .']); eq(on(L), [], '줄 끝에서 다음 줄로 이어 읽지 않는다'); }
  for (const [s, form] of [['血能行氣', 1], ['氣爲血之主', 1], ['血津同源', 1], ['氣行則氣行', 1], ['水停則血阻', 1], ['我爲氣', 0], ['能氣行血', 0]]) { ok(!HW.SENT[s], s + '는 교재에 없다'); eq(HW.isForm(s), !!form, s + ': 문장 꼴인가'); if (form) ok(/교재|같은 글자|짝/.test(HW.why(s)), s + '의 까닭'); }
  Object.keys(HW.SENT).filter(s => !/爲我$/.test(s) && !HW.SENT[s].p).forEach(s => ok(HW.isForm(s) || s === '水停則氣阻', s + '는 문장 꼴'));

  // ---------- 걷기와 밀기 ----------
  { const L = mini([ME, '. @ 血 血 . . .', '. . 血* . . # .', '. . . . . . .'], [{ k: '血', at: [0, 3], go: 'RRR', drop: [0] }]); let r = HW.step(L, HW.start(L), 'R'); ok(r && r.S.me === at(L, 2, 1) && r.S.t[3] === at(L, 3, 1) && r.S.t[4] === at(L, 4, 1) && r.ev.push.length === 2, '둘을 한 줄로 민다'); eq(HW.start(L).t, L.t0, '원래 상태는 그대로'); ok(!HW.step(L, HW.start(L), 'U'), '박힌 활자는 안 밀린다'); r = HW.step(L, HW.start(L), 'D'); ok(r.S.me === at(L, 1, 2), '빈칸으로 걷는다'); ok(!HW.step(L, r.S, 'R'), '박힌 활자에 막힌다'); ok(!HW.step(L, r.S, 'D'), '관으로는 못 들어간다'); eq(run(L, 'RRRRR').s.t.slice(3, 5), [at(L, 5, 1), at(L, 6, 1)], '벽까지 밀면 거기서 멈춘다'); eq(run(L, 'RRRRRRRR').s.n, 3, '막힌 걸음은 안 센다'); }
  { const L = mini([ME, '. 血 @ 津 # . .', '. . . . . . .']); ok(!HW.step(L, HW.start(L), 'R'), '막대로 못 민다'); ok(HW.step(L, HW.start(L), 'L'), '반대쪽은 민다'); eq(run(L, 'LL').s.n, 1, '판 끝에서 멈춘다'); }
  { const L = mini([ME, '. . @ 血 ~ . .', '. 血 . . . . .', 'G . . . . . .']); ok(!HW.step(L, HW.start(L), 'R'), '고인 물로 못 민다'); const L2 = mini([ME, '. . . . . . .', '. G 血 @ . . .']); ok(!HW.step(L2, HW.start(L2), 'L'), '氣海로 활자를 못 민다'); }
  { const L = mini(['氣* 爲* 我* 能 @ . .', '. . . . . . .']); ok(!HW.step(L, HW.start(L), 'L'), '박힌 줄 앞에서는 안 밀린다'); }
  { const L = mini(['. 爲* 我* . .', '. 氣 @ . .']); eq(Object.values('LRUD'.split('').map(d => HW.step(L, HW.start(L), d))), [null, null, null, null], '내가 누구인지 적힌 문장이 없으면 아무도 안 움직인다'); }
  // 어혈 덩이는 힘(養)이 있어야 밀린다
  { const m = y => mini([ME, y ? '血* 能* 養* 氣* . . .' : '. . . . . . .', '. @ O . # . .', '. . . . . . .']); ok(!HW.step(m(0), HW.start(m(0)), 'R'), '힘이 없으면 덩이에 막힌다'); const r = HW.step(m(1), HW.start(m(1)), 'R'); ok(r && r.S.o[0] === at(m(1), 3, 2) && r.ev.clot.length === 1, '힘이 있으면 민다'); ok(!HW.step(m(1), r.S, 'R'), '막대에 닿으면 멈춘다'); }

  // ---------- 흐름 ----------
  const flow = (drop, o) => mini([ME, '氣* 能* 行* 血* . . .', '. @ . . . . .', '. . . . . . .'].concat((o && o.row) || []).slice(0, 5), [Object.assign({ k: '血', at: [0, 3], go: 'RRRRRR', drop, end: '心', need: 2 }, o && o.tube)]);
  { const L = flow([0, 1, 4]); let r = HW.step(L, HW.start(L), 'R'); eq(r.S.d[0], [0, 1, 1, 0, 0, 1], '한 걸음에 한 칸, 붙어 있던 것도 함께'); r = HW.step(L, r.S, 'L'); eq([r.S.d[0], r.S.got], [[0, 0, 1, 1, 0, 0], [1]], '끝에 닿으면 심장으로'); ok(!r.ev.win, '아직'); eq(HW.step(L, HW.start(L), 'U'), null, '막히면 피도 안 간다'); r = HW.play(L, 'RLRLRL'); ok(r.ok && r.win && r.s.got[0] === 3, '셋이 다 들어간다'); }
  { const L = mini([ME, '. . . . . . .', '. @ . . . . .', '. . . . . . .'], [{ k: '血', at: [0, 3], go: 'RRRRRR', drop: [0], end: '心', need: 1 }]); eq(run(L, 'RLRL').s.d[0], [1, 0, 0, 0, 0, 0], '行이 없으면 걸어도 안 간다'); }
  { const L = mini([ME, '氣* 能* 行* 血* . . .', '. @ . . . . .', '. . . . . . .'], [{ k: '血', at: [0, 3], go: 'RRR', drop: [0, 1] }]); eq(run(L, 'RLRLRL').s.d[0], [0, 0, 1, 1], '갈 데 없는 관에서는 끝에 쌓인다'); }
  { const L = mini([ME, '氣* 能* 行* 血* . . .', '. @ . . . . .', '. . . . . . .'], [{ k: '津', at: [0, 3], go: 'RRRR', drop: [0] }]); eq(run(L, 'RL').s.d[0], [1, 0, 0, 0, 0], '行血은 물을 안 민다'); }
  // 새는 자리
  { const t = { k: '血', at: [0, 3], go: 'RRRRRR', drop: [0, 1], tear: [2], end: '心', need: 2 }, L = mini([ME, '氣* 能* 行* 血* . . .', '. @ . . . . .', '. . . . . . .'], [t]); let r = HW.step(L, HW.start(L), 'R'); eq([r.S.d[0], r.S.lost, r.ev.leak], [[0, 1, 0, 0, 0, 0], 1, [[0, 2]]], '터진 칸에 닿으면 샌다'); eq(r.ev.log.map(g => g[0]), ['flow', 'flow', 'leak'], '일어난 차례'); const L2 = mini([ME, '氣* 能* 行* 血* . . .', '氣* 能* 攝* 血* @ . .', '. . . . . . .'], [t]); ok(HW.play(L2, 'RRLRLRL').win, '붙들면 지나간다'); const L3 = mini([ME, '氣* 能* 行* 血* . . .', '氣* 能* 攝* 血* @ . .', '氣* 不* 攝* 血* . . .', '. . . . . . .'], [Object.assign({}, t, { at: [0, 4] })]); eq(run(L3, 'RL').s.lost, 2, '不攝이 서면 攝이 있어도 샌다'); }
  // 솥
  { const p = o => mini([ME, '氣* 能* 行* 血* . . .', '氣* 能* 生* 血* @ . .', '. . . . . . .'], [Object.assign({ k: '血', at: [0, 3], go: 'RRRRRR', pot: 1, end: '心', need: 3 }, o)]), L = p(); let r = HW.step(L, HW.start(L), 'R'); eq(r.S.d[0], [1, 0, 0, 0, 0], '솥이 첫 칸에 낸다'); r = HW.step(L, r.S, 'L'); eq(r.S.d[0], [1, 1, 0, 0, 0], '흐른 자리에 또 낸다'); const M = p({ stock: 2 }); eq([run(M, 'RLRLRLRL').s.got[0], run(M, 'RLRLRLRL').s.left[0]], [2, 0], '곡식이 떨어지면 안 낸다'); const N = mini([ME, '. . . . . . .', '氣* 能* 生* 血* @ . .', '. . . . . . .'], [{ k: '血', at: [0, 3], go: 'RRRRRR', pot: 1, end: '心', need: 3 }]); eq(run(N, 'RLRL').s.d[0], [1, 0, 0, 0, 0], '밀지 않으면 첫 칸이 막혀 더 안 난다'); }
  // 타기
  { const v = (s, o) => mini(['氣* 爲* 我* . = . .', s, '. . . . = . .', '. . . @ = . G', '. . . . = . .'], [Object.assign({ k: '血', at: [4, 0], go: 'DDDD', drop: [3] }, o)]), no = v('. . . . = . .'), yes = v('血* 能* 載* 氣* = . .'); ok(!HW.step(no, HW.start(no), 'R'), '싣는 문장이 없으면 못 탄다'); const r = HW.step(yes, HW.start(yes), 'R'); ok(r && r.S.me === at(yes, 4, 3), '피를 밟고 탄다'); ok(HW.play(yes, 'RRR').win, '건너가 氣海에 닿는다'); ok(!HW.step(yes, r.S, 'D'), '피가 없는 칸으로는 못 간다'); const w = v('血* 能* 載* 氣* = . .', { k: '津' }); ok(!HW.step(w, HW.start(w), 'R'), '血能載氣로는 물을 못 탄다'); const x = v('津* 能* 載* 氣* = . .', { k: '津' }); ok(HW.step(x, HW.start(x), 'R'), '津能載氣로 물을 탄다'); }
  { const m = (tear, hold, end) => mini(['氣* 能* 行* 血* 能* 載* 氣*', '氣* 爲* 我* . . . .', hold ? '氣* 能* 攝* 血* . . .' : '. . . . . . .', '. . @ . . . .', '= = = = = = ='], [{ k: '血', at: [0, 4], go: 'RRRRRR', drop: [1], tear: tear ? [4] : [], end: end ? '心' : '', need: 0 }]), L = m(0, 0, 1); let r = HW.step(L, HW.start(L), 'D'); eq(r, null, '피가 있는 칸이라야 밟는다'); let s = HW.start(L); s = HW.step(L, s, 'L').S; eq(s.d[0], [0, 0, 1, 0, 0, 0], '걸으면 피가 간다'); s = HW.step(L, s, 'R').S; r = HW.step(L, s, 'R'); s = r.S; eq([s.me, s.d[0]], [at(L, 3, 3), [0, 0, 0, 0, 1, 0]], '피가 앞서 간다');
    const go = (L, p) => { let s = HW.start(L); const ev = []; for (const d of p) { const q = HW.step(L, s, d); if (!q) return { s, ev, stop: d }; s = q.S; ev.push(q.ev); } return { s, ev }; };
    const A = mini(['氣* 能* 行* 血* 能* 載* 氣*', '氣* 爲* 我* . . . .', '. @ . . . . .', '= = = = = = ='], [{ k: '血', at: [0, 3], go: 'RRRRRR', drop: [1], tear: [4], end: '心', need: 0 }]); r = go(A, 'D'); eq([r.s.me, r.s.d[0], r.ev[0].ride], [at(A, 2, 3), [0, 0, 1, 0, 0, 0], true], '올라탄 걸음에 피와 함께 한 칸 실려 간다'); r = go(A, 'DR'); eq([r.s.me, r.s.d[0]], [at(A, 3, 3), [0, 0, 0, 1, 0, 0]], '흐르는 쪽을 누르면 탄 채로 간다'); r = go(A, 'DRR'); eq([r.s.gone, r.ev[2].gone, r.s.lost], ['血', '血', 1], '새는 피를 타면 나도 빠진다'); ok(!HW.step(A, r.s, 'U'), '빠진 뒤에는 못 움직인다');
    const B = mini(['氣* 能* 行* 血* 能* 載* 氣*', '氣* 爲* 我* . . . .', '氣* 能* 攝* 血* @ . .', '= = = = = = ='], [{ k: '血', at: [0, 3], go: 'RRRRRR', drop: [4], tear: [4, 5], end: '心', need: 0 }]); r = go(B, 'D'); eq([r.s.me, r.s.gone], [at(B, 5, 3), ''], '붙들면 안 샌다'); r = go(B, 'DR'); eq(r.stop, 'R', '탄 채로 심장에는 안 들어간다'); r = go(B, 'DUL'); eq([r.s.me, r.s.got], [at(B, 4, 2), [1]], '내리면 피는 들어간다');
    const Z = mini(['氣* 能* 行* 血* 能* 載* 氣*', '氣* 爲* 我* . . . .', '. . . . . @ .', '= = = = = = ='], [{ k: '血', at: [0, 3], go: 'RRRRRR', drop: [4, 5], end: '心', need: 0 }]); r = go(Z, 'D'); eq([r.s.me, r.s.got, r.s.d[0]], [at(Z, 5, 3), [0], [0, 0, 0, 0, 1, 1]], '마지막 칸의 피를 타면 내가 내릴 때까지 기다리고 뒤의 피도 선다'); }
  // 고인 물
  { const L = mini([ME, '氣* 能* 行* 津* . . .', '@ ~ ~ G . . .']); let r = HW.step(L, HW.start(L), 'R'); eq(r, null, '고인 물은 못 밟는다'); const M = mini([ME, '氣* 能* 行* 津* . . .', '. @ . ~ ~ G .']); r = HW.step(M, HW.start(M), 'L'); eq([r.S.p.length, r.ev.dry], [1, [at(M, 3, 2)]], '行津이면 한 걸음에 하나씩 마른다'); ok(HW.play(M, 'LRRRRR').win, '마르면 지나간다'); }
  // 한 샘
  { const j = (s, k, k2, end) => mini([ME, s, k === '津' ? '氣* 能* 行* 津* . . .' : '氣* 能* 行* 血* . . .', '氣* 能* 行* 血* @ . .', '氣* 能* 行* 津* . . .', '= = = = = = ='], [{ k: k2, at: [3, 5], go: 'RRR', end, need: 1 }, { k, at: [0, 5], go: 'RR', drop: [2], into: [0, 0] }]);
    const won = (s, a, b, e) => HW.play(j(s, a, b, e), 'RLRLRL').win; ok(!won('. . . . . . .', '津', '血', '心'), '문장이 없으면 안 넘어간다'); ok(won('津* 血* 同* 源* . . .', '津', '血', '心'), '津血同源: 물이 피로'); ok(won('津* 血* 同* 源* . . .', '血', '津', '膀胱'), '津血同源: 피가 물로'); ok(won('津* 可* 化* 爲* 血* . .', '津', '血', '心') && !won('津* 可* 化* 爲* 血* . .', '血', '津', '膀胱'), '津可化爲血은 한쪽으로만'); ok(won('血* 可* 化* 爲* 津* . .', '血', '津', '膀胱') && !won('血* 可* 化* 爲* 津* . .', '津', '血', '心'), '血可化爲津도 한쪽으로만'); for (const s of ['精血', '乙癸', '肝腎']) ok(won(`${s[0]}* ${s[1]}* 同* 源* . . .`, '精', '血', '心'), s + '同源: 精이 피로'); ok(!won('津* 血* 同* 源* . . .', '精', '血', '心') && !won('汗* 血* 同* 源* . . .', '津', '血', '心') && !won('乙* 癸* 同* 源* . . .', '津', '血', '心'), '남의 짝으로는 안 넘어간다'); }
  // 피가 된 나
  { const L = mini(['血* 爲* 我* . . . .', '= = = = = . .', '. . . . = . .', '. . . . = . .'], [{ k: '血', at: [0, 1], go: 'RRRRDD', drop: [0, 2], end: '心', need: 2 }]); let r = HW.step(L, HW.start(L), 'R'); eq(r.S.d[0], [0, 1, 0, 1, 0, 0], '방울이 모두 내 말을 듣는다'); eq(HW.step(L, r.S, 'L').S.d[0], [1, 0, 1, 0, 0, 0], '거꾸로도 간다'); ok(!HW.step(L, HW.start(L), 'U') && !HW.step(L, HW.start(L), 'D'), '관을 따라서만 간다'); r = HW.play(L, 'RRDR'); eq(r.s.d[0], [0, 0, 0, 1, 0, 1], '굽이에서 저마다 제 길'); }

  // ---------- 따로 짠 셈과 견주기 ----------
  // 같은 규칙을 다른 꼴로 다시 썼다: 판을 글자판으로 펴 놓고 한 칸씩 본다
  const slow = (L, s, d) => {
    const V = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }, [dx, dy] = V[d], W = L.W, H = L.H, xy = c => [c % W, (c / W) | 0], in0 = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const lit = t => { const g = Array.from({ length: H }, () => Array(W).fill('　')); t.forEach((c, i) => { const [x, y] = xy(c); g[y][x] = L.w[i]; }); const lines = g.map(r => r.join('')).concat(Array.from({ length: W }, (_, x) => g.map(r => r[x]).join(''))), out = []; for (const q of Object.keys(HW.SENT)) if (lines.some(l => l.includes(q))) out.push(q); return out; };
    const has = (ls, ...a) => a.some(q => ls.includes(q)), can = ls => ({ 行血: has(ls, '氣能行血', '氣爲血之帥', '氣行則血行') && !has(ls, '氣滯則血瘀'), 攝血: has(ls, '氣能攝血', '氣爲血之帥') && !has(ls, '氣不攝血'), 生血: has(ls, '氣能生血', '氣爲血之帥'), 行津: has(ls, '氣能行津') && !has(ls, '水停則氣阻'), 攝津: has(ls, '氣能攝津'), 生津: has(ls, '氣能生津'), 養: has(ls, '血能養氣', '血爲氣之母'), 載血: has(ls, '血能載氣', '血爲氣之母', '血爲氣之宅'), 載津: has(ls, '津能載氣'), 津血: has(ls, '津血同源', '津可化爲血'), 血津: has(ls, '津血同源', '血可化爲津'), 精血: has(ls, '精血同源', '乙癸同源', '肝腎同源') });
    let ls = lit(s.t); if (s.gone) return null; let E = can(ls); const o = JSON.parse(JSON.stringify(s)), kind = T => T.k === '津' ? '津' : '血'; o.n++; o.gone = '';
    const spill = rider => L.tubes.forEach((T, k) => { if (E['攝' + kind(T)]) return; o.d[k] = o.d[k].map((v, i) => { if (v && T.tear[i]) { o.lost++; if (rider && rider[0] === k && rider[1] === i) o.gone = T.k; return 0; } return v; }); });
    if (has(ls, '血爲我')) {
      let any = false; L.tubes.forEach((T, k) => { if (T.k !== '血') return; const cell = T.cells.concat(T.end >= 0 ? [T.end] : []).map(xy), want = o.d[k].map((v, i) => { if (!v) return null; const t = [cell[i][0] + dx, cell[i][1] + dy], same = j => cell[j] && cell[j][0] === t[0] && cell[j][1] === t[1]; return same(i + 1) ? i + 1 : same(i - 1) && i > 0 ? i - 1 : null; }), n = T.cells.length;
        let a = o.d[k].slice(); for (let i = n - 1; i >= 0; i--) if (want[i] === i + 1) { if (i + 1 === n) { a[i] = 0; o.got[k]++; any = true; } else if (!a[i + 1]) { a[i] = 0; a[i + 1] = 2; any = true; } } for (let i = 1; i < n; i++) if (a[i] === 1 && want[i] === i - 1 && !a[i - 1]) { a[i] = 0; a[i - 1] = 2; any = true; } o.d[k] = a.map(v => v ? 1 : 0); }); if (!any) return null; spill(null); return o; }
    if (!has(ls, '氣爲我')) return null;
    const [mx, my] = xy(s.me), tx = mx + dx, ty = my + dy, find = c => { for (let k = 0; k < L.tubes.length; k++) { const i = L.tubes[k].cells.indexOf(c); if (i >= 0) return [k, i]; } return null; }, here = find(s.me); let drift = false;
    if (here && s.d[here[0]][here[1]]) { const T = L.tubes[here[0]], nx = T.cells[here[1] + 1]; if (E['載' + T.k] && E['行' + kind(T)] && nx !== undefined && in0(tx, ty) && nx === ty * W + tx && !s.d[here[0]][here[1] + 1]) drift = true; }
    if (!drift) {
      if (!in0(tx, ty)) return null; const to = ty * W + tx, organ = L.tubes.some(T => T.pot === to || T.end === to), q = find(to); if (L.wall[to] || organ || s.p.includes(to)) return null; if (q && !(s.d[q[0]][q[1]] && E['載' + L.tubes[q[0]].k])) return null;
      const chain = []; let x = tx, y = ty; for (;;) { const c = y * W + x, ti = s.t.indexOf(c), oi = s.o.indexOf(c); if (!in0(x, y)) return null; if (ti < 0 && oi < 0) { if (chain.length && (L.wall[c] || L.tubes.some(T => T.pot === c || T.end === c || T.cells.includes(c)) || s.p.includes(c) || c === L.sea)) return null; break; } if (ti >= 0 && L.fix[ti]) return null; if (oi >= 0 && !E['養']) return null; chain.push([ti >= 0 ? 't' : 'o', ti >= 0 ? ti : oi]); x += dx; y += dy; }
      chain.forEach(([a, i]) => { o[a][i] += dy * W + dx; }); o.me = to; if (chain.some(c => c[0] === 't')) { ls = lit(o.t); E = can(ls); }
    }
    if (E['行津'] && o.p.length) o.p.shift(); let ride = find(o.me); if (ride && !(o.d[ride[0]][ride[1]] && E['載' + L.tubes[ride[0]].k])) ride = null;
    L.tubes.forEach((T, k) => { if (!E['行' + kind(T)]) return; const last = T.cells.length - 1; for (let i = last; i >= 0; i--) { if (!o.d[k][i]) continue; const mine = ride && ride[0] === k && ride[1] === i; if (i < last) { if (!o.d[k][i + 1]) { o.d[k][i + 1] = 1; o.d[k][i] = 0; if (mine) { ride = [k, i + 1]; o.me = T.cells[i + 1]; } } } else if (!mine) { if (T.end >= 0) { o.d[k][i] = 0; o.got[k]++; } else if (T.into && E[{ 津: '津血', 血: '血津', 精: '精血' }[T.k]] && !o.d[T.into[0]][T.into[1]]) { o.d[k][i] = 0; o.d[T.into[0]][T.into[1]] = 1; } } } });
    spill(ride); L.tubes.forEach((T, k) => { if (T.pot >= 0 && E['生' + kind(T)] && o.left[k] > 0 && !o.d[k][0]) { o.d[k][0] = 1; if (T.stock < 99) o.left[k]--; } });
    if (drift && JSON.stringify([o.d, o.me]) === JSON.stringify([s.d, s.me])) return null; return o;
  };
  { let seed = 99, steps = 0, wall = 0, lit = new Set(); const rnd = k => (seed = (seed * 1103515245 + 12345) >>> 0, (seed >>> 8) % k);
    for (const L of OLD) for (let g = 0; g < 26; g++) { let s = HW.start(L); const lead = rnd(3) ? L.sol.slice(0, rnd(L.sol.length + 1)) : ''; for (let i = 0; i < 70; i++) { const d = i < lead.length ? lead[i] : 'LRUD'[rnd(4)], a = HW.step(L, s, d), b = slow(L, s, d), A = a && a.S; n++; if (JSON.stringify(A) !== JSON.stringify(b)) assert.fail(`${L.id} ${g}판 ${i}걸음 ${d}: 두 셈이 다름\n${JSON.stringify(A)}\n${JSON.stringify(b)}`); steps++; if (!a) { wall++; continue; } HW.read(L, a.S.t).on.forEach(r => lit.add(r.s)); eq(a.ev.win, HW.won(L, a.S), '이김'); s = a.S; if (s.gone || a.ev.win) break; } }
    ok(steps > 15000 && wall > 3000, `견준 걸음 ${steps} · 막힌 걸음 ${wall}`); ok(lit.size >= 19, '견주는 동안 켜진 문장 ' + lit.size); }


  // ---------- 넓힌 책장의 규칙: 문 · 밸브 · 방 · 찍혀 나오는 활자 · 치밂과 꺼짐 · 한 글자만 다른 줄 ----------
  {
    const A = { auto: ['我氣'] }, mk = (map, tubes, o) => mini(map, tubes, Object.assign({}, A, o)), go = (L, p) => { let s = HW.start(L); for (const d of p) { const r = HW.step(L, s, d); if (!r) return null; s = r.S; } return s; };
    eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].p === 'c').length, 17, '氣 부분의 문장 열일곱');
    // 늘 서 있는 일
    { const L = mk(['. @ .']), L0 = mini(['. @ .']); ok(HW.step(L, HW.start(L), 'R') && !HW.step(L0, HW.start(L0), 'R'), 'auto: 문장 없이도 내가 氣'); }
    // 문: need 는 그 일이 서야, shut 은 그 일이 안 서야 지나간다. 활자는 문 칸에 못 들어간다
    { const m = (s, d) => mk([s, '@ R . G'], [], { door: { R: d } }), cold = m('氣* 主* 濡* 之*', { need: '煦', han: '寒' }), warm = m('氣* 主* 煦* 之*', { need: '煦', han: '寒' }), inv = m('氣* 主* 煦* 之*', { shut: '煦', han: '寒' }), inv0 = m('氣* 主* 濡* 之*', { shut: '煦', han: '寒' });
      ok(!HW.step(cold, HW.start(cold), 'R') && HW.step(warm, HW.start(warm), 'R'), '문: 맞는 문장이 서야 열린다'); ok(!HW.step(inv, HW.start(inv), 'R') && HW.step(inv0, HW.start(inv0), 'R'), '문: shut 은 거꾸로'); ok(HW.play(warm, 'RRR').win, '열린 문을 지나 氣海에 닿는다');
      const push = mk(['氣* 主* 煦* 之*', '@ 血 R .'], [], { door: { R: { need: '煦', han: '寒' } } }); ok(!HW.step(push, HW.start(push), 'R'), '열린 문에도 활자는 못 민다');
      assert.throws(() => mk(['@ R .'], []), /무엇으로 열리는지/); n++; assert.throws(() => mk(['@ . .', 'R . .'], [{ k: '氣', at: [0, 1], go: 'RR' }], { door: { R: { need: '煦' } } }), /겹침/); n++; }
    // 문장이 서는 그 걸음에 문이 열린다(민 다음 걸음부터 지나간다)
    { const L = mk(['氣* 主* . 之* .', '. . 煦 . .', '. . @ R G'], [], { door: { R: { need: '煦', han: '寒' } } }); ok(!HW.step(L, HW.start(L), 'R'), '아직 닫힘'); const s = go(L, 'U'); eq(on(L, s.t), ['氣主煦之'], '밀어 넣으면 선다'); ok(HW.play(L, 'UDRR').win, '문장을 세운 뒤에는 문을 지나 氣海에 닿는다'); }
    // 관: 이름을 안 적은 갈래는 늘 흐르고 안 샌다. 적으면 그 일이 서야 한다
    { const L = mk(['. @ .', '= = ='], [{ k: '氣', at: [0, 1], go: 'RR', drop: [0], tear: [1], end: '肺', need: 1 }]); const s = go(L, 'RL'); eq([s.d[0], s.got[0], s.lost], [[0, 0], 1, 0], '氣의 관: 걸으면 흐르고, 터진 칸에서도 안 샌다'); ok(HW.play(L, 'RL').win, '끝의 장부가 받으면 풀린다');
      const P = (s, f) => mk([s, '. . . @ . .', '= = = = = ='], [{ k: '氣', at: [0, 2], go: 'RRRRR', pot: 1, end: '臟腑', need: 1, f }]), dry = P('人* 受* 氣* 于* 脾* .', { make: '受穀' }), wet = P('人* 受* 氣* 于* 穀* .', { make: '受穀' });
      eq(go(dry, 'RLRL').d[0], [0, 0, 0, 0], '솥: 적은 일이 안 서면 안 난다'); eq(go(wet, 'RLRL').d[0], [1, 1, 1, 1], '솥: 서면 걸음마다 난다'); eq(go(wet, 'RLRLR').got[0], 1, '다섯 걸음째에 닿는다'); }
    // 밸브: 그 칸의 어귀를 막는다. 칸 수와 같은 번호는 끝의 장부 앞
    { const V = (s, lock) => mk([s, '. . @ . .', '= = = = ='], [{ k: '氣', at: [0, 2], go: 'RRRR', drop: [0], end: '肺', need: 1, lock }]), a = V('. . . . .', { 2: '入胃' }), b = V('穀* 入* 于* 胃* .', { 2: '入胃' }), c = V('. . . . .', { 4: '入胃' }), d = V('穀* 入* 于* 胃* .', { 4: '入胃' });
      eq(go(a, 'RLRLRL').d[0], [0, 1, 0, 0], '밸브 앞에서 멈춘다'); eq(go(b, 'RLRL').got[0], 1, '문장이 서면 지나간다'); eq([go(c, 'RLRLRL').d[0], go(c, 'RLRLRL').got[0]], [[0, 0, 0, 1], 0], '장부 앞의 밸브'); eq(go(d, 'RLRL').got[0], 1, '장부 앞의 밸브가 열린다');
      assert.throws(() => V('. . . . .', { 5: '入胃' }), /밸브/); n++; assert.throws(() => V('. . . . .', { 0: '入胃' }), /밸브/); n++; }
    // 한 솥에서 두 관이 나온다
    { const L = mk(['. @ .', '. . .', '= = =', '. . .'], [{ k: '氣', at: [1, 2], go: 'R', pot: 1 }, { k: '濁', at: [1, 2], go: 'L', pot: 1 }]); eq(go(L, 'RL').d, [[1], [1]], '두 관이 한 솥을 나눠 쓴다'); }
    // 서 있어야 하는 일
    { const m = s => mk([s, '@ . . G'], [], { goal: ['煦'] }); ok(!HW.play(m('氣* 主* 濡* 之*'), 'RRR').win && HW.play(m('氣* 主* 煦* 之*'), 'RRR').win, 'goal: 닿아도 그 일이 서 있어야 풀린다'); }
    // 치밀면 아래로 못 가고, 꺼지면 위로 못 간다. 치법의 문장이 서면 풀린다
    { const m = rows => mk(rows.concat(['. . . . . .', '. @ . . . .', '. . . . . .'])), up = m(['上* 升* 太* 過* . .']), down = m(['上* 昇* 不* 及* . .']), cure = m(['上* 升* 太* 過* . 氣*', '. . . . . 逆*', '. . . . . ⇓*', '. . . . . 降*', '. . . . . 氣*']), d = L => 'LRUD'.split('').filter(q => HW.step(L, HW.start(L), q)).join('');
      eq([d(up), d(down)], ['LRU', 'LRD'], '浮는 아래를, 沈은 위를 막는다'); eq(d(cure), 'LRUD', '氣逆⇒降氣가 서면 다시 내려간다'); const E = HW.read(cure, cure.t0).E; eq([E['浮'], E['不浮']], [0, 1], '不이 붙은 일이 그 일을 끈다'); ok(cure.dn[cure.w.indexOf('⇒')] && cure.w.indexOf('⇓') < 0, '⇓ 는 ⇒ 와 같은 글자'); eq(on(cure), ['上升太過', '氣逆⇒降氣'], '세로로 선 치법'); }
    // 한 글자만 다른 줄: 내가 놓은 활자가 든 줄만 헛문장으로 친다. 첫 책장의 판에서는 안 따진다
    { const bad = (L, t) => HW.read(L, t || L.t0).bad.map(r => r.s + '>' + (r.near || '')), L = mk(['. 爲* 氣* 之* 主*', '腎 . . . .', '@ . . . .']), s = go(L, 'RU') || go(L, 'U');
      eq(HW.near('腎爲氣之主') && HW.near('腎爲氣之主').s, '肺爲氣之主', 'near: 한 글자만 다른 교재의 문장'); eq(HW.near('腎爲氣之主').i, 0, 'near: 다른 자리'); eq([HW.near('肺爲氣之主'), HW.near('血能行血'), HW.near('腎爲血之主')], [null, null, null], 'near: 교재의 문장 · 첫 책장의 문장 · 두 글자 다른 줄은 아니다');
      const M = mk(['腎 爲* 氣* 之* 主*', '. . . . .', '@ . . . .']), I = mk(['腎* 爲* 氣* 之* 主*', '. . . . .', '@ . . . .']), O = mini(['腎 爲* 氣* 之* 主*', '氣* 爲* 我* . .', '@ . . . .'], [], { id: 'a1' });
      eq([bad(M), bad(I), bad(O)], [['腎爲氣之主>肺爲氣之主'], [], []], '나무 활자가 든 줄만, 넓힌 책장에서만'); ok(HW.isForm('氣逆⇒升提') && !HW.SENT['氣逆⇒升提'] && !HW.isForm('氣逆⇒降氣升'), '병과 치법의 짝이 틀린 줄은 꼴만 문장'); eq(HW.maxLen(), Math.max(...Object.keys(HW.SENT).map(q => Array.from(q).length)), '가장 긴 문장만큼 읽는다'); }
    // 아직 안 찍힌 활자: 빈 틀은 길을 막고, 그 글자가 드는 문장이 갖춰지면 찍혀 나온다
    { const L = mk(['@ 氣 . 主* 煦? 之*', '. . . . . .']), s0 = HW.start(L); eq([s0.t[L.w.indexOf('煦')], L.molds], [-1 - 4, 1], '빈 틀의 자리는 음수'); eq(on(L), [], '안 찍힌 활자는 안 읽힌다');
      const r = HW.step(L, s0, 'R'); eq([r.S.t[L.w.indexOf('煦')], r.ev.cast], [4, [L.w.indexOf('煦')]], '문장이 갖춰지면 찍혀 나온다'); eq(on(L, r.S.t), ['氣主煦之'], '찍힌 활자로 문장이 선다');
      const B = mk(['. . 煦? @', '. 血 . .']); ok(!HW.step(B, HW.start(B), 'L'), '빈 틀은 못 지나간다'); const C = mk(['@ 血 煦? .']); ok(!HW.step(C, HW.start(C), 'R'), '빈 틀로 활자를 못 민다'); eq(HW.cast(B, B.t0), null, '갖춰지지 않으면 안 찍힌다'); }
    // 방: 제 활자가 들어야 풀린다
    { const m = w => mk([`@ ${w} a .`], [], { room: { a: { w: '肺', han: '肺' } } }); ok(HW.play(m('肺'), 'R').win && !HW.play(m('腎'), 'R').win, '방에 제 활자'); assert.throws(() => mk(['@ a .'], []), /들일 글자/); n++; }
  }
  // ---------- 元宗營衛: 미끄러지는 걸음 · 고리로 도는 관 · 한 장부에 닿는 두 관 ----------
  {
    const A = { auto: ['我氣'] }, mk = (map, tubes, o) => mini(map, tubes, Object.assign({}, A, o)), go = (L, p) => { let s = HW.start(L); for (const d of p) { const r = HW.step(L, s, d); if (!r) return null; s = r.S; } return s; };
    eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].p === 'd').length, 20, '元宗營衛 부분의 문장 스물');
    // 滑: 한 걸음에 막히는 데까지 간다. 활자는 처음 한 칸만 밀고, 그 앞에서 멎는다. 氣海에 닿으면 멎는다. 관 위로는 안 미끄러진다
    { const m = (top, row, o) => mk([top, row], [], o), far = m('慓* 疾* 滑* 利* . .', '@ . . . . .'), not = m('慓* 疾* 濡* 利* . .', '@ . . . . .'), r = HW.step(far, HW.start(far), 'R');
      eq([r.S.me, r.ev.slide], [at(far, 5, 1), 4], '滑: 벽까지 미끄러진다'); eq([go(not, 'R').me, HW.step(not, HW.start(not), 'R').ev.slide], [at(not, 1, 1), undefined], '문장이 없으면 한 칸');
      const tl = m('慓* 疾* 滑* 利* . .', '@ . . 血 . .'), s1 = go(tl, 'R'), r2 = HW.step(tl, s1, 'R'); eq([s1.me, s1.t[tl.w.indexOf('血')]], [at(tl, 2, 1), at(tl, 3, 1)], '활자 앞에서 멎는다(미끄러지며 밀지는 않는다)'); eq([r2.S.me, r2.S.t[tl.w.indexOf('血')], r2.ev.slide], [at(tl, 3, 1), at(tl, 4, 1), undefined], '부딪힌 활자는 한 칸만 민다');
      const sea = m('慓* 疾* 滑* 利* . .', '@ . G . . .'); eq(go(sea, 'R').me, at(sea, 2, 1), '氣海에서 멎는다'); ok(HW.play(sea, 'R').win, '미끄러져 닿아도 풀린다');
      const door = mk(['慓* 疾* 滑* 利* . .', '@ . . R . .'], [], { door: { R: { need: '煦', han: '寒' } } }); eq(go(door, 'R').me, at(door, 2, 1), '닫힌 문 앞에서 멎는다');
      const tube = mk(['慓* 疾* 滑* 利* . .', '@ . . = = .'], [{ k: '氣', at: [3, 1], go: 'R', drop: [0], f: { ride: '*' } }]); eq(go(tube, 'R').me, at(tube, 2, 1), '관 앞에서 멎는다');
      // 문장이 서는 바로 그 걸음부터 미끄러진다(민 쪽은 활자에 막혀 그대로)
      const now = mk(['慓* 疾* . 利* . .', '. . 滑 . . .', '. . @ . . .']); eq([go(now, 'U').me, go(now, 'UR').me, go(now, 'UL').me], [at(now, 2, 1), at(now, 5, 1), at(now, 0, 1)], '세운 걸음에는 제자리, 다음 걸음부터 끝까지'); }
    // 고리로 도는 관: 걸음마다 모든 방울이 한 칸씩 돈다. 0 번 밸브는 끝 칸에서 첫 칸으로 넘어가는 이음매
    { const R = (o, top) => mk([top || '. . . . . .', '. . = = . .', '@ . = = . .'], [Object.assign({ k: '營', ring: 1, at: [2, 1], go: 'RDL' }, o)]);
      const free = R({ drop: [0] }); eq([free.tubes[0].ring, free.tubes[0].cells, go(free, 'R').d[0], go(free, 'RLRL').d[0]], [true, [8, 9, 15, 14], [0, 1, 0, 0], [1, 0, 0, 0]], '고리: 끝 칸 다음은 첫 칸');
      const shut = R({ drop: [1, 3], lock: { 0: '環' } }); eq(go(shut, 'RLRL').d[0], [0, 0, 1, 1], '닫힌 이음매 앞에서 줄지어 선다');
      const open = R({ drop: [1, 3], lock: { 0: '環' } }, '如* 環* 無* 端* . .'); eq([go(open, 'R').d[0], go(open, 'RLRL').d[0]], [[1, 0, 1, 0], [0, 1, 0, 1]], '如環無端이 서면 이음매를 넘어 끝없이 돈다');
      const two = R({ drop: [0, 1] }); eq([go(two, 'R').d[0], HW.step(two, HW.start(two), 'R').ev.log], [[0, 1, 1, 0], [['flow', 0, 1, 0, 2], ['flow', 0, 0, 0, 1]]], '잇닿은 방울은 함께 돌고, 앞의 것부터 적힌다');
      const stop = R({ drop: [0], f: { flow: '周' } }), run = R({ drop: [0], f: { flow: '周' } }, '營* 周* 不* 休* . .'); eq([go(stop, 'RL').d[0], go(run, 'RL').d[0]], [[1, 0, 0, 0], [0, 0, 1, 0]], '도는 일이 적혀 있으면 그 문장이 서야 돈다');
      // 타기: 방울이 있는 칸에만 들고, 탄 채로 고리를 돈다. 앞 칸에 방울이 있어도 함께 도니 앞으로 갈 수 있다
      const ride = R({ drop: [2], f: { ride: '*' } }), no = R({ drop: [2] }); ok(!go(no, 'RR') && !go(ride, 'RLRLR') === false, '탈 수 있어야 든다'); eq([go(ride, 'RR').me, go(ride, 'RRRDLU').me, go(ride, 'RRL').me], [8, 8, 7], '탄 채로 한 바퀴 · 내리면 방울만 간다');
      const pair = R({ drop: [2, 3], f: { ride: '*' } }), s3 = go(pair, 'RRR'); eq([s3.me, s3.d[0]], [9, [0, 1, 1, 0]], '뒤 방울을 타고 앞 방울과 함께 돈다');
      assert.throws(() => R({ pot: 1 }), /고리가 아님/); n++; assert.throws(() => mk(['. . . . .', '@ = = = .'], [{ k: '營', ring: 1, at: [1, 1], go: 'RR' }]), /고리가 아님/); n++; assert.throws(() => mk(['@ = = = =', '. . . . .'], [{ k: '營', ring: 1, at: [1, 0], go: 'RRR' }]), /고리가 아님/); n++; assert.throws(() => R({ lock: { 4: '環' } }), /밸브/); n++; }
    // 脈 밖으로 다니는 길은 그림만 다르다(규칙은 여느 관과 같다)
    { const m = bare => mk(['. @ .', '= = ='], [{ k: '衛', bare, at: [0, 1], go: 'RR', drop: [0], end: '皮膚', need: 1 }]), a = m(1), b = m(0); eq([a.tubes[0].bare, b.tubes[0].bare], [true, false], 'bare'); eq(go(a, 'RL'), go(b, 'RL'), 'bare 는 셈을 안 바꾼다'); }
    // 두 관이 한 장부에 닿는다: 둘 다 닿아야 풀린다
    { const m = has => mk(['@ . .', '= = ='], [{ k: '氣', at: [0, 1], go: 'R', drop: [0], end: '膻中', need: 1 }, { k: '穀', at: [2, 1], go: 'L', drop: has ? [0] : [], end: '膻中', need: 1 }]), L = m(1), L1 = m(0); eq([L.tubes[0].end, L.tubes[1].end], [at(L, 1, 1), at(L, 1, 1)], '끝 칸이 같다'); ok(HW.play(L, 'R').win && !HW.play(L1, 'R').win, '두 갈래가 다 닿아야 한다'); }
    // 문장이 서 있어야 안 흩어진다(이름을 적은 hold)
    { const m = top => mk([top, '. . @ . . .', '= = = = = ='], [{ k: '氣', at: [0, 2], go: 'RRRRR', drop: [1], tear: [2], end: '膻中', need: 1, f: { hold: '積' } }]), leak = m('宗* 氣* 積* 於* 脈* 中*'), keep = m('宗* 氣* 積* 於* 胸* 中*'); eq([go(leak, 'RLRL').got[0], go(leak, 'RLRL').lost, go(keep, 'RLRL').got[0]], [0, 1, 1], '宗氣積於胸中이 서야 터진 칸을 지난다'); }
  }

  // ---------- 血: 내가 곧 글자(self) · 누우면 피가 내 손을 따른다 ----------
  {
    const A = { auto: ['我氣'], self: '氣' }, mk = (map, tubes, o) => mini(map, tubes, Object.assign({}, A, o)), go = (L, p) => { let s = HW.start(L); for (const d of p) { const r = HW.step(L, s, d); if (!r) return null; s = r.S; } return s; };
    eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].p === 'e').length, 23, '血 부분의 문장 스물셋');
    // 내가 선 자리가 氣로 읽힌다: 빈자리에 서면 서고, 떠나면 꺼진다. 활자를 밀지 않은 걸음에도 다시 읽는다
    { const L = mk(['血* 非* . 不* 運*', '. . @ . .']); eq([L.selfI, L.w[L.selfI], L.fix[L.selfI], HW.start(L).t[L.selfI]], [4, '氣', false, at(L, 2, 1)], '보이지 않는 활자가 내 자리에 있다'); eq(on(L), [], '처음에는 안 선다');
      const r = HW.step(L, HW.start(L), 'U'); eq([on(L, r.S.t), r.E['運'], r.ev.push.length, r.S.t[L.selfI]], [['血非氣不運'], 1, 0, at(L, 2, 0)], '빈자리에 서면 선다(민 것이 없어도 다시 읽는다)'); const r2 = HW.step(L, r.S, 'D', r.E); eq([on(L, r2.S.t), !!r2.E['運']], [[], false], '떠나면 꺼진다'); eq(HW.play(L, 'UD').lit, ['血非氣不運'], '풀이를 따라가며 켜진 문장에 든다');
      eq(HW.start(L).t, L.t0, '처음 상태는 그대로다'); const plain = mini(['血* 非* . 不* 運*', '. . @ . .'], [], { auto: ['我氣'] }); eq([plain.selfI, on(plain, go(plain, 'U').t)], [-1, []], 'self 를 안 적은 판에서는 빈자리가 그냥 빈자리다'); }
    // 세로로도 읽힌다
    { const L = mk(['. 食* .', '@ . .', '. 入* .', '. 胃* .']); eq(on(L, go(L, 'R').t), ['食氣入胃'], '세로 줄의 빈자리'); }
    // 그 걸음에 선 문장이 그 걸음의 관을 움직인다: 내가 빈자리에 드는 걸음에만 흐른다
    { const L = mk(['血* 非* . 不* 運*', '. . @ . .', '= = = = ='], [{ k: '血', at: [0, 2], go: 'RRR', drop: [0], end: '心', need: 1, f: { flow: '運', hold: '*', make: '', turn: '', ride: '' } }]);
      eq([go(L, 'U').d[0], go(L, 'UD').d[0], go(L, 'UDU').d[0], go(L, 'UDUDU').d[0], go(L, 'UDUDU').got[0]], [[0, 1, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0], 1], '들 때마다 한 칸'); ok(HW.play(L, 'UDUDU').win && !HW.play(L, 'UDUD').win, '氣가 밀어야 닿는다'); }
    // 문은 문장이 서 있던 자리에서 내딛는 걸음에 열려 있다
    { const m = organ => mk(['# 食* # #', '@ . A G', '# 入* # #', `# ${organ}* # #`], [], { door: { A: { need: '食入', han: '胃' } } }), L = m('胃'), N = m('腎'); ok(HW.play(L, 'RRR').win, '빈자리에서 문으로, 문에서 氣海로'); ok(go(N, 'R') && !go(N, 'RR'), '문장이 안 서면 문 앞에서 막힌다'); eq(HW.solve(L).path, 'RRR', '풀이 찾기도 내 자리를 읽는다'); eq(HW.solve(L, { ban: ['食氣入胃'] }).path, null, '그 문장을 끄면 안 풀린다'); }
    // 한 글자만 다른 줄: 나와 쇠 활자만으로 이룬 줄은 따지지 않고, 나무 활자가 든 줄만 헛문장으로 친다
    { const bad = (L, s) => HW.read(L, s.t).bad.map(r => r.s + '>' + r.near), W = mk(['心* . 充* 盈', '. @ . .']), I = mk(['心* . 充* 盈*', '. @ . .']); eq([bad(W, go(W, 'U')), bad(I, go(I, 'U'))], [['心氣充盈>心氣充沛'], []], '내가 든 줄의 헛문장'); }
    // 미끄러져 멎은 자리에서도 읽는다
    { const L = mk(['慓* 疾* 滑* 利* . . . 血*', '. . . . . . . 非*', '@ . . . . . . .', '. . . . . . . 不*', '. . . . . . . 運*']), r = HW.step(L, HW.start(L), 'R'); eq([r.S.me, r.ev.slide, on(L, r.S.t).includes('血非氣不運'), r.E['運']], [at(L, 7, 2), 6, true, 1], '미끄러져 든 빈자리'); }
    // 방울을 타고 떠내려가도 내 글자가 따라온다
    { const L = mk(['. . 血* 非* . 不* 運*', '@ = = = = . .'], [{ k: '津', at: [1, 1], go: 'RRR', drop: [0], f: { flow: '*', hold: '*', make: '', turn: '', ride: '*' } }]), s = go(L, 'RR'); eq([s.me, s.t[L.selfI]], [at(L, 3, 1), at(L, 3, 1)], '탄 채로 간 자리'); }
    assert.throws(() => mini(['血* 非* . 不* 運*'], [], { auto: ['我氣'], self: '氣' }), /self/); n++; assert.throws(() => mini(['@ . .'], [], { auto: ['我氣'], self: '氣血' }), /self/); n++;
    // 人臥血歸於肝: 내가 잠들고 피가 방향을 따른다(관을 따라 앞으로도 뒤로도). 못 가는 쪽으로는 아무 일도 없다
    { const L = mini(['人* 臥* 血* 歸* 於* 肝*', '. @ . . . .', '= = = = = ='], [{ k: '血', at: [0, 2], go: 'RRRRR', drop: [1], end: '肝', need: 1, f: { flow: '', hold: '*', make: '', turn: '', ride: '' } }], { auto: ['我氣'] }), E = HW.read(L, L.t0).E; eq([E['我血'], E['我氣'], E['歸肝']], [1, 0, 1], '누우면 내가 피다'); eq([go(L, 'R').d[0], go(L, 'R').me, go(L, 'L').d[0]], [[0, 0, 1, 0, 0], at(L, 1, 1), [1, 0, 0, 0, 0]], '방향이 피의 길'); ok(!HW.step(L, HW.start(L), 'U') && !HW.step(L, HW.start(L), 'D'), '피가 못 가는 쪽'); ok(HW.play(L, 'RRRR').win, '끝의 장부에 닿는다'); }
  }

  // ---------- 水液: 묽은 활자는 흘러가고(run) · 고인 물은 적어 둔 일에 빠진다(dry) ----------
  {
    const A = { auto: ['我氣'], run: '津' }, mk = (map, tubes, o) => mini(map, tubes, Object.assign({}, A, o)), st = (L, d) => HW.step(L, HW.start(L), d), T = (L, w) => L.w.indexOf(w);
    eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].p === 'f').length, 27, '水液 부분의 문장 스물일곱');
    // 묽은 활자는 한번 밀리면 막힐 때까지 간다. 나는 한 칸만 간다. 걸쭉한 활자(液)는 민 만큼만 간다
    { const L = mk(['@ 津 . . . .']), r = st(L, 'R'); eq([r.S.me, r.S.t[T(L, '津')], r.ev.run], [at(L, 1, 0), at(L, 5, 0), [[T(L, '津'), 3]]], '벽까지 흘러간다');
      const N = mini(['@ 津 . . . .'], [], { auto: ['我氣'] }), q = st(N, 'R'); eq([q.S.t[T(N, '津')], q.ev.run], [at(N, 2, 0), undefined], 'run 을 안 적은 판에서는 한 칸');
      const Y = mk(['@ 液 . . . .']), y = st(Y, 'R'); eq([y.S.t[T(Y, '液')], y.ev.run], [at(Y, 2, 0), undefined], '液은 민 만큼만');
      const F = mk(['@ 津* . . . .']); ok(!st(F, 'R'), '박힌 활자는 흘러가지 않는다(밀리지도 않는다)'); }
    // 멎는 곳: 활자 · 벽 · 고인 물 · 氣海 · 문 · 빈 틀 · 관 앞. 앞이 막힌 채 밀리면 한 칸
    { const stop = (row, o, tubes) => { const L = mk([row, '. . . . . .'], tubes, o), r = st(L, 'R'); return [r.S.t[T(L, '津')] % L.W, r.ev.run ? r.ev.run[0][1] : 0]; };
      eq(stop('@ 津 . . 液 .'), [3, 1], '활자 앞에서 멎는다'); eq(stop('@ 津 . . # .'), [3, 1], '벽 앞에서 멎는다'); eq(stop('@ 津 . . ~ .'), [3, 1], '고인 물 앞에서 멎는다'); eq(stop('@ 津 . . G .'), [3, 1], '氣海 앞에서 멎는다');
      eq(stop('@ 津 . . R .', { door: { R: { need: '煦', han: '寒' } } }), [3, 1], '문 앞에서 멎는다'); eq(stop('@ 津 . . 煦? .'), [3, 1], '빈 틀 앞에서 멎는다'); eq(stop('@ 津 . . = =', {}, [{ k: '水', at: [4, 0], go: 'R', drop: [0] }]), [3, 1], '관 앞에서 멎는다');
      eq(stop('@ 津 液 . . .'), [2, 0], '앞이 막힌 채 밀리면 한 칸'); eq(stop('@ 津 . . . .', { run: '液' }), [2, 0], '적어 둔 글자만 흘러간다'); }
    // 줄로 밀면 앞엣것부터 흘러간다
    { const L = mk(['@ 液 津 . . .']), r = st(L, 'R'); eq([r.S.t[T(L, '液')], r.S.t[T(L, '津')], r.ev.run], [at(L, 2, 0), at(L, 5, 0), [[T(L, '津'), 2]]], '줄의 앞에 선 津은 떠나고 뒤의 液은 한 칸');
      const B = mk(['@ 津 津 . . .']), b = st(B, 'R'); eq([b.S.t.slice().sort((x, y) => x - y), b.ev.run], [[at(B, 4, 0), at(B, 5, 0)], [[1, 2], [0, 2]]], '津 둘이 줄지어 흘러가 차례로 멎는다'); }
    // 흘러가 닿은 자리에서 문장이 선다. 지나간 자리에서는 안 선다
    { const L = mk(['爲* 其* .', '. . .', '. . 津', '. . @']), r = st(L, 'U'); eq([r.S.t[T(L, '津')], on(L, r.S.t).includes('爲其津'), r.E['爲津']], [at(L, 2, 0), true, 1], '흘러가 닿은 자리에서 읽힌다');
      const P = mk(['. . .', '爲* 其* .', '. . 津', '. . @']), p = st(P, 'U'); eq([p.S.t[T(P, '津')], on(P, p.S.t).includes('爲其津')], [at(P, 2, 0), false], '지나쳐 버리면 안 선다');
      const G = mk(['爲* 其* .', '. . .', '. . 津', '. . @'], [], { goal: ['爲津'] }); eq([HW.solve(G).path, HW.solve(mk(['. . .', '爲* 其* .', '. . 津', '. . @'], [], { goal: ['爲津'] })).path], ['U', null], '풀이기도 흘러가는 걸음을 안다(지나쳐 버리는 판은 못 푼다)'); }
    // dry: 고인 물은 적어 둔 일이 서야 빠진다. 그런 판에서는 行津으로 안 빠진다
    { const top = '腎* 者* 胃* 之* 關* 也* .', m = (row, o) => mini([row, '. @ . ~ ~ G .'], [], Object.assign({ auto: ['我氣'] }, o)), K = m(top, { dry: '關門' }), r = st(K, 'L');
      eq([r.S.p.length, r.ev.dry], [1, [at(K, 3, 1)]], '關門이 서면 한 걸음에 하나씩 빠진다'); ok(HW.play(K, 'LRRRRR').win, '다 빠지면 지나간다');
      const W = m('氣* 能* 行* 津* . . .', { dry: '關門' }), w = st(W, 'L'); eq([w.S.p.length, w.ev.dry], [2, []], 'dry 를 적은 판에서는 行津으로 안 빠진다');
      const D = m(top), d = st(D, 'L'); eq(d.S.p.length, 2, 'dry 를 안 적으면 關門으로는 안 빠진다');
      const ill = mini([top, '關* 門* 不* 利* . . .', '. @ . ~ ~ G .'], [], { auto: ['我氣'], dry: '關門' }), E = HW.read(ill, ill.t0); eq([!!E.E['關門'], E.on.map(x => x.s).sort()], [false, ['腎者胃之關也', '關門不利'].sort()], '關門不利가 함께 서 있으면 빗장이 안 열린다'); eq(st(ill, 'L').S.p.length, 2, '그러면 물도 안 빠진다'); }
  }

  // ---------- 精: 한 활자가 두 줄을 세운다 · 길이 막히면 닫히는 문 ----------
  {
    const A = { auto: ['我氣'] }, mk = (map, tubes, o) => mini(map, tubes, Object.assign({}, A, o)), st = (L, s, d) => HW.step(L, s, d);
    eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].p === 'g').length, 29, '精 부분의 문장 스물아홉');
    // 가로줄과 세로줄이 만나는 칸: 활자 하나가 두 문장을 함께 세운다. 다른 글자면 둘 다 꼴만 문장이다
    { const map = g => ['. . . . . 夫* . .', '生* 之* 來* 謂* 之* . ' + g + ' .', '. . . . . 者* . .', '. . . . . 身* . .', '. . . . . 之* . .', '. . . . . 本* . .', '. . . . . 也* . @'], L = mk(map('精')), W = mk(map('神'));
      const way = 'UUUUUL', run = M => { let s = HW.start(M); for (const d of way) s = st(M, s, d).S; return HW.read(M, s.t); };
      eq(on(L), [], '놓기 전에는 아무 줄도 안 선다'); eq(run(L).on.map(r => r.s).sort(), ['夫精者身之本也', '生之來謂之精'].sort(), '精 하나가 두 줄을 세운다'); eq([run(W).on.length, run(W).bad.map(r => r.s).sort()], [0, ['夫神者身之本也', '生之來謂之神'].sort()], '神을 놓으면 두 줄 다 꼴만 문장'); }
    // 한 줄에 겹쳐 선 두 문장: 女子七歲 와 七歲腎氣盛 이 글자 둘을 나눠 쓴다
    { const L = mk(['女* 子* . 歲* 腎* 氣* 盛*', '. . 七 . . . .', '. . @ . . . .']), r = st(L, HW.start(L), 'U'); eq([HW.read(L, r.S.t).on.map(x => x.s).sort(), r.E['女七'], r.E['七盛']], [['七歲腎氣盛', '女子七歲'].sort(), 1, 1], '七 하나로 두 문장이 선다');
      const B = mk(['女* 子* . 歲* 腎* 氣* 盛*', '. . 八 . . . .', '. . @ . . . .']), b = st(B, HW.start(B), 'U'), R = HW.read(B, b.S.t); eq([R.on.length, R.bad.map(x => x.s).sort()], [0, ['八歲腎氣盛', '女子八歲'].sort()], '八을 놓으면 두 줄 다 꼴만 문장'); }
    // 地道不通이 서면 문이 닫힌다. 활자를 도로 빼면 열린다
    { const L = mk(['. . . . . .', 'A 地* 道* . 通* #', '. . . 不 . .', '. . . @ . .'], [], { door: { A: { shut: '不通', han: '地道', look: 'stone' } } }), go = p => { let s = HW.start(L); for (const d of p) { const r = st(L, s, d); if (!r) return null; s = r.S; } return s; };
      ok(go('LLLUUU'), '문장이 서기 전에는 문을 지나간다'); ok(go('ULLL') && !go('ULLLU'), '不을 놓으면 문이 닫혀 못 지나간다');
      const far = go('UU'); ok(far && !HW.read(L, far.t).E['不通'] && go('UUDDLLLUUU'), '더 밀어 버리면 문장이 풀리고 문이 다시 열린다'); }
    // 판 g8: 아래 줄(地道不通)을 먼저 세우면 문이 닫힌다. 不 활자는 위로 밀려 나가면 다시 못 내려오니 거기서부터는 풀 길이 없다
    { const L = LV.find(l => l.id === 'g8'), p = HW.play(L, 'RU'), E = HW.read(L, p.s.t).E; ok(p.ok && !!E['不通'] && HW.shut(L, E, L.gates[0].c), 'g8: 不을 먼저 놓으면 문이 닫힌다'); const r = HW.solve(L, { from: p.s, max: 3e5 }); ok(!r.path && r.full, 'g8: 아래 줄을 먼저 세우면 못 푼다'); }
  }

  // ---------- 神: 모서리의 한 글자 · 쇠 활자에서 엇갈리는 줄 · 서면 멎게 하는 줄 · 옮겨 가는 활자 ----------
  {
    const A = { auto: ['我氣'] }, mk = (map, tubes, o) => mini(map, tubes, Object.assign({}, A, o)), walk = (L, p) => { let s = HW.start(L), r = null; for (const d of p) { r = HW.step(L, s, d); if (!r) return null; s = r.S; } return { s, E: r.E, R: HW.read(L, s.t) }; }, lit = w => w.R.on.map(x => x.s).sort();
    eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].p === 'h').length, 19, '神 부분의 문장 열아홉');
    // 모서리: 가로줄의 끝 글자가 세로줄의 머리다. 한 활자가 두 줄을 함께 세운다(세로줄의 끝이 비어 있으면 가로줄만 선다)
    { const map = (c, e) => ['所* 以* 任* 物* 者* 謂* 之* . ' + c + ' .', '. . . . . . . 有* . .', '. . . . . . . 所* . .', '. . . . . . . 憶* . .', '. . . . . . . 者* . .', '. . . . . . . 謂* . .', '. . . . . . . 之* . .', '. . . . . . . ' + e + ' . @'];
      const L = mk(map('心', '意*')), half = mk(map('心', '.')), W = mk(map('意', '志*')), way = 'UUUUUUUL';
      eq(on(L), [], '모서리가 비면 두 줄 다 안 선다'); eq(lit(walk(L, way)), ['心有所憶者謂之意', '所以任物者謂之心'].sort(), '모서리의 心이 가로줄을 끝내고 세로줄을 연다');
      eq(lit(walk(half, way)), ['所以任物者謂之心'], '세로줄의 끝이 비면 가로줄만 선다'); const w = walk(W, way).R; eq([w.on.length, w.bad.map(r => r.s)], [0, ['所以任物者謂之意']], '다른 글자를 모서리에 놓으면 꼴만 문장이다'); }
    // 모서리가 세로줄의 둘째 글자인 꼴(因 아래): 志 하나가 두 줄을 세운다
    { const L = mk(['. . . . . . . 因* . .', '意* 之* 所* 存* 者* 謂* 之* . 志 @', '. . . . . . . 而* . .', '. . . . . . . 存* . .', '. . . . . . . 變* . .', '. . . . . . . 謂* . .', '. . . . . . . 之* . .', '. . . . . . . 思* . .']);
      const r = walk(L, 'L'); eq([lit(r), r.E['謂志'], r.E['謂思']], [['因志而存變謂之思', '意之所存者謂之志'].sort(), 1, 1], '志 하나로 가로줄과 세로줄이 선다'); }
    // 가로줄이 세로줄의 쇠 활자(之)를 함께 쓴다: 서 있던 세로줄은 그대로 서고 가로줄이 더 선다
    { const L = mk(['. . . . . . . 心* . . .', '. . . . . . . 有* . . .', '. . . . . . . 所* . . .', '. . . . . . . 憶* . . .', '. . . . . . . 者* . . .', '. . . . . . . 謂* . . .', '. 因* 思* 而* 遠* 慕* 謂* 之* . 慮 @', '. . . . . . . 意* . . .']);
      eq(on(L), ['心有所憶者謂之意'], '쇠 활자로 다 찬 세로줄은 처음부터 서 있다'); eq(lit(walk(L, 'L')), ['因思而遠慕謂之慮', '心有所憶者謂之意'].sort(), '之 한 글자를 나눠 쓰는 두 줄이 함께 선다'); }
    // 한 활자가 두 줄의 머리가 되고, 줄이 끝난 바로 아래 칸에 다른 줄의 머리가 놓여도 그 줄은 그대로 선다
    { const L = mk(['. 神 . 者* 水* 穀* 之* 精* 氣* 也*', '@ . 明* . . . . . . .', '. . 出* . . . . . . .', '. . 焉* . . . . . . .', '. 心 . 者* 君* 主* 之* 官* . .']);
      eq(lit(walk(L, 'UR')), ['神明出焉', '神者水穀之精氣也'].sort(), '神 하나가 두 줄의 머리가 된다'); eq(lit(walk(L, 'URDDDLDR')), ['心者君主之官', '神明出焉', '神者水穀之精氣也'].sort(), '焉 아래에 心이 놓여도 세로줄이 그대로 선다'); }
    // 氣立은 내가 서 있는 동안만 서고, 氣止卽化絶이 함께 서면 生化가 꺼진다
    { const map = c => ['. . . . . . @ .', '根* 於* 外* 者* 命* 曰* . 立*', '. . . . . . 止* .', '. . . . . . 卽* .', '. . . . . . ' + c + ' .', '. . . . . . 絶* .'], L = mk(map('.'), [], { self: '氣' }), F = mk(map('化*'), [], { self: '氣' });
      const up = walk(L, 'D'), full = walk(F, 'D'); eq([lit(up), !!up.E['生化']], [['根於外者命曰氣立'], true], '내가 서면 氣立이 서고 生化가 선다'); eq([lit(full), !!full.E['生化'], !!full.E['化絶']], [['根於外者命曰氣立', '氣止卽化絶'].sort(), false, true], '아래 줄이 다 차 있으면 生化가 꺼진다');
      eq(lit(walk(L, 'DU')), [], '내가 떠나면 줄이 꺼진다'); }
    // 神 활자 하나가 얻은 줄에서 잃은 줄로 옮겨 간다: 昌이 꺼지고 亡이 선다
    { const L = mk(['. . . . .', '得* . 者* 昌* .', '失* . 者* 亡* .', '. 神 . . .', '. @ . . .']);
      const one = walk(L, 'U'), two = walk(L, 'UU'), back = walk(L, 'UUDRRRUUULLLD');
      eq([lit(one), !!one.E['亡'], !!one.E['昌']], [['失神者亡'], true, false], '아랫줄에 들면 亡'); eq([lit(two), !!two.E['昌'], !!two.E['亡']], [['得神者昌'], true, false], '윗줄로 올리면 昌이 서고 亡이 꺼진다');
      ok(back && lit(back).join() === '失神者亡' && !back.E['昌'] && !!back.E['亡'], '위에서 한 칸 내려 밀면 다시 亡만 선다'); }
  }

  // ---------- 판: 첫 책장 열여섯, 그 뒤로 부분마다 여덟 ----------
  eq(OLD.map(L => L.id), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'], '첫 책장의 차례'); eq(LV.slice(0, 16), OLD, '첫 책장이 앞에 온다');
  { const ps = [...new Set(NEW.map(L => L.id[0]))]; eq(ps, 'cdefgh'.slice(0, ps.length).split(''), '부분의 차례'); eq(NEW.map(L => L.id), ps.flatMap(p => [1, 2, 3, 4, 5, 6, 7, 8].map(i => p + i)), '부분마다 여덟 판'); ps.forEach(p => ok(HW.PARTS[p] && HW.SPREADS.some(q => q.parts.includes(p) && HW.CLASSIC[q.kan]), p + ' 부분의 이름과 책장')); eq(HW.SPREADS.flatMap(q => q.parts).join(''), 'abcdefgh', '책장 넷에 부분 여덟'); }
  eq(new Set(LV.map(L => L.tab)).size, LV.length, '책장의 줄이 다 다르다'); eq(new Set(LV.map(L => L.name)).size, LV.length, '이름이 다 다르다');
  for (const L of LV) {
    const s0 = HW.start(L), first = HW.read(L, s0.t).on.map(r => r.s), p = HW.play(L, L.sol), end = HW.read(L, p.s.t).on.map(r => r.s);
    ok(p.ok && p.win, `${L.id}: 적어 둔 풀이로 풀린다`); eq(p.s.n, L.sol.length, `${L.id}: 풀이에 헛걸음이 없다`); ok(L.ask.every(q => HW.SENT[q] && !first.includes(q) && p.lit.includes(q)), `${L.id}: 맞출 문장은 처음에 안 서 있고 풀이에서 켜진다`);
    // 책장의 줄은 풀이에서 켜진 문장이거나(이어진 줄이면 그 조각들이) 처음에 서 있던 병의 문장이다
    const parts = Object.keys(HW.SENT).filter(q => L.tab.includes(q)); ok(parts.length > 0 && parts.every(q => p.lit.includes(q)), `${L.id}: 책장의 줄 ${L.tab}`);
    ok(!L.ask.some(q => L.say.includes(q) || L.h.includes(q)), `${L.id}: 문제와 첫 훈수가 답을 그대로 말하지 않는다`); ok(HW.CLASSIC[L.cl], `${L.id}: 원문이 있다`); ok(L.W <= 11 && L.H <= 9, `${L.id}: 판의 크기`); ok(!HW.won(L, s0), `${L.id}: 처음부터 풀려 있지 않다`);
    if (!L.nw && !/爲我/.test(L.tab)) ok(end.includes('氣爲我'), `${L.id}: 끝까지 내가 氣`); L.tubes.forEach((T, k) => { if (T.need) ok(p.s.got[k] >= T.need, `${L.id}: 채운다`); });
    if (L.nw) {
      // 넓힌 책장: 氣爲我 없이 내가 氣다 · 맞출 문장이 풀린 뒤에도 서 있다 · 책장의 줄은 맞출 문장 가운데 하나다 · 처음에 헛문장이 없다 · 이름과 문 · 관에 적는 낱말은 독음을 안다
      ok(L.auto.includes('我氣') && !first.some(q => /爲我$/.test(q)), `${L.id}: 문장 없이 내가 氣`); // 내가 글자인 문장(self)은 내가 자리를 뜨면 꺼지니, 풀린 자리에서 내가 다시 서면 서는지를 본다
      const mine = q => L.selfI >= 0 && Array.from(q).includes(L.w[L.selfI]) && Array.from({ length: L.W * L.H }, (_, c) => c).some(c => { if (p.s.t.some((x, i) => i !== L.selfI && x === c)) return false; const t = p.s.t.slice(); t[L.selfI] = c; return HW.read(L, t).on.some(r => r.s === q); });
      eq(L.ask.filter(q => !end.includes(q) && !mine(q)), [], `${L.id}: 맞출 문장이 끝까지 서 있다`); if (L.selfI >= 0) ok(L.w.every((w, i) => i === L.selfI || w !== L.w[L.selfI]) && L.ask.some(q => Array.from(q).includes(L.w[L.selfI])), `${L.id}: 내가 글자인 판에는 그 글자의 활자가 없고, 맞출 문장에 그 글자가 있다`); ok(L.ask.includes(L.tab), `${L.id}: 책장의 줄은 맞출 문장`);
      eq(HW.read(L, s0.t).bad.map(r => r.s), [], `${L.id}: 처음에 헛문장이 없다`); ok(!/[\u3400-\u9fff]/.test(L.name) && Array.from(L.name.replace(/[ ,]/g, '')).length <= 9, `${L.id}: 이름은 한글로 아홉 자까지(책장의 좁은 줄에 선다)`);
      L.ask.concat(first).forEach(q => ok(HW.SENT[q].p === L.id[0], `${L.id}: ${q} 는 이 부분의 문장`));
      L.gates.forEach(g => { ok(g.han && Object.keys(HW.SENT).some(q => HW.SENT[q].f.includes(g.need || g.shut)), `${L.id}: 문 ${g.id} 를 여닫는 문장이 있다`); });
      L.tubes.forEach(T => { Object.values(T.F).concat(Object.values(T.lock)).forEach(f => ok(f === '*' || f === '' || Object.keys(HW.SENT).some(q => HW.SENT[q].f.includes(f)), `${L.id}: 관의 일 ${f} 을 하는 문장이 있다`)); });
      (L.goal || []).forEach(f => ok(L.ask.some(q => HW.SENT[q].f.includes(f)), `${L.id}: 서 있어야 하는 일 ${f}`));
      if (L.run !== undefined) ok(typeof L.run === 'string' && L.run && Array.from(L.run).every(c => L.w.some((w, i) => w === c && !L.fix[i])), `${L.id}: 흘러가는 글자의 활자가 판에 있다`);
      if (L.dry !== undefined) ok(L.p0.length && Object.keys(HW.SENT).some(q => HW.SENT[q].p === L.id[0] && HW.SENT[q].f.includes(L.dry)), `${L.id}: 고인 물이 있고, 그 물을 빼는 일 ${L.dry} 을 하는 문장이 이 부분에 있다`);
    }
  }
  eq(new Set(LV.map(L => L.cl)).size, LV.length, '원문이 다 다르다');
  // 판 열다섯(두 샘): 다 뒤지면 너무 오래 걸려서 글자로 따진다. 精을 피로 바꾸는 문장은 이 판의 활자로는 肝腎同源 하나뿐이고, 네 방울을 채우려면 精 두 방울이 다 있어야 한다
  { const L = LV.find(l => l.id === 'b6'), bag = {}; L.w.forEach(w => { bag[w] = (bag[w] || 0) + 1; }); const can = s => { const c = {}; Array.from(s).forEach(w => { c[w] = (c[w] || 0) + 1; }); return Object.keys(c).every(w => (bag[w] || 0) >= c[w]); }; eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].f.includes('精') && can(s)), ['肝腎同源'], '두 샘: 精을 바꾸는 문장은 하나뿐'); const src = L.tubes.map(T => T.d0.reduce((a, b) => a + b, 0)); eq([src[0], src[1] + src[2], L.tubes[0].need], [0, 4, 4], '두 샘: 네 방울이 다 있어야 찬다'); }

  // ---------- 글 ----------
  const app = rd('../src/app.js'), HAN = /[\u3400-\u9fff\uf900-\ufaff]/, han = s => Array.from(s).filter(c => HAN.test(c)), kor = s => s.replace(/ /g, ''), know = new Set(Object.keys(HW.RD));
  Object.keys(HW.SENT).forEach(s => { const [k, m, w] = HW.INFO[s] || []; ok(k && m && w, s + '의 뜻'); eq(k, Array.from(s).map(c => HW.RD[c]).join(''), s + '의 독음'); }); eq(Object.keys(HW.INFO).sort(), Object.keys(HW.SENT).sort(), '문장마다 뜻이 하나씩');
  eq(HW.BOOK.flatMap(b => b.s).sort(), Object.keys(HW.SENT).filter(s => !/爲我$/.test(s)).sort(), '문장첩에 다 있다'); HW.BOOK.forEach(b => { ok(b.s.every(s => !!HW.SENT[s].ill === !!b.ill), `문장첩 ${b.t}: 병이 된 문장은 제 묶음에만`); const n = HW.SPREADS.findIndex(q => q.parts.includes(HW.SENT[b.s[0]].p || 'a')); ok(b.pg === n && b.s.every(s => HW.SPREADS[n].parts.includes(HW.SENT[s].p || 'a')), `문장첩 ${b.t}: 제 책장에 있다`); });
  Object.keys(HW.CLASSIC).forEach(k => { const q = HW.CLASSIC[k]; eq(han(q.h).length, kor(q.k).length, `원문 ${k}: 글자 수와 독음 수`); eq(kor(q.book).length, kor(q.bko).length, `원문 ${k}: 책 이름의 독음 수`); eq(q.book.split(' ').length, q.bko.split(' ').length, `원문 ${k}: 띄어쓰기`); ok(q.mean.length > 8, `원문 ${k}: 뜻`); });
  // 따로 적은 까닭이 없는, 한 글자만 다른 줄: 교재에 있는 문장을 알려 준다
  { const s0 = '得神者昌', s = '得氣者昌', n = HW.near(s); ok(!HW.SENT[s] && !HW.WHY[s] && !!n && n.s === s0, '한 글자만 다른 줄을 알아본다'); ok(/교재에 없는 문장/.test(HW.why(s)) && HW.why(s).includes(s0), '따로 적은 까닭이 없으면 교재의 문장을 알려 준다'); eq(HW.why('得神者亡'), HW.WHY['得神者亡'], '따로 적은 까닭이 있으면 그것을 쓴다'); }
  // 새 판의 원문은 판마다 다르다(첫 책장의 a2 와 血의 e1 만 같은 구절을 쓴다)
  { const qs = NEW.map(L => HW.CLASSIC[L.cl]); eq(new Set(qs.map(q => q.h)).size, qs.length, '새 판의 원문은 판마다 다르다'); eq(new Set(qs.map(q => q.k)).size, qs.length, '새 판의 원문 독음도 판마다 다르다'); eq(new Set(qs.map(q => q.mean)).size, qs.length, '새 판의 원문 풀이도 판마다 다르다'); }
  // 원문의 독음이 활자의 독음과 어긋나지 않는다(같은 글자는 같은 소리)
  Object.values(HW.CLASSIC).forEach(q => { const a = han(q.h), b = Array.from(kor(q.k)); a.forEach((c, i) => { if (know.has(c) && !(c === '則' && b[i] === '즉')) eq(b[i], HW.RD[c], `${c} 의 독음(${q.h.slice(0, 6)})`); }); });
  eq(HW.QUIZ.length, LV.length, '떠올리기는 판마다 하나'); NEW.forEach(L => { const q = HW.QUIZ[LV.indexOf(L)]; ok(L.ask.includes(q[0]), `${L.id}: 떠올리기는 그 판에서 맞춘 문장`); }); HW.QUIZ.forEach(([s, i, ask, op], k) => { ok(HW.SENT[s] && Array.from(op).length === 4 && new Set(op).size === 4 && op.includes(Array.from(s)[i]), `떠올리기 ${k}: 답이 보기에 있다`); const made = Array.from(op).filter(c => { const a = Array.from(s); a[i] = c; return HW.SENT[a.join('')]; }); if (s !== '血爲氣之母') { const alt = made.filter(c => c !== Array.from(s)[i]); ok(!alt.length || !ask.includes(alt.join('')), `떠올리기 ${k}`); } ok(!ask.includes(Array.from(s)[i]) || ask.startsWith('X'), `떠올리기 ${k}: 물음에 답이 없다`); });
  // 화면에 나오는 한자는 모두 독음을 안다: 활자의 독음 + 원문에서 배우는 것 + app.js 에서 따로 가르친 낱말
  { const taught = new Set(know); Array.from(app.matchAll(/\['([^']+)', '([^']+)'\]/g)).forEach(m => { if (HAN.test(m[1])) { eq(m[1].length, m[2].length, '가르친 낱말 ' + m[1]); han(m[1]).forEach(c => taught.add(c)); } }); const say = LV.flatMap(L => [L.say, L.h, L.name].concat(L.gates.flatMap(g => [g.han, g.say || '']), L.homes.map(h => h.han), L.tubes.flatMap(T => [T.src, T.organ].concat(T.marks.map(m => m.han))))).concat(Object.values(HW.INFO).flatMap(a => a.slice(1)), HW.BOOK.flatMap(b => [b.t, b.c]), HW.QUIZ.map(q => q[2]), Object.values(HW.CLASSIC).map(q => q.mean), Object.values(HW.PARTS).flatMap(q => [q.han, q.sub]), HW.SPREADS.map(q => q.no), Object.values(HW.WHY), NEW.flatMap(L => L.ask.flatMap(q => Array.from(q).map((c, i) => { const a = Array.from(q); a[i] = '濡'; return HW.why(a.join('')); })))); const forms = []; const C = '氣血津精'; for (const a of C) for (const b of C) { for (const v of '生行攝養載') forms.push(a + '能' + v + b); for (const v of '帥母宅主') forms.push(a + '爲' + b + '之' + v); forms.push(a + '可化爲' + b); } for (const a of '津血精汗乙癸肝腎') for (const b of '津血精汗乙癸肝腎') forms.push(a + b + '同源'); forms.filter(s => !HW.SENT[s]).forEach(s => { ok(HW.isForm(s), s + ' 꼴'); const w = HW.why(s); ok(w && !/undefined/.test(w), s + '의 까닭'); say.push(w); });
    const miss = new Set(say.flatMap(han).filter(c => !taught.has(c))); eq([...miss], [], '독음을 모르는 한자'); }
  // Noto Serif KR 은 KS X 1001 의 한자만 있다: 거기에 없는 글자는 Noto Serif TC 를 부르는 줄에 들어 있어야 한다
  { const src = rd('../src/index.tpl.html'), kr = new TextDecoder('euc-kr'), has = new Set(); for (let a = 0xCA; a <= 0xFD; a++) for (let b = 0xA1; b <= 0xFE; b++) has.add(kr.decode(new Uint8Array([a, b])).normalize('NFC')); const extra = decodeURIComponent((src.match(/text=([%0-9A-F]+)/) || [])[1] || ''), all = new Set(Array.from(app + src + rd('../src/icons.js') + FILES.slice(1).map(f => rd(`../src/${f}.js`)).join('')).filter(c => HAN.test(c))), miss = [...all].filter(c => !has.has(c) && !extra.includes(c)); eq(miss, [], '글꼴에 없는 한자 ' + encodeURIComponent(miss.join(''))); }
  // 묶는 차례: build.py 가 이 검사가 읽은 파일을 같은 차례로 다 묶는다(판을 더하고 묶는 줄을 잊으면 여기서 걸린다)
  { const m = rd('../build.py').match(/\{\{CORE\}\}[^\n]*?for k in \(([^)]*)\)/); eq(m && m[1].split(',').map(x => x.trim().replace(/'/g, '')).filter(Boolean), FILES, 'build.py 가 묶는 파일'); }
  // 글자마다 음이 하나씩
  { const tone = vm.runInNewContext('(' + app.slice(app.indexOf('const TONE = ') + 13, app.indexOf(';\nconst tone = ')) + ')'); OLD.forEach(L => L.w.forEach(w => ok(typeof tone[w] === 'number', w + ' 의 음'))); ok(app.includes('const tone = c => TONE[c] === undefined ? c.codePointAt(0) % 11 : TONE[c];'), '뒤에 더한 글자는 글자 번호에서 음을 얻는다'); ok(tone.氣 !== tone.血 && tone.行 !== tone.攝 && tone.生 !== tone.行, '갈려야 하는 글자는 음이 다르다'); }

  // ---------- 풀이 찾기: 적어 둔 풀이가 가장 짧은가 · 맞출 문장을 끄면 정말 안 풀리는가 ----------
  let seen = 0; if (process.argv[2] !== 'quick') {
    const jobs = []; LV.forEach(L => { jobs.push([L.id, '']); if (L.id !== 'b6') L.ask.forEach(q => jobs.push([L.id, q])); }); const heavy = ['b6', 'a9', 'b2', 'b5', 'a5', 'b3']; jobs.sort((a, b) => (heavy.indexOf(b[0]) >= 0) - (heavy.indexOf(a[0]) >= 0));
    await Promise.all([0, 1, 2, 3].map(() => new Promise((res, rej) => { const w = new WT.Worker(__filename), next = () => { const j = jobs.shift(); if (!j) { w.terminate(); return res(); } w.postMessage(j); }; w.on('error', rej); w.on('message', ([id, ban, p, full, k]) => { seen += k; const L = LV.find(l => l.id === id); try { if (!ban) eq(p && p.length, L.sol.length, `${id}: 가장 짧은 풀이의 길이`); else ok(p === null && full, `${id}: ${ban} 없이도 풀린다 ${p}`); } catch (e) { return rej(e); } next(); }); next(); })));
  }
  console.log(`core ok · 확인 ${n}개 · 뒤져 본 자리 ${seen.toLocaleString()}개`);
}
