// 열두 물길의 소리와 떨림을 잰다: 사기 패가 맞닿는 소리 · 둑이 허물어지는 소리 · 수문이 올라가는 소리 · 물 · 오음.   node test/sound.cjs [이름 …]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { measure, judge, feels, felt, GR } = require('../../kit/test/measure.cjs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const F0 = i => 196 * Math.pow(2, [0, 2, 5, 7, 9][((i % 5) + 5) % 5] / 12 + Math.floor(i / 5)), TONE = [4, 5, 2, 3, 6], NAME = ['목 · 각', '화 · 치', '토 · 궁', '금 · 상', '수 · 우'];
// 이름: [악기, 옵션(놀이에서 부르는 크기 그대로), 기대]
const CASES = {
  // 이 놀이에만 있는 악기
  jagi: ['jagi', { g: .3, f: 1650 }, { peak: [.08, .8], len: [.04, .3], cen: [1400, 6000] }],
  jagiLift: ['jagi', { g: .16, f: 1900 }, { peak: [.03, .5], len: [.03, .3], cen: [1500, 6500] }],
  jagiBack: ['jagi', { g: .1, f: 1200 }, { peak: [.015, .4], len: [.03, .3], cen: [1000, 6000] }],
  crumble: ['crumble', { g: .5 }, { peak: [.15, .95], len: [.25, .8], cen: [60, 1100] }],
  winch: ['winch', { g: .4 }, { peak: [.08, .9], len: [.35, .8], cen: [150, 1800] }],
  flow: ['pour', { g: .24, dur: .8, seed: 41 }, { peak: [.05, .9], len: [.5, 1.4], cen: [300, 2600] }],
  gurgle: ['gurgle', { g: .16, seed: 9 }, { peak: [.03, .8], len: [.25, .8], cen: [100, 900] }],
  dripBed: ['drip', { f: 900, g: .035 }, { peak: [.003, .12], len: [.05, .4], cen: [600, 2600] }],
  // 겹쳐 울리는 순간
  mixSea: ['_mix', [['pour', .06, { g: .36, dur: 1.7, seed: 24 }], ['run', .1, { notes: [2, 4, 5, 7, 9], gap: .08, g: .14 }]], { peak: [.12, .98], len: [1.1, 2.8], cen: [200, 2600] }],
  mixGate: ['_mix', [['winch', 0, { g: .4 }], ['gong', .42, { g: .4 }], ['pour', .46, { g: .4, dur: 1.6, seed: 5 }], ['run', .5, { notes: [2, 5, 7, 9], gap: .09, g: .14 }]], { peak: [.2, .99], len: [1.4, 3.3], cen: [100, 2600] }],
  // 가린 패를 안 붙는 묶음에 댔을 때(벌은 없고 자리를 알려 준다) · 차례 전체 복원 · 연습을 마쳤을 때
  mixMiss: ['_mix', [['crumble', 0, { g: .4 }], ['hollow', 0, { f: 180, g: .2 }]], { peak: [.14, .98], len: [.25, .9], cen: [60, 1200] }],
  mixReset: ['_mix', [['jagi', 0, { g: .16, f: 1200 }], ['jagi', .06, { g: .12, f: 1000 }]], { peak: [.02, .6], len: [.06, .4], cen: [800, 6000] }],
  mixPrac: ['_mix', [['pour', 0, { g: .36, dur: 1.6, seed: 5 }], ['run', .15, { notes: [2, 4, 5, 7, 9], gap: .09 }]], { peak: [.12, .99], len: [1.1, 2.8], cen: [200, 2600] }],
  mixTake: ['_mix', [['slide', 0, { g: .12 }], ['jagi', .12, { g: .22, f: 1300 }]], { peak: [.05, .8], len: [.1, .6], cen: [600, 6000] }],
  mixDeal: ['_mix', [0, .07, .14, .21].map((at, i) => ['jagi', at, { g: i ? .16 : .24, f: i ? 1340 + i * 160 : 1650 }]), { peak: [.05, .8], len: [.2, .6], cen: [1400, 6000] }],
  mixWin: ['_mix', [['pour', 0, { g: .42, dur: 2.2, seed: 5 }], ['gong', .05, { g: .4 }], ['run', .2, { notes: [2, 4, 5, 7, 9, 10, 12], gap: .1 }]], { peak: [.25, .99], len: [1.6, 3.3], cen: [100, 2600] }],
  mixLose: ['_mix', [['crumble', 0, { g: .4 }], ['drum', 0, { f: 52, g: .6, dur: .9 }]], { peak: [.25, .99], len: [.4, 2.4], cen: [40, 900] }],
};
NAME.forEach((nm, e) => { CASES['set' + e] = ['_mix', [['jagi', 0, { g: .3, f: 1500 + 180 }], ['pluck', 0, { f: F0(TONE[e] + 5), g: .165, dur: .5 }]], { peak: [.08, .9], len: [.15, 1.4], cen: [500, 5000] }]; });
const OWN = ['lift', 'set', 'spread', 'flow', 'sea', 'dam', 'bu', 'xi', 'gate', 'take', 'nope'];
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(k => !want.length || want.includes(k));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e))); await page.goto('file://' + PAGE + '?fast=1');
  await page.evaluate(() => { document.getElementById('app').hidden = true; const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES), meta = await page.evaluate(() => ({ recs: JU.recs(), wav: Object.keys(JU_REC.wav), feel: JU.FEEL, shu: SHU.map(q => q.score), phase: PHASE.map(q => q.score), notes: [7, 8, 9, 10, 11].map(i => JU.note(i)) }));
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true }); await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') }); await b.close();
  let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n'));
  const more = errs.slice(), own = {}; OWN.forEach(k => { if (meta.feel[k]) own[k] = meta.feel[k]; else more.push('떨림 ' + k + ' 이 없음'); });
  if (meta.recs.length !== meta.wav.length) more.push(`녹음 ${meta.wav.length}개 가운데 ${meta.recs.length}개만 풀림`);
  // 오음: 궁 상 각 치 우가 낮은 데서 높은 데로, 온음 · 온음 · 단삼도 · 온음(도 레 미 솔 라)으로 벌어진다
  const st = meta.notes.map(f => Math.round(12 * Math.log2(f / meta.notes[0]))); if (st.join() !== '0,2,4,7,9') more.push('오음 사이가 어긋남 ' + st.join());
  const src = fs.readFileSync(path.resolve(__dirname, '../src/app.js'), 'utf8'), tone = (src.match(/TONE = \[([\d, ]+)\]/) || [])[1]; if (tone !== '4, 5, 2, 3, 6') more.push('패의 소리가 바뀜: ' + tone);
  more.push(...feels(own, 1700));
  // 손으로 갈리는가: 물은 길고 부드럽게, 둑은 묵직하게 허물어진다. 집는 것보다 놓는 것이 또렷하다
  const F = Object.fromEntries(OWN.filter(k => own[k]).map(k => [k, felt(own[k])])), all = Object.values(F), must = (c, m) => { if (!c) more.push('떨림 ' + m); }, top = (k, f) => all.every(x => f(x) <= f(F[k]));
  must(F.flow.len > 600 && F.flow.low < .5, '물이 드는 떨림은 길고 부드러워야 한다'); must(F.dam.h > .8 && F.dam.low > .6 && F.dam.mid < .35 && !F.dam.snap, '둑이 허물어지는 떨림은 묵직하게 시작해 잦아든다. 「딱」은 없다'); must(!F.nope.snap && F.nope.low > .8, '갈 수 없는 자리는 둔하게');
  must(F.set.sum > F.lift.sum * 2, '놓는 떨림이 집는 떨림보다 또렷해야 한다'); must(F.sea.len > F.flow.len && F.sea.sum > F.flow.sum * 2, '바다까지 이어지면 물이 들 때보다 더 길고 크게'); must(F.bu.mid > .6 && F.xi.mid < .4, '보는 차오르고 사는 빠진다'); must(F.spread.beats === 4, '늘어놓기는 넷');
  // 수문: 차오르고, 빠지고, 열린다
  { const m = GR.motor(meta.feel.gate, 7), at = (a, z) => { let s = 0, n = 0; for (let i = Math.floor(a / 16); i < z / 16; i++) { s += m.w[i] + m.h[i]; n++; } return s / n; }; must(at(110, 160) > at(0, 60) * 2 && at(200, 250) > at(310, 350) * 1.5 && at(400, 560) > at(110, 160), '수문은 보처럼 차오르고 사처럼 빠진 다음 열린다'); }
  // 井 滎 輸 經 合: 물이 솟아 졸졸 흐르고 쏟아져 들고 지나가서 바다로 든다. 뒤로 갈수록 크다. 못 다섯은 서로 다르고, 土 는 둑이 허물어지는 것과 안 헷갈린다
  const W = meta.shu.map(q => felt(q)), Q = meta.phase.map(q => felt(q)); more.push(...feels(Object.fromEntries([...meta.shu.map((q, i) => ['물 ' + '井滎輸經合'[i], q]), ...meta.phase.map((q, i) => ['못 ' + '木火土金水'[i], q])]), 1200)); must(W.length === 5 && Q.length === 5 && W.every((f, i) => !i || (f.sum > W[i - 1].sum && f.L + f.R > W[i - 1].L + W[i - 1].R)), '다섯 물은 뒤로 갈수록 크다 ' + W.map(f => Math.round(f.sum))); must(W[2].mid > .55 && W[3].cross && W[4].low > .65, '輸 는 점점 몰리고 經 은 왼손에서 오른손으로 지나가고 合 은 깊다');
  must(Q[0].snap && Q[0].mid > .55 && Q[1].low < .1 && Q[2].low > .7 && !Q[2].snap && Q[3].snap && Q[3].beats > 2 && Q[4].mid > .5, '木 은 휘었다 트고 火 는 가볍게 튀고 土 는 뭉툭하고 金 은 울고 水 는 흘러내린다');
  // 보 · 사의 떨림과 오음은 사암진법 · 구리 사람과 같다: 손이 배운 것이 이어진다
  for (const id of ['jinbeop', 'guri', 'mulgil']) { const o = fs.readFileSync(path.resolve(__dirname, `../../${id}/src/app.js`), 'utf8'); must(fs.readFileSync(path.resolve(__dirname, `../../${id}/src/feel.js`), 'utf8').includes('bu: BU, xi: XI'), `보 · 사가 ${id} 와 다름`); if (!o.includes('TONE = [4, 5, 2, 3, 6]')) more.push(id + ' 의 오음이 바뀜'); }
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${OWN.length}가지`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
