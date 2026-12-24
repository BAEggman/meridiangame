// 열두 물길의 소리와 떨림을 잰다: 사기 패가 맞닿는 소리 · 둑이 허물어지는 소리 · 수문이 올라가는 소리 · 물 · 오음.   node test/sound.cjs [이름 …]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { measure, judge, feels } = require('../../kit/test/measure.cjs');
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
  mixSlip: ['_mix', [['crumble', 0, { g: .5 }], ['hollow', 0, { f: 180, g: .2 }]], { peak: [.18, .98], len: [.25, .9], cen: [60, 1200] }],
  mixTake: ['_mix', [['slide', 0, { g: .12 }], ['jagi', .12, { g: .22, f: 1300 }]], { peak: [.05, .8], len: [.1, .6], cen: [600, 6000] }],
  mixDeal: ['_mix', [0, .07, .14, .21].map((at, i) => ['jagi', at, { g: i ? .16 : .24, f: i ? 1340 + i * 160 : 1650 }]), { peak: [.05, .8], len: [.2, .6], cen: [1400, 6000] }],
  mixWin: ['_mix', [['pour', 0, { g: .42, dur: 2.2, seed: 5 }], ['gong', .05, { g: .4 }], ['run', .2, { notes: [2, 4, 5, 7, 9, 10, 12], gap: .1 }]], { peak: [.25, .99], len: [1.6, 3.3], cen: [100, 2600] }],
  mixLose: ['_mix', [['crumble', 0, { g: .4 }], ['drum', 0, { f: 52, g: .6, dur: .9 }]], { peak: [.25, .99], len: [.4, 2.4], cen: [40, 900] }],
};
NAME.forEach((nm, e) => { CASES['set' + e] = ['_mix', [['jagi', 0, { g: .3, f: 1500 + 180 }], ['pluck', 0, { f: F0(TONE[e] + 5), g: .165, dur: .5 }]], { peak: [.08, .9], len: [.15, 1.4], cen: [500, 5000] }]; });
const OWN = ['lift', 'set', 'spread', 'flow', 'sea', 'dam', 'bu', 'xi', 'gate', 'take'];
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(k => !want.length || want.includes(k));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e))); await page.goto('file://' + PAGE + '?fast=1');
  await page.evaluate(() => { document.getElementById('app').hidden = true; const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES), meta = await page.evaluate(() => ({ recs: JU.recs(), wav: Object.keys(JU_REC.wav), feel: JU.FEEL, notes: [7, 8, 9, 10, 11].map(i => JU.note(i)) }));
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true }); await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') }); await b.close();
  let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n'));
  const more = errs.slice(), own = {}; OWN.forEach(k => { if (meta.feel[k]) own[k] = meta.feel[k]; else more.push('떨림 ' + k + ' 이 없음'); });
  if (meta.recs.length !== meta.wav.length) more.push(`녹음 ${meta.wav.length}개 가운데 ${meta.recs.length}개만 풀림`);
  // 오음: 궁 상 각 치 우가 낮은 데서 높은 데로, 온음 · 온음 · 단삼도 · 온음(도 레 미 솔 라)으로 벌어진다
  const st = meta.notes.map(f => Math.round(12 * Math.log2(f / meta.notes[0]))); if (st.join() !== '0,2,4,7,9') more.push('오음 사이가 어긋남 ' + st.join());
  const src = fs.readFileSync(path.resolve(__dirname, '../src/app.js'), 'utf8'), tone = (src.match(/TONE = \[([\d, ]+)\]/) || [])[1]; if (tone !== '4, 5, 2, 3, 6') more.push('패의 소리가 바뀜: ' + tone);
  more.push(...feels(own, 1700));
  // 손으로 갈리는가: 물은 길고 부드럽게, 둑은 묵직하게 허물어진다. 집는 것보다 놓는 것이 또렷하다
  const F = meta.feel, pow = s => s[2] + s[3], total = a => a.reduce((s, x) => s + x[1] * pow(x), 0), low = a => Math.max(...a.map(s => s[3])), end = a => Math.max(...a.map(s => s[0] + s[1]));
  if (!(low(F.flow) < .1 && end(F.flow) > 600)) more.push('물이 드는 떨림은 길고 부드러워야 한다'); if (!(low(F.dam) > .8 && end(F.dam) < 320 && F.dam.every((s, i, a) => !i || s[3] < a[i - 1][3]))) more.push('둑이 허물어지는 떨림은 묵직하게 시작해 잦아든다'); if (!(total(F.set) > total(F.lift) * 2)) more.push('놓는 떨림이 집는 떨림보다 또렷해야 한다');
  if (!(end(F.sea) > end(F.flow) && low(F.sea) > low(F.flow) * 3)) more.push('바다까지 이어지면 물이 들 때보다 더 길고 크게'); if (!(pow(F.bu[0]) < pow(F.bu[1]) && pow(F.bu[1]) < pow(F.bu[2]) && pow(F.xi[0]) > pow(F.xi[1]) && pow(F.xi[1]) > pow(F.xi[2]))) more.push('보는 차오르고 사는 빠진다');
  // 수문의 떨림 = 보의 결 다음에 사의 결, 그다음에 물
  const g = F.gate, sh = (a, d) => a.map(s => [s[0] + d, s[1], s[2], s[3]]); if (JSON.stringify(g.slice(0, 3)) !== JSON.stringify(F.bu) || JSON.stringify(g.slice(3, 6)) !== JSON.stringify(sh(F.xi, g[3][0]))) more.push('수문의 떨림은 보의 결과 사의 결로 되어 있다');
  // 보 · 사의 떨림과 오음은 사암진법 · 구리 사람과 같다: 손이 배운 것이 이어진다
  const pick = (t, k) => (t.match(new RegExp(`\\n  ${k}: (\\[\\[.*?\\]\\]),`)) || [])[1]; for (const id of ['jinbeop', 'guri']) { const o = fs.readFileSync(path.resolve(__dirname, `../../${id}/src/app.js`), 'utf8'); for (const k of ['bu', 'xi']) if (!pick(o, k) || pick(o, k) !== pick(src, k)) more.push(`${k} 떨림이 ${id} 와 다름`); if (!o.includes('TONE = [4, 5, 2, 3, 6]')) more.push(id + ' 의 오음이 바뀜'); }
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${OWN.length}가지`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
