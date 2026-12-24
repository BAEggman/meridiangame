// 구리 사람의 소리와 떨림을 잰다: 물방울 · 쏟아지는 물 · 꾸르륵 · 마른 관 · 침 끝 · 침이 꽂힌 혈의 오음 · 맞혔을 때와 틀렸을 때.   node test/sound.cjs [이름 …]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { measure, judge, feels } = require('../../kit/test/measure.cjs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const F0 = i => 196 * Math.pow(2, [0, 2, 5, 7, 9][((i % 5) + 5) % 5] / 12 + Math.floor(i / 5)), TONE = [4, 5, 2, 3, 6], NAME = ['목 · 각', '화 · 치', '토 · 궁', '금 · 상', '수 · 우'];
// 이름: [악기, 옵션(놀이에서 부르는 크기 그대로), 기대, 참이면 녹음 없이 합성으로]
const CASES = {
  // 이 놀이에만 있는 악기
  drip: ['drip', { f: 900, g: .3 }, { peak: [.05, .8], len: [.08, .4], cen: [700, 2600] }],
  dripBed: ['drip', { f: 820, g: .055 }, { peak: [.006, .12], len: [.05, .4], cen: [600, 2600] }],
  pour: ['pour', { g: .34, dur: 1, seed: 40 }, { peak: [.08, .9], len: [.6, 1.6], cen: [300, 2600] }],
  gurgle: ['gurgle', { g: .2, seed: 9 }, { peak: [.04, .8], len: [.25, .8], cen: [100, 900] }],
  hollow: ['hollow', { g: .5 }, { peak: [.12, .95], len: [.12, .6], cen: [180, 1200] }],
  ting: ['ting', { g: .2 }, { peak: [.04, .7], len: [.15, .8], cen: [1500, 7000] }],
  // 겹쳐 울리는 순간
  mixStab: ['_mix', [['pluck', 0, { f: F0(9), g: .28, dur: .7 }], ['ting', 0, { f: F0(9) * 4, g: .07 }]], { peak: [.08, .95], len: [.2, 1.6], cen: [200, 4000] }],
  mixBent: ['_mix', [['hollow', 0, { f: 330, g: .3 }], ['snap', 0, { g: .12 }]], { peak: [.08, .95], len: [.08, .8], cen: [200, 5000] }],
  mixSettle: ['_mix', [['stamp', 0, { g: .4 }], ['run', .04, { notes: [2, 5, 7], inst: 'chime', gap: .06, g: .1 }]], { peak: [.15, .98], len: [.3, 2.4], cen: [60, 2600] }],
  mixValve: ['_mix', [['slide', 0, { g: .16 }], ['clack', .08, { g: .2, f: 900 }], ['clack', .16, { g: .16, f: 1000 }]], { peak: [.04, .8], len: [.15, .8], cen: [400, 6000] }],
  mixWet: ['_mix', [['pour', 0, { g: .34, dur: 1, seed: 40 }], ['chime', .06, { f: F0(7), g: .1 }]], { peak: [.08, .95], len: [.6, 2.6], cen: [300, 2600] }],
  mixJudge: ['_mix', [['drum', 0, { f: 70, g: .5, dur: .3 }]].concat([.22, .42, .6, .76, .9, 1.02].map((at, i) => ['drum', at, { f: 74 + i * 3, g: .2 + i * .05, dur: .16 }])), { peak: [.2, .98], len: [1, 2.4], cen: [40, 900] }],
  mixWin: ['_mix', [['pour', 0, { g: .42, dur: 2.2, seed: 5 }], ['gong', .05, { g: .4 }], ['chime', .1, { f: F0(9), g: .16 }], ['chime', .26, { f: F0(9), g: .16 }], ['chime', .42, { f: F0(11), g: .16 }], ['chime', .58, { f: F0(11), g: .16 }], ['run', .9, { notes: [2, 5, 7, 9, 10, 12], gap: .09 }]], { peak: [.25, .99], len: [1.6, 3.6], cen: [100, 2600] }],
  mixNope: ['_mix', [['hollow', 0, { f: 150, g: .7 }], ['thud', 0, { g: .6 }]], { peak: [.25, .99], len: [.15, .9], cen: [50, 900] }],
  mixLose: ['_mix', [['hollow', 0, { f: 96, g: .7 }], ['drum', 0, { f: 52, g: .7, dur: .9 }]], { peak: [.25, .99], len: [.4, 2.4], cen: [40, 900] }],
};
NAME.forEach((n, e) => { CASES['tone' + e] = ['pluck', { f: F0(TONE[e]), g: .28, dur: .7 }, { peak: [.08, .8], len: [.2, 1.6], cen: [150, 3500] }]; });
const OWN = ['bu', 'xi', 'bent', 'valve', 'flow', 'dry', 'scratch', 'jets', 'nope'];
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(n => !want.length || want.includes(n));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e)));
  await page.goto('file://' + PAGE + '?fast=1');
  await page.evaluate(() => { document.getElementById('app').hidden = true; const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES), meta = await page.evaluate(() => ({ recs: JU.recs(), wav: Object.keys(JU_REC.wav), feel: JU.FEEL, notes: [2, 3, 4, 5, 6].map(i => JU.note(i)) }));
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true }); await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') }); await b.close();
  let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n'));
  const more = errs.slice(), own = {}; OWN.forEach(k => { if (meta.feel[k]) own[k] = meta.feel[k]; else more.push('떨림 ' + k + ' 이 없음'); });
  if (meta.recs.length !== meta.wav.length) more.push(`녹음 ${meta.wav.length}개 가운데 ${meta.recs.length}개만 풀림`);
  // 오음: 궁 상 각 치 우가 낮은 데서 높은 데로, 온음 · 온음 · 단삼도 · 온음(도 레 미 솔 라)으로 벌어진다
  const st = meta.notes.map(f => Math.round(12 * Math.log2(f / meta.notes[0]))); if (st.join() !== '0,2,4,7,9') more.push('오음 사이가 어긋남 ' + st.join());
  const src = fs.readFileSync(path.resolve(__dirname, '../src/app.js'), 'utf8'), tone = (src.match(/TONE = \[([\d, ]+)\]/) || [])[1]; if (tone !== '4, 5, 2, 3, 6') more.push('칸의 소리가 바뀜: ' + tone);
  more.push(...feels(own, 1700));
  // 손으로 갈리는가: 보는 차오르고 사는 빠진다 · 허깨비는 가볍고 실뭉치는 묵직하다
  const F = meta.feel, pow = s => s[2] + s[3], total = a => a.reduce((s, x) => s + x[1] * pow(x), 0), low = a => Math.max(...a.map(s => s[3])), end = a => Math.max(...a.map(s => s[0] + s[1]));
  if (!(pow(F.bu[0]) < pow(F.bu[1]) && pow(F.bu[1]) < pow(F.bu[2]))) more.push('떨림 bu 는 약 → 강이어야 한다'); if (!(pow(F.xi[0]) > pow(F.xi[1]) && pow(F.xi[1]) > pow(F.xi[2]))) more.push('떨림 xi 는 강 → 약이어야 한다');
  if (Math.abs(total(F.bu) - total(F.xi)) > 6 || Math.abs(end(F.bu) - end(F.xi)) > 6) more.push('보와 사의 떨림은 차례만 달라야 한다(세기와 길이는 같다)');
  if (F.bent.some(s => s[2] > 0)) more.push('헛침에는 가벼운 결이 섞이지 않는다');
  // 물과 마른 대롱: 물은 길고 부드럽게, 마른 대롱은 짧고 딱딱하게. 소리로도 갈린다
  if (!(low(F.flow) < .1 && end(F.flow) > 600) || !(low(F.dry) > .7 && end(F.dry) < 160)) more.push('물은 길고 부드럽게, 마른 대롱은 짧고 묵직하게 떨려야 한다'); if (!want.length && !(out.pour.len > out.hollow.len * 1.8)) more.push(`물소리(${out.pour.len}초)는 마른 소리(${out.hollow.len}초)보다 훨씬 길어야 한다`);
  if (!OWN.every(k => k === 'nope' || low(F[k]) <= low(F.nope))) more.push('가장 묵직한 것은 답이 틀렸을 때'); if (!(end(F.scratch) < 60 && end(F.jets) > 1200)) more.push('가장 짧은 것은 공책에 그을 때, 가장 긴 것은 맞혔을 때');
  // 보 · 사의 떨림과 오음은 사암진법과 같다: 손이 배운 것이 이어진다
  const sj = fs.readFileSync(path.resolve(__dirname, '../../jinbeop/src/app.js'), 'utf8'), pick = (t, k) => (t.match(new RegExp(`\\n  ${k}: (\\[\\[.*?\\]\\]),`)) || [])[1]; for (const k of ['bu', 'xi']) if (!pick(sj, k) || pick(sj, k) !== pick(src, k)) more.push(`${k} 떨림이 사암진법과 달라짐`); if (!sj.includes('TONE = [4, 5, 2, 3, 6]')) more.push('사암진법의 오음이 바뀜');
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${OWN.length}가지`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
