// 천기 물레 — 컨트롤러 · 떨림 검사: 가짜 컨트롤러만으로 해를 자으며, 사건마다 어떤 떨림이 나갔는지 본다(연출 끔).   node test/pad.cjs
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const SEEN = { v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true, seen3: true };

async function run(browser, kind, id) {
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: { width: 1200, height: 660 } });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(store => { window.__pads = []; window.__t = 1000; window.__seed = 77; window.__feelLog = []; navigator.getGamepads = () => window.__pads; if (!localStorage.getItem('mulle.v1')) localStorage.setItem('mulle.v1', JSON.stringify(store)); }, SEEN);
  await page.goto('file://' + PAGE + '?fast=1');
  const P = m => `[${kind}] ${m}`;
  const BTN = { A: 1, B: 0, X: 3, Y: 2, L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15 };      // 자리 번호: 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y
  const step = ms => page.evaluate(ms => { window.__t += ms; PD.step(window.__t); }, ms || 20);
  const plug = name => page.evaluate(name => { window.__pads = [{ id: name, connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; }, name);
  const hold = (i, on) => page.evaluate(([i, on]) => { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; }, [i, on]);
  const press = async k => { await hold(BTN[k], true); await step(20); await hold(BTN[k], false); await step(20); };
  const cur = () => page.evaluate(() => PD.key);
  const felt = () => page.evaluate(() => { const a = window.__feelLog.slice(); window.__feelLog.length = 0; return a; });
  const st = () => page.evaluate(() => { const { G, W, live } = window.__ml, R = G.R, Y = R && R.Y; return Y ? { phase: G.phase, n: Y.n, want: Object.fromEntries(Y.q.wheels.map(w => [w.slot, w.want])), calls: Y.q.calls.map(c => ({ id: c.id, many: !!c.many, want: c.want, opts: c.opts.map(o => o.v) })), on: live().filter(k => W[k].on).join(''), lives: R.lives, thread: R.thread, call: G.call, ov: document.getElementById('ov').hidden ? '' : G.ovKind, over: R.over } : null; });
  const phase = p => page.waitForFunction(p => p.split('|').includes(window.__ml.G.phase), p, { timeout: 8000 });
  const freeze = v => page.evaluate(v => window.__ml.hold(v), v);
  const aim = (k, i) => page.evaluate(([k, i]) => { const w = window.__ml.W[k]; w.ease = null; w.th = window.__ml.ML.angleAt(w.th, i % w.n, w.n); }, [k, i]);
  const way = key => page.evaluate(key => {                          // 위아래로 갈 때 기억하는 세로줄(PD.cx)까지 넣어 가장 짧은 길을 찾는다
    const keep = { key: PD.key, cx: PD.cx, pt: PD.pt, last: Object.assign({}, PD.last) }, id = () => PD.key + '@' + Math.round(PD.cx), q = [{ key: PD.key, cx: PD.cx, way: [] }], seen = new Set([id()]); let got = null;
    while (q.length && !got) { const s = q.shift(); for (const d of [1, 2, 3, 4]) { PD.key = s.key; PD.cx = s.cx; if (!PD.cur() || !PD.move(d)) continue; const w = s.way.concat(d); if (PD.key === key) { got = w; break; } if (!seen.has(id())) { seen.add(id()); q.push({ key: PD.key, cx: PD.cx, way: w }); } } }
    PD.key = keep.key; const el = PD.cur(); if (el) PD.set(el, false, true); PD.cx = keep.cx; PD.pt = keep.pt; PD.last = keep.last;
    return got;
  }, key);
  const go = async key => {
    for (let i = 0; i < 40; i++) {
      if ((await cur()) === key) return true;
      const w = await way(key);
      if (!w || !w.length) { if (process.env.DBG) console.log(kind, '못 감', key, await cur()); return false; }
      await press(['', 'left', 'right', 'up', 'down'][w[0]]);
    }
    return (await cur()) === key;
  };
  const tap = async key => { const got = await go(key); if (got) await press('A'); return got; };
  const all = async (sel, min, what) => { const keys = await page.evaluate(sel => Array.from(document.querySelectorAll(sel)).filter(b => !b.disabled && b.offsetParent !== null).map(b => PD.cfg.key(b)), sel); const miss = []; for (const k of keys) if (!(await go(k))) miss.push(k); ok(!miss.length && keys.length >= min, P(`${what} ${keys.length}개에 방향 단추만으로 모두 닿는다 ${miss}`)); };

  // ---------- 처음 화면 ----------
  ok(/연결한 뒤/.test(await page.textContent('#padNote')), P('컨트롤러가 없을 때의 안내'));
  await plug(id); await step(20); await step(400);
  ok(await page.evaluate(() => document.body.classList.contains('padon')) && /세우기 A 짚은 물레\(왼쪽부터\).*ZL.*ZR/.test(await page.textContent('#padNote')), P('컨트롤러가 잡히면 안내가 바뀐다'));
  ok((await cur()) === 'astart', P('처음 화면에서는 「물레 돌리기」를 짚는다'));
  await all('#scrTitle button', 6, '처음 화면의 단추');
  // 60갑자 표: 방향 단추로 해를 옮겨 다니며 풀이를 본다
  ok(await tap('asixty') && await page.evaluate(() => window.__ml.G.ovKind === 'sixty') && (await cur()) === 'aclose', P('60갑자 표를 연다'));
  ok(await tap('y24') && /戊子年/.test(await page.textContent('.more h3')) && (await cur()) === 'y24', P('해를 짚어 누르면 풀이가 나오고 짚은 자리는 그대로'));
  await press('right'); ok((await cur()) === 'y25', P('오른쪽 단추로 다음 해')); await press('down'); ok((await cur()) === 'y35', P('아래 단추로 열 해 뒤'));
  await press('B'); ok(await page.evaluate(() => document.getElementById('ov').hidden), P('B 로 닫는다'));
  await go('astart'); await press('B'); ok((await st()) === null, P('아래쪽 단추(B)로는 시작하지 않는다'));
  await felt(); await press('A'); await phase('spin'); await freeze(true);
  let s = await st();
  ok(s.phase === 'spin' && s.on === 'ACB', P('오른쪽 단추(A)로 첫 해를 연다'));
  ok((await felt()).includes('drum'), P('새 해의 북이 손에 온다'));
  ok((await cur()) === 'wA', P('도는 동안에는 왼쪽 물레부터 짚는다')); const caps = () => page.evaluate(() => ['A', 'C', 'B'].map(k => Array.from(document.querySelectorAll(`#cap${k} kbd`)).filter(e => e.getBoundingClientRect().width > 0).map(e => e.textContent).join('+')).join('|')); ok((await caps()) === 'A||ZR', P('물레 밑의 단추 표시: 짚은 왼쪽은 A, 오른쪽은 ZR ' + await caps()));

  // ---------- 표 · 놀이법 ----------
  await press('plus'); ok((await st()).ov === 'table' && (await felt()).includes('page'), P('+ 로 표를 편다 · 종이 넘기는 떨림'));
  await press('plus'); ok((await st()).ov === '', P('+ 로 표를 덮는다'));
  await press('minus'); ok((await st()).ov === 'how', P('− 로 놀이법')); await press('B'); ok((await st()).ov === '', P('B 로 창을 닫는다'));
  await felt();

  // ---------- 칸이 넘어갈 때의 떨림 ----------
  const ticks = await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; ['A', 'C', 'B'].forEach(k => window.__ml.SFX.tick(k)); JU.fast = true; window.__feel = null; return got.map(x => x[0]); });
  const f3 = await page.evaluate(() => ['tickA', 'tickC', 'tickB'].map(k => { const w = GR.wave(JU.FEEL[k], 3000, 7), m = GR.motor(JU.FEEL[k], 7), e = a => a.reduce((s, v) => s + v * v, 0), t = a => a.reduce((s, v) => Math.max(s, v), 0); return { L: e(w.L), R: e(w.R), w: t(m.w), h: t(m.h), n: JU.FEEL[k].length }; }));
  ok(ticks.join() === 'tickA,tickC,tickB' && f3[0].L > f3[0].R * 50 && f3[2].R > f3[2].L * 50 && Math.abs(f3[1].L - f3[1].R) < f3[1].L * .2, P('칸이 넘어가는 떨림: 왼쪽 물레는 왼손, 오른쪽 물레는 오른손, 가운데는 두 손 ' + JSON.stringify(f3)));
  ok(f3[0].h > f3[0].w && f3[2].h < .05 && f3[2].n === 2, P('두 손이 안 갈리는 컨트롤러에서도 왼쪽은 묵직하게 한 번, 오른쪽은 가볍게 두 번 ' + JSON.stringify(f3)));
  // ---------- 구르는 결 ----------
  // 물레가 도는 동안 딸깍과 딸깍 사이에 결이 온다. 진짜 시간으로 두 칸 남짓 돌려 보고, 물레를 하나씩 세운 셈 치고, 멈춘 뒤를 본다
  const roll = await page.evaluate(async () => {
    const { G, W } = window.__ml, KS = ['A', 'C', 'B'], keep = { hold: G.hold, t: G.t, w: KS.map(k => [W[k].th, W[k].last, W[k].cog]) };
    // 기계가 바빠 그림이 밀려도 같은 만큼 보도록, 시간이 아니라 도는 물레가 돈 칸 수로 잰다
    const turned = async (k, cells) => { const a0 = W[k].th, t0 = performance.now(); while (a0 - W[k].th < cells * 360 / W[k].n && performance.now() - t0 < 15000) await new Promise(r => setTimeout(r, 25)); };
    const rec = async wait => { const got = []; window.__feel = got; JU.fast = false; await wait(); JU.fast = true; window.__feel = null; return got.map(x => [x[0], x[2], x[3]]); };
    window.__ml.hold(false); const three = await rec(() => turned('B', 2.3));
    W.A.on = false; const two = await rec(() => turned('B', .9)); W.B.on = false; const mid = await rec(() => turned('C', 1.2)); W.A.on = W.B.on = true;
    window.__ml.hold(true); const none = await rec(() => new Promise(r => setTimeout(r, 300)));
    G.t = keep.t; KS.forEach((k, i) => { [W[k].th, W[k].last, W[k].cog] = keep.w[i]; }); window.__ml.hold(keep.hold); window.__feelLog.length = 0; GR.stop();
    const m = s => { const w = GR.wave(s, 3000, 7), v = GR.motor(s, 7), e = a => a.reduce((x, y) => x + y * y, 0), t = a => a.reduce((x, y) => Math.max(x, y), 0); return { L: e(w.L), R: e(w.R), w: t(v.w), h: t(v.h), sum: v.w.reduce((x, y) => x + y, 0) + v.h.reduce((x, y) => x + y, 0) }; };
    const by = f => Object.fromEntries(KS.map(k => [k, f(k)]));
    return { three, two, mid, none, n: by(k => ROLL[k].n), r: by(k => m(ROLL[k].score)), t: by(k => m(JU.FEEL['tick' + k])), low: by(k => m(GR.shift(ROLL[k].score, 0, .55 + .45 / (ROLL[k].n - 1)))) };
  });
  { const bad = []; let cells = 0;
    ['A', 'B'].forEach(k => { const n = roll.n[k], seq = roll.three.filter(x => x[0] === 'tick' + k || x[0] === 'roll' + k), at = seq.map((x, j) => x[0] === 'tick' + k ? j : -1).filter(j => j >= 0), want = [...Array(n - 1)].map((_, j) => +(.55 + .45 * (j + 1) / (n - 1)).toFixed(2));
      for (let j = 1; j < at.length; j++) { const mid = seq.slice(at[j - 1] + 1, at[j]); cells++; if (mid.length !== n - 1 || mid.some((x, q) => x[0] !== 'roll' + k || x[1] !== want[q] || x[2] !== 0)) bad.push(k + ' ' + JSON.stringify(mid)); }
      if (at.length < 2) bad.push(k + ' 딸깍이 둘도 안 왔다'); if (seq.slice(0, at[0]).length > n - 1 || seq.slice(at[at.length - 1] + 1).length > n - 1) bad.push(k + ' 딸깍 없이 결만 이어졌다'); });
    ok(!bad.length && cells >= 2 && roll.n.A === 4 && roll.n.B === 6 && roll.n.C === 5, P(`도는 동안 딸깍과 딸깍 사이에 결이 온다: 왼쪽은 세 번, 오른쪽은 다섯 번, 뒤로 갈수록 세게 (${cells}칸) ` + bad));
    ok(roll.three.some(x => x[0] === 'tickC') && !roll.three.some(x => x[0] === 'rollC') && !roll.two.some(x => x[0] === 'rollC'), P('양옆 물레가 도는 동안 가운데 물레는 딸깍만 온다'));
    ok(roll.two.length >= 2 && !roll.two.some(x => /A$/.test(x[0])) && roll.two.some(x => x[0] === 'rollB'), P('세운 물레의 손은 조용하다 ' + JSON.stringify(roll.two)));
    ok(roll.mid.some(x => x[0] === 'rollC') && roll.mid.every(x => /C$/.test(x[0])), P('가운데 물레만 남으면 그 결이 두 손에 온다 ' + JSON.stringify(roll.mid)));
    ok(roll.none.length === 0, P('멈추면 결도 멎는다 ' + JSON.stringify(roll.none)));
    ok(roll.r.A.L > roll.r.A.R * 50 && roll.r.A.h > .15 && roll.r.A.w < .05 && roll.r.B.R > roll.r.B.L * 50 && roll.r.B.w > .15 && roll.r.B.h < .05 && Math.abs(roll.r.C.L - roll.r.C.R) < roll.r.C.L * .2, P('왼쪽 물레의 결은 왼손에 묵직하게, 오른쪽은 오른손에 가볍게, 가운데는 두 손에 ' + JSON.stringify(roll.r)));
    ok(['A', 'B', 'C'].every(k => roll.t[k].sum > roll.r[k].sum * 1.3 && Math.max(roll.low[k].w, roll.low[k].h) >= .1), P('결은 딸깍보다 여리지만 가장 여린 것도 손에 닿는다 ' + JSON.stringify([roll.t, roll.r, roll.low]))); }
  // ---------- 그해의 하늘 ----------
  const sky = await page.evaluate(() => { const got = [], snd = [], play = JU.play; window.__feel = got; JU.fast = false; JU.play = (n, o) => { if (n === 'grain') snd.push([o.seed, o.score.length, o.at]); }; for (let u = 0; u < 6; u++) window.__ml.SFX.sky(u); JU.play = play; JU.fast = true; window.__feel = null; GR.stop(); return { got, snd, six: DATA.qi.map((q, u) => q.h + ' ' + SKY[u].h) }; });
  ok(sky.six.join() === '厥陰風木 風,少陰君火 熱,太陰濕土 濕,少陽相火 火,陽明燥金 燥,太陽寒水 寒', P('여섯 하늘이 제 기운의 이름이다 ' + sky.six)); ok(sky.got.map(x => x[0]).join() === 'sky0,sky1,sky2,sky3,sky4,sky5' && sky.got.every(x => x[1] === 100) && sky.snd.length === 5 && sky.snd.every(x => x[2] === .1), P('하늘마다 떨림과 알갱이 소리가 같은 때에 ' + JSON.stringify(sky)));

  // ---------- 물레 세우기: ZL · A · ZR ----------
  await aim('A', s.want.A); await press('ZL'); s = await st();
  ok(s.on === 'CB' && (await felt()).includes('brake'), P('ZL 로 왼쪽 물레가 선다 · 턱 하는 떨림')); ok((await cur()) === 'wC' && (await caps()) === '|A|ZR', P('왼쪽이 서면 가운데를 짚는다 ' + await caps()));
  await press('ZL'); ok((await st()).on === 'CB', P('ZL 을 다시 눌러도 다른 물레는 돈다'));
  await aim('C', s.want.C); await press('A'); ok((await st()).on === 'B' && (await cur()) === 'wB' && (await caps()) === '||A', P('A 로 가운데 물레가 서고, 오른쪽 물레를 짚는다 ' + await caps()));
  await aim('B', s.want.B); await press('ZR'); await phase('call');
  let fl = await felt(); ok(fl.includes('brake') && fl.includes('good') && !fl.includes('snap'), P('셋 다 맞게 세우면 밝은 떨림'));
  ok((await cur()) === 'ptg:0', P('외침에서는 太過를 먼저 짚는다'));

  // ---------- 외침: 방향 단추 + A, X 로 외치기 ----------
  await press('X'); ok((await st()).phase === 'call' && /먼저 골라/.test(await page.textContent('#msg')), P('고르지 않고 X 를 누르면 외치지 않는다'));
  await all('#scrGame button', 9, '외침 화면의 단추'); await felt();
  const pick = async (s, wrong) => { let good = true; for (const c of s.calls) { const vs = c.many ? c.want : [wrong ? c.opts.find(v => v !== c.want) : c.want]; for (const v of vs) good = await tap(`p${c.id}:${c.opts.indexOf(v)}`) && good; } return good; };
  s = await st(); ok(await pick(s), P('太過 · 不及과 이름을 고른다')); ok((await felt()).includes('tap'), P('고를 때 톡'));
  await press('X'); await phase('done');
  fl = await felt(); ok(fl.includes('good') && fl.includes('coin'), P('다 맞으면 밝은 떨림과 엽전 한 닢'));
  ok((await cur()) === 'anext', P('풀이에서는 「다음 해」를 짚는다'));
  await freeze(false); await press('A'); await phase('spin'); await freeze(true);
  s = await st(); ok(s.n === 1 && s.on === 'ACB', P('A 로 다음 해'));

  // ---------- 틀리게 세우기: L · R 로도 선다 · 물레를 짚어 A 로도 선다 ----------
  await aim('A', s.want.A + 1); await press('L'); await aim('B', s.want.B); await press('R'); await aim('C', s.want.C); ok((await cur()) === 'wC', P('남은 가운데 물레를 짚는다')); await press('A'); await phase('call|done');
  fl = await felt(); ok(fl.includes('snap') && !fl.includes('good'), P('틀리게 세우면 실이 끊어지는 떨림'));
  ok((await st()).lives === s.lives - 1, P('가닥이 하나 준다'));
  s = await st();                                                    // 외침도 틀리게
  await pick(s, true); await felt(); await press('X'); await phase('done'); ok((await felt()).includes('deny'), P('외침이 다르면 묵직한 떨림'));
  await press('A'); await phase('spin'); s = await st(); ok(await go('wB') && (await caps()) === 'ZL||A', P('도는 물레도 방향 단추로 옮겨 짚는다 ' + await caps())); await press('A'); ok((await st()).on === 'AC' && (await cur()) === 'wA', P('짚은 오른쪽 물레가 A 로 서고, 다시 왼쪽부터 짚는다'));
  await aim('A', s.want.A); await press('A'); await aim('C', s.want.C); await press('A'); await phase('call|done'); s = await st(); if (s.phase === 'call') { await pick(s); await press('X'); await phase('done'); }
  await freeze(false);

  // ---------- 다른 판: 방향 단추로 카드를 고르고 A 로 시작 · 물레가 둘 · 하나 ----------
  await page.evaluate(() => document.querySelector('[data-act="quit"]').click());
  ok(await tap('mseat') && await page.evaluate(() => window.__ml.db().mode === 'seat' && !document.getElementById('scrTitle').hidden) && (await cur()) === 'mseat', P('카드를 짚어 A 로 판을 고른다'));
  await press('A'); ok(await page.evaluate(() => window.__ml.G.ovKind === 'how') && (await cur()) === 'ago', P('고른 카드를 한 번 더 누르면 놀이법')); await press('A'); await phase('spin'); await freeze(true);
  await page.evaluate(() => { const { G } = window.__ml; G.R.items[1] = { i: 0, q: 3 }; }); s = await st(); ok(s.on === 'AB' && (await cur()) === 'wA', P('물레가 둘인 판에서는 왼쪽 물레를 먼저 짚는다'));
  await aim('A', s.want.A); await press('A'); ok((await st()).on === 'B' && (await cur()) === 'wB', P('A 로 세우면 남은 물레로 옮겨 간다')); await aim('B', s.want.B); await press('ZR'); await phase('call'); await all('#scrGame button', 9, '客氣 외침 화면의 단추');
  ok(await pick(await st()), P('몇째 氣인지 고른다')); await press('X'); await phase('done'); ok((await st()).lives === s.lives && await page.evaluate(() => window.__ml.G.R.Y.perfect), P('컨트롤러만으로 다 맞힘'));
  await press('A'); await phase('spin'); s = await st(); await aim('A', s.want.A); await press('ZL'); await aim('B', s.want.B); await press('ZR'); await phase('call'); ok(await pick(await st()), P('거꾸로 묻는 물음에도 답한다')); await press('X'); await phase('done');
  await page.evaluate(() => document.querySelector('[data-act="quit"]').click()); await page.evaluate(() => { window.__ml.db().how.host = 1; }); await freeze(false);
  ok(await tap('l3') && await page.evaluate(() => window.__ml.db().lvMode === 3), P('난이도에 닿아 고른다')); await tap('lauto'); await tap('mhost'); await press('A'); await phase('spin'); await freeze(true);
  s = await st(); ok(s.on === 'C' && (await cur()) === 'wC', P('물레가 하나인 판')); await aim('C', s.want.C); await press('ZL'); await phase('call'); ok((await st()).lives === s.lives, P('물레가 하나면 ZL · ZR 로도 선다')); ok(await pick(await st()), P('절기의 외침을 고른다')); await press('X'); await phase('done'); await freeze(false);
  await press('plus'); ok((await st()).ov === 'table' && await tap('tmeet') && await page.evaluate(() => /順/.test(document.querySelector('#ovBody table').textContent)) && (await cur()) === 'tmeet', P('표에서 다른 판의 표로 옮겨 간다')); await press('B');

  // ---------- 엽전 놀이: 가게에서 사고 · 돌리고 · 갚고 · 서찰을 고른다 ----------
  await page.evaluate(() => document.querySelector('[data-act="quit"]').click()); await page.evaluate(() => { const d = window.__ml.db(); d.how.coin = 1; d.lvMode = 2; });
  const zz = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__ml.G.R.Z))), put = o => page.evaluate(o => { Object.assign(window.__ml.G.R.Z, o); window.__ml.render(); }, o), gp = () => page.evaluate(() => window.__ml.G.phase);
  const year = id => page.evaluate(id => { const { G, D } = window.__ml, yi = D.years.findIndex(y => y.id === id); G.R.M = Object.assign({}, G.R.M, { draw: () => ({ yi }) }); }, id);
  ok(await tap('mcoin'), P('엽전 놀이 카드에 닿는다')); await press('A'); ok(await gp() === 'room' && (await cur()) === 'go0', P('가게에서는 큰 단추(세 해 돌리기)를 짚는다')); await put({ tare: 9, shop: ['earth', 'five', 'wind', 'stick'] }); await all('#room button', 8, '가게의 단추');
  await felt(); ok(await tap('buy2') && (await zz()).charms[0].id === 'wind' && (await felt()).includes('press'), P('노리개를 짚어 산다')); await put({}); const c1 = await cur(); ok(!!c1, P('산 뒤에도 짚은 자리가 있다 ' + c1)); await tap('buy3'); await all('#room button', 7, '두 개 산 가게의 단추'); let z = await zz(); await press('X'); ok((await zz()).rolls === z.rolls + 1, P('X 로 가게를 다시 놓는다')); ok(await tap('sell1') && (await zz()).charms.length === 2, P('팔기는 한 번 묻고')); await press('A'); ok((await zz()).charms.length === 1, P('한 번 더 누르면 팔린다')); await put({ tare: 8 }); ok(await tap('aslot') && (await zz()).slots === 5, P('자리를 늘린다'));
  await year('己丑'); ok(await tap('go0'), P('세 해 돌리기')); await phase('spin'); await freeze(true); ok((await cur()) === 'wA', P('엽전 놀이에서도 왼쪽 물레부터 짚는다')); await freeze(false); await press('X'); ok((await zz()).charms[0].left === 0, P('X 로 노리개를 쓴다')); await freeze(true); ok(await go('usewind') || (await page.locator('.act:disabled').count()) === 1, P('쓴 노리개는 꺼진다'));
  const spin = async bad => { await phase('spin'); await freeze(true); const s = await st(), at = await page.evaluate(() => window.__ml.live().filter(k => window.__ml.W[k].on).join('')); for (const k of at) { ok((await cur()) === 'w' + k, P(`A 를 누를 차례: ${k}`)); await aim(k, s.want[k]); await press('A'); } await phase('call'); ok(await page.evaluate(() => window.__ml.G.R.Y.wheels.all), P('A 만 눌러 왼쪽 · 가운데 · 오른쪽 차례로 셋 다 맞게 세운다')); if (!bad) ok(await pick(await st()), P('이름을 고른다')); await felt(); await press('X'); await phase('done'); await freeze(false); };
  await spin(); ok((await cur()) === 'anext' && await page.evaluate(() => window.__ml.G.R.Y.gain) > 0, P('셈에서는 「다음 해」를 짚는다')); await press('A'); await spin(); await press('A'); await spin(true); await press('A'); ok(await gp() === 'room' && (await cur()) === 'apay', P('갚을 수 있으면 「빚 갚기」를 짚는다')); await all('#room button', 8, '갚을 수 있는 가게의 단추'); ok(await tap('apay') && await gp() === 'letter' && (await cur()) === 'letter0', P('갚으면 첫 서찰을 짚는다')); await all('.letr', 3, '서찰'); ok(await tap('letter1') && await gp() === 'room' && (await zz()).step === 1, P('서찰을 고르면 다음 빚'));
  await put({ step: 2, paid: 2 }); await year('庚子'); await tap('go1'); await phase('spin'); await freeze(true); s = await st(); await aim('A', s.want.A); await press('ZL'); await aim('C', s.want.C); await go('wC'); await press('A'); await aim('B', s.want.B); await press('ZR'); await phase('call'); await all('#scrGame button', 8, '天刑이 있는 외침의 단추'); await felt(); await press('X'); await phase('done'); ok((await felt()).includes('lose') && /天刑을 못 알아봤어/.test(await page.textContent('#msg')), P('天刑을 놓치면 가라앉는 떨림')); await freeze(false);
  await press('A'); await press('plus'); ok((await st()).ov === 'table', P('가게에서도 + 로 표')); await press('B'); await page.evaluate(() => document.querySelector('[data-act="quit"]').click());

  // ---------- A B 바꾸기 · 진동 켬 끔 ----------
  await page.evaluate(() => document.querySelector('[data-act="quit"]').click());
  ok(await tap('aswap'), P('A · B 바꾸기에 닿는다'));
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')).aBelow === true) && /아래쪽/.test(await page.textContent('#padNote')), P('A · B 바꾸기가 저장되고 안내가 바뀐다'));
  await hold(0, true); await step(20); await hold(0, false); await step(20);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')).aBelow === false), P('바꾼 뒤에는 아래쪽 단추가 A'));
  ok(await tap('abuzz'), P('진동 단추에 닿는다'));
  ok((await page.textContent('#btnBuzz')) === '진동 끔' && await page.evaluate(() => JU.still === true && JSON.parse(localStorage.getItem('mulle.v1')).buzz === false), P('진동 끄기가 저장된다'));
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; window.__ml.SFX.tick('A'); window.__ml.SFX.stop(); JU.fast = true; return got.length; }) === 0, P('진동을 끄면 떨지 않는다'));
  await press('A');
  ok(await page.evaluate(() => { const got = []; window.__feel = got; JU.fast = false; JU.muted = true; window.__ml.SFX.tick('B'); JU.fast = true; return got.length; }) === 1, P('다시 켜면 소리를 꺼도 떤다'));
  await page.evaluate(() => { window.__pads = []; }); await step(20);
  ok(!(await page.evaluate(() => document.body.classList.contains('padon'))), P('컨트롤러를 빼면 글쇠 표시로 돌아간다'));
  // 저장된 「진동 끔」을 새로 연 쪽이 읽는가(같은 쪽을 다시 읽으면 브라우저가 저장을 아직 안 내려 쓴 때가 있어 새 쪽에 값을 넣고 연다)
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await p2.addInitScript(store => localStorage.setItem('mulle.v1', JSON.stringify(store)), Object.assign({}, SEEN, { buzz: false }));
  await p2.goto('file://' + PAGE + '?fast=1');
  ok(await p2.evaluate(() => JU.still === true && document.getElementById('btnBuzz').textContent === '진동 끔'), P('끈 진동은 다시 열어도 꺼져 있다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
// 듀얼센스를 이으면 처음 화면에 단추 하나와 안내가 더 붙는다: 그래도 「물레 돌리기」가 보이고 단추가 안 겹치는가
async function dual(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage(), P = m => `[듀얼센스 ${w}×${h}] ${m}`;
  await page.addInitScript(store => { const pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], vibrationActuator: { playEffect: () => Promise.resolve('complete') } }; navigator.getGamepads = () => [pad]; localStorage.setItem('mulle.v1', JSON.stringify(store)); }, SEEN);
  await page.goto('file://' + PAGE + '?fast=1'); await page.evaluate(() => { PD.step(1000); PD.step(1400); }); await page.waitForTimeout(200);
  const r = await page.evaluate(() => { const t = document.getElementById('scrTitle'), b = Array.from(t.querySelectorAll('button')).filter(e => e.offsetParent !== null).map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, s: e.textContent }; }); return { b, over: t.scrollHeight - t.clientHeight, wide: t.scrollWidth - t.clientWidth, H: innerHeight, dual: !!document.querySelector('[data-act="dual"]:not([hidden])') }; });
  ok(r.dual && r.wide <= 0, P('단추가 붙음')); ok(r.b[0].b <= r.H && !r.b.some((x, i) => r.b.some((y, j) => i < j && Math.min(x.r, y.r) - Math.max(x.l, y.l) > 1 && Math.min(x.b, y.b) - Math.max(x.t, y.t) > 1)), P('단추가 안 겹치고 「물레 돌리기」가 보임'));
  if (h >= 600) ok(r.over <= 0, P(`처음 화면이 창에 다 들어옴 (${r.over})`));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await Promise.all([run(browser, 'desktop', 'Zeno Plus (STANDARD GAMEPAD Vendor: 0000 Product: 0000)'), run(browser, 'phone', 'Xbox Wireless Controller (STANDARD GAMEPAD)'), dual(browser, 1200, 610), dual(browser, 1440, 760), dual(browser, 750, 340)]);
  await browser.close();
  console.log(bad.length ? `pad 실패 ${bad.length}개 / 확인 ${n}개` : `pad ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
