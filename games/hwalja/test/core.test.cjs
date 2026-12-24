// 살아 있는 활자 규칙 · 판 · 글 검사(화면 없이).   node test/core.test.cjs [quick]
// quick 이면 풀이 찾기(판마다 가장 짧은 풀이 · 문장을 껐을 때 안 풀리는지)를 뺀다. 다 하면 네 갈래로 나눠 삼십 초쯤.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), WT = require('worker_threads');
const here = p => path.resolve(__dirname, p), rd = p => fs.readFileSync(here(p), 'utf8');
const box = vm.createContext({ console }); for (const f of ['core', 'levels', 'text']) vm.runInContext(rd(`../src/${f}.js`), box, { filename: f + '.js' });
const HW = box.HW, LV = HW.LEVELS.map(HW.parse);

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
  eq(Object.keys(HW.SENT).length, 27, '문장 스물일곱(나를 정하는 둘 + 교재의 스물다섯)');
  { const f = s => HW.effect([].concat(s)); eq(f('氣爲血之帥'), f(['氣能生血', '氣能行血', '氣能攝血']), '帥 = 生 · 行 · 攝'); eq(f('血爲氣之母'), f(['血能養氣', '血能載氣']), '母 = 養 · 載'); eq(f('津血同源'), f(['津可化爲血', '血可化爲津']), '津血同源 = 양쪽으로 바뀜'); eq(f('乙癸同源'), f('精血同源'), '乙癸 = 精血'); eq(f('肝腎同源'), f('精血同源'), '肝腎 = 精血'); eq(f('氣行則血行'), f('氣能行血'), '氣行則血行');
    ok(!f(['氣能行血', '氣滯則血瘀'])['行血'] && !f(['氣爲血之帥', '氣滯則血瘀'])['行血'] && f(['氣爲血之帥', '氣滯則血瘀'])['生血'], '滯가 서면 行이 꺼진다'); ok(!f(['氣能攝血', '氣不攝血'])['攝血'], '不攝이 이긴다'); ok(!f(['氣能行津', '水停則氣阻'])['行津'], '물이 고이면 行津이 꺼진다'); }
  { const L = mini(['氣* 爲* 我* . 氣 能* 行*', '. . . . 能 . 血*', '. @ . . 行 . .', '. . . . 血 . .']); eq(on(L), ['氣爲我', '氣能行血'], '가로와 세로로 읽는다'); ok(HW.read(L, L.t0).on[1].side === 'v', '세로 문장'); const t = L.t0.slice(); t[4] = at(L, 4, 1); }
  { const L = mini(['氣* 能* 行* 血* 能* 載* 氣*', '. . . . . . .', '. @ . . . . .']); eq(on(L), ['氣能行血', '血能載氣'], '한 글자를 두 문장이 나눠 쓴다'); eq(HW.read(L, L.t0).bad, [], '이어진 줄에서 헛것을 안 읽는다'); }
  { const L = mini(['氣* 能* 行* .', '血* . . .', '@ . . .']); eq(on(L), [], '줄 끝에서 다음 줄로 이어 읽지 않는다'); }
  for (const [s, form] of [['血能行氣', 1], ['氣爲血之主', 1], ['血津同源', 1], ['氣行則氣行', 1], ['水停則血阻', 1], ['我爲氣', 0], ['能氣行血', 0]]) { ok(!HW.SENT[s], s + '는 교재에 없다'); eq(HW.isForm(s), !!form, s + ': 문장 꼴인가'); if (form) ok(/교재|같은 글자|짝/.test(HW.why(s)), s + '의 까닭'); }
  Object.keys(HW.SENT).filter(s => !/爲我$/.test(s)).forEach(s => ok(HW.isForm(s) || s === '水停則氣阻', s + '는 문장 꼴'));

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
    for (const L of LV) for (let g = 0; g < 26; g++) { let s = HW.start(L); const lead = rnd(3) ? L.sol.slice(0, rnd(L.sol.length + 1)) : ''; for (let i = 0; i < 70; i++) { const d = i < lead.length ? lead[i] : 'LRUD'[rnd(4)], a = HW.step(L, s, d), b = slow(L, s, d), A = a && a.S; n++; if (JSON.stringify(A) !== JSON.stringify(b)) assert.fail(`${L.id} ${g}판 ${i}걸음 ${d}: 두 셈이 다름\n${JSON.stringify(A)}\n${JSON.stringify(b)}`); steps++; if (!a) { wall++; continue; } HW.read(L, a.S.t).on.forEach(r => lit.add(r.s)); eq(a.ev.win, HW.won(L, a.S), '이김'); s = a.S; if (s.gone || a.ev.win) break; } }
    ok(steps > 15000 && wall > 3000, `견준 걸음 ${steps} · 막힌 걸음 ${wall}`); ok(lit.size >= 19, '견주는 동안 켜진 문장 ' + lit.size); }

  // ---------- 판 열여섯 ----------
  eq(LV.map(L => L.id), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'], '판의 차례'); eq(new Set(LV.map(L => L.tab)).size, 16, '책장의 줄이 다 다르다'); eq(new Set(LV.map(L => L.name)).size, 16, '이름이 다 다르다');
  for (const L of LV) {
    const s0 = HW.start(L), first = HW.read(L, s0.t).on.map(r => r.s), p = HW.play(L, L.sol), end = HW.read(L, p.s.t).on.map(r => r.s);
    ok(p.ok && p.win, `${L.id}: 적어 둔 풀이로 풀린다`); eq(p.s.n, L.sol.length, `${L.id}: 풀이에 헛걸음이 없다`); ok(L.ask.every(q => HW.SENT[q] && !first.includes(q) && p.lit.includes(q)), `${L.id}: 맞출 문장은 처음에 안 서 있고 풀이에서 켜진다`);
    // 책장의 줄은 풀이에서 켜진 문장이거나(이어진 줄이면 그 조각들이) 처음에 서 있던 병의 문장이다
    const parts = Object.keys(HW.SENT).filter(q => L.tab.includes(q)); ok(parts.length > 0 && parts.every(q => p.lit.includes(q)), `${L.id}: 책장의 줄 ${L.tab}`);
    ok(!L.ask.some(q => L.say.includes(q) || L.h.includes(q)), `${L.id}: 문제와 첫 훈수가 답을 그대로 말하지 않는다`); ok(HW.CLASSIC[L.cl], `${L.id}: 원문이 있다`); ok(L.W <= 11 && L.H <= 9, `${L.id}: 판의 크기`); ok(!HW.won(L, s0), `${L.id}: 처음부터 풀려 있지 않다`);
    if (!/爲我/.test(L.tab)) ok(end.includes('氣爲我'), `${L.id}: 끝까지 내가 氣`); L.tubes.forEach((T, k) => { if (T.need) ok(p.s.got[k] >= T.need, `${L.id}: 채운다`); });
  }
  eq(new Set(LV.map(L => L.cl)).size, 16, '원문이 다 다르다');
  // 판 열다섯(두 샘): 다 뒤지면 너무 오래 걸려서 글자로 따진다. 精을 피로 바꾸는 문장은 이 판의 활자로는 肝腎同源 하나뿐이고, 네 방울을 채우려면 精 두 방울이 다 있어야 한다
  { const L = LV.find(l => l.id === 'b6'), bag = {}; L.w.forEach(w => { bag[w] = (bag[w] || 0) + 1; }); const can = s => { const c = {}; Array.from(s).forEach(w => { c[w] = (c[w] || 0) + 1; }); return Object.keys(c).every(w => (bag[w] || 0) >= c[w]); }; eq(Object.keys(HW.SENT).filter(s => HW.SENT[s].f.includes('精') && can(s)), ['肝腎同源'], '두 샘: 精을 바꾸는 문장은 하나뿐'); const src = L.tubes.map(T => T.d0.reduce((a, b) => a + b, 0)); eq([src[0], src[1] + src[2], L.tubes[0].need], [0, 4, 4], '두 샘: 네 방울이 다 있어야 찬다'); }

  // ---------- 글 ----------
  const app = rd('../src/app.js'), HAN = /[\u3400-\u9fff\uf900-\ufaff]/, han = s => Array.from(s).filter(c => HAN.test(c)), kor = s => s.replace(/ /g, ''), know = new Set(Object.keys(HW.RD));
  Object.keys(HW.SENT).forEach(s => { const [k, m, w] = HW.INFO[s] || []; ok(k && m && w, s + '의 뜻'); eq(k, Array.from(s).map(c => HW.RD[c]).join(''), s + '의 독음'); }); eq(Object.keys(HW.INFO).sort(), Object.keys(HW.SENT).sort(), '문장마다 뜻이 하나씩');
  eq(HW.BOOK.flatMap(b => b.s).sort(), Object.keys(HW.SENT).filter(s => !/爲我$/.test(s)).sort(), '문장첩에 다 있다'); ok(HW.BOOK[4].s.every(s => HW.SENT[s].ill) && HW.BOOK.slice(0, 4).every(b => b.s.every(s => !HW.SENT[s].ill)), '병이 된 문장은 끝 묶음에만');
  Object.keys(HW.CLASSIC).forEach(k => { const q = HW.CLASSIC[k]; eq(han(q.h).length, kor(q.k).length, `원문 ${k}: 글자 수와 독음 수`); eq(kor(q.book).length, kor(q.bko).length, `원문 ${k}: 책 이름의 독음 수`); eq(q.book.split(' ').length, q.bko.split(' ').length, `원문 ${k}: 띄어쓰기`); ok(q.mean.length > 8, `원문 ${k}: 뜻`); });
  // 원문의 독음이 활자의 독음과 어긋나지 않는다(같은 글자는 같은 소리)
  Object.values(HW.CLASSIC).forEach(q => { const a = han(q.h), b = Array.from(kor(q.k)); a.forEach((c, i) => { if (know.has(c) && !(c === '則' && b[i] === '즉')) eq(b[i], HW.RD[c], `${c} 의 독음(${q.h.slice(0, 6)})`); }); });
  eq(HW.QUIZ.length, 16, '떠올리기 열여섯'); HW.QUIZ.forEach(([s, i, ask, op], k) => { ok(HW.SENT[s] && Array.from(op).length === 4 && new Set(op).size === 4 && op.includes(Array.from(s)[i]), `떠올리기 ${k}: 답이 보기에 있다`); const made = Array.from(op).filter(c => { const a = Array.from(s); a[i] = c; return HW.SENT[a.join('')]; }); if (s !== '血爲氣之母') { const alt = made.filter(c => c !== Array.from(s)[i]); ok(!alt.length || !ask.includes(alt.join('')), `떠올리기 ${k}`); } ok(!ask.includes(Array.from(s)[i]) || ask.startsWith('X'), `떠올리기 ${k}: 물음에 답이 없다`); });
  // 화면에 나오는 한자는 모두 독음을 안다: 활자의 독음 + 원문에서 배우는 것 + app.js 에서 따로 가르친 낱말
  { const taught = new Set(know); Array.from(app.matchAll(/\['([^']+)', '([^']+)'\]/g)).forEach(m => { if (HAN.test(m[1])) { eq(m[1].length, m[2].length, '가르친 낱말 ' + m[1]); han(m[1]).forEach(c => taught.add(c)); } }); const say = LV.flatMap(L => [L.say, L.h, L.name]).concat(Object.values(HW.INFO).flatMap(a => a.slice(1)), HW.BOOK.flatMap(b => [b.t, b.c]), HW.QUIZ.map(q => q[2]), Object.values(HW.CLASSIC).map(q => q.mean)); const forms = []; const C = '氣血津精'; for (const a of C) for (const b of C) { for (const v of '生行攝養載') forms.push(a + '能' + v + b); for (const v of '帥母宅主') forms.push(a + '爲' + b + '之' + v); forms.push(a + '可化爲' + b); } for (const a of '津血精汗乙癸肝腎') for (const b of '津血精汗乙癸肝腎') forms.push(a + b + '同源'); forms.filter(s => !HW.SENT[s]).forEach(s => { ok(HW.isForm(s), s + ' 꼴'); const w = HW.why(s); ok(w && !/undefined/.test(w), s + '의 까닭'); say.push(w); });
    const miss = new Set(say.flatMap(han).filter(c => !taught.has(c))); eq([...miss], [], '독음을 모르는 한자'); }
  // Noto Serif KR 은 KS X 1001 의 한자만 있다: 거기에 없는 글자는 Noto Serif TC 를 부르는 줄에 들어 있어야 한다
  { const src = rd('../src/index.tpl.html'), kr = new TextDecoder('euc-kr'), has = new Set(); for (let a = 0xCA; a <= 0xFD; a++) for (let b = 0xA1; b <= 0xFE; b++) has.add(kr.decode(new Uint8Array([a, b])).normalize('NFC')); const extra = decodeURIComponent((src.match(/text=([%0-9A-F]+)/) || [])[1] || ''), all = new Set(Array.from(app + src + rd('../src/text.js') + rd('../src/levels.js') + rd('../src/icons.js')).filter(c => HAN.test(c))), miss = [...all].filter(c => !has.has(c) && !extra.includes(c)); eq(miss, [], '글꼴에 없는 한자 ' + encodeURIComponent(miss.join(''))); }
  // 글자마다 음이 하나씩
  { const tone = vm.runInNewContext('(' + app.slice(app.indexOf('const TONE = ') + 13, app.indexOf(';\nObject.assign(JU.SFX')) + ')'); LV.forEach(L => L.w.forEach(w => ok(typeof tone[w] === 'number', w + ' 의 음'))); ok(tone.氣 !== tone.血 && tone.行 !== tone.攝 && tone.生 !== tone.行, '갈려야 하는 글자는 음이 다르다'); }

  // ---------- 풀이 찾기: 적어 둔 풀이가 가장 짧은가 · 맞출 문장을 끄면 정말 안 풀리는가 ----------
  let seen = 0; if (process.argv[2] !== 'quick') {
    const jobs = []; LV.forEach(L => { jobs.push([L.id, '']); if (L.id !== 'b6') L.ask.forEach(q => jobs.push([L.id, q])); }); const heavy = ['b6', 'a9', 'b2', 'b5', 'a5', 'b3']; jobs.sort((a, b) => (heavy.indexOf(b[0]) >= 0) - (heavy.indexOf(a[0]) >= 0));
    await Promise.all([0, 1, 2, 3].map(() => new Promise((res, rej) => { const w = new WT.Worker(__filename), next = () => { const j = jobs.shift(); if (!j) { w.terminate(); return res(); } w.postMessage(j); }; w.on('error', rej); w.on('message', ([id, ban, p, full, k]) => { seen += k; const L = LV.find(l => l.id === id); try { if (!ban) eq(p && p.length, L.sol.length, `${id}: 가장 짧은 풀이의 길이`); else ok(p === null && full, `${id}: ${ban} 없이도 풀린다 ${p}`); } catch (e) { return rej(e); } next(); }); next(); })));
  }
  console.log(`core ok · 확인 ${n}개 · 뒤져 본 자리 ${seen.toLocaleString()}개`);
}
