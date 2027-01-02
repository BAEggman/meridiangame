// 허수아비 수련(따라 풀기) 검사: node test/learn.cjs
// 도장을 누르면 지름길이 먼저 나오는가 · 수련은 결마다 「배우기 → 두세 수 뒤 빛 없이 다시」로 엮이는가 · 틀리면 까닭 + 빛 + 두 줄 뒤에 다시 나오는가
// · 마지막 「섞어서」는 빛 없이 모든 줄을 내고 바꿔 내기를 시키는가 · 수련에서는 체력 · 기술 횟수 · 별이 안 움직이는가
// · 다 끝내면 다음 도장이 열리고 도전(혼자 풀기)은 예전 규칙 그대로인가 · 창 크기 넷에서 단추가 늘 보이는가 · 컨트롤러로 모든 단추에 닿는가
const fs = require('fs'), path = require('path'), vm = require('vm'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html', SHOTS = '/tmp/shots_sangseong_learn/';
fs.mkdirSync(SHOTS, { recursive: true });
const ui = fs.readFileSync(__dirname + '/ui.cjs', 'utf8'), grab = k => ui.match(new RegExp('^const ' + k + ' = `([^`]*)`;$', 'm'))[1];
const WALK = grab('WALK'), AIM = grab('AIM'), LAYOUT = grab('LAYOUT');      // 컨트롤러 · 배치 확인은 ui.cjs 의 것을 그대로 쓴다
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };

