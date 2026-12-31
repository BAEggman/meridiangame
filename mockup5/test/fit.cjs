// 창 크기마다 넘침 · 잘림 · 겹침을 본다: node test/fit.cjs [0 ~ 3]      (열두 크기를 네 묶음으로 나눠 함께 돌리면 20초쯤)
const T = require('./page.cjs'), all = [[1280, 760], [1024, 620], [1440, 900], [1920, 1080], [1024, 768], [700, 600], [768, 1024], [844, 390], [667, 375], [390, 844], [360, 640], [400, 700]], sizes = process.argv[2] ? all.filter((_, i) => i % 4 === +process.argv[2]) : all;
const scan = () => {
  const R = [], W = innerWidth, H = innerHeight, $ = id => document.getElementById(id), ovOn = !$('ov').hidden; if (document.documentElement.scrollWidth > W) R.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  for (const e of document.querySelectorAll('#app *')) { if ((!e.offsetParent && getComputedStyle(e).position !== 'fixed') || e.closest('#cells') || e.closest('svg')) continue; const q = e.getBoundingClientRect(), v = getComputedStyle(e), inOv = e.closest('#ovBody'); if (!q.width || !q.height || v.visibility === 'hidden') continue; if (q.right > W + 1 || q.left < -1 || (!inOv && (q.bottom > H + 1 || q.top < -1))) R.push('창 밖 ' + (e.id || e.className || e.tagName) + ' ' + [q.left, q.top, q.right, q.bottom].map(Math.round)); if (!e.children.length && e.textContent.trim() && v.display !== 'inline' && e.scrollWidth > e.clientWidth + 1) R.push('잘린 글 ' + e.textContent.slice(0, 20)); }
  const o = $('ovBody'); if (ovOn && o.scrollWidth > o.clientWidth + 1) R.push('창이 가로로 넘침 ' + o.scrollWidth + '>' + o.clientWidth);
  const on = e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 2, nm = e => e.id || e.dataset.k || e.className, box = e => e.getBoundingClientRect(), hit = (a, c) => [Math.min(a.right, c.right) - Math.max(a.left, c.left), Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)];
  if (!ovOn && K.G.S) {
    const vis = [...document.querySelectorAll('#hud>*:not(.sp),#goal,#todo,#gold,#pull,#stick,#ask .q,#ask .tile')].filter(on); for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const [x, y] = hit(box(vis[i]), box(vis[j])); if (x > 2 && y > 2 && !(vis[j].closest('#ask') && vis[i].closest('#hud') && vis[i].disabled)) R.push('겹침 ' + nm(vis[i]) + ' × ' + nm(vis[j]) + ` ${Math.round(x)}×${Math.round(y)}`); }
    // 누를 자리 다섯과 장부는 다른 칸에 가리지 않아야 한다(이름만 보고 고를 때는 마당을 안 누른다)
    const tiled = !!document.querySelector('.tile'); if (!tiled) for (const b of document.querySelectorAll('#cells .hx')) { if (b.disabled || !b.offsetParent) continue; const q = box(b), x = q.left + q.width / 2, y = q.top + q.height * (b.classList.contains('pad') ? .62 : .5), t = document.elementFromPoint(x, y); if (q.left < -2 || q.right > W + 2 || q.top < -2 || q.bottom > H + 2) R.push('마당 단추가 창 밖 ' + b.dataset.k); if (!t || !t.closest('.hx')) R.push('마당 단추가 가림 ' + b.dataset.k + ' < ' + (t && (t.id || t.className || t.tagName))); if (Math.min(q.width, q.height) < 34) R.push('마당 단추가 작음 ' + b.dataset.k + ' ' + Math.round(q.width) + '×' + Math.round(q.height)); }
  }
  return [...new Set(R)].slice(0, 10);
};
(async () => {
  const b = await T.launch(); let bad = 0;
  for (const [w, h] of sizes) {
    const p = await T.open(b, { q: 'seed=5&notut=1', ctx: { viewport: { width: w, height: h } } }), out = [], see = async n => { const r = await p.evaluate(scan); if (r.length) out.push(n + ': ' + r.join(' / ')); }, go = f => p.evaluate(f);
    await see('첫 화면'); await go(() => K.start({ seed: 5 })); await see('빈 판'); await go(() => { const S = K.G.S; S.ben = [4, 5, 5, 3, 4]; S.own = { LU2: 1, LU1: 1, SP1: 2, SP0: 1, HT0: 1, KI3: 1 }; S.coins = 888; S.pulls = 90; S.sticks = 3; K.skip(1); }); await see('꽉 찬 판');
    await go(() => { K.start({ seed: 9, stage: 'all' }); K.G.S.wave = 11; K.G.S.ben = [3, 3, 3, 3, 3]; K.db().lv = Object.fromEntries(K.G.S.st.rx.map(k => [k, 1])); K.skip(.2); }); await see('열두 처방 · 알려 주지 않음'); await go(() => { K.db().lv = {}; });
    for (const lv of [0, 1, 2]) { await go(lv => { K.db().lv = { 'LU+': lv }; K.start({ seed: 5 }); const S = K.G.S; S.ben = [2, 2, 2, 1, 1]; S.own = { LU2: 1, LU1: 1 }; K.openPlace('LU+'); K.frame(.04); }, lv); await see('놓기 ' + lv); if (lv === 1) { await go(() => { K.pickPlace(0); K.frame(.04); }); await see('틀림'); } }
    await go(async () => { K.db().lv = {}; K.start({ seed: 5 }); const S = K.G.S; S.ben = [2, 2, 2, 1, 1]; S.own = { LU2: 1, LU1: 1 }; K.openPlace('LU+'); await K.pickPlace(2); await K.pickPlace(1); K.frame(.04); }); await see('놓은 뒤'); await go(() => K.closePlace());
    await go(() => K.which('HT', ['HT+', 'HT-'])); await see('두 처방'); await go(() => K.book('PC-')); await see('처방 고리'); await go(() => K.how()); await see('놀이법');
    for (const n of [5, 12]) { await go(n => { document.getElementById('ov').hidden = true; K.G.ovId = ''; K.start({ seed: 5, stage: n > 5 ? 'all' : 'jung' }); K.G.made = K.G.S.st.rx.slice(0, n).map((k, i) => ({ k, star: i % 3 + 1 })); Object.assign(K.G.S, { won: n > 5, over: true, killed: 188, pulls: 99, wave: 9 }); K.finish(); }, n); await see('끝 ' + n); }
    console.log(`${w}×${h} ${out.length ? '\n  ✗ ' + out.join('\n  ✗ ') : '✓'}`); bad += out.length; await p.context().close();
  }
  await b.close(); T.errs.forEach(e => { bad++; console.log('  ✗ 오류 ' + e); }); process.exit(bad ? 1 : 0);
})();
