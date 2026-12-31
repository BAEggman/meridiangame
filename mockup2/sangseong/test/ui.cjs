// 화면 검사: 묶은 페이지를 ?fast=1 로 열어 첫 도장을 끝까지 하고(연습판 따라 하기 · 틀림 카드 · 결 바꾸기 · 고르기 · 끝 카드 · 저장),
// 나머지 도장도 끝까지(기술 단추 글이 넘치지 않는가), 가짜 컨트롤러로 화면마다 방향만으로 모든 단추에 닿는지(WALK · AIM),
// 창 1280×720 · 1024×640 · 390×844 · 844×390 에서 겹침 · 넘침 · 화면 밖 단추 · 글자 크기(15px 이상)를 본다. 스크린숏은 /tmp/shots_sangseong/.
//   NODE_OPTIONS="-r /home/user/pwchrome/launch.cjs" node test/ui.cjs
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), records = require('../../../games/kit/test/rec.cjs');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html', SHOTS = '/tmp/shots_sangseong/';
fs.mkdirSync(SHOTS, { recursive: true });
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
// 겹침 · 넘침 · 화면 밖 · 작은 글자. sel 의 단추들끼리, 그리고 단추와 글 상자(#obsBox · #said …)가 겹치지 않는가
const LAYOUT = `(sel => { const vis = e => e.offsetParent && e.getClientRects().length, R = e => e.getBoundingClientRect(), lap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
  const scope = !document.querySelector('#ov').hidden ? document.querySelector('#ovBody') : document.querySelector(SH.G.mode === 'title' ? '#scrTitle' : '#scrGame');
  const bs = [...scope.querySelectorAll('button')].filter(vis), r = bs.map(R), out = [], off = [], spill = [], small = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (lap(r[i], r[j]) && !bs[i].contains(bs[j]) && !bs[j].contains(bs[i])) out.push((bs[i].dataset.k || bs[i].textContent.slice(0, 8)) + '×' + (bs[j].dataset.k || bs[j].textContent.slice(0, 8)));
  const boxes = [...scope.querySelectorAll(sel || '#obsBox, #said, #meBox .info, #foeBox .info, .intent')].filter(vis);
  for (const b of boxes) for (let i = 0; i < bs.length; i++) if (lap(R(b), r[i]) && !b.contains(bs[i])) out.push((b.id || b.className) + '×' + (bs[i].dataset.k || ''));
  const inOv = !document.querySelector('#ov').hidden;
  if (!inOv) bs.forEach((b, i) => { if (!b.disabled && (r[i].top < -1 || r[i].bottom > innerHeight + 1 || r[i].left < -1 || r[i].right > innerWidth + 1)) off.push(b.dataset.k || b.textContent.slice(0, 8)); });
  bs.forEach(b => { b.querySelectorAll('.mn, b, em').forEach(t => { if (t.scrollWidth > t.clientWidth + 2 && getComputedStyle(t).overflow !== 'hidden') spill.push(t.textContent.slice(0, 14)); }); });
  const texts = [...scope.querySelectorAll('#obsBox .obs, #obsBox .tag, #said p, .mv .mn, .mv .pp, .steps li, .kc td, .kc .cut, .why, .fork em, .lead, .fine')].filter(vis);
  texts.forEach(t => { const f = parseFloat(getComputedStyle(t).fontSize); if (f < 14.9) small.push(t.className + ' ' + f.toFixed(1) + 'px ' + t.textContent.slice(0, 10)); });
  return { out, off, spill, small, wide: document.documentElement.scrollWidth > innerWidth + 1, n: bs.length }; })`;
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
// 가상 손: 지금 관찰의 결이 맞는 정령을 내고 맞는 기술을 화면에서 누른다(모르는 척하지 않는다)
const HAND = `(() => { const B = SH.G.B; if (!B || SH.G.busy) return 'wait'; if (!document.querySelector('#ov').hidden) return 'ov'; if (B.state !== 'play') return B.state; const l = B.obs(), run = SH.G.run, i = run.team.findIndex(m => m.b === l.b && m.hp > 0), click = s => { const e = document.querySelector(s); if (!e || e.disabled) throw new Error('못 누름 ' + s); e.click(); };
  if (B.need === 'swap') { const j = i >= 0 && i !== run.active ? i : run.team.findIndex((m, k) => k !== run.active && m.hp > 0); click('.bn[data-i="' + j + '"]'); return 'swap'; }
  const me = B.me(); if (me.hp <= B.intent().n && run.pots > 0 && me.hp < me.max) { click('[data-act="pot"]'); return 'pot'; }
  if (i >= 0 && run.active !== i) { click('.bn[data-i="' + i + '"]'); return 'swap'; }
  if (i < 0 || !(B.pp(l.a) > 0)) { click('[data-act="basic"]'); return 'basic'; }
  click('.mv[data-m="' + l.a + '"]'); return l.a; })()`;
