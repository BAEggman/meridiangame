// 화면 검사: 묶은 페이지를 열어 연습판(1판)을 따라 하고, 다섯 판을 끝까지 풀고(가상 손이 화면의 단추를 누른다), 틀림 · 「아직」 · 귀띔 · 카드 · 저장을 본다.
// 창 크기 여섯에서 칸이 겹치거나 넘치지 않는지, 가짜 컨트롤러로 화면마다 방향 단추만으로 모든 단추에 닿는지(sinho 의 WALK · AIM)도 본다.   node test/ui.cjs
// 통계(kit/stats.js)는 아직 GAMES 번호가 없어 남지 않으므로 kit/test/rec.cjs 는 부르지 않는다.
const path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const WALK = `(() => { const key = e => e.id ? '#' + e.id : e.dataset.k, vis = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), nokey = vis.filter(b => !key(b)).map(b => b.textContent.trim().slice(0, 12)), all = vis.map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !PD.move(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } PD.key = s0; PD.sync(); return { miss: all.filter(k => !(k in seen)), nokey, far: Math.max(...Object.values(seen)), n: all.length }; })()`;
const AIM = `(() => { const key = e => e.id ? '#' + e.id : e.dataset.k, ls = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && key(b)), box = e => e.getBoundingClientRect(), s0 = PD.key, x0 = PD.cx, out = [];
  for (const e of ls) for (const [d, nm] of [[1, '◀'], [2, '▶'], [3, '▲'], [4, '▼']]) {
    PD.key = key(e); PD.sync(); const p = box(e), px = p.left + p.width / 2, py = p.top + p.height / 2;
    const front = ls.filter(q => q !== e).map(q => { const r = box(q), qx = r.left + r.width / 2, qy = r.top + r.height / 2, along = d === 1 ? px - qx : d === 2 ? qx - px : d === 3 ? py - qy : qy - py, lap = d < 3 ? Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top) : Math.min(p.right, r.right) - Math.max(p.left, r.left); return { q, along, lap, size: d < 3 ? Math.min(p.width, r.width) : Math.min(p.height, r.height) }; }).filter(o => o.along > Math.max(6, o.size * .4) && o.lap > 4);
    if (!front.length) continue;
    PD.cx = px; const went = PD.move(d), to = ls.find(q => key(q) === PD.key), near = Math.min(...front.map(o => o.along)), hit = front.find(o => o.q === to);
    if (!went || to === e) out.push(key(e) + nm + ' 안 감'); else if (!hit) out.push(key(e) + nm + key(to) + ' 딴 데'); else if (hit.along > near * 2.5 + 40) out.push(key(e) + nm + key(to) + ' 건너뜀');
  }
  PD.key = s0; PD.cx = x0; PD.sync(); return out; })()`;
