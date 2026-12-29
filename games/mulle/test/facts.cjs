// 천기 물레 — 새 판 여섯(主運과 客運 · 客氣의 자리 · 主氣와 절기 · 客主加臨 · 相臨과 平氣 · 한 해 통째로)의 내용과 물음 검사.  node test/facts.cjs [판 수]
// 여기 적은 표는 교재(한의학개론 37 ~ 45쪽)의 보기를 손으로 옮긴 것이다. 셈으로 나온 답이 이 표와 다르면 멈춘다.
const path = require('path');
require(path.resolve(__dirname, '../src/core.js'));
const D = require(path.resolve(__dirname, '../data.json')), ML = globalThis.ML;
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); if (fails.length <= 20) console.log('  ✗ ' + m); } };
const N = +process.argv[2] || 120, yi = id => D.years.findIndex(y => y.id === id), Y = id => D.years[yi(id)], qh = D.qi.map(q => q.h);
const make = (m, it, lv) => ML.MODES[m].make(D, it, ML.rng(1), lv || 2);
const wheel = (q, s) => { const w = q.wheels.find(w => w.slot === s); return ML.cells(D, w.kind)[w.want].h; }, call = (q, id) => { const c = q.calls.find(c => c.id === id); return c && c.text; };
const NEW = ML.ORDER.filter(m => m !== 'same');

// ---------- 1. 主運 · 客運 · 太少 ----------
// 甲子年: 主運 太角 少徵 太宮 少商 太羽 · 客運 太宮 少商 太羽 (그 뒤의 太少는 교재 39쪽과 42쪽이 달라 묻지 않는다)
{ const host = ['太角', '少徵', '太宮', '少商', '太羽'], guest = ['太宮', '少商', '太羽', '', ''], el = '木火土金水', gel = '土金水木火';
  for (let i = 0; i < 5; i++) { const q = make('yun', { yi: yi('甲子'), i }); ok(wheel(q, 'A') === el[i] && wheel(q, 'B') === gel[i] && call(q, 'zt') === host[i] && (guest[i] ? call(q, 'kt') === guest[i] : call(q, 'kt') === undefined), `甲子年 ${D.ord[i]}運 ${wheel(q, 'A')} ${wheel(q, 'B')} ${call(q, 'zt')} ${call(q, 'kt')}`); } }
// 天干마다 大運(甲己土 乙庚金 丙辛水 丁壬木 戊癸火)과 太過 · 不及이 客運 初運에 그대로 온다
'甲己土宮 乙庚金商 丙辛水羽 丁壬木角 戊癸火徵'.split(' ').forEach(r => [0, 1].forEach(j => { const s = D.stems.findIndex(x => x.h === r[j]), q = make('yun', { yi: s, i: 0 }); ok(wheel(q, 'B') === r[2] && call(q, 'kt') === ('甲丙戊庚壬'.includes(r[j]) ? '太' : '少') + r[3] && wheel(q, 'A') === '木', `${r[j]} 客運 初運`); }));
D.stems.forEach((S, s) => { const row = [0, 1, 2, 3, 4].map(i => call(make('yun', { yi: s, i }), 'zt')); ok(row.map(x => x[1]).join('') === '角徵宮商羽' && row.every((x, i) => !i || x[0] !== row[i - 1][0]) && row[S.d][0] === (S.yang ? '太' : '少'), `${S.h} 主運의 太少 ${row}`); });      // 太少가 번갈고, 大運과 같은 자리가 大運의 太少다

// ---------- 2. 客氣의 자리 ----------
// 甲子年: 太陽寒水 厥陰風木 少陰君火 太陰濕土 少陽相火 陽明燥金. 司天의 右間 厥陰風木 · 初之氣(在泉의 左間) 太陽寒水
{ const row = ['太陽寒水', '厥陰風木', '少陰君火', '太陰濕土', '少陽相火', '陽明燥金'], seat = ['在泉의 左間', '司天의 右間', '司天', '司天의 左間', '在泉의 右間', '在泉'], step = ['初', '二', '三', '四', '五', '終'];
  row.forEach((h, i) => { const q = make('seat', { yi: yi('甲子'), i }), p = make('seat', { yi: yi('甲子'), i, num: true }); ok(wheel(q, 'A') === '少陰君火' && wheel(q, 'B') === h && call(q, 'st') === step[i] + '之氣' && call(p, 'st') === seat[i] && q.id.endsWith(seat[i]) && p.id.endsWith(step[i] + '之氣'), `甲子年 ${seat[i]} ${wheel(q, 'B')} ${call(q, 'st')}`); }); }
