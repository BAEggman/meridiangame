// 화면 검사: 묶은 페이지를 ?fast=1&lv=2 로 열어(시계가 스스로 가지 않아 늘 같은 결과) 첫 판을 끝까지 하고, 연습 · 틀림 · 놓침 · 귀띔 · 멈춤 · 도감 · 핵심직관 카드 · 저장을 본다.
// 나머지 판도 끝까지 하고(세 단추의 글이 넘치지 않는가), 가짜 컨트롤러로 화면마다 방향 단추만으로 모든 단추에 닿는지 · Y · X · A 가 세 단추인지 본다.   node test/ui.cjs
const path = require('path'), { chromium } = require('playwright'), records = require('../../../games/kit/test/rec.cjs');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
// 방향 단추만으로 닿는 곳(sinho 의 검사를 그대로)
const WALK = `(() => { const key = e => e.id ? '#' + e.id : e.dataset.k, vis = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), nokey = vis.filter(b => !key(b)).map(b => b.textContent.trim().slice(0, 12)), all = vis.map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !PD.move(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } PD.key = s0; PD.sync(); return { miss: all.filter(k => !(k in seen)), nokey, far: Math.max(...Object.values(seen)), n: all.length }; })()`;
// 단추마다 네 방향: 그 방향에 나란히 놓인 단추가 있는데 안 가거나 · 딴 데로 가거나 · 가까운 것을 두고 먼 데로 가는 곳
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
  let b;
  try { b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); } catch (e) { console.log('✗ 브라우저를 열 수 없어 화면 검사를 하지 못했습니다: ' + String(e.message).split('\n')[0]); process.exit(2); }
  const open = async (w, h, q, ds) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!ds);
    await p.goto('file://' + file + '?fast=1&lv=2' + (q || '')); await p.waitForFunction('window.SH && document.querySelector("#stages li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    return { p, err, pad, press, tap, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : SH.G.ovId) };
  };
  const S = p => p.evaluate(() => { const S = SH.G.S; return S ? { i: S.i, phase: S.phase, tries: S.tries, wrong: S.wrong, miss: S.miss, res: S.res.length, mode: SH.G.mode, hint: S.hint } : { mode: SH.G.mode }; });
  // 가상 손: 지금 표의 시각으로 흘리고 바른 단추를 화면에서 누른다. 단추 글이 넘치지 않는지도 본다
  const playOut = async (t, spill) => { for (let i = 0; i < 60; i++) { const r = await t.p.evaluate(() => { if (SH.G.mode !== 'play') return 'end'; SH.toNote(); const c = SH.CORE.cur(SH.G.S); if (!c) return 'tail'; const over = [...document.querySelectorAll('.lane')].filter(l => l.scrollWidth > l.clientWidth + 2 || l.scrollHeight > l.clientHeight + 2).map(l => l.textContent.trim()); document.querySelector(`.lane[data-lane="${c.ok}"]`).click(); return over; }); if (r === 'end') return; if (Array.isArray(r) && r.length && spill) spill.push(...r); } };

  // 1) 첫 판을 끝까지
  { const t = await open(1024, 640), { p, tap, ov } = t;
    ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden && document.querySelectorAll('.stage').length === 5 && document.querySelectorAll('.stage:not(:disabled)').length === 1), '첫 화면: 판 다섯 · 첫 판만 열림');
    await tap('[data-id="1"]'); ok(await ov() === 'intro', '판 소개'); await tap('[data-act="go"]'); ok(await ov() === 'how', '처음에는 놀이법'); await tap('[data-act="close"]');
    ok((await S(p)).mode === 'play' && await p.evaluate(() => document.querySelectorAll('.lane').length === 3 && /Na/.test(document.querySelector('.lane[data-lane="0"]').textContent) && /역치/.test(document.querySelector('#ask').textContent)), '판: 세 단추 · 물음');
    const fit = await p.evaluate(() => { const r = document.querySelector('#graph').getBoundingClientRect(), vb = document.querySelector('#graph').viewBox.baseVal; return { a: r.width / r.height, b: vb.width / vb.height, h: r.height }; });
    ok(Math.abs(fit.a / fit.b - 1) < .03 && fit.h > 150, `그래프 상자와 SVG 꼴이 같다(글자가 안 늘어남): ${fit.a.toFixed(2)} · ${fit.b.toFixed(2)} · 높이 ${Math.round(fit.h)}`);
    await p.evaluate(() => SH.adv(1e5)); const g = await p.evaluate(() => ({ ph: SH.G.S.phase, guide: document.querySelector('.lane[data-lane="0"]').classList.contains('guide'), arrow: !!document.querySelector('.lane[data-lane="0"] .arrow').offsetParent, fut: document.querySelector('#gFut').getAttribute('points').length }));
    ok(g.ph === 'wait' && g.guide && g.arrow && g.fut > 20, '연습: 표에서 기다리고 바른 단추에 화살표 · 따라 갈 점선 ' + JSON.stringify(g));
    await tap('.lane[data-lane="2"]'); ok(await p.evaluate(() => document.querySelector('#said p').className === 'bad' && /휴지전위/.test(document.querySelector('#said').textContent) && SH.G.S.tries === 0), '연습에서 틀리면 이유 한 줄 · 시도로 세지 않음');
    await p.keyboard.press('1'); ok((await S(p)).i === 1, '자판 1 = 왼쪽 단추');
    await p.evaluate(() => SH.adv(1e5)); await p.keyboard.press('ArrowUp'); ok((await S(p)).i === 2, '자판 ↑ = 가운데 단추');
    await p.evaluate(() => SH.toNote()); await tap('.lane[data-lane="1"]'); { const s = await S(p), said = await p.evaluate(() => document.querySelector('#said').textContent); ok(s.phase === 'fail' && s.wrong === 1 && /역치에서는 Na/.test(said), '틀린 단추: 왜 틀렸는지 한 문장 · ' + said.slice(0, 40)); }
    ok(await p.evaluate(() => document.querySelector('#scope').classList.contains('fail')), '틀린 꼴은 붉게 그린다');
    await p.evaluate(() => SH.adv(2000)); ok((await S(p)).phase === 'play', '조금 앞으로 되감는다');
    await p.evaluate(() => SH.toNote()); const before = (await S(p)).res; await p.click('.lane[data-lane="0"]'); ok((await S(p)).res === before + 1, '마우스로 한 번 누르면 한 번만 받는다(누르는 순간 받고 click 은 버림)');
    await p.evaluate(() => { SH.toNote(); SH.adv(800); }); ok((await S(p)).phase === 'fail' && /놓쳤/.test(await p.evaluate(() => document.querySelector('#said').textContent)), '놓침');
    await p.evaluate(() => SH.adv(1000)); await p.evaluate(() => SH.toNote()); await tap('.lane[data-lane="1"]'); ok((await S(p)).i === 4, '놓친 뒤 다시 해서 넘어간다');
    await p.keyboard.press('Escape'); ok(await ov() === 'pause', 'Esc = 멈춤'); await tap('[data-act="close"]'); ok(await ov() === '' && (await S(p)).mode === 'play', '이어 하기');
    await tap('[data-act="book"]'); ok(await ov() === 'book' && await p.evaluate(() => document.querySelectorAll('.v-book .card').length === 6 && document.querySelectorAll('.v-book .card.lock').length === 6), '도감: 카드 여섯(아직 잠김)'); await p.keyboard.press('Escape'); ok(await ov() === '', 'Esc 로 닫는다');
    await playOut(t);
    const end = await p.evaluate(() => ({ ov: SH.G.ovId, cards: document.querySelectorAll('.v-end .card').length, cut: (document.querySelector('.v-end .cut') || {}).textContent, rows: document.querySelectorAll('.v-end .card tbody tr').length, pic: !!document.querySelector('.v-end .card svg polyline'), stars: document.querySelectorAll('.v-end .stars span').length, clear: SH.db().clear[1], card: SH.db().cards.c1, help: SH.G.S.stars.help }));
    ok(end.ov === 'end' && end.stars === 3 && end.clear && end.card, '첫 판을 끝까지 · 별 · 기록 ' + JSON.stringify(end).slice(0, 120));
    ok(end.cards === 1 && /Na/.test(end.cut) && end.rows === 4 && end.pic, '핵심직관 카드: 지름길 · 비교표 넷 · 도해');
    ok(!end.help, '판 중에 도감을 펴면 「도움 없음」 별이 빠진다');
    if (await p.evaluate(() => typeof ST !== 'undefined' && ST.GAMES && ST.GAMES.bakja !== undefined)) await records(p, 'bakja', ok, { done: true, right: true, wrong: true, hint: '도감' });
    else console.log('  · 통계 번호가 아직 없어(kit/stats.js 의 GAMES) 플레이 통계 확인은 건너뜀');
    await tap('[data-act="home"]'); ok(await p.evaluate(() => document.querySelectorAll('.stage:not(:disabled)').length === 2 && /[★☆]{3}/.test(document.querySelector('[data-id="1"] .rec').textContent)), '첫 화면: 둘째 판이 열리고 별이 보인다');
    await p.reload(); await p.waitForFunction('window.SH && document.querySelector("#stages li")'); ok(await p.evaluate(() => !!SH.db().clear[1] && document.querySelectorAll('.stage:not(:disabled)').length === 2), '다시 열어도 기록이 남는다(bakja.v1)');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 판마다 끝까지 · 2판에서 귀띔
  for (const id of [2, 3, 4, 5]) { const t = await open(1024, 640, '&all'), { p, tap } = t, spill = []; await p.evaluate(() => { SH.db().how = true; }); await tap(`[data-id="${id}"]`); await tap('[data-act="go"]');
    if (id === 2) { await p.evaluate(() => { SH.toNote(); document.querySelector('.lane[data-lane="1"]').click(); SH.adv(2000); SH.toNote(); document.querySelector('.lane[data-lane="2"]').click(); }); ok(await p.evaluate(() => document.querySelector('.lane[data-lane="0"]').classList.contains('hint') && SH.G.S.hint === 0), '2판: 같은 표에서 두 번 막히면 바른 단추가 빛난다'); await p.evaluate(() => SH.adv(2000)); }
    await playOut(t, spill);
    const r = await p.evaluate(() => ({ ov: SH.G.ovId, cards: document.querySelectorAll('.v-end .card').length, help: SH.G.S.stars.help, n: SH.G.S.res.length }));
    ok(r.ov === 'end' && r.cards === (id === 5 ? 2 : 1), `${id}판: 끝까지 · 카드 ${r.cards}`); if (id === 2) ok(!r.help, '2판: 귀띔을 쓰면 「도움 없음」 별이 빠진다');
    ok(!spill.length, `${id}판: 단추 글이 단추 밖으로 넘친다 ${[...new Set(spill)].slice(0, 3).join(' / ')}`);
    ok(!t.err.length, `${id}판 오류 ` + t.err.slice(0, 2)); await p.close(); }
  { const t = await open(1024, 640, '&all'), { p, tap, ov } = t; await p.evaluate(() => { const db = SH.db(); Object.keys(SH.DATA.CARDS).forEach(k => { db.cards[k] = 1; }); }); await tap('[data-act="bookAll"]'); ok(await ov() === 'book' && await p.evaluate(() => document.querySelectorAll('.v-book .card:not(.lock)').length === 6 && document.querySelectorAll('.v-book .card svg').length >= 5), '도감: 카드 여섯 · 도해'); ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 3) 컨트롤러: 화면과 창마다 방향만으로 모두 닿는가 · 판에서는 Y · X · A(또는 ← ↑ →)가 세 단추
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all'), { p, press, at, ov } = t; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${w}×${h} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${w}×${h} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 11);
    await p.evaluate(() => { SH.db().how = false; PD.key = 'st1'; PD.sync(); }); await press('A'); ok(await ov() === 'intro' && await at() === 'go', 'A 로 판 소개 · 시작에 선다: ' + await at()); await see('판 소개');
    await press('A'); ok(await ov() === 'how', '놀이법'); await see('놀이법'); await press('B'); ok(await ov() === '' && (await S(p)).mode === 'play', 'B 로 놀이법을 닫고 판');
    ok(await at() === 'lane2', '판: A 는 오른쪽 단추에 서 있다 ' + await at()); await see('판', 5);
    await p.evaluate(() => SH.adv(1e5)); await press('Y'); ok((await S(p)).i === 1, 'Y = 왼쪽 단추(Na⁺ 통로)');
    await p.evaluate(() => SH.adv(1e5)); await press('X'); ok((await S(p)).i === 2, 'X = 가운데 단추(K⁺ 통로)');
    await p.evaluate(() => SH.toNote()); await press('left'); ok((await S(p)).i === 3 && await at() === 'lane2', '방향 ← = 왼쪽 단추 · 짚은 자리는 그대로');
    await p.evaluate(() => SH.toNote()); await press('up'); ok((await S(p)).i === 4, '방향 ↑ = 가운데 단추');
    await p.evaluate(() => SH.adv(1e5)); await press('A'); ok((await S(p)).i === 5, 'A = 오른쪽 단추(쉼 · 불응기)');
    await press('B'); ok(await ov() === 'pause', 'B = 멈춤'); await see('멈춤'); await press('B'); ok(await ov() === '' && (await S(p)).mode === 'play', 'B 로 이어 하기');
    await press('minus'); ok(await ov() === 'book', '− = 도감'); await see('도감'); await press('B'); ok(await ov() === '', 'B 로 닫기');
    await press('plus'); ok(await ov() === 'pause', '+ = 멈춤'); await press('B');
    await p.evaluate(() => { for (let i = 0; i < 40 && SH.G.mode === 'play'; i++) { SH.toNote(); const c = SH.CORE.cur(SH.G.S); if (c) SH.lane(c.ok); } }); ok(await ov() === 'end', '끝 창'); await see('끝 창', 3);
    await press('B'); ok((await S(p)).mode === 'title' && await ov() === '', '끝 창에서 B = 판 고르기');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 4) 듀얼센스를 이은 첫 화면: 단추와 글 줄이 서로 덮지 않고 방향만으로 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all', true), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const o = await p.evaluate(() => { const bs = [...document.querySelectorAll('#scrTitle button')].filter(e => e.offsetParent), r = bs.map(e => e.getBoundingClientRect()), out = []; for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const ox = Math.min(r[i].right, r[j].right) - Math.max(r[i].left, r[j].left), oy = Math.min(r[i].bottom, r[j].bottom) - Math.max(r[i].top, r[j].top); if (ox > 3 && oy > 3) out.push(bs[i].dataset.k + '×' + bs[j].dataset.k); } const d = document.querySelector('[data-act="dual"]'), nn = document.getElementById('padNote'); return { out, n: bs.length, dual: !!d && !!d.offsetParent, note: nn.textContent }; });
    ok(o.dual && o.n === 13, `${w}×${h} 듀얼센스: 「듀얼센스」 단추(단추 ${o.n})`); ok(!o.out.length, `${w}×${h} 듀얼센스: 첫 화면 단추가 겹친다 ${o.out}`); ok(o.note.length > 8, `${w}×${h} 듀얼센스: 조작 글`);
    const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss}`); ok(!a.length, `${w}×${h} 듀얼센스 첫 화면: 건너뜀 ${a.slice(0, 6).join(' / ')}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 5) 좁은 화면: 세 단추와 그래프가 창 안에 보인다
  for (const [w, h] of [[390, 844], [844, 390], [760, 475]]) { const t = await open(w, h, '&all'), { p } = t; await p.evaluate(() => { SH.db().how = true; SH.start(4); SH.adv(500); });
    const r = await p.evaluate(() => { const ls = [...document.querySelectorAll('.lane')].map(e => e.getBoundingClientRect()), g = document.querySelector('#scope').getBoundingClientRect(); return { inView: ls.every(b => b.bottom <= innerHeight + 1 && b.top >= 0 && b.right <= innerWidth + 1 && b.left >= -1), g: Math.round(g.height), over: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(r.inView && r.g >= 90 && !r.over, `${w}×${h}: 단추 셋이 창 안 · 그래프 높이 ${r.g}`); ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