// ---------- 0) 규칙만(브라우저 없이): data.js + core.js 를 그대로 돌린다 ----------
const ctx = { console }; ctx.globalThis = ctx; vm.createContext(ctx); for (const f of ['data.js', 'core.js']) vm.runInContext(fs.readFileSync(root + '/src/' + f, 'utf8'), ctx);
const { DATA, CORE } = ctx, line = DATA.line;
let seedMatters = false;
for (const g of DATA.GYMS) {
  const nb = g.b.length;
  for (let part = 0; part < nb; part++) {
    const ls = DATA.BUNDLES[g.b[part]].ln.map(l => l.id), plan = CORE.drillPlan(g.id, part, 7), want = [];
    ls.forEach((x, i) => { want.push(x + ':배'); if (i) want.push(ls[i - 1] + ':다'); }); want.push(ls[ls.length - 1] + ':다');
    ok(plan.map(x => x.id + ':' + (x.teach ? '배' : '다')).join() === want.join(), `${g.id}번 도장 ${part + 1}번 수련: 배1 배2 다1 배3 다2 … 의 차례 (${plan.length}수)`);
    ok(ls.every(id => { const t = plan.findIndex(x => x.id === id && x.teach), r = plan.findIndex(x => x.id === id && !x.teach); return t >= 0 && r > t && r - t <= 3 && plan.filter(x => x.id === id).length === 2; }), `${g.id}-${part + 1}: 줄마다 한 번 배우고 세 수 안에 한 번 다시`);
    ok(JSON.stringify(CORE.drillPlan(g.id, part, 99)) === JSON.stringify(plan), `${g.id}-${part + 1}: 결 수련의 차례는 늘 같다(카드의 줄 차례)`);
  }
  const all = g.b.flatMap(b => DATA.BUNDLES[b].ln.map(l => l.id)), mix = CORE.drillPlan(g.id, nb, 7), runs = [];
  ok(mix.length === all.length && new Set(mix.map(x => x.id)).size === all.length && all.every(id => mix.some(x => x.id === id)) && mix.every(x => !x.teach), `${g.id}번 도장 섞어서: 모든 줄이 한 번씩 · 배우기 없음 (${mix.length}수)`);
  mix.forEach(x => { const b = line(x.id).b; if (runs.length && runs[runs.length - 1].b === b) runs[runs.length - 1].n++; else runs.push({ b, n: 1 }); });
  ok(runs.every(r => r.n <= 3) && runs.length >= nb * 2, `${g.id}번 도장 섞어서: 같은 결이 세 줄을 넘지 않고 결이 ${runs.length - 1}번 바뀐다`);
  ok(JSON.stringify(CORE.drillPlan(g.id, nb, 7)) === JSON.stringify(mix), `${g.id}번 도장 섞어서: 같은 씨앗이면 같은 차례`);
  if (JSON.stringify(CORE.drillPlan(g.id, nb, 8)) !== JSON.stringify(mix)) seedMatters = true;
}
ok(seedMatters, '섞어서의 차례는 판마다 달라진다');
// 수련 한 판을 규칙만으로: 늘 맞히는 손 · 다시에서 한 번 틀리는 손 · 마지막 줄에서 틀리는 손
const mk = (id, part, seed) => { const run = CORE.newRun(id, seed, { miss: {}, seen: {} }), plan = CORE.drillPlan(id, part, seed), B = CORE.drill(run, plan, { seed, mix: part >= DATA.GYMS[id - 1].b.length }); return { run, plan, B }; };
const snap = run => JSON.stringify([run.team.map(m => m.hp), run.pp, run.pots, run.wrong, run.right, run.helped]);
const wrongOf = B => B.panel().keys.find(m => m !== B.obs().a);
for (const g of DATA.GYMS) for (let part = 0; part <= g.b.length; part++) {
  const { run, plan, B } = mk(g.id, part, 11 + part), s0 = snap(run), mixed = part === g.b.length; let steps = 0, swaps = 0, glowOk = true, panelOk = true, evOk = true, seen = [];
  ok(B.drill && B.state === 'play' && B.intent().k === 'idle' && B.intent().n === 0 && B.foe.dummy && B.free, `${g.id}-${part + 1}: 허수아비는 치지 않는다`);
  ok(B.why({ t: 'basic' }) === 'drill' && B.why({ t: 'pot' }) === 'drill', `${g.id}-${part + 1}: 수련에서는 들이받기 · 회복약을 쓰지 않는다`);
  ok(run.active === B.slotOf(plan[0].id), `${g.id}-${part + 1}: 첫 줄의 결을 아는 정령이 나와 있다`);
  while (B.state === 'play' && steps < 200) {
    const l = B.obs(), i = run.team.findIndex(m => m.b === l.b), oi = B.foe.oi;
    if (run.active !== i) { ok(!B.panel().on && B.why({ t: 'move', m: l.a }) === 'type', `${g.id}-${part + 1}: 결이 다른 정령은 기술이 안 든다`); const r = B.act({ t: 'swap', i }); if (!(r.ok && r.free && B.foe.oi === oi)) panelOk = false; swaps++; B.take(); continue; }
    const p = B.panel(), p2 = B.panel(); if (!(p.on && p.keys.length === 4 && p.keys.includes(l.a) && p.keys.join() === p2.keys.join())) panelOk = false;
    const teach = B.teach(); if (teach ? !(B.glow && B.glow.m === l.a && B.glow.line === l.id && B.glow.teach) : B.glow !== null) glowOk = false;
    if (teach !== plan[steps].teach || l.id !== plan[steps].id) glowOk = false;
    const r = B.act({ t: 'move', m: l.a }), ev = B.take(), sup = ev.find(e => e.t === 'super');
    if (!(r.ok && r.right && sup && sup.drill && sup.teach === teach && sup.helped === teach && sup.line === l.id)) evOk = false;
    seen.push(l.id); steps++;
  }
  const recalls = plan.filter(x => !x.teach).length;
  ok(B.state === 'win' && B.foe === null && steps === plan.length, `${g.id}-${part + 1}: 늘 맞히면 ${plan.length}수에 끝난다 (${steps})`);
  ok(glowOk, `${g.id}-${part + 1}: 배우기에는 맞는 기술이 빛나고 다시 · 섞어서에는 빛이 없다`);
  ok(panelOk, `${g.id}-${part + 1}: 기술 넷에 답이 있고 같은 줄은 같은 넷 · 바꿔 내기는 줄을 넘기지 않는다`);
  ok(evOk, `${g.id}-${part + 1}: 배우기의 답은 「도움」, 다시의 답은 혼자 맞힌 것으로 알린다`);
  ok(B.clean === recalls && B.total === recalls && B.redo === 0 && B.wrong === 0, `${g.id}-${part + 1}: 빛 없이 한 번에 맞힌 줄 ${B.clean} / ${B.total}`);
  ok(snap(run) === s0, `${g.id}-${part + 1}: 체력 · 기술 횟수 · 회복약 · 틀림 수가 그대로`);
  ok(mixed ? swaps >= g.b.length : swaps === 0, `${g.id}-${part + 1}: 바꿔 내기 ${swaps}번(${mixed ? '섞어서는 결마다' : '결 수련은 없음'})`);
  ok(seen.every(id => run.seen[id]), `${g.id}-${part + 1}: 나온 줄은 본 줄로 남는다`);
}
{ // 다시에서 한 번 틀린다: 빛이 켜지고, 맞히면 그 줄이 두 줄 뒤에 다시 끼어든다
  const { run, plan, B } = mk(1, 0, 3), s0 = snap(run); B.act({ t: 'move', m: B.obs().a }); B.act({ t: 'move', m: B.obs().a }); B.take();      // 배1 배2
  const l = B.obs(), oi = B.foe.oi, len = B.foe.obs.length; ok(!B.teach() && l.id === plan[0].id && B.glow === null, '틀려 보기: 셋째 수는 첫 줄을 빛 없이 다시');
  const r = B.act({ t: 'move', m: wrongOf(B) }), ev = B.take(), weak = ev.find(e => e.t === 'weak');
  ok(r.ok && r.right === false && r.want === l.a && weak && weak.n === 0 && weak.drill && B.foe.oi === oi && B.glow && B.glow.m === l.a && !B.glow.teach && B.wrong === 1, '틀리면 피해 없이 맞는 기술이 빛나고 줄은 그대로');
  const r2 = B.act({ t: 'move', m: l.a }), sup = B.take().find(e => e.t === 'super');
  ok(r2.right && r2.helped && sup.helped && !sup.teach && B.redo === 1 && B.foe.obs.length === len + 1 && B.foe.obs[oi + 3] === l.id && B.foe.teach[oi + 3] === false && B.total === 1 && B.clean === 0, `빛을 보고 맞힌 줄은 두 줄 뒤에 다시: ${B.foe.obs.slice(oi + 1, oi + 4)}`);
  let steps = 0; while (B.state === 'play' && steps++ < 99) B.act({ t: 'move', m: B.obs().a });
  const recalls = plan.filter(x => !x.teach).length;
  ok(B.state === 'win' && B.total === recalls + 1 && B.clean === recalls && snap(run) === s0, `틀린 줄까지 맞혀야 끝난다: ${B.clean} / ${B.total}`);
}
{ // 마지막 줄에서 틀리면 끝나지 않고 그 줄이 한 번 더 나온다
  const { plan, B } = mk(2, 1, 5); for (let i = 0; i < plan.length - 1; i++) B.act({ t: 'move', m: B.obs().a });
  const l = B.obs(); ok(B.next() === null, '마지막 줄'); B.act({ t: 'move', m: wrongOf(B) }); B.act({ t: 'move', m: l.a });
  ok(B.state === 'play' && B.obs().id === l.id && !B.teach() && B.glow === null, '마지막 줄을 틀리면 한 번 더 나온다(빛 없이)'); B.act({ t: 'move', m: l.a }); ok(B.state === 'win', '다시 맞히면 끝');
}

