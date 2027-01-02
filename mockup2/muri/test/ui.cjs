// 화면 검사: 묶은 페이지를 열어 연습판(1판)을 끝까지 하고(틀림 · 귀띔 · 숫자 자판 · 판을 푼 창 · 저장 · 도감), 나머지 판도 끝까지 간다.
// 컨트롤러: 가짜 컨트롤러로 첫 화면 → 판 소개 → 판 → 창마다 방향 단추만으로 모든 단추에 닿는지 본다(sinho 의 검사를 줄여 본뜸).   node test/ui.cjs
const path = require('path'), { chromium } = require('playwright'), records = require('../../../games/kit/test/rec.cjs');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const WALK = `(() => { const key = e => e.id ? '#' + e.id : e.dataset.k, vis = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), nokey = vis.filter(b => !key(b)).map(b => b.textContent.trim().slice(0, 12)), all = vis.map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !PD.move(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } PD.key = s0; PD.sync(); return { miss: all.filter(k => !(k in seen)), nokey, far: Math.max(...Object.values(seen)), n: all.length }; })()`;
// 단추마다 네 방향을 눌러 본다: 그 방향에 나란히 놓인 단추가 있는데 안 가거나, 딴 데로 가거나, 가까운 것을 두고 먼 데로 가는 곳
const AIM = `(() => { const key = e => e.id ? '#' + e.id : e.dataset.k, ls = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && key(b)), box = e => e.getBoundingClientRect(), s0 = PD.key, x0 = PD.cx, out = [];
  for (const e of ls) for (const [d, nm] of [[1, '◀'], [2, '▶'], [3, '▲'], [4, '▼']]) {
    PD.key = key(e); PD.sync(); const p = box(e), px = p.left + p.width / 2, py = p.top + p.height / 2;
    const front = ls.filter(q => q !== e).map(q => { const r = box(q), qx = r.left + r.width / 2, qy = r.top + r.height / 2, along = d === 1 ? px - qx : d === 2 ? qx - px : d === 3 ? py - qy : qy - py, lap = d < 3 ? Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top) : Math.min(p.right, r.right) - Math.max(p.left, r.left); return { q, along, lap, size: d < 3 ? Math.min(p.width, r.width) : Math.min(p.height, r.height) }; }).filter(o => o.along > Math.max(6, o.size * .4) && o.lap > 4);
    if (!front.length) continue;
    PD.cx = px; const went = PD.move(d), to = ls.find(q => key(q) === PD.key), near = Math.min(...front.map(o => o.along)), hit = front.find(o => o.q === to);
    if (!went || to === e) out.push(key(e) + nm + ' 안 감'); else if (!hit) out.push(key(e) + nm + key(to) + ' 딴 데'); else if (hit.along > near * 2.5 + 40) out.push(key(e) + nm + key(to) + ' 건너뜀');
  }
  PD.key = s0; PD.cx = x0; PD.sync(); return out; })()`;
// 화면 밖으로 넘치거나 글이 단추 밖으로 삐져나오는 곳
const FIT = `(() => { const out = [], H = innerHeight, W = innerWidth; for (const s of ['#hud', '#field', '#ask', '#choices']) { const e = document.querySelector(s); if (!e || !e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.bottom > H + 1 || r.right > W + 1) out.push(s + ' 넘침 ' + Math.round(r.bottom) + '/' + H); }
  document.querySelectorAll('#choices button').forEach(b => { if (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) out.push('보기 글 넘침 ' + b.textContent.trim().slice(0, 14)); });
  for (const s of ['#isle', '#chart']) { const r = document.querySelector(s).getBoundingClientRect(); if (r.height < 150) out.push(s + ' 작음 ' + Math.round(r.height)); } return out; })()`;
