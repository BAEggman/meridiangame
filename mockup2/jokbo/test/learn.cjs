// 따라 풀기 검사: node test/learn.cjs   (조각만: node test/learn.cjs 0,3)
// 0) 규칙: 차례 짜기(보여 준 족보는 곧바로 · 맞히면 도움이 한 칸 옅어지고 사이를 둠 · 틀리면 한 칸 돌아오고 곧바로 · 이름 뒤에 다른 줄 · 끝없이 돌지 않는 마개) · 손패에 이번 족보가 꼭 있는가 · 버리기 차례
// 1) 판 앞 창: 카드가 먼저 나오는가 · 처음 온 사람의 혼자 풀기는 예전 그대로인가
// 2) 따라 풀기가 다섯 판 모두 끝까지 도는가(창 크기 넷): 차례마다 도움이 정한 만큼만 보이는가 · 묻기 전에 이름이 새지 않는가 · 익힘 기록은 그대로인가
// 3) 틀림 · 딴 카드 · 버리기 · 그만두기   4) 따라 푼 뒤의 실전은 예전 규칙 그대로인가   5) 주소   6) 컨트롤러
const fs = require('fs'), path = require('path'), vm = require('vm'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
const UI = fs.readFileSync(__dirname + '/ui.cjs', 'utf8'), { WALK, AIM, BTN } = new Function(UI.slice(UI.indexOf('const WALK ='), UI.indexOf('(async () => {')) + '; return { WALK, AIM, BTN };')();      // 컨트롤러 검사는 ui.cjs 의 것을 그대로
const { STEP } = new Function(UI.slice(UI.indexOf('const STEP = `'), UI.indexOf('const drive =')) + '; return { STEP };')();      // 실전을 화면에서 두는 가상 손도
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const ONLY = (process.argv[2] || '').split(',').filter(Boolean), on = k => !ONLY.length || ONLY.includes('' + k);
const dots = k => '●'.repeat(k) + '○'.repeat(3 - k);

// ---------- 0) 규칙(묶은 페이지에서 자료 · 규칙만 꺼내 node 로 돌린다: PAGE 로 바꿔 끼운 페이지도 같은 검사를 받는다) ----------
const html = fs.readFileSync(file, 'utf8'), a0 = html.indexOf('/* 족보 품평회 — 자료.'), a1 = html.indexOf('</script>', a0);
const ctx = { console, module: undefined }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(html.slice(a0, a1), ctx);
const C = ctx.CORE, D = ctx.DATA, H = D.HANDS;
if (on(0)) {
  ok(C.LHELP === 3 && C.LGAP[1] === 1 && C.LGAP[0] === 2 && C.LCAP === 9 && C.LTRY === 3, '도움 세 칸 · 사이 하나 → 둘 · 마개 9 · 3');
  const want = { 1: ['tc1', 'dom', 'inc', 'lethal'], 2: ['di', 'tc4', 'comp', 'dup'], 3: ['rec', 'domep', 'sup', 'add'], 4: ['cis', 'trans', 'hw'], 5: ['criss', 'morgan', 'sexinf'] };
  let allSteps = 0;
  for (const a of [1, 2, 3, 4, 5]) {
    // 다 맞히는 사람
    const L = C.learnNew(a), seq = [];
    ok(L.ids.join() === want[a].join() && L.steps === L.ids.reduce((s, id) => s + 3 + H[id].lines.length, 0), `${a}판: 새 족보 ${L.ids} · 걸음 ${L.steps}`); allSteps += L.steps;
    for (let i = 0; i < 400; i++) { const x = C.learnNext(L); if (!x) break; seq.push({ id: x.id, help: x.help, named: x.named, line: x.line, toss: L.toss, live: L.ids.filter(id => !L.it[id].done).length, at: C.learnDone(L) }); C.learnMark(L, x.help >= 3 ? null : true); }
    ok(L.over && seq.length === L.steps && C.learnDone(L) === L.steps && L.tally.turns === L.steps && L.tally.wrong === 0 && L.tally.ask === L.steps - L.ids.length, `${a}판 다 맞히면 ${L.steps}차례에 끝난다 (${seq.length})`);
    ok(seq.every((s, i) => s.at === i), `${a}판: 걸음이 차례마다 하나씩 는다`);
    for (const id of L.ids) { const mine = seq.map((s, i) => Object.assign({ i }, s)).filter(s => s.id === id), names = mine.filter(s => !s.named), lines = mine.filter(s => s.named);
      ok(names.map(s => s.help).join() === '3,2,1,0', `${a}판 ${id}: 이름은 도움 3 → 2 → 1 → 0 (${names.map(s => s.help)})`);
      ok(lines.map(s => s.line).join() === H[id].lines.slice(1).map((_, k) => k + 1).join() && lines.every(s => s.i > names[3].i), `${a}판 ${id}: 이름 뒤에 다른 줄을 차례로 한 번씩 (${lines.map(s => s.line)})`);
      ok(names[1].i === names[0].i + 1, `${a}판 ${id}: 보여 준 다음 차례에 곧바로 묻는다`);
      ok(names[2].i - names[1].i - 1 >= 1 && names[3].i - names[2].i - 1 >= 2, `${a}판 ${id}: 맞힌 뒤에는 사이를 하나 → 둘 넘게 둔다 (${names[2].i - names[1].i - 1} · ${names[3].i - names[2].i - 1})`); }
    ok(seq.every((s, i) => !i || s.id !== seq[i - 1].id || seq[i - 1].help === 3 || seq[i - 1].live === 1), `${a}판: 같은 족보가 이어 나오는 것은 보여 준 바로 다음이거나 그것만 남았을 때뿐`);
    ok(seq.filter(s => s.toss).length === (a === 1 ? 1 : 0) && (a !== 1 || (seq.find(s => s.toss).id === 'dom' && seq.find(s => s.toss).help === 3)), `${a}판: 버리기를 해 보는 차례는 1판의 둘째 족보를 보여 줄 때 한 번`);
    // 손패: 씨앗 스물로 끝까지 — 이번 족보의 카드가 꼭 있고, 그것으로 판정하면 그 족보다
    let dealBad = 0, tossSeen = 0; const variants = {};
    for (let seed = 1; seed <= 20; seed++) { const run = C.newRun(a, seed * 7919); if (run.phase === 'shop') C.leave(run); const L2 = C.learnNew(a);
      for (let i = 0; i < 400; i++) { const x = C.learnNext(L2); if (!x) break; const d = C.learnDeal(run, x.id, x.n, L2.toss), B = run.B, hand = new Set(B.hand.map(c => c.u));
        const j = C.judge(d.cards, a); if (j.id !== x.id || d.cards.length !== d.want.length || B.hand.length !== 8 || new Set(B.hand.map(c => c.u)).size !== 8 || B.state !== 'play' || B.hands !== D.RULE.hands) dealBad++;
        (variants[x.id] = variants[x.id] || new Set()).add(d.cards.map(c => c.n).join('·'));
        if (L2.toss) { tossSeen++; const out = d.out.map(u => B.hand.find(c => c.u === u)), ns = new Set(d.cards.map(c => c.n));
          if (!d.held || hand.has(d.held) || B.draw[0].u !== d.held || B.discards !== 1 || C.canMake(B.hand, x.id) || d.out.length !== 2 || out.some(c => !c || d.want.includes(c.u)) || d.want.filter(u => hand.has(u)).length !== d.want.length - 1) dealBad++;
          if (out.some(c => c && ns.has(c.n)) && B.hand.filter(c => !d.want.includes(c.u) && !ns.has(c.n)).length >= 2) dealBad++;      // 버려 볼 두 장은 이번 족보의 눈금과 다른 것부터
          const r = C.discard(run, d.out); if (!r.ok || !B.hand.some(c => c.u === d.held) || !C.canMake(B.hand, x.id) || B.discards !== 0 || B.hand.length !== 8) dealBad++;
        } else if (d.held || d.out.length || B.discards !== 0 || d.want.some(u => !hand.has(u)) || !C.canMake(B.hand, x.id)) dealBad++;
        const call = x.help >= 3 ? 'first' : 'ok', res = C.play(run, d.want, call); if (!res.ok || res.j.id !== x.id || res.state !== 'play') dealBad++;      // 내도 심사가 끝나지 않는다(목표 · 내기 수가 없다)
        C.learnMark(L2, x.help >= 3 ? null : true); }
      if (!L2.over) dealBad++; }
    ok(!dealBad && tossSeen === (a === 1 ? 20 : 0), `${a}판 손패(씨앗 20): 이번 족보의 카드가 꼭 있고 버리기 차례는 버려야만 된다 (어긋남 ${dealBad})`);
    if (a === 1) ok(variants.dom.size === 4 && variants.tc1.size >= 4 && variants.inc.size === 4 && variants.lethal.size === 4, `1판: 같은 비를 다른 눈금으로도 낸다 (3 : 1 = ${[...variants.dom].join(' / ')})`);
    if (a === 4) ok(variants.cis.size === 3 && variants.hw.size === 4, `4판: 연관 셋 · 집단 넷 꼴 (${[...variants.hw].join(' / ')})`);
  }
  ok(allSteps === 105, `다섯 판 걸음 모두 105 (${allSteps})`);
  // 틀림: 도움이 한 칸 돌아오고 곧바로 다시
  for (const at of [2, 1, 0]) { const L = C.learnNew(3); let x, guard = 0;
    for (;;) { x = C.learnNext(L); if (!x.named && x.help === at && x.id === 'rec') break; C.learnMark(L, x.help >= 3 ? null : true); if (++guard > 200) break; }
    const turn = L.turn; C.learnMark(L, false); const y = C.learnNext(L);
    ok(y.id === 'rec' && y.help === at + 1 && L.turn === turn + 1 && L.it.rec.wrong === 1 && L.tally.wrong === 1, `도움 ${at} 에서 틀리면 ${at + 1} 로 돌아와 곧바로 다시 (${y.id} ${y.help})`);
    C.learnMark(L, y.help >= 3 ? null : true); const z = C.learnNext(L);
    ok(at === 2 ? z.id === 'rec' && z.help === 2 : L.it.rec.help === at, `도움 ${at}: 돌아온 도움으로 맞히면 다시 ${at} (${L.it.rec.help})`); }
  { const L = C.learnNew(2); let x, guard = 0; for (;;) { x = C.learnNext(L); if (x.named && x.id === 'di') break; C.learnMark(L, x.help >= 3 ? null : true); if (++guard > 200) break; }
    C.learnMark(L, false); let y = C.learnNext(L); ok(y.id === 'di' && y.line === 1 && y.named, '다른 줄을 틀리면 같은 줄이 곧바로 다시');
    C.learnMark(L, false); y = C.learnNext(L); ok(y.id === 'di' && y.line === 1, '두 번 틀려도 같은 줄');
    C.learnMark(L, false); ok(L.it.di.line === 2 && !L.it.di.done && L.it.di.tries === 0, '세 번 틀린 줄은 붙잡아 두지 않고 다음 줄로'); }
  { const L = C.learnNew(1); let turns = 0; for (; turns < 2000; turns++) { const x = C.learnNext(L); if (!x) break; C.learnMark(L, x.help >= 3 ? null : false); }      // 늘 틀리는 사람
    ok(L.over && L.ids.every(id => L.it[id].weak && L.it[id].done) && turns <= L.ids.length * (C.LCAP + 1) + 4 * C.LTRY, `늘 틀려도 끝난다: ${turns}차례 · 이름은 「아직 도움이 필요」로 넘긴다`);
    ok(L.ids.every(id => L.it[id].n >= C.LCAP), '이름은 아홉 번 나온 뒤에야 넘긴다'); }
  { let seed = 11, worst = 0, odd = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;      // 가끔 틀리는 사람 1,500판
    for (const p of [.9, .7, .5]) for (const a of [1, 2, 3, 4, 5]) for (let k = 0; k < 100; k++) { const L = C.learnNew(a); let i = 0, last = -1;
      for (; i < 3000; i++) { const x = C.learnNext(L); if (!x) break; const was = x.help, named = x.named, r = x.help >= 3 ? null : rnd() < p; C.learnMark(L, r);
        if (!named && r === true && was > 0 && x.help !== was - 1) odd++; if (!named && r === false && !x.named && x.help !== Math.min(3, was + 1)) odd++; if (r === false && !x.named && !x.hot) odd++; if (C.learnDone(L) > L.steps) odd++; last = i; }
      if (!L.over || L.tally.ask !== L.tally.right + L.tally.wrong || C.learnDone(L) !== L.steps) odd++; worst = Math.max(worst, L.tally.turns); }
    ok(!odd && worst <= 62, `가끔 틀리는 사람 1,500판: 모두 끝나고 가장 긴 판 ${worst}차례 (어긋남 ${odd})`); }      // 늘 틀려도 4 × (9 + 1) + 다른 줄 × 3 을 넘지 못한다
  ok(Object.keys(H).filter(id => id !== 'none').every(id => H[id].lines.length >= 2 && H[id].card.short && H[id].card.rows.length >= 2 && H[id].cls.length >= 2), '족보마다 부르는 줄 둘 넘게 · 지름길 · 비교표 · 무리 이름(도움의 재료)');
}

// ---------- 화면 ----------
// 배치: 가로로 안 넘친다 · 단추끼리 안 덮는다 · 넓은 화면은 단추가 창 안 · 물음의 보기 셋이 가려지지 않는다 · 도움 글이 작지 않다
const FIT = `(() => { const out = [], R = e => e.getBoundingClientRect(), W = innerWidth, Hh = innerHeight, k = b => b.dataset.k || b.id || b.className, ov = !document.querySelector('#ov').hidden, wide = innerWidth >= 760;
  if (document.documentElement.scrollWidth > W + 1) out.push('문서가 가로로 넘침');
  const r0 = ov ? document.querySelector('#ovBody') : JB.G.mode === 'title' ? document.querySelector('#scrTitle') : JB.G.call ? document.querySelector('#call') : document.querySelector('#scrGame'), bs = [...r0.querySelectorAll('button')].filter(b => b.offsetParent), rs = bs.map(R);
  const rolls = e => { for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) return true; } return false; };
  bs.forEach((b, i) => { const r = rs[i]; if (r.right > W + 1 || r.left < -1) out.push(k(b) + ' 창 옆'); if ((ov ? b.closest('.row.end') : JB.G.mode === 'title' ? !rolls(b) : wide && !b.closest('#table')) && (r.top < -1 || r.bottom > Hh + 1)) out.push(k(b) + ' 창 밖 ' + Math.round(r.bottom)); });
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = rs[i], c = rs[j], ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 3 && oy > 3 && !bs[i].contains(bs[j]) && !bs[j].contains(bs[i])) out.push(k(bs[i]) + '×' + k(bs[j])); }
  if (ov) return out;
  if (JB.G.mode === 'play') { const side = R(document.querySelector('#side')), hand = [...document.querySelectorAll('#hand .card')].map(R); if (wide && hand.some(r => r.left < side.right - 1 || r.right > W + 1)) out.push('손패가 족보표를 덮거나 창 밖');
    const said = document.querySelector('#said p'); if (said && parseFloat(getComputedStyle(said).fontSize) < 14.9) out.push('할 일 글이 작음'); }
  const call = document.querySelector('#call'); if (JB.G.call && !call.hidden) { const c = R(call), scr = call.scrollHeight - call.clientHeight;
    if (wide && scr > 2) out.push('물음 창이 굴러감 ' + scr); if (c.right > W + 1) out.push('물음 창이 창 옆');
    for (const e of call.querySelectorAll('.opt, .big')) { const r = R(e); if (wide && (r.bottom > c.bottom + 1 || r.top < c.top - 1 || r.bottom > Hh + 1)) out.push('보기가 가려짐'); }
    for (const e of call.querySelectorAll('.q, .opt, .aid .short, .aid td, .aid .cls li, .res p')) if (e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 14.9) out.push('물음 글이 작음 ' + e.className);
    const dia = call.querySelector('.aid svg'); if (dia) { const r = R(dia); if (r.height < 90 || r.right > W + 1 || r.bottom > c.bottom + 1) out.push('도해가 작거나 잘림 ' + Math.round(r.height)); for (const o of call.querySelectorAll('.opt')) { const q = R(o), ox = Math.min(q.right, r.right) - Math.max(q.left, r.left), oy = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top); if (ox > 2 && oy > 2) out.push('도해가 보기를 덮음'); } } }
  return out; })()`;
// 지금 차례와 화면에 보이는 것
const SEE = `(() => { const G = JB.G, L = G.L, q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)], t = e => e ? e.textContent.trim() : '', vis = e => !!e && !e.hidden && !!e.offsetParent;
  if (!L) return { L: false, ov: q('#ov').hidden ? '' : G.ovId, mode: G.mode };
  const x = L.cur ? L.it[L.cur] : null, D = L.deal, row = x ? q('#table .tr[data-id="' + x.id + '"]') : null, call = G.call && !q('#call').hidden;
  return { L: true, over: L.over, ov: q('#ov').hidden ? '' : G.ovId, turn: L.turn, id: x && x.id, help: x && x.help, named: x && x.named, line: x && x.line, n: x && x.n, held: D && D.held, want: D && D.want, out: D && D.out, nums: D ? D.cards.map(c => c.n + (c.g ? ' ' + c.g : c.s ? ' ' + c.s + (c.p ? '●' : '○') : '')).join(' · ') : '', aim: L.aim, done: JB.CORE.learnDone(L), steps: L.steps, tally: Object.assign({}, L.tally), note: L.note || '',
    said: t(q('#said')), saidCls: q('#said p') ? q('#said p').className : '', coach: qa('#hand .card.coach').map(e => +e.dataset.u).sort((a, b) => a - b), coachBtn: qa('#acts .coach').map(e => e.dataset.act).join(),
    cur: row ? row.classList.contains('cur') : false, rowNm: t(row && row.querySelector('.nm')), rowLd: t(row && row.querySelector('.ld')), rows: qa('#table .tr').map(e => e.dataset.id + ':' + t(e.querySelector('.nm')) + ':' + t(e.querySelector('.ld'))),
    where: t(q('#where')), meter: t(q('#goal span')), meterNow: +q('#goal').getAttribute('aria-valuenow'), meterMax: +q('#goal').getAttribute('aria-valuemax'), hands: vis(q('#hands')), discs: vis(q('#discs')), money: vis(q('#money')), helpers: vis(q('#helpers')), peek: vis(q('[data-act="peek"]')), learnAttr: document.body.dataset.learn,
    handN: qa('#hand .card').length, canMake: x ? JB.CORE.canMake(G.run.B.hand, x.id) : false, discards: G.run.B.discards, playOff: q('[data-act="play"]').disabled, discOff: q('[data-act="discard"]').disabled,
    pvName: t(q('.pv .name')), pvDia: !!q('.pvR .dia'), pvVeil: !!q('.pvR .veil'), pvRatio: t(q('.pv .ratio')),
    call: call ? { i: G.call.i, id: G.call.id, a: G.call.line.a, q: G.call.line.q, over: t(q('#call .over')), qText: t(q('#call .q')), opts: qa('#call .opt').map(t), cls: q('#call .callIn').className, aid: q('#call .aid') ? q('#call .aid').className : '', aidText: t(q('#call .aid')), svg: !!q('#call .aid svg'), rect: qa('#call .aid svg rect').length, clsN: qa('#call .aid .cls li').length, short: t(q('#call .aid .short')), rows: qa('#call .aid table tr').length, aidLv: G.call.aid ? G.call.aid.lv : -1 } : null,
    mem: Object.keys(JB.db().mem).length, dex: Object.keys(JB.db().dex).length, save: !!JB.db().save, learn: JSON.stringify(JB.db().learn), clear: JSON.stringify(JB.db().clear) }; })()`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.db && !sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('jokbo.v1', JSON.stringify(o.db)); } }, o);
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.JB && document.querySelector("#antes li")');
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('못 누름 ' + s); e.click(); }, s);
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const see = () => p.evaluate(SEE), fit = async name => { const f = await p.evaluate(FIT); ok(!f.length, `${w}×${h} ${name}: ${f.slice(0, 5).join(' / ')}`); };
    const card = u => p.evaluate(u => { const e = document.querySelector(`#hand .card[data-u="${u}"]`); if (!e) throw new Error('카드 없음 ' + u); e.click(); }, u);
    const play = () => p.evaluate(() => { document.querySelector('[data-act="play"]').click(); });
    const turned = t0 => p.waitForFunction(t0 => !JB.G.busy && !JB.G.call && JB.G.L && (JB.G.L.over || JB.G.L.turn > t0), t0);      // 낸 것이 다 끝나고 다음 차례가 됐다
    const answer = right => p.evaluate(right => { const C = JB.G.call, k = C.opts.findIndex(x => (x === C.line.a) === right); document.querySelector(`[data-act="ans"][data-i="${k}"]`).click(); }, right);
    const callOpen = () => p.waitForFunction('JB.G.call && !document.querySelector("#call").hidden');
    // 지금 차례를 화면에서 한다: (버리기 차례면 버리고) 이번 족보의 카드를 눌러 내고, 물으면 right 대로 답한다
    const turn = async right => { let s = await see(); const t0 = s.turn;
      if (s.held) { for (const u of s.out) await card(u); await tap('[data-act="discard"]'); s = await see(); }
      for (const u of s.want) await card(u); await play();
      if (s.help < 3) { await callOpen(); await answer(right !== false); if (right === false) { await p.waitForFunction('JB.G.call && JB.G.call.wrong'); await tap('[data-act="callGo"]'); } }
      await turned(t0); return s; };
    return { p, err, tap, press, see, fit, card, play, turned, answer, callOpen, turn, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }), ov: () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : JB.G.ovId) };
  };
  const SIZES = [[1280, 720], [1024, 640], [390, 844], [844, 390]];

  // ---------- 1) 판 앞 창 ----------
  if (on(1)) for (const [w, h] of SIZES) { const t = await open(w, h), { p, tap, ov } = t, tag = `${w}×${h}`;
    ok(await p.evaluate(() => !JB.OLD && document.querySelectorAll('.ante:not(:disabled)').length === 1), `${tag} 첫 화면: 1판만 열림`); await t.fit('첫 화면');
    await tap('[data-id="1"]');
    const v = await p.evaluate(() => { const q = s => document.querySelector(s), b = k => q(`#ovBody [data-k="${k}"]`); return { id: JB.G.ovId, h2: q('#ovBody h2').textContent, ins: document.querySelectorAll('.v-intro .ins').length, names: [...document.querySelectorAll('.v-intro .ins h4 b')].map(e => e.textContent).join(), ways: document.querySelectorAll('.ways li').length, waysT: q('.ways').textContent, learn: b('learn') && b('learn').className, go: b('go') && b('go').className + '|' + b('go').textContent, close: !!b('close'), resume: !!b('resume'), order: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join() }; });
    ok(v.id === 'intro' && v.h2 === '먼저 보는 카드' && v.ins === 4 && /검정교배,완전 우성,불완전 우성 · 공우성,우성 치사/.test(v.names), `${tag} 판을 누르면 그 판의 카드 넷이 먼저 나온다 ` + JSON.stringify(v).slice(0, 160));
    ok(v.ways === 2 && /20번쯤/.test(v.waysT) && /●●●/.test(v.waysT) && /목표 260 → 360 → 460/.test(v.waysT) && /짝 심사관/.test(v.waysT), `${tag} 두 길의 설명: 따라 풀기(20번쯤 · 도움 ●●●) · 혼자 풀기(목표 · 으뜸 심사)`);
    ok(v.learn === 'big' && v.go === 'btn|혼자 풀기' && v.close && !v.resume && v.order === 'learn,go,close', `${tag} 단추: 따라 풀기(처음이면 큰 단추) · 혼자 풀기 · 닫기 ` + v.order); await t.fit('판 앞 창');
    const sticky = await p.evaluate(() => { const o = document.querySelector('#ovBody'), r = document.querySelector('#ovBody .row.end').getBoundingClientRect(), b = o.getBoundingClientRect(); return { scroll: o.scrollHeight > o.clientHeight + 4, in: r.bottom <= b.bottom + 1 && r.top >= b.top }; });
    ok(sticky.scroll && sticky.in, `${tag} 카드가 길어 굴려도 단추 줄은 보인다 ` + JSON.stringify(sticky));
    await tap('#ovBody [data-act="close"]'); ok(await ov() === '' && await p.evaluate(() => JB.G.mode === 'title'), `${tag} 닫으면 첫 화면`);
    if (w === 1280) { await tap('[data-id="1"]'); await tap('#ovBody [data-act="learn"]'); ok(await ov() === 'how', '처음 온 사람이 따라 풀기를 눌러도 놀이법부터'); await tap('#ovBody [data-act="close"]');
      const k = await t.see(); ok(k.L && k.turn === 0 && k.id === 'tc1' && k.help === 3 && k.coach.length === 2 && await p.evaluate(() => JB.db().how === true), '놀이법을 닫으면 따라 풀기 첫 차례(1 : 1 을 보여 준다) ' + k.said.slice(0, 40)); await t.fit('첫 차례'); }
    if (w === 1024) {      // 처음 온 사람이 혼자 풀기를 고르면 예전 그대로: 놀이법 → 길잡이 ① 3 과 1
      await tap('[data-id="1"]'); await tap('#ovBody [data-act="go"]'); ok(await ov() === 'how' && await p.evaluate(() => /따라 풀기 · 혼자 풀기/.test(document.querySelector('.steps').textContent)), '처음에는 놀이법(따라 풀기 · 혼자 풀기 한 줄이 붙음)'); await tap('#ovBody [data-act="close"]');
      const g = await p.evaluate(() => ({ L: JB.G.L, learn: document.body.dataset.learn, coach: [...document.querySelectorAll('#hand .card.coach b.num')].map(e => +e.textContent).sort().join(), hands: JB.G.run.B.hands, disc: JB.G.run.B.discards, goal: JB.G.run.B.goal, helpers: !!document.querySelector('#helpers').offsetParent, said: document.querySelector('#said').textContent }));
      ok(g.L === null && !g.learn && g.coach === '1,3' && g.hands === 4 && g.disc === 3 && g.goal === 260 && g.helpers && /①/.test(g.said), '혼자 풀기: 내기 4 · 버리기 3 · 목표 260 · 길잡이 ① ' + JSON.stringify(g).slice(0, 200));
      await tap('[data-act="quit"]'); ok(await ov() === 'quit' && await p.evaluate(() => /저장되어/.test(document.querySelector('#ovBody').textContent)), '실전의 그만: 저장 안내 그대로'); await tap('[data-act="quitOk"]');
      await tap('[data-id="1"]'); const s = await p.evaluate(() => [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k + ':' + e.className + ':' + e.textContent).join(' | '));
      ok(/^learn:btn:따라 풀기 \| resume:big:이어 하기 \| go:btn:혼자 풀기 · 처음부터 \| close/.test(s), '하던 판이 있으면: 따라 풀기 · 이어 하기(큰 단추) · 혼자 풀기 · 처음부터 — ' + s); await t.fit('판 앞 창(하던 판)');
      await tap('#ovBody [data-act="learn"]'); const k = await t.see(); ok(k.L && k.save && await p.evaluate(() => JB.db().save.ante === 1 && !!JB.db().save.B), '하던 판을 둔 채 따라 풀기를 해도 하던 판은 그대로 남는다');
      await t.turn(true); ok(await p.evaluate(() => !!JB.db().save && JB.db().save !== JB.G.run), '따라 풀기의 내기는 하던 판을 덮어쓰지 않는다'); }
    ok(!t.err.length, tag + ' 오류 ' + t.err.slice(0, 2)); await p.close(); }

  // ---------- 2) 따라 풀기 다섯 판 · 창 크기 넷 ----------
  if (on(2)) for (const [w, h] of SIZES) for (const a of [1, 2, 3, 4, 5]) { const t = await open(w, h, '&all', { db: { how: true } }), { p, tap } = t, tag = `${w}×${h} ${a}판`;
    await tap(`[data-id="${a}"]`); await tap('#ovBody [data-act="learn"]');
    let s = await t.see(); const ids = Object.keys(H).filter(id => id !== 'none' && H[id].ante === a), steps = s.steps, bads = [], chk = (c, m) => { if (!c) bads.push(m); }, fitSeen = {}, order = [];
    ok(s.L && s.turn === 0 && s.learnAttr === '1' && /따라 풀기/.test(s.where) && s.meter === `익힌 족보 0 / ${ids.length}` && s.meterMax === steps && !s.hands && !s.money && !s.helpers && !s.peek && s.handN === 8, `${tag}: 목표 · 내기 수 · 돈 · 도우미 · 이름 보기 없이 손패 여덟 장 ` + JSON.stringify({ where: s.where, meter: s.meter, hands: s.hands, money: s.money, helpers: s.helpers }));
    for (let i = 0; i < 120 && s.L && !s.over; i++) { const kind = s.held ? 'toss' : s.named ? 'line' : 'h' + s.help, rt = await p.evaluate(id => ({ r: document.querySelector(`#table .tr[data-id="${id}"] .rt`).textContent, name: JB.DATA.HANDS[id].n.replace(/\^(.)/g, '$1').replace(/_(\d)/g, '$1'), cls: JB.DATA.HANDS[id].cls.length + (JB.DATA.HANDS[id].dead ? 1 : 0), rows: JB.DATA.HANDS[id].card.rows.length, short: JB.DATA.HANDS[id].card.short.replace(/\^(.)/g, '$1').replace(/_(\d)/g, '$1'), lines: JB.DATA.HANDS[id].lines.length }), s.id), T = `${i} ${s.id} ${kind}`;
      order.push(s.id + ':' + kind);
      chk(s.cur && s.saidCls === 'coachT' && s.said.includes(rt.r) && s.meterNow === s.done && s.meter === `익힌 족보 ${s.rows.filter(r => /:익힘$/.test(r)).length} / ${ids.length}`, T + ' 머리줄 · 할 일 · 족보표의 지금 줄 ' + s.said.slice(0, 40));
      chk(s.rowLd === (s.named ? '이름 ✓' : s.n ? dots(s.help) : '새것') && (s.rowNm === '?') === !(s.named || s.help === 3), T + ` 족보표: 「${s.rowNm}」 「${s.rowLd}」`);
      chk(s.canMake === !s.held && s.discs === !!s.held && s.discards === (s.held ? 1 : 0) && s.playOff && s.discOff, T + ' 손패로 이번 족보를 만들 수 있다(버리기 차례만 빼고)');
      if (!fitSeen[kind]) await t.fit(`${a}판 ${kind} 손패`);
      if (s.held) { chk(/없습니다/.test(s.said) && /버리기/.test(s.said) && s.coach.join() === s.out.slice().sort((x, y) => x - y).join() && !s.coachBtn, T + ' 버려 볼 두 장에 화살표 ' + s.said.slice(0, 50));
        for (const u of s.out) await t.card(u); let d = await t.see(); chk(d.coachBtn === 'discard' && !d.coach.length && !d.discOff, T + ' 두 장을 고르면 버리기에 화살표');
        await tap('[data-act="discard"]'); d = await t.see(); chk(!d.held && d.canMake && d.discards === 0 && !d.discs && d.handN === 8 && d.turn === s.turn, T + ' 버리면 모자란 한 장이 온다'); s = d; }
      if (s.help === 3) chk(/새 족보|다시 보기/.test(s.said) && s.said.includes(s.nums) && s.coach.join() === s.want.slice().sort((x, y) => x - y).join(), T + ' 보여 주기: 낼 카드에 화살표 ' + s.said.slice(0, 50));
      else chk(!s.coach.length && !s.coachBtn && (s.named ? /다른 줄/.test(s.said) && s.said.includes(`(${s.line} / ${rt.lines - 1})`) : s.said.includes('도움 ' + dots(s.help)) && (s.help === 2 ? s.said.includes(s.nums) && /도해를 보면서/.test(s.said) : /찾아 내세요/.test(s.said) && (s.help === 1 ? /지름길 한 줄만/.test(s.said) : /도움 없이/.test(s.said)))), T + ' 할 일 글이 도움만큼만 알려 준다 ' + s.said.slice(0, 70));
      for (const u of s.want) await t.card(u);
      let v = await t.see();
      if (s.help === 3) chk(v.pvName.includes(rt.name) && (s.n ? true : /처음 보는 족보/.test(v.pvName)) && v.pvDia && v.coachBtn === 'play' && v.said.includes(rt.name) && /지름길/.test(v.said), T + ' 보여 주기: 미리 보기에 이름 · 도해 · 지름길 ' + v.pvName);
      else if (s.named) chk(v.pvName.includes(rt.name) && !/처음 보는/.test(v.pvName) && v.pvDia && !v.pvVeil && !v.coachBtn, T + ' 이름을 익힌 족보는 미리 보기에 이름 · 도해가 나온다 ' + v.pvName);
      else chk(!v.pvName.includes(rt.name) && /\?/.test(v.pvName) && !v.pvDia && v.pvVeil && !v.said.includes(rt.name), T + ' 묻기 전에는 미리 보기 · 할 일 글에 이름이 없다 ' + v.pvName);
      if (!fitSeen[kind]) await t.fit(`${a}판 ${kind} 고름`);
      await t.play();
      if (s.help < 3) { await t.callOpen(); const c = (await t.see()).call;
        chk(c.id === s.id && c.i === (s.named ? s.line : 0) && c.opts.length === 3 && c.opts.filter(o => o.replace(/^\d/, '') === c.a.replace(/\^(.)/g, '$1').replace(/_(\d)/g, '$1')).length === 1, T + ` 물음: ${s.named ? '다른 줄 ' + s.line : '이름'} · 보기 셋 ` + c.opts.join('|'));
        if (s.named) chk(/다른 줄/.test(c.over) && /카드를 펴 놓고/.test(c.over) && / ac$/.test(c.cls) && / c$/.test(c.aid) && c.rows === rt.rows && c.short.includes(rt.short) && !c.svg && c.aidLv === 2, T + ' 다른 줄: 카드(지름길 + 비교표)를 펴 놓고 ' + c.over);
        else if (s.help === 2) chk(c.over.includes('도움 ' + dots(2)) && / ad$/.test(c.cls) && c.svg && c.rect >= 2 && c.clsN === rt.cls && !c.short && !c.rows && !c.aidText.includes(rt.name) && c.aidLv === 2, T + ' 도움 2: 교배 도해 + 무리 이름(족보 이름은 없다) ' + c.over);
        else if (s.help === 1) chk(c.over.includes('도움 ' + dots(1)) && / as$/.test(c.cls) && c.short.includes(rt.short) && !c.svg && !c.rows && !c.clsN && c.aidLv === 1, T + ' 도움 1: 지름길 한 줄만 ' + c.over);
        else chk(c.over.includes('도움 ' + dots(0)) && /실전과 같습니다/.test(c.over) && !c.aid && !c.aidText && c.aidLv === 0, T + ' 도움 0: 아무것도 없다 ' + c.over);
        if (!fitSeen[kind]) await t.fit(`${a}판 ${kind} 물음`);
        await t.answer(true); }
      fitSeen[kind] = 1; await t.turned(s.turn); const z = await t.see();
      chk(z.mem === 0 && z.dex === (z.over ? ids.length : 0) && !z.save && z.clear === '{}', T + ' 익힘 기록 · 도감 · 하던 판 · 별은 그대로');
      if (!z.over) { chk(z.turn === s.turn + 1 && z.done === s.done + 1, T + ' 한 걸음'); if (s.help === 3) chk(z.id === s.id && z.help === 2, T + ' 보여 준 족보를 곧바로 묻는다'); else chk(/옅어집니다|도움 없이 맞혔습니다|다른 줄 \d|익힘/.test(z.note), T + ' 알림: ' + z.note); }
      s = z; }
    ok(!bads.length, `${tag}: 차례마다 도움이 정한 만큼만 보인다 (${order.length}차례)` + (bads.length ? ' — ' + bads.slice(0, 4).join(' // ') : ''));
    ok(order.length === steps && s.over && s.ov === 'end' && s.tally.turns === steps && s.tally.wrong === 0 && s.tally.ask === steps - ids.length && s.tally.aim === 0, `${tag}: 다 맞히면 ${steps}차례에 끝 (${order.length})`);
    const e = await p.evaluate(() => { const q = s => document.querySelector(s); return { h2: q('#ovBody h2').textContent, lead: q('#ovBody .lead').textContent, ins: document.querySelectorAll('.v-end .ins').length, btn: [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k + ':' + x.dataset.act + ':' + x.className).join(' '), weak: !!q('.v-end .weak'), learn: JB.db().learn, clear: JB.db().clear, dex: Object.keys(JB.db().dex).sort().join(), guided: !!JB.db().guided, mem: Object.keys(JB.db().mem).length }; });
    ok(e.h2 === '따라 풀기 끝' && e.lead.includes(`낸 횟수 ${steps} · 물음 ${steps - ids.length} · 맞힘 ${steps - ids.length} · 틀림 0 · 한 번도 안 틀린 족보 ${ids.length} / ${ids.length}`) && !e.weak && e.ins === ids.length, `${tag} 끝 창: ${e.lead}`);
    ok(e.btn === `solo:go:big${a < 5 ? ' nextS:ante:btn' : ''} home:home:btn` && e.learn[a] === 1 && !e.clear[a] && e.dex === ids.slice().sort().join() && e.mem === 0 && e.guided === (a === 1), `${tag} 끝: 「따라 풂」만 남고 별 · 익힘 기록은 없다 · 카드 ${ids.length}장 · ${e.btn}`); await t.fit(`${a}판 끝 창`);
    if (a === 1 && w === 1024) ok(order.join(' ') === 'tc1:h3 tc1:h2 dom:toss dom:h2 tc1:h1 dom:h1 inc:h3 inc:h2 tc1:h0 dom:h0 inc:h1 lethal:h3 lethal:h2 inc:h0 lethal:h1 tc1:line dom:line lethal:h0 inc:line lethal:line', '1판의 차례: ' + order.join(' '));
    if (w === 1024 && a < 5) { await tap('#ovBody [data-k="nextS"]'); ok(await t.ov() === 'intro' && await p.evaluate(a => document.querySelector('#ovBody .over').textContent.startsWith((a + 1) + '판'), a), `${tag} 다음 판 단추는 그 판의 카드부터`); await tap('#ovBody [data-act="close"]'); ok(await p.evaluate(() => JB.G.mode === 'title' && !JB.G.L && !document.body.dataset.learn), `${tag} 끝난 판 위에서 닫으면 첫 화면`); }
    else await tap('#ovBody [data-k="home"]');
    const ti = await p.evaluate(a => ({ rec: document.querySelector(`.ante[data-id="${a}"] .rec`).textContent, lrn: !!document.querySelector(`.ante[data-id="${a}"] .lrn`), next: a < 5 ? !document.querySelector(`.ante[data-id="${a + 1}"]`).disabled : true }), a);
    ok(ti.lrn && ti.rec === '따라 풂' && ti.next, `${tag} 첫 화면: 「따라 풂」 · 다음 판이 열림`);
    if (a === 2 && w === 1024) { await p.goto('file://' + file + '?fast=1'); await p.waitForFunction('window.JB && document.querySelector("#antes li")'); const op = await p.evaluate(() => [...document.querySelectorAll('.ante')].map(e => e.disabled ? 0 : 1).join('')); ok(op === '11100', '따라 푼 2판과 그 앞뒤 판이 열려 있다(?all 없이) ' + op);
      await tap('[data-id="2"]'); ok(await p.evaluate(() => { const b = k => document.querySelector(`#ovBody [data-k="${k}"]`); return b('learn').className === 'btn' && b('go').className === 'big'; }), '따라 푼 판의 판 앞 창은 혼자 풀기가 큰 단추'); }
    ok(!t.err.length, tag + ' 오류 ' + t.err.slice(0, 2)); await p.close(); }

  // ---------- 3) 틀림 · 딴 카드 · 버리기 · 그만두기 ----------
  if (on(3)) { const t = await open(1024, 640, '&all', { db: { how: true } }), { p, tap } = t; await tap('[data-id="3"]'); await tap('#ovBody [data-act="learn"]');
    let s = await t.turn(true); s = await t.see(); ok(s.id === 'rec' && s.help === 2, '9 : 3 : 4 를 보여 준 다음 차례');
    // 딴 카드를 내면 차례는 그대로, 낼 카드에 화살표
    const other = await p.evaluate(() => { const B = JB.G.run.B, L = JB.G.L; return B.hand.filter(c => !L.deal.want.includes(c.u)).slice(0, 1).map(c => c.u); });
    await t.card(other[0]); await t.play(); let v = await t.see();
    ok(v.turn === s.turn && v.aim === 1 && v.tally.aim === 1 && /고른 카드는/.test(v.said) && /화살표/.test(v.said) && v.coach.join() === s.want.slice().sort((x, y) => x - y).join() && !v.call, '이번 족보가 아닌 것을 내면 차례는 그대로 · 낼 카드에 화살표 — ' + v.said.slice(0, 60));
    await t.card(other[0]); for (const u of s.want) await t.card(u); v = await t.see(); ok(v.coachBtn === 'play' && /내기/.test(v.said), '맞게 고르면 내기에 화살표');
    // 도움 2 에서 틀림 → 다시 보여 주고 → 곧바로 다시 도해를 보며
    await t.play(); await t.callOpen(); await t.answer(false); await p.waitForFunction('JB.G.call && JB.G.call.wrong');
    const w1 = await p.evaluate(() => ({ t: document.querySelector('#call').textContent, rows: document.querySelectorAll('#call table tr').length, mem: Object.keys(JB.db().mem).length })); ok(/곧바로 다시 나옵니다/.test(w1.t) && /도움이 한 칸 돌아옵니다/.test(w1.t) && /지름길/.test(w1.t) && /열성 상위/.test(w1.t) && w1.rows === 3 && w1.mem === 0, '틀리면 답 · 까닭 · 지름길 · 비교표 + 「곧바로 다시 · 도움이 한 칸 돌아옵니다」'); await t.fit('틀림 창');
    await tap('[data-act="callGo"]'); await t.turned(s.turn); v = await t.see();
    ok(v.id === 'rec' && v.help === 3 && v.n === 2 && /다시 보기/.test(v.said) && v.coach.length === 3 && v.rowNm === '열성 상위' && /돌아옵니다/.test(v.note) && v.note.includes(dots(3)) && v.tally.wrong === 1 && v.done === s.done - 1, '도움 2 에서 틀리면 곧바로 다시 보여 준다 — ' + v.note);
    await t.turn(true); v = await t.see(); ok(v.id === 'rec' && v.help === 2, '다시 보여 준 뒤 곧바로 도해를 보며 묻는다');
    await t.turn(true); v = await t.see(); ok(v.id === 'domep' && v.help === 3, '맞히면 다른 족보로 넘어간다(새 족보 12 : 3 : 1)');
    // 도움 1 · 0 에서 틀림
    for (const at of [1, 0]) { for (let i = 0; i < 60; i++) { v = await t.see(); if (v.id === 'rec' && !v.named && v.help === at) break; await t.turn(true); }
      ok(v.id === 'rec' && v.help === at, `9 : 3 : 4 가 도움 ${at} 로 돌아온다`); const before = v.done; await t.turn(false); v = await t.see();
      ok(v.id === 'rec' && v.help === at + 1 && v.done === before - 1 && v.note.includes(dots(at + 1)), `도움 ${at} 에서 틀리면 ${at + 1} 로 돌아와 곧바로 다시 — ` + v.note);
      if (at === 0) ok(v.pvName === '' || !/열성 상위/.test(v.pvName), '같은 족보가 이어 나올 때 앞 차례의 이름이 미리 보기에 남지 않는다 「' + v.pvName + '」'); }
    // 다른 줄을 틀림 → 같은 줄이 곧바로 · 세 번이면 넘긴다
    for (let i = 0; i < 80; i++) { v = await t.see(); if (v.named && v.id === 'domep' && v.line === 1) break; await t.turn(true); }
    ok(v.named && v.id === 'domep' && v.line === 1, '12 : 3 : 1 의 다른 줄 차례'); await t.turn(false); v = await t.see(); ok(v.id === 'domep' && v.line === 1 && /이 줄은 곧바로 다시/.test(v.note), '다른 줄을 틀리면 같은 줄이 곧바로 다시 — ' + v.note);
    await t.turn(false); await t.turn(false); v = await t.see(); ok(await p.evaluate(() => JB.G.L.it.domep.line === 2) && /실전에서 다시 봅니다/.test(v.note), '세 번 틀린 줄은 넘긴다 — ' + v.note);
    // 그만두기
    await tap('[data-act="quit"]'); ok(await t.ov() === 'quit' && await p.evaluate(() => /따라 풀기를 그만둘까요/.test(document.querySelector('#ovBody').textContent) && /처음부터 다시/.test(document.querySelector('#ovBody').textContent)), '따라 풀기의 그만: 「처음부터 다시 합니다」'); await t.fit('그만 창');
    await tap('[data-act="quitOk"]'); ok(await p.evaluate(() => JB.G.mode === 'title' && !JB.G.L && !JB.db().save && !JB.db().learn[3] && !document.body.dataset.learn), '그만두면 첫 화면 · 하던 판으로 남지 않는다');
    // 이름을 끝내 못 익히면 넘기고 끝 창에 적는다
    await tap('[data-id="4"]'); await tap('#ovBody [data-act="learn"]'); let guard = 0; for (;;) { v = await t.see(); if (!v.L || v.over || ++guard > 200) break; await t.turn(v.id !== 'cis' || v.named); }
    const e = await p.evaluate(() => ({ weak: document.querySelector('.v-end .weak') ? document.querySelector('.v-end .weak').textContent : '', lead: document.querySelector('#ovBody .lead').textContent, n: JB.G.L.it.cis.n, learn: JB.db().learn[4] }));
    ok(/아직 도움이 필요한 족보/.test(e.weak) && /많은 둘 AB · ab/.test(e.weak) && /한 번도 안 틀린 족보 2 \/ 3/.test(e.lead) && e.learn === 1, `늘 틀린 이름은 넘기고 끝 창에 적는다 — ${e.weak.slice(0, 50)} · ${e.lead}`); await t.fit('끝 창(도움이 필요한 족보)');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }
  if (on(3)) { const t = await open(1024, 640, '', { db: { how: true } }), { p, tap } = t; await tap('[data-id="1"]'); await tap('#ovBody [data-act="learn"]'); await t.turn(true); await t.turn(true);      // 1판 버리기 차례: 이번 족보의 카드는 못 버린다
    let s = await t.see(); ok(s.id === 'dom' && !!s.held && s.discs, '1판 셋째 차례는 버리기를 해 본다'); const mine = s.want.find(u => u !== s.held);
    await t.card(mine); await tap('[data-act="discard"]'); let v = await t.see(); ok(v.discards === 1 && v.handN === 8 && !!v.held && await p.evaluate(() => /이번 족보에 씁니다/.test(document.querySelector('#toast').textContent)), '이번 족보의 카드는 버려지지 않는다');
    await t.card(mine); await t.card(s.out[0]); await tap('[data-act="discard"]'); v = await t.see(); ok(!v.held && v.canMake && v.discards === 0 && v.coach.length === 2, '한 장만 버려도 모자란 카드가 온다 · 이제 낼 카드에 화살표');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // ---------- 4) 따라 푼 뒤의 실전: 예전 규칙 그대로 ----------
  if (on(4)) { const t = await open(1024, 640, '', { db: { how: true } }), { p, tap } = t; await tap('[data-id="1"]'); await tap('#ovBody [data-act="learn"]'); for (let i = 0; i < 60; i++) { const v = await t.see(); if (!v.L || v.over) break; await t.turn(true); }
    ok(await t.ov() === 'end', '1판 따라 풀기 끝'); await tap('#ovBody [data-k="solo"]');
    const g = await p.evaluate(() => ({ L: JB.G.L, learn: document.body.dataset.learn, coach: document.querySelectorAll('.coach').length, said: document.querySelector('#said').textContent, hands: JB.G.run.B.hands, disc: JB.G.run.B.discards, goal: JB.G.run.B.goal, score: JB.G.run.B.score, helpers: !!document.querySelector('#helpers').offsetParent, hud: ['hands', 'discs', 'money'].map(k => !!document.getElementById(k).offsetParent).join(), meter: document.querySelector('#goal span').textContent, where: document.querySelector('#where').textContent, names: [...document.querySelectorAll('#table .nm')].map(e => e.textContent).join(), lds: document.querySelectorAll('#table .ld').length }));
    ok(g.L === null && !g.learn && !g.coach && !g.said && g.hands === 4 && g.disc === 3 && g.goal === 260 && g.score === 0 && g.helpers && g.hud === 'true,true,true' && g.meter === '점수 0 / 목표 260' && /첫 심사/.test(g.where) && !g.lds, '끝 창의 혼자 풀기: 심사 · 내기 4 · 버리기 3 · 목표 260 · 길잡이 화살표는 다시 안 나온다 ' + JSON.stringify(g).slice(0, 220));
    // 처음 내는 족보는 이름을 보여 주고(익힘 기록이 비어 있으므로), 다음에는 도움 없이 묻는다
    await p.evaluate(() => { const B = JB.G.run.B; B.goal = 1e9; B.hand.splice(0, 2, { u: 801, n: 3 }, { u: 802, n: 1 }); JB.test.render(); JB.toggle(801); JB.toggle(802); });
    ok(await p.evaluate(() => /완전 우성/.test(document.querySelector('.pv .name').textContent) && /처음 보는 족보/.test(document.querySelector('.pv .name').textContent)), '실전: 처음 내는 족보는 이름을 보여 준다(따라 풀기가 익힘 기록을 안 건드렸다)');
    await t.play(); await p.waitForFunction('!JB.G.busy'); ok(await p.evaluate(() => JB.G.run.B.score === (15 + 4) * 2 * 2 && JB.db().mem['dom#0'].seen && !JB.G.call), '첫 내기 (15 + 4) × 2 × 덤 2 = 76 · 묻지 않는다');
    await p.evaluate(() => { const B = JB.G.run.B; B.hand.splice(0, 2, { u: 811, n: 12 }, { u: 812, n: 4 }); JB.test.render(); JB.toggle(811); JB.toggle(812); }); await t.play(); await t.callOpen();
    const c = await p.evaluate(() => ({ over: document.querySelector('#call .over').textContent, cls: document.querySelector('#call .callIn').className, aid: !!document.querySelector('#call .aid'), opts: document.querySelectorAll('#call .opt').length })); ok(c.over === '이름 부르기 · 맞히면 배수 × 2' && c.cls === 'callIn' && !c.aid && c.opts === 3, '실전의 이름 부르기는 도움 없이 예전 그대로 ' + JSON.stringify(c)); await t.fit('실전 물음');
    await t.answer(false); await p.waitForFunction('JB.G.call && JB.G.call.wrong'); ok(await p.evaluate(() => /이 족보는 곧 다시 옵니다 · 덤 없이 점수를 냅니다/.test(document.querySelector('#call').textContent) && JB.db().mem['dom#0'].miss === 1), '실전의 틀림: 「곧 다시 옵니다 · 덤 없이」 · 익힘 기록에 틀림 1'); await tap('[data-act="callGo"]'); await p.waitForFunction('!JB.G.busy && !JB.G.call');
    ok(await p.evaluate(() => JB.G.run.B.score === 76 + (15 + 16) * 2 && JB.G.run.tally.wrong === 1), '틀리면 덤 없이 (15 + 16) × 2 = 62');
    // 끝까지(가상 손) → 별 · 다음 판 단추는 그 판의 카드부터
    await p.evaluate(() => { JB.G.run.B.goal = 260; }); let end = ''; for (let i = 0; i < 900; i++) { const r = await p.evaluate(STEP + '({})'); if (r === 'end' || r === 'lost') { end = r; break; } await p.waitForTimeout(2); try { await p.waitForFunction('!JB.G.busy && !(JB.G.call && JB.G.call.done && !JB.G.call.wrong)'); } catch (e) { } }
    const e = await p.evaluate(() => ({ h: document.querySelector('#ovBody h2').textContent, btn: [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k + ':' + x.dataset.act).join(' '), clear: JSON.stringify(JB.db().clear), learn: JSON.stringify(JB.db().learn) }));
    ok(['end', 'lost'].includes(end), '실전 1판을 끝까지: ' + e.h.trim()); await t.fit('실전 끝 창');
    if (end === 'end') ok(e.btn === 'nexta:ante again:go home:home' && /"1":\{"stars":[123]\}/.test(e.clear), '깨면 별이 남고 다음 판 단추는 판 앞 창으로 ' + e.btn + ' ' + e.clear); else ok(e.btn === 'again:go learn:learn home:home', '떨어지면 다시 하기 · 따라 풀기 · 판 고르기 ' + e.btn);
    await p.evaluate(() => { JB.start(2); document.querySelector('[data-act="leave"]').click(); JB.test.lost(); }); const lb = await p.evaluate(() => [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k + ':' + x.dataset.act + ':' + x.className).join(' '));
    ok(lb === 'again:go:big learn:learn:btn home:home:btn', '떨어진 창에 따라 풀기 단추 ' + lb); await t.fit('떨어진 창'); await tap('#ovBody [data-k="learn"]'); const v = await t.see(); ok(v.L && v.turn === 0 && v.id === 'di' && v.learnAttr === '1', '떨어진 창의 따라 풀기: 그 판의 따라 풀기가 열린다');
    await p.evaluate(() => { JB.start(1); const r = JB.G.run; r.over = 'clear'; r.blind = 2; r.tally = { hands: 7, wrong: 0, right: 3, peek: 0 }; JB.test.clear({ total: 5, lines: [] }); }); await tap('#ovBody [data-k="nexta"]'); ok(await t.ov() === 'intro' && await p.evaluate(() => document.querySelector('#ovBody .over').textContent.startsWith('2판')), '깬 창의 다음 판 단추 → 2판의 카드부터'); await tap('#ovBody [data-act="close"]'); ok(await p.evaluate(() => JB.G.mode === 'title'), '닫으면 첫 화면');
    ok(!t.err.length, '오류 ' + t.err.slice(0, 2)); await p.close(); }

  // ---------- 5) 주소 ----------
  if (on(5)) { let t = await open(1024, 640, '&go=2&learn'), v = await t.see(); ok(v.L && v.id === 'di' && v.turn === 0 && v.help === 3 && v.handN === 8 && await t.p.evaluate(() => JB.G.mode === 'play' && document.querySelector('#shop').hidden), '?go=2&learn: 2판 따라 풀기로 바로(장터 없이)'); await t.p.close();
    t = await open(1024, 640, '&go=2'); ok(await t.p.evaluate(() => !JB.G.L && JB.G.mode === 'shop'), '?go=2: 실전(장터부터)'); await t.p.close();
    t = await open(1024, 640, '&lv=2&go=1&learn'); ok(await t.p.evaluate(() => JB.OLD && !JB.G.L && JB.G.mode === 'play' && JB.G.run.B.goal === 260), '?lv=2 에서는 learn 을 붙여도 실전'); await t.p.close();
    t = await open(1024, 640, '&lv=2', { db: { learn: { 1: 1 } } }); await t.tap('[data-id="1"]'); const o = await t.p.evaluate(() => ({ h2: document.querySelector('#ovBody h2').textContent, btn: [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k).join(), ins: document.querySelectorAll('#ovBody .ins').length, ways: !!document.querySelector('.ways'), open: document.querySelectorAll('.ante:not(:disabled)').length, lrn: !!document.querySelector('.lrn') }));
    ok(o.h2 === '한 유전자' && o.btn === 'go,close' && !o.ins && !o.ways && o.open === 1 && !o.lrn, '?lv=2: 예전 판 소개 그대로(카드 · 따라 풀기 없음 · 따라 푼 기록으로 판이 열리지 않음) ' + JSON.stringify(o)); await t.p.close(); }

  // ---------- 6) 컨트롤러 ----------
  if (on(6)) for (const [w, h] of [[1280, 720], [1024, 640]]) { const t = await open(w, h, '&all', { pad: true, db: { how: true } }), { p, press, at, ov } = t, tag = `${w}×${h} 컨트롤러`; await press('down');
    const walk = async (name, min) => { const r = await p.evaluate(WALK), a = await p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${tag} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); ok(!a.length, `${tag} ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 6).join(' / ')}`); return r; };
    await p.evaluate(() => { PD.key = 'an1'; PD.sync(); }); await press('A'); ok(await ov() === 'intro' && await at() === 'learn', `${tag} A 로 판 앞 창 · 따라 풀기에 선다: ` + await at()); await walk('판 앞 창', 3);
    await press('A'); let s = await t.see(); ok(s.L && s.turn === 0 && (await at() || '').startsWith('c'), `${tag} A 로 따라 풀기 · 카드에 선다: ` + await at()); await walk('보여 주는 차례', 10);
    // 화살표가 붙은 카드로 가서 A → X 로 낸다
    for (const u of s.want) { await p.evaluate(u => { PD.key = 'c' + u; PD.sync(); }, u); await press('A'); } ok(await p.evaluate(() => JB.G.sel.length === 2), `${tag} A 로 두 장`); await press('B'); ok(await p.evaluate(() => JB.G.sel.length === 0), `${tag} B 로 거둔다`);
    for (const u of s.want) { await p.evaluate(u => { PD.key = 'c' + u; PD.sync(); }, u); await press('A'); } await press('X'); await t.turned(s.turn); s = await t.see(); ok(s.turn === 1 && s.help === 2 && (await at() || '').startsWith('c'), `${tag} X 로 낸다 · 다음 차례도 카드에 선다: ` + await at());
    // 물음마다(도해 · 지름길 · 없음 · 카드) 보기 셋에 닿고 B 로 건너뛰지 못한다
    const seen = {}; for (let i = 0; i < 40 && Object.keys(seen).length < 5; i++) { s = await t.see(); if (!s.L || s.over) break; const kind = s.held ? 'toss' : s.named ? 'line' : 'h' + s.help;
      if (seen[kind] || kind === 'h3') { await t.turn(true); continue; } seen[kind] = 1;
      if (s.held) { await walk('버리기 차례', 10); for (const u of s.out) { await p.evaluate(u => { PD.key = 'c' + u; PD.sync(); }, u); await press('A'); } await press('Y'); const d = await t.see(); ok(!d.held && d.discards === 0, `${tag} Y 로 버린다`); await t.turn(true); continue; }
      for (const u of s.want) { await p.evaluate(u => { PD.key = 'c' + u; PD.sync(); }, u); await press('A'); } await press('X'); await t.callOpen();
      ok((await at() || '').startsWith('ans'), `${tag} ${kind} 물음: 보기에 선다 ` + await at()); const r = await walk(kind + ' 물음', 3); ok(r.n === 3, `${tag} ${kind} 물음: 보기 셋만`); await press('B'); ok(await p.evaluate(() => !!JB.G.call && !JB.G.call.done), `${tag} B 로는 물음을 건너뛰지 않는다`);
      if (kind === 'h2') { await p.evaluate(() => { const k = JB.G.call.opts.findIndex(x => x !== JB.G.call.line.a); PD.key = 'ans' + k; PD.sync(); }); await press('A'); ok(await p.evaluate(() => JB.G.call && JB.G.call.wrong), `${tag} A 로 (틀린) 답`); await walk('틀림 창'); await press('A'); await t.turned(s.turn); }
      else { await p.evaluate(() => { const k = JB.G.call.opts.indexOf(JB.G.call.line.a); PD.key = 'ans' + k; PD.sync(); }); await press('A'); await t.turned(s.turn); } }
    ok(Object.keys(seen).sort().join() === 'h0,h1,h2,line,toss', `${tag} 차례 꼴 다섯을 다 봤다: ` + Object.keys(seen).sort());
    await press('plus'); ok(await ov() === 'dex', '+ 로 도감'); await press('B'); await press('minus'); ok(await ov() === 'how', '− 로 놀이법'); await press('B'); ok(await ov() === '', 'B 로 닫는다');
    for (let i = 0; i < 60; i++) { s = await t.see(); if (!s.L || s.over) break; await t.turn(true); }
    ok(await ov() === 'end' && await at() === 'solo', `${tag} 끝 창: 혼자 풀기에 선다 ` + await at()); await walk('끝 창', 3); await press('B'); ok(await ov() === 'end', '끝 창은 B 로 안 닫힌다');
    await p.evaluate(() => { PD.key = 'nextS'; PD.sync(); }); await press('A'); ok(await ov() === 'intro' && await at() === 'learn', `${tag} 다음 판의 판 앞 창 · 따라 풀기에 선다`); await press('B'); ok(await p.evaluate(() => JB.G.mode === 'title'), 'B 로 닫으면 첫 화면');
    ok(!t.err.length, tag + ' 오류 ' + t.err.slice(0, 2)); await p.close(); }

  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
