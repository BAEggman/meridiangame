// 천기 물레 — 규칙. 화면 없이 node 에서도 돈다(test/core.test.cjs).
// 자료(DATA)는 gen_data.py 가 천기패에서 뽑은 것: stems · branches · els · qi(객기 차례) · pairs · years(60갑자) · ord · rules
(function (root) {
'use strict';
const ML = {};

ML.RULE = {
  years: 10,                 // 한 판은 열 해
  lives: 4,                  // 실 가닥
  dwell: [1.0, 0.5],         // 한 칸이 바늘 밑에 머무는 시간(초): 첫 해 → 마지막 해
  limit: [22, 13],           // 한 해에 세 물레를 세울 시간(초): 첫 해 → 마지막 해
  plain: [2, 4],             // 열 해 가운데 이름이 하나도 서지 않는 해: 적어도 · 많아도
  cloudFrom: 4, cloudP: 0.4, cloudMax: 3,     // 다섯째 해부터 가끔 구름 낀 해(六氣 물레의 위쪽 절반이 가려진다)
  speed: 2,                  // 빨리 세운 덤(많아도)
  combo: [1, 1.5, 2, 2.5, 3] // 앞서 다 맞힌 해가 이어진 수 → 이번에도 다 맞히면 그해 실에 붙는 곱
};
// 난이도 세 단. 위 숫자가 보통이고 나머지는 거기서 바뀌는 것만 적는다.  aid 견주는 법 · 자리 이름을 늘 보여 준다 · hard 물음이 더 깊다
ML.LEVELS = [null,
  { name: '쉬움', dwell: [1.3, 0.8], limit: [32, 22], lives: 5, cloudP: 0, aid: true },
  { name: '보통' },
  { name: '어려움', dwell: [0.8, 0.4], limit: [17, 11], lives: 3, cloudP: 0.7, cloudMax: 5, hard: true }];
ML.TOP = 3;
ML.rule = lv => Object.assign({}, ML.RULE, ML.LEVELS[lv] || {});
// 맞춤: 한 판이 끝날 때마다 한 단 오르거나 내린다. up 끝까지 가고 다 맞힌 해가 이만큼이면 오른다 · down 이만큼도 못 맞히면 내린다
ML.FIT = { up: 0.7, down: 0.3 };
ML.adapt = function (lv, R) {
  const p = R.log.filter(x => x.perfect).length / R.n;
  return R.won && p >= ML.FIT.up ? Math.min(ML.TOP, lv + 1) : p < ML.FIT.down ? Math.max(1, lv - 1) : lv;
};
ML.KEYS = ['tf', 'sh', 'dc', 'ds'];                       // 天符 · 歲會 · 同天符 · 同歲會
ML.NAME = { tf: '天符', sh: '歲會', dc: '同天符', ds: '同歲會' };

ML.rng = function (seed) {                                // mulberry32
  let a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const jong = k => { const ch = k.charCodeAt(k.length - 1); return ch >= 0xAC00 && ch <= 0xD7A3 ? (ch - 0xAC00) % 28 : 0; };   // 한글 읽기의 받침
ML.josa = (k, a) => ({ '은': jong(k) ? '은' : '는', '이': jong(k) ? '이' : '가', '을': jong(k) ? '을' : '를', '과': jong(k) ? '과' : '와', '이지만': jong(k) ? '이지만' : '지만', '으로': jong(k) && jong(k) !== 8 ? '으로' : '로' }[a]);
const TAIL = { 運: '운', 天: '천', 間: '간', 泉: '천', 氣: '기', 支: '지' };
ML.tail = name => TAIL[name[name.length - 1]] || name;                                       // 大運 → 운(토씨를 고를 때)
const shuffle = (rnd, xs) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 무게대로 하나를 고른다
const pickW = ML.pickW = (rnd, xs, w) => { const ws = xs.map(w); let r = rnd() * ws.reduce((a, b) => a + b, 0), k = 0; while (k < xs.length - 1 && (r -= ws[k]) > 0) k++; return xs[k]; };
ML.lerp = (a, b, t) => a + (b - a) * t;

// ---------- 물레의 각도 ----------
// 칸 i 의 가운데는 물레가 0도일 때 위에서 시계 방향으로 i 칸째에 있다. 물레는 시계 반대 방향으로 돈다(각도가 줄어든다).
// 그래서 위 바늘 밑에는 칸이 0 → 1 → 2 … 차례로 온다. 한 칸 도는 것이 한 해가 가는 것과 같다.
ML.top = function (th, n) { const i = Math.round(-th / (360 / n)) % n; return (i + n) % n; };
ML.angleAt = function (th, i, n) {                        // 지금 각도 th 에서 가장 가까운, 칸 i 가 바늘 밑에 오는 각도
  const s = 360 / n, base = -i * s, k = Math.round((th - base) / 360);
  return base + k * 360;
};
ML.angleAhead = function (th, i, n) {                     // 도는 방향으로 더 가서 칸 i 가 바늘 밑에 오는 각도
  const s = 360 / n, cur = ML.top(th, n), snap = ML.angleAt(th, cur, n);
  return snap - ((i - cur + n) % n) * s;
};

// ---------- 그해의 참 ----------
ML.isSpecial = function (y) { return !!(y.tf || y.sh || y.co); };
ML.truth = function (y) { return [y.tf && 'tf', y.sh && 'sh', y.co === '同天符' && 'dc', y.co === '同歲會' && 'ds'].filter(Boolean); };      // 그해에 외쳐야 하는 이름들
ML.verdict = function (y) {                               // 그해에 서는 이름들(천기패의 차례: 天符 · 歲會 · 太乙天符 · 同…)
  const v = [];
  if (y.tf) v.push('天符'); if (y.sh) v.push('歲會'); if (y.tf && y.sh) v.push('太乙天符'); if (y.co) v.push(y.co);
  return v;
};
ML.group = y => y.tf && y.sh ? 'tai' : y.tf ? 'tf' : y.sh ? 'sh' : y.co === '同天符' ? 'dc' : y.co === '同歲會' ? 'ds' : 'none';      // 어느 갈래의 해인가. 甲辰 · 甲戌(歲會 + 同天符)은 歲會 쪽에 센다
ML.trap = (D, y) => !y.sh && D.branches[y.b].el === y.d;                    // 歲支의 오행은 大運과 같지만 正位가 아니라서 歲會가 안 되는 해
// 풀이 줄. 글자는 모두 자료에서 가져온다.
ML.why = function (D, y) {
  const S = D.stems, B = D.branches[y.b], E = D.els, Q = D.qi, d = E[y.d].h, lines = [];
  const pairS = S[y.s % 5].h + S[y.s % 5 + 5].h, pairB = D.pairs.find(p => p.indexOf(B.h) >= 0);
  lines.push({ t: 'run', text: `${pairS} → ${d}運 · ${S[y.s].h}${ML.josa(S[y.s].k, '은')} ${y.yang ? '陽干이라 太過' : '陰干이라 不及'}` });
  lines.push({ t: 'land', text: `歲支 ${B.h} → ${E[B.el].h} · ${B.reg ? '正位' : '正位가 아님'}` });
  lines.push({ t: 'sky', text: `${pairB} → 司天 ${Q[y.u].h} · 在泉 ${Q[y.v].h}` });
  if (y.tf) lines.push({ t: 'tf', text: `大運 ${d} = 司天 ${Q[y.u].h}(${E[Q[y.u].el].h}) → 天符` });
  if (y.sh) lines.push({ t: 'sh', text: `大運 ${d} = 歲支 ${B.h}(${E[B.el].h} · 正位) → 歲會` });
  if (y.tf && y.sh) lines.push({ t: 'tai', text: '天符와 歲會 모두 → 太乙天符' });
  if (y.co) lines.push({ t: y.co === '同天符' ? 'dc' : 'ds', text: `${y.yang ? '太過' : '不及'} · 大運 ${d} = 在泉 ${Q[y.v].h}(${E[Q[y.v].el].h}) → ${y.co}` });
  if (ML.trap(D, y)) lines.push({ t: 'trap', text: `歲支 ${B.h}도 ${E[B.el].h}${ML.josa(E[B.el].k, '이지만')} 正位가 아니라 歲會는 아님` });
  if (!ML.isSpecial(y)) lines.push({ t: 'none', text: `大運 ${d} · 歲支 ${E[B.el].h} · 司天 ${E[Q[y.u].el].h} · 在泉 ${E[Q[y.v].el].h} → 해당 없음` });
  return lines;
};

// ---------- 장부: 무엇을 맞혔고 무엇을 틀렸나 ----------
// book[열쇠] = [혼자 맞힘, 틀림, 잇달아 맞힌 수, 마지막 때(분)]
// 열쇠는 플레이 통계와 같다: un/天干 · ji/地支 · qi/地支 · tg/天干 · sm/干支. yr/干支는 그해를 도움 없이 통째로 다 맞혔는가(60갑자 표의 색)
ML.note = function (book, key, how, now) {                // how: o 혼자 맞힘 · x 틀림 · h 표를 보고 맞혔거나 답만 봤다
  const r = book[key] || (book[key] = [0, 0, 0, 0]);
  if (how === 'o') { r[0]++; r[2]++; } else if (how === 'x') { r[1]++; r[2] = 0; }
  r[3] = Math.max(r[3], Math.floor(now)); return r;
};
// 얼마나 더 나와야 하나. 1 이 보통이고, 아직 안 나온 것은 2, 마지막에 틀린 것은 5. 맞힌 것은 잇달아 맞힌 수만큼 드물고(반 · 넷에 하나 · 여섯에 하나 …), 날이 지나면 1 로 돌아온다
ML.need = function (r, now) {
  if (!r || (!r[0] && !r[1])) return 2;
  if (!r[2]) return 5;
  const low = 1 / (2 * r[2]), half = Math.min(60, 1.5 * Math.pow(2, r[2] - 1)), keep = Math.pow(.5, Math.max(0, now - r[3]) / 1440 / half);
  return low + (1 - low) * (1 - keep);
};
ML.state = r => !r || (!r[0] && !r[1]) ? 0 : !r[2] ? 1 : r[2] < 2 ? 2 : 3;      // 0 아직 · 1 마지막에 틀림 · 2 한 번 맞힘 · 3 잇달아 두 번 넘게 맞힘
// 갈래마다 틀리는 몫(0~1). 아직 안 나온 해의 무게를 정한다: 歲會를 자꾸 틀리면 처음 보는 歲會 해도 자주 나온다
ML.missRate = function (D, book) {
  const n = {}; D.years.forEach(y => { const r = book['sm/' + y.id], g = ML.group(y), a = n[g] || (n[g] = [1, 2]); if (r) { a[0] += r[1]; a[1] += r[0] + r[1]; } });
  Object.keys(n).forEach(g => { n[g] = n[g][0] / n[g][1]; }); return n;
};
ML.yearNeed = function (D, book, now) {                   // 해마다의 무게를 돌려준다
  const miss = ML.missRate(D, book), slip = k => book[k] && !book[k][2] && book[k][1] ? 1.6 : 1;
  return D.years.map(y => {
    const S = D.stems[y.s].h, B = D.branches[y.b].h, r = book['sm/' + y.id];
    const w = ML.need(r, now) * (r && (r[0] || r[1]) ? 1 : .4 + 1.6 * miss[ML.group(y)]);
    return w * slip('un/' + S) * slip('ji/' + B) * slip('qi/' + B) * slip('tg/' + S);
  });
};
// 통계(../kit/stats.js 의 판들)를 장부로 읽는다. since 보다 뒤의 기록만 더한다. 돌려주는 값은 더한 답의 수
ML.absorb = function (book, rows, since) {
  let n = 0;
  (rows || []).forEach(row => {
    if (!row || row.side !== 'mulle') return;
    const yr = {};
    (row.events || []).forEach(e => {
      if (!e || e.kind !== 'quiz' || !(e.at > (since || 0))) return;
      const t = e.at / 60000, put = (keys, how) => (keys || []).forEach(k => { ML.note(book, k, how, t); n++; });
      put(e.errors, 'x'); put(e.direct, 'o'); put(e.help, 'h'); put(e.exposed, 'h');
      const m = /^(\S+)年 (물레|외침)$/.exec(e.question || ''); if (!m) return;
      const y = yr[m[1]] || (yr[m[1]] = { n: 0, bad: false, t }); y.n++; y.t = t; if (e.wrong || e.hint || (e.exposed || []).length) y.bad = true;
    });
    for (const id in yr) if (yr[id].n > 1 || yr[id].bad) ML.note(book, 'yr/' + id, yr[id].bad ? 'x' : 'o', yr[id].t);
  });
  return n;
};

// ---------- 더 배우는 것(主運 · 客運 · 客氣의 자리 · 主氣 · 加臨 · 相臨 · 平氣) ----------
// 천기패에는 없는 줄이라 여기 적는다. 근거: 한의학개론 교재 37 ~ 44쪽. 검사(test/facts.cjs)가 교재의 보기 해(甲子年 · 庚辰年 淸明日 …)로 맞춰 본다
ML.YIN = [['角', '각'], ['徵', '치'], ['宮', '궁'], ['商', '상'], ['羽', '우']];                    // 五音: 木 火 土 金 水 의 차례
ML.STEP = [['初', '초'], ['二', '이'], ['三', '삼'], ['四', '사'], ['五', '오'], ['終', '종']];      // 여섯 걸음(六步). 客氣도 主氣도 이 차례로 간다
ML.SEAT = [['在泉', '左間', '재천 좌간'], ['司天', '右間', '사천 우간'], ['司天', '', '사천'], ['司天', '左間', '사천 좌간'], ['在泉', '右間', '재천 우간'], ['在泉', '', '재천']];      // 걸음마다의 자리 이름
ML.HOST = [0, 1, 3, 2, 4, 5];                                                                       // 主氣: 걸음마다의 六氣(자료 qi 의 번호). 相生 차례라 相火가 濕土보다 앞이다
ML.UNDER = [['金氣', '금기'], ['陰精', '음정'], ['水氣', '수기'], ['木氣', '목기'], ['火氣', '화기'], ['土氣', '토기']];      // 걸음마다 主氣의 下承之氣
ML.JIE = [['大寒', '대한'], ['立春', '입춘'], ['雨水', '우수'], ['驚蟄', '경칩'], ['春分', '춘분'], ['淸明', '청명'], ['穀雨', '곡우'], ['立夏', '입하'], ['小滿', '소만'], ['芒種', '망종'], ['夏至', '하지'], ['小暑', '소서'],
  ['大暑', '대서'], ['立秋', '입추'], ['處暑', '처서'], ['白露', '백로'], ['秋分', '추분'], ['寒露', '한로'], ['霜降', '상강'], ['立冬', '입동'], ['小雪', '소설'], ['大雪', '대설'], ['冬至', '동지'], ['小寒', '소한']];      // 大寒부터 네 절기씩 한 걸음
// 그 절기가 드는 날의 몇째 運인가. 運이 바뀌는 날은 책마다 며칠씩 다르다(二運 春分 뒤 13일 · 淸明 앞 3일 …). 處暑만 책마다 답이 갈려서 묻지 않는다(-1)
ML.JIEYUN = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, -1, 3, 3, 3, 3, 3, 4, 4, 4, 4];
ML.JIEDAY = ['大寒부터', '春分 뒤 13일부터', '芒種 뒤 10일부터', '處暑 뒤 7일부터', '立冬 뒤 4일부터'];
ML.JI3 = [[['敷和', '부화'], ['委和', '위화'], ['發生', '발생']], [['升明', '승명'], ['伏明', '복명'], ['赫曦', '혁희']], [['備化', '비화'], ['卑監', '비감'], ['敦阜', '돈부']], [['審平', '심평'], ['從革', '종혁'], ['堅成', '견성']], [['靜順', '정순'], ['涸流', '학류'], ['流衍', '유연']]];      // 五運三氣의 이름: 運마다 [平氣, 不及, 太過]
ML.guest = (u, step) => (u + 4 + step) % 6;                                                          // 司天이 u 인 해의 그 걸음 客氣(三之氣가 司天)
ML.gen = (a, b) => (a + 1) % 5 === b;                                                                // a 가 b 를 生하는가(오행 번호)
ML.beat = (a, b) => (a + 2) % 5 === b;                                                               // a 가 b 를 克하는가
// 客主加臨: 客이 主를 生하거나 克하면 順, 主가 客을 生하거나 克하면 逆. 불끼리는 君火가 相火 위에 오면 順, 相火가 君火 위에 오면 逆. 같은 기운이면 同氣
ML.LINK = { gs: ['客生主', '객생주'], gk: ['客克主', '객극주'], hs: ['主生客', '주생객'], hk: ['主克客', '주극객'], jx: ['君火와 相火', '군화와 상화'], tt: ['같은 기운', ''] };
ML.clash = function (D, g, h) {
  const a = D.qi[g].el, b = D.qi[h].el, E = D.els, w = (x, y, c) => `${E[x].h}${c}${E[y].h}`;
  if (g === h) return { r: 'same', by: 'tt', say: '客氣와 主氣가 같은 기운' };
  if (a === b) return g === 1 ? { r: 'ok', by: 'jx', say: '君火가 相火 위에 옴' } : { r: 'no', by: 'jx', say: '相火가 君火 위에 옴' };
  return ML.gen(a, b) ? { r: 'ok', by: 'gs', say: `${w(a, b, '生')} · 客生主` } : ML.beat(a, b) ? { r: 'ok', by: 'gk', say: `${w(a, b, '克')} · 客克主` } : ML.gen(b, a) ? { r: 'no', by: 'hs', say: `${w(b, a, '生')} · 主生客` } : { r: 'no', by: 'hk', say: `${w(b, a, '克')} · 主克客` };
};
ML.SN = { ok: ['順', '순'], no: ['逆', '역'], same: ['同氣', '동기'] };
// 運氣相臨: 司天(氣)과 大運(運)
ML.XL = { shun: ['順化', '순화', '氣生運'], xing: ['天刑', '천형', '氣克運'], ni: ['小逆', '소역', '運生氣'], buhe: ['不和', '불화', '運克氣'], fu: ['天符', '천부', '運과 氣가 같음'] };
ML.lin = function (D, y) { const e = D.qi[y.u].el; return e === y.d ? 'fu' : ML.gen(e, y.d) ? 'shun' : ML.beat(e, y.d) ? 'xing' : ML.gen(y.d, e) ? 'ni' : 'buhe'; };
// 平氣: 太過인데 司天이 運을 克하면(被抑), 不及인데 司天이나 歲支가 運과 같은 오행이면(得助). 아니면 빈 글
ML.ping = function (D, y) {
  const Q = D.qi[y.u], B = D.branches[y.b], d = D.els[y.d].h;
  if (y.yang) return ML.beat(Q.el, y.d) ? `太過인데 司天 ${Q.h}(${D.els[Q.el].h})가 大運 ${d}${ML.josa(D.els[y.d].k, '을')} 克함(被抑)` : '';
  return Q.el === y.d ? `不及인데 司天 ${Q.h}(${d})가 도와줌(得助)` : B.el === y.d ? `不及인데 歲支 ${B.h}(${d})${ML.josa(B.k, '이')} 도와줌(得助)` : '';
};
ML.ji3 = (D, y) => ML.ping(D, y) ? 0 : y.yang ? 2 : 1;                                               // ML.JI3 의 몇째 이름인가
ML.taiHost = (y, p) => y.yang ^ (Math.abs(p - y.d) & 1);                                             // 主運의 太少: 大運과 같은 자리에 大運의 太少를 놓고 앞뒤로 번갈아 간다. p 五音의 번호. 1 太 · 0 少
ML.taiGuest = (y, n) => y.d + n < 5 ? y.yang ^ (n & 1) : -1;                                         // 客運의 太少: 大運에서 번갈아 간다. 羽에서 角으로 넘어간 뒤는 교재 안에서도 두 가지로 적혀 있어 묻지 않는다(-1)

// ---------- 물레의 꼴 ----------
// 칸마다 h 글자 · k 독음 · el 오행(빛깔. 5 는 빛깔 없음). 화면과 풀이가 함께 쓴다
//   un 大運 · ji 歲支의 오행 · qi 司天 · yz 主運 · yk 客運 · gq 客氣 · mq 主氣 고리 안의 客氣 · hq 主氣 고리(해가 돈다: 칸 i 는 위에서 시계 방향으로 i 째 자리) · pr 地支의 짝
ML.cells = function (D, kind) {
  const Q = q => ({ h: q.h, k: q.k, el: q.el });
  if (kind === 'qi' || kind === 'gq' || kind === 'mq') return D.qi.map(Q);
  if (kind === 'hq') return [0, 1, 2, 3, 4, 5].map(p => Q(D.qi[ML.HOST[(p + 2) % 6]]));
  if (kind === 'yz' || kind === 'yk') return D.els.map((e, i) => ({ h: e.h, k: e.k, el: i, y: ML.YIN[i] }));
  if (kind === 'pr') return D.pairs.map(p => ({ h: p, k: p.split('').map(c => D.branches.find(b => b.h === c).k).join(''), el: 5 }));
  return D.els.map((e, i) => ({ h: e.h, k: e.k, el: i }));
};

// ---------- 물음 ----------
// 물음 하나 Q = { id 기록에 남을 이름, plate 판에 적는 글, y 해(없는 물음도 있다), wheels 세울 물레(왼쪽부터), calls 외칠 것, why 풀이 줄, grids 풀이 표, sky 그해의 司天 }
//   plate[{ h, k } 큰 글자와 독음 · { e } 작은 말 · { s, k } 묻는 자리]
//   wheels[{ slot A 왼쪽 · C 가운데 · B 오른쪽, kind 물레의 꼴, want 맞는 칸, pts, name, from 무엇을 보고 세우나, hint 무엇을 보고 세우는지 한 줄, key [통계 열쇠, 글],
//            top 위 바늘의 이름, side 바깥 자리 이름 [글, 작은 글, 금색인가], hush 바깥 이름을 감추나(1 귀띔이 없는 단에서 · 2 풀이 때까지 늘), ask 묻는 자리(mq · 위에서 시계 방향으로 몇째) }]
//   calls[{ id, name, short 결과 줄에 적을 짧은 이름, many 여럿 고르기인가, need 몇 개를 골라야 하나, opts [{ v, h, k }], want 맞는 값(여럿이면 값의 목록), text 맞는 답의 글, pts, key, tell 귀띔이 보이면 답도 보인다(통계에는 도움으로) }]
//   aid 쉬움 단과 첫 물음에 보여 주는 귀띔 한 줄 · tag 통째로 다 맞히면 장부에 적을 열쇠 · grids[{ head 머리글, rows [{ name, cells [{ h, k, el }] }], at 물은 칸 }]
const kOf = (D, h) => (D.rules.find(r => r.h === h) || { k: '' }).k;
const pairOf = (D, b) => D.pairs.find(p => p.indexOf(D.branches[b].h) >= 0);
const yearPlate = (D, y) => { const S = D.stems[y.s], B = D.branches[y.b]; return [{ h: S.h, k: S.k }, { h: B.h, k: B.k }, { e: '年' }]; };
const runLine = (D, y) => ML.why(D, y)[0], skyLine = (D, y) => ML.why(D, y)[2];
const step = n => ML.STEP[n][0] + '之氣', stepK = n => ML.STEP[n][1] + '지기', seat = n => ML.SEAT[n][0] + (ML.SEAT[n][1] ? '의 ' + ML.SEAT[n][1] : ''), run5 = (D, n) => D.ord[n] + '運', run5K = n => ML.STEP[n][1] + '운';
const yinName = (t, p) => (t < 0 ? '' : t ? '太' : '少') + ML.YIN[p][0], yinK = (t, p) => (t < 0 ? '' : t ? '태' : '소') + ML.YIN[p][1];
// 여럿 가운데 n 개를 무게대로(겹치지 않게). caps [[무엇으로 묶나, 묶음마다 많아도 몇 개] …]
ML.pickSome = function (rnd, items, w, n, caps) {
  const out = [], cnt = {}; let left = items.slice();
  while (out.length < n && left.length) {
    const fit = left.filter(x => (caps || []).every(([f, max], i) => (cnt[i + ':' + f(x)] || 0) < max)), x = pickW(rnd, fit.length ? fit : left, w);
    (caps || []).forEach(([f], i) => { const k = i + ':' + f(x); cnt[k] = (cnt[k] || 0) + 1; }); left = left.filter(v => v !== x); out.push(x);
  }
  return shuffle(rnd, out);
};
const opt2 = (v, x) => ({ v, h: x[0], k: x[1] }), many = (keys, book, now) => Math.max(...keys.map(k => ML.need(book[k], now)));
const gridYun = (D, y, n) => ({ head: [0, 1, 2, 3, 4].map(i => run5(D, i)), at: n, rows: [
  { name: '主運', cells: [0, 1, 2, 3, 4].map(p => ({ h: yinName(ML.taiHost(y, p), p), el: p, gold: p === y.d })) },
  { name: '客運', cells: [0, 1, 2, 3, 4].map(i => { const p = (y.d + i) % 5; return { h: yinName(ML.taiGuest(y, i), p), el: p, gold: i === 0 }; }) }] });
const gridQi = (D, u, n, how) => ({ head: ML.STEP.map((x, i) => step(i)), at: n, rows: [
  how === 'seat' && { name: '자리', cells: ML.SEAT.map(x => ({ h: x[0] + (x[1] ? ' ' + x[1][0] : '') })) },
  u >= 0 && { name: '客氣', cells: ML.STEP.map((x, i) => { const q = D.qi[ML.guest(u, i)]; return { h: q.h, el: q.el, gold: i === 2 }; }) },
  how !== 'seat' && { name: '主氣', cells: ML.HOST.map(q => ({ h: D.qi[q].h, el: D.qi[q].el })) },
  how === 'meet' && { name: '順逆', cells: ML.HOST.map((h, i) => { const c = ML.clash(D, ML.guest(u, i), h); return { h: ML.SN[c.r][0], mark: c.r }; }) },
  how === 'host' && { name: '절기', cells: ML.STEP.map((x, i) => ({ list: ML.JIE.slice(i * 4, i * 4 + 4).map(j => j[0]) })) },
  how === 'host' && { name: '下承', cells: ML.UNDER.map(x => ({ h: x[0] })) }].filter(Boolean) });

ML.ORDER = ['same', 'yun', 'seat', 'host', 'meet', 'name', 'whole'];
ML.MODES = {
  // 세 물레: 大運 · 歲支의 오행 · 司天을 세우고 이름을 외친다
  same: {
    name: '세 물레', sub: '天符 · 歲會 · 同天符', line: '大運, 歲支의 오행, 司天을 세우고 같은 빛깔을 견줘 天符인지 歲會인지 외쳐.',
    keys: D => D.years.map(y => 'yr/' + y.id),
    plan: (D, rnd, n, book, now) => ML.pickYears(D, rnd, n, book, now).map(yi => ({ yi })),
    make: (D, it) => {
      const y = D.years[it.yi], S = D.stems[y.s], B = D.branches[y.b], E = D.els, Q = D.qi, names = ML.verdict(y);
      return { id: y.id + '年', plate: yearPlate(D, y), y, sky: y.u, why: ML.why(D, y), cloudy: true, tag: 'yr/' + y.id,
        wheels: [
          { slot: 'A', kind: 'un', want: y.d, pts: 2, name: '大運', from: S, hint: `天干 <b>${S.h}</b> → 그해의 <b>大運</b>`, key: ['un/' + S.h, `${S.h} → ${E[y.d].h}運`] },
          { slot: 'C', kind: 'ji', want: B.el, pts: 2, name: '歲支의 오행', from: B, hint: `地支 <b>${B.h}</b> → 그 글자의 <b>오행</b>`, key: ['ji/' + B.h, `歲支 ${B.h} → ${E[B.el].h}`] },
          { slot: 'B', kind: 'qi', want: y.u, pts: 3, name: '司天', from: B, hint: `地支 <b>${B.h}</b> → 그해의 <b>司天</b>`, key: ['qi/' + B.h, `${B.h} → 司天 ${Q[y.u].h}`] }],
        calls: [
          { id: 'tg', name: '太過 · 不及', opts: [opt2(1, ['太過', '태과']), opt2(0, ['不及', '불급'])], want: y.yang, text: y.yang ? '太過' : '不及', pts: 1, key: ['tg/' + S.h, `${S.h} → ${y.yang ? '太過' : '不及'}`] },
          { id: 'sm', name: '同化', many: true, opts: ML.KEYS.map(v => ({ v, h: ML.NAME[v], k: kOf(D, ML.NAME[v]) })), want: ML.truth(y), text: names.join(' · ') || '해당 없음', pts: names.length ? 5 : 2, key: ['sm/' + y.id, `${y.id} → ${names.join(' · ') || '同化 없음'}`] }] };
    }
  },
  // 主運과 客運: 몇째 運의 오행 둘과 太少 둘
  yun: {
    name: '主運과 客運', sub: '몇째 運 · 太少', line: '해와 몇째 運이 뜨면 主運과 客運의 오행을 세우고, 그 소리가 太인지 少인지 외쳐.', slow: 1.2,
    keys: D => D.stems.flatMap(S => D.ord.flatMap(o => ['yk/' + S.h + o, 'zt/' + S.h + o])),
    plan: (D, rnd, n, book, now) => ML.pickSome(rnd, D.stems.flatMap((S, s) => [0, 1, 2, 3, 4].map(i => ({ s, i }))), x => { const k = D.stems[x.s].h + D.ord[x.i]; return many(['yk/' + k, 'zt/' + k, 'kt/' + k], book, now) * (x.i ? 1 : .4); }, n, [[x => x.s, 2], [x => x.i, 3]]).map(x => ({ yi: x.s + 10 * Math.floor(rnd() * 6), i: x.i })),
    make: (D, it, rnd, lv) => {
      const y = D.years[it.yi], n = it.i, S = D.stems[y.s], E = D.els, p = (y.d + n) % 5, th = ML.taiHost(y, n), tk = ML.taiGuest(y, n), k = S.h + D.ord[n], r = run5(D, n), B = D.branches[y.b];
      const pair = S.h + D.stems[(y.s + 5) % 10].h, line = [0, 1, 2, 3, 4].map(q => yinName(ML.taiHost(y, q), q)).join(' ');
      const side = i => [run5(D, (n + i) % 5), '', (n + i) % 5 === 0], ask = (id, name, t, q, key) => ({ id, name, opts: [1, 0].map(v => ({ v, h: yinName(v, q), k: yinK(v, q) })), want: t, text: yinName(t, q), pts: 2, key: [key + k, `${S.h} ${r} → ${name} ${yinName(t, q)}`] });
      return { id: `${y.id}年 ${r}`, plate: yearPlate(D, y).concat({ s: r, k: run5K(n) }), y, aid: '금색 자리가 初運이야. <b>主運</b>은 그 자리에 木, <b>客運</b>은 그 자리에 그해 大運을 놓으면 위에 답이 와.',
        wheels: [
          { slot: 'A', kind: 'yz', want: n, pts: 2, name: '主運', hint: `<b>主運</b>은 해마다 같아. 木에서 시작해 <b>${r}</b>`, top: r, side, hush: 1, key: ['yz/' + D.ord[n], `主運 ${r} → ${E[n].h}(${ML.YIN[n][0]})`] },
          { slot: 'B', kind: 'yk', want: p, pts: 3, name: '客運', hint: `<b>客運</b>은 그해 大運에서 시작해 <b>${r}</b>`, top: r, side, hush: 1, key: ['yk/' + k, `${S.h} ${r} → 客運 ${E[p].h}(${ML.YIN[p][0]})`] }],
        calls: [ask('zt', '主運', th, n, 'zt/')].concat(tk < 0 ? [] : [ask('kt', '客運', tk, p, 'kt/')]),
        why: [runLine(D, y),
          { t: 'host', text: `主運은 해마다 木(角)에서 시작 → ${r}은 ${E[n].h}(${ML.YIN[n][0]})` },
          { t: 'tf', text: `大運이 ${yinName(y.yang, y.d)} → 主運의 ${ML.YIN[y.d][0]} 자리에 ${y.yang ? '太' : '少'}를 놓고 앞뒤로 번갈아 → ${line}` },
          { t: 'guest', text: `客運은 大運 ${E[y.d].h}(${ML.YIN[y.d][0]})에서 시작 → ${r}은 ${E[p].h}(${ML.YIN[p][0]})` },
          tk < 0 ? { t: 'trap', text: '客運이 羽에서 角으로 넘어간 뒤의 太少는 교재에 두 가지로 적혀 있어 묻지 않아' } : { t: 'tf', text: `客運의 太少는 ${yinName(y.yang, y.d)}에서 번갈아 → ${yinName(tk, p)}` }],
        grids: [gridYun(D, y, n)] };
    }
  },
  // 客氣의 자리: 初之氣 ~ 終之氣 · 左右間氣. 거꾸로도 묻는다(그 자리가 그 기운인 해)
  seat: {
    name: '客氣의 자리', sub: '左間 · 右間 · 몇째 氣', line: '司天을 세우고, 물은 자리(在泉의 左間, 二之氣 …)에 오는 客氣를 세워. 거꾸로 해를 찾기도 해.', slow: 1.3,
    keys: D => D.branches.flatMap(B => [0, 1, 3, 4].map(n => 'gq/' + B.h + ML.STEP[n][0])).concat(D.qi.flatMap(q => [0, 1, 3, 4].map(n => 'gr/' + ML.STEP[n][0] + q.h))),
    plan: (D, rnd, n, book, now, lv) => {
      const back = Math.round(n * (lv === 1 ? .2 : lv === 3 ? .5 : .35)), g = q => D.qi[q].h;
      const f = ML.pickSome(rnd, D.branches.flatMap((B, b) => [0, 1, 3, 4, 5].map(i => ({ b, i }))), x => ML.need(book['gq/' + D.branches[x.b].h + ML.STEP[x.i][0]], now) * (x.i === 5 ? .35 : 1), n - back, [[x => D.branches[x.b].u, 2], [x => x.i, 3]]);
      const r = ML.pickSome(rnd, [0, 1, 3, 4].flatMap(i => D.qi.map((q, j) => ({ i, q: j }))), x => ML.need(book['gr/' + ML.STEP[x.i][0] + g(x.q)], now), back, [[x => x.i, 2], [x => x.q, 1]]);
      return shuffle(rnd, f.map(x => { const ys = D.years.map((y, i) => i).filter(i => D.years[i].b === x.b); return { yi: ys[Math.floor(rnd() * ys.length)], i: x.i, num: rnd() < .4 && x.i !== 5 }; }).concat(r));
    },
    make: (D, it) => {
      const n = it.i, s = ML.SEAT[n], fwd = it.yi !== undefined, y = fwd ? D.years[it.yi] : null, u = fwd ? y.u : (it.q + 8 - n) % 6, g = ML.guest(u, n), Q = D.qi, st = step(n);
      const B = fwd ? D.branches[y.b] : null, pi = D.pairs.findIndex(p => D.branches.find(b => b.h === p[0]).u === u), pair = D.pairs[pi], name = seat(n), nm = [{ h: s[0], k: s[2].split(' ')[0] }].concat(s[1] ? [{ e: '의' }, { h: s[1], k: s[2].split(' ')[1] }] : []);
      const side = i => [step((n + i) % 6), ML.SEAT[(n + i) % 6][0] + (ML.SEAT[(n + i) % 6][1] ? ' ' + ML.SEAT[(n + i) % 6][1][0] : ''), (n + i) % 6 === 2];
      const num = { id: 'st', tell: true, name: `${name}은 몇째 氣`, short: '몇째 氣', opts: ML.STEP.map((x, v) => ({ v, h: x[0], k: x[1] })), want: n, text: st, pts: 2, key: ['st/' + ML.STEP[n][0], `${name} → ${st}`] };
      const who = { id: 'st', tell: true, name: `${st}의 자리 이름`, short: '자리 이름', opts: ML.SEAT.map((x, v) => ({ v, h: x[0] + (x[1] ? ' ' + x[1] : ''), k: x[2] })), want: n, text: name, pts: 2, key: ['st/' + ML.STEP[n][0], `${name} → ${st}`] };
      const far = n < 2 ? `三之氣에서 ${2 - n}칸 앞` : `三之氣에서 ${n - 2}칸 뒤`, why = [
        { t: 'sky', text: `${pair} → 司天 ${Q[u].h}(三之氣) · 在泉 ${Q[(u + 3) % 6].h}(終之氣)` },
        { t: 'seat', text: `${name} = ${st}${s[1] ? ' · 司天과 在泉이 마주 보고 左右를 정함' : ''}` },
        { t: 'order', text: `客氣의 차례: ${Q.map(q => q.h).join(' → ')}` },
        { t: 'tf', text: `${far} → ${Q[g].h}` }];
      const base = { sky: u, why, grids: [gridQi(D, u, n, 'seat')], aid: '금색 자리가 司天(三之氣)이야. 그 자리에 그해 司天을 놓으면 위에 답이 와.' };
      if (fwd) return Object.assign(base, { id: `${y.id}年 ${it.num ? st : name}`, y, plate: yearPlate(D, y).concat(it.num ? { s: st, k: stepK(n) } : { s: name, k: s[2] }),
        wheels: [
          { slot: 'A', kind: 'qi', want: u, pts: 2, name: '司天', from: B, hush: 1, hint: `地支 <b>${B.h}</b> → 그해의 <b>司天</b>`, key: ['qi/' + B.h, `${B.h} → 司天 ${Q[u].h}`] },
          { slot: 'B', kind: 'gq', want: g, pts: 4, name: it.num ? st : name, top: it.num ? st : name, side, hush: 1, hint: `司天에서 세어 <b>${it.num ? st : name}</b>의 客氣`, key: ['gq/' + B.h + ML.STEP[n][0], `${B.h} → ${st}(${name}) ${Q[g].h}`] }],
        calls: [it.num ? who : num] });
      const pos = (n + 4) % 6, back = i => [step((i + 2) % 6), ML.SEAT[(i + 2) % 6][0] + (ML.SEAT[(i + 2) % 6][1] ? ' ' + ML.SEAT[(i + 2) % 6][1][0] : ''), i === pos];
      return Object.assign(base, { id: `${name}이 ${Q[g].h}인 해`, plate: nm.concat({ e: '이' }, { h: Q[g].h, k: Q[g].k }, { e: '인 해' }), aid: `금색 자리가 ${name}이야. 그 자리에 ${Q[g].h}${ML.josa(Q[g].k, '이')} 왔을 때 세우면 위에 그해의 司天이 와.`,
        wheels: [
          { slot: 'A', kind: 'qi', want: u, pts: 4, name: '司天', side: back, hush: 1, hint: `<b>${name}</b>이 ${Q[g].h}일 때의 <b>司天</b>`, key: ['gr/' + ML.STEP[n][0] + Q[g].h, `${name} ${Q[g].h} → 司天 ${Q[u].h}`] },
          { slot: 'B', kind: 'pr', want: pi, pts: 2, name: '地支', hint: '그 司天이 되는 <b>地支</b>', top: '年支', key: ['pr/' + Q[u].h, `司天 ${Q[u].h} → ${pair}`] }],
        calls: [num] });
    }
  },
  // 主氣와 절기: 해가 主氣 고리를 돈다. 그 절기의 자리에 세운다
  host: {
    name: '主氣와 절기', sub: '네 절기씩 · 下承之氣', unit: '물음', line: '해마다 같은 主氣의 고리를 해가 돌아. 절기가 뜨면 그때의 主氣에 해를 세워.',
    keys: D => ML.JIE.map(j => 'jq/' + j[0]).concat(ML.UNDER.map((x, i) => 'uc/' + D.qi[ML.HOST[i]].h)),
    plan: (D, rnd, n, book, now, lv) => {
      const back = lv === 3 ? 4 : lv === 1 ? 2 : 3, f = ML.pickSome(rnd, ML.JIE.map((j, v) => ({ j: v })), x => ML.need(book['jq/' + ML.JIE[x.j][0]], now), n - back, [[x => x.j >> 2, 2]]);
      return shuffle(rnd, f.concat(ML.pickSome(rnd, ML.STEP.map((x, v) => ({ n: v, at: Math.floor(rnd() * 5) })), x => ML.need(book['j4/' + ML.STEP[x.n][0]], now), back)));
    },
    make: (D, it) => {
      const fwd = it.j !== undefined, n = fwd ? it.j >> 2 : it.n, h = ML.HOST[n], Q = D.qi[h], pos = (n + 4) % 6, st = step(n), mine = ML.JIE.slice(n * 4, n * 4 + 4), J = fwd ? ML.JIE[it.j] : null;
      const under = { id: 'uc', name: `${Q.h}의 下承之氣`, short: '下承之氣', opts: ML.UNDER.map((x, v) => opt2(v, x)), want: n, text: ML.UNDER[n][0], pts: 2, key: ['uc/' + Q.h, `${Q.h} → 下承 ${ML.UNDER[n][0]}`] };
      const start = (n * 4 - (it.at || 0) + 24) % 24, eight = Array.from({ length: 8 }, (_, i) => (start + i) % 24);
      return { id: fwd ? J[0] : st, plate: fwd ? [{ h: J[0], k: J[1] }] : [{ h: st, k: stepK(n) }], sky: h,
        aid: '大寒부터 네 절기씩 初 二 三 四 五 終. 해는 시계 방향으로 돌아.',
        wheels: [{ slot: 'C', kind: 'hq', want: pos, pts: fwd ? 4 : 3, name: '主氣', hush: fwd ? 1 : 2, hint: fwd ? `<b>${J[0]}</b> 무렵의 <b>主氣</b>` : `<b>${st}</b>의 <b>主氣</b>`, key: fwd ? ['jq/' + J[0], `${J[0]} → ${st} ${Q.h}`] : ['hq/' + ML.STEP[n][0], `主氣 ${st} → ${Q.h}`] }],
        calls: [fwd ? { id: 'nu', tell: true, name: `${J[0]}${ML.josa(J[1], '은')} 몇째 氣`, short: '몇째 氣', opts: ML.STEP.map((x, v) => ({ v, h: x[0], k: x[1] })), want: n, text: st, pts: 2, key: ['jn/' + J[0], `${J[0]} → ${st}`] }
          : { id: 'j4', name: `${st}의 절기 넷`, short: '절기 넷', many: true, need: 4, opts: eight.map(v => opt2(v, ML.JIE[v])), want: mine.map((x, i) => n * 4 + i), text: mine.map(x => x[0]).join(' · '), pts: 4, key: ['j4/' + ML.STEP[n][0], `${st} → ${mine.map(x => x[0]).join(' ')}`] }, under],
        why: [{ t: 'host', text: `大寒부터 네 절기씩 → ${st} = ${mine.map(x => x[0]).join(' · ')}` },
          { t: 'tf', text: `${st}의 主氣 → ${Q.h} · 해마다 같음` },
          { t: 'order', text: `主氣는 相生 차례라 少陽相火가 太陰濕土보다 앞` },
          { t: 'under', text: `${Q.h}의 下承之氣 → ${ML.UNDER[n][0]}` }],
        grids: [gridQi(D, -1, n, 'host')] };
    }
  },
  // 客主加臨: 主氣 고리 안에서 客氣 물레가 돈다
  meet: {
    name: '客主加臨', sub: '順 · 逆 · 同氣', line: '主氣 고리 안에서 客氣 물레가 돌아. 司天을 위에 세우고, 물은 자리의 客과 主를 견줘 順인지 逆인지 외쳐.', slow: 1.1,
    keys: D => D.pairs.flatMap(p => ML.STEP.map(x => 'gj/' + p + x[0])),
    plan: (D, rnd, n, book, now) => ML.pickSome(rnd, D.pairs.flatMap((p, i) => ML.STEP.map((x, v) => ({ p: i, n: v }))), x => ML.need(book['gj/' + D.pairs[x.p] + ML.STEP[x.n][0]], now), n, [[x => x.p, 2], [x => x.n, 2]]).map(x => { const ys = D.years.map((y, i) => i).filter(i => D.pairs[x.p].indexOf(D.branches[D.years[i].b].h) >= 0); return { yi: ys[Math.floor(rnd() * ys.length)], n: x.n }; }),
    make: (D, it, rnd, lv) => {
      const y = D.years[it.yi], n = it.n, Q = D.qi, g = ML.guest(y.u, n), h = ML.HOST[n], c = ML.clash(D, g, h), st = step(n), B = D.branches[y.b], pair = pairOf(D, y.b);
      const by = { id: 'by', name: '客과 主의 사이', short: '客과 主', opts: ['gs', 'gk', 'hs', 'hk', 'jx', 'tt'].map(v => opt2(v, ML.LINK[v])), want: c.by, text: ML.LINK[c.by][0], pts: 2, key: ['gb/' + pair + ML.STEP[n][0], `${pair} ${st}: 客 ${Q[g].h} · 主 ${Q[h].h} → ${ML.LINK[c.by][0]}`] };
      const sn = { id: 'sn', name: '順逆', opts: ['ok', 'no', 'same'].map(v => opt2(v, ML.SN[v])), want: c.r, text: ML.SN[c.r][0], pts: 3, key: ['gj/' + pair + ML.STEP[n][0], `${pair} ${st}: 客 ${Q[g].h} · 主 ${Q[h].h} → ${ML.SN[c.r][0]}`] };
      return { id: `${y.id}年 ${st} 加臨`, plate: yearPlate(D, y).concat({ s: st, k: stepK(n) }), y, sky: y.u, aid: '客(안쪽)이 主(바깥)를 生하거나 克하면 <b>順</b>, 거꾸로 主가 客을 生하거나 克하면 <b>逆</b>, 같은 기운이면 <b>同氣</b>.',
        wheels: [{ slot: 'C', kind: 'mq', want: y.u, pts: 3, name: '司天', from: B, ask: (n + 4) % 6, top: '司天', hint: `地支 <b>${B.h}</b> → 그해의 <b>司天</b>을 위에. 그러면 여섯 자리의 客氣가 다 놓여`, key: ['qi/' + B.h, `${B.h} → 司天 ${Q[y.u].h}`] }],
        calls: lv === 1 ? [sn] : [by, sn],
        why: [{ t: 'sky', text: `${pair} → 司天 ${Q[y.u].h}를 三之氣에 놓고 차례로 → ${st}의 客氣 ${Q[g].h}` },
          { t: 'host', text: `${st}의 主氣 ${Q[h].h} · 해마다 같음` },
          { t: 'tf', text: `${c.say} → ${ML.SN[c.r][0]}` }],
        grids: [gridQi(D, y.u, n, 'meet')] };
    }
  },
  // 相臨과 平氣: 司天과 大運의 사이, 그리고 五運三氣의 이름
  name: {
    name: '相臨과 平氣', sub: '順化 · 天刑 · 五運三氣', line: '大運과 司天을 세우고 둘의 사이(順化 天刑 小逆 不和)를 외쳐. 그해가 平氣인지 太過인지 不及인지, 그 이름까지.',
    keys: D => D.years.filter(y => y.id !== '丁卯').flatMap(y => ['xl/' + y.id, 'sg/' + y.id]),
    plan: (D, rnd, n, book, now) => {                       // 丁卯는 平氣로 보는 책과 아닌 책이 있어 뺀다
      const all = D.years.map((y, yi) => ({ yi })).filter(x => D.years[x.yi].id !== '丁卯'), Y = x => D.years[x.yi], w = x => many(['xl/' + Y(x).id, 'sg/' + Y(x).id], book, now);
      const a = ML.pickSome(rnd, all.filter(x => ML.ping(D, Y(x))), w, Math.round(n * .4), [[x => Y(x).d, 2], [x => ML.lin(D, Y(x)), 3]]);
      return shuffle(rnd, a.concat(ML.pickSome(rnd, all.filter(x => !ML.ping(D, Y(x))), w, n - a.length, [[x => Y(x).d, 2], [x => ML.lin(D, Y(x)), 2], [x => Y(x).yang, Math.ceil((n - a.length) / 2)]])));
    },
    make: (D, it, rnd, lv) => {
      const y = D.years[it.yi], S = D.stems[y.s], B = D.branches[y.b], E = D.els, Q = D.qi[y.u], x = ML.lin(D, y), g = ML.ji3(D, y), ping = ML.ping(D, y), e = Q.el, d = y.d, w = (a, c, b) => `${E[a].h}${c}${E[b].h}`;
      const rel = { shun: w(e, '生', d), xing: w(e, '克', d), ni: w(d, '生', e), buhe: w(d, '克', e), fu: `${E[d].h} = ${E[e].h}` }[x], other = (d + 1 + Math.floor(rnd() * 4)) % 5;
      const names = shuffle(rnd, [0, 1, 2].map(i => d * 3 + i).concat(lv === 3 ? [0, 1, 2].map(i => other * 3 + i) : [])).map(v => opt2(v, ML.JI3[Math.floor(v / 3)][v % 3])), what = ['平氣', '不及', '太過'];
      return { id: `${y.id}年 相臨`, plate: yearPlate(D, y), y, sky: y.u, aid: '氣는 司天, 運은 大運. 氣生運 <b>順化</b> · 氣克運 <b>天刑</b> · 運生氣 <b>小逆</b> · 運克氣 <b>不和</b> · 같으면 <b>天符</b>.',
        wheels: [
          { slot: 'A', kind: 'un', want: d, pts: 2, name: '大運', from: S, hint: `天干 <b>${S.h}</b> → 그해의 <b>大運</b>`, key: ['un/' + S.h, `${S.h} → ${E[d].h}運`] },
          { slot: 'B', kind: 'qi', want: y.u, pts: 3, name: '司天', from: B, hint: `地支 <b>${B.h}</b> → 그해의 <b>司天</b>`, key: ['qi/' + B.h, `${B.h} → 司天 ${Q.h}`] }],
        calls: [
          { id: 'xl', name: '司天과 大運의 사이', short: '相臨', opts: ['shun', 'xing', 'ni', 'buhe', 'fu'].map(v => opt2(v, ML.XL[v])), want: x, text: ML.XL[x][0], pts: 3, key: ['xl/' + y.id, `${y.id} → ${ML.XL[x][0]}(${ML.XL[x][2]})`] },
          { id: 'sg', name: '五運三氣의 이름', short: '三氣 이름', opts: names, want: d * 3 + g, text: ML.JI3[d][g][0], pts: 3, key: ['sg/' + y.id, `${y.id} → ${what[g]} ${ML.JI3[d][g][0]}`] }],
        why: [runLine(D, y), { t: 'sky', text: `${pairOf(D, y.b)} → 司天 ${Q.h}(${E[e].h}) · 歲支 ${B.h}(${E[B.el].h})` },
          { t: 'tf', text: `${rel} · ${ML.XL[x][2]} → ${ML.XL[x][0]}` },
          { t: ping ? 'tf' : 'none', text: ping ? `${ping} → 平氣` : `누르거나 돕는 것이 없어 그대로 ${what[g]}` },
          { t: 'tf', text: `${E[d].h}運의 ${what[g]} → ${ML.JI3[d][g][0]}` }],
        grids: [{ head: what, at: g, rows: [{ name: E[d].h + '運', cells: ML.JI3[d].map(v => ({ h: v[0], el: d })) }] }] };
    }
  },
  // 한 해 통째로: 해와 절기만 보고 大運 · 主運 · 客運 · 客氣 · 主氣 · 順逆
  whole: {
    name: '한 해 통째로', sub: '해 + 절기 → 여섯 가지', line: '해와 절기가 뜨면 大運, 그날의 客運과 客氣를 세우고 主運, 主氣, 順逆까지 외쳐.', years: 6, slow: 1.7,
    keys: D => D.years.map(y => 'wh/' + y.id),
    plan: (D, rnd, n, book, now) => { const js = ML.JIE.map((j, v) => v).filter(v => ML.JIEYUN[v] >= 0), ys = ML.pickSome(rnd, D.years.map((y, yi) => yi), i => ML.need(book['wh/' + D.years[i].id], now), n, [[i => D.years[i].d, 2], [i => D.years[i].u, 2]]), pick = ML.pickSome(rnd, js, v => ML.need(book['jq/' + ML.JIE[v][0]], now), n, [[v => v >> 2, 1]]); return ys.map((yi, i) => ({ yi, j: pick[i] })); },
    make: (D, it) => {
      const y = D.years[it.yi], j = it.j, J = ML.JIE[j], r = ML.JIEYUN[j], n = j >> 2, S = D.stems[y.s], B = D.branches[y.b], E = D.els, Q = D.qi, p = (y.d + r) % 5, g = ML.guest(y.u, n), h = ML.HOST[n], c = ML.clash(D, g, h), st = step(n), rn = run5(D, r), pair = pairOf(D, y.b);
      return { id: `${y.id}年 ${J[0]}`, plate: yearPlate(D, y).concat({ s: J[0], k: J[1] }), y, sky: y.u, tag: 'wh/' + y.id, aid: `<b>${J[0]}</b>${ML.josa(J[1], '은')} <b>${rn}</b>이고 <b>${st}</b>야.`,
        wheels: [
          { slot: 'A', kind: 'un', want: y.d, pts: 2, name: '大運', from: S, hush: 1, hint: `天干 <b>${S.h}</b> → 그해의 <b>大運</b>`, key: ['un/' + S.h, `${S.h} → ${E[y.d].h}運`] },
          { slot: 'C', kind: 'yk', want: p, pts: 3, name: '그날의 客運', top: '그날의 客運', side: i => [run5(D, (r + i) % 5), '', (r + i) % 5 === 0], hush: 2, hint: `<b>${J[0]}</b>${ML.josa(J[1], '이')} 몇째 運인지 → 그날의 <b>客運</b>`, key: ['yk/' + S.h + D.ord[r], `${S.h} ${rn} → 客運 ${E[p].h}(${ML.YIN[p][0]})`] },
          { slot: 'B', kind: 'gq', want: g, pts: 3, name: '그날의 客氣', top: '그날의 客氣', side: i => [step((n + i) % 6), '', (n + i) % 6 === 2], hush: 2, hint: `<b>${J[0]}</b>${ML.josa(J[1], '이')} 몇째 氣인지 → 그날의 <b>客氣</b>`, key: ['gq/' + B.h + ML.STEP[n][0], `${B.h} → ${st}(${seat(n)}) ${Q[g].h}`] }],
        calls: [
          { id: 'zy', tell: true, name: '그날의 主運', opts: E.map((e, v) => ({ v, h: e.h + '運', k: e.k + '운' })), want: r, text: `${rn} ${E[r].h}運`, pts: 2, key: ['jy/' + J[0], `${J[0]} → ${rn}, 主運 ${E[r].h}`] },
          { id: 'zq', tell: true, name: '그날의 主氣', opts: ML.HOST.map((q, v) => ({ v, h: Q[q].h, k: Q[q].k })), want: n, text: `${st} ${Q[h].h}`, pts: 2, key: ['jq/' + J[0], `${J[0]} → ${st} ${Q[h].h}`] },
          { id: 'sn', name: '客主加臨', opts: ['ok', 'no', 'same'].map(v => opt2(v, ML.SN[v])), want: c.r, text: ML.SN[c.r][0], pts: 3, key: ['gj/' + pair + ML.STEP[n][0], `${pair} ${st}: 客 ${Q[g].h} · 主 ${Q[h].h} → ${ML.SN[c.r][0]}`] }],
        why: [runLine(D, y), { t: 'host', text: `${J[0]} → ${rn}(${ML.JIEDAY[r]}) · ${st}` },
          { t: 'guest', text: `主運 ${rn} = ${E[r].h} · 客運은 ${E[y.d].h}에서 시작해 ${rn} = ${E[p].h}` },
          { t: 'sky', text: `${pair} → 司天 ${Q[y.u].h}가 三之氣 → ${st}의 客氣 ${Q[g].h}` },
          { t: 'tf', text: `主氣 ${Q[h].h} · ${c.say} → ${ML.SN[c.r][0]}` }],
        grids: [gridYun(D, y, r), gridQi(D, y.u, n, 'meet')] };
    }
  }
};
ML.progress = (D, mode, book) => { const ks = ML.MODES[mode].keys(D); return [ks.filter(k => ML.state(book[k]) >= 2).length, ks.length]; };      // 이 판에서 맞힌 것 / 물을 수 있는 것

// ---------- 한 판에 나올 해 ----------
// 갈래 다섯(天符 · 歲會 · 太乙天符 · 同天符 · 同歲會)에서 하나씩, 이름 없는 해 둘, 나머지는 모든 해에서. 어디서 고르든 무게(ML.yearNeed)대로: 틀린 해와 안 나온 해는 자주, 맞힌 해는 드물게
ML.pickYears = function (D, rnd, n, book, now) {
  const w = ML.yearNeed(D, book || {}, now || 0), all = D.years.map((y, i) => i), by = f => all.filter(i => f(D.years[i]));
  const plain = i => !ML.isSpecial(D.years[i]), out = [], used = {};
  const take = pool => { const left = pool.filter(i => !used[i]); if (!left.length) return; const i = pickW(rnd, left, j => w[j]); used[i] = 1; out.push(i); };
  shuffle(rnd, [by(y => y.tf && !y.sh), by(y => y.sh && !y.tf), by(y => y.tf && y.sh), by(y => y.co === '同天符'), by(y => y.co === '同歲會')]).forEach(take);
  for (let k = 0; k < ML.RULE.plain[0]; k++) take(all.filter(plain));
  while (out.length < n) take(out.filter(plain).length < ML.RULE.plain[1] ? all : all.filter(i => !plain(i)));
  return shuffle(rnd, out.slice(0, n));
};

// ---------- 판 · 해 ----------
// opt: mode 어느 판(ML.MODES) · lv 난이도(1 ~ 3) · book 장부 · now 지금(분)
ML.newRun = function (D, seed, opt) {
  const o = opt || {}, mode = o.mode || 'same', lv = o.lv || 2, M = ML.MODES[mode], U = ML.rule(lv), rnd = ML.rng(seed), n = M.years || U.years;
  const R = { D, M, U, mode, lv, rnd, seed, n, book: o.book || {}, now: o.now || 0, items: M.plan(D, rnd, n, o.book || {}, o.now || 0, lv), i: -1, lives: U.lives, thread: 0, combo: 0, best: 0, clouds: 0, log: [], over: false, won: false, Y: null };
  if (M.begin) M.begin(R, o);                             // 엽전 놀이(yeop.js): 가닥 대신 엽전으로 셈하고, 해는 그때그때 뽑는다
  return R;
};
ML.newYear = function (R) {
  const U = R.U; R.i++; if (R.M.draw) R.items.push(R.M.draw(R));
  const t = R.M.pace ? R.M.pace(R) : R.n > 1 ? R.i / (R.n - 1) : 0, q = R.M.make(R.D, R.items[R.i], R.rnd, R.lv, R), slow = (R.M.slow || 1) * [0, .7, .85, 1][q.wheels.length];      // 세울 물레가 적으면 시간도 짧다
  let cloud = false;
  if (q.cloudy && R.i >= U.cloudFrom && R.clouds < U.cloudMax && R.rnd() < U.cloudP) { cloud = true; R.clouds++; }
  R.Y = { n: R.i, q, y: q.y, dwell: ML.lerp(U.dwell[0], U.dwell[1], t), limit: ML.lerp(U.limit[0], U.limit[1], t) * slow, cloud, aid: !!(U.aid || (R.i === 0 && !U.hard)),      // aid 귀띔을 보이나: 쉬움 단은 늘, 보통 단은 첫 물음에만
          free: R.i === 0, peek: false, wheels: null, call: null, pts: 0, gain: 0, mult: 1, perfect: false, phase: 'spin', closed: false };
  if (R.M.tune) R.M.tune(R);
  return R.Y;
};
ML.peek = function (R) {                                  // 표 보기: 첫 해는 거저 · 그 뒤로는 그해의 덤(빠르기 · 이음 곱)이 없다
  const Y = R.Y; if (!Y || Y.closed) return { free: true };
  if (!Y.free) Y.peek = true;
  return { free: Y.free };
};
ML.mult = function (R) { const U = R.U; return U.combo[Math.min(R.combo, U.combo.length - 1)]; };
// 물레를 세운 자리(at[slot]: 위 바늘 밑의 칸) · frac: 남은 시간의 몫(0~1). 하나라도 틀리면 가닥 하나
ML.judgeWheels = function (R, at, frac) {
  const Y = R.Y; if (Y.phase !== 'spin') throw new Error('물레는 한 해에 한 번만 본다');
  const ok = {}; let pts = 0, speed = 0;
  Y.q.wheels.forEach(w => { ok[w.slot] = at[w.slot] === w.want; if (ok[w.slot]) pts += w.pts; });
  const all = Y.q.wheels.every(w => ok[w.slot]);
  if (all && !Y.peek) { speed = Math.round(R.U.speed * Math.max(0, Math.min(1, frac || 0))); pts += speed; }
  if (!all && !R.M.settle) R.lives--;
  Y.frac = frac || 0; Y.wheels = { at: Object.assign({}, at), ok, all, speed, pts }; Y.pts += pts;
  Y.phase = R.lives > 0 ? 'call' : 'done';
  return Y.wheels;
};
// 외침. said[외칠 것의 id] = 고른 값(여럿 고르기면 고른 값의 목록)
ML.judgeCall = function (R, said) {
  const Y = R.Y; if (Y.phase !== 'call') throw new Error('외칠 때가 아님');
  const ok = {}, keep = {}; let pts = 0;
  Y.q.calls.forEach(c => {
    const s = said[c.id], v = keep[c.id] = c.many ? c.opts.map(o => o.v).filter(x => (s || []).indexOf(x) >= 0) : s;
    ok[c.id] = c.many ? v.length === c.want.length && c.want.every(x => v.indexOf(x) >= 0) : v === c.want;
    if (ok[c.id]) pts += c.pts;
  });
  Y.call = { said: keep, ok, all: Y.q.calls.every(c => ok[c.id]), pts }; Y.pts += pts; Y.phase = 'done';
  return Y.call;
};
ML.endYear = function (R) {
  const Y = R.Y; if (Y.phase !== 'done' || Y.closed) throw new Error('해를 닫을 때가 아님');
  Y.perfect = !!(Y.wheels && Y.wheels.all && Y.call && Y.call.all && !Y.peek);
  if (R.M.settle) R.M.settle(R);
  else { Y.mult = Y.perfect ? ML.mult(R) : 1; Y.gain = Math.round(Y.pts * Y.mult); }      // 곱은 다 맞힌 해에만 붙는다(앞서 이어 온 해 수만큼)
  R.thread += Y.gain; R.combo = Y.perfect ? R.combo + 1 : 0; R.best = Math.max(R.best, R.combo);
  R.log.push({ n: Y.n, q: Y.q, wheels: Y.wheels, call: Y.call, peek: Y.peek, cloud: Y.cloud, gain: Y.gain, mult: Y.mult, perfect: Y.perfect, pay: Y.pay });
  Y.closed = true;
  if (R.M.settle) return { gain: Y.gain, mult: Y.mult, perfect: Y.perfect };
  if (R.lives <= 0) { R.over = true; R.won = false; }
  else if (R.i >= R.n - 1) { R.over = true; R.won = true; }
  return { gain: Y.gain, mult: Y.mult, perfect: Y.perfect };
};

// ---------- 가상 플레이어(검사 · 어려움 가늠) ----------
// know: 사실 하나를 아는 몫 · slip: 가장 빠른 해에 알고도 손이 어긋날 몫 · look: 모르면 표를 보는가
ML.botRun = function (D, seed, know, slip, look, opt) {
  const R = ML.newRun(D, seed, opt), rnd = ML.rng(seed ^ 0x9E3779B9), U = R.U;
  while (!R.over) {
    const Y = ML.newYear(R), q = Y.q, fast = (U.dwell[0] - Y.dwell) / (U.dwell[0] - U.dwell[1]);
    let kw = q.wheels.map(() => rnd() < know), kc = q.calls.map(() => rnd() < know);
    if (look && !(kw.every(Boolean) && kc.every(Boolean))) { ML.peek(R); kw = kw.map(() => true); kc = kc.map(() => true); }
    const at = {}, said = {};
    q.wheels.forEach((w, i) => { const n = ML.cells(D, w.kind).length; at[w.slot] = !kw[i] ? Math.floor(rnd() * n) : rnd() < slip * fast ? (w.want + 1) % n : w.want; });
    ML.judgeWheels(R, at, kw.every(Boolean) ? 0.35 + rnd() * 0.5 : 0.15);
    if (Y.phase === 'call') {
      q.calls.forEach((c, i) => { said[c.id] = kc[i] ? c.want : c.many ? [] : c.opts[Math.floor(rnd() * c.opts.length)].v; });
      ML.judgeCall(R, said);
    }
    ML.endYear(R);
  }
  return R;
};

root.ML = ML;
})(typeof globalThis !== 'undefined' ? globalThis : this);
