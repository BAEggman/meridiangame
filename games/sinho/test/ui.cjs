// 화면 검사: 묶은 페이지를 열어 첫 층을 끝까지 오르고(가상 손이 화면의 카드를 누른다), 헛돎 · 줄 버리기 · 적 고르기 · 도감 · 통계 기록을 본다.
// 컨트롤러: 가짜 컨트롤러로 첫 화면 → 층 → 길 → 전투를 하고, 화면마다 방향 단추만으로 모든 단추에 닿는지 본다.   node test/ui.cjs
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), records = require('../../kit/test/rec.cjs');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const WALK = `(() => { const key = e => e.id ? '#' + e.id : e.dataset.k, vis = [...PD.cfg.root().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), nokey = vis.filter(b => !key(b)).map(b => b.textContent.trim().slice(0, 12)), all = vis.map(key), s0 = PD.key, seen = { [s0]: 0 }, q = [[s0, PD.cx, 0]], been = {}; while (q.length) { const [k, x, d] = q.shift(); for (const g of [1, 2, 3, 4]) { PD.key = k; PD.cx = x; if (!PD.cur() || !PD.move(g)) continue; const id = PD.key + '|' + Math.round(PD.cx); if (been[id]) continue; been[id] = 1; if (!(PD.key in seen)) seen[PD.key] = d + 1; q.push([PD.key, PD.cx, d + 1]); } } PD.key = s0; PD.sync(); return { miss: all.filter(k => !(k in seen)), nokey, far: Math.max(...Object.values(seen)), n: all.length }; })()`;
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(() => { window.__pads = []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }); await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.SH && document.querySelector("#floors li")');
    const pad = () => p.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); e.click(); }, s);
    return { p, err, pad, press, tap, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : SH.G.ovId), settle: () => p.waitForFunction('!SH.G.busy') };
  };
  // 가상 손: 이어지는 카드를 화면에서 누른다. 적이 여럿이면 적도 고른다. 다 냈으면 턴을 넘긴다
  const HAND = `(() => { const F = SH.G.F; if (!F || SH.G.busy || F.state !== 'play') return 'wait'; const N = DATA.NODES, c = F.hand.find(c => N[c.id] ? (F.line.length ? !N[c.id].start && F.links(c.id) : N[c.id].start) && N[c.id].cost <= F.energy : DATA.card(c.id).cost <= F.energy); if (!c) { document.querySelector('[data-act="end"]').click(); return 'end'; } document.querySelector('.card[data-u="' + c.u + '"]').click(); if (SH.G.aim) document.querySelector('button.foe:not(:disabled)').click(); return c.id; })()`;
  const climbUp = async (t, seenOv) => { for (let i = 0; i < 4000; i++) { const o = await t.ov(); if (o) seenOv[o] = 1; if (o === 'end') return; if (o === 'reward') { await t.tap('.v-reward .card'); continue; } if (o === 'relic') { await t.tap('[data-act="got"]'); continue; } if (o === 'rest') { await t.tap('[data-act="next"]'); continue; } if (o) { await t.tap('[data-act="close"]'); continue; }
    const mode = await t.p.evaluate(() => SH.G.mode); if (mode === 'map') { const hp = await t.p.evaluate(() => SH.G.run.hp); await t.tap(hp < 40 && await t.p.$('.now .t-r') ? '.now .t-r' : await t.p.$('.now .t-e') ? '.now .t-e' : await t.p.$('.now .t-t') ? '.now .t-t' : '.now .node'); continue; }
    await t.settle(); await t.p.evaluate(HAND); await t.p.waitForTimeout(5); } };

  // 1) 첫 층을 끝까지
  { const t = await open(1024, 640), { p, tap, ov } = t;
    ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden && document.querySelectorAll('.floor').length === 6 && document.querySelectorAll('.floor:not(:disabled)').length === 1), '첫 화면: 층 여섯 · 첫 층만 열림');
    await tap('[data-id="1"]'); ok(await ov() === 'intro', '층 소개'); await tap('[data-act="go"]'); ok(await ov() === 'how', '처음에는 놀이법을 보여 준다'); await tap('[data-act="close"]');
    ok(await p.evaluate(() => SH.G.mode === 'map' && document.querySelectorAll('.now .node:not(:disabled)').length === 2), '길: 첫 줄에서 둘 가운데 고른다'); await tap('.now .node');
    ok(await p.evaluate(() => SH.G.mode === 'fight' && SH.G.F.hand.length === 5 && document.querySelectorAll('#hand .card').length === 5 && SH.G.F.energy === 3), '전투: 다섯 장 · 기력 3');
    ok(await p.evaluate(() => !!document.querySelector('#hand .card.glow') && SH.G.guide), '첫 줄은 이어지는 카드가 빛난다'); ok(await p.evaluate(() => !!document.querySelector('.foe .intent .it')), '적의 다음 할 일이 보인다');
    // 헛돎
    const w = await p.evaluate(() => { const F = SH.G.F, N = DATA.NODES; F.hand.push({ id: 'pka', u: 990 }); SH.play(990); return { e: F.energy, kept: F.hand.some(c => c.u === 990), said: document.querySelector('#said p').className, txt: document.querySelector('#said').textContent }; });
    ok(w.e === 2 && w.kept && w.said === 'bad', '헛돎: 기력 1 을 잃고 카드는 남고 붉은 글 ' + JSON.stringify(w).slice(0, 120)); await p.evaluate(() => { const F = SH.G.F; F.hand = F.hand.filter(c => c.u !== 990); F.energy = 3; });
    // 줄을 열고, 다른 신호를 누르면 한 번 묻는다
    const d = await p.evaluate(() => { const F = SH.G.F, N = DATA.NODES; const s = F.hand.find(c => N[c.id] && N[c.id].start) || (F.hand.push({ id: 'epi', u: 991 }), F.hand[F.hand.length - 1]); SH.play(s.u); F.hand.push({ id: 'epi', u: 992 }); const len = F.line.length; SH.play(992); const armed = SH.G.arm === 992 && F.line.length === len; return { len, armed }; });
    ok(d.len === 1 && d.armed, '켜진 줄이 있으면 새 신호는 한 번 묻는다');
    const w2 = await p.evaluate(() => { const F = SH.G.F; SH.G.arm = 0; F.hand.push({ id: 'pka', u: 994 }); const e = F.energy; SH.play(994); const r = { lost: e - F.energy, txt: document.querySelector('#said').textContent, glow: !!document.querySelector('#hand .card.glow') || !F.hand.some(c => F.links(c.id)) }; F.hand = F.hand.filter(c => c.u !== 994); F.energy = e; return r; });
    ok(w2.lost === 1 && /수용체|GPCR/.test(w2.txt) && w2.glow, '줄이 켜진 채 헛돌면 바른 다음 카드를 알려 준다: ' + w2.txt.slice(0, 60)); await p.keyboard.press('Escape'); ok(await p.evaluate(() => SH.G.arm === 0), 'Esc 로 거둔다'); await p.evaluate(() => { const F = SH.G.F; F.hand = F.hand.filter(c => c.u !== 992); });
    // 도감
    await tap('[data-act="book"]'); ok(await ov() === 'book' && await p.evaluate(() => SH.G.peek && document.querySelectorAll('.v-book .chain').length === 2), '도감: 이 층의 길 둘'); await p.keyboard.press('Escape'); ok(await ov() === '', 'Esc 로 닫는다');
    await tap('[data-act="deck"]'); ok(await ov() === 'pile' && await p.evaluate(() => document.querySelectorAll('.v-pile .card').length === SH.G.run.deck.length), '덱 보기'); await tap('[data-act="close"]');
    const seen = {}; await climbUp(t, seen);
    const end = await p.evaluate(() => ({ h: document.querySelector('#ovBody h2').textContent, clear: SH.db().clear[1], t: SH.G.tally })); ok(/올랐습니다/.test(end.h) && end.clear, '첫 층을 끝까지 오른다: ' + end.h); ok(seen.reward && (seen.relic || seen.rest), '카드 고르기 · 유물이나 쉼터를 지났다 ' + Object.keys(seen)); ok(end.t.made > 40 && end.t.wrong === 2, `이은 화살표 ${end.t.made} · 헛돎 ${end.t.wrong}`);
    await records(p, 'sinho', ok, { done: true, right: true, wrong: true, hint: '도감', shown: true });
    await tap('[data-act="home"]'); ok(await p.evaluate(() => !document.querySelector('#scrTitle').hidden && document.querySelectorAll('.floor:not(:disabled)').length === 2 && /올랐음/.test(document.querySelector('.floor.done').textContent)), '첫 화면: 둘째 층이 열리고 기록이 보인다');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 2) 층마다 끝까지(가상 손) · 적 둘일 때 고르기
  for (const fl of [2, 3, 4, 5, 6]) { const t = await open(1024, 640, '&all'), { p, tap } = t; await p.evaluate(() => { SH.db().how = true; }); await tap(`[data-id="${fl}"]`); await tap('[data-act="go"]'); const seen = {}; await climbUp(t, seen); const h = await p.evaluate(() => document.querySelector('#ovBody h2').textContent + ' · 헛돎 ' + SH.G.tally.wrong); ok(/올랐습니다|쓰러졌습니다/.test(h) && / 0$/.test(h), `${fl}층: 끝까지 간다 (${h})`); ok(!t.err.length, `${fl}층 오류 ` + t.err.slice(0, 2)); await p.close(); }
  { const t = await open(1024, 640), { p } = t; const r = await p.evaluate(() => { SH.db().how = true; SH.start(1); const run = SH.G.run; run.row = 2; SH.title; document.querySelector('#map'); return 1; }); await p.evaluate(() => { SH.G.run.row = 2; SH.enter(0); });
    const a = await p.evaluate(() => { const F = SH.G.F; F.hand.push({ id: 'hit', u: 993 }); SH.play(993); const aim = SH.G.aim === 993, open = document.querySelectorAll('.foe:not(:disabled)').length; const hp = F.foes[1].hp; document.querySelector('.foe[data-i="1"]').click(); return { aim, open, hit: F.foes[1].hp < hp, after: SH.G.aim }; });
    ok(a.aim && a.open === 2 && a.hit && a.after === 0, '적이 둘이면 누구에게 낼지 고른다 ' + JSON.stringify(a)); ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // 3) 컨트롤러
  for (const [w, h] of [[1280, 720], [1024, 640], [1920, 1080]]) { const t = await open(w, h, '&all'), { p, press, at, ov } = t; await t.pad(); await press('down');
    let r = await p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 첫 화면: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey}`);
    await p.evaluate(() => { SH.db().how = false; PD.key = 'fl1'; PD.sync(); }); await press('A'); ok(await ov() === 'intro' && await at() === 'go', 'A 로 층 소개 · 오르기에 선다: ' + await at()); r = await p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 층 소개: ${r.miss} ${r.nokey}`);
    await press('A'); ok(await ov() === 'how', '놀이법'); await press('B'); ok(await ov() === '' && await p.evaluate(() => SH.G.mode === 'map'), 'B 로 놀이법을 닫고 길'); ok((await at() || '').startsWith('n0_'), '길의 첫 칸에 선다: ' + await at()); r = await p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length, `${w}×${h} 길: ${r.miss} ${r.nokey}`);
    await press('A'); ok(await p.evaluate(() => SH.G.mode === 'fight'), 'A 로 전투'); ok((await at() || '').startsWith('c'), '카드에 선다: ' + await at()); r = await p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length && r.n >= 10, `${w}×${h} 전투: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(r.far <= 12, `${w}×${h} 전투: 가장 먼 곳 ${r.far}번`);
    // 신호 카드로 가서 A
    const start = await p.evaluate(() => { const F = SH.G.F, c = F.hand.find(c => DATA.NODES[c.id] && DATA.NODES[c.id].start) || (F.hand.push({ id: 'epi', u: 995 }), F.hand[F.hand.length - 1]); SH.test.render(); return 'c' + c.u; });
    for (let i = 0; i < 9 && await at() !== start; i++) await press(i < 5 ? 'right' : 'left'); for (let i = 0; i < 9 && await at() !== start; i++) await press('left'); ok(await at() === start, '방향으로 신호 카드에 간다: ' + await at() + ' ≠ ' + start); await press('A'); ok(await p.evaluate(() => SH.G.F.line.length === 1), 'A 로 낸다');
    await press('minus'); ok(await ov() === 'book', '− 로 도감'); r = await p.evaluate(WALK); ok(!r.nokey.length, '도감 단추 이름'); await press('B'); ok(await ov() === '', 'B 로 닫는다'); await press('plus'); ok(await ov() === 'pile', '+ 로 덱'); await press('B');
    const turn = await p.evaluate(() => SH.G.F.turn); await press('X'); await t.settle(); ok(await p.evaluate(() => SH.G.F.turn) === turn + 1, 'X 로 턴을 넘긴다'); ok((await at() || '').startsWith('c'), '새 턴에 카드에 선다: ' + await at());
    // 적 둘: A 로 고르고 B 로 거둔다
    await p.evaluate(() => { SH.G.run.row = 2; SH.enter(0); const F = SH.G.F; F.hand = [{ id: 'hit', u: 996 }, { id: 'guard', u: 997 }]; SH.test.render(); SH.play(996); }); ok(await p.evaluate(() => SH.G.aim === 996) && (await at() || '').startsWith('foe'), '적 고르기: 적에 선다 ' + await at()); r = await p.evaluate(WALK); ok(r.n === 2 && !r.miss.length, '적 둘 사이를 오간다'); await press('B'); ok(await p.evaluate(() => SH.G.aim === 0), 'B 로 거둔다'); await p.evaluate(() => SH.play(996)); await press('right', 'A'); ok(await p.evaluate(() => SH.G.F.foes[1].hp < SH.G.F.foes[1].max), '오른쪽 적을 A 로 친다');
    // 창마다: 카드 고르기 · 유물 · 쉼터 · 끝 · 그만
    for (const [name, js] of [['reward', 'SH.G.F = null; SH.test.reward()'], ['relic', 'SH.test.relic(() => {})'], ['end', 'SH.test.finish(false)'] ]) { await p.evaluate(js); ok(await ov() === name, name + ' 창'); r = await p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length && r.n >= 1, `${w}×${h} ${name} 창: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey}`); if (name === 'reward') { await press('B'); ok(await ov() === 'reward', '카드 고르기는 B 로 안 닫힌다'); } await p.evaluate(() => { document.querySelector('#ov').hidden = true; SH.G.ovId = ''; }); }
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
