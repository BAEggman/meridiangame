// 화면 검사(playwright): 묶은 페이지를 열어 1판(연습판)을 화면의 단추로 끝까지 하고, 다섯 판을 모두 풀어 보며
// 화면마다 단추가 창 안에 있고 서로 덮지 않는지, 가짜 컨트롤러의 방향 단추만으로 모든 단추에 닿는지(sinho 의 WALK · AIM) 본다.   node test/ui.cjs
// 브라우저가 없는 곳에서는 node test/smoke.cjs(가짜 DOM)로 규칙과 누름만 본다.
const path = require('path'), { chromium } = require('playwright');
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
// 보이는 단추가 창 안에 있고 서로 덮지 않는가 · 작업대가 가로로 넘치지 않는가
const FIT = `(() => { const r0 = !document.querySelector('#ov').hidden ? document.querySelector('#ovBody') : JR.G.mode === 'title' ? document.querySelector('#scrTitle') : document.querySelector('#scrGame'), bs = [...r0.querySelectorAll('button')].filter(b => b.offsetParent), rs = bs.map(b => b.getBoundingClientRect()), k = b => b.dataset.k || b.id, out = [], W = innerWidth, H = innerHeight, inOv = !document.querySelector('#ov').hidden;
  bs.forEach((b, i) => { const r = rs[i]; if (!inOv && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) out.push(k(b) + ' 창 밖'); });
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = rs[i], c = rs[j], ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 3 && oy > 3 && !bs[i].contains(bs[j]) && !bs[j].contains(bs[i])) out.push(k(bs[i]) + '×' + k(bs[j])); }
  const w = document.querySelector('#work'); if (!inOv && JR.G.mode === 'play' && w && (w.scrollWidth > w.clientWidth + 2 || w.scrollHeight > w.clientHeight + 2)) out.push('작업대가 넘침 ' + w.scrollWidth + '×' + w.scrollHeight + ' > ' + w.clientWidth + '×' + w.clientHeight);
  return out; })()`;
