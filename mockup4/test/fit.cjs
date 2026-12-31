// 창 크기 검사(40초쯤 · 나눠서 돌릴 것): node test/fit.cjs [큰 작은 세로 가로]
//   넘치는 것 · 겹치는 것 · 잘린 글 · 너무 작은 칸을 찾는다. 놀이 화면은 굴리지 않고 다 보여야 한다
const assert = require('assert'), { open, run } = require('./page.cjs');
const look = opt => {
  const bad = [], W = innerWidth, H = innerHeight, $ = s => document.querySelector(s), box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, vis = e => e && e.offsetParent !== null && box(e).w > 0;
  if (document.scrollingElement.scrollWidth > W + 1) bad.push(`옆으로 넘침 ${document.scrollingElement.scrollWidth} > ${W}`);
  if (opt.play) {
    if (document.scrollingElement.scrollHeight > H + 1) bad.push(`아래로 넘침 ${document.scrollingElement.scrollHeight} > ${H}`);
    const parts = ['#hud', '#score', '#sheet', '#say', '#board', '#tray', '#card'].map(s => [s, $(s)]).filter(x => vis(x[1])).map(([s, e]) => [s, box(e)]); parts.forEach(([s, r]) => { if (r.l < -1 || r.t < -1 || r.r > W + 1 || r.b > H + 1) bad.push(`${s} 가 화면 밖 ${JSON.stringify(r)}`); });
    parts.forEach(([a, p], i) => parts.slice(i + 1).forEach(([c, q]) => { const x = Math.min(p.r, q.r) - Math.max(p.l, q.l), y = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (x > 1.5 && y > 1.5) bad.push(`${a} 와 ${c} 가 겹침 ${x.toFixed(0)}×${y.toFixed(0)}`); }));
    const z = box($('#board .cl')); if (z.w < 29) bad.push('칸이 너무 작음 ' + z.w.toFixed(1)); if (Math.abs(z.w - z.h) > 1) bad.push('칸이 네모가 아님');
    document.querySelectorAll('#tray .sl .pz').forEach(e => { const a = box(e), s = box(e.closest('.sl')); if (a.l < s.l - 1 || a.r > s.r + 1 || a.t < s.t - 1 || a.b > s.b + 1) bad.push(`조각이 칸 밖으로 나감 ${a.w.toFixed(0)}×${a.h.toFixed(0)} 안 ${s.w.toFixed(0)}×${s.h.toFixed(0)}`); });
    const c = $('#card'); if (vis(c) && c.scrollHeight > c.clientHeight + 2) bad.push(`카드 글이 잘림 ${c.scrollHeight} > ${c.clientHeight}`);
    document.querySelectorAll('#board .cl > .nm .rb, #board .gh .rb').forEach(e => { const a = box(e), s = box(e.closest('.cl, .ce')); if (a.w > s.w + 2 || a.h > s.h + 1) bad.push(`혈 이름이 칸보다 큼 「${e.textContent}」 ${a.w.toFixed(0)}×${a.h.toFixed(0)} 칸 ${s.w.toFixed(0)}`); });
  }
  const root = opt.ov ? $('#ovBody') : opt.play ? $('#scrGame') : $('#scrTitle'); if (opt.ov) { const r = box(root); if (r.l < 0 || r.r > W || r.t < 0 || r.b > H) bad.push('창이 화면 밖 ' + JSON.stringify(r)); if (root.scrollWidth > root.clientWidth + 1) bad.push('창 안이 옆으로 넘침'); }
  root.querySelectorAll('button, #say, .sg1 b, .sg1 small, h1, h2, h3, .pill, .st > span').forEach(e => { if (!vis(e)) return; const p = box(e); if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth) bad.push(`글이 넘침 「${e.textContent.trim().slice(0, 24)}」 ${e.scrollWidth} > ${e.clientWidth}`); if (e.id === 'say' && e.scrollHeight > e.clientHeight + 2) bad.push(`할 일 줄이 잘림 「${e.textContent.trim().slice(0, 40)}」 ${e.scrollHeight} > ${e.clientHeight}`); if (p.l < -1 || p.r > W + 1) bad.push(`단추가 화면 밖 「${e.textContent.trim().slice(0, 16)}」`); });
  return [...new Set(bad)].slice(0, 8);
};
const one = (w, h, t) => async b => {
  const ctx = { viewport: { width: w, height: h } }; if (t) Object.assign(ctx, { hasTouch: true, isMobile: true }); const p = await open(b, { q: 'seed=3', ctx }), out = [], ck = async (n, o = {}) => { (await p.evaluate(look, o)).forEach(x => out.push(`${w}×${h} ${n}: ${x}`)); };
  await ck('처음'); await p.evaluate(() => document.querySelector('[data-k="how"]').click()); await ck('놀이법', { ov: 1 }); await p.k('x'); await p.evaluate(() => APP.start(1)); await ck('길잡이', { play: 1 }); for (const [r, c, i] of [[1, 1, 0], [2, 2, 1]]) await p.evaluate(([r, c, i]) => { APP.take(i, { spot: { r, c } }); APP.place(); }, [r, c, i]); await ck('길잡이 셋째', { play: 1 }); await p.evaluate(() => { APP.db.seen = 1; });
  // 가장 큰 조각들 · 긴 외우는 문장(심승격)이 뜬 카드
  await p.evaluate(() => { APP.start(4, true); const S = APP.G.S; S.hand = [{ k: 'sg', hue: 0, id: 1 }, { k: 'p5_0', hue: 0, id: 2 }, { k: 'p5_1', hue: 0, id: 3 }]; S.score = 123450; APP.draw(); APP.take(0, { spot: { r: 4, c: 4 } }); }); await ck('댄 것', { play: 1 }); await p.evaluate(() => { APP.place(); }); await p.wait(60); await ck('처방 뒤', { play: 1 });
  await p.evaluate(() => { APP.start(1, true); const S = APP.G.S; S.hand[0] = { k: 'jg', hue: 0, id: 1 }; APP.draw(); APP.take(0, { spot: { r: 2, c: 2 } }); APP.place(); }); await p.wait(60); await ck('가장 긴 문장', { play: 1 });
  await p.evaluate(() => { APP.db.hide = 'none'; const S = APP.G.S; S.b.fill(null); S.hand = [{ k: 'jg', hue: 0, id: 1 }, { k: 'p9_0', hue: 1, id: 2 }, null]; APP.draw(); APP.take(0, { spot: { r: 1, c: 1 } }); APP.place(); }); await ck('묻기', { play: 1 }); await p.evaluate(() => { const a = document.querySelectorAll('#ask button'); a.forEach(x => { if (x.getBoundingClientRect().height < 40) throw new Error('보기 단추가 낮다'); }); APP.answer(APP.G.S.ask.q.p); }); await p.wait(60);
  await p.evaluate(() => { APP.db.hide = 'all'; APP.start(3, true); const S = APP.G.S; S.need.slice(1).forEach(k => { S.got[k] = 1; }); S.asked = 9; S.score = 98760; S.hand[0] = { k: 'jg', hue: 0, id: 1 }; APP.draw(); APP.take(0, { spot: { r: 3, c: 3 } }); APP.place(); }); await p.waitForFunction(() => APP.G.ovId === 'end'); await ck('끝 창', { ov: 1 }); await p.evaluate(() => { document.querySelector('#ovBody [data-k="home"]').click(); APP.db.run = {}; }); await p.evaluate(() => document.querySelector('#scrTitle [data-k="book"]').click()); await ck('처방 표', { ov: 1 });
  await p.context().close(); assert.deepStrictEqual(out, []);
};
const many = (ls, t) => async b => { const bad = []; for (const [w, h] of ls) { try { await one(w, h, t)(b); } catch (e) { bad.push(e.actual ? e.actual.join('\n') : String(e.stack || e).slice(0, 400)); } } if (bad.length) throw new Error('\n' + bad.join('\n')); };
run({ 큰: many([[1280, 800], [1920, 1080], [2560, 1300], [1440, 760]]), 작은: many([[1024, 700], [1024, 768], [900, 600], [861, 560], [1366, 620]]), 세로: many([[390, 844], [360, 640], [375, 667], [320, 568], [412, 915]], true), 패드: many([[820, 1180], [768, 1024], [1180, 820]], true), 가로: many([[844, 390], [667, 375], [740, 360], [932, 430]], true) });
