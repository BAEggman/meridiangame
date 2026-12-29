// 천기 물레 — 화면 검사.  node test/ui.cjs [조각 이름 …]   (묶은 페이지를 ?fast=1 로 연다: 장면 사이의 기다림만 없앤다. 물레는 진짜 시계로 돈다)
const { chromium, devices } = require('playwright');
const path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
const URL = 'file://' + PAGE;
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } };
const SEEN = { v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true, seen3: true };
const KEYS = { A: 'KeyF', C: 'Space', B: 'KeyJ' }, CALLKEY = ['1234567890', 'QWERTY'];
const code = c => /\d/.test(c) ? 'Digit' + c : 'Key' + c;

async function open(browser, opt, seed, store, slow, before) {
  const ctx = await browser.newContext(opt), page = await ctx.newPage();
  page.errs = [];
  page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', e => page.errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(([seed, store]) => { if (seed) window.__seed = seed; if (store && !localStorage.getItem('mulle.v1')) localStorage.setItem('mulle.v1', JSON.stringify(store)); }, [seed, store || null]);
  if (before) await page.addInitScript(before);
  await page.goto(URL + (slow ? '' : '?fast=1'));
  return page;
}
const st = page => page.evaluate(() => {
  const { G, W, ML, D } = window.__ml, R = G.R, Y = R && R.Y; if (!Y) return null;
  const w = {}; for (const k of window.__ml.live()) w[k] = { on: W[k].on, idx: W[k].idx, top: ML.top(W[k].th, W[k].n), th: W[k].th, w: W[k].w, n: W[k].n, shown: W[k].shown };
  return { phase: G.phase, n: Y.n, id: Y.y.id, y: Y.y, special: ML.isSpecial(Y.y), trap: ML.trap(D, Y.y), names: ML.truth(Y.y),
    want: Object.fromEntries(Y.q.wheels.map(x => [x.slot, x.want])), calls: Y.q.calls.map(c => ({ id: c.id, many: !!c.many, want: c.want, opts: c.opts.map(o => o.v), pts: c.pts })), wpts: Y.q.wheels.reduce((a, x) => a + x.pts, 0),
    cloud: Y.cloud, peek: Y.peek, free: Y.free, dwell: Y.dwell, limit: Y.limit, t: G.t, lives: R.lives, thread: R.thread, combo: R.combo, over: R.over, won: R.won,
    gain: Y.gain, mult: Y.mult, perfect: Y.perfect, w, ov: !document.getElementById('ov').hidden, msg: document.getElementById('msg').textContent, log: R.log.length };
});
const db = page => page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')));
const phase = (page, p) => page.waitForFunction(p => p.split('|').includes(window.__ml.G.phase), p, { timeout: 8000 });
const hold = (page, v) => page.evaluate(v => window.__ml.hold(v), v);
const aim = (page, k, i) => page.evaluate(([k, i]) => { const w = window.__ml.W[k]; w.ease = null; w.th = window.__ml.ML.angleAt(w.th, i, w.n); }, [k, i]);   // 칸 i 를 바늘 밑에 가져다 둔다(멈춰 둔 동안)
const force = (page, id) => page.evaluate(id => { const { G, D } = window.__ml; G.R.items[G.R.i + 1] = { yi: D.years.findIndex(y => y.id === id) }; }, id);      // 다음 해를 정해 둔다
// 외칠 것마다 골라야 하는 글쇠
const callKeys = (s, wrong) => s.calls.flatMap((c, g) => { const w = (wrong || []).includes(c.id), on = c.many ? (w ? (c.want.includes(c.opts[0]) ? [] : [0]) : c.want.map(v => c.opts.indexOf(v))) : [w ? c.opts.findIndex(v => v !== c.want) : c.opts.indexOf(c.want)]; return on.map(i => code(CALLKEY[g][i])); });
// 한 해를 자판으로: 물레를 맞는(또는 틀린) 칸에 세우고 외친다.  o.off { 자리: 몇 칸 어긋나게 } · o.wrong [틀리게 외칠 것의 id]
async function playYear(page, o) {
  o = o || {};
  await phase(page, 'spin'); await hold(page, true);
  const s = await st(page), slots = Object.keys(s.w);
  for (const k of slots) { await aim(page, k, (s.want[k] + ((o.off || {})[k] || 0)) % s.w[k].n); await page.keyboard.press(KEYS[k]); }
  await phase(page, 'call|done');
  if ((await st(page)).phase === 'call') {
    for (const k of callKeys(s, o.wrong)) await page.keyboard.press(k);
    await page.keyboard.press('Enter'); await phase(page, 'done');
  }
  await hold(page, false);
  return s;
}
const rects = page => page.evaluate(() => {
  const r = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; }, id = x => r(document.getElementById(x));
  const live = window.__ml.live(), p = document.getElementById('panel'), big = p.querySelector('.big');
  return { w: live.map(k => id('wheel' + k)), cap: live.map(k => id('cap' + k)), rim: live.map(k => r(document.querySelector(`#wheel${k} .rim`))), top: live.map(k => r(document.querySelector(`#wheel${k} .pos.top`))), side: Array.from(document.querySelectorAll('.pos.side')).filter(e => getComputedStyle(e).display !== 'none').map(r),
    plate: id('plate'), panel: id('panel'), msg: id('msg'), hud: id('hud'), big: big && r(big), over: p.scrollHeight - p.clientHeight, wide: p.scrollWidth - p.clientWidth, W: innerWidth, H: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, lay: document.body.dataset.lay };
});
const cut = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;      // 두 네모가 겹치나

