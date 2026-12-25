// 사암진법의 소리와 떨림을 잰다: 침이 꽂힌 칸의 오음 · 진이 설 때 · 사기가 칠 때 · 경을 알리는 북 · 날이 샐 때.   node test/sound.cjs [이름 …]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { measure, judge, feels, felt } = require('../../kit/test/measure.cjs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const F0 = i => 196 * Math.pow(2, [0, 2, 5, 7, 9][((i % 5) + 5) % 5] / 12 + Math.floor(i / 5)), TONE = [4, 5, 2, 3, 6], NAME = ['목 · 각', '화 · 치', '토 · 궁', '금 · 상', '수 · 우'];
// 이름: [악기, 옵션(놀이에서 부르는 크기 그대로), 기대, 참이면 녹음 없이 합성으로]
const CASES = {
  // 겹쳐 울리는 순간
  mixStab: ['_mix', [['pluck', 0, { f: F0(9), g: .3, dur: .7 }], ['chime', 0, { f: F0(9), g: .05, dur: .5 }], ['pop', 0, { f: 300, g: .12 }]], { peak: [.12, .95], len: [.2, 1.6], cen: [200, 3500] }],
  mixOwn: ['_mix', [['pluck', 0, { f: F0(2), g: .3, dur: .7 }], ['chime', 0, { f: F0(2), g: .05, dur: .5 }], ['pop', 0, { f: 300, g: .12 }]], { peak: [.12, .95], len: [.2, 1.6], cen: [150, 3500] }],
  mixBent: ['_mix', [['thud', 0, { g: .6 }], ['snap', 0, { g: .1 }]], { peak: [.2, .98], len: [.08, .9], cen: [50, 1600] }],
  mixForm: ['_mix', [['pluck', .02, { f: F0(5), g: .16 }], ['pluck', .09, { f: F0(10), g: .16 }], ['pluck', .16, { f: F0(7), g: .16 }], ['pluck', .23, { f: F0(2), g: .16 }], ['stamp', .3, { g: .5 }], ['run', .34, { notes: [2, 5, 7], inst: 'chime', gap: .06, g: .1 }]], { peak: [.25, .99], len: [.6, 2.6], cen: [80, 2400] }],
  mixPush: ['_mix', [['whoosh', 0, { g: .32, dur: .18, up: true }], ['slide', 0, { g: .28 }]], { peak: [.04, .8], len: [.08, .8], cen: [400, 9000] }],
  mixBump: ['_mix', [['thud', 0, { g: .55 }], ['clack', 0, { g: .3, f: 700 }]], { peak: [.2, .98], len: [.08, .8], cen: [60, 2600] }],
  mixSil: ['drum', { f: 92, g: .62, dur: .3 }, { peak: [.25, .98], len: [.15, 1.6], cen: [50, 700], small: .08 }],
  mixHeo: ['_mix', [['fan', 0, { g: .5 }], ['whoosh', 0, { g: .36, dur: .24 }]], { peak: [.04, .8], len: [.1, .9], cen: [600, 9000] }],
  mixDark: ['_mix', [['kkwaeng', 0, { g: .16 }], ['thud', .02, { g: .8 }], ['whoosh', .1, { g: .2, dur: .4 }]], { peak: [.25, .99], len: [.3, 3], cen: [50, 2600] }],
  mixGyeong5: ['_mix', [0, 1, 2, 3, 4].map(i => ['drum', .06 + i * .26, { f: 74, g: .55, dur: .42 }]), { peak: [.25, .98], len: [1, 3], cen: [40, 700] }],
  mixDawn: ['_mix', [['gong', 0, { g: .42 }], ['gong', .42, { g: .36 }], ['gong', .84, { g: .3 }], ['run', 1.1, { notes: [2, 5, 7, 9, 10, 12], gap: .09 }]], { peak: [.3, .99], len: [1.6, 3.6], cen: [100, 2200] }],
  mixLose: ['_mix', [['drum', 0, { f: 52, g: .8, dur: .9 }], ['whoosh', 0, { g: .3, dur: .8 }]], { peak: [.25, .99], len: [.4, 2.4], cen: [40, 2600] }],
};
NAME.forEach((n, e) => { CASES['tone' + e] = ['pluck', { f: F0(TONE[e]), g: .3, dur: .7 }, { peak: [.08, .8], len: [.2, 1.6], cen: [150, 3500] }]; });
const OWN = ['bu', 'xi', 'bent', 'form', 'push', 'bump', 'heoHit', 'silHit', 'dark', 'gauge', 'dawn'];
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
  more.push(...feels(own, 2000));
  // 손으로 갈리는가: 보는 차오르고 사는 빠진다 · 허깨비는 가볍고 실뭉치는 묵직하다
  const F = Object.fromEntries(OWN.filter(k => own[k]).map(k => [k, felt(own[k])])), all = Object.values(F), must = (c, m) => { if (!c) more.push('떨림 ' + m); }, top = (k, f) => all.every(x => f(x) <= f(F[k]));
  // 補 는 천천히 밀어 넣고 재빨리 뺀다(徐而疾). 瀉 는 재빨리 넣고 천천히 뺀다(疾而徐)
  must(F.bu.mid > .6 && !F.bu.snap && F.xi.mid < .4 && F.xi.snap, `보는 뒤가 무겁고 사는 앞이 무겁다 ${F.bu.mid.toFixed(2)} ${F.xi.mid.toFixed(2)}`);
  must(F.heoHit.low < .2 && F.heoHit.h < .2 && F.heoHit.cross && F.silHit.low > .65 && F.silHit.h > .8, '허깨비는 이 손에서 저 손으로 가볍게 스치고, 실뭉치는 묵직해야 한다'); must(!F.bent.snap, '헛침에는 「딱」이 없다');
  must(F.dark.low === 1 && F.dark.mid < .35 && !F.dark.snap && all.every(x => x === F.dark || x.low < 1), '원기가 꺼질 때만 끝까지 묵직하고, 점점 여려진다'); must(all.every(x => x.sum >= F.gauge.sum) && F.gauge.beats === 3, '가장 작은 것은 눈금이 세 칸 오를 때'); must(top('dawn', x => x.len) && F.dawn.beats === 3, '가장 긴 것은 날이 샐 때, 징 세 번');
  must(F.bump.beats === 2 && F.push.mid > .5, '밀면 뒤가 무겁고, 들이받으면 둘');
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${OWN.length}가지`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
