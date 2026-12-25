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
  const st = () => page.evaluate(() => { const { G, D, GU } = GURI, c = G.cur; if (!G.P) return null; return { t: G.t, phase: G.phase, run: G.run, ended: G.ended, tries: G.tries, miss: G.miss, helps: G.helps, secret: G.P.secret, pool: G.P.pool, out: Object.keys(G.out).map(Number), log: G.log.length, cands: GU.cands(G.P, G.log, false), cur: c && { f: c.f, taps: c.taps, show: c.guide || c.help, left: c.left, opened: c.opened, at: D.F[c.f].p.map(i => 'n' + c.tray.indexOf(i)) } }; });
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
  const base = s.pool[0], at = i => 'f' + i, rows = s.pool.length / 6; ok(await cur() === at(base), P('첫 처방을 짚고 있다')); await reach('첫 차례', ['htable', 'hhow']); ok((await page.$$eval('kbd.padonly', e => e.filter(k => k.offsetParent).length)) > 0 && (await page.$$eval('kbd.keyonly', e => e.filter(k => k.offsetParent).length)) === 0, P('컨트롤러가 잡히면 글쇠 표시가 단추 표시로 바뀐다'));
  await press('right'); ok(await cur() === at(base + 2) && (await ring()).seen && await inView(), P('오른쪽: 옆 칸 · 테가 보인다')); await press('down'); ok(await cur() === at(base + 3), P('아래: 승격 줄')); await press('left'); await press('left'); ok(await cur() === at(base + 11), P('왼쪽 끝에서는 오른쪽 끝으로 돈다')); await press('right'); ok(await cur() === at(base + 1), P('다시 돌아온다'));
  await press('Y'); s = await st(); ok(s.out.includes(base + 1) && await cur() === at(base + 1), P('Y 로 지운다')); await press('Y'); s = await st(); ok(!s.out.includes(base + 1), P('Y 로 되살린다'));
  await press('X', 'R', 'ZL', 'ZR', 'L', 'B'); s = await st(); ok(s.phase === 'idle' && s.t === 0 && !s.helps && s.tries === 2, P('아직 할 수 없는 단추는 아무 일도 없다'));
  await press('A'); s = await st(); ok(s.phase === 'aim' && s.cur.f === base + 1 && /^n\d$/.test(await cur()), P('A 로 처방을 고르면 이름판')); await reach('이름판', ['htable', 'hhow', 'hquit', 'drop', 'shape']); await press('B'); s = await st(); ok(s.phase === 'idle' && await cur() === at(base + 1), P('B 로 거두면 그 처방으로 돌아온다'));

  // ---------- 한 문제를 끝까지 ----------
  const cast = async (i, bend) => {
    ok(await go(at(i)) >= 0 && await inView(), P(`처방 ${i} 까지 간다`)); await press('A'); let q = await st(); if (q.phase !== 'aim') return ok(false, P(`처방 ${i} 를 못 골랐다`));
    if (!q.cur.show) { await press('ZR'); ok((await st()).cur.show, P('ZR 로 네 혈 보기')); }
    for (let k = 0; k < 4; k++) { const want = bend === k ? 'n' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(j => !q.cur.at.includes('n' + j)) : q.cur.at[k]; ok(await go(want) >= 0 && await inView(), P(`이름 ${want} 까지 간다`)); await press('A'); } await idle();
  };
  const k0 = presses; await cast(s.pool.find(i => i !== s.secret && i !== base + 1), 3); s = await st(); ok(s.phase === 'open' && s.miss === 1 && s.cur.left === (exam === 'chwi' ? 2 : 1) && /^t\d$/.test(await cur()) && await inView(), P('침 넷을 놓으면 대롱을 짚는다')); console.log(`  ${kind}: 처방 하나에 ${presses - k0}번 누름`); await reach('대롱을 열 차례', ['htable', 'hhow', 'hquit', 'next']);
  await press('X'); s = await st(); ok(s.phase === 'open', P('대롱을 하나도 안 열면 X 도 안 듣는다')); await press('L'); ok(/^f\d+$/.test(await cur()), P('L 로 공책으로')); await press('Y'); s = await st(); const gone = s.out.length; await press('Y'); ok((await st()).out.length !== gone, P('대롱을 열 차례에도 공책을 지우고 되살린다')); await press('L'); ok(/^t\d$/.test(await cur()), P('L 로 다시 대롱으로'));
  const t0 = await cur(); await press('A'); await idle(); s = await st(); ok(s.log === 1 && (await cur()) !== t0, P('A 로 대롱을 연다 · 다음에 누를 데로 간다')); if (s.cur.left) { await press('A'); await idle(); s = await st(); ok(s.log === 2, P('이어서 또 연다')); } ok(await cur() === 'next', P('더 열 대롱이 없으면 차례 끝내기를 짚는다 ' + await cur())); await press('X'); await idle(); s = await st(); ok(s.t === 1 && s.phase === 'idle' && /^f\d+$/.test(await cur()), P('X 로 차례를 끝낸다'));
  await press('ZL'); s = await st(); ok(s.helps >= 1 && s.pool.every(i => s.out.includes(i) !== s.cands.includes(i)), P('ZL 로 훈수')); await reach('훈수 뒤', ['htable', 'hhow']);
  await press('plus'); ok(await ovId() === 'table', P('놀이 중에 + 로 처방 표')); await press('plus'); ok(await ovId() === '', P('+ 로 덮는다'));
  const wrong = s.cands.find(i => i !== s.secret); if (wrong !== undefined) { await cast(wrong); await press('R'); await idle(); s = await st(); ok(s.tries === 1 && s.t === 2, P('R 로 답을 낸다(틀린 답)')); }
  for (let guard = 0; guard < 4 && (await st()).run; guard++) { s = await st(); if (s.cands.length === 1 || guard === 3) { await cast(s.secret); await press('R'); break; } await cast(s.cands[0]); s = await st(); for (let q = 0; q < 3 && (await st()).cur && (await st()).cur.left && /^t/.test(await cur()); q++) { await press('A'); await idle(); } if (s.cur.f === s.secret) { await press('R'); break; } await press('X'); await idle(); }
  await page.waitForFunction(() => GURI.G.ovId === 'end' && !GURI.G.busy); await step(20); ok(/맞혔다/.test(await T('#ovBody h2')), P('컨트롤러만으로 맞힌다'));
  ok(await cur() === 'again', P('끝 창: 새 문제를 짚는다')); await reach('끝 창'); await press('L', 'R', 'X', 'Y', 'B', 'plus', 'minus'); ok(await ovId() === 'end', P('끝 창에서 다른 단추는 아무 일도 없다'));
  ok(await go('home') >= 0, P('시험 고르기까지 간다')); await press('A'); ok(await none(), P('처음 화면으로')); void rows;

  // ---------- A · B 바꾸기: 아래가 A ----------
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A'); ok(/지금은 아래쪽 단추가 A, 오른쪽이 B/.test(await T('#padNote')), P('뒤집으면 안내가 바뀐다'));
  await go('xyang'); await press('B'); ok(await ovId() === 'intro', P('이제 아래쪽 단추가 A')); await press('B'); await idle(); await press('B'); ok((await st()).phase === 'aim', P('시작하고 처방을 고른다')); await press('A'); ok((await st()).phase === 'idle', P('뒤집은 뒤의 B(오른쪽)로 거둔다'));
  await press('minus'); ok(await ovId() === 'how', P('− 로 놀이법')); await press('A'); ok(await ovId() === '', P('뒤집은 뒤의 B 로 닫는다'));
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
