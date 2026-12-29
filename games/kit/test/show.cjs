// 「힌트」(kit/show.js) 검사: 대신 두어 보이기가 끝까지 가고 · 적은 말이 멀쩡하고 · 하던 판을 그대로 되돌려 놓는가.
//   node games/kit/test/show.cjs [jinbeop|guri|mulgil] [many state keys look]      SEEDS=40 이면 many 를 그만큼 여러 판으로(기본 3) · VIEW=휴대폰,책상 이면 look 을 그 화면만(큰창 · 책상 · 작은창 · 가로폰 · 휴대폰 · 좁은폰)
//   many   여러 판을 연출 없이 끝까지 돌린다          state  하다 만 판마다 여러 때에 그만두고, 끝까지도 보고, 판 · 화면 · 저장 · 통계를 앞뒤로 견준다
//   keys   글쇠 · 컨트롤러 · 띠의 단추 · 빠르기 · 멈춤      look   한 마디마다 글이 띠에 들고, 말하는 자리와 손이 띠 위의 보이는 데에 있는가
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs'), hanja = require('./hanja.cjs');
const SEEDS = +process.env.SEEDS || 3, args = process.argv.slice(2), PARTS = ['many', 'state', 'keys', 'look'];
const file = id => ['dist/index.html', 'index.html'].map(p => path.resolve(__dirname, '../..', id, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } return c; };

