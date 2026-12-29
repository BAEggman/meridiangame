// 환약 단지에만 있는 소리와 떨림을 잰다(찢어지지 않는지 · 길이 · 밝기).   node test/sound.cjs [이름 …]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const { measure, judge, feels, felt } = require('../../kit/test/measure.cjs'), PAGE = path.resolve(__dirname, '../index.html');
const CASES = {
  grip: ['grip', {}, { peak: [.03, .5], len: [.03, .3], cen: [300, 9000] }],
  dropit: ['dropit', {}, { peak: [.05, .6], len: [.03, .3], cen: [200, 4000] }],
  landSoft: ['land', { k: .2, r: .15 }, { peak: [.05, .6], len: [.03, .4], cen: [80, 3000] }],
  landHard: ['land', { k: 1, r: 0 }, { peak: [.15, .9], len: [.04, .5], cen: [80, 3000] }],
  join2: ['join', { n: 2, combo: 1 }, { peak: [.12, .8], len: [.15, 1.2], cen: [150, 2600] }],
  join3: ['join', { n: 3, combo: 2 }, { peak: [.12, .8], len: [.15, 1.2], cen: [150, 2800] }],
  join4: ['join', { n: 4, combo: 6 }, { peak: [.12, .9], len: [.15, 1.2], cen: [150, 4200] }],
  swell: ['swell', {}, { peak: [.04, .5], len: [.2, .7], cen: [150, 2200] }],
  burst: ['burst', { combo: 1 }, { peak: [.35, .99], len: [.4, 2.2], cen: [60, 2400] }],
  burst5: ['burst', { combo: 5 }, { peak: [.35, .99], len: [.4, 2.2], cen: [60, 2600] }],
  honey: ['honey', {}, { peak: [.06, .7], len: [.2, 1], cen: [300, 2600] }],
  order: ['order', {}, { peak: [.1, .8], len: [.3, 1.4], cen: [500, 6000] }],
  ask: ['ask', {}, { peak: [.02, .4], len: [.05, .6], cen: [900, 7000] }],
  rattle: ['rattle', {}, { peak: [.15, .95], len: [.4, 1.2], cen: [80, 2400] }],
  slip: ['slip', {}, { peak: [.04, .5], len: [.15, .6], cen: [120, 1200] }],
  scoop: ['scoop', {}, { peak: [.1, .8], len: [.2, .8], cen: [150, 3000] }],
  full: ['full', {}, { peak: [.2, .99], len: [.8, 2.8], cen: [120, 2600] }],
  spill: ['spill', {}, { peak: [.25, .99], len: [.3, 1.2], cen: [50, 1600] }],
  drawer: ['drawer', {}, { peak: [.05, .6], len: [.08, .5], cen: [150, 3000] }],
  // 겹쳐 울리는 순간: 넷이 모여 터지며 손님의 약까지 · 잇달아 붙어 터짐 · 다 채움 · 흔들어 여럿이 부딪침
  mixServe: ['_mix', [['join', 0, { n: 4, combo: 3 }], ['swell', .06, {}], ['burst', .44, { combo: 3 }], ['order', .56, {}]], { peak: [.35, .99], len: [1, 2.8], cen: [60, 3000] }],
  mixChain: ['_mix', [['land', 0, { k: 1 }], ['join', .05, { n: 3, combo: 4 }], ['join', .3, { n: 4, combo: 5 }], ['swell', .36, {}], ['burst', .74, { combo: 5 }]], { peak: [.35, .99], len: [1, 2.8], cen: [60, 3000] }],
  mixFull: ['_mix', [['burst', 0, { combo: 2 }], ['full', .7, {}]], { peak: [.35, .99], len: [1.2, 3.6], cen: [60, 2600] }],
  mixShake: ['_mix', [['rattle', 0, {}], ['land', .2, { k: .8 }], ['land', .26, { k: .7 }], ['land', .3, { k: .9 }], ['join', .5, { n: 2, combo: 1 }]], { peak: [.2, .99], len: [.5, 1.8], cen: [60, 2400] }]
};
const OWN = ['grip', 'dropit', 'land', 'join2', 'join3', 'join4', 'burst', 'honey', 'order', 'rattle', 'slip', 'scoop', 'spill', 'full'];
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(n => !want.length || want.includes(n)), b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = []; page.on('pageerror', e => errs.push(String(e.stack || e)));
  await page.goto('file://' + PAGE + '?fast=1'); await page.evaluate(() => { document.getElementById('app').hidden = true; const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES), meta = await page.evaluate(() => ({ recs: JU.recs(), wav: Object.keys(JU_REC.wav), feel: JU.FEEL })); await b.close();
  let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n')); const more = errs.slice(), own = {}; OWN.forEach(k => { if (meta.feel[k]) own[k] = meta.feel[k]; else more.push('떨림 ' + k + ' 이 없음'); });
  const src = fs.readFileSync(path.resolve(__dirname, '../src/sfx.js'), 'utf8'), called = [...new Set([...src.matchAll(/\bR\(A, [^\[]*\[([^\]]+)\]/g)].flatMap(m => m[1].match(/'(\w+)'/g) || []).map(x => x.slice(1, -1)))], gone = called.filter(k => !meta.wav.includes(k)); if (!called.length || gone.length) more.push('없는 녹음을 부름: ' + gone.join(' '));
  more.push(...feels(own)); const F = Object.fromEntries(OWN.filter(k => own[k]).map(k => [k, felt(own[k])])), must = (c, m) => { if (!c) more.push('떨림 ' + m); };
  must(F.join2.h < F.join3.h && F.join3.h < F.join4.h && F.join4.h < F.burst.h + 1e-9, `모인 조각이 많을수록 세다 ${F.join2.h} ${F.join3.h} ${F.join4.h} ${F.burst.h}`); must(Object.values(F).every(x => x.len >= F.dropit.len - 1), '가장 짧은 것은 손에서 놓을 때'); must(F.burst.snap && F.join4.snap, '터질 때 「딱」이 있다');
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; } console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 떨림 ${OWN.length}가지`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
