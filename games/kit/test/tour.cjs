// 화면 크기 검사(fit.cjs)가 쓰는 길잡이: 게임마다 가장 꽉 차는 화면들을 같은 차례로 돈다.
//   const { TOURS, open, rects, over } = require('./tour.cjs');
//   for await (const name of TOURS.gogae(page)) { … }      화면 하나에 이를 때마다 이름을 준다(씨앗이 같으면 늘 같은 화면)
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const file = g => process.env.FIT_ROOT ? path.join(process.env.FIT_ROOT, g + '.html') : ['dist/index.html', 'index.html'].map(p => path.join(ROOT, g, p)).find(p => fs.existsSync(p));

async function open(browser, g, opt, at) {
  const ctx = await browser.newContext(opt), page = await ctx.newPage(); page.errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) page.errs.push(m.text()); });
  page.on('pageerror', e => page.errs.push('uncaught: ' + (e.stack || e)));
  await page.goto('file://' + (at || file(g)) + '?seed=4242&fast=1' + (g === 'hwalja' ? '&lv=1&press=0' : ''));
  return page;
}

// 「힌트」를 열어 몇째 말에서 세운 화면(…-show)과 그만 본 뒤의 화면
async function* peek(page, name, at = 3) {
  await page.evaluate(() => { document.querySelector('#hud [data-act="hint"]').click(); SH.held = true; }); await page.waitForFunction(() => SH.waiting() === 'say');
  for (let k = 0; k < at; k++) { const n = await page.evaluate(() => { const n = SH.log.length; document.querySelector('#showBar [data-show="next"]').click(); return n; }); await page.waitForFunction(n => SH.log.length > n && SH.waiting() === 'say', n); }
  yield name + '-show'; await page.evaluate(() => SH.stop()); await page.waitForFunction(() => !SH.on); yield name;
}