// 게임마다: win 창에 내놓은 이름 · all 여러 판으로 볼 판들 · prac 연습 · loose 힌트를 보면 달라져도 되는 값 · end 마지막에 해야 할 말 · area 판이 그려진 곳 · half 하다 만 판들(창 안에서 돈다)
const GAMES = {
  jinbeop: {
    win: 'JINBEOP', all: ['&go=yin', '&go=yang', '&go=pc', '&go=te', '&go=yin&dan=2', '&go=te&dan=2'], prac: ['&prac=1', '&prac=2'], loose: ['helps', 'peeked', 'peek', 'tip', 'shown'], end: /다섯 경을 다 버텼다|등불이 다 꺼졌다/, area: '#board, #desk', calm: '.tipline, .fore, .warn, #foreLine',
    half: {
      '처음': [['&go=yin', '&go=te&dan=2'], () => {}],
      '처방 하나를 놓은 뒤': [['&go=yin', '&go=pc'], async t => { const { G, SJ } = JINBEOP, [r, g] = SJ.best(G.S, 8).path[0][0]; await t.cast(r, g); }],
      '둘을 놓은 뒤': [['&go=yang'], async t => { const { G, SJ } = JINBEOP; for (const [r, g] of SJ.best(G.S, 8).path[0].slice()) if (G.S.acts) await t.cast(r, g); }],
      '침을 둘 놓다 말고': [['&go=yin', '&go=yang&dan=2'], async t => { const { G, SJ, choose, stab } = JINBEOP; choose(1, 1); await t.calm(); SJ.cells(G.S, 1, 1).slice(0, 2).forEach(c => stab(c.pt)); }],
      '침 넷을 놓고 확정 앞에서': [['&go=te', '&go=yin&dan=2'], async t => { const { G, SJ, choose, stab } = JINBEOP; choose(2, -1); await t.calm(); SJ.cells(G.S, 2, -1).forEach(c => stab(c.pt)); }],
      '헛침을 놓은 채': [['&go=yin&dan=2'], async t => { const { G, SJ, choose, stab } = JINBEOP; choose(0, 1); await t.calm(); stab(SJ.cells(G.S, 0, 1)[0].pt); stab(SJ.cells(G.S, 0, 1)[2].pt); }],
      '둘째 경': [['&go=pc'], async t => { JINBEOP.endTurn(); await t.until(() => !JINBEOP.G.busy); }],
      '연습에서 처방 하나를 놓은 뒤': [['&prac=2'], async t => { const [r, g] = JINBEOP.G.prac.rx[0]; await t.cast(r, g); }],
      '연습의 침을 놓다 말고': [['&prac=1'], async t => { const { G, SJ, choose, stab } = JINBEOP, [r, g] = G.prac.rx[0]; choose(r, g); await t.calm(); stab(SJ.cells(G.S, r, g)[0].pt); }],
    },
  },
  guri: {
    win: 'GURI', all: ['&go=eum', '&go=yang', '&go=bok', '&go=chwi', '&go=eum&way=drill', '&go=bok&way=drill'], prac: ['&prac=1'], loose: ['helps', 'peeked', 'peek', 'shown', 'note'], end: /맞혔다|여덟 차례가 다 지나/, area: '#rack, #notes, #fig, #desk', calm: '#desk .bar p',
    half: {
      '처음': [['&go=eum', '&go=chwi'], () => {}],
      '처방을 올려만 두고': [['&go=eum', '&go=bok'], async t => { GURI.choose(GURI.G.P.pool[3]); await t.calm(); }],
      '대롱 하나를 열고': [['&go=yang', '&go=chwi'], async t => { GURI.choose(GURI.G.P.pool[2]); await t.calm(); GURI.openTube(0); await t.calm(); }],
      '한 차례를 마치고': [['&go=bok'], async t => { GURI.choose(GURI.G.P.pool[5]); await t.calm(); GURI.openTube(1); await t.calm(); GURI.next(); await t.calm(); }],
      '처방에 줄을 그어 두고': [['&go=eum'], async t => { GURI.cross(GURI.G.P.pool[4]); GURI.cross(GURI.G.P.pool[7]); await t.calm(); }],
      '답안을 내려다 말고': [['&go=eum'], async t => { GURI.answer(); await t.calm(); }],
      '답안의 침을 놓다 말고': [['&go=yang'], async t => { const { G, answer, choose, stab } = GURI, f = G.P.pool[5]; answer(); await t.calm(); choose(f); await t.calm(); stab(t.pts(f)[0]); await t.calm(); }],
      '처방은 맞고 혈이 틀린 채': [['&go=eum'], async t => { const { G, answer, choose, stab } = GURI, f = G.P.secret, p = t.pts(f), q = t.pts(G.P.pool.find(i => i !== f && t.pts(i).some(x => !p.includes(x)))).find(x => !p.includes(x)); answer(); await t.calm(); choose(f); await t.calm(); for (const x of [p[0], p[1], p[2], q]) { stab(x); await t.calm(); } }],
      '틀린 답을 한 번 내고': [['&go=bok'], async t => { const { G, answer, choose, stab } = GURI, f = G.P.pool.find(i => i !== G.P.secret); answer(); await t.calm(); choose(f); await t.calm(); for (const x of t.pts(f)) { stab(x); await t.calm(); } }],
      '자침 수련에서 침을 놓다 말고': [['&go=eum&way=drill'], async t => { const f = GURI.G.P.pool[1]; GURI.choose(f); await t.calm(); for (const x of t.pts(f).slice(0, 2)) { GURI.stab(x); await t.calm(); } }],
      '자침 수련에서 대롱을 열고': [['&go=yang&way=drill'], async t => { const f = GURI.G.P.pool[1]; GURI.choose(f); await t.calm(); for (const x of t.pts(f)) { GURI.stab(x); await t.calm(); } GURI.openTube(2); await t.calm(); }],
      '연습에서 첫 대롱을 열고': [['&prac=1'], async t => { GURI.choose(GURI.D.F.findIndex(f => f.m === 'LR' && f.g > 0)); await t.calm(); GURI.openTube(0); await t.calm(); }],
    },
  },
  mulgil: {
    win: 'MULGIL', all: ['&go=eum', '&go=yang', '&go=dul', '&go=mun', '&cha=1'], prac: ['&prac=1', '&prac=2'], loose: ['helps', 'peeked', 'tip', 'note', 'sel'], end: /손을 먼저 비워|상대가 먼저 손을 비웠다|비긴 판이다|바닥의 묶음을 풀어/, area: '#table, #tray, #bar', calm: '.say', drop: ['sel'],
    half: {
      '처음': [['&go=eum', '&go=dul', '&cha=1'], () => {}],
      '패를 집은 채': [['&go=yang'], async t => { const { G, pick } = MULGIL; pick(G.order[2]); await t.calm(); }],
      '패를 몇 장 옮기고': [['&go=eum', '&go=dul'], async t => { const { G, pick, join } = MULGIL; join(G.order[0], -1); await t.calm(); join(G.order[0], -1); await t.calm(); }],
      '한 수를 다 놓고 끝내기 앞에서': [['&go=eum', '&go=mun'], async t => { const { G, MG, T, join, meldOf, kindOf } = MULGIL, b = MG.best(G.S.loc, 'A', G.map, false); if (b) { const home = {}; for (const m of b.moves) { const k = m.to + (m.to === 'R' ? T[m.i].r : T[m.i].e); join(m.i, home[k] === undefined ? -1 : meldOf(home[k]).id); home[k] = m.i; await t.calm(); } } }],
      '한 차례가 지난 뒤': [['&go=dul', '&go=mun'], async t => { MULGIL.drawOne(); await t.until(() => MULGIL.mine() || MULGIL.G.ended); }],
      '연습에서 한 장 옮기고': [['&prac=1'], async t => { MULGIL.join(MULGIL.T.find(x => x.han === '經渠').i, -1); await t.calm(); }],
    },
  },
};

