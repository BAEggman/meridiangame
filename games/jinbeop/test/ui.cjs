// 사암진법 화면 검사(연출을 끈 채: ?fast=1). 책상 크기와 휴대폰 크기를 본다.   node test/ui.cjs [desktop|phone]
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
const hanja = require('../../kit/test/hanja.cjs'), peep = require('../../kit/test/peep.cjs'), KEY = 'jinbeop.v1';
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
    const A = G.aim, V = G.shown ? null : SJ.preview(S, G.pre ? G.pre.r : null, G.pre ? G.pre.g : 0, A && A.taps > 3 ? A.hit : undefined); void look;
    S.rows.forEach((_, i) => { const o = $(`[data-org="${i}"]`), k = V ? V.rows[i] : look(i), on = o.querySelector('.nt.on b'), to = o.querySelector('.nt.to b'), over = o.querySelector('.nt.over em'); if (lv[on.textContent] !== k.now) bad.push(`${i}째 줄 지금`); if ((to ? lv[to.textContent] : k.now) !== k.to) bad.push(`${i}째 줄 다음`); if ((over ? +over.textContent.replace('−', '') : 0) !== k.loss) bad.push(`${i}째 줄 원기`); if (!!o.classList.contains('risk') !== k.loss > 0) bad.push(`${i}째 줄 테`); if (!G.pre && !G.shown) { const f = SJ.forecast(S)[i]; if (f.to !== k.to || f.loss !== k.loss) bad.push(`${i}째 줄 규칙과 다름`); } });
    const t = Array.from(document.querySelectorAll('.tok')), at = e => [+e.style.gridRow - 2, +e.style.gridColumn - 2].join(); const foes = t.filter(e => e.classList.contains('foe')), marks = t.filter(e => e.classList.contains('mark'));
    if (foes.map(e => e.dataset.tok + at(e) + e.classList.contains('sil')).sort().join('/') !== S.foes.map(f => f.id + [f.r, f.c].join() + (f.kind > 0)).sort().join('/')) bad.push('사기 자리'); if (marks.map(e => e.dataset.tok + at(e)).sort().join('/') !== S.marks.map(f => f.id + [f.r, f.c].join()).sort().join('/')) bad.push('솟을 자리');
    if (foes.some(e => { const f = S.foes.find(q => q.id === +e.dataset.tok); return e.querySelector('.hp').textContent !== (f.hp > 1 ? String(f.hp) : '') || Array.from(e.querySelectorAll('.nx .c b')).map(b => b.textContent).join('') !== JINBEOP.D.mer[S.rows[SJ.goal(S, f.r, f.go)]].han; })) bad.push('사기에 적힌 것');
    if (document.querySelectorAll('#hudLamps .lp:not(.off)').length !== S.lamps) bad.push('등불');
    // 위협 선: 사기마다 지금 칠 장부로 실선 하나, 건너갈 사기마다 점선 하나. 솟을 자리마다 금 간 바닥
    if (G.run && !G.pre && !G.shown && !S.over) { const P = SJ.preview(S), ids = a => a.map(String).sort().join(), hit = Array.from(document.querySelectorAll('#threat path.hit')).map(e => e.dataset.f), go = Array.from(document.querySelectorAll('#threat path.go')).map(e => e.dataset.f); if (ids(hit) !== ids(S.foes.map(f => f.id))) bad.push('실선'); if (ids(go) !== ids(P.endEv.filter(x => x.t === 'move').map(x => x.id))) bad.push('점선'); if (document.querySelectorAll('.tok.mark .crk').length !== S.marks.length) bad.push('금 간 바닥'); }
    return bad; });
    ok(r.length === 0, P(`${m}: 화면이 규칙의 셈과 같다 ${r.join(' · ')}`)); };
  // 처방 하나를 놓는다. wrong = 일부러 헛찌를 자리 번호
  const cast = async (r, g, wrong = []) => {
    await page.click(`[data-rx="${r},${g}"]`); let a = (await st()).aim; const d2 = !!a.tray, used = [];
    for (let k = 0; k < 4; k++) {
      let pt = a.pts[k]; if (wrong.includes(k)) pt = d2 ? a.tray.find(i => !a.pts.includes(i) && !used.includes(i)) : await page.evaluate(([pts, used]) => { const S = JINBEOP.G.S; return [].concat(...S.pt).find(i => !pts.includes(i) && !used.includes(i)); }, [a.pts, used]);
      used.push(pt); if (d2) await page.click(`[data-name="${pt}"]`); else await page.evaluate(i => { const S = JINBEOP.G.S, [r, c] = S.at[i]; document.querySelector(`[data-cell="${r},${c}"]`).click(); }, pt);
    }
    await page.click('#btnFire'); await calm(); return a;
  };

  // ---------- 처음 화면 ----------
  // 처음 온 사람에게는 연습이 바로 열린다(아래 first 가 본다). 여기서는 연습을 마친 사람으로 연다
  await open('&seed=4242'); await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ prac: true, pdone: 2 })), KEY);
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
  if (!phone) { const [r, g] = s.tip; await page.hover(`[data-rx="${r},${g}"]`); ok(await page.evaluate(([r, g]) => { const G = JINBEOP.G; return G.pre && G.pre.r === r && G.pre.g === g && document.querySelector(`[data-org="${r}"]`).classList.contains('pre'); }, [r, g]), P('단추에 대면 그 장부가 어떻게 될지 미리 보인다')); await agree('미리 보기'); ok(/꺼질 원기 \d → \d/.test(await T('#foreLine .fore')) && (await page.$$('.rx.pv')).length === 1, P('책상에 꺼질 원기가 적힌다')); await sweep('대어 본 화면'); await page.hover('#hudName'); ok(!(await page.evaluate(() => JINBEOP.G.pre)) && !(await page.$('#foreLine .fore')) && (await page.$$('.rx.pv')).length === 0, P('떼면 사라진다')); }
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
  ok(await peep(page), P('힌트를 누르면 대신 두어 보인다')); s = await st(); ok(s.helps === 2 && s.tip && /힌트대로 놓아 보자/.test(await T('#desk .tipline')) && (await page.$$('.rx.tip')).length === 1, P('힌트를 보고 나면 그 처방이 빛나고 도움으로 센다')); await sweep('힌트 뒤');
  // 처방 표를 펴고 놓으면 도움
  await page.keyboard.press('r'); ok((await st()).ov === 'table' && /다음 처방은 도움을 받은 것으로/.test(await T('#ovBody')), P('놀이 중에 표를 펴면 알린다')); await page.keyboard.press('r'); ok((await st()).ov === '', P('R 로 다시 덮는다'));
  const key2 = learned.find(([m, g]) => !(m === m0 && g === gg)) || learned[0], ok0 = (await db()).f[key2[0] + (key2[1] > 0 ? '+' : '-')].ok; await cast(s.rows.indexOf(key2[0]), key2[1]); ok((await db()).f[key2[0] + (key2[1] > 0 ? '+' : '-')].ok === ok0, P('표를 보고 놓은 처방은 안 보고 맞힌 것으로 안 센다'));
  // 보 · 사를 바꿔 찌르면 무엇이 틀렸는지 말해 준다
  await page.evaluate(() => JINBEOP.endTurn()); await calm(); s = await st(); if (s.run) { await page.click('[data-rx="0,1"]'); s = await st(); await page.evaluate(k => document.querySelector(`[data-cell="${k}"]`).click(), s.aim.cells[2]); ok(/사할 혈이다. 지금은 보할 차례/.test(await T('.toast')), P('사할 혈을 먼저 찌르면 그렇게 말해 준다')); ok((await st()).aim.taps === 1 && !(await page.$('[data-act="drop"]')) && (await page.$$('.pin')).length === 1, P('침을 놓은 뒤에는 거두기 대신 마지막 입력 취소'));
    // 헛찌른 침을 거두고 고쳐 맞히면 진은 서지만, 처음 틀린 것은 기록에 남는다
    const m9 = (await st()).miss; await page.click('[data-act="unput"]'); let q = await st(); ok(q.aim.taps === 0 && q.miss === m9 && (await page.$$('.pin')).length === 0 && (await page.$('[data-act="drop"]')) !== null, P('마지막 입력 취소: 침이 뽑히고 헛침 수는 그대로'));
    for (const k of q.aim.cells) await page.evaluate(k => document.querySelector(`[data-cell="${k}"]`).click(), k); q = await st(); ok(q.aim.taps === 4 && q.acts === s.acts && !q.busy && (await page.$('#btnFire')) !== null && /이대로 진을 치면/.test(await T('#foreLine .fore')), P('네 침을 다 놓아도 바로 나가지 않는다 · 진 확정 단추가 뜬다')); await agree('진 확정 앞'); await sweep('진 확정 앞');
    await page.evaluate(() => document.querySelector('.cell:not(:disabled)').click()); ok((await st()).aim.taps === 4, P('다섯째 침은 안 놓인다'));
    await page.keyboard.press('Backspace'); ok((await st()).aim.taps === 3, P('Backspace 로도 침 하나를 거둔다')); await page.evaluate(k => document.querySelector(`[data-cell="${k}"]`).click(), q.aim.cells[3]);
    const used9 = await page.evaluate(() => JINBEOP.G.S.used); await page.click('#btnFire'); await calm(); q = await st(); ok(await page.evaluate(u => JINBEOP.G.S.used === u + 1 && JINBEOP.G.last.hit.join('') === '0111', used9) && (await page.$$('#desk .last .pt.no')).length === 1 && (await db()).f[s.rows[0] + '+'].g === 1 && q.miss === m9, P('고쳐 맞힌 처방: 진은 서고, 처음 틀린 혈은 틀린 것으로 남는다')); }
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
    for (const k of ['ArrowLeft', 'Enter', 'ArrowUp', 'Enter', 'ArrowLeft', 'ArrowUp', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter']) await page.keyboard.press(k); ok((await at()) === 'btnFire' && (await st()).acts === 2, P('네 침을 놓으면 진 확정에 가 있다')); await page.keyboard.press('Escape'); ok((await st()).aim.taps === 3, P('Esc 는 마지막 침을 거둔다')); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await calm(); s = await st(); ok(s.acts === 1 && s.miss === 0, P('폐 정격을 화살표로 놓고 Enter 로 확정한다'));
    await page.keyboard.press('1'); await page.keyboard.press('d'); for (const k of ['ArrowLeft', 'Enter', 'ArrowUp', 'Enter', 'ArrowLeft', 'ArrowUp', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter', ' ']) await page.keyboard.press(k); await calm(); s = await st(); ok(s.acts === 0 && s.miss === 0, P('간 정격도 똑같은 손놀림(판의 끝과 끝이 이어진다) · Space 로도 확정한다')); ok((await at()) === 'btnEnd', P('처방을 다 놓으면 경 끝내기에 가 있다'));
    await page.keyboard.press(' '); await calm(); s = await st(); ok(s.turn === 1, P('Space 로 경을 끝낸다')); await page.keyboard.press('f'); ok((await st()).aim.key.endsWith('-'), P('F 는 승격')); await page.keyboard.press('Escape'); ok(!(await st()).aim, P('Esc 로 거둔다')); ok(await peep(page, () => page.keyboard.press('e')) && (await st()).tip, P('E 는 힌트'));
    await open('&seed=9&go=yang&dan=2'); await page.keyboard.press('Enter'); await page.keyboard.press('d'); s = await st(); for (const i of s.aim.pts) await page.keyboard.press(String(s.aim.tray.indexOf(i) + 1)); await page.keyboard.press('Enter'); await calm(); s = await st(); ok(s.acts === 1 && s.miss === 0, P('이름 고르기는 숫자 1 ~ 8 로'));
  }

  // ---------- 떨림 · 소리 · 통계 ----------
  const felt = await page.evaluate(() => JSON.parse(sessionStorage.getItem('fl') || '[]')), miss = WANT.filter(x => !felt.includes(x)); ok(miss.length === 0, P('떨림 무늬가 다 나갔다 ' + miss.join(' ')));
  { const none = await page.evaluate(() => sessionStorage.getItem('none') || ''); ok(!none, P('부른 소리가 모두 있는 악기다' + none)); }
  await require('../../kit/test/rec.cjs')(page, 'jinbeop', (c, m) => ok(c, P(m)), { done: true, right: true, wrong: true, hint: '힌트', shown: true, quiz: 1 });
  const keys = await page.evaluate(() => ST.all().then(r => r.filter(s => s.side === 'jinbeop').flatMap(s => s.events.filter(e => e.kind === 'quiz').flatMap(e => e.direct.concat(e.help, e.errors))))); ok(keys.length >= 4 && keys.every(k => /^sj\/[A-Z]{2}[+-]\/[\u3400-\u9fff\uf900-\ufaff]+$/.test(k)), P('통계 열쇠의 꼴 ' + keys.slice(0, 2).join(' ')));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  console.log(`  ${kind}: 훑은 화면 ${screens}개 · 한자 ${glyphs}자 · 가장 작은 독음 ${small.toFixed(1)}px · 가장 흐린 독음 ${dim.toFixed(1)}:1`);
  await ctx.close();
}
// ---------- 처음 온 사람: 규칙 창 없이 연습 판이 바로 열린다 ----------
async function first(browser, kind) {
  const phone = kind === 'phone', ctx = await browser.newContext(phone ? { ...devices['iPhone 14'] } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(8000);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); }); page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  const P = m => `[${kind} · 연습] ${m}`, T = sel => page.$eval(sel, e => e.textContent), H = sel => page.$eval(sel, e => Array.from(e.querySelectorAll('.c:not(.p) > b')).map(b => b.textContent).join(''));
  const db = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY), calm = () => page.waitForFunction(() => !JINBEOP.G.busy);
  const st = () => page.evaluate(() => { const { G } = JINBEOP, S = G.S, A = G.aim; if (!S) return null; return { prac: G.prac && G.prac.n, acts: S.acts, lamps: S.lamps, lost: S.lost, used: S.used, blocked: S.blocked, foes: S.foes.length, run: G.run, miss: G.miss, pre: G.pre && [G.pre.r, G.pre.g], ov: document.getElementById('ov').hidden ? '' : G.ovId, on: Array.from(document.querySelectorAll('.rx:not(:disabled)')).map(b => b.dataset.rx), aim: A && { taps: A.taps, guide: A.guide, cells: A.cs.map(c => `${c.r},${c.c}`) } }; });
  const sweep = async m => { const r = await page.evaluate(hanja, { min: phone ? 8.5 : 9, dimOk: '.gy:not(.now),.name:disabled,.rx:disabled' }); ok(r.bad.length === 0, P(`${m}: 보이는 한자 ${r.n}자마다 바로 밑에 독음 ${r.bad.slice(0, 5).join(' | ')}`)); ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), P(m + ': 옆으로 넘치지 않는다')); };
  const hover = async rx => { if (phone) await page.tap(`[data-rx="${rx}"]`); else await page.hover(`[data-rx="${rx}"]`); };
  const tapAll = async () => { for (const k of (await st()).aim.cells) await page.evaluate(k => document.querySelector(`[data-cell="${k}"]`).click(), k); };
  const fits = async m => ok(await page.evaluate(() => { const d = document.getElementById('desk'), q = d.getBoundingClientRect(); return getComputedStyle(d).overflowY === 'auto' || Array.from(d.querySelectorAll('.btns button, .coach, .fore, .todo, h2')).every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.bottom <= q.bottom + 1 && r.top >= q.top - 1); }); }), P(m + ': 책상의 글과 단추가 책상 안에 있다'));

  await page.goto('file://' + PAGE + '?fast=1'); let s = await st();
  ok(s && s.prac === 1 && s.run && s.ov === '' && s.acts === 1 && s.lamps === 3 && await page.$eval('#scrTitle', e => e.hidden), P('처음 열면 규칙 창 없이 연습 1 이 바로 열린다 · 한 수'));
  ok(/신에 허깨비가 둘이다. 한 수로 등불을 지켜라/.test((await T('#coachLine')).replace(/\s+/g, ' ').replace('腎', '')) && (await page.$('[data-act="pskip"]')) !== null && (await page.$('#desk [data-act="how"]')) !== null, P('할 일을 한 줄로 말하고, 규칙 보기 · 연습 건너뛰기가 있다'));
  ok(s.on.join(' ') === '0,-1 4,1', P('견줄 두 처방(腎 정격 · 肝 승격)만 켜져 있다 ' + s.on.join(' ')));
  ok((await page.$$('#threat path.hit')).length === 3 && (await page.$$('#threat path.go')).length === 3 && (await page.$$('.tok.mark .crk')).length === 2, P('사기 셋에 실선과 점선 · 솟을 자리 둘에 금 간 바닥'));
  ok(/이대로 끝내면/.test(await T('#foreLine')) && /원기 하나가 꺼진다/.test(await T('#foreLine')), P('그냥 끝내면 원기 하나가 꺼진다고 적혀 있다')); await sweep('연습 1'); await fits('연습 1');
  await page.click('#desk [data-act="how"]'); ok(/실선[^]*점선[^]*금이 간 바닥/.test(await T('#ovBody')) && /진 확정/.test(await T('#ovBody')), P('규칙 보기: 실선 · 점선 · 금 간 바닥 · 진 확정이 적혀 있다')); await sweep('규칙 창'); await page.click('#ovBody [data-act="close"]');

  // 대어 보기: 침은 안 들고 판도 그대로
  await hover('0,-1'); s = await st(); let line = (await T('#foreLine .fore')).replace(/\s+/g, ' ');
  ok(s.pre && s.pre.join() === '0,-1' && !s.aim && s.acts === 1 && s.used === 0 && s.foes === 3, P('肝 승격에 대면 예고만 보이고 판은 그대로다'));
  ok(/꺼질 원기 1 → 0/.test(line) && /부딪쳐 둘이 사라진다/.test(line) && !/다음 경의 사기/.test(line), P('한 줄 예고: 꺼질 원기 1 → 0 · 부딪쳐 둘이 사라진다 (' + line + ')'));
  ok((await page.$$('.tok.dying')).length === 2 && (await page.$$('#threat .bang')).length === 1 && (await page.$$('#threat path.mv:not(.halo)')).length === 1 && (await page.$$('#threat path.hit')).length === 1, P('판에 부딪칠 길 · 사라질 사기 둘 · 남는 사기의 실선 하나'));
  if (phone) ok(/한 번 더 누르면 고른다/.test(line), P('손가락: 한 번 누르면 예고, 한 번 더 누르면 고른다고 알린다'));
  await sweep('肝 승격에 댄 화면'); await fits('肝 승격에 댄 화면');
  await hover('4,1'); s = await st(); line = (await T('#foreLine .fore')).replace(/\s+/g, ' ');
  ok(s.pre.join() === '4,1' && !s.aim && /꺼질 원기 1 → 0/.test(line) && /사기 둘을 민다/.test(line) && (await page.$$('#threat path.mv:not(.halo)')).length === 2 && (await page.$$('#threat .ghost')).length === 2 && (await page.$$('.tok.away')).length === 2 && (await page.$$('.tok.dying')).length === 0, P('腎 정격에 대면 밀려날 길 둘 (' + line + ')'));
  ok(/둘 다 등불을 지킨다/.test(await T('#coachLine')), P('둘 다 대어 보면 고르라고 말한다'));
  ok(await page.evaluate(() => ST.peek().events.length === 0), P('대어 본 것은 통계에 안 남는다'));

  // 고른다: 네 혈이 미리 표시돼 있고, 네 침 뒤에 진 확정
  await page.click('[data-rx="0,-1"]'); if (phone && !(await st()).aim) await page.tap('[data-rx="0,-1"]'); s = await st();
  ok(s.aim && s.aim.guide && (await page.$$('.cell.gbu')).length === 2 && (await page.$$('.cell.gxi')).length === 2 && /네 혈을 판에 표시해 두었다/.test(await T('#coachLine')), P('연습에서는 보 둘 · 사 둘을 판에 미리 표시한다')); await sweep('연습 침 놓기'); await fits('연습 침 놓기');
  await tapAll(); s = await st(); ok(s.aim.taps === 4 && s.acts === 1 && s.foes === 3 && (await page.$('#btnFire')) !== null && /이대로 진을 치면[^]*꺼질 원기 1 → 0/.test(await T('#foreLine .fore')), P('네 침을 다 놓아도 판은 그대로 · 진 확정 단추')); await fits('연습 진 확정 앞');
  await page.click('[data-act="unput"]'); ok((await st()).aim.taps === 3 && !(await page.$('#btnFire')), P('마지막 입력 취소')); await page.evaluate(k => document.querySelector(`[data-cell="${k}"]`).click(), s.aim.cells[3]);
  await page.click('#btnFire'); await calm(); s = await st(); ok(s.acts === 0 && s.foes === 1 && s.on.length === 0 && /경 끝내기/.test(await T('#coachLine')), P('진 확정: 사기 둘이 사라지고 경 끝내기를 권한다'));
  await page.click('#btnEnd'); await page.waitForFunction(() => JINBEOP.G.ovId === 'prac'); s = await st();
  ok(s.ov === 'prac' && s.lost === 0 && /등불 셋을 지켰다/.test(await T('#ovBody h2')) && /어느 쪽이 다음 경에 더 유리할까/.test(await T('#ovBody .pq')) && (await page.$$('#ovBody [data-act="pq"]')).length === 2, P('끝 창: 등불 셋을 지켰다 · 어느 쪽이 더 유리한지 묻는다'));
  ok((await page.$$eval('#ovBody .pc .pn b', e => e.map(x => x.textContent).join(' '))) === '1 ? 0 ? 0 ?', P('묻기 전에는 다음 경의 사기를 가린다')); await sweep('연습 끝 창'); await page.keyboard.press('Escape'); ok((await st()).ov === 'prac', P('끝 창은 Esc 로 안 닫힌다'));
  await page.click('#ovBody [data-act="pq"][data-v="2"]');
  ok((await page.$$eval('#ovBody .pc .pn b', e => e.map(x => x.textContent).join(' '))) === '1 5 0 5 0 3' && (await page.$$('#ovBody .pc.best')).length === 1 && /맞다/.test(await T('#ovBody .pv')) && (await H('#ovBody .rxc')) === '肝勝格補經渠中封瀉少府行間', P('답하면 세 결과를 나란히 · 꺼지는 원기 1 · 0 · 0, 다음 경의 사기 5 · 5 · 3 · 肝 승격의 네 혈'));
  ok(/놀이의 규칙[^]*자식 장부 줄로 밀려난다[^]*혈을 고르는 원리[^]*을 보하고[^]*를 사한다/.test(await T('#ovBody')), P('놀이의 규칙(밀려나는 쪽)과 혈을 고르는 원리를 따로 적는다')); await sweep('연습 답한 창');
  let d = await db(); ok(d.prac === true && d.pdone === 1 && Object.keys(d.f).length === 0 && Object.keys(d.best).length === 0, P('연습 기록: 마친 연습 1 · 처방과 밤의 기록은 안 건드린다'));
  const rows = await page.evaluate(() => ST.all().then(r => r.filter(s => s.side === 'jinbeop')));
  ok(rows.length === 1 && rows[0].mode === '연습' && rows[0].outcome === 'clear' && rows[0].events.length === 1 && rows[0].events[0].kind === 'show' && rows[0].events[0].exposed.length === 4, P('통계: 연습은 「연습」 판으로, 미리 보여 준 네 혈은 본 것으로만 남는다'));

  // 연습 2: 두 수
  await page.click('#ovBody [data-act="pnext"]'); s = await st(); ok(s.prac === 2 && s.acts === 2 && s.ov === '' && s.on.join(' ') === '1,1 4,-1' && /이번에는 두 수다/.test(await T('#coachLine')), P('다음 연습: 두 수 · 쓸 처방 둘 ' + s.on.join(' '))); await sweep('연습 2'); await fits('연습 2');
  await hover('1,1'); line = (await T('#foreLine .fore')).replace(/\s+/g, ' '); ok(/솟을 자리 하나를 막는다/.test(line) && (await page.$$('.tok.shut')).length === 1, P('心 정격에 대면 막힐 솟을 자리가 보인다 (' + line + ')'));
  await page.click('[data-rx="4,-1"]'); if (phone && !(await st()).aim) await page.tap('[data-rx="4,-1"]'); await tapAll(); await page.click('#btnFire'); await calm(); s = await st();
  ok(s.acts === 1 && s.on.join() === '1,1' && /한 수가 남았다/.test(await T('#coachLine')), P('한 수를 놓으면 남은 처방 하나만 켜진다')); await fits('연습 2 한 수 뒤');
  await page.click('[data-act="undo"]'); s = await st(); ok(s.acts === 2 && s.on.length === 2, P('무르면 두 처방이 다시 켜진다'));
  for (const rx of ['1,1', '4,-1']) { await page.click(`[data-rx="${rx}"]`); if (phone && !(await st()).aim) await page.tap(`[data-rx="${rx}"]`); await tapAll(); await page.click('#btnFire'); await calm(); }
  s = await st(); ok(s.acts === 0 && s.blocked === 1, P('두 수: 솟을 자리 하나를 막았다')); await page.click('#btnEnd'); await page.waitForFunction(() => JINBEOP.G.ovId === 'prac');
  ok(/두 수로 등불을 지키고 솟을 자리를 막았다/.test(await T('#ovBody h2')) && (await db()).pdone === 2, P('연습 2 를 마친다')); await sweep('연습 2 끝 창');
  await page.click('#ovBody [data-act="pgo"]'); s = await st(); ok(s.ov === 'intro' && s.prac === null && s.acts === 2, P('이어서 음경의 밤이 열린다(여는 창)'));

  // 다시 오면 밤 고르기에서 시작한다 · 연습은 다시 할 수 있다
  await page.goto('file://' + PAGE + '?fast=1'); ok((await st()) === null && !(await page.$eval('#scrTitle', e => e.hidden)) && (await page.$$('#pracRow .pbtn.ok')).length === 2 && /연습 다시 하기/.test(await T('#pracRow')), P('다시 열면 밤 고르기 · 마친 연습 둘이 표시된다')); await sweep('연습을 마친 처음 화면');
  await page.click('#pracRow [data-prac="1"]'); s = await st(); ok(s.prac === 1 && s.run && s.acts === 1, P('처음 화면에서 연습을 다시 연다'));
  // 그냥 끝내면: 등불이 꺼지고 다시 권한다
  await page.click('#btnEnd'); await page.waitForFunction(() => JINBEOP.G.ovId === 'prac'); s = await st(); ok(s.lost === 1 && /등불이 꺼졌다/.test(await T('#ovBody h2')) && (await db()).pdone === 2, P('연습에서 그냥 끝내면 등불이 꺼졌다고 알리고 다시 권한다'));
  await page.click('#ovBody [data-act="pagain"]'); s = await st(); ok(s.prac === 1 && s.run && s.lamps === 3 && s.ov === '', P('다시 해 본다'));
  await page.click('[data-act="pskip"]'); ok((await st()) === null && !(await page.$eval('#scrTitle', e => e.hidden)), P('연습 건너뛰기: 밤 고르기로'));
  // 연습을 열어만 보고 떠난 사람도 다음에는 밤 고르기에서 시작한다(연습은 맨 위에서 권한다)
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ prac: true, pdone: 0 })), KEY); await page.goto('file://' + PAGE + '?fast=1');
  ok((await st()) === null && /처음이면 연습부터/.test(await T('#pracRow')) && (await page.$$('#pracRow .pbtn.ok')).length === 0, P('연습을 안 마쳤으면 처음 화면 맨 위에서 권한다'));
  // 진짜 밤: 지난번에 고른 밤에 표시
  await page.click('[data-night="yang"][data-dan="2"]'); ok((await db()).lastN === 'yang2', P('고른 밤을 기억한다'));
  ok(errs.length === 0, P('콘솔 오류 없음: ' + errs.slice(0, 3).join(' | ')));
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch(), want = process.argv[2];
  await Promise.all(['desktop', 'phone'].filter(k => !want || k === want).flatMap(k => [run, first].map(f => f(browser, k).catch(e => { bad.push(k); console.log(`  ✗ [${k}] 멈춤: ` + String(e.stack || e).slice(0, 700)); }))));
  await browser.close();
  console.log(bad.length ? `ui 실패 ${bad.length}개 / 확인 ${n}개` : `ui ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
