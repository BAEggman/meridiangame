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
  let k = 0; const shot = n => page.screenshot({ path: path.resolve(__dirname, `../shots/${kind}${fast ? '' : '-live'}-d${di}-${String(++k).padStart(2, '0')}-${n}.png`) });
  const wait = ms => page.waitForTimeout(fast ? 30 : ms);
  const st = () => page.evaluate(() => { const G = window.WONNIM.G, S = G.S, c = S && S.cur; return S ? { phase: S.phase, busy: G.busy, ov: G.ovId, x: c && c.x, rival: c && c.rival, flip: c && c.flip, own: c && c.duel[c.at] && c.duel[c.at].own, at: c && c.at, n: c && c.duel.length, shown: c && c.shown, clues: c && c.clues.length, coins: S.coins, anger: S.anger, streak: S.streak, pos: S.pos, yard: window.WONNIM.D.days[S.di].yard.length } : null; });
  const idle = () => page.waitForFunction(() => !window.WONNIM.G.busy, null, { timeout: 9000 });
  const dir = s => (s.own === 'x') !== s.flip ? '#btnL' : '#btnR', anti = s => (s.own === 'x') !== s.flip ? '#btnR' : '#btnL';
  // 사건 하나를 바르게 끝낸다
  const solve = async (more) => {
    let s = await st(); if (s.phase !== 'hear') return s;
    if (more && s.shown < s.clues) { await page.click('#btnMore'); await wait(500); }
    await page.click(`[data-s="${s.x}"]`); await idle();
    for (let g = 0; g < 5; g++) { s = await st(); if (s.phase !== 'duel') break; await wait(350); await page.click(dir(s)); await idle(); }
    await wait(300); return st();
  };
  await shot('title');
  await page.click('[data-act="how"]'); await wait(300); await shot('how'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-bookday="${di}"]`); await wait(300); await shot('book-title'); await page.click('#ovBody [data-act="close"]');
  await page.click(`[data-day="${di}"]`); await wait(400); await shot('intro');
  await page.click('[data-act="open"]'); await wait(1300); await shot('hear');
  let s = await st();
  if (s.shown < s.clues) { await page.click('#btnMore'); await wait(1200); await shot('more'); }
  // 첫 사건: 바르게 지목 → 대질
  if (!fast) { await page.click(`[data-s="${s.x}"]`); await page.waitForTimeout(330); await shot('accuse-hit'); await page.waitForTimeout(600); await shot('blame'); await idle(); }
  else { await page.click(`[data-s="${s.x}"]`); await idle(); }
  await wait(500); await shot('duel');
  s = await st(); await page.click(dir(s)); if (!fast) { await page.waitForTimeout(150); await shot('sort-hit'); } await idle(); await wait(500); await shot('duel-2');
  // 둘째 증언은 일부러 헛짚는다
  s = await st(); await page.click(anti(s)); await idle(); await wait(700); await shot('duel-miss');
  await page.click('#btnAck'); await idle(); await wait(1200);
  // 둘째 사건: 일부러 오판
  s = await st(); await page.click(`[data-s="${(s.x + 1) % s.yard}"]`); await idle(); await wait(700); await shot('wrong');
  await page.click('#btnAck'); await idle(); await wait(1200);
  // 셋째 사건: 족보를 편다
  await page.click('#btnBook'); await wait(300); await shot('book-ingame'); await page.click('#ovBody [data-act="close"]'); await wait(200);
  s = await solve(false); await wait(400);
  // 넷째 사건: 대질에서 북이 다 울리게 둔다
  s = await st();
  if (s.phase === 'hear') {
    await page.click(`[data-s="${s.x}"]`); await idle(); await wait(300);
    if (fast) { for (let i = 0; i < 3; i++) await page.evaluate(() => window.WONNIM.beat()); await shot('duel-count'); for (let i = 0; i < 9; i++) await page.evaluate(() => window.WONNIM.beat()); }
    else { await page.waitForTimeout(4300); await shot('duel-count'); await page.waitForFunction(() => window.WONNIM.G.S.phase === 'review', null, { timeout: 9000 }); }
    await wait(600); await shot('timeout'); await page.click('#btnAck'); await idle(); await wait(900);
  }
  // 남은 사건은 바르게
  for (let g = 0; g < 12; g++) { s = await st(); if (!s || s.ov === 'end' || s.phase === 'end') break; if (s.phase === 'hear') { s = await solve(g % 2 === 0); if (g === 0) await shot('win'); } await wait(fast ? 30 : 1100); }
  await idle(); await wait(2800); await shot('end');
  console.log(JSON.stringify(await page.evaluate(() => ({ ov: window.WONNIM.G.ovId, res: JP.result(window.WONNIM.G.S), db: JSON.parse(localStorage.getItem('jaepan.v1') || '{}').day }))));
  await page.click('[data-act="home"]'); await wait(200); await shot('title-after');
  console.log(errs.length ? '오류 ' + errs.length + '\n' + errs.join('\n') : `look ok · ${kind}${fast ? '' : ' · 연출 켬'} · ${k}장`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