// 창 안의 연장: 판을 글로 옮긴다(함수 · 그림 요소는 뺀다)
const TOOLS = ([win, loose, area, calm, more]) => {
  const X = window[win], wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, ms = 8000) => { const t0 = performance.now(); while (!f()) { if (performance.now() - t0 > ms) throw new Error('기다리다 끝남 ' + f); await wait(5); } };
  const calmed = () => until(() => !X.G.busy && !SH.on);
  const state = () => JSON.stringify(X.G, (k, v) => loose.includes(k) || typeof v === 'function' || v instanceof Node ? undefined : v instanceof Set || v instanceof Map ? [...v] : v);
  // 화면의 뼈대: 요소 이름 · 갈래 · 제 글. 힌트가 남긴 빛과 한마디는 뺀다(열두 물길은 집어 든 패도 내려놓는다: 빈 바닥의 켜짐이 바뀐다)
  const face = () => { const out = [], drop = /^(tip|aim|now|on|kb|padc|look|seen|hot|hit|free)$/; const walk = e => { if (e.matches(calm)) return; out.push(e.tagName + '.' + [...e.classList].filter(c => !drop.test(c) && !more.includes(c)).sort().join('.') + (e.disabled && !e.matches('.newm') ? '!' : '') + [...e.childNodes].filter(c => c.nodeType === 3).map(c => c.data.trim()).join('')); [...e.children].forEach(walk); }; document.querySelectorAll(area).forEach(walk); return out; };
  const kept = () => JSON.stringify(Object.keys(localStorage).filter(k => k !== 'show.pace').sort().map(k => [k, localStorage.getItem(k)]));
  const book = async () => { await ST.ready; await wait(30); const rows = await ST.all(), ev = rows.flatMap(r => r.events || []); return { rows: rows.length, quiz: ev.filter(e => e.kind === 'quiz').length, hint: ev.filter(e => e.kind === 'hint' && e.source === '힌트').length, done: rows.map(r => r.outcome).filter(Boolean).join() }; };
  const pads = () => ['root', 'ctx', 'pick', 'key', 'zone', 'wrap', 'scroll', 'back', 'on', 'dir', 'move', 'any'].map(k => PD.cfg[k]);
  window.TT = { X, wait, until, calm: calmed, state, face, kept, book, pads,
    pts: f => X.D.F[f].p,
    cast: async (r, g) => { const { G, SJ, choose, stab, fire } = X; choose(r, g); await until(() => G.aim); SJ.cells(G.S, r, g).forEach(c => stab(c.pt)); fire(); await until(() => !G.busy && !G.aim); } };
};
const BAD = /undefined|NaN|null|\[object|\$\{|  |\s[.,]|\.\.|「」|\(\)/;
const talk = (log, where) => { log.forEach(t => ok(!BAD.test(t) && /[.다]$/.test(t) && t.length < 150, `${where}: 말이 이상하다 「${t}」`)); };

async function open(browser, id, q, o = {}) {
  const ctx = await browser.newContext(o.view || { viewport: { width: 1280, height: 800 } }), page = await ctx.newPage(), c = GAMES[id], url = 'file://' + file(id) + '?' + (o.slow ? 'x=1' : 'fast=1') + '&seed=' + (o.seed || 7) + q.replace(/&way=\w+/, '');
  page.errs = []; page.setDefaultTimeout(9000); page.on('pageerror', e => page.errs.push(String(e.stack || e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) page.errs.push(m.text().slice(0, 300)); });
  page.done = () => ctx.close(); await page.goto('file://' + path.join(__dirname, '../saam.json')); await page.evaluate(([k, v]) => { localStorage.setItem(k, JSON.stringify(v)); }, [id + '.v1', Object.assign({ prac: true, pdone: 2, told: true }, /way=drill/.test(q) ? { way: 'drill' } : {})]); await page.goto(url);
  await page.waitForFunction(w => window[w] && window.SH, c.win); await page.evaluate(TOOLS, [c.win, c.loose, c.area, c.calm, c.drop || []]);
  await page.waitForFunction(() => document.querySelector('#ov [data-act="enter"]') || TT.X.G.run); if (await page.$('#ov [data-act="enter"]')) await page.click('#ov [data-act="enter"]');
  await page.waitForFunction(() => TT.X.G.run && !TT.X.G.busy); return page;
}
const start = page => page.evaluate(() => { document.querySelector('#hud [data-act="hint"]').click(); if (!SH.on) throw new Error('힌트가 안 열렸다'); });

// ---------- 여러 판을 끝까지 ----------
async function many(browser, id) {
  const c = GAMES[id], jobs = []; c.prac.forEach(q => jobs.push([q, 7])); c.all.forEach(q => { for (let k = 1; k <= SEEDS; k++) jobs.push([q, k * 37 + 4]); });
  let turns = 0, words = 0, wins = 0; const lane = async () => {
    for (let j; (j = jobs.shift());) {
      const [q, seed] = j, where = `[${id} 여러 판${q} ${seed}]`; let page;
      try {
        page = await open(browser, id, q, { seed }); const s0 = await page.evaluate(() => [TT.state(), TT.kept()]); await start(page);
        const r = await page.evaluate(async () => { await TT.until(() => !SH.on || SH.waiting() === 'ask' && [...document.querySelectorAll('#showBar [data-v]')].some(b => b.dataset.v === 'again'), 25000); return { on: SH.on, log: SH.log.slice() }; });
        ok(r.on && page.errs.length === 0, `${where}: 끝까지 간다 ${page.errs[0] || ''} (마지막 말: ${r.log[r.log.length - 1]})`); talk(r.log, where); ok(/prac/.test(q) || r.log.some(t => c.end.test(t)), `${where}: 판이 끝난 까닭을 말한다`);
        turns += r.log.filter(t => /가만히 두면/.test(t)).length; words += r.log.length; if (r.log.some(t => /다섯 경을 다 버텼다|맞혔다|손을 먼저 비워|풀어 다시 짜면/.test(t))) wins++;
        const s1 = await page.evaluate(async () => { document.querySelector('#showBar [data-v="mine"]').click(); await TT.until(() => !SH.on); await TT.wait(20); return [TT.state(), TT.kept()]; }); ok(s0[0] === s1[0] && s0[1] === s1[1], `${where}: 하던 판과 저장이 그대로다 ${diff(s0[0], s1[0])}`);
      } catch (e) { ok(false, `${where}: ${String(e.message).slice(0, 200)} ${page && page.errs[0] || ''}`); }
      if (page) await page.done();
    }
  };
  await Promise.all([lane(), lane(), lane()]); console.log(`  ${id} 여러 판: 판 ${c.prac.length + c.all.length * SEEDS} · 다음 차례로 넘어간 것 ${turns} · 말 ${words} · 이기거나 맞힌 판 ${wins}`);
}
const diff = (a, b) => { if (a === b) return ''; let i = 0; while (a[i] === b[i]) i++; return `…${a.slice(Math.max(0, i - 60), i + 50)} ↔ …${b.slice(Math.max(0, i - 20), i + 50)}`; };

// ---------- 하다 만 판을 그대로 되돌려 놓는가 ----------
async function state(browser, id) {
  const c = GAMES[id], jobs = []; Object.entries(c.half).forEach(([name, [qs, fn]]) => qs.forEach(q => [[2, 5, 11, 17][jobs.length / 2 % 4], 99].forEach(at => jobs.push([name, q, fn, at])))); const all = jobs.length;
  const lane = async () => {
    for (let j; (j = jobs.shift());) {
      const [name, q, fn, at] = j, where = `[${id} ${name}${q} ${at > 90 ? '끝까지' : at + '마디에서 그만'}]`; let page;
      try {
        page = await open(browser, id, q, { seed: 11 }); await page.evaluate(`(${fn})(TT)`); await page.evaluate(() => TT.wait(30));
        const get = () => page.evaluate(async () => ({ s: TT.state(), f: TT.face(), k: TT.kept(), b: await TT.book(), h: TT.X.G.helps, busy: TT.X.G.busy }));
        const a = await get(); await page.evaluate(() => { window.__pads = TT.pads(); JU.bed.on = true; JU.bed.bpm = 1; }); await start(page);
        await page.evaluate(async at => { await TT.until(() => SH.log.length >= at || SH.waiting() === 'ask' && [...document.querySelectorAll('#showBar [data-v]')].some(b => b.dataset.v === 'again'), 25000); if (at < 90) SH.stop(); else document.querySelector('#showBar [data-v="mine"]').click(); await TT.until(() => !SH.on); await TT.wait(60); }, at);
        const z = await get(), f = a.f.findIndex((x, i) => x !== z.f[i]);
        ok(a.s === z.s, `${where}: 판이 달라졌다 ${diff(a.s, z.s)}`); ok(f < 0 && a.f.length === z.f.length, `${where}: 화면이 달라졌다 ${f < 0 ? a.f.length + '→' + z.f.length : a.f[f] + ' ↔ ' + z.f[f]}`); ok(a.k === z.k, `${where}: 저장이 달라졌다`);
        ok(z.h === a.h + 1 && !z.busy, `${where}: 도움으로 한 번 적힌다 ${a.h}→${z.h}`); ok(z.b.rows === Math.max(1, a.b.rows) && a.b.quiz === z.b.quiz && a.b.done === z.b.done && z.b.hint === a.b.hint + 1, `${where}: 통계에는 「힌트」 한 번만 ${JSON.stringify([a.b, z.b])}`);
        ok(await page.evaluate(() => TT.pads().every((f, i) => f === window.__pads[i]) && !document.documentElement.classList.contains('showing') && document.querySelector('#showBar').hidden && !SH.on), `${where}: 컨트롤러와 화면을 게임에 돌려준다`);
        ok(await page.evaluate(() => JU.bed.bpm > 1 && !document.querySelector('.toast')), `${where}: 박자를 되돌리고 뜬 글을 걷는다`);
        ok(page.errs.length === 0, `${where}: 오류 ${page.errs[0]}`);
      } catch (e) { ok(false, `${where}: ${String(e.message).slice(0, 260)} ${page && page.errs[0] || ''}`); }
      if (page) await page.done();
    }
  };
  await Promise.all([lane(), lane(), lane()]); console.log(`  ${id} 하다 만 판: ${all}`);
}

// ---------- 글쇠 · 컨트롤러 · 띠의 단추 ----------
async function keys(browser, id) {
  const c = GAMES[id], P = m => `[${id} 누름] ${m}`, page = await open(browser, id, c.all[0], { slow: true }), W = ms => page.waitForTimeout(ms);
  const s0 = await page.evaluate(() => TT.state()), look = () => page.evaluate(() => ({ on: SH.on, held: SH.held, n: SH.log.length, w: SH.waiting(), btns: [...document.querySelectorAll('#showBar button')].map(b => b.dataset.show + ':' + b.textContent), ov: document.querySelector('#ov').hidden, pace: localStorage.getItem('show.pace') }));
  const said = async (k, m) => { await page.waitForFunction(k => SH.log.length > k && SH.waiting(), k, { timeout: 6000 }).catch(() => ok(false, P(m + ': 다음 말이 안 나온다'))); };
  await page.keyboard.press('e'); await W(500); let a = await look(); ok(a.on && a.n === 1 && a.btns.length === 4, P('E 로 연다 ' + JSON.stringify(a)));
  for (const [k, m] of [[' ', '빈칸'], ['Enter', 'Enter'], ['ArrowRight', '오른쪽 화살표']]) { a = await look(); await page.keyboard.press(k === ' ' ? 'Space' : k); await said(a.n, m + '로 넘긴다'); }
  await page.keyboard.press('p'); await W(60); a = await look(); ok(a.held && /이어서/.test(a.btns[0]), P('P 로 멈춘다')); await page.evaluate(() => { SH.rate = 60; }); await W(700); let b = await look(); ok(b.n === a.n && b.held, P('멈춰 두면 말이 안 넘어간다')); await page.keyboard.press('Space'); await said(b.n, '멈춰 두고 넘긴다'); a = await look(); await W(400); b = await look(); ok(b.n === a.n && b.held, P('넘긴 뒤에도 멈춰 있다'));
  await page.keyboard.press('p'); await W(500); b = await look(); ok(!b.held && b.n > a.n, P('이어서를 누르면 저절로 넘어간다')); await page.evaluate(() => { SH.rate = 1; });
  const paceOf = x => x.btns.find(t => /^pace/.test(t)); for (const w of ['빠르게', '느리게', '보통']) { await page.keyboard.press('s'); await W(50); a = await look(); ok(paceOf(a).includes(w), P('빠르기가 ' + w + ': ' + paceOf(a))); } ok(a.pace === '1', P('빠르기를 기억한다'));
  // 게임의 글쇠 · 누름은 판에 안 닿는다
  await page.evaluate(() => { SH.held = true; }); for (const k of ['1', 'd', 'f', 'u', 'r', 'z', 'c', 't', 'ArrowUp', 'ArrowLeft', 'm', 'h']) await page.keyboard.press(k); await W(60); a = await look(); ok(a.on && a.ov, P('보는 동안 게임의 글쇠는 안 듣는다'));
  const mid = await page.evaluate(() => { const r = document.querySelector('#scrGame').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .55]; }); await page.mouse.click(...mid); await said(a.n, '판을 눌러 넘긴다');
  for (const [v, m] of [['hold', '멈춤'], ['pace', '빠르기'], ['next', '다음']]) { a = await look(); await page.click(`#showBar [data-show="${v}"]`); await W(60); b = await look(); if (v === 'next') await said(a.n, '「다음」 단추'); else ok(b.on && (v === 'hold' ? b.held !== a.held : paceOf(b) !== paceOf(a)), P(`「${m}」 단추`)); }
  await page.evaluate(() => { while (localStorage.getItem('show.pace') !== '1') document.querySelector('#showBar [data-show="pace"]').click(); });
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !SH.on); await W(700); ok(await page.evaluate(() => TT.state()) === s0 && (await look()).ov, P('Esc 로 그만두면 하던 판 그대로다 ' + diff(s0, await page.evaluate(() => TT.state()))));
  await page.click('#hud [data-act="hint"]'); await W(600); await page.click('#showBar [data-show="stop"]'); await page.waitForFunction(() => !SH.on); await W(500); ok(await page.evaluate(() => TT.state()) === s0, P('「그만 보기」 단추로도 그대로다'));
  // 두 번 누른 둘째 누름은 흘린다
  await page.dblclick('#hud [data-act="hint"]'); await W(500); a = await look(); ok(a.on && a.n === 1, P('두 번 눌러도 첫 말을 안 건너뛴다 ' + a.n));
  // 띠에 글쇠로 들어가 고르기
  await page.keyboard.press('Tab'); await W(40); ok(await page.evaluate(() => document.activeElement.dataset.show) === 'hold', P('Tab 이 띠로 들어간다')); await page.keyboard.press('Enter'); await W(60); a = await look(); ok(a.held && await page.evaluate(() => document.activeElement.dataset.show) === 'hold', P('Enter 로 멈추고 그 자리에 남는다')); await page.keyboard.press('Backspace'); await page.waitForFunction(() => !SH.on);
  // 보여 주는 도중(움직임이 도는 때)에 그만두어도 나중에 판이 안 바뀐다
  for (const ms of [900, 2600, 4300]) { await page.keyboard.press('e'); await page.evaluate(() => { SH.rate = 40; }); await W(ms); await page.evaluate(() => SH.stop()); await page.waitForFunction(() => !SH.on); await W(1300); const s = await page.evaluate(() => TT.state()); ok(s === s0, P(`${ms}ms 에 그만두고 기다려도 그대로다 ${diff(s0, s)}`)); }
  await page.evaluate(() => { SH.rate = 1; });
  // 컨트롤러: ZL 열기 · A 다음 · Y 멈춤 · X 빠르기 · B 그만
  await page.evaluate(() => { window.__pads = [{ id: 'Pro Controller', connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }]; window.__t = performance.now() + 1e5; navigator.getGamepads = () => window.__pads; PD.step(window.__t += 20); });
  const press = i => page.evaluate(async i => { const b = window.__pads[0].buttons[i], step = () => PD.step(window.__t += 20); b.pressed = true; b.value = 1; step(); await TT.wait(30); b.pressed = false; b.value = 0; step(); await TT.wait(60); }, i);
  await W(300); await press(6); await W(450); a = await look(); ok(a.on, P('ZL 로 연다'));
  if (a.on) { await page.evaluate(() => { SH.held = true; }); a = await look(); await press(1); await said(a.n, 'A(오른쪽 단추)로 넘긴다'); a = await look(); await press(2); b = await look(); ok(b.held !== a.held, P('Y(왼쪽 단추)로 멈추고 잇는다')); a = await look(); await press(3); b = await look(); ok(paceOf(a) !== paceOf(b), P('X(위 단추)로 빠르기')); await press(0); await page.waitForFunction(() => !SH.on).catch(() => ok(false, P('B(아래 단추)로 그만둔다'))); await W(400); a = await look(); ok(!a.on && a.ov && await page.evaluate(() => TT.state()) === s0, P('B 로 그만두면 하던 판 그대로다')); }
  ok(page.errs.length === 0, P('오류 ' + page.errs[0])); await page.done();
}

