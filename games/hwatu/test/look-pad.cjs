// 컨트롤러를 쓸 때의 화면을 찍어 본다.  node test/look-pad.cjs [desktop|short|phone]
const { chromium, devices } = require('playwright');
const path = require('path');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => require('path').resolve(__dirname, p)).find(p => require('fs').existsSync(p));   // 미리 보기용(dist)이 있으면 그것, 없으면 사이트용
(async () => {
  const kind = process.argv[2] || 'desktop';
  const browser = await chromium.launch();
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : { viewport: kind === 'short' ? { width: 1200, height: 610 } : { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.addInitScript(() => {
    window.__seed = 12345; window.__six = 1;
    localStorage.setItem('yakhwatu.v1', JSON.stringify({ v: 1, money: 50, rounds: 0, wins: 0, loans: 0, taste: 0, sound: false, seen: true, seen2: true, seen3: true, seen4: true, it: {} }));
    window.__pads = [null, null, null, null];
    window.__mkpad = id => ({ id, index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, touched: false, value: 0 })) });
    navigator.getGamepads = () => window.__pads;
  });
  await page.goto('file://' + PAGE + '?fast=1');
  let T = 1000, k = 0;
  const shot = n => page.screenshot({ path: path.resolve(__dirname, `../shots/pad-${kind}-${String(++k).padStart(2, '0')}-${n}.png`) });
  const tap = i => page.evaluate(([i, t]) => { const b = window.__pads[0].buttons[i]; b.pressed = true; window.__yk.padStep(t); b.pressed = false; window.__yk.padStep(t + 20); }, [i, T += 600]);
  const idle = () => page.waitForFunction(() => { const { G } = window.__yk, S = G.S; return !S || !document.getElementById('ov').hidden || (S.turn === 0 && !G.busy && !S.over && S.phase !== 'go'); }, null, { timeout: 5000 });
  await page.evaluate(() => { window.__pads[0] = window.__mkpad('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'); });
  await page.evaluate(t => window.__yk.padStep(t), T += 20);
  await page.waitForTimeout(200); await shot('title');
  await tap(9); await tap(5); await page.waitForTimeout(100); await shot('book'); await tap(0);
  await tap(8); await page.waitForTimeout(100); await shot('how'); await tap(0);
  await tap(1); await idle(); await page.waitForTimeout(250); await shot('game-hand');
  await tap(15); await tap(15); await tap(1); await page.waitForTimeout(250); await shot('game-floor');
  await tap(9); await page.waitForTimeout(100); await shot('round-jokbo'); await tap(9);
  // 고 · 스톱 창과 끝 화면이 나올 때까지 다 아는 사람처럼 둔다(마우스로)
  const best = () => page.evaluate(() => { const { G, YK } = window.__yk, S = G.S, from = S.phase === 'flip' ? [S.flip] : S.hands[0]; let alt = null; for (const c of from) for (const t of S.floor) { const w = YK.link(S, c, t); if (w && w.g) return { c, t }; if (w && !alt) alt = { c, t }; } return alt || { c: from[0], t: null }; });
  const st = () => page.evaluate(() => { const { G } = window.__yk, S = G.S; return { phase: S.phase, over: S.over, ov: !document.getElementById('ov').hidden, id: G.ovId, sel: G.sel }; });
  let go = 0;
  for (let g = 0; g < 80; g++) {
    const s = await st();
    if (s.over && s.ov) break;
    if (s.ov) { if (!go++) { await tap(14); await page.waitForTimeout(100); await shot('go'); } await page.click('#ovBody [data-act="go"]'); await idle(); continue; }
    const m = await best();
    if (s.phase === 'play' && s.sel === null) await page.click(`#hand .card[data-c="${m.c}"]`);
    if (m.t !== null) await page.click(`#floor .card[data-c="${m.t}"]`); else await page.click('#btnPut');
    await idle();
    if (g === 5) { await page.waitForTimeout(250); await shot('mid'); }
  }
  await page.waitForTimeout(200); await shot('end');
  console.log(kind, 'shots', k, 'errors', JSON.stringify(errs));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
