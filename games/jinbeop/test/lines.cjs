// 스물네 처방과 네 밤을 놓일 수 있는 자리마다 놓아 보고, 넘치거나 잘리거나 겹치는 곳이 없는지 잰다.   node test/lines.cjs
//   판의 칸(혈 이름 · 깃발 · 사기) · 처방을 고른 책상 · 이름 고르기 책상 · 처방을 놓은 뒤의 책상 · 경고 줄
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const PAGE = process.env.PAGE || ['../dist/index.html', '../index.html'].map(p => path.resolve(__dirname, p)).find(p => fs.existsSync(p));
let n = 0; const bad = [];
const ok = (c, msg) => { n++; if (!c) { bad.push(msg); if (bad.length < 40) console.log('  ✗ ' + msg); } };
(async () => {
  const b = await chromium.launch();
  const jobs = [['1024×700', { viewport: { width: 1024, height: 700 } }], ['1512×860', { viewport: { width: 1512, height: 860 } }], ['낮은 창 1200×609', { viewport: { width: 1200, height: 609 } }], ['좁은 창 861×900', { viewport: { width: 861, height: 900 } }], ['휴대폰', { ...devices['iPhone 14'] }], ['작은 휴대폰', { ...devices['iPhone SE (3rd gen)'] }], ['아주 작은 휴대폰', { ...devices['iPhone SE'] }], ['눕힌 휴대폰', { ...devices['iPhone 14 landscape'] }]];
  const work = async ([label, opt]) => {
    const phone = /휴대폰/.test(label), tall = phone && label !== '눕힌 휴대폰', ctx = await b.newContext(opt), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e))); p.setDefaultTimeout(20000);
    for (const [night, dan] of [['yin', 1], ['yang', 1], ['pc', 2], ['te', 2], ['te', 1]]) {
      await p.goto('file://' + PAGE + `?fast=1&seed=5&go=${night}&dan=${dan}`); await p.click('[data-act="enter"]'); await p.evaluate(() => document.fonts.ready);
      const out = await p.evaluate(({ dan, slack }) => {
        const { G, SJ, D, choose } = window.JINBEOP, S = G.S, $ = id => document.getElementById(id), res = [], put = (m, v) => { if (v) res.push(m + ' ' + v); };
        const nm = e => e.getAttribute('class') || e.id || e.tagName, over = (e, box) => { const r = e.getBoundingClientRect(), q = box.getBoundingClientRect(), v = Math.round(Math.max(q.top - r.top, r.bottom - q.bottom, q.left - r.left, r.right - q.right)); return r.width && v > 1 ? `${nm(e)} 이 ${nm(box)} 밖으로 ${v}px` : ''; };
        const hit = (a, b) => { if (!a || !b) return ''; const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(), w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); return w > slack + .5 && h > slack + .5 ? `${nm(a)} 과 ${nm(b)} 이 ${Math.round(w)}×${Math.round(h)} 겹침` : ''; };
        const desk = $('desk'), spill = m => { put(m + ': 책상', desk.scrollHeight - desk.clientHeight > 1 && getComputedStyle(desk).overflowY !== 'auto' ? `아래로 ${desk.scrollHeight - desk.clientHeight}px 넘침` : ''); desk.querySelectorAll('.dk').forEach(k => { put(m, over(k, desk)); k.querySelectorAll('h2,.btns,.tipline,.warn,.ok,.rxc,.slots,.tray,.shape,.qt,.name').forEach(e => put(m, over(e, k))); }); };
        document.querySelectorAll('#hud button, #hud .lp, #hud .gy').forEach(e => put('밤 줄', over(e, $('hud'))));
        // 판: 이름이 칸 안에 · 깃발과 안 겹침 · 머리글이 칸 안에
        document.querySelectorAll('.cell').forEach(c => { const e = c.querySelector('.nm'); if (dan === 1) { put(e.textContent, over(e, c)); put(e.textContent, hit(e, c.querySelector('.bn'))); } }); document.querySelectorAll('.ch').forEach(c => c.querySelectorAll('.c').forEach(e => put('머리', over(e, c)))); document.querySelectorAll('.org').forEach(o => { put('장부', over(o.querySelector('.onm'), o)); put('장부', hit(o.querySelector('.onm'), o.querySelector('.gz'))); });
        // 모든 칸에 사기를 놓아 본다: 가는 곳 이름표가 칸 안에 있고 혈 이름을 안 가린다
        const keep = S.foes, mk = S.marks; S.marks = [];
        for (const go of [2, 1]) { S.foes = []; let id = 500; S.rows.forEach((_, r) => { for (let c = 0; c < 5; c++) S.foes.push({ id: id++, kind: (r + c) % 2 ? 1 : -1, hp: 2, go, r, c }); }); G.pre = null; paint(); document.querySelectorAll('.tok').forEach(t => { const c = document.querySelector(`[data-cell="${+t.style.gridRow - 2},${+t.style.gridColumn - 2}"]`), e = c.querySelector('.nm'); ['.nx', '.fo', '.hp'].forEach(q => put(e.textContent + ' 칸', over(t.querySelector(q), c))); if (dan === 1) { put(e.textContent + ' 칸', hit(t.querySelector('.nx'), e)); put(e.textContent + ' 칸', hit(t.querySelector('.hp'), e)); } }); }
        desk_: { S.foes = S.rows.map((_, r) => ({ id: 700 + r, kind: 1, hp: 1, go: 2, r, c: 0 })); S.g = S.rows.map(() => 1); paint(); window.__desk = 1; } S.foes = keep; S.marks = mk; S.g = S.rows.map(() => 0); paint();
        return res;
      }, { dan, slack: phone ? 3 : 1 });
      ok(out.length === 0, `[${label} · ${night}${dan}] 판: ${out.slice(0, 4).join(' | ')} (${out.length})`);
      // 처방마다 책상
      const desk = await p.evaluate(async ({ dan }) => {
        const { G, D, choose } = window.JINBEOP, S = G.S, $ = id => document.getElementById(id), res = [], el = $('desk');
        const over = (e, box) => { const r = e.getBoundingClientRect(), q = box.getBoundingClientRect(), v = Math.max(getComputedStyle(el).overflowY === 'auto' ? 0 : Math.max(q.top - r.top, r.bottom - q.bottom), q.left - r.left, r.right - q.right); return r.width && Math.round(v) > 1 ? `${e.getAttribute('class') || e.tagName} ${Math.round(v)}px` : ''; };
        const look = m => { const bits = []; el.querySelectorAll('.dk').forEach(k => { bits.push(over(k, el)); k.querySelectorAll('h2,.btns,.btns button,.tipline,.warn,.ok,.fore,.todo,.coach,.rxc,.slots,.sl,.tray,.shape,.qt,.name,.hd,.pt,.mn').forEach(e => bits.push(over(e, k))); }); const b = bits.filter(Boolean); if (b.length) res.push(m + ': ' + b.slice(0, 3).join(' · ')); return b.length; };
        let i = 0, low = 0; for (let r = 0; r < S.rows.length; r++) for (const g of [1, -1]) {
          const name = D.mer[S.rows[r]].ko + (g > 0 ? ' 정격' : ' 승격'); G.pre = { r, g }; paint(); desk(); look(name + ' 대어 봄'); G.pre = null; choose(r, g); if (!G.aim) { res.push('못 고름 ' + name); continue; } G.aim.help = true; paint(); desk(); look(name + ' 고름'); el.querySelectorAll(dan === 2 ? '.name' : '.sl').forEach(e => { low = Math.max(low, Math.round(e.getBoundingClientRect().bottom - innerHeight)); });
          G.aim.cs.forEach((c, k) => { G.aim.put[k] = { pt: c.pt, ok: true }; G.aim.taps = k + 1; }); G.aim.taps = 3; desk(); look(name + ' 침 셋'); G.aim.taps = 4; G.aim.hit = [1, 1, 1, 1]; paint(); desk(); look(name + ' 진 확정 앞'); G.aim.hit = [1, 0, 1, 0]; paint(); desk(); look(name + ' 헛침이 섞인 진 확정 앞');
          G.aim = null; G.last = { m: S.rows[r], g, hit: [1, 0, 1, 1], res: true }; paint(); desk(); look(name + ' 놓은 뒤'); i++;
        }
        // 힌트를 본 뒤의 한 줄
        G.last = null; JINBEOP.hint(); SH.stop(); for (let n = 0; n < 900 && SH.on; n++) await new Promise(r => setTimeout(r, 2)); if (!G.tip) res.push('힌트가 남긴 말이 없다'); look('힌트 뒤'); G.tip = null;
        // 경고 줄이 가장 길 때
        G.last = null; S.g = S.rows.map(() => 1); S.foes.forEach(f => { f.kind = 1; }); S.rows.forEach((_, r) => S.foes.push({ id: 800 + r, kind: 1, hp: 1, go: 2, r, c: 0 })); paint(); desk(); look('모두 위험할 때');
        return { res, i, low, page: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] };
      }, { dan });
      ok(desk.res.length === 0 && desk.i === (['pc', 'te'].includes(night) ? 12 : 10), `[${label} · ${night}${dan}] 책상: ${desk.res.slice(0, 4).join(' | ')} (${desk.res.length})`);
      ok(label === '아주 작은 휴대폰' || desk.low <= 0, `[${label} · ${night}${dan}] 고를 이름이 스크롤 없이 다 보인다 (${desk.low}px 모자람)`);
      ok(desk.page[0] <= 1 && (tall || desk.page[1] <= 1), `[${label} · ${night}${dan}] 창이 안 넘친다 ${desk.page}`);
      ok(errs.length === 0, `[${label} · ${night}${dan}] 오류 없음 ` + errs.slice(0, 2).join(' | '));
    }
    await ctx.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await work(jobs.shift()); }));      // 한 번에 네 창씩
  await b.close();
  console.log(bad.length ? `lines 실패 ${bad.length}개 / 확인 ${n}개` : `lines ok · 확인 ${n}개`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
