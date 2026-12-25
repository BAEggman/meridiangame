// 살아 있는 활자의 소리와 떨림을 잰다: 나무 활자가 밀리는 소리 · 피가 심장에 드는 소리 · 종이를 문질러 찍는 소리 · 문장의 가락.   node test/sound.cjs [이름 …]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), vm = require('vm');
const { measure, judge, feels } = require('../../kit/test/measure.cjs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const src = fs.readFileSync(path.resolve(__dirname, '../src/app.js'), 'utf8'), box = vm.createContext({}); for (const f of ['core', 'text']) vm.runInContext(fs.readFileSync(path.resolve(__dirname, `../src/${f}.js`), 'utf8'), box);
const TONE = vm.runInNewContext('(' + src.slice(src.indexOf('const TONE = ') + 13, src.indexOf(';\nObject.assign(JU.SFX')) + ')');
const F0 = (i, dark) => { const S = dark ? [0, 3, 5, 7, 10] : [0, 2, 5, 7, 9]; return 196 * Math.pow(2, S[((i % 5) + 5) % 5] / 12 + Math.floor(i / 5)); };
// 문장의 가락(app.js 의 sing 과 같은 때 · 같은 크기)
const sing = (s, dark) => Array.from(s).flatMap((c, i) => { const at = i * (dark ? .12 : .085); return [['pluck', at, { f: F0(TONE[c], dark), g: dark ? .2 : .22, dur: .6 }], ['type', at, { f: 480 + TONE[c] * 32, g: .16 }]]; });
const CASES = {
  // 이 놀이에만 있는 악기(놀이에서 부르는 크기 그대로)
  typeLow: ['type', { f: 480 + 32, g: .34 }, { peak: [.08, .9], len: [.04, .3], cen: [300, 2600], onset: 70 }], typeHigh: ['type', { f: 480 + 320, g: .34 }, { peak: [.08, .9], len: [.04, .3], cen: [400, 3200], onset: 70 }],
  fluff: ['fluff', { g: .08 }, { peak: [.002, .1], len: [.03, .2], cen: [60, 900] }],
  gulp1: ['gulp', { i: 0, g: .5 }, { peak: [.15, .95], len: [.25, 1.2], cen: [60, 700], small: .02 }], gulp3: ['gulp', { i: 2, g: .5 }, { peak: [.15, .95], len: [.25, 1.2], cen: [60, 800], small: .02 }],
  rubbing: ['rubbing', { g: .34 }, { peak: [.08, .95], len: [.55, 1.1], cen: [80, 2600] }],
  drip: ['drip', { f: 610, g: .14 }, { peak: [.01, .5], len: [.05, .5], cen: [300, 2200] }], leak: ['_mix', [['drip', .06, { f: 330, g: .26 }], ['drip', .2, { f: 240, g: .16 }]], { peak: [.03, .8], len: [.2, .8], cen: [150, 1500] }],
  // 겹쳐 울리는 순간
  pulse: ['_mix', [['beat', 0, { depth: .55, g: .3 }], ['beat', .1, { depth: .85, g: .16 }]], { peak: [.05, .9], len: [.12, .9], cen: [30, 700] }],
  lit4: ['_mix', sing('氣能行血').concat([['gong', .34, { f: 196, g: .2, dur: 1.8 }]]), { peak: [.1, .98], len: [.9, 3.2], cen: [150, 1800] }],
  lit5: ['_mix', sing('氣爲血之帥').concat([['gong', .425, { f: 196, g: .2, dur: 1.8 }]]), { peak: [.1, .98], len: [.9, 3.2], cen: [150, 1800] }],
  dark5: ['_mix', sing('氣滯則血瘀', true).concat([['gong', .6, { f: 98, g: .2, dur: 1.4 }]]), { peak: [.08, .98], len: [.9, 3.2], cen: [80, 1600] }],
  win: ['_mix', [['gong', .12, { f: 147, g: .4, dur: 2.6 }], ['run', .2, { notes: [5, 7, 9, 10, 12], inst: 'chime', gap: .1, g: .16 }]], { peak: [.2, .99], len: [1.6, 3.3], cen: [100, 2600] }],
  // 문장이 켜지며 판이 풀리는 순간: 가락 · 징 · 심장 · 마침이 한꺼번에 와도 찢어지지 않는다
  most: ['_mix', sing('氣能行血').concat([['gong', .34, { f: 196, g: .2, dur: 1.8 }], ['gulp', 0, { i: 2, g: .5 }], ['type', 0, { f: 700, g: .34 }], ['gong', .12, { f: 147, g: .4, dur: 2.6 }], ['run', .2, { notes: [5, 7, 9, 10, 12], inst: 'chime', gap: .1, g: .16 }]]), { peak: [.2, .99], len: [1.6, 3.3], cen: [100, 2600] }],
};
const OWN = ['step', 'push', 'heavy', 'pulse', 'ripple', 'gulp', 'leak', 'boil', 'back', 'bump', 'hop', 'dim', 'odd', 'dark', 'fall', 'print'];
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(k => !want.length || want.includes(k));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e))); await page.goto('file://' + PAGE + '?fast=1');
  await page.evaluate(() => { document.getElementById('app').hidden = true; const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES), meta = await page.evaluate(() => { const at = []; const f = JU.feel; JU.feel = (nm, o) => at.push([nm, Math.round((o && o.at || 0) * 1000), +(o && o.k || 1).toFixed(2)]); litFeel(4); JU.feel = f; return { recs: JU.recs(), wav: Object.keys(JU_REC.wav), feel: JU.FEEL, notes: [0, 1, 4, 5, 10].map(i => JU.note(i)), dark: [2, 4].map(i => JU.note(i, true)), lit: at }; });
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true }); await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') }); await b.close();
  let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n'));
  const more = errs.slice(), own = {}; OWN.forEach(k => { if (meta.feel[k]) own[k] = meta.feel[k]; else more.push('떨림 ' + k + ' 이 없음'); });
  if (meta.recs.length !== meta.wav.length) more.push(`녹음 ${meta.wav.length}개 가운데 ${meta.recs.length}개만 풀림`);
  [0, 1, 4, 5, 10].forEach((i, k) => { if (Math.abs(meta.notes[k] / F0(i) - 1) > .01) more.push(`음 ${i}: ${meta.notes[k].toFixed(1)} (이 검사가 아는 음 ${F0(i).toFixed(1)})`); }); [2, 4].forEach((i, k) => { if (Math.abs(meta.dark[k] / F0(i, true) - 1) > .01) more.push(`어두운 음 ${i}: ${meta.dark[k].toFixed(1)} / ${F0(i, true).toFixed(1)}`); });
  // 문장마다 가락이 다르다: 귀로도 어느 문장인지 갈린다
  const tune = {}; Object.keys(box.HW.SENT).forEach(s => { const k = Array.from(s).map(c => TONE[c]).join(); if (k.includes('undefined')) more.push(s + ' 에 음이 없는 글자'); (tune[k] = tune[k] || []).push(s); }); Object.values(tune).filter(a => a.length > 1).forEach(a => more.push('가락이 같은 문장: ' + a.join(' · ')));
  more.push(...feels(own, 760));
  // 손으로 갈리는가: 걸음은 거의 안 느껴지고, 피는 무거운 쪽 모터로 쿵 콩, 물은 가벼운 쪽으로 일렁인다
  const F = meta.feel, pow = s => s[2] + s[3], total = a => a.reduce((s, x) => s + x[1] * pow(x), 0), low = a => Math.max(...a.map(s => s[3])), high = a => Math.max(...a.map(s => s[2])), end = a => Math.max(...a.map(s => s[0] + s[1])), fall = (a, i) => a.every((s, j) => !j || s[i] < a[j - 1][i]), must = (c, m) => { if (!c) more.push(m); };
  must(total(F.step) * 6 < total(F.push), '걸음은 거의 안 느껴져야 한다'); must(total(F.heavy) > total(F.push) * 2 && low(F.heavy) > low(F.push) * 2, '어혈 덩이는 활자보다 훨씬 무겁다');
  must(F.pulse.length === 2 && fall(F.pulse, 3) && low(F.pulse) > high(F.pulse) * 4 && F.pulse[1][0] >= 80 && F.pulse[1][0] <= 130, '맥은 쿵 콩: 무거운 모터로 두 번, 뒤가 약하게'); must(low(F.ripple) < high(F.ripple) && low(F.ripple) < .1, '물은 가벼운 모터로 일렁인다'); must(total(F.gulp) > total(F.pulse) * 2, '심장이 받는 것이 흐르는 것보다 크다');
  must(F.leak.length === 3 && fall(F.leak, 3), '새는 것은 뚝 뚝 뚝 잦아든다'); must(fall(F.dark, 3) && fall(F.fall, 3) && total(F.dark) > total(F.odd) * 2 && end(F.fall) > 600, '병은 길고 낮게, 빠지는 것은 더 길게 잦아든다'); must(F.boil.every((s, i, a) => !i || pow(s) > pow(a[i - 1])), '솥은 끓어오른다'); must(F.print.length === 3 && F.print[0][3] > .8 && F.print[1][1] > 200 && pow(F.print[1]) < pow(F.print[0]) && pow(F.print[2]) > pow(F.print[1]), '찍기: 누르고 문지르고 떼어 낸다');
  must(meta.lit.length === 5 && meta.lit.slice(0, 4).every((x, i) => x[0] === 'tap' && x[1] === i * 85) && meta.lit[4][0] === 'gulp' && meta.lit[4][1] === 340 && meta.lit[3][2] > meta.lit[0][2], '문장이 켜지면 글자마다 하나씩, 가락과 같은 때에 짚고 끝에 크게 ' + JSON.stringify(meta.lit));
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${OWN.length}가지`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