// ---------- 화면 ----------
// 지금 화면의 모습
const AT = `(() => { const G = SH.G, B = G.B, ov = document.querySelector('#ov').hidden ? '' : G.ovId, q = s => document.querySelector(s), tx = s => (q(s) || {}).textContent || ''; if (!B || !B.foe) return { ov, state: B ? B.state : '', mode: G.mode };
  const l = B.obs(), f = B.foe, run = G.run; return { ov, mode: G.mode, id: l.id, b: l.b, a: l.a, teach: !!(B.teach && B.teach()), glow: [...document.querySelectorAll('.mv.glow')].map(e => e.dataset.m).join(), badge: tx('#obsBox .dk'), on: B.panel().on, oi: f.oi, len: f.obs ? f.obs.length : 0, left: tx('#foeBox .bar.foe span'), guide: tx('#said .dg'), said: tx('#said'), note: tx('#moves .note'),
    active: run.active, slot: B.slotOf(l.id), hp: run.team.map(m => m.hp).join(), pp: Object.values(run.pp).join(), pots: run.pots, moves: [...document.querySelectorAll('.mv')].map(e => e.dataset.m + (e.disabled ? 'x' : '')).join(), ppLab: document.querySelectorAll('.mv .pp').length, match: document.querySelectorAll('.bn.match').length,
    basicOff: q('[data-act="basic"]').disabled, potOff: q('[data-act="pot"]').disabled, potChip: !q('#potChip').hidden, foe: tx('#foeBox .nm'), intent: tx('#foeBox .intent b'), dummy: !!q('#foeBox .art svg'), where: tx('#where'), steps: [...document.querySelectorAll('#steps .st')].map(e => e.textContent + (e.classList.contains('now') ? '*' : e.classList.contains('done') ? '+' : '')).join(' '),
    clean: B.clean, total: B.total, redo: B.redo, wrong: B.wrong, drill: !!B.drill, mix: !!B.mix, next: tx('#obsBox .next') }; })()`;
// 가상 손: 결이 다르면 바꿔 내고, 맞는 기술을 화면에서 누른다
const HAND = `(() => { const B = SH.G.B; if (!B || SH.G.busy) return 'wait'; if (!document.querySelector('#ov').hidden) return 'ov'; if (B.state !== 'play') return B.state; const l = B.obs(), run = SH.G.run, i = run.team.findIndex(m => m.b === l.b), click = s => { const e = document.querySelector(s); if (!e || e.disabled) throw new Error('못 누름 ' + s); e.click(); };
  if (run.active !== i) { click('.bn[data-i="' + i + '"]'); return 'swap'; } click('.mv[data-m="' + l.a + '"]'); return l.a; })()`;