// 年支마다 司天과 在泉(三之氣와 終之氣)
'子午少陰君火陽明燥金 丑未太陰濕土太陽寒水 寅申少陽相火厥陰風木 卯酉陽明燥金少陰君火 辰戌太陽寒水太陰濕土 巳亥厥陰風木少陽相火'.split(' ').forEach(r => [0, 1].forEach(j => { const y = D.years.findIndex(v => v.id[1] === r[j]), a = make('seat', { yi: y, i: 2 }), z = make('seat', { yi: y, i: 5 }); ok(wheel(a, 'B') === r.slice(2, 6) && wheel(z, 'B') === r.slice(6), `${r[j]} 司天 ${wheel(a, 'B')} 在泉 ${wheel(z, 'B')}`); }));
// 거꾸로: 자리와 기운에서 찾은 司天 · 地支로 바로 물으면 같은 답이 나온다
for (let i = 0; i < 6; i++) for (let q0 = 0; q0 < 6; q0++) { const q = make('seat', { i, q: q0 }), pair = wheel(q, 'B'); [0, 1].forEach(j => { const y = D.years.findIndex(v => v.id[1] === pair[j]), f = make('seat', { yi: y, i }); ok(wheel(f, 'B') === qh[q0] && wheel(f, 'A') === wheel(q, 'A'), `거꾸로 ${q.id} → ${pair}`); }); }

// ---------- 3. 主氣 · 절기 · 下承之氣 ----------
const HOST = [['厥陰風木', '大寒 立春 雨水 驚蟄', '金氣'], ['少陰君火', '春分 淸明 穀雨 立夏', '陰精'], ['少陽相火', '小滿 芒種 夏至 小暑', '水氣'], ['太陰濕土', '大暑 立秋 處暑 白露', '木氣'], ['陽明燥金', '秋分 寒露 霜降 立冬', '火氣'], ['太陽寒水', '小雪 大雪 冬至 小寒', '土氣']];
HOST.forEach(([h, js, u], i) => { const st = '初二三四五終'[i] + '之氣';
  js.split(' ').forEach((j, k) => { const q = make('host', { j: i * 4 + k }); ok(q.id === j && wheel(q, 'C') === h && call(q, 'nu') === st && call(q, 'uc') === u, `${j} ${wheel(q, 'C')} ${call(q, 'nu')} ${call(q, 'uc')}`); });
  for (let at = 0; at < 5; at++) { const q = make('host', { n: i, at }), c = q.calls[0]; ok(q.id === st && wheel(q, 'C') === h && c.text === js.split(' ').join(' · ') && c.opts.length === 8 && c.want.every(v => c.opts.some(o => o.v === v)) && c.want.map(v => c.opts.find(o => o.v === v).h).join(' ') === js, `${st}의 절기 넷`); } });
// 運이 드는 날(교재의 두 책이 다름): 두 책의 답이 같은 절기만 묻는다
{ const day = '大寒 0 立春 15 雨水 30 驚蟄 45 春分 60 淸明 75 穀雨 90 立夏 105 小滿 121 芒種 137 夏至 152 小暑 168 大暑 184 立秋 199 處暑 215 白露 230 秋分 246 寒露 261 霜降 276 立冬 291 小雪 306 大雪 321 冬至 336 小寒 351'.split(' '), at = {}; day.forEach((x, i) => { if (i % 2) at[day[i - 1]] = +x; });      // 大寒에서 며칠 뒤인가
  const a = [0, at.春分 + 13, at.芒種 + 10, at.處暑 + 7, at.立冬 + 4], b = [0, at.淸明 - 3, at.芒種 + 3, at.立秋 + 6, at.立冬 + 9], no = (t, d) => t.filter(x => x <= d).length - 1;
  ML.JIE.forEach((j, i) => { const d = at[j[0]], p = no(a, d), q = no(b, d); ok(ML.JIEYUN[i] === (p === q ? p : -1), `${j[0]}는 ${D.ord[p]}運 / ${D.ord[q]}運 → ${ML.JIEYUN[i]}`); }); }

