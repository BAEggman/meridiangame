// 단로 — 컨트롤러 · 떨림 검사: 가짜 컨트롤러만으로 첫날을 끝까지 짓고, 사건마다 어떤 떨림이 나갔는지 본다(연출 끔).   node test/pad.cjs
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
  await page.addInitScript(store => { window.__pads = []; window.__t = 1000; window.__seed = 2024; window.__feelLog = []; navigator.getGamepads = () => window.__pads; if (!localStorage.getItem('danro.v1')) localStorage.setItem('danro.v1', JSON.stringify(store)); }, SEEN);
  await page.goto('file://' + PAGE + '?fast=1');
  const P = m => `[${kind}] ${m}`;
  const BTN = { A: 1, B: 0, X: 3, Y: 2, L: 4, R: 5, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 };      // 자리 번호: 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async k => { await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); };
  const cur = () => page.evaluate(() => PD.key);
  const felt = () => page.evaluate(() => { const a = window.__feelLog.slice(); window.__feelLog.length = 0; return a; });
  const st = () => page.evaluate(() => { const { G } = window.__dr, R = G.R, T = R && R.T; return T ? { d: T.d, fuel: T.fuel, sel: G.sel.slice(), done: T.orders.filter(o => o.done).length, n: T.orders.length, ov: document.getElementById('ov').hidden ? '' : G.ovKind, coins: R.coins } : null; });
  // 방향 단추만으로 그 자리까지 간다(가장 짧은 길을 찾아 그대로 누른다)
  const way = key => page.evaluate(key => {
    const start = PD.key, cx = PD.cx, pt = PD.pt, last = Object.assign({}, PD.last), seen = { [start]: [] }, q = [start];
    while (q.length && !(key in seen)) { const k = q.shift(); for (const d of [1, 2, 3, 4]) { PD.key = k; const el = PD.cur(); if (!el) continue; PD.set(el, false, true); if (!PD.move(d)) continue; if (!(PD.key in seen)) { seen[PD.key] = seen[k].concat(d); q.push(PD.key); } } }
    PD.key = start; const el = PD.cur(); if (el) PD.set(el, false, true); PD.cx = cx; PD.pt = pt; PD.last = last;
    return seen[key] || null;
  }, key);
  // 방향 단추만으로 그 자리까지 간다. 길을 찾아 한 걸음 누르고 다시 찾는다(누를 때마다 줄의 기준이 달라지므로)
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
  ok(await page.evaluate(() => document.body.classList.contains('padon')) && /오른쪽/.test(await page.textContent('#padNote')), P('컨트롤러가 잡히면 안내가 바뀌고 오른쪽 단추가 A'));
  ok((await cur()) === 'astart', P('처음 화면에서는 「불 지피기」를 짚는다'));
  ok(await go('abuzz') && await go('asound') && await go('ahow') && await go('aswap') && await go('astart'), P('처음 화면의 단추 다섯에 모두 닿는다'));
  await press('B'); ok((await st()) === null, P('아래쪽 단추(B)로는 시작하지 않는다'));
  await press('A'); let s = await st();
  ok(s && s.d === 0 && s.n === 3 && s.ov === '', P('오른쪽 단추(A)로 첫날을 연다'));
  ok((await felt()).includes('drum'), P('아침의 북이 손에 온다'));
  ok(/^m/.test(await cur()), P('놀이에서는 선반의 재료를 먼저 짚는다'));

  // ---------- 구역 건너뛰기 ----------
  await press('R'); ok(/^f/.test(await cur()), P('R 로 화로'));
  await press('Y'); ok(/^o/.test(await cur()), P('Y 로 주문서'));
  await press('L'); ok(/^m/.test(await cur()), P('L 로 선반'));
  ok((await felt()).filter(x => x === 'tick').length === 3, P('자리를 옮길 때마다 톡'));
  const keys = await page.evaluate(() => Array.from(document.querySelectorAll('#scrGame button')).filter(b => !b.disabled && b.offsetParent !== null).map(b => PD.cfg.key(b)));
  let reach = 0; for (const k of keys) if (await go(k)) reach++;
  ok(reach === keys.length && keys.length >= 16, P(`놀이 화면의 단추 ${keys.length}개에 방향 단추만으로 모두 닿는다(${reach})`));
  await felt();

  // ---------- 고르기 · 내려놓기 ----------
  const mats = keys.filter(k => k[0] === 'm');
  await go(mats[0]); await press('A'); ok((await st()).sel.length === 1 && (await felt()).includes('tap'), P('A 로 재료를 집는다 · 손에 톡'));
  await press('B'); ok((await st()).sel.length === 0, P('B 로 집은 재료를 내려놓는다'));
  await press('R'); await press('A'); ok(/재료를 골라/.test(await page.textContent('#msgRes')) && (await st()).fuel === s.fuel, P('재료 없이 화로를 누르면 장작이 줄지 않는다'));
  await felt();

  // ---------- 도감 · 놀이법 ----------
  await press('plus'); ok((await st()).ov === 'book' && (await felt()).includes('page'), P('+ 로 도감을 편다 · 종이 넘기는 떨림'));
  await press('plus'); ok((await st()).ov === '', P('+ 로 도감을 덮는다'));
  await press('minus'); ok((await st()).ov === 'how', P('− 로 놀이법'));
  await press('B'); ok((await st()).ov === '', P('B 로 창을 닫는다'));

  // ---------- 헛불 ----------
  const plan = await page.evaluate(() => { const { G, D, DR } = window.__dr, T = G.R.T; return T.orders.map(o => ({ id: o.id, want: o.want, steps: DR.steps(D, o.want, { base: Object.assign({}, T.base), stock: Object.assign({}, T.stock) }).map(r => ({ ins: r.ins, at: r.at })) })); });
  const first = plan[0].steps[0], wrongAt = await page.evaluate(([ins, at]) => { const { G, D, DR } = window.__dr; for (let f = 0; f < D.fur.length; f++) if (f !== at && !D.rec.some(r => r.at === f && r.ins.some(i => ins.includes(i)))) return f; return -1; }, [first.ins, first.at]);
  if (wrongAt >= 0) {
    for (const i of first.ins) await tap('m' + i);
    const f0 = (await st()).fuel; await tap('f' + wrongAt);
    const fl = await felt();
    ok((await st()).fuel === f0 - 1 && /헛불/.test(await page.textContent('#msgRes')), P('틀린 화로에 넣으면 헛불'));
    ok(fl.includes('fizz') && !fl.includes('forge'), P('헛불의 떨림은 지었을 때와 다르다'));
  }

  // ---------- 첫날을 컨트롤러만으로 ----------
  let forged = 0, paid = 0; const all = [];
  for (const o of plan) {
    const steps = await page.evaluate(want => { const { G, D, DR } = window.__dr, T = G.R.T; return DR.steps(D, want, { base: Object.assign({}, T.base), stock: Object.assign({}, T.stock) }).map(r => ({ ins: r.ins, at: r.at })); }, o.want);
    for (const r of steps) {
      for (const i of r.ins) ok(await tap('m' + i), P('재료에 닿는다'));
      ok(await tap('f' + r.at), P('화로에 닿는다'));
      const ff = await felt(); if (ff.includes('forge')) forged++; else if (process.env.DBG) console.log(kind, '안 지어짐', JSON.stringify(r), ff.join(' '), await page.textContent('#msgRes'));
    }
    ok(await tap('m' + o.want), P('산물에 닿는다')); await felt();
    ok(await tap('o' + o.id), P('주문서에 닿는다'));
    const fl = await felt(); all.push(...fl); if (fl.includes('coin') && fl.includes('page')) paid++; else if (process.env.DBG) console.log(kind, '안 내줌', o.id, fl.join(' '), await page.textContent('#msgRes'), JSON.stringify(await st()));
  }
  ok(forged >= 3, P(`지을 때마다 불 · 솥의 떨림(${forged})`));
  ok(paid === plan.length, P(`내줄 때마다 종이 · 엽전의 떨림(${paid} / ${plan.length})`));
  await page.waitForFunction(() => !document.getElementById('ov').hidden, null, { timeout: 5000 });
  s = await st(); ok(s.ov === 'day' && s.done === s.n, P('주문서를 다 내면 하루가 닫힌다'));
  all.push(...await felt()); ok(all.includes('rim'), P('하루를 닫는 떨림'));
  ok((await cur()) === 'anext', P('마감 창에서는 「다음 날」을 짚는다'));
  await press('B'); ok((await st()).ov === 'day', P('마감 창은 B 로 닫히지 않는다'));
  await press('A'); s = await st(); ok(s.d === 1 && s.ov === '', P('A 로 다음 날'));

  // ---------- 오늘 끝내기 · A B 바꾸기 ----------
  await press('X'); ok(/한 번 더/.test(await page.textContent('#btnEnd')), P('X 로 오늘 끝내기를 묻는다'));
  await page.evaluate(() => document.querySelector('[data-act="quit"]').click());
  await go('aswap'); await press('A');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('danro.v1')).aBelow === true) && /아래쪽/.test(await page.textContent('#padNote')), P('A · B 바꾸기가 저장되고 안내가 바뀐다'));
  await hold(0, true); await step(20); await hold(0, false); await step(20);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('danro.v1')).aBelow === false), P('바꾼 뒤에는 아래쪽 단추가 A'));

  // ---------- 진동 켬 · 끔 ----------
  await go('abuzz'); await press('A');
  ok((await page.textContent('#btnBuzz')) === '진동 끔' && await page.evaluate(() => JU.still === true && JSON.parse(localStorage.getItem('danro.v1')).buzz === false), P('진동 끄기가 저장된다'));
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; window.__dr.SFX.ok(); JU.touch(JU.FEEL.gong); JU.fast = true; return got.length; }) === 0, P('진동을 끄면 떨지 않는다'));
  await press('A');
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; JU.muted = true; window.__dr.SFX.pick(true); JU.fast = true; return got.length; }) === 1, P('다시 켜면 소리를 꺼도 떤다'));
  await page.evaluate(() => { window.__pads = []; }); await step(20);
  ok(!(await page.evaluate(() => document.body.classList.contains('padon'))), P('컨트롤러를 빼면 글쇠 표시로 돌아간다'));
  // 저장된 「진동 끔」을 새로 연 쪽이 읽는가(같은 쪽을 다시 읽으면 브라우저가 저장을 아직 안 내려 쓴 때가 있어 새 쪽에 값을 넣고 연다)
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await p2.addInitScript(store => localStorage.setItem('danro.v1', JSON.stringify(store)), Object.assign({}, SEEN, { buzz: false }));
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
