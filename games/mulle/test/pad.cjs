// 천기 물레 — 컨트롤러 · 떨림 검사: 가짜 컨트롤러만으로 해를 자으며, 사건마다 어떤 떨림이 나갔는지 본다(연출 끔).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const SEEN = { v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true };

async function run(browser, kind, id) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1200, height: 660 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(store => { window.__pads = []; window.__t = 1000; window.__seed = 77; window.__feelLog = []; navigator.getGamepads = () => window.__pads; if (!localStorage.getItem('mulle.v1')) localStorage.setItem('mulle.v1', JSON.stringify(store)); }, SEEN);
  await page.goto('file://' + PAGE + '?fast=1');
  const P = m => `[${kind}] ${m}`;
  const BTN = { A: 1, B: 0, X: 3, Y: 2, L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 };      // 자리 번호: 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async k => { await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); };
  const cur = () => page.evaluate(() => PD.key);
  const felt = () => page.evaluate(() => { const a = window.__feelLog.slice(); window.__feelLog.length = 0; return a; });
  const st = () => page.evaluate(() => { const { G, W } = window.__ml, R = G.R, Y = R && R.Y; return Y ? { phase: G.phase, n: Y.n, d: Y.y.d, u: Y.y.u, yang: Y.y.yang, tf: !!Y.y.tf, sh: !!Y.y.sh, dc: Y.y.co === '同天符', ds: Y.y.co === '同歲會', A: W.A.on, B: W.B.on, lives: R.lives, thread: R.thread, call: G.call, ov: document.getElementById('ov').hidden ? '' : G.ovKind, over: R.over } : null; });
  const phase = p => page.waitForFunction(p => window.__ml.G.phase === p, p, { timeout: 8000 });
  const freeze = v => page.evaluate(v => window.__ml.hold(v), v);
  const aim = (k, i) => page.evaluate(([k, i]) => { const w = window.__ml.W[k]; w.ease = null; w.th = window.__ml.ML.angleAt(w.th, i, w.n); }, [k, i]);
  const way = key => page.evaluate(key => {
    const start = PD.key, cx = PD.cx, pt = PD.pt, last = Object.assign({}, PD.last), seen = { [start]: [] }, q = [start];
    while (q.length && !(key in seen)) { const k = q.shift(); for (const d of [1, 2, 3, 4]) { PD.key = k; const el = PD.cur(); if (!el) continue; PD.set(el, false, true); if (!PD.move(d)) continue; if (!(PD.key in seen)) { seen[PD.key] = seen[k].concat(d); q.push(PD.key); } } }
    PD.key = start; const el = PD.cur(); if (el) PD.set(el, false, true); PD.cx = cx; PD.pt = pt; PD.last = last;
    return seen[key] || null;
  }, key);
  const go = async key => {
    for (let i = 0; i < 40; i++) {
      if ((await cur()) === key) return true;
      const w = await way(key);
      if (!w || !w.length) { if (process.env.DBG) console.log(kind, '못 감', key, await cur()); return false; }
      await press(['', 'left', 'right', 'up', 'down'][w[0]]);
    }
    return (await cur()) === key;
  };
  const tap = async key => { const got = await go(key); if (got) await press('A'); return got; };

  // ---------- 처음 화면 ----------
  ok(/연결한 뒤/.test(await page.textContent('#padNote')), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await step(20); await step(400);
  ok(await page.evaluate(() => document.body.classList.contains('padon')) && /ZL/.test(await page.textContent('#padNote')), P('컨트롤러가 잡히면 안내가 바뀐다'));
  ok((await cur()) === 'astart', P('처음 화면에서는 「물레 돌리기」를 짚는다'));
  ok(await go('abuzz') && await go('asound') && await go('ahow') && await go('aswap') && await go('astart'), P('처음 화면의 단추 다섯에 모두 닿는다'));
  await press('B'); ok((await st()) === null, P('아래쪽 단추(B)로는 시작하지 않는다'));
  await press('A'); await phase('spin'); await freeze(true);
  let s = await st();
  ok(s.phase === 'spin' && s.A && s.B, P('오른쪽 단추(A)로 첫 해를 연다'));
  ok((await felt()).includes('drum'), P('새 해의 북이 손에 온다'));
  ok((await cur()) === 'wA', P('도는 동안에는 왼쪽 물레를 짚는다'));

  // ---------- 표 · 놀이법 ----------
  await press('plus'); ok((await st()).ov === 'table' && (await felt()).includes('page'), P('+ 로 표를 편다 · 종이 넘기는 떨림'));
  await press('plus'); ok((await st()).ov === '', P('+ 로 표를 덮는다'));
  await press('minus'); ok((await st()).ov === 'how', P('− 로 놀이법')); await press('B'); ok((await st()).ov === '', P('B 로 창을 닫는다'));
  await felt();

  // ---------- 칸이 넘어갈 때의 떨림 ----------
  const ticks = await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; window.__ml.SFX.tick('A'); window.__ml.SFX.tick('B'); JU.fast = true; window.__feel = null; return got; });
  const felt2 = await page.evaluate(() => ['tickA', 'tickB'].map(k => { const w = GR.wave(JU.FEEL[k], 3000, 7), m = GR.motor(JU.FEEL[k], 7), e = a => a.reduce((s, v) => s + v * v, 0), t = a => a.reduce((s, v) => Math.max(s, v), 0); return { L: e(w.L), R: e(w.R), w: t(m.w), h: t(m.h), n: JU.FEEL[k].length }; }));
  ok(ticks.length === 2 && ticks[0][0] === 'tickA' && ticks[1][0] === 'tickB' && felt2[0].L > felt2[0].R * 50 && felt2[1].R > felt2[1].L * 50, P('칸이 넘어가는 떨림: 왼쪽 물레는 왼손, 오른쪽 물레는 오른손 ' + JSON.stringify([ticks, felt2]))); ok(felt2[0].h > felt2[0].w && felt2[1].h < .05 && felt2[1].n === 2, P('두 손이 안 갈리는 컨트롤러에서도 왼쪽은 묵직하게 한 번, 오른쪽은 가볍게 두 번 ' + JSON.stringify(felt2)));
  // ---------- 구르는 결 ----------
  // 물레가 도는 동안 딸깍과 딸깍 사이에 결이 온다. 진짜 시간으로 두 칸 남짓 돌려 보고, 한 물레를 세운 셈 치고, 멈춘 뒤를 본다
  const roll = await page.evaluate(async () => {
    const { G, W } = window.__ml, keep = { hold: G.hold, t: G.t, A: [W.A.th, W.A.last, W.A.cog], B: [W.B.th, W.B.last, W.B.cog] };
    // 기계가 바빠 그림이 밀려도 같은 만큼 보도록, 시간이 아니라 오른쪽 물레가 돈 칸 수로 잰다(두 물레는 한 칸에 걸리는 시간이 같다)
    const turned = async cells => { const a0 = W.B.th, t0 = performance.now(); while (a0 - W.B.th < cells * 360 / W.B.n && performance.now() - t0 < 15000) await new Promise(r => setTimeout(r, 25)); };
    const rec = async wait => { const got = []; window.__feel = got; JU.fast = false; await wait(); JU.fast = true; window.__feel = null; return got.map(x => [x[0], x[2], x[3]]); };
    const dwell = 360 / W.A.n / W.A.w;
    window.__ml.hold(false); const both = await rec(() => turned(2.3));
    W.A.on = false; const one = await rec(() => turned(.7)); W.A.on = true;
    window.__ml.hold(true); const none = await rec(() => new Promise(r => setTimeout(r, 300)));
    G.t = keep.t; for (const k of ['A', 'B']) [W[k].th, W[k].last, W[k].cog] = keep[k]; window.__ml.hold(keep.hold); window.__feelLog.length = 0; GR.stop();
    const m = s => { const w = GR.wave(s, 3000, 7), v = GR.motor(s, 7), e = a => a.reduce((x, y) => x + y * y, 0), t = a => a.reduce((x, y) => Math.max(x, y), 0); return { L: e(w.L), R: e(w.R), w: t(v.w), h: t(v.h), sum: v.w.reduce((x, y) => x + y, 0) + v.h.reduce((x, y) => x + y, 0) }; };
    return { both, one, none, dwell, n: [ROLL.A.n, ROLL.B.n], A: m(ROLL.A.score), B: m(ROLL.B.score), tA: m(JU.FEEL.tickA), tB: m(JU.FEEL.tickB), low: [m(GR.shift(ROLL.A.score, 0, .55 + .45 / (ROLL.A.n - 1))), m(GR.shift(ROLL.B.score, 0, .55 + .45 / (ROLL.B.n - 1)))] };
  });
  { const bad = []; let cells = 0;
    ['A', 'B'].forEach((k, i) => { const n = roll.n[i], seq = roll.both.filter(x => x[0] === 'tick' + k || x[0] === 'roll' + k), at = seq.map((x, j) => x[0] === 'tick' + k ? j : -1).filter(j => j >= 0), want = [...Array(n - 1)].map((_, j) => +(.55 + .45 * (j + 1) / (n - 1)).toFixed(2));
      for (let j = 1; j < at.length; j++) { const mid = seq.slice(at[j - 1] + 1, at[j]); cells++; if (mid.length !== n - 1 || mid.some((x, q) => x[0] !== 'roll' + k || x[1] !== want[q] || x[2] !== 0)) bad.push(k + ' ' + JSON.stringify(mid)); }
      if (at.length < 2) bad.push(k + ' 딸깍이 둘도 안 왔다'); if (seq.slice(0, at[0]).length > n - 1 || seq.slice(at[at.length - 1] + 1).length > n - 1) bad.push(k + ' 딸깍 없이 결만 이어졌다'); });
    ok(!bad.length && cells >= 2 && roll.n.join() === '4,6', P(`도는 동안 딸깍과 딸깍 사이에 결이 온다: 왼쪽은 세 번, 오른쪽은 다섯 번, 뒤로 갈수록 세게 (${cells}칸) ` + bad + (bad.length ? JSON.stringify(roll.both) : '')));
    ok(roll.one.length >= 2 && roll.one.every(x => /B$/.test(x[0])) && roll.one.some(x => x[0] === 'rollB'), P('세운 물레의 손은 조용하고 도는 물레의 결만 남는다 ' + JSON.stringify(roll.one)));
    ok(roll.none.length === 0, P('멈추면 결도 멎는다 ' + JSON.stringify(roll.none)));
    ok(roll.A.L > roll.A.R * 50 && roll.A.h > .15 && roll.A.w < .05 && roll.B.R > roll.B.L * 50 && roll.B.w > .15 && roll.B.h < .05, P('왼쪽 물레의 결은 왼손에 묵직하게, 오른쪽은 오른손에 가볍게 ' + JSON.stringify([roll.A, roll.B])));
    ok(roll.tA.sum > roll.A.sum * 2 && roll.tB.sum > roll.B.sum * 2 && roll.low.every(x => Math.max(x.w, x.h) >= .12), P('결은 딸깍의 반보다 여리지만 가장 여린 것도 손에 닿는다 ' + JSON.stringify([roll.tA.sum, roll.A.sum, roll.tB.sum, roll.B.sum, roll.low.map(x => Math.max(x.w, x.h))]))); }
  // ---------- 그해의 하늘 ----------
  const sky = await page.evaluate(() => { const got = [], snd = [], play = JU.play; window.__feel = got; JU.fast = false; JU.play = (n, o) => { if (n === 'grain') snd.push([o.seed, o.score.length, o.at]); }; for (let u = 0; u < 6; u++) window.__ml.SFX.sky(u); JU.play = play; JU.fast = true; window.__feel = null; GR.stop(); return { got, snd, six: DATA.qi.map((q, u) => q.h + ' ' + SKY[u].h) }; });
  ok(sky.six.join() === '厥陰風木 風,少陰君火 熱,太陰濕土 濕,少陽相火 火,陽明燥金 燥,太陽寒水 寒', P('여섯 하늘이 제 기운의 이름이다 ' + sky.six)); ok(sky.got.map(x => x[0]).join() === 'sky0,sky1,sky2,sky3,sky4,sky5' && sky.got.every(x => x[1] === 100) && sky.snd.length === 5 && sky.snd.every(x => x[2] === .1), P('하늘마다 떨림과 알갱이 소리가 같은 때에 ' + JSON.stringify(sky)));

  // ---------- 물레 세우기: ZL · ZR ----------
  await aim('A', s.d); await press('ZL'); s = await st();
  ok(!s.A && s.B && (await felt()).includes('brake'), P('ZL 로 왼쪽 물레가 선다 · 턱 하는 떨림'));
  ok((await cur()) === 'wB', P('남은 물레를 짚는다'));
  await press('ZL'); ok((await st()).B, P('ZL 을 다시 눌러도 오른쪽 물레는 돈다'));
  await aim('B', s.u); await press('ZR');
  await page.waitForFunction(() => window.__ml.G.phase === 'call', null, { timeout: 8000 });
  let fl = await felt(); ok(fl.includes('brake') && fl.includes('good') && !fl.includes('snap'), P('둘 다 맞게 세우면 밝은 떨림'));
  ok((await cur()) === 'g1', P('외침에서는 太過를 먼저 짚는다'));

  // ---------- 외침: 방향 단추 + A, X 로 외치기 ----------
  await press('X'); ok((await st()).phase === 'call' && /먼저 골라/.test(await page.textContent('#msg')), P('고르지 않고 X 를 누르면 외치지 않는다'));
  const keys = await page.evaluate(() => Array.from(document.querySelectorAll('#scrGame button')).filter(b => !b.disabled && b.offsetParent !== null).map(b => PD.cfg.key(b)));
  let reach = 0; for (const k of keys) if (await go(k)) reach++;
  ok(reach === keys.length && keys.length >= 9, P(`외침 화면의 단추 ${keys.length}개에 방향 단추만으로 모두 닿는다(${reach})`));
  await felt();
  s = await st();
  ok(await tap('g' + (s.yang ? 1 : 0)), P('太過 · 不及을 고른다')); ok((await felt()).includes('tap'), P('고를 때 톡'));
  for (const k of ['tf', 'sh', 'dc', 'ds']) if (s[k]) ok(await tap('c' + k), P('同化 ' + k + ' 를 고른다'));
  await felt(); await press('X'); await phase('done');
  fl = await felt(); ok(fl.includes('good') && fl.includes('coin'), P('다 맞으면 밝은 떨림과 엽전 한 닢'));
  ok((await cur()) === 'anext', P('풀이에서는 「다음 해」를 짚는다'));
  await freeze(false); await press('A'); await phase('spin'); await freeze(true);
  s = await st(); ok(s.n === 1, P('A 로 다음 해'));

  // ---------- 틀리게 세우기: L · R 로도 선다 ----------
  await aim('A', (s.d + 1) % 5); await press('L'); await aim('B', s.u); await press('R');
  await page.waitForFunction(() => window.__ml.G.phase === 'call' || window.__ml.G.phase === 'done', null, { timeout: 8000 });
  fl = await felt(); ok(fl.includes('snap') && !fl.includes('good'), P('틀리게 세우면 실이 끊어지는 떨림'));
  ok((await st()).lives === s.lives - 1, P('가닥이 하나 준다'));
  // 외침도 틀리게
  s = await st();
  if (s.phase === 'call') { await tap('g' + (s.yang ? 0 : 1)); await felt(); await press('X'); await phase('done'); ok((await felt()).includes('deny'), P('외침이 다르면 묵직한 떨림')); }
  await freeze(false);

  // ---------- A B 바꾸기 · 진동 켬 끔 ----------
  await page.evaluate(() => document.querySelector('[data-act="quit"]').click());
  ok(await tap('aswap'), P('A · B 바꾸기에 닿는다'));
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')).aBelow === true) && /아래쪽/.test(await page.textContent('#padNote')), P('A · B 바꾸기가 저장되고 안내가 바뀐다'));
  await hold(0, true); await step(20); await hold(0, false); await step(20);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')).aBelow === false), P('바꾼 뒤에는 아래쪽 단추가 A'));
  ok(await tap('abuzz'), P('진동 단추에 닿는다'));
  ok((await page.textContent('#btnBuzz')) === '진동 끔' && await page.evaluate(() => JU.still === true && JSON.parse(localStorage.getItem('mulle.v1')).buzz === false), P('진동 끄기가 저장된다'));
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; window.__ml.SFX.tick('A'); window.__ml.SFX.stop(); JU.fast = true; return got.length; }) === 0, P('진동을 끄면 떨지 않는다'));
  await press('A');
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; JU.muted = true; window.__ml.SFX.tick('B'); JU.fast = true; return got.length; }) === 1, P('다시 켜면 소리를 꺼도 떤다'));
  await page.evaluate(() => { window.__pads = []; }); await step(20);
  ok(!(await page.evaluate(() => document.body.classList.contains('padon'))), P('컨트롤러를 빼면 글쇠 표시로 돌아간다'));
  // 저장된 「진동 끔」을 새로 연 쪽이 읽는가(같은 쪽을 다시 읽으면 브라우저가 저장을 아직 안 내려 쓴 때가 있어 새 쪽에 값을 넣고 연다)
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await p2.addInitScript(store => localStorage.setItem('mulle.v1', JSON.stringify(store)), Object.assign({}, SEEN, { buzz: false }));
  await p2.goto('file://' + PAGE + '?fast=1');
  ok(await p2.evaluate(() => JU.still === true && document.getElementById('btnBuzz').textContent === '진동 끔'), P('끈 진동은 다시 열어도 꺼져 있다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop', 'Zeno Plus (STANDARD GAMEPAD Vendor: 0000 Product: 0000)');
  await run(browser, 'phone', 'Xbox Wireless Controller (STANDARD GAMEPAD)');
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
