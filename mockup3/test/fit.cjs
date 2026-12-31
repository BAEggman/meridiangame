// 창 크기마다 넘침 · 잘림 · 겹침을 본다: node test/fit.cjs [0 ~ 3]      (열두 크기를 네 묶음으로 나눠 함께 돌리면 20초)
const T = require('./page.cjs'), all = [[1280, 760], [1024, 620], [1440, 900], [1920, 1080], [1024, 768], [700, 600], [768, 1024], [844, 390], [667, 375], [390, 844], [360, 640], [400, 700]], sizes = process.argv[2] ? all.filter((_, i) => i % 4 === +process.argv[2]) : all;
const scan = () => {
  const R = [], W = innerWidth, H = innerHeight, ovOn = !document.getElementById('ov').hidden; if (document.documentElement.scrollWidth > W) R.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  for (const e of document.querySelectorAll('#app *')) { if ((!e.offsetParent && getComputedStyle(e).position !== 'fixed') || e.closest('#cells')) continue; const q = e.getBoundingClientRect(), v = getComputedStyle(e), inOv = e.closest('#ovBody'); if (!q.width || !q.height || v.visibility === 'hidden') continue; if (q.right > W + 1 || q.left < -1 || (!inOv && (q.bottom > H + 1 || q.top < -1))) R.push('창 밖 ' + (e.id || e.className || e.tagName) + ' ' + [q.left, q.top, q.right, q.bottom].map(Math.round)); if (!e.children.length && e.textContent.trim() && v.display !== 'inline' && e.scrollWidth > e.clientWidth + 1) R.push('잘린 글 ' + e.textContent.slice(0, 20)); }
  const o = document.getElementById('ovBody'); if (ovOn && o.scrollWidth > o.clientWidth + 1) R.push('창이 가로로 넘침 ' + o.scrollWidth + '>' + o.clientWidth);
  const small = W < 900 || H < 470, vis = [...document.querySelectorAll('#hud>*:not(.sp),#left,#info,#bar .acts,#bar #shop,#bar #go,#todo')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 2);
  if (!ovOn) for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const a = vis[i].getBoundingClientRect(), c = vis[j].getBoundingClientRect(), x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top), two = [vis[i].id, vis[j].id]; if (x > 2 && y > 2 && !(small && two.includes('info') && (two.includes('left') || y < 9))) R.push('겹침 ' + two.join(' × ') + ` ${Math.round(x)}×${Math.round(y)}`); }      // 좁은 창에서는 설명이 표를 덮는다(일부러)
  return [...new Set(R)].slice(0, 10);
};
(async () => {
  const b = await T.launch(); let bad = 0;
  for (const [w, h] of sizes) {
    const p = await T.open(b, { q: 'seed=5&notut=1', ctx: { viewport: { width: w, height: h } } }), out = [], see = async n => { const r = await p.evaluate(scan); if (r.length) out.push(n + ': ' + r.join(' / ')); }; await see('첫 화면'); await p.evaluate(() => K.start({ seed: 5 })); await see('빈 판');
    await p.evaluate(() => { const S = K.G.S; Object.assign(S, { size: 7, price: 11, round: 5, fights: 5, hp: 13, gold: 23 }); for (const [id, star, c, r] of [['lu', 2, 1, 5], ['li', 2, 2, 5], ['st', 2, 2, 4], ['sp', 1, 3, 4], ['ht', 1, 3, 5], ['si', 1, 4, 5], ['bl', 1, 4, 4]]) S.move(S.give(id, star).uid, { at: 'g', c, r }); S.give('sj'); S.give('lu'); S.take(); K.prep(); }); await see('준비');
    await p.evaluate(() => { K.G.sel = K.G.S.bench()[0].uid; K.G.look = null; K.render(); }); await see('말을 든 때'); await p.evaluate(() => { K.G.sel = 0; K.fight(); }); await see('싸움'); await p.evaluate(() => { K.G.S.over = false; K.gift(); }); await see('덤'); await p.evaluate(() => K.pick(K.G.gift.a)); await see('까닭'); await p.evaluate(() => { document.getElementById('ov').hidden = true; K.G.ovId = ''; K.book('gb'); }); await see('경락 표'); await p.evaluate(() => K.how()); await see('놀이법');
    await p.evaluate(() => { K.G.ovId = ''; Object.assign(K.G.S, { won: true, over: true, wins: 8, fights: 9, best: 6 }); K.finish(); }); await see('끝'); console.log(`${w}×${h} ${out.length ? '\n  ✗ ' + out.join('\n  ✗ ') : '✓'}`); bad += out.length; await p.context().close();
  }
  await b.close(); T.errs.forEach(e => { bad++; console.log('  ✗ 오류 ' + e); }); process.exit(bad ? 1 : 0);
})();