// ---------- 4. 客主加臨 ----------
// 生克을 글자 짝으로 따로 적어 견준다
{ const gen = '木火 火土 土金 金水 水木', ke = '木土 土水 水火 火金 金木', el = q => '木火土金水'[D.qi[q].el], want = {};
  D.pairs.forEach(p => { want[p] = ML.STEP.map((x, i) => { const g = qh.indexOf(wheel(make('seat', { yi: D.years.findIndex(v => v.id[1] === p[0]), i }), 'B')), h = qh.indexOf(HOST[i][0]), a = el(g), b = el(h); return g === h ? '同氣' : a === b ? (qh[g] === '少陰君火' ? '順' : '逆') : gen.includes(a + b) || ke.includes(a + b) ? '順' : '逆'; }).join(''); });
  ok(want.子午 === '順順順同氣順順', '甲子年의 順逆(교재 41쪽) ' + want.子午);
  D.pairs.forEach(p => { const y = D.years.findIndex(v => v.id[1] === p[1]), got = ML.STEP.map((x, i) => call(make('meet', { yi: y, n: i }), 'sn')).join(''); ok(got === want[p], `${p} 順逆 ${got}`); });
  ok(ML.clash(D, 1, 3).r === 'ok' && ML.clash(D, 3, 1).r === 'no', '君火가 相火 위 順 · 相火가 君火 위 逆'); }

// ---------- 5. 相臨 · 平氣 · 五運三氣 ----------
[['甲子', '順化'], ['己亥', '天刑'], ['辛亥', '小逆'], ['甲辰', '不和'], ['己丑', '天符'], ['己未', '天符']].forEach(([id, x]) => ok(call(make('name', { yi: yi(id) }), 'xl') === x, `${id} ${x}`));
{ const c = {}; D.years.forEach(y => { const v = ML.lin(D, y); c[v] = (c[v] || 0) + 1; ok((v === 'fu') === !!y.tf, `${y.id} 天符`); }); ok(Object.values(c).join() === '12,12,12,12,12', '다섯 사이가 열두 해씩 ' + JSON.stringify(c)); }
const JI3 = { 木: ['敷和', '委和', '發生'], 火: ['升明', '伏明', '赫曦'], 土: ['備化', '卑監', '敦阜'], 金: ['審平', '從革', '堅成'], 水: ['靜順', '涸流', '流衍'] };
ok(D.years.filter(y => y.yang && ML.ping(D, y)).map(y => y.id).join(' ') === '戊辰 庚午 庚寅 戊戌 庚子 庚申' && D.years.filter(y => !y.yang && ML.ping(D, y)).map(y => y.id).join(' ') === '丁卯 乙酉 丁亥 己丑 癸巳 辛亥 乙卯 丁巳 己未', '平氣가 되는 해: 눌린 여섯 · 도움 받은 아홉');
ok(ML.ping(D, Y('戊戌')).includes('被抑') && ML.ping(D, Y('癸巳')).includes('歲支 巳') && !ML.ping(D, Y('甲子')), '戊戌年 · 癸巳年은 平氣(교재 44쪽), 甲子年은 아님');
D.years.forEach((y, i) => { const q = make('name', { yi: i }), g = ML.ping(D, y) ? 0 : y.yang ? 2 : 1; ok(call(q, 'sg') === JI3[D.els[y.d].h][g], `${y.id} ${call(q, 'sg')}`); ok(ML.verdict(y).includes('天符') === (call(q, 'xl') === '天符'), `${y.id} 天符`); });

// ---------- 6. 庚辰年 淸明日(교재 43쪽) ----------
{ const q = make('whole', { yi: yi('庚辰'), j: 5 }); ok(q.id === '庚辰年 淸明' && wheel(q, 'A') === '金' && wheel(q, 'C') === '水' && wheel(q, 'B') === '陽明燥金' && call(q, 'zy') === '二運 火運' && call(q, 'zq') === '二之氣 少陰君火' && call(q, 'sn') === '逆', '庚辰年 淸明日: 大運 金 · 客運 水 · 客氣 陽明燥金 · 主運 火 · 主氣 少陰君火 · 逆'); }