// ---------- 한 마디마다 화면을 본다 ----------
const VIEW = { 큰창: [1440, 900], 책상: [1024, 700], 작은창: [861, 560], 가로폰: [844, 390], 휴대폰: null, 좁은폰: [320, 568] }, SMALL = { 책상: 8, 작은창: 6.4 };      // 작은 창에서는 판이 띠만큼 줄어 독음도 조금 작아진다
async function look(browser, id) {
  const c = GAMES[id], runs = []; for (const v of Object.keys(VIEW).filter(v => !process.env.VIEW || process.env.VIEW.split(",").includes(v))) for (const q of [c.all[c.all.length > 4 ? 3 : 0], c.prac[c.prac.length - 1]]) runs.push([v, q]);
  let words = 0; const tall = {}, lane = async () => {
    for (let j; (j = runs.shift());) {
      const [v, q] = j, size = VIEW[v], small = size && (size[1] < 560 || size[0] < 400), view = size ? { viewport: { width: size[0], height: size[1] }, hasTouch: small, isMobile: small } : { ...devices['iPhone 14'], deviceScaleFactor: 1 }, P = m => `[${id} ${v}${q}] ${m}`; let page;
      try {
        page = await open(browser, id, q, { slow: true, seed: 11, view }); await start(page); await page.evaluate(() => { SH.held = true; SH.rate = 8; }); let last = 0;
        for (let t = 0, t0 = Date.now(); Date.now() - t0 < 50000 && t < 60;) {
          const s = await page.evaluate(() => ({ on: SH.on, w: SH.waiting(), n: SH.log.length })); if (!s.on) break; if (!s.w || (s.n === last && s.w === 'say')) { await page.waitForTimeout(25); continue; }
          last = s.n; t++; words++; await page.waitForTimeout(330); await page.evaluate(async () => { for (let k = 0, y = -1, same = 0; k < 40 && same < 3; k++) { same = scrollY === y ? same + 1 : 0; y = scrollY; await TT.wait(40); } });      // 화면이 다 굴러간 뒤에 본다
          const r = await page.evaluate(() => { const bar = document.querySelector('#showBar'), q = bar.querySelector('.sh-say'), b = bar.getBoundingClientRect(), hand = document.querySelector('#showHand'), out = [], svg = document.querySelector('#showDim');
            if (bar.scrollHeight > bar.clientHeight + 1 || q.scrollHeight > q.clientHeight + 2 && getComputedStyle(q).overflow !== 'visible') out.push('글이 띠를 넘친다'); if (b.bottom > innerHeight + 1 || b.left < -1 || b.right > innerWidth + 1) out.push('띠가 창 밖에 있다 ' + Math.round(b.right) + '/' + innerWidth); if (document.documentElement.scrollWidth > innerWidth + 1) out.push('옆으로 넘친다 ' + document.documentElement.scrollWidth);
            const t = q.getBoundingClientRect(); if (t.top < b.top - 1 || t.bottom > b.bottom + 1) out.push('글이 띠 밖에 있다'); bar.querySelectorAll('button').forEach(x => { const k = x.getBoundingClientRect(); if (k.top < b.top - 1 || k.bottom > b.bottom + 1 || k.right > b.right + 1 || x.scrollWidth > x.clientWidth + 1) out.push('단추가 띠를 넘친다 ' + x.textContent); if (k.left < t.right - 1 && k.top < t.bottom - 1 && k.right > t.left && k.bottom > t.top + 1) out.push('단추가 글을 덮는다'); });
            if (svg.classList.contains('on')) { const rs = [...svg.querySelectorAll('.rims rect')].map(x => x.getBoundingClientRect()), seen = rs.filter(k => k.bottom > 4 && k.top < b.top - 4 && k.right > 4 && k.left < innerWidth - 4); if (!rs.length || !seen.length) out.push('밝힌 자리가 안 보인다'); const top = Math.min(...rs.map(k => k.top)), bot = Math.max(...rs.map(k => k.bottom)); const hud = document.querySelector('#hud'), roof = getComputedStyle(hud).position === 'sticky' ? hud.getBoundingClientRect().bottom : 0; if (seen.length < rs.length && bot - top < b.top - roof - 30) out.push(`밝힌 자리 ${rs.length}곳 가운데 ${seen.length}곳만 보인다`); }
            if (hand.classList.contains('on')) { const k = hand.querySelector('svg').getBoundingClientRect(); if (k.top > b.top - 6 || k.top < 0 || k.left < 0 || k.left > innerWidth - 10) out.push('손이 안 보이는 데 있다 ' + Math.round(k.top) + '/' + Math.round(b.top)); }
            return { h: [Math.round(t.height), Math.round(b.height)], out: [...new Set(out)], text: SH.log[SH.log.length - 1] }; });
          if (!tall[v] || r.h[0] > tall[v][0]) tall[v] = r.h; ok(r.out.length === 0, P(`${t}번째 말에서 ${r.out.join(' · ')} 「${r.text}」`)); if (t % 4 === 1) { const h = await page.evaluate(hanja, { min: SMALL[v] || 8.4, dimOk: '.big:disabled, #scrGame *' }); ok(h.bad.length === 0, P(`한자 독음 ${h.bad.slice(0, 2).join(' · ')}`)); }
          if (s.w === 'ask') { const pick = await page.$$eval('#showBar [data-v]', ls => ls.map(x => x.dataset.v)); if (pick.includes('again') || t > 34) break; await page.click('#showBar [data-v="more"]'); await page.evaluate(() => { SH.held = true; }); } else await page.click('#showBar [data-show="next"]');
        }
        ok(page.errs.length === 0, P('오류 ' + page.errs[0]));
      } catch (e) { ok(false, P(`${String(e.message).slice(0, 260)} ${page && page.errs[0] || ''}`)); }
      if (page) await page.done();
    }
  };
  await Promise.all([lane(), lane(), lane(), lane()]); console.log(`  ${id} 화면: 말 ${words}마디 · 가장 긴 글의 높이/띠의 높이 ${Object.entries(tall).map(([k, h]) => k + ' ' + h.join('/')).join(' · ')}`);
}

(async () => {
  const ids = Object.keys(GAMES).filter(g => args.includes(g)), parts = PARTS.filter(p => args.includes(p)), browser = await chromium.launch(), t0 = Date.now();
  for (const id of ids.length ? ids : Object.keys(GAMES)) for (const p of parts.length ? parts : PARTS) {
    await { many, state, keys, look }[p](browser, id);
  }
  await browser.close(); console.log(`${bad.length ? '✗ ' + bad.length + '가지 틀림' : '✓ 모두 맞음'} (${n}가지 · ${Math.round((Date.now() - t0) / 1000)}초)`); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
