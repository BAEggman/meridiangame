// 문과 문지기 컨트롤러 검사: 가짜 컨트롤러로 아홉 문을 끝까지 지난다(연출 끔).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'];

async function run(browser, kind, id, pal) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  await page.goto('file://' + PAGE + '?fast=1&seed=37');
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y. 패드 이름과 상관없다
  const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 }, SEAT = ['X', 'Y', 'A', 'B'];      // SEAT: 칸 번호(위 · 왼쪽 · 오른쪽 · 아래) → 그 자리의 단추
  let presses = 0;
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async k => { presses++; await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); };
  const cur = () => page.evaluate(() => PD.key);
  const T = sel => page.$eval(sel, e => e.textContent);
  const st = () => page.evaluate(() => { const G = window.MUNJIGI.G, S = G.S; if (!S) return null; const c = S.cur; return { phase: S.phase, gate: S.gate, lives: S.lives, lamps: S.lamps, pulses: S.pulses, run: G.run, busy: G.busy, side: c && c.side, name: c && c.names.indexOf(c.z.w), at: c && c.at, key: c && c.slots[c.at] ? c.slots[c.at].picks.indexOf(c.slots[c.at].right) : -1, gone: c && c.slots[c.at] ? c.slots[c.at].gone : [], help: c && c.help, lamp: c && c.lamp }; });
  const none = () => page.evaluate(() => window.MUNJIGI.G.S === null);
  const ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : window.MUNJIGI.G.ovId);
  const ring = () => page.evaluate(() => { const e = document.querySelectorAll('.padc'); return { n: e.length, seen: Array.from(e).some(x => { const c = getComputedStyle(x); const s = x.querySelector('.scroll'); return s ? / 0px 0px 0px 4\.?\d*px/.test(getComputedStyle(s).boxShadow) : c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0; }) }; });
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
  const reach = async msg => { const r = await paths(), lost = r.all.filter(k => !(k in r.seen)); ok(r.all.length > 0 && lost.length === 0, P(`${msg}: 보이는 단추 ${r.all.length}개에 모두 갈 수 있다${lost.length ? ' · 못 감 ' + lost.join(' ') : ''}`)); return r; };
  const idle = async () => { await page.waitForFunction(() => !window.MUNJIGI.G.busy); await step(20); };
  const LR = (s, right, z) => ((s.side === 'l') === right ? (z ? 'ZL' : 'L') : (z ? 'ZR' : 'R'));

  // ---------- 연결 · 처음 화면 ----------
  ok(/연결한 뒤/.test(await T('#padNote')) && !(await page.$eval('body', e => e.classList.contains('padon'))) && await page.$eval('[data-k="swap"]', e => getComputedStyle(e).display === 'none'), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20);
  ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'psb' && await none(), P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 첫 궁을 짚는다')); await hold(BTN.A, false); await step(20);
  ok(/지금은 오른쪽 단추가 A, 아래쪽이 B/.test(await T('#padNote')) && /X · Y · A · B/.test(await T('#padNote')), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽'));
  await reach('처음 화면'); for (const k of ['L', 'R', 'ZL', 'ZR', 'X', 'Y', 'B']) await press(k); ok(await none() && await ovId() === '' && await cur() === 'psb', P('처음 화면에서 L · R · ZL · ZR · X · Y · B 는 아무 일도 없다'));
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close' && await page.$eval('#ovBody .padonly', e => getComputedStyle(e).display !== 'none'), P('− 로 놀이법 · 컨트롤러 줄이 보인다')); await reach('놀이법'); await press('minus'); ok(await ovId() === '' && await cur() === 'psb', P('− 를 다시 누르면 닫히고 짚던 자리로'));
  await press('plus'); ok(await ovId() === 'book' && await cur() === 'close', P('+ 로 학설첩')); const tab = () => page.$eval('#ovBody .tabs .on', b => b.dataset.tab); const t0 = await tab(); await press('R'); const t1 = await tab(); await press('L'); ok(t0 === 'sb' && t1 === 'sc' && await tab() === 'sb', P('학설첩에서 L · R 로 다른 궁을 넘긴다')); await press('B'); ok(await ovId() === '', P('B 로 덮는다'));
  ok(await go('p' + pal) >= 0, P('놀 궁까지 간다')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('A 로 궁을 고르면 시작 창 · 「첫 문으로」를 짚는다')); await reach('시작 창'); await press('B'); ok(await ovId() === '' && await st() === null && await cur() === 'p' + pal, P('B 로 돌아가면 처음 화면의 짚던 자리로')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 고르면 시작 창'));
  await press('plus'); ok(await ovId() === 'book', P('+ 로 학설첩 먼저 보기')); await press('plus'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 누르면 시작 창으로'));
  await press('A'); await idle(); let s = await st();
  ok(s.run && s.phase === 'face' && s.gate === 1, P('A 로 첫 문'));

  // ---------- 가려내기 ----------
  ok(await cur() === '' && (await ring()).n === 0, P('문 앞에서는 처음에 아무 단추도 짚지 않는다')); for (const k of ['A', 'B', 'A']) await press(k); ok((await st()).phase === 'face' && (await st()).lives === 3, P('A · B 를 눌러도 아무도 고르지 않는다(앞 화면에서 A 를 연달아 눌러도 안전하다)'));
  await press('Y'); s = await st(); ok(s.phase === 'face' && !s.help[0] && /이미 다 보인다/.test(await T('#msg')), P('Y: 뜻이 이미 보이는 문에서는 알려 주기만 한다'));
  await reach('문 앞'); await press('left'); ok(await cur() === '#gL', P('왼쪽: 왼쪽 문지기를 짚는다')); await press('right'); ok(await cur() === '#gR' && (await ring()).seen, P('오른쪽: 오른쪽 문지기를 짚고 테가 보인다')); ok((await st()).phase === 'face', P('짚기만 해서는 고르지 않는다'));
  ok(await page.$$eval('#gate kbd.padonly', e => e.map(k => k.textContent + ':' + (getComputedStyle(k).display !== 'none')).join()) === 'L:true,R:true' && await page.$$eval('#gate kbd.keyonly', e => e.every(k => getComputedStyle(k).display === 'none')), P('컨트롤러가 잡히면 글쇠 표시가 L · R 로 바뀐다'));
  await press(s.side === 'l' ? 'left' : 'right'); await press('A'); await idle(); s = await st(); ok(s.phase === 'mask' && s.lamp[0], P('짚고 A 로도 고른다'));

  // ---------- 네 칸 ----------
  const kbd = () => page.$$eval('#desk .tile', e => e.map(b => b.querySelector('kbd.padonly').textContent)); ok((await kbd()).join('') === 'XYAB', P('네 칸에 위 X · 왼쪽 Y · 오른쪽 A · 아래 B 가 적힌다'));
  ok(await cur() === 't2' && !(await ring()).seen, P('A 자리의 칸을 짚어 두되 방향 단추를 쓰기 전에는 테를 숨긴다')); await reach('정체');
  // 방향 단추로 옮겨 A
  if (phone) {      // 좁은 화면은 두 칸씩 두 줄: 방향 단추가 보이는 대로 옮긴다
    await press('right'); ok(await cur() === 't3' && (await ring()).seen, P('오른쪽: 옆 칸을 짚고 테가 보인다')); await press('up'); ok(await cur() === 't1', P('위: 윗줄 칸')); await press('left'); ok(await cur() === 't0', P('왼쪽: 옆 칸')); await press('down'); ok(await cur() === 't2', P('아래: 아랫줄 칸')); ok(await go('t' + s.name) >= 0, P('맞는 이름까지 간다'));
  } else {
    await press('up'); ok(await cur() === 't0' && (await ring()).seen, P('위: 위 칸을 짚고 테가 보인다')); await press('down'); ok(await cur() === 't3', P('아래: 아래 칸')); await press('left'); ok(await cur() === 't1', P('왼쪽: 왼쪽 칸')); await press('right'); ok(await cur() === 't2', P('오른쪽: 오른쪽 칸'));
    await press('left'); await press('left'); ok(await cur() === 'hbook', P('왼쪽 칸에서 한 번 더 왼쪽: 학설첩 단추')); await press(DIRS[[3, 1, 2, 4][s.name]]); if (await cur() !== 't' + s.name) await go('t' + s.name);
  }
  await press('A'); await idle(); s = await st(); ok(s.phase === 'lock' && s.lamp[1], P('방향 단추로 옮긴 뒤 A 로 고른다'));
  ok(await cur() === 't2' && !(await ring()).seen, P('다음 일로 넘어가면 다시 A 자리의 칸'));
  // 틀린 글자를 그 자리 단추로
  const w = [0, 1, 2, 3].find(i => i !== s.key); await press(SEAT[w]); s = await st(); ok(s.phase === 'lock' && s.at === 0 && s.gone.join() === String(w), P(`${SEAT[w]}: 그 자리의 글자를 고른다(틀린 글자는 사라진다)`)); await press(SEAT[w]); ok((await st()).gone.length === 1, P('사라진 자리의 단추는 아무 일도 없다')); if (await cur()) await reach('암호');
  while ((s = await st()).phase === 'lock') { await press(SEAT[s.key]); await idle(); }
  ok(s.phase === 'open' && !s.lamp[2] && await cur() === '#btnGo', P('다 채우면 「들어간다」를 짚는다')); await reach('열린 문'); await press('A'); await idle(); s = await st(); ok(s.gate === 2 && s.phase === 'face' && await cur() === '', P('A 로 들어간다. 다음 문에서는 다시 아무것도 안 짚는다'));

  // ---------- 나머지 문: 어깨 단추와 네 단추만으로 ----------
  let k0 = presses, peeked = false, tabbed = false, wrong = false;
  for (let g = 2; g <= 9; g++) {
    s = await st(); ok(s.phase === 'face' && s.gate === g, P(`${g}째 문`));
    if (g === 3) { await press('X'); await idle(); s = await st(); ok(s.pulses === 2 && s.help[0], P('X 로 맥을 짚는다')); }
    if (g === 4) { await press('Y'); s = await st(); ok(s.help[0] && (await page.$$('#gate .mean')).length === 2, P('Y 로 뜻을 연다')); }
    if (g === 5) { await press(LR(s, false)); await idle(); s = await st(); ok(s.lives === 2 && s.phase === 'mask', P('가짜 쪽 어깨 단추를 누르면 초롱이 꺼진다')); wrong = true; }
    else { await press(LR(s, true, g % 2)); await idle(); s = await st(); ok(s.phase === 'mask', P(`${g % 2 ? 'ZL · ZR' : 'L · R'} 로 고른다`)); }
    if (g === 7) { await press('L'); s = await st(); ok(s.help[1] && (await page.$$('#desk .tile svg')).length === 4 && s.phase === 'mask', P('네 칸에서는 L 이 뜻 · 물건 보기')); peeked = true; }
    if (g === 8) { await press('plus'); ok(await ovId() === 'book' && (await st()).help[1], P('+ 로 학설첩을 펴면 도움으로 친다')); await press('ZR'); tabbed = true; await press('plus'); ok(await ovId() === '' && await cur() === 't2', P('+ 로 덮으면 네 칸으로')); }
    await press(SEAT[s.name]); await idle(); s = await st(); ok(s.phase === 'lock', P('그 자리 단추로 이름을 고른다'));
    while ((s = await st()).phase === 'lock') { await press(SEAT[s.key]); await idle(); }
    await press('A'); await idle();
  }
  await page.waitForFunction(() => window.MUNJIGI.G.ovId === 'end' && !window.MUNJIGI.G.busy); await step(20);
  const res = await page.evaluate(() => window.MUNJIGI.MJ.result(window.MUNJIGI.G.S)); ok(res.pass && res.gates === 9 && res.right === 8 && res.named === 9 && res.keyed === 8 && peeked && tabbed && wrong, P(`컨트롤러만으로 임금 앞까지 (등불 ${res.lamps})`));
  ok(await cur() === 'again', P('끝 창: 한 번 더를 짚는다')); await reach('끝 창'); for (const k of ['L', 'R', 'X', 'Y', 'B', 'plus', 'minus']) await press(k); ok(await ovId() === 'end', P('끝 창에서 다른 단추는 아무 일도 없다'));
  console.log(`  ${kind}: 문 하나에 평균 ${((presses - k0 - 7) / 8).toFixed(1)}번 누름`);
  ok(await go('home') >= 0, P('궁 고르기까지 간다')); await press('A'); ok(await none() && await cur() === 'p' + (pal === 'sb' ? 'sb' : await page.evaluate(() => PD.key.slice(1))), P('처음 화면으로'));

  // ---------- A · B 바꾸기: 아래가 A ----------
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A'); ok(/지금은 아래쪽 단추가 A, 오른쪽이 B/.test(await T('#padNote')), P('뒤집으면 안내가 바뀐다'));
  await go('p' + pal).catch(() => {}); await press('B'); ok(await ovId() === 'intro', P('이제 아래쪽 단추가 A')); await press('B'); await idle(); s = await st(); await press(LR(s, true)); await idle(); s = await st();
  ok((await kbd()).join('') === 'YXBA' && await cur() === 't3', P('칸에 적힌 이름도 위 Y · 왼쪽 X · 오른쪽 B · 아래 A 로 바뀐다')); await press(SEAT[s.name]); await idle(); ok((await st()).phase === 'lock' && (await st()).lamp[1], P('뒤집어도 칸은 단추의 자리 그대로다'));
  await press('minus'); ok(await ovId() === 'how', P('− 로 놀이법')); await press('A'); ok(await ovId() === '', P('뒤집은 뒤의 B(오른쪽)로 닫는다'));
  await page.evaluate(() => { window.__pads = []; }); await step(20); ok(!(await page.$eval('body', e => e.classList.contains('padon'))) && (await ring()).n === 0, P('컨트롤러를 뽑으면 짚은 자리 표시가 사라진다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await Promise.all([
    run(browser, 'desktop', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'mm'),
    run(browser, 'phone', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'sc'),
    run(browser, 'xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'sb'),
  ]);
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
