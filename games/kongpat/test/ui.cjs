// 진짜 화면을 열어 단추로만 판을 끝까지 논다: node test/ui.cjs [판 …]   (dist/index.html 이 있으면 그것을 연다 — 먼저 python3 -I build.py)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { PLAN } = require('./bots.cjs');
const root = path.resolve(__dirname, '..'), file = fs.existsSync(root + '/dist/index.html') ? root + '/dist/index.html' : root + '/index.html';
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), only = process.argv.slice(2).map(Number);
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: o.w || 1024, height: o.h || 620 }, hasTouch: !!o.touch }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push((e.stack || e.message).slice(0, 400))); await p.goto('file://' + file + '?stop=1&fast=1' + (o.q || '')); await p.waitForFunction('window.KP && document.querySelector("#nodes li")', null, { timeout: 30000 }); return { c, p, err }; };
  const finish = async (x, name) => { ok(!x.err.length, name + ': 오류 ' + x.err.slice(0, 2).join(' | ')); await x.c.close(); };

  // 1) 판마다 차례대로 단추를 눌러 끝까지
  const run = async id => {
    const x = await open(), r = await x.p.evaluate(([id, plan]) => {
      const $ = s => document.querySelector(s), click = s => { const e = typeof s === 'string' ? $(s) : s; if (!e || e.disabled) return false; e.click(); return true; }, out = { blocked: 0, tut: [], guard: 0, cast: 0, pry: 0 };
      click(`[data-act="stage"][data-id="${id}"]`); out.intro = !$('#ov').hidden && $('#ovBody').textContent.includes('시작'); KP.frame(.04, true); click('[data-act="go"]'); KP.frame(.04, true); const S = KP.G.S, q = plan.split(' '); let idle = 0, guard = 0;
      while (!KP.G.ended && guard++ < 9000) {
        for (let i = 0; i < 8; i++) KP.frame(.05, true);
        if (!$('#tut').hidden) { const t = $('#tut p').textContent; if (!out.tut.includes(t)) out.tut.push(t); }
        if (!$('#ov').hidden && KP.G.ovId === 'guard') { const d = $('[data-act="guard"]').dataset.d; if (click(`[data-act="guard"][data-id="${KP.DATA.DRUG[d].hit}"]`)) out.guard++; continue; }
        const lk = $('.sk.locked'); if (lk) { click(lk); out.pry++; continue; }
        let did = false; const a = q[0];
        if (a) {
          const up = a[0] === '+', m = up ? a.match(/^\+(\d)([fb])(\d)$/) : a.match(/^(\d)([fb]):(.+)$/), ci = +m[1], sd = m[2], c = S.cells[ci];
          if (up) { const w = c[sd][+m[3]]; if (!w || w.lv > 1) q.shift(); else if (S.gold >= S.upCost(w)) { click(`[data-k="s${ci}${sd}${m[3]}"]`); KP.frame(.04, true); if (!click('[data-act="upgrade"]')) out.blocked++; q.shift(); did = true; } }
          else { const si = c[sd].indexOf(null); if (si < 0) q.shift(); else if (S.gold >= KP.DATA.T[m[3]].cost) { if (!click(`[data-k="s${ci}${sd}${si}"]`)) out.blocked++; KP.frame(.04, true); KP.frame(.04, true); if (!$('#tut').hidden) { const t = $('#tut p').textContent; if (!out.tut.includes(t)) out.tut.push(t); } if (!click(`#ring [data-id="${m[3]}"]`)) out.blocked++; KP.closeRing(); q.shift(); did = true; } }
        }
        if (!did && S.state === 'run' && S.items.length > 5) for (const h in S.horm) if (!S.horm[h].cool) { const c = S.cells.find(c => KP.DATA.HORM[h].hit.includes(c.seg)); if (c && click(`[data-h="${h}"]`) && click(`[data-act="aim"][data-ci="${c.i}"]`)) { out.cast++; did = true; } }
        idle = did ? 0 : idle + 1; if (idle > 1 && !$('#call').hidden && (S.state === 'ready' || (!KP.G.stage.wait && S.cleared))) { click('[data-act="call"]'); idle = 0; }
      }
      for (let i = 0; i < 60; i++) KP.frame(.05, true);
      return new Promise(res => setTimeout(() => { KP.frame(.05, true); res(Object.assign(out, { state: S.state, hp: S.hp, wave: S.wave, stars: KP.db().stars[id], end: KP.G.ovId, text: $('#ovBody').textContent.slice(0, 90), left: q.length, wrong: KP.G.wrong.length })); }, 60));
    }, [id, PLAN[id]]);
    ok(r.intro, id + '판: 소개 창'); ok(r.state === 'win' && r.end === 'end' && r.stars >= 1, `${id}판: 끝까지 이김 (${JSON.stringify(r)})`); ok(!r.blocked, id + '판: 막힌 단추 ' + r.blocked); ok(!r.wrong, id + '판: 틀림 없이');
    if (id === 1) ok(r.tut.length >= 6, '연습 안내 여섯 마디: ' + r.tut.join(' / ')); if ([2, 3, 4, 5, 7].includes(id)) ok(r.guard >= 1, id + '판: 방패 물음'); if ([2, 4, 5, 7].includes(id)) ok(r.cast >= 1, id + '판: 호르몬');
    console.log(`  ${id}판 체액 ${Math.round(r.hp)} · 별 ${r.stars} · 방패 ${r.guard} · 호르몬 ${r.cast}`); await finish(x, id + '판');
  };
  // 2) 화면마다: 넘치거나 겹쳐 못 누르는 단추가 없나 · 창이 화면 안에 드는가
  const looks = async (w, h) => {
    const x = await open({ w, h, touch: w < 960 }), nm = `${w}×${h}`; await x.p.addScriptTag({ content: `window.hit = (sel, root) => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).filter(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return true; const t = document.elementFromPoint(x, y); return !(t && (t === e || e.contains(t))); }).map(e => e.dataset.k || e.className);` });
    const t = await x.p.evaluate(() => { KP.frame(.04, true); return hit('#scrTitle button'); }); ok(!t.length, `${nm} 첫 화면에서 가려진 단추: ${t}`);
    for (const id of only.length ? only : [1, 2, 3, 4, 5, 6, 7]) {
      const r = await x.p.evaluate(id => { KP.intro(id); KP.frame(.04, true); const a = hit('#ov .row.end button'); KP.start(id, false); KP.G.tut = -1; for (let i = 0; i < 4; i++) KP.frame(.04, true); document.querySelector('#toast').innerHTML = ''; const b = hit('#scrGame > :not(#socks) button'), c = hit('#socks button'), d = []; KP.G.W.socks.forEach((s, i) => { KP.openRing(i); KP.frame(.04, true); const bad = hit('#ring button'); if (bad.length) d.push(i + ':' + bad); KP.closeRing(); }); KP.G.S.gold = 9999; const k = KP.G.W.socks.findIndex(s => s.side === 'b'), s = KP.G.W.socks[k], S = KP.G.S; S.place(s.ci, 'b', 0, 'pump'); KP.frame(.04, true); KP.openRing(k); KP.frame(.04, true); const e = hit('#ring button'); KP.closeRing(); const Z = [...document.querySelectorAll('#socks button')].map(e => e.getBoundingClientRect()); let gap = 99; Z.forEach((p, i) => Z.forEach((q, j) => { if (j > i) gap = Math.min(gap, Math.hypot(p.x - q.x, p.y - q.y)); })); return { a, b, c, d, e, gap: Math.round(gap) }; }, id);
      ok(!r.a.length, `${nm} ${id}판 소개 단추 가림 ${r.a}`); ok(!r.b.length, `${nm} ${id}판 단추 가림 ${r.b}`); ok(!r.c.length, `${nm} ${id}판 자리 가림 ${r.c}`); ok(!r.d.length, `${nm} ${id}판 고리 가림 ${r.d}`); ok(!r.e.length, `${nm} ${id}판 손보기 고리 가림 ${r.e}`); ok(r.gap >= 26, `${nm} ${id}판 자리 사이 ${r.gap}px`);
    }
    await finish(x, nm);
  };
  const jobs = [...(only.length ? only : [1, 2, 3, 4, 5, 6, 7]).map(i => () => run(i)), () => looks(1280, 720), () => looks(1024, 620), () => looks(844, 390), () => looks(390, 844)];
  const work = async () => { while (jobs.length) await jobs.shift()().catch(e => ok(false, (e.message || '' + e).slice(0, 500))); }; await Promise.all([work(), work(), work()]);
  await b.close(); console.log(bad ? `실패 ${bad} / ${n}` : `모두 통과 ${n}`); process.exit(bad ? 1 : 0);
})();