// 창 안의 단추 줄이 화면에 다 보이는가(긴 카드가 먼저 나와도) · 가로로 넘치지 않는가 · 작은 글자가 없는가
const OVFIT = `(() => { const out = [], R = e => e.getBoundingClientRect(), body = document.querySelector('#ovBody'), r = R(body);
  if (r.bottom > innerHeight + 1 || r.top < -1) out.push('창이 화면 밖 ' + Math.round(r.top) + '~' + Math.round(r.bottom));
  if (document.documentElement.scrollWidth > innerWidth + 1 || body.scrollWidth > body.clientWidth + 1) out.push('가로로 넘침');
  const bs = [...body.querySelectorAll('.row.end:last-child button')]; if (!bs.length) out.push('단추 줄 없음');
  for (const e of bs) { const b = R(e); if (b.bottom > innerHeight + 1 || b.top < r.top - 1 || b.left < -1 || b.right > innerWidth + 1) out.push('단추가 안 보임 ' + e.dataset.k); }
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = R(bs[i]), c = R(bs[j]); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) out.push('겹침 ' + bs[i].dataset.k + '×' + bs[j].dataset.k); }
  for (const t of body.querySelectorAll('.lead, .fine, .ways li, .cuts b, .cuts em, .pt, .facts li, .kc td, .kc .cut, h3')) if (t.offsetParent && parseFloat(getComputedStyle(t).fontSize) < 13.9) out.push('작은 글자 ' + t.className + ' ' + getComputedStyle(t).fontSize);
  return out; })()`;
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
(async () => {
  let b;
  try { b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); } catch (e) { console.log('✗ 브라우저를 열 수 없어 화면 검사를 하지 못했습니다: ' + String(e.message).split('\n')[0]); process.exit(2); }
  const open = async (w, h, q, pad) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(pad => { window.__pads = pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; }, !!pad);
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.SH && document.querySelector("#gyms li")');
    const settle = () => p.waitForFunction('!SH.G.busy');
    const tap = async s => { await p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('꺼진 단추 ' + s); e.click(); }, s); await settle(); };
    const press = async (...ks) => { await p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k])); await settle(); };
    const at = () => p.evaluate(AT), hand = async () => { const r = await p.evaluate(HAND); await settle(); return r; };
    const cur = () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : null; });
    const ovTxt = () => p.evaluate(() => document.querySelector('#ovBody').textContent.replace(/\s+/g, ' '));
    const keys = () => p.evaluate(() => [...document.querySelectorAll('#ovBody .row.end:last-child button')].map(e => e.dataset.k + (e.classList.contains('big') ? '!' : '')).join());
    // 수련 한 조각을 끝까지(늘 맞힌다). each = 걸음마다의 확인
    const playOut = async each => { for (let i = 0; i < 400; i++) { const s = await at(); if (s.ov) return s.ov; if (each) await each(s, i); await hand(); } return 'stuck'; };
    return { p, err, tap, press, at, hand, cur, ovTxt, keys, settle, playOut, db: () => p.evaluate(() => JSON.parse(JSON.stringify(SH.db()))), saved: () => p.evaluate(() => JSON.parse(localStorage.getItem('sangseong.v1') || '{}')) };
  };
  const g1 = DATA.GYMS[0], B1 = g1.b.map(x => DATA.BUNDLES[x]), flat = s => s.replace(/<[^>]+>/g, '').replace(/[_^\s]/g, ''), has = (txt, s) => flat(txt).includes(flat(s));

  // ---------- 1) 첫 도장의 수련을 처음부터 끝까지(1024×640) ----------
  {
    const t = await open(1024, 640), { p, tap, at } = t;
    ok(await p.evaluate(() => !SH.OLD && document.querySelector('[data-k="g2"]').disabled && document.querySelector('[data-k="g1"]').classList.contains('next')), '처음: 1번 도장만 열려 있다');
    await tap('[data-k="g1"]');
    let v = await p.evaluate(() => ({ ov: SH.G.ovId, h2: document.querySelector('#ovBody h2').textContent, cuts: [...document.querySelectorAll('#ovBody .cuts b')].map(e => e.textContent), parts: [...document.querySelectorAll('#ovBody .pt')].map(e => e.dataset.k + (e.classList.contains('done') ? '+' : '')).join(), kc: document.querySelectorAll('#ovBody .kc').length, ways: document.querySelectorAll('#ovBody .ways li').length }));
    ok(v.ov === 'intro' && v.h2 === '먼저 보는 카드' && v.cuts.length === 3 && B1.every((x, i) => flat(v.cuts[i]) === flat(x.cut)), `도장 앞 창: 결 셋의 지름길이 먼저 (${v.cuts.length})`);
    ok(v.parts === 'dp0,dp1,dp2,dp3' && v.ways === 2 && await t.keys() === 'learn!,go,peek,close', `도장 앞 창: 수련 넷 · 첫 자리는 허수아비 수련: ${await t.keys()}`);
    ok(!(await p.evaluate(OVFIT)).length, '도장 앞 창 배치 ' + await p.evaluate(OVFIT));
    await tap('[data-k="learn"]');
    v = await p.evaluate(() => ({ ov: SH.G.ovId, over: document.querySelector('#ovBody .over').textContent, h2: document.querySelector('#ovBody h2').textContent, kc: document.querySelectorAll('#ovBody .kc').length, cut: document.querySelector('#ovBody .kc .cut').textContent, rows: document.querySelectorAll('#ovBody .kc tbody tr').length, pic: !!document.querySelector('#ovBody .kc svg') }));
    ok(v.ov === 'dcard' && /수련 1 \/ 4/.test(v.over) && v.h2 === '먼저 보는 카드' && v.kc === 1 && flat(v.cut) === flat(B1[0].cut) && v.rows === B1[0].rows.length && v.pic, `수련 앞 창: 첫 결의 카드 전체(지름길 · 비교표 ${v.rows}줄 · 그림)가 먼저`);
    ok(await t.keys() === 'dgo!,close' && !(await p.evaluate(OVFIT)).length, '수련 앞 창: 카드가 길어도 「수련 시작」이 보인다 ' + await p.evaluate(OVFIT));
    await p.screenshot({ path: SHOTS + '1_dcard.png' });
    await tap('[data-k="dgo"]');
    let s = await at(); const hp0 = s.hp, pp0 = s.pp, plan = CORE.drillPlan(1, 0, 1);
    ok(s.drill && !s.mix && s.mode === 'fight' && /허수아비 수련/.test(s.where) && s.foe === '허수아비' && s.intent === '가만히' && s.dummy && !s.potChip && s.basicOff && s.potOff && s.ppLab === 0, `수련 화면: 허수아비 · 가만히 · 회복약 · 들이받기 꺼짐 (${s.where})`);
    ok(s.steps.split(' ').length === 4 && /\*/.test(s.steps.split(' ')[0]) && s.left === '남은 줄 ' + plan.length, `수련 화면: 조각 넷 가운데 첫째 · ${s.left}`);
    ok(await p.evaluate(() => SH.G.drill.id === 1 && SH.G.drill.part === 0 && !SH.G.guide), '수련 상태');
    await p.screenshot({ path: SHOTS + '2_teach.png' });
    // 조각 1: 셋째 수(첫 줄을 다시)에서 한 번 틀려 본다
    let missed = null, i = 0, seenBadge = { 배우기: 0, 다시: 0 };
    for (; i < 60; i++) {
      s = await at(); if (s.ov) break;
      ok(s.hp === hp0 && s.pp === pp0, `조각 1 · ${i + 1}수: 체력 · 기술 횟수 그대로`);
      if (s.teach) { seenBadge.배우기++; const l = line(s.id); ok(s.badge === '배우기' && s.glow === s.a && has(s.guide, DATA.BUNDLES[l.b].mv[l.a]) && has(s.guide, l.w) && /빛나는 기술/.test(s.guide), `조각 1 · ${i + 1}수 배우기: 답이 빛나고 답 · 까닭이 적힌다 (${s.guide.slice(0, 30)})`); }
      else if (missed && s.id === missed.id && !missed.back) { missed.back = i; ok(s.badge === '다시' && s.glow === '', `조각 1 · ${i + 1}수: 틀린 줄이 빛 없이 다시 나온다`); }
      else { seenBadge.다시++; ok(s.badge === '다시' && s.glow === '' && /빛나는 것 없이/.test(s.guide), `조각 1 · ${i + 1}수 다시: 빛이 없다 (${s.guide.slice(0, 24)})`); }
      if (!s.teach && !missed) {
        missed = { id: s.id, at: i }; const len = s.len, oi = s.oi;
        await tap(`.mv:not([data-m="${s.a}"])`);
        ok(await p.evaluate(() => SH.G.ovId) === 'wrong' && /두 줄 뒤에 다시/.test(await t.ovTxt()) && has(await t.ovTxt(), line(s.id).w), '틀리면 까닭과 카드가 나온다(두 줄 뒤에 다시)');
        await p.screenshot({ path: SHOTS + '3_wrong.png' }); await tap('[data-k="close"]');
        const w = await at(); ok(w.id === s.id && w.oi === oi && w.glow === s.a && /다시 배우기/.test(w.guide) && w.wrong === 1 && w.hp === hp0, `틀린 뒤: 같은 줄 · 맞는 기술이 빛난다 (${w.guide.slice(0, 20)})`);
        await t.hand(); const a2 = await p.evaluate(() => ({ obs: SH.G.B.foe.obs.slice(), oi: SH.G.B.foe.oi, redo: SH.G.B.redo }));
        ok(a2.redo === 1 && a2.obs.length === len + 1 && a2.obs[oi + 3] === s.id && a2.oi === oi + 1, `빛을 보고 맞힌 줄은 두 줄 뒤에 다시 끼어든다: ${a2.obs.slice(oi + 1, oi + 4)}`);
        ok(/맞았다/.test((await at()).said || await p.evaluate(() => document.querySelector('#said').textContent)), '빛을 보고 맞히면 「맞았다」(정곡 아님)');
        continue;
      }
      await t.hand();
    }
    ok(missed && missed.back === missed.at + 3 && seenBadge.배우기 === B1[0].ln.length && i === plan.length + 1, `조각 1: 배우기 ${seenBadge.배우기} · 모두 ${i}수 · 틀린 줄은 ${missed && missed.back - missed.at}수 뒤`);
    const rec = plan.filter(x => !x.teach).length;
    v = await p.evaluate(() => ({ ov: SH.G.ovId, mode: SH.G.mode, over: document.querySelector('#ovBody .over').textContent, lead: document.querySelector('#ovBody .lead').textContent, miss: [...document.querySelectorAll('#ovBody .facts li')].map(e => e.textContent), h3: [...document.querySelectorAll('#ovBody h3')].map(e => e.textContent).join(' | '), kc: document.querySelectorAll('#ovBody .kc').length, cut: (document.querySelector('#ovBody .kc .cut') || {}).textContent }));
    ok(v.ov === 'dnext' && v.mode === 'end' && /수련 1 \/ 4 끝/.test(v.over) && v.lead === `빛 없이 한 번에 맞힌 줄 ${rec} / ${rec + 1}`, `조각 끝 창: ${v.lead}`);
    ok(v.miss.length === 1 && has(v.miss[0], line(missed.id).o) && /다음 수련 2 \/ 4/.test(v.h3) && v.kc === 1 && flat(v.cut) === flat(B1[1].cut), `조각 끝 창: 헷갈린 줄 하나 · 다음 결의 카드가 먼저 (${v.h3})`);
    ok(await t.keys() === 'dgo!,home' && !(await p.evaluate(OVFIT)).length, '조각 끝 창: 「이어서 수련」이 보인다 ' + await p.evaluate(OVFIT));
    await p.screenshot({ path: SHOTS + '4_dnext.png' });
    let db = await t.db(), sv = await t.saved();
    ok(db.learn[1] && db.learn[1][0] === 1 && Object.keys(db.learn[1]).length === 1 && sv.learn && sv.learn[1] && sv.learn[1][0] === 1 && !db.clear[1] && db.cards[g1.b[0]] === 1, '조각 1 이 저장됐다(별 · 깬 기록은 없음 · 그 결의 카드는 도감에)');
    ok(db.miss[missed.id] > 0 && db.miss[missed.id] < 1, `틀린 줄은 「자주 틀린 줄」에 남고(도전에서 먼저 나온다) 혼자 다시 맞히면 옅어진다: ${db.miss[missed.id]}`);
    // 여기까지 → 첫 화면에 「수련 1/4」, 2번 도장은 아직 잠김
    await tap('[data-k="home"]');
    v = await p.evaluate(() => ({ mode: SH.G.mode, rec: document.querySelector('[data-k="g1"] .rec').textContent, g2: document.querySelector('[data-k="g2"]').disabled, drill: SH.G.drill }));
    ok(v.mode === 'title' && /수련 1\/4/.test(v.rec) && v.g2 && v.drill === null, `첫 화면: ${v.rec} · 2번 도장은 아직 잠김`);
    // 다시 들어가면 끝낸 조각에 ✓, 「허수아비 수련」은 다음 조각으로
    await tap('[data-k="g1"]');
    v = await p.evaluate(() => [...document.querySelectorAll('#ovBody .pt')].map(e => (e.classList.contains('done') ? '+' : '-') + (/✓/.test(e.textContent) ? '✓' : '')).join(''));
    ok(v === '+✓---', `도장 앞 창: 끝낸 조각에 ✓ (${v})`);
    await tap('[data-k="dp2"]'); ok(/수련 3 \/ 4/.test(await t.ovTxt()) && has(await t.ovTxt(), B1[2].cut), '수련 고르기: 셋째 결을 바로 고를 수 있다');
    await tap('[data-k="close"]'); ok(await p.evaluate(() => document.querySelector('#ov').hidden && SH.G.mode === 'title'), '수련 앞 창을 닫으면 첫 화면');
    await tap('[data-k="g1"]'); await tap('[data-k="learn"]'); ok(/수련 2 \/ 4/.test(await t.ovTxt()), '「허수아비 수련」은 안 끝낸 첫 조각으로');
    await tap('[data-k="dgo"]');
    // 조각 2 · 3: 늘 맞힌다
    for (const part of [1, 2]) {
      const pl = CORE.drillPlan(1, part, 1); let k = 0;
      const o = await t.playOut(async (s, j) => { k++; ok(s.id === pl[j].id && s.teach === pl[j].teach && (s.teach ? s.glow === s.a && s.badge === '배우기' : s.glow === '' && s.badge === '다시') && s.hp === hp0 && s.pp === pp0 && s.on, `조각 ${part + 1} · ${j + 1}수: ${s.badge} ${s.id}`); });
      const rr = pl.filter(x => !x.teach).length; v = await p.evaluate(() => ({ lead: document.querySelector('#ovBody .lead').textContent, facts: document.querySelectorAll('#ovBody .facts li').length, h3: [...document.querySelectorAll('#ovBody h3')].map(e => e.textContent).join(' | '), kc: document.querySelectorAll('#ovBody .kc').length, ways: document.querySelectorAll('#ovBody .ways li').length, cuts: document.querySelectorAll('#ovBody .cuts li').length }));
      ok(o === 'dnext' && k === pl.length && v.lead === `빛 없이 한 번에 맞힌 줄 ${rr} / ${rr}` && v.facts === 0, `조각 ${part + 1} 끝: ${v.lead} · 헷갈린 줄 없음`);
      if (part === 1) ok(/다음 수련 3 \/ 4/.test(v.h3) && v.kc === 1, '조각 2 끝 창: 셋째 결의 카드');
      else { ok(/다음 수련 4 \/ 4: 섞어서/.test(v.h3) && v.kc === 0 && v.ways === 2 && v.cuts === 3 && /바꿔 내기/.test(await t.ovTxt()) && /18수/.test(await t.ovTxt()), `조각 3 끝 창: 섞어 수련의 하는 법(바꿔 내기 · 틀리면) + 지름길 셋 (${v.h3})`); ok(!(await p.evaluate(OVFIT)).length, '섞어 수련 앞 배치 ' + await p.evaluate(OVFIT)); await p.screenshot({ path: SHOTS + '5_mixcard.png' }); }
      await tap('[data-k="dgo"]');
    }
    // 조각 4: 섞어서
    s = await at(); ok(s.mix && s.badge === '섞어서' && s.glow === '' && s.active === s.slot && s.left === '남은 줄 18', `섞어서 시작: ${s.left} · 첫 줄의 결이 나와 있다`);
    const seen = new Set(); let swaps = 0, noteOk = true, shot = false;
    const o = await t.playOut(async (s, j) => {
      if (s.active !== s.slot) { swaps++; if (!(s.moves === '' && /결이 달라/.test(s.note) && /턴을 쓰지 않습니다/.test(s.note) && s.match === 1 && /^바꿔 내기/.test(s.guide))) noteOk = false; if (!shot) { shot = true; await p.screenshot({ path: SHOTS + '6_mix_swap.png' }); } return; }
      seen.add(s.id); ok(s.badge === '섞어서' && s.glow === '' && !s.teach && s.on && s.hp === hp0 && s.pp === pp0 && /빛나는 것 없이/.test(s.guide), `섞어서 ${s.id}: 빛 없이 · 체력 그대로`);
    });
    ok(o === 'end' && seen.size === 18 && swaps >= 3 && noteOk, `섞어서: 줄 ${seen.size} · 바꿔 내기 ${swaps}번(결이 다르면 기술 대신 안내 · 맞는 정령 표시)`);
    v = await p.evaluate(() => ({ h2: document.querySelector('#ovBody h2').textContent, lead: document.querySelector('#ovBody .lead').textContent, cuts: document.querySelectorAll('#ovBody .cuts li').length, stars: document.querySelectorAll('#ovBody .stars').length }));
    ok(v.h2 === '허수아비 수련 끝' && /빛 없이 한 번에 맞힌 줄 18 \/ 18/.test(v.lead) && v.cuts === 3 && v.stars === 0 && await t.keys() === 'go!,nextg,home', `수련 끝 창: ${v.lead} · 별 없음 · ${await t.keys()}`);
    await p.screenshot({ path: SHOTS + '7_end.png' });
    db = await t.db(); ok(Object.keys(db.learn[1]).length === 4 && db.guided === true && !db.clear[1] && g1.b.every(x => db.cards[x] === 1), '수련 넷이 모두 저장 · 도전의 따라 하기 화살표는 끈다 · 별 기록 없음 · 카드 셋은 도감에');
    // 다음 도장 단추 → 2번 도장의 앞 창
    await tap('[data-k="nextg"]'); ok(await p.evaluate(() => SH.G.ovId === 'intro' && /2번째 도장/.test(document.querySelector('#ovBody .over').textContent)) && await t.keys() === 'learn!,go,peek,close', '수련 끝 창의 다음 도장 단추는 그 도장의 앞 창으로');
    await tap('[data-k="close"]');
    v = await p.evaluate(() => ({ mode: SH.G.mode, rec: document.querySelector('[data-k="g1"] .rec').textContent, g2: document.querySelector('[data-k="g2"]').disabled, g3: document.querySelector('[data-k="g3"]').disabled }));
    ok(v.mode === 'title' && /따라 풂/.test(v.rec) && !v.g2 && v.g3, `첫 화면: 1번 「${v.rec}」 · 2번 도장이 열림 · 3번은 잠김`);
    await p.screenshot({ path: SHOTS + '8_title.png' });
    // 도전(혼자 풀기): 규칙은 예전 그대로 — 상대가 치고, 기술 횟수가 줄고, 빛이 없다
    await tap('[data-k="g1"]'); ok(await t.keys() === 'learn,go!,peek,close', '수련을 끝낸 도장의 앞 창: 첫 자리는 도전');
    await tap('[data-k="go"]'); ok(await p.evaluate(() => SH.G.ovId) === 'how' && /허수아비 수련/.test(await t.ovTxt()), '첫 도전 앞에는 놀이법(수련 이야기 한 줄 포함)'); await tap('#ovBody .row.end [data-act="close"]'); s = await at();
    ok(!s.drill && s.foe && s.foe !== '허수아비' && s.potChip && !s.basicOff && s.ppLab === 4 && s.glow === '' && s.badge === '' && await p.evaluate(() => SH.G.drill === null), `도전: 수련의 것이 남지 않는다 (${s.foe})`);
    ok(await p.evaluate(() => SH.G.guide === false && document.querySelector('#potN').textContent.startsWith(SH.G.run.pots + '개') && !!document.querySelector('[data-act="pot"] .ic svg')), '도전: 따라 하기 화살표 없음 · 회복약 수가 적혀 있다');
    const before = await p.evaluate(() => ({ pp: Object.values(SH.G.run.pp).reduce((a, x) => a + x, 0), hp: SH.G.B.foe.hp, me: SH.G.run.team.reduce((a, m) => a + m.hp, 0), k: SH.G.B.intent().k }));
    await t.hand(); const after = await p.evaluate(() => ({ pp: Object.values(SH.G.run.pp).reduce((a, x) => a + x, 0), hp: SH.G.B.foe ? SH.G.B.foe.hp : 0, me: SH.G.run.team.reduce((a, m) => a + m.hp, 0), right: SH.G.run.right + SH.G.run.helped }));
    ok(after.pp === before.pp - 1 && after.hp < before.hp && after.right === 1 && (before.k === 'hit' || before.k === 'big' ? after.me < before.me : true), `도전: 맞는 기술은 횟수를 쓰고 피해를 주며 상대는 제 차례에 친다: ${JSON.stringify([before, after])}`);
    // 쓰러지면 수련으로 돌아가는 길
    await p.evaluate(() => SH.test.finish(false)); ok(await t.keys() === 'learn,again!,home', `쓰러진 창(수련을 끝낸 사람): ${await t.keys()}`);
    await tap('[data-k="learn"]'); ok(await p.evaluate(() => SH.G.ovId) === 'dcard', '쓰러진 창의 「허수아비 수련」은 수련 앞 창으로'); await tap('[data-k="close"]'); ok(await p.evaluate(() => SH.G.mode === 'title'), '끝난 판 위의 수련 앞 창을 닫으면 첫 화면');
    ok(!t.err.length, '오류 없음(첫 도장 수련) ' + t.err.join(' | ')); await p.close();
  }

  // ---------- 2) 그만 · 도감 · 쓰러진 창(처음 온 사람) · 바로 가는 주소 · 예전 흐름 ----------
  {
    const t = await open(1024, 640), { p, tap } = t;
    await tap('[data-k="g1"]'); await tap('[data-k="learn"]'); await tap('[data-k="dgo"]');
    await tap('#hud [data-act="book"]'); let v = await p.evaluate(() => ({ ov: SH.G.ovId, kc: document.querySelectorAll('#ovBody .kc:not(.lock)').length, lock: document.querySelectorAll('#ovBody .kc.lock').length, txt: document.querySelector('#ovBody').textContent }));
    ok(v.ov === 'book' && v.kc === 3 && v.lock === 0 && !/도움 받음/.test(v.txt), `수련 중 도감: 그 도장의 카드 셋이 열려 있다(${v.kc})`); await tap('#ovBody [data-k="close"]');
    await t.hand(); await t.hand(); await tap('#hud [data-act="quit"]');
    ok(await p.evaluate(() => SH.G.ovId) === 'quit' && /수련을 그만둘까요/.test(await t.ovTxt()), '수련 중 그만: 물어본다'); await tap('[data-act="quitOk"]');
    const db = await t.db(); ok(await p.evaluate(() => SH.G.mode === 'title' && SH.G.drill === null) && !db.learn[1], '그만두면 첫 화면 · 그 조각은 남지 않는다');
    await p.evaluate(() => { SH.start(1); SH.test.finish(false); }); ok(await t.keys() === 'learn!,again,home', `쓰러진 창(수련을 안 끝낸 사람): 첫 자리는 허수아비 수련 (${await t.keys()})`);
    ok(!t.err.length, '오류 없음(그만 · 도감) ' + t.err.join(' | ')); await p.close();
    const u = await open(1024, 640, '&go=1&learn&part=3'); let s = await u.at(); ok(s.drill && s.mix && s.badge === '섞어서' && await u.p.evaluate(() => SH.G.drill.part === 3), '?go=1&learn&part=3 은 섞어 수련으로 바로'); await u.p.close();
    const u2 = await open(1024, 640, '&all&go=2&learn'); s = await u2.at(); ok(s.drill && !s.mix && s.teach && await u2.p.evaluate(() => SH.G.drill.id === 2 && SH.G.drill.part === 0), '?go=2&learn 은 2번 도장의 첫 수련으로 바로'); ok(!u2.err.length, '오류 없음(주소) ' + u2.err.join(' | ')); await u2.p.close();
    const o = await open(1024, 640, '&lv=2'); await o.tap('[data-k="g1"]');
    v = await o.p.evaluate(() => ({ old: SH.OLD, h2: document.querySelector('#ovBody h2').textContent, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), cuts: document.querySelectorAll('#ovBody .cuts').length }));
    ok(v.old && v.h2 === g1.n && v.ks === 'go,peek,close' && v.cuts === 0, `?lv=2 는 예전 도장 소개 창 그대로: ${v.ks}`);
    await o.tap('[data-k="go"]'); ok(await o.p.evaluate(() => SH.G.ovId) === 'how' && !/허수아비/.test(await o.ovTxt()), '?lv=2 의 놀이법에는 수련 이야기가 없다'); await o.tap('#ovBody .row.end [data-act="close"]');
    ok(await o.p.evaluate(() => SH.G.guide === true && !SH.G.B.drill), '?lv=2 의 첫 배틀은 따라 하는 연습판');
    await o.p.evaluate(() => SH.test.finish(false)); ok(await o.keys() === 'again!,home', `?lv=2 의 쓰러진 창은 예전 그대로: ${await o.keys()}`); await o.p.close();
  }

  // ---------- 3) 창 크기 넷: 수련 화면 · 창마다 배치 ----------
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844], [844, 390]]) {
    const t = await open(w, h, '&all'), { p, tap } = t, tag = `${w}×${h}`;
    const lay = async name => { const L = await p.evaluate(LAYOUT + '(null)'); ok(!L.out.length && !L.off.length && !L.spill.length && !L.small.length && !L.wide, `${tag} ${name}: 겹침 ${L.out.slice(0, 3)} · 화면 밖 ${L.off} · 넘침 ${L.spill.slice(0, 3)} · 작은 글자 ${L.small.slice(0, 3)}${L.wide ? ' · 가로 넘침' : ''}`); };
    const fit = async name => { const r = await p.evaluate(OVFIT); ok(!r.length, `${tag} ${name}: ${r.slice(0, 4).join(' / ')}`); };
    const dk = () => p.evaluate(() => { const e = document.querySelector('#obsBox .dk'), g = document.querySelector('#said .dg'), o = document.querySelector('#obsBox'), r = e.getBoundingClientRect(), R = o.getBoundingClientRect(), G = g.getBoundingClientRect(); return { f: parseFloat(getComputedStyle(e).fontSize), in: r.left >= R.left - 1 && r.right <= R.right + 1 && r.top >= R.top - 1, g: G.width > 100 && G.bottom <= innerHeight + 1 && G.right <= innerWidth + 1 && G.left >= -1, gf: parseFloat(getComputedStyle(g).fontSize) }; });
    for (const id of [1, 8]) {      // 셋짜리 도장과 넷짜리 도장
      await p.evaluate(id => SH.test.intro(id), id); await fit(`${id}번 도장 앞 창`);
      for (let part = 0; part < DATA.GYMS[id - 1].b.length; part++) { await p.evaluate(([id, part]) => SH.drillCard(id, part), [id, part]); await fit(`${id}번 도장 수련 ${part + 1} 앞 창`); }
      await p.evaluate(id => SH.drillCard(id, SH.partsOf(id) - 1), id); await fit(`${id}번 도장 섞어 수련 앞 창`);
    }
    await p.evaluate(() => SH.drillGo(1, 0)); await t.settle(); await lay('배우기'); let d = await dk(); ok(d.f >= 13.9 && d.in && d.g && d.gf >= 14.9, `${tag} 배우기: 딱지 · 안내 줄이 보인다 ${JSON.stringify(d)}`);
    if (w === 390 || w === 844) await p.screenshot({ path: SHOTS + `${w}_teach.png` });
    await t.hand(); await t.hand(); await lay('다시'); d = await dk(); ok(d.in && d.g, `${tag} 다시: 딱지 · 안내 줄`);
    const s = await t.at(); await tap(`.mv:not([data-m="${s.a}"])`); await fit('틀림 카드'); await tap('[data-k="close"]'); await lay('틀린 뒤');
    await t.playOut(); await fit('조각 끝 창'); if (w === 390) await p.screenshot({ path: SHOTS + '390_dnext.png' });
    await p.evaluate(() => SH.drillGo(8, 4)); await t.settle(); await lay('넷짜리 도장 섞어서');
    for (let i = 0; i < 40; i++) { const s = await t.at(); if (s.ov || s.active !== s.slot) break; await t.hand(); }
    const sw = await t.at(); ok(sw.active !== sw.slot && sw.match === 1, `${tag} 섞어서: 바꿔 내야 하는 줄에서 맞는 정령이 표시된다`); await lay('섞어서 · 바꿔 내기'); if (w === 844) await p.screenshot({ path: SHOTS + '844_mix_swap.png' });
    ok(await t.playOut() === 'end', `${tag} 넷짜리 도장 섞어서를 끝까지`); await fit('수련 끝 창');
    ok(!t.err.length, `${tag} 오류 없음 ` + t.err.join(' | ')); await p.close();
  }

  // ---------- 4) 컨트롤러: 방향만으로 모든 단추에 닿고, 첫 자리가 할 일에 놓인다 ----------
  {
    const t = await open(1280, 720, '', true), { p } = t; await p.evaluate(() => { window.__t += 20; PD.step(window.__t); });
    const see = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `컨트롤러 ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `컨트롤러 ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); };
    await t.tap('[data-k="g1"]'); await see('도장 앞 창', 8); ok(await t.cur() === 'learn', `도장 앞 창의 첫 자리는 허수아비 수련: ${await t.cur()}`);
    await t.press('A'); ok(await p.evaluate(() => SH.G.ovId) === 'dcard', 'A 로 수련 앞 창'); await see('수련 앞 창', 2); ok(await t.cur() === 'dgo', `수련 앞 창의 첫 자리는 수련 시작: ${await t.cur()}`);
    await t.press('A'); let s = await t.at(); ok(s.drill && s.teach, 'A 로 수련 시작'); await see('배우기 화면', 6);
    ok(await p.evaluate(() => { const e = document.querySelector('.padc'); return !!e && e.classList.contains('glow'); }), '배우기: 첫 자리가 빛나는 기술');
    await t.press('A'); s = await t.at(); ok(s.oi === 1 && s.teach, 'A 로 배운다 → 다음 줄');
    await t.press('A'); s = await t.at(); ok(s.oi === 2 && !s.teach && s.glow === '', '셋째 수는 빛 없이 다시'); await see('다시 화면', 6);
    ok(await t.playOut() === 'dnext', '조각 끝'); await see('조각 끝 창', 2); ok(await t.cur() === 'dgo', `조각 끝 창의 첫 자리는 이어서 수련: ${await t.cur()}`);
    await t.press('B'); ok(await p.evaluate(() => SH.G.mode === 'title' && document.querySelector('#ov').hidden), 'B 로 조각 끝 창을 닫으면 첫 화면');
    await p.evaluate(() => SH.drillGo(1, 3)); await t.settle();
    for (let i = 0; i < 30; i++) { const s = await t.at(); if (s.active !== s.slot) break; await t.hand(); }
    await see('섞어서 · 바꿔 내기 화면', 4); ok(await p.evaluate(() => { const e = document.querySelector('.padc'); return !!e && e.classList.contains('match'); }), '바꿔 내야 하면 첫 자리가 맞는 정령');
    await t.press('A'); s = await t.at(); ok(s.active === s.slot && s.on, 'A 로 바꿔 낸다');
    ok(await t.playOut() === 'end', '섞어서 끝'); await see('수련 끝 창', 3); ok(await t.cur() === 'go', `수련 끝 창의 첫 자리는 도전: ${await t.cur()}`);
    ok(!t.err.length, '오류 없음(컨트롤러) ' + t.err.join(' | ')); await p.close();
  }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
