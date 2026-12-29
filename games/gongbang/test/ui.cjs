// 화면 검사: 묶은 페이지를 열어 마우스 · 끌기 · 자판 · 가짜 컨트롤러로 첫 주문을 풀고, 창 크기마다 모든 단추에 닿는지 · 넘치지 않는지 · 한자마다 독음이 있는지 본다.
//   node test/ui.cjs      (조각들을 함께 돌린다)
const path = require('path'), { chromium } = require('playwright'), records = require('../../kit/test/rec.cjs'), hanja = require('../../kit/test/hanja.cjs');
const file = path.resolve(__dirname, '../index.html');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const WALK = `(() => { const mv = d => { const to = PD.cfg.dir && PD.cfg.dir(d, PD.cur()); if (to) { PD.key = to.id ? '#' + to.id : to.dataset.k; PD.sync(); return true; } return PD.move(d); }; const key = e => e.id ? '#' + e.id : e.dataset.k, vis = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), nokey = vis.filter(b => !key(b)).map(b => b.textContent.trim().slice(0, 12)), all = vis.map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !mv(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } PD.key = s0; PD.sync(); return { miss: all.filter(k => !(k in seen)), nokey, far: Math.max(...Object.values(seen)), n: all.length }; })()`;
// 단추마다 네 방향을 눌러 본다: 그 방향에 나란히 놓인 단추가 있는데 안 가거나, 딴 데로 가거나, 가까운 것을 두고 먼 데로 가는 곳(콩팥 수비대에서 2026-12-28 에 겪은 것)
const AIM = `(() => { const mv = d => { const to = PD.cfg.dir && PD.cfg.dir(d, PD.cur()); if (to) { PD.key = to.id ? '#' + to.id : to.dataset.k; PD.sync(); return true; } return PD.move(d); }; const key = e => e.id ? '#' + e.id : e.dataset.k, ls = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && key(b)), box = e => e.getBoundingClientRect(), s0 = PD.key, x0 = PD.cx, out = [];
  for (const e of ls) for (const [d, nm] of [[1, '◀'], [2, '▶'], [3, '▲'], [4, '▼']]) {
    PD.key = key(e); PD.sync(); const p = box(e), px = p.left + p.width / 2, py = p.top + p.height / 2;
    const front = ls.filter(q => q !== e).map(q => { const r = box(q), qx = r.left + r.width / 2, qy = r.top + r.height / 2, along = d === 1 ? px - qx : d === 2 ? qx - px : d === 3 ? py - qy : qy - py, lap = d < 3 ? Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top) : Math.min(p.right, r.right) - Math.max(p.left, r.left); return { q, along, lap, size: d < 3 ? Math.min(p.width, r.width) : Math.min(p.height, r.height) }; }).filter(o => o.along > Math.max(6, o.size * .4) && o.lap > 4);      // 부채꼴로 겹친 손패의 옆 카드는 위아래로 치지 않는다
    if (!front.length) continue;
    PD.cx = px; const went = mv(d), to = ls.find(q => key(q) === PD.key), near = Math.min(...front.map(o => o.along)), hit = front.find(o => o.q === to);
    if (!went || to === e) out.push(key(e) + nm + ' 안 감'); else if (!hit) { const r = box(to), al = d === 1 ? px - r.left - r.width / 2 : d === 2 ? r.left + r.width / 2 - px : d === 3 ? py - r.top - r.height / 2 : r.top + r.height / 2 - py; if (!(al > 6 && al <= near + 2)) out.push(key(e) + nm + key(to) + ' 딴 데'); }      // 나란하지 않아도 더 가까운 줄이면 된다
    else if (hit.along > near * 2.5 + 40) out.push(key(e) + nm + key(to) + ' 건너뜀');
  }
  PD.key = s0; PD.cx = x0; PD.sync(); return out; })()`;
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
// 화면 밖으로 나간 단추(스크롤되는 상자 안은 뺀다)와 잘린 글
const SPILL = `(() => { const W = innerWidth, H = innerHeight, out = []; if (document.documentElement.scrollWidth > W + 1) out.push('가로 넘침 ' + document.documentElement.scrollWidth); if (!GBUI.G.L || !document.getElementById('ov').hidden) return out;
  for (const e of document.querySelectorAll('#scrGame button')) { if (!e.offsetParent || e.closest('#tray,#tape,.hx')) continue; const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > W + 1 || r.top < -1 || (r.bottom > H + 1 && document.documentElement.scrollHeight <= H + 1)) out.push('밖 ' + (e.dataset.k || e.textContent)); if (e.scrollWidth > e.clientWidth + 2) out.push('잘림 ' + e.textContent.slice(0, 10)); }
  return out; })()`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, more) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, ...more })).newPage(), err = []; p.setDefaultTimeout(20000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__t = 1000; window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; navigator.getGamepads = () => window.__pads; }, !!(more && more.ds));
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.GBUI && document.querySelectorAll(".lv").length > 20');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    return { p, err, pad, press, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.id || e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : GBUI.G.ovId), run: () => p.evaluate(() => GBUI.G.run), won: () => p.waitForFunction('GBUI.G.run === "win"') };
  };
  const box = (p, s) => p.locator(s).boundingBox().then(r => [r.x + r.width / 2, r.y + r.height / 2]);
  const parts = {
    async mouse() {
      const t = await open(1024, 640), { p, ov, run } = t;
      ok(await p.locator('.lv:not(:disabled)').count() >= 1 && await p.locator('.lv:disabled').count() > 0, '처음에는 뒤 주문이 잠겨 있다');
      await p.click('.lv[data-id="a1"]'); ok(await run() === 'edit' && await ov() === '', '첫 주문은 놀이법 창 없이 길잡이로 연다');
      for (const c of 'g<<d>>') { const k = await p.evaluate(() => (document.querySelector('.glow') || {}).dataset?.k); ok(k === 'c' + c, `길잡이가 ${c} 를 가리킨다: ${k}`); await p.click(`[data-k="c${c}"]`); }
      ok(await p.evaluate(() => document.querySelector('.glow').dataset.act === 'play'), '다 적으면 「돌리기」가 빛난다'); await p.click('[data-act=step]'); ok(await run() === 'pause', '「한 박」'); await p.click('[data-act=play]'); await t.won(); ok(await ov() === 'end', '끝 창');
      ok(await p.evaluate(() => GBUI.db().done.a1 && !GBUI.db().done.a1.ref || GBUI.same(GBUI.G.parts, SOL.a1)), '기록이 남는다');
      await p.click('[data-k=next]'); ok(await p.evaluate(() => GBUI.G.L.id === 'a2'), '다음 주문으로'); if (await ov()) await p.keyboard.press('Escape');
      // 끌어다 놓기 · 옮기기 · 무르기
      const from = await box(p, '[data-k="iwellu2t"]'), to = await box(p, '[data-k="h-1,1"]'); await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move((from[0] + to[0]) / 2, 300, { steps: 4 }); await p.mouse.move(...to, { steps: 4 }); await p.mouse.up();
      ok(await p.evaluate(() => GBUI.G.parts.some(x => x.t === 'well' && x.q === -1 && x.r === 1)), '재료를 끌어다 놓는다');
      await p.click('[data-k="igoal"]'); await p.click('[data-k="h1,0"]'); await p.click('[data-k="iarm"]'); await p.click('[data-k="h0,0"]'); ok(await p.evaluate(() => GBUI.G.parts.length === 3), '눌러서도 놓는다');
      // 팔이 재료를 보도록 돌리고 적는다
      for (let i = 0; i < 6 && await p.evaluate(() => GBUI.G.parts.find(x => x.t === 'arm').rot !== 4); i++) await p.click('[data-act=turn]'); for (const c of 'g<<d>>') await p.click(`[data-k="c${c}"]`); await p.click('[data-act=play]');
      await p.waitForFunction('GBUI.G.run === "fail"'); ok(/제단이 받지 않았습니다/.test((await p.textContent('#bar')).replace(/\s/g, ' ')), '土太過를 내면 까닭을 말한다'); await p.click('[data-act=play]'); ok(await run() === 'edit', '멈추고 고친다');
      await p.click('[data-k="h-1,1"]'); await p.keyboard.press('Delete'); await p.click('[data-k="iwellu2s"]'); await p.click('[data-k="h-1,1"]'); await p.keyboard.press('Control+z'); ok(await p.evaluate(() => !GBUI.G.parts.some(x => x.t === 'well')), '무르기'); if (await p.evaluate(() => !GBUI.G.hold)) await p.click('[data-k="iwellu2s"]'); await p.click('[data-k="h-1,1"]');
      await p.click('[data-act=hint]'); ok(await ov() === 'hint', '귀띔'); await p.keyboard.press('Escape'); await p.click('[data-act=play]'); await t.won(); ok(true, '맞는 재료로 바꾸면 풀린다');
      await records(p, 'gongbang', ok, { done: true, wrong: true, hint: '귀띔' });
      await p.click('[data-k=home]'); ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden), '주문 고르기로'); await p.reload(); await p.waitForFunction('window.GBUI && document.querySelectorAll(".lv").length > 20'); await p.click('.lv[data-id="a2"]'); ok(await p.evaluate(() => GBUI.G.parts.length === 3), '다시 열면 놓은 기계가 그대로 있다'); ok(!t.err.length, '오류 ' + t.err[0]); await p.context().close();
    },
    async keys() {
      const t = await open(1024, 640), { p, ov } = t; await p.evaluate(() => GBUI.start('a1')); for (const k of ['w', 'a', 'a', 's', 'd', 'd']) await p.keyboard.press(k); const s = await p.evaluate(() => GB.prog(GBUI.G.parts.find(x => x.t === 'arm')));
      if (s !== 'g<<d>>') { const how = await p.evaluate(() => { const i = [...document.scripts].map(x => x.textContent).join('').match(/CODE = \{[^}]*\}/); return i && i[0]; }); const M = {}; for (const m of (how || '').matchAll(/(Key\w|Digit\d): '(.)'/g)) M[m[2]] = M[m[2]] || m[1]; for (let i = 0; i < 30 && await p.evaluate(() => GB.prog(GBUI.G.parts.find(x => x.t === 'arm')).length); i++) await p.keyboard.press('Backspace'); await p.evaluate(() => { GBUI.G.cur.c = 0; GBUI.all(); }); for (const c of 'g<<d>>') await p.keyboard.press(M[c]); }
      ok(await p.evaluate(() => GB.prog(GBUI.G.parts.find(x => x.t === 'arm'))) === 'g<<d>>', '자판으로 적는다'); await p.keyboard.press('Space'); await t.won(); ok(await ov() === 'end', '자판만으로 푼다'); ok(!t.err.length, '오류 ' + t.err[0]); await p.context().close();
    },
    async help() {      // 힌트가 빛나게 하는 단추만 눌러서 푼다 · 대신 하기 · 보여 주기
      const t = await open(1024, 640, '&all'), { p, ov } = t; await p.evaluate(() => { GBUI.db().how = true; GBUI.db().speed = 3; });
      for (const id of ['a2', 'a3', 'c1']) {
        await p.evaluate(id => GBUI.start(id), id); await p.click('[data-act=help]'); ok(await ov() === 'help' && await p.locator('.plan > li').count() >= 4 && await p.locator('.plan > li.now').count() === 1, id + ': 푸는 순서가 단계로 보인다'); await p.click('[data-act=follow]');
        let k = 0; for (; k < 120; k++) { const g = await p.evaluate(() => { const e = document.querySelector('.glow'); return e && e.dataset.k; }); ok(!!g, id + ': 다음에 누를 곳이 빛난다 ' + k); if (!g) break; await p.click(`#scrGame [data-k="${g}"]`); if (g === 'play') break; } await t.won(); ok(k < 120, id + `: 빛나는 곳만 눌러서 푼다 (${k}번)`); await p.click('[data-act=home]');
      }
      await p.evaluate(() => GBUI.start('d2')); await p.click('[data-act=help]'); await p.click('[data-act=follow]'); for (let i = 0; i < 80 && await p.locator('[data-act=dostep]').count(); i++) await p.click('[data-act=dostep]'); await p.click('[data-act=play]'); await t.won(); ok(true, '「대신 하기」만으로 푼다'); ok(await p.evaluate(() => GBUI.db().done.d2.ref === true), '힌트의 기계 그대로면 도장이 없다'); await p.click('[data-act=home]');
      await p.evaluate(() => { GBUI.start('a4'); }); await p.click('[data-k="iwells8"]'); await p.click('[data-k="h-3,0"]'); await p.click('[data-k="iwells3"]'); await p.click('[data-k="h-3,2"]'); ok(await p.evaluate(() => GBUI.G.parts.map(x => x.w).join() === 's8,s3'), '재료를 잇달아 놓아도 먼저 놓은 것이 안 바뀐다');
      await p.click('[data-act=help]'); await p.click('[data-act=demo]'); await p.waitForTimeout(120); ok(await p.evaluate(() => !!GBUI.G.demo), '보여 주기'); await p.waitForFunction('!GBUI.G.demo', null, { timeout: 20000 }); ok(await p.evaluate(() => GBUI.G.parts.map(x => x.w).join() === 's8,s3' && GBUI.G.run === 'edit' && !GBUI.db().done.a4), '다 보여 주면 내 판이 그대로 돌아오고 푼 것으로 치지 않는다');
      await p.click('[data-act=help]'); await p.click('[data-act=demo]'); await p.waitForTimeout(100); await p.mouse.click(500, 300); ok(await p.evaluate(() => !GBUI.G.demo && GBUI.G.parts.length === 2), '아무 데나 누르면 멈춘다'); await p.evaluate(() => GBUI.start('b2')); ok(await p.evaluate(() => !GBUI.G.tut), '다음 주문에서는 꺼져 있다'); ok(!t.err.length, '오류 ' + t.err[0]); await p.context().close();
    },
    async sols() {      // 본보기 기계를 화면에서 놓고 끝까지: 규칙 검사와 화면이 같은 결과인가
      const t = await open(1024, 640, '&all'), { p } = t; for (const id of ['b4', 'c4', 'd2', 'e4']) { await p.evaluate(id => { GBUI.start(id); GBUI.db().speed = 3; }, id); await p.click('[data-act=help]'); await p.click('[data-act=refgo]'); await p.click('[data-act=play]'); await t.won(); ok(await p.evaluate(id => GBUI.db().done[id].ref === true && !GBUI.db().done[id].cost, id), id + ': 본보기 그대로면 도장이 없다'); await p.click('[data-act=home]'); }
      await p.evaluate(() => GBUI.start('year')); await p.click('[data-act=play]'); ok(await t.run() === 'edit', '빈 재료가 있으면 안 돈다');
      await p.evaluate(() => { const [s, b] = GBUI.G.L.year; const want = { 年: 's' + s, 짝: 's' + (s + 5) % 10 }; let k = 0; const w = GBUI.G.parts.filter(x => x.t === 'well'); for (const x of w) window.__fill = (window.__fill || []).concat([[x.id, want[x.tag] || 'b' + (k++ ? (b + 6) % 12 : b)]]); });
      for (const [id, w] of await p.evaluate(() => window.__fill)) { const c = await p.evaluate(id => { const x = GBUI.G.parts.find(x => x.id === id); return `h${x.q},${x.r}`; }, id); if (!await p.evaluate(id => GBUI.G.sel === id, id)) await p.click(`[data-k="${c}"]`); await p.click(`[data-k="iwell${w}"]`); if (await p.evaluate(() => !!GBUI.G.hold)) await p.click(`[data-k="${c}"]`); }
      ok(await p.evaluate(() => GBUI.G.parts.filter(x => x.t === 'well').every(x => x.w)), '해마다 주문: 재료를 갈아 끼운다'); await p.evaluate(() => { GBUI.db().speed = 3; }); await p.click('[data-act=play]'); await t.won(); ok(await p.evaluate(() => GBUI.db().year === 1), '해마다 주문을 푼다'); await p.click('[data-k=next]'); ok(await p.evaluate(() => GBUI.G.L.id === 'year' && GBUI.G.run === 'edit'), '다음 해'); ok(!t.err.length, '오류 ' + t.err[0]); await p.context().close();
    },
  };
  for (const [w, h] of [[1024, 640], [1280, 720], [1920, 1080]]) parts['pad' + w] = async () => {
    const t = await open(w, h, '&all'), { p, press, at, ov } = t; await t.pad(); await press('down'); const V = m => `${w}×${h} ${m}`;
    const see = async name => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length, V(`${name}: 못 가는 곳 ${r.miss.slice(0, 8)} · 이름 없는 단추 ${r.nokey}`)); ok(!a.length, V(`${name}: 눈앞의 단추를 건너뛴다 ${a.length} ${a.slice(0, 8).join(' / ')}`)); };
    await see('첫 화면'); await p.evaluate(() => { GBUI.db().how = true; PD.key = [...document.querySelectorAll('.lv')].find(e => e.dataset.id === 'a1').dataset.k; PD.sync(); }); await press('A'); ok(await p.evaluate(() => GBUI.G.L && GBUI.G.L.id === 'a1'), V('A 로 주문을 연다')); await see('첫 주문');
    for (const c of 'g<<d>>') { for (let i = 0; i < 9 && await at() !== 'c' + c; i++) { const [x, y] = await p.evaluate(c => { const L = e => e ? e.getBoundingClientRect().left : 0; return [L(document.querySelector('.padc')), L(document.querySelector(`[data-k="${c}"]`))]; }, 'c' + c); await press(x < y ? 'right' : 'left'); } ok(await at() === 'c' + c, V('방향으로 ' + c + ' 에 간다: ' + await at())); await press('A'); }
    await press('X'); await t.won(); ok(await ov() === 'end', V('컨트롤러만으로 푼다')); await see('끝 창');
    await p.evaluate(() => GBUI.start('d2')); await see('빈 판'); await press('ZL'); ok(/^(h|i)/.test(await at() || ''), V('ZL 로 판 · 부품: ' + await at()));
    await p.evaluate(() => { PD.key = 'iarm'; PD.sync(); }); await press('A'); ok(await p.evaluate(() => GBUI.G.hold && GBUI.G.hold.t === 'arm'), V('A 로 부품을 든다')); for (let i = 0; i < 3 && !/^h/.test(await at() || ''); i++) await press('ZL'); const r0 = await p.evaluate(() => GBUI.G.hold.rot || 0); await press('Y'); ok(await p.evaluate(() => GBUI.G.hold.rot) !== r0, V('Y 로 돌린다')); await press('A'); ok(await p.evaluate(() => GBUI.G.parts.some(x => x.t === 'arm')), V('A 로 놓는다')); await press('L'); ok(await p.evaluate(() => !GBUI.G.parts.length), V('L 로 무른다'));
    await p.evaluate(() => { GBUI.G.hold = null; GBUI.helpOv(); }); await see('힌트 창'); await p.evaluate(() => document.querySelector('[data-act=refgo]').click()); await see('다 놓은 판');
    await press('plus'); ok(await ov() === 'help', V('+ 힌트')); await see('다 놓은 뒤 힌트'); await press('B'); await press('minus'); ok(await ov() === 'how', V('− 놀이법')); await see('놀이법'); await press('B'); ok(await ov() === '', V('B 로 닫는다'));
    await p.evaluate(() => GBUI.start('year')); await see('해마다 주문'); ok(!t.err.length, '오류 ' + t.err[0]); await p.context().close();
  };
  // 창 크기: 넘침 · 한자 독음
  for (const [w, h, more] of [[1024, 640], [1512, 860], [1280, 720], [1180, 820], [1920, 1080], [820, 1180], [390, 844, { hasTouch: true, isMobile: true }], [844, 390, { hasTouch: true, isMobile: true }]]) parts['size' + w] = async () => {
    const t = await open(w, h, '&all', more), { p } = t, V = m => `${w}×${h} ${m}`;
    const look = async name => { const s = await p.evaluate(SPILL); ok(!s.length, V(`${name}: ${s.slice(0, 5).join(' / ')}`)); const r = await p.evaluate(hanja, { min: 7.9, dimOk: ':disabled,.past' }); ok(!r.bad.length, V(`${name}: 독음 ${r.bad.length} ${r.bad.slice(0, 4).join(' / ')}`)); };
    await look('첫 화면'); for (const id of ['a1', 'c5', 'd2', 'e2', 'e4', 'year']) { await p.evaluate(id => { GBUI.start(id); if (id !== 'year') { GBUI.helpOv(); document.querySelector('[data-act=refgo]').click(); } }, id); await look(id); const c = await p.evaluate(() => document.querySelector('.hx').getBoundingClientRect().width); ok(c >= (Math.min(w, h) < 500 ? 20.5 : 32), V(id + ' 칸 너비 ' + c.toFixed(0))); }
    await p.evaluate(() => { GBUI.start('d2'); GBUI.helpOv(); }); await look('힌트'); await p.evaluate(() => document.querySelector('[data-act=follow]').click()); await look('따라 하기'); await p.evaluate(() => GBUI.how()); await look('놀이법'); await p.evaluate(() => GBUI.hintOv()); await look('귀띔'); ok(!t.err.length, '오류 ' + t.err[0]); await p.context().close();
  };
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) parts['ds' + w] = async () => { const t = await open(w, h, '&all', { ds: true }), { p } = t; await p.waitForTimeout(400); await t.press('down'); const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !a.length, `${w}×${h} 듀얼센스 첫 화면: ${r.miss} ${a.slice(0, 5)}`);
    const hit = await p.evaluate(() => { const ls = [...document.querySelectorAll('#scrTitle button, #dualNote')].filter(e => e.offsetParent).map(e => [e.textContent.trim().slice(0, 8), e.getBoundingClientRect()]), o = []; ls.forEach(([m, a], i) => ls.slice(i + 1).forEach(([k, b]) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) o.push(m + '×' + k); })); return o; }); ok(!hit.length, `${w}×${h} 듀얼센스 첫 화면: 겹침 ${hit.slice(0, 5)}`); await p.context().close(); };
  const only = process.argv.slice(2), todo = Object.keys(parts).filter(k => !only.length || only.includes(k)), t0 = Date.now(); const lane = async () => { while (todo.length) { const k = todo.shift(); try { await parts[k](); } catch (e) { ok(false, k + ': ' + String(e.stack || e).split('\n').slice(0, 9).join(' | ').slice(0, 700)); } } };
  await Promise.all([lane(), lane(), lane()]); await b.close(); console.log(bad.length ? `ui ✗ ${bad.length}/${n}` : `ui ok · 확인 ${n}개 · ${Math.round((Date.now() - t0) / 1000)}초`); process.exit(bad.length ? 1 : 0);
})();
