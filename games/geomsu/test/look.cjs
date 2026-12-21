// 돌려 보기: 화면 여러 장을 찍고 콘솔 오류를 모은다.  node test/look.cjs [desktop|phone|switch] [날 번호] [씨앗]      FAST=0 이면 연출을 켠 채로(진짜 시계로 간다)
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
(async () => {
  const kind = process.argv[2] || 'desktop', di = +process.argv[3] || 0, seed = +process.argv[4] || 4242, fast = process.env.FAST !== '0';
  const browser = await chromium.launch();
  const ctx = await browser.newContext(kind === 'phone' ? { ...devices['iPhone 14'] } : kind === 'switch' ? { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + (e.stack || e)));
  await page.goto('file://' + PAGE + `?seed=${seed}` + (fast ? '&fast=1' : ''));
  fs.mkdirSync(path.resolve(__dirname, '../shots'), { recursive: true });
  let k = 0; const shot = n => page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}${fast ? '' : '-live'}-${String(++k).padStart(2, '0')}-${n}.png`) });
  const wait = ms => page.waitForTimeout(fast ? 30 : ms);
  const st = () => page.evaluate(() => { const G = window.GEOMSU.G, S = G.S; return S ? { phase: S.phase, busy: G.busy, bad: S.desk && S.desk.bad, fix: S.desk && S.desk.fix, no: S.desk && S.desk.no, lines: S.desk ? S.desk.lines.map(l => l.vals.length) : [], wait: S.wait.length, coins: S.coins, strikes: S.strikes, streak: S.streak, served: S.served, lost: S.lost, ov: G.ovId } : null; });
  const tick = sec => fast ? page.evaluate(s => window.GEOMSU.step(s), sec) : page.waitForTimeout(sec * 1000);
  const idle = () => page.waitForFunction(() => !window.GEOMSU.G.busy, null, { timeout: 8000 });
  const desk = async () => { for (let i = 0; i < 200; i++) { const s = await st(); if (!s || s.phase !== 'idle') return s; await tick(.2); } return st(); };
  const other = s => { for (let i = 0; i < s.lines.length; i++) for (let j = 0; j < s.lines[i]; j++) if (!s.bad || s.bad.k !== i + '-' + j) return i + '-' + j; };
  const right = async s => { if (s.bad) { await page.click(`[data-tk="${s.bad.k}"]`); await page.click('#btnReject'); } else await page.click('#btnPass'); await idle(); };
  const wrong = async s => { if (s.bad) await page.click('#btnPass'); else { await page.click(`[data-tk="${other(s)}"]`); await page.click('#btnReject'); } await idle(); };
  await shot('title');
  await page.click('[data-act="how"]'); await wait(300); await shot('how'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-bookday="${Math.max(di, 3)}"]`); await wait(300); await shot('book-title'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-day="${di}"]`); await wait(400); await shot('intro');
  await page.click('[data-act="open"]'); await wait(300);
  let s = await desk(); await wait(500); await shot('slip');
  await page.click(`[data-tk="${other(s)}"]`); await wait(300); await shot('marked');
  await page.click(`[data-tk="${other(s)}"]`);
  // 일부러 한 번 틀린다
  await wrong(s); await wait(600); await shot('review'); await page.click('#btnAck'); await idle(); await wait(400);
  // 틀린 값이 있는 장이 올 때까지 바르게 본다 → 고쳐 적기
  for (let g = 0; g < 12; g++) {
    s = await desk(); if (!s || s.phase !== 'check') break;
    if (s.bad && s.fix) { await page.click(`[data-tk="${s.bad.k}"]`); await wait(200); if (!fast) { await page.click('#btnReject'); await page.waitForTimeout(260); await shot('stamp-hit'); await idle(); } else { await page.click('#btnReject'); await idle(); } await wait(500); await shot('fix'); const i = s.fix.indexOf(s.bad.was); await page.click(`[data-fix="${i}"]`); await wait(250); await shot('fixed'); await idle(); await wait(300); break; }
    await right(s); await wait(300);
  }
  // 손님이 밀린다: 아무것도 안 하고 기다린다
  s = await desk(); await tick(fast ? 40 : 28); await wait(200); await shot('queue-full');
  await page.click('#btnBook'); await wait(300); await shot('book-ingame'); await page.click('#ovBody [data-act="close"]'); await wait(200);
  for (let g = 0; g < 40; g++) {
    s = await desk(); if (!s || s.phase === 'end' || s.ov === 'end') break;
    if (s.phase === 'check') { await right(s); await wait(200); s = await st(); if (s.phase === 'fix') { await page.click(`[data-fix="${s.fix.indexOf(s.bad.was)}"]`); await idle(); await wait(200); } }
  }
  await idle(); await wait(2600); await shot('end');
  console.log(JSON.stringify(await page.evaluate(() => ({ ov: window.GEOMSU.G.ovId, res: GS.result(window.GEOMSU.G.S), db: JSON.parse(localStorage.getItem('geomsu.v1') || '{}').day }))));
  await page.click('[data-act="home"]'); await wait(200); await shot('title-after');
  console.log(errs.length ? '오류 ' + errs.length + '\n' + errs.join('\n') : `look ok · ${kind}${fast ? '' : ' · 연출 켬'} · ${k}장`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