// ---------- 7. 물음의 꼴: 판마다 · 난이도마다 ----------
const seenKeys = {}, right = q => Object.fromEntries(q.wheels.map(w => [w.slot, w.want])), said = q => Object.fromEntries(q.calls.map(c => [c.id, c.want]));
for (const m of ML.ORDER) for (let lv = 1; lv <= 3; lv++) {
  const book = {}, M = ML.MODES[m], U = ML.rule(lv), seen = new Set(); let clouds = 0;
  for (let seed = 1; seed <= N; seed++) {
    const R = ML.newRun(D, seed, { mode: m, lv, book, now: seed * 3 }), at = `${m} ${lv} seed ${seed}`; let gain = 0, dwell = 9;
    ok(R.items.length === R.n && new Set(R.items.map(x => JSON.stringify(x))).size === R.n && R.lives === U.lives, `${at}: 물음 ${R.items.length}개 · 겹치지 않음`);
    ok(JSON.stringify(ML.newRun(D, seed, { mode: m, lv, book, now: seed * 3 }).items) === JSON.stringify(R.items), `${at}: 같은 씨앗이면 같은 물음`);
    while (!R.over) {
      const y = ML.newYear(R), q = y.q; clouds += y.cloud;
      ok(q.plate.length > 0 && q.id && q.why.length > 2 && q.why.every(l => l.t && l.text && !/undefined|NaN/.test(l.text)) && (!q.grids || q.grids.every(g => g.at < g.head.length && g.rows.every(r => r.cells.length === g.head.length))), `${at} ${q.id}: 판 · 풀이 · 표`);
      ok(q.wheels.every(w => { const c = ML.cells(D, w.kind); return 'ACB'.includes(w.slot) && w.want >= 0 && w.want < c.length && w.name && w.hint && w.key[1].includes(' → ') && (!w.side || c.every((x, i) => w.side(i)[0])); }), `${at} ${q.id}: 물레`);
      ok(q.calls.every(c => { const vs = c.opts.map(o => o.v); return new Set(vs).size === vs.length && new Set(c.opts.map(o => o.h)).size === vs.length && (c.many ? c.want : [c.want]).every(v => vs.includes(v)) && c.text && c.key[1].includes(' → ') && (!c.need || c.need === c.want.length); }), `${at} ${q.id}: 외침`);
      ok(y.dwell < dwell && y.dwell <= U.dwell[0] + 1e-9 && y.dwell >= U.dwell[1] - 1e-9 && y.limit > y.dwell * 6 * 1.2, `${at}: 물레가 한 바퀴 넘게 돌 시간이 있음 (${y.limit.toFixed(1)}초)`); dwell = y.dwell;
      ok(y.aid === (lv === 1 || (lv === 2 && y.n === 0)), `${at}: 귀띔은 쉬움에서 늘, 보통에서 첫 물음에만`);
      [...q.wheels, ...q.calls].forEach(x => { seen.add(x.key[0]); seenKeys[x.key[0]] = seenKeys[x.key[0]] || x.key[1]; ok(seenKeys[x.key[0]] === x.key[1] || /^(sm|xl)/.test(x.key[0]), `열쇠 하나에 글 하나: ${x.key[0]} ${seenKeys[x.key[0]]} / ${x.key[1]}`); ML.note(book, x.key[0], 'o', seed * 3); }); if (q.tag) { seen.add(q.tag); ML.note(book, q.tag, 'o', seed * 3); }
      const w = ML.judgeWheels(R, right(q), 1), c = ML.judgeCall(R, said(q)), e = ML.endYear(R); gain += e.gain;
      ok(w.all && c.all && e.perfect, `${at} ${q.id}: 맞는 답이면 다 맞음`);
    }
    ok(R.won && R.lives === U.lives && R.thread === gain, `${at}: 끝까지 감`);
  }
  const keys = M.keys(D), left = keys.filter(k => !seen.has(k));
  ok(new Set(keys).size === keys.length && !left.length, `${m} ${lv}: ${N}판이면 물을 수 있는 것 ${keys.length}가지가 다 나옴 (남음 ${left.length}: ${left.slice(0, 5)})`);
  ok(ML.progress(D, m, book)[0] === keys.length && ML.progress(D, m, {})[0] === 0 && ML.progress(D, m, {})[1] === keys.length, `${m} ${lv}: 맞힌 수 세기`);
  ok(m === 'same' ? (lv === 1 ? clouds === 0 : clouds > 0) : clouds === 0, `${m} ${lv}: 구름 ${clouds}번`);
}
// 틀린 것이 자주 나온다
for (const [m, key, hit] of [['yun', 'yk/庚二', q => q.wheels.some(w => w.key[0] === 'yk/庚二')], ['seat', 'gq/申五', q => q.wheels.some(w => w.key[0] === 'gq/申五')], ['host', 'jq/霜降', q => q.id === '霜降'], ['meet', 'gj/巳亥終', q => q.calls.some(c => c.key[0] === 'gj/巳亥終')], ['name', 'xl/乙未', q => q.id.startsWith('乙未')], ['whole', 'wh/壬寅', q => q.id.startsWith('壬寅')]]) {
  const f = book => { let c = 0; for (let s = 1; s <= 300; s++) { const R = ML.newRun(D, s, { mode: m, book, now: 1e6 }); if (R.items.some(it => hit(R.M.make(D, it, ML.rng(1), 2)))) c++; } return c; }, all = {}; ML.MODES[m].keys(D).forEach(k => { all[k] = [2, 0, 2, 1e6]; });
  const a = f(all), b = f(Object.assign({}, all, { [key]: [2, 1, 0, 1e6] })); ok(b > a * 1.8 && b > 90, `${m}: ${key}를 틀리면 자주 나옴 (300판에 ${a} → ${b}판)`);
}

