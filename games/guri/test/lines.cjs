// 대롱에 적히는 조건 모두 · 스물네 처방 모두 · 한 문제에서 나오는 말 모두를 여러 창에 놓아 보고, 넘치거나 잘리거나 겹치는 곳이 없는지 잰다.   node test/lines.cjs [창 이름의 일부]
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 40) console.log('  ✗ ' + msg); } };
(async () => {
  const b = await chromium.launch(), only = process.argv[2];
  const jobs = [['1024×700', { viewport: { width: 1024, height: 700 } }], ['1512×860', { viewport: { width: 1512, height: 860 } }], ['낮은 창 1200×609', { viewport: { width: 1200, height: 609 } }], ['좁은 창 861×900', { viewport: { width: 861, height: 900 } }], ['휴대폰', { ...devices['iPhone 14'] }], ['작은 휴대폰', { ...devices['iPhone SE (3rd gen)'] }], ['아주 작은 휴대폰', { ...devices['iPhone SE'] }], ['눕힌 휴대폰', { ...devices['iPhone 14 landscape'] }], ['눕힌 작은 휴대폰', { viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true }], ['눕힌 큰 휴대폰', { viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true }]].filter(j => !only || j[0].includes(only));
  const work = async ([label, opt]) => {
    const phone = /휴대폰/.test(label), flat = /눕힌/.test(label), ctx = await b.newContext(opt), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.setDefaultTimeout(20000);
    for (const exam of ['eum', 'yang', 'bok', 'chwi']) {
      const at = `[${label} · ${exam}]`; await p.goto('file://' + PAGE + `?fast=1&seed=5&go=${exam}`); await p.click('[data-act="enter"]'); await p.evaluate(() => document.fonts.ready);
      await p.evaluate(({ phone, flat }) => {
        // 재는 연장. 자리는 화면에 그려진 네모로, 글이 든 칸은 그 안의 글자 네모로 잰다
        const nm = e => (e.getAttribute('class') || e.id || e.tagName) + '「' + e.textContent.trim().slice(0, 9) + '」';
        const ink = e => { const r = document.createRange(); r.selectNodeContents(e); const q = Array.from(r.getClientRects()).filter(x => x.width && x.height); return q.length ? { left: Math.min(...q.map(x => x.left)), right: Math.max(...q.map(x => x.right)), top: Math.min(...q.map(x => x.top)), bottom: Math.max(...q.map(x => x.bottom)) } : null; };
        window.LT = {
          res: [], put(m, v) { if (v) this.res.push(m + ' ' + v); },
          over(e, box, tol = 1.5) { if (!e || !box) return ''; const r = e.getBoundingClientRect(), q = box.getBoundingClientRect(); if (!r.width || !q.width) return ''; const v = Math.max(q.top - r.top, r.bottom - q.bottom, q.left - r.left, r.right - q.right); return v > tol ? `${nm(e)} 이 ${box.id || box.className} 밖으로 ${v.toFixed(1)}px` : ''; },
          text(e, tol = 2) { const r = e && e.getBoundingClientRect(); if (!r || !r.width) return ''; const q = ink(e); if (!q) return ''; const v = Math.max(q.left < r.left ? r.left - q.left : 0, q.right - r.right); return v > tol ? `${nm(e)} 의 글이 칸 밖으로 ${v.toFixed(1)}px` : ''; },
          hit(a, c, tol = 2) { if (!a || !c) return ''; const r = a.getBoundingClientRect(), q = c.getBoundingClientRect(), w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); return r.width && q.width && w > tol && h > tol ? `${nm(a)} 과 ${nm(c)} 이 ${Math.round(w)}×${Math.round(h)} 겹침` : ''; },
          ink,
          // 지금 화면 전체
          all(m) {
            const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s)), put = v => this.put(m, v), doc = document.documentElement;
            if (doc.scrollWidth > innerWidth + 1) put(`옆으로 ${doc.scrollWidth - innerWidth}px`); if (!phone && doc.scrollHeight > innerHeight + 1) put(`아래로 ${doc.scrollHeight - innerHeight}px`);
            $$('.tube').forEach((t, i, ls) => { const tn = t.querySelector('.tn'); put(this.over(tn, t)); const ops = Array.from(t.querySelectorAll('.op')); ops.forEach((o, k) => { put(this.over(o, t)); if (!o.classList.contains('dead')) put(this.text(o)); put(this.hit(o, tn, 3)); if (!o.classList.contains('hit') && ops[k + 1] && !ops[k + 1].classList.contains('hit')) put(this.hit(o, ops[k + 1], .5)); }); const a = ink(tn), c = ls[i + 1] && ink(ls[i + 1].querySelector('.tn')); if (a && c && a.right > c.left - 1) put(`대롱 이름 ${nm(tn)} 이 옆 이름에 닿음`); });
            $$('#log li').forEach(li => { if (!li.offsetParent) return; const w = li.querySelector('.wrong'); Array.from(li.children).forEach(s => { if (s.tagName === 'SPAN') { put(this.text(s)); put(this.over(s, $('#log'))); if (w && w.offsetWidth && ink(s)) { const q = ink(s), r = w.getBoundingClientRect(); if (q.right > r.left + 1 && s !== li.firstElementChild) put(`「답 아님」이 ${nm(s)} 을 덮음`); } } }); });
            $$('.fc .fn').forEach(e => { put(this.text(e)); put(this.over(e, e.parentElement)); }); $$('.nh,.rh').forEach(e => put(this.text(e))); $$('.name').forEach(e => { put(this.text(e)); put(this.over(e, $('#desk'))); });
            $$('.bar h2,.bar p,.btns').forEach(e => put(this.over(e, $('#desk')))); if ($('.bar h2') && $('.bar p')) put(this.hit($('.bar h2'), $('.bar p'))); if ($('.bar p') && $('.btns')) put(this.hit($('.bar p'), $('.btns'))); $$('.btns button').forEach(e => put(this.text(e)));
            put(this.over($('#notes') || $('.tray'), $('#desk'))); put(this.hit($('#rack'), $('#desk'))); put(this.hit($('#niche'), $('#desk'))); if (flat) put(this.hit($('#niche'), $('#log'))); if (flat) put(this.hit($('#log'), $('#desk')));
            $$('#plate .hd,#plate .slots,#plate .mn,#plate .qt').forEach(e => put(this.over(e, $('#plate')))); $$('#plate .sl').forEach(e => put(this.text(e))); put(this.over($('#plate'), $('#niche')));
            if (!phone) { const fl = $$('#flags .flag'); fl.forEach((e, i) => { put(this.over(e, $('#niche'))); put(this.hit(e, $('#plate'))); fl.slice(i + 1).forEach(q => put(this.hit(e, q, .5))); Array.from(document.querySelectorAll('#pins .in')).forEach(h => put(this.hit(e, h, 1))); }); }
            $$('#hud button,#hudFoe,#hudTry,#hudName').forEach(e => put(this.over(e, $('#hud')))); if ($('#hudFoe') && $('#hudTry')) put(this.hit($('#hudFoe'), $('#hudTry')));
          },
        };
      }, { phone, flat });
      // ---------- 대롱: 나올 수 있는 조건을 모두 걸어 본다. 섞인 대롱은 긴 것부터 여러 벌 ----------
      const cards = await p.evaluate(() => {
        const { G, GU } = GURI, E = GU.exam(G.exam), P = G.P, keep = P.tubes, n = E.tubes, ls = GU.CARDS.filter(c => E.kinds.includes(c.kind) && (!c.side || c.side.includes(E.side))), mixes = []; LT.res = []; let shown = 0;
        if (E.kinds.includes('mix')) { const w = o => brief(o, true).replace(/<[^>]*>/g, '').length, os = ls.filter(c => c.o.length < 6).flatMap(c => c.o.map(o => o.id)).sort((a, b) => w(b) - w(a)); for (let i = 0; i < os.length; i += 3) mixes.push(os.slice(i, i + 3).concat(os.slice(0, Math.max(0, i + 3 - os.length)))); }
        const T = (card, o) => ({ card, o, act: o[0] }), all = ls.map(c => T(c.id, c.o.map(o => o.id))), one = mixes.length ? n - 1 : n, sets = Math.max(Math.ceil(all.length / one), mixes.length);
        for (let i = 0; i < sets; i++) { const t = Array.from({ length: one }, (_, k) => all[(i * one + k) % all.length]); if (mixes.length) t.push(T('mix', mixes[i % mixes.length])); G.P.tubes = t.slice().sort((a, b) => a.o.length - b.o.length); for (const last of [0, 1]) { G.log = last ? G.P.tubes.map((x, k) => ({ f: G.P.pool.find(j => GU.fits(x.act, j) && x.o.filter(o => GU.fits(o, j)).length === 1) || 0, k, wet: true })) : []; drawRack(); paint(); LT.all(`${t.map(x => x.card).join(',')}${last ? ' 드러남' : ''}`); shown++; } }
        P.tubes = keep; G.log = []; drawRack(); paint(); return { res: LT.res, shown };
      });
      ok(cards.res.length === 0 && cards.shown >= 4, `${at} 대롱: ${[...new Set(cards.res)].slice(0, 5).join(' | ')} (${cards.res.length})`);
      // ---------- 처방마다: 이름판 · 침 · 이름표 · 판 ----------
      const rx = await p.evaluate(async ({ flat }) => {
        const { G, D, choose, stab } = GURI; LT.res = []; let low = -999, cnt = 0; const wait = async () => { for (let n = 0; n < 60 && G.busy; n++) await new Promise(r => setTimeout(r, 2)); };
        for (const i of G.exam === 'bok' ? G.P.pool : [0, 4, 9, 10].map(k => G.P.pool[0] + k)) { G.phase = 'idle'; G.cur = null; G.busy = false; G.out = {}; choose(i); const nm = D.mer[D.F[i].m].ko + (D.F[i].g > 0 ? '정격' : '승격'); LT.all(nm + ' 이름판'); document.querySelectorAll('.name').forEach(e => { low = Math.max(low, Math.round(e.getBoundingClientRect().bottom - innerHeight)); }); const p4 = D.F[i].p; stab(p4[0]); stab(G.cur.tray.find(q => !p4.includes(q))); if (cnt < 3) LT.all(nm + ' 헛침'); stab(p4[2]); stab(p4[3]); await wait(); LT.all(nm + ' 대롱'); cnt++; }
        G.phase = 'idle'; G.cur = null; void flat; desk(); pins([]); return { res: LT.res, low, cnt };
      }, { flat });
      ok(rx.res.length === 0 && rx.cnt === (exam === 'bok' ? 24 : 4), `${at} 처방: ${[...new Set(rx.res)].slice(0, 5).join(' | ')} (${rx.res.length})`);
      ok(rx.low <= 0, `${at} 고를 이름이 굴리지 않고 다 보인다 (${rx.low}px 모자람)`);
      // ---------- 한 문제를 끝까지: 나오는 말마다 ----------
      const play = await p.evaluate(async () => {
        const { G, D, GU, choose, stab, openTube, next, answer, advise } = GURI; LT.res = []; let turns = 0; const wait = async () => { for (let n = 0; n < 200 && G.busy; n++) await new Promise(r => setTimeout(r, 2)); }, close = () => { document.getElementById('ov').hidden = true; };
        for (const seed of [3, 11]) {
          start(G.exam, seed); LT.all('여는 창'); close(); enter(); const rnd = GU.rng(seed); LT.all('첫 차례');
          for (let t = 0; t < 8 && G.run; t++) {
            const pool = G.P.pool.filter(i => i !== G.P.secret), i = pool[Math.floor(rnd() * pool.length)]; choose(i); const p4 = D.F[i].p, off = G.cur.tray.filter(q => !p4.includes(q)); for (let k = 0; k < 4; k++) stab(t % 4 === k ? off[k] : p4[k]); await wait(); LT.all(`${t + 1}차례 침`);
            for (let q = 0; q < 3; q++) { const k = G.P.tubes.findIndex((_, k) => !document.querySelector(`[data-tube="${k}"]`).disabled); if (k < 0) break; openTube(k); await wait(); LT.all(`${t + 1}차례 대롱 ${G.P.tubes[k].card}`); }
            if (t === 1 && seed === 3) answer(); else next(); await wait(); if (!G.run) break; LT.all(`${t + 2}차례`); if (t % 3 === 2) { advise(); LT.all('훈수'); } turns++;
          }
          for (let n = 0; n < 200 && !(G.ovId === 'end' && !G.busy); n++) await new Promise(r => setTimeout(r, 2)); LT.all('끝'); const body = document.getElementById('ovBody'), box = document.getElementById('ovBox').getBoundingClientRect(); if (body.scrollWidth > body.clientWidth + 1 || box.bottom > innerHeight + 1 || box.top < -1) LT.res.push('끝 창이 넘침'); body.querySelectorAll('.rxc .four,.rxc .hd,.why li,.st,.row button').forEach(e => LT.put('끝 창', LT.over(e, e.parentElement, 3)));
        }
        return { res: LT.res, turns };
      });
      ok(play.res.length === 0 && play.turns >= 6, `${at} 끝까지: ${[...new Set(play.res)].slice(0, 5).join(' | ')} (${play.res.length} · 차례 ${play.turns})`);
      ok(errs.length === 0, `${at} 오류 없음 ` + errs.slice(0, 2).join(' | '));
    }
    await ctx.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await work(jobs.shift()); }));      // 한 번에 네 창씩
  await b.close();
  console.log(bad.length ? `lines 실패 ${bad.length}개 / 확인 ${n}개` : `lines ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
