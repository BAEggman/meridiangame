// 화면을 훑는다: 독음 없는 한자 · 넘침 · 겹침 · 오류. node test/check.cjs [a|b|c|home] [desktop|phone|small|big]
const { chromium, devices } = require('playwright'); const path = require('path'), fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '../../games') + '/kit/test/hanja.cjs', 'utf8').split('module.exports = ')[1].trim().replace(/;$/, '').replace("document.getElementById('app')", 'document.body').replace("closest('[hidden],svg')", "closest('[hidden],svg,.tt,.vt')");      // 패 머리와 세로 이름은 독음이 옆에 붙는다
const VIEW = { desktop: { viewport: { width: 1280, height: 800 } }, phone: { ...devices['iPhone 14'], deviceScaleFactor: 1 }, small: { viewport: { width: 1024, height: 640 } }, big: { viewport: { width: 1920, height: 1080 } } };
(async () => {
  const g = process.argv[2] || 'a', kind = process.argv[3] || 'desktop', b = await chromium.launch(), errs = [], bad = []; let n = 0, small = 99; process.on('unhandledRejection', e => { console.log(g, kind, '멈춤', String(e).slice(0, 400), errs); process.exit(1); });
  const open = async (seed, db) => { const ctx = await b.newContext(VIEW[kind]), p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400))); await p.addInitScript(([s, d]) => { window.__seed = s; if (d) localStorage.setItem('mss3.v1', d); }, [seed, db || '']); await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?fast=1'); await p.waitForTimeout(500); return p; };
  const scan = async (p, at) => {
    const r = await p.evaluate(`(${src})({ min: 6, dimOk: '.hintb, .fn, .btn, .pk, .mini, .gc' })`); n += r.n; small = Math.min(small, r.small); r.bad.forEach(x => bad.push(`${at}: ${x}`));
    const o = await p.evaluate(() => { const out = [], W = innerWidth, H = innerHeight; const ov = !document.querySelector('#ov').hidden, sel = ov ? '#ovBody button, #ovBody .sheet' : 'section:not([hidden]) button, section:not([hidden]) .sheet'; const scr = document.querySelector('#ov').hidden ? K.now === 'home' || (K.now === 'gB' && W < 900) : true;
      document.querySelectorAll(sel).forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; if (r.left < -1 || r.right > W + 1) out.push('옆으로 나감 ' + (e.dataset.k || e.className) + ' ' + Math.round(r.left) + '~' + Math.round(r.right)); if (!scr && (r.top < -14 || r.bottom > H + 1) && !e.closest('#bNote,#bText,#aLog,#aSheet,#cSheet')) out.push('위아래로 나감 ' + (e.dataset.k || e.className) + ' ' + Math.round(r.top) + '~' + Math.round(r.bottom)); }); if (document.documentElement.scrollWidth > W + 1) out.push('쪽이 옆으로 밀림 ' + document.documentElement.scrollWidth); return out; });
    o.forEach(x => bad.push(`${at}: ${x}`));
  };
  const shot = (p, k) => p.screenshot({ path: `/tmp/v/k_${g}_${kind}_${k}.png` });
  if (g === 'home') { const p = await open(3); await scan(p, '처음'); await p.click('[data-k="book"]'); await p.waitForTimeout(150); for (const t of ['sb', 'sc', 'mm']) { await p.click(`[data-k="bk-${t}"]`); await p.waitForTimeout(80); await scan(p, '학설첩 ' + t); } await shot(p, 'book'); }
  if (g === 'a') for (const t of [1, 2, 3, 4]) {
    const p = await open(11 + t); await p.click(`[data-act="play"][data-g="a"][data-tier="${t}"]`); await p.waitForTimeout(700); await scan(p, t + '단 시작'); await p.click('[data-k="rule"]'); await p.waitForTimeout(80); await scan(p, t + '단 규칙'); if (t === 1) await shot(p, 'rule'); await p.click('#ovBody [data-k="ok"]');
    // 일부러 다른 학설을 짚고, 짝이 있는데 내려놓는다
    const st = () => p.evaluate(() => { const G = K.A.G, S = G.S; return { over: S.over, busy: G.busy, turn: S.turn, phase: G.phase, ov: document.querySelector('#ov').hidden ? '' : K.ov.id }; });
    let did = {}, k = 0; for (let i = 0; i < 260; i++) {
      const s = await st(); if (s.ov === 'aend') break; if (s.ov === 'gostop') { await scan(p, t + '단 고스톱'); await p.click('[data-act="a:go"], [data-act="a:stop"]'.split(', ')[did.go ? 1 : 0]); did.go = 1; await p.waitForTimeout(100); continue; } if (s.busy || s.turn !== 0) { await p.waitForTimeout(40); continue; }
      const m = await p.evaluate(() => { const G = K.A.G, S = G.S, c0 = G.phase === 'flip' ? G.fl : null, pick = c => { const m = MG.mates(S, c), no = S.floor.filter(x => S.cards[x].id !== S.cards[c].id); return { c, m: m[0] || null, no: no[0] || null }; }; if (c0) return Object.assign(pick(c0), { fl: 1 }); const a = S.hands[0].map(pick); return a.find(x => x.m) || a[0]; });
      if (!m.fl) { await p.click(`#aHand [data-c="${m.c}"]`); await p.waitForTimeout(20); }
      const tap = async c => { await p.evaluate(c => document.querySelector(`#aFloor [data-c="${c}"]`).click(), c); await p.waitForTimeout(40); };
      if (k === 1 && m.no) { await tap(m.no); await scan(p, t + '단 틀림'); await shot(p, t + 'no'); did.no = 1; if (!(await st()).busy) { await tap(m.no); did.no2 = 1; } k++; continue; }
      if (k === 4 && m.m && !did.miss) { await p.evaluate(() => document.querySelector('#aPut').click()); await p.waitForTimeout(60); await scan(p, t + '단 놓침'); await shot(p, t + 'miss'); did.miss = 1; k++; continue; }
      if (m.m) await tap(m.m); else await p.evaluate(() => document.querySelector('#aPut').click()); await p.waitForTimeout(30); k++; if (k === 7) { await scan(p, t + '단 중간'); await shot(p, t + 'mid'); }
    }
    await p.waitForTimeout(200); await scan(p, t + '단 끝'); await shot(p, t + 'end'); console.log(g, kind, t, JSON.stringify(did), JSON.stringify(await p.evaluate(() => ({ ov: K.ov.id, st: K.A.G.S.stat, a: K.db.a, cards: MG && K.A.G.S.piles.flat().length + K.A.G.S.floor.length + K.A.G.S.hands.flat().length + K.A.G.S.stock.length }))));
    if (await p.evaluate(() => K.ov.id) === 'aend') { await p.click('#ovBody [data-k="again"]'); await p.waitForTimeout(400); await scan(p, t + '단 둘째 판'); } await p.context().close();
  }
  if (g === 'b') for (const t of [1, 2, 3, 4]) {
    const p = await open(21 + t); await p.click(`[data-act="play"][data-g="b"][data-tier="${t}"]`); await p.waitForTimeout(200); await scan(p, t + '단 이야기'); await p.click('[data-k="go"]'); await p.waitForTimeout(80); const cast = await p.evaluate(() => GB.TIER[K.B.G.tier].cast);
    for (const s of [1, 2, 3]) { await p.click(`[data-k="tab${s}"]`); await p.waitForTimeout(60); await scan(p, `${t}단 ${s}째`); for (const f of cast) { await p.click(`#bReg [data-f="${f}"]`); await p.waitForTimeout(15); await scan(p, `${t}단 ${s}째 ${f}`); } }
    await p.click('[data-k="pick"]'); await p.waitForTimeout(80); await scan(p, t + '단 이름'); await shot(p, t + 'pick'); await p.click('#ovBody [data-k="x"]'); await p.click('[data-k="hats"]'); await p.waitForTimeout(60); await scan(p, t + '단 차림'); await p.click('#ovBody [data-k="ok"]');
    // 틀린 이름을 적어 두고 나갔다가 돌아와도 이어지는가
    await p.click(`#bReg [data-f="${cast[0]}"]`); await p.click('[data-k="pick"]'); await p.click(`#ovBody [data-n="${cast[1]}"]`); await p.waitForTimeout(40); await p.click('[data-k="home"]'); await p.waitForTimeout(60); await p.click(`[data-act="play"][data-g="b"][data-tier="${t}"]`); await p.waitForTimeout(120); const kept = await p.evaluate(() => Object.keys(K.B.G.as).length); if (kept !== 1) bad.push(t + '단: 적던 이름이 안 이어짐');
    for (const f of cast) { await p.click(`#bReg [data-f="${f}"]`); await p.click('[data-k="pick"]'); await p.click(`#ovBody [data-n="${f}"]`); await p.waitForTimeout(40); if (await p.evaluate(() => !document.querySelector('#ov').hidden && K.ov.id === 'bok')) { await scan(p, t + '단 셋 맞음'); await p.click('#ovBody [data-k="ok"]'); await p.waitForTimeout(40); } }
    await scan(p, t + '단 범인'); await shot(p, t + 'who'); await p.evaluate(() => document.querySelector('#bScene [data-f="son"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(100); await scan(p, t + '단 끝'); await shot(p, t + 'end'); console.log(g, kind, t, JSON.stringify(await p.evaluate(() => ({ ov: K.ov.id, d: K.db.b.done })))); await p.context().close();
  }
  if (g === 'c') for (const t of [1, 2, 3, 4]) {
    const p = await open(31 + t); await p.click(`[data-act="play"][data-g="c"][data-tier="${t}"]`); await p.waitForTimeout(250); await scan(p, t + '단 하는 법'); await p.click('#ovBody [data-k="ok"]'); await p.waitForTimeout(80); await scan(p, t + '단 시작');
    const go = (n, know) => p.evaluate(([n, know]) => { const C = K.C, G = C.G; for (let i = 0; i < n && !G.S.over && !G.S.clear; i++) { const S = G.S, m = CP.mates(S, S.cur.id); G.x = m.length && Math.random() < know ? m.sort((a, b) => a.y - b.y)[0].x : 45 + Math.random() * (S.W - 90); G.cool = 0; C.drop(); for (let j = 0; j < 45; j++) C.tick(1 / 60); } return { done: G.S.done.length, over: G.S.over, clear: G.S.clear }; }, [n, know]);
    await go(12, .8); await p.waitForTimeout(60); await scan(p, t + '단 중간'); await p.keyboard.press('Escape'); await p.waitForTimeout(60); await scan(p, t + '단 멈춤'); await p.click('#ovBody [data-k="ok"]'); const r = await go(260, t % 2 ? .9 : .1); await p.waitForTimeout(150); await scan(p, t + '단 끝'); await shot(p, t + 'end'); console.log(g, kind, t, JSON.stringify(r), await p.evaluate(() => K.ov.id));
    if (r.clear) { await p.click('#ovBody [data-k="more"]'); await p.waitForTimeout(60); await go(3, 1); await scan(p, t + '단 이어서'); } await p.context().close();
  }
  const u = Array.from(new Set(bad)); console.log(g, kind, '한자', n, '가장 작은 독음', small, '· 어긋남', u.length, u.slice(0, 14), '오류', errs.slice(0, 4)); await b.close();
})();
