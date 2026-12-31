// 화면 검사: 묶은 페이지를 열어 1판(연습판)을 길잡이대로 시작해 끝까지 하고(가상 손이 화면의 카드 · 단추를 누른다), 이름 부르기 · 틀림 · 장터 · 도감 · 이어 하기를 본다.
// 판마다 끝까지 · 꼴이 있는 족보(연관 · 집단 · 성별) · 창 크기 셋(1280×720 · 1024×640 · 390×844)에서 겹침 · 넘침 · 글자 크기 · 컨트롤러로 모든 단추에 닿기.
//   NODE_OPTIONS="-r /home/user/pwchrome/launch.cjs" node test/ui.cjs        스크린숏은 /tmp/shots_jokbo/
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html', SHOTS = '/tmp/shots_jokbo';
fs.mkdirSync(SHOTS, { recursive: true });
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
// 겹침 · 넘침 · 글자 크기: 보이는 단추가 서로 덮거나 화면(또는 굴리는 칸) 밖으로 나가는지, 단추 글이 넘치는지, 읽는 글이 15px 보다 작은지
const LOOK = `(() => { const W = innerWidth, H = innerHeight, out = [], vis = e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
  const scroller = e => { for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) return p; } return null; };
  const bs = [...PD.cfg.root().querySelectorAll('button')].filter(vis), r = bs.map(e => e.getBoundingClientRect());      // 창이 떠 있으면 창 안의 단추만(뒤에 가려진 것은 안 본다)
  for (let i = 0; i < bs.length; i++) { if (r[i].width < 2) continue; const sc = scroller(bs[i]); if (!sc && (r[i].left < -1 || r[i].top < -1 || r[i].right > W + 1 || r[i].bottom > H + 1)) out.push('화면 밖 ' + (bs[i].dataset.k || bs[i].textContent.trim().slice(0, 10)) + ' ' + Math.round(r[i].right) + ',' + Math.round(r[i].bottom));
    if (!bs[i].classList.contains('hp') && !bs[i].classList.contains('card') && (bs[i].scrollWidth > bs[i].clientWidth + 2 || bs[i].scrollHeight > bs[i].clientHeight + 3)) out.push('글 넘침 ' + (bs[i].dataset.k || '') + ' ' + bs[i].textContent.trim().slice(0, 14));
    for (let j = i + 1; j < bs.length; j++) { const ox = Math.min(r[i].right, r[j].right) - Math.max(r[i].left, r[j].left), oy = Math.min(r[i].bottom, r[j].bottom) - Math.max(r[i].top, r[j].top); if (ox > 3 && oy > 3 && !bs[i].contains(bs[j]) && !bs[j].contains(bs[i])) out.push('겹침 ' + (bs[i].dataset.k || bs[i].className) + '×' + (bs[j].dataset.k || bs[j].className)); } }
  for (const s of ['#hud', '#main', '#shop', '#ovBox', '#scrTitle']) { const e = document.querySelector(s); if (!e || !vis(e)) continue; const q = e.getBoundingClientRect(); if (q.right > W + 1 || q.bottom > H + 1 || q.left < -1) out.push(s + ' 넘침 ' + Math.round(q.right) + '×' + Math.round(q.bottom)); }
  const small = []; for (const s of ['#said p', '#call .q', '.opt', '.pv .name', '.pv .cross', '.cls li', '.calc', '.tr .nm', '.ins td', '.ins .short', '.res .bad', '.ware em', '.steps li', '#ovBody .lead', '.chip', '.meter span', '.ante em', '.pv .fine']) document.querySelectorAll(s).forEach(e => { if (!vis(e) || !e.textContent.trim()) return; const f = parseFloat(getComputedStyle(e).fontSize) / (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1); if (f < 14.9) small.push(s + ' ' + f.toFixed(1)); });
  return { out, small: [...new Set(small)] }; })()`;