// ---------- 8. 난이도 ----------
ok(JSON.stringify(ML.rule(2)) === JSON.stringify(Object.assign({}, ML.RULE, { name: '보통' })), '보통 = 예전 규칙');
ok([1, 2].every(l => { const a = ML.rule(l), b = ML.rule(l + 1); return a.dwell[0] > b.dwell[0] && a.dwell[1] > b.dwell[1] && a.limit[0] > b.limit[0] && a.limit[1] > b.limit[1] && a.lives > b.lives && a.cloudP < b.cloudP; }), '단마다 느림 · 시간 · 가닥 · 구름이 차례로 어려워짐');
{ const R = (p, n, won) => ({ n, won, log: Array.from({ length: n }, (_, i) => ({ perfect: i < p })) });
  ok(ML.adapt(1, R(7, 10, true)) === 2 && ML.adapt(1, R(6, 10, true)) === 1 && ML.adapt(3, R(10, 10, true)) === 3 && ML.adapt(2, R(2, 10, false)) === 1 && ML.adapt(2, R(3, 10, false)) === 2 && ML.adapt(1, R(0, 10, false)) === 1 && ML.adapt(2, R(5, 6, true)) === 3 && ML.adapt(2, R(1, 6, false)) === 1, '맞춤: 잘하면 한 단 위 · 많이 틀리면 한 단 아래'); }
console.log('가상 플레이어: 끝까지 간 판 %(그 판의 다음 단이 오름 / 내림 %)   손이 어긋날 몫 10%');
const pct = (m, lv, know) => { let w = 0, up = 0, dn = 0; for (let s = 1; s <= 200; s++) { const R = ML.botRun(D, 500 + s, know, .1, false, { mode: m, lv }); w += R.won; const v = ML.adapt(2, R); up += v > 2; dn += v < 2; } return [w / 2, up / 2, dn / 2].map(Math.round); };
for (const m of ML.ORDER) { const row = [1, 2, 3].map(lv => [1, .9, .7, .4].map(k => pct(m, lv, k)));
  console.log(`  ${ML.MODES[m].name.padEnd(8, '　')} ${row.map((r, i) => `${ML.LEVELS[i + 1].name} ` + r.map((x, j) => `${['다', '열에 아홉', '열에 일곱', '열에 넷'][j]} ${x[0]}(${x[1]}/${x[2]})`).join(' · ')).join('   |   ')}`);
  ok(row.every(r => r[0][0] >= 78 && r[0][0] >= r[1][0] && r[1][0] >= r[2][0] && r[2][0] >= r[3][0]), `${m}: 아는 만큼 버팀`);
  ok(row.every(r => r[0][1] >= 60 && r[3][2] >= 50), `${m}: 다 아는 사람은 오르고, 열에 넷 아는 사람은 내림`);
  ok(row[0][2][0] >= row[1][2][0] && row[1][2][0] >= row[2][2][0], `${m}: 어려울수록 덜 감`); }

console.log(fails.length ? `facts FAIL ${fails.length}/${n}` : `facts ok · 확인 ${n}개`);
process.exit(fails.length ? 1 : 0);
