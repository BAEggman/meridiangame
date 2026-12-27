// 컨트롤러 검사: 가짜 컨트롤러로 첫 판을 시작해 세우고 부르고 멈춘다. 판마다 방향 단추만으로 모든 자리에 닿는지도 본다: node test/pad.cjs
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || (fs.existsSync(root + '/dist/index.html') ? root + '/dist/index.html' : root + '/index.html');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(15000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }); await p.goto('file://' + file + '?stop=1&fast=1&seed=2'); await p.waitForFunction('window.KP && document.querySelector("#nodes li")');
    await p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); KP.frame(.04, true); } }, ks.map(k => BTN[k]));
    return { p, err, press, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : KP.G.ovId) };
  };
  const play = async () => {
    const { p, err, press, at, ov } = await open(1280, 720); await press('right', 'A'); const first = await ov();
    if (first !== 'intro') { for (let i = 0; i < 6 && await at() !== 'n1'; i++) await press('left'); await press('A'); } ok(await ov() === 'intro', '판을 A 로 연다: ' + await ov()); ok(await at() === 'go', '소개 창에서 바로 시작 단추: ' + await at());
    await press('A'); ok(await p.evaluate(() => !!KP.G.S), 'A 로 시작'); ok((await at() || '').startsWith('s0'), '첫 자리에 가 있다: ' + await at());
    for (let i = 0; i < 6 && await at() !== 's0f0'; i++) await press('left'); await press('A'); ok(await p.evaluate(() => !!KP.G.ring), 'A 로 고리를 연다'); await press('B'); ok(await p.evaluate(() => !KP.G.ring), 'B 로 닫는다'); ok(await at() === 's0f0', '닫으면 그 자리로: ' + await at());
    await press('A'); let seen = []; for (const d of ['right', 'down', 'down', 'left', 'left', 'up', 'up', 'right']) { seen.push(await at()); if (await at() === 'rsglt2') break; await press(d); } ok(await at() === 'rsglt2', '고리에서 SGLT2 로 간다: ' + seen); await press('A'); ok(await p.evaluate(() => KP.G.S.cells[0].f[0] && KP.G.S.cells[0].f[0].id === 'sglt2'), 'A 로 세운다');
    await press('X'); ok(await p.evaluate(() => KP.G.S.wave === 1), 'X 로 물결'); await press('Y'); ok(await p.evaluate(() => KP.G.speed === 2), 'Y 로 빠르게'); await press('plus'); ok(await p.evaluate(() => KP.G.pause), '+ 로 멈춤'); await press('plus'); ok(await p.evaluate(() => !KP.G.pause), '+ 로 잇기'); await press('minus'); ok(await ov() === 'book', '− 로 도감'); await press('B'); ok(await ov() === '', 'B 로 닫기');
    await p.evaluate(() => KP.start(5, false)); await press('ZR'); ok(await p.evaluate(() => KP.G.aim === 'adh'), 'ZR 로 둘째 호르몬'); await press('B'); ok(await p.evaluate(() => !KP.G.aim), 'B 로 거두기'); await press('ZL'); await press('A'); ok(await p.evaluate(() => KP.G.S.horm.ald.cool > 0), 'ZL · A 로 던지기'); ok(!err.length, '오류 ' + err.slice(0, 2)); await p.close();
  };
  const reach = async (w, h) => {
    const { p, err, press } = await open(w, h); for (const id of [1, 2, 3, 4, 5, 6, 7]) {
      await p.evaluate(id => { KP.start(id, false); KP.G.tut = -1; KP.frame(.04, true); }, id); await press('right');
      const r = await p.evaluate(() => { const key = e => e.dataset.k, all = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent).map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; document.body.classList.add('padmoved'); while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !PD.move(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } return { miss: all.filter(k => !(k in seen)), far: Math.max(...Object.values(seen)) }; });
      r.miss = r.miss.filter(k => k !== 'call');      // 물결 부르기는 X 단추가 맡는다
      ok(!r.miss.length, `${w}×${h} ${id}판: 방향으로 못 가는 곳 ${r.miss}`); ok(r.far <= 16, `${w}×${h} ${id}판: 가장 먼 곳 ${r.far}번`);
    } ok(!err.length, '오류 ' + err.slice(0, 2)); await p.close();
  };
  await Promise.all([play(), reach(1280, 720), reach(390, 844)].map(q => q.catch(e => ok(false, (e.stack || '' + e).slice(0, 500))))); await b.close(); console.log(bad.length ? `실패 ${bad.length} / ${n}` : `모두 통과 ${n}`); process.exit(bad.length ? 1 : 0);
})();
