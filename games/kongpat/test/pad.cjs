// 컨트롤러 검사: 가짜 컨트롤러로 첫 판을 시작해 세우고 부르고 멈춘다. 환자 하나를 골라 처방을 틀렸다 맞힌다.
// 첫 화면 · 창 · 열다섯 판마다 방향 단추만으로 모든 단추에 닿는지도 본다: node test/pad.cjs
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || (fs.existsSync(root + '/dist/index.html') ? root + '/dist/index.html' : root + '/index.html');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
// 쪽 안에서 쓰는 것. 옮기기는 언제나 진짜 단추 누르기로 한다(틀 속의 함수를 바로 부르면 게임이 고쳐 쓴 길을 못 본다)
//   WALK  지금 자리에서 방향 단추만으로 걸어 다녀 본다 → 못 가는 단추 · 가장 먼 단추까지의 수
//   AIM   단추마다 네 방향을 눌러 본다 → 눈앞에 나란한 단추를 두고 딴 데로 가는 곳(2026-12-28: 닿기는 닿는데 1번 판 바로 밑의 푯말을 건너뛰고 오른쪽 끝으로 갔다)
const AID = `
window.tapT = i => { for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } };
window.keyT = e => e.id ? '#' + e.id : e.dataset.k; window.shownT = () => [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent); window.standT = (k, x) => { PD.key = k; PD.cx = x || 0; KP.G.trail = null; };
window.WALK = () => { const s0 = PD.key, seen = { [s0]: 0 }, q = [s0]; while (q.length) { const k = q.shift(); for (const g of [14, 15, 12, 13]) { standT(k); tapT(g); if (!(PD.key in seen)) { seen[PD.key] = seen[k] + 1; q.push(PD.key); } } } standT(s0); PD.sync(); return { miss: shownT().map(keyT).filter(k => !(k in seen)), far: Math.max(...Object.values(seen)), seen }; };
window.AIM = skip => { const box = e => e.getBoundingClientRect(), mid = r => [r.left + r.width / 2, r.top + r.height / 2], ls = shownT().filter(e => !(skip || []).includes(keyT(e))), s0 = PD.key, out = [];
  for (const e of ls) for (const [d, g, dx, dy] of [['왼', 14, -1, 0], ['오', 15, 1, 0], ['위', 12, 0, -1], ['아래', 13, 0, 1]]) { const p = box(e), [x, y] = mid(p); standT(keyT(e), x); tapT(g); const to = PD.key;
    const L = ls.filter(c => c !== e).map(c => { const q = box(c), [a, b] = mid(q), f = (a - x) * dx + (b - y) * dy, s = dx ? Math.abs(b - y) : Math.abs(a - x), half = dx ? Math.max(p.height, q.height) / 2 : Math.max(p.width, q.width) / 2; return { k: keyT(c), z: PD.cfg.zone(c), f, s, far: Math.hypot(f, s), beside: s < half * .9 }; }).filter(c => c.f > 6), near = L.filter(c => c.beside).sort((a, b) => a.f - b.f)[0], got = L.find(c => c.k === to);
    const row = got && got.z === PD.cfg.zone(e) && near && near.z !== got.z && got.s < near.s * .5;      // 같은 줄의 다음 것이면 옳다(낮은 화면에서 푯말과 아랫줄이 어긋나 겹친다)
    if (near && near.k !== to && !row && (!got || got.far > near.far * 1.3 || got.s > got.f * 1.2 && got.far > near.far)) out.push(keyT(e) + ' ' + d + ' → ' + (to === keyT(e) ? '멈춤' : to) + '(바로 앞은 ' + near.k + ')'); } standT(s0); PD.sync(); return out; };`;
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }); await p.goto('file://' + file + '?stop=1&fast=1&seed=2'); await p.waitForFunction('window.KP && document.querySelector("#nodes li")'); await p.addScriptTag({ content: AID });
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
    const { p, err, press } = await open(w, h); for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'x']) {
      await p.evaluate(id => { KP.start(id, false); KP.G.tut = -1; KP.frame(.04, true); }, id); await press('right');
      const r = await p.evaluate(() => WALK());
      r.miss = r.miss.filter(k => k !== 'call');      // 물결 부르기는 X 단추가 맡는다
      ok(!r.miss.length, `${w}×${h} ${id}판: 방향으로 못 가는 곳 ${r.miss}`); ok(r.far <= 16, `${w}×${h} ${id}판: 가장 먼 곳 ${r.far}번`);
      const a = await p.evaluate(() => { const out = AIM(['call']); [0, KP.G.W.socks.length - 1].forEach(i => { KP.openRing(i); KP.frame(.04, true); PD.sync(); out.push(...AIM().map(t => '고르기 ' + i + ': ' + t)); KP.closeRing(); }); return out; }); ok(!a.length, `${w}×${h} ${id}판: 눈앞의 단추를 건너뛴다 ${a.slice(0, 5).join(' / ')}`);
    } ok(!err.length, '오류 ' + err.slice(0, 2)); await p.close();
  };
  // 환자: 첫 화면의 푯말 → 침대 → 시작 → 처방(B 로는 못 닫음) → 틀리면 까닭 → 다시 물결
  const ward = async () => {
    const { p, err, press, at, ov } = await open(1280, 720), st = () => p.evaluate(() => ({ id: KP.G.S && KP.G.stage.id, ask: KP.G.askNow && { right: KP.G.askNow.a, name: KP.G.askNow.id }, done: KP.G.S ? KP.G.S.wave : -1 }));
    const go = async (want, ds) => { const seen = []; for (const d of ds) { if (await at() === want) break; await press(d); seen.push(await at()); } ok(await at() === want, `${want} 로 간다: ${seen}`); };
    await p.evaluate(() => { KP.db().stars = { 1: 3, 2: 2, 3: 1 }; KP.title(); KP.frame(.04, true); }); await press('left'); const t = await p.evaluate(() => WALK()); ok(!t.miss.length, '첫 화면에서 방향으로 못 가는 곳 ' + t.miss);
    ok(await at() !== 'ward', '처음에는 다음 판에 선다'); await go('ward', ['down', 'left', 'left', 'left', 'left']); await press('A'); ok(await ov() === 'ward', 'A 로 환자 목록: ' + await ov()); await press('B'); ok(await ov() === '', 'B 로 목록을 닫는다: ' + await ov()); ok(await at() === 'ward', '닫으면 푯말로: ' + await at());
    await press('A'); await go('c2', ['right']); await press('A'); ok(await ov() === 'case', 'A 로 환자를 본다: ' + await ov()); await press('B'); ok(await ov() === 'ward', 'B 로 물러서면 환자 목록: ' + await ov()); ok(await at() === 'c2', '보던 환자에 선다: ' + await at()); await go('c1', ['left']); await press('A'); ok(await ov() === 'case', 'A 로 환자를 본다: ' + await ov()); ok(await at() === 'go', '바로 시작 단추: ' + await at()); await press('A'); ok((await st()).id === 'c1', '판이 열린다');
    await press('X'); ok(await ov() === 'rx', 'X 로 물결을 부르면 처방부터 묻는다: ' + await ov()); await press('B'); ok(await ov() === 'rx', 'B 로는 처방을 못 넘긴다: ' + await ov()); ok((await st()).id === 'c1', 'B 로 판에서 나가지 않는다'); await press('plus', 'minus', 'Y'); ok(await ov() === 'rx', '다른 단추도 처방을 못 넘긴다: ' + await ov());
    const a = (await st()).ask, right = a.right > 0 ? 'up' : 'down', wrong = a.right > 0 ? 'down' : 'up'; await go(wrong, wrong === 'up' ? ['right', 'right'] : ['left', 'left']); await press('A'); ok(await ov() === 'why', `「${a.name}」을 틀리면 까닭: ` + await ov()); ok(await at() === 'close', '확인 단추에 선다: ' + await at()); await press('A'); ok(await ov() === '', '확인하면 이어 간다: ' + await ov()); ok((await st()).done === 1, '미뤄 둔 물결이 온다');
    await p.evaluate(() => { for (let i = 0; i < 60 * 25 * 6 && KP.G.ovId !== 'rx' && !KP.G.ended; i++) KP.frame(.04, true); }); if (await ov() === 'rx') { const b = (await st()).ask, r2 = b.right > 0 ? 'up' : 'down'; await go(r2, r2 === 'up' ? ['right', 'right'] : ['left', 'left']); await press('A'); ok(await ov() === '', '맞히면 바로 이어진다: ' + await ov()); } else ok(false, '둘째 처방이 안 나온다');
    ok(right !== wrong && !err.length, '오류 ' + err.slice(0, 2)); await p.close();
  };
  // 창마다 모든 단추에 닿는다
  const wins = async (w, h) => {
    const { p, err, press } = await open(w, h); await p.evaluate(() => { KP.db().stars = { 1: 3, 2: 3, 3: 3, 4: 2, c1: 3 }; KP.db().miss = { nkcc2: 2, 'h:adh': 1 }; KP.title(); KP.frame(.04, true); }); await press('left');
    for (const k of ['', 'ward', 'rush', 'grow', 'how', 'book']) { if (k) await p.evaluate(k => document.querySelector(`#scrTitle [data-act="${k}"]`).click(), k); await press('down'); const r = await p.evaluate(() => WALK()); ok(!r.miss.length, `${w}×${h} ${k || '첫 화면'}: 방향으로 못 가는 곳 ${r.miss}`); ok(r.far <= 12, `${w}×${h} ${k || '첫 화면'}: 가장 먼 곳 ${r.far}번`); const a = await p.evaluate(() => AIM()); ok(!a.length, `${w}×${h} ${k || '첫 화면'}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 5).join(' / ')}`); if (k) { await press('B'); ok(await p.evaluate(() => document.querySelector('#ov').hidden && !KP.G.S), `${w}×${h} ${k}: B 로 닫는다`); } }
    for (const [id, i] of [['c2', 0], ['c4', 0], [8, 0], [8, 1], [8, 2]]) { const got = await p.evaluate(([id, i]) => { KP.start(id, false); KP.G.tut = -1; for (let j = 0; j <= i; j++) { KP.G.openT = 0; for (let t = 0; t < 60 * 25 * 5 && KP.G.ovId !== 'rx' && !KP.G.ended; t++) { if (KP.G.S.canCall() && KP.G.S.wave && !KP.G.ovId) KP.G.S.next = Math.min(KP.G.S.next, .5); KP.frame(.04, true); } if (j < i && KP.G.askNow) { const a = KP.G.askNow, sel = a.opts ? `[data-i="${a.opts.indexOf(a.a)}"]` : `[data-v="${a.a}"]`; document.querySelector('#ovBody ' + sel).click(); } } return KP.G.ovId; }, [id, i]); if (got !== 'rx') { ok(id === 8 && i, `${w}×${h} ${id}: 처방이 안 나온다`); continue; } await press('down'); const r = await p.evaluate(() => WALK()); ok(!r.miss.length, `${w}×${h} ${id} 처방 ${i + 1}: 방향으로 못 가는 곳 ${r.miss}`); }
    ok(!err.length, '오류 ' + err.slice(0, 2)); await p.close();
  };
  // 지도에서 푯말 셋으로: 처음 짚은 자리에서 몇 번 안에 · 바로 밑이면 아래 한 번에 · Y X R 로 곧장. 듀얼센스를 이으면 단추 하나와 글 두 줄이 더 붙어 아랫줄이 커진다(그때 푯말을 덮었다)
  const signs = async sizes => {
    for (const [w, h] of sizes) {
      const { p, err, press, ov } = await open(w, h); await p.evaluate(() => { Object.assign(window.__pads[0], { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', vibrationActuator: { playEffect: async () => 'complete', reset: async () => 'complete' } }); }); await press('left'); await p.waitForFunction(() => !document.querySelector('[data-act="dual"]').hidden && document.getElementById('dualNote').textContent.length > 40); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))))); await p.evaluate(() => KP.frame(.04, true));
      const c = await p.evaluate(() => { const S = q => [...document.querySelectorAll('#scrTitle ' + q)].filter(e => e.offsetParent && e.textContent.trim() + e.children.length !== '0').map(e => [keyT(e) || e.className + ' ' + e.textContent.slice(0, 8), e.getBoundingClientRect()]), mid = r => [r.left + r.width / 2, r.top + r.height / 2], hit = (p, q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1.5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1.5, round = (p, q) => Math.hypot(mid(p)[0] - mid(q)[0], mid(p)[1] - mid(q)[1]) < (p.width + q.width) / 2 - 1.5, B = S('button'), L = [...S('.nm'), ...S('.st')], F = [...S('.way'), ...S('.pill'), ...S('.fine')], out = [];
        B.forEach(([a, p], i) => B.slice(i + 1).forEach(([b, q]) => { if (/^n\d/.test(a) && /^n\d/.test(b) ? round(p, q) : hit(p, q)) out.push(a + ' × ' + b); })); L.forEach(([a, p]) => F.forEach(([b, q]) => { if (hit(p, q)) out.push(a + ' × ' + b); })); [...B, ...F].forEach(([a, p]) => { if (p.left < 0 || p.top < 0 || p.right > innerWidth || p.bottom > innerHeight) out.push(a + ' 화면 밖'); }); return out; }); ok(!c.length, `${w}×${h} 첫 화면: 겹친 것 ${c.join(' / ')}`);
      for (const stars of [{}, { 1: 3, 2: 3, 3: 2 }, { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3 }, { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3 }]) {
        const r = await p.evaluate(stars => { KP.db().stars = stars; KP.title(); KP.frame(.04, true); PD.key = ''; PD.ctx = 'x'; PD.sync(); const first = PD.key, W = WALK(), A = AIM(); return { first, miss: W.miss, n: ['ward', 'rush', 'grow'].map(k => W.seen[k]), A }; }, stars);
        ok(!r.miss.length, `${w}×${h} 지도: 방향으로 못 가는 곳 ${r.miss}`); ok(!r.A.length, `${w}×${h} 지도: 눈앞의 단추를 건너뛴다 ${r.A.slice(0, 5).join(' / ')}`); ok(Math.max(...r.n) <= 6, `${w}×${h} 지도: ${r.first} 에서 푯말까지 ${r.n}번`);
      }
      if (w > h) { const under = await p.evaluate(() => { standT('n1'); tapT(13); return PD.key; }); ok(['ward', 'rush', 'grow'].includes(under), `${w}×${h}: 1번 판에서 아래로 한 번이면 푯말: ${under}`); await p.evaluate(() => { standT('n1'); tapT(13); tapT(12); }); ok(await p.evaluate(() => PD.key) === 'n1', `${w}×${h}: 내려갔다 올라오면 떠난 자리`); }
      for (const [b, k] of [['Y', 'ward'], ['X', 'rush'], ['R', 'grow']]) { const was = await p.evaluate(() => PD.key); await press(b); ok(await ov() === k, `${w}×${h}: ${b} 로 ${k} 를 연다: ` + await ov()); await press('Y', 'X', 'R'); ok(await ov() === k, `창이 떠 있으면 ${b} 는 쉰다`); if (k === 'grow') ok(/^b/.test(await p.evaluate(() => PD.key)), '키울 수 있는 것부터 짚는다: ' + await p.evaluate(() => PD.key)); await press('B'); ok(await ov() === '', `B 로 ${k} 를 닫는다`); ok(await p.evaluate(() => PD.key) === was, `닫으면 있던 자리 ${was}: ` + await p.evaluate(() => PD.key)); }
      ok(!err.length, '오류 ' + err.slice(0, 2)); await p.close();
    }
  };
  const jobs = [play, () => signs([[1512, 820], [1440, 780], [1024, 620], [844, 390]]), () => signs([[1728, 960], [820, 1180], [390, 844]]), ward, () => wins(1280, 720), () => wins(390, 844), () => reach(1280, 720), () => reach(390, 844)], hand = async () => { for (let j; (j = jobs.shift());) await j().catch(e => ok(false, (e.stack || '' + e).slice(0, 500))); }; await Promise.all([hand(), hand(), hand()]); await b.close(); console.log(bad.length ? `실패 ${bad.length} / ${n}` : `모두 통과 ${n}`); process.exit(bad.length ? 1 : 0);
})();