(async () => {
  let b;
  try { b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); } catch (e) { console.log('✗ 브라우저를 열 수 없어 화면 검사를 하지 못했습니다: ' + String(e.message).split('\n')[0]); process.exit(2); }
  const open = async (w, h, q, ds) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(ds => { window.__pads = ds ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', vibrationActuator: { playEffect: () => Promise.resolve() }, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!ds);
    await p.goto('file://' + file + (q === 'slow' ? '?' : '?fast=1' + (q || ''))); await p.waitForFunction('window.SH && document.querySelector("#gyms li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = async (...ks) => { await p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k])); await p.waitForFunction('!SH.G.busy'); };
    const tap = async s => { await p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s); await p.waitForFunction('!SH.G.busy'); };
    return { p, err, pad, press, tap, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : SH.G.ovId), settle: () => p.waitForFunction('!SH.G.busy') };
  };
  const shot = (p, name) => p.screenshot({ path: SHOTS + name + '.png' });
  // 도장 하나를 끝까지: 창이 뜨면 답하고(고르기는 체력이 낮으면 쉼터, PP 가 모자라면 샘, 아니면 상자) 아니면 가상 손
  const playOut = async (t, spill, seen) => { for (let i = 0; i < 600; i++) { const o = await t.ov(); if (seen && o) seen[o] = 1; if (o === 'end') return 'end'; if (o === 'fork') { const k = await t.p.evaluate(() => { const r = SH.G.run, hp = r.team.reduce((s, m) => s + m.hp, 0) / r.team.reduce((s, m) => s + m.max, 0); return hp < .7 || r.team.some(m => m.hp <= 0) ? 'rest' : Object.values(r.pp).filter(v => v <= 1).length >= 3 ? 'well' : 'box'; }); await t.tap(`[data-c="${k}"]`); continue; } if (o) { await t.tap('#ovBody [data-act="close"]'); continue; }
    if (spill) { const s = await t.p.evaluate(() => [...document.querySelectorAll('.mv .mn, #obsBox .obs')].filter(e => e.offsetParent && (e.scrollWidth > e.clientWidth + 2 || e.getBoundingClientRect().right > e.closest('button, #obsBox').getBoundingClientRect().right + 2)).map(e => e.textContent)); spill.push(...s); }
    const r = await t.p.evaluate(HAND); if (r === 'win' || r === 'lose') await t.p.waitForTimeout(5); await t.settle(); } return 'stuck'; };

  // 1) 첫 도장을 끝까지(1024×640)
  { const t = await open(1024, 640), { p, tap, ov } = t;
    ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden && document.querySelectorAll('.gym').length === 8 && document.querySelectorAll('.gym:not(:disabled)').length === 1), '첫 화면: 도장 여덟 · 첫 곳만 열림');
    await shot(p, '1024x640_title');
    await tap('[data-id="1"]'); ok(await ov() === 'intro' && await p.evaluate(() => document.querySelectorAll('.v-intro .team li').length === 3), '도장 소개: 내 편 셋'); await tap('[data-act="go"]'); ok(await ov() === 'how', '처음에는 놀이법'); await tap('[data-act="close"]');
    const s0 = await p.evaluate(() => ({ mode: SH.G.mode, obs: document.querySelector('#obsBox .obs').textContent, gl: (document.querySelector('#obsBox .gl') || {}).textContent || '', moves: document.querySelectorAll('.mv:not(:disabled)').length, glow: (document.querySelector('.mv.glow.point') || {}).dataset, guide: (document.querySelector('#said .guide') || {}).textContent || '', intent: document.querySelector('.intent b').textContent, bench: document.querySelectorAll('.bn').length }));
    ok(s0.mode === 'fight' && /Km↑/.test(s0.obs) && /Vmax/.test(s0.gl) && s0.moves === 4 && s0.glow && s0.glow.m === 'comp' && /①/.test(s0.guide) && /치기 2/.test(s0.intent) && s0.bench === 2, '연습판: 관찰 · 약어 풀이 · 기술 넷 · 맞는 기술에 화살표 · 따라 할 말 · 상대의 다음 할 일 · 바꿔 낼 둘 ' + JSON.stringify(s0).slice(0, 160));
    await shot(p, '1024x640_practice');
    // 틀린 기술: 헛짚음 · 왜 한 문장 · 지름길 · 비교표(그 줄이 붉다) · 닫으면 맞는 기술이 빛난다
    await tap('.mv[data-m="non"]');
    const w = await p.evaluate(() => ({ ov: SH.G.ovId, h: document.querySelector('#ovBody h2').textContent, why: document.querySelector('.v-wrong .why').textContent, cut: document.querySelector('.v-wrong .kc .cut').textContent, hot: (document.querySelector('.v-wrong tr.hot td') || {}).textContent, rows: document.querySelectorAll('.v-wrong tbody tr').length, said: document.querySelector('#said').textContent, hp: SH.G.B.foe.hp, wrong: SH.G.run.wrong }));
    ok(w.ov === 'wrong' && /비경쟁 저해 말고 경쟁 저해/.test(w.h) && /같은 자리/.test(w.why) && /Km/.test(w.cut) && /경쟁 vs 비경쟁/.test(w.hot) && w.rows === 3 && /헛짚/.test(w.said) && w.hp === 35 && w.wrong === 1, '틀림 카드: 무엇 말고 무엇 · 왜 · 지름길 · 비교표의 그 줄 ' + JSON.stringify(w).slice(0, 200));
    await shot(p, '1024x640_wrong');
    await p.keyboard.press('Escape'); ok(await ov() === '' && await p.evaluate(() => !!document.querySelector('.mv.glow[data-m="comp"]')), 'Esc 로 닫으면 맞는 기술이 빛난다');
    await tap('.mv[data-m="comp"]'); const s1 = await p.evaluate(() => ({ obs: SH.G.B.obs().id, said: document.querySelector('#said').textContent, note: (document.querySelector('#moves .note') || {}).textContent || '', dis: document.querySelectorAll('.mv').length, point: (document.querySelector('.bn.point') || {}).dataset }));
    ok(s1.obs === '3a' && /정곡/.test(s1.said) && /결이 달라/.test(s1.note) && s1.dis === 0 && s1.point && s1.point.i === '1', '맞히면 굉장 · 다음 관찰은 다른 결 → 기술이 막히고 둑쥐에 화살표 ' + JSON.stringify(s1).slice(0, 160));
    await shot(p, '1024x640_switch');
    await tap('.bn[data-i="1"]'); ok(await p.evaluate(() => SH.G.run.active === 1 && document.querySelectorAll('.mv:not(:disabled)').length === 4 && !!document.querySelector('.mv.point[data-m="otc"]')), '둑쥐로 바꾸면 기술 넷 · 맞는 기술에 화살표');
    await tap('.mv[data-m="otc"]'); ok(await ov() === 'fork' && await p.evaluate(() => document.querySelectorAll('.fork').length === 3 && SH.db().guided), '첫 배틀을 이기면 쉼터 · 샘 · 상자 가운데 고른다');
    await shot(p, '1024x640_fork'); await p.keyboard.press('Escape'); ok(await ov() === 'fork', '고르기 창은 Esc 로 안 닫힌다');
    await tap('[data-c="box"]'); ok(await p.evaluate(() => SH.G.run.pots === 3 && SH.G.run.step === 1 && SH.G.mode === 'fight' && !document.querySelector('#said .guide')), '상자: 회복약 +1 · 둘째 배틀(따라 할 말 없음)');
    // 도감을 배틀 중에 펴면 도움 받음
    await tap('[data-act="book"]'); ok(await ov() === 'book' && await p.evaluate(() => SH.G.peek && document.querySelectorAll('.v-book .kc').length === 25 && document.querySelectorAll('.v-book .kc:not(.lock)').length === 2), '도감: 카드 스물다섯 · 맞힌 결 둘이 열림'); await tap('[data-tab="miss"]'); ok(await p.evaluate(() => document.querySelectorAll('.v-book .facts li').length >= 1), '자주 틀린 줄'); await p.keyboard.press('Escape');
    // 회복약 · 들이받기 · 그만
    await p.evaluate(() => { SH.G.run.team[SH.G.run.active].hp = 10; SH.test.render(); }); await tap('[data-act="pot"]'); ok(await p.evaluate(() => SH.G.run.team[SH.G.run.active].hp > 10 && SH.G.run.pots === 2), '회복약을 먹는다');
    await tap('[data-act="quit"]'); ok(await ov() === 'quit', '그만: 한 번 묻는다'); await tap('[data-act="close"]');
    const seen = {}; const end = await playOut(t, null, seen);
    const e = await p.evaluate(() => ({ h: document.querySelector('#ovBody h2').textContent, cards: document.querySelectorAll('.v-end .kc').length, rows: document.querySelectorAll('.v-end .kc tbody tr').length, dia: document.querySelectorAll('.v-end .kc svg.dia').length, stars: document.querySelectorAll('.v-end .stars span').length, solo: !!document.querySelector('.v-end .stars span.on + span:not(.on)'), clear: SH.db().clear[1], cards2: Object.keys(SH.db().cards).length }));
    ok(end === 'end' && /깼습니다/.test(e.h) && e.clear, '첫 도장을 끝까지 ' + e.h); ok(e.cards === 3 && e.rows >= 9 && e.dia >= 2 && e.stars === 3, `핵심직관 카드 셋(비교표 ${e.rows}줄 · 도해 ${e.dia}) · 별 셋`); ok(e.clear && e.clear.stars <= 2, '도감을 폈으니 「도감 없이」 별은 없다');
    await shot(p, '1024x640_end');
    if (await p.evaluate(() => typeof ST !== 'undefined' && ST.GAMES && ST.GAMES.sangseong !== undefined)) await records(p, 'sangseong', ok, { done: true, right: true, wrong: true, hint: '도감', shown: true });
    else console.log('  · 통계 번호가 아직 없어(kit/stats.js 의 GAMES) 플레이 통계 확인은 건너뜀');
    await tap('[data-act="home"]'); ok(await p.evaluate(() => document.querySelectorAll('.gym:not(:disabled)').length === 2 && /★/.test(document.querySelector('[data-id="1"] .rec').textContent)), '지도: 둘째 도장이 열리고 별이 보인다');
    await p.reload(); await p.waitForFunction('window.SH && document.querySelector("#gyms li")'); ok(await p.evaluate(() => !!SH.db().clear[1] && Object.keys(SH.db().miss).length >= 1 && document.querySelectorAll('.gym:not(:disabled)').length === 2), '다시 열어도 기록 · 틀린 줄이 남는다(sangseong.v1)');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 도장마다 끝까지(가상 손) · 기술 이름 · 관찰이 넘치지 않는가 · 다음 도장이 열린다
  for (const id of [2, 3, 4, 5, 6, 7, 8]) { const t = await open(1024, 640, '&all'), { p, tap } = t, spill = []; await p.evaluate(() => { SH.db().how = true; }); await tap(`[data-id="${id}"]`); await tap('[data-act="go"]');
    const r = await playOut(t, spill); const e = await p.evaluate(() => ({ h: (document.querySelector('#ovBody h2') || {}).textContent, cards: document.querySelectorAll('.v-end .kc').length, team: SH.G.run.team.length }));
    ok(r === 'end' && /깼습니다/.test(e.h) && e.cards === e.team && e.team === (id === 8 ? 4 : 3), `${id}번 도장: 끝까지 · 카드 ${e.cards}`);
    ok(!spill.length, `${id}번 도장: 글이 단추 · 관찰 상자 밖으로 넘친다 ${[...new Set(spill)].slice(0, 3).join(' / ')}`); ok(!t.err.length, `${id}번 오류 ` + t.err.slice(0, 2)); await p.close(); }
  // 웅크림 · 세게 치기 · 쓰러짐(바꿔 내기만) 화면
  { const t = await open(1024, 640, '&all'), { p } = t; await p.evaluate(() => { SH.db().how = true; SH.start(2); SH.G.run.step = 1; SH.fight(); const B = SH.G.B; B.foe.at = 2; SH.test.render(); });
    ok(await p.evaluate(() => /웅크리기/.test(document.querySelector('.intent').textContent) && document.querySelector('.intent').classList.contains('k-guard')), '웅크림이 미리 보인다');
    await p.evaluate(() => { const B = SH.G.B; B.foe.at = 3; SH.test.render(); }); ok(await p.evaluate(() => /세게 치기 9/.test(document.querySelector('.intent').textContent)), '세게 치기 9 가 미리 보인다');
    await p.evaluate(() => { const r = SH.G.run; r.team[r.active].hp = 1; SH.G.B.free = false; }); await t.tap('[data-act="basic"]');
    ok(await p.evaluate(() => SH.G.B.need === 'swap' && document.querySelectorAll('.mv:not(:disabled)').length === 0 && document.querySelector('[data-act="basic"]').disabled && document.querySelectorAll('.bn.glow').length >= 1 && /쓰러짐/.test(document.querySelector('#said').textContent)), '쓰러지면 기술 · 들이받기가 막히고 바꿔 낼 정령이 빛난다');
    // 자판: 숫자는 기술 · 들이받기 · 바꿔 내기
    await p.evaluate(() => { SH.G.run.team.forEach(m => { m.hp = 30; }); SH.G.run.step = 2; SH.fight(); }); await t.settle();
    const k = await p.evaluate(() => { const B = SH.G.B, l = B.obs(), i = SH.G.run.team.findIndex(m => m.b === l.b); return { i, act: SH.G.run.active, bench: [...document.querySelectorAll('.bn')].map(e => +e.dataset.i) }; });
    if (k.i !== k.act) { await p.keyboard.press(String(7 + k.bench.indexOf(k.i))); await t.settle(); } ok(await p.evaluate(() => SH.G.run.team[SH.G.run.active].b === SH.G.B.obs().b), '자판 7 · 8 = 바꿔 내기');
    const kk = await p.evaluate(() => { const B = SH.G.B, a = B.obs().a; return { idx: B.panel().keys.indexOf(a), key: SH.CORE.moveKey(B.me().b, a), pp: B.pp(a) }; }); await p.keyboard.press(String(kk.idx + 1)); await t.settle();
    ok(kk.idx >= 0 && await p.evaluate(kk => SH.G.run.pp[kk.key] === kk.pp - 1, kk), '자판 1 ~ 4 = 기술 넷(차례대로)');
    const hp = await p.evaluate(() => SH.G.B.foe.hp); await p.keyboard.press('5'); await t.settle(); ok(await p.evaluate(hp => SH.G.B.foe.hp < hp || SH.G.B.foe.i > 0, hp), '자판 5 = 들이받기');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 3) 컨트롤러: 화면과 창마다 방향만으로 모두 닿는가 · A 누르기 · B 닫기 · + 도감 · − 놀이법
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all'), { p, press, at, ov } = t; await t.pad(); await press('down');
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${w}×${h} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${w}×${h} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await see('첫 화면', 14);
    await p.evaluate(() => { SH.db().how = false; PD.key = 'g1'; PD.sync(); }); await press('A'); ok(await ov() === 'intro' && await at() === 'go', 'A 로 도장 소개 · 도전에 선다: ' + await at()); await see('소개');
    await press('A'); ok(await ov() === 'how', '놀이법'); await see('놀이법'); await press('B'); ok(await ov() === '' && await p.evaluate(() => SH.G.mode === 'fight'), 'B 로 놀이법을 닫고 배틀');
    ok(await at() === 'm' + await p.evaluate(() => SH.G.B.panel().keys.indexOf('comp')), '연습판: 빛나는 기술에 선다 ' + await at()); await see('배틀', 7);
    // 틀린 기술로 옮겨 A → 틀림 카드 → B 로 닫기 → 맞는 기술에 선다 → A
    const wrongK = await p.evaluate(() => 'm' + SH.G.B.panel().keys.indexOf('non')); for (let i = 0; i < 4 && await at() !== wrongK; i++) await press('right'); for (let i = 0; i < 4 && await at() !== wrongK; i++) await press('down');
    ok(await at() === wrongK, '방향으로 기술을 고른다 ' + await at()); await press('A'); ok(await ov() === 'wrong', 'A 로 누른다 → 틀림 카드'); await see('틀림 카드'); await press('B'); ok(await ov() === '', 'B 로 닫는다');
    ok(await at() === 'm' + await p.evaluate(() => SH.G.B.panel().keys.indexOf('comp')), '닫으면 빛나는 기술에 선다 ' + await at()); await press('A'); ok(await p.evaluate(() => SH.G.B.obs().id === '3a'), 'A 로 맞힌다');
    ok(await at() === 's1', '결이 다르면 바꿔 낼 정령에 선다 ' + await at()); await see('결이 다른 배틀', 3); await press('A'); ok(await p.evaluate(() => SH.G.run.active === 1), 'A 로 바꿔 낸다');
    await press('plus'); ok(await ov() === 'book', '+ = 도감'); await see('도감'); await press('B'); await press('minus'); ok(await ov() === 'how', '− = 놀이법'); await press('B');
    await press('A'); ok(await ov() === 'fork', '배틀을 이기면 고르기'); await see('고르기', 3); await press('B'); ok(await ov() === 'fork', '고르기는 B 로 안 닫힌다'); await press('A'); ok(await ov() === '' && await p.evaluate(() => SH.G.run.step === 1), 'A 로 고른다');
    await p.evaluate(() => { const r = SH.G.run; r.team[r.active].hp = 1; SH.G.B.free = false; SH.G.B.foe.at = 0; }); await p.evaluate(() => document.querySelector('[data-act="basic"]').click()); await t.settle();
    ok(await p.evaluate(() => SH.G.B.need === 'swap') && (await at() || '').startsWith('s'), '쓰러지면 바꿔 낼 정령에 선다 ' + await at()); await see('쓰러진 뒤', 1);
    for (const [name, js] of [['도감 카드', 'SH.test.book("cards")'], ['도감 상대', 'SH.test.book("foes")'], ['도감 틀린 줄', 'SH.test.book("miss")'], ['그만', 'document.querySelector(\'[data-act="quit"]\').click()']]) { await p.evaluate(js); await see(name + ' 창'); await press('B'); ok(await ov() === '', name + ' 창은 B 로 닫힌다'); }
    await p.evaluate(() => SH.test.finish(true)); ok(await ov() === 'end', '끝 창'); await see('끝 창', 3); await press('B'); ok(await ov() === 'end', '끝 창은 B 로 안 닫힌다(첫 화면이 읽는다)');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  // 4) 듀얼센스를 이은 첫 화면: 단추와 글 줄이 서로 덮지 않고 방향만으로 모두 닿는다
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all', true), { p, press } = t; await p.waitForTimeout(400); await press('down');
    const L = await p.evaluate(LAYOUT + '("#padNote, #dualNote, .mast")'), d = await p.evaluate(() => { const e = document.querySelector('[data-act="dual"]'); return !!e && !!e.offsetParent; });
    ok(d && !L.out.length, `${w}×${h} 듀얼센스: 단추가 서고 서로 · 글 줄과 겹치지 않는다 ${L.out}`);
    const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 듀얼센스 첫 화면: 못 가는 곳 ${r.miss}`); ok(!a.length, `${w}×${h} 듀얼센스 첫 화면: 건너뜀 ${a.slice(0, 6).join(' / ')}`);
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 5) 창 크기마다: 첫 화면 · 연습판 · 결이 다른 배틀 · 틀림 카드 · 사범 · 끝 카드 · 도감에서 겹침 · 넘침 · 화면 밖 단추 · 작은 글자
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844], [844, 390]]) { const t = await open(w, h, '&all'), { p } = t, tag = `${w}x${h}`;
    const chk = async (name, sel) => { const L = await p.evaluate(LAYOUT + `(${JSON.stringify(sel || null)})`); ok(!L.out.length, `${tag} ${name}: 겹침 ${L.out.slice(0, 4)}`); ok(!L.off.length, `${tag} ${name}: 화면 밖 단추 ${L.off}`); ok(!L.spill.length, `${tag} ${name}: 넘치는 글 ${L.spill.slice(0, 3)}`); ok(!L.wide, `${tag} ${name}: 가로로 넘친다`); ok(!L.small.length, `${tag} ${name}: 15px 아래 글자 ${L.small.slice(0, 3)}`); };
    await chk('첫 화면', '.mast, #padNote'); if (w !== 1024) await shot(p, tag + '_title');
    await p.evaluate(() => { SH.db().how = true; SH.db().guided = false; SH.start(1); }); await chk('연습판'); if (w !== 1024) await shot(p, tag + '_practice');
    await p.evaluate(() => document.querySelector('.mv[data-m="non"]').click()); await t.settle(); await chk('틀림 카드', '.obsQ, .why'); if (w !== 1024) await shot(p, tag + '_wrong'); await p.evaluate(() => document.querySelector('[data-act="close"]').click());
    await p.evaluate(() => document.querySelector('.mv[data-m="comp"]').click()); await t.settle(); await chk('결이 다른 배틀', '#obsBox, #said, #moves .note');
    await p.evaluate(() => { SH.G.run.step = 3; SH.fight(); }); await chk('사범 배틀'); if (w !== 1024) await shot(p, tag + '_boss');
    await p.evaluate(() => SH.test.finish(true)); await chk('끝 카드', '.stars'); if (w !== 1024) await shot(p, tag + '_end');
    await p.evaluate(() => { document.querySelector('#ov').hidden = true; SH.G.ovId = ''; SH.start(8); }); await chk('넷이 함께(8번 도장)'); if (w !== 1024) await shot(p, tag + '_four'); else await shot(p, tag + '_four');
    await p.evaluate(() => { const B = SH.G.B, r = SH.G.run; r.active = r.team.findIndex(m => m.b !== B.obs().b); B.free = false; SH.test.render(); }); await chk('넷이 함께 · 결이 다름', '#obsBox, #said, #moves .note');
    await p.evaluate(() => { SH.G.run.step = 3; SH.fight(); }); await chk('넷이 함께 · 사범');
    await p.evaluate(() => { SH.test.book('cards'); }); await chk('도감'); if (w !== 1024) await shot(p, tag + '_book'); else await shot(p, tag + '_book');
    ok(!t.err.length, `${tag} 오류 ` + t.err.slice(0, 2)); await p.close(); }
  // 6) 보통 빠르기(시계가 진짜로 갈 때): 연습판 한 배틀을 끝까지 · 움직이는 동안은 누름을 받지 않는다
  { const t = await open(1024, 640, 'slow'), { p, ov } = t; await p.evaluate(() => { SH.db().how = true; SH.start(1); });
    await p.evaluate(() => document.querySelector('.mv[data-m="comp"]').click()); const busy = await p.evaluate(() => SH.G.busy); await p.evaluate(() => { const b = document.querySelector('.mv[data-m="comp"]'); if (b && !b.disabled) b.click(); }); await t.settle();
    ok(busy && await p.evaluate(() => SH.G.run.pp['12:comp'] === 3), '움직이는 동안 누른 것은 받지 않는다(PP 한 번만 씀)');
    for (let i = 0; i < 8 && !(await ov()); i++) { await p.evaluate(HAND).catch(() => {}); await t.settle(); }
    ok(await ov() === 'fork', '보통 빠르기로 연습 배틀을 끝까지: ' + await ov()); ok(!t.err.length, '보통 빠르기 오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