const desk = { viewport: { width: 1200, height: 610 } };
const PART = {
  // 처음 화면 → 놀이법 → 첫 해 → 틀림 → 시간 끝 → 가닥이 다 끊어짐 → 결과
  async first(browser) {
    let page = await open(browser, desk, 2024);
    ok(await page.isVisible('#scrTitle h1') && /천기 물레/.test(await page.textContent('h1')) && /60갑자 0 \/ 60/.test(await page.textContent('#btnSixty')), '처음 화면이 보임');
    await page.click('[data-act="start"]');
    ok(/놀이법/.test(await page.textContent('#ovBody h2')), '처음에는 놀이법이 먼저 뜸');
    await page.keyboard.press('Enter'); await phase(page, 'spin');
    ok(await page.evaluate(() => ['A', 'C', 'B'].map(k => document.querySelectorAll(`#wheel${k} .sec`).length).join()) === '5,5,6', '물레 칸: 五運 다섯 · 歲支의 오행 다섯 · 六氣 여섯');
    let s = await st(page);
    ok(s.n === 0 && s.lives === 4 && s.thread === 0 && s.w.A.on && s.w.C.on && s.w.B.on && s.free, '첫 해: 가닥 넷 · 물레 셋이 돎');
    ok((await page.textContent('#plate .gz')).replace(/[가-힣\s]/g, '').startsWith(s.id), '해 이름이 판에 뜸: ' + s.id);
    ok(Math.abs(s.dwell - 1) < 1e-9 && Math.abs(s.limit - 22) < 1e-9, '첫 해: 한 칸 1초 · 22초');
    ok(/1\s*\/\s*10해/.test(await page.textContent('#hudYear')) && /실\s*0\s*자/.test(await page.textContent('#hudThread')), '위쪽 줄: 1 / 10해 · 실 0자');
    ok(await page.locator('#panel .steps li').count() === 3 && /歲支|地支/.test(await page.textContent('#panel .steps')), '무엇을 보고 세우는지 세 줄');
    // 물레는 진짜 시계로, 0 → 1 → 2 차례로 돈다
    const a = s.w; await page.waitForTimeout(1250); s = await st(page);
    const go = Object.keys(s.w).map(k => (s.w[k].top - a[k].top + s.w[k].n) % s.w[k].n);
    ok(Object.keys(s.w).every(k => s.w[k].th < a[k].th) && go.every(x => x === 1 || x === 2), `1.25초 뒤 한두 칸 앞으로 (${go})`);
    ok(s.t > 1 && s.t < 2 && parseFloat(await page.evaluate(() => document.getElementById('barFill').style.width)) < 96, '시간 띠가 줄어듦');
    ok(await page.evaluate(() => { const w = window.__ml.W.B, back = (-w.th).toFixed(2); return w.labs.every(L => L.g.getAttribute('transform').endsWith(`rotate(${back})`)); }), '칸 글자는 늘 바로 서 있음');
    // 진짜 박자로 세우기: 맞는 칸이 바늘 밑에 오기를 기다렸다가 누른다
    await page.waitForFunction(d => window.__ml.top('A') === d, s.want.A, { timeout: 8000 }); await page.keyboard.press('KeyF'); s = await st(page);
    ok(!s.w.A.on && s.w.A.idx === s.want.A && s.w.C.on && s.w.B.on && s.phase === 'spin' && /가운데와 오른쪽이 남았어/.test(s.msg), '왼쪽 물레를 제때 세움(F)');
    ok(await page.evaluate(() => document.querySelector('#wheelA').classList.contains('stopped') && document.querySelectorAll('#wheelA .sec.at').length === 1), '선 칸만 밝게');
    { const b = await page.locator('#wheelA').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); } s = await st(page); ok(!s.w.A.on && s.phase === 'spin', '선 물레를 다시 눌러도 그대로');
    await page.waitForFunction(d => window.__ml.top('C') === d, s.want.C, { timeout: 8000 }); await page.keyboard.press('Space'); s = await st(page);
    ok(!s.w.C.on && s.w.C.idx === s.want.C && s.w.B.on && s.phase === 'spin' && /하나 남았어/.test(s.msg), '가운데 물레를 제때 세움(Space)');
    await page.keyboard.press('Space'); ok((await st(page)).w.B.on, 'Space 를 또 눌러도 오른쪽 물레는 돎');
    await page.waitForFunction(u => window.__ml.top('B') === u, s.want.B, { timeout: 8000 });
    { const b = await page.locator('#wheelB').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); }
    ok(!(await st(page)).w.B.on, '물레는 손을 떼기 전, 누르는 순간에 섬'); await page.mouse.up();
    await phase(page, 'call'); s = await st(page);
    ok(s.w.B.idx === s.want.B && s.lives === 4 && /셋 다 맞게/.test(s.msg), '六氣 물레를 눌러 세움 → 셋 다 맞음');
    ok(await page.evaluate(() => ['A', 'C', 'B'].every(k => document.getElementById('box' + k).classList.contains('ok'))), '맞은 물레에 초록 테');
    ok(await page.evaluate(v => { const w = window.__ml.W.B; return w.secs[v].classList.contains('at2') && document.querySelectorAll('#wheelB .sec.at, #wheelB .sec.at2').length === 2 && document.querySelectorAll('#wheelC .sec.at2').length === 0; }, s.y.v), '在泉 칸도 밝게(오른쪽 물레만)');
    ok(/司天.*在泉/.test(await page.textContent('#capB')) && /歲支/.test(await page.textContent('#capC')) && /大運/.test(await page.textContent('#capA')), '물레 밑에 무엇이 섰는지');
    ok(/正位/.test(await page.textContent('#capC')) && await page.locator('#panel .rule').count() === 4, '첫 해에는 正位인지와 견주는 법이 외치기 전에 보임');
    ok(await page.locator('#links .lk').count() === 0, '외치기 전에는 이름의 줄이 안 보임');
    // 외침
    ok(await page.locator('#panel .opt').count() === 6, '외침 단추 여섯');
    await page.keyboard.press('Enter'); s = await st(page);
    ok(s.phase === 'call' && /먼저 골라/.test(s.msg), '太過 · 不及을 안 고르면 못 외침');
    await page.click('[data-pick="sm:0"]'); ok(await page.locator('[data-pick="sm:0"].on').count() === 1, '이름 고르기');
    await page.click('[data-pick="sm:1"]'); ok(/太乙天符/.test(await page.textContent('#panel .tip')), '天符 + 歲會 = 太乙天符 안내');
    await page.keyboard.press('KeyQ'); await page.keyboard.press('KeyW'); ok(await page.locator('#panel .opt.on').count() === 0, '다시 누르면 풀림(Q · W)');
    for (const c of s.calls) for (const v of c.many ? c.want : [c.want]) await page.click(`[data-pick="${c.id}:${c.opts.indexOf(v)}"]`);
    ok(await page.locator('#panel .opt.on').count() === 1 + s.names.length, '골라 둔 것이 밝게');
    await page.click('[data-act="shout"]'); await phase(page, 'done'); s = await st(page);
    const base = 7 + 1 + (s.special ? 5 : 2);
    ok(s.perfect && s.mult === 1 && s.gain >= base && s.gain <= base + 2 && s.thread === s.gain && s.combo === 1, `첫 해를 다 맞힘: 실 +${s.gain}자`);
    ok(await page.locator('#panel .r.ok').count() === 5 && await page.locator('#panel .r.no').count() === 0 && await page.locator('#panel .why li').count() >= 4, '결과 다섯 줄 · 풀이 줄');
    ok(/다 맞았어/.test(s.msg) && /이음/.test(await page.textContent('#hudCombo')), '다 맞았다는 말 · 이음 표시');
    ok((await db(page)).book['yr/' + s.id][2] === 1, '통째로 맞힌 해가 장부에 남음');
    // 다음 해: 더 빨라짐 · 틀리게 세우면 가닥이 끊어지고 제자리로 돌려 보여 줌
    const w1 = s.w.A.w;
    await page.keyboard.press('Enter'); await phase(page, 'spin'); s = await st(page);
    ok(s.n === 1 && s.w.A.on && s.w.C.on && s.w.B.on && s.w.A.w > w1 && s.dwell < 1 && !s.free, '둘째 해: 물레가 빨라짐');
    ok(await page.evaluate(() => !document.querySelector('.wheel.stopped') && !document.querySelector('.wbox.ok') && !document.querySelector('.wheel.open')), '새 해에는 표시가 지워짐');
    s = await playYear(page, { off: { C: 1 }, wrong: ['tg'] }); let t = await st(page);
    ok(t.lives === 3 && t.w.C.top === s.want.C && t.w.C.shown === s.want.C && t.w.A.top === s.want.A, '가운데 물레를 틀리게 세움: 가닥 하나 · 맞는 칸으로 돌려 보여 줌');
    ok(await page.evaluate(() => document.getElementById('boxC').classList.contains('no') && document.getElementById('boxB').classList.contains('ok')) && await page.locator('#hudLives .lv i.off').count() === 1, '틀린 물레에 붉은 테 · 위쪽 줄의 가닥이 하나 꺼짐');
    ok(!t.perfect && t.mult === 1 && t.combo === 0 && t.gain === 5 + (s.special ? 5 : 2), `틀린 해: 실 +${t.gain}자 · 이음 끊김`);
    ok(await page.locator('#panel .r.no').count() === 2 && /세움/.test(await page.textContent('#panel .res')) && /라고 외침/.test(await page.textContent('#panel .res')), '틀린 줄에 무엇을 했는지 적힘');
    ok((await db(page)).book['ji/' + s.id[1]][2] === 0 && (await db(page)).book['ji/' + s.id[1]][1] === 1, '틀린 地支가 장부에 남음');
    // 시간이 다 되면 돌던 물레가 그 자리에 선다
    await page.keyboard.press('Space'); ok((await st(page)).phase === 'done', 'Space 로는 다음 해로 안 넘어감(세우기에만 씀)');
    await page.keyboard.press('Enter'); await phase(page, 'spin'); await hold(page, true); s = await st(page);
    for (const k of ['A', 'C', 'B']) await aim(page, k, (s.want[k] + 2) % s.w[k].n);
    await page.evaluate(() => { window.__ml.G.t = window.__ml.G.R.Y.limit - 0.03; window.__ml.hold(false); });
    await page.waitForFunction(() => window.__ml.G.phase !== 'spin', null, { timeout: 8000 }); await phase(page, 'call'); t = await st(page);
    ok(t.lives === 2 && /시간이 다 됐어/.test(t.msg) && ['A', 'C', 'B'].every(k => !t.w[k].on && t.w[k].top === s.want[k]), '시간 끝: 가닥 하나 · 세 물레 다 바로잡아 보여 줌');
    await page.keyboard.press('Digit1'); await page.keyboard.press('Enter'); await phase(page, 'done');
    // 가닥이 다 끊어지면 외침 없이 끝 → 결과 창 → 기록
    await page.keyboard.press('Enter'); await playYear(page, { off: { A: 1 } }); await page.keyboard.press('Enter'); await playYear(page, { off: { B: 2 } }); t = await st(page);
    ok(t.lives === 0 && t.over && !t.won && t.phase === 'done' && /가닥이 다 끊어졌어/.test(t.msg), '가닥이 다 끊어짐: 외침 없이 해가 닫힘');
    ok(await page.locator('#panel .r').count() === 3 && /결과 보기/.test(await page.textContent('#panel .big')) && await page.locator('#links .lk').count() === 0, '물레 세 줄만 · 결과 보기');
    await page.keyboard.press('Enter');
    ok(/가닥이 다 끊어졌어/.test(await page.textContent('#ovBody h2')) && /5번째 해/.test(await page.textContent('#ovBody h2')), '결과 창: 다섯 번째 해에서 멈춤');
    ok(await page.locator('#ovBody .slips li').count() >= 6 && !/undefined|null|NaN/.test(await page.textContent('#ovBody')), '이번에 틀린 대목이 줄줄이');
    const d = await db(page);
    ok(d.runs === 1 && d.wins === 0 && d.best === t.thread && d.seen === true && d.seen3 === true, '기록이 남음');
    await page.click('[data-act="title"]');
    ok(await page.isVisible('#scrTitle') && /1판 해서 0판/.test(await page.textContent('#best')) && /60갑자 1 \/ 60/.test(await page.textContent('#btnSixty')), '처음 화면에 기록 · 맞힌 해 하나');
    ok(page.errs.length === 0, '오류 없음(first) ' + page.errs.join(' | '));
    await page.context().close();
  },
  // 이름이 서는 해: 외친 뒤에 물레 사이에 줄이 놓이는가
  async links(browser) {
    const page = await open(browser, desk, 9, SEEN);
    await page.keyboard.press('Enter'); await playYear(page);
    const want = { '乙酉': '天符,歲會', '丁亥': '天符', '丁卯': '歲會', '庚子': '同天符', '辛丑': '同歲會', '甲辰': '歲會,同天符', '壬寅': '同天符', '甲子': '' };
    for (const id in want) {
      await force(page, id); await page.keyboard.press('Enter'); await playYear(page); const t = await st(page);
      const got = await page.evaluate(() => { const o = document.getElementById('links').getBoundingClientRect(), at = k => { const r = document.querySelector(`#wheel${k} .rim`).getBoundingClientRect(); return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, R: r.width / 2 }; }, w = { A: at('A'), C: at('C'), B: at('B') };
        return { list: Array.from(document.querySelectorAll('#links .lk:not(.tai)')).map(g => ({ name: g.querySelector('text').textContent, miss: g.classList.contains('miss'), ends: Array.from(g.querySelectorAll('circle')).map(c => { const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), k = Object.keys(w).find(k => Math.hypot(x - w[k].x, y - w[k].y) < w[k].R); return k + (y > w[k].y ? '아래' : '위'); }).join() })), tai: document.querySelectorAll('#links .tai').length }; });
      ok(t.id === id && t.perfect && got.list.map(x => x.name).join() === want[id] && got.list.every(x => !x.miss), `${id}: 줄 ${got.list.map(x => x.name).join(' · ') || '없음'}`);
      ok(got.list.every(x => x.ends === { 天符: 'A위,B위', 歲會: 'A위,C위', 同天符: 'A위,B아래', 同歲會: 'A위,B아래' }[x.name]), `${id}: 줄이 제 칸을 잇는다 ${JSON.stringify(got.list.map(x => x.ends))}`);
      ok(got.tai === (id === '乙酉' ? 1 : 0), `${id}: 太乙天符 이름표 ${got.tai}`);
      ok((await page.textContent('#capC')).includes(t.y && ['寅', '巳', '申', '亥'].includes(id[1]) ? '正位 아님' : '正位'), `${id}: 正位인지 적힘`);
      ok(await page.evaluate(b => { const e = document.querySelector('#wheelC .lab.at .me'); return !!e && e.textContent === b && getComputedStyle(e.parentNode).visibility === 'visible'; }, id[1]), `${id}: 가운데 물레의 선 칸에 그해의 地支가 보임`);
      if ((await st(page)).over) break;
    }
    await force(page, '癸酉'); await page.keyboard.press('Enter');
    if (!(await st(page)).over) { await playYear(page, { wrong: ['sm'] }); const t = await st(page); ok(t.lives === 4 && !t.perfect && await page.locator('#links .lk.miss').count() === 1, '놓친 이름은 붉은 줄로'); }
    ok(page.errs.length === 0, '오류 없음(links) ' + page.errs.join(' | '));
    await page.context().close();
  },
  // 표 보기: 첫 해는 거저 · 그 뒤로는 덤이 없음 · 보는 동안 물레와 시간이 멈춤
  async table(browser) {
    const page = await open(browser, desk, 77, SEEN);
    await page.click('[data-act="start"]'); await phase(page, 'spin');
    ok(!(await st(page)).ov, '놀이법을 본 적이 있으면 바로 시작');
    await page.waitForTimeout(200); await page.keyboard.press('KeyH'); let s = await st(page);
    ok(s.ov && !s.peek && /첫 해라 거저/.test(await page.textContent('#ovBody h2')), '첫 해의 표는 거저');
    const txt = await page.textContent('#ovBody');
    ok(await page.locator('#ovBody table').count() === 4 && /甲 · 己/.test(txt) && /子 · 午/.test(txt) && /대운 = 사천/.test(txt) && /丑 辰 未 戌/.test(txt), '표 넷: 天干 · 歲支의 오행 · 地支 · 同化');
    const a = await st(page); await page.waitForTimeout(400); const b = await st(page);
    ok(['A', 'C', 'B'].every(k => a.w[k].th === b.w[k].th) && a.t === b.t, '표를 보는 동안 물레와 시간이 멈춤');
    { const b = await page.locator('#wheelA').boundingBox(); await page.mouse.click(b.x + 20, b.y + 20); } ok((await st(page)).w.A.on, '표가 떠 있을 때는 물레가 안 섬');
    await page.keyboard.press('Escape'); await page.waitForTimeout(250); let t = await st(page);
    ok(!t.ov && t.w.A.th < b.w.A.th && t.t > b.t, '닫으면 다시 돎');
    await playYear(page); t = await st(page); ok(t.perfect && t.combo === 1, '첫 해는 표를 보고도 다 맞힌 해');
    await page.keyboard.press('Enter'); await phase(page, 'spin'); await page.click('[data-act="table"]');
    t = await st(page); ok(t.ov && t.peek && /덤/.test(await page.textContent('#ovBody h2')), '둘째 해의 표: 덤이 없다고 알림');
    await page.keyboard.press('Enter'); s = await playYear(page); t = await st(page);
    ok(!t.perfect && t.mult === 1 && t.combo === 0 && t.gain === 7 + 1 + (s.special ? 5 : 2) && /표를 봐서/.test(await page.textContent('#panel .gain')), '표를 본 해: 빠르기 덤 · 곱 · 이음 없음');
    ok(!(await db(page)).book['sm/' + s.id][0], '표를 보고 맞힌 것은 장부에 맞힘으로 안 남음');
    await page.keyboard.press('KeyH'); ok(/운기 한눈에/.test(await page.textContent('#ovBody h2')), '해가 닫힌 뒤의 표는 그냥 봄'); await page.keyboard.press('KeyH');
    ok(!(await st(page)).ov, 'H 로 닫음');
    await page.click('[data-act="quit"]'); ok(await page.isVisible('#scrTitle') && await page.evaluate(() => window.__ml.G.R === null), '그만 → 처음 화면');
    ok(page.errs.length === 0, '오류 없음(table) ' + page.errs.join(' | '));
    await page.context().close();
  },
  // 자판만으로 열 해를 다 맞히는 판 세 번(구름 낀 해 포함)
  async ten(browser) {
    let clouds = 0;
    await Promise.all([11, 12, 13].map(async seed => {
      const page = await open(browser, desk, seed, SEEN);
      await page.keyboard.press('Enter'); await phase(page, 'spin');
      let want = 0, combo = 0, t;
      for (let y = 0; y < 10; y++) {
        await phase(page, 'spin'); const s = await st(page);
        if (s.cloud) {
          clouds++;
          ok(await page.evaluate(() => document.getElementById('boxB').classList.contains('cloudy') && getComputedStyle(document.querySelector('#wheelB .cloud')).display !== 'none' && !document.getElementById('boxC').classList.contains('cloudy')), `seed ${seed}: 구름 낀 해에 六氣 물레 위쪽이 가려짐`);
          ok(/구름/.test(s.msg) && /구름/.test(await page.textContent('#hudYear')) && s.n >= 4, '구름 낀 해 안내 · 다섯째 해부터');
        } else ok(await page.evaluate(() => getComputedStyle(document.querySelector('#wheelB .cloud')).display === 'none'), '맑은 해에는 구름이 없음');
        await playYear(page); t = await st(page);
        const mult = [1, 1.5, 2, 2.5, 3][Math.min(combo, 4)], g = Math.round((7 + 2 + 1 + (s.special ? 5 : 2)) * mult);
        ok(t.perfect && t.mult === mult && t.gain === g, `seed ${seed} ${s.id}: 실 +${t.gain}자 (곱 ${mult})`);
        ok(await page.evaluate(() => !document.getElementById('boxB').classList.contains('cloudy')), '세운 뒤에는 구름이 걷힘');
        want += g; combo++;
        if (y < 9) await page.keyboard.press('Enter');
      }
      t = await st(page); ok(t.over && t.won && t.thread === want && t.lives === 4, `seed ${seed}: 열 해를 다 맞힘 · 실 ${t.thread}자`);
      await page.keyboard.press('Enter');
      ok(/열 해를 다 자았어/.test(await page.textContent('#ovBody h2')) && /틀린 대목이 없어/.test(await page.textContent('#ovBody')) && /10 \/ 60/.test(await page.textContent('#ovBody')), '결과 창: 다 자았어 · 맞힌 해 열');
      const d = await db(page); ok(d.runs === 1 && d.wins === 1 && d.best === want, '기록');
      await page.keyboard.press('Enter'); await phase(page, 'spin'); t = await st(page);
      ok(t.n === 0 && t.thread === 0 && t.lives === 4 && !t.ov, 'Enter 로 다시 열 해');
      ok(page.errs.length === 0, `오류 없음(seed ${seed}) ` + page.errs.join(' | '));
      await page.context().close();
    }));
    ok(clouds >= 1, `세 판에 구름 낀 해가 나옴 (${clouds})`);
  },
  // 60갑자 표 · 장부 · 예전 통계 읽기
  async sixty(browser) {
    const t0 = Math.floor(Date.now() / 60000), book = { 'yr/甲子': [2, 0, 2, t0], 'yr/乙丑': [1, 0, 1, t0], 'yr/丙寅': [0, 1, 0, t0] };
    let page = await open(browser, desk, 3, Object.assign({}, SEEN, { book, bookAt: Date.now() }));
    ok(/60갑자 2 \/ 60/.test(await page.textContent('#btnSixty')), '맞힌 해 둘');
    await page.click('#btnSixty');
    ok(await page.locator('.six .yr').count() === 60 && await page.locator('.six .yr.s3').count() === 1 && await page.locator('.six .yr.s2').count() === 1 && await page.locator('.six .yr.s1').count() === 1, '60갑자 표: 진함 하나 · 옅음 하나 · 틀림 하나');
    await page.click('[data-yr="14"]'); ok(/戊寅年/.test(await page.textContent('.more h3')) && await page.locator('.more .why li').count() >= 4 && await page.locator('.yr.on').count() === 1, '해를 누르면 풀이');
    await page.keyboard.press('Enter'); ok(!(await page.isVisible('#ov')) && await page.isVisible('#scrTitle'), '닫으면 처음 화면');
    ok(page.errs.length === 0, '오류 없음(sixty) ' + page.errs.join(' | '));
    // 틀린 해가 자주 나온다: 甲子만 빼고 다 아는 장부로 다섯 판을 열면 늘 甲子가 있다
    const all = {}; const ids = await page.evaluate(() => window.__ml.D.years.map(y => y.id)); ids.forEach(id => { all['sm/' + id] = [4, 0, 4, t0]; }); all['sm/戊午'] = [0, 2, 0, t0];
    await page.context().close();
    let hit = 0; for (const seed of [1, 2, 3, 4, 5]) { page = await open(browser, desk, seed, Object.assign({}, SEEN, { book: all, bookAt: Date.now() })); await page.keyboard.press('Enter'); await phase(page, 'spin'); if (await page.evaluate(() => window.__ml.G.R.items.some(x => window.__ml.D.years[x.yi].id === '戊午'))) hit++; await page.context().close(); }
    ok(hit >= 4, `하나만 틀린 장부: 다섯 판에 ${hit}판 그 해가 나옴`);
    // 장부가 없던 때에 쌓인 통계: 처음 열 때 읽어 들인다
    const ctx = await browser.newContext(desk); page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.addInitScript(s => { window.__seed = 8; if (!localStorage.getItem('mulle.v1')) localStorage.setItem('mulle.v1', JSON.stringify(s)); }, { v: 1, runs: 2, wins: 1, best: 90, sound: false, seen: true });
    await page.goto(URL + '?fast=1');
    await page.evaluate(async () => { await ST.ready; ST.begin('mulle', { mode: '열 해', name: '두 물레' }); ST.ask({ right: [['un/甲', '甲 → 土運'], ['qi/子', '子 → 司天 少陰君火']], q: '甲子年 물레' }); ST.ask({ right: [['tg/甲', '甲 → 太過'], ['sm/甲子', '甲子 → 同化 없음']], q: '甲子年 외침' }); ST.ask({ right: [['un/丙', '丙 → 水運']], wrong: [['qi/寅', '寅 → 司天 少陽相火']], q: '丙寅年 물레' }); ST.end('loss', { points: 10 }); await new Promise(r => setTimeout(r, 300)); });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('mulle.v1')); delete s.book; delete s.bookAt; localStorage.setItem('mulle.v1', JSON.stringify(s)); }); await page.reload(); await page.waitForTimeout(500);
    const d = await db(page); ok(d.book && d.book['un/甲'] && d.book['un/甲'][0] === 1 && d.book['qi/寅'][1] === 1 && d.book['yr/甲子'][2] === 1 && d.book['yr/丙寅'][1] === 1, '예전 통계가 장부로 옮겨짐 ' + JSON.stringify(d.book || null));
    ok(/60갑자 1 \/ 60/.test(await page.textContent('#btnSixty')) && d.runs === 2 && d.best === 90, '색이 차고 예전 기록은 그대로');
    await page.reload(); await page.waitForTimeout(400); ok(JSON.stringify((await db(page)).book) === JSON.stringify(d.book), '다시 열어도 두 번 더하지 않음');
    await page.click('[data-act="start"]'); ok(/놀이법/.test(await page.textContent('#ovBody h2')), '두 물레만 해 본 사람에게는 놀이법이 한 번 더 뜸');
    ok(errs.length === 0, '오류 없음(sixty 2) ' + errs.join(' | ')); await ctx.close();
  },
  // 화면 크기: 겹치거나 넘치는 곳이 없는가. 도는 때 · 외칠 때 · 풀이를 볼 때
  async sizes(browser) {
    const S = [['desktop', 1440, 760, 'T', 235], ['full', 1920, 1000, 'T', 235], ['viewer', 1200, 610, 'S', 190], ['hub', 1280, 660, 'S', 200], ['ipad', 1024, 768, 'T', 190], ['ipadP', 820, 1100, 'P', 170], ['phone', 390, 664, 'P', 108], ['small', 360, 560, 'P', 100], ['side', 750, 340, 'S', 105], ['side2', 667, 375, 'S', 95]];
    await Promise.all(S.map(async ([name, w, h, lay, rim]) => {
      const page = await open(browser, { viewport: { width: w, height: h }, hasTouch: w < 1100 }, 21, SEEN), P = m => `${name} ${w}×${h}: ${m}`;
      ok(await page.evaluate(() => { const t = document.getElementById('scrTitle'), b = t.querySelector('.big').getBoundingClientRect(); return t.scrollWidth <= t.clientWidth && b.top >= 0 && b.bottom <= innerHeight; }), P('처음 화면: 「물레 돌리기」가 보임'));
      await page.click('[data-act="start"]'); await phase(page, 'spin'); await hold(page, true);
      const look = async (when, o) => {
        const b = await rects(page), all = [...b.w, ...b.cap];
        ok(b.sw <= b.W && b.sh <= b.H && b.lay === lay, P(`${when} 넘치지 않음 · 짜임 ${b.lay}`));
        ok(b.w.length === 3 && b.rim.every(x => x.w >= rim) && b.rim.every((x, i) => !i || b.rim[i - 1].r < x.l), P(`${when} 물레 셋이 나란히 · 지름 ${Math.round(b.rim[0].w)}px`));
        ok(!all.some(x => cut(x, b.plate) || cut(x, b.panel) || cut(x, b.msg)) && !cut(b.panel, b.msg) && !cut(b.panel, b.plate) && b.msg.b <= b.H + 1 && b.hud.h < 40, P(`${when} 물레 · 해 이름 · 오른쪽 칸 · 아랫말이 안 겹침`));
        ok(!b.top.some((x, i) => b.top.some((y, j) => i < j && cut(x, y))) && !b.top.some(x => cut(x, b.plate)), P(`${when} 바늘 위의 이름이 안 겹침`));
        ok(!b.side.some(x => cut(x, b.panel) || cut(x, b.plate) || x.l < 0 || x.r > b.W), P(`${when} 바깥 자리 이름이 칸 안에`));
        if (b.big) ok(b.big.b <= b.panel.b + 1 && b.big.t >= b.panel.t, P(`${when} 단추가 늘 보임`));
        ok(b.wide <= 0, P(`${when} 칸이 옆으로 안 넘침 (${b.wide})`));
        if (o === 'fit') ok(b.over <= 1, P(`${when} 스크롤 없이 다 보임 (${b.over})`));
        return b;
      };
      await look('돌 때', 'fit');
      const s = await st(page); for (const k of ['A', 'C', 'B']) { await aim(page, k, s.want[k]); await page.click('#wheel' + k); }
      await phase(page, 'call'); const tight = name === 'side' || name === 'side2' || name === 'small';
      await look('첫 해 외칠 때', tight ? '' : 'fit');
      for (const c of s.calls) for (const v of c.many ? c.want : [c.want]) await page.click(`[data-pick="${c.id}:${c.opts.indexOf(v)}"]`);
      await page.click('[data-act="shout"]'); await phase(page, 'done'); await look('풀이', '');
      await force(page, '戊午'); await page.click('[data-act="next"]'); await playYear(page); await look('太乙天符 풀이', name === 'side' || name === 'side2' || name === 'small' ? '' : 'fit');
      ok(await page.evaluate(() => { const o = document.getElementById('plate').getBoundingClientRect(); return Array.from(document.querySelectorAll('#links rect')).every(r => { const b = r.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= o.bottom - 1; }); }), P('이름표가 해 이름을 안 가림'));
      await page.click('[data-act="next"]'); await playYear(page, { off: { A: 1, B: 1 }, wrong: ['tg', 'sm'] }); await look('다 틀린 풀이', '');
      await page.click('[data-act="table"]'); ok(await page.evaluate(() => { const b = document.getElementById('ovBody').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 1 && document.getElementById('ovBody').scrollWidth <= document.getElementById('ovBody').clientWidth; }), P('표가 화면 안에')); await page.keyboard.press('Escape');
      await page.click('[data-act="quit"]'); await page.click('#btnSixty'); await page.click('[data-yr="54"]'); ok(await page.evaluate(() => { const b = document.getElementById('ovBody').getBoundingClientRect(), y = Array.from(document.querySelectorAll('.six .yr')); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 1 && document.getElementById('ovBody').scrollWidth <= document.getElementById('ovBody').clientWidth && y.every(e => e.scrollWidth <= e.clientWidth + 1) && Math.min(...y.map(e => e.getBoundingClientRect().width)) >= 26; }), P('60갑자 표가 화면 안에'));
      ok(page.errs.length === 0, P('오류 없음 ') + page.errs.join(' | '));
      await page.context().close();
    }));
  },
  // 휴대폰: 눌러서 한 해 · 창을 돌리면 물레가 다시 맞춰짐
  async phone(browser) {
    const page = await open(browser, { ...devices['iPhone 14'] }, 21, SEEN);
    await page.tap('[data-act="start"]'); await phase(page, 'spin'); await hold(page, true); const s = await st(page);
    for (const k of ['B', 'A', 'C']) { await aim(page, k, s.want[k]); await page.tap('#wheel' + k); }
    await phase(page, 'call'); await hold(page, false);
    for (const c of s.calls) for (const v of c.many ? c.want : [c.want]) await page.tap(`[data-pick="${c.id}:${c.opts.indexOf(v)}"]`);
    await page.tap('[data-act="shout"]'); await phase(page, 'done'); let t = await st(page);
    ok(t.perfect && t.thread === t.gain, '휴대폰: 오른쪽 물레부터 눌러서 한 해를 다 맞힘');
    await page.tap('[data-act="next"]'); await phase(page, 'spin'); ok((await st(page)).n === 1, '휴대폰: 다음 해');
    const a = await rects(page); await page.setViewportSize({ width: 750, height: 340 }); await page.waitForTimeout(150); const b = await rects(page);
    ok(a.lay === 'P' && b.lay === 'S' && b.sw <= 750 && b.rim[0].w > 100 && !b.w.some(x => cut(x, b.panel)), '휴대폰을 눕히면 짜임이 바뀜');
    ok(page.errs.length === 0, '오류 없음(phone) ' + page.errs.join(' | '));
    await page.context().close();
  },
  // 소리 단추 · 다시 열어도 기록이 남음
  async keep(browser) {
    const page = await open(browser, desk, 31, Object.assign({}, SEEN, { runs: 3, wins: 2, best: 150, sound: true }));
    ok(/3판 해서 2판/.test(await page.textContent('#best')) && /150자/.test(await page.textContent('#best')) && /소리 켬/.test(await page.textContent('#btnSound')), '기록 · 소리 상태가 다시 보임');
    await page.click('#btnSound'); ok(/소리 끔/.test(await page.textContent('#btnSound')) && (await db(page)).sound === false, '소리 끔이 저장됨');
    await page.click('[data-act="how"]'); ok(/놀이법/.test(await page.textContent('#ovBody h2')), '놀이법 다시 보기'); await page.keyboard.press('Escape'); ok(await page.isVisible('#scrTitle') && !(await page.isVisible('#ov')), '닫으면 처음 화면');
    ok(page.errs.length === 0, '오류 없음(keep) ' + page.errs.join(' | '));
    await page.context().close();
  },
  // 기다림을 없애지 않은 진짜 빠르기로 두 해(맞게 한 번 · 틀리게 한 번)
  async real(browser) {
    const page = await open(browser, desk, 0, SEEN, true);
    await page.keyboard.press('Enter'); await phase(page, 'spin'); let s = await st(page);
    for (const k of ['A', 'C', 'B']) { await page.waitForFunction(([k, d]) => window.__ml.top(k) === d, [k, s.want[k]], { timeout: 9000 }); await page.keyboard.press(KEYS[k]); }
    let t = await st(page); ok(t.phase === 'judge' && ['A', 'C', 'B'].every(k => t.w[k].idx === s.want[k]), '진짜 빠르기: F · Space · J 로 셋 다 세움 → 채점 중');
    await phase(page, 'call'); await page.waitForTimeout(300); t = await st(page);
    ok(t.lives === 4 && ['A', 'C', 'B'].every(k => { const c = 360 / t.w[k].n; return Math.abs(t.w[k].th - Math.round(t.w[k].th / c) * c) < .01; }), '선 물레는 칸 한가운데에 딱 맞춰 섬');
    for (const k of callKeys(s)) await page.keyboard.press(k);
    await page.keyboard.press('Enter'); await phase(page, 'done'); t = await st(page); ok(t.perfect && t.gain >= 10, `진짜 빠르기: 첫 해를 다 맞힘 (실 +${t.gain}자)`);
    await page.keyboard.press('Enter'); await phase(page, 'spin'); s = await st(page);
    for (const [k, off] of [['A', 1], ['C', 0], ['B', 0]]) { await page.waitForFunction(([k, d]) => window.__ml.top(k) === d, [k, (s.want[k] + off) % s.w[k].n], { timeout: 9000 }); await page.keyboard.press(KEYS[k]); }
    await phase(page, 'call'); await page.waitForTimeout(900); t = await st(page);
    ok(t.lives === 3 && t.w.A.top === s.want.A && t.w.A.th % 72 === 0 && t.w.A.shown === s.want.A, '진짜 빠르기: 틀린 물레가 맞는 칸까지 돌아가서 섬');
    const rows = await require('../../kit/test/rec.cjs')(page, 'mulle', ok, { right: true, wrong: true, quiz: 3 });
    ok(rows.some(r => r.events.some(e => (e.direct || []).some(k => k.startsWith('ji/')))), '통계: 歲支의 오행도 남음');
    ok(page.errs.length === 0, '오류 없음(real) ' + page.errs.join(' | '));
    await page.context().close();
  }
};

(async () => {
  const want = process.argv.slice(2).filter(a => PART[a]), names = want.length ? want : Object.keys(PART), browser = await chromium.launch();
  await Promise.all(names.map(async k => { const t = Date.now(); try { await PART[k](browser); } catch (e) { fails.push(k); console.log(`  ✗ ${k} 조각이 멈춤: ${e.stack || e}`); } if (process.env.TIME) console.log(`  ${k} ${((Date.now() - t) / 1000).toFixed(1)}초`); }));
  await browser.close();
  console.log(fails.length ? `ui FAIL ${fails.length}/${n}` : `ui ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
