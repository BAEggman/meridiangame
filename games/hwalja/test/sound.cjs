// 살아 있는 활자의 소리와 떨림을 잰다: 나무 활자가 밀리는 소리 · 피가 심장에 드는 소리 · 종이를 문질러 찍는 소리 · 문장의 가락.   node test/sound.cjs [이름 …]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), vm = require('vm');
const { measure, judge, feels, felt } = require('../../kit/test/measure.cjs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const src = fs.readFileSync(path.resolve(__dirname, '../src/app.js'), 'utf8'), box = vm.createContext({}); for (const f of require('./src.cjs')) vm.runInContext(fs.readFileSync(path.resolve(__dirname, `../src/${f}.js`), 'utf8'), box);
const TONE = vm.runInNewContext('(' + src.slice(src.indexOf('const TONE = ') + 13, src.indexOf(';\nconst tone = ')) + ')'), tone = c => TONE[c] === undefined ? c.codePointAt(0) % 11 : TONE[c];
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
  // 넓힌 책장의 악기: 숨결 · 들숨 · 빗장 · 얼음
  // (숨결은 나무 활자보다 훨씬 여리고 부드럽게 일어난다 · 들숨은 그보다 크고 낮다 · 빗장은 밀린 뒤에 딸깍 · 얼음은 곧바로 쨍하고 맑게 흘러내린다)
  air: ['air', { f: 760, g: .1 }, { peak: [.015, .2], len: [.08, .35], cen: [250, 1500], small: .02 }], airIn: ['air', { f: 520, g: .2, dur: .3 }, { peak: [.05, .4], len: [.12, .5], cen: [200, 1200], small: .05 }], airMake: ['air', { f: 420, g: .08, dur: .22 }, { peak: [.015, .15], len: [.08, .4], cen: [150, 900], small: .02 }],
  unlock: ['unlock', { g: .3 }, { peak: [.15, .9], len: [.08, .4], cen: [250, 1500], small: .1 }], melt: ['melt', { g: .3 }, { peak: [.06, .6], len: [.2, .7], cen: [1000, 3200], onset: 30 }],
  // 겹쳐 울리는 순간
  pulse: ['_mix', [['beat', 0, { depth: .55, g: .3 }], ['beat', .1, { depth: .85, g: .16 }]], { peak: [.05, .9], len: [.12, .9], cen: [30, 700] }],
  lit4: ['_mix', sing('氣能行血').concat([['gong', .34, { f: 196, g: .2, dur: 1.8 }]]), { peak: [.1, .98], len: [.9, 3.2], cen: [150, 1800] }],
  lit5: ['_mix', sing('氣爲血之帥').concat([['gong', .425, { f: 196, g: .2, dur: 1.8 }]]), { peak: [.1, .98], len: [.9, 3.2], cen: [150, 1800] }],
  dark5: ['_mix', sing('氣滯則血瘀', true).concat([['gong', .6, { f: 98, g: .2, dur: 1.4 }]]), { peak: [.08, .98], len: [.9, 3.2], cen: [80, 1600] }],
  win: ['_mix', [['gong', .12, { f: 147, g: .4, dur: 2.6 }], ['run', .2, { notes: [5, 7, 9, 10, 12], inst: 'chime', gap: .1, g: .16 }]], { peak: [.2, .99], len: [1.6, 3.3], cen: [100, 2600] }],
  // 문장이 켜지며 판이 풀리는 순간: 가락 · 징 · 심장 · 마침이 한꺼번에 와도 찢어지지 않는다
  most: ['_mix', sing('氣能行血').concat([['gong', .34, { f: 196, g: .2, dur: 1.8 }], ['gulp', 0, { i: 2, g: .5 }], ['type', 0, { f: 700, g: .34 }], ['gong', .12, { f: 147, g: .4, dur: 2.6 }], ['run', .2, { notes: [5, 7, 9, 10, 12], inst: 'chime', gap: .1, g: .16 }]]), { peak: [.2, .99], len: [1.6, 3.3], cen: [100, 2600] }],
};
const OWN = ['step', 'push', 'heavy', 'pulse', 'ripple', 'gulp', 'leak', 'boil', 'back', 'bump', 'hop', 'dim', 'odd', 'dark', 'fall', 'print', 'breath', 'inhale', 'lift', 'sink', 'thaw', 'unbar', 'glide', 'seat', 'run'];
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(k => !want.length || want.includes(k));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e))); await page.goto('file://' + PAGE + '?fast=1&lv=1&press=0');
  await page.evaluate(() => { document.getElementById('app').hidden = true; const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES), meta = await page.evaluate(() => { const at = []; const f = JU.feel; JU.feel = (nm, o) => at.push([nm, Math.round((o && o.at || 0) * 1000), +(o && o.k || 1).toFixed(2)]); litFeel(4); JU.feel = f; return { recs: JU.recs(), wav: Object.keys(JU_REC.wav), feel: JU.FEEL, notes: [0, 1, 4, 5, 10].map(i => JU.note(i)), dark: [2, 4].map(i => JU.note(i, true)), lit: at }; });
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true }); await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') }); await b.close();
  let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n'));
  const more = errs.slice(), own = {}; OWN.forEach(k => { if (meta.feel[k]) own[k] = meta.feel[k]; else more.push('떨림 ' + k + ' 이 없음'); });
  if (meta.recs.length !== meta.wav.length) more.push(`녹음 ${meta.wav.length}개 가운데 ${meta.recs.length}개만 풀림`);
  [0, 1, 4, 5, 10].forEach((i, k) => { if (Math.abs(meta.notes[k] / F0(i) - 1) > .01) more.push(`음 ${i}: ${meta.notes[k].toFixed(1)} (이 검사가 아는 음 ${F0(i).toFixed(1)})`); }); [2, 4].forEach((i, k) => { if (Math.abs(meta.dark[k] / F0(i, true) - 1) > .01) more.push(`어두운 음 ${i}: ${meta.dark[k].toFixed(1)} / ${F0(i, true).toFixed(1)}`); });
  // 문장마다 가락이 다르다: 귀로도 어느 문장인지 갈린다
  const tune = {}; Object.keys(box.HW.SENT).forEach(s => { const k = Array.from(s).map(tone).join(); if (!box.HW.SENT[s].p && Array.from(s).some(c => TONE[c] === undefined)) more.push(s + ' 에 음이 없는 글자'); (tune[k] = tune[k] || []).push(s); }); Object.values(tune).filter(a => a.length > 1).forEach(a => more.push('가락이 같은 문장: ' + a.join(' · ')));
  more.push(...feels(own, 900));
  // 손으로 갈리는가: 걸음은 거의 안 느껴지고, 피는 무거운 쪽 모터로 쿵 콩, 물은 가벼운 쪽으로 일렁인다
  const F = Object.fromEntries(OWN.filter(k => own[k]).map(k => [k, felt(own[k])])), all = Object.values(F), must = (c, m) => { if (!c) more.push('떨림 ' + m); }, top = (k, f) => all.every(x => f(x) <= f(F[k]));
  must(F.step.sum * 2 < F.push.sum && Math.max(F.step.w, F.step.h) < .2, '걸음은 거의 안 느껴져야 한다'); must(F.heavy.sum > F.push.sum * 2 && F.heavy.low > .8 && F.push.snap && !F.heavy.snap, '어혈 덩이는 활자보다 훨씬 무겁고 둔하다');
  must(F.pulse.beats === 2 && F.pulse.low > .6 && F.pulse.mid < .45 && F.pulse.len > 130, '맥은 쿵 콩: 묵직하게 두 번, 뒤가 약하게'); must(F.ripple.low < .5 && F.ripple.sum < F.pulse.sum, '물은 가볍게 일렁인다'); must(F.gulp.sum > F.pulse.sum * 2, '심장이 받는 것이 흐르는 것보다 크다');
  must(F.leak.beats === 3 && F.leak.mid < .3, '새는 것은 뚝 뚝 뚝 잦아든다'); must(F.dark.low > .7 && F.dark.sum > F.odd.sum * 2 && F.dark.mid < .4 && F.fall.mid < .4 && F.fall.len > 600 && !F.dark.snap && !F.fall.snap, '병은 길고 낮게, 빠지는 것은 길게 잦아든다'); must(F.boil.mid > .6, '솥은 끓어오른다'); must(F.print.beats >= 4 && F.print.h > .8 && F.print.len > 600, '찍기: 누르고 문지르고 떼어 낸다'); must(F.bump.low > .8 && !F.bump.snap, '벽은 둔하다');
  // 넓힌 책장: 숨결은 맥보다 여리고 가벼운 쪽으로, 들숨은 차올라 장부에 닿고, 뜨는 것은 가벼워지며 늦게, 가라앉는 것은 무거워지며 먼저, 얼음은 쨍 갈라져 잘게 흘러내리고, 빗장은 두 모터가 함께 딸깍
  must(F.breath.low < .3 && F.breath.sum * 2 < F.pulse.sum && F.breath.h < .1, '숨결은 맥보다 여리고 가볍다'); must(F.inhale.sum > F.breath.sum * 3 && F.inhale.beats === 2 && F.inhale.len > 250, '들숨은 차오르다 장부에 닿는다');
  must(F.lift.low < F.sink.low - .1 && F.lift.mid > F.sink.mid + .1 && F.sink.h > F.lift.h * 1.5, '뜨는 것은 가볍게 늦게, 가라앉는 것은 무겁게 먼저'); must(F.thaw.snap && F.thaw.low < .3 && F.thaw.beats >= 3 && F.thaw.len > 200, '얼음은 쨍 갈라진 뒤 잘게 흘러내린다'); must(F.unbar.snap && F.unbar.w > .5 && F.unbar.h > .5 && F.unbar.len < 250, '빗장은 짧고 단단하게 풀린다');
  must(F.glide.len > F.step.len * 2 && F.glide.sum < F.pulse.sum && F.glide.low < .5 && F.glide.beats === 2 && F.glide.snap, '미끄러짐은 걸음보다 길고 맥보다 가볍게 죽 가다가 끝에 톡 멎는다 ' + JSON.stringify([F.glide.len, F.step.len, +F.glide.sum.toFixed(1), +F.pulse.sum.toFixed(1), +F.glide.low.toFixed(2), F.glide.beats]));
  must(F.run.len > F.push.len * 1.5 && F.run.low < .4 && F.run.sum < F.pulse.sum && F.run.snap && F.run.beats >= 2 && F.run.len < 260, '흘러가는 활자는 미는 것보다 길고 가볍게 멀어지다가 끝에 톡 닿는다 ' + JSON.stringify([F.run.len, F.push.len, +F.run.low.toFixed(2), +F.run.sum.toFixed(1), +F.pulse.sum.toFixed(1), F.run.beats, F.run.snap]));
  must(F.seat.sum > F.step.sum * 2 && F.seat.sum * 2 < F.gulp.sum && F.seat.len < 220 && F.seat.beats <= 2, '제자리에 드는 것은 걸음보다 뚜렷하고 장부가 받는 것보다 훨씬 가볍고 짧다 ' + JSON.stringify([+F.seat.sum.toFixed(1), +F.step.sum.toFixed(1), +F.gulp.sum.toFixed(1), F.seat.len, F.seat.beats]));
  must(meta.lit.length === 5 && meta.lit.slice(0, 4).every((x, i) => x[0] === 'tap' && x[1] === i * 85) && meta.lit[4][0] === 'gulp' && meta.lit[4][1] === 340 && meta.lit[3][2] > meta.lit[0][2], '문장이 켜지면 글자마다 하나씩, 가락과 같은 때에 짚고 끝에 크게 ' + JSON.stringify(meta.lit));
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${OWN.length}가지`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
