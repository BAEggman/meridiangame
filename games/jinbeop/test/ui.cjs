// 사암진법 화면 검사(연출을 끈 채: ?fast=1). 책상 크기와 휴대폰 크기를 본다.   node test/ui.cjs [desktop|phone]
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const hanja = require('../../kit/test/hanja.cjs'), KEY = 'jinbeop.v1';
const WANT = ['fan', 'bu', 'xi', 'bent', 'form', 'gauge', 'push', 'snap', 'rim', 'drum', 'slide', 'heoHit', 'silHit', 'dark', 'page', 'tap', 'bell', 'dawn', 'lose', 'stamp', 'press'];      // 여러 밤을 돌면 꼭 나가야 하는 떨림 무늬
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function run(browser, kind) {
  const phone = kind === 'phone', ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  await page.addInitScript(() => { window.__feelLog = { push(nm) { const a = JSON.parse(sessionStorage.getItem('fl') || '[]'); if (!a.includes(nm)) { a.push(nm); sessionStorage.setItem('fl', JSON.stringify(a)); } } }; });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const P = m => `[${kind}] ${m}`;
  const open = async q => { await page.goto('file://' + PAGE + '?fast=1' + (q || '')); await page.evaluate(() => { const p = JU.play; JU.play = function (nm) { if (!JU.SFX[nm]) sessionStorage.setItem('none', (sessionStorage.getItem('none') || '') + ' ' + nm); return p.apply(this, arguments); }; }); };
  const T = sel => page.$eval(sel, e => e.textContent), H = sel => page.$eval(sel, e => Array.from(e.querySelectorAll('.c:not(.p) > b')).map(b => b.textContent).join(''));
  const db = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
  const st = () => page.evaluate(() => { const { G, D } = JINBEOP, S = G.S, A = G.aim; if (!S) return null; return { turn: S.turn, acts: S.acts, lamps: S.lamps, over: S.over, g: S.g, rows: S.rows, foes: S.foes.length, marks: S.marks.length, kills: S.kills, path: S.path, run: G.run, busy: G.busy, undo: G.undo, miss: G.miss, helps: G.helps, tip: G.tip && [G.tip.r, G.tip.g], ov: document.getElementById('ov').hidden ? '' : G.ovId, aim: A && { taps: A.taps, guide: A.guide, help: A.help, hit: A.hit, key: A.key, cells: A.cs.map(c => `${c.r},${c.c}`), pts: A.cs.map(c => c.pt), names: A.cs.map(c => D.pts[c.pt].han), tray: A.tray } }; });
  const noSide = async m => ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), P(m + ': 옆으로 넘치지 않는다'));
  let glyphs = 0, small = 99, dim = 99, screens = 0;
  const sweep = async m => { const r = await page.evaluate(hanja, { min: phone ? 8.5 : 9, dimOk: '.gy:not(.now),.name:disabled,.rx:disabled' }); screens++; glyphs += r.n; small = Math.min(small, r.small); dim = Math.min(dim, r.dim); ok(r.bad.length === 0, P(`${m}: 보이는 한자 ${r.n}자마다 바로 밑에 독음 ${r.bad.slice(0, 5).join(' | ')}`)); await noSide(m); return r.n; };
  const calm = () => page.waitForFunction(() => !JINBEOP.G.busy);
  // 화면이 규칙의 셈과 같은가: 장부 눈금 · 사기 · 솟을 자리 · 등불
  const agree = async m => { const r = await page.evaluate(() => {
    const { G, SJ, look } = JINBEOP, S = G.S, lv = { 실: 1, 평: 0, 허: -1 }, bad = [], $ = s => document.querySelector(s);
    S.rows.forEach((_, i) => { const o = $(`[data-org="${i}"]`), k = look(i, G.pre && G.pre.r === i ? G.pre.g : 0), on = o.querySelector('.nt.on b'), to = o.querySelector('.nt.to b'), over = o.querySelector('.nt.over em'); if (lv[on.textContent] !== k.now) bad.push(`${i}째 줄 지금`); if ((to ? lv[to.textContent] : k.now) !== k.to) bad.push(`${i}째 줄 다음`); if ((over ? +over.textContent.replace('−', '') : 0) !== k.loss) bad.push(`${i}째 줄 원기`); if (!!o.classList.contains('risk') !== k.loss > 0) bad.push(`${i}째 줄 테`); if (!G.pre && !G.shown) { const f = SJ.forecast(S)[i]; if (f.to !== k.to || f.loss !== k.loss) bad.push(`${i}째 줄 규칙과 다름`); } });
    const t = Array.from(document.querySelectorAll('.tok')), at = e => [+e.style.gridRow - 2, +e.style.gridColumn - 2].join(); const foes = t.filter(e => e.classList.contains('foe')), marks = t.filter(e => e.classList.contains('mark'));
    if (foes.map(e => e.dataset.tok + at(e) + e.classList.contains('sil')).sort().join('/') !== S.foes.map(f => f.id + [f.r, f.c].join() + (f.kind > 0)).sort().join('/')) bad.push('사기 자리'); if (marks.map(e => e.dataset.tok + at(e)).sort().join('/') !== S.marks.map(f => f.id + [f.r, f.c].join()).sort().join('/')) bad.push('솟을 자리');
    if (foes.some(e => { const f = S.foes.find(q => q.id === +e.dataset.tok); return e.querySelector('.hp').textContent !== (f.hp > 1 ? String(f.hp) : '') || Array.from(e.querySelectorAll('.nx .c b')).map(b => b.textContent).join('') !== JINBEOP.D.mer[S.rows[SJ.goal(S, f.r, f.go)]].han; })) bad.push('사기에 적힌 것');
    if (document.querySelectorAll('#hudLamps .lp:not(.off)').length !== S.lamps) bad.push('등불'); return bad; });
    ok(r.length === 0, P(`${m}: 화면이 규칙의 셈과 같다 ${r.join(' · ')}`)); };
  // 처방 하나를 놓는다. wrong = 일부러 헛찌를 자리 번호
  const cast = async (r, g, wrong = []) => {
    await page.click(`[data-rx="${r},${g}"]`); let a = (await st()).aim; const d2 = !!a.tray, used = [];
    for (let k = 0; k < 4; k++) {
      let pt = a.pts[k]; if (wrong.includes(k)) pt = d2 ? a.tray.find(i => !a.pts.includes(i) && !used.includes(i)) : await page.evaluate(([pts, used]) => { const S = JINBEOP.G.S; return [].concat(...S.pt).find(i => !pts.includes(i) && !used.includes(i)); }, [a.pts, used]);
      used.push(pt); if (d2) await page.click(`[data-name="${pt}"]`); else await page.evaluate(i => { const S = JINBEOP.G.S, [r, c] = S.at[i]; document.querySelector(`[data-cell="${r},${c}"]`).click(); }, pt);
    }
    await calm(); return a;
  };

  // ---------- 처음 화면 ----------
  await open('&seed=4242'); ok((await page.$$('#nights li')).length === 4 && (await page.$$('.dan')).length === 8 && (await T('h1')) === '사암진법', P('밤 넷 · 저마다 두 가지')); await sweep('처음 화면');
  const g0 = await T('#btnGuide'); await page.click('#btnGuide'); const g1 = await T('#btnGuide'); await page.click('#btnGuide'); await page.click('#btnGuide'); ok(g0 !== g1 && (await T('#btnGuide')) === g0 && /처음 쓰는 처방은 네 자리를 보여 준다/.test(await T('#optNote')), P('네 자리 보이기를 셋 가운데서 고른다'));
  await page.click('#scrTitle [data-act="sound"]'); ok(!(await db()).sound && (await T('#scrTitle [data-act="sound"]')) === '소리 끔', P('소리를 끈다')); await page.click('#scrTitle [data-act="sound"]'); await page.click('#btnBuzz'); ok(!(await db()).buzz, P('진동을 끈다')); await page.click('#btnBuzz');
  await page.click('#scrTitle [data-act="how"]'); ok(/네 자리의 모양은 둘뿐이다/.test(await T('#ovBody')), P('놀이법')); await sweep('놀이법'); await page.click('#ovBody [data-act="close"]');
  await page.click('#scrTitle [data-act="table"]'); ok((await page.$$('#ovBody .rxc')).length === 12 && (await H('#ovBody .rxc')) === '肝正格補陰谷曲泉瀉經渠中封', P('처방 표: 음경 여섯의 정격 · 승격')); await sweep('처방 표'); await page.click('[data-tab="yang"]'); ok((await page.$$('#ovBody .rxc')).length === 12 && (await H('#ovBody .rxc')).startsWith('膽正格'), P('양경 쪽으로 넘긴다')); await sweep('처방 표 양경'); await page.keyboard.press('Escape');

  // ---------- 첫 밤: 한 번 짚어 주고, 버티는 길로 끝까지 ----------
  await page.click('[data-night="yin"][data-dan="1"]'); let s = await st(); ok(s.ov === 'intro' && !s.run && (await H('#ovBody .qt .ln')) === '虛者補其母實者瀉其子當先補之然後瀉之', P('밤을 여는 창에 원문이 있다')); await sweep('여는 창'); await page.keyboard.press('Escape'); ok((await st()).ov === 'intro', P('여는 창은 Esc 로 안 닫힌다'));
  await page.click('[data-act="enter"]'); s = await st(); ok(s.run && s.turn === 0 && s.acts === 2 && s.tip && s.helps === 0 && /먼저 이렇게 해 보자/.test(await T('#desk')) && same(s.tip, s.path[0][0] || s.tip), P('첫 밤의 첫 경에는 무엇부터 할지 거저 짚어 준다')); await sweep('첫 경'); await agree('첫 경');
  const names = await page.evaluate(() => { const { G, D } = JINBEOP, S = G.S; return Array.from(document.querySelectorAll('.cell')).every(b => { const [r, c] = b.dataset.cell.split(',').map(Number), p = D.pts[S.pt[r][c]]; return Array.from(b.querySelectorAll('.nm .c b')).map(x => x.textContent).join('') === p.han && Array.from(b.querySelectorAll('.nm .c i')).map(x => x.textContent).join('') === p.ko && document.querySelector(`.ch.e${c} .ps b`).textContent === D.pos[p.pos] && document.querySelector(`.ch.e${c} > .c b`).textContent === D.el[p.el] && b.disabled; }); }); ok(names && (await page.$$('.cell')).length === 25, P('스물다섯 칸의 혈 이름 · 독음, 머리에 오행과 정형수경합'));
  ok((await page.$$('.cell.own .bn')).length === 5 && (await page.$$('.cell.wood')).length > 0, P('본혈마다 깃발 · 안 쓰는 혈에는 풀'));
  // 누르기 전에 미리 보기
  if (!phone) { const [r, g] = s.tip; await page.hover(`[data-rx="${r},${g}"]`); ok(await page.evaluate(([r, g]) => { const G = JINBEOP.G; return G.pre && G.pre.r === r && G.pre.g === g && document.querySelector(`[data-org="${r}"]`).classList.contains('pre'); }, [r, g]), P('단추에 대면 그 장부가 어떻게 될지 미리 보인다')); await agree('미리 보기'); await page.hover('#hudName'); ok(!(await page.evaluate(() => JINBEOP.G.pre)), P('떼면 사라진다')); }
  // 거두기
  await page.click('[data-rx="0,1"]'); s = await st(); ok(s.aim && s.aim.guide && (await page.$$('.cell.gd')).length === 4 && (await page.$$('.cell:not(:disabled)')).length === 25, P('처음 쓰는 처방은 네 자리를 보여 준다')); await sweep('처방을 고른 화면'); await page.click('[data-act="drop"]'); s = await st(); ok(!s.aim && s.acts === 2, P('침을 놓기 전에는 거둘 수 있다'));
  for (let t = 0; t < 5; t++) {
    s = await st(); ok(s.turn === t && s.run, P(`${t + 1}경`));
    for (const [r, g] of s.path[t]) {
      const want = await page.evaluate(([r, g]) => { const { G, SJ } = JINBEOP, T = SJ.clone(G.S); SJ.strike(T, r, g); return [T.g, T.foes.map(f => [f.id, f.r, f.c, f.hp]), T.lamps, T.acts, T.marks.length]; }, [r, g]);
      const a = await cast(r, g), got = await page.evaluate(() => { const T = JINBEOP.G.S; return [T.g, T.foes.map(f => [f.id, f.r, f.c, f.hp]), T.lamps, T.acts, T.marks.length]; }); ok(same(want, got), P(`${t + 1}경 처방: 규칙대로 된다`)); await agree(`${t + 1}경 처방 뒤`); ok(!(await page.evaluate(() => JINBEOP.G.pre || JINBEOP.G.shown)), P(`${t + 1}경 처방 뒤: 미리 보기가 남아 있지 않다`));
      ok((await H('#desk .last .four')) === '補' + a.names[0] + a.names[1] + '瀉' + a.names[2] + a.names[3] && (await page.$('#desk .last .mn')) !== null, P('놓은 처방의 네 혈과 외우는 문장이 남는다'));
    }
    if (t === 1) await sweep('처방을 놓은 뒤');
    await page.click('#btnEnd'); await calm(); if (t < 4) await agree(`${t + 2}경이 열림`);
  }
  await page.waitForFunction(() => JINBEOP.G.ovId === 'end' && !JINBEOP.G.busy); s = await st(); ok(s.over === 'win' && s.lamps === 3 && (await page.$$('#ovBody .st.on')).length === 3 && (await H('#ovBody .sky .ln')) === '正氣存內邪不可干', P('버티는 길로 가면 날이 새고 별이 셋')); await sweep('날이 샌 창');
  let d = await db(); ok(same(d.best.yin1, { runs: 1, wins: 1, stars: [true, true, true] }) && Object.keys(d.f).length > 0 && Object.values(d.f).every(f => f.g === 0), P('기록: 별 · 쓴 처방은 다음부터 네 자리를 가린다'));
  await page.keyboard.press('Escape'); ok((await st()).ov === 'end', P('끝 창은 Esc 로 안 닫힌다')); await page.click('[data-act="home"]'); ok((await page.$$('[data-night="yin"][data-dan="1"] .star.on')).length === 3, P('처음 화면에 별이 보인다'));

  // ---------- 가린 뒤: 맞히기 · 헛찌르기 · 무르기 · 도움 ----------
  await open('&seed=21&go=yin'); await page.click('[data-act="enter"]'); s = await st(); ok(!s.tip, P('둘째 밤부터는 짚어 주지 않는다'));
  const learned = Object.keys(d.f).map(k => [k.slice(0, 2), k[2] === '+' ? 1 : -1]), [m0, gg] = learned[0], r0 = s.rows.indexOf(m0);
  await page.click(`[data-rx="${r0},${gg}"]`); s = await st(); ok(!s.aim.guide && (await page.$$('.cell.gd')).length === 0 && !(await page.$('#desk .shape')), P('한 번 바르게 놓은 처방은 네 자리를 가린다')); await page.click('[data-act="shape"]'); s = await st(); ok(s.aim.help && s.helps === 1 && (await page.$$('.cell.gd')).length === 4 && !(await page.$('[data-act="shape"]')), P('네 자리 보기를 누르면 보이고 도움으로 센다')); await page.click('[data-act="drop"]');
  const g9 = s.g.slice(); await cast(r0, gg, [1]); s = await st(); ok(s.miss === 1 && s.acts === 1 && s.g[r0] === g9[r0], P('하나라도 헛찌르면 장부가 안 움직이고 처방은 하나 준다')); ok((await page.$$('#desk .last .pt.no')).length === 1, P('놓친 혈에 밑줄')); d = await db(); ok(d.f[m0 + (gg > 0 ? '+' : '-')].g === 1, P('헛찌른 처방은 다음에 네 자리를 다시 보여 준다')); await agree('헛찌른 뒤');
  const before = await page.evaluate(() => JSON.stringify([JINBEOP.G.snap.S.g, JINBEOP.G.snap.S.foes, JINBEOP.G.snap.S.marks])); await page.click('[data-act="undo"]'); s = await st(); ok(s.undo === 0 && s.acts === 2 && s.miss === 1 && before === await page.evaluate(() => JSON.stringify([JINBEOP.G.S.g, JINBEOP.G.S.foes, JINBEOP.G.S.marks])) && await page.$eval('[data-act="undo"]', b => b.disabled), P('무르기는 이번 경의 처음으로 · 하룻밤에 한 번')); await agree('무른 뒤');
  await page.click('[data-act="tip"]'); s = await st(); ok(s.helps === 2 && s.tip && /훈수/.test(await T('#desk .tipline')) && (await page.$$('.rx.tip')).length === 1, P('훈수는 처방 하나를 짚고 도움으로 센다')); await sweep('훈수');
  // 처방 표를 펴고 놓으면 도움
  await page.keyboard.press('r'); ok((await st()).ov === 'table' && /다음 처방은 도움을 받은 것으로/.test(await T('#ovBody')), P('놀이 중에 표를 펴면 알린다')); await page.keyboard.press('r'); ok((await st()).ov === '', P('R 로 다시 덮는다'));
  const key2 = learned.find(([m, g]) => !(m === m0 && g === gg)) || learned[0], ok0 = (await db()).f[key2[0] + (key2[1] > 0 ? '+' : '-')].ok; await cast(s.rows.indexOf(key2[0]), key2[1]); ok((await db()).f[key2[0] + (key2[1] > 0 ? '+' : '-')].ok === ok0, P('표를 보고 놓은 처방은 안 보고 맞힌 것으로 안 센다'));
  // 보 · 사를 바꿔 찌르면 무엇이 틀렸는지 말해 준다
  await page.evaluate(() => JINBEOP.endTurn()); await calm(); s = await st(); if (s.run) { await page.click('[data-rx="0,1"]'); s = await st(); await page.evaluate(k => document.querySelector(`[data-cell="${k}"]`).click(), s.aim.cells[2]); ok(/사할 혈이다. 지금은 보할 차례/.test(await T('.toast')), P('사할 혈을 먼저 찌르면 그렇게 말해 준다')); ok((await st()).aim.taps === 1 && !(await page.$('[data-act="drop"]')), P('첫 침을 놓은 뒤에는 거둘 수 없다')); }
  await page.click('[data-act="quit"]'); ok((await st()).ov === 'quit', P('그만을 누르면 묻는다')); await page.click('#ovBody [data-act="home"]'); ok((await st()) === null, P('처음 화면으로'));

  // ---------- 이름 고르기 · 다른 밤 · 짐 ----------
  for (const [night, seed] of [['yang', 5], ['pc', 6], ['te', 7]]) {
    await open(`&seed=${seed}&go=${night}&dan=2`); await sweep(`${night} 여는 창`); await page.click('[data-act="enter"]'); s = await st(); await agree(night); await sweep(`${night} 첫 경`);
    ok(await page.$$eval('.cell .nm', e => e.every(x => getComputedStyle(x).visibility === 'hidden')), P(`${night} 이름 고르기: 판의 이름이 가려져 있다`));
    ok(await page.evaluate(() => { const { G, D } = JINBEOP; return G.S.pt.every(row => row.every((i, c) => document.querySelector(`.ch.e${c} .ps b`).textContent === D.pos[D.pts[i].pos])); }), P(`${night}: 머리의 정형수경합이 모든 줄에 맞는다`));
    await page.click('[data-rx="0,1"]'); s = await st(); ok((await page.$$('.name')).length === 8 && new Set(s.aim.tray).size === 8 && s.aim.pts.every(i => s.aim.tray.includes(i)) && (await page.$$('.cell:not(:disabled)')).length === 0 && (await page.$$('.name.gbu')).length === 2 && (await page.$$('.name.gxi')).length === 2, P(`${night}: 여덟 이름 가운데 바른 넷 · 처음에는 표시`)); await sweep(`${night} 이름판`); await page.click('[data-act="drop"]');
    for (let t = 0; t < 2 && (await st()).run; t++) { s = await st(); for (const [r, g] of (s.path || [[]])[t] || []) { if ((await st()).acts) await cast(r, g, t === 1 ? [2] : []); } await agree(`${night} ${t + 1}경`); await page.click('#btnEnd'); await calm(); }
    ok(await page.$$eval('.cell .nm', e => e.every(x => getComputedStyle(x).visibility === 'hidden')), P(`${night}: 처방이 끝나면 이름이 다시 가려진다`));
    if (night === 'te') { for (let t = 0; t < 5; t++) { s = await st(); if (!s.run) break; await page.evaluate(() => { const { G, SJ } = JINBEOP; G.S.lamps = 1; G.S.foes.push({ id: 900 + G.S.turn * 2, kind: 1, hp: 1, go: 2, r: 0, c: 0 }, { id: 901 + G.S.turn * 2, kind: 1, hp: 1, go: 2, r: 0, c: 1 }); void SJ; }); await page.click('#btnEnd'); await calm(); }
      await page.waitForFunction(() => JINBEOP.G.ovId === 'end' && !JINBEOP.G.busy); s = await st(); ok(s.over === 'lose' && s.lamps === 0 && /원기가 다 꺼졌다/.test(await T('#ovBody')) && (await page.$$('#ovBody .way li')).length === 5 && (await H('#ovBody .sky .ln')) === '無實實虛虛損不足而益有餘', P('원기가 다 꺼지면 지고, 버티는 길 하나를 보여 준다')); await sweep('진 창'); await page.click('[data-act="same"]'); ok((await st()).ov === 'intro', P('같은 밤 다시')); }
  }
  // ---------- 글쇠 ----------
  if (!phone) {
    await open('&seed=9&go=yin'); await page.keyboard.press('Enter'); s = await st(); ok(s.run, P('Enter 로 연다')); const at = () => page.evaluate(() => { const e = document.activeElement; return e && (e.dataset.cell || e.dataset.rx || e.dataset.name || e.id); }); ok((await at()) === '0,1', P('첫 줄의 정격에서 떠난다')); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowRight'); ok((await at()) === '1,-1', P('화살표로 줄과 격을 옮긴다')); await page.keyboard.press('4'); ok((await at()) === '3,-1', P('숫자로 줄을 짚는다'));
    await page.keyboard.press('d'); s = await st(); ok(s.aim && s.aim.key === 'LU+' && (await at()) === '3,3', P('D 는 정격 · 제 줄의 제 오행 칸에서 떠난다'));
    // 정격은 어느 경이나 같은 길: ← 찌르고 ↑ 찌르고, ← ↑ 찌르고 ↓ ↓ 찌른다
    for (const k of ['ArrowLeft', 'Enter', 'ArrowUp', 'Enter', 'ArrowLeft', 'ArrowUp', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter']) await page.keyboard.press(k); await calm(); s = await st(); ok(s.acts === 1 && s.miss === 0, P('폐 정격을 화살표로 놓는다'));
    await page.keyboard.press('1'); await page.keyboard.press('d'); for (const k of ['ArrowLeft', 'Enter', 'ArrowUp', 'Enter', 'ArrowLeft', 'ArrowUp', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter']) await page.keyboard.press(k); await calm(); s = await st(); ok(s.acts === 0 && s.miss === 0, P('간 정격도 똑같은 손놀림(판의 끝과 끝이 이어진다)')); ok((await at()) === 'btnEnd', P('처방을 다 놓으면 경 끝내기에 가 있다'));
    await page.keyboard.press(' '); await calm(); s = await st(); ok(s.turn === 1, P('Space 로 경을 끝낸다')); await page.keyboard.press('f'); ok((await st()).aim.key.endsWith('-'), P('F 는 승격')); await page.keyboard.press('Escape'); ok(!(await st()).aim, P('Esc 로 거둔다')); await page.keyboard.press('e'); ok((await st()).tip, P('E 는 훈수'));
    await open('&seed=9&go=yang&dan=2'); await page.keyboard.press('Enter'); await page.keyboard.press('d'); s = await st(); for (const i of s.aim.pts) await page.keyboard.press(String(s.aim.tray.indexOf(i) + 1)); await calm(); s = await st(); ok(s.acts === 1 && s.miss === 0, P('이름 고르기는 숫자 1 ~ 8 로'));
  }

  // ---------- 떨림 · 소리 · 통계 ----------
  const felt = await page.evaluate(() => JSON.parse(sessionStorage.getItem('fl') || '[]')), miss = WANT.filter(x => !felt.includes(x)); ok(miss.length === 0, P('떨림 무늬가 다 나갔다 ' + miss.join(' ')));
  { const none = await page.evaluate(() => sessionStorage.getItem('none') || ''); ok(!none, P('부른 소리가 모두 있는 악기다' + none)); }
  await require('../../kit/test/rec.cjs')(page, 'jinbeop', (c, m) => ok(c, P(m)), { done: true, right: true, wrong: true, hint: '훈수', shown: true, quiz: 1 });
  const keys = await page.evaluate(() => ST.all().then(r => r.filter(s => s.side === 'jinbeop').flatMap(s => s.events.filter(e => e.kind === 'quiz').flatMap(e => e.direct.concat(e.help, e.errors))))); ok(keys.length >= 4 && keys.every(k => /^sj\/[A-Z]{2}[+-]\/[\u3400-\u9fff\uf900-\ufaff]+$/.test(k)), P('통계 열쇠의 꼴 ' + keys.slice(0, 2).join(' ')));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  console.log(`  ${kind}: 훑은 화면 ${screens}개 · 한자 ${glyphs}자 · 가장 작은 독음 ${small.toFixed(1)}px · 가장 흐린 독음 ${dim.toFixed(1)}:1`);
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(), want = process.argv[2];
  await Promise.all(['desktop', 'phone'].filter(k => !want || k === want).map(k => run(browser, k).catch(e => { bad.push(k); console.log(`  ✗ [${k}] 멈춤: ` + String(e.stack || e).slice(0, 700)); })));
  await browser.close();
  console.log(bad.length ? `ui 실패 ${bad.length}개 / 확인 ${n}개` : `ui ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
