// 소리 재기가 함께 쓰는 셈(kit/test/sound.cjs · 게임마다의 test/sound.cjs).
//   measure(쪽, 이름들, CASES)  악기마다 소리 장치 없이 그려 낸 파형에서 크기 · 길이 · 치는 데 걸리는 시간 · 무게 중심을 잰다. 쪽에는 JU 와 <canvas id="c"> 가 있어야 한다(그림을 거기에 그린다)
//   judge(잰 값, 이름들, CASES)  바라는 범위와 견준다 → { bad, rows }          feels(JU.FEEL, 가장 긴 길이)  떨림의 악보를 본다 → 틀린 곳들 · felt(악보)  두 모터와 두 손에 가는 힘을 숫자로
//   CASES = { 이름: [악기, 옵션, { peak, len, cen, small, onset }, 참이면 녹음 없이 합성으로] }      악기가 '_mix' 이면 옵션은 [[악기, 언제, 옵션] …] 을 겹친 것
const vm = require('vm'), fs = require('fs'), path = require('path');
const measure = (page, names, CASES) => page.evaluate(async ({ names, CASES }) => {
  const SR = 44100, res = {};
  const fft = (re, im) => {                       // 길이가 2의 거듭제곱인 배열을 제자리에서
    const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  };
  const cv = document.getElementById('c'), W = 250, H = 150, cols = 6; cv.width = cols * W; cv.height = Math.ceil(names.length / cols) * H; const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
  for (let ni = 0; ni < names.length; ni++) {
    const name = names[ni], [inst, opt] = CASES[name], dur = 3.2; JU.synth = !!CASES[name][3]; const ctx = new OfflineAudioContext(1, SR * dur, SR), A = JU.chain(ctx), t0 = .02;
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
// ---------- 떨림의 악보 ----------
// 악보(kit/feel.js 와 게임마다의 src/feel.js)를 두 모터와 두 손의 물결로 풀어 숫자로 본다. grain.js 는 브라우저 밖에서도 돈다
const box = { Math, performance, setTimeout, clearTimeout }; box.globalThis = box; vm.createContext(box); vm.runInContext(fs.readFileSync(path.join(__dirname, '../grain.js'), 'utf8'), box); const GR = box.GR;
// w h 가벼운 · 묵직한 모터의 가장 센 값 · sum 준 힘 모두 · low 그 가운데 묵직한 쪽의 몫(0~1) · len 멎을 때까지 ms · mid 힘의 무게 중심이 어디쯤인가(0 처음 ~ 1 끝) · L R 왼손 · 오른손이 받은 힘 · cross 왼손에서 시작해 오른손에서 끝나나(첫 셋째와 마지막 셋째) · beats 또렷이 갈라지는 번 수 · snap 「딱」이 있나
const felt = (score, seed = 7) => {
  const m = GR.motor(score, seed), v = GR.wave(score, 3000, seed), top = a => a.reduce((x, y) => Math.max(x, y), 0), pow = a => a.reduce((x, y) => x + y * y, 0), both = Array.from(m.w, (x, i) => Math.max(x, m.h[i])), all = Array.from(m.w, (x, i) => x + m.h[i]), sum = all.reduce((x, y) => x + y, 0);
  let last = 0, on = false, beats = 0; const peak = top(both); both.forEach((x, i) => { if (x > .05) last = i + 1; if (!on && x > peak * .3) { on = true; beats++; } else if (on && x < peak * .12) on = false; });
  return { w: top(m.w), h: top(m.h), sum: sum * GR.S, low: sum ? m.h.reduce((x, y) => x + y, 0) / sum : 0, len: last * GR.S, mid: sum ? all.reduce((x, y, i) => x + y * i, 0) / sum / Math.max(1, last) : 0, L: pow(v.L), R: pow(v.R), cross: (n => pow(v.L.slice(0, n)) > pow(v.R.slice(0, n)) * 1.3 && pow(v.R.slice(-n)) > pow(v.L.slice(-n)) * 1.3)(Math.floor(v.L.length / 3)), beats, snap: score.some(s => s.snap > 0), bad: [...v.L, ...v.R, ...all].some(x => !Number.isFinite(x)), end: Math.max(top(v.L.slice(-9).map(Math.abs)), top(v.R.slice(-9).map(Math.abs))) };
};
const feels = (all, max = 1500) => {
  const more = [];
  for (const [name, score] of Object.entries(all)) {
    if (!Array.isArray(score) || !score.length || score.some(s => !['hit', 'grains', 'hum'].includes(s.k))) { more.push(`떨림 ${name}: 악보가 아님`); continue; }
    const f = felt(score); if (f.bad) more.push(`떨림 ${name}: 숫자가 아닌 값`);
    if (!(Math.max(f.w, f.h) >= .12)) more.push(`떨림 ${name}: 거의 안 느껴짐(${Math.max(f.w, f.h).toFixed(2)})`);
    if (f.len > max) more.push(`떨림 ${name}: 너무 김(${f.len}ms)`); if (f.end > .05) more.push(`떨림 ${name}: 끝이 뚝 끊김(${f.end.toFixed(2)})`);
    if (score.some(s => !(s.t >= 0) || !(s.a > 0 && s.a <= 1) || [].concat(s.lo).some(v => !(v >= 0 && v <= 1)))) more.push(`떨림 ${name}: 때 · 세기 · 무게가 범위 밖`);
  }
  return more;
};
const judge = (out, names, CASES) => {
  let bad = 0; const rows = [];
  for (const n of names) {
    const r = out[n], e = CASES[n][2], why = [];
    if (r.nan) why.push('NaN');
    if (r.peak < e.peak[0] || r.peak > e.peak[1]) why.push(`크기 ${r.peak} (바라는 범위 ${e.peak})`);
    if (r.len < e.len[0] || r.len > e.len[1]) why.push(`길이 ${r.len} (${e.len})`);
    if (r.cen < e.cen[0] || r.cen > e.cen[1]) why.push(`무게 중심 ${r.cen} (${e.cen})`);
    if (Math.abs(r.dc) > .01) why.push('한쪽으로 쏠림 ' + r.dc);
    if (e.small && r.small < e.small) why.push(`작은 스피커에서 ${r.small} (적어도 ${e.small})`);
    if (e.onset && r.onset > e.onset) why.push(`치는 데 ${r.onset}ms (늦어도 ${e.onset})`);
    if (r.peak >= .999) why.push('찢어짐');
    rows.push(`${n.padEnd(10)} 가장 큰 값 ${String(r.peak).padEnd(6)} 길이 ${String(r.len).padEnd(6)}초 치는 데 ${String(r.onset).padEnd(5)}ms 무게 중심 ${String(r.cen).padEnd(5)}Hz 고른 크기 ${String(r.rms).padEnd(5)} 작은 스피커 ${r.small}${why.length ? '   ✗ ' + why.join(' · ') : ''}`);
    bad += why.length ? 1 : 0;
  }
  return { bad, rows };
};
module.exports = { measure, judge, feels, felt, GR };