const TOURS = {
  async *gogae(page) {
    yield 'title';
    await page.click('#lvRow [data-lv="5"]');      // 서랍이 다 나오는 맨 윗단에서 잰다(맞춤은 1단에서 시작해 서랍이 셋뿐이다)
    await page.click('[data-bookch="8"]'); yield 'book'; await page.click('#ovBody [data-act="close"]');
    for (const ci of [0, 8]) {
      await page.click(`[data-ch="${ci}"]`); await page.waitForFunction(() => window.GOGAE.G.S && !window.GOGAE.G.busy);
      for (const b of ['han', 'maek', 'dusin', 'hyung']) await page.click(`[data-b="${b}"]`);
      await page.click('#btnWhy'); yield `c${ci}-asked`;
      const s = await page.evaluate(() => { const S = window.GOGAE.G.S; return { c: S.cur.c, n: GG.chapter(S).cases.length }; });
      await page.click(`[data-d="${(s.c + 1) % s.n}"]`); await page.waitForFunction(() => !window.GOGAE.G.busy); yield `c${ci}-wrong`;
      await page.click('#btnNext'); await page.click('#btnQuit'); if (await page.$('#ovBody [data-act="home"]')) await page.click('#ovBody [data-act="home"]');
      await page.waitForSelector('#scrTitle:not([hidden])');
    }
  },
  async *geomsu(page) {
    const st = () => page.evaluate(() => { const G = window.GEOMSU.G, S = G.S; return S ? { phase: S.phase, bad: S.desk && S.desk.bad, fix: S.desk && S.desk.fix, lines: S.desk ? S.desk.lines.map(l => l.vals.length) : [] } : null; });
    const idle = () => page.waitForFunction(() => !window.GEOMSU.G.busy, null, { timeout: 8000 });
    const desk = async () => { for (let i = 0; i < 300; i++) { const s = await st(); if (!s || s.phase !== 'idle') return s; await page.evaluate(() => window.GEOMSU.step(.2)); } return st(); };
    const other = s => { for (let i = 0; i < s.lines.length; i++) for (let j = 0; j < s.lines[i]; j++) if (!s.bad || s.bad.k !== i + '-' + j) return i + '-' + j; };
    yield 'title';
    await page.click('#lvRow [data-lv="5"]');      // 줄이 다 나오는 맨 윗단에서 잰다
    await page.click('[data-bookday="5"]'); yield 'book'; await page.click('#ovBody [data-act="close"]');
    for (const di of [0, 5]) {
      await page.click(`[data-day="${di}"]`); yield `d${di}-intro`; await page.click('[data-act="open"]');
      let s = await desk(); yield `d${di}-slip`;
      if (s.bad) await page.click('#btnPass'); else { await page.click(`[data-tk="${other(s)}"]`); await page.click('#btnReject'); } await idle(); yield `d${di}-review`;
      await page.click('#btnAck'); await idle();
      for (let g = 0; g < 12; g++) {
        s = await desk(); if (!s || s.phase !== 'check') break;
        if (s.bad) { await page.click(`[data-tk="${s.bad.k}"]`); await page.click('#btnReject'); } else await page.click('#btnPass'); await idle();
        if (s.bad && s.fix) { yield `d${di}-fix`; break; }
      }
      await page.evaluate(() => window.GEOMSU.step(40)); yield `d${di}-queue`;
      await page.click('#btnQuit'); if (await page.$('#ovBody [data-act="home"]')) await page.click('#ovBody [data-act="home"]');
      await page.waitForSelector('#scrTitle:not([hidden])');
    }
  },
  async *simsa(page) {
    const st = () => page.evaluate(() => { const G = window.SIMSA.G, S = G.S; return S ? { phase: S.phase, bad: S.desk && S.desk.bad, fix: S.desk && S.desk.fix, lines: S.desk ? S.desk.lines.map(l => l.vals.length) : [] } : null; });
    const idle = () => page.waitForFunction(() => !window.SIMSA.G.busy, null, { timeout: 8000 });
    const desk = async () => { for (let i = 0; i < 300; i++) { const s = await st(); if (!s || s.phase !== 'idle') return s; await page.evaluate(() => window.SIMSA.step(.2)); } return st(); };
    const other = s => { for (let i = 0; i < s.lines.length; i++) for (let j = 0; j < s.lines[i]; j++) if (!s.bad || s.bad.k !== i + '-' + j) return i + '-' + j; };
    yield 'title';
    await page.click('#lvRow [data-lv="5"]');      // 줄이 다 나오는 맨 윗단에서 잰다
    await page.click('[data-bookday="5"]'); yield 'book'; await page.click('#ovBody [data-act="close"]');
    for (const di of [0, 5]) {
      await page.click(`[data-day="${di}"]`); yield `d${di}-intro`; await page.click('[data-act="open"]');
      let s = await desk(); yield `d${di}-slip`;
      if (s.bad) await page.click('#btnPass'); else { await page.click(`[data-tk="${other(s)}"]`); await page.click('#btnReject'); } await idle(); yield `d${di}-review`;
      await page.click('#btnAck'); await idle();
      for (let g = 0; g < 12; g++) {
        s = await desk(); if (!s || s.phase !== 'check') break;
        if (s.bad) { await page.click(`[data-tk="${s.bad.k}"]`); await page.click('#btnReject'); } else await page.click('#btnPass'); await idle();
        if (s.bad && s.fix) { yield `d${di}-fix`; break; }
      }
      await page.evaluate(() => window.SIMSA.step(40)); yield `d${di}-queue`;
      await page.click('#btnQuit'); if (await page.$('#ovBody [data-act="home"]')) await page.click('#ovBody [data-act="home"]');
      await page.waitForSelector('#scrTitle:not([hidden])');
    }
  },
  async *jaepan(page) {
    const st = () => page.evaluate(() => { const G = window.WONNIM.G, S = G.S, c = S && S.cur; return S ? { phase: S.phase, x: c && c.x, flip: c && c.flip, own: c && c.duel[c.at] && c.duel[c.at].own, shown: c && c.shown, clues: c && c.clues.length } : null; });
    const idle = () => page.waitForFunction(() => !window.WONNIM.G.busy, null, { timeout: 9000 });
    const side = (s, right) => ((s.own === 'x') !== s.flip) === right ? '#btnL' : '#btnR';
    yield 'title';
    await page.click('[data-bookday="7"]'); yield 'book'; await page.click('#ovBody [data-act="close"]');
    for (const di of [0, 4, 7]) {
      await page.click(`[data-day="${di}"]`); yield `d${di}-intro`; await page.click('[data-act="open"]'); await idle();
      let s = await st(); if (s.shown < s.clues) await page.click('#btnMore'); yield `d${di}-hear`;
      await page.click(`[data-s="${s.x}"]`); await idle(); yield `d${di}-duel`;
      s = await st(); if (s.phase === 'duel') { await page.click(side(s, true)); await idle(); }      // 한 장은 바르게 보내 호패가 붙은 채로
      s = await st(); if (s.phase === 'duel') { await page.click(side(s, false)); await idle(); yield `d${di}-miss`; }      // 다음 장은 헛짚어 되짚기 창을 띄운다
      await page.click('#btnQuit'); if (await page.$('#ovBody [data-act="home"]')) await page.click('#ovBody [data-act="home"]');
      await page.waitForSelector('#scrTitle:not([hidden])');
    }
  },
  async *munjigi(page) {
    const st = () => page.evaluate(() => { const S = window.MUNJIGI.G.S, c = S && S.cur, q = c && c.slots[c.at]; return S ? { phase: S.phase, side: c && c.side, name: c && window.MUNJIGI.seats(c.names.length)[c.names.indexOf(c.z.w)], key: q ? q.picks.indexOf(q.right) : -1 } : null; });
    const idle = () => page.waitForFunction(() => !window.MUNJIGI.G.busy, null, { timeout: 9000 }), SHOW = [1, 4, 7];
    yield 'title';
    await page.click('[data-act="how"]'); yield 'how'; await page.click('#ovBody [data-act="close"]');
    await page.click('[data-bookof="sc"]'); yield 'book'; await page.click('#ovBody [data-act="close"]');
    // 2단으로 두 궁을 일곱 문씩, 글이 가장 많은 1단과 가장 적은 3단은 첫 문만
    for (const [lv, id, gates] of [[2, 'mm', 7], [2, 'sc', 7], [1, 'sc', 1], [3, 'sc', 1]]) {
      const at = (lv === 2 ? '' : lv + '단-') + id;
      await page.click(`#lvRow [data-lv="${lv}"]`); if (gates === 1) yield at + '-title';
      await page.click(`[data-pal="${id}"]`); yield at + '-intro'; await page.click('[data-act="enter"]');
      for (let g = 1; g <= gates; g++) {
        let s = await st(); if (SHOW.includes(g)) yield `${at}-g${g}-face`;
        if (g === 4) { await page.click('[data-act="pulse"]'); await idle(); await page.click('#desk [data-act="mean"]'); yield at + '-help'; }      // 맥과 뜻을 다 편 문
        await page.click(s.side === 'l' ? '#gL' : '#gR'); await idle(); if (SHOW.includes(g)) yield `${at}-g${g}-mask`;
        await page.click(`[data-tile="${s.name}"]`); await idle(); if (SHOW.includes(g)) yield `${at}-g${g}-lock`;
        for (let i = 0; i < 6; i++) { s = await st(); if (s.phase !== 'lock') break; await page.click(`[data-tile="${s.key}"]`); await idle(); }
        if (SHOW.includes(g)) yield `${at}-g${g}-open`; await page.click('#btnGo'); await idle();
      }
      await page.click('#btnQuit'); await page.click('#ovBody [data-act="home"]'); await page.waitForSelector('#scrTitle:not([hidden])');
    }
  },

  async *jinbeop(page) {
    const idle = () => page.waitForFunction(() => !window.JINBEOP.G.busy, null, { timeout: 9000 }), stab = k => page.evaluate(k => { const { G, stab } = window.JINBEOP; stab(k < 0 ? G.aim.tray.find(i => !G.aim.cs.some(c => c.pt === i)) : G.aim.cs[k].pt); }, k);
    const fire = async () => { await page.click('#btnFire'); await idle(); };
    // 처음 들어오면 첫 연습 판이 바로 열린다: 대어 보기 · 침 넷 · 진 확정 · 끝낸 뒤의 물음 · 둘째 연습
    await page.waitForSelector('#scrGame:not([hidden])'); await idle(); yield 'prac-turn';
    const rx = await page.evaluate(() => window.JINBEOP.G.prac.rx.map(x => x.join()));
    await page.hover(`[data-rx="${rx[0]}"]`); yield 'prac-peek';
    await page.click(`[data-rx="${rx[0]}"]`); yield 'prac-aim'; for (const k of [0, 1, 2, 3]) await stab(k); yield 'prac-four'; await fire(); yield 'prac-done';
    await page.click('#btnEnd'); await page.waitForFunction(() => window.JINBEOP.G.ovId === 'prac' && !window.JINBEOP.G.busy, null, { timeout: 9000 }); yield 'prac-ask';
    await page.click('#ovBody [data-act="pq"][data-v="2"]'); yield 'prac-answer';
    await page.click('#ovBody [data-act="pnext"]'); await idle(); yield 'prac2-turn';
    await page.click('[data-act="pskip"]'); await page.waitForSelector('#scrTitle:not([hidden])');
    yield 'title';
    await page.click('#scrTitle [data-act="how"]'); yield 'how'; await page.click('#ovBody [data-act="close"]');
    await page.click('#scrTitle [data-act="table"]'); yield 'table'; await page.click('#ovBody [data-act="close"]');
    for (const [night, dan] of [['yin', 1], ['te', 2]]) {
      await page.click(`[data-night="${night}"][data-dan="${dan}"]`); yield night + '-intro'; await page.click('[data-act="enter"]'); await idle(); yield night + '-turn'; yield* peek(page, night + '-hint', 5);
      await page.click('[data-rx="2,1"]'); yield night + '-aim'; for (const k of [0, 1, 2, 3]) { await stab(k); if (k === 1) yield night + '-two'; } yield night + '-four'; await fire(); yield night + '-done';
      await page.click('[data-rx="3,-1"]'); for (const k of night === 'te' ? [0, 1, -1, 3] : [0, 1, 2, 3]) await stab(k); if (night === 'te') yield night + '-miss-four'; await fire(); yield night + '-two-done';
      if (night === 'yin') { await page.click('#hud [data-act="quit"]'); yield 'quit'; await page.click('#ovBody [data-act="home"]'); }
      else { for (let i = 0; i < 6; i++) { await idle(); if (await page.evaluate(() => window.JINBEOP.G.ended)) break; await page.click('#btnEnd'); await page.waitForTimeout(30); } await page.waitForFunction(() => window.JINBEOP.G.ovId === 'end' && !window.JINBEOP.G.busy); yield 'end'; await page.click('#ovBody [data-act="home"]'); }
      await page.waitForSelector('#scrTitle:not([hidden])');
    }
  },
  async *guri(page) {
    const idle = () => page.waitForFunction(() => !GURI.G.busy, null, { timeout: 9000 }), tube = async k => { await page.evaluate(k => GURI.openTube(k), k); await idle(); }, live = () => page.evaluate(() => { const e = document.querySelector('.tube.can'); return e ? +e.dataset.tube : -1; });
    // 답안의 네 혈(wrong 째는 일부러 다른 혈) · 자침 수련에서는 고른 처방의 네 혈
    const put = wrong => page.evaluate(wrong => { const { G, D, stab, aimOf } = GURI, c = aimOf(), p = D.F[c.f].p, off = c.tray.find(q => !p.includes(q)); for (let k = 0; k < 4; k++) if (!c.put[k]) stab(k === wrong ? off : p[k]); }, wrong);
    // 처음 들어오면 연습 문제(초시 음경 68번)가 바로 열린다: 견주기 · 대롱 셋 · 물음 · 답안
    await page.waitForSelector('#scrGame:not([hidden])'); await idle(); yield 'prac-turn';
    const [LR, LU, PC] = await page.evaluate(() => [['LR', 1], ['LU', 1], ['PC', 1]].map(([m, g]) => GURI.D.F.findIndex(f => f.m === m && f.g === g)));
    await page.click(`[data-f="${LR}"]`); yield 'prac-compare'; await page.click('[data-tube="1"]'); yield 'prac-refuse';
    await tube(0); yield 'prac-a'; await tube(1); yield 'prac-b';
    await page.evaluate(() => { GURI.next(); }); await page.waitForFunction(() => GURI.G.ovId === 'pq' && !GURI.G.busy, null, { timeout: 9000 }); yield 'prac-ask';
    await page.click('#ovBody [data-act="pqa"][data-v="1"]'); yield 'prac-answer'; await page.click('#ovBody [data-act="pqok"]'); yield 'prac2-turn';
    await page.click(`[data-f="${LU}"]`); yield 'prac-gone'; await tube(2); yield 'prac-c';
    await page.click('[data-act="answer"]'); yield 'prac-pick'; await page.click(`[data-f="${PC}"]`); yield 'prac-aim'; await put(-1);
    await page.waitForFunction(() => GURI.G.ovId === 'end' && !GURI.G.busy, null, { timeout: 9000 }); yield 'prac-end'; await page.click('#ovBody [data-act="home"]'); await page.waitForSelector('#scrTitle:not([hidden])');
    yield 'title';
    await page.click('#scrTitle [data-act="how"]'); yield 'how'; await page.click('#ovBody [data-act="close"]');
    await page.click('#scrTitle [data-act="table"]'); yield 'table'; await page.click('#ovBody [data-act="close"]');
    // 추리: 처방을 올리고 대롱을 연다 · 답안은 따로
    for (const exam of ['yang', 'chwi']) {
      await page.click(`[data-exam="${exam}"]`); yield exam + '-intro'; await page.click('[data-act="enter"]'); await idle(); yield exam + '-turn';
      const [pool, secret] = await page.evaluate(() => [GURI.G.P.pool.filter(i => i !== GURI.G.P.secret), GURI.G.P.secret]);
      for (let t = 0; t < (exam === 'chwi' ? 6 : 2); t++) {
        await page.click(`[data-f="${pool[t * 2 + 1]}"]`); if (t < 2) yield `${exam}-test${t}`;
        for (let q = 0; q < 2; q++) { const k = await live(); if (k < 0) break; await tube(k); if (t < 2) yield `${exam}-tube${t}${q}`; }
        await page.evaluate(() => { GURI.next(); }); await idle(); if (t < 2) yield `${exam}-next${t}`;
      }
      yield* peek(page, exam + '-late');
      if (exam === 'yang') {
        // 틀린 답안을 한 번 낸다
        await page.click('[data-act="answer"]'); yield 'pick'; await page.click(`[data-f="${pool[0]}"]`); yield 'answer-aim'; await put(-1); await page.waitForFunction(() => !GURI.G.busy && GURI.G.phase === 'idle', null, { timeout: 9000 }); yield 'answer-wrong';
        await page.click('#hud [data-act="quit"]'); yield 'quit'; await page.click('#ovBody [data-act="home"]');
      } else {
        // 처방은 맞고 혈 하나가 틀린다: 그 혈만 다시
        await page.click('[data-act="answer"]'); await page.click(`[data-f="${secret}"]`); await put(2); await page.waitForFunction(() => !GURI.G.busy && GURI.G.phase === 'fix', null, { timeout: 9000 }); yield 'fix';
        await put(-1); await page.waitForFunction(() => GURI.G.ovId === 'end' && !GURI.G.busy, null, { timeout: 9000 }); yield 'end'; await page.click('#ovBody [data-act="home"]');
      }
      await page.waitForSelector('#scrTitle:not([hidden])');
    }
    // 자침 수련: 물을 때마다 네 혈을 짚는다
    await page.click('#btnWay'); yield 'title-drill';
    await page.click('[data-exam="eum"]'); yield 'drill-intro'; await page.click('[data-act="enter"]'); await idle(); yield 'drill-turn';
    { const pool = await page.evaluate(() => GURI.G.P.pool.filter(i => i !== GURI.G.P.secret));
      for (let t = 0; t < 2; t++) { await page.click(`[data-f="${pool[t * 2 + 1]}"]`); if (!t) yield 'drill-aim'; await put(t ? 2 : -1); await idle(); yield `drill-open${t}`; for (let q = 0; q < 2; q++) { const k = await live(); if (k < 0) break; await tube(k); yield `drill-tube${t}${q}`; } await page.evaluate(() => { GURI.next(); }); await idle(); } }
    await page.click('#hud [data-act="quit"]'); await page.click('#ovBody [data-act="home"]'); await page.waitForSelector('#scrTitle:not([hidden])'); await page.click('#btnWay');
  },
  async *mulgil(page) {
    const idle = () => page.waitForFunction(() => { const G = MULGIL.G; return !G.busy && (G.turn === 'A' || G.ended || !G.run); }, null, { timeout: 9000 }), by = h => page.evaluate(h => MULGIL.T.find(t => t.han === h).i, h), end = () => page.waitForFunction(() => MULGIL.G.ovId === 'end' && !MULGIL.G.busy);
    // 가장 많이 내는 수를 둔다(바닥의 패를 옮겨 다시 짜는 것까지). 낼 것이 없으면 패를 뜬다
    const lay = () => page.evaluate(() => { const { G, T, MG, join, drawOne, kindOf, meldOf } = MULGIL, b = MG.best(G.S.loc, 'A', G.map, false); if (!b) { drawOne(); return false; }
      b.moves.forEach((m, k) => { const i = m.i, own = meldOf(i); if (own && kindOf(own.t) === m.to) return; const rest = b.moves.slice(k + 1).map(q => q.i), fit = x => x.t.indexOf(i) < 0 && x.t.every(j => m.to === 'R' ? T[j].r === T[i].r : T[j].e === T[i].e), x = G.melds.find(x => fit(x) && kindOf(x.t) === m.to) || G.melds.find(x => fit(x) && x.t.length === 1 && rest.indexOf(x.t[0]) < 0); if (!x && own && own.t.length === 1) return; join(i, x ? x.id : -1); }); return true; });
    // 처음 들어오면 첫 연습(열두 강 1127109번)이 바로 열린다: 도움 두 번 · 한 장 빌리기 · 안 붙는 묶음 · 다 됨
    await page.waitForSelector('#scrGame:not([hidden])'); await idle(); yield 'prac-turn';
    const kg = await by('經渠'); yield* peek(page, 'prac-help');
    await page.click(`#table .tile[data-i="${kg}"]`); yield 'prac-pick'; await page.click('#table .newm'); yield 'prac-lend';
    await page.click(`#tray [data-i="${await by('曲泉')}"]`); await page.click(`#table .tile[data-i="${kg}"]`); yield 'prac-refuse'; await page.keyboard.press('Escape');
    for (const h of ['商丘', '關衝', '商陽']) { await page.click(`#tray [data-i="${await by(h)}"]`); await page.click(`#table .tile[data-i="${kg}"]`); if (h === '關衝') yield 'prac-short'; } yield 'prac-done';
    await page.click('#bar [data-act="end"]'); await end(); yield 'prac-end'; await page.click('#ovBody [data-act="prac2"]'); await idle(); yield 'prac2-turn';
    await page.click(`#tray [data-i="${await by('太淵')}"]`); await page.click('#table .newm'); await page.click(`#tray [data-i="${await by('尺澤')}"]`); await page.click(`#table .tile[data-i="${await by('太淵')}"]`); yield 'prac2-gap';
    await page.click(`#table .tile[data-i="${kg}"]`); await page.click(`#table .tile[data-i="${await by('太淵')}"]`); yield 'prac2-done'; await page.click('#bar [data-act="end"]'); await end(); yield 'prac2-end';
    await page.click('#ovBody [data-act="home"]'); await page.waitForSelector('#scrTitle:not([hidden])'); yield 'title';
    await page.click('#scrTitle [data-act="how"]'); yield 'how'; await page.click('#ovBody [data-act="close"]');
    await page.click('#scrTitle [data-act="table"]'); yield 'table'; await page.click('[data-tab="rx"]'); yield 'table-rx'; await page.click('#ovBody [data-act="close"]');
    // 도전: 다시 짜야 풀리는 한 차례
    await page.click('#pracRow [data-act="cha"]'); await idle(); yield 'cha-turn'; yield* peek(page, 'cha-tip', 4); await lay(); yield 'cha-laid'; await page.evaluate(() => MULGIL.endTurn()); await end(); yield 'cha-end'; await page.click('#ovBody [data-act="home"]'); await page.waitForSelector('#scrTitle:not([hidden])');
    for (const map of ['yang', 'mun']) {
      await page.click(`[data-map="${map}"]`); yield map + '-intro'; await page.click('[data-act="enter"]'); await idle(); yield map + '-turn';
      await page.evaluate(() => MULGIL.pick(MULGIL.G.order[0])); yield map + '-aim'; await page.click('#table .newm'); yield map + '-single'; await page.evaluate(() => MULGIL.resetTurn());
      for (let t = 0; t < 5; t++) { const own = await lay(); if (own) { if (t < 3) yield `${map}-laid${t}`; await page.evaluate(() => MULGIL.endTurn()); } await idle(); if (t < 3) yield `${map}-foe${t}`; }
      yield* peek(page, map + '-late');
      if (map === 'yang') { await page.click('#hud [data-act="quit"]'); yield 'quit'; await page.click('#ovBody [data-act="home"]'); }
      else { for (let t = 0; t < 60 && !(await page.evaluate(() => MULGIL.G.ended)); t++) { if (await lay()) await page.evaluate(() => MULGIL.endTurn()); await idle(); } await end(); yield 'end'; await page.click('#ovBody [data-act="home"]'); }
      await page.waitForSelector('#scrTitle:not([hidden])');
    }
  },
  async *hwalja(page) {
    const card = () => page.waitForFunction(() => HWALJA.G.ovId === 'win' && !document.getElementById('ov').hidden && !document.querySelector('.dp.in,.dp.out')), walk = (id, a, b) => page.evaluate(([id, a, b]) => { const w = HWALJA.LV.find(L => L.id === id).sol; for (const d of w.slice(Math.floor(w.length * a), Math.floor(w.length * b))) HWALJA.act(d); }, [id, a, b]);
    yield 'title';
    await page.click('#scrTitle [data-act="how"]'); yield 'how'; await page.click('#ovBody [data-act="close"]');
    await page.click('#scrTitle [data-act="book"]'); yield 'book'; await page.click('#ovBody [data-act="close"]');
    const has = await page.evaluate(() => HWALJA.LV.map(L => L.id));
    for (const id of ['a2', 'a5', 'a8', 'b2', 'b4', 'b7', 'c2', 'c5', 'c7', 'c8', 'd2', 'd4', 'd6', 'd8', 'e1', 'e3', 'e6', 'e8', 'f2', 'f3', 'f6', 'f8', 'g3', 'g4', 'g5', 'g8', 'h2', 'h4', 'h7', 'h8'].filter(id => has.includes(id))) {      // 솥 · 가장 긴 줄 · 두 문장 · 가장 넓은 판 · 이음새 · 굽은 맥 · (넓힌 책장) 빗장 둘 · 가장 높은 판 · 문 셋 · 관 둘 · 한 장부에 두 관 · 문장 넷 · 빗장 넷 · 고리 · 내가 곧 글자 · 열 칸 판 · 잠든 나 · 세로 문장 · 한 솥에 두 관 · 흘러가는 활자 · 네 갈래 · 고인 물
      await page.evaluate(id => HWALJA.open(HWALJA.LV.findIndex(L => L.id === id)), id); yield id; await walk(id, 0, .7); yield id + '-mid';
      if (id === 'a8') { await page.click('#btns [data-act="hint"]'); await page.click('#btns [data-act="hint"]'); yield 'hint'; await page.click('#btns [data-act="hint"]'); yield 'show'; await page.click('#ovBody [data-act="close"]'); await page.click('#btns [data-act="quit"]'); yield 'quit'; await page.click('#ovBody [data-act="close"]'); }
      await walk(id, .7, 1); await card(); yield id + '-win'; const q = await page.evaluate(() => HWALJA.G.quiz && HWALJA.G.quiz.opts[0]); if (q) { await page.click(`[data-q="${q}"]`); yield id + '-quiz'; }
    }
    await page.evaluate(() => { const db = HWALJA.db(); HWALJA.LV.forEach((L, k) => { db.done[L.id] = { n: 9, pale: k % 5 === 0, runs: 1 }; }); }); await page.click('[data-act="home"]'); await page.waitForSelector('#scrTitle:not([hidden])'); await page.evaluate(() => { if (HWALJA.turn) HWALJA.turn(0); }); yield 'title-full';
    for (let i = 1, n = await page.evaluate(() => (HWALJA.SP || []).length); i < n; i++) { await page.evaluate(i => HWALJA.turn(i), i); yield 'title-full-' + (i + 1); }      // 넓힌 책장들
  },
};