const STATE = `(() => { const G = JR.G, P = G.P; if (!document.querySelector('#ov').hidden) return { ov: G.ovId }; if (!P) return { mode: G.mode }; if (G.fin) return { fin: true, done: P.done }; const a = CORE.at(P); return { id: a.T.id, kind: a.T.kind, want: CORE.want(P), w: a.T.want, sid: P.sid, tut: !!a.O.tut }; })()`;
const target = s => s.kind === 'strand' ? `[data-act="strand"][data-v="${s.want}"]` : s.kind === 'codon' ? (s.w === 'start' ? `[data-act="nt"][data-v="${s.want}"]` : `[data-act="cod"][data-v="${s.want}"]`) : `#opts [data-v="${s.want}"]`;
const BTN = { L: 4, R: 5, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  let b; try { b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); } catch (e) { console.log('✗ 브라우저를 열 수 없습니다(playwright 의 chromium 이 없음): ' + String(e.message).split('\n')[0]); process.exit(2); }
  const open = async (w, h, q, ds) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!ds);
    await p.goto('file://' + file + '?fast=1&lv=2' + (q || '')); await p.waitForFunction('window.JR && document.querySelector("#stages li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    return { p, err, pad, press, tap, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), st: () => p.evaluate(STATE) };
  };
  const fits = async (t, w, h, name) => { const f = await t.p.evaluate(FIT); ok(!f.length, `${w}×${h} ${name}: ${f.slice(0, 6).join(' / ')}`); };
  // 한 판을 화면의 단추로 끝까지(look: 단계마다 할 확인)
  const solve = async (t, look) => { for (let g = 0; g < 120; g++) { const s = await t.st(); if (s.ov) return s.ov; if (look) await look(s); if (s.fin) { await t.tap('[data-act="next"]'); continue; }
    if (s.kind === 'segs' || s.kind === 'multi') { for (const i of s.want) await t.tap(s.kind === 'segs' ? `[data-act="seg"][data-v="${i}"]` : `#opts [data-act="tog"][data-v="${i}"]`); await t.tap('[data-act="go"]'); } else await t.tap(target(s)); } return 'stuck'; };

  // 1) 1판(연습판): 화살표 · 틀린 까닭 · 작업 완료 · 카드 · 별 · 다음 판이 열림
  { const t = await open(1024, 640), { p, tap } = t;
    ok(await p.evaluate(() => document.querySelectorAll('.stage').length === 5 && document.querySelectorAll('.stage:not(:disabled)').length === 1), '첫 화면: 판 다섯 · 1판만 열림'); await fits(t, 1024, 640, '첫 화면');
    await tap('[data-k="stg1"]'); ok((await t.st()).ov === 'how', '처음에는 놀이법'); await tap('#ovBody [data-act="close"]');
    ok(await p.evaluate(() => !!document.querySelector('.strand.tut') && document.querySelectorAll('button.strand').length === 2), '연습판: 주형 가닥에 화살표 · 가닥 둘을 누를 수 있다');
    await tap('[data-act="strand"][data-v="top"]'); ok(await p.evaluate(() => document.querySelector('#said p').className === 'bad' && /3′→5′/.test(document.querySelector('#said').textContent)), '위 가닥을 고르면 까닭 한 줄(3′→5′)');
    const seen = {}; const r = await solve(t, async s => { seen[s.fin ? 'fin' : s.kind] = 1; await fits(t, 1024, 640, `1판 ${s.fin ? '완성품' : s.id}`); if (s.kind === 'build') ok(await p.evaluate(() => !!document.querySelector('.cx.pol') && (!!document.querySelector('#opts .tut') === !!CORE.at(JR.G.P).O.tut)), '염기 붙이기: 중합효소 칸 · 연습판만 화살표'); });
    ok(r === 'card' && seen.strand && seen.build && seen.pick && seen.fin, '1판을 끝까지: ' + r + ' ' + Object.keys(seen));
    ok(await p.evaluate(() => document.querySelectorAll('.v-card .kcard').length === 1 && /T→U/.test(document.querySelector('.v-card .line').textContent)), '핵심직관 카드: 주형과 mRNA'); await fits(t, 1024, 640, '카드');
    await tap('[data-act="cardOk"]'); ok(await p.evaluate(() => JR.G.ovId === 'end' && document.querySelectorAll('.stars i.on').length === 3), '끝 창: 한 번까지는 틀려도 별 셋'); await fits(t, 1024, 640, '끝 창');
    await tap('[data-act="home"]'); ok(await p.evaluate(() => document.querySelectorAll('.stage:not(:disabled)').length === 2 && /★/.test(document.querySelector('.stage.done .rec').textContent)), '첫 화면: 2판이 열리고 별이 보인다');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 다섯 판을 모두(?all) · 세 가지 창 크기에서 단계마다 단추가 창 안에 있고 겹치지 않는다
  for (const [w, h] of [[1024, 640], [1280, 720], [1920, 1080], [800, 500]]) { const t = await open(w, h, '&all'), { p } = t;
    for (const sid of [1, 2, 3, 4, 5]) { await p.evaluate(id => { JR.db().how = true; JR.start(id); }, sid); const r = await solve(t, async s => fits(t, w, h, `${sid}판 ${s.fin ? '완성품' : s.id}`)); ok(r === 'card', `${w}×${h} ${sid}판을 끝까지 (${r})`); await fits(t, w, h, `${sid}판 카드`); await t.tap('[data-act="cardOk"]'); await fits(t, w, h, `${sid}판 끝 창`); }
    for (const js of ['JR.test.book()', 'JR.test.codes()', 'JR.test.how()']) { await p.evaluate('JR.title(); ' + js); await fits(t, w, h, js); }
    ok(!t.err.length, `${w}×${h} 오류 ` + t.err.slice(0, 2)); await p.close(); }
  // 휴대폰 크기: 다섯 판이 끝까지 가고 오류가 없다(좁은 화면은 굴려서 본다)
  { const t = await open(390, 844, '&all'), { p } = t; for (const sid of [1, 2, 3, 4, 5]) { await p.evaluate(id => { JR.db().how = true; JR.start(id); }, sid); ok(await solve(t) === 'card', `휴대폰 ${sid}판을 끝까지`); }
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '휴대폰: 문서가 가로로 넘치지 않음'); ok(!t.err.length, '휴대폰 오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 3) 컨트롤러: 화면마다 방향 단추만으로 모든 단추에 닿고(WALK), 눈앞의 단추를 건너뛰지 않는다(AIM). A 로 누르고 B 로 닫는다
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all'), { p, press, at } = t; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${w}×${h} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${w}×${h} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 9); ok(await at() === 'stg1', '첫 화면에서 열린 첫 판에 선다: ' + await at());
    await press('minus'); ok((await t.st()).ov === 'how', '− 로 놀이법'); await see('놀이법'); await press('B'); ok(!(await t.st()).ov, 'B 로 닫힘');
    await press('plus'); ok((await t.st()).ov === 'book', '+ 로 도감'); await see('도감'); await press('B');
    await press('X'); ok((await t.st()).ov === 'codes', 'X 로 코돈표'); await see('코돈표'); await press('B');
    await p.evaluate(() => { JR.db().how = true; }); await press('A'); ok(await p.evaluate(() => JR.G.mode === 'play'), 'A 로 판을 연다');
    for (const sid of [1, 2, 3, 4, 5]) {
      if (sid > 1) await p.evaluate(id => JR.start(id), sid);
      for (let g = 0; g < 120; g++) { const s = await t.st(); if (s.ov) break; await see(`${sid}판 ${s.fin ? '완성품' : s.id}`);
        if (s.fin) { await p.evaluate(() => { PD.key = 'next'; PD.sync(); }); await press('A'); continue; }
        const keys = s.kind === 'segs' || s.kind === 'multi' ? s.want.map(i => s.kind === 'segs' ? 'sg' + i : 'op' + i).concat('go') : [await p.evaluate(sel => document.querySelector(sel).dataset.k, target(s))];
        for (const k of keys) { await p.evaluate(k => { PD.key = k; PD.sync(); }, k); ok(await at() === k, `${s.id}: ${k} 에 선다`); await press('A'); }
        if (s.kind === 'segs' && g === 0) { /* 고른 것을 B 로 거두는 것은 smoke.cjs 가 본다 */ }
      }
      ok((await t.st()).ov === 'card', `${w}×${h} 컨트롤러로 ${sid}판을 끝까지`); await see(`${sid}판 카드`); await press('B'); ok((await t.st()).ov === 'card', '카드는 B 로 안 닫힌다'); await press('A'); ok((await t.st()).ov === 'end', 'A 로 카드를 넣고 끝 창'); await see(`${sid}판 끝 창`);
    }
    await press('Y'); ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  // 4) 듀얼센스를 이은 첫 화면: 단추 하나와 글 줄이 더 붙어도 서로 덮지 않고 방향만으로 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 640]]) { const t = await open(w, h, '&all', true), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const d = await p.evaluate(() => { const e = document.querySelector('[data-act="dual"]'); return !!e && !!e.offsetParent; }); ok(d, `${w}×${h} 듀얼센스: 단추가 선다`); await fits(t, w, h, '듀얼센스 첫 화면');
    const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss}`); ok(!a.length, `${w}×${h} 듀얼센스 첫 화면: 건너뜀 ${a.slice(0, 4)}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
