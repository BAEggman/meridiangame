// 따라 풀기 검사: node test/learn.cjs
// 판을 누르면 카드가 먼저 나오는가 · 따라 풀기가 다섯 판 모두 끝까지 도는가(펴 놓은 패 → 덮은 패) · 예상표가 후보를 모두 싣고 답의 줄이 실제 분포와 같은가
// · 예상표만 보고도 후보를 가릴 수 있는가 · 숫자 답 꼴에는 풀어 둔 셈과 빈칸 셈이 나오는가 · 마지막 패는 예상표를 덮는가 · 끝나면 카드가 모이고 다음 판이 열리고 별은 안 남는가
// · 혼자 풀기는 예상표 없이 예전 규칙 그대로인가 · 창 크기 넷에서 넘치지 않는가 · 컨트롤러로 모든 단추에 닿는가
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
const UI = fs.readFileSync(__dirname + '/ui.cjs', 'utf8'), WALK = UI.match(/^const WALK = `([^`]*)`;$/m)[1], AIM = UI.match(/^const AIM = `([\s\S]*?)`;$/m)[1];      // 컨트롤러 검사는 ui.cjs 의 것을 그대로 쓴다
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const BTN = { L: 4, R: 5, ZL: 6, ZR: 7, minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
// 넘침: 가로로 안 넘친다 · 단추끼리 안 겹친다 · 창의 아래 단추 줄은 늘 창 안 · 넓은 화면에서는 물음 줄의 단추가 창 안
const FIT = `(() => { const out = [], ov = !document.querySelector('#ov').hidden, wide = innerWidth >= 760 && innerHeight >= 520, F = document.querySelector('#field').getBoundingClientRect();
  const R = e => { const r = e.getBoundingClientRect(); if (ov || !wide || !e.closest('#field') || e.id === 'field') return r; const t = Math.max(r.top, F.top), b = Math.min(r.bottom, F.bottom); return { left: r.left, right: r.right, top: t, bottom: Math.max(t, b), width: r.width, height: Math.max(0, b - t) }; };      // 넓은 화면의 결과 칸은 안에서 굴러간다 — 칸 밖으로 굴러 나간 부분은 보이지 않으니 셈에서 뺀다
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  const bs = [...document.querySelectorAll(ov ? '#ovBody button' : '#scrGame button')].filter(e => e.offsetParent);
  for (const e of bs) { const r = R(e); if (r.right > innerWidth + 1 || r.left < -1) out.push('단추가 창 옆으로 ' + e.dataset.k); if ((ov && e.closest('.row.end') || !ov && wide && !e.closest('#field')) && (r.bottom > innerHeight + 1 || r.top < -1)) out.push('단추가 창 밖 ' + e.dataset.k); }
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = R(bs[i]), c = R(bs[j]); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) out.push('겹침 ' + bs[i].dataset.k + '×' + bs[j].dataset.k); }
  for (const e of document.querySelectorAll('.exp, .work, .conv')) { const r = R(e), f = R(document.querySelector('#field')); if (r.width && (r.right > f.right + 1 || r.left < f.left - 1)) out.push('예상표 · 셈이 칸보다 넓음'); }
  for (const e of document.querySelectorAll('.exp li, .exp h4, .exp .xn, .work, .conv, .ways li, #said p')) { if (e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 14.9) out.push('글자가 작음 ' + e.className + ' ' + getComputedStyle(e).fontSize); }
  return out; })()`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.db) localStorage.setItem('yukjong.v1', JSON.stringify(o.db)); }, o);
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.YJ && document.querySelector("#stages li")');
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('못 누름 ' + s); e.click(); }, s);
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const ov = () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : YJ.G.ovId);
    // 지금 걸음의 모습
    const at = () => p.evaluate(() => { const S = YJ.G.S, P = S && S.P[S.i], a = P && YJ.CORE.ask(P), q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
      return { mode: YJ.G.mode, ov: q('#ov').hidden ? '' : YJ.G.ovId, learn: !!(S && S.learn), id: S && S.id, i: S && S.i, n: S && S.P.length, over: !!(S && S.over), open: !!(P && P.open), cover: !!(P && P.cover), phase: P && P.phase, kind: P && P.def.kind, askK: P && P.def.ask || '', par: P && P.def.par, crosses: P && P.def.crosses, done: P ? P.order.length : 0, follow: !!(P && P.def.follow),
        ans: a && a.ans, ids: a ? a.list.map(x => x[0]) : [], ready: !!(a && a.ready), where: q('#where').textContent, gens: q('#gens').hidden, stars: q('#stars').hidden, cls: q('#mystery') ? q('#mystery').className : '', tag: q('#mystery .tag') ? q('#mystery .tag').textContent : '',
        guide: q('#said p.guide') ? q('#said p.guide').textContent : '', said: q('#said p') ? q('#said p').className : '', exp: qa('.exp:not(.shut)').length, shut: qa('.exp.shut').length, on: qa('.exp li.on').map(e => e.dataset.id), rows: qa('.exp:not(.shut)').map(e => [...e.querySelectorAll('li[data-id]')].map(x => x.dataset.id).join()),
        shown: qa('.opt.shown').map(e => e.dataset.id), work: q('.work') ? q('.work').textContent : '', conv: qa('.conv').length, point: qa('.point').length, help: !!(S && S.help) }; });
    const right = async () => { const a = await p.evaluate(() => { const S = YJ.G.S, a = YJ.CORE.ask(S.P[S.i]); return a.ans; }); await tap(`[data-act="ans"][data-id="${a}"]`); await p.waitForTimeout(90); };
    return { p, err, tap, press, ov, at, right, settle: () => p.waitForTimeout(40) };
  };

  // ---------- 0) 규칙: 차례 · 예상표 · 풀어 둔 셈 ----------
  {
    const t = await open(1280, 720);
    const R = await t.p.evaluate(() => {
      const C = YJ.CORE, ST = YJ.DATA.STAGES, out = [], same = (a, b) => JSON.stringify(a) === JSON.stringify(b), near = (a, b) => a.length === b.length && a.every((x, i) => x.k === b[i].k && Math.abs(x.p - b[i].p) < 1e-9);
      for (const st of ST) for (let seed = 1; seed <= 12; seed++) {
        const plan = C.learnPlan(st.id, seed), S = C.newStage(st.id, seed, { plan }), tag = `${st.id}판 씨앗 ${seed}`, e = [];
        if (plan.length !== st.puzzles.length * 2) e.push('걸음 수');
        plan.forEach((x, k) => { const def = st.puzzles[x.i], calc = def.kind === 'map' && def.ask !== 'arr';
          if (x.i !== Math.floor(k / 2) || x.open !== (k % 2 === 0)) e.push('차례 ' + k);
          if (x.open && !same(x.truth, def.pool[0])) e.push('펴 놓은 패는 첫 답 ' + k);
          if (!def.pool.some(v => same(v, x.truth))) e.push('답이 후보 묶음 밖 ' + k);
          if (!x.open && calc && same(x.truth, def.pool[0])) e.push('숫자 답 꼴이 방금과 같은 수 ' + k);
          if (!!x.cover !== (k === plan.length - 1)) e.push('덮는 것은 마지막만 ' + k); });
        if (!S.learn || S.P.length !== plan.length) e.push('판 만들기');
        S.P.forEach((P, k) => { const def = st.puzzles[P.src];
          if (P.open && P.def.follow) e.push('펴 놓은 패에 덤 문제 ' + k); if (!P.open && !!P.def.follow !== !!def.follow) e.push('덮은 패의 덤 문제가 바뀜 ' + k);
          const a = C.ask(Object.assign({}, P, { order: ['x'] })), calc = def.kind === 'map' && def.ask !== 'arr';
          for (const c of def.crosses) { const E = C.expect(P, c);
            if (calc) { if (E) e.push('숫자 답 꼴에 예상표 ' + k); continue; }
            if (!E) { e.push('예상표 없음 ' + k + c); continue; }
            if (E.rows.map(r => r.id).sort().join() !== a.list.map(x => x[0]).sort().join()) e.push('예상표의 줄이 고를 것과 다름 ' + k + c);
            if (E.truth !== a.ans) e.push('예상표의 답 줄 ' + k + c);
            for (const r of E.rows) { const sum = r.probs.reduce((s, x) => s + x.p, 0); if (Math.abs(sum - 1) > 1e-9) e.push('확률의 합 ' + k + c + r.id + sum); if (!r.say || /NaN|undefined/.test(r.say + r.name)) e.push('줄의 말 ' + k + c + r.id); if (r.name !== a.list.find(x => x[0] === r.id)[1]) e.push('줄 이름 ' + k + c + r.id); }
            const kind = def.kind === 'map' ? 'two' : def.kind; if (!near(E.rows.find(r => r.id === E.truth).probs, C.dist(kind, P.truth, c))) e.push('답 줄이 실제 분포와 다름 ' + k + c);
            if (!E.note) e.push('덧말 없음 ' + k + c); }
          if (!calc) { const ids = a.list.map(x => x[0]); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { if (!def.crosses.some(c => { const E = C.expect(P, c), A = E.rows.find(r => r.id === ids[i]).probs, B = E.rows.find(r => r.id === ids[j]).probs; return !near(A, B); })) e.push(`예상표로 못 가림 ${ids[i]}·${ids[j]} ` + k); } }
          const W0 = C.work(P); if (calc !== !!W0) e.push('풀어 둔 셈 유무 ' + k);
        });
        // 규칙만으로 끝까지: 교배 → 답 → 덤 → 다음
        let guard = 0; while (!S.over && guard++ < 60) { const P = C.cur(S), def = P.def, calc = def.kind === 'map' && def.ask !== 'arr';
          if (P.phase === 'main' && !P.order.length) { C.cross(S, def.crosses[0]);
            if (calc) { const W = C.work(P), a = C.ask(P), ans = a.list.find(x => x[0] === a.ans)[1], num = ans.replace(/ (cM|%)$/, '');
              if (!W.full.includes(num)) e.push('풀어 둔 셈에 답이 없음 ' + W.full + ' / ' + ans); if ((W.blank.split('□').length - 1) < 3) e.push('빈칸 셈에 빈칸이 셋보다 적음 ' + W.blank); if (W.blank.includes('= ' + num)) e.push('빈칸 셈이 답을 적어 둠 ' + W.blank); } }
          const a = C.ask(P), r = C.answer(S, a.ans); if (!r || !r.ok) { e.push('답이 안 맞음 ' + S.i); break; }
          if (r.next !== 'follow') C.advance(S); }
        if (!S.over) e.push('끝까지 안 감');
        out.push([tag, e]);
      }
      const real = C.newStage(1, 0); return { out, real: !real.learn && real.P.every(P => P.open === undefined && P.cover === undefined) };
    });
    for (const [tag, e] of R.out) ok(!e.length, `${tag}: 차례 · 예상표 · 셈 ${e.slice(0, 4).join(' | ')}`);
    ok(R.real, '혼자 풀기의 판에는 펴 놓은 패 · 덮어 둔 표가 없다');
    ok(!t.err.length, '오류 없음(규칙) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 1) 판 앞 창 ----------
  {
    const t = await open(1280, 720);
    await t.tap('[data-k="st1"]');
    const v = await t.p.evaluate(() => ({ ov: YJ.G.ovId, card: !!document.querySelector('#ovBody .card:not(.locked) table'), short: document.querySelector('#ovBody .card .short').textContent, big: document.querySelector('#ovBody .big').dataset.k, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), ways: document.querySelectorAll('#ovBody .ways li').length, st2: document.querySelector('[data-k="st2"]').disabled }));
    ok(v.ov === 'intro' && v.card && /aa 자손 하나면 Aa/.test(v.short), `판 앞 창에 그 판의 카드가 열려 있다: ${v.short}`);
    ok(v.ks === 'learn,go,close' && v.big === 'learn' && v.ways === 2, `단추는 따라 풀기(큰 것) · 혼자 풀기 · 닫기: ${v.ks} · ${v.big}`);
    ok(v.st2, '처음에는 2판이 잠겨 있다'); ok(!(await t.p.evaluate(FIT)).length, '판 앞 창이 넘치지 않는다 ' + (await t.p.evaluate(FIT)).join());
    await t.p.keyboard.press('Escape'); ok(await t.ov() === '' && await t.p.evaluate(() => YJ.G.mode === 'title' && !YJ.G.S), 'Esc 로 닫으면 첫 화면 그대로');
    // 처음 온 사람이 혼자 풀기를 고르면 놀이법 → 예전의 연습판 화살표
    await t.tap('[data-k="st1"]'); await t.tap('[data-k="go"]'); ok(await t.ov() === 'how', '처음에는 놀이법부터'); ok(/따라 풀기/.test(await t.p.evaluate(() => document.querySelector('#ovBody').textContent)), '놀이법에 따라 풀기 한 줄');
    await t.tap('#ovBody [data-act="close"]'); let s = await t.at();
    ok(s.mode === 'game' && !s.learn && s.point === 1 && !s.exp && !s.work && !s.gens && !s.stars, '처음 온 사람의 혼자 풀기: 연습판 화살표 · 예상표 없음 · 계절과 별 보임');
    ok(!t.err.length, '오류 없음(판 앞 창) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 2) 다섯 판을 따라 푼다 ----------
  for (const [w, h] of [[1280, 720], [1024, 700], [390, 844], [844, 390]]) {
    const t = await open(w, h, '&seed=' + (w + 3)); let wrongOnce = false, viaNext = false;
    for (const id of [1, 2, 3, 4, 5]) {
      if (!viaNext) { ok(!(await t.p.evaluate(id => document.querySelector(`[data-k="st${id}"]`).disabled, id)), `${w} ${id}판이 열려 있다(앞 판을 따라 풀면 열린다)`); await t.tap(`[data-k="st${id}"]`); }
      ok(await t.ov() === 'intro' && await t.p.evaluate(id => document.querySelector('#ovBody .over').textContent.startsWith(id + '판'), id), `${w} ${id}판의 판 앞 창`);
      ok(!(await t.p.evaluate(FIT)).length, `${w} ${id}판 앞 창이 넘치지 않는다 ` + (await t.p.evaluate(FIT)).join());
      await t.tap('[data-k="learn"]'); if (id === 1) { ok(await t.ov() === 'how', `${w} 처음에는 놀이법`); await t.tap('#ovBody [data-act="close"]'); }
      let s = await t.at(); ok(s.mode === 'game' && s.learn && s.i === 0 && s.n % 2 === 0, `${w} ${id}판 따라 풀기 시작(${s.n}걸음)`);
      const n = s.n;
      for (let k = 0; k < n; k++) {
        s = await t.at(); const tag = `${w} ${id}판 ${k + 1}걸음`, calc = s.kind === 'map' && s.askK !== 'arr';
        ok(s.i === k && s.open === (k % 2 === 0) && s.cover === (k === n - 1), `${tag}: ${s.open ? '펴 놓은 패' : '덮은 패'}${s.cover ? ' · 표를 덮음' : ''}`);
        ok(/따라 풀기/.test(s.where) && s.where.includes(`${k + 1} / ${n}`) && s.gens && s.stars, `${tag}: 윗줄에 「따라 풀기 k / n」 · 계절과 별은 숨김(${s.where})`);
        ok(s.open ? s.cls === 'open' && /^펴 놓은 패/.test(s.tag) : s.cls === 'shut' && /^덮은 패/.test(s.tag), `${tag}: 이름표 ${s.tag}`);
        ok(s.guide.length > 10 && s.point === 0, `${tag}: 할 일 한 줄이 있고 화살표는 없다`);
        if (calc) ok(s.work.length > 10, `${tag}: 교배 전에도 셈 줄이 보인다`);
        if (s.par > 0) ok(!s.ready, `${tag}: 교배 전에는 못 고른다`);
        // 교배(성 판은 두 교배를 다 해 본다)
        const cs = s.kind === 'sex' ? s.crosses : [s.crosses[0]];
        for (const c of cs) { await t.tap(`[data-act="cross"][data-c="${c}"]`); await t.settle(); }
        s = await t.at();
        if (calc) {
          ok(!s.exp && !s.shut, `${tag}: 숫자 답 꼴에는 예상표 대신 셈`);
          ok(s.open ? !s.work.includes('□') && /풀어 둔 셈/.test(s.work) : (s.work.split('□').length - 1) >= 3 && /빈칸 셈/.test(s.work), `${tag}: ${s.open ? '풀어 둔 셈' : '빈칸 셈'} — ${s.work.slice(0, 60)}`);
        } else if (s.cover) {
          ok(s.shut === cs.length && !s.exp && !s.on.length, `${tag}: 예상표가 덮여 있다`);
          const help0 = await t.p.evaluate(() => Object.keys(YJ.G.S.P[YJ.G.S.i].peek).length);
          await t.tap(`[data-act="peek"][data-c="${cs[0]}"]`); await t.settle(); s = await t.at();
          ok(help0 === 0 && s.exp === 1 && s.shut === cs.length - 1, `${tag}: 들춰 보면 그 교배의 예상표가 나온다`);
        } else {
          ok(s.exp === cs.length && s.rows.every(r => r.split(',').sort().join() === s.ids.slice().sort().join()), `${tag}: 교배마다 예상표 · 줄은 고를 것 전부(${s.rows[0]})`);
          ok(s.open ? s.on.length === cs.length && s.on.every(x => x === s.ans) : !s.on.length, `${tag}: ${s.open ? '답의 줄이 밝혀져 있다' : '답의 줄을 밝히지 않는다'}`);
        }
        if (s.kind === 'epi') ok(s.conv === cs.length, `${tag}: 16칸(4칸) 비로 바꾼 줄`);
        ok(s.open ? s.shown.join() === String(s.ans) : !s.shown.length, `${tag}: ${s.open ? '금빛 테두리의 답' : '답 표시 없음'}`);
        const fit = await t.p.evaluate(FIT); ok(!fit.length, `${tag}: 넘치지 않는다 ${fit.join()}`);
        // 덮은 패에서 한 번 틀려 본다
        if (!s.open && !wrongOnce) { wrongOnce = true; const wr = s.ids.find(x => x !== s.ans); await t.tap(`[data-act="ans"][data-id="${wr}"]`); await t.settle(); const s2 = await t.at();
          ok(s2.said === 'bad' && s2.i === k && await t.p.evaluate(wr => document.querySelector(`[data-act="ans"][data-id="${wr}"]`).disabled, wr), `${tag}: 틀리면 까닭 한 문장 · 그 답은 잠긴다`); }
        await t.right(); s = await t.at();
        if (s.phase === 'follow') { ok(!s.open && s.follow, `${tag}: 덤 문제는 덮은 패에만`); ok(/첫 걸음/.test(await t.p.evaluate(() => document.querySelector('#said').textContent)), `${tag}: 덤 문제에 첫 걸음 한 줄`); await t.right(); s = await t.at(); }
        ok(s.ov === 'solve', `${tag}: 풀이 창`);
        const btn = await t.p.evaluate(() => document.querySelector('#ovBody [data-k="next"]').textContent), head = await t.p.evaluate(() => document.querySelector('#ovBody .over').textContent);
        ok(btn === (k === n - 1 ? '따라 풀기 끝내기' : k % 2 === 0 ? '패를 덮고 같은 꼴 풀기' : '다음 패') && /따라 풀기/.test(head), `${tag}: 풀이 창의 단추 「${btn}」`);
        const fit2 = await t.p.evaluate(FIT); ok(!fit2.length, `${tag}: 풀이 창이 넘치지 않는다 ${fit2.join()}`);
        await t.tap('[data-k="next"]'); await t.settle();
      }
      s = await t.at(); const e = await t.p.evaluate(() => ({ h: document.querySelector('#ovBody h2').textContent, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k).join(), big: document.querySelector('#ovBody .big').dataset.k, card: !!document.querySelector('#ovBody .card:not(.locked) table'), stars: document.querySelectorAll('#ovBody .stars3').length, db: YJ.db(), bad: /NaN|undefined/.test(document.querySelector('#ovBody').innerHTML) }));
      ok(s.ov === 'clear' && e.h === '따라 풀기 끝' && e.card && !e.stars && !e.bad, `${w} ${id}판: 따라 풀기 끝 창 · 카드 · 별 없음`);
      ok(e.ks === (id < 5 ? 'go,nexts,home' : 'go,home') && e.big === 'go', `${w} ${id}판: 끝 창의 단추 ${e.ks}`);
      ok(e.db.learn[id] === 1 && e.db.cards[id] === 1 && !e.db.done[id] && !e.db.runs[id], `${w} ${id}판: 저장 — 따라 풂 · 카드 · 별 기록은 없음`);
      const fit3 = await t.p.evaluate(FIT); ok(!fit3.length, `${w} ${id}판: 끝 창이 넘치지 않는다 ${fit3.join()}`);
      await t.p.keyboard.press('Escape'); ok(await t.ov() === 'clear', `${w} ${id}판: 끝 창은 Esc 로 닫히지 않는다`);
      if (id < 5 && id % 2) { await t.tap('[data-k="nexts"]'); viaNext = true; } else { await t.tap('[data-k="home"]'); viaNext = false; }
    }
    const ti = await t.p.evaluate(() => ({ mode: YJ.G.mode, lrn: document.querySelectorAll('#stages .rec .lrn').length, open: document.querySelectorAll('#stages .stage:not(:disabled)').length, star: /★/.test(document.querySelector('#stages').textContent), over: document.querySelector('#scrTitle').scrollWidth > innerWidth + 1 }));
    ok(ti.mode === 'title' && ti.lrn === 5 && ti.open === 5 && !ti.star && !ti.over, `${w} 첫 화면: 「따라 풂」 다섯 · 다섯 판 모두 열림 · 별 없음`);
    ok(!t.err.length, `${w} 오류 없음(따라 풀기) ` + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 3) 따라 푼 뒤의 혼자 풀기: 예전 규칙 그대로 ----------
  {
    const t = await open(1024, 700, '', { db: { how: true, learn: { 1: 1 }, cards: { 1: 1 } } });
    ok(await t.p.evaluate(() => !document.querySelector('[data-k="st2"]').disabled && document.querySelector('[data-k="st3"]').disabled && !!document.querySelector('[data-k="st1"] .lrn')), '1판을 따라 풀면 2판이 열리고 3판은 잠겨 있다');
    await t.tap('[data-k="st1"]'); ok(await t.p.evaluate(() => document.querySelector('#ovBody .big').dataset.k) === 'go', '따라 푼 판의 판 앞 창은 혼자 풀기가 큰 단추');
    await t.tap('[data-k="go"]'); let s = await t.at();
    ok(s.mode === 'game' && !s.learn && s.point === 0 && !s.gens && !s.stars && s.cls === '' && !/패/.test(s.tag), '혼자 풀기: 따라 푼 사람에게는 연습판 화살표가 없다 · 계절과 별 보임');
    for (let k = 0; k < 2; k++) { await t.tap('[data-act="cross"][data-c="test1"]'); await t.settle(); s = await t.at(); ok(!s.exp && !s.shut && !s.work && !s.shown.length && !s.conv, `혼자 풀기 ${k + 1}: 예상표 · 셈 · 답 표시가 없다`); await t.right(); ok(await t.ov() === 'solve' && await t.p.evaluate(() => document.querySelector('#ovBody [data-k="next"]').textContent) === (k ? '판 끝내기' : '다음 수수께끼'), `혼자 풀기 ${k + 1}: 풀이 창의 단추는 예전 그대로`); await t.tap('[data-k="next"]'); await t.settle(); }
    const e = await t.p.evaluate(() => ({ ov: YJ.G.ovId, stars: document.querySelectorAll('#ovBody .stars3 .on').length, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k).join(), db: YJ.db() }));
    ok(e.ov === 'clear' && e.stars === 3 && e.db.done[1] && e.db.runs[1] === 1, `혼자 풀기를 끝내면 별 셋 · 기록(${e.stars})`);
    await t.tap('[data-k="nexts"]'); ok(await t.ov() === 'intro' && await t.p.evaluate(() => document.querySelector('#ovBody .over').textContent.startsWith('2판') && document.querySelector('#ovBody .big').dataset.k === 'learn'), '끝 창의 「다음 판」은 2판의 판 앞 창(따라 풀기가 큰 단추)');
    await t.tap('#ovBody [data-k="close"]'); ok(await t.p.evaluate(() => YJ.G.mode === 'title' && !YJ.G.S && /★★★/.test(document.querySelector('[data-k="st1"] .rec').textContent) && !document.querySelector('[data-k="st1"] .lrn')), '끝난 판 위에서 연 창을 닫으면 첫 화면 · 별이 「따라 풂」을 대신한다');
    // 따라 풀다 그만두기 · 도감
    await t.tap('[data-k="st2"]'); await t.tap('[data-k="learn"]'); await t.tap('[data-act="book"]');
    ok(await t.ov() === 'book' && await t.p.evaluate(() => document.querySelectorAll('#ovBody .card:not(.locked)').length === 2 && !/별이 꺼집니다/.test(document.querySelector('#ovBody').textContent)), '따라 푸는 판의 카드는 도감에서 열려 있다');
    await t.tap('#ovBody [data-k="close"]'); await t.tap('[data-act="cross"][data-c="test2"]'); await t.settle(); await t.tap('[data-act="quit"]'); ok(await t.ov() === 'quit', '교배한 뒤 그만두면 되묻는다'); await t.tap('[data-k="quitOk"]');
    ok(await t.p.evaluate(() => YJ.G.mode === 'title' && !YJ.db().learn[2] && document.querySelector('[data-k="st3"]').disabled), '따라 풀다 그만두면 따라 풂이 안 남고 3판은 잠긴 그대로');
    // 그만둔 뒤 다시 혼자 풀기를 열면 깨끗한 판
    await t.tap('[data-k="st2"]'); await t.tap('[data-k="go"]'); s = await t.at(); ok(s.mode === 'game' && !s.learn && s.i === 0 && s.done === 0 && !s.gens && !s.exp && s.cls === '', '그만둔 뒤 혼자 풀기를 열면 새 판(예상표 없음 · 계절 보임)');
    ok(!t.err.length, '오류 없음(혼자 풀기) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 4) 주소 ----------
  {
    let t = await open(1024, 700, '&go=3&learn'); let s = await t.at();
    ok(s.mode === 'game' && s.learn && s.id === 3 && s.open && s.n === 6, '?go=3&learn 은 3판 따라 풀기로 바로'); await t.p.close();
    t = await open(1024, 700, '&go=3'); s = await t.at(); ok(s.mode === 'game' && !s.learn && s.id === 3 && s.n === 3, '?go=3 은 예전처럼 혼자 풀기'); await t.p.close();
    t = await open(1024, 700, '&lv=2', { db: { how: true, learn: { 1: 1 }, cards: { 1: 1 } } });
    ok(await t.p.evaluate(() => YJ.OLD && document.querySelector('[data-k="st2"]').disabled && !document.querySelector('.lrn')), '?lv=2(예전 흐름): 따라 풂이 판을 열지 않고 표시도 없다');
    await t.tap('[data-k="st1"]'); s = await t.at(); ok(s.ov === '' && s.mode === 'game' && !s.learn && s.point === 1, '?lv=2: 판을 누르면 판 앞 창 없이 바로 시작(연습판 화살표)');
    ok(!t.err.length, '오류 없음(주소) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 5) 컨트롤러 ----------
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const t = await open(w, h, '&seed=9', { pad: true, db: { how: true } }); await t.press('up'); await t.settle();
    await t.press('A'); ok(await t.ov() === 'intro' && await t.p.evaluate(() => document.querySelector('.padc') && document.querySelector('.padc').dataset.k) === 'learn', `${w} 컨트롤러: A 로 판 앞 창 · 손은 따라 풀기에`);
    let wk = await t.p.evaluate(WALK), am = await t.p.evaluate(AIM); ok(wk.miss.length === 0 && wk.nokey.length === 0 && !am.length, `${w} 컨트롤러: 판 앞 창의 모든 단추에 닿는다 ${JSON.stringify(wk.miss)} ${am.join()}`);
    await t.press('A'); let s = await t.at(); ok(s.mode === 'game' && s.learn, `${w} 컨트롤러: A 로 따라 풀기 시작`);
    ok(await t.p.evaluate(() => document.querySelector('.padc').classList.contains('cross')), `${w} 컨트롤러: 손은 교배에`);
    await t.press('A'); await t.settle(); s = await t.at(); ok(s.done === 1 && await t.p.evaluate(() => document.querySelector('.padc').classList.contains('shown')), `${w} 컨트롤러: 교배 뒤 손은 금빛 테두리의 답에`);
    wk = await t.p.evaluate(WALK); ok(wk.miss.length === 0 && wk.nokey.length === 0, `${w} 컨트롤러: 따라 푸는 화면의 모든 단추에 닿는다 ${JSON.stringify(wk.miss)} ${JSON.stringify(wk.nokey)}`);
    await t.press('A'); await t.p.waitForTimeout(120); ok(await t.ov() === 'solve', `${w} 컨트롤러: A 로 답 → 풀이 창`); await t.press('B'); ok(await t.ov() === 'solve', `${w} 컨트롤러: 풀이 창은 B 로 닫히지 않는다`); await t.press('A'); await t.settle();
    // 마지막 걸음까지 가서 덮어 둔 표를 컨트롤러로 들춘다
    await t.p.evaluate(async () => { const S = YJ.G.S; while (S.i < S.P.length - 1) { const P = S.P[S.i]; if (!P.order.length) YJ.cross(P.def.crosses[0]); await YJ.ans(YJ.CORE.ask(P).ans); await new Promise(r => setTimeout(r, 30)); if (!document.querySelector('#ov').hidden) YJ.next(); } });
    await t.settle(); await t.tap('[data-act="cross"]'); await t.settle(); s = await t.at(); ok(s.cover && s.shut === 1, `${w} 컨트롤러: 마지막 걸음 — 덮어 둔 예상표`);
    wk = await t.p.evaluate(WALK); ok(wk.miss.length === 0 && wk.nokey.length === 0, `${w} 컨트롤러: 「들춰 보기」에도 닿는다 ${JSON.stringify(wk.miss)} ${JSON.stringify(wk.nokey)}`);
    await t.p.evaluate(() => { PD.key = document.querySelector('.peek').dataset.k; PD.sync(); }); await t.press('A'); await t.settle(); s = await t.at(); ok(s.exp === 1 && !s.shut, `${w} 컨트롤러: A 로 들춰 본다`);
    await t.right(); await t.press('A'); await t.settle(); ok(await t.ov() === 'clear' && await t.p.evaluate(() => document.querySelector('.padc').dataset.k) === 'go', `${w} 컨트롤러: 끝 창 · 손은 혼자 풀기에`);
    wk = await t.p.evaluate(WALK); am = await t.p.evaluate(AIM); ok(wk.miss.length === 0 && !am.length, `${w} 컨트롤러: 끝 창의 모든 단추에 닿는다 ${JSON.stringify(wk.miss)} ${am.join()}`);
    ok(!t.err.length, `${w} 오류 없음(컨트롤러) ` + t.err.join(' | ')); await t.p.close();
  }

  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
