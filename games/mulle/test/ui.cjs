// 천기 물레 — 화면 검사.  node test/ui.cjs [조각 이름 …]   (묶은 페이지를 ?fast=1 로 연다: 장면 사이의 기다림만 없앤다. 물레는 진짜 시계로 돈다)
const { chromium, devices } = require('playwright');
const path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
const URL = 'file://' + PAGE;
let n = 0; const fails = [];
const ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } };
const SEEN = { v: 1, runs: 0, wins: 0, best: 0, sound: false, seen: true, seen3: true };
const KEYS = { A: 'KeyF', C: 'Space', B: 'KeyJ' }, CALLKEY = ['1234567890', 'QWERTY', 'ASD'];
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
  return { phase: G.phase, n: Y.n, id: Y.y ? Y.y.id : Y.q.id, qid: Y.q.id, mode: R.mode, lv: R.lv, aid: Y.aid, tell: Y.q.calls.filter(c => c.tell).length, y: Y.y, special: !!Y.y && ML.isSpecial(Y.y), names: Y.y && R.mode === 'same' ? ML.truth(Y.y) : [],
    want: Object.fromEntries(Y.q.wheels.map(x => [x.slot, x.want])), calls: Y.q.calls.map(c => ({ id: c.id, many: !!c.many, want: c.want, opts: c.opts.map(o => o.v), pts: c.pts })), wpts: Y.q.wheels.reduce((a, x) => a + x.pts, 0),
    cloud: Y.cloud, peek: Y.peek, free: Y.free, dwell: Y.dwell, limit: Y.limit, t: G.t, lives: R.lives, thread: R.thread, combo: R.combo, over: R.over, won: R.won, all: R.n, U: R.U,
    gain: Y.gain, mult: Y.mult, perfect: Y.perfect, w, ov: !document.getElementById('ov').hidden, msg: document.getElementById('msg').textContent, log: R.log.length };
});
const db = page => page.evaluate(() => JSON.parse(localStorage.getItem('mulle.v1')));
const phase = (page, p) => page.waitForFunction(p => p.split('|').includes(window.__ml.G.phase), p, { timeout: 8000 });
const hold = (page, v) => page.evaluate(v => window.__ml.hold(v), v);
const aim = (page, k, i) => page.evaluate(([k, i]) => { const w = window.__ml.W[k]; w.ease = null; w.th = window.__ml.ML.angleAt(w.th, i, w.n); }, [k, i]);   // 칸 i 를 바늘 밑에 가져다 둔다(멈춰 둔 동안)
const force = (page, id) => page.evaluate(id => { const { G, D } = window.__ml, yi = x => D.years.findIndex(y => y.id === x); G.R.items[G.R.i + 1] = typeof id === 'string' ? { yi: yi(id) } : Object.assign({}, id, id.id ? { yi: yi(id.id) } : {}); }, id);      // 다음 해(물음)를 정해 둔다
const isHow = page => page.evaluate(() => window.__ml.G.ovKind === 'how' && !document.getElementById('ov').hidden);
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
  return { w: live.map(k => id('wheel' + k)), cap: live.map(k => id('cap' + k)), rim: live.map(k => r(document.querySelector(`#wheel${k} .rim`))), top: live.map(k => r(document.querySelector(`#wheel${k} .pos.top`))), side: live.map(k => Array.from(document.querySelectorAll(`#wheel${k} .names .side`)).map(g => { if (getComputedStyle(g).visibility === 'hidden' || getComputedStyle(g).display === 'none') return null; const l = Array.from(g.querySelectorAll('.pos')).filter(e => getComputedStyle(e).display !== 'none' && e.textContent).map(r); return l.length ? { l: Math.min(...l.map(x => x.l)), r: Math.max(...l.map(x => x.r)), t: Math.min(...l.map(x => x.t)), b: Math.max(...l.map(x => x.b)) } : null; }).filter(Boolean)),
    spill: Array.from(p.querySelectorAll('.opt, .r, td, th, .grp h3, .big, .steps li')).filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim().slice(0, 16)),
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
    ok(await isHow(page) && /세 물레/.test(await page.textContent('#ovBody h2')), '처음에는 놀이법이 먼저 뜸');
    await page.keyboard.press('Enter'); await phase(page, 'spin');
    ok(await page.evaluate(() => ['A', 'C', 'B'].map(k => document.querySelectorAll(`#wheel${k} .sec`).length).join()) === '5,5,6', '물레 칸: 五運 다섯 · 歲支의 오행 다섯 · 六氣 여섯');
    let s = await st(page);
    ok(s.n === 0 && s.lives === 4 && s.thread === 0 && s.w.A.on && s.w.C.on && s.w.B.on && s.free, '첫 해: 가닥 넷 · 물레 셋이 돎');
    ok((await page.textContent('#plate .gz')).replace(/[가-힣\s]/g, '').startsWith(s.id), '해 이름이 판에 뜸: ' + s.id);
    ok(Math.abs(s.dwell - 1) < 1e-9 && Math.abs(s.limit - 22) < 1e-9, '첫 해: 한 칸 1초 · 22초');
    ok(/1\s*\/\s*10해/.test(await page.textContent('#hudYear')) && /실\s*0\s*자/.test(await page.textContent('#hudThread')), '위쪽 줄: 1 / 10해 · 실 0자');
    ok(await page.locator('#panel .steps li').count() === 3 && /歲支|地支/.test(await page.textContent('#panel .steps')), '무엇을 보고 세우는지 세 줄');
    // 물레는 진짜 시계로, 0 → 1 → 2 차례로 돈다
    const a = s.w; await page.waitForFunction(t => window.__ml.G.t > t + 1.2, s.t, { timeout: 15000 }); s = await st(page);      // 기계가 바빠 그림이 밀려도 같은 만큼 보도록 놀이의 시계로 잰다
    const go = Object.keys(s.w).map(k => (s.w[k].top - a[k].top + s.w[k].n) % s.w[k].n);
    ok(Object.keys(s.w).every(k => s.w[k].th < a[k].th) && go.every(x => x === 1 || x === 2), `1.25초 뒤 한두 칸 앞으로 (${go})`);
    ok(s.t > 1.2 && s.t < 2.6 && parseFloat(await page.evaluate(() => document.getElementById('barFill').style.width)) < 96, '시간 띠가 줄어듦');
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
    await page.keyboard.press('Escape'); await page.waitForFunction(t => window.__ml.G.t > t, b.t, { timeout: 8000 }); let t = await st(page);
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
      ok(/열 해를 다 자았어/.test(await page.textContent('#ovBody h2')) && /틀린 대목이 없어/.test(await page.textContent('#ovBody')) && /10 \/ 60/.test(await page.textContent('#ovBody')) && /어려움.*올랐어/.test(await page.textContent('#ovBody .moved')), '결과 창: 다 자았어 · 맞힌 해 열 · 난이도가 오름');
      const d = await db(page); ok(d.runs === 1 && d.wins === 1 && d.best === want, '기록');
      await page.keyboard.press('Enter'); await phase(page, 'spin'); t = await st(page);
      ok(t.n === 0 && t.thread === 0 && t.lv === 3 && t.lives === 3 && !t.ov, '다 맞히면 맞춤 난이도가 어려움으로 오르고, Enter 로 다시 열 해');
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
    await page.click('[data-act="start"]'); ok(await isHow(page) && /세 물레/.test(await page.textContent('#ovBody h2')), '두 물레만 해 본 사람에게는 놀이법이 한 번 더 뜸');
    ok(errs.length === 0, '오류 없음(sixty 2) ' + errs.join(' | ')); await ctx.close();
  },
  // 화면 크기: 겹치거나 넘치는 곳이 없는가. 도는 때 · 외칠 때 · 풀이를 볼 때
  async sizes(browser) {
    const S = [['desktop', 1440, 760, 'T', 235], ['full', 1920, 1000, 'T', 235], ['viewer', 1200, 610, 'S', 190], ['hub', 1280, 660, 'S', 200], ['ipad', 1024, 768, 'T', 190], ['ipadP', 820, 1100, 'P', 170], ['phone', 390, 664, 'P', 108], ['small', 360, 560, 'P', 100], ['side', 750, 340, 'S', 105], ['side2', 667, 375, 'S', 95]];
    await Promise.all(S.map(async ([name, w, h, lay, rim]) => {
      const page = await open(browser, { viewport: { width: w, height: h }, hasTouch: w < 1100 }, 21, SEEN), P = m => `${name} ${w}×${h}: ${m}`;
      ok(await page.evaluate(() => { const t = document.getElementById('scrTitle'), b = t.querySelector('.big').getBoundingClientRect(); return t.scrollWidth <= t.clientWidth && b.top >= 0 && b.bottom <= innerHeight; }), P('처음 화면: 「물레 돌리기」가 보임'));
      await page.click('[data-act="start"]'); await phase(page, 'spin'); await hold(page, true);
      const look = async (when, o, cnt, min) => {
        const b = await rects(page), all = [...b.w, ...b.cap];
        ok(b.sw <= b.W && b.sh <= b.H && b.lay === lay, P(`${when} 넘치지 않음 · 짜임 ${b.lay}`));
        ok(b.w.length === (cnt || 3) && b.rim.every(x => x.w >= (min || rim)) && b.rim.every((x, i) => !i || b.rim[i - 1].r < x.l), P(`${when} 물레 ${b.w.length}개가 나란히 · 지름 ${Math.round(b.rim[0].w)}px`));
        ok(!all.some(x => cut(x, b.plate) || cut(x, b.panel) || cut(x, b.msg)) && !cut(b.panel, b.msg) && !cut(b.panel, b.plate) && b.msg.b <= b.H + 1 && b.hud.h < 40, P(`${when} 물레 · 해 이름 · 오른쪽 칸 · 아랫말이 안 겹침`));
        ok(!b.top.some((x, i) => b.top.some((y, j) => i < j && cut(x, y))) && !b.top.some(x => cut(x, b.plate)), P(`${when} 바늘 위의 이름이 안 겹침`));
        ok(!b.side.flat().some(x => cut(x, b.panel) || cut(x, b.plate) || cut(x, b.msg) || x.l < 0 || x.r > b.W), P(`${when} 바깥 자리 이름이 칸 안에`)); ok(!b.side.some(a => a.some((x, i) => a.some((y, j) => i < j && cut(x, y)))), P(`${when} 바깥 자리 이름끼리 안 겹침`)); ok(!b.spill.length, P(`${when} 글이 제 칸을 안 넘침 ${b.spill}`));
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
  // 처음 화면: 판 고르기 · 난이도 고르기 · 판마다 따로 남는 기록
  async pick(browser) {
    const page = await open(browser, desk, 5, SEEN);
    ok(await page.locator('#modes .mode').count() === 8 && (await page.textContent('#modes .mode.on b')) === '세 물레' && await page.locator('#lvRow .lv').count() === 4 && /맞춤\s*보통/.test(await page.textContent('#lvRow .on')), '판 일곱과 엽전 놀이 · 처음에는 「세 물레」 · 맞춤(보통)');
    ok(await page.evaluate(() => Array.from(document.querySelectorAll('.mode em')).map(e => e.textContent.replace(/\s/g, '')).join()) === '0/60,0/100,0/72,0/30,0/36,0/118,0/60,0/6', '판마다 맞힌 수 / 물을 수 있는 것 · 갚은 빚');
    await page.keyboard.press('Digit3'); ok((await db(page)).mode === 'seat' && (await page.textContent('#modes .mode.on b')) === '客氣의 자리' && /在泉의 左間/.test(await page.textContent('#line')) && /맞춤\s*쉬움/.test(await page.textContent('#lvRow .on')), '숫자로 판을 고름 · 새 판의 맞춤은 쉬움에서');
    await page.click('[data-lv="3"]'); ok((await db(page)).lvMode === 3 && await page.locator('[data-lv="3"].on').count() === 1, '난이도를 직접 고름');
    await page.click('[data-mode="yun"]'); ok((await db(page)).mode === 'yun' && await page.isVisible('#scrTitle') && await page.locator('[data-lv="3"].on').count() === 1, '다른 판을 눌러도 고른 난이도는 그대로');
    await page.click('[data-mode="yun"]'); ok(await isHow(page) && /主運과 客運/.test(await page.textContent('#ovBody h2')), '고른 판을 한 번 더 누르면 시작 · 처음 여는 판은 놀이법부터');
    await page.keyboard.press('Enter'); await phase(page, 'spin'); let s = await st(page); ok(s.mode === 'yun' && s.lv === 3 && s.lives === 3 && !s.aid && /어려움/.test(await page.textContent('#hudYear')), '어려움으로 시작: 가닥 셋 · 귀띔 없음');
    await page.click('[data-act="quit"]'); ok(await page.isVisible('#scrTitle') && (await db(page)).how.yun === 1, '그만 → 처음 화면');
    await page.click('[data-lv="auto"]'); await page.keyboard.press('Enter'); await phase(page, 'spin'); s = await st(page); ok(s.mode === 'yun' && s.lv === 1 && s.lives === 5 && s.aid, '맞춤: 쉬움으로 시작 · 가닥 다섯 · 귀띔');
    await page.click('[data-act="quit"]');
    // 표: 판마다 한 장씩 갈아 보기
    await page.keyboard.press('KeyH'); ok(await page.evaluate(() => window.__ml.G.ovKind === 'table') && await page.locator('#ovBody .chip').count() === 7 && (await page.textContent('#ovBody .chip.on')) === '主運과 客運', '처음 화면의 H: 고른 판의 표');
    for (const m of ['same', 'yun', 'seat', 'host', 'meet', 'name', 'whole']) { await page.click(`#ovBody [data-tab="${m}"]`); const t = await page.textContent('#ovBody'); ok(await page.locator('#ovBody table').count() >= 1 && !/undefined|NaN|null/.test(t) && await page.evaluate(m => document.querySelector('#ovBody .chip.on').dataset.tab === m, m), `표 「${m}」`); }
    await page.keyboard.press('Escape');
    for (const m of ['same', 'yun', 'seat', 'host', 'meet', 'name', 'whole']) { await page.evaluate(m => window.__ml.pickMode(m), m); await page.click('[data-act="how"]'); const t = await page.textContent('#ovBody'); ok(await isHow(page) && await page.locator('#ovBody ol li').count() >= 6 && !/undefined|NaN|null/.test(t), `놀이법 「${m}」`); await page.keyboard.press('Escape'); }
    ok(page.errs.length === 0, '오류 없음(pick) ' + page.errs.join(' | ')); await page.context().close();
  },
  // 새 판 여섯 × 난이도 셋: 자판만으로 끝까지. 귀띔 · 가림 · 기록 · 장부
  async modes(browser) {
    const jobs = []; for (const m of ['yun', 'seat', 'host', 'meet', 'name', 'whole']) for (const lv of [1, 2, 3]) jobs.push([m, lv]);
    const one = async ([m, lv]) => {
      const page = await open(browser, desk, 40 + lv, Object.assign({}, SEEN, { mode: m, lvMode: lv, how: { [m]: 1 } })), P = x => `${m} ${lv}: ${x}`, kinds = new Set();
      await page.keyboard.press('Enter'); await phase(page, 'spin'); let t, want = 0, asked = 0;
      for (let i = 0; ; i++) {
        await phase(page, 'spin'); const s = await st(page), slots = Object.keys(s.w), txt = () => page.textContent('#scrGame'); kinds.add(/인 해$/.test(s.qid) ? '거꾸로' : slots.join('') + s.calls.map(c => c.id).join());
        ok(s.mode === m && s.lv === lv && s.n === i && s.aid === (lv === 1 || (lv === 2 && i === 0)), P(`${i + 1}째 물음 · 귀띔 ${s.aid}`));
        ok(await page.locator('#panel .steps li').count() === slots.length && await page.locator('#panel .aid').count() === (s.aid ? 1 : 0) && !/undefined|NaN|null/.test(await txt()), P(`${s.qid}: 세울 물레 ${slots.length}개 · 귀띔`));
        ok(await page.evaluate(() => window.__ml.live().every(k => { const q = window.__ml.W[k].q, h = document.getElementById('box' + k).classList.contains('hush'); return h === (q.hush === 2 || (q.hush === 1 && !window.__ml.G.R.Y.aid)); }) && (!window.__ml.W.C.kind || window.__ml.W.C.kind !== 'mq' || document.getElementById('boxC').classList.contains('veil') === (window.__ml.G.R.lv === 3))), P(`${s.qid}: 답이 보이는 바깥 이름은 귀띔이 있을 때만`));
        await playYear(page); t = await st(page); asked++; want += t.gain;
        ok(t.perfect && t.lives === s.lives && await page.locator('#panel .r.ok').count() === slots.length + s.calls.length && await page.locator('#panel .r.no').count() === 0 && await page.locator('#panel .grid').count() >= 1 && await page.locator('#panel .grid td.at').count() >= 1 && !/undefined|NaN|null/.test(await txt()), P(`${s.qid}: 다 맞음 · 풀이 표`));
        ok(await page.evaluate(() => !document.querySelector('.wbox.hush, .wbox.veil')), P('풀이 때는 바깥 이름이 보임'));
        if (t.over) break; await page.keyboard.press('Enter');
      }
      ok(t.won && asked === t.all && t.thread === want && t.lives === t.U.lives, P(`끝까지 · 실 ${t.thread}자`));
      if (m === 'seat' || m === 'host') ok(kinds.size > 1, P('거꾸로 묻는 물음도 나옴 ' + [...kinds]));
      await page.keyboard.press('Enter'); ok(/다 자았어/.test(await page.textContent('#ovBody h2')) && await page.locator('#ovBody .moved').count() === 0 && !/undefined|NaN|null/.test(await page.textContent('#ovBody')), P('결과 창 · 직접 고른 난이도는 안 움직임'));
      const d = await db(page); ok(d.runs === 0 && d.m[m].runs === 1 && d.m[m].wins === 1 && d.m[m].best === want && !d.lv[m], P('기록은 그 판에만'));
      const got = await page.evaluate(m => window.__ml.ML.progress(window.__ml.D, m, window.__ml.db().book)[0], m); ok(got >= (m === 'whole' ? 6 : 8), P(`맞힌 것 ${got}가지가 장부에`));
      await page.click('#ovBody [data-act="study"]'); ok(await page.isVisible('#scrTitle') && await page.evaluate(m => window.__ml.G.ovKind === 'table' && document.querySelector('#ovBody .chip.on').dataset.tab === m, m) && (m === 'whole' && lv === 1 || await page.locator('#ovBody .k2').count() >= 1), P('결과 창의 「표」: 맞힌 칸에 금색 밑줄')); await page.keyboard.press('Escape');
      ok(new RegExp(`${got} / `).test(await page.textContent('.mode.on em')), P('처음 화면의 카드에 맞힌 수'));
      ok(page.errs.length === 0, P('오류 없음 ') + page.errs.join(' | ')); await page.context().close();
    };
    for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map(one));
  },
  // 새 판에서 틀리기: 물레 · 외침 · 시간 · 네 개 고르기 · 맞춤이 내려감
  async miss(browser) {
    await Promise.all(['yun', 'seat', 'host', 'meet', 'name', 'whole'].map(async m => {
      const page = await open(browser, desk, 61, Object.assign({}, SEEN, { mode: m, lv: { [m]: 2 }, how: { [m]: 1 } })), P = x => `${m} 틀리기: ${x}`;
      await page.keyboard.press('Enter'); await phase(page, 'spin'); let s = await st(page), t; ok(s.lv === 2, P('맞춤이 정한 단으로 시작'));
      await playYear(page, { wrong: s.calls.map(c => c.id) }); t = await st(page);
      ok(!t.perfect && t.lives === 4 && t.gain === s.wpts + (t.mult === 1 ? 0 : 0) + (s.free ? t.gain - s.wpts : 0) && await page.locator('#panel .r.no').count() === s.calls.length && /라고 외침|고르지 않고/.test(await page.textContent('#panel .res')), P(`외침을 다 틀림 · 실 +${t.gain}자`));
      await page.keyboard.press('Enter'); await phase(page, 'spin'); s = await st(page); const slots = Object.keys(s.w);
      await playYear(page, { off: { [slots[0]]: 1 } }); t = await st(page);
      ok(t.lives === 3 && t.w[slots[0]].shown === s.want[slots[0]] && t.w[slots[0]].top === s.want[slots[0]] && await page.locator('#panel .r.no').count() === 1 && /에 세움/.test(await page.textContent('#panel .r.no')), P('물레를 틀리게 세우면 가닥 하나 · 맞는 칸으로 돌아감'));
      // 시간이 다 됨
      await page.keyboard.press('Enter'); await phase(page, 'spin'); await hold(page, true); s = await st(page); for (const k of Object.keys(s.w)) await aim(page, k, (s.want[k] + 2) % s.w[k].n);
      await page.evaluate(() => { window.__ml.G.t = window.__ml.G.R.Y.limit - .03; window.__ml.hold(false); }); await phase(page, 'call'); t = await st(page);
      ok(t.lives === 2 && /시간이 다 됐어/.test(t.msg) && Object.keys(t.w).every(k => t.w[k].top === s.want[k]), P('시간이 다 되면 물레를 다 바로잡아 보여 줌'));
      // 덜 고르고 외치기
      await page.keyboard.press('Enter'); t = await st(page); ok(t.phase === 'call' && /먼저 골라|골라야 해/.test(t.msg), P('덜 고르면 못 외침'));
      for (const k of callKeys(s)) await page.keyboard.press(k); await page.keyboard.press('Enter'); await phase(page, 'done');
      // 가닥이 다 끊어질 때까지
      for (let i = 0; i < 4 && !(await st(page)).over; i++) { await page.keyboard.press('Enter'); await phase(page, 'spin'); await playYear(page, { off: Object.fromEntries(Object.keys((await st(page)).w).map(k => [k, 1])) }); }
      t = await st(page); ok(t.over && !t.won, P('가닥이 다 끊어짐')); await page.keyboard.press('Enter');
      ok(/끊어졌어/.test(await page.textContent('#ovBody h2')) && /쉬움.*내려갔어/.test(await page.textContent('#ovBody .moved')) && (await db(page)).lv[m] === 1 && await page.locator('#ovBody .slips li').count() >= 4 && !/undefined|NaN|null/.test(await page.textContent('#ovBody')), P('결과 창: 틀린 대목 · 맞춤이 쉬움으로 내려감'));
      await page.keyboard.press('Enter'); await phase(page, 'spin'); ok((await st(page)).lv === 1, P('다음 판은 쉬움'));
      ok(page.errs.length === 0, P('오류 없음 ') + page.errs.join(' | ')); await page.context().close();
    }));
    // 절기 넷 고르기: 셋만 고르면 못 외치고, 하나를 풀고 다른 것을 고르면 된다
    const page = await open(browser, desk, 3, Object.assign({}, SEEN, { mode: 'host', lvMode: 2, how: { host: 1 } })); await page.keyboard.press('Enter'); await phase(page, 'spin'); await page.evaluate(() => { const { G } = window.__ml; G.R.items[1] = { n: 3, at: 2 }; }); await playYear(page); await page.keyboard.press('Enter'); await phase(page, 'spin'); await hold(page, true);
    const s = await st(page); await aim(page, 'C', s.want.C); await page.keyboard.press('Space'); await phase(page, 'call'); const c = s.calls[0], bad = c.opts.findIndex(v => !c.want.includes(v));
    ok(c.many && c.opts.length === 8 && c.want.length === 4, '절기 여덟 가운데 넷'); await page.click(`[data-pick="${c.id}:${bad}"]`); for (const v of c.want.slice(0, 2)) await page.click(`[data-pick="${c.id}:${c.opts.indexOf(v)}"]`); await page.click('[data-pick="uc:0"]'); await page.keyboard.press('Enter');
    ok((await st(page)).phase === 'call' && /넷을 골라야 해. 지금은 3개/.test((await st(page)).msg), '셋만 고르면 알려 줌'); await page.click(`[data-pick="${c.id}:${bad}"]`); for (const v of c.want.slice(2)) await page.click(`[data-pick="${c.id}:${c.opts.indexOf(v)}"]`); await page.keyboard.press('Enter'); await phase(page, 'done');
    ok(await page.evaluate(() => window.__ml.G.R.Y.call.ok.j4), '넷을 다 맞게 고름'); ok(page.errs.length === 0, '오류 없음(miss) ' + page.errs.join(' | ')); await page.context().close();
  },
  // 새 판의 화면 크기: 글이 가장 긴 물음으로 도는 때 · 외칠 때 · 풀이를 본다
  async msizes(browser) {
    const S = [['full', 1920, 1000, 250, 235], ['desktop', 1440, 760, 235, 215], ['viewer', 1200, 610, 190, 170], ['ipad', 1024, 768, 170, 150], ['ipadP', 820, 1100, 170, 165], ['phone', 390, 664, 108, 100], ['small', 360, 560, 100, 93], ['side', 750, 340, 105, 98], ['side2', 667, 375, 95, 88]];      // 이름, 너비, 높이, 물레의 지름(한둘일 때 · 셋일 때)
    const ASK = { yun: [{ id: '甲子', i: 4 }, { id: '丁卯', i: 1 }], seat: [{ id: '甲子', i: 0 }, { i: 0, q: 3 }], host: [{ j: 5 }, { n: 3, at: 2 }], meet: [{ id: '甲子', n: 5 }, { id: '丁卯', n: 1 }], name: [{ id: '丁亥' }, { id: '甲子' }], whole: [{ id: '庚辰', j: 5 }, { id: '癸亥', j: 23 }] }, CNT = { yun: 2, seat: 2, host: 1, meet: 1, name: 2, whole: 3 };
    await Promise.all(S.map(async ([name, w, h, rim, rim3]) => {
      const page = await open(browser, { viewport: { width: w, height: h }, hasTouch: w < 1100 }, 21, Object.assign({}, SEEN, { how: { yun: 1, seat: 1, host: 1, meet: 1, name: 1, whole: 1 } }));
      const t = await page.evaluate(() => { const t = document.getElementById('scrTitle'), b = t.querySelector('.big').getBoundingClientRect(), m = Array.from(t.querySelectorAll('.mode')); return { wide: t.scrollWidth - t.clientWidth, over: t.scrollHeight - t.clientHeight, big: b.top >= 0 && b.bottom <= innerHeight, spill: m.filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).length, cut: m.some((a, i) => m.some((c, j) => { if (j <= i) return false; const p = a.getBoundingClientRect(), q = c.getBoundingClientRect(); return Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1; })) }; });
      ok(t.wide <= 0 && t.big && !t.spill && !t.cut, `${name} 처음 화면: 카드 일곱이 안 겹치고 단추가 보임 ${JSON.stringify(t)}`); if (h >= 600 && w > 640) ok(t.over <= 0, `${name} 처음 화면이 한눈에 (${t.over})`);
      for (const m of Object.keys(ASK)) for (const lv of [1, 3]) {
        const P = x => `${name} ${w}×${h} ${m} ${lv}: ${x}`; await page.evaluate(([m, lv]) => { window.__ml.db().lvMode = lv; window.__ml.pickMode(m); }, [m, lv]); await page.click('[data-act="start"]'); await phase(page, 'spin');
        for (let i = 0; i < 2; i++) {
          await page.evaluate(([it, first]) => { const { G, D } = window.__ml, x = Object.assign({}, it, it.id ? { yi: D.years.findIndex(y => y.id === it.id) } : {}); G.R.items[first ? 0 : G.R.i + 1] = x; }, [ASK[m][i], i === 0]);
          if (i === 0) await page.evaluate(() => { const { G } = window.__ml; G.R.i = -1; G.R.Y = null; G.phase = 'done'; G.R.over = false; }), await page.evaluate(() => window.__ml.start()); else await page.click('[data-act="next"]');
          await phase(page, 'spin'); await hold(page, true); const s = await st(page), cnt = CNT[m];
          const look = async (when, o) => {
            const b = await rects(page), min = cnt === 3 ? rim3 : cnt === 1 ? rim * 1.1 : rim, tag = `${when} 「${s.qid}」`;
            ok(b.sw <= b.W && b.sh <= b.H && b.w.length === cnt && b.rim.every(x => x.w >= min) && b.rim.every((x, i) => !i || b.rim[i - 1].r < x.l), P(`${tag} 물레 ${b.w.length}개 · 지름 ${Math.round(b.rim[0].w)}px(${Math.round(min)} 넘게)`));
            const all = [...b.w, ...b.cap]; ok(!all.some(x => cut(x, b.plate) || cut(x, b.panel) || cut(x, b.msg)) && !cut(b.panel, b.msg) && !cut(b.panel, b.plate) && b.msg.b <= b.H + 1 && b.hud.h < 40, P(`${tag} 안 겹침`));
            ok(!b.side.flat().some(x => cut(x, b.panel) || cut(x, b.plate) || cut(x, b.msg) || x.l < 0 || x.r > b.W) && !b.side.some(a => a.some((x, i) => a.some((y, j) => i < j && cut(x, y)))) && !b.top.some((x, i) => b.side[i].some(y => cut(x, y))), P(`${tag} 바깥 이름`));
            ok(b.wide <= 0 && !b.spill.length && (!b.big || (b.big.b <= b.panel.b + 1 && b.big.t >= b.panel.t)), P(`${tag} 칸 안의 글 · 단추 (${b.wide}) ${b.spill}`)); if (o) ok(b.over <= 1, P(`${tag} 스크롤 없이 (${b.over})`));
          };
          await look('도는 때', h >= 600); for (const k of Object.keys(s.w)) { await aim(page, k, s.want[k]); await page.click('#wheel' + k); } await phase(page, 'call'); await look('외칠 때', h >= 600 && w > 640);
          for (const c of s.calls) for (const v of c.many ? c.want : [c.want]) await page.click(`[data-pick="${c.id}:${c.opts.indexOf(v)}"]`); await page.click('[data-act="shout"]'); await phase(page, 'done'); await look('풀이'); await hold(page, false);
        }
        await page.click('[data-act="quit"]');
      }
      for (const m of ['yun', 'seat', 'host', 'meet', 'name', 'whole']) { await page.evaluate(m => { window.__ml.pickMode(m); }, m); await page.click('[data-act="study"]'); ok(await page.evaluate(() => { const o = document.getElementById('ovBody'), b = o.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 1 && o.scrollWidth <= o.clientWidth && !Array.from(o.querySelectorAll('td, th')).some(e => e.scrollWidth > e.clientWidth + 1); }), `${name}: 표 「${m}」가 화면 안에`); await page.keyboard.press('Escape'); }
      ok(page.errs.length === 0, `${name} 오류 없음 ` + page.errs.join(' | ')); await page.context().close();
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
    const a = await rects(page); await page.setViewportSize({ width: 750, height: 340 }); await page.waitForFunction(() => document.body.dataset.lay === 'S', null, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(150); const b = await rects(page);
    ok(a.lay === 'P' && b.lay === 'S' && b.sw <= 750 && b.rim[0].w > 100 && !b.w.some(x => cut(x, b.panel)), '휴대폰을 눕히면 짜임이 바뀜');
    ok(page.errs.length === 0, '오류 없음(phone) ' + page.errs.join(' | '));
    await page.context().close();
  },
  // 소리 단추 · 다시 열어도 기록이 남음
  async keep(browser) {
    const page = await open(browser, desk, 31, Object.assign({}, SEEN, { runs: 3, wins: 2, best: 150, sound: true }));
    ok(/3판 해서 2판/.test(await page.textContent('#best')) && /150자/.test(await page.textContent('#best')) && /소리 켬/.test(await page.textContent('#btnSound')), '기록 · 소리 상태가 다시 보임');
    await page.click('#btnSound'); ok(/소리 끔/.test(await page.textContent('#btnSound')) && (await db(page)).sound === false, '소리 끔이 저장됨');
    await page.click('[data-act="how"]'); ok(await isHow(page) && /세 물레/.test(await page.textContent('#ovBody h2')), '놀이법 다시 보기'); await page.keyboard.press('Escape'); ok(await page.isVisible('#scrTitle') && !(await page.isVisible('#ov')), '닫으면 처음 화면');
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
  const run = async k => { const t = Date.now(); try { await PART[k](browser); } catch (e) { fails.push(k); console.log(`  ✗ ${k} 조각이 멈춤: ${e.stack || e}`); } if (process.env.TIME) console.log(`  ${k} ${((Date.now() - t) / 1000).toFixed(1)}초`); };
  await Promise.all(names.filter(k => k !== 'real').map(run)); if (names.includes('real')) await run('real');      // 진짜 빠르기로 세우는 조각은 기계가 바쁘면 칸을 놓치므로 혼자 돌린다
  await browser.close();
  console.log(fails.length ? `ui FAIL ${fails.length}/${n}` : `ui ok · 확인 ${n}개`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
