// 약령시 화투 — 소리 · 진동 검사.  node test/sound.cjs
// 귀로 들을 수 없으니 숫자로 본다: 묶은 페이지를 열어 사건마다의 소리를 브라우저 안에서 파형으로 뽑아(OfflineAudioContext)
// 길이 · 꼭대기 · 터지는 자리를 재고, 진동은 언제 어떤 세기로 나가는지 기록해서 본다.
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));
const URL = 'file://' + PAGE + '?fast=1';
const STORE = { v: 1, money: 50, rounds: 0, wins: 0, loans: 0, taste: 0, sound: true, buzz: true, seen: true, seen2: true, seen3: true, seen4: true, it: {} };
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } };
const SHOW = process.argv.includes('--show');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(store => { window.__seed = 4242; window.__six = 0; window.__feel = []; localStorage.setItem('yakhwatu.v1', JSON.stringify(store)); }, STORE);
  await page.goto(URL);

  // 검사 도구: 사건 하나의 소리를 파형으로 뽑는다. 게임의 소리 장치(AU)를 잠깐 「파형으로 뽑는 장치」로 바꿔 끼운다.
  await page.evaluate(async () => {
    const { AU, auLoad } = window.__yk, RATE = 48000;
    const dec = new OfflineAudioContext(1, RATE, RATE), buf = {};
    auLoad(dec, buf);
    for (let i = 0; i < 100 && Object.keys(buf).length < Object.keys(SND).length; i++) await new Promise(r => setTimeout(r, 20));
    window.__buf = buf;
    window.__render = async (fn, o) => {
      o = o || {};
      const off = new OfflineAudioContext(1, RATE * 2.5, RATE), count = { rec: 0, osc: 0 };
      const noise = off.createBuffer(1, RATE * .3, RATE), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const keep = { ctx: AU.ctx, out: AU.out, buf: AU.buf, noise: AU.noise };
      AU.ctx = { state: o.asleep ? 'suspended' : 'running', get currentTime() { return off.currentTime; }, sampleRate: RATE, resume: () => Promise.resolve(),
        createBufferSource: () => { count.rec++; return off.createBufferSource(); }, createOscillator: () => { count.osc++; return off.createOscillator(); },
        createGain: () => off.createGain(), createBiquadFilter: () => off.createBiquadFilter() };
      AU.out = off.createGain(); AU.out.gain.value = .6; AU.out.connect(off.destination);
      AU.buf = o.norec ? {} : buf; AU.noise = noise;
      try { fn(); } finally { Object.assign(AU, keep); }
      const x = (await off.startRendering()).getChannelData(0);
      let peak = 0, first = -1, last = -1, sum = 0;
      for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > peak) peak = a; if (a > .004) { if (first < 0) first = i; last = i; } sum += x[i] * x[i]; }
      // 터지는 자리들: 5 ms 칸의 세기가 앞 칸보다 훌쩍 커지는 곳
      const hop = RATE * .005, e = []; for (let i = 0; i + hop <= x.length; i += hop) { let s = 0; for (let j = i; j < i + hop; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / hop)); }
      const hits = []; for (let i = 1; i < e.length; i++) if (e[i] > .02 && e[i] > 3 * Math.max(e[i - 1], .004) && (!hits.length || i * 5 - hits[hits.length - 1] > 40)) hits.push(i * 5);
      const loud = Math.max(...e);
      return { peak, first: first < 0 ? -1 : Math.round(first / RATE * 1000), last: last < 0 ? -1 : Math.round(last / RATE * 1000), rms: Math.sqrt(sum / Math.max(1, last - first + 1)), loud, hits, rec: count.rec, osc: count.osc };
    };
  });

  // 1. 녹음 열여섯 개가 모두 풀린다
  const bufs = await page.evaluate(() => Object.keys(SND).map(k => { const b = window.__buf[k]; if (!b) return [k, 0, 0]; const d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i])); return [k, b.duration, p, Math.abs(d[d.length - 1])]; }));
  ok(bufs.length === 16, '녹음 16개: ' + bufs.length);
  const want = { slap1: .17, slap2: .17, slap3: .17, slap4: .17, tap1: .1, tap2: .1, tap3: .1, pick: .17, flip1: .26, flip2: .155, sweep1: .39, sweep2: .31, shuf: .87, coin1: .62, coin2: .27, thud: .3 };
  for (const [k, dur, peak, end] of bufs) {
    ok(dur > 0, k + ' 풀림');
    ok(want[k] && Math.abs(dur - want[k]) < .012, `${k} 길이 ${dur.toFixed(3)}초`);
    ok(peak > .6 && peak < .9, `${k} 꼭대기 ${peak.toFixed(2)}`);
    ok(end < .002, `${k} 끝이 0 으로 닫힘`);
  }

  // 2. 사건마다의 소리: 꼭대기가 넘치지 않고(1 미만), 터지는 자리가 박자대로
  const R = (name, o) => page.evaluate(([name, o]) => window.__render(() => window.__yk.SFX[name](o && o.arg), o), [name, o || null]);
  const rows = [];
  const many = async (name, times, arg) => { const out = []; for (let i = 0; i < times; i++) out.push(await R(name, { arg })); const worst = out.reduce((a, b) => a.peak > b.peak ? a : b); rows.push([name, worst, out]); return out; };
  const near = (a, b, tol) => Math.abs(a - b) <= (tol || 25);
  let o;
  o = await many('slap', 8); ok(o.every(r => r.rec === 1 && r.osc === 0), '내려놓기: 녹음 하나, 전자음 없음'); ok(o.every(r => r.first <= 6), '내려놓기: 누르자마자 터짐(6 ms 안)'); ok(o.every(r => r.last < 220), '내려놓기: 0.22초 안에 끝남');
  o = await many('pick', 4); ok(o.every(r => r.rec === 1 && r.peak < .3), '손패 집기: 내려놓기보다 훨씬 여림');
  o = await many('take', 8); ok(o.every(r => r.rec === 2 && r.osc === 0), '먹기: 착 + 쓸어 가기, 전자음 없음'); ok(o.every(r => r.first <= 6 && r.last > 350 && r.last < 720), '먹기: 쓸어 가는 소리가 0.2초에 이어짐');
  o = await many('full', 8); ok(o.every(r => r.rec === 4 && r.osc === 4), '크게 먹기: 따닥 · 쓸어 가기 · 엽전 + 가락 넷'); ok(o.every(r => r.hits.some(h => near(h, 100, 30))), '크게 먹기: 0.1초에 둘째 타격(따닥)');
  o = await many('missed', 4); ok(o.every(r => r.rec === 1 && r.osc === 1), '놓친 짝: 착 + 낮은 음');
  o = await many('wrong', 4); ok(o.every(r => r.rec === 1 && r.osc === 1), '헛손질: 둔한 소리 + 낮은 음');
  o = await many('bad', 6); ok(o.every(r => r.rec === 2 && r.osc === 2), '나쁜 짝: 착 + 둔한 소리 + 가라앉는 음');
  o = await many('go', 6); ok(o.every(r => r.rec === 2 && r.osc === 2), '고: 세게 착 + 엽전 + 두 음');
  o = await many('ask', 4); ok(o.every(r => r.rec === 2 && r.first <= 8 && r.last > 180 && r.last < 320), '고? 스톱?: 똑똑(둘째가 0.17초에)');
  o = await many('coin', 6); ok(o.every(r => r.rec === 3 && r.osc === 3 && r.last > 500), '이김: 엽전 둘 + 쓸어 옴 + 세 음');
  o = await many('lose', 6); ok(o.every(r => r.rec === 2 && r.osc === 3), '짐: 쓸려 감 + 엽전 + 내려가는 세 음');
  o = await many('deal', 6); ok(o.every(r => r.rec === 5), '판 시작: 섞기 하나 + 돌리기 넷'); ok(o.every(r => r.last > 900 && r.last < 1250), '판 시작: 1초 남짓에 끝남');
  o = await many('flip', 6, .34); ok(o.every(r => r.rec === 1 && near(r.first, 340, 20)), '뒤집기: 0.34초 뒤에 시작');
  for (const [name, worst, all] of rows) ok(worst.peak < .7, `${name}: 꼭대기 ${worst.peak.toFixed(2)} (넘치려면 1)`);
  const loud = k => { const r = rows.find(x => x[0] === k)[2]; return r.reduce((a, b) => a + b.loud, 0) / r.length; };
  ok(loud('slap') > 2 * loud('pick'), '내려놓기가 집기보다 두 배 넘게 큼'); ok(loud('wrong') < loud('slap') * 1.25 && loud('missed') < loud('slap') * 1.1, '틀렸을 때 소리가 내려놓기보다 두드러지게 크지 않음'); ok(loud('full') > loud('take') * .95, '크게 먹기가 먹기보다 작지 않음');
  if (SHOW) for (const [name, w, all] of rows) console.log(`  ${name.padEnd(7)} 꼭대기 ${w.peak.toFixed(2)} · 가장 센 5ms ${(all.reduce((a, b) => a + b.loud, 0) / all.length).toFixed(3)} · ${w.first}~${w.last} ms · 터짐 ${w.hits.join(' ')} · 녹음 ${w.rec} 전자음 ${w.osc}`);

  // 3. 같은 소리가 잇달아 나지 않는다(벌을 바꿔 가며 튼다)
  const picks = await page.evaluate(() => { const { AU, SFX } = window.__yk; const seen = []; const keep = { ctx: AU.ctx, out: AU.out, buf: AU.buf };
    const off = new OfflineAudioContext(1, 4800, 48000); AU.buf = window.__buf; AU.out = off.createGain();
    AU.ctx = { state: 'running', currentTime: 0, resume: () => Promise.resolve(), createGain: () => off.createGain(), createBufferSource: () => { const s = off.createBufferSource(); const set = Object.getOwnPropertyDescriptor(AudioBufferSourceNode.prototype, 'buffer'); Object.defineProperty(s, 'buffer', { set(b) { seen.push(Object.keys(window.__buf).find(k => window.__buf[k] === b)); set.set.call(s, b); }, get() { return set.get.call(s); } }); return s; } };
    for (let i = 0; i < 40; i++) SFX.slap(); Object.assign(AU, keep); return seen; });
  ok(picks.length === 40 && picks.every((k, i) => !i || k !== picks[i - 1]), '내려놓기 40번: 같은 벌이 잇달아 안 나옴'); ok(new Set(picks).size === 4, '내려놓기 네 벌을 모두 씀');

  // 4. 소리를 끄면 아무것도 안 나고, 소리 장치가 잠들어 있으면 쌓아 두지 않고, 녹음이 없으면 전자음으로 친다
  await page.evaluate(() => { window.__yk.db().sound = false; }); o = await R('take'); ok(o.rec === 0 && o.osc === 0 && o.peak === 0, '소리 끔: 아무것도 안 남');
  await page.evaluate(() => { window.__yk.db().sound = true; }); o = await R('take', { asleep: true }); ok(o.rec === 0 && o.osc === 0, '잠든 소리 장치: 쌓아 두지 않음');
  o = await R('take', { norec: true }); ok(o.osc === 2 && o.rec === 1 && o.peak > .05, '녹음이 없으면 예전 전자음');
  o = await R('flip', { norec: true, arg: .1 }); ok(o.peak === 0, '녹음이 없으면 뒤집기는 조용함(예전에도 없던 소리)');

  // 5. 진동 표: 값이 제 범위이고 박자가 소리와 같다
  const { felt, feels } = require('../../kit/test/measure.cjs'), feel = await page.evaluate(() => window.__yk.FEEL);
  const names = ['pick', 'slap', 'take', 'big', 'missed', 'wrong', 'bad', 'flip', 'ask', 'go', 'oppGo', 'win', 'lose', 'deal', 'opp', 'oppTake',
    'jjok', 'ttadak', 'sseul', 'ppeok', 'eat', 'shake', 'bomb', 'chong', 'shakeNo', 'oppBig', 'oppPpeok', 'oppBomb', 'robbed',      // 이 줄의 열셋은 고스톱의 사건(2026-12-27)
    'bak', 'bakMe', 'go3', 'chen', 'quizOk'];                                                                                    // 박 · 고 배수 · 六陳 · 문답
  ok(names.every(k => feel[k]) && Object.keys(feel).length === names.length, '진동 서른네 가지');
  { const m = feels(feel, 1100); ok(!m.length, '진동의 악보: ' + m.join(' / ')); }
  const F = Object.fromEntries(names.map(k => [k, felt(feel[k])])), at = (k, i) => feel[k][i].t;
  ok(['wrong', 'lose', 'ask'].every(k => !F[k].snap && F[k].low > .8) && ['pick', 'slap', 'take', 'big', 'go', 'win'].every(k => F[k].snap), '틀림 · 짐은 묵직한 결만, 맞음에는 「딱」이 있음'); ok(F.bad.low > .8 && F.missed.low > .7, '나쁜 짝 · 놓친 짝은 치고 나서 묵직하게 남음');
  ok(at('take', 1) === 185 && at('big', 1) === 100 && at('ask', 1) === 230 && at('go', 1) === 130, '먹기 · 따닥 · 두근 · 고의 박자가 소리와 같음');
  ok(F.opp.sum < F.slap.sum / 2 && F.oppTake.sum < F.take.sum / 2 && !F.opp.snap && !F.oppTake.snap, '상대 수는 내 수보다 훨씬 여리고 「딱」이 없음');
  ok(F.big.sum > F.take.sum && F.take.sum > F.slap.sum && F.slap.sum > F.pick.sum, '세기 차례: 집기 < 내려놓기 < 먹기 < 크게 먹기'); ok(F.deal.beats === 7 && F.deal.low < .2, '섞고 돌리기: 세 번 섞고 네 장 돌린다 ' + F.deal.beats);

  // 5-2. 고스톱의 사건: 맞은 일에는 「딱」, 뻑 · 헛흔들기에는 없음 · 폭탄이 가장 셈 · 상대의 사건은 여리게 · 박자가 소리와 같음
  ok(['jjok', 'ttadak', 'sseul', 'eat', 'shake', 'bomb', 'chong'].every(k => F[k].snap) && ['ppeok', 'shakeNo', 'oppPpeok'].every(k => !F[k].snap && F[k].low > .8) && !F.robbed.snap && F.robbed.low > .6, '사건: 맞은 일에는 「딱」, 뻑 · 헛흔들기는 묵직한 결만, 뺏김은 쓱 빠지고 툭');
  ok(F.bomb.sum > F.eat.sum && F.eat.sum > F.big.sum && F.ttadak.sum > F.take.sum && F.jjok.sum > F.slap.sum && F.ppeok.sum > F.wrong.sum, '사건의 세기: 폭탄 > 뻑 먹기 > 크게 먹기 · 따닥 > 먹기 · 쪽 > 내려놓기 · 뻑 > 헛손질');
  ok(F.oppBig.sum < F.ttadak.sum / 2 && F.oppBomb.sum < F.bomb.sum * .7 && F.oppPpeok.sum < F.ppeok.sum / 2, '상대의 사건은 내 것보다 여림');
  ok(at('jjok', 1) === 70 && at('ttadak', 1) === 75 && at('eat', 1) === 90 && at('eat', 2) === 180 && at('bomb', 1) === 60 && at('bomb', 2) === 120 && at('bomb', 3) === 200 && at('sseul', 2) === 340 && at('shake', 2) === 440, '사건의 박자가 소리와 같음');
  { const ev = {}; for (const k of ['jjok', 'ttadak', 'sseul', 'ppeok', 'eat', 'shake', 'bomb', 'chong', 'shakeNo', 'oppBig', 'oppBomb']) { const out = []; for (let i = 0; i < 4; i++) out.push(await R(k)); ev[k] = out; const w = out.reduce((a, b) => a.peak > b.peak ? a : b);
      ok(out.every(r => r.rec >= 2 && r.first <= 8), '사건의 소리 ' + k + ': 녹음을 겹쳐서, 누르자마자'); ok(w.peak < .98, `사건의 소리 ${k}: 꼭대기 ${w.peak.toFixed(2)} (넘치려면 1)`);
      if (SHOW) console.log(`  ${k.padEnd(8)} 꼭대기 ${w.peak.toFixed(2)} · 가장 센 5ms ${(out.reduce((a, b) => a + b.loud, 0) / 4).toFixed(3)} · ${w.first}~${w.last} ms · 터짐 ${w.hits.join(' ')} · 녹음 ${w.rec} 전자음 ${w.osc}`); }
    const L = k => ev[k].reduce((a, b) => a + b.loud, 0) / 4, T = k => Math.max(...ev[k].map(r => r.last));
    ok(L('bomb') > loud('take') && L('ttadak') >= loud('take') * .95 && L('oppBig') < L('ttadak') && L('oppBomb') < L('bomb'), '사건의 소리: 폭탄 · 따닥은 먹기보다 작지 않고, 상대의 것은 내 것보다 작음');
    ok(ev.bomb.every(r => r.rec >= 6 && r.osc >= 2) && T('bomb') > 700 && ev.ttadak.every(r => r.hits.some(h => near(h, 75, 30))) && ev.ppeok.every(r => r.osc >= 2), '폭탄은 탁 탁 탁 쿠웅(0.7초 넘게 울림) · 따닥은 0.075초에 둘째 타격 · 뻑은 가라앉는 음');
  }
  // 5-3. 박 · 고 배수 · 六陳 · 문답(2026-12-27): 박을 씌우면 가장 크게, 박을 쓰면 「딱」 없이 · 고는 부를수록 크고 길게
  ok(['bak', 'go3', 'chen', 'quizOk'].every(k => F[k].snap) && !F.bakMe.snap && F.bakMe.low > .8, '박을 씌움 · 세 번 고 · 六陳 · 문답 맞힘에는 「딱」, 박을 쓰면 묵직한 결만');
  ok(F.bak.sum > F.win.sum && F.go3.sum > F.go.sum * 1.5 && F.chen.sum > F.big.sum && F.bakMe.sum > F.lose.sum && F.quizOk.sum < F.take.sum, '세기: 박 > 이김 · 세 번 고 > 고 · 六陳 > 크게 먹기 · 박을 씀 > 짐 · 문답은 가볍게');
  ok(at('bak', 1) === 160 && at('go3', 1) === 140 && at('go3', 2) === 260 && at('go3', 4) === 560 && at('chen', 1) === 330 && at('chen', 2) === 660 && at('quizOk', 1) === 80, '박 · 세 번 고 · 六陳 · 문답의 박자가 소리와 같음');
  { const ev = {}, run = async (k, arg) => { const out = []; for (let i = 0; i < 4; i++) out.push(await R(k, arg === undefined ? null : { arg })); const key = k + (arg || ''); ev[key] = out; const w = out.reduce((a, b) => a.peak > b.peak ? a : b);
      ok(out.every(r => r.rec >= 2 && r.first <= 8), '새 소리 ' + key + ': 녹음을 겹쳐서, 누르자마자'); ok(w.peak < .98, `새 소리 ${key}: 꼭대기 ${w.peak.toFixed(2)} (넘치려면 1)`);
      if (SHOW) console.log(`  ${key.padEnd(8)} 꼭대기 ${w.peak.toFixed(2)} · 가장 센 5ms ${(out.reduce((a, b) => a + b.loud, 0) / 4).toFixed(3)} · ${w.first}~${w.last} ms · 터짐 ${w.hits.join(' ')} · 녹음 ${w.rec} 전자음 ${w.osc}`); };
    for (const k of ['bak', 'bakMe', 'chen', 'quizOk']) await run(k);
    for (const g of [1, 2, 3, 4]) await run('go', g);
    const L = k => ev[k].reduce((a, b) => a + b.loud, 0) / 4, T = k => Math.max(...ev[k].map(r => r.last)), N = k => Math.min(...ev[k].map(r => r.rec));
    ok(N('go2') > N('go1') && N('go3') > N('go2') && T('go3') > T('go1') + 200 && ev.go3.every(r => r.hits.some(h => near(h, 140, 30)) && r.hits.some(h => near(h, 260, 30)) && r.hits.some(h => near(h, 560, 30))), '고의 소리: 부를수록 겹이 늘고, 세 번째부터는 탁 탁 쾅 … 딱(0.14 · 0.26 · 0.56초)으로 길게');
    if (SHOW) console.log('  박:', L('bak').toFixed(3), loud('take').toFixed(3), T('bak'), ev.bak.map(r => r.rec + '/' + r.hits.join(' ')).join(' | '), T('bakMe'), ev.bakMe.map(r => r.osc).join(' '));
    ok(L('bak') >= loud('take') && T('bak') > 900 && ev.bak.every(r => r.rec >= 8 && r.hits.some(h => near(h, 160, 30))) && T('bakMe') > 800 && ev.bakMe.every(r => r.osc >= 4), '박의 소리: 씌우면 쾅 쾅 뒤에 엽전이 1초 가까이 · 쓰면 가라앉는 가락');
    ok(ev.chen.every(r => r.hits.some(h => near(h, 660, 30)) && r.osc >= 6) && T('chen') > 900 && T('quizOk') < 500, '六陳의 소리: 종이 두 번 울리고 0.66초에 쿵 · 문답은 짧게');
  }
  // 6. 판을 실제로 쳐 본다: 사건마다 진동이 나가고(컨트롤러 없이도 기록됨), 진동을 끄면 안 나간다
  const got = () => page.evaluate(() => { const f = window.__feel.slice(); window.__feel.length = 0; return f; });
  await page.click('[data-act="start"]'); await page.waitForFunction(() => { const { G } = window.__yk; return G.S && G.S.turn === 0 && !G.busy; });
  await page.waitForTimeout(1000); let f = await got();
  ok(f.length >= 1 && f[0][0] === 'deal', '판 시작: 섞고 돌리는 떨림: ' + JSON.stringify(f));
  const hand = await page.evaluate(() => window.__yk.G.S.hands[0].slice());
  await page.click(`#hand .card[data-c="${hand[0]}"]`); f = await got(); ok(f.length === 1 && f[0][0] === 'pick', '손패 집기: 톡 한 번');
  await page.click('#btnPut'); await page.waitForTimeout(700); f = await got();
  ok(f.length >= 2 && ['slap', 'take', 'big', 'missed', 'wrong', 'bad'].includes(f[0][0]) && f.some(s => s[0] === 'flip'), '내려놓기: 착, 그리고 뒤집힌 패가 놓일 때 한 번: ' + JSON.stringify(f));
  ok(await page.evaluate(() => window.__yk.G.S.phase === 'flip' && !!document.querySelector('#flipBox .card')), '뒤집은 패가 보임');
  await page.evaluate(() => { window.__yk.db().buzz = false; }); await page.click('#btnPut'); await page.waitForTimeout(500); f = await got(); ok(f.length === 0, '진동 끔: 안 떪');
  ok(await page.evaluate(() => window.__yk.FLIP_AT === .34 && [...document.styleSheets].some(s => [...s.cssRules].some(r => r.selectorText === '.card.turn' && /0?\.34s/.test(r.style.animationDelay)))), '뒤집는 그림과 소리가 같은 때(0.34초)');
  ok(errs.length === 0, '오류 없음: ' + errs.join(' | '));

  // 7. 처음 화면의 진동 단추
  const p2 = await ctx.newPage(); await p2.goto(URL); await p2.evaluate(() => { window.__feel = []; });
  ok(await p2.textContent('#btnBuzz') === '진동 켬', '처음 화면: 진동 켬'); await p2.click('#btnBuzz');
  ok(await p2.textContent('#btnBuzz') === '진동 끔' && await p2.evaluate(() => JSON.parse(localStorage.getItem('yakhwatu.v1')).buzz === false), '눌러서 끄면 저장됨');
  await p2.click('#btnBuzz'); ok(await p2.evaluate(() => window.__feel.length) === 1, '다시 켜면 한 번 떨어서 알려 줌');
  await browser.close();
  console.log(fails.length ? `sound 실패 ${fails.length}개 / 확인 ${n}개` : `sound ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
