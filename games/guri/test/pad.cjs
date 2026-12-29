// 구리 사람 컨트롤러 검사: 가짜 컨트롤러로 한 문제를 끝까지 푼다(연출 끔).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'];

async function run(browser, kind, id, exam) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  const KEY = 'guri.v1';
  // 연습을 마친 사람으로 연다(처음 들어온 사람은 맨 끝에서 따로 본다): 한 번 열어 저장을 넣고 다시 연다
  await page.goto('file://' + PAGE + '?fast=1&seed=37'); await page.waitForFunction(() => window.GURI && GURI.G.P); await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ prac: true, pdone: true })), KEY);
  await page.goto('file://' + PAGE + '?fast=1&seed=37');
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y. 패드 이름과 상관없다
  const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
  let presses = 0;
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async (...ks) => { for (const k of ks) { presses++; await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); } };
  const cur = () => page.evaluate(() => PD.key);
  const T = sel => page.$eval(sel, e => e.textContent);
  const st = () => page.evaluate(() => { const { G, D, GU } = GURI, c = G.cur; if (!G.P) return null; return { t: G.t, phase: G.phase, run: G.run, ended: G.ended, tries: G.tries, miss: G.miss, helps: G.helps, secret: G.P.secret, pool: G.P.pool, out: Object.keys(G.out).map(Number), wrong: Object.keys(G.wrong).map(Number), prac: !!G.prac, log: G.log.length, cands: GU.cands(G.P, G.log, false), cur: c && { f: c.f, left: c.left, opened: c.opened }, ans: G.ans && { f: G.ans.f, taps: G.ans.taps, show: G.ans.guide || G.ans.help, at: D.F[G.ans.f].p.map(i => 'n' + G.ans.tray.indexOf(i)) } }; });
  const none = () => page.evaluate(() => GURI.G.P === null);
  const ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : GURI.G.ovId);
  const ring = () => page.evaluate(() => { const e = document.querySelectorAll('.padc'); return { n: e.length, seen: Array.from(e).some(x => { const c = getComputedStyle(x); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0; }) }; });
  const inView = () => page.evaluate(() => { const e = document.querySelector('.padc'); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1; });
  // 지금 자리에서 방향 단추만으로 갈 수 있는 자리마다 가장 짧은 길. 실제로 눌러서가 아니라 옮기는 셈만 돌려 본다
  const paths = () => page.evaluate(() => {
    const start = PD.key, cx = PD.cx, pt = PD.pt, last = Object.assign({}, PD.last), moved = document.body.classList.contains('padmoved'), tops = [];
    document.querySelectorAll('*').forEach(e => { if (e.scrollTop || e.scrollLeft) tops.push([e, e.scrollTop, e.scrollLeft]); });
    const seen = { [start]: [] }, q = [start];
    const go = d => { const to = PD.cfg.dir ? PD.cfg.dir(d, PD.cur()) : null; if (to) { PD.set(to); return true; } return PD.move(d); };
    document.body.classList.add('padmoved');
    while (q.length) {
      const k = q.shift();
      for (const d of [1, 2, 3, 4]) { PD.key = k; const el = PD.cur(); if (k && !el) continue; if (el) PD.set(el); if (!go(d)) continue; if (!(PD.key in seen)) { seen[PD.key] = seen[k].concat(d); q.push(PD.key); } }
    }
    document.body.classList.toggle('padmoved', moved);
    PD.key = start; const el = PD.cur(); if (el) PD.set(el); PD.cx = cx; PD.pt = pt; PD.last = last;
    document.querySelectorAll('*').forEach(e => { if (e.scrollTop || e.scrollLeft) { e.scrollTop = 0; e.scrollLeft = 0; } }); tops.forEach(([e, t, l]) => { e.scrollTop = t; e.scrollLeft = l; });
    const all = Array.from(PD.cfg.root().querySelectorAll('button,[data-pad]')).filter(b => !b.disabled && b.offsetParent !== null).map(b => b.id ? '#' + b.id : b.dataset.k || '').filter(Boolean);
    return { seen, all };
  });
  const go = async key => { for (let k = 0; k < 40; k++) { if (await cur() === key) return k; const p = (await paths()).seen[key]; if (!p || !p.length) return -1; await press(DIRS[p[0]]); } return -1; };
  const reach = async (msg, own = []) => { const r = await paths(), lost = r.all.filter(k => !(k in r.seen) && !own.includes(k)); ok(r.all.length > 0 && lost.length === 0, P(`${msg}: 보이는 단추 ${r.all.length}개에 모두 갈 수 있다${lost.length ? ' · 못 감 ' + lost.join(' ') : ''}`)); return r; };
  const idle = async () => { await page.waitForFunction(() => !GURI.G.busy); await step(20); };
  const first = 'x' + exam;

  // ---------- 연결 · 처음 화면 ----------
  ok(/연결한 뒤/.test(await T('#padNote')) && !(await page.$eval('body', e => e.classList.contains('padon'))) && await page.$eval('[data-k="swap"]', e => getComputedStyle(e).display === 'none'), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20);
  ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'xeum' && await none(), P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 첫 시험을 짚는다')); await hold(BTN.A, false); await step(20);
  ok(/지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await T('#padNote')), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽'));
  await reach('처음 화면'); await press('L', 'R', 'ZL', 'ZR', 'X', 'Y', 'B'); ok(await none() && await ovId() === '' && await cur() === 'xeum', P('처음 화면에서 L · R · ZL · ZR · X · Y · B 는 아무 일도 없다'));
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close' && await page.$eval('#ovBody .padonly', e => getComputedStyle(e).display !== 'none'), P('− 로 놀이법 · 컨트롤러 줄이 보인다')); await reach('놀이법'); await press('minus'); ok(await ovId() === '' && await cur() === 'xeum', P('− 를 다시 누르면 닫히고 짚던 자리로'));
  const tab = () => page.$eval('#ovBody .tabs .on', b => b.dataset.tab); await press('plus'); ok(await ovId() === 'table' && await cur() === 'close' && await tab() === 'yin', P('+ 로 처방 표')); await press('R'); ok(await tab() === 'yang', P('표에서 R 은 양경')); await reach('처방 표'); await press('L'); ok(await tab() === 'yin', P('표에서 L 은 음경')); await press('B'); ok(await ovId() === '' && await cur() === 'xeum', P('B 로 덮는다'));
  ok(await go(first) >= 0 && await inView(), P('볼 시험까지 간다')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('A 로 시험을 고르면 여는 창')); await reach('여는 창'); await press('B'); ok(await ovId() === '' && await st() === null && await cur() === first, P('B 로 돌아가면 처음 화면의 짚던 자리로')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 고르면 여는 창'));
  await press('plus'); ok(await ovId() === 'table', P('+ 로 표 먼저 보기')); await press('plus'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 누르면 여는 창으로')); await press('A'); await idle(); let s = await st(); ok(s.run && s.t === 0 && !s.helps, P('A 로 시작한다 · 열기 전에 본 표는 도움으로 안 센다'));

  // ---------- 공책에서 처방 고르기 ----------
  const base = s.pool[0], at = i => 'f' + i, rows = s.pool.length / 6; ok(/^f\d+$/.test(await cur()), P('공책의 처방을 짚고 있다 ' + await cur())); ok(await go(at(base)) >= 0, P('첫 처방까지 간다')); await reach('첫 차례', ['htable', 'hhow']); ok((await page.$$eval('kbd.padonly', e => e.filter(k => k.offsetParent).length)) > 0 && (await page.$$eval('kbd.keyonly', e => e.filter(k => k.offsetParent).length)) === 0, P('컨트롤러가 잡히면 글쇠 표시가 단추 표시로 바뀐다'));
  await press('right'); ok(await cur() === at(base + 2) && (await ring()).seen && await inView(), P('오른쪽: 옆 칸 · 테가 보인다')); await press('down'); ok(await cur() === at(base + 3), P('아래: 승격 줄')); await press('left'); await press('left'); ok(await cur() === at(base + 11), P('왼쪽 끝에서는 오른쪽 끝으로 돈다')); await press('right'); ok(await cur() === at(base + 1), P('다시 돌아온다'));
  await press('Y'); s = await st(); ok(s.out.includes(base + 1) && await cur() === at(base + 1), P('Y 로 지운다')); await press('Y'); s = await st(); ok(!s.out.includes(base + 1), P('Y 로 되살린다'));
  await press('X', 'ZR', 'L', 'B'); s = await st(); ok(s.phase === 'idle' && !s.cur && s.t === 0 && !s.helps && s.tries === 2 && s.log === 0, P('아직 할 수 없는 단추는 아무 일도 없다'));
  await press('A'); s = await st(); ok(s.phase === 'idle' && s.cur && s.cur.f === base + 1 && s.log === 0 && /^t\d$/.test(await cur()) && await inView(), P('A 로 시험 처방을 올리면 대롱을 짚는다(아직 아무것도 안 썼다) ' + await cur())); await reach('시험 처방을 올림', ['htable', 'hhow', 'hquit']);
  await press('L'); ok(/^f\d+$/.test(await cur()), P('L 로 공책으로')); await press('L'); ok(/^t\d$/.test(await cur()), P('L 로 다시 대롱으로'));
  await press('B'); s = await st(); ok(!s.cur && s.phase === 'idle' && await cur() === at(base + 1), P('B 로 내리면 그 처방으로 돌아온다'));
  await press('R'); s = await st(); ok(s.phase === 'pick' && /^f\d+$/.test(await cur()), P('R 로 답안 내기: 공책에서 고른다')); await reach('답안 고르기', ['htable', 'hhow', 'hquit']); await press('B'); ok((await st()).phase === 'idle', P('B 로 돌아간다'));
  await press('R'); await go(at(base + 1)); await press('A'); s = await st(); ok(s.phase === 'aim' && s.ans && s.ans.f === base + 1 && /^n\d$/.test(await cur()), P('답안 처방을 고르면 이름판')); await reach('이름판', ['htable', 'hhow', 'hquit', 'drop', 'shape']); await press('B'); ok((await st()).phase === 'pick', P('B 로 거두면 답안 고르기로')); await press('B'); s = await st(); ok(s.phase === 'idle' && s.tries === 2 && s.t === 0, P('한 번 더 B 로 질문하는 자리로(기회는 그대로)'));

  // ---------- 한 문제를 끝까지 ----------
  // 묻기: 처방을 올리고(A) 대롱을 연다(A)
  const ask = async (i, ks) => {
    ok(await go(at(i)) >= 0 && await inView(), P(`처방 ${i} 까지 간다`)); await press('A'); let q = await st(); if (!q.cur || q.cur.f !== i) return ok(false, P(`처방 ${i} 를 못 올렸다`));
    for (const k of ks) { if (!(await st()).cur.left) break; ok(await go('t' + k) >= 0 && await inView(), P(`대롱 ${k} 까지 간다`)); await press('A'); await idle(); }
  };
  // 답안: R · 처방 · 네 혈(bend 째는 일부러 다른 혈)
  const cast = async (i, bend) => {
    await press('R'); { const ph = (await st()).phase, g = await go(at(i)), v = await inView(); ok(ph === 'pick' && g >= 0 && v, P(`답안 처방 ${i} 까지 간다 ${ph} ${g} ${v} ${await cur()}`)); } await press('A'); let q = await st(); if (q.phase !== 'aim') return ok(false, P(`답안 ${i} 를 못 골랐다`));
    if (!q.ans.show) { await press('ZR'); ok((await st()).ans.show, P('ZR 로 네 혈 보기')); }
    for (let k = 0; k < 4; k++) { const want = bend === k ? 'n' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(j => !q.ans.at.includes('n' + j)) : q.ans.at[k]; ok(await go(want) >= 0 && await inView(), P(`이름 ${want} 까지 간다`)); await press('A'); } await idle(); return q;
  };
  const k0 = presses, a0 = s.pool.find(i => i !== s.secret && i !== base + 1); await ask(a0, [0]); s = await st(); ok(s.phase === 'open' && s.log === 1 && s.cur.f === a0 && s.cur.left === (exam === 'chwi' ? 2 : 1) && /^t\d$/.test(await cur()) && (await cur()) !== 't0' && await inView(), P('A 로 대롱을 연다 · 다음에 열 대롱을 짚는다 ' + await cur())); console.log(`  ${kind}: 질문 하나에 ${presses - k0}번 누름`); await reach('대롱을 연 뒤', ['htable', 'hhow', 'hquit', 'next']);
  await press('L'); ok(/^f\d+$/.test(await cur()), P('L 로 공책으로')); await press('Y'); s = await st(); const gone = s.out.length; await press('Y'); ok((await st()).out.length !== gone, P('대롱을 연 뒤에도 공책에 줄을 긋고 지운다')); await press('A'); ok((await st()).cur.f === a0, P('대롱을 연 뒤에는 그 차례의 처방을 못 바꾼다')); await press('L'); ok(/^t\d$/.test(await cur()), P('L 로 다시 대롱으로'));
  for (let q = 0; q < 3 && (await st()).cur.left; q++) { await press('A'); await idle(); } s = await st(); ok(s.log === (exam === 'chwi' ? 3 : 2) && await cur() === 'next', P('더 열 대롱이 없으면 차례 끝내기를 짚는다 ' + await cur())); await press('X'); await idle(); s = await st(); ok(s.t === 1 && s.phase === 'idle' && !s.cur && /^f\d+$/.test(await cur()), P('X 로 차례를 끝낸다'));
  await press('ZL'); ok(await page.evaluate(() => SH.on), P('ZL 로 힌트')); await press('B'); await page.waitForFunction(() => !SH.on); await step(20); s = await st(); ok(s.helps === 1 && /힌트대로 해 보자|후보가 하나 남았다/.test(await T('.bar .say')), P('B 로 그만 보면 물어볼 것이 남는다')); await reach('힌트 뒤', ['htable', 'hhow']);
  await press('plus'); ok(await ovId() === 'table', P('놀이 중에 + 로 처방 표')); await press('plus'); ok(await ovId() === '', P('+ 로 덮는다'));
  const wrong = s.cands.find(i => i !== s.secret); if (wrong !== undefined) { await cast(wrong); await page.waitForFunction(() => !GURI.G.busy && GURI.G.t === 2); await step(20); s = await st(); ok(s.tries === 1 && s.t === 2 && s.phase === 'idle' && s.wrong.includes(wrong), P('틀린 답안: 기회가 줄고 차례가 넘어간다')); }
  for (let guard = 0; guard < 4 && (await st()).run && (await st()).cands.length > 1; guard++) { const b = await page.evaluate(() => { const { G, GU } = GURI, b = GU.best(G.P, G.log, 1); return b && b.ks.length ? { f: b.f, k: b.ks[0] } : null; }); if (!b) break; await ask(b.f, [b.k]); await press('L'); await press('L'); for (let q = 0; q < 3 && (await st()).cur.left && /^t\d$/.test(await cur()); q++) { await press('A'); await idle(); } await press('X'); await idle(); }
  // 맞는 처방에 혈 하나를 일부러 틀린다: 추리 성공 · 배혈 재도전 · 틀린 혈만 다시
  s = await st(); if (s.run) { const q = await cast(s.secret, 1); await page.waitForFunction(() => GURI.G.phase === 'fix' && !GURI.G.busy); await step(20); s = await st(); ok(s.phase === 'fix' && s.ans.taps === 3 && /^n\d$/.test(await cur()), P('처방은 맞고 혈 하나가 틀리면 그 혈만 다시 짚는다')); await reach('배혈 재도전', ['htable', 'hhow', 'hquit', 'shape']); await press('B', 'X', 'R', 'Y'); ok((await st()).phase === 'fix' && (await st()).ans.taps === 3, P('고쳐 짚는 동안 B · X · R · Y 는 아무 일도 없다')); ok(await go(q.ans.at[1]) >= 0, P('맞는 혈까지 간다')); await press('A'); }
  await page.waitForFunction(() => GURI.G.ovId === 'end' && !GURI.G.busy); await step(20); ok(/맞혔다/.test(await T('#ovBody h2')), P('컨트롤러만으로 맞힌다'));
  ok(await cur() === 'again', P('끝 창: 새 문제를 짚는다')); await reach('끝 창'); await press('L', 'R', 'X', 'Y', 'B', 'plus', 'minus'); ok(await ovId() === 'end', P('끝 창에서 다른 단추는 아무 일도 없다'));
  ok(await go('home') >= 0, P('시험 고르기까지 간다')); await press('A'); ok(await none() && await cur() === first, P('처음 화면으로 · 마지막에 본 시험을 짚는다')); void rows;

  // ---------- A · B 바꾸기: 아래가 A ----------
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A'); ok(/지금은 아래쪽 단추가 A, 오른쪽이 B/.test(await T('#padNote')), P('뒤집으면 안내가 바뀐다'));
  await go('xyang'); await press('B'); ok(await ovId() === 'intro', P('이제 아래쪽 단추가 A')); await press('B'); await idle(); await press('B'); ok(!!(await st()).cur, P('시작하고 시험 처방을 올린다')); await press('A'); ok(!(await st()).cur, P('뒤집은 뒤의 B(오른쪽)로 내린다'));
  await press('minus'); ok(await ovId() === 'how', P('− 로 놀이법')); await press('A'); ok(await ovId() === '', P('뒤집은 뒤의 B 로 닫는다'));
  await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.aBelow = false; localStorage.setItem(k, JSON.stringify(d)); GURI.db().aBelow = false; }, KEY);

  // ---------- 처음 들어온 사람의 연습도 컨트롤러로 ----------
  await page.evaluate(() => localStorage.clear()); await page.goto('file://' + PAGE + '?fast=1'); await plug(id); await step(20); await step(20); s = await st();
  ok(s.run && s.prac && await ovId() === '' && /^f\d+$/.test(await cur()), P('처음 들어오면 연습이 바로 열리고 공책을 짚는다')); await reach('연습 첫 화면', ['htable', 'hhow', 'hquit']);
  const LR = await page.evaluate(() => GURI.D.F.findIndex(f => f.m === 'LR' && f.g === 1)); await go(at(LR)); await press('A'); s = await st(); ok(s.cur && s.cur.f === LR && await cur() === 't0', P('연습: 肝 正格을 올리면 A 대롱을 짚는다')); await press('ZL'); ok(await page.evaluate(() => SH.on), P('연습에서도 ZL 로 힌트')); await press('B'); await page.waitForFunction(() => !SH.on); await step(20); s = await st(); ok(s.cur && s.cur.f === LR && s.log === 0 && await cur() === 't0', P('그만 보면 올려 둔 처방 그대로 A 대롱을 짚는다 ' + await cur()));
  await press('right'); await press('A'); await step(20); s = await st(); ok(s.log === 0 && await cur() === 't1', P('연습: 덜 고르게 나누는 대롱은 A 를 눌러도 안 열린다')); await press('left'); await press('A'); await idle(); s = await st(); ok(s.log === 1 && await cur() === 't1', P('연습: A 대롱을 열면 다음 대롱을 짚는다')); await press('X'); await idle(); ok((await st()).t === 0, P('연습: 하나 더 열기 전에는 X 로 차례가 안 끝난다'));
  await press('A'); await idle(); await press('X'); await page.waitForFunction(() => GURI.G.ovId === 'pq'); await step(20); ok(/^pq\d$/.test(await cur()), P('연습의 물음: 답 단추를 짚는다 ' + await cur())); await reach('연습의 물음'); await press('B'); ok(await ovId() === 'pq', P('그 물음은 B 로 안 닫힌다')); await press('A'); ok(await cur() === 'pqok', P('답하면 「해 본다」를 짚는다')); await press('A'); ok(await ovId() === '' && (await st()).t === 1, P('창이 닫히고 둘째 차례'));
  await page.evaluate(() => { window.__pads = []; }); await step(20); ok(!(await page.$eval('body', e => e.classList.contains('padon'))) && (await ring()).n === 0, P('컨트롤러를 뽑으면 짚은 자리 표시가 사라진다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(), PRO = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)';
  await Promise.all([['desktop', PRO, 'bok'], ['phone', PRO, 'chwi'], ['xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'eum']].map(a => run(browser, ...a).catch(e => { bad.push(a[0]); console.log(`  ✗ [${a[0]}] 멈춤: ` + String(e.stack || e).slice(0, 700)); })));
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
