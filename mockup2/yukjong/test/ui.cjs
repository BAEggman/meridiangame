// 화면 검사: 묶은 페이지를 열어 연습판을 화살표대로 끝까지 하고, 2 ~ 5판을 화면의 단추로 끝까지 한다(틀린 답 · 귀띔 · 도감 · 더 키우기 · 덤 문제 · 별).
// 컨트롤러: 가짜 컨트롤러로 첫 화면 → 판 → 창마다 방향 단추만으로 모든 단추에 닿는지, 눈앞의 단추를 건너뛰지 않는지 본다(sinho 의 WALK · AIM).   node test/ui.cjs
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
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, ds) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!ds);
    await p.goto('file://' + file + '?fast=1&lv=2' + (q || '')); await p.waitForFunction('window.YJ && document.querySelector("#stages li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    return { p, err, pad, press, tap, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : YJ.G.ovId), settle: () => p.waitForTimeout(30) };
  };
  const cur = 'YJ.CORE.cur(YJ.G.S)';

  // 1) 연습판: 화살표가 가리키는 곳만 눌러 끝까지
  { const t = await open(1024, 700), { p, tap, ov } = t;
    ok(await p.evaluate(() => document.querySelectorAll('#stages .stage').length === 5 && document.querySelectorAll('#stages .stage:not(:disabled)').length === 1), '첫 화면: 판 다섯 · 첫 판만 열림');
    await tap('[data-id="1"]'); ok(await ov() === 'how', '처음에는 놀이법'); await tap('[data-act="close"]');
    ok(await p.evaluate(() => YJ.G.mode === 'game' && YJ.G.guide && document.querySelectorAll('#crosses .cross').length === 2 && !!document.querySelector('#opts .wait')), '연습판: 교배 둘 · 교배 전에는 못 고른다');
    for (let i = 0; i < 30; i++) {
      const o = await ov(); if (o === 'clear') break;
      if (o === 'solve') { ok(await p.evaluate(() => document.querySelectorAll('#ovBody svg').length >= 1), '풀이 창에 그림'); await tap('[data-act="next"]'); continue; }
      const s = await p.evaluate(() => { const e = document.querySelector('.point'), g = document.querySelector('#said p.guide'); if (!e) return null; const r = e.getBoundingClientRect(); return { k: e.dataset.k, see: r.width > 0 && r.top >= 0 && r.bottom <= innerHeight, say: !!g }; });
      ok(s && s.see && s.say, '연습판: 화살표가 보이는 단추를 가리키고 말이 있다 ' + JSON.stringify(s)); if (!s) break;
      await tap(`[data-k="${s.k}"]`); await t.settle();
    }
    ok(await ov() === 'clear' && /aa 자손 하나면 Aa/.test(await p.evaluate(() => document.querySelector('#ovBody .card .short').textContent)), '연습판을 끝내면 핵심직관 카드');
    ok(await p.evaluate(() => document.querySelectorAll('#ovBody .stars3 .on').length) === 3, '화살표대로 하면 별 셋');
    ok(await p.evaluate(() => { const d = YJ.db(); return !!(d.done[1] && d.cards[1] && d.guided[1]); }), '저장: 푼 판 · 카드 · 연습');
    await tap('[data-act="home"]'); ok(await p.evaluate(() => document.querySelectorAll('#stages .stage:not(:disabled)').length === 2 && /★★★/.test(document.querySelector('[data-id="1"] .rec').textContent)), '첫 화면: 둘째 판이 열리고 별이 보인다');
    ok(await p.evaluate(() => typeof ST !== 'undefined'), '통계 틀이 묶여 있다');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 판 2 ~ 5: 틀린 답 하나 · 귀띔 · 도감 · 더 키우기 · 덤 문제 · 끝 창
  for (const id of [2, 3, 4, 5]) {
    const t = await open(1024, 700, '&all'), { p, tap, ov } = t; await p.evaluate(() => { YJ.db().how = true; });
    await tap(`[data-id="${id}"]`); let first = true;
    for (let i = 0; i < 40; i++) {
      const o = await ov(); if (o === 'clear') break;
      if (o === 'solve') { ok(await p.evaluate(() => document.querySelectorAll('#ovBody figure').length >= 1 && !/NaN|undefined/.test(document.querySelector('#ovBody').innerHTML)), `${id}판: 풀이 창`); await tap('[data-act="next"]'); continue; }
      const st = await p.evaluate(c => { const P = eval(c), d = P.def; return { phase: P.phase, done: P.order.length, kind: d.kind, par: d.par, crosses: d.crosses, ans: YJ.CORE.ask(P).ans, ids: YJ.CORE.ask(P).list.map(x => x[0]) }; }, cur);
      if (st.phase === 'main' && !st.done) {
        const need = st.kind === 'sex' ? (st.par === 1 ? ['ma'] : ['ma', 'fe']) : st.par ? [st.crosses[0]] : [];
        for (const c of need) { await tap(`[data-act="cross"][data-c="${c}"]`); ok(await p.evaluate(c => !!document.querySelector(`.res[data-c="${c}"]`) && !document.querySelector(`[data-act="cross"][data-c="${c}"]`) && !!document.querySelector(`[data-act="more"][data-c="${c}"]`), c), `${id}판: ${c} 의 자손이 보이고 그 단추가 「더 키우기」가 된다`); }
        if (first && need.length) { const c = need[0], N0 = await p.evaluate(c => YJ.CORE.cur(YJ.G.S).res[c].N, c); await p.keyboard.press('x'); ok(await p.evaluate(c => YJ.CORE.cur(YJ.G.S).res[c].N, c) > N0, `${id}판: X 로 더 키운다`); await tap(`[data-act="more"][data-c="${c}"]`); ok(await p.evaluate(c => document.querySelector(`[data-act="more"][data-c="${c}"]`).disabled, c), `${id}판: 다 키우면 더 키우기가 잠긴다`); }
        if (st.kind === 'sex') ok(await p.evaluate(() => document.querySelectorAll('.res .sexed h4').length >= 2), `${id}판: 아들 · 딸을 따로 센다`);
      }
      // 고를 것은 교배 뒤에 다시 읽는다: 3판 거리 문제는 잰 값으로 보기를 만들어 교배 전에는 보기가 없다
      if (first) { const a = await p.evaluate(c => YJ.CORE.ask(eval(c)), cur), w = a.list.map(x => x[0]).find(x => x !== a.ans); ok(!!w, `${id}판: 교배 뒤에 고를 것이 둘 이상`); await tap(`[data-act="ans"][data-id="${w}"]`); await t.settle();
        ok(await p.evaluate(w => !!document.querySelector('#said p.bad') && document.querySelector(`[data-act="ans"][data-id="${w}"]`).disabled, w), `${id}판: 틀리면 붉은 줄 한 문장 · 그 답은 잠긴다`);
        await p.keyboard.press('h'); ok(await p.evaluate(() => YJ.G.S.help && /귀띔/.test(document.querySelector('#said').textContent)), `${id}판: H 로 귀띔`);
        await tap('[data-act="book"]'); ok(await ov() === 'book', `${id}판: 도감`); await p.keyboard.press('Escape'); ok(await ov() === '', 'Esc 로 닫는다'); first = false; }
      const now = await p.evaluate(c => { const a = YJ.CORE.ask(eval(c)); return a.list.findIndex(x => x[0] === a.ans); }, cur); await p.keyboard.press(String(now + 1)); await p.waitForTimeout(80);
    }
    ok(await ov() === 'clear' && await p.evaluate(() => !!document.querySelector('#ovBody .card table tr') && !/NaN|undefined/.test(document.querySelector('#ovBody').innerHTML)), `${id}판: 끝 창과 핵심직관 카드`);
    ok(await p.evaluate(() => document.querySelectorAll('#ovBody .stars3 .on').length) === 1, `${id}판: 틀리고 귀띔을 썼으니 별은 계절 하나`);
    if (await p.evaluate(() => ST.GAMES.yukjong !== undefined)) await records(p, 'yukjong', ok, { done: true, right: true, wrong: true, hint: '귀띔' });      // 통계 번호가 붙은 뒤에만(지금은 번호가 없어 저장하지 않는다)
    ok(!t.err.length, `${id}판 오류 ` + t.err.slice(0, 2)); await p.close();
  }

  // 3) 컨트롤러: 화면 · 창마다 방향만으로 모든 단추에 닿고 눈앞의 단추를 건너뛰지 않는다
  for (const [w, h] of [[1280, 720], [1024, 700], [1920, 1080]]) {
    const t = await open(w, h, '&all'), { p, press, at, ov } = t; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${w}×${h} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${w}×${h} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 10);
    await p.evaluate(() => { YJ.db().how = false; PD.key = 'st1'; PD.sync(); }); await press('A'); ok(await ov() === 'how', 'A 로 판 → 놀이법'); await see('놀이법');
    await press('B'); ok(await ov() === '' && await p.evaluate(() => YJ.G.mode === 'game'), 'B 로 놀이법을 닫으면 판이 열린다');
    ok(await at() === 'x-test1', '연습판: 화살표의 교배에 선다 ' + await at()); await see('판(교배 전)', 5);
    await press('A'); ok(await p.evaluate(() => !!document.querySelector('.res[data-c="test1"]') && document.querySelector('[data-k="x-test1"]').dataset.act === 'more'), 'A 로 교배 · 그 단추가 더 키우기가 된다'); await see('판(자손이 나온 뒤)', 6);
    await press('X'); ok(await p.evaluate(() => YJ.CORE.cur(YJ.G.S).res.test1.k === 1), 'X 로 더 키운다');
    await press('Y'); ok(await p.evaluate(() => YJ.G.S.help), 'Y 로 귀띔');
    await press('plus'); ok(await ov() === 'book', '+ 로 도감'); await see('도감 창'); await press('B'); ok(await ov() === '', 'B 로 닫는다');
    await press('minus'); ok(await ov() === 'how', '− 로 놀이법'); await press('B');
    await p.evaluate(() => document.querySelector('[data-act="quit"]').click()); ok(await ov() === 'quit', '그만 창'); await see('그만 창'); await press('B'); ok(await ov() === '' && await p.evaluate(() => YJ.G.mode === 'game'), 'B 로 닫으면 판은 그대로');
    // 답을 골라 풀이 창 · 끝 창
    const ans = await p.evaluate(() => 'o-' + YJ.CORE.ask(YJ.CORE.cur(YJ.G.S)).ans); for (let i = 0; i < 6 && await at() !== ans; i++) await press(i < 3 ? 'down' : 'right'); for (let i = 0; i < 4 && await at() !== ans; i++) await press('left');
    ok(await at() === ans, '방향으로 답에 간다: ' + await at() + ' ≠ ' + ans); await press('A'); await p.waitForTimeout(80); ok(await ov() === 'solve', 'A 로 고르면 풀이 창'); await see('풀이 창'); await press('B'); ok(await ov() === 'solve', '풀이 창은 B 로 안 닫힌다');
    await p.evaluate(() => { const S = YJ.G.S; S.P.forEach(P => { P.phase = 'done'; }); S.i = S.P.length - 1; }); await press('A'); ok(await ov() === 'clear', '마지막 수수께끼 뒤 끝 창'); await see('끝 창', 3);
    // 4판 · 5판의 꽉 찬 화면(고를 것 여섯 · 아들 · 딸 두 칸)
    for (const [id, cs] of [[4, ['self2', 'test2']], [5, ['ma', 'fe']], [3, ['test2']]]) { await p.evaluate(([id, cs]) => { YJ.db().how = true; YJ.start(id); cs.forEach(c => YJ.cross(c)); }, [id, cs]); await see(`${id}판 화면`, 6);
      ok(await p.evaluate(() => { const r = document.querySelector('#askbar').getBoundingClientRect(), f = document.querySelector('#field').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && f.bottom <= r.top + 1; }), `${w}×${h} ${id}판: 고를 것이 창 안에 있고 밭과 겹치지 않는다`); }
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close();
  }
  // 4) 듀얼센스를 이은 첫 화면: 단추 하나와 글 줄이 더 붙어도 서로 덮지 않고, 방향만으로 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 700], [1920, 1080]]) { const t = await open(w, h, '&all', true), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const o = await p.evaluate(() => { const bs = [...document.querySelectorAll('#scrTitle button')].filter(e => e.offsetParent), r = bs.map(e => e.getBoundingClientRect()), out = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const ox = Math.min(r[i].right, r[j].right) - Math.max(r[i].left, r[j].left), oy = Math.min(r[i].bottom, r[j].bottom) - Math.max(r[i].top, r[j].top); if (ox > 3 && oy > 3) out.push(bs[i].dataset.k + '×' + bs[j].dataset.k); } const d = document.querySelector('[data-act="dual"]'), n = document.getElementById('padNote'); return { out, n: bs.length, dual: !!d && !!d.offsetParent, note: n.textContent, low: Math.max(...r.map(x => x.bottom)) <= innerHeight + 1 }; });
    ok(o.dual && o.n === 11, `${w}×${h} 듀얼센스: 「듀얼센스」 단추가 선다(단추 ${o.n})`); ok(!o.out.length && o.low, `${w}×${h} 듀얼센스: 첫 화면의 단추가 겹치거나 넘친다 ${o.out}`); ok(o.note.length > 8, `${w}×${h} 듀얼센스: 조작 글이 보인다`);
    const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey}`); ok(!a.length, `${w}×${h} 듀얼센스 첫 화면: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
