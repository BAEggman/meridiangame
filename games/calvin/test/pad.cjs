// 컨트롤러 검사: 가짜 컨트롤러로 판을 열고 연습을 끝까지 하고 멈추고 돌아온다. 창마다 방향 단추로 모든 단추에 닿는지도 본다: node test/pad.cjs [play | reach]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || (fs.existsSync(root + '/dist/index.html') ? root + '/dist/index.html' : root + '/index.html'), HAND = fs.readFileSync(__dirname + '/play.js', 'utf8');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const BTN = { L: 4, R: 5, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }); await p.goto('file://' + file + '?stop=1&fast=1&seed=2'); await p.waitForFunction('window.K && K.G.demo'); await p.addScriptTag({ content: HAND });
    await p.evaluate(() => {
      window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }];
      window.BT = (i, on) => { const b = window.__pads[0].buttons[i]; b.pressed = !!on; b.value = on ? 1 : 0; }; window.GO = (k = 1) => { for (let i = 0; i < k; i++) { window.__t += 33; PD.step(window.__t); K.frame(1 / 30, true); } };
      const ax = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 1], ArrowUp: [1, -1] }; HAND.dev = (c, d) => { const a = ax[c], f = K.db().aBelow; if (a) { const P = window.__pads[0].axes; if (d) P[a[0]] = a[1]; else if (P[a[0]] === a[1]) P[a[0]] = 0; } else BT({ Space: f ? 0 : 1, KeyE: f ? 2 : 3, KeyQ: 4 }[c], d); PD.step(window.__t += 33); };
    });
    const press = (...ks) => p.evaluate(is => { for (const i of is) { BT(i, 1); GO(); BT(i, 0); GO(); } }, ks.map(k => BTN[k]));
    return { p, err, press, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : K.G.ovId) };
  };
  const play = async flip => {
    const { p, err, press, at, ov } = await open(1280, 720), nm = flip ? '자리 바꿈: ' : ''; if (flip) { await p.evaluate(() => { K.db().aBelow = true; }); } const A = flip ? 'B' : 'A', B = flip ? 'A' : 'B', X = flip ? 'Y' : 'X', Y = flip ? 'X' : 'Y';
    await press('right'); ok((await at() || '').startsWith('n'), nm + '첫 화면에서 판에 가 있다: ' + await at()); for (let i = 0; i < 6 && await at() !== 'n1'; i++) await press('left'); await press(A); ok(await ov() === 'intro', nm + '판을 A 로 연다: ' + await ov()); ok(await at() === 'go', nm + '바로 시작 단추: ' + await at()); await press(A); ok(await p.evaluate(() => !!K.G.S && K.G.tut), nm + 'A 로 시작 · 연습');
    // 스틱: 기울인 만큼 걷는다 · 방향 단추로도 걷는다
    const w = await p.evaluate(() => { const c = K.G.S.chefs[0], P = window.__pads[0], o = {}, v = () => { const a = [c.x, c.z]; GO(6); return Math.hypot(c.x - a[0], c.z - a[1]) * 5; }; GO(4); P.axes[0] = .5; GO(6); o.slow = v(); P.axes[0] = 1; GO(4); o.fast = v(); P.axes[0] = .12; GO(10); o.dead = v(); P.axes[0] = 0; BT(14, 1); GO(6); o.dpad = v(); BT(14, 0); GO(10); return o; });
    ok(w.fast > 4.5 && w.slow > 1 && w.slow < w.fast * .75 && w.dead < .05 && w.dpad > 4.5, nm + '스틱 ' + JSON.stringify(w)); ok(await p.evaluate(() => document.querySelector('#coach kbd').textContent) === 'A', nm + '안내 글이 컨트롤러 이름으로');
    const f = await p.evaluate(() => { const r = HAND.follow(400); return { ok: r.ok, n: r.n, stuck: r.stuck, far: r.far, wrong: K.G.S.wrong.length, last: r.log.slice(-1)[0] }; }); ok(f.ok && !f.wrong, nm + '컨트롤러로 연습을 끝까지 ' + JSON.stringify(f));
    // 판 도중 B 는 달리기: 나가지 않는다
    const d = await p.evaluate(i => { const c = K.G.S.chefs[0]; GO(20); BT(i, 1); GO(1); const o = { dash: c.dash > 0 || c.cool > 0, in: !!K.G.S }; GO(30); BT(i, 0); GO(5); o.still = !!K.G.S && document.querySelector('#ov').hidden; return o; }, BTN[B]); ok(d.dash && d.in && d.still, nm + 'B 로 달리고 판에 남는다 ' + JSON.stringify(d));
    await press('plus'); ok(await p.evaluate(() => K.G.pause), nm + '+ 로 멈춤'); await press(A); ok(await p.evaluate(() => !K.G.pause && !K.G.S.chefs[0].hold), nm + 'A 로 잇는다 · 집기로 새지 않는다'); await press('plus'); await press(B); ok(await p.evaluate(() => !K.G.pause && !!K.G.S), nm + '멈췄을 때 B 로 잇는다'); await press('minus'); ok(await ov() === 'book', nm + '− 로 레시피'); await press(B); ok(await ov() === '' && await p.evaluate(() => !!K.G.S), nm + 'B 로 닫는다');
    await p.evaluate(() => { K.db().seen = { 1: 1, 4: 1, 5: 1 }; K.start(4); GO(3); }); await press('L'); ok(await p.evaluate(() => K.G.S.me === 1), nm + 'L 로 요리사 바꾸기'); await press('R'); ok(await p.evaluate(() => K.G.S.me === 0), nm + 'R 로 되돌리기'); await press(Y); ok(await p.evaluate(() => K.G.S.me === 1), nm + 'Y 로도 바꾼다');
    // 누르고 있으면 이어서 집는다 · X 로 붙인다
    const h = await p.evaluate(([a, x]) => { K.start(1); GO(3); const S = K.G.S, c = S.chefs[0]; HAND.walk(S.at('air')[0]); BT(a, 1); GO(30); BT(a, 0); GO(2); const o = { n: c.hold && c.hold.n }; c.hold = null; S.at('rub')[0].in = { co2: 3, rubp: 3 }; HAND.walk(S.at('rub')[0]); BT(x, 1); GO(50); BT(x, 0); o.out = S.at('rub')[0].out.length; return o; }, [BTN[A], BTN[X]]); ok(h.n >= 6 && h.out === 1, nm + '누르고 있기 ' + JSON.stringify(h));
    // 끝 창: 다음 판으로
    await p.evaluate(() => { K.G.S.left = .02; K.G.S.score = 999; GO(2); }); await p.waitForTimeout(80); await p.evaluate(() => GO(2)); ok(await ov() === 'end', nm + '끝 창'); ok(await at() === 'nextst', nm + '다음 판 단추에 가 있다: ' + await at()); await press(B); ok(await ov() === 'end', nm + '끝 창에서 B 는 나가지 않는다'); await press(A); ok(await ov() === 'intro' && await p.evaluate(() => document.querySelector('#ovBody h2').textContent) === '저녁 장사', nm + '다음 판을 연다');
    ok(!err.length, nm + '오류 ' + err.slice(0, 2)); await p.close();
  };
  const reach = async (w, h) => {
    const { p, err, press } = await open(w, h), see = async nm => { await press('right'); const r = await p.evaluate(() => { const key = e => e.id ? '#' + e.id : e.dataset.k, all = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent).map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; document.body.classList.add('padmoved'); while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !PD.move(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } return { all: all.length, miss: all.filter(k => !(k in seen)), far: Math.max(...Object.values(seen)) }; }); ok(!r.miss.length && r.all, `${w}×${h} ${nm}: 못 가는 곳 ${r.miss} (${r.all})`); ok(r.far <= 9, `${w}×${h} ${nm}: 가장 먼 곳 ${r.far}번`); };
    await see('첫 화면'); for (const id of [1, 4]) { await p.evaluate(id => { K.intro(id); K.frame(.03, true); }, id); await see(id + '판 소개'); } await p.evaluate(() => { document.querySelector('#ov [data-act="close"]').click(); document.querySelector('.foot [data-act="book"]').click(); }); await see('레시피'); await p.evaluate(() => { document.querySelector('#ov [data-act="close"]').click(); K.db().seen = { 1: 1 }; K.start(1); GO(2); document.querySelector('#hud [data-act="quit"]').click(); }); await see('그만두기'); ok(!err.length, '오류 ' + err.slice(0, 2)); await p.close();
  };
  const only = process.argv[2], jobs = { play: [() => play(false), () => play(true)], reach: [() => reach(1280, 720).then(() => reach(390, 844)).then(() => reach(844, 390))] };
  await Promise.all(Object.keys(jobs).filter(k => !only || k === only).flatMap(k => jobs[k]).map(f => f().catch(e => ok(false, (e.stack || '' + e).slice(0, 500))))); await b.close(); console.log(bad.length ? `실패 ${bad.length} / ${n}` : `모두 통과 ${n}`); process.exit(bad.length ? 1 : 0);
})();
