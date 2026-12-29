// 컨트롤러 · 자판 · 창 크기 · 독음 검사(브라우저).   node test/pad.cjs [play keys look dual]
//  play  컨트롤러만으로 판을 끝까지 친다(닌텐도 자리: 오른쪽이 A · 아래가 B)      keys  자판으로 판을 끝까지      look  창 크기마다 넘침 · 한자마다 독음 · 모든 단추에 닿는가      dual  듀얼센스를 이은 첫 화면
const { chromium } = require('playwright'), path = require('path'), sweep = require('../../kit/test/hanja.cjs');
const FILE = 'file://' + path.resolve(__dirname, '../index.html') + '?fast=1', only = process.argv.slice(2), on = k => !only.length || only.includes(k);
let n = 0; const bad = [], errs = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const fake = id => { window.__down = []; window.__t = 1000; navigator.getGamepads = () => [{ index: 0, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: __down.includes(i), value: +__down.includes(i) })), vibrationActuator: null }]; };
const A = 1, B = 0, Y = 2, X = 3, L = 4, PLUS = 9, MINUS = 8, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;

(async () => {
  const browser = await chromium.launch();
  const open = async (o = {}, id) => { const ctx = await browser.newContext({ viewport: { width: 1180, height: 760 }, ...o }), p = await ctx.newPage(); if (id) await p.addInitScript(fake, id); p.on('pageerror', e => errs.push(e.stack || String(e))); await p.goto(FILE);
    p.press_ = b => p.evaluate(async b => { __down = [b]; PD.step(__t += 20); __down = []; PD.step(__t += 20); await new Promise(r => setTimeout(r)); }, b);      /* fast=1 에서는 패드를 스스로 읽지 않는다 */
    p.at_ = () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : ''; }); return p; };
  // 짚은 자리에서 그 단추까지 방향 단추로 간다
  const walk = async (p, key) => p.evaluate(async key => { for (let i = 0; i < 40; i++) { const e = document.querySelector('.padc'); if (e && e.dataset.k === key) return true; const t = document.querySelector(`[data-k="${CSS.escape(key)}"]`); if (!e || !t) return false; const a = e.getBoundingClientRect(), b = t.getBoundingClientRect(), dy = b.top + b.height / 2 - a.top - a.height / 2, dx = b.left + b.width / 2 - a.left - a.width / 2; const was = e; let d = Math.abs(dy) > a.height * .5 ? (dy < 0 ? 3 : 4) : dx < 0 ? 1 : 2; PD.move(d); if (document.querySelector('.padc') === was) PD.move(d > 2 ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 4); } return false; }, key);
  const state = p => p.evaluate(() => { const { G, MG } = MATGO, S = G.S; if (!S) return { t: 'title' }; if (G.ovId) return { t: G.ovId }; if (G.busy) return { t: 'busy' }; const c = G.phase === 'flip' ? G.fl : G.sel, m = c ? MG.mates(S, c) : []; const tri = MG.triples(S, 0)[0]; return { t: G.shk ? 'shk' : c ? 'to' : 'from', to: m[0], from: S.hands[0].find(x => MG.mates(S, x).length) || S.hands[0][0], tri: tri && G.phase === 'hand' ? tri.cards : null, four: tri && tri.four, n: G.shk ? G.shk.length : 0 }; });
  const jobs = [];

  if (on('play')) jobs.push((async () => {
    const p = await open({}, '가짜 컨트롤러 (STANDARD GAMEPAD)'); await p.evaluate(() => PD.step(__t += 20)); ok(await p.at_() === 'start', '첫 화면에서 「한 판」을 짚고 있다 ' + await p.at_());
    await p.evaluate(() => { window.__seed = 5; MATGO.db.lvMode = 2; }); await p.press_(PLUS); ok((await state(p)).t === 'title' && await p.evaluate(() => MATGO.G.ovId) === 'book', '+ 는 학설첩'); await p.press_(DOWN); await p.press_(B); ok(await p.evaluate(() => !MATGO.G.ovId), 'B 로 닫는다');
    await p.press_(MINUS); ok(await p.evaluate(() => MATGO.G.ovId) === 'how', '− 는 놀이법'); await p.press_(B); await p.press_(A); ok((await state(p)).t !== 'title', 'A 로 시작한다');
    let guard = 0, back = 0, shook = 0, end = false; while (guard++ < 260) {
      const s = await state(p); if (s.t === 'end') { end = true; break; } if (s.t === 'busy') { await p.waitForTimeout(5); continue; } if (s.t === 'gostop') { await p.press_(B); ok((await state(p)).t === 'gostop', '고 · 스톱에서 B 는 닫지 않는다'); await p.press_(guard % 2 ? RIGHT : A); if ((await state(p)).t === 'gostop') await p.press_(A); continue; }
      if (s.t === 'shk') { if (s.n < 3) { const c = (s.tri || []).find(x => x) || null; if (!c) { await p.press_(B); ok((await state(p)).t === 'from', 'B 로 흔들기를 그만둔다'); shook = 9; continue; } const want = await p.evaluate(t => t.find(c => !MATGO.G.shk.includes(c)), s.tri); ok(await walk(p, 'c-' + want), '석 장을 짚으러 간다'); await p.press_(A); continue; } await p.press_(X); shook++; continue; }
      if (s.t === 'from') { if (shook < 2) { shook++; await p.press_(X); if ((await state(p)).t === 'shk') { if (!s.tri) { await p.press_(B); ok((await state(p)).t === 'from', 'B 로 흔들기를 그만둔다'); } continue; } } ok(await walk(p, 'c-' + s.from), '손패로 간다 ' + s.from + ' ← ' + await p.at_()); await p.press_(A); if (!back++) { ok((await state(p)).t === 'to', 'A 로 고른다'); await p.press_(B); ok((await state(p)).t === 'from', 'B 로 고른 패를 놓는다'); } continue; }
      if (s.to) { ok(await walk(p, 'c-' + s.to), '바닥 패로 간다 ' + s.to + ' ← ' + await p.at_()); await p.press_(A); } else await p.press_(Y);
    }
    ok(end, '컨트롤러만으로 판이 끝난다'); ok(await p.evaluate(() => PD.cfg.back() === null), '끝 창에서 B 는 첫 화면으로 나가는 단추다'); await p.press_(A); ok((await state(p)).t !== 'end', 'A 로 한 판 더'); await p.context().close();
  })());

  if (on('keys')) jobs.push((async () => {
    const p = await open(); await p.evaluate(() => { window.__seed = 9; MATGO.db.lvMode = 3; }); await p.click('#btnStart'); let guard = 0, end = false; const k = x => p.keyboard.press(x);
    while (guard++ < 200) { const s = await state(p); if (s.t === 'end') { end = true; break; } if (s.t === 'busy') { await p.waitForTimeout(4); continue; } if (s.t === 'gostop') { await k(guard % 3 ? 's' : 'g'); continue; } if (s.t === 'from') { const i = await p.evaluate(c => MATGO.G.S.hands[0].indexOf(c), s.from); await k('1234567890'[i]); if (guard === 1) { await k('Escape'); ok((await state(p)).t === 'from', 'Esc 로 고른 패를 놓는다'); } continue; } if (s.to) await p.evaluate(c => document.querySelector(`#aFloor [data-c="${c}"]`).click(), s.to); else await k('Space'); }
    ok(end, '자판으로 판이 끝난다'); await p.evaluate(() => MATGO.start()); await p.waitForFunction(() => !MATGO.G.busy); await k('1'); await k('Escape'); await k('Escape'); ok(await p.evaluate(() => MATGO.G.ovId) === 'quit', '판에서 Esc 는 그만둘지 묻는다'); await k('Escape'); ok(await p.evaluate(() => !MATGO.G.ovId && !!MATGO.G.S), '한 번 더 누르면 이어 한다'); await p.context().close();
  })());

  if (on('look')) for (const [w, h] of [[1180, 760], [1440, 900], [1920, 1080], [1024, 700], [900, 600], [390, 844], [360, 640], [844, 390], [768, 1024]]) jobs.push((async () => {
    const small = w < 900 || h < 580, tiny = w < 380, p = await open({ viewport: { width: w, height: h } }), at = `${w}×${h} `;
    const look = async name => { const r = await p.evaluate(sweep, { min: tiny ? 4.9 : small ? 5.9 : Math.min(8.4, 8.4 * Math.min(w / 1180, h / 760)), dimOk: '.pl,.msn' }), side = await p.evaluate(() => [...document.querySelectorAll('.tt,.vt .c')].filter(e => e.offsetParent).every(e => { const b = e.querySelector('b').getBoundingClientRect(), i = e.querySelector('i').getBoundingClientRect(); return i.width > 3 && i.left >= b.right - 2 && Math.abs((i.top + i.bottom) / 2 - (b.top + b.bottom) / 2) < b.height * .6; }));
      const left = r.bad.filter(x => !/(心包|三焦|命門) 독음 칸 밖의 한자|독음이 글자 밑이 아님/.test(x)); ok(!left.length, at + name + ' 독음: ' + left.slice(0, 4).join(' / ')); ok(side, at + name + ' 패 머리 · 이름 띠의 독음이 글자 옆에 있다');      // 패 머리와 이름 띠는 독음이 글자 옆에 붙는다
      const o = await p.evaluate(() => { const bad = [], root = document.documentElement; if (root.scrollWidth > innerWidth + 1) bad.push('옆으로 넘침 ' + root.scrollWidth); const seen = e => e.offsetParent !== null; if (document.querySelector('#ov').hidden && MATGO.G.S) for (const e of document.querySelectorAll('#scrGame .hc,#scrGame .btn,#scrGame .mini,#aMsg,.side')) { if (!seen(e)) continue; const r = e.getBoundingClientRect(); if (r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2) bad.push('창 밖 ' + (e.dataset.k || e.id) + ' ' + Math.round(r.top) + '~' + Math.round(r.bottom)); }
      for (const e of document.querySelectorAll('.hc .bd2')) { if (!seen(e)) continue; const r = e.getBoundingClientRect(); for (const x of e.querySelectorAll('.c')) { const q = x.getBoundingClientRect(); if (q.left < r.left - 2 || q.right > r.right + 2 || q.bottom > r.bottom + 3 || q.top < r.top - 3) { bad.push('패 밖의 글 ' + e.closest('.hc').dataset.c + ' ' + x.textContent); break; } } } return bad; }); ok(!o.length, at + name + ': ' + o.slice(0, 5).join(' / ')); };
    await look('첫 화면'); await p.evaluate(() => document.querySelector('[data-act=how]').click()); await look('놀이법'); await p.evaluate(() => { document.querySelector('#ovBody [data-act=close]').click(); });
    for (const t of ['sb', 'sc', 'mm']) { await p.evaluate(t => book({ dataset: { t } }), t); await look('학설첩 ' + t); } await p.evaluate(() => shut());
    // 구절마다: 패 스무 판을 깔아 모든 원문 · 책이 패 안에 드는지
    for (let s = 0; s < (small ? 5 : 9); s++) { await p.evaluate(([s, lv]) => { const { K, db } = MATGO; window.__seed = 300 + s; db.lvMode = lv; K.phrase = (id, r) => Math.floor(r() * K.by[id].ph.length); MATGO.start(); MATGO.G.S.ids.forEach((id, i) => { MATGO.G.aid[id] = (i + s) % 3 ? 0 : 2; }); render(); }, [s, s % 4 + 1]); await p.waitForFunction(() => !MATGO.G.busy); await look('판 ' + s); }
    await p.evaluate(() => { const { G } = MATGO, S = G.S; S.piles[0] = S.ids.slice(0, 9).flatMap(i => [i + ':name', i + ':pic']).concat(S.ids.slice(0, 7).map(i => i + ':book'), S.light.map(i => i + ':text')); S.piles[1] = S.ids.slice(9).flatMap(i => [i + ':name', i + ':pic']); S.goes = [2, 0]; render(); }); await look('패를 많이 먹음');
    await p.evaluate(() => { const { G } = MATGO; G.S.ids.slice(0, 5).forEach(i => { G.res[i] = 'no'; }); G.S.ids.slice(5).forEach(i => { G.res[i] = 'ok'; }); G.S.stat = { ok: 9, no: 4, miss: 1 }; MATGO.endRound(0); }); await p.waitForFunction(() => MATGO.G.ovId === 'end'); await look('끝 창'); await p.context().close();
  })());

  if (on('dual')) jobs.push((async () => { for (const [w, h] of [[1180, 760], [1440, 900], [1280, 720], [900, 600], [390, 844]]) {
    const p = await open({ viewport: { width: w, height: h } }, 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'); await p.evaluate(() => PD.step(__t += 20)); await p.evaluate(() => { Object.assign(MATGO.db, { beat: [2, 1, 1, 1, 0], coin: 1234, n: 99, win: 50, best: 120, stake: 2, foe: 4 }); draw(); document.querySelector('[data-act=dual]').hidden = false; const d = document.getElementById('dualNote'); d.hidden = false; d.textContent = '듀얼센스가 케이블로 이어져 있습니다. 「듀얼센스 끔」을 마우스로 눌러 켜면 손잡이가 결까지 떱니다.'; });
    const r = await p.evaluate(() => { const t = document.getElementById('scrTitle'), es = [...t.querySelectorAll('button,p,h1,a,#mine')].filter(e => e.offsetParent && !e.closest('button button')), bad = [], b = es.map(e => e.getBoundingClientRect()); for (let i = 0; i < es.length; i++) for (let k = 0; k < i; k++) if (!es[i].contains(es[k]) && !es[k].contains(es[i]) && Math.min(b[i].right, b[k].right) - Math.max(b[i].left, b[k].left) > 2 && Math.min(b[i].bottom, b[k].bottom) - Math.max(b[i].top, b[k].top) > 2) bad.push((es[k].id || es[k].dataset.k || es[k].tagName) + '/' + (es[i].id || es[i].dataset.k || es[i].tagName)); return { bad, over: t.scrollHeight - t.clientHeight }; });
    ok(!r.bad.length, `${w}×${h} 듀얼센스 첫 화면 겹침 ` + r.bad.slice(0, 5).join(' ')); ok(w < 900 || r.over < 3, `${w}×${h} 듀얼센스 첫 화면이 굴러간다 ${r.over}`); await p.context().close(); } })());

  await Promise.all(jobs); ok(!errs.length, '오류: ' + Array.from(new Set(errs)).slice(0, 4).join('\n')); await browser.close();
  console.log(`${n}가지 가운데 ${n - bad.length} 통과`); process.exit(bad.length ? 1 : 0);
})();
