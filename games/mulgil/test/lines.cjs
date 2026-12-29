// 예순 혈이 바닥의 어느 묶음 · 수문 · 내 패에 놓이든, 놀이가 하는 말이 무엇이든 여러 창에서 넘치거나 잘리거나 겹치는 곳이 없는지 잰다.   node test/lines.cjs [창 이름의 일부]
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 40) console.log('  ✗ ' + msg); } };
(async () => {
  const b = await chromium.launch(), only = process.argv[2];
  const jobs = [['1024×700', { viewport: { width: 1024, height: 700 } }], ['1512×860', { viewport: { width: 1512, height: 860 } }], ['낮은 창 1200×609', { viewport: { width: 1200, height: 609 } }], ['좁은 창 861×900', { viewport: { width: 861, height: 900 } }], ['휴대폰', { ...devices['iPhone 14'] }], ['작은 휴대폰', { ...devices['iPhone SE (3rd gen)'] }], ['아주 작은 휴대폰', { ...devices['iPhone SE'] }], ['눕힌 휴대폰', { ...devices['iPhone 14 landscape'] }], ['눕힌 작은 휴대폰', { viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true }], ['눕힌 큰 휴대폰', { viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true }], ['휴대폰만큼 좁힌 창 400×800', { viewport: { width: 400, height: 800 } }]].filter(j => !only || j[0].includes(only));
  const work = async ([label, opt]) => {
    const phone = /휴대폰/.test(label), flat = /눕힌/.test(label), ctx = await b.newContext(opt), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.setDefaultTimeout(20000);
    let tools;
    for (const map of ['eum', 'yang', 'dul', 'mun']) {
      const at = `[${label} · ${map}]`; await p.goto('file://' + PAGE + `?fast=1&seed=5&go=${map}`); await p.evaluate(() => document.fonts.ready);
      tools = () => p.evaluate(({ phone, flat }) => {
        // 재는 연장. 자리는 화면에 그려진 네모로, 글이 든 칸은 그 안의 글자 네모로 잰다
        const nm = e => (e.getAttribute('class') || e.id || e.tagName) + '「' + e.textContent.trim().slice(0, 9) + '」', $ = s => document.querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s)), doc = document.documentElement;
        const ink = e => { const r = document.createRange(); r.selectNodeContents(e); const q = Array.from(r.getClientRects()).filter(x => x.width && x.height); return q.length ? { left: Math.min(...q.map(x => x.left)), right: Math.max(...q.map(x => x.right)), top: Math.min(...q.map(x => x.top)), bottom: Math.max(...q.map(x => x.bottom)) } : null; };
        window.LT = {
          res: [], deep: 0, loose: false, put(m, v) { if (v) this.res.push(m + ' ' + v); },
          over(e, box, tol = 1.5) { if (!e || !box) return ''; const r = e.getBoundingClientRect(), q = box.getBoundingClientRect(); if (!r.width || !q.width) return ''; const v = Math.max(q.top - r.top, r.bottom - q.bottom, q.left - r.left, r.right - q.right); return v > tol ? `${nm(e)} 이 ${box.id || box.className} 밖으로 ${v.toFixed(1)}px` : ''; },
          text(e, tol = 2) { const r = e && e.getBoundingClientRect(); if (!r || !r.width) return ''; const q = ink(e); if (!q) return ''; const v = Math.max(r.left - q.left, q.right - r.right); return v > tol ? `${nm(e)} 의 글이 칸 밖으로 ${v.toFixed(1)}px` : ''; },
          hit(a, c, tol = 2) { if (!a || !c) return ''; const r = a.getBoundingClientRect(), q = c.getBoundingClientRect(), w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); return r.width && q.width && w > tol && h > tol ? `${nm(a)} 과 ${nm(c)} 이 ${Math.round(w)}×${Math.round(h)} 겹침` : ''; },
          // 패 하나: 이름이 백자 안에 있고, 자리 표시와 안 겹친다
          tile(m, t, box) { this.put(m, this.over(t, box)); const a = t.querySelector('.rb'), k = t.querySelector('.mk'); this.put(m, this.over(a, t, .8)); if (k) { this.put(m, this.over(k, t, .8)); this.put(m, this.text(k, 1)); this.put(m, this.hit(a, k, 1)); } },
          page(m) { if (doc.scrollWidth > innerWidth + 1) this.put(m, `옆으로 ${doc.scrollWidth - innerWidth}px`); if (!phone && doc.scrollHeight > innerHeight + 1) this.put(m, `아래로 ${doc.scrollHeight - innerHeight}px`); },
          // 바닥: 묶음마다 머리 · 패 · 꼬리표가 묶음 안에 있고, 패끼리 · 묶음끼리 안 겹친다. 묶음과 빈 바닥 · 수문은 바닥 칸 안에 있다
          table(m) {
            const B0 = $('#table'), ms = $$('#table .meld'), B = this.loose && B0.scrollHeight > B0.clientHeight + 1 ? null : B0; ms.forEach((d, k) => { this.put(m, this.over(d, B)); const h = d.querySelector('.mh'), tag = d.querySelector('.ms'), memo = d.querySelector('.memo'); this.put(m, this.over(h, d)); $$('.c,.fl,small', h).forEach(e => this.put(m, this.over(e, h, 2))); this.put(m, this.over(tag, B)); this.put(m, this.text(tag, 1)); this.put(m, this.hit(h, tag, 1)); ms.forEach(o => { if (o !== d) this.put(m, this.hit(tag, o, 1)); }); if (memo) { this.put(m, this.over(memo, d)); this.put(m, this.text(memo, 1.5)); }
              $$('.tile', d).forEach((t, i, ls) => { if (t.dataset.i) this.tile(m, t, d); else { this.put(m, this.over(t, d)); this.put(m, this.text(t, 1)); } this.put(m, this.hit(t, h, 1)); $$('.rb,.mk', t).forEach(e => this.put(m, this.hit(e, tag, 1))); if (memo) this.put(m, this.hit(t, memo, 1)); if (ls[i + 1]) this.put(m, this.hit(t, ls[i + 1], .8)); }); if (ms[k + 1]) this.put(m, this.hit(d, ms[k + 1], 1)); });
            if (!phone && !this.loose && B0.scrollHeight > B0.clientHeight + 1) this.put(m, `바닥이 칸을 ${B0.scrollHeight - B0.clientHeight}px 넘침(${ms.length}묶음 · ${B0.className})`);
            const nw = $('#table .newm'); this.put(m, this.over(nw, B)); this.put(m, this.text(nw, 1)); ms.forEach(d => this.put(m, this.hit(d, nw, 1))); const none = $('#table > .none'); if (none) { this.put(m, this.over(none, B)); this.put(m, this.text(none, 1)); }
            const g = $('#gate'); if (g) { this.put(m, this.over(g, B)); ms.forEach(d => this.put(m, this.hit(d, g, 1))); this.put(m, this.hit(nw, g, 1)); $$('.gh b,.gh small,.gs', g).forEach(e => { this.put(m, this.over(e, g)); this.put(m, this.text(e)); }); this.put(m, this.hit(g.querySelector('.gh'), g.querySelector('.gs'), 1)); $$('.sl', g).forEach(s => { this.put(m, this.over(s, s.parentElement)); const t = s.querySelector('.tile'); if (t) this.tile(m, t, s); }); }
          },
          tray(m) { const B = $('#tray'); $$('.tile', B).forEach((t, i, ls) => { this.tile(m, t, phone ? t : B); if (ls[i + 1]) this.put(m, this.hit(t, ls[i + 1], .8)); }); if (phone && !flat && B.scrollWidth > B.clientWidth + 1) this.put(m, '내 패가 옆으로 넘침'); },
          bar(m) { const B = $('#bar'), s = $('.say'), d = $('.btns'); $$('.bl,.br', d).forEach(g => { const ys = $$('button', g).map(e => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2; }); if (ys.length && Math.max(...ys) - Math.min(...ys) > 8) this.put(m, `단추 줄이 접힘(${g.className})`); }); this.put(m, this.over(s, B)); this.put(m, this.over(d, B)); this.put(m, this.hit(s, d)); this.put(m, this.text(s)); $$('button', d).forEach((e, i, ls) => { this.put(m, this.over(e, B)); this.put(m, this.text(e, 0)); if (ls[i + 1]) this.put(m, this.hit(e, ls[i + 1], .5)); }); const q = s.querySelector('.cq'), c = s.querySelector('.cm'); if (q && c) { this.put(m, this.over(q, B)); this.put(m, this.over(c, B)); this.put(m, this.hit(q, c)); $$('.w,.src,.nb', q).forEach(e => this.put(m, this.over(e, q))); } this.put(m, this.over(B, $('#desk'))); this.put(m, this.hit(B, $('#tray'))); this.deep = Math.max(this.deep, $('#desk').offsetHeight / innerHeight); this.page(m); },
          hud(m) { const H = $('#hud'), ls = Array.from(H.children).filter(e => e.offsetWidth && !e.classList.contains('sp')); ls.forEach((e, i) => { this.put(m, this.over(e, H)); this.put(m, this.text(e, 1)); if (ls[i + 1]) this.put(m, this.hit(e, ls[i + 1], .5)); }); $$('.ft,.foe', H).forEach(e => this.put(m, this.over(e, $('#hudFoe')))); },
          all(m) { this.page(m); this.table(m); this.tray(m); this.bar(m); this.hud(m); if (!phone) { this.put(m, this.hit($('#table'), $('#desk'))); this.put(m, this.hit($('#hud'), $('#table'))); } },
          win(m) { const o = $('#ovBody'), x = $('#ovBox').getBoundingClientRect(); if (o.scrollWidth > o.clientWidth + 1) this.put(m, `창 안이 옆으로 ${o.scrollWidth - o.clientWidth}px`); if (x.bottom > innerHeight + 1 || x.top < -1 || x.right > innerWidth + 1 || x.left < -1) this.put(m, '창이 화면 밖으로'); $$('.ot,.oh,.om,.rxc .hd,.rxc .four,.rxc .mn,.pc,.st,.tabs button,.row button,li,.ln,h2', o).forEach(e => { this.put(m, this.text(e, 1.5)); const r = e.getBoundingClientRect(), v = Math.max(x.left - r.left, r.right - x.right); if (v > 0) this.put(m, `${nm(e)} 이 창 옆으로 ${v.toFixed(1)}px`); }); $$('.tile', o).forEach(t => this.tile(m, t, t)); $$('.om', o).forEach(e => { const k = Array.from(e.children); if (k[1]) this.put(m, this.hit(k[0], k[1], 1)); }); },
        };
      }, { phone, flat }); await tools();
      // ---------- 여는 창 · 놀이법 · 표 셋 · 묻는 창 ----------
      const wins = await p.evaluate(() => { LT.res = []; let c = 0; const w = m => { LT.win(m); c++; }; w('여는 창'); enter(); openHow(); w('놀이법'); ovClose(); openTable(); ['eum', 'yang', 'rx'].forEach(t => { turnTab(t); w('지도 ' + t); }); ovClose(); openQuit(); w('그만'); ovClose(); return { res: LT.res, c }; });
      ok(wins.res.length === 0 && wins.c === 6, `${at} 창: ${[...new Set(wins.res)].slice(0, 5).join(' | ')} (${wins.res.length})`);
      // ---------- 바닥의 묶음 · 내 패: 이 판의 혈을 모두 한 번씩은 놓아 본다 ----------
      const put = await p.evaluate(() => {
        LT.res = []; LT.loose = true; let c = 0, id = 5000; const all = T.filter(t => G.S.loc[t.i] !== '').map(t => t.i), L = G.S.loc, rows = [...new Set(all.map(i => T[i].r))], els = [0, 1, 2, 3, 4];
        // 묶음들을 놓고(나머지는 쌓인 패로) 그린 뒤 잰다
        const lay = (m, melds, handN) => { all.forEach(i => { L[i] = 'D'; }); G.melds = melds.filter(t => t.length).map(t => ({ id: ++id, t })); syncLoc(); const rest = all.filter(i => L[i] === 'D'); G.order = rest.slice(0, handN === undefined ? 9 : handN); G.order.forEach(i => { L[i] = 'A'; }); G.start = G.order.slice(); paint(); LT.all(m); c++; };
        Object.assign(G, { sel: -1, hist: [], gate: { bo: [], sa: [] }, note: null, show: {}, flip: {}, tip: null, touch: null, replay: null, memo: null, dim: null });
        const river = (r, a, b) => all.filter(i => T[i].r === r && T[i].c >= a && T[i].c < b), pond = (e, k, skip) => all.filter(i => T[i].e === e).slice(skip || 0, (skip || 0) + k);
        lay('강이 다 참', rows.map(r => river(r, 0, 5))); G.sel = G.melds[0].t[2]; paint(); LT.all('놓인 패를 집음'); c++; G.sel = -1;
        lay('덜 찬 강', rows.map(r => river(r, 0, 2))); lay('끊긴 강', rows.map(r => river(r, 0, 5).filter(i => T[i].c !== 2))); lay('석 장짜리 강', rows.map(r => river(r, 1, 4))); lay('한 장씩', all.slice(0, 14).map(i => [i]), 0);
        const most = Math.max(...els.map(e => all.filter(i => T[i].e === e).length));      // 못 하나에 들 수 있는 가장 많은 패
        for (let k = 1; k <= most; k++) lay(`못에 ${k}장씩`, els.map(e => pond(e, k)), 7);
        lay('강과 못이 섞임', rows.slice(0, Math.ceil(rows.length / 2)).map(r => river(r, 0, 3)).concat(els.map(e => all.filter(i => T[i].e === e && rows.indexOf(T[i].r) >= Math.ceil(rows.length / 2)))));
        lay('같은 오행의 못 둘 · 같은 경의 강 둘', els.flatMap(e => [pond(e, 2), pond(e, 2, 2)]).concat(rows.slice(0, 2).flatMap(r => [])), 5);
        // 차례 도중: 묶음이 가장 많을 때(강마다 하나 + 못마다 하나 + 떼어 놓은 한 장들)
        { const used = {}, ms = rows.map(r => river(r, 0, 3)); ms.flat().forEach(i => { used[i] = 1; }); els.forEach(e => { const t = all.filter(i => T[i].e === e && !used[i]).slice(0, 3); t.forEach(i => { used[i] = 1; }); ms.push(t); }); const single = all.filter(i => !used[i]).slice(0, 4); lay('묶음이 가장 많을 때', ms.concat(single.map(i => [i])), 6); }
        // 상대가 건드린 패의 테 · 떠난 자리의 윤곽 · 끝난 뒤의 쪽지 · 짚어 준 묶음 · 다시 보는 동안 흐린 묶음
        { lay('강 넷', rows.slice(0, 4).map(r => river(r, 0, 4)).concat([pond(3, 4).filter(i => rows.slice(0, 4).indexOf(T[i].r) < 0)])); const a = G.melds[0], b = G.melds[1]; G.touch = { [a.t[0]]: { from: b.id }, [a.t[1]]: { from: b.id }, [b.t[0]]: { from: a.id } }; paint(); LT.all('상대가 건드린 패'); c++; G.touch = null; G.memo = { [a.id]: HN.annot('陰經의 經金 두 장, 陽經의 井金 두 장'), [b.id]: HN.annot('肺經의 兪 · 經 · 合') }; paint(); LT.all('묶음 밑의 쪽지'); c++; G.memo = null; G.tip = { on: { [a.t[0]]: 'P' }, rx: null, meld: b.id }; paint(); LT.all('짚어 준 묶음'); c++; G.tip = null; G.dim = { [a.id]: 1 }; paint(); LT.all('다시 보는 동안'); c++; G.dim = null; }
        const hands = [7, 9, 10, 13, 14, 18, 22, 24, 27, 33, 40].filter(k => k <= all.length);
        for (const mark of [0, 1]) { G.flip = {}; if (mark) all.forEach(i => { G.flip[i] = 1; }); for (const k of hands) for (let s = 0; s < all.length; s += k) { const w = Array.from({ length: Math.min(k, all.length) }, (_, j) => all[(s + j) % all.length]); all.forEach(i => { L[i] = w.includes(i) ? 'A' : 'D'; }); G.melds = []; G.order = all.filter(i => L[i] === 'A'); paint(); LT.all(`내 패 ${k}장${mark ? ' 자리 적힘' : ''}`); c++; if (s > 60) break; } }
        G.sel = G.order[0]; paint(); LT.all('집음'); c++; G.flip = {}; paint(); LT.all('가려진 패를 집음'); c++; G.sel = -1;
        // 수문: 스물네 처방의 네 혈
        if (M().gate) D.rx.forEach(x => { all.forEach(i => { L[i] = x.p.includes(i) ? 'K' : 'D'; }); G.melds = rows.slice(0, 3).map(r => ({ id: ++id, t: river(r, 0, 5).filter(i => !x.p.includes(i)).slice(0, 3) })).filter(m => m.t.length); syncLoc(); G.order = []; G.gate = { bo: x.p.slice(0, 2), sa: x.p.slice(2) }; G.S.gates = [{ who: 'B', k: x.k }]; paint(); LT.all('수문 ' + rxName(x)); c++; }); G.gate = { bo: [], sa: [] };
        return { res: LT.res, c };
      });
      ok(put.res.length === 0 && put.c > 40, `${at} 놓기: ${[...new Set(put.res)].slice(0, 6).join(' | ')} (${put.res.length} · 장면 ${put.c})`);
      // ---------- 말하는 줄: 혈마다 원문 · 안 붙는 묶음 · 강마다 · 처방마다 · 덜 된 묶음 ----------
      const say = await p.evaluate(() => {
        LT.res = []; LT.loose = true; LT.deep = 0; let c = 0, id = 7000; const all = T.filter(t => G.S.loc[t.i] !== '').map(t => t.i), L = G.S.loc; all.forEach(i => { L[i] = 'D'; }); G.melds = []; all.slice(0, 5).forEach(i => { L[i] = 'A'; }); G.order = all.slice(0, 5); G.start = G.order.slice(); G.flip = {}; G.S.gates = []; G.hist = []; paint();
        const one = (m, html, cls) => { G.note = { html, cls }; paintBar(chk()); LT.bar(m); c++; }, q2 = (q, tail) => `<span class="cq">${lineHTML(q)}</span><span class="cm">${tail}</span>`, said = () => document.querySelector('.say').innerHTML;
        all.forEach(i => { const t = T[i]; for (const to of ['R', 'P']) { const q = clause(i, to); one(`${t.ko} ${to}`, q2(q, `<b>${t.ko}</b> ${q.mean}`), 'q'); } });
        // 안 붙는 묶음: 강 · 못 · 한 장짜리에 대 본다(말은 놀이가 하는 그대로)
        all.forEach((i, k) => { const t = T[i], o = all.filter(j => T[j].r !== t.r && T[j].e !== t.e), a = o[k % o.length], rv = all.filter(j => T[j].r === T[a].r).slice(0, 3), pd = all.filter(j => T[j].e === T[a].e && j !== i).slice(0, 3);
          for (const [nm, tt] of [['강', rv], ['못', pd], ['한 장', [a]]]) { const m = { id: ++id, t: tt }; G.melds = [m]; G.note = null; miss(i, m); if (!/안 붙는다/.test(said())) LT.put(t.ko, '안 붙는다는 말이 없다'); LT.bar(`${t.ko} 안 붙는 ${nm}`); c++; } });
        G.melds = []; G.miss = 0; G.bad = {}; G.flip = {}; G.note = null; all.forEach(i => { if (L[i] !== 'A') L[i] = 'D'; });
        [...new Set(all.map(i => T[i].r))].forEach(r => { one('강 ' + r, seaSay(r), 'q'); });
        if (M().gate) D.rx.forEach(x => { one('수문 ' + rxName(x), gateSay(x, `수문이 열렸다. ${FOE[G.foe]}이 패를 둘 더 떴다.`), 'q'); });
        // 덜 된 묶음을 늘어놓는 말 · 바닥의 패를 손으로 못 가져온다는 말
        { const rows = [...new Set(all.map(i => T[i].r))]; G.melds = rows.slice(0, 4).map((r, k) => ({ id: ++id, t: all.filter(i => T[i].r === r && L[i] !== 'A').slice(0, 2) })).concat([{ id: ++id, t: all.filter(i => L[i] !== 'A' && T[i].e === 2).slice(-2) }]).filter(m => m.t.length); syncLoc(); G.note = null; paint(); LT.all('덜 된 묶음 여럿'); c++; const x = G.melds[0].t[0]; G.start = []; G.sel = x; toHand(x); LT.bar('손으로 못 가져온다'); c++; G.sel = -1; G.note = null; }
        G.melds = []; all.forEach(i => { if (L[i] !== 'A') L[i] = 'D'; }); G.start = G.order.slice(); paint();
        G.sel = G.order[0]; G.note = null; paintBar(chk()); LT.bar('집은 뒤의 말'); G.sel = -1; return { res: LT.res, c, deep: LT.deep };
      });
      ok(say.res.length === 0 && say.c > 150, `${at} 말: ${[...new Set(say.res)].slice(0, 6).join(' | ')} (${say.res.length} · 말 ${say.c})`);
      if (phone) ok(say.deep < (flat ? .5 : .47), `${at} 밑에 붙은 자리가 화면의 ${Math.round(say.deep * 100)}% 를 덮는다`);
      // ---------- 한 판을 끝까지: 상대의 수 · 힌트 뒤 · 수문이 열린 뒤 · 끝 창 ----------
      const play = await p.evaluate(async () => {
        LT.res = []; LT.loose = false; let turns = 0; const peep = async () => { hint(); SH.stop(); for (let n = 0; n < 900 && SH.on; n++) await new Promise(r => setTimeout(r, 2)); }; const calm = async () => { for (let n = 0; n < 900 && (G.busy || (G.turn !== 'A' && !G.ended)); n++) await new Promise(r => setTimeout(r, 2)); };
        for (const seed of [3, 8]) {
          start(G.map, seed); LT.win('여는 창'); enter(); await calm(); LT.all('첫 차례');
          for (let t = 0; t < 60 && !G.ended; t++) {
            const mv = MG.best(G.S.loc, 'A', G.map, false); if (t % 5 === 1) { await peep(); LT.all('힌트 뒤'); }
            if (!mv) drawOne(); else { mv.moves.forEach((m, k) => { const i = m.i, own = meldOf(i); if (own && kindOf(own.t) === m.to) return; const rest = mv.moves.slice(k + 1).map(q => q.i), fit = x => x.t.indexOf(i) < 0 && x.t.every(j => m.to === 'R' ? T[j].r === T[i].r : T[j].e === T[i].e), x = G.melds.find(x => fit(x) && kindOf(x.t) === m.to) || G.melds.find(x => fit(x) && x.t.length === 1 && rest.indexOf(x.t[0]) < 0); if (!x && own && own.t.length === 1) return; pick(i); if (t < 4) LT.all('집음'); join(i, x ? x.id : -1); if (t < 8) LT.all('놓음'); }); if (!allOk()) LT.put('끝까지', '덜 된 묶음이 남았다'); endTurn(); }
            await calm(); if (!G.ended) { LT.all(`${t + 2}차례`); if (G.replay && t % 3 === 0) { const pr = replay(); JU.rush = true; await pr; LT.all('다시 본 뒤'); } } turns++;
          }
          for (let n = 0; n < 900 && !(G.ovId === 'end' && !G.busy); n++) await new Promise(r => setTimeout(r, 2)); LT.win('끝 창'); ACT.home();
        }
        return { res: LT.res, turns };
      });
      ok(play.res.length === 0 && play.turns >= 10, `${at} 끝까지: ${[...new Set(play.res)].slice(0, 6).join(' | ')} (${play.res.length} · 차례 ${play.turns})`);
      ok(errs.length === 0, `${at} 오류 없음 ` + errs.slice(0, 2).join(' | '));
    }
    // ---------- 연습 둘 · 도전: 도움말 · 다 된 뒤 · 끝 창 ----------
    { const at = `[${label} · 연습]`; await p.goto('file://' + PAGE + '?fast=1&prac=1'); await p.evaluate(() => document.fonts.ready); await tools();
      const r = await p.evaluate(async () => {
        LT.res = []; let c = 0; const peep = async () => { hint(); SH.stop(); for (let n = 0; n < 900 && SH.on; n++) await new Promise(r => setTimeout(r, 2)); }; const see = m => { LT.all(m); c++; }, by = h => T.find(t => t.han === h).i, end = async () => { for (let n = 0; n < 900 && !(G.ovId === 'end' && !G.busy); n++) await new Promise(r => setTimeout(r, 2)); LT.win('끝 창'); c++; };
        see('연습 1'); await peep(); see('연습 1 힌트 뒤'); join(by('經渠'), -1); see('한 장 빌림'); join(by('曲泉'), meldOf(by('經渠')).id); see('안 붙음'); for (const h of ['商丘', '關衝', '商陽']) { join(by(h), meldOf(by('經渠')).id); see(h); } endTurn(); await end(); document.getElementById('ov').hidden = true; see('연습 1 끝난 바닥');
        practice(2); see('연습 2'); await peep(); see('연습 2 힌트 뒤'); join(by('太淵'), -1); join(by('尺澤'), meldOf(by('太淵')).id); see('가운데가 끊김'); join(by('經渠'), meldOf(by('太淵')).id); see('다 됨'); endTurn(); await end(); document.getElementById('ov').hidden = true; see('연습 2 끝난 바닥');
        for (const seed of [5, 77, 4242]) { challenge(seed); see('도전 ' + seed); await peep(); see('도전 힌트 뒤'); const b = MG.best(G.S.loc, 'A', 'dul', false); resetTurn(); b.moves.forEach((m, k) => { const i = m.i, own = meldOf(i); if (own && kindOf(own.t) === m.to) return; const rest = b.moves.slice(k + 1).map(q => q.i), fit = x => x.t.indexOf(i) < 0 && x.t.every(j => m.to === 'R' ? T[j].r === T[i].r : T[j].e === T[i].e), x = G.melds.find(x => fit(x) && kindOf(x.t) === m.to) || G.melds.find(x => fit(x) && x.t.length === 1 && rest.indexOf(x.t[0]) < 0); if (!x && own && own.t.length === 1) return; join(i, x ? x.id : -1); see('도전 옮김'); }); endTurn(); await end(); ACT.home(); }
        return { res: LT.res, c };
      });
      ok(r.res.length === 0 && r.c > 25, `${at} ${[...new Set(r.res)].slice(0, 6).join(' | ')} (${r.res.length} · 장면 ${r.c})`); ok(errs.length === 0, `${at} 오류 없음 ` + errs.slice(0, 2).join(' | ')); }
    await ctx.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await work(jobs.shift()); }));      // 한 번에 네 창씩
  await b.close();
  console.log(bad.length ? `lines 실패 ${bad.length}개 / 확인 ${n}개` : `lines ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
