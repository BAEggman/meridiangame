// 원님 재판 컨트롤러 검사: 가짜 컨트롤러로 하루를 끝까지 본다(연출 끔 · 북 박은 검사가 준다).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'];

async function run(browser, kind, id, di) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  // 어느 패드든 자리로 읽는다(닌텐도 자리). 엑스박스 이름의 패드로 도는 판은 예전 판이 남긴 기록으로 시작한다:
  // 패드 이름을 보고 뒤집어 읽던 때의 padSwap 은 버려지고, 오른쪽 단추가 그대로 A 여야 한다.
  const xbox = /xbox/i.test(id);
  if (xbox) await page.addInitScript(() => { if (!localStorage.getItem('jaepan.v1')) localStorage.setItem('jaepan.v1', JSON.stringify({ padSwap: true })); });
  await page.goto('file://' + PAGE + '?fast=1&seed=37');
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y
  const BTN = Object.assign({ L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 }, { A: 1, B: 0, X: 3, Y: 2 });
  let presses = 0;
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const raw = async i => { await hold(i, true); await step(20); await hold(i, false); await step(20); };
  const press = async k => { presses++; await raw(BTN[k]); };
  const cur = () => page.evaluate(() => PD.key);
  const st = () => page.evaluate(() => {
    const W = window.WONNIM, G = W.G, S = G.S; if (!S) return null; const c = S.cur, day = W.D.days[S.di];
    return { phase: S.phase, busy: G.busy, run: G.run, di: S.di, pos: S.pos, coins: S.coins, anger: S.anger, streak: S.streak, cd: G.cd, n: day.yard.length,
      x: c && c.x, rival: c && c.rival, flip: c && c.flip, nclue: c ? c.clues.length : 0, shown: c && c.shown, duel: c ? c.duel.map(s => s.own) : [], at: c && c.at, left: c && c.left, helped: c && c.helped, hits: c && c.hits };
  });
  const none = () => page.evaluate(() => window.WONNIM.G.S === null);
  const ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : window.WONNIM.G.ovId);
  const beat = () => page.evaluate(() => { window.WONNIM.beat(); });
  const idle = async () => { await page.waitForFunction(() => !window.WONNIM.G.busy); await step(20); };
  const sideOf = (s, own) => (own === 'x') !== s.flip ? 'L' : 'R';            // 그 임자가 선 쪽
  // 지금 자리에서 방향 단추만으로 갈 수 있는 자리마다 가장 짧은 길(방향 번호들)
  const paths = () => page.evaluate(() => {
    const start = PD.key, cx = PD.cx, pt = PD.pt, last = Object.assign({}, PD.last), tops = [];
    document.querySelectorAll('*').forEach(e => { if (e.scrollTop || e.scrollLeft) tops.push([e, e.scrollTop, e.scrollLeft]); });
    const seen = { [start]: [] }, q = [start];
    while (q.length) {
      const k = q.shift();
      for (const d of [1, 2, 3, 4]) {
        PD.key = k; const el = PD.cur(); if (!el) continue; PD.set(el);
        if (!PD.move(d)) continue;
        if (!(PD.key in seen)) { seen[PD.key] = seen[k].concat(d); q.push(PD.key); }
      }
    }
    PD.key = start; const el = PD.cur(); if (el) PD.set(el); PD.cx = cx; PD.pt = pt; PD.last = last;
    document.querySelectorAll('*').forEach(e => { if (e.scrollTop || e.scrollLeft) { e.scrollTop = 0; e.scrollLeft = 0; } }); tops.forEach(([e, t, l]) => { e.scrollTop = t; e.scrollLeft = l; });
    const all = Array.from(PD.cfg.root().querySelectorAll('button,[data-pad]')).filter(b => !b.disabled && b.offsetParent !== null).map(b => b.id ? '#' + b.id : b.dataset.k || '').filter(Boolean);
    return { seen, all };
  });
  // 짚은 자리를 key 로 옮긴다. 한 번 누를 때마다 길을 다시 잰다(위아래로 갈 때 세로줄을 기억하기 때문). 누른 횟수를 돌려준다
  const go = async key => {
    for (let k = 0; k < 40; k++) {
      if (await cur() === key) return k;
      const p = (await paths()).seen[key]; if (!p || !p.length) return -1;
      await press(DIRS[p[0]]);
    }
    return -1;
  };
  const reach = async msg => { const r = await paths(); const lost = r.all.filter(k => !(k in r.seen)); ok(r.all.length > 0 && lost.length === 0, P(`${msg}: 보이는 단추 ${r.all.length}개에 모두 갈 수 있다${lost.length ? ' · 못 감 ' + lost.join(' ') : ''}`)); return r; };

  // ---------- 연결 ----------
  ok(/연결한 뒤/.test(await page.$eval('#padNote', e => e.textContent)) && !(await page.$eval('body', e => e.classList.contains('padon'))), P('컨트롤러가 없을 때의 안내'));
  ok(await page.$eval('[data-k="swap"]', e => getComputedStyle(e).display === 'none'), P('컨트롤러가 없으면 A · B 바꾸기 단추는 안 보인다'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20);      // 누른 채로 몇 번 더 읽어도 시작되지 않아야 한다
  ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'day0' && await none() && await ovId() === '', P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 첫째 날을 짚는다'));
  await hold(BTN.A, false); await step(20);
  ok(/A<\/b> 지목/.test(await page.$eval('#padNote', e => e.innerHTML)) && /ZL/.test(await page.$eval('#padNote', e => e.textContent)) && (await page.$$('.padc')).length === 1, P('안내가 바뀌고 짚은 자리가 하나 보인다'));
  ok(/지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽'));

  // ---------- 처음 화면 ----------
  await reach('처음 화면');
  await press('right'); ok(await cur() === 'bk0', P('오른쪽: 그 날의 족보 단추'));
  await press('left'); ok(await cur() === 'day0', P('왼쪽: 돌아온다'));
  await press('down'); const under = await cur(); ok(/^day[1-7]$/.test(under), P(`아래: 아래 줄의 날 (${under})`));
  for (const k of ['L', 'R', 'ZL', 'ZR', 'plus', 'Y', 'B']) await press(k);
  ok(await cur() === under && await none() && await ovId() === '', P('처음 화면에서 L · R · ZL · ZR · + · Y · B 는 아무 일도 없다'));
  // 누른 채로 있으면 잠깐 뒤부터 이어서 옮겨 간다
  await go('day0');
  await hold(BTN.down, true); await step(20); const k1 = await cur(); await step(200); const k2 = await cur(); await step(200); const k3 = await cur(); await hold(BTN.down, false); await step(20);
  ok(k1 === under && k2 === under && k3 !== under && /^day/.test(k3), P(`누르고 있으면 잠깐 뒤부터 이어서 옮긴다 (${k1} ${k2} ${k3})`));
  // 스틱으로도 옮긴다
  await go('day0');
  await page.evaluate(() => { window.__pads[0].axes[1] = .9; }); await step(20); await page.evaluate(() => { window.__pads[0].axes[1] = 0; }); await step(20);
  ok(await cur() === under, P('스틱 아래'));
  // 놀이법
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close', P('− 로 놀이법 · 알겠다 단추를 짚는다'));
  await reach('놀이법 창');
  ok(await page.$eval('#ovBody .padonly', e => getComputedStyle(e).display !== 'none'), P('컨트롤러가 잡히면 놀이법에 컨트롤러 줄이 보인다'));
  await press('down'); await press('down'); ok(await ovId() === 'how', P('창 안에서 아래를 눌러도 창은 그대로'));
  await press('B'); ok(await ovId() === '' && await cur() === under, P('B 로 창을 닫으면 짚던 날로 돌아온다'));
  await press('minus'); await press('minus'); ok(await ovId() === '' && await cur() === under, P('− 를 다시 누르면 놀이법이 닫힌다'));
  // 빠르기 단추
  ok(await go('#btnPace') > 0, P('빠르기 단추까지 간다')); await press('A'); await press('A'); await press('A');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('jaepan.v1')).pace === 'mid') && await cur() === '#btnPace', P('A 로 빠르기를 세 번 바꾸면 다시 보통 · 짚은 자리 그대로'));
  // 처음 화면의 족보
  ok(await go('bk' + di) > 0, P('그 날의 족보 단추까지 간다')); await press('A');
  ok(await ovId() === 'book' && await cur() === 'close' && !(await page.$('#ovBody .fine.warn')), P('A 로 그 날의 족보를 편다(거저) · 덮기를 짚는다'));
  await press('up'); await press('up'); await press('L'); await press('R'); ok(await ovId() === 'book', P('족보 안에서 방향 단추 · L · R 을 눌러도 창은 그대로'));
  await press('B'); ok(await ovId() === '' && await cur() === 'bk' + di, P('B 로 덮으면 짚던 자리 그대로'));

  // ---------- 하루 시작 ----------
  await press('left'); ok(await cur() === 'day' + di, P('왼쪽: 그 날'));
  await press('B'); ok(await none(), P(xbox ? '엑스박스 이름의 패드도 자리로 읽는다: 아래 단추는 A 가 아니다' : '아래 단추는 A 가 아니다'));
  await press('A');
  ok(await ovId() === 'intro' && await cur() === 'open' && !(await st()).run && (await st()).di === di, P('A 로 날을 고르면 시작 창 · 「재판을 연다」를 짚는다'));
  await reach('시작 창');
  await press('B'); ok(await ovId() === '' && await st() === null && await cur() === 'day' + di, P('B 로 돌아가면 처음 화면의 짚던 자리로')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'open', P('다시 고르면 시작 창'));
  await press('plus'); ok(await ovId() === 'book' && await cur() === 'close', P('+ 로 족보 먼저 보기'));
  await press('plus'); ok(await ovId() === 'intro' && await cur() === 'open', P('+ 를 다시 누르면 덮고 시작 창으로 · 「재판을 연다」를 짚는다'));
  await press('A'); await idle();
  let s = await st();
  ok(s && s.run && s.phase === 'hear' && s.pos === 0 && await ovId() === '', P('A 로 재판을 연다'));
  ok(await cur() === 's0', P('첫 사건: 마당의 첫 피고를 짚는다'));
  const R0 = await reach('고변 화면');
  ok(Array.from({ length: s.n }, (_, i) => 's' + i).every(k => k in R0.seen), P(`피고 ${s.n}명에게 모두 갈 수 있다`));

  // ---------- 마당에서 ----------
  await press('right'); ok(await cur() === 's1', P('오른쪽: 옆 피고')); await press('left'); ok(await cur() === 's0', P('왼쪽: 돌아온다'));
  await press('left'); const wrapTo = await cur(); ok(/^s\d+$/.test(wrapTo) && wrapTo !== 's0', P(`줄의 왼쪽 끝에서 왼쪽을 누르면 그 줄의 오른쪽 끝으로 넘어간다 (${wrapTo})`)); await press('right'); ok(await cur() === 's0', P('오른쪽 끝에서 다시 처음으로'));
  await press('down'); const dn = await cur(); ok(/^s\d+$/.test(dn) && dn !== 's0', P(`아래: 아래 줄의 피고 (${dn})`)); await press('up'); ok(await cur() === 's0', P('위: 돌아온다'));
  for (const k of ['L', 'R', 'ZL', 'ZR', 'B']) await press(k);
  ok((await st()).phase === 'hear' && (await st()).pos === 0 && await cur() === 's0', P('고변을 듣는 동안 L · R · ZL · ZR · B 는 아무 일도 없다'));
  await press('minus'); ok(await ovId() === 'how', P('놀이 중에도 − 로 놀이법')); await press('B'); ok(await ovId() === '' && await cur() === 's0', P('B 로 닫으면 짚던 피고'));
  ok(await go('#btnQuit') > 0, P('그만 단추까지 간다')); await press('A'); ok(await ovId() === 'quit' && await cur() === 'close', P('A 로 그만둘지 묻는 창 · 「계속 본다」를 짚는다')); await reach('그만 창');
  await press('B'); ok(await ovId() === '' && (await st()).phase === 'hear' && await cur() === '#btnQuit', P('B 로 돌아온다'));
  ok(await go('#btnMore') >= 0, P('더 듣는다 단추까지 간다'));
  ok(await go('s0') >= 0, P('다시 마당의 첫 피고로'));

  // ---------- 하루를 컨트롤러만으로 ----------
  const p0 = presses; let cases = 0, moreDone = false, bookDone = false, wrongDone = false, badSort = false, lateDone = false, dpadSort = false, sorts = 0, wins = 0;
  for (let g = 0; g < 8; g++) {
    s = await st(); if (!s || s.phase !== 'hear') break;
    ok(/^s\d+$/.test(await cur()) && (await page.$$('.padc')).length === 1, P(`사건 ${g + 1}: 새 사건이 오면 피고를 짚고 있다`));
    if (g === 0) {
      // Y 로 더 듣는다 · + 로 족보
      if (s.nclue > 1) {
        const k0 = await cur(); await press('Y');
        ok((await st()).shown === 2 && await cur() === k0, P('Y 로 한 마디 더 듣는다 · 짚은 자리 그대로')); moreDone = true;
        await press('Y'); ok((await st()).shown === 2 && await page.$eval('#msg', e => e.classList.contains('warn')), P('Y 를 또 누르면 더 들을 말이 없다고 알려 준다'));
      }
      const k1 = await cur(); await press('plus');
      ok(await ovId() === 'book' && (await st()).helped && await cur() === 'close' && !!(await page.$('#ovBody .fine.warn')), P('+ 로 족보: 이 사건은 덤과 연승에서 빠진다고 적혀 있다'));
      await press('plus'); ok(await ovId() === '' && await cur() === k1, P('+ 를 다시 누르면 덮고 짚던 피고로 돌아온다')); bookDone = true;
    }
    if (g === 1) {
      // 엉뚱한 피고를 지목한다 → 되짚기 → A 로 넘어간다
      const w = (s.x + 1) % s.n, a0 = s.anger;
      ok(await go('s' + w) >= 0, P('다른 피고까지 간다')); await press('A'); await idle();
      const s2 = await st();
      ok(s2.phase === 'review' && s2.anger === a0 + 1 && await cur() === '#btnAck', P('잘못 지목하면 되짚기 · 「알겠다」를 짚는다')); wrongDone = true;
      await reach('되짚기');
      for (const k of ['L', 'R', 'B', 'Y']) await press(k);
      ok((await st()).phase === 'review' && (await st()).pos === s.pos, P('되짚는 동안 L · R · B · Y 는 아무 일도 없다'));
      await press('A'); await idle(); cases++; continue;
    }
    ok(await go('s' + s.x) >= 0, P('범인의 호패까지 갈 수 있다')); await press('A'); await idle();
    s = await st();
    ok(s.phase === 'duel' && s.duel.length > 0 && s.cd, P('A 로 지목하면 대질이 시작된다'));
    ok((await page.$$('.padc')).length === 0 && await cur() === '', P('대질에서는 처음에 아무 단추도 짚지 않는다(A 를 눌러도 아무 일 없다)'));
    await press('A'); await press('Y'); ok((await st()).at === 0 && (await st()).phase === 'duel', P('대질에서 A · Y 는 아무 일도 없다'));
    if (g === 0) {
      await press('plus'); ok(await ovId() === '' && await page.$eval('#msg', e => e.classList.contains('warn')), P('대질 중에는 + 로 족보를 못 편다'));
      await press('minus'); ok(await ovId() === 'how', P('대질 중에도 − 로 놀이법')); const l0 = (await st()).left; await beat(); await beat();
      ok((await st()).left === l0, P('창이 떠 있는 동안에는 북이 박을 세지 않는다')); await press('B'); ok(await ovId() === '', P('B 로 닫는다'));
    }
    if (g === 2) {
      // 일부러 반대쪽으로 보낸다 → 되짚기
      const wrong = sideOf(s, s.duel[0]) === 'L' ? 'R' : 'L'; await press(wrong); await idle();
      ok((await st()).phase === 'review' && await cur() === '#btnAck', P('증언을 잘못 가르면 되짚기 · 「알겠다」를 짚는다')); badSort = true;
      await press('A'); await idle(); cases++; continue;
    }
    if (g === 4) {
      // 가만히 있으면 북이 다 가서 진다
      for (let b = 0; b < 12 && (await st()).phase === 'duel'; b++) await beat();
      await idle();
      ok((await st()).phase === 'review' && await cur() === '#btnAck', P('북이 다 갈 때까지 못 가르면 되짚기')); lateDone = true;
      await press('A'); await idle(); cases++; continue;
    }
    for (let k = 0; k < 4; k++) {
      s = await st(); if (s.phase !== 'duel') break;
      const side = sideOf(s, s.duel[s.at]), at = s.at;
      if (g === 3 && k === 0) {
        // 방향 단추로 패를 짚고 A 로 보내도 된다
        await press('down'); ok(await go('#btn' + side) >= 0, P('방향 단추로 양쪽 패까지 갈 수 있다'));
        const other = side === 'L' ? 'R' : 'L'; await press(side === 'L' ? 'right' : 'left'); ok(await cur() === '#btn' + other, P('왼쪽 · 오른쪽으로 두 패 사이를 옮긴다')); await press(side === 'L' ? 'left' : 'right');
        await press('A'); dpadSort = true;
      } else await press(side === 'L' ? (sorts % 2 ? 'ZL' : 'L') : (sorts % 2 ? 'ZR' : 'R'));
      await idle(); sorts++;
      const s2 = await st();
      ok(s2.phase !== 'review' && (s2.phase !== 'duel' || s2.at === at + 1 || s2.pos !== s.pos), P(`사건 ${g + 1}: ${side} 쪽으로 바르게 갈랐다`));
    }
    wins++; cases++;
    if (await ovId() === 'end') break;
  }
  await page.waitForFunction(() => window.WONNIM.G.ovId === 'end' && !window.WONNIM.G.busy); await step(20);
  const res = await page.evaluate(() => JP.result(window.WONNIM.G.S));
  ok(cases === 8 && res.tried === 8 && res.right === 7 && res.wrong === 1 && res.won === 5 && res.lostDuel === 2 && res.helped === 1 && wins === 5, P(`하루를 컨트롤러만으로 봤다 (지목 ${res.right} · 오판 ${res.wrong} · 대질 이김 ${res.won} · 짐 ${res.lostDuel})`));
  ok(moreDone && bookDone && wrongDone && badSort && lateDone && dpadSort, P('더 듣기 · 족보 · 오판 · 잘못 가르기 · 늦기 · 방향 단추로 가르기를 다 거쳤다'));
  ok(await cur() === 'again', P('하루 마감: 한 번 더 단추를 짚는다'));
  await reach('하루 마감 창');
  console.log(`  ${kind}: ${cases}건 · 한 건에 평균 ${((presses - p0) / cases).toFixed(1)}번 누름 · 고변 화면에서 가장 먼 단추까지 ${Math.max(...Object.values(R0.seen).map(p => p.length))}번`);
  await press('B'); ok(await ovId() === 'end', P('B 로는 하루 마감 창이 안 닫힌다'));
  for (const k of ['L', 'R', 'plus', 'Y']) await press(k);
  ok(await ovId() === 'end', P('하루 마감 창에서 L · R · + · Y 는 아무 일도 없다'));
  ok(await go('home') >= 0, P('날 고르기 단추까지 간다')); await press('A');
  ok(await none() && !(await page.$eval('#scrTitle', e => e.hidden)) && /^day/.test(await cur()), P('A 로 처음 화면 · 날을 짚는다'));
  // A · B 바꾸기
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A');
  ok(await page.evaluate(() => { const r = JSON.parse(localStorage.getItem('jaepan.v1')); return r.aBelow === true && !('padSwap' in r); }) && /지금은 아래쪽 단추가 A, 오른쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('A · B 를 뒤집으면 저장되고 안내가 바뀐다 · 예전 기록의 padSwap 은 남지 않는다'));
  await press('A'); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('jaepan.v1')).aBelow === true), P('뒤집은 뒤에는 오른쪽 단추가 A 가 아니다'));
  await press('B'); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('jaepan.v1')).aBelow === false) && /지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await page.$eval('#padNote', e => e.textContent)), P('뒤집은 뒤에는 아래쪽 단추가 A: 다시 누르면 닌텐도 자리로 돌아온다'));
  // 뽑으면 표시가 사라진다
  await page.evaluate(() => { window.__pads = []; }); await step(20);
  ok(!(await page.$eval('body', e => e.classList.contains('padon'))) && (await page.$$('.padc')).length === 0, P('컨트롤러를 뽑으면 짚은 자리 표시가 사라진다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desktop', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 7);
  await run(browser, 'phone', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 4);
  await run(browser, 'xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 0);
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
