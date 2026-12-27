// 진짜 화면을 열어 단추로만 판을 끝까지 논다: node test/ui.cjs [판 …]   판 = 1 ~ 8 · c1 ~ c6 · x · looks(판마다 가려진 단추) · wins(창) · perks(별로 키우기). 없으면 모두
// (dist/index.html 이 있으면 그것을 연다 — 먼저 python3 -I build.py)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { DATA, PLAN, KIT, NEED, free } = require('./bots.cjs');
const root = path.resolve(__dirname, '..'), file = fs.existsSync(root + '/dist/index.html') ? root + '/dist/index.html' : root + '/index.html', ALL = [...DATA.STAGES.map(s => s.id), ...DATA.PATIENTS.map(p => p.id), 'x'];
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
// 화면 안에서 쓰는 것: 가려져 못 누르는 단추 · 서로 겹친 것 · 판을 여는 길(지도에서 단추로만)
const AID = `
window.$q = s => document.querySelector(s); window.click = s => { const e = typeof s === 'string' ? $q(s) : s; if (!e || e.disabled) return false; e.click(); return true; };
window.hit = (sel, slide) => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).filter(e => { if (slide) e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return true; const t = document.elementFromPoint(x, y); return !(t && (t === e || e.contains(t))); }).map(e => e.dataset.k || e.id || e.className);
window.over = sel => { const L = [...document.querySelectorAll(sel)].filter(e => e.offsetParent).map(e => [e.id || e.dataset.k || e.className, e.getBoundingClientRect()]), out = []; L.forEach(([a, p], i) => L.forEach(([b, q], j) => { if (j > i && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1.5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1.5) out.push(a + '×' + b); })); return out; };
window.enter = id => { if (typeof id === 'number') return click('[data-act="stage"][data-id="' + id + '"]'); if (id === 'x') return click('[data-act="rush"]'); return click('[data-act="ward"]') && click('[data-act="case"][data-id="' + id + '"]'); };`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), args = process.argv.slice(2).map(a => /^\d+$/.test(a) ? +a : a), only = args.filter(a => ALL.includes(a)), want = k => !args.length || args.includes(k);
  const open = async (o = {}) => { const c = await b.newContext({ viewport: { width: o.w || 1024, height: o.h || 620 }, hasTouch: !!o.touch }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push((e.stack || e.message).slice(0, 400))); await p.goto('file://' + file + '?stop=1&fast=1&seed=5' + (o.q || '')); await p.waitForFunction('window.KP && document.querySelector("#nodes li")', null, { timeout: 30000 }); await p.addScriptTag({ content: AID }); return { c, p, err }; };
  const finish = async (x, name) => { ok(!x.err.length, name + ': 오류 ' + x.err.slice(0, 2).join(' | ')); await x.c.close(); };

  // 1) 판마다 차례대로 단추를 눌러 끝까지. 끝없이 버티기는 여섯째 물결까지 지키고 손을 놓는다
  const run = async id => {
    const x = await open(), r = await x.p.evaluate(([id, plan, src, KIT, NEED]) => {
      const out = { blocked: 0, tut: [], guard: 0, cast: 0, pry: 0, rx: 0, why: '', raft: 0, worn: 0, gauge: null }, end = id === 'x', next = new Function('KIT', 'NEED', 'return ' + src)(KIT, NEED), D = KP.DATA;
      enter(id); out.intro = !$q('#ov').hidden && $q('#ovBody').textContent.includes('시작'); KP.frame(.04, true); click('#ov [data-act="go"]'); KP.frame(.04, true); const S = KP.G.S, q = plan ? plan.split(' ') : []; let idle = 0, guard = 0; const say = S.take; S.take = () => { const e = say(); e.forEach(v => { if (v.t in { raft: 1, worn: 1 }) out[v.t]++; }); return e; };
      out.gauge = [$q('#vital').hidden, $q('#hp').getAttribute('aria-label')];
      while (!KP.G.ended && guard++ < 12000) {
        for (let i = 0; i < 8; i++) KP.frame(.05, true);
        if (!$q('#tut').hidden) { const t = $q('#tut p').textContent; if (!out.tut.includes(t)) out.tut.push(t); }
        if (!$q('#ov').hidden && KP.G.ovId === 'guard') { const d = $q('[data-act="guard"]').dataset.d; if (click(`[data-act="guard"][data-id="${D.DRUG[d].hit}"]`)) out.guard++; continue; }
        if (!$q('#ov').hidden && KP.G.ovId === 'rx') {      // 처방 · 의뢰. 토하는 환자의 첫 처방은 일부러 거꾸로 낸다
          const a = KP.G.askNow, slip = id === 'c2' && !out.rx, sel = a.opts ? `[data-i="${a.opts.findIndex(o => (o === a.a) !== slip)}"]` : `[data-v="${slip ? -a.a : a.a}"]`; if (!click('[data-act="rx"]' + sel)) out.blocked += !KP.G.ended; out.rx++;
          if (slip) { out.why = KP.G.ovId + ':' + $q('#ovBody').textContent; click('#ov [data-act="close"]'); } continue; }
        const lk = $q('.sk.locked'); if (lk) { click(lk); out.pry++; continue; }
        let did = false; if (end && !q.length && S.wave <= 6) { const a = next(S); if (a) q.push(a); } const a = q[0];
        if (a) {
          const up = a[0] === '+', m = up ? a.match(/^\+(\d)([fb])(\d)$/) : a.match(/^(\d)([fb]):(.+)$/), ci = +m[1], sd = m[2], c = S.cells[ci];
          if (up) { const w = c[sd][+m[3]]; if (!w || w.lv > 1) q.shift(); else if (S.gold >= S.upCost(w)) { click(`[data-k="s${ci}${sd}${m[3]}"]`); KP.frame(.04, true); if (!click('[data-act="upgrade"]')) out.blocked += !KP.G.ended; q.shift(); did = true; } }
          else { const si = c[sd].indexOf(null); if (si < 0) q.shift(); else if (S.gold >= D.T[m[3]].cost) { if (!click(`[data-k="s${ci}${sd}${si}"]`)) out.blocked += !KP.G.ended; KP.frame(.04, true); KP.frame(.04, true); if (!$q('#tut').hidden) { const t = $q('#tut p').textContent; if (!out.tut.includes(t)) out.tut.push(t); } if (!click(`#ring [data-id="${m[3]}"]`)) out.blocked += !KP.G.ended; KP.closeRing(); q.shift(); did = true; } }
        }
        if (!did && S.state === 'run' && S.items.length + S.vitems.length > 5) for (const h in S.horm) if (!S.horm[h].cool) { const H = D.HORM[h], c = S.cells.find(c => H.hit.includes(c.seg)); if (c && click(`[data-h="${h}"]`) && (H.all || click(`[data-act="aim"][data-ci="${c.i}"]`))) { out.cast++; did = true; } }
        idle = did ? 0 : idle + 1; if (idle > 1 && !$q('#call').hidden && (S.state === 'ready' || (!KP.G.stage.wait && S.cleared))) { click('[data-act="call"]'); idle = 0; }
      }
      for (let i = 0; i < 60; i++) KP.frame(.05, true);
      return new Promise(res => setTimeout(() => { KP.frame(.05, true); res(Object.assign(out, { state: S.state, hp: S.hp, wave: S.wave, off: S.off(), stars: KP.db().stars[id], best: KP.db().best, end: KP.G.ovId, hid: hit('#ov button', true), text: $q('#ovBody').textContent.slice(0, 90), left: q.length, wrong: KP.G.wrong.length })); }, 60));
    }, [id, PLAN[id] || '', free.toString(), KIT, NEED]);
    const P = DATA.PATIENTS.find(p => p.id === id), S = DATA.STAGES.find(s => s.id === id); ok(r.intro, id + '판: 소개 창'); ok(!r.blocked, id + '판: 막힌 단추 ' + r.blocked); ok(r.wrong === (id === 'c2' ? 1 : 0), `${id}판: 틀린 것 ${r.wrong}`); ok(!r.hid.length, `${id}판: 끝 창에서 가려진 단추 ${r.hid}`);
    if (id === 'x') { ok(r.state === 'lose' && r.end === 'end' && r.wave >= 7 && r.best === r.wave && r.text.includes(`${r.wave}번째 물결까지 버텼습니다`) && r.text.includes('새 기록'), `끝없이: 끝 창과 최고 기록 (${JSON.stringify(r)})`); ok(r.raft >= 1 && r.worn >= 1 && r.rx >= 1 && r.guard >= 1, `끝없이: 뗏목 ${r.raft} · 낡음 ${r.worn} · 처방 ${r.rx} · 방패 ${r.guard}`); }
    else ok(r.state === 'win' && r.end === 'end' && r.stars >= 1, `${id}판: 끝까지 이김 (${JSON.stringify(r)})`);
    if (P) { ok(r.rx === P.waves.length, `${id}: 물결마다 처방 하나 (${r.rx})`); ok(!r.gauge[0] && r.gauge[1] === '기력', id + ': 바늘과 기력'); ok(r.off === 0 && r.text.includes('나았습니다'), `${id}: 바늘이 정상에 들어와 낫는다 (${r.text})`); if (id !== 'c1') ok(r.cast >= 1, id + ': 처방으로 얻은 것을 던진다'); } else ok(r.gauge[0] && r.gauge[1] === '체액', id + '판: 바늘 없음');
    if (id === 'c2') ok(r.why.startsWith('why:반대입니다') && r.why.includes('β 사이세포'), '거꾸로 내면 까닭 창: ' + r.why.slice(0, 60)); if (S && S.asks) ok(r.rx === S.asks.filter(Boolean).length, `${id}판: 의뢰 ${r.rx}`);
    if (id === 1) ok(r.tut.length >= 6, '연습 안내 여섯 마디: ' + r.tut.join(' / ')); if ([2, 3, 4, 5, 7].includes(id)) ok(r.guard >= 1, id + '판: 방패 물음'); if ([2, 4, 5, 7].includes(id)) ok(r.cast >= 1, id + '판: 호르몬'); if (S && S.waves.some(w => w.some(g => g[0].startsWith('big:')))) ok(r.raft >= 1, id + '판: 큰 뗏목');
    console.log(`  ${id} ${id === 'x' ? '물결 ' + r.wave : '남음 ' + Math.round(r.hp)} · 별 ${r.stars || 0} · 방패 ${r.guard} · 던짐 ${r.cast} · 처방 ${r.rx} · 뗏목 ${r.raft}`); await finish(x, id + '판');
  };
  // 2) 화면마다: 넘치거나 겹쳐 못 누르는 단추가 없나 · 머리줄의 것들이 서로 겹치지 않나
  const looks = async (w, h) => {
    const x = await open({ w, h, touch: w < 960 }), nm = `${w}×${h}`;
    const t = await x.p.evaluate(() => { KP.db().stars = { 1: 3, 2: 2, c1: 3 }; KP.db().best = 12; KP.title(); KP.frame(.04, true); return [hit('#scrTitle button'), over('.node, .way, .foot .pill')]; }); ok(!t[0].length, `${nm} 첫 화면에서 가려진 단추: ${t[0]}`); ok(!t[1].length, `${nm} 첫 화면에서 겹친 단추: ${t[1]}`);
    for (const id of only.length ? only : ALL) {
      const r = await x.p.evaluate(id => { KP.start(id, false); KP.G.tut = -1; KP.G.openT = 99; for (let i = 0; i < 4; i++) KP.frame(.04, true); $q('#toast').innerHTML = ''; const b = hit('#scrGame > :not(#socks) button'), c = hit('#socks button'), d = [], o = [...over('#hud > :not(.sp), #call .go, #call .peek, .hb'), ...over('#call .go, .tag').filter(t => t.includes('call'))]; KP.G.W.socks.forEach((s, i) => { KP.openRing(i); KP.frame(.04, true); const bad = hit('#ring button'); if (bad.length) d.push(i + ':' + bad); KP.closeRing(); }); KP.G.S.gold = 9999; const k = KP.G.W.socks.findIndex(s => s.side === 'b' && !KP.G.S.cells[s.ci].b[s.si]), s = KP.G.W.socks[k], S = KP.G.S; S.place(s.ci, 'b', s.si, S.bag(s.ci, 'b').find(t => KP.DATA.fits(t, S.cells[s.ci].seg, 'b'))); KP.frame(.04, true); KP.openRing(k); KP.frame(.04, true); const e = hit('#ring button'), two = document.querySelectorAll('#ring button').length; KP.closeRing(); const Z = [...document.querySelectorAll('#socks button')].map(e => e.getBoundingClientRect()); let gap = 99; Z.forEach((p, i) => Z.forEach((q, j) => { if (j > i) gap = Math.min(gap, Math.hypot(p.x - q.x, p.y - q.y)); })); return { b, c, d, e, o, two, gap: Math.round(gap) }; }, id);
      ok(!r.b.length, `${nm} ${id}판 단추 가림 ${r.b}`); ok(!r.c.length, `${nm} ${id}판 자리 가림 ${r.c}`); ok(!r.d.length, `${nm} ${id}판 고리 가림 ${r.d}`); ok(!r.e.length && r.two === 2, `${nm} ${id}판 손보기 고리 가림 ${r.e} · 단추 ${r.two}`); ok(!r.o.length, `${nm} ${id}판 겹침 ${r.o}`); ok(r.gap >= 26, `${nm} ${id}판 자리 사이 ${r.gap}px`);
    }
    await finish(x, nm);
  };
  // 3) 창마다: 화면 안에 들고, 옆으로 넘치지 않고, 단추를 다 누를 수 있고, 그림이 다 있고, 글자가 잘리지 않는다
  const wins = async (w, h) => {
    const x = await open({ w, h, touch: w < 960 }), nm = `${w}×${h}`, r = await x.p.evaluate(async () => {
      const out = [], see = async name => { KP.frame(.04, true); await new Promise(r => setTimeout(r, 20)); const box = $q('#ovBox').getBoundingClientRect(), B = $q('#ovBody'), why = []; if ($q('#ov').hidden) return out.push(name + ': 창이 안 열림'); if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) why.push('화면 밖'); if (B.scrollWidth > B.clientWidth + 1) why.push('옆으로 넘침 ' + B.scrollWidth + '>' + B.clientWidth);
        const h = hit('#ovBody button', true); if (h.length) why.push('가림 ' + h); const o = over('#ovBody :not(.end) > button');      // 맨 아랫줄은 늘 떠 있어 그 위로 글이 지나간다
        if (o.length) why.push('겹침 ' + o); const im = [...B.querySelectorAll('img')].filter(i => !i.src || !i.naturalWidth); if (im.length) why.push('빈 그림 ' + im.length); const cut = [...B.querySelectorAll('*')].filter(e => !e.children.length && e.clientWidth && getComputedStyle(e).overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 20)); if (cut.length) why.push('잘림 ' + cut); if (/undefined|NaN|\[object/.test(B.textContent)) why.push('빈 글'); if (why.length) out.push(name + ': ' + why.join(' · ')); see.n++; }; see.n = 0;
      const db = KP.db(), D = KP.DATA; db.stars = { 1: 3, 2: 3, 3: 1, c1: 3, c4: 2 }; db.miss = { ncc: 3, romk: 2, 'h:adh': 1, 'd:thiazide': 2, 'c:anp-': 1.5, aqp34: 1 }; db.perk = { brush: 1 }; db.best = 7; KP.title();
      for (const k of ['ward', 'rush', 'grow', 'how', 'book']) { click(`#scrTitle [data-act="${k}"]`); await see(k); click('#ov [data-act="close"]'); }
      for (const p of D.PATIENTS) { click('[data-act="ward"]'); click(`[data-act="case"][data-id="${p.id}"]`); await see('case ' + p.id); click('#ov [data-act="ward"]'); if (KP.G.ovId !== 'ward') out.push(p.id + ': 뒤로 가면 환자 고르기가 아님'); click('#ov [data-act="close"]'); }
      for (const s of D.STAGES) { KP.intro(s.id); await see('intro ' + s.id); click('#ov [data-act="close"]'); }
      for (const p of [...D.PATIENTS, D.STAGES[7]]) { KP.start(p.id, false); for (let i = 0; i < p.asks.length; i++) { const S = KP.G.S; S.wave = i; S.answered = 0; KP.G.asked = 99; if (!p.asks[i]) continue; KP.prompt(); const a = p.asks[i]; await see(`rx ${p.id} ${i + 1}`); click('[data-act="rx"]' + (a.opts ? `[data-i="${a.opts.findIndex(o => o !== a.a)}"]` : `[data-v="${-a.a}"]`)); await see(`why ${p.id} ${i + 1}`); click('#ov [data-act="close"]'); S.hp = 100; } KP.title(); }
      KP.start('x', false); KP.G.S.wave = 2; KP.G.asked = 99; KP.prompt(); await see('rx x'); click('[data-act="rx"]'); if (!$q('#ov').hidden) click('#ov [data-act="close"]'); KP.G.S.wave = 0; KP.title(); KP.start(2, false); KP.G.S.wave = 4; KP.askGuard(); await see('guard'); click('[data-act="guard"]'); click('#hud [data-act="quit"]'); return { out, n: see.n };
    });
    ok(!r.out.length, `${nm} 창 ${r.n}가지: ${r.out.slice(0, 8).join('\n      ')}`); ok(r.n > 80, `${nm} 본 창 ${r.n}`); await finish(x, nm + ' 창');
  };
  // 4) 별로 키우기: 산 만큼 별이 줄고, 모자라면 안 사지고, 판에 들어가 듣고, 다시 나누면 돌아온다. 저장도 된다
  const perks = async () => {
    const x = await open(), r = await x.p.evaluate(() => {
      const db = KP.db(), buy = k => click(`#ovBody [data-k="b${k}"]`), log = []; db.stars = { 1: 3, 2: 3, c1: 3 }; KP.title(); const sign = () => $q('[data-k="grow"] span').textContent.trim(); log.push(sign()); click('[data-act="grow"]'); log.push(KP.purse()); buy('purse'); buy('purse'); buy('purse'); log.push(KP.purse(), db.perk.purse, !!$q('#ovBody [data-k="bpurse"]')); buy('fluid'); buy('fluid'); log.push(KP.purse(), db.perk.fluid); buy('brush'); log.push(db.perk.brush || 0, KP.purse());
      click('#ov [data-act="close"]'); log.push(sign()); const kept = JSON.parse(localStorage.getItem('kongpat.v1')).perk; enter(1); click('#ov [data-act="go"]'); log.push(KP.G.S.gold); KP.title(); click('[data-act="grow"]'); click('[data-act="refund"]'); log.push(KP.purse(), Object.keys(db.perk).length, $q('[data-act="refund"]').disabled); return { log, kept };
    });
    ok(JSON.stringify(r.log) === JSON.stringify(['쓸 수 있는 9', 9, 3, 3, false, 0, 2, 0, 0, '쓸 수 있는 0', 310, 9, 0, true]), '별로 키우기 ' + JSON.stringify(r.log)); ok(r.kept.purse === 3 && r.kept.fluid === 2, '저장 ' + JSON.stringify(r.kept)); await finish(x, '키우기');
  };
  const size = [[1280, 720], [1024, 620], [844, 390], [390, 844]], jobs = [...(only.length ? only : want('판') ? ALL : []).map(i => () => run(i)), ...(want('looks') ? size.map(s => () => looks(...s)) : []), ...(want('wins') ? size.map(s => () => wins(...s)) : []), ...(want('perks') ? [perks] : [])];
  const work = async () => { while (jobs.length) await jobs.shift()().catch(e => ok(false, (e.message || '' + e).slice(0, 500))); }; await Promise.all([work(), work(), work()]);
  await b.close(); console.log(bad ? `실패 ${bad} / ${n}` : `모두 통과 ${n}`); process.exit(bad ? 1 : 0);
})();