// 지금 짚은 곳에서 단추 k 까지 가는 방향의 차례(PD.move 로 넓게 찾는다)
const ROUTE = `(to => { const s0 = PD.key, x0 = PD.cx, prev = { [s0]: null }, q = [[s0, x0]], nm = { 1: 'left', 2: 'right', 3: 'up', 4: 'down' }; while (q.length) { const [k, x] = q.shift(); if (k === to) break; for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !PD.move(g)) continue; if (!(PD.key in prev)) { prev[PD.key] = [k, g]; q.push([PD.key, PD.cx]); } } } PD.key = s0; PD.cx = x0; PD.sync(); const out = []; for (let k = to; prev[k]; k = prev[k][0]) out.unshift(nm[prev[k][1]]); return out; })`;
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, ds) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!ds);
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.JB && document.querySelector("#antes li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    const shot = name => p.screenshot({ path: `${SHOTS}/${name}_${w}x${h}.png` });
    return { p, err, pad, press, tap, shot, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : JB.G.ovId), settle: () => p.waitForFunction('!JB.G.busy && !(JB.G.call && JB.G.call.done && !JB.G.call.wrong)') };
  };
  // 가상 손 한 걸음: 창을 닫고 · 부르기에 답하고 · 장터에서 사고 · 손패에서 가장 큰 족보를 화면에서 눌러 낸다
  const STEP = `(o => { const G = JB.G, r = G.run, C = JB.CORE, q = s => document.querySelector(s), click = s => { const e = q(s); if (e && !e.disabled) { e.click(); return true; } return false; };
    if (!q('#ov').hidden) { const id = G.ovId; if (id === 'end' || id === 'lost') return id; if (id === 'won') { click('[data-act="toShop"]'); return 'won'; } click('[data-act="close"]'); return 'ov:' + id; }
    if (!r) return 'title';
    if (G.call) { if (G.call.wrong) { click('[data-act="callGo"]'); return 'go'; } if (G.call.done) return 'wait'; const k = G.call.opts.findIndex(x => (x === G.call.line.a) !== !!o.wrongOnce); if (o.wrongOnce) window.__wrongDone = 1; q('[data-act="ans"][data-i="' + k + '"]').click(); return o.wrongOnce ? 'wrong' : 'right'; }
    if (G.busy) return 'busy';
    if (G.mode === 'shop') { const w = [...document.querySelectorAll('.ware.t-help:not(.sold):not(.poor)')][0] || [...document.querySelectorAll('.ware.t-study:not(.sold):not(.poor)')][0]; if (w && r.helpers.length < 4 && !w.textContent.includes('자리 없음')) { w.click(); return 'buy'; } click('[data-act="leave"]'); return 'leave'; }
    if (G.mode !== 'play') return 'mode ' + G.mode;
    const B = r.B, best = C.best(r), need = (B.goal - B.score) / B.hands;
    if (G.sel.length) { G.sel.slice().forEach(u => q('.card[data-u="' + u + '"]').click()); }
    if (B.discards && B.draw.length && (best.id === 'none' || best.total < need * .6)) { const keep = new Set(best.id === 'none' ? [] : best.cards.map(c => c.u)), out = B.hand.filter(c => !keep.has(c.u)).sort((a, b) => a.n - b.n).slice(0, 5); out.forEach(c => q('.card[data-u="' + c.u + '"]').click()); click('[data-act="discard"]'); return 'discard'; }
    best.cards.forEach(c => q('.card[data-u="' + c.u + '"]').click()); click('[data-act="play"]'); return 'play ' + best.id; })`;
  const drive = async (t, o, max) => { const seen = {}; for (let i = 0; i < (max || 600); i++) { const s = await t.p.evaluate(STEP + '(' + JSON.stringify(o || {}) + ')'); seen[s.split(' ')[0]] = (seen[s.split(' ')[0]] || 0) + 1; if (s === 'end' || s === 'lost') return { end: s, seen }; if (o && o.wrongOnce && s === 'wrong') o = Object.assign({}, o, { wrongOnce: false }); await t.p.waitForTimeout(2); try { await t.settle(); } catch (e) { } } return { end: 'timeout', seen }; };

  // 1) 1판(연습판): 길잡이를 따라 첫 내기 · 이름 부르기 · 틀림 · 장터 · 끝까지
  { const t = await open(1024, 640), { p, tap, ov } = t;
    ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden && document.querySelectorAll('.ante').length === 5 && document.querySelectorAll('.ante:not(:disabled)').length === 1), '첫 화면: 판 다섯 · 1판만 열림'); await t.shot('01_title');
    await tap('[data-id="1"]'); ok(await ov() === 'intro', '판 소개'); await t.shot('02_intro'); await tap('[data-act="go"]'); ok(await ov() === 'how', '처음에는 놀이법'); await t.shot('03_how'); await tap('[data-act="close"]');
    ok(await p.evaluate(() => JB.G.mode === 'play' && document.querySelectorAll('#hand .card').length === 8 && JB.G.run.B.hands === 4 && JB.G.run.B.discards === 3), '심사: 손패 8 · 내기 4 · 버리기 3');
    const g1 = await p.evaluate(() => ({ coach: [...document.querySelectorAll('#hand .card.coach b.num')].map(e => +e.textContent).sort(), said: document.querySelector('#said').textContent }));
    ok(g1.coach.join(',') === '1,3' && /3/.test(g1.said) && /1/.test(g1.said), '길잡이 ①: 눈금 3 과 1 카드에 화살표 ' + JSON.stringify(g1));
    ok(await p.evaluate(() => document.querySelectorAll('#table .tr').length === 4 && [...document.querySelectorAll('#table .nm')].every(e => e.textContent !== '?')), '연습판 족보표: 비 넷과 이름이 늘 보인다');
    await p.evaluate(() => [...document.querySelectorAll('#hand .card.coach')].map(e => e.dataset.u).forEach(u => document.querySelector(`.card[data-u="${u}"]`).click()));      // 누를 때마다 손패를 다시 그리므로 매번 찾는다
    const g2 = await p.evaluate(() => ({ coach: !!document.querySelector('[data-act="play"].coach'), ratio: document.querySelector('.pv .ratio').textContent, name: document.querySelector('.pv .name').textContent, dia: document.querySelectorAll('.pvR .dia rect').length }));
    ok(g2.coach && /3 : 1/.test(g2.ratio) && /완전 우성/.test(g2.name) && /처음 보는/.test(g2.name) && g2.dia === 4, '길잡이 ②: 미리 보기 「3 : 1 · 완전 우성 · 처음 보는 족보」 + 4칸 도해 ' + JSON.stringify(g2)); await t.shot('04_guide2');
    await tap('[data-act="play"]'); await t.settle();
    const g3 = await p.evaluate(() => ({ score: JB.G.run.B.score, hands: JB.G.run.B.hands, coach: !!document.querySelector('[data-act="discard"].coach'), seen: JB.db().mem['dom#0'] && JB.db().mem['dom#0'].seen }));
    ok(g3.score === (15 + 4) * 2 * 2 && g3.hands === 3 && g3.coach && g3.seen, '첫 내기: (15 + 4) × 2 × 덤 2 = 76 · 길잡이 ③은 버리기 ' + JSON.stringify(g3));
    // 같은 족보를 다시 내면 이름을 부른다 — 일부러 한 번 틀린다
    await p.evaluate(() => { const B = JB.G.run.B; B.hand.splice(0, 2, { u: 801, n: 12 }, { u: 802, n: 4 }); JB.test.render(); JB.toggle(801); JB.toggle(802); });
    const m = await p.evaluate(() => ({ name: document.querySelector('.pv .name').textContent }));
    ok(/완전 우성/.test(m.name), '연습판은 미리 보기에 이름이 그대로 ' + m.name);
    p.evaluate(() => document.querySelector('[data-act="play"]').click()).catch(() => {}); await p.waitForFunction('JB.G.call');
    const c = await p.evaluate(() => ({ opts: [...document.querySelectorAll('#call .opt')].map(e => e.textContent), q: document.querySelector('#call .q').textContent, right: JB.G.call.line.a }));
    ok(c.opts.length === 3 && c.opts.some(x => x.includes(c.right)) && /3 : 1/.test(c.q), '이름 부르기: 보기 셋 ' + JSON.stringify(c).slice(0, 160)); await t.shot('05_call');
    await p.evaluate(() => { const k = JB.G.call.opts.findIndex(x => x !== JB.G.call.line.a); document.querySelector(`[data-act="ans"][data-i="${k}"]`).click(); });
    const w = await p.evaluate(() => ({ txt: document.querySelector('#call').textContent, rows: document.querySelectorAll('#call table tr').length, go: !!document.querySelector('[data-act="callGo"]'), mem: JB.db().mem['dom#0'] }));
    ok(/지름길/.test(w.txt) && w.rows >= 2 && w.go && w.mem.miss === 1 && w.mem.box === 0, '틀림: 답 · 지름길 · 비교표 · 계속 ' + JSON.stringify(w).slice(0, 200)); await t.shot('06_wrong');
    const before = await p.evaluate(() => JB.G.run.B.score); await tap('[data-act="callGo"]'); await t.settle();
    const after = await p.evaluate(() => ({ s: JB.G.run.B ? JB.G.run.B.score : -1, wrong: JB.G.run.tally.wrong, hot: !!document.querySelector('.tr.hot'), again: !!JB.G.run.B && JB.CORE.best(JB.G.run).id }));
    ok(after.s - before === (15 + 16) * 2 && after.wrong === 1 && after.hot, `틀리면 덤 없이 ${(15 + 16) * 2} · 족보표에 붉은 표 ` + JSON.stringify(after));
    // 버리기
    const d = await p.evaluate(() => { const B = JB.G.run.B, u = B.hand.slice(0, 2).map(c => c.u); u.forEach(x => JB.toggle(x)); document.querySelector('[data-act="discard"]').click(); return { left: B.discards, gone: u.every(x => !B.hand.some(c => c.u === x)), n: B.hand.length, coach: !!document.querySelector('.coach'), guided: JB.db().guided }; });
    ok(d.left === 2 && d.gone && d.n === 8 && !d.coach && d.guided, '버리기: 두 장이 나가고 새 카드 · 길잡이 끝 ' + JSON.stringify(d));
    // 도감 · 덱 · 놀이법
    await tap('[data-act="dex"]'); ok(await ov() === 'dex', '도감'); await t.shot('07_dex'); await p.keyboard.press('Escape'); ok(await ov() === '', 'Esc 로 닫는다');
    await tap('[data-act="deck"]'); ok(await ov() === 'deck' && await p.evaluate(() => document.querySelectorAll('.v-deck .card').length === JB.G.run.deck.length), '덱 보기'); await tap('[data-act="close"]');
    // 끝까지(가상 손)
    const res = await drive(t, {}, 800);
    const end = await p.evaluate(() => ({ h: document.querySelector('#ovBody h2').textContent, ins: document.querySelectorAll('.v-end .ins').length, clear: JB.db().clear[1], dex: Object.keys(JB.db().dex).length, save: JB.db().save }));
    ok(res.end === 'end' && /깼습니다/.test(end.h) && end.clear && end.clear.stars >= 1, '1판을 끝까지: ' + end.h + ' ' + JSON.stringify(res.seen)); ok(end.ins === 4 && end.dex >= 4, `판을 깨면 핵심직관 카드 넷 (${end.ins}) · 도감 ${end.dex}`); ok(res.seen.leave >= 2 && (res.seen.buy || 0) >= 1, '장터를 두 번 지났고 하나 이상 샀다 ' + JSON.stringify(res.seen)); ok(!end.save, '끝난 판은 저장하지 않는다');
    await t.shot('08_end');
    ok(await p.evaluate(() => typeof ST === 'object' && ST.GAMES && ST.GAMES.jokbo === undefined), '통계: 게임 번호가 아직 없어 저장하지 않는다(나중에 붙임) · ST 부르기는 오류 없음');
    await tap('[data-act="home"]'); ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden && document.querySelectorAll('.ante:not(:disabled)').length === 2 && /★/.test(document.querySelector('.ante.done').textContent)), '첫 화면: 2판이 열리고 별이 보인다');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 판마다 끝까지(가상 손) · 장터부터 여는 판 · 으뜸 심사
  for (const a of [2, 3, 4, 5]) { const t = await open(1024, 640, '&all'), { p, tap } = t; await p.evaluate(() => { JB.db().how = true; JB.db().guided = true; }); await tap(`[data-id="${a}"]`); await tap('[data-act="go"]');
    ok(await p.evaluate(() => JB.G.mode === 'shop' && JB.G.run.money === 5 && document.querySelectorAll('.ware').length === 5), `${a}판: 장터부터 · 돈 5 · 물건 다섯`);
    const res = await drive(t, {}, 900), h = await p.evaluate(() => document.querySelector('#ovBody h2').textContent);
    ok(['end', 'lost'].includes(res.end), `${a}판: 끝까지 간다 (${h.trim()}) ${JSON.stringify(res.seen)}`); ok(!t.err.length, `${a}판 오류 ` + t.err.slice(0, 2)); await p.close(); }

  // 3) 꼴이 있는 족보: 연관 · 집단 · 성별 · 가림 심사관 · 이름 보기
  { const t = await open(1024, 640, '&all'), { p } = t; await p.evaluate(() => { JB.db().how = true; JB.db().guided = true; JB.start(4); document.querySelector('[data-act="leave"]').click(); JB.G.run.B.goal = 1e9; });
    const set = specs => p.evaluate(specs => { const B = JB.G.run.B; B.hand = specs.map((s, i) => JB.CORE.make(s, 900 + i)); JB.G.sel = []; JB.test.render(); B.hand.slice(0, specs.filter(s => s[2]).length).forEach(c => JB.toggle(c.u)); }, specs);
    await set([[4, 'AB', 1], [4, 'ab', 1], [1, 'Ab', 1], [1, 'aB', 1], [9, 'AA'], [6, 'Aa'], [1, 'aa'], [4, 'aB']]);
    let v = await p.evaluate(() => ({ ratio: document.querySelector('.pv .ratio').textContent, cross: document.querySelector('.pv').textContent, tags: [...document.querySelectorAll('#hand .tag')].map(e => e.textContent).join('|'), dia: document.querySelectorAll('.pvR .dia rect').length }));
    ok(/4 : 4 : 1 : 1/.test(v.ratio) && /20 cM/.test(v.cross) && /연관 · 상인/.test(v.cross) && /✕ AB/.test(v.tags) && v.dia === 4, '연관: AB · ab 많음 → 상인 · 20 cM · 막대 넷 ' + JSON.stringify(v).slice(0, 220)); await t.shot('10_cis');
    await set([[9, 'AA', 1], [6, 'Aa', 1], [1, 'aa', 1], [4, 'AB'], [4, 'ab'], [1, 'Ab'], [1, 'aB'], [3]]);
    v = await p.evaluate(() => ({ t: document.querySelector('.pv').textContent }));
    ok(/하디-바인베르크/.test(v.t) && /p = \(2 × AA \+ Aa\) ÷ 2N = 0\.75/.test(v.t), '집단 9 · 6 · 1 → 하디-바인베르크 p = 0.75 ' + v.t.slice(0, 120)); await t.shot('11_hw');
    await set([[4, 'AB', 1], [4, 'AB', 1], [9, 'AA'], [6, 'Aa'], [1, 'aa'], [4, 'ab'], [1, 'Ab'], [1, 'aB']]);
    ok(await p.evaluate(() => /족보 없음/.test(document.querySelector('.pv').textContent)), '같은 꼴 두 장은 족보가 안 된다');
    await p.evaluate(() => { JB.db().mem = {}; JB.start(5); document.querySelector('[data-act="leave"]').click(); JB.G.run.B.goal = 1e9; });
    await set([[2, '♀1', 1], [1, '♂1', 1], [1, '♂0', 1], [3, '♀0'], [3], [9], [1, '♂0'], [1, '♀1']]);
    v = await p.evaluate(() => ({ t: document.querySelector('.pv').textContent, cells: document.querySelectorAll('.pvR .dia rect').length, tags: document.querySelectorAll('#hand .tag.s').length }));
    ok(/X 연관 · 수컷만/.test(v.t) && v.cells === 4 && v.tags === 6, 'X 연관 수컷만: ♀ 2 · ♂ 1 · ♂ 1 + 4칸 도해 ' + JSON.stringify(v).slice(0, 160)); await t.shot('12_morgan');
    // 처음 본 다음에는 이름이 가려지고, 이름 보기를 누르면 보인다(도움으로 센다)
    await p.evaluate(() => { JB.CORE.seeFirst(JB.db().mem, 'morgan'); JB.test.render(); });
    ok(await p.evaluate(() => document.querySelector('.pv .name').textContent.includes('?') && !document.querySelector('.pvR .dia')), '본 적 있고 아직 못 익힌 족보: 이름 「?」 · 도해는 부른 뒤에');
    await p.evaluate(() => document.querySelector('[data-act="peek"]').click());
    ok(await p.evaluate(() => /X 연관 · 수컷만/.test(document.querySelector('.pv .name').textContent) && JB.G.run.tally.peek === 1 && ![...document.querySelectorAll('#table .nm')].some(e => e.textContent === '?')), '이름 보기: 미리 보기 · 족보표에 이름 · 도움 1');
    await p.evaluate(() => document.querySelector('[data-act="peek"]').click());
    // 가림 심사관: 익힌 족보도 이름을 가린다
    await p.evaluate(() => { const m = JB.db().mem; JB.CORE.seeFirst(m, 'rec'); JB.CORE.answer(m, 'rec', 0, true); JB.CORE.answer(m, 'rec', 0, true); JB.start(3); document.querySelector('[data-act="leave"]').click(); JB.G.run.blind = 2; JB.CORE.startBlind(JB.G.run); JB.G.run.B.goal = 1e9; JB.test.render(); });
    await set([[9, null, 1], [3, null, 1], [4, null, 1], [1], [1], [7], [13], [6]]);
    ok(await p.evaluate(() => JB.G.run.B.boss === 'mask' && document.querySelector('.pv .name').textContent.includes('?') && document.querySelector('[data-act="peek"]').hidden), '가림 심사관: 익힌 9 : 3 : 4 도 이름 「?」 · 이름 보기 없음');
    p.evaluate(() => JB.play()).catch(() => {}); await p.waitForFunction('JB.G.call'); ok(await p.evaluate(() => JB.G.call.id === 'rec' && JB.G.call.i === 0), '가림 심사관: 익힌 족보도 이름을 부른다');
    await p.evaluate(() => { const k = JB.G.call.opts.indexOf(JB.G.call.line.a); document.querySelector(`[data-act="ans"][data-i="${k}"]`).click(); }); await t.settle();
    ok(await p.evaluate(() => !!document.querySelector('.pvR .dia') && /열성 상위/.test(document.querySelector('.pv .name').textContent)), '맞히면 이름과 16칸 도해가 열린다'); await t.shot('13_reveal');
    // 이어 하기: 그만두고 첫 화면 → 하던 판 → 이어 하기
    await p.evaluate(() => { JB.db().save = null; JB.start(2); document.querySelector('[data-act="leave"]').click(); }); const hs = await p.evaluate(() => JB.G.run.B.hand.map(c => c.u).join());
    await p.evaluate(() => { document.querySelector('[data-act="quit"]').click(); }); if (await t.ov() === 'quit') await t.tap('[data-act="quitOk"]');
    ok(await p.evaluate(() => /하던 판/.test(document.querySelector('[data-id="2"]').textContent)), '그만두면 첫 화면에 「하던 판 있음」'); await t.tap('[data-id="2"]'); await t.tap('[data-act="resume"]');
    ok(await p.evaluate(h => JB.G.mode === 'play' && JB.G.run.B.hand.map(c => c.u).join() === h, hs), '이어 하기: 같은 손패로 돌아온다');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 4) 창 크기 셋: 겹침 · 넘침 · 글자 크기 · 스크린숏
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844]]) { const t = await open(w, h, '&all'), { p, tap } = t, tag = `${w}×${h}`;
    const look = async name => { const r = await p.evaluate(LOOK); ok(!r.out.length, `${tag} ${name}: ${r.out.slice(0, 5).join(' / ')}`); ok(!r.small.length, `${tag} ${name}: 15px 보다 작은 글 ${r.small.slice(0, 5).join(' / ')}`); await t.shot('L_' + name); };
    await look('title');
    await p.evaluate(() => { JB.db().how = true; JB.db().guided = true; JB.db().mem = {}; JB.start(3); }); await look('shop');
    await p.evaluate(() => { document.querySelector('[data-act="leave"]').click(); const r = JB.G.run; r.helpers = ['epi', 'big', 'call', 'fresh']; const B = r.B; B.goal = 1e9; B.hand = [9, 3, 4, 12, 1, 13, 6, 7].map((n, i) => ({ u: 950 + i, n })); JB.test.render(); [950, 951, 952].forEach(u => JB.toggle(u)); }); await look('play');
    p.evaluate(() => JB.play()).catch(() => {}); await t.settle(); await look('played');
    await p.evaluate(() => { JB.CORE.seeFirst(JB.db().mem, 'domep'); const B = JB.G.run.B; B.hand = [12, 3, 1, 9, 4, 13, 6, 7].map((n, i) => ({ u: 960 + i, n })); JB.G.sel = []; JB.test.render(); [960, 961, 962].forEach(u => JB.toggle(u)); });
    await look('masked');
    p.evaluate(() => JB.play()).catch(() => {}); await p.waitForFunction('JB.G.call'); await look('call');
    await p.evaluate(() => { const k = JB.G.call.opts.findIndex(x => x !== JB.G.call.line.a); document.querySelector(`[data-act="ans"][data-i="${k}"]`).click(); }); await look('wrong');
    await tap('[data-act="callGo"]'); await t.settle();
    await p.evaluate(() => JB.test.dex()); await look('dex'); await p.keyboard.press('Escape');
    await p.evaluate(() => { const r = JB.G.run; r.over = 'clear'; r.blind = 2; r.tally = { hands: 8, wrong: 0, right: 5, peek: 0 }; JB.test.clear({ total: 5, lines: [] }); }); await look('end');
    ok(!t.err.length, tag + ' 오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 5) 컨트롤러: 방향 · A · B 만으로 화면마다 모든 단추에 닿는다
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844]]) { const t = await open(w, h, '&all'), { p, press, at, ov } = t, tag = `${w}×${h}`; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${tag} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${tag} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 10);
    await p.evaluate(() => { JB.db().how = false; JB.db().guided = false; JB.db().mem = {}; PD.key = 'an1'; PD.sync(); }); await press('A'); ok(await ov() === 'intro' && await at() === 'go', `${tag} A 로 판 소개 · 시작에 선다: ` + await at()); await see('판 소개');
    await press('A'); ok(await ov() === 'how', '놀이법'); await see('놀이법'); await press('B'); ok(await ov() === '' && await p.evaluate(() => JB.G.mode === 'play'), 'B 로 놀이법을 닫고 심사');
    ok((await at() || '').startsWith('c'), `${tag} 카드에 선다: ` + await at()); let r = await see('심사', 10); ok(r.far <= 14, `${tag} 심사: 가장 먼 곳 ${r.far}번`);
    // 길잡이 카드로 가서 A 두 번 → X 로 낸다
    const want = await p.evaluate(() => [...document.querySelectorAll('#hand .card.coach')].map(e => e.dataset.k));
    for (const k of want) { for (const d of await p.evaluate(`${ROUTE}(${JSON.stringify(k)})`)) await press(d); ok(await at() === k, `${tag} 방향으로 ${k} 에 간다: ` + await at()); await press('A'); }
    ok(await p.evaluate(() => JB.G.sel.length === 2), `${tag} A 로 두 장을 고른다`); await press('B'); ok(await p.evaluate(() => JB.G.sel.length === 0), `${tag} B 로 고른 것을 거둔다`);
    await p.evaluate(() => [...document.querySelectorAll('#hand .card.coach')].forEach(e => JB.toggle(+e.dataset.u))); await press('X'); await t.settle(); ok(await p.evaluate(() => JB.G.run.B.hands === 3), `${tag} X 로 낸다`);
    await p.evaluate(() => { const B = JB.G.run.B; JB.toggle(B.hand[0].u); }); await press('Y'); ok(await p.evaluate(() => JB.G.run.B.discards === 2), `${tag} Y 로 버린다`);
    await press('minus'); ok(await ov() === 'how', '− 로 놀이법'); await press('B'); await press('plus'); ok(await ov() === 'dex', '+ 로 도감'); await see('도감'); await press('B'); ok(await ov() === '', 'B 로 닫는다');
    // 이름 부르기 · 틀림
    await p.evaluate(() => { const B = JB.G.run.B; B.goal = 1e9; B.hand.splice(0, 2, { u: 811, n: 9 }, { u: 812, n: 3 }); JB.test.render(); JB.toggle(811); JB.toggle(812); }); await press('X'); await p.waitForFunction('JB.G.call');
    ok((await at() || '').startsWith('ans'), `${tag} 부르기: 보기에 선다 ` + await at()); r = await see('이름 부르기', 3); ok(r.n === 3, '보기 셋만'); await press('B'); ok(await p.evaluate(() => !!JB.G.call && !JB.G.call.done), 'B 로는 부르기를 건너뛰지 않는다');
    await p.evaluate(() => { const k = JB.G.call.opts.findIndex(x => x !== JB.G.call.line.a); PD.key = 'ans' + k; PD.sync(); }); await press('A'); ok(await p.evaluate(() => JB.G.call && JB.G.call.wrong), `${tag} A 로 (틀린) 답`); await see('틀림'); await press('A'); await t.settle(); ok(await p.evaluate(() => !JB.G.call), `${tag} A 로 계속`);
    // 장터 · 다듬기 · 내보내기
    await p.evaluate(() => { const r = JB.G.run; r.B.score = r.B.goal = 10; r.B.state = 'won'; r.phase = 'won'; JB.test.won(); }); ok(await ov() === 'won', '심사 통과 창'); await see('심사 통과'); await press('B'); ok(await ov() === 'won', '통과 창은 B 로 안 닫힌다'); await press('A');
    ok(await p.evaluate(() => JB.G.mode === 'shop'), `${tag} A 로 장터`); await p.evaluate(() => { JB.G.run.money = 30; JB.G.run.helpers = ['big']; JB.shop(); }); r = await see('장터', 6);
    await p.evaluate(() => { PD.key = 'trim'; PD.sync(); }); await press('A'); ok(await ov() === 'trim', '다듬기 창'); await see('다듬기'); await press('B');
    await p.evaluate(() => { PD.key = 'drbig'; PD.sync(); }); await press('A'); ok(await ov() === 'drop', '내보내기 창'); await see('내보내기'); await press('B'); ok(await ov() === '', 'B 로 닫는다');
    await p.evaluate(() => { PD.key = 'leave'; PD.sync(); }); await press('A'); ok(await p.evaluate(() => JB.G.mode === 'play'), `${tag} 장터를 나간다`);
    for (const [name, js] of [['quit', 'document.querySelector(\'[data-act="quit"]\').click()'], ['deck', 'JB.test.deckView(false)']]) { await p.evaluate(js); ok(await ov() === name, name + ' 창'); await see(name + ' 창'); await press('B'); ok(await ov() === '' && await p.evaluate(() => JB.G.mode === 'play'), name + ' 창은 B 로 닫히고 심사는 그대로'); }
    await p.evaluate(() => { const r = JB.G.run; r.over = 'clear'; r.blind = 2; JB.test.clear({ total: 5, lines: [] }); }); ok(await ov() === 'end', '판 끝 창'); await see('판 끝');
    await p.evaluate(() => { JB.test.lost(); }); ok(await ov() === 'lost', '떨어짐 창'); await see('떨어짐');
    ok(!t.err.length, tag + ' 오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 6) 듀얼센스를 이은 첫 화면: 단추가 하나 더 붙어도 겹치지 않고 방향만으로 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 640]]) { const t = await open(w, h, '&all', true), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const o = await p.evaluate(() => { const d = document.querySelector('[data-act="dual"]'); return { dual: !!d && !!d.offsetParent, n: [...document.querySelectorAll('#scrTitle button')].filter(e => e.offsetParent).length, note: document.getElementById('padNote').textContent }; });
    const L = await p.evaluate(LOOK); ok(o.dual && !L.out.length && o.note.length > 8, `${w}×${h} 듀얼센스: 단추 ${o.n} · ${L.out.slice(0, 3)}`);
    const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && !a.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss} · ${a.slice(0, 4)}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