const BTN = { L: 4, R: 5, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, ds) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(30000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__feelLog = []; window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!ds);
    await p.goto('file://' + file + '?fast=1&lv=2' + (q || '')); await p.waitForFunction('window.MURI && document.querySelector("#stages li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    const right = () => p.evaluate(() => { const S = MURI.G.S; return S && S.cur() ? S.cur().a : -1; });
    const idle = () => p.waitForFunction('!MURI.G.busy');
    return { p, err, pad, press, tap, right, idle, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || '#' + e.id : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : MURI.G.ovId) };
  };

  // 1) 연습판을 끝까지(화면을 누른다)
  { const t = await open(1024, 640), { p, tap, ov, right, idle } = t;
    ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden && document.querySelectorAll('.stage').length === 5 && document.querySelectorAll('.stage:not(:disabled)').length === 1), '첫 화면: 판 다섯 · 첫 판만 열림');
    await tap('[data-id="1"]'); ok(await ov() === 'intro', '판 소개'); await tap('[data-act="go"]'); ok(await ov() === '' && await p.evaluate(() => MURI.G.mode === 'game'), '시작하면 바로 판');
    ok(await p.evaluate(() => document.querySelectorAll('#isle .an').length === 100 && !document.querySelector('#isle .al') && document.querySelectorAll('#isle .an.w').length === 16), '무리 100마리 · 흰 털 16 · 유전자는 가림');
    ok(await p.evaluate(() => document.querySelectorAll('.ch.guide').length === 1 && !!document.querySelector('.ch.guide .arrow') && /따라 하기/.test(document.querySelector('#said').textContent)), '따라 하기: 화살표와 말');
    ok((await p.evaluate(FIT)).length === 0, '1024×640 1판: 넘치는 곳 ' + await p.evaluate(FIT));
    // 틀리기
    const w0 = (await right()) === 0 ? 1 : 0; await tap(`.ch[data-i="${w0}"]`); await idle();
    const w = await p.evaluate(i => ({ off: document.querySelector(`.ch[data-i="${i}"]`).disabled, bad: !!document.querySelector('#said p.bad'), feel: window.__feelLog.includes('wrong'), hint: !!document.querySelector('[data-act="hint"]') }), w0);
    ok(w.off && w.bad && w.feel && !w.hint, '틀림: 보기가 꺼지고 붉은 한 문장 · 묵직한 떨림 · 따라 하기에는 귀띔 단추 없음 ' + JSON.stringify(w));
    for (let i = 0; i < 3; i++) { await tap('.ch.guide'); await idle(); }
    ok(await p.evaluate(() => MURI.G.S.step === 3 && document.querySelectorAll('#isle .al').length === 200 && window.__feelLog.includes('tak')), '셋을 따라 하면 유전자 아이콘이 드러난다 · 맞힘은 딱');
    ok(await p.evaluate(() => document.querySelectorAll('#chart rect.bar.exp').length === 3 && document.querySelectorAll('#chart rect.bar.act').length === 3 && /q = 0\.40/.test(document.querySelector('#chart').textContent)), '막대: 기댓값 셋 · 실제 셋 · p · q');
    ok(!(await p.evaluate(() => !!document.querySelector('.ch.guide'))), '넷째부터는 화살표가 없다');
    const w1 = (await right()) === 0 ? 1 : 0; await tap(`.ch[data-i="${w1}"]`); await idle(); ok(await p.evaluate(() => !!document.querySelector('[data-act="hint"]')), '한 번 틀리면 귀띔 단추');
    await tap('[data-act="hint"]'); ok(await p.evaluate(() => /귀띔/.test(document.querySelector('#said').textContent) && MURI.G.S.hints === 1), '귀띔을 연다');
    await p.keyboard.press(String((await right()) + 1)); await idle(); ok(await p.evaluate(() => MURI.G.S.step === 4), '숫자 자판으로 고른다');
    await tap(`.ch[data-i="${await right()}"]`); await idle();
    const end = await p.evaluate(() => ({ ov: MURI.G.ovId, stars: document.querySelectorAll('.starrow li').length, on: document.querySelectorAll('.starrow li.on').length, card: !!document.querySelector('#ovBody .kcard'), rows: document.querySelectorAll('#ovBody .kcard tbody tr').length, db: JSON.parse(localStorage.getItem('muri.v1')) }));
    ok(end.ov === 'clear' && end.stars === 3 && end.on === 1 && end.card && end.rows === 4, '판을 풀면 별 줄 · 핵심직관 카드 ' + JSON.stringify(end).slice(0, 120));
    ok(end.db.cards.c1 === 1 && end.db.clear[1].stars === 1, '저장: 카드와 별');
    if (await p.evaluate(() => ST.GAMES.muri !== undefined)) await records(p, 'muri', ok, { done: true, right: true, wrong: true, hint: '귀띔' }); else console.log('  · 통계 번호가 아직 없어 기록 검사는 건너뜀(stats.js 의 GAMES)');
    await tap('[data-act="home"]'); ok(await p.evaluate(() => document.querySelectorAll('.stage:not(:disabled)').length === 2 && /★/.test(document.querySelector('.stage.done').textContent)), '첫 화면: 둘째 판이 열리고 별이 보인다');
    await tap('[data-act="book"]'); ok(await ov() === 'book' && await p.evaluate(() => document.querySelectorAll('#ovBody .kcard').length === 5 && document.querySelectorAll('#ovBody .kcard.locked').length === 4), '도감: 카드 하나 · 잠긴 넷');
    await p.keyboard.press('Escape'); ok(await ov() === '', 'Esc 로 닫는다');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 나머지 판을 끝까지 · 창 크기 셋에서 넘치지 않는가
  for (const [w, h] of [[1024, 640], [1280, 720], [1920, 1080]]) for (const id of [2, 3, 4, 5]) { const t = await open(w, h, '&all'), { p, tap, right, idle, ov } = t; await p.evaluate(id => MURI.start(id), id); await idle(); let k = 0, fit = [];
    while (await p.evaluate(() => MURI.G.mode === 'game' && !MURI.G.S.done) && k < 8) { fit = fit.concat(await p.evaluate(FIT)); await tap(`.ch[data-i="${await right()}"]`); await idle(); k++; }
    ok(!fit.length, `${w}×${h} ${id}판: 넘치는 곳 ${[...new Set(fit)].slice(0, 4)}`);
    ok(await ov() === 'clear' && await p.evaluate(() => document.querySelectorAll('.starrow li.on').length === 3), `${w}×${h} ${id}판: 끝까지 · 별 셋`);
    if (w === 1024 && id === 3) ok(await p.evaluate(() => document.querySelectorAll('#chart polyline.half').length === 1 && document.querySelectorAll('#chart circle.dot.exp').length === 5), '3판: 1/q 선과 반감 점선');
    if (w === 1024 && id === 4) ok(await p.evaluate(() => document.querySelectorAll('#isle .an').length === 20), '4판: 사촌끼리 20마리');
    if (w === 1024 && id === 5) ok(await p.evaluate(() => document.querySelectorAll('#isle .an.s').length === 4 && document.querySelectorAll('#isle .yy').length === 50), '5판: 줄무늬 수컷 넷 · 수컷은 점 하나');
    ok(!t.err.length, `${id}판 오류 ` + t.err.slice(0, 2)); await p.close(); }
  // 휴대폰: 굴려서 다 보인다
  { const t = await open(390, 780, '&all'), { p } = t; await p.evaluate(() => MURI.start(5)); const r = await p.evaluate(() => { const c = document.querySelector('#choices').getBoundingClientRect(); return { cw: c.width, over: [...document.querySelectorAll('#choices button')].some(b => b.scrollWidth > b.clientWidth + 2) }; }); ok(r.cw <= 390 && !r.over, '휴대폰: 보기가 화면 안 ' + JSON.stringify(r)); ok(!t.err.length, '휴대폰 오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 3) 컨트롤러: 화면과 창마다 방향만으로 모든 단추에 닿는가
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all'), { p, press, at, ov, idle } = t; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${w}×${h} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${w}×${h} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 9);
    await p.evaluate(() => { PD.key = 'st1'; PD.sync(); }); await press('A'); ok(await ov() === 'intro' && await at() === 'go', 'A 로 판 소개 · 시작에 선다: ' + await at()); await see('판 소개');
    await press('A'); ok(await p.evaluate(() => MURI.G.mode === 'game'), 'A 로 시작'); ok(await at() === 'ch0', '화살표가 가리키는 보기에 선다: ' + await at()); await see('1판 보기 셋', 6);
    await press('A'); await idle(); ok(await p.evaluate(() => MURI.G.S.step === 1), 'A 로 고른다'); ok(await at() === 'ch2', '다음 물음의 화살표 보기에 선다: ' + await at());
    await p.evaluate(() => { MURI.start(2); }); await see('2판 보기 넷', 7); const wr = await p.evaluate(() => MURI.G.S.cur().a === 0 ? 1 : 0); await p.evaluate(i => MURI.pick(i), wr); await idle();
    await see('귀띔 단추가 선 판', 7); await press('Y'); ok(await p.evaluate(() => MURI.G.S.hints === 1), 'Y 로 귀띔');
    await p.evaluate(() => { const S = MURI.G.S; MURI.pick(S.cur().a); }); await idle(); await see('글 보기 판', 6);
    await press('X'); ok(await ov() === 'legend', 'X 로 그림 보기'); await see('그림 보기 창'); await press('B'); ok(await ov() === '', 'B 로 닫는다');
    await press('plus'); ok(await ov() === 'book', '+ 로 도감'); await see('도감 창'); await press('B');
    await press('minus'); ok(await ov() === 'how', '− 로 놀이법'); await see('놀이법 창'); await press('B'); ok(await ov() === '' && await p.evaluate(() => MURI.G.mode === 'game'), '창은 B 로 닫히고 판은 그대로');
    await p.evaluate(() => document.querySelector('[data-act="quit"]').click()); ok(await ov() === 'quit', '그만 창'); await see('그만 창'); await press('B'); ok(await ov() === '', '그만 창은 B 로 닫힌다');
    await p.evaluate(() => { MURI.start(4); const S = MURI.G.S; while (!S.done) S.answer(S.cur().a); MURI.finish(); }); ok(await ov() === 'clear', '판을 푼 창'); await see('판을 푼 창', 3); ok(await at() === 'nextst', '다음 판 단추에 선다: ' + await at());
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 4) 듀얼센스를 이은 첫 화면: 단추가 하나 더 붙어도 겹치지 않고 방향만으로 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 640]]) { const t = await open(w, h, '&all', true), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const o = await p.evaluate(() => { const bs = [...document.querySelectorAll('#scrTitle button')].filter(e => e.offsetParent), r = bs.map(e => e.getBoundingClientRect()), out = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const ox = Math.min(r[i].right, r[j].right) - Math.max(r[i].left, r[j].left), oy = Math.min(r[i].bottom, r[j].bottom) - Math.max(r[i].top, r[j].top); if (ox > 3 && oy > 3) out.push(bs[i].dataset.k + '×' + bs[j].dataset.k); } const d = document.querySelector('[data-act="dual"]'); return { out, n: bs.length, dual: !!d && !!d.offsetParent }; });
    ok(o.dual && o.n === 11 && !o.out.length, `${w}×${h} 듀얼센스: 단추 ${o.n} · 겹침 ${o.out}`);
    const r = await p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