// 지금 화면에 보이는 칸들의 자리와 크기(글줄 안의 낱말은 뺀다: 글자 폭은 크기에 딱 비례하지 않는다).
// 자리는 offset 값으로 읽는다: 도장 · 처방전은 판마다 다른 각도로 살짝 돌아가 있어, 돌린 뒤의 네모(getBoundingClientRect)는 견줄 수 없다.
const rects = page => page.evaluate(async () => {
  await document.fonts.ready;                              // 웹 글꼴이 오는 동안에는 글자 폭이 달라 견줄 수 없다
  const out = [], skip = new Set(['B', 'I', 'SPAN', 'KBD', 'SMALL', 'EM', 'STRONG', 'U', 'BR', 'SCRIPT', 'STYLE', 'CLAUDE-SHARE', 'CLAUDE-COMMENT', 'A']);
  const walk = (el, at) => {
    if (el.hidden || skip.has(el.tagName)) return;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight }, id = at + '>' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '');
    if (r.width > 0 && r.height > 0) out.push([id, r.left, r.top, r.width, r.height]);
    let n = 0; for (const c of el.children) walk(c, id + ':' + n++);
  };
  walk(document.getElementById('app'), '');
  return out;
});

// 넘친 곳: 문서가 창보다 넓거나, 굴리지 않아야 할 칸이 넘쳤다(책 · 처음 화면은 길면 굴리는 곳이라 뺀다)
const over = page => page.evaluate(async () => {
  await document.fonts.ready;
  const o = {}, dw = document.documentElement.scrollWidth - innerWidth, dh = document.documentElement.scrollHeight - innerHeight;
  if (dw > 0) o.doc = dw; if (dh > 0) o.docH = dh;
  for (const s of ['#sheet', '#drawers', '#slipBody', '#court', '#bench', '#regs', '#queue', '#hud', '#pads', '#gate', '#board', '#rack', '#log', '#notes', '#niche', '#plate', '#gL .scroll', '#gR .scroll', '#leaf', '#side', '#lines', '#map', '#low', '#bar', '#tray', '#desk.face', '#desk.mask', '#desk.lock', '#desk.open']) {
    const e = document.querySelector(s); if (!e || e.offsetParent === null) continue;
    if (e.scrollHeight - e.clientHeight > 4 || e.scrollWidth - e.clientWidth > 4) o[s] = [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth];
  }
  for (const s of ['#ovBox', '#slip', '#stamp', '#ink']) {      // 창 밖으로 나간 것
    const e = document.querySelector(s); if (!e || e.offsetParent === null) continue; const r = e.getBoundingClientRect();
    if (r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) o[s + ' 밖'] = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
  }
  return o;
});

module.exports = { TOURS, open, rects, over, file, ROOT };
