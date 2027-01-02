// 화면 검사: 묶은 페이지를 열어 연습판을 끝까지 하고(화살표 · 틀림 · 카드 · 별), 다섯 판의 물음마다 화면이 넘치거나 역 단추끼리 겹치지 않는지 보고,
// 가짜 컨트롤러로 첫 화면 · 역 고르기 · 보기 고르기 · 풀린 물음 · 창마다 방향만으로 모든 단추에 닿고 눈앞의 단추를 건너뛰지 않는지 본다.   node test/ui.cjs
// (sinho 의 test/ui.cjs 를 줄여 본뜸. 방향 단추는 실제 PD.step 처럼 cfg.dir 을 먼저 묻고, 없으면 PD.move 로 옮긴다)
const path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const GO = `const go = d => { const to = PD.cfg.dir ? PD.cfg.dir(d, PD.cur()) : null; if (to) { PD.set(to); return true; } return PD.move(d); };`;
const WALK = `(() => { ${GO} const key = e => e.id ? '#' + e.id : e.dataset.k, vis = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), nokey = vis.filter(b => !key(b)).map(b => b.textContent.trim().slice(0, 12)), all = vis.map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !go(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } PD.key = s0; PD.sync(); return { miss: all.filter(k => !(k in seen)), nokey, far: Math.max(...Object.values(seen)), n: all.length }; })()`;
const AIM = `(() => { ${GO} const key = e => e.id ? '#' + e.id : e.dataset.k, ls = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && key(b)), box = e => e.getBoundingClientRect(), s0 = PD.key, x0 = PD.cx, out = [];
  for (const e of ls) for (const [d, nm] of [[1, '◀'], [2, '▶'], [3, '▲'], [4, '▼']]) {
    PD.key = key(e); PD.sync(); const p = box(e), px = p.left + p.width / 2, py = p.top + p.height / 2;
    const front = ls.filter(q => q !== e).map(q => { const r = box(q), qx = r.left + r.width / 2, qy = r.top + r.height / 2, along = d === 1 ? px - qx : d === 2 ? qx - px : d === 3 ? py - qy : qy - py, lap = d < 3 ? Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top) : Math.min(p.right, r.right) - Math.max(p.left, r.left); return { q, along, lap, size: d < 3 ? Math.min(p.width, r.width) : Math.min(p.height, r.height) }; }).filter(o => o.along > Math.max(6, o.size * .4) && o.lap > 4);
    if (!front.length) continue;
    PD.cx = px; const went = go(d), to = ls.find(q => key(q) === PD.key), near = Math.min(...front.map(o => o.along)), hit = front.find(o => o.q === to);
    if (!went || to === e) out.push(key(e) + nm + ' 안 감'); else if (!hit) out.push(key(e) + nm + key(to) + ' 딴 데'); else if (hit.along > near * 2.5 + 40) out.push(key(e) + nm + key(to) + ' 건너뜀');
  }
  PD.key = s0; PD.cx = x0; PD.sync(); return out; })()`;
// 화면 안에 들어오는가 · 역 단추와 이름표끼리 겹치지 않는가 · 옆 칸이 넘치지 않는가
const LAYOUT = `(() => { const W = innerWidth, H = innerHeight, out = [], r = e => e.getBoundingClientRect(), lap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
  const st = [...document.querySelectorAll('#mapBox .st, #mapBox .pwr')].filter(e => e.offsetParent);
  for (const e of st) { const b = r(e); if (b.left < -2 || b.right > W + 2 || b.top < -2 || b.bottom > Math.max(H, document.querySelector('#scrGame').scrollHeight) + 2) out.push('밖 ' + e.textContent.slice(0, 10)); }
  if (W >= 760 && H >= 475) for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) if (lap(r(st[i]), r(st[j]))) out.push('겹침 ' + st[i].textContent.slice(0, 8) + '×' + st[j].textContent.slice(0, 8));      // 휴대폰에서는 이름표가 붙을 수 있어 보지 않는다(README 의 확인하지 못한 것)
  const m = r(document.querySelector('#mapBox .board')), sd = r(document.querySelector('#side'));
  if (W >= 760 && H >= 475) { if (lap(m, sd)) out.push('노선도와 옆 칸이 겹침'); if (st.some(e => r(e).right > sd.left + 2)) out.push('역 이름이 옆 칸으로'); }
  const s = document.querySelector('#side'); if (s.scrollWidth > s.clientWidth + 2) out.push('옆 칸이 가로로 넘침');
  return out; })()`;
