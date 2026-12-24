// 예순 혈이 강 · 못 · 수문 · 내 패의 어느 칸에 놓이든, 놀이가 하는 말이 무엇이든 여러 창에서 넘치거나 잘리거나 겹치는 곳이 없는지 잰다.   node test/lines.cjs [창 이름의 일부]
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
    for (const map of ['eum', 'yang', 'dul', 'mun']) {
      const at = `[${label} · ${map}]`; await p.goto('file://' + PAGE + `?fast=1&seed=5&go=${map}`); await p.evaluate(() => document.fonts.ready);
      await p.evaluate(({ phone, flat }) => {
        // 재는 연장. 자리는 화면에 그려진 네모로, 글이 든 칸은 그 안의 글자 네모로 잰다
        const nm = e => (e.getAttribute('class') || e.id || e.tagName) + '「' + e.textContent.trim().slice(0, 9) + '」', $ = s => document.querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s)), doc = document.documentElement;
        const ink = e => { const r = document.createRange(); r.selectNodeContents(e); const q = Array.from(r.getClientRects()).filter(x => x.width && x.height); return q.length ? { left: Math.min(...q.map(x => x.left)), right: Math.max(...q.map(x => x.right)), top: Math.min(...q.map(x => x.top)), bottom: Math.max(...q.map(x => x.bottom)) } : null; };
        window.LT = {
          res: [], deep: 0, put(m, v) { if (v) this.res.push(m + ' ' + v); },
          over(e, box, tol = 1.5) { if (!e || !box) return ''; const r = e.getBoundingClientRect(), q = box.getBoundingClientRect(); if (!r.width || !q.width) return ''; const v = Math.max(q.top - r.top, r.bottom - q.bottom, q.left - r.left, r.right - q.right); return v > tol ? `${nm(e)} 이 ${box.id || box.className} 밖으로 ${v.toFixed(1)}px` : ''; },
          text(e, tol = 2) { const r = e && e.getBoundingClientRect(); if (!r || !r.width) return ''; const q = ink(e); if (!q) return ''; const v = Math.max(r.left - q.left, q.right - r.right); return v > tol ? `${nm(e)} 의 글이 칸 밖으로 ${v.toFixed(1)}px` : ''; },
          hit(a, c, tol = 2) { if (!a || !c) return ''; const r = a.getBoundingClientRect(), q = c.getBoundingClientRect(), w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); return r.width && q.width && w > tol && h > tol ? `${nm(a)} 과 ${nm(c)} 이 ${Math.round(w)}×${Math.round(h)} 겹침` : ''; },
          // 패 하나: 이름이 백자 안에 있고, 자리 표시와 안 겹친다
          tile(m, t, box) { this.put(m, this.over(t, box)); const a = t.querySelector('.rb'), k = t.querySelector('.mk'); this.put(m, this.over(a, t, .8)); if (k) { this.put(m, this.over(k, t, .8)); this.put(m, this.text(k, 1)); this.put(m, this.hit(a, k, 1)); } },
          page(m) { if (doc.scrollWidth > innerWidth + 1) this.put(m, `옆으로 ${doc.scrollWidth - innerWidth}px`); if (!phone && doc.scrollHeight > innerHeight + 1) this.put(m, `아래로 ${doc.scrollHeight - innerHeight}px`); },
          map(m) {
            const M = $('#map'); $$('#map .hd').forEach(h => $$('.c,.fl', h).forEach(e => this.put(m, this.over(e, h)))); $$('#map .cell').forEach(c => { const t = c.querySelector('.tile'); if (t) this.tile(m, t, c); this.put(m, this.over(c, M)); });
            $$('#map .sea').forEach(s => { const a = s.querySelector('.mr'), r = s.querySelector('.rn'); this.put(m, this.over(a, s)); this.put(m, this.over(r, s)); this.put(m, this.hit(a, r, 1)); this.put(m, this.text(s)); });
          },
          low(m) {
            const L = $('#low'); $$('.pond').forEach(d => { const h = d.querySelector('.pt'), box = d.querySelector('.in'); this.put(m, this.over(d, L)); $$('.c,.fl,em', h).forEach(e => this.put(m, this.over(e, h, 2))); this.put(m, this.text(h)); $$('.tile', box).forEach((t, i, ls) => { this.tile(m, t, d); this.put(m, this.hit(t, h)); if (ls[i + 1]) this.put(m, this.hit(t, ls[i + 1], .8)); }); });
            const g = $('#gate'); if (g) { this.put(m, this.over(g, L)); $$('.gh b,.gh small,.gs', g).forEach(e => { this.put(m, this.over(e, g)); this.put(m, this.text(e)); }); this.put(m, this.hit(g.querySelector('.gh'), g.querySelector('.gs'), 1)); $$('.sl', g).forEach(s => { this.put(m, this.over(s, s.parentElement)); const t = s.querySelector('.tile'); if (t) this.tile(m, t, s); }); }
          },
          tray(m) { const B = $('#tray'); $$('.tile', B).forEach((t, i, ls) => { this.tile(m, t, phone ? t : B); if (ls[i + 1]) this.put(m, this.hit(t, ls[i + 1], .8)); }); if (phone && !flat && B.scrollWidth > B.clientWidth + 1) this.put(m, '내 패가 옆으로 넘침'); },
          bar(m) { const B = $('#bar'), s = $('.say'), d = $('.btns'); this.put(m, this.over(s, B)); this.put(m, this.over(d, B)); this.put(m, this.hit(s, d)); this.put(m, this.text(s)); $$('button', d).forEach((e, i, ls) => { this.put(m, this.over(e, B)); this.put(m, this.text(e, 0)); if (ls[i + 1]) this.put(m, this.hit(e, ls[i + 1], .5)); }); const q = s.querySelector('.cq'), c = s.querySelector('.cm'); if (q && c) { this.put(m, this.over(q, B)); this.put(m, this.over(c, B)); this.put(m, this.hit(q, c)); $$('.w,.src,.nb', q).forEach(e => this.put(m, this.over(e, q))); } this.put(m, this.over(B, $('#desk'))); this.put(m, this.hit(B, $('#tray'))); this.deep = Math.max(this.deep, $('#desk').offsetHeight / innerHeight); this.page(m); },
          hud(m) { const H = $('#hud'), ls = Array.from(H.children).filter(e => e.offsetWidth && !e.classList.contains('sp')); ls.forEach((e, i) => { this.put(m, this.over(e, H)); this.put(m, this.text(e, 1)); if (ls[i + 1]) this.put(m, this.hit(e, ls[i + 1], .5)); }); $$('.ft,.foe', H).forEach(e => this.put(m, this.over(e, $('#hudFoe')))); },
          all(m) { this.map(m); this.low(m); this.tray(m); this.bar(m); this.hud(m); if (!phone) { this.put(m, this.hit($('#map'), $('#low'))); this.put(m, this.hit($('#low'), $('#desk'))); } },
          win(m) { const o = $('#ovBody'), x = $('#ovBox').getBoundingClientRect(); if (o.scrollWidth > o.clientWidth + 1) this.put(m, `창 안이 옆으로 ${o.scrollWidth - o.clientWidth}px`); if (x.bottom > innerHeight + 1 || x.top < -1 || x.right > innerWidth + 1 || x.left < -1) this.put(m, '창이 화면 밖으로'); $$('.ot,.oh,.om,.rxc .hd,.rxc .four,.rxc .mn,.pc,.st,.tabs button,.row button,li,.ln,h2', o).forEach(e => { this.put(m, this.text(e, 1.5)); const r = e.getBoundingClientRect(), v = Math.max(x.left - r.left, r.right - x.right); if (v > 0) this.put(m, `${nm(e)} 이 창 옆으로 ${v.toFixed(1)}px`); }); $$('.tile', o).forEach(t => this.tile(m, t, t)); $$('.om', o).forEach(e => { const k = Array.from(e.children); if (k[1]) this.put(m, this.hit(k[0], k[1], 1)); }); },
        };
      }, { phone, flat });
      // ---------- 여는 창 · 놀이법 · 표 셋 · 묻는 창 ----------
      const wins = await p.evaluate(() => { LT.res = []; let c = 0; const w = m => { LT.win(m); c++; }; w('여는 창'); enter(); openHow(); w('놀이법'); ovClose(); openTable(); ['eum', 'yang', 'rx'].forEach(t => { turnTab(t); w('표 ' + t); }); ovClose(); openQuit(); w('그만'); ovClose(); return { res: LT.res, c }; });
      ok(wins.res.length === 0 && wins.c === 6, `${at} 창: ${[...new Set(wins.res)].slice(0, 5).join(' | ')} (${wins.res.length})`);
      // ---------- 강 · 못 · 내 패: 이 지도의 혈을 모두 한 번씩은 놓아 본다 ----------
      const put = await p.evaluate(() => {
        LT.res = []; let c = 0; const all = T.filter(t => G.S.loc[t.i] !== '').map(t => t.i), L = G.S.loc, view = m => { G.order = all.filter(i => L[i] === 'A'); paint(); LT.all(m); c++; }, set = f => all.forEach(i => { L[i] = f(i); });
        Object.assign(G, { sel: -1, hist: [], gate: { bo: [], sa: [] }, note: null, show: {}, flip: {}, tip: null });
        set(() => 'R'); view('강이 다 참'); G.sel = all[3]; view('놓인 패를 집음'); G.sel = -1; set(i => T[i].c < 2 ? 'R' : 'D'); view('덜 찬 강');
        const most = Math.max(...[0, 1, 2, 3, 4].map(e => all.filter(i => T[i].e === e).length));      // 못 하나에 들 수 있는 가장 많은 패
        for (let k = 1; k <= most; k++) { set(i => all.filter(j => T[j].e === T[i].e).indexOf(i) < k ? 'P' : 'R'); view(`못에 ${k}장씩`); }
        for (let k = 0; k < all.length; k += 4) { set(i => { const q = all.indexOf(i); return q >= k && q < k + 4 ? 'P' : 'D'; }); view('못에 몇 장'); }
        const hands = [7, 9, 13, 18, 22, 24, 27, 33, 40].filter(k => k <= all.length + 8);
        for (const mark of [0, 1]) { G.flip = {}; if (mark) all.forEach(i => { G.flip[i] = 1; }); for (const k of hands) for (let s = 0; s < all.length; s += k) { const w = Array.from({ length: Math.min(k, all.length) }, (_, j) => all[(s + j) % all.length]); set(i => w.includes(i) ? 'A' : 'D'); view(`내 패 ${k}장${mark ? ' 자리 적힘' : ''}`); if (s > 60) break; } }
        G.sel = G.order[0]; view('집음'); G.flip = {}; view('가려진 패를 집음'); G.sel = -1;
        // 수문: 스물네 처방의 네 혈
        if (M().gate) D.rx.forEach(x => { set(i => x.p.includes(i) ? 'K' : 'D'); G.gate = { bo: x.p.slice(0, 2), sa: x.p.slice(2) }; G.S.gates = [{ who: 'B', k: x.k }]; view('수문 ' + rxName(x)); }); G.gate = { bo: [], sa: [] };
        return { res: LT.res, c };
      });
      ok(put.res.length === 0 && put.c > 40, `${at} 놓기: ${[...new Set(put.res)].slice(0, 6).join(' | ')} (${put.res.length} · 장면 ${put.c})`);
      // ---------- 말하는 줄: 혈마다 원문 · 틀린 자리 · 강마다 · 처방마다 ----------
      const say = await p.evaluate(() => {
        LT.res = []; LT.deep = 0; let c = 0; const all = T.filter(t => G.S.loc[t.i] !== '').map(t => t.i); all.forEach(i => { G.S.loc[i] = 'D'; }); all.slice(0, 5).forEach(i => { G.S.loc[i] = 'A'; }); G.order = all.slice(0, 5); G.flip = {}; G.S.gates = []; paint();
        const one = (m, html, cls) => { G.note = { html, cls }; paintBar(chk()); LT.bar(m); c++; }, q2 = (q, tail) => `<span class="cq">${lineHTML(q)}</span><span class="cm">${tail}</span>`;
        all.forEach(i => { const t = T[i]; for (const to of ['R', 'P']) { const q = clause(i, to); one(`${t.ko} ${to}`, q2(q, `<b>${t.ko}</b> ${q.mean}`), 'q'); } const r2 = all.map(j => T[j].r).find(r => r !== t.r); one(t.ko + ' 다른 경', whyNot(i, 'R', { r: r2, c: t.c }), 'warn'); one(t.ko + ' 다른 자리', whyNot(i, 'R', { r: t.r, c: (t.c + 1) % 5 }), 'warn'); one(t.ko + ' 둘 다', whyNot(i, 'R', { r: r2, c: (t.c + 2) % 5 }), 'warn'); one(t.ko + ' 다른 못', whyNot(i, 'P', { e: (t.e + 1) % 5 }), 'warn'); });
        [...new Set(all.map(i => T[i].r))].forEach(r => { one('강 ' + r, seaSay(r), 'q'); });
        if (M().gate) D.rx.forEach(x => { one('수문 ' + rxName(x), gateSay(x, `수문이 열렸다. ${FOE[G.foe]}이 패를 둘 더 떴다.`), 'q'); });
        G.sel = G.order[0]; G.note = null; paintBar(chk()); LT.bar('집은 뒤의 말'); G.sel = -1; return { res: LT.res, c, deep: LT.deep };
      });
      ok(say.res.length === 0 && say.c > 150, `${at} 말: ${[...new Set(say.res)].slice(0, 6).join(' | ')} (${say.res.length} · 말 ${say.c})`);
      if (phone) ok(say.deep < (flat ? .5 : .47), `${at} 밑에 붙은 자리가 화면의 ${Math.round(say.deep * 100)}% 를 덮는다`);
      // ---------- 한 판을 끝까지: 상대의 수 · 훈수 · 수문이 열린 뒤 · 끝 창 ----------
      const play = await p.evaluate(async () => {
        LT.res = []; let turns = 0; const calm = async () => { for (let n = 0; n < 900 && (G.busy || (G.turn !== 'A' && !G.ended)); n++) await new Promise(r => setTimeout(r, 2)); };
        for (const seed of [3, 8]) {
          start(G.map, seed); LT.win('여는 창'); enter(); await calm(); LT.all('첫 차례');
          for (let t = 0; t < 60 && !G.ended; t++) {
            const mv = MG.best(G.S.loc, 'A', G.map, false); if (t % 5 === 1) { advise(); LT.all('훈수'); }
            if (!mv) drawOne(); else { for (const m of mv.moves) { pick(m.i); if (t < 4) LT.bar('집음'); put(m.i, m.to, m.to === 'R' ? { r: T[m.i].r, c: T[m.i].c } : { e: T[m.i].e }); if (t < 6) LT.all('놓음'); } endTurn(); }
            await calm(); if (!G.ended) LT.all(`${t + 2}차례`); turns++;
          }
          for (let n = 0; n < 900 && !(G.ovId === 'end' && !G.busy); n++) await new Promise(r => setTimeout(r, 2)); LT.win('끝 창'); ACT.home();
        }
        return { res: LT.res, turns };
      });
      ok(play.res.length === 0 && play.turns >= 10, `${at} 끝까지: ${[...new Set(play.res)].slice(0, 6).join(' | ')} (${play.res.length} · 차례 ${play.turns})`);
      ok(errs.length === 0, `${at} 오류 없음 ` + errs.slice(0, 2).join(' | '));
    }
    await ctx.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await work(jobs.shift()); }));      // 한 번에 네 창씩
  await b.close();
  console.log(bad.length ? `lines 실패 ${bad.length}개 / 확인 ${n}개` : `lines ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
