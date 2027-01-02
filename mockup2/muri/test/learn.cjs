// 따라 풀기 검사: node test/learn.cjs
// 판을 누르면 카드가 먼저 나오는가 · 따라 풀기가 다섯 판 모두 끝까지 도는가 · 물음마다 「풀어 둔 셈」과 빈칸이 있는가 · 줄 세운 무리(1판은 6 : 4 네모)와 네모 그림이 제 물음에 나오는가
// · 따라 풀기에 답 화살표가 없는가(답은 사람이 고른다) · 끝나면 카드가 모이고 다음 판이 열리고 별은 안 남는가 · 혼자 풀기는 그림과 셈 없이 예전 규칙 그대로인가
// · 창 크기 셋에서 넘치지 않는가 · 컨트롤러로 모든 단추에 닿는가
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
const WALK = fs.readFileSync(__dirname + '/ui.cjs', 'utf8').match(/^const WALK = `([^`]*)`;$/m)[1];      // 방향 단추만으로 모든 단추에 닿는가(ui.cjs 의 것을 그대로 쓴다)
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const FIT = `(() => { const out = [], R = e => e.getBoundingClientRect(), ov = !document.querySelector('#ov').hidden;
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  const bs = [...document.querySelectorAll(ov ? '#ovBody button' : '#scrGame button')].filter(e => e.offsetParent);
  for (const e of bs) { const r = R(e); if (r.right > innerWidth + 1 || r.left < -1 || (innerWidth >= 760 && innerHeight >= 475 || ov && e.closest('.row.end')) && r.bottom > innerHeight + 1) out.push('단추가 창 밖 ' + e.dataset.k); }
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = R(bs[i]), c = R(bs[j]); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) out.push('겹침 ' + bs[i].dataset.k + '×' + bs[j].dataset.k); }
  const w = document.querySelector('.work'), a = document.querySelector('#ask'); if (!ov && w && R(w).right > R(a).right + 1) out.push('풀어 둔 셈이 칸보다 넓음');
  return out; })()`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.db) localStorage.setItem('muri.v1', JSON.stringify(o.db)); }, o);
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.MURI && document.querySelector("#stages li")');
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('못 누름 ' + s); e.click(); }, s);
    const idle = () => p.waitForFunction(() => !MURI.G.busy || !document.querySelector('#ov').hidden);
    const at = () => p.evaluate(() => { const G = MURI.G, S = G.S; return { mode: G.mode, ov: document.querySelector('#ov').hidden ? '' : G.ovId, learn: G.learn, id: S && S.id, step: S && S.step, done: S && S.done, a: S && S.cur() && S.cur().a, k: S && S.cur() && S.cur().k, pic: !!(S && S.cur() && S.cur().pic) }; });
    return { p, err, tap, at, idle };
  };

  // ---------- 0) 자료: 물음마다 풀어 둔 셈과 빈칸 ----------
  {
    const t = await open(1280, 720);
    const d = await t.p.evaluate(() => MURI.DATA.STAGES.map(st => st.steps.map(sp => ({ k: sp.k, work: sp.work || '', bl: (sp.work || '').split('□').length - 1, pic: sp.pic ? { q: sp.pic.q, rows: sp.pic.rows.length, title: sp.pic.title } : null, ans: sp.ch[sp.a].t }))));
    d.forEach((st, i) => {
      st.forEach(sp => { ok(sp.work.length > 10 && sp.bl >= 1, `${i + 1}판 ${sp.k}: 풀어 둔 셈에 빈칸이 있다(${sp.bl})`); ok(!sp.work.trim().endsWith('= ' + sp.ans), `${i + 1}판 ${sp.k}: 풀어 둔 셈이 답을 적어 두지 않는다`); if (sp.pic) ok(sp.pic.q > 0 && sp.pic.q < .5 && sp.pic.rows >= 2 && sp.pic.title, `${i + 1}판 ${sp.k}: 네모 그림의 값`); });
      ok(st[0].bl === 1 && st[st.length - 1].bl >= 2, `${i + 1}판: 빈칸이 하나에서 시작해 마지막 물음에는 둘 이상(${st.map(s => s.bl)})`);
    });
    ok(d.flat().filter(s => s.pic).map(s => s.k).join() === 'rare400,rare,one,sel,back,xf,xc', `네모 그림이 있는 물음: ${d.flat().filter(s => s.pic).map(s => s.k)}`);
    await t.p.close();
  }

  // ---------- 1) 판 앞 창 ----------
  {
    const t = await open(1280, 720);
    await t.tap('[data-k="st1"]'); let s = await t.at();
    const v = await t.p.evaluate(() => ({ card: !!document.querySelector('#ovBody .kcard:not(.locked) table'), short: document.querySelector('#ovBody .kcard .short').textContent, big: document.querySelector('#ovBody .big').dataset.k, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), st2: document.querySelector('[data-k="st2"]').disabled }));
    ok(s.ov === 'intro' && v.card && v.short.includes('2pq'), `판 앞 창에 그 판의 카드가 열려 있다: ${v.short}`);
    ok(v.ks === 'learn,go,close' && v.big === 'learn', `단추는 따라 풀기(큰 것) · 혼자 풀기 · 닫기: ${v.ks} · ${v.big}`);
    ok(v.st2, '처음에는 2판이 잠겨 있다'); ok(!(await t.p.evaluate(FIT)).length, '판 앞 창이 넘치지 않는다');
    // 처음 온 사람이 혼자 풀기를 고르면 예전의 연습판 화살표가 나온다
    await t.tap('[data-k="go"]'); await t.idle(); s = await t.at();
    ok(s.mode === 'game' && !s.learn && await t.p.evaluate(() => !!document.querySelector('.ch.guide') && !document.querySelector('.work') && !document.querySelector('#isle .sql') && !document.querySelector('#clock').hidden), '처음 온 사람의 혼자 풀기: 연습판 화살표 · 풀어 둔 셈 없음 · 시계 보임');
    ok(!t.err.length, '오류 없음(판 앞 창) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 2) 다섯 판을 따라 푼다 ----------
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844]]) {
    const t = await open(w, h); let wrongOnce = false;
    for (const id of [1, 2, 3, 4, 5]) {
      ok(!(await t.p.evaluate(id => document.querySelector(`[data-k="st${id}"]`).disabled, id)), `${w} ${id}판이 열려 있다(앞 판을 따라 풀면 열린다)`);
      await t.tap(`[data-k="st${id}"]`); await t.tap('[data-k="learn"]'); await t.idle();
      let s = await t.at(); ok(s.mode === 'game' && s.learn && s.step === 0, `${w} ${id}판 따라 풀기 시작`);
      ok(await t.p.evaluate(() => document.querySelector('#clock').hidden && document.querySelector('#where').textContent.includes('따라 풀기')), `${w} ${id}판 머리줄: 시계는 숨고 「따라 풀기」가 보인다`);
      for (let g = 0; g < 8; g++) {
        s = await t.at(); if (s.ov) break;
        const v = await t.p.evaluate(() => { const gs = [...document.querySelectorAll('#isle .an')].map(e => e.dataset.g), ord = { AA: 0, A: 0, Aa: 1, aa: 2, a: 2 }; return { work: (document.querySelector('.work') || {}).textContent || '', bl: document.querySelectorAll('.work .bl').length, sq: !!document.querySelector('#chart svg.sq'), bars: !!document.querySelector('#chart svg.chart:not(.sq)'), lines: !!document.querySelector('#isle .sql'), mark: document.querySelectorAll('#isle .sqm').length, arrows: document.querySelectorAll('.ch.guide, .arrow').length, gs, n: gs.length,
          sorted: gs.length <= 4 || (gs.length === 100 && document.querySelector('#isle .blab') ? [gs.slice(0, 50), gs.slice(50)] : [gs]).every(a => a.every((x, i) => !i || ord[a[i - 1]] <= ord[x])), square: gs.length === 100 && gs.every((x, i) => { const r = Math.floor(i / 10), c = i % 10; return x === (r < 6 && c < 6 ? 'AA' : r >= 6 && c >= 6 ? 'aa' : 'Aa'); }) }; });
        ok(v.work.startsWith('풀어 둔 셈') && v.bl >= 1, `${w} ${id}판 ${s.k}: 풀어 둔 셈과 빈칸 ${v.bl}`);
        ok(v.arrows === 0, `${w} ${id}판 ${s.k}: 따라 풀기에는 답 화살표가 없다`);
        ok(s.pic ? v.sq && !v.bars : v.bars && !v.sq, `${w} ${id}판 ${s.k}: ${s.pic ? '네모 그림' : '막대 그림'}이 오른쪽에`);
        if (id === 1) ok(v.square && v.lines && v.mark === (s.step < 2 ? 1 : s.step === 2 ? 2 : 0), `${w} 1판 ${s.k}: 무리가 6 : 4 네모로 서고 볼 칸이 짚인다(${v.mark})`);
        else ok(v.sorted && !v.lines, `${w} ${id}판 ${s.k}: 무리가 유전자형끼리 줄 서 있다(${v.n}마리)`);
        const f = await t.p.evaluate(FIT); ok(!f.length, `${w} ${id}판 ${s.k} 넘침: ${f}`);
        if (!wrongOnce && s.step === 1) {      // 한 번 틀려 본다: 그 보기가 꺼지고 까닭이 나온다
          wrongOnce = true; const wr = (s.a + 1) % 3; await t.tap(`[data-k="ch${wr}"]`);
          ok(await t.p.evaluate(i => document.querySelector(`[data-k="ch${i}"]`).disabled && !!document.querySelector('#said .bad') && !!document.querySelector('.work'), wr), `${w} 따라 풀기에서 틀리면 그 보기가 꺼지고 까닭이 나온다 · 풀어 둔 셈은 그대로`);
        }
        await t.tap(`[data-k="ch${s.a}"]`); await t.idle();
      }
      s = await t.at(); const e = await t.p.evaluate(() => ({ h: document.querySelector('#ovBody h2').textContent, card: !!document.querySelector('#ovBody .kcard table'), stars: !!document.querySelector('#ovBody .starrow'), ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), db: MURI.db() }));
      ok(s.ov === 'clear' && e.h === '따라 풀기 끝' && e.card && !e.stars, `${w} ${id}판 끝 창: ${e.h}`);
      ok(e.ks === (id < 5 ? 'go,nextst,home' : 'go,home'), `${w} ${id}판 끝 창 단추: ${e.ks}`);
      ok(e.db.learn[id] === 1 && e.db.cards['c' + id] === 1 && !e.db.clear[id], `${w} ${id}판: 따라 풂 · 카드는 남고 별은 없다`);
      ok(!(await t.p.evaluate(FIT)).length, `${w} ${id}판 끝 창이 넘치지 않는다`);
      if (id === 1) {      // 끝 창 → 2판의 판 앞 창 → 닫으면 첫 화면
        await t.tap('[data-k="nextst"]'); ok((await t.at()).ov === 'intro' && await t.p.evaluate(() => document.querySelector('#ovBody .over').textContent.startsWith('2판')), `${w} 끝 창의 다음 판 단추는 2판의 판 앞 창`);
        await t.tap('[data-k="close"]'); s = await t.at(); ok(s.ov === '' && s.mode === 'title', `${w} 그 창을 닫으면 첫 화면: ${s.mode}`);
      } else await t.tap('[data-k="home"]');
    }
    const tl = await t.p.evaluate(() => [...document.querySelectorAll('.stage .rec')].map(e => e.textContent).join('|'));
    ok(tl === '따라 풂|따라 풂|따라 풂|따라 풂|따라 풂', `${w} 첫 화면: 다섯 판 모두 「따라 풂」: ${tl}`);
    await t.tap('[data-act="book"]'); ok(await t.p.evaluate(() => document.querySelectorAll('#ovBody .kcard:not(.locked)').length) === 5, `${w} 도감에 카드 다섯`); await t.tap('[data-k="close"]');
    // 따라 푼 뒤의 혼자 풀기: 큰 단추 · 화살표 · 셈 · 줄 세우기 없이 예전 규칙으로 · 별이 남는다
    await t.tap('[data-k="st1"]'); ok(await t.p.evaluate(() => document.querySelector('#ovBody .big').dataset.k) === 'go', `${w} 따라 푼 판은 혼자 풀기가 큰 단추`);
    await t.tap('[data-k="go"]'); await t.idle(); let s = await t.at();
    ok(!s.learn && await t.p.evaluate(() => !document.querySelector('.work') && !document.querySelector('#isle .sql') && !document.querySelector('#chart svg.sq') && !document.querySelector('.ch.guide') && !document.querySelector('#clock').hidden), `${w} 혼자 풀기: 셈 · 네모 · 화살표 없음 · 시계 보임`);
    for (let g = 0; g < 8; g++) { s = await t.at(); if (s.ov) break; ok(await t.p.evaluate(() => !document.querySelector('.work') && !document.querySelector('#chart svg.sq')), `${w} 혼자 풀기 ${s.k}: 도움 없음`); await t.tap(`[data-k="ch${s.a}"]`); await t.idle(); }
    const e = await t.p.evaluate(() => ({ ov: MURI.G.ovId, stars: document.querySelectorAll('#ovBody .starrow .on').length, next: document.querySelector('[data-k="nextst"]').dataset.act, c: MURI.db().clear[1] }));
    ok(e.ov === 'clear' && e.stars === 3 && e.c && e.c.stars === 3 && e.next === 'stage', `${w} 혼자 풀기를 마치면 별 셋 · 다음 판 단추는 판 앞 창으로: ${JSON.stringify(e)}`);
    ok(!t.err.length, `${w} 오류 없음 ` + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 3) 컨트롤러 ----------
  {
    const t = await open(1280, 720, '', { pad: true }); await t.p.evaluate(() => { window.__t += 20; PD.step(window.__t); });
    const see = async (name, min) => { const r = await t.p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length && r.n >= min, `컨트롤러 ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); };
    const cur = () => t.p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : null; });
    await t.tap('[data-k="st1"]'); await see('판 앞 창', 3); ok(await cur() === 'learn', `판 앞 창의 첫 자리는 따라 풀기: ${await cur()}`);
    await t.tap('[data-k="learn"]'); await t.idle(); await see('따라 풀기 화면', 6);
    for (let g = 0; g < 8; g++) { const s = await t.at(); if (s.ov) break; await t.tap(`[data-k="ch${s.a}"]`); await t.idle(); }
    await see('끝 창', 3); ok(await cur() === 'go', `끝 창의 첫 자리는 혼자 풀기: ${await cur()}`);
    ok(!t.err.length, '오류 없음(컨트롤러) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 3-2) 새 판을 열면 앞 판의 시계 · 고른 보기 · 말 · 바쁨이 남지 않는다(따라 풀기도 혼자 풀기도) ----------
  {
    const t = await open(1280, 720, '&all');
    for (const learn of [false, true]) {
      await t.p.evaluate(() => { MURI.start(1); Object.assign(MURI.G, { ms: 90000, picked: 2, said: { t: 'x' }, busy: true }); });
      const v = await t.p.evaluate(learn => { MURI.start(2, learn); const G = MURI.G; return { ms: G.ms, picked: G.picked, said: G.said, busy: G.busy, learn: G.learn }; }, learn);
      ok(v.ms < 1000 && v.picked === -1 && v.said === null && v.busy === false && v.learn === learn, `새 판(${learn ? '따라 풀기' : '혼자 풀기'})은 처음 상태에서 시작: ${JSON.stringify(v)}`);
    }
    ok(!t.err.length, '오류 없음(새 판) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 4) 예전 흐름(?lv=2) ----------
  {
    const t = await open(1280, 720, '&lv=2'); await t.tap('[data-k="st1"]');
    const v = await t.p.evaluate(() => ({ ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), card: !!document.querySelector('#ovBody .kcard') }));
    ok(v.ks === 'go,close' && !v.card, `lv=2 의 판 앞 창은 예전 그대로(시작 · 닫기, 카드 없음): ${v.ks}`);
    await t.tap('[data-k="go"]'); await t.idle(); ok(await t.p.evaluate(() => !!document.querySelector('.ch.guide') && !MURI.G.learn), 'lv=2 의 1판은 연습판 화살표'); await t.p.close();
  }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