// 보이는 단추끼리 · 큰 칸끼리 겹치는가, 창 밖으로 넘치는가
const LAYOUT = `(() => { const out = [], vis = e => e && e.offsetParent && getComputedStyle(e).visibility !== 'hidden', R = e => e.getBoundingClientRect(), lap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
  const scope = !document.querySelector('#ov').hidden ? document.querySelector('#ovBody') : document.querySelector('#scrGame').hidden ? document.querySelector('#scrTitle') : document.querySelector('#scrGame');
  const bs = [...scope.querySelectorAll('button')].filter(vis);
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (!bs[i].contains(bs[j]) && lap(R(bs[i]), R(bs[j]))) out.push('겹침 ' + (bs[i].dataset.k || bs[i].id) + '×' + (bs[j].dataset.k || bs[j].id));
  // 큰 칸은 보이는 부분끼리 잰다: 굴림 칸(#main · overflow 가 visible 이 아닌 조상) 밖으로 굴러 나가 가려진 부분은 겹침이 아니다
  const seen = e => { const r = R(e); let a = { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const cs = getComputedStyle(q); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue; const c = R(q); a = { left: Math.max(a.left, c.left), top: Math.max(a.top, c.top), right: Math.min(a.right, c.right), bottom: Math.min(a.bottom, c.bottom) }; } return a; };
  if (!document.querySelector('#scrGame').hidden && document.querySelector('#ov').hidden) { const z = ['#hud', '#ask', '#mach', '#board', '#cand', '#said'].map(s => document.querySelector(s)); for (let i = 0; i < z.length; i++) for (let j = i + 1; j < z.length; j++) if (vis(z[i]) && vis(z[j]) && lap(seen(z[i]), seen(z[j]))) out.push('칸 겹침 ' + z[i].id + '×' + z[j].id); }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  const said = document.querySelector('#said'); if (vis(said) && document.querySelector('#ov').hidden && R(said).bottom > innerHeight + 1) out.push('말 줄이 창 밖');
  return out; })()`;
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.seen) localStorage.setItem('gambyeol.v1', JSON.stringify({ guided: 1 })); }, o);
    await p.goto('file://' + file + '?fast=1&lv=2&seed=3' + (q || '')); await p.waitForFunction('window.GB && document.querySelector("#stages li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    return { p, err, pad, press, tap, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : GB.G.ovId), said: () => p.evaluate(() => document.querySelector('#said').textContent) };
  };
  // 숨은 답을 하나로 좁히는 가장 적은 기계
  const BEST = `(() => { const S = GB.G.T.S, C = GB.CORE, ms = S.mach.map(m => m.id), need = C.need(S); for (let mask = 0; mask < 1 << ms.length; mask++) { const p = ms.filter((m, i) => mask >> i & 1); if (p.length !== need) continue; const r = {}; p.forEach(m => { r[m] = C.out(S, m, S.hidden); }); if (C.left(S, r).length === 1) return p; } return ms; })()`;
  const k = s => `[data-k="${s}"]`;
  // 가상 손: 지금 판을 끝까지(첫 문제에서는 한 번 틀린다)
  const solve = async (t, layout) => { const { p, tap } = t; for (let g = 0; g < 12 && await t.ov() !== 'end'; g++) {
    const S = await p.evaluate(() => ({ kind: GB.G.T.S.kind, type: GB.G.T.S.type, hidden: GB.G.T.S.hidden, ri: GB.G.T.ri, cands: GB.G.T.S.cands }));
    if (S.kind !== 'calc') for (const m of await p.evaluate(BEST)) await tap(k('m-' + m));
    if (layout) await layout(`${S.type} 묻는 중`);
    if (S.ri === 0) { const w = await p.evaluate(() => { const S = GB.G.T.S; return S.cands.find(c => c !== S.hidden && (S.kind === 'calc' || !GB.CORE.fits(S, c))); }); if (w) { await tap(k('c-' + w)); ok(await p.evaluate(() => GB.G.T.S.wrong === 1 && document.querySelector('#said p').className === 'bad'), `${S.type}: 틀린 답 → 붉은 까닭 한 줄`); } }
    await tap(k('c-' + S.hidden));
    if (S.type === 'tiles') { ok(await p.evaluate(() => GB.G.T.S.step === 'dist' && document.querySelectorAll('[data-act="dist"]').length === 4), '거리 고르기 넷'); if (layout) await layout('거리 고르기'); await tap(k('d-ok')); }
    ok(await p.evaluate(() => GB.G.T.S.step === 'done' && !!document.querySelector('#board .sol') && !!document.querySelector('[data-act="next"]')), `${S.type}: 풀이 · 다음 단추`);
    if (layout) await layout(`${S.type} 풂`);
    await tap(k('next')); } };

  // 1) 처음 온 사람: 연습판 → 둘째 문제 → 카드
  { const t = await open(1024, 700), { p, tap, ov, said } = t;
    ok(await p.evaluate(() => document.querySelectorAll('.stage').length === 5 && !!document.querySelector('.stage.next[data-id="1"]')), '첫 화면: 판 다섯 · 연습판이 빛난다');
    await tap(k('st1'));
    ok(await p.evaluate(() => GB.G.T.S.guide && document.querySelector('.guide') && document.querySelector('.guide').dataset.k === 'm-mo'), '연습: 「환자 어머니」에 화살표');
    await tap(k('c-AD')); ok(await p.evaluate(() => GB.G.T.S.wrong === 0) && /화살표/.test(await said()), '연습: 화살표 밖은 받지 않는다');
    await tap(k('m-mo')); ok(await p.evaluate(() => !!document.querySelector('#board .run svg') && document.querySelector('.guide').dataset.k === 'c-XR'), '연습: 가계도가 나오고 화살표가 X 연관 열성으로');
    await tap(k('c-XR')); ok(await p.evaluate(() => GB.G.T.S.step === 'done' && GB.db().guided === 1 && document.querySelectorAll('#board .sol li').length === 6), '연습: 풀었다 · 풀이 여섯 줄');
    await tap(k('next')); ok(await p.evaluate(() => GB.G.T.ri === 1 && !document.querySelector('.guide') && document.querySelector('[data-act="hint"]').hidden), '둘째 문제: 화살표 없음 · 귀띔 숨음');
    const other = await p.evaluate(() => GB.G.T.S.cands.find(c => c !== GB.G.T.S.hidden)); await tap(k('c-' + other));
    ok(/아직 정할 수 없습니다/.test(await said()) && await p.evaluate(() => !document.querySelector('[data-act="hint"]').hidden), '「아직」 뒤에 귀띔이 나온다');
    await p.keyboard.press('h'); ok(/💡/.test(await said()), 'H 로 귀띔');
    for (const m of await p.evaluate(BEST)) await tap(k('m-' + m));
    const idx = await p.evaluate(() => GB.G.T.S.cands.indexOf(GB.G.T.S.hidden) + 1); await p.keyboard.press(String(idx)); ok(await p.evaluate(() => GB.G.T.S.step === 'done'), '숫자 글쇠로 답');
    await tap(k('next')); ok(await ov() === 'end' && await p.evaluate(() => !!document.querySelector('.v-end .kcard') && /새로 얻음/.test(document.querySelector('.v-end').textContent) && document.querySelectorAll('.v-end .stars span').length === 3), '1판 끝: 별 셋 자리 · 핵심직관 카드(새로 얻음)');
    ok(await p.evaluate(() => !document.querySelectorAll('.v-end .stars span')[1].classList.contains('on')), '귀띔을 썼으니 둘째 별은 꺼져 있다');
    await p.keyboard.press('Escape'); ok(await ov() === 'end', '끝 창은 Esc 로 안 닫힌다');
    await tap(k('home')); ok(await p.evaluate(() => /★/.test(document.querySelector('[data-id="1"] .rec').textContent)), '첫 화면: 1판에 별');
    await tap(k('book')); ok(await p.evaluate(() => document.querySelectorAll('.v-book .kcard:not(.lock)').length === 1), '도감: 카드 하나'); await p.keyboard.press('Escape');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 다섯 판을 끝까지 · 창 크기마다 겹침 · 넘침
  for (const [w, h] of [[1024, 700], [1280, 720], [1920, 1080], [800, 600], [390, 844], [844, 390]]) {
    const t = await open(w, h, '', { seen: true }), { p, tap } = t, probs = new Set();
    const layout = async where => { for (const x of await p.evaluate(LAYOUT)) probs.add(where + ': ' + x); };
    await layout('첫 화면');
    for (const id of [1, 2, 3, 4, 5]) { await tap(k('st' + id)); await solve(t, w === 1024 || w === 390 || w === 844 ? layout : null); ok(await t.ov() === 'end', `${w}×${h} ${id}판 끝`); await layout(`${id}판 끝 창`); await tap(k('home')); }
    await tap(k('book')); await layout('도감'); await p.keyboard.press('Escape'); await tap(k('how')); await layout('놀이법'); await p.keyboard.press('Escape');
    ok(!probs.size, `${w}×${h}: ${[...probs].slice(0, 6).join(' / ')}`);
    ok(await p.evaluate(() => Object.keys(GB.db().cards).length === 5 && JSON.parse(localStorage.getItem('gambyeol.v1')).cards[5] === 1), `${w}×${h}: 카드 다섯이 저장된다`);
    ok(!t.err.length, `${w}×${h} 오류 ` + t.err.slice(0, 2)); await p.close(); }

  // 3) 컨트롤러: 화면마다 모든 단추에 닿고 눈앞의 단추를 건너뛰지 않는가 · 단추 약속
  for (const [w, h] of [[1280, 720], [1024, 700], [1920, 1080], [390, 844]]) {
    const t = await open(w, h, '', { seen: w !== 1024 }), { p, press, at, ov } = t; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${w}×${h} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); if (w > 500) ok(!a.length, `${w}×${h} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 6);
    await p.evaluate(() => { PD.key = 'st1'; PD.sync(); }); await press('A'); ok(await p.evaluate(() => GB.G.mode === 'play' && GB.G.T.id === 1), 'A 로 1판');
    if (w === 1024) { ok(await at() === 'm-mo', '연습: 화살표의 기계에 선다 ' + await at()); await see('연습판'); await press('A'); ok(await at() === 'c-XR', '연습: 다음 화살표로 옮겨 선다 ' + await at()); await press('A'); await see('연습 풂'); ok(await at() === 'next', '풀면 「다음 문제」에 선다'); await press('A'); }
    ok((await at() || '').startsWith('m-'), '안 누른 기계에 선다 ' + await at()); const r = await see('1판 묻는 중', 10); ok(r.far <= 12, `가장 먼 곳 ${r.far}번`);
    await press('A'); ok(await p.evaluate(() => GB.G.T.S.tests >= 1), 'A 로 기계를 누른다');
    await press('Y'); ok((await at() || '').startsWith('c-'), 'Y 로 후보 쪽 ' + await at()); await press('Y'); ok((await at() || '').startsWith('m-'), 'Y 로 기계 쪽 ' + await at());
    const other = await p.evaluate(() => { const S = GB.G.T.S; return S.cands.find(c => c !== S.hidden && GB.CORE.fits(S, c)); }); if (other) { await p.evaluate(o => { PD.key = 'c-' + o; PD.sync(); }, other); await press('A'); }
    if (await p.evaluate(() => !document.querySelector('[data-act="hint"]').hidden)) { await press('X'); ok(/💡/.test(await t.said()), 'X 로 귀띔'); }
    await press('plus'); ok(await ov() === 'book', '+ 로 도감'); await see('도감'); await press('B'); ok(await ov() === '', 'B 로 닫는다');
    await press('minus'); ok(await ov() === 'how', '− 로 놀이법'); await see('놀이법'); await press('B');
    await p.evaluate(() => document.querySelector('[data-act="quit"]').click()); if (await ov() === 'quit') { await see('그만 창'); await press('B'); ok(await ov() === '' && await p.evaluate(() => GB.G.mode === 'play'), '그만 창은 B 로 닫히고 판은 그대로'); }
    // 2판: 타일 · 거리 · 풂
    await p.evaluate(() => GB.start(2)); await see('2판 타일', 8);
    for (const m of await p.evaluate(BEST)) await t.tap(k('m-' + m)); await t.tap(k('c-' + await p.evaluate(() => GB.G.T.S.hidden)));
    ok((await at() || '').startsWith('d-'), '거리 고르기에 선다 ' + await at()); await see('2판 거리', 4); await t.tap(k('d-ok')); await see('2판 풂');
    // 4판: 계산
    await p.evaluate(() => GB.start(4)); ok((await at() || '').startsWith('c-'), '계산 문제는 후보에 선다 ' + await at()); await see('4판 계산', 6);
    // 끝 창
    await p.evaluate(() => { GB.G.T.ri = GB.G.T.rounds - 1; GB.G.T.S.step = 'done'; GB.next(); }); ok(await ov() === 'end', '끝 창'); await see('끝 창', 2); await press('B'); ok(await ov() === 'end', '끝 창은 컨트롤러 B 로 닫히지 않는다(첫 화면이 읽어 나간다)');
    ok(!t.err.length, `${w}×${h} 컨트롤러 오류 ` + t.err.slice(0, 2)); await p.close(); }

  // 4) 듀얼센스를 이은 첫 화면: 단추 하나와 글 줄이 더 붙어도 겹치지 않고 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 700]]) { const t = await open(w, h, '', { ds: true, seen: true }), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const o = await p.evaluate(LAYOUT), d = await p.evaluate(() => { const e = document.querySelector('[data-act="dual"]'); return !!e && !!e.offsetParent; }), r = await p.evaluate(WALK);
    ok(d, `${w}×${h} 듀얼센스 단추가 선다`); ok(!o.length, `${w}×${h} 듀얼센스 첫 화면: ${o.slice(0, 4)}`); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
