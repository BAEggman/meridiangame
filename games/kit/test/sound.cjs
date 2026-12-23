// 손맛 틀 — 소리 재기.  node test/sound.cjs [이름 …]
// 귀로 들을 수 없는 곳에서 소리를 확인하는 방법: 악기마다 소리 장치 없이(OfflineAudioContext) 그려 낸 파형에서
// 가장 큰 값(찢어지지 않는지) · 길이 · 처음 치는 데 걸리는 시간 · 소리의 무게 중심(밝기)을 재고, 파형과 주파수 그림을 shots/ 에 남긴다.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { measure, judge, feels } = require('./measure.cjs');
const KIT = fs.readFileSync(path.resolve(__dirname, '../sounds.js'), 'utf8') + '\n' + fs.readFileSync(path.resolve(__dirname, '../juice.js'), 'utf8');
// 이름: [악기, 옵션, 기대(가장 큰 값 범위 · 길이 범위(초) · 무게 중심 범위(Hz)), 참이면 녹음 없이 합성으로]
const CASES = {
  wood: ['wood', {}, { peak: [.15, .75], len: [.03, .2], cen: [700, 3200], onset: 12 }],
  woodLow: ['wood', { f: 300, g: .5 }, { peak: [.12, .75], len: [.05, .5], cen: [250, 1400], onset: 20 }],
  woodHigh: ['wood', { f: 1760, g: .5 }, { peak: [.12, .75], len: [.02, .2], cen: [1500, 5500], onset: 12 }],
  clack: ['clack', {}, { peak: [.12, .7], len: [.01, .12], cen: [1200, 4500], onset: 12 }],
  drum: ['drum', {}, { peak: [.3, .95], len: [.15, .6], cen: [60, 700], small: .2 }],
  drumLow: ['drum', { f: 62, g: 1, dur: .5 }, { peak: [.3, .98], len: [.2, .8], cen: [40, 320], small: .2 }],
  rim: ['rim', {}, { peak: [.1, .7], len: [.01, .12], cen: [500, 3000], onset: 12 }],
  gong: ['gong', {}, { peak: [.2, .9], len: [1.2, 3], cen: [120, 700] }],
  kkwaeng: ['kkwaeng', {}, { peak: [.08, .6], len: [.05, .3], cen: [1200, 5200], onset: 12 }],
  chime: ['chime', {}, { peak: [.1, .6], len: [.3, 1.2], cen: [400, 2400] }],
  pluck: ['pluck', {}, { peak: [.1, .7], len: [.2, .9], cen: [300, 2200] }],
  coin: ['coin', {}, { peak: [.06, .5], len: [.03, .2], cen: [2400, 7500], onset: 40 }],
  coin2: ['coin', { i: 1 }, { peak: [.06, .5], len: [.03, .2], cen: [2400, 7500], onset: 40 }],
  coin3: ['coin', { i: 2 }, { peak: [.06, .5], len: [.03, .2], cen: [2400, 7500], onset: 40 }],
  brush: ['brush', {}, { peak: [.03, .4], len: [.08, .32], cen: [700, 5200], onset: 110 }],
  brushShort: ['brush', { dur: .09, g: .1 }, { peak: [.008, .2], len: [.04, .16], cen: [700, 5200], onset: 110 }],
  paper: ['paper', {}, { peak: [.03, .35], len: [.04, .22], cen: [1500, 9000], onset: 40 }],
  slide: ['slide', {}, { peak: [.08, .6], len: [.1, .34], cen: [150, 2600] }],
  stamp: ['stamp', {}, { peak: [.45, .99], len: [.15, .5], cen: [50, 1200], small: .2, onset: 30 }],
  stamp2: ['_mix', [['stamp', 0, {}], ['stamp', 1, {}], ['stamp', 2, {}]], { peak: [.45, .99], len: [2, 2.6], cen: [50, 1200], small: .2 }],
  thud: ['thud', {}, { peak: [.25, .95], len: [.12, .45], cen: [50, 520], small: .2, onset: 70 }],
  beat: ['beat', {}, { peak: [.12, .8], len: [.08, .4], cen: [40, 700], small: .12 }],
  beatDeep: ['beat', { depth: 1, g: .5 }, { peak: [.1, .8], len: [.1, .45], cen: [30, 500], small: .12 }],
  beatTight: ['beat', { depth: 0, tight: 1, g: .5 }, { peak: [.1, .85], len: [.04, .25], cen: [60, 1600], small: .12 }],
  bell: ['bell', {}, { peak: [.05, .45], len: [.1, .5], cen: [1500, 6000] }],
  fan: ['fan', {}, { peak: [.04, .5], len: [.05, .3], cen: [1200, 6500], onset: 170 }],
  pot: ['pot', {}, { peak: [.1, .6], len: [.2, .7], cen: [500, 3000], onset: 60 }],
  fire: ['fire', {}, { peak: [.08, .6], len: [.25, .75], cen: [120, 1500] }],
  snap: ['snap', {}, { peak: [.08, .6], len: [.04, .25], cen: [1500, 7000], onset: 25 }],
  tick: ['tick', {}, { peak: [.04, .35], len: [.01, .09], cen: [300, 2200] }],
  pop: ['pop', {}, { peak: [.06, .45], len: [.03, .14], cen: [300, 1400] }],
  whoosh: ['whoosh', {}, { peak: [.02, .35], len: [.1, .34], cen: [400, 3200] }],
  run: ['run', {}, { peak: [.1, .7], len: [.5, 1.6], cen: [400, 2600] }],
  // 녹음을 쓰지 못할 때 치는 합성 소리(예전 소리)
  woodSyn: ['wood', {}, { peak: [.15, .75], len: [.03, .2], cen: [700, 3200] }, true],
  clackSyn: ['clack', {}, { peak: [.12, .7], len: [.01, .12], cen: [1200, 4500] }, true],
  coinSyn: ['coin', {}, { peak: [.06, .5], len: [.03, .2], cen: [2400, 6500] }, true],
  paperSyn: ['paper', {}, { peak: [.03, .35], len: [.04, .22], cen: [1500, 9000] }, true],
  slideSyn: ['slide', {}, { peak: [.08, .6], len: [.1, .34], cen: [150, 2600] }, true],
  stampSyn: ['stamp', {}, { peak: [.45, .99], len: [.15, .5], cen: [50, 1200], small: .2 }, true],
  thudSyn: ['thud', {}, { peak: [.25, .95], len: [.12, .45], cen: [50, 520], small: .2 }, true],
  fanSyn: ['fan', {}, { peak: [.04, .5], len: [.05, .2], cen: [1200, 5000] }, true],
  kkwaengSyn: ['kkwaeng', {}, { peak: [.08, .6], len: [.05, .3], cen: [1200, 5200] }, true],
  potSyn: ['pot', {}, { peak: [.05, .6], len: [.15, .7], cen: [400, 3000] }, true],
  fireSyn: ['fire', {}, { peak: [.03, .6], len: [.2, .75], cen: [120, 2500] }, true],
  snapSyn: ['snap', {}, { peak: [.05, .6], len: [.04, .25], cen: [1000, 9000] }, true],
  // 겹쳐 울릴 때(가장 시끄러운 순간)에도 찢어지지 않는지
  mixBang: ['_mix', [['stamp', 0, {}], ['gong', .05, { g: .5 }], ['run', .12, {}], ['coin', .2, {}], ['coin', .26, { i: 1 }], ['coin', .32, { i: 2 }]], { peak: [.4, .99], len: [1, 3], cen: [60, 1600] }],
  mixWrong: ['_mix', [['thud', 0, {}], ['drum', .0, { f: 70 }], ['kkwaeng', .02, {}]], { peak: [.3, .99], len: [.15, .7], cen: [50, 1200] }]
};
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(n => !want.length || want.includes(n));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } });
  await page.setContent('<!DOCTYPE html><html><body style="margin:0;background:#111"><canvas id="c"></canvas></body></html>');
  await page.addScriptTag({ content: KIT });
  const SYNTH = names.filter(n => CASES[n][3]);
  const out = await measure(page, names, CASES);
  const meta = await page.evaluate(() => ({ recs: JU.recs(), ref: JU.REF, feel: JU.FEEL, wav: Object.keys(JU_REC.wav) }));
  const more = [];
  if (meta.recs.length !== meta.wav.length || meta.recs.length < 20) more.push(`녹음 ${meta.wav.length}개 가운데 ${meta.recs.length}개만 풀림`);
  if (meta.ref.wood !== 830 || meta.ref.clack !== 1250 || meta.ref.rim !== 620) more.push('기준 높이가 악기의 기본 높이와 다름');
  more.push(...feels(meta.feel));
  // 맞은 것은 가벼운 결이 섞이고 틀린 것은 묵직한 결뿐이다
  for (const n of ['deny', 'wrong', 'lose']) if (meta.feel[n].some(s => s[2] > 0)) more.push(`떨림 ${n}: 틀린 떨림에 가벼운 결이 섞임`);
  for (const n of ['good', 'coin', 'press', 'stamp']) if (!meta.feel[n].some(s => s[2] > 0)) more.push(`떨림 ${n}: 가벼운 결이 없음`);
  await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') });
  await b.close();
  let { bad, rows } = judge(out, names, CASES);
  console.log(rows.join('\n'));
  fs.writeFileSync(path.resolve(__dirname, '../shots/sound.json'), JSON.stringify(out, null, 1));
  if (!want.length) { more.forEach(m => console.log('✗ ' + m)); bad += more.length; }
  console.log(bad ? `sound FAILED · ${bad}개` : `sound ok · 소리 ${names.length}개 · 녹음 ${meta.recs.length}개 · 떨림 ${Object.keys(meta.feel).length}가지`);
  process.exitCode = bad ? 1 : 0;
})();
