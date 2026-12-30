// 글도깨비의 밤에만 있는 소리를 잰다(찢어지지 않는지 · 길이 · 밝기).   node test/sound_b.cjs [이름 …]
const { chromium } = require('playwright'), path = require('path');
const { measure, judge } = require('../../games/kit/test/measure.cjs'), PAGE = path.resolve(__dirname, '../index.html');
const CASES = {
  snore: ['snore', { g: .05 }, { peak: [.004, .2], len: [.8, 2.2], cen: [60, 900] }],
  cricket: ['cricket', {}, { peak: [.004, .2], len: [.08, .5], cen: [3000, 6000] }],
  slurp: ['slurp', {}, { peak: [.08, .8], len: [.5, 1.4], cen: [200, 2600] }],
  drift: ['drift', {}, { peak: [.04, .5], len: [.8, 2], cen: [250, 1500] }],
  sneak: ['sneak', {}, { peak: [.04, .6], len: [.5, 1.4], cen: [150, 2600] }],
  // 겹쳐 울리는 순간: 이름표가 붙을 때 · 범인을 밝힐 때 · 쏟을 때
  mixTag: ['_mix', [['stamp', 0, { g: .8 }], ['run', .22, { notes: [5, 7, 9, 12], gap: .09, g: .16 }]], { peak: [.2, .99], len: [.5, 2.4], cen: [60, 3000] }],
  mixSolve: ['_mix', [['stamp', 0, { g: .8 }], ['gong', .1, { g: .3 }], ['run', .3, { notes: [5, 7, 9, 12, 14], gap: .09, g: .16 }]], { peak: [.2, .99], len: [.8, 4.5], cen: [60, 3000] }],
  mixSpill: ['_mix', [['slurp', 0, {}], ['thud', .9, { g: .3 }]], { peak: [.08, .95], len: [.8, 1.8], cen: [60, 2600] }],
};
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(n => !want.length || want.includes(n)), b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = []; page.on('pageerror', e => errs.push(String(e.stack || e)));
  await page.goto('file://' + PAGE + '?fast=1'); await page.evaluate(() => { const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES); await b.close(); let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n')); errs.forEach(m => console.log('✗ ' + m)); bad += errs.length;
  console.log(bad ? `sound_b 실패 · ${bad}개` : `sound_b ok · 소리 ${names.length}개`); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
