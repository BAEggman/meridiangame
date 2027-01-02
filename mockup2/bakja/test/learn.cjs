// 따라 풀기 검사: node test/learn.cjs
// 판을 누르면 카드가 먼저 나오는가 · 첫 바퀴는 표마다 멈춰 기다리는가(처음 나온 줄은 카드의 그 줄 · 다시 나온 줄은 떠올리게 · 틀리면 까닭 + 그 줄 + 바른 단추, 세지 않음)
// · 둘째 바퀴는 멈추지 않고 느린 박에서 시작해 한 번에 맞힐 때마다 빨라지고 틀리거나 놓치면 느려지는가 · 끝나면 카드가 모이고 다음 판이 열리고 별은 안 남는가
// · 혼자 풀기는 예전 규칙 그대로인가(따라 푼 뒤에는 연습판의 기다림 없이) · 창 크기 넷에서 넘치지 않는가 · 컨트롤러로 모든 단추에 닿는가
const fs = require('fs'), path = require('path'), vm = require('vm'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
const WALK = fs.readFileSync(__dirname + '/ui.cjs', 'utf8').match(/^const WALK = `([^`]*)`;$/m)[1];      // 방향 단추만으로 모든 단추에 닿는가(ui.cjs 의 것을 그대로 쓴다)
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const norm = x => x.replace(/[+−⁺⁻²_2\s]/g, '');      // 위 · 아래 글자는 화면에서 태그로 바뀌므로 빼고 견준다
const FIT = `(() => { const out = [], R = e => e.getBoundingClientRect(), ov = !document.querySelector('#ov').hidden;
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  const bs = [...document.querySelectorAll(ov ? '#ovBody button' : '#scrGame button')].filter(e => e.offsetParent);
  for (const e of bs) { const r = R(e); if (r.right > innerWidth + 1 || r.left < -1 || (!ov || e.closest('.row.end')) && (r.bottom > innerHeight + 1 || r.top < -1)) out.push('단추가 창 밖 ' + e.dataset.k); }
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = R(bs[i]), c = R(bs[j]); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) out.push('겹침 ' + bs[i].dataset.k + '×' + bs[j].dataset.k); }
  if (!ov) { const a = R(document.querySelector('#ask')), g = R(document.querySelector('#scope')), c = document.querySelector('#ask .clue'), t = document.querySelector('#tempo');
    if (g.height < 100) out.push('그래프가 너무 낮음 ' + Math.round(g.height)); if (a.bottom > R(document.querySelector('#said')).top + 2) out.push('물음이 아래 칸을 덮음');
    if (c && (R(c).right > innerWidth + 1 || R(c).left < -1)) out.push('카드 줄이 창 밖'); if (t && !t.hidden && (R(t).right > g.right + 1 || R(t).left < g.left - 1)) out.push('바퀴 글이 그래프 밖');
    for (const l of document.querySelectorAll('.lane')) if (l.scrollWidth > l.clientWidth + 2 || l.scrollHeight > l.clientHeight + 2) out.push('단추 글이 넘침 ' + l.textContent.trim().slice(0, 10)); }
  return out; })()`;
// 규칙만(브라우저 없이): data.js + core.js 를 그대로 돌린다
const ctx = { console }; ctx.globalThis = ctx; vm.createContext(ctx); for (const f of ['data.js', 'core.js']) vm.runInContext(fs.readFileSync(root + '/src/' + f, 'utf8'), ctx);
const { DATA, CORE } = ctx;

// ---------- 0) 자료 · 규칙 ----------
for (const st of DATA.STAGES) {
  const C = DATA.CLUE[st.id] || {};
  for (const s of st.steps) {
    const m = C[s.k];
    if (!m) { ok(s.link > 0 && DATA.CHAIN[s.link], `${st.id}판 ${s.k}: 카드 줄이 없는 표는 차례 띠가 귀띔(차례의 표)이어야 한다`); continue; }
    const c = DATA.CARDS[m[0]]; ok(st.cards.includes(m[0]) && c && (m[1] === 'note' ? !!c.note : !!c.rows[m[1]]), `${st.id}판 ${s.k}: 카드 줄 ${m} 이 그 판의 카드에 있다`);
  }
  ok(Object.keys(C).every(k => st.steps.some(s => s.k === k)), `${st.id}판: 없는 표를 가리키는 카드 줄이 없다`);
  // 첫 바퀴(waitAll): 표마다 기다리고, 틀린 단추는 세지 않고 되감지도 않는다
  { const S = CORE.start(st.id, { waitAll: true }); let waits = 0, wrongs = 0;
    for (let g = 0; g < 400 && S.phase !== 'done'; g++) { CORE.tick(S, 1e5); const c = CORE.cur(S); if (!c) continue; if (S.phase === 'wait') waits++; const t0 = S.t, r = CORE.press(S, (c.ok + 1) % 3); if (r.guide && S.t === t0 && S.phase === 'wait') wrongs++; CORE.press(S, c.ok); }
    ok(S.phase === 'done' && waits === st.steps.length && wrongs === st.steps.length && S.tries === 0 && S.res.length === st.steps.length, `${st.id}판 규칙: 첫 바퀴는 표 ${st.steps.length}개에서 모두 기다리고 틀려도 세지 않는다(기다림 ${waits} · 다시 ${S.tries})`);
    const E = CORE.start(st.id, { waitAll: true }); CORE.toNote(E, -300); const r = CORE.press(E, (CORE.cur(E).ok + 1) % 3); ok(r.guide && E.phase === 'play' && E.tries === 0, `${st.id}판 규칙: 첫 바퀴에서는 줄에 닿기 전에 틀려도 되감지 않는다`); }
  // 둘째 바퀴(noGuide): 기다리지 않는다
  { const S = CORE.start(st.id, { noGuide: true }); CORE.tick(S, S.C.notes[0].tn - S.t + 100); ok(S.phase === 'play', `${st.id}판 규칙: noGuide 면 첫 표에서 기다리지 않는다`); CORE.tick(S, 800); ok(S.phase === 'fail' && S.miss === 1, `${st.id}판 규칙: 그대로 두면 놓침`); }
}
{ const a = CORE.start(1, {}), b = CORE.start(1, { noGuide: true }), c = CORE.start(1, { waitAll: true }); ok(a.C.end === b.C.end && a.C.end === c.C.end && a.C.par === b.C.par, '따라 풀기의 악보는 혼자 풀기와 같다(길이 · 제한 시간)'); }

(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.db && !sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('bakja.v1', JSON.stringify(o.db)); } }, o);
    await p.goto('file://' + file + (o.slow ? '?x=1' : '?fast=1') + (q || '')); await p.waitForFunction('window.SH && document.querySelector("#stages li")');
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('못 누름 ' + s); e.click(); }, s);
    const at = () => p.evaluate(() => { const G = SH.G, S = G.S, L = G.learn, c = S && SH.CORE.cur(S); return { mode: G.mode, ov: document.querySelector('#ov').hidden ? '' : G.ovId, lap: L ? L.lap : 0, rate: L ? L.rate : 1, lit: L ? L.lit : -1, first: L ? L.first : 0, id: S && S.id, i: S && S.i, phase: S && S.phase, tries: S && S.tries, n: S && S.C.notes.length, ok: c ? c.ok : -1, k: c ? c.k : '', guide: !!(c && c.guide), link: c ? c.s.link || 0 : 0,
      clue: (document.querySelector('#ask .clue') || {}).textContent || '', shut: !!document.querySelector('#ask .clue.shut'), g: !!document.querySelector('#ask .g:not(.clue)'), lit3: [...document.querySelectorAll('.lane')].map(e => e.classList.contains('guide') ? 1 : 0).join(''), tempo: document.querySelector('#tempo').hidden ? '' : document.querySelector('#tempo').textContent, said: (document.querySelector('#said p') || {}).className || '', where: document.querySelector('#where').textContent, strip: document.querySelector('#diag').offsetParent !== null }; });
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => ({ A: 1, B: 0, X: 3, Y: 2, up: 12, down: 13, left: 14, right: 15 })[k]));
    return { p, err, tap, at, press };
  };
  const fit = async (t, what) => { const f = await t.p.evaluate(FIT); ok(!f.length, `${what}: ${f.join(' · ')}`); };

  // ---------- 1) 판 앞 창 · 첫 바퀴 · 둘째 바퀴 · 끝(판 다섯 · 창 넷) ----------
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844], [844, 390]]) {
    const t = await open(w, h), T = `${w}×${h}`;
    for (const st of DATA.STAGES) {
      const id = st.id, N = st.steps.length, C = DATA.CLUE[id] || {};
      await t.tap(`[data-k="st${id}"]`);
      const v = await t.p.evaluate(() => ({ ov: SH.G.ovId, h2: document.querySelector('#ovBody h2').textContent, cards: document.querySelectorAll('#ovBody .card:not(.lock)').length, ways: document.querySelectorAll('#ovBody .ways li').length, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k + (e.classList.contains('big') ? '!' : '')).join() }));
      ok(v.ov === 'intro' && v.h2 === '먼저 보는 카드' && v.cards === st.cards.length && v.ways === 2 && v.ks === 'learn!,go,close', `${T} ${id}판 앞 창: 카드 ${v.cards}장이 먼저 · 두 길 · 따라 풀기가 큰 단추(${v.ks})`); await fit(t, `${T} ${id}판 앞 창`);
      if (id === 1) { await t.tap('[data-k="close"]'); ok((await t.at()).mode === 'title' && !(await t.at()).ov, `${T} 판 앞 창을 닫으면 첫 화면`); await t.tap('[data-k="st1"]'); }
      await t.tap('[data-k="learn"]');
      if (id === 1) { ok((await t.at()).ov === 'how' && /따라 풀기/.test(await t.p.evaluate(() => document.querySelector('#ovBody').textContent)), `${T} 처음에는 놀이법(따라 풀기 한 줄)`); await fit(t, `${T} 놀이법`); await t.tap('[data-k="close"]'); }
      let s = await t.at(); ok(s.mode === 'play' && s.lap === 1 && /따라 풀기/.test(s.where) && /첫 바퀴/.test(s.tempo), `${T} ${id}판 첫 바퀴 시작: ${s.where} · ${s.tempo}`);
      // 첫 바퀴: 표마다 기다린다
      const seen = {}; let waits = 0;
      for (let i = 0; i < N; i++) {
        await t.p.evaluate(() => SH.adv(1e5)); s = await t.at(); const stp = st.steps[i], m = C[stp.k], rk = m ? m.join(':') : s.strip ? 'strip' : stp.k, fresh = !(rk in seen);
        if (s.phase === 'wait' && s.i === i) waits++; else ok(false, `${T} ${id}판 첫 바퀴 표 ${i + 1}: 기다리지 않음 ${JSON.stringify(s).slice(0, 120)}`);
        if (stp.guide) ok(s.g && !s.clue && s.lit3[stp.ok] === '1', `${T} ${id}판 표 ${i + 1}(연습): 본디의 안내 글과 화살표`);
        else {
          seen[rk] = 1;
          const row = m ? (m[1] === 'note' ? DATA.CARDS[m[0]].note : DATA.CARDS[m[0]].rows[m[1]][0]) : '', want = m ? norm(row).slice(0, 5) : s.strip ? '차례 띠' : DATA.CHAIN[stp.link];
          if (fresh) ok(s.clue && !s.shut && norm(s.clue).includes(norm(want)), `${T} ${id}판 표 ${i + 1}(${stp.k}): 처음 나온 줄은 카드의 그 줄을 보인다 — 「${s.clue.slice(0, 40)}」 ⊃ 「${want}」`);
          else ok(m ? s.shut : !s.clue, `${T} ${id}판 표 ${i + 1}(${stp.k}): 다시 나온 줄은 가린다 — 「${s.clue.slice(0, 30)}」`);
          ok(s.lit3 === '000', `${T} ${id}판 표 ${i + 1}: 바른 단추를 미리 밝히지 않는다(${s.lit3})`);
          if (i % 3 === 1 || !fresh) { await t.tap(`.lane[data-lane="${(stp.ok + 1) % 3}"]`); const e = await t.at(); ok(e.i === i && e.phase === 'wait' && e.tries === 0 && e.said === 'bad' && e.lit3[stp.ok] === '1' && e.clue && !e.shut, `${T} ${id}판 표 ${i + 1}: 틀리면 까닭 · 그 줄 · 바른 단추, 세지 않음(${e.said} · ${e.lit3} · 다시 ${e.tries})`); }
        }
        ok(/기다리는 중/.test(s.tempo), `${T} ${id}판 표 ${i + 1}: 기다리는 중이라고 적는다`);
        if (i < 3 || i === N - 1) await fit(t, `${T} ${id}판 첫 바퀴 표 ${i + 1}`);
        await t.tap(`.lane[data-lane="${stp.ok}"]`);
      }
      ok(waits === N, `${T} ${id}판 첫 바퀴: 표 ${N}개 모두에서 기다림(${waits})`);
      await t.p.evaluate(() => SH.adv(1e5)); s = await t.at(); ok(s.ov === 'lap' && s.tries === 0, `${T} ${id}판: 첫 바퀴 끝 창(${s.ov})`); await fit(t, `${T} ${id}판 첫 바퀴 끝 창`);
      if (id % 2) await t.tap('[data-k="lap2"]'); else await t.p.keyboard.press('Escape');      // 단추로도 Esc 로도 둘째 바퀴
      // 둘째 바퀴: 멈추지 않는다 · 빠르기
      s = await t.at(); const up = (1 - .6) / Math.max(2, N - 2); let rate = .6;
      ok(s.mode === 'play' && s.lap === 2 && s.i === 0 && Math.abs(s.rate - .6) < 1e-6 && /둘째 바퀴.*60%/.test(s.tempo), `${T} ${id}판 둘째 바퀴: 빠르기 60% 에서 시작(${s.tempo})`);
      await t.p.evaluate(() => { const S = SH.G.S; SH.CORE.tick(S, S.C.notes[0].tn - S.t + 200); }); s = await t.at(); ok(s.phase === 'play' && s.lit3 === '000' && !s.clue && !s.g, `${T} ${id}판 둘째 바퀴: 표에서 멈추지 않고 카드 줄 · 화살표도 없다(${s.phase} · ${s.lit3})`);
      await t.tap(`.lane[data-lane="${st.steps[0].ok}"]`); rate = Math.min(1, rate + up); s = await t.at(); ok(s.i === 1 && Math.abs(s.rate - rate) < 2e-3, `${T} ${id}판 둘째 바퀴: 한 번에 맞히면 빨라진다(${s.rate})`);
      await t.p.evaluate(() => SH.toNote()); await t.tap(`.lane[data-lane="${(st.steps[1].ok + 1) % 3}"]`); rate = Math.max(.5, rate - .1); s = await t.at(); ok(s.phase === 'fail' && s.tries === 1 && Math.abs(s.rate - rate) < 2e-3 && new RegExp(Math.round(rate * 100) + '%').test(s.tempo), `${T} ${id}판 둘째 바퀴: 틀리면 되감고 느려진다(${s.tempo})`);
      await t.p.evaluate(() => { SH.toNote(); SH.lane(SH.CORE.cur(SH.G.S).ok); }); s = await t.at(); ok(s.i === 2 && Math.abs(s.rate - rate) < 2e-3, `${T} ${id}판 둘째 바퀴: 다시 해서 맞힌 표는 빠르기를 올리지 않는다`);
      await t.p.evaluate(() => { SH.toNote(); SH.CORE.tick(SH.G.S, 800); SH.toNote(-9e9); SH.adv(0); }); await t.p.evaluate(() => { const S = SH.G.S; if (S.phase === 'play') SH.CORE.tick(S, 1); SH.adv(0); });
      s = await t.at(); rate = Math.max(.5, rate - .1); ok(s.tries === 2 && Math.abs(s.rate - rate) < 2e-3, `${T} ${id}판 둘째 바퀴: 놓쳐도 느려진다(${s.rate} · 다시 ${s.tries})`);
      await fit(t, `${T} ${id}판 둘째 바퀴`);
      let first = 1; for (let g = 0; g < 40; g++) { s = await t.at(); if (s.mode !== 'play' || s.ov) break; await t.p.evaluate(() => { SH.toNote(); const c = SH.CORE.cur(SH.G.S); if (c) SH.lane(c.ok); }); const e = await t.at(); if (e.i > s.i && s.i > 2) { first++; rate = Math.min(1, rate + up); } }
      s = await t.at(); const end = await t.p.evaluate(() => ({ h2: document.querySelector('#ovBody h2').textContent, lead: document.querySelector('#ovBody .lead').textContent, cards: document.querySelectorAll('#ovBody .card').length, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k + (e.classList.contains('big') ? '!' : '') + ':' + e.dataset.act).join(), stars: !!document.querySelector('#ovBody .stars'), db: SH.db() }));
      ok(s.ov === 'end' && end.h2 === '따라 풀기 끝' && !end.stars && end.cards === st.cards.length, `${T} ${id}판: 따라 풀기 끝 창(별 없음 · 카드 ${end.cards}장)`);
      ok(Math.abs(s.rate - rate) < 3e-3 && s.first === first && end.lead.includes(`${first} / ${N}`) && end.lead.includes(Math.round(rate * 100) + '%'), `${T} ${id}판: 끝 창에 한 번에 맞힌 표 ${first} / ${N} · 빠르기 ${Math.round(rate * 100)}% — 「${end.lead}」`);
      ok(end.db.learn[id] === 1 && st.cards.every(k => end.db.cards[k]) && !end.db.clear[id], `${T} ${id}판: 따라 풂이 남고 카드가 모이고 별 기록은 없다`);
      ok(end.ks === (id < 5 ? 'go!:go,nextst:stage,home:home' : 'go!:go,home:home'), `${T} ${id}판 끝 창의 단추: ${end.ks}`); await fit(t, `${T} ${id}판 따라 풀기 끝 창`);
      if (id < 5) { await t.tap('[data-k="nextst"]'); s = await t.at(); ok(s.ov === 'intro' && /^\s*\d판/.test(await t.p.evaluate(() => document.querySelector('#ovBody .over').textContent)), `${T} ${id}판 끝 → 다음 판의 판 앞 창`); await t.p.keyboard.press('Escape'); s = await t.at(); ok(s.mode === 'title' && !s.ov, `${T} 끝난 판 위에서 연 판 앞 창을 닫으면 첫 화면(${s.mode})`); }
      else await t.tap('[data-k="home"]');
      const ti = await t.p.evaluate(id => ({ rec: document.querySelector(`[data-k="st${id}"] .rec`).textContent, next: id < 5 ? !document.querySelector(`[data-k="st${id + 1}"]`).disabled : true }), id);
      ok(/따라 풂/.test(ti.rec) && ti.next, `${T} 첫 화면: ${id}판에 「따라 풂」 · 다음 판이 열림`);
    }
    // 따라 푼 뒤의 혼자 풀기: 연습판의 기다림 없이 · 별 셋 · 다음 판 단추는 판 앞 창으로
    await t.tap('[data-k="st1"]'); ok(await t.p.evaluate(() => [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k + (e.classList.contains('big') ? '!' : '')).join()) === 'learn,go!,close', `${T} 따라 푼 판의 판 앞 창은 혼자 풀기가 큰 단추`);
    await t.tap('[data-k="go"]'); let s = await t.at(); ok(s.mode === 'play' && !s.lap && !s.tempo && await t.p.evaluate(() => SH.G.S.o.noGuide === true && !SH.G.S.o.waitAll), `${T} 혼자 풀기: 따라 풀기 아님 · 연습판의 기다림 끔`);
    await t.p.evaluate(() => { const S = SH.G.S; SH.CORE.tick(S, S.C.notes[0].tn - S.t + 200); SH.adv(0); }); s = await t.at(); ok(s.phase === 'play' && s.lit3 === '000' && !s.g && !s.clue, `${T} 혼자 풀기: 첫 표에서 멈추지 않고 화살표도 없다`);
    await t.p.evaluate(() => { for (let i = 0; i < 40 && SH.G.mode === 'play'; i++) { const c = SH.CORE.cur(SH.G.S); if (c) { if (SH.G.S.t < c.tn) SH.toNote(); SH.lane(c.ok); } else SH.toNote(); } });
    const r = await t.p.evaluate(() => ({ ov: SH.G.ovId, h2: document.querySelector('#ovBody h2').textContent, stars: document.querySelectorAll('#ovBody .stars span:not(.off)').length, clear: SH.db().clear[1], nx: document.querySelector('#ovBody [data-k="nextst"]').dataset.act }));
    ok(r.ov === 'end' && r.h2 === '풀었습니다' && r.stars === 3 && r.clear && r.clear.stars === 3 && r.nx === 'stage', `${T} 혼자 풀기: 끝까지 · 별 ${r.stars} · 다음 판 단추는 판 앞 창으로(${r.nx})`);
    await t.tap('[data-k="home"]'); ok(/★★★/.test(await t.p.evaluate(() => document.querySelector('[data-k="st1"] .rec').textContent)), `${T} 첫 화면: 별이 「따라 풂」을 갈음한다`);
    ok(!t.err.length, `${T} 오류 없음 ` + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 2) 처음 온 사람이 혼자 풀기부터 고르면 연습판 그대로 · 멈춤 · 도감 · 주소 ----------
  {
    const t = await open(1024, 640); await t.tap('[data-k="st1"]'); await t.tap('[data-k="go"]'); await t.tap('[data-k="close"]');
    await t.p.evaluate(() => SH.adv(1e5)); let s = await t.at(); ok(s.phase === 'wait' && s.g && s.lit3 === '100' && !s.lap && !s.tempo, '처음 온 사람의 혼자 풀기: 연습판의 처음 세 표는 예전대로 기다리고 화살표');
    await t.tap('.lane[data-lane="2"]'); s = await t.at(); ok(s.tries === 0 && s.said === 'bad', '연습판에서 틀리면 세지 않는다(예전 그대로)');
    await t.tap('[data-act="leave"]').catch(() => {}); await t.p.evaluate(() => SH.title());
    await t.tap('[data-k="st1"]'); await t.tap('[data-k="learn"]'); await t.p.evaluate(() => SH.adv(1e5));
    await t.p.keyboard.press('Escape'); ok((await t.at()).ov === 'pause' && await t.p.evaluate(() => document.querySelector('[data-k="again"]').dataset.act) === 'learn', '따라 풀기의 멈춤 창: 「처음부터」는 따라 풀기를 다시'); await fit(t, '멈춤 창');
    await t.tap('[data-k="again"]'); s = await t.at(); ok(s.mode === 'play' && s.lap === 1 && s.i === 0, '처음부터 = 첫 바퀴의 처음');
    await t.tap('[data-k="hbook"]'); const bk = await t.p.evaluate(() => ({ ov: SH.G.ovId, open: [...document.querySelectorAll('.v-book .card:not(.lock)')].map(e => e.dataset.card).join(), lock: document.querySelectorAll('.v-book .card.lock').length, lead: document.querySelector('.v-book .lead').textContent }));
    ok(bk.ov === 'book' && bk.open === 'c1' && bk.lock === 5 && !/별은 빠집니다/.test(bk.lead), `따라 푸는 판의 카드는 도감에서 열려 있다(${bk.open} · 잠김 ${bk.lock})`); await t.p.keyboard.press('Escape');
    await t.tap('[data-k="pause"]'); await t.tap('[data-k="leave"]'); s = await t.at(); ok(s.mode === 'title' && !s.ov && await t.p.evaluate(() => !SH.db().learn[1] && !SH.db().cards.c1), '도중에 나가면 아무것도 남지 않는다');
    ok(!t.err.length, '오류 없음 ' + t.err.join(' | ')); await t.p.close();
  }
  {
    const t = await open(1024, 640, '&all&go=3&learn', { db: { how: true } }); let s = await t.at(); ok(s.mode === 'play' && s.id === 3 && s.lap === 1, '?go=3&learn = 3판 따라 풀기로 바로'); await t.p.close();
    const u = await open(1024, 640, '&all&go=4&learn&lap=2', { db: { how: true } }); s = await u.at(); ok(s.mode === 'play' && s.id === 4 && s.lap === 2 && /둘째 바퀴/.test(s.tempo), '&lap=2 = 둘째 바퀴로 바로'); await u.p.close();
  }

  // ---------- 3) 둘째 바퀴의 시계가 정말 느리게 가는가(진짜 시계) ----------
  {
    const t = await open(1024, 640, '&all', { slow: true, db: { how: true } });
    const run = async (learn) => { await t.p.evaluate(l => { SH.start(1, l, 2); }, learn); const a = await t.p.evaluate(() => SH.G.S.t); await t.p.waitForTimeout(700); const c = await t.p.evaluate(() => SH.G.S.t); return c - a; };
    let good = false, d1 = 0, d2 = 0; for (let g = 0; g < 3 && !good; g++) { d1 = await run(false); d2 = await run(true); good = d1 > 300 && d2 / d1 > .45 && d2 / d1 < .78; }
    ok(good, `둘째 바퀴의 시계는 0.6배로 간다(0.7초 동안 혼자 풀기 ${Math.round(d1)} · 둘째 바퀴 ${Math.round(d2)})`); ok(!t.err.length, '오류 없음 ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 4) 컨트롤러: 새 창마다 방향만으로 모든 단추에 닿는가 · 첫 자리 ----------
  for (const [w, h] of [[1280, 720], [1024, 640]]) {
    const t = await open(w, h, '', { pad: true, db: { how: true } }), T = `${w}×${h} 컨트롤러`; await t.press('down');
    const see = async (name, min) => { const r = await t.p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length && r.n >= (min || 1), `${T} ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); };
    const cur = () => t.p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : null; });
    await t.p.evaluate(() => { PD.key = 'st1'; PD.sync(); }); await t.press('A'); ok((await t.at()).ov === 'intro' && await cur() === 'learn', `${T} A 로 판 앞 창 · 첫 자리는 따라 풀기: ${await cur()}`); await see('판 앞 창', 3);
    await t.press('A'); let s = await t.at(); ok(s.mode === 'play' && s.lap === 1, `${T} A 로 따라 풀기 시작`); await see('따라 풀기 화면', 5);
    await t.p.evaluate(() => SH.adv(1e5)); await t.press('Y'); ok((await t.at()).i === 1, `${T} 기다리는 표에서 Y = 왼쪽 단추`);
    await t.p.evaluate(() => { for (let i = 0; i < 40 && document.querySelector('#ov').hidden; i++) { SH.adv(1e5); const c = SH.CORE.cur(SH.G.S); if (c) SH.lane(c.ok); } });
    ok((await t.at()).ov === 'lap' && await cur() === 'lap2', `${T} 첫 바퀴 끝 창 · 첫 자리는 둘째 바퀴: ${await cur()}`); await see('첫 바퀴 끝 창', 2);
    await t.press('B'); s = await t.at(); ok(s.mode === 'play' && s.lap === 2 && !s.ov, `${T} B 로 닫아도 둘째 바퀴`);
    await t.p.evaluate(() => { for (let i = 0; i < 40 && SH.G.mode === 'play'; i++) { SH.toNote(); const c = SH.CORE.cur(SH.G.S); if (c) SH.lane(c.ok); } });
    ok((await t.at()).ov === 'end' && await cur() === 'go', `${T} 따라 풀기 끝 창 · 첫 자리는 혼자 풀기: ${await cur()}`); await see('따라 풀기 끝 창', 3);
    await t.press('B'); s = await t.at(); ok(s.mode === 'title' && !s.ov, `${T} 끝 창에서 B = 판 고르기`);
    ok(!t.err.length, `${T} 오류 없음 ` + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 5) 예전 흐름(?lv=2) ----------
  {
    const t = await open(1280, 720, '&lv=2'); await t.tap('[data-k="st1"]');
    const v = await t.p.evaluate(() => ({ ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), card: !!document.querySelector('#ovBody .card'), how: SH.OLD }));
    ok(v.ks === 'go,close' && !v.card && v.how, `lv=2 의 판 앞 창은 예전 그대로(시작 · 닫기, 카드 없음): ${v.ks}`);
    await t.tap('[data-k="go"]'); await t.tap('[data-k="close"]'); await t.p.evaluate(() => SH.adv(1e5)); const s = await t.at(); ok(s.phase === 'wait' && s.lit3 === '100' && !s.lap, 'lv=2 의 1판은 연습판 화살표'); await t.p.close();
  }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
