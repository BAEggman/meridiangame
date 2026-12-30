// 실제 빠르기로 해 본다(빨리 감기 없이): node test/real.cjs [a|c] · 글도깨비는 node test/look_b.cjs desktop real
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const g = process.argv[2] || 'a', tier = +(process.argv[3] || 1), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errs = []; p.setDefaultTimeout(6000); process.on('unhandledRejection', e => { console.log(g, '멈춤', String(e).slice(0, 300), errs); process.exit(1); }); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400))); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { window.__seed = 12; }); await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(600); await p.click(`[data-act="play"][data-g="${g}"][data-tier="${tier}"]`); await p.waitForTimeout(700); const t0 = Date.now(), shot = n => p.screenshot({ path: `/tmp/v/r_${g}_${n}.png` });
  if (g === 'a') {
    let k = 0, longest = 0, since = Date.now(); while (Date.now() - t0 < 58000) {
      const s = await p.evaluate(() => { const G = K.A.G, S = G.S; return { busy: G.busy, turn: S.turn, over: S.over, ov: document.querySelector('#ov').hidden ? '' : K.ov.id }; }); if (s.ov === 'aend') break; if (s.ov === 'gostop') { await p.click('[data-act="a:stop"]'); await p.waitForTimeout(200); continue; } if (s.busy || s.turn) { await p.waitForTimeout(50); continue; } longest = Math.max(longest, Date.now() - since);
      const m = await p.evaluate(() => { const G = K.A.G, S = G.S, c0 = G.phase === 'flip' ? G.fl : null; if (c0) return { fl: 1, m: MG.mates(S, c0)[0] || null }; const a = S.hands[0].map(c => ({ c, m: MG.mates(S, c)[0] || null })); return a.find(x => x.m) || a[0]; });
      if (!m.fl) { await p.click(`#aHand [data-c="${m.c}"]`); await p.waitForTimeout(140); } if (m.m) await p.evaluate(c => document.querySelector(`#aFloor [data-c="${c}"]`).click(), m.m); else await p.click('#aPut'); since = Date.now(); k++; if (k === 3) { await p.waitForTimeout(180); await shot('move'); } await p.waitForTimeout(60);
    } await p.waitForTimeout(400); await shot('end'); console.log(g, '판 하나', ((Date.now() - t0) / 1000).toFixed(1) + '초', '손 수', k, '가장 오래 기다린 것', longest + 'ms', await p.evaluate(() => ({ ov: K.ov.id, win: K.A.G.S.win })));
  }
  if (g === 'c') {
    await p.click('#ovBody [data-k="ok"]'); await p.evaluate(() => { window.__fr = []; let l = performance.now(); const f = t => { window.__fr.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    let k = 0, sh = 0; while (Date.now() - t0 < 42000) { const s = await p.evaluate(() => { const G = K.C.G, S = G.S, m = CP.mates(S, S.cur.id), r = document.querySelector('#cCv').getBoundingClientRect(), k = r.width / (S.W + 40); return { over: S.over, clear: S.clear, cool: G.cool, x: r.left + ((m.length ? m[0].x : 60 + Math.random() * (S.W - 120)) + 20) * k, y: r.top + 60, ov: !document.querySelector('#ov').hidden, done: S.done.length, pop: S.balls.some(b => b.pop) }; }); if (s.ov) break; if (s.pop && sh < 3) { await p.waitForTimeout(430); await shot('pop' + sh++); } if (s.cool > 0) { await p.waitForTimeout(40); continue; } await p.mouse.move(s.x, s.y); await p.mouse.down(); await p.mouse.up(); k++; await p.waitForTimeout(420); }
    await shot('end'); console.log(g, '떨어뜨린 수', k, await p.evaluate(() => { const a = window.__fr.slice(5).sort((x, y) => x - y); return { frames: a.length, mid: a[a.length >> 1].toFixed(1), p95: a[Math.floor(a.length * .95)].toFixed(1), done: K.C.G.S.done.length, score: K.C.G.S.score, ov: K.ov.id, rec: Object.keys(K.db.k).length }; }));
  }
  console.log('오류', errs); await b.close();
})();
