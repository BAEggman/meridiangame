// 살아 있는 활자 컨트롤러 검사: 가짜 컨트롤러로 판을 풀어 간다(연출 끔).   node test/pad.cjs [desktop · phone · xbox]
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'], D = { L: 'left', R: 'right', U: 'up', D: 'down' };

async function run(browser, kind, id) {
  const phone = kind === 'phone', ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  await page.goto('file://' + PAGE + '?fast=1&lv=1&press=0');
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y. 패드 이름과 상관없다
  const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async (...ks) => { for (const k of ks) { await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); } };
  const cur = () => page.evaluate(() => PD.key), T = sel => page.$eval(sel, e => e.textContent), ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : HWALJA.G.ovId);
  const st = () => page.evaluate(() => { const { G } = HWALJA; return G.S && { id: G.L.id, n: G.S.n, me: G.S.me, hist: G.hist.length, hint: G.hint, helped: G.helped, won: G.won, demo: !!G.demo, quiz: G.quiz }; });
  const ring = () => page.evaluate(() => { const e = document.querySelectorAll('.padc'); return { n: e.length, seen: Array.from(e).some(x => { const c = getComputedStyle(x); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0; }) }; });
  const inView = () => page.evaluate(() => { const e = document.querySelector('.padc'); if (!e) return false; const r = e.getBoundingClientRect(); if (!(r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1)) return false; const o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!o && (e.contains(o) || o.contains(e)); });
  // 지금 자리에서 방향 단추만으로 갈 수 있는 자리마다 가장 짧은 길. 실제로 눌러서가 아니라 옮기는 셈만 돌려 본다. 위아래로 갈 때는 처음 있던 세로줄을 기억하므로 (자리, 세로줄)을 하나로 친다
  const paths = want => page.evaluate(want => {
    const start = PD.key, cx = PD.cx, pt = PD.pt, last = Object.assign({}, PD.last), top = document.scrollingElement.scrollTop, box = document.getElementById('ovBody'), btop = box.scrollTop;
    const id = () => PD.key + '|' + Math.round(PD.cx), seen = { [start]: [] }, been = { [id()]: 1 }, q = [[start, cx, []]];
    while (q.length && !(want && seen[want])) { const [k, x, way] = q.shift(); for (const d of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.move(d) || been[id()]) continue; been[id()] = 1; const w = way.concat(d); if (!(PD.key in seen)) seen[PD.key] = w; q.push([PD.key, PD.cx, w]); } }
    PD.key = start; PD.cx = cx; PD.cur(); PD.pt = pt; PD.last = last; document.scrollingElement.scrollTop = top; box.scrollTop = btop;
    const all = Array.from(PD.cfg.root().querySelectorAll('button')).filter(b => !b.disabled && b.offsetParent !== null).map(b => b.id ? '#' + b.id : b.dataset.k || ''); return { seen, all };
  }, want);
  const go = async key => { for (let k = 0; k < 6; k++) { if (await cur() === key) return k; const p = (await paths(key)).seen[key]; if (!p || !p.length) return -1; for (const d of p) await press(DIRS[d]); } return await cur() === key ? 6 : -1; };
  const reach = async msg => { const r = await paths(), lost = r.all.filter(k => !k || !(k in r.seen)); ok(r.all.length > 0 && lost.length === 0, P(`${msg}: 보이는 단추 ${r.all.length}개에 모두 갈 수 있다${lost.length ? ' · 못 감 ' + lost.join(' ') : ''}`)); return r; };
  const card = async () => { await page.waitForFunction(() => HWALJA.G.ovId === 'win' && !document.getElementById('ov').hidden); await step(20); }, sol = await page.evaluate(() => Object.fromEntries(HWALJA.LV.map(L => [L.id, L.sol])));
  const walk = async w => { for (const d of w) await press(D[d]); };

  // ---------- 연결 · 처음 화면 ----------
  ok(/연결한 뒤/.test(await T('#padNote')) && !(await page.$eval('body', e => e.classList.contains('padon'))) && await page.$eval('[data-k="swap"]', e => getComputedStyle(e).display === 'none'), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20); ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'xa1' && await st() === null, P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 다음에 찍을 줄을 짚는다 ' + await cur())); await hold(BTN.A, false); await step(20);
  ok(/지금은 오른쪽 단추가 A/.test(await T('#padNote')) && (await ring()).seen, P('어느 단추가 A 인지 알려 준다 · 테가 보인다')); await reach('처음 화면'); await press('ZL', 'ZR', 'X', 'Y', 'B'); ok(await st() === null && await ovId() === '' && await cur() === 'xa1', P('처음 화면에서 ZL · ZR · X · Y · B 는 아무 일도 없다'));
  // ---------- L · R 로 책장을 넘긴다: 넘긴 책장의 다음에 찍을 줄을 짚고, 끝에서는 더 안 넘어간다 ----------
  const SPR = await page.evaluate(() => HWALJA.SP.map(q => q.lv.map(k => HWALJA.LV[k].id))), pg = () => page.evaluate(() => [HWALJA.G.pg, HWALJA.db().pg < 0 ? HWALJA.G.pg : HWALJA.db().pg, +document.querySelector('.vol.on').dataset.pg, document.querySelectorAll('#leaf .col').length].join());
  ok(SPR.length > 1 && /<b>L<\/b> <b>R<\/b> 책장 넘기기/.test(await page.$eval('#padNote', e => e.innerHTML)), P('책장을 넘기는 단추를 알려 준다')); await press('L'); ok(await pg() === [0, 0, 0, SPR[0].length].join() && await cur() === 'xa1', P('첫 책장에서 L 은 그대로 ' + await pg()));
  for (let i = 1; i < SPR.length; i++) { await press('R'); ok(await pg() === [i, i, i, SPR[i].length].join() && await cur() === 'x' + SPR[i][0] && await inView() && await st() === null, P(`R 로 ${i + 1}째 책장 · 그 책장의 첫 줄을 짚는다 ${await pg()} ${await cur()}`)); await reach(`${i + 1}째 책장`); }
  await press('R'); ok(await pg() === [SPR.length - 1, SPR.length - 1, SPR.length - 1, SPR[SPR.length - 1].length].join(), P('마지막 책장에서 R 은 그대로')); for (let i = SPR.length - 1; i > 1; i--) await press('L'); ok(await pg() === [1, 1, 1, SPR[1].length].join() && await cur() === 'x' + SPR[1][0], P('L 로 앞 책장 ' + await cur()));
  // 넓힌 책장의 판도 방향 단추만으로 푼다 · 나오면 그 책장 그대로
  { await press('A'); let q = await st(); ok(q && q.id === SPR[1][0] && q.n === 0, P('A 로 둘째 책장의 첫 판을 연다 ' + (q && q.id))); await press('L', 'R'); ok((await st()).n === 0 && await pg() === [1, 1, 1, SPR[1].length].join(), P('판 안에서는 L · R 이 책장을 안 넘긴다')); await walk(sol[SPR[1][0]]); await card(); ok((await st()).won, P(SPR[1][0] + ': 방향 단추만으로 푼다')); await press('L', 'R'); ok(await ovId() === 'win', P('푼 창에서도 안 넘긴다'));
    await press('Y'); ok(await st() === null && await cur() === 'x' + SPR[1][1] && await pg() === [1, 1, 1, SPR[1].length].join() && await inView(), P('Y 로 나오면 그 책장 · 다음 줄을 짚는다 ' + await cur()));
    { const was = await cur(), on = () => page.$eval('#ovBody .bkt .on', e => e.dataset.p), tabs = await page.evaluate(() => HWALJA.SP[1].parts.filter(p => HWALJA.HW.BOOK.some(b => b.pg === 1 && HWALJA.HW.SENT[b.s[0]].p === p))); if (tabs.length > 1) { await press('plus'); ok(await ovId() === 'book' && await cur() === 'close' && (await on()) === tabs[0], P('+ 로 둘째 장의 문장첩 · 다음 줄의 부분')); await reach('둘째 장의 문장첩'); ok(await go('bp' + tabs[1]) >= 0 && await inView(), P('부분 쪽지까지 간다')); await press('A'); ok((await on()) === tabs[1] && await cur() === 'bp' + tabs[1] && await ovId() === 'book', P('A 로 다른 부분을 편다 · 짚은 자리는 그 쪽지')); await reach('넘긴 문장첩'); await press('B'); ok(await ovId() === '' && await cur() === was, P('B 로 덮으면 짚던 줄로')); } }
    ok(await go('v0') >= 0 && await inView(), P('책 옆의 쪽지까지 간다')); await press('A'); ok(await pg() === [0, 0, 0, SPR[0].length].join() && await cur() === 'v0', P('쪽지를 A 로 누르면 그 책장 ' + await pg())); ok(await go('xa1') >= 0, P('첫 줄로 돌아간다')); }
  await press('left'); ok(await cur() === 'xa2', P('책은 오른쪽에서 왼쪽으로: 왼쪽이 다음 줄 ' + await cur())); await press('left', 'left'); ok(await cur() === 'xa4' && await inView(), P('이어서 왼쪽 ' + await cur())); ok(await go('xb7') >= 0 && await inView(), P('마지막 줄까지 간다')); ok(await go('#btnGo') >= 0 && await inView(), P('시작 단추까지 간다'));
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close' && await page.$$eval('#ovBody p.padonly', e => e.length === 1 && getComputedStyle(e[0]).display !== 'none'), P('− 로 놀이법 · 컨트롤러 줄이 보인다')); await reach('놀이법'); await press('minus'); ok(await ovId() === '' && await cur() === '#btnGo', P('− 를 다시 누르면 닫히고 짚던 자리로'));
  await press('plus'); ok(await ovId() === 'book' && await cur() === 'close', P('+ 로 문장첩')); await reach('문장첩'); await press('B'); ok(await ovId() === '', P('B 로 덮는다'));

  // ---------- 한 판: 방향 단추가 곧 걸음 ----------
  await press('A'); let s = await st(); ok(s && s.id === 'a1' && s.n === 0 && (await ring()).n === 0, P('A 로 연다 · 판 안에서는 짚는 자리가 없다')); ok((await page.$$eval('#btns kbd.padonly', e => e.filter(k => k.offsetParent).length)) === 6 && (await page.$$eval('kbd.keyonly', e => e.filter(k => k.offsetParent).length)) === 0 && await page.$eval('#coach .padonly', e => getComputedStyle(e).display !== 'none'), P('글쇠 표시가 단추 표시로 바뀐다 · 첫 판에서 걷는 법을 단추로 알려 준다'));
  const me0 = s.me; await press('right'); s = await st(); ok(s.n === 1 && s.me === me0 + 1, P('방향 단추 한 번에 한 걸음')); await press('A', 'L', 'R', 'ZR'); ok((await st()).n === 1, P('A · L · R · ZR 은 아무 일도 없다')); await press('B'); ok((await st()).n === 0, P('B 로 되돌린다')); await press('B'); ok((await st()).n === 0, P('더 되돌릴 것이 없으면 그대로'));
  // 누르고 있으면 이어 걷는다: 처음 0.38초 뒤, 그다음부터 0.17초마다
  await hold(BTN.right, true); await step(20); const n1 = (await st()).n; for (let i = 0; i < 18; i++) await step(20); const n2 = (await st()).n; for (let i = 0; i < 18; i++) await step(20); const n3 = (await st()).n; await hold(BTN.right, false); await step(20); ok(n1 === 1 && n2 === 1 && n3 >= 3, P(`누르고 있으면 이어 걷는다 ${n1} ${n2} ${n3}`));
  await press('X'); s = await st(); ok(s.n === 0 && s.hist === n3 + 1, P('X 로 처음부터')); await press('B'); ok((await st()).n === n3, P('처음부터도 B 로 되돌린다')); await press('X');
  await page.evaluate(() => { window.__pads[0].axes[0] = .9; }); await step(20); await page.evaluate(() => { window.__pads[0].axes[0] = .1; }); await step(20); ok((await st()).n === 1, P('스틱으로도 걷는다')); await press('B');
  await press('ZL'); s = await st(); ok(s.hint === 1 && !s.helped, P('ZL 로 첫 훈수')); await press('ZL'); ok((await st()).helped, P('둘째 훈수')); await press('ZL'); ok(await ovId() === 'show' && await cur() === 'demo', P('셋째 훈수는 묻는다')); await reach('풀이를 볼까'); await press('B'); ok(await ovId() === '', P('B 로 안 본다')); await press('ZL'); await page.evaluate(() => { JU.wait = () => new Promise(r => setTimeout(r, 40)); }); await press('A'); await page.waitForFunction(() => HWALJA.G.S.n > 2); ok((await st()).demo, P('A 로 풀이를 본다')); await press('right'); s = await st(); ok(!s.demo && s.n === 0, P('도중에 누르면 멈추고 제자리')); await press('ZL', 'A'); await page.waitForFunction(() => HWALJA.G.S.n > 2); await press('B'); ok(!(await st()).demo, P('B 로도 멈춘다')); await page.evaluate(() => { JU.wait = () => Promise.resolve(); });
  await press('right', 'Y'); ok(await ovId() === 'quit' && await cur() === 'home', P('Y 는 묻는다')); await reach('묻는 창'); await press('B'); ok(await ovId() === '' && (await st()).n === 1, P('B 로 계속')); await press('Y', 'A'); ok(await st() === null && await cur() === 'xa1', P('돌아가면 그 줄을 짚는다 ' + await cur())); await press('A', 'Y'); ok(await st() === null, P('한 걸음도 안 걸었으면 안 묻는다'));

  // ---------- 판을 이어서 푼다 ----------
  await press('A'); for (const [k, lv] of ['a1', 'a2', 'a3', 'a4', 'a5'].entries()) {
    s = await st(); ok(s && s.id === lv, P(lv + ' 이 열린다')); await walk(sol[lv]); await card(); s = await st(); ok(s.won, P(`${lv}: 방향 단추만으로 푼다`));
    if (s.quiz) { ok(/^q/.test(await cur()) && await inView(), P(`${lv}: 떠올리기의 첫 글자를 짚는다 ` + await cur())); await reach(`${lv} 푼 창`); const a = Array.from(s.quiz.s)[s.quiz.at]; ok(await go('q' + a) >= 0, P(`${lv}: 답까지 간다`)); await press('A'); ok((await st()).quiz.pick === a, P(`${lv}: A 로 고른다`)); } else ok(k < 2, P(`${lv}: 물을 줄이 없다`));
    ok(await cur() === 'next' && await inView(), P(`${lv}: 다음 판을 짚는다 ` + await cur())); await reach(`${lv} 끝 창`); await press('L', 'R', 'ZL', 'ZR', 'B', 'plus', 'minus'); ok(await ovId() === 'win', P(`${lv}: 푼 창에서 다른 단추는 아무 일도 없다`));
    if (lv === 'a4') { await press('X'); s = await st(); ok(s.id === 'a4' && s.n === 0 && !s.won, P('X 로 한 번 더')); await walk(sol.a4); await card(); await go('next'); } await press('A');
  }
  s = await st(); ok(s.id === 'a6', P('다음 판으로 이어진다')); await walk(sol.a6); await card(); await press('Y'); ok(await st() === null && await cur() === 'xa7' && await inView(), P('Y 로 책장 · 다음에 찍을 줄을 짚는다 ' + await cur())); await reach('여섯 줄 찍은 책장');
  // 피가 되는 판: 피가 방향 단추를 듣는다
  ok(await go('xb7') >= 0, P('마지막 판까지 간다')); await press('A'); await walk(sol.b7); await card(); ok(await go('home') >= 0, P('책장 보기까지 간다')); await press('A'); ok(await st() === null, P('책장으로'));
  // 문장첩: 놀이 중에 펴면 도움
  await go('xa7'); await press('A', 'plus'); ok(await ovId() === 'book' && (await st()).helped, P('놀이 중에 + 로 문장첩')); await press('plus'); ok(await ovId() === '', P('+ 로 덮는다')); await press('Y');

  // ---------- 난이도 · 통째로 찍기 · 다시 찍기: 방향 단추와 A 만으로 ----------
  { const pr = () => page.evaluate(() => { const p = HWALJA.G.press; return p && { s: p.s, at: p.at, over: p.over, miss: p.miss, i: p.i, n: p.list.length, to: p.over ? -1 : p.opts.findIndex((o, i) => o === p.cs[p.at] && !p.used[i]) }; }), stamp = async msg => { for (let p = await pr(), k = 0; p && !p.over && k < 14; p = await pr(), k++) { const w = await go('z' + p.to); ok(w >= 0 && await inView(), P(`${msg}: ${k + 1}째 글자까지 간다`)); if (w < 0) return; await press('A'); } };
    await page.evaluate(() => { const { HW, OPT } = HWALJA, d = HWALJA.db(), t = HW.today(Date.now()); OPT.lv = 0; OPT.press = true; d.lvMode = 0; d.tier = 1; d.run = 0; d.rv = { '氣能行血': { b: 0, d: t - 1, ok: 1, no: 0 }, '氣能攝血': { b: 1, d: t, ok: 1, no: 0 } }; d.done = { a1: { n: 12, pale: false, runs: 1 }, a3: { n: 20, pale: false, runs: 1 } }; HWALJA.title(); }); await step(20);
    ok(await go('#btnLv') >= 0 && await inView(), P('난이도 단추까지 간다')); const lv = []; for (let i = 0; i < 4; i++) { await press('A'); lv.push(await T('#btnLv b')); } ok(lv.join() === '쉬움,보통,어려움,맞춤 · 쉬움' && await cur() === '#btnLv', P('A 로 난이도를 고른다 ' + lv));
    ok(await go('#btnRev') >= 0 && await inView(), P('다시 찍기 단추까지 간다')); await press('A'); let p = await pr(); ok(await ovId() === 'press' && p.n === 2 && p.s === '氣能行血' && await cur() === 'z0' && await inView(), P('A 로 다시 찍기 · 첫 활자를 짚는다 ' + await cur())); await reach('통째로 찍기'); const pg0 = await pg(); await press('L', 'R', 'ZL', 'ZR', 'X', 'Y', 'plus', 'minus'); ok(await ovId() === 'press' && (await pr()).at === 0 && !(await pr()).miss && await pg() === pg0, P('찍는 동안 다른 단추는 아무 일도 없다'));
    await stamp('다시 찍기'); p = await pr(); ok(p.over && !p.miss && await cur() === 'pn' && await inView(), P('다 찍으면 다음 문장을 짚는다 ' + await cur())); await press('A'); p = await pr(); ok(p.i === 1 && p.at === 0 && await cur() === 'z0', P('다음 문장')); ok(await go('pg') >= 0 && await inView(), P('모르겠다까지 간다')); await press('A'); p = await pr(); ok(p.over && p.miss === 1 && await cur() === 'pn', P('모르겠다')); await press('A'); ok(await ovId() === 'sum' && await cur() === 'close' && await inView(), P('마친 창 ' + await cur())); await reach('마친 창'); await press('B'); ok(await ovId() === '' && await page.$eval('#btnRev', e => e.hidden) && !!(await cur()) && await inView(), P('B 로 책장 ' + await cur()));
    // 푼 뒤: 찍다가 B 로 건너뛰면 푼 창. 어려운 판도 방향 단추만으로
    await page.evaluate(() => { HWALJA.db().lvMode = 3; HWALJA.db().rv = {}; HWALJA.title(); }); ok(await go('xa3') >= 0, P('셋째 줄까지 간다')); await press('A'); const hs = await page.evaluate(() => [HWALJA.G.tier, HWALJA.G.L.sol]); ok(hs[0] === 3, P('어려움의 판이 열린다')); await walk(hs[1]); await page.waitForFunction(() => HWALJA.G.ovId === 'press' && !document.getElementById('ov').hidden); await step(20); ok(await cur() === 'z0', P('풀고 나면 통째로 찍기')); await stamp('푼 뒤'); await press('A'); await card(); ok(!!(await cur()) && await inView(), P('찍고 나면 푼 창 ' + await cur())); await press('X'); await walk(hs[1]); await page.waitForFunction(() => HWALJA.G.ovId === 'press' && !document.getElementById('ov').hidden); await step(20); await press('B'); await card(); ok((await st()).won, P('B 로 건너뛰면 푼 창')); await press('Y'); ok(await st() === null, P('Y 로 책장으로')); await page.evaluate(() => { HWALJA.OPT.lv = 1; HWALJA.OPT.press = false; HWALJA.db().lvMode = 0; HWALJA.title(); }); await step(20); }

  // ---------- A · B 바꾸기: 아래가 A ----------
  ok(await st() === null && await go('swap') >= 0 && await inView(), P('A · B 바꾸기 단추까지 간다')); await press('A'); ok(/지금은 아래쪽 단추가 A/.test(await T('#padNote')), P('뒤집으면 안내가 바뀐다')); await go('xa1'); await press('B'); ok((await st() || {}).id === 'a1', P('이제 아래쪽 단추가 A')); await press('right'); await press('A'); ok((await st()).n === 0, P('오른쪽 단추(이제 B)로 되돌린다')); await press('right'); await press('Y'); ok((await st()).n === 0 && (await st()).hist === 2, P('왼쪽 단추가 X: 처음부터')); await press('X'); ok(await ovId() === 'quit', P('위쪽 단추가 Y: 책으로')); await press('B');
  await page.evaluate(() => { window.__pads = []; }); await step(20); ok(!(await page.$eval('body', e => e.classList.contains('padon'))) && (await ring()).n === 0, P('컨트롤러를 뽑으면 짚은 자리 표시가 사라진다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(), PRO = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)';
  await Promise.all([['desktop', PRO], ['phone', PRO], ['xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)']].filter(a => !process.argv[2] || process.argv[2] === a[0]).map(a => run(browser, ...a).catch(e => { bad.push(a[0]); console.log(`  ✗ [${a[0]}] 멈춤: ` + String(e.stack || e).slice(0, 700)); })));
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
