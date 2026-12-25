// 열두 물길 컨트롤러 검사: 가짜 컨트롤러로 한 판을 끝까지 둔다(연출 끔).   node test/pad.cjs [desktop · phone · xbox]
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const DIRS = ['', 'left', 'right', 'up', 'down'];

async function run(browser, kind, id, map, seed) {
  const phone = kind === 'phone';
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; });
  await page.goto('file://' + PAGE + '?fast=1&seed=' + seed);
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y. 패드 이름과 상관없다
  const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
  let presses = 0;
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async (...ks) => { for (const k of ks) { presses++; await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); } };
  const cur = () => page.evaluate(() => PD.key), T = sel => page.$eval(sel, e => e.textContent);
  const st = () => page.evaluate(() => { const { G, MG } = MULGIL; if (!G.S) return null; return { run: G.run, ended: G.ended, turn: G.turn, turns: G.turns, sel: G.sel, order: G.order, loc: G.S.loc, miss: G.miss, helps: G.helps, hist: G.hist.length, tip: G.tip && Object.keys(G.tip.on).map(Number), good: MG.check(G.S.loc, G.map).ok, draws: G.draws }; });
  const none = () => page.evaluate(() => MULGIL.G.S === null), ovId = () => page.evaluate(() => document.getElementById('ov').hidden ? '' : MULGIL.G.ovId);
  const ring = () => page.evaluate(() => { const e = document.querySelectorAll('.padc'); return { n: e.length, seen: Array.from(e).some(x => { const c = getComputedStyle(x); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0; }) }; });
  // 짚은 자리가 화면 안에 있고, 밑에 붙어 있는 내 패 · 위에 붙은 머리줄에 가려지지 않는다
  const inView = () => page.evaluate(() => { const e = document.querySelector('.padc'); if (!e) return false; const r = e.getBoundingClientRect(); if (!(r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1)) return false; const o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!o && (e.contains(o) || o.contains(e)); });
  // 지금 자리에서 방향 단추만으로 갈 수 있는 자리마다 가장 짧은 길. 실제로 눌러서가 아니라 옮기는 셈만 돌려 본다.
  // 위아래로 갈 때는 처음 있던 세로줄을 기억하므로 (자리, 세로줄)을 하나로 친다. want 를 주면 거기까지만 찾는다
  const paths = want => page.evaluate(want => {
    const start = PD.key, cx = PD.cx, pt = PD.pt, last = Object.assign({}, PD.last), moved = document.body.classList.contains('padmoved'), top = document.scrollingElement.scrollTop, box = document.getElementById('ovBody'), btop = box.scrollTop, keep = [MULGIL.G.at, MULGIL.G.idx, MULGIL.G.spot];
    const id = () => PD.key + '|' + Math.round(PD.cx), first = [start, cx, []], seen = { [start]: [] }, been = { [id()]: 1 }, q = [first], put = (k, x) => { PD.key = k; PD.cx = x; }, go = d => { const to = PD.cfg.dir ? PD.cfg.dir(d, PD.cur()) : null; if (to) { PD.set(to); return true; } return PD.move(d); };
    document.body.classList.add('padmoved');
    while (q.length && !(want && seen[want])) { const [k, x, way] = q.shift(); for (const d of [1, 2, 3, 4]) { put(k, x); const el = PD.cur(); if (k && !el) continue; if (el) MULGIL.look(el); if (!go(d)) continue; MULGIL.look(PD.cur()); if (been[id()]) continue; been[id()] = 1; const w = way.concat(d); if (!(PD.key in seen)) seen[PD.key] = w; q.push([PD.key, PD.cx, w]); } }
    document.body.classList.toggle('padmoved', moved); put(start, cx); PD.cur(); PD.pt = pt; PD.last = last; [MULGIL.G.at, MULGIL.G.idx, MULGIL.G.spot] = keep; document.scrollingElement.scrollTop = top; box.scrollTop = btop;
    const all = Array.from(PD.cfg.root().querySelectorAll('button,[data-pad]')).filter(b => !b.disabled && b.offsetParent !== null).map(b => b.id ? '#' + b.id : b.dataset.k || '').filter(Boolean); return { seen, all };
  }, want);
  const go = async key => { for (let k = 0; k < 6; k++) { if (await cur() === key) return k; const p = (await paths(key)).seen[key]; if (!p || !p.length) return -1; for (const d of p) await press(DIRS[d]); } return await cur() === key ? 6 : -1; };
  const reach = async (msg, own = []) => { const r = await paths(), lost = r.all.filter(k => !(k in r.seen) && !own.includes(k)); ok(r.all.length > 0 && lost.length === 0, P(`${msg}: 보이는 단추 ${r.all.length}개에 모두 갈 수 있다${lost.length ? ' · 못 감 ' + lost.join(' ') : ''}`)); return r; };
  const idle = async () => { await page.waitForFunction(() => { const G = MULGIL.G; return !G.busy && (G.turn === 'A' || G.ended || !G.run); }); await step(20); };
  const W = await page.evaluate(() => MULGIL.T.map(t => ({ cell: `c${t.r}-${t.c}`, pond: 'p' + t.e }))), best = () => page.evaluate(() => { const { G, MG } = MULGIL, b = MG.best(G.S.loc, 'A', G.map, false); return b && b.moves; });

  // ---------- 연결 · 처음 화면 ----------
  ok(/연결한 뒤/.test(await T('#padNote')) && !(await page.$eval('body', e => e.classList.contains('padon'))) && await page.$eval('[data-k="swap"]', e => getComputedStyle(e).display === 'none'), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20); ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'xeum' && await none(), P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 첫 판을 짚는다')); await hold(BTN.A, false); await step(20);
  ok(/지금은 오른쪽 단추가 A/.test(await T('#padNote')), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽')); await reach('처음 화면'); await press('L', 'R', 'ZL', 'ZR', 'X', 'Y', 'B'); ok(await none() && await ovId() === '' && await cur() === 'xeum', P('처음 화면에서 L · R · ZL · ZR · X · Y · B 는 아무 일도 없다'));
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close' && await page.$eval('#ovBody p.padonly', e => getComputedStyle(e).display !== 'none'), P('− 로 놀이법 · 컨트롤러 줄이 보인다')); await reach('놀이법'); await press('minus'); ok(await ovId() === '' && await cur() === 'xeum', P('− 를 다시 누르면 닫히고 짚던 자리로'));
  const tab = () => page.$eval('#ovBody .tabs .on', b => b.dataset.tab); await press('plus'); ok(await ovId() === 'table' && await cur() === 'close' && await tab() === 'eum', P('+ 로 오수혈 표')); await press('R'); ok(await tab() === 'yang', P('표에서 R 은 양경')); await press('R'); ok(await tab() === 'rx', P('한 번 더 R 은 사암 처방')); await reach('사암 처방'); await press('L', 'L'); ok(await tab() === 'eum', P('표에서 L 은 앞 장')); await press('B'); ok(await ovId() === '', P('B 로 덮는다'));
  ok(await go('x' + map) >= 0 && await inView(), P('판까지 간다')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('A 로 판을 고르면 여는 창')); await reach('여는 창'); await press('B'); ok(await ovId() === '' && await st() === null && await cur() === 'x' + map, P('B 로 돌아가면 처음 화면의 짚던 자리로')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 고르면 여는 창')); await press('plus'); ok(await ovId() === 'table', P('+ 로 표 먼저 보기')); await press('plus'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 누르면 여는 창으로')); await press('A'); await idle(); let s = await st(); ok(s.run && s.turns === 1 && !s.helps, P('A 로 시작한다 · 열기 전에 본 표는 도움으로 안 센다'));

  // ---------- 집기와 놓기 ----------
  ok(await cur() === 'i' + s.order[0] && (await ring()).seen && await inView(), P('첫 패를 짚고 있다 · 테가 보인다')); ok((await page.$$eval('kbd.padonly', e => e.filter(k => k.offsetParent).length)) > 0 && (await page.$$eval('kbd.keyonly', e => e.filter(k => k.offsetParent).length)) === 0, P('글쇠 표시가 단추 표시로 바뀐다')); await reach('첫 차례'); await press('right'); ok(await cur() === 'i' + s.order[1], P('오른쪽: 옆 패')); await press('left', 'left'); ok(await cur() !== 'i' + s.order[0] && /^i/.test(await cur()), P('왼쪽 끝에서는 오른쪽 끝으로 돈다')); await press('right');
  await press('X', 'B'); s = await st(); ok(s.turns === 1 && s.sel === -1, P('놓은 것이 없으면 X 도 B 도 안 듣는다'));
  const a = s.order[0]; ok(await go('i' + a) >= 0, P('첫 패로 돌아온다')); await press('A'); s = await st(); ok(s.sel === a && await cur() === W[a].cell && await inView(), P('A 로 집으면 제 자리를 짚는다(자리가 적힌 패) ' + await cur())); await reach('집은 뒤'); await press('B'); ok((await st()).sel === -1 && await cur() === 'i' + a, P('B 로 내려놓으면 그 패로'));
  await press('A'); await press('A'); s = await st(); ok(s.loc[a] === 'R' && /^i/.test(await cur()), P('A A 로 놓고 다시 내 패를 짚는다')); await press('B'); ok((await st()).loc[a] === 'A', P('B 로 되돌린다'));
  await press('L'); ok(/^c|^p/.test(await cur()) || (await cur())[0] === 'i', P('L 로 지도 쪽 ' + await cur())); await press('L'); ok(/^i/.test(await cur()), P('L 로 다시 내 패'));
  // 지도로 건너가 놓인 패를 못으로 옮긴다
  await go('i' + a); await press('A', 'A'); await press('L'); ok(await cur() === W[a].cell || await go(W[a].cell) >= 0, P('지도에 놓인 패를 짚는다')); await press('A'); ok((await st()).sel === a && await cur() === W[a].pond && await inView(), P('집으면 제 못을 짚는다')); await press('A'); ok((await st()).loc[a] === 'P', P('못으로 옮긴다')); await press('B', 'B'); ok((await st()).loc[a] === 'A', P('둘을 되돌린다'));
  await press('R'); ok((await st()).order.length === s.order.length + (s.loc[a] === 'R' ? 1 : 0), P('R 로 정리')); await press('ZL'); s = await st(); ok(s.helps === 1, P('ZL 로 훈수')); await reach('훈수 뒤');
  await press('plus'); ok(await ovId() === 'table' && (await st()).helps === 2, P('놀이 중에 + 로 표')); await press('plus'); ok(await ovId() === '' && /^i/.test(await cur()), P('+ 로 덮고 내 패로'));
  const t0 = (await st()).turns; await press('Y'); await idle(); s = await st(); ok(s.turns === t0 + 1 && s.draws === 1, P('Y 로 패를 뜬다'));

  // ---------- 한 판을 끝까지 ----------
  let k0 = presses, laid = 0, stuck = false;
  for (let t = 0; t < 60 && !stuck && !(await st()).ended; t++) {
    const mv = await best(); if (!mv) { await press('Y'); await idle(); continue; }
    for (const m of mv) { s = await st(); const from = s.loc[m.i] === 'R' ? W[m.i].cell : 'i' + m.i, to = m.to === 'R' ? W[m.i].cell : W[m.i].pond; if (await go(from) < 0) { const r = await paths(); stuck = true; ok(false, P(`패 ${from}(${s.loc[m.i]}) 까지 못 간다 · 지금 ${await cur()} · 갈 수 있는 데 ${Object.keys(r.seen).join(' ')} · 보이는 데 ${r.all.join(' ')}`)); break; } await press('A'); if (await go(to) < 0 || !(await inView())) { stuck = true; ok(false, P(`놓을 데 ${to} 까지 못 가거나 가려진다`)); break; } await press('A'); laid++; if ((await st()).loc[m.i] !== m.to) { stuck = true; ok(false, P('안 놓였다 ' + m.i)); break; } }
    if (stuck) break; if (!(await st()).good) { ok(false, P('물이 덜 들었다')); break; } if (t === 2) await reach('판의 가운데'); await press('X'); await idle();
  }
  if (stuck) return ctx.close(); await page.waitForFunction(() => MULGIL.G.ovId === 'end' && !MULGIL.G.busy); await step(20); ok(/먼저 다 놓았다|비겼다|더 놓을 데가/.test(await T('#ovBody h2')), P('컨트롤러만으로 판을 끝낸다')); console.log(`  ${kind}: 패 하나 옮기는 데 ${((presses - k0) / Math.max(1, laid)).toFixed(1)}번 누름`);
  ok(await cur() === 'again', P('끝 창: 한 판 더를 짚는다')); await reach('끝 창'); await press('L', 'R', 'X', 'Y', 'B', 'plus', 'minus'); ok(await ovId() === 'end', P('끝 창에서 다른 단추는 아무 일도 없다')); ok(await go('home') >= 0, P('판 고르기까지 간다')); await press('A'); ok(await none(), P('처음 화면으로'));

  // ---------- 가려진 패: ZR 로 알아보기 · 엉뚱한 자리 ----------
  for (let k = 0; k < 3 && !/처음부터 가림/.test(await T('#btnGuide')); k++) { ok(await go('#btnGuide') >= 0, P('패의 자리 단추까지 간다')); await press('A'); } await go('xmun'); await press('A'); await press('A'); await idle(); s = await st(); ok(s.run && await page.$$eval('#tray .mk', e => e.length) === 0, P('처음부터 가림'));
  await press('ZR'); s = await st(); ok(s.helps === 1 && await page.$$eval('#tray .mk', e => e.length) === 1, P('ZR 로 짚은 패를 알아본다')); await press('right', 'A'); ok(await cur() === 'c0-2', P('가려진 패를 집으면 답이 아닌 첫 자리를 짚는다 ' + await cur())); await reach('가려진 패를 집음'); const i = (await st()).sel; ok(await go(W[i].cell) >= 0 && await inView(), P('방향 단추로 제 자리까지 간다')); await press('A'); ok((await st()).loc[i] === 'R', P('놓는다')); const q = (await st()).order[0]; await go('i' + q); await press('A'); ok(await cur() === W[i].cell || /^[cp]/.test(await cur()), P('다음 패는 아까 놓은 언저리에서 시작한다'));
  { const wrong = await page.evaluate(q => { const t = MULGIL.T[q]; return `c${(t.r + 1) % 12}-${t.c}`; }, q); if (await go(wrong) >= 0) { await press('A'); s = await st(); ok(s.miss === 1 && s.sel === q && await cur() === W[q].cell, P(`엉뚱한 자리에 놓으면 바른 자리를 짚어 준다: 틀림 ${s.miss} · 집은 패 ${s.sel}/${q} · 짚은 데 ${await cur()}/${W[q].cell}`)); } }
  // 수문까지 갈 수 있나
  await press('B'); await go('i' + q); await press('A'); ok(await go('gbo') >= 0 && await inView(), P('수문의 보 줄까지 간다')); await press('A'); s = await st(); ok(s.loc[q] === 'K', P('수문에 넣는다')); ok(await go('gbo') >= 0, P('넣은 줄을 짚는다')); await press('A'); ok((await st()).loc[q] === 'A', P('A 로 도로 뺀다'));
  await press('B', 'B'); ok(await go('hquit') >= 0, P('그만까지 간다')); await press('A'); ok(await ovId() === 'quit', P('묻는다')); await go('home'); await press('A'); ok(await none(), P('처음 화면으로'));

  // ---------- A · B 바꾸기: 아래가 A ----------
  ok(await go('swap') >= 0, P('A · B 바꾸기 단추까지 간다')); await press('A'); ok(/지금은 아래쪽 단추가 A/.test(await T('#padNote')), P('뒤집으면 안내가 바뀐다')); await go('xyang'); await press('B'); ok(await ovId() === 'intro', P('이제 아래쪽 단추가 A')); await press('B'); await idle(); await press('B'); ok((await st()).sel >= 0, P('시작하고 패를 집는다')); await press('A'); ok((await st()).sel === -1, P('뒤집은 뒤의 B(오른쪽)로 내려놓는다'));
  await page.evaluate(() => { window.__pads = []; }); await step(20); ok(!(await page.$eval('body', e => e.classList.contains('padon'))) && (await ring()).n === 0, P('컨트롤러를 뽑으면 짚은 자리 표시가 사라진다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(), PRO = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)';
  await Promise.all([['desktop', PRO, 'dul', 21], ['phone', PRO, 'eum', 37], ['xbox', 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'yang', 5]].filter(a => !process.argv[2] || process.argv[2] === a[0]).map(a => run(browser, ...a).catch(e => { bad.push(a[0]); console.log(`  ✗ [${a[0]}] 멈춤: ` + String(e.stack || e).slice(0, 700)); })));
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
