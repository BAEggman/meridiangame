// 손맛 틀 — 소리 재기.  node test/sound.cjs [이름 …]
// 귀로 들을 수 없는 곳에서 소리를 확인하는 방법: 악기마다 소리 장치 없이(OfflineAudioContext) 그려 낸 파형에서
// 가장 큰 값(찢어지지 않는지) · 길이 · 처음 치는 데 걸리는 시간 · 소리의 무게 중심(밝기)을 재고, 파형과 주파수 그림을 shots/ 에 남긴다.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const KIT = fs.readFileSync(path.resolve(__dirname, '../juice.js'), 'utf8');
// 이름: [악기, 옵션, 기대(가장 큰 값 범위 · 길이 범위(초) · 무게 중심 범위(Hz))]
const CASES = {
  wood: ['wood', {}, { peak: [.15, .75], len: [.03, .2], cen: [700, 3200] }],
  clack: ['clack', {}, { peak: [.12, .7], len: [.01, .12], cen: [1200, 4500] }],
  drum: ['drum', {}, { peak: [.3, .95], len: [.15, .6], cen: [60, 700], small: .2 }],
  drumLow: ['drum', { f: 62, g: 1, dur: .5 }, { peak: [.3, .98], len: [.2, .8], cen: [40, 320], small: .2 }],
  rim: ['rim', {}, { peak: [.1, .7], len: [.01, .12], cen: [500, 3000] }],
  gong: ['gong', {}, { peak: [.2, .9], len: [1.2, 3], cen: [120, 700] }],
  kkwaeng: ['kkwaeng', {}, { peak: [.08, .6], len: [.05, .3], cen: [1200, 5200] }],
  chime: ['chime', {}, { peak: [.1, .6], len: [.3, 1.2], cen: [400, 2400] }],
  pluck: ['pluck', {}, { peak: [.1, .7], len: [.2, .9], cen: [300, 2200] }],
  coin: ['coin', {}, { peak: [.06, .5], len: [.03, .2], cen: [2400, 6500] }],
  brush: ['brush', {}, { peak: [.03, .4], len: [.08, .32], cen: [700, 3200] }],
  paper: ['paper', {}, { peak: [.03, .35], len: [.04, .22], cen: [1500, 9000] }],
  slide: ['slide', {}, { peak: [.08, .6], len: [.1, .34], cen: [150, 2600] }],
  stamp: ['stamp', {}, { peak: [.45, .99], len: [.15, .5], cen: [50, 1200], small: .2 }],
  thud: ['thud', {}, { peak: [.25, .95], len: [.12, .45], cen: [50, 520], small: .2 }],
  beat: ['beat', {}, { peak: [.12, .8], len: [.08, .4], cen: [40, 700], small: .12 }],
  beatDeep: ['beat', { depth: 1, g: .5 }, { peak: [.1, .8], len: [.1, .45], cen: [30, 500], small: .12 }],
  beatTight: ['beat', { depth: 0, tight: 1, g: .5 }, { peak: [.1, .85], len: [.04, .25], cen: [60, 1600], small: .12 }],
  bell: ['bell', {}, { peak: [.05, .45], len: [.1, .5], cen: [1500, 6000] }],
  fan: ['fan', {}, { peak: [.04, .5], len: [.05, .2], cen: [1200, 5000] }],
  tick: ['tick', {}, { peak: [.04, .35], len: [.01, .09], cen: [300, 2200] }],
  pop: ['pop', {}, { peak: [.06, .45], len: [.03, .14], cen: [300, 1400] }],
  whoosh: ['whoosh', {}, { peak: [.02, .35], len: [.1, .34], cen: [400, 3200] }],
  run: ['run', {}, { peak: [.1, .7], len: [.5, 1.6], cen: [400, 2600] }],
  // 겹쳐 울릴 때(가장 시끄러운 순간)에도 찢어지지 않는지
  mixBang: ['_mix', [['stamp', 0, {}], ['gong', .05, { g: .5 }], ['run', .12, {}], ['coin', .2, {}], ['coin', .26, { i: 1 }], ['coin', .32, { i: 2 }]], { peak: [.4, .99], len: [1, 3], cen: [60, 1600] }],
  mixWrong: ['_mix', [['thud', 0, {}], ['drum', .0, { f: 70 }], ['kkwaeng', .02, {}]], { peak: [.3, .99], len: [.15, .7], cen: [50, 1200] }]
};
(async () => {
  const want = process.argv.slice(2), names = Object.keys(CASES).filter(n => !want.length || want.includes(n));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1500, height: 900 } });
  await page.setContent('<!DOCTYPE html><html><body style="margin:0;background:#111"><canvas id="c"></canvas></body></html>');
  await page.addScriptTag({ content: KIT });
  const out = await page.evaluate(async ({ names, CASES }) => {
    const SR = 44100, res = {};
    const fft = (re, im) => {                       // 길이가 2의 거듭제곱인 배열을 제자리에서
      const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
    };
    const cv = document.getElementById('c'), W = 250, H = 150, cols = 6; cv.width = cols * W; cv.height = Math.ceil(names.length / cols) * H; const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
    for (let ni = 0; ni < names.length; ni++) {
      const name = names[ni], [inst, opt] = CASES[name], dur = 3.2, ctx = new OfflineAudioContext(1, SR * dur, SR), A = JU.chain(ctx), t0 = .02;
      if (inst === '_mix') opt.forEach(([n, at, o]) => JU.SFX[n](A, t0 + at, o)); else JU.SFX[inst](A, t0, opt);
      const d = (await ctx.startRendering()).getChannelData(0);
      // 작은 스피커 흉내: 180Hz 아래를 깎고 다시 그려, 그래도 남는 크기를 본다
      const ctx2 = new OfflineAudioContext(1, SR * dur, SR), A2 = JU.chain(ctx2), hp = ctx2.createBiquadFilter(), hp2 = ctx2.createBiquadFilter(), real = A2.out;
      hp.type = hp2.type = 'highpass'; hp.frequency.value = hp2.frequency.value = 180; hp.Q.value = hp2.Q.value = .71; const bus = ctx2.createGain(); bus.connect(hp); hp.connect(hp2); hp2.connect(real); A2.out = bus;
      if (inst === '_mix') opt.forEach(([n, at, o]) => JU.SFX[n](A2, t0 + at, o)); else JU.SFX[inst](A2, t0, opt);
      const d2 = (await ctx2.startRendering()).getChannelData(0); let small = 0; for (let i = 0; i < d2.length; i++) small = Math.max(small, Math.abs(d2[i]));
      let peak = 0, pi = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) { peak = v; pi = i; } }
      const win = Math.floor(SR * .005), env = []; for (let i = 0; i + win <= d.length; i += win) { let m = 0; for (let k = 0; k < win; k++) m = Math.max(m, Math.abs(d[i + k])); env.push(m); }
      let first = env.findIndex(v => v > peak * .5), last = env.length - 1; while (last > 0 && env[last] < peak * .01) last--;      // −40dB 아래로 내려간 곳까지를 길이로
      const s0 = Math.floor(t0 * SR), N = 8192, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (d[s0 + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / N));
      fft(re, im); let num = 0, den = 0; for (let k = 1; k < N / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; num += p * k * SR / N; den += p; }
      let rms = 0, cnt = 0; for (let i = s0; i < Math.min(d.length, (last + 1) * win); i++) { rms += d[i] * d[i]; cnt++; }
      let dc = 0; for (let i = 0; i < d.length; i++) dc += d[i]; dc /= d.length;
      res[name] = { peak: +peak.toFixed(3), len: +(((last + 1) * win / SR) - t0).toFixed(3), onset: +(Math.max(0, first * win / SR - t0) * 1000).toFixed(1), cen: Math.round(num / (den || 1)), rms: +Math.sqrt(rms / (cnt || 1)).toFixed(3), small: +small.toFixed(3), dc: +dc.toFixed(4), nan: d.some(v => v !== v) };
      // 그림: 위는 파형(처음 0.8초), 아래는 주파수 그림(0~8kHz · 처음 0.8초)
      const x0 = (ni % cols) * W, y0 = Math.floor(ni / cols) * H, span = Math.min(d.length, Math.floor(SR * Math.min(2.6, Math.max(.4, res[name].len * 1.15))));
      g.fillStyle = '#1b1b1b'; g.fillRect(x0 + 2, y0 + 2, W - 4, H - 4); g.strokeStyle = '#7fd4a8'; g.beginPath();
      for (let x = 0; x < W - 8; x++) { const a = Math.floor(x * span / (W - 8)), bnd = Math.floor((x + 1) * span / (W - 8)); let mn = 1, mx = -1; for (let i = a; i < bnd; i++) { if (d[i] < mn) mn = d[i]; if (d[i] > mx) mx = d[i]; } g.moveTo(x0 + 4 + x, y0 + 40 - mx * 30); g.lineTo(x0 + 4 + x, y0 + 40 - mn * 30 + .5); }
      g.stroke();
      const M = 1024, hop = Math.max(64, Math.floor(span / (W - 8)));
      for (let x = 0; x < W - 8; x++) { const a = x * hop; if (a + M > d.length) break; const r2 = new Float64Array(M), i2 = new Float64Array(M); for (let i = 0; i < M; i++) r2[i] = d[a + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / M)); fft(r2, i2); for (let y = 0; y < 70; y++) { const k = Math.floor(y * (8000 / SR * M) / 70) + 1, p = Math.sqrt(r2[k] * r2[k] + i2[k] * i2[k]) / M, db = 20 * Math.log10(p + 1e-9), v = Math.max(0, Math.min(1, (db + 90) / 70)); g.fillStyle = `rgb(${Math.round(255 * v)},${Math.round(180 * v * v)},${Math.round(80 * (1 - v))})`; g.fillRect(x0 + 4 + x, y0 + H - 6 - y, 1, 1); } }
      g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.fillText(`${name}  pk ${res[name].peak}  ${res[name].len}s  ${res[name].cen}Hz`, x0 + 6, y0 + 13);
    }
    return res;
  }, { names, CASES });
  await page.locator('#c').screenshot({ path: path.resolve(__dirname, '../shots/sound.png') });
  await b.close();
  let bad = 0; const rows = [];
  for (const n of names) {
    const r = out[n], e = CASES[n][2], why = [];
    if (r.nan) why.push('NaN');
    if (r.peak < e.peak[0] || r.peak > e.peak[1]) why.push(`크기 ${r.peak} (바라는 범위 ${e.peak})`);
    if (r.len < e.len[0] || r.len > e.len[1]) why.push(`길이 ${r.len} (${e.len})`);
    if (r.cen < e.cen[0] || r.cen > e.cen[1]) why.push(`무게 중심 ${r.cen} (${e.cen})`);
    if (Math.abs(r.dc) > .01) why.push('한쪽으로 쏠림 ' + r.dc);
    if (e.small && r.small < e.small) why.push(`작은 스피커에서 ${r.small} (적어도 ${e.small})`);
    if (r.peak >= .999) why.push('찢어짐');
    rows.push(`${n.padEnd(10)} 가장 큰 값 ${String(r.peak).padEnd(6)} 길이 ${String(r.len).padEnd(6)}초 치는 데 ${String(r.onset).padEnd(5)}ms 무게 중심 ${String(r.cen).padEnd(5)}Hz 고른 크기 ${String(r.rms).padEnd(5)} 작은 스피커 ${r.small}${why.length ? '   ✗ ' + why.join(' · ') : ''}`);
    bad += why.length ? 1 : 0;
  }
  console.log(rows.join('\n'));
  fs.writeFileSync(path.resolve(__dirname, '../shots/sound.json'), JSON.stringify(out, null, 1));
  console.log(bad ? `sound FAILED · ${bad}개` : `sound ok · 소리 ${names.length}개`);
  process.exitCode = bad ? 1 : 0;
})();
