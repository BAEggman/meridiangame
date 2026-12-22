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
  ok(ticks.length === 2 && ticks[0][0] > ticks[1][0] && ticks[0][1] > ticks[1][1] && ticks[0][2] === 0 && ticks[1][2] === 0, P('칸이 넘어가는 떨림: 왼쪽 물레가 더 길고 세다 · 가벼운 결만 ' + JSON.stringify(ticks)));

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
