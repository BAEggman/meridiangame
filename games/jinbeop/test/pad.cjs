// 사암진법 컨트롤러 검사: 가짜 컨트롤러로 한 밤을 끝까지 논다(연출 끔).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'];

async function run(browser, kind, id, night, dan) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  // 처음 온 사람에게는 연습이 바로 열린다(test/ui.cjs 가 본다). 여기서는 연습을 마친 사람으로 연다
  await page.goto('file://' + PAGE + '?fast=1&seed=37'); await page.evaluate(() => localStorage.setItem('jinbeop.v1', JSON.stringify({ prac: true, pdone: 2 })));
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
  const st = () => page.evaluate(() => { const { G, D } = window.JINBEOP, S = G.S, A = G.aim; if (!S) return null; return { turn: S.turn, acts: S.acts, lamps: S.lamps, over: S.over, g: S.g, n: S.rows.length, path: S.path, run: G.run, busy: G.busy, undo: G.undo, miss: G.miss, helps: G.helps, tip: !!G.tip, pre: G.pre, aim: A && { r: A.r, g: A.g, key: A.key, taps: A.taps, show: A.guide || A.help, cs: A.cs.map(c => `c${c.r}_${c.c}`), at: A.tray ? A.cs.map(c => 't' + A.tray.indexOf(c.pt)) : null } }; });
  const none = () => page.evaluate(() => window.JINBEOP.G.S === null);
  const ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : window.JINBEOP.G.ovId);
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
  const idle = async () => { await page.waitForFunction(() => !window.JINBEOP.G.busy); await step(20); };
  const first = `n${night}${dan}`;

  // ---------- 연결 · 처음 화면 ----------
  ok(/연결한 뒤/.test(await T('#padNote')) && !(await page.$eval('body', e => e.classList.contains('padon'))) && await page.$eval('[data-k="swap"]', e => getComputedStyle(e).display === 'none'), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20);
  ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'nyin1' && await none(), P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 첫 밤을 짚는다')); await hold(BTN.A, false); await step(20);
  ok(/지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await T('#padNote')), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽'));
  await reach('처음 화면'); await press('L', 'R', 'ZL', 'ZR', 'X', 'Y', 'B'); ok(await none() && await ovId() === '' && await cur() === 'nyin1', P('처음 화면에서 L · R · ZL · ZR · X · Y · B 는 아무 일도 없다'));
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close' && await page.$eval('#ovBody .padonly', e => getComputedStyle(e).display !== 'none'), P('− 로 놀이법 · 컨트롤러 줄이 보인다')); await reach('놀이법'); await press('minus'); ok(await ovId() === '' && await cur() === 'nyin1', P('− 를 다시 누르면 닫히고 짚던 자리로'));
  const tab = () => page.$eval('#ovBody .tabs .on', b => b.dataset.tab); await press('plus'); ok(await ovId() === 'table' && await cur() === 'close' && await tab() === 'yin', P('+ 로 처방 표')); await press('R'); ok(await tab() === 'yang', P('표에서 R 은 양경')); await reach('처방 표'); await press('L'); ok(await tab() === 'yin', P('표에서 L 은 음경')); await press('B'); ok(await ovId() === '' && await cur() === 'nyin1', P('B 로 덮는다'));
  ok(await go(first) >= 0 && await inView(), P('놀 밤까지 간다')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('A 로 밤을 고르면 여는 창')); await reach('여는 창'); await press('B'); ok(await ovId() === '' && await st() === null && await cur() === first, P('B 로 돌아가면 처음 화면의 짚던 자리로')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 고르면 여는 창'));
  await press('plus'); ok(await ovId() === 'table' && await tab() === (night === 'yin' ? 'yin' : 'yang'), P('+ 로 표 먼저 보기 · 그 밤의 경부터')); await press('plus'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 누르면 여는 창으로'));
  await press('A'); await idle(); let s = await st(); ok(s.run && s.turn === 0 && !s.helps, P('A 로 밤을 연다 · 열기 전에 본 표는 도움으로 안 센다'));

  // ---------- 줄 고르기 ----------
  const tip = await page.evaluate(() => window.JINBEOP.G.tip), home = tip ? (tip.g > 0 ? 'j' : 's') + tip.r : 'j0'; ok(await cur() === home && !!tip === (night === 'yin'), P('첫 줄의 정격을 짚고 있다(첫 밤에는 짚어 준 처방)')); await reach('판'); ok((await page.$$eval('kbd.padonly', e => e.filter(k => k.offsetParent).length)) > 0 && (await page.$$eval('kbd.keyonly', e => e.filter(k => k.offsetParent).length)) === 0, P('컨트롤러가 잡히면 글쇠 표시가 단추 표시로 바뀐다'));
  await go('j0'); await press('down'); s = await st(); ok(await cur() === 'j1' && (await ring()).seen && s.pre && s.pre.r === 1 && s.pre.g === 1, P('아래: 다음 줄 · 테가 보이고 그 처방을 미리 보여 준다')); await press('right'); ok(await cur() === 's1' && (await st()).pre.g === -1, P('오른쪽: 승격')); await press('up'); ok(await cur() === 's0', P('위')); await press('left'); ok(await cur() === 'j0', P('왼쪽: 정격'));
  // L · R 은 짚은 줄의 정격 · 승격
  await press('down', 'down', 'L'); s = await st(); ok(s.aim && s.aim.r === 2 && s.aim.g === 1, P('L: 짚은 줄의 정격')); await reach('처방을 고른 화면(힌트 ZL, 표 +, 놀이법 −, 거두기 B, 네 자리 ZR 은 제 단추가 있고 그만은 거둔 뒤에)', ['hhint', 'htable', 'hhow', 'hquit', 'drop', 'shape']); await press('B'); s = await st(); ok(!s.aim && s.acts === 2 && await cur() === 'j2', P('B 로 거두면 그 줄로 돌아온다'));
  // 침을 놓은 뒤의 B 는 마지막 침 하나를 거둔다. 다 거두면 그다음 B 가 처방을 거둔다. 네 침을 놓으면 진 확정을 짚고, X 로도 확정한다
  await press('L'); s = await st(); const c9 = await cur(); await press('A'); ok((await st()).aim.taps === 1, P('A 로 침 하나')); await press('B'); ok((await st()).aim.taps === 0 && await cur() === c9, P('B: 마지막 침을 거두고 그 칸에 남는다')); await press('X'); ok((await st()).aim && (await st()).turn === 0, P('침을 놓는 동안 X 는 경을 끝내지 않는다')); await press('B'); ok(!(await st()).aim && await cur() === 'j2', P('한 번 더 B: 처방을 거둔다'));
  await press('R'); s = await st(); ok(s.aim && s.aim.r === 2 && s.aim.g === -1, P('R: 짚은 줄의 승격')); await press('B');
  await press('X'); ok((await st()).turn === 1 || (await idle(), (await st()).turn === 1), P('X 로 경을 끝낸다')); await idle(); s = await st(); ok(s.acts === 2 && s.run, P('다음 경'));

  // ---------- 침 놓기: 두 번째 밤은 버티는 길로 끝까지 ----------
  await page.goto('file://' + PAGE + `?fast=1&seed=41&go=${night}&dan=${dan}`); await plug(id); await step(20); await step(20); await press('A'); await idle(); s = await st(); ok(s.run && s.turn === 0, P('다시 연다'));
  const row = async r => { for (let k = 0; k < 8; k++) { const c = await cur(), m = /^[js](\d)$/.exec(c || ''); if (!m) { await go('j' + r); continue; } if (+m[1] === r) return; await press(+m[1] < r ? 'down' : 'up'); } };
  const trail = {}; let guided = 0;
  const cast = async (r, g, bend) => {
    await row(r); await press(g > 0 ? 'L' : 'R'); let s = await st(); if (!s.aim) return ok(false, P(`${r}째 줄 처방을 못 골랐다`)); if (s.aim.show) guided++;
    if (dan === 1) {
      // 정격 · 승격마다 어느 줄에서나 같은 길: 제 줄의 제 오행 칸에서 떠난다(다섯 줄 밤)
      ok(await cur() === `c${r}_${await page.evaluate(r => JINBEOP.G.S.el[r], r)}`, P('제 줄의 제 오행 칸에서 떠난다'));
      const way = []; for (let k = 0; k < 4; k++) { const want = s.aim.cs[k]; for (let i = 0; i < 12 && await cur() !== want; i++) { const [r0, c0] = (await cur()).slice(1).split('_').map(Number), [r1, c1] = want.slice(1).split('_').map(Number); const dx = ((c1 - c0) % 5 + 5) % 5, dy = ((r1 - r0) % s.n + s.n) % s.n, d = dx ? (dx > 2 ? 'left' : 'right') : dy > s.n / 2 ? 'up' : 'down'; way.push(d); await press(d); } if (bend === k) { await press('right'); await press('A'); await press('left'); continue; } way.push('A'); await press('A'); }
      ok(await cur() === '#btnFire' && (await st()).aim.taps === 4, P('네 침을 놓으면 진 확정을 짚는다')); way.push('X'); await press(r % 2 ? 'A' : 'X');
      if (bend == null) { const key = g > 0 ? '정격' : '승격'; (trail[key] = trail[key] || new Set()).add(way.join(' ')); }
    } else {
      if (!s.aim.show && bend == null) { await press('ZR'); ok((await st()).aim.show, P('ZR 로 네 자리 보기')); }
      for (let k = 0; k < 4; k++) { const want = s.aim.at[k]; ok(await go(want) >= 0 && await inView(), P(`이름 ${want} 까지 간다`)); await press('A'); }
      ok(await cur() === '#btnFire' && await inView(), P('네 이름을 고르면 진 확정을 짚는다')); await press(r % 2 ? 'X' : 'A');
    }
    await idle();
  };
  for (let t = 0; t < 5; t++) {
    s = await st(); ok(s.turn === t && s.run && await cur() !== '', P(`${t + 1}경`));
    if (t === 1) { await press('ZL'); ok(await page.evaluate(() => SH.on), P('ZL 로 힌트')); await press('B'); await page.waitForFunction(() => !SH.on); await step(20); s = await st(); ok(s.tip && s.helps >= 1, P('B 로 그만 보면 놓을 처방이 빛난다')); }
    if (t === 2 && s.path[2].length) { const [r, g] = s.path[2][0]; await cast(r, g); ok((await st()).acts === 1, P('하나 놓음')); await press('Y'); s = await st(); ok(s.undo === 0 && s.acts === 2, P('Y 로 무른다')); await press('Y'); ok((await st()).acts === 2, P('두 번은 못 무른다')); }
    const k0 = presses, cnt = s.path[t].length; for (const [r, g] of s.path[t]) await cast(r, g);
    s = await st(); ok(s.acts === 2 - cnt, P(`${t + 1}경 처방 ${cnt}개`)); if (cnt === 2) ok(await cur() === '#btnEnd', P('처방을 다 놓으면 경 끝내기를 짚는다')); if (t === 0) { await reach('처방을 놓은 뒤'); console.log(`  ${kind}: 처방 하나에 ${((presses - k0) / Math.max(1, cnt)).toFixed(1)}번 누름`); }
    if (cnt === 2 && t % 2) await press('A'); else await press('X'); await idle();
  }
  await page.waitForFunction(() => window.JINBEOP.G.ovId === 'end' && !window.JINBEOP.G.busy); await step(20); s = await st(); ok(s.over === 'win' && s.lamps === 3 && !s.miss, P('컨트롤러만으로 날이 샌다 · 원기 셋'));
  if (dan === 1) Object.keys(trail).forEach(k => ok(trail[k].size === 1, P(`${k}: 어느 경이나 손이 같은 길로 간다 ${[...trail[k]].join(' / ')}`)));
  ok(await cur() === 'again', P('끝 창: 한 번 더를 짚는다')); await reach('끝 창'); await press('L', 'R', 'X', 'Y', 'B', 'plus', 'minus'); ok(await ovId() === 'end', P('끝 창에서 다른 단추는 아무 일도 없다'));
  ok(await go('home') >= 0, P('밤 고르기까지 간다')); await press('A'); ok(await none(), P('처음 화면으로'));

  // ---------- A · B 바꾸기: 아래가 A ----------
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A'); ok(/지금은 아래쪽 단추가 A, 오른쪽이 B/.test(await T('#padNote')), P('뒤집으면 안내가 바뀐다'));
  await go('nyang1'); await press('B'); ok(await ovId() === 'intro', P('이제 아래쪽 단추가 A')); await press('B'); await idle(); await press('L'); ok(!!(await st()).aim, P('밤을 열고 처방을 고른다')); await press('A'); ok(!(await st()).aim, P('뒤집은 뒤의 B(오른쪽)로 거둔다'));
  await press('minus'); ok(await ovId() === 'how', P('− 로 놀이법')); await press('A'); ok(await ovId() === '', P('뒤집은 뒤의 B 로 닫는다'));
  await page.evaluate(() => { window.__pads = []; }); await step(20); ok(!(await page.$eval('body', e => e.classList.contains('padon'))) && (await ring()).n === 0, P('컨트롤러를 뽑으면 짚은 자리 표시가 사라진다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(), PRO = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)';
  await Promise.all([['desktop', PRO, 'yin', 1], ['phone', PRO, 'te', 2], ['xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'yang', 1]].map(a => run(browser, ...a).catch(e => { bad.push(a[0]); console.log(`  ✗ [${a[0]}] 멈춤: ` + String(e.stack || e).slice(0, 700)); })));
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
