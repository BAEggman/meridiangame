// 문과 문지기에만 있는 소리와 떨림을 잰다(문 · 빗장 · 발소리 · 심장 · 가장 시끄러운 순간들).   node test/sound.cjs [이름 …]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { measure, judge, feels, felt } = require('../../kit/test/measure.cjs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
// 이름: [악기, 옵션(놀이에서 부르는 크기 그대로), 기대, 참이면 녹음 없이 합성으로]
const CASES = {
  door: ['door', { g: .6 }, { peak: [.1, .9], len: [.4, 1.8], cen: [100, 3000] }],
  shut: ['shut', { g: .7 }, { peak: [.25, .98], len: [.1, 1], cen: [50, 1500], small: .15 }],
  bolt: ['bolt', { g: .6 }, { peak: [.1, .9], len: [.05, .8], cen: [400, 6000] }],
  boltSoft: ['bolt', { g: .3 }, { peak: [.04, .5], len: [.05, .8], cen: [400, 6000] }],
  pin1: ['pin', { g: .42 }, { peak: [.08, .7], len: [.02, .4], cen: [800, 8000], onset: 40 }],
  pin4: ['pin', { g: .42, rate: 1.36 }, { peak: [.08, .7], len: [.02, .4], cen: [800, 9000], onset: 40 }],
  foot: ['foot', { g: .5 }, { peak: [.06, .8], len: [.04, .5], cen: [60, 3000] }],
  heart1: ['heart', { g: .148 }, { peak: [.04, .4], len: [.3, .8], cen: [30, 500] }],
  heart9: ['heart', { g: .292 }, { peak: [.08, .6], len: [.3, .8], cen: [30, 500], small: .04 }],
  doorSyn: ['door', { g: .6 }, { peak: [.1, .9], len: [.4, 1.8], cen: [100, 3000] }, true],
  shutSyn: ['shut', { g: .7 }, { peak: [.25, .98], len: [.1, 1], cen: [50, 1500], small: .15 }, true],
  boltSyn: ['bolt', { g: .6 }, { peak: [.1, .9], len: [.05, .8], cen: [400, 6000] }, true],
  pinSyn: ['pin', { g: .42 }, { peak: [.08, .7], len: [.02, .4], cen: [800, 8000], onset: 40 }, true],
  footSyn: ['foot', { g: .5 }, { peak: [.06, .8], len: [.04, .5], cen: [40, 3000] }, true],
  // 겹쳐 울리는 순간: 바르게 고름 · 가짜를 고름 · 등불 셋을 켜고 문이 열림 · 임금 앞 · 쫓겨남 · 안쪽 문의 깔린 가락
  mixRight: ['_mix', [['kkwaeng', 0, { g: .07 }], ['stamp', .13, {}], ['run', .16, { notes: [5, 7, 9], gap: .07, g: .13 }], ['pop', .33, { f: 300, g: .22 }], ['chime', .65, { f: 660, g: .16, dur: .8 }]], { peak: [.3, .99], len: [.6, 2.4], cen: [60, 1800] }],
  mixFooled: ['_mix', [['shut', 0, { g: .7 }], ['thud', .03, { g: .5 }], ['whoosh', .16, { g: .12, dur: .3 }]], { peak: [.3, .99], len: [.2, 1.2], cen: [50, 1200], small: .2 }],
  mixOpen: ['_mix', [['bolt', 0, { g: .6 }], ['door', .17, { g: .6 }], ['whoosh', .27, { up: true, g: .12, dur: .5 }], ['run', .45, { notes: [5, 7, 9, 10, 12, 14], gap: .08, g: .13 }], ['gong', .47, { f: 196, g: .16, dur: 1.8 }], ['chime', .7, { f: 880, g: .16, dur: .8 }]], { peak: [.2, .99], len: [1, 3.1], cen: [400, 6000] }],
  mixKing: ['_mix', [['gong', 0, { g: .5 }], ['run', .2, { notes: [5, 7, 9, 10, 12, 14, 17], gap: .1 }]], { peak: [.3, .99], len: [1.4, 3.1], cen: [120, 1800] }],
  mixOut: ['_mix', [['shut', 0, { g: .8 }], ['drum', .12, { f: 58, g: .5 }]], { peak: [.3, .99], len: [.3, 1.2], cen: [40, 1200] }],
  mixDeep: ['_mix', [['heart', 0, { g: .292 }], ['pluck', 0, { f: 98, g: .11, dur: .6 }], ['heart', .81, { g: .292 }], ['rim', 1.21, { g: .035 }], ['kkwaeng', .8, { g: .07 }], ['clack', .8, { g: .3, f: 900 }]], { peak: [.12, .95], len: [1, 2.6], cen: [40, 2600] }],
};
const OWN = ['clash', 'heart', 'calm', 'race', 'unmask', 'pin', 'unlock', 'door', 'slam', 'foot'];
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(n => !want.length || want.includes(n));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } }), errs = [];
  page.on('pageerror', e => errs.push(String(e.stack || e)));
  await page.goto('file://' + PAGE + '?fast=1');
  await page.evaluate(() => { document.getElementById('app').hidden = true; const c = document.createElement('canvas'); c.id = 'c'; document.body.appendChild(c); });
  const out = await measure(page, names, CASES), meta = await page.evaluate(() => ({ recs: JU.recs(), wav: Object.keys(JU_REC.wav), feel: JU.FEEL }));
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true }); await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') }); await b.close();
  let { bad, rows } = judge(out, names, CASES); console.log(rows.join('\n'));
  const more = errs.slice(), own = {}; OWN.forEach(k => { if (meta.feel[k]) own[k] = meta.feel[k]; else more.push('떨림 ' + k + ' 이 없음'); });
  for (const k of ['door', 'shut', 'bolt', 'pin1', 'pin2', 'step1', 'step2']) if (!meta.recs.includes(k)) more.push('녹음 ' + k + ' 이 안 풀림');
  // 부르는 녹음의 이름이 모두 있는 것인가(이름이 틀리면 조용히 합성음으로 넘어간다)
  const called = [...new Set([...fs.readFileSync(PAGE, 'utf8').matchAll(/\brec\(A, [^\[]*\[([^\]]+)\]/g)].flatMap(m => m[1].match(/'(\w+)'/g) || []).map(x => x.slice(1, -1)))], gone = called.filter(k => !meta.wav.includes(k));
  if (called.length < 12 || gone.length) more.push(`부르는 녹음 ${called.length}가지 가운데 없는 것: ${gone.join(' ')}`);
  if (meta.recs.length !== meta.wav.length) more.push(`녹음 ${meta.wav.length}개 가운데 ${meta.recs.length}개만 풀림`);
  more.push(...feels(own, 2000));                                          // 맥 짚기는 한 손에 2.1초를 쓴다
  const F = Object.fromEntries(OWN.filter(k => own[k]).map(k => [k, felt(own[k])])), all = Object.values(F), must = (c, m) => { if (!c) more.push('떨림 ' + m); }, top = (k, f) => all.every(x => f(x) <= f(F[k]));
  must(F.calm.beats === 3 && F.race.beats === 12 && Math.abs(F.race.len - F.calm.len) < 200, `느긋한 맥 셋과 같은 동안 빠른 맥은 여섯 번(저마다 쿵 콩) 뛴다 ${F.calm.beats} ${F.race.beats}`);
  for (const k of ['pin', 'unmask', 'unlock', 'clash']) must(F[k].snap, k + ': 「딱」이 없음');
  must(top('slam', x => x.h) && F.slam.beats > 3 && F.slam.low > .55, '가장 묵직한 것은 문이 닫힐 때이고, 문짝이 떨며 잦아든다'); must(all.every(x => x.len >= F.pin.len), '가장 짧은 것은 쇠가 올라갈 때');
  must(F.foot.cross && F.foot.beats === 2, '발소리는 왼발, 오른발'); must(F.clash.low < .3 && F.heart.low > .8, '창은 가볍게, 심장은 묵직하게');
  const same = Object.keys(own).filter((k, i, a) => a.some((m, j) => j < i && JSON.stringify(own[m]) === JSON.stringify(own[k]))); if (same.length) more.push('똑같은 떨림: ' + same.join(' '));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound 실패 · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${OWN.length}가지`);
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
