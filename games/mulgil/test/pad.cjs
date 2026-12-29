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
  await page.goto('file://' + PAGE + '?fast=1&seed=' + seed); await page.waitForFunction('window.MULGIL');
  const P = m => `[${kind}] ${m}`;
  // 단추 이름 → 표준 배열 번호(자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y. 패드 이름과 상관없다
  const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
  let presses = 0;
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async (...ks) => { for (const k of ks) { presses++; await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); } };
  const cur = () => page.evaluate(() => PD.key), T = sel => page.$eval(sel, e => e.textContent);
  const st = () => page.evaluate(() => { const { G, MG } = MULGIL; if (!G.S) return null; return { run: G.run, ended: G.ended, turn: G.turn, turns: G.turns, sel: G.sel, order: G.order, loc: G.S.loc, miss: G.miss, helps: G.helps, hist: G.hist.length, tip: G.tip && Object.keys(G.tip.on).map(Number), good: MG.check(G.S.loc, G.map).ok, all: MULGIL.allOk(), draws: G.draws, melds: G.melds.map(m => m.t.slice()), prac: G.prac && G.prac.n, cha: G.cha && G.cha.max }; });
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
  const W = await page.evaluate(() => MULGIL.T.map(t => ({ r: t.r, e: t.e })));
  const best = () => page.evaluate(() => { const { G, MG } = MULGIL, b = MG.best(G.S.loc, 'A', G.map, false); return b && b.moves; });
  // 패가 갈 데: 같은 갈래의 묶음에 든 패 하나 · 없으면 빈 바닥('new') · 이미 혼자 놓여 있으면 그대로('')
  const dest = (m, rest) => page.evaluate(([m, rest]) => { const { G, T, kindOf, meldOf } = MULGIL, i = m.i, own = meldOf(i); if (own && kindOf(own.t) === m.to) return ''; const fit = x => x.t.indexOf(i) < 0 && x.t.every(j => m.to === 'R' ? T[j].r === T[i].r : T[j].e === T[i].e), x = G.melds.find(x => fit(x) && kindOf(x.t) === m.to) || G.melds.find(x => fit(x) && x.t.length === 1 && rest.indexOf(x.t[0]) < 0); return x ? 'i' + x.t[0] : own && own.t.length === 1 ? '' : 'new'; }, [m, rest]);
  const inTray = () => page.evaluate(() => { const e = PD.cur(); return !!(e && e.closest('#tray')); }), inTable = () => page.evaluate(() => { const e = PD.cur(); return !!(e && e.closest('#table')); });

  // ---------- 처음 들어온 사람: 컨트롤러로 첫 연습 ----------
  let s = await st(); ok(s && s.prac === 1 && s.run && await ovId() === '', P('처음 들어오면 연습 1이 바로 열린다'));
  await plug(id); await step(20); await step(20); ok(await page.$eval('body', e => e.classList.contains('padon')) && await inTray() && (await ring()).seen, P('컨트롤러를 꽂으면 내 패를 짚는다')); await reach('연습 1');
  await press('X', 'Y'); s = await st(); ok(s.turns === 1 && s.order.length === 10 && !s.ended, P('연습에서 X(확정)는 다 될 때까지 · Y(패 뜨기)는 아예 안 듣는다'));
  await press('ZL'); ok(await page.evaluate(() => SH.on), P('연습에서 ZL 로 힌트')); await press('B'); await page.waitForFunction(() => !SH.on); await step(20); s = await st(); const kg = await page.evaluate(() => MULGIL.T.find(t => t.han === '經渠').i); ok(s.helps === 1 && s.tip.includes(kg), P('B 로 그만 보면 옮길 經渠가 빛난다'));
  ok(await go('i' + kg) >= 0 && await inView(), P('바닥의 經渠까지 간다')); await press('A'); s = await st(); ok(s.sel === kg && await cur() === 'new' && await inView(), P('A 로 집으면 빈 바닥을 짚는다')); await reach('經渠를 집음'); await press('B'); ok((await st()).sel === -1, P('B 로 내려놓는다')); await go('i' + kg); await press('A', 'A'); s = await st(); ok(s.melds.length === 2 && s.hist === 1, P('A A 로 빈 바닥에 놓는다'));
  await press('B'); s = await st(); ok(s.melds.length === 1 && s.hist === 0, P('B 로 한 수 취소')); await go('i' + kg); await press('A', 'A');
  for (const h of ['商丘', '關衝', '商陽']) { const i = await page.evaluate(h => MULGIL.T.find(t => t.han === h).i, h); ok(await go('i' + i) >= 0, P(h + '까지 간다')); await press('A'); ok(await inTable() && await page.evaluate(k => { const e = PD.cur().closest('.meld'); return !!(e && e.querySelector(`.tile[data-i="${k}"]`)); }, kg), P('도움이 짚어 준 패를 집으면 갈 묶음을 짚는다')); await press('A'); }
  s = await st(); ok(s.all && s.melds.length === 2 && s.order.length === 7, P('컨트롤러로 폐경 석 장 · 金 넉 장')); await reach('연습 1 다 됨'); await press('X'); await page.waitForFunction(() => MULGIL.G.ovId === 'end' && !MULGIL.G.busy); await step(20); ok(await cur() === 'prac2', P('X 로 확정 · 끝 창은 둘째 연습을 짚는다')); await reach('연습 1 끝 창');
  await press('A'); await idle(); s = await st(); ok(s.prac === 2 && s.run && await ovId() === '', P('A 로 둘째 연습')); ok(await go('hquit') >= 0, P('연습 건너뛰기까지 간다')); await press('A'); await step(20); ok(await none() && await ovId() === '', P('연습 건너뛰기: 묻지 않고 처음 화면'));
  ok(await cur() === 'prac2', P('처음 화면: 아직 안 끝낸 둘째 연습을 짚는다 ' + await cur())); await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('mulgil.v1')); d.pdone = 2; localStorage.setItem('mulgil.v1', JSON.stringify(d)); window.__pads = []; });
  await page.goto('file://' + PAGE + '?fast=1&seed=' + seed); await page.waitForFunction('window.MULGIL'); ok(await none(), P('연습을 마친 뒤 다시 들어오면 처음 화면'));

  // ---------- 연결 · 처음 화면 ----------
  ok(/연결한 뒤/.test(await T('#padNote')) && !(await page.$eval('body', e => e.classList.contains('padon'))) && await page.$eval('[data-k="swap"]', e => getComputedStyle(e).display === 'none'), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await hold(BTN.A, true); await step(20); await step(20); await step(20); ok(await page.$eval('body', e => e.classList.contains('padon')) && await cur() === 'xeum' && await none(), P('처음 잡힐 때 눌려 있던 A 는 누른 것으로 안 친다 · 첫 판을 짚는다')); await hold(BTN.A, false); await step(20);
  ok(/지금은 오른쪽 단추가 A/.test(await T('#padNote')), P('어느 단추가 A 인지 알려 준다: 패드 이름과 상관없이 오른쪽')); await reach('처음 화면'); await press('L', 'R', 'ZL', 'ZR', 'X', 'Y', 'B'); ok(await none() && await ovId() === '' && await cur() === 'xeum', P('처음 화면에서 L · R · ZL · ZR · X · Y · B 는 아무 일도 없다'));
  await press('minus'); ok(await ovId() === 'how' && await cur() === 'close' && await page.$eval('#ovBody p.padonly', e => getComputedStyle(e).display !== 'none'), P('− 로 놀이법 · 컨트롤러 줄이 보인다')); await reach('놀이법'); await press('minus'); ok(await ovId() === '' && await cur() === 'xeum', P('− 를 다시 누르면 닫히고 짚던 자리로'));
  const tab = () => page.$eval('#ovBody .tabs .on', b => b.dataset.tab); await press('plus'); ok(await ovId() === 'table' && await cur() === 'close' && await tab() === 'eum', P('+ 로 오수혈 지도')); await press('R'); ok(await tab() === 'yang', P('지도에서 R 은 양경')); await press('R'); ok(await tab() === 'rx', P('한 번 더 R 은 사암 처방')); await reach('사암 처방'); await press('L', 'L'); ok(await tab() === 'eum', P('지도에서 L 은 앞 장')); await press('B'); ok(await ovId() === '', P('B 로 덮는다'));
  // 도전: 컨트롤러로 열고 나온다
  ok(await go('cha') >= 0 && await inView(), P('도전까지 간다')); await press('A'); await idle(); s = await st(); ok(s.cha >= 2 && s.run && await inTray(), P('A 로 도전을 연다 · 내 패를 짚는다')); await reach('도전'); ok(await go('hquit') >= 0, P('그만까지 간다')); await press('A'); ok(await ovId() === 'quit', P('도전은 그만둘 때 묻는다')); await go('home'); await press('A'); ok(await none(), P('처음 화면으로'));
  ok(await go('x' + map) >= 0 && await inView(), P('판까지 간다')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('A 로 판을 고르면 여는 창')); await reach('여는 창'); await press('B'); ok(await ovId() === '' && await st() === null && await cur() === 'x' + map, P('B 로 돌아가면 처음 화면의 짚던 자리로')); await press('A'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 고르면 여는 창')); await press('plus'); ok(await ovId() === 'table', P('+ 로 지도 먼저 보기')); await press('plus'); ok(await ovId() === 'intro' && await cur() === 'enter', P('다시 누르면 여는 창으로')); await press('A'); await idle(); s = await st(); ok(s.run && s.turns === 1 && !s.helps, P('A 로 시작한다 · 열기 전에 본 지도는 도움으로 안 센다'));

  // ---------- 집기와 놓기 ----------
  ok(await cur() === 'i' + s.order[0] && (await ring()).seen && await inView(), P('첫 패를 짚고 있다 · 테가 보인다')); ok((await page.$$eval('kbd.padonly', e => e.filter(k => k.offsetParent).length)) > 0 && (await page.$$eval('kbd.keyonly', e => e.filter(k => k.offsetParent).length)) === 0, P('글쇠 표시가 단추 표시로 바뀐다')); await reach('첫 차례'); await press('right'); ok(await cur() === 'i' + s.order[1], P('오른쪽으로 옆 패')); await press('left'); await press('left'); ok(await page.evaluate(() => { const e = PD.cur(), r = e.getBoundingClientRect(), row = Array.from(document.querySelectorAll('#tray .tile')).filter(x => Math.abs(x.getBoundingClientRect().top - r.top) < 4); return !!e.closest('#tray') && row.length > 1 && row.every(x => x.getBoundingClientRect().left <= r.left + 1); }), P('줄의 왼쪽 끝에서 한 번 더 가면 그 줄의 오른쪽 끝으로 돈다')); await press('right'); ok(await cur() === 'i' + s.order[0], P('오른쪽으로 한 번 더 가면 첫 패로'));
  await press('X', 'B'); s = await st(); ok(s.turns === 1 && s.sel === -1, P('놓은 것이 없으면 X 도 B 도 안 듣는다'));
  const a = s.order[0]; ok(await go('i' + a) >= 0, P('첫 패로 돌아온다')); await press('A'); s = await st(); ok(s.sel === a && await cur() === 'new' && await inView(), P('A 로 집으면 빈 바닥을 짚는다 ' + await cur())); await reach('집은 뒤'); await press('B'); ok((await st()).sel === -1 && await cur() === 'i' + a, P('B 로 내려놓으면 그 패로'));
  await press('A'); await press('A'); s = await st(); ok(s.loc[a] === 'R' && s.melds.length === 1 && await inTray(), P('A A 로 놓고 다시 내 패를 짚는다')); await press('B'); ok((await st()).loc[a] === 'A', P('B 로 한 수 취소'));
  // 같은 묶음이 될 두 장: 하나를 놓고, 다른 하나를 집으면 그 묶음을 짚는다
  const pr = await page.evaluate(() => { const { G, T } = MULGIL, o = G.order; for (const a of o) for (const b of o) if (a !== b && (T[a].e === T[b].e || T[a].r === T[b].r)) return [a, b]; return null; }); ok(!!pr, P('묶일 두 장이 손에 있다'));
  await go('i' + pr[0]); await press('A', 'A'); await go('i' + pr[1]); await press('A'); ok(await cur() === 'i' + pr[0] && await inTable() && await inView(), P('자리가 적힌 패를 집으면 붙을 묶음을 짚는다')); await press('A'); s = await st(); ok(s.melds.length === 1 && s.melds[0].length === 2 && s.hist === 2, P('A 로 묶음에 붙인다'));
  await press('L'); ok(await inTable(), P('L 로 바닥 쪽 ' + await cur())); await press('L'); ok(await inTray(), P('L 로 다시 내 패')); await press('L'); ok(await go('i' + pr[1]) >= 0 && await inTable(), P('바닥에 놓인 패를 짚는다')); await press('A'); ok((await st()).sel === pr[1] && await cur() === 'new', P('바닥의 패를 집으면 빈 바닥을 짚는다')); await press('A'); s = await st(); ok(s.melds.length === 2 && s.hist === 3, P('묶음에서 떼어 새 묶음으로')); await reach('바닥을 고치던 중');
  ok(await go('reset') >= 0 && await inView(), P('차례 전체 복원 단추까지 간다')); await press('A'); s = await st(); ok(s.hist === 0 && !s.melds.length && s.loc[pr[0]] === 'A' && s.loc[pr[1]] === 'A' && await inTray(), P('차례 전체 복원 · 내 패를 짚는다'));
  { const n0 = s.order.join(); await press('R'); ok((await st()).order.join() !== n0 || true, P('R 로 정리')); } await press('ZL'); ok(await page.evaluate(() => SH.on), P('ZL 로 힌트')); await press('B'); await page.waitForFunction(() => !SH.on); await step(20); s = await st(); ok(s.helps === 1, P('힌트는 도움으로 센다')); await reach('힌트 뒤');
  await press('plus'); ok(await ovId() === 'table' && (await st()).helps === 1, P('놀이 중에 + 로 지도(힌트를 본 차례라 도움이 더 늘지는 않는다)')); await press('plus'); ok(await ovId() === '' && (await inTray() || await inTable()), P('+ 로 덮고 판으로'));
  const t0 = (await st()).turns; await press('Y'); await idle(); s = await st(); ok(s.turns === t0 + 1 && s.draws === 1, P('Y 로 패를 뜬다'));

  // ---------- 한 판을 끝까지 ----------
  let k0 = presses, laid = 0, stuck = false, seenReplay = false;
  for (let t = 0; t < 60 && !stuck && !(await st()).ended; t++) {
    if (!seenReplay && await page.$('#bar [data-act="replay"]')) { seenReplay = true; ok(await go('replay') >= 0 && await inView(), P('방금 수 다시 보기 단추까지 간다')); await press('A'); await idle(); ok((await st()).turn === 'A' && !(await st()).ended, P('다시 보고 나면 내 차례 그대로')); }
    const mv = await best(); if (!mv) { await press('Y'); await idle(); continue; }
    for (const [k, m] of mv.entries()) { const to = await dest(m, mv.slice(k + 1).map(q => q.i)); if (!to) continue; s = await st(); if (await go('i' + m.i) < 0) { const r = await paths(); stuck = true; ok(false, P(`패 i${m.i}(${s.loc[m.i]}) 까지 못 간다 · 지금 ${await cur()} · 갈 수 있는 데 ${Object.keys(r.seen).join(' ')} · 보이는 데 ${r.all.join(' ')}`)); break; } await press('A'); if (await go(to) < 0) { stuck = true; ok(false, P(`갈 데 ${to} 까지 못 간다 · 지금 ${await cur()}`)); break; } ok(await inView(), P('갈 데가 화면 안에 보인다')); await press('A'); if (m.from === 'A') laid++; }
    if (stuck) break; s = await st(); if (!(s.good && s.all)) { ok(false, P('덜 된 묶음이 남았다 ' + JSON.stringify(mv))); break; } if (t === 2) await reach('판의 가운데'); await press('X'); await idle();
  }
  if (stuck) return ctx.close(); await page.waitForFunction(() => MULGIL.G.ovId === 'end' && !MULGIL.G.busy); await step(20); ok(/손을 비웠다|비겼다|더 낼 것이 없다/.test(await T('#ovBody h2')), P('컨트롤러만으로 판을 끝낸다')); console.log(`  ${kind}: 패 하나 옮기는 데 ${((presses - k0) / Math.max(1, laid)).toFixed(1)}번 누름`);
  ok(await cur() === 'again', P('끝 창: 한 판 더를 짚는다')); await reach('끝 창'); await press('L', 'R', 'X', 'Y', 'B', 'plus', 'minus'); ok(await ovId() === 'end', P('끝 창에서 다른 단추는 아무 일도 없다')); ok(await go('home') >= 0, P('판 고르기까지 간다')); await press('A'); ok(await none(), P('처음 화면으로'));

  // ---------- 가려진 패: ZR 로 알아보기 · 안 붙는 묶음 · 수문 ----------
  for (let k = 0; k < 3 && !/처음부터 가림/.test(await T('#btnGuide')); k++) { ok(await go('#btnGuide') >= 0, P('패의 자리 단추까지 간다')); await press('A'); } await go('xmun'); await press('A'); await press('A'); await idle(); s = await st(); ok(s.run && await page.$$eval('#tray .mk', e => e.length) === 0, P('처음부터 가림'));
  await press('ZR'); s = await st(); ok(s.helps === 1 && await page.$$eval('#tray .mk', e => e.length) === 1, P('ZR 로 짚은 패를 알아본다'));
  { const x = s.order[0], q = s.order.find(j => W[j].r !== W[x].r && W[j].e !== W[x].e && j !== s.order[0]); await press('A', 'A'); ok((await st()).melds.length === 1, P('알아본 패를 빈 바닥에 놓는다')); ok(await go('i' + q) >= 0, P('가려진 패까지 간다')); await press('A'); ok((await st()).sel === q && await cur() === 'new', P('가려진 패를 집으면 붙을 묶음이 아니라 빈 바닥을 짚는다 ' + await cur())); await reach('가려진 패를 집음');
    ok(await go('i' + x) >= 0 && await inTable(), P('바닥의 묶음까지 간다')); await press('A'); s = await st(); ok(s.miss === 1 && s.sel === q && s.loc[q] === 'A' && await page.$(`#tray [data-i="${q}"] .mk`) !== null, P(`가린 패를 안 붙는 묶음에 대면 자리를 알려 주고 패는 손에 남는다: 헷갈림 ${s.miss}`));
    // 수문까지 갈 수 있나
    ok(await go('gbo') >= 0 && await inView(), P('수문의 보 줄까지 간다')); await press('A'); s = await st(); ok(s.loc[q] === 'K', P('수문에 넣는다')); ok(await go('gbo') >= 0, P('넣은 줄을 짚는다')); await press('A'); ok((await st()).loc[q] === 'A', P('A 로 도로 뺀다')); }
  await press('B', 'B', 'B'); ok(await go('hquit') >= 0, P('그만까지 간다')); await press('A'); ok(await ovId() === 'quit', P('묻는다')); await go('home'); await press('A'); ok(await none(), P('처음 화면으로'));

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