const BTN = { minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, ds) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(30000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!ds);
    await p.goto('file://' + file + '?fast=1&lv=2' + (q || '')); await p.waitForFunction('window.NS && document.querySelector("#stages li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 400; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    return { p, err, pad, press, tap, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : NS.G.ovId) };
  };
  // 지금 물음을 화면 단추로 푼다
  const SOLVE = `(() => { const r = NS.G.r; if (r.type === 'pick') r.ans.forEach(a => document.querySelector('#mapBox [data-id="' + a + '"]').click()); else document.querySelector('[data-act="ch"][data-i="' + r.ans + '"]').click(); return NS.G.solved; })()`;

  // 1) 연습판을 끝까지
  { const t = await open(1024, 640), { p, tap, ov } = t;
    ok(await p.evaluate(() => document.querySelectorAll('.stage').length === 5 && document.querySelectorAll('.stage:not(:disabled)').length === 1), '첫 화면: 판 다섯 · 연습판만 열림');
    await tap('[data-k="sg1"]'); ok(await ov() === 'how', '처음에는 놀이법'); await tap('[data-act="close"]');
    ok(await p.evaluate(() => NS.G.mode === 'play' && !!document.querySelector('#mapBox .st.guide[data-id="hk"]') && /화살표/.test(document.querySelector('#said').textContent)), '연습판: 화살표가 헥소키네이스를 가리키고 말로 알려 준다');
    await tap('#mapBox [data-id="ald"]'); ok(await p.evaluate(() => NS.G.tally.wrong === 1 && !!document.querySelector('#said .bad') && /표: 없음/.test(document.querySelector('#said').textContent)), '틀리면 붉은 글 한 줄(이 역의 표)');
    await tap('#mapBox [data-id="hk"]'); ok(await p.evaluate(() => !!document.querySelector('#mapBox .st.got[data-id="hk"]') && !!document.querySelector('#mapBox .st.guide[data-id="pfk"]') && /ATP/.test(document.querySelector('[data-id="hk"] .tk').textContent)), '맞히면 표가 붙고 화살표가 다음 역으로');
    await tap('#mapBox [data-id="pfk"]'); ok(await p.evaluate(() => NS.G.solved && !!document.querySelector('#card .kcard') && !!document.querySelector('[data-act="next"]') && !!document.querySelector('#led .lchip')), '풀면 핵심직관 카드 · 장부 · 다음 단추');
    for (let i = 0; i < 3; i++) { await tap('[data-act="next"]'); ok(await p.evaluate(SOLVE), `연습판 ${i + 2}번째 물음을 푼다`); }
    ok(await p.evaluate(() => /순 ATP\s*\+2/.test(document.querySelector('#led').textContent)), '장부: 순 ATP +2');
    await tap('[data-act="next"]'); ok(await ov() === 'end' && await p.evaluate(() => document.querySelectorAll('#ovBody .stars .star').length === 3 && /판을 풀었습니다/.test(document.querySelector('#ovBody').textContent)), '끝 창: 별 셋 자리');
    await tap('[data-act="home"]'); ok(await p.evaluate(() => document.querySelectorAll('.stage:not(:disabled)').length === 5 && document.querySelectorAll('.stage.done').length === 1), '연습판을 풀면 모든 판이 열린다');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 창 크기마다 물음 스물하나의 화면(풀기 전 · 푼 뒤)
  for (const [w, h] of [[1024, 640], [1280, 720], [1920, 1080], [861, 560], [390, 844], [844, 390]]) { const t = await open(w, h, '&all'), { p } = t; const probs = [];
    for (const st of await p.evaluate(() => NS.DATA.STAGES.map(s => s.id))) { await p.evaluate(id => NS.begin(id), st);
      for (let i = 0; ; i++) { const id = await p.evaluate(() => NS.G.r.id); const a = await p.evaluate(LAYOUT); if (a.length) probs.push(id + ': ' + a.slice(0, 3).join(' / ')); await p.evaluate(SOLVE); const c = await p.evaluate(LAYOUT); if (c.length) probs.push(id + ' 푼 뒤: ' + c.slice(0, 3).join(' / ')); const more = await p.evaluate(() => { NS.next(); return NS.G.mode === 'play'; }); if (!more) break; } }
    ok(!probs.length, `${w}×${h}: 넘치거나 겹치는 곳 ${probs.slice(0, 4).join(' | ')}`);
    const fit = await p.evaluate(() => { const e = document.querySelector('#ovBody'), r = e.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; }); ok(fit, `${w}×${h}: 끝 창이 화면 안`);
    ok(!t.err.length, `${w}×${h} 오류 ` + t.err.slice(0, 2)); await p.close(); }

  // 3) 컨트롤러
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all'), { p, press, at, ov } = t; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${w}×${h} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${w}×${h} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 9);
    await p.evaluate(() => { NS.db().how = true; PD.key = 'sg2'; PD.sync(); }); await press('A'); ok(await p.evaluate(() => NS.G.mode === 'play' && NS.G.r.id === 'd1'), 'A 로 판을 연다');
    ok((await at() || '').startsWith('st-'), '역에 선다: ' + await at()); await see('역 고르기(요소 회로)', 5);
    for (let i = 0; i < 8 && await at() !== 'st-otc'; i++) await press(i < 4 ? 'right' : 'left'); ok(await at() === 'st-otc', '방향으로 OTC 에 간다: ' + await at());
    await press('A'); ok(await p.evaluate(() => NS.G.solved) && await at() === 'next', 'A 로 고르면 풀리고 다음 단추에 선다: ' + await at()); await see('풀린 물음');
    await press('X'); ok(await p.evaluate(() => NS.G.r.id === 'd2'), 'X 로 다음 물음'); await see('전원 고르기(B₁₂)', 3);
    await press('Y'); ok(await p.evaluate(() => NS.G.helped && /귀띔/.test(document.querySelector('#said').textContent)), 'Y 로 귀띔');
    for (const id of ['d3', 'd4']) { await p.evaluate(id => { const s = NS.DATA.stageOf(id); NS.begin(s.id); while (NS.G.r.id !== id) { const r = NS.G.r; if (r.type === 'pick') r.ans.forEach(a => NS.pick(a)); else NS.choose(r.ans); NS.next(); } }, id); await see('역 고르기 ' + id, 4); }
    await p.evaluate(() => NS.begin(3)); await see('TCA 역 고르기', 8);
    await p.evaluate(() => NS.begin(4)); ok((await at() || '').startsWith('ch'), '보기에 선다: ' + await at()); await see('보기 고르기(작은 그래프)', 3);
    await press('down', 'A'); ok(await p.evaluate(() => NS.G.tally.wrong === 1 && !NS.G.solved), '틀린 보기를 A 로 고르면 틀림');
    await press('plus'); ok(await ov() === 'book', '+ 로 도감'); await see('도감'); await press('B'); ok(await ov() === '' && await p.evaluate(() => NS.G.mode === 'play'), 'B 로 도감을 닫는다');
    await press('minus'); ok(await ov() === 'how', '− 로 놀이법'); await see('놀이법'); await press('B');
    await p.evaluate(() => document.querySelector('[data-act="quit"]').click()); ok(await ov() === 'quit', '그만 창'); await see('그만 창'); await press('B'); ok(await ov() === '' && await p.evaluate(() => NS.G.mode === 'play'), 'B 로 이어 한다');
    await p.evaluate(() => NS.begin(5)); for (let i = 0; i < 3; i++) { await p.evaluate(() => { NS.choose(NS.G.r.ans); }); if (i < 2) await press('X'); } await press('X'); ok(await ov() === 'end', '마지막 물음 뒤 X 로 끝 창'); await see('끝 창', 2);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 4) 듀얼센스를 이은 첫 화면: 단추와 글 줄이 더 붙어도 서로 덮지 않고, 방향만으로 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 640]]) { const t = await open(w, h, '&all', true), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const o = await p.evaluate(() => { const bs = [...document.querySelectorAll('#scrTitle button')].filter(e => e.offsetParent), r = bs.map(e => e.getBoundingClientRect()), out = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const ox = Math.min(r[i].right, r[j].right) - Math.max(r[i].left, r[j].left), oy = Math.min(r[i].bottom, r[j].bottom) - Math.max(r[i].top, r[j].top); if (ox > 3 && oy > 3) out.push(bs[i].dataset.k + '×' + bs[j].dataset.k); } const d = document.querySelector('[data-act="dual"]'); return { out, dual: !!d && !!d.offsetParent, low: Math.max(...r.map(x => x.bottom)) <= innerHeight + 1 }; });
    ok(o.dual && !o.out.length && o.low, `${w}×${h} 듀얼센스: 단추가 서고 겹치지 않고 화면 안 ${o.out}`);
    const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !a.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss} · 건너뜀 ${a.slice(0, 4)}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
