// 진짜 화면을 열어 자판 · 손가락으로 논다: node test/ui.cjs [이름 …]   (dist/index.html 이 있으면 그것을 연다 — 먼저 python3 -I build.py)
// 이름: lesson(연습을 글이 시키는 대로) · run(다섯 판을 끝까지) · looks(창 크기마다 가림 · 넘침) · touch · misc
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || (fs.existsSync(root + '/dist/index.html') ? root + '/dist/index.html' : root + '/index.html'), HAND = fs.readFileSync(__dirname + '/play.js', 'utf8'), BOT = fs.readFileSync(__dirname + '/bots.cjs', 'utf8');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } }, want = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: o.w || 1024, height: o.h || 620 }, hasTouch: !!o.touch }), p = await c.newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || e.message).slice(0, 400))); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) err.push(m.text().slice(0, 200)); });
    await p.goto('file://' + file + '?stop=1&fast=1&seed=' + (o.seed || 3)); await p.waitForFunction('window.K && K.G.demo && document.querySelector("#nodes li")', null, { timeout: 60000 }); await p.addScriptTag({ content: HAND });
    await p.addScriptTag({ content: `window.BOT = (() => { const module = { exports: {} }, require = () => ({ DATA: K.DATA, CORE: K.CORE }); require.main = null; const process = { argv: [] }; void process; ${BOT}; return module.exports.bot; })();
      window.SEEN = () => { K.db().seen = { 1: 1, 4: 1, 5: 1 }; K.db().tips = { back: 1, chain: 1 }; };
      window.HIT = (sel) => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).filter(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return true; const t = document.elementFromPoint(x, y); return !(t && (t === e || e.contains(t))); }).map(e => e.dataset.k || e.dataset.t || e.className);
      window.BOX = s => { const e = typeof s === 'string' ? document.querySelector(s) : s; if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; }; window.LAP = (a, b, m = 0) => !!(a && b && a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m);` });
    return { c, p, err };
  };
  const finish = async (x, name) => { ok(!x.err.length, name + ': 오류 ' + x.err.slice(0, 2).join(' | ')); await x.c.close(); };

  // 1) 연습: 화살표가 가리키는 곳으로 가서 글이 시키는 것만 한다
  const lesson = async (id, w, h, touch) => {
    const x = await open({ w, h, touch }), nm = `${id}판 연습 ${w}×${h}`; const r = await x.p.evaluate(id => {
      const over = new Set(); K.start(id); const time = K.G.S.left;
      const look = () => { document.querySelectorAll('#tix .gone').forEach(e => e.remove()); const c = BOX('#coach p'); if (!c) return; if (c.left < 0 || c.right > innerWidth + 1) over.add('밖 ' + document.querySelector('#coach p').textContent); for (const s of ['#hud .chip:not([hidden])', '#hud .btn', '#tix .tk']) document.querySelectorAll(s).forEach(e => { if (LAP(c, BOX(e), 2)) over.add((e.id || e.textContent || e.className).slice(0, 8) + ' ← ' + document.querySelector('#coach p').textContent.slice(0, 60)); }); };
      const f = HAND.follow(400, look); return { f: { ok: f.ok, n: f.n, stuck: f.stuck, far: f.far, st: f.st, last: f.log.slice(-1)[0], len: f.log.length, dup: f.log.filter((t, i) => f.log.indexOf(t) !== i).length }, time, left: K.G.S.left, wrong: K.G.S.wrong.length, late: K.G.S.late, seen: K.db().seen[id], sent: K.G.S.sent, over: [...over], coach: document.querySelector('#coach').hidden };
    }, id);
    ok(r.f.ok, `${nm}: 끝까지 간다 ${JSON.stringify(r.f)}`); ok(!r.wrong && !r.late, `${nm}: 시키는 대로 하면 안 틀린다`); ok(r.left > r.time - .4, `${nm}: 시계가 멈춰 있다 ${r.left}`); ok(r.seen === 1 && r.sent >= 1 && r.coach, `${nm}: 하나 내보내고 끝난다`); ok(!r.over.length, `${nm}: 안내 글이 머리줄을 가림 ${r.over.slice(0, 3).join(' / ')}`);
    const again = await x.p.evaluate(id => { K.start(id); return K.G.tut; }, id); ok(!again, `${nm}: 두 번째에는 연습이 없다`); console.log(`  ${nm} ${r.f.n}걸음 · 글 ${r.f.len}가지`); await finish(x, nm);
  };
  // 2) 가상 요리사가 진짜 화면에서 한 판을 끝까지
  const run = async (id, w, h, blind) => {
    const x = await open({ w, h, touch: w < 900 }), nm = `${id}판${blind ? ' 가리고' : ''} ${w}×${h}`; const r = await x.p.evaluate(async ([id, blind]) => {
      SEEN(); K.db().tips = {}; K.start(id, blind); const S = K.G.S, ev = {}, tips = new Set(), over = new Set(); let show = 0, k = 0; const t0 = S.take; S.take = () => { const e = t0(); e.forEach(q => { ev[q.t] = (ev[q.t] || 0) + 1; }); return e; };
      BOT(S.L, 1, 3, null, { G: S, tick: (dt, i) => { K.frame(dt, true, i); if (k++ % 5) return; document.querySelectorAll('#tix .gone').forEach(e => e.remove()); const c = document.querySelector('#coach'); if (!c.hidden) { tips.add(c.textContent); const q = BOX('#coach p'); document.querySelectorAll('#tix .tk, #hud .chip, #hud .btn').forEach(e => { if (LAP(q, BOX(e), 2)) over.add('도움말 ↔ ' + (e.id || e.textContent).slice(0, 8)); }); } const hud = BOX('#coins'); document.querySelectorAll('#tix .tk').forEach((e, i) => { if (LAP(BOX(e), hud, 2)) over.add('주문표 ' + (i + 1) + ' ↔ 머리줄'); }); show = Math.max(show, document.querySelectorAll('#bubs small').length); } });
      const left = S.left, state = S.state; await new Promise(q => setTimeout(q, 60)); K.frame(.03, true); return { state, left, score: S.score, stars: S.stars(), ov: K.G.ovId, txt: document.querySelector('#ovBody').textContent.slice(0, 120), ev, tips: [...tips], over: [...over], show, db: K.db(), hit: HIT('#ov .row.end button'), open: ST.open() };
    }, [id, blind]);
    ok(r.state === 'end' && r.left === 0 && r.ov === 'end', `${nm}: 끝 창 ${r.ov}`); ok(r.stars >= 1 && r.db.stars[id] === r.stars && r.db.best[id] === r.score, `${nm}: 별 ${r.stars} · ${r.score}`); ok(!r.hit.length, `${nm}: 끝 창 단추 가림 ${r.hit}`); ok(!r.open, `${nm}: 통계를 닫았다`); ok(!r.over.length, `${nm}: 겹침 ${r.over}`);
    ok(blind ? r.show === 0 && r.db.blind[id] === 1 : r.show > 0, `${nm}: 개수 ${blind ? '가림' : '보임'} ${r.show}`); if (id === 2 || id === 3) ok(r.ev.break >= 1 && r.ev.fix >= 1 && r.tips.length >= 2, `${nm}: 사슬이 끊기고 이어진다 · 도움말 ${r.tips.length}`); if (id === 5) ok(r.ev.dawn >= 1 && r.ev.dusk >= 1, `${nm}: 밤과 낮`);
    console.log(`  ${nm} 번 돈 ${r.score} · 별 ${r.stars} · 낸 주문 ${r.ev.paid || 0}`); await finish(x, nm);
  };
  // 3) 창 크기마다: 가려지거나 넘치는 단추 · 글이 없는가
  const looks = async (w, h, touch) => {
    const x = await open({ w, h, touch }), nm = `${w}×${h}`; if (touch) await x.p.evaluate(() => { document.body.classList.add('touch'); });
    const t = await x.p.evaluate(() => { SEEN(); K.frame(.04, true); const o = { title: HIT('#scrTitle button'), sub: LAP(BOX('.mast'), BOX('#nodes')) }; for (const k of ['how', 'book']) { document.querySelector(`.foot [data-act="${k}"]`).click(); K.frame(.03, true); o[k] = HIT('#ov .row.end button'); const bd = document.querySelector('#ovBody'); o[k + 'W'] = [...bd.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > bd.getBoundingClientRect().right + 1).length; document.querySelector('#ov [data-act="close"]').click(); } return o; });
    ok(!t.title.length, `${nm} 첫 화면에서 가려진 단추 ${t.title}`); ok(!t.sub, `${nm} 간판이 판을 가림`); ok(!t.how.length && !t.book.length, `${nm} 창 단추 ${t.how} ${t.book}`); ok(!t.howW && !t.bookW, `${nm} 창에서 옆으로 넘침 ${t.howW} ${t.bookW}`);
    for (const id of [1, 2, 3, 4, 5]) {
      const r = await x.p.evaluate(id => {
        K.intro(id); K.frame(.03, true); const o = { intro: HIT('#ov .row.end button') }; K.start(id); K.skip(4); const S = K.G.S, st = K.st(); for (let i = 0; i < 3; i++) S.tix.push({ id: 90 + i, k: i ? 'g3p' : 'glc', got: 0, t: 60, T: 80 }); if (S.at('chain').length) { S.broken = { part: 'pq' }; } K.db().tips = {}; for (let i = 0; i < 4; i++) K.frame(.03, true); document.querySelectorAll('.banner').forEach(e => e.remove());
        o.hud = HIT('#hud button, #pads button'); const B = [...document.querySelectorAll('.tag')].map(e => [e.textContent, BOX(e)]); o.tags = []; B.forEach(([n, r], i) => { if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) o.tags.push(n + ' 밖'); B.forEach(([m, q], j) => { if (j > i && LAP(r, q, 2)) o.tags.push(n + ' ↔ ' + m); }); }); o.bub = [...document.querySelectorAll('.bub')].filter(e => { const r = BOX(e); return r && (r.left < 0 || r.right > innerWidth); }).map(e => e.textContent);
        // 부엌 네 귀퉁이와 요리사가 화면 안에 있는가
        const hw = S.W / 2, hh = S.H / 2; o.out = [[-hw, 0, -hh], [hw, 0, -hh], [-hw, 0, hh], [hw, 0, hh]].map(p => st.px(...p)).filter(p => p.x < -2 || p.x > innerWidth + 2 || p.y < 0 || p.y > innerHeight + 2).length; o.tix = [...document.querySelectorAll('#tix .tk')].some(e => LAP(BOX(e), BOX('#coins'), 2) || BOX(e).right > innerWidth);
        const c = BOX('#coach p'); o.tip = c ? [...document.querySelectorAll('#tix .tk, #hud .btn, #hud .chip')].some(e => LAP(c, BOX(e), 2)) || c.right > innerWidth : false; K.db().tips = { back: 1, chain: 1 };
        document.querySelector('#hud [data-act="book"]').click(); K.frame(.03, true); o.book = HIT('#ov .row.end button'); const bd = document.querySelector('#ovBody'), rr = bd.getBoundingClientRect().right; o.bookW = [...bd.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > rr + 1).length; document.querySelector('#ov [data-act="close"]').click(); return o;
      }, id);
      ok(!r.intro.length, `${nm} ${id}판 소개 단추 ${r.intro}`); ok(!r.hud.length, `${nm} ${id}판 단추 가림 ${r.hud}`); ok(!r.tags.length, `${nm} ${id}판 이름표 ${r.tags}`); ok(!r.bub.length, `${nm} ${id}판 말풍선 밖 ${r.bub}`); ok(!r.out, `${nm} ${id}판 부엌이 화면 밖 ${r.out}`); ok(!r.tix, `${nm} ${id}판 주문표 넷이 머리줄과 겹침`); ok(!r.tip, `${nm} ${id}판 도움말 겹침`); ok(!r.book.length && !r.bookW, `${nm} ${id}판 레시피 ${r.book} 넘침 ${r.bookW}`);
    }
    await finish(x, nm);
  };
  // 4) 손가락: 스틱과 단추
  const touch = async (w, h) => {
    const x = await open({ w, h, touch: true }), nm = `손가락 ${w}×${h}`; const r = await x.p.evaluate(() => {
      const o = {}, ev = (t, type, id, X, Y) => t.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: X, clientY: Y, bubbles: true, cancelable: true })), sc = document.querySelector('#scrGame'), btn = k => { const e = document.querySelector(`[data-t="${k}"]`), r = e.getBoundingClientRect(); return [e, r.left + r.width / 2, r.top + r.height / 2]; };
      SEEN(); K.start(1); ev(document.querySelector('#cv'), 'pointerdown', 9, 5, 5); ev(document.querySelector('#cv'), 'pointerup', 9, 5, 5); o.cls = document.body.classList.contains('touch'); HAND.tick(3); const S = K.G.S, c = S.chefs[0], X = innerWidth * .25, Y = innerHeight * .75, x0 = c.x;
      ev(sc, 'pointerdown', 1, X, Y); ev(window, 'pointermove', 1, X - 60, Y); HAND.tick(12); o.left = c.x < x0 - 1; ev(window, 'pointermove', 1, X + 12, Y); HAND.tick(20); const x1 = c.x; HAND.tick(6); o.slow = (c.x - x1) / 6 * 30; ev(window, 'pointerup', 1, X, Y); HAND.tick(8); const x2 = c.x; HAND.tick(5); o.stop = Math.abs(c.x - x2) < .02;
      HAND.walk(S.at('air')[0]); document.body.classList.add('touch'); { const [e, a, b] = btn('a'); ev(e, 'pointerdown', 2, a, b); HAND.tick(24); ev(window, 'pointerup', 2, a, b); HAND.tick(2); o.held = c.hold && c.hold.n; o.on = e.classList.contains('on'); }
      const n0 = c.hold && c.hold.n; HAND.tick(20); o.same = c.hold && c.hold.n === n0; S.at('rub')[0].in = { co2: 3, rubp: 3 }; c.hold = null; HAND.walk(S.at('rub')[0]); document.body.classList.add('touch'); { const [e, a, b] = btn('x'); ev(e, 'pointerdown', 3, a, b); HAND.tick(50); ev(window, 'pointerup', 3, a, b); } o.made = S.at('rub')[0].out.length; o.lab = document.querySelector('.bub em') ? document.querySelector('.bub em').textContent : '';
      K.start(4); HAND.tick(3); document.body.classList.add('touch'); { const [e, a, b] = btn('s'); o.sw = !!e.offsetParent; ev(e, 'pointerdown', 4, a, b); HAND.tick(2); ev(window, 'pointerup', 4, a, b); o.me = K.G.S.me; } return o;
    });
    ok(r.cls, nm + ': 손가락이면 단추가 보인다'); ok(r.left, nm + ': 왼쪽으로 걷는다'); ok(r.slow > .4 && r.slow < 2.4, `${nm}: 조금 밀면 천천히 ${r.slow}`); ok(r.stop, nm + ': 떼면 선다'); ok(r.held >= 5, `${nm}: 누르고 있으면 이어서 집는다 ${r.held}`); ok(!r.on && r.same, nm + ': 떼면 그친다'); ok(r.made === 1, nm + ': 하기 단추로 붙인다'); ok(r.sw && r.me === 1, nm + ': 요리사 바꾸기 단추'); await finish(x, nm);
  };
  // 5) 멈춤 · 그만 · 창을 연 동안 · 화면 돌리기 · 약속한 이름
  const misc = async () => {
    const x = await open(), P = x.p; const r = await P.evaluate(() => {
      const o = {}, S = () => K.G.S; o.names = [!!document.querySelector('#scrTitle'), document.querySelector('#ov').hidden, typeof ST.peek, 'aBelow' in K.db(), !!document.querySelector('.plat')]; SEEN(); document.querySelector('[data-act="stage"][data-id="1"]').click(); o.intro = K.G.ovId; HAND.tap('Escape'); o.esc = document.querySelector('#ov').hidden; document.querySelector('[data-act="stage"][data-id="1"]').click(); document.querySelector('[data-act="go"]').click(); o.play = !!S(); HAND.tick(5); const t0 = S().t; HAND.tick(30); o.run = S().t - t0;
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true })); const t1 = S().t; HAND.tick(30); o.hold = S().t === t1 && !document.querySelector('#hold').hidden; document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true })); HAND.tick(5); o.go = S().t > t1;
      document.querySelector('#hud [data-act="book"]').click(); const t2 = S().t; HAND.tick(30); o.book = S().t === t2; HAND.tap('Escape'); HAND.tick(5); o.back = S().t > t2; HAND.tap('Escape'); o.quit = K.G.ovId; const t3 = S().t; HAND.tick(9); o.quitHold = S().t === t3; document.querySelector('[data-act="quitOk"]').click(); o.home = !S() && !document.querySelector('#scrTitle').hidden; o.open = ST.open();
      // 시작 단추를 누른 Space 가 판에서 집기로 이어지지 않는다
      K.intro(1); document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true })); K.start(1); const c = S().chefs[0]; c.x = S().wx(1); c.z = S().wz(2); c.fx = -1; c.fz = 0; HAND.tick(8); o.leak = !!c.hold; document.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true })); HAND.tick(2); HAND.tap('Space'); o.pick = c.hold && c.hold.k === 'co2';
      window.dispatchEvent(new Event('blur')); return o;
    });
    ok(r.names.every(Boolean) && r.names[2] === 'function', '첫 화면이 들여다보는 이름 ' + r.names); ok(r.intro === 'intro' && r.esc && r.play, '판을 열고 닫고 시작한다'); ok(Math.abs(r.run - 1) < .05, '시계가 간다 ' + r.run); ok(r.hold && r.go, 'P 로 멈추고 잇는다'); ok(r.book && r.back, '레시피를 펴면 멈춘다'); ok(r.quit === 'quit' && r.quitHold && r.home && !r.open, '그만두기'); ok(!r.leak && r.pick, '창을 닫은 단추가 판으로 새지 않는다');
    // 판 도중에 화면을 돌린다
    await P.setViewportSize({ width: 390, height: 844 }); const q = await P.evaluate(() => { K.frame(.03, true); const S = K.G.S, st = K.st(), hw = S.W / 2, hh = S.H / 2; return [[-hw, 0, -hh], [hw, 0, hh]].map(p => st.px(...p)).every(p => p.x > -2 && p.x < innerWidth + 2 && p.y > 0 && p.y < innerHeight); }); ok(q, '돌려도 부엌이 화면 안에 있다'); await P.evaluate(() => { K.title(); K.frame(.03, true); K.start(1); }); ok(await P.evaluate(() => K.G.S.W < K.G.S.H), '세운 화면에서 새로 시작하면 부엌도 선다');
    // 저장
    await P.evaluate(() => { K.db().stars = { 1: 2 }; document.querySelector('#hud [data-act="quit"]').click(); document.querySelector('[data-act="quitOk"]').click(); document.querySelector('[data-act="sound"]').click(); }); await P.reload(); await P.waitForFunction('window.K && K.G.demo'); ok(await P.evaluate(() => K.db().stars[1] === 2 && K.db().sound === false && document.querySelectorAll('#nodes li:first-child i.on').length === 2), '별과 설정이 남는다'); await finish(x, '여러 가지');
  };
  const all = { lesson: [() => lesson(1, 1024, 620), () => lesson(4, 1024, 620), () => lesson(5, 1024, 620), () => lesson(1, 390, 844), () => lesson(4, 844, 390), () => lesson(5, 390, 844), () => lesson(4, 390, 844), () => lesson(5, 844, 390)], run: [() => run(1, 1024, 620), () => run(2, 1024, 620), () => run(3, 1024, 620), () => run(4, 1024, 620), () => run(5, 1024, 620), () => run(2, 390, 844), () => run(3, 844, 390, true)], looks: [() => looks(1024, 620), () => looks(1440, 900), () => looks(844, 390, true), () => looks(390, 844, true), () => looks(760, 470), () => looks(1024, 768, true)], touch: [() => touch(844, 390), () => touch(390, 844)], misc: [misc] };
  const jobs = Object.keys(all).filter(k => !want.length || want.includes(k)).flatMap(k => all[k]);
  const work = async () => { while (jobs.length) await jobs.shift()().catch(e => ok(false, (e.stack || '' + e).slice(0, 500))); }; await Promise.all([work(), work(), work()]);
  await b.close(); console.log(bad ? `실패 ${bad} / ${n}` : `모두 통과 ${n}`); process.exit(bad ? 1 : 0);
})();
