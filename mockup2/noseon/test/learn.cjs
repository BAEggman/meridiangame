// 따라 풀기 검사: node test/learn.cjs
// 판을 누르면 지름길이 먼저 나오는가 · 따라 풀기가 다섯 판 모두 끝까지 도는가 · 물음마다 「먼저 해 보기」가 제 꼴로 나오는가(역 닫아 보기 · 표 들여다보기 · 저해제 넣어 보기 · 그려 보기 · 우회로 · ATP 로 바꾸기)
// · 닫아 본 결과가 규칙과 같고 검사표와 맞는 곳이 답 하나뿐인가 · 해 보기는 틀림으로 세지 않는가 · 귀띔 사다리가 세 단으로 열리는가 · 마지막 물음은 해 보기를 덮는가
// · 끝나면 다음 판이 열리고 별은 안 남는가 · 혼자 풀기는 해 보기 없이 예전 규칙 그대로인가 · 창 크기 넷에서 넘치지 않는가 · 컨트롤러로 모든 단추에 닿는가
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
const UI = fs.readFileSync(__dirname + '/ui.cjs', 'utf8'), { WALK, AIM } = new Function(UI.slice(UI.indexOf('const GO ='), UI.indexOf('const BTN')) + '; return { WALK, AIM };')();      // 컨트롤러 검사는 ui.cjs 의 것을 그대로 쓴다
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const BTN = { minus: 8, plus: 9, up: 12, down: 13, left: 14, right: 15, A: 1, B: 0, X: 3, Y: 2 };
const KIND = { g1: 'tk', g2: 'tk', g3: 'tk', g4: '', d1: 'cut', d2: 'cut', d3: 'cut', d4: 'cut', a1: 'tk', a2: '', a3: 'sum', a4: 'skip', a5: '', k1: 'kin', k2: 'kin', k3: 'kin', k4: 'reveal', k5: 'reveal', c1: 'cut', c2: 'cut', c3: 'cut' };
// 넘침: 가로로 안 넘친다 · 노선도 밖의 단추끼리 안 겹친다 · 창의 아래 단추 줄은 늘 창 안 · 넓은 화면에서는 해 보기 칸과 장부가 창 안
const FIT = `(() => { const out = [], R = e => e.getBoundingClientRect(), ov = !document.querySelector('#ov').hidden, wide = innerWidth >= 760 && innerHeight >= 475;
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  const g = document.querySelector('#scrGame'); if (!ov && !g.hidden && g.scrollWidth > g.clientWidth + 1) out.push('판이 가로로 넘침');
  const bs = [...document.querySelectorAll(ov ? '#ovBody button' : '#scrGame button')].filter(e => e.offsetParent);
  for (const e of bs) { const r = R(e); if (r.right > innerWidth + 1 || r.left < -1) out.push('단추가 창 옆으로 ' + e.dataset.k); if ((ov && e.closest('.row.end') || !ov && wide && !e.closest('#side')) && (r.bottom > innerHeight + 1 || r.top < -1)) out.push('단추가 창 밖 ' + e.dataset.k); }
  const nb = bs.filter(e => !e.closest('#mapBox'));
  for (let i = 0; i < nb.length; i++) for (let j = i + 1; j < nb.length; j++) { const a = R(nb[i]), c = R(nb[j]); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) out.push('겹침 ' + nb[i].dataset.k + '×' + nb[j].dataset.k); }
  const lab = document.querySelector('#lab'), led = document.querySelector('#led');
  if (!ov && lab.offsetParent) { const r = R(lab), L = R(document.querySelector('#left')), m = R(document.querySelector('#mapBox .board')); if (r.right > L.right + 1 || r.left < L.left - 1) out.push('해 보기 칸이 넓음'); if (r.top < m.bottom - 1) out.push('해 보기 칸이 노선도를 덮음'); if (wide && r.bottom > innerHeight + 1) out.push('해 보기 칸이 창 밖');
    for (const e of lab.querySelectorAll('.lx, .lcmp, .lbtn, .lt')) if (parseFloat(getComputedStyle(e).fontSize) < 14.9) out.push('해 보기 글자가 작음 ' + getComputedStyle(e).fontSize); }
  if (!ov && wide && led.offsetParent && R(led).bottom > innerHeight + 1) out.push('장부가 창 밖');
  return out; })()`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.db) localStorage.setItem('noseon.v1', JSON.stringify(o.db)); }, o);
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.NS && document.querySelector("#stages li")');
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('못 누름 ' + s); e.click(); }, s);
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const ov = () => p.evaluate(() => document.querySelector('#ov').hidden ? '' : NS.G.ovId);
    const at = () => p.evaluate(() => { const G = NS.G, r = G.r, q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)], L = r ? NS.CORE.lab(r) : null;
      return { mode: G.mode, ov: q('#ov').hidden ? '' : G.ovId, learn: G.learn, id: r && r.id, ri: G.ri, n: G.st ? G.st.rounds.length : 0, type: r && r.type, ans: r && r.ans, cut: r && r.cut || [], solved: G.solved, rw: G.rw, wrong: G.tally ? G.tally.wrong : 0, picked: G.picked.slice(), rungs: G.rungs, guide: G.guide,
        kind: L ? L.kind : '', ids: L && L.ids || [], opts: L && L.opts || [], on: G.lab.on, used: G.lab.used, shut: G.lab.shut, lab: q('#lab').textContent, labBtns: qa('#lab button').map(e => e.dataset.k).join(), labOn: qa('#lab .lbtn.on').length, cmp: qa('#lab .lcmp i').map(e => e.className).join(),
        can: qa('#mapBox button').map(e => e.dataset.id), cutSt: qa('#mapBox .cut').length, peek: qa('#mapBox .peek').map(e => e.dataset.id || '').join(), tk: qa('#mapBox .tk').map(e => e.textContent).join('|'), bdg: qa('#mapBox .bdg').length, arrow: qa('#mapBox .guide').length,
        hintN: q('#hintN').textContent.trim(), hintOff: q('[data-act="hint"]').disabled, clock: q('#clock').hidden, said: q('#said p') ? q('#said p').className : '', hn: qa('#said .hn').length, card: !!q('#card .kcard'), next: !!q('#card [data-act="next"]'), skip: qa('#led .lchip.skip').length, lsum: q('#led .lsum') ? q('#led .lsum').textContent : '', sums: qa('#led .sums em').map(e => +e.textContent), svg: q('#mapBox').innerHTML.length }; });
    const right = async () => { await p.evaluate(() => { const G = NS.G, r = G.r; if (r.type === 'choose') return NS.choose(r.ans); for (const a of r.ans) if (!G.picked.includes(a)) NS.pick(a, true); }); await p.waitForTimeout(30); };
    return { p, err, tap, press, ov, at, right, settle: () => p.waitForTimeout(30) };
  };

  // ---------- 0) 규칙: 먼저 해 보기 · 귀띔 사다리 ----------
  {
    const t = await open(1280, 720);
    const R = await t.p.evaluate(KIND => {
      const C = NS.CORE, D = NS.DATA, e = [], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      for (const st of D.STAGES) for (const r of st.rounds) {
        const L = C.lab(r); if ((L ? L.kind : '') !== KIND[r.id]) e.push(`${r.id}: 해 보기의 꼴 ${L ? L.kind : '없음'}`);
        for (let k = 1; k <= C.RUNGS; k++) { const g = C.rung(r, k); if (!g || !g.t || (k < 3 && !g.say) || (k === 1 && g.say !== r.hint) || (k === 2 && g.say !== r.card.k) || (k === 3 && !g.card)) e.push(`${r.id}: 귀띔 ${k}단`); }
        if (C.rung(r, 4)) e.push(`${r.id}: 넷째 단은 없다`);
        if (!L) continue;
        if (L.kind === 'cut') {
          const M = C.map(r.map), all = C.stations(M).concat(Object.keys(M.p || {}));
          if (r.type === 'pick' ? !same(L.ids, C.cands(r)) : !same(L.ids, all)) e.push(`${r.id}: 닫아 볼 수 있는 곳`);
          for (const id of L.ids) { const T = C.tryCut(r, id), lv = r.now ? C.now(r.map, [id]) : C.flow(r.map, [id]);
            if (!T || !same(T.lv, lv) || !same(T.up, Object.keys(lv).filter(m => lv[m] === 'up')) || !same(T.down, Object.keys(lv).filter(m => lv[m] === 'down'))) e.push(`${r.id} ${id}: 닫아 본 결과가 규칙과 다름`);
            if (r.mk && T.fits !== r.ans.includes(id)) e.push(`${r.id} ${id}: 검사표와 맞는 곳은 답뿐이어야 한다(${T.fits})`);
            if (r.mk && T.mk.length !== r.mk.length) e.push(`${r.id} ${id}: 검사표 줄 수`); }
          if (C.tryCut(r, 'nope')) e.push(`${r.id}: 없는 역`);
          if (r.cut && !same(C.tryCut(r, r.cut[0]).lv, C.after(r))) e.push(`${r.id}: 끊어 본 모습이 풀린 뒤의 노선도와 다름`);
        }
        if (L.kind === 'tk') for (const id of L.ids) { const P = C.peekTk(r, id), E = C.map(r.map).e[id]; if (!P || P.fits !== r.ans.includes(id) || !same(P.tk, E.tk || null) || !(P.n >= 1) || !P.say) e.push(`${r.id} ${id}: 표 들여다보기`); }
      }
      const c = C.tryInh('comp'), nn = C.tryInh('non'), u = C.tryInh('unc');
      if (!(c.sameY && !c.sameX && !c.sameSlope && c.Km === 2 && c.Vmax === 1)) e.push('경쟁적: y 절편만 같다 · Km 2배');
      if (!(nn.sameX && !nn.sameY && !nn.sameSlope && nn.Km === 1 && nn.Vmax === .5)) e.push('비경쟁적: x 절편만 같다 · Vmax ½배');
      if (!(u.sameSlope && !u.sameX && !u.sameY && u.Km === .5 && u.Vmax === .5)) e.push('반경쟁적: 기울기만 같다 · 둘 다 ½배');
      const S = C.sumRows(), S2 = C.sumRows({ shuttle: 'cytoMA' });
      if (!(S.total === 30 && S.total === C.glucose().atp && same(S.rows.map(x => x[2]), [5, 5, 20]) && S2.total === 32 && S.rows.every(x => x[1].length > 5))) e.push('ATP 로 바꾼 줄: ' + JSON.stringify(S));
      const g1 = D.round('c1'), g2 = D.round('c2'), a = C.tryCut(g1, 'light'), b = C.tryCut(g2, 'co2');
      if (!(a.lv.pga === 'up' && a.lv.rubp === 'down' && b.lv.pga === 'down' && b.lv.rubp === 'up')) e.push('빛 · CO₂ 를 끊어 본 결과가 답과 다름');
      return e;
    }, KIND);
    ok(!R.length, '규칙: 물음 스물하나의 해 보기 꼴 · 닫아 본 결과 · 표 · 저해제 · ATP 환산 · 귀띔 세 단 ' + R.slice(0, 5).join(' | '));
    for (const x of R.slice(0, 12)) ok(false, x);
    ok(!t.err.length, '오류 없음(규칙) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 1) 판 앞 창 ----------
  {
    const t = await open(1280, 720);
    await t.tap('[data-k="sg1"]');
    const v = await t.p.evaluate(() => ({ ov: NS.G.ovId, facts: [...document.querySelectorAll('#ovBody .facts.first li')].map(e => e.textContent), keys: NS.DATA.STAGES[0].rounds.map(r => r.card.k), big: document.querySelector('#ovBody .big').dataset.k, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), ways: document.querySelectorAll('#ovBody .ways li').length, st2: document.querySelector('[data-k="sg2"]').disabled }));
    ok(v.ov === 'intro' && v.facts.length === 4 && v.facts.every((f, i) => f.replace(/\s/g, '') === v.keys[i].replace(/\s/g, '')), `판 앞 창에 그 판의 지름길 넷: ${v.facts[0]}`);
    ok(v.ks === 'learn,go,close' && v.big === 'learn' && v.ways === 2, `단추는 따라 풀기(큰 것) · 혼자 풀기 · 닫기: ${v.ks} · ${v.big}`);
    ok(v.st2, '처음에는 2판이 잠겨 있다'); ok(!(await t.p.evaluate(FIT)).length, '판 앞 창이 넘치지 않는다 ' + (await t.p.evaluate(FIT)).join());
    await t.p.keyboard.press('Escape'); ok(await t.ov() === '' && await t.p.evaluate(() => NS.G.mode === 'title'), 'Esc 로 닫으면 첫 화면 그대로');
    await t.tap('[data-k="sg1"]'); await t.tap('[data-k="go"]'); ok(await t.ov() === 'how' && /따라 풀기/.test(await t.p.evaluate(() => document.querySelector('#ovBody').textContent)), '처음에는 놀이법부터 · 따라 풀기 한 줄');
    await t.tap('#ovBody [data-act="close"]'); const s = await t.at();
    ok(s.mode === 'play' && !s.learn && s.guide && s.arrow === 1 && s.lab === '' && !s.clock && s.hintN === '', '처음 온 사람의 혼자 풀기: 연습판 화살표 · 해 보기 없음 · 시계 보임 · 귀띔 단 표시 없음');
    ok(!t.err.length, '오류 없음(판 앞 창) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 2) 다섯 판을 따라 푼다 ----------
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844], [844, 390]]) {
    const t = await open(w, h); let viaNext = false, twice = false;
    for (const id of [1, 2, 3, 4, 5]) {
      if (!viaNext) { ok(!(await t.p.evaluate(id => document.querySelector(`[data-k="sg${id}"]`).disabled, id)), `${w} ${id}판이 열려 있다(연습판을 따라 풀면 모두 열린다)`); await t.tap(`[data-k="sg${id}"]`); }
      ok(await t.ov() === 'intro' && await t.p.evaluate(id => document.querySelector('#ovBody .over').textContent.startsWith(id + ' ·'), id), `${w} ${id}판의 판 앞 창`);
      const f0 = await t.p.evaluate(FIT); ok(!f0.length, `${w} ${id}판 앞 창이 넘치지 않는다 ${f0.join()}`);
      await t.tap('[data-k="learn"]'); if (id === 1) { ok(await t.ov() === 'how', `${w} 처음에는 놀이법`); await t.tap('#ovBody [data-act="close"]'); }
      let s = await t.at(); ok(s.mode === 'play' && s.learn && s.ri === 0 && !s.guide && s.clock, `${w} ${id}판 따라 풀기 시작 · 시계 숨김 · 화살표 없음`);
      const n = s.n; let wrongOnce = false, ladder = false;
      for (let k = 0; k < n; k++) {
        s = await t.at(); const tag = `${w} ${s.id}`, last = k === n - 1 && n > 1, w0 = s.wrong;
        ok(s.ri === k && !s.solved && s.hintN === `0/3` && !s.hintOff && s.arrow === 0, `${tag}: 물음이 서고 귀띔은 0/3 · 화살표 없음`);
        ok(s.kind === KIND[s.id] && (s.kind ? s.lab.includes('먼저 해 보기') : s.lab === ''), `${tag}: 해 보기 칸 ${s.kind || '없음'}`);
        if (s.kind) ok(s.shut === last, `${tag}: ${last ? '마지막 물음은 해 보기를 덮어 둔다' : '해 보기가 열려 있다'}`);
        let f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 넘치지 않는다 ${f.join()}`);
        if (s.shut) {
          ok(s.labBtns === 'labopen' && (s.type === 'pick' ? s.can.length === s.ids.length : s.can.length === 0), `${tag}: 덮인 동안은 혼자 풀기와 같은 화면`);
          await t.tap('[data-k="labopen"]'); s = await t.at(); ok(!s.shut && s.labBtns !== 'labopen', `${tag}: 「해 보기 열기」`);
        }
        // 귀띔 사다리: 판마다 첫 물음에서 세 단을 다 올라 본다
        if (!ladder) { ladder = true;
          for (let g = 1; g <= 3; g++) { await t.tap('[data-act="hint"]'); s = await t.at(); ok(s.rungs === g && s.hn === g && s.hintN === `${g}/3` && s.card === (g === 3) && !s.next && s.hintOff === (g === 3), `${tag}: 귀띔 ${g}단(${s.hn}줄 · 카드 ${s.card})`); }
          ok(/어디를 볼까/.test(await t.p.evaluate(() => document.querySelector('#said').textContent)) && /지름길/.test(await t.p.evaluate(() => document.querySelector('#said').textContent)), `${tag}: 사다리의 단 이름`);
          f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 귀띔을 다 편 화면이 넘치지 않는다 ${f.join()}`); }
        // 먼저 해 보기
        if (s.kind === 'cut' && s.type === 'pick') {
          ok(s.can.slice().sort().join() === s.ids.slice().sort().join(), `${tag}: 닫아 볼 수 있는 곳 ${s.ids.length}`);
          const no = s.ids.find(x => !s.ans.includes(x)); await t.tap(`[data-k="st-${no}"]`); s = await t.at();
          ok(s.on === no && s.cutSt >= 1 && s.bdg >= 1 && /no/.test(s.cmp) && s.rw === 0 && s.wrong === w0 && s.said !== 'bad' && !s.picked.length, `${tag}: 틀린 곳을 닫아 보면 검사표와 어긋난 줄이 보이고 틀림으로 세지 않는다`);
          ok(s.labBtns === 'commit,labreset', `${tag}: 답하기 · 다시 열기`); f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 닫아 본 화면이 넘치지 않는다 ${f.join()}`);
          await t.tap('[data-k="labreset"]'); s = await t.at(); ok(!s.on && s.cutSt === 0, `${tag}: 다시 열면 처음 모습`);
          await t.tap(`[data-k="st-${s.ans[0]}"]`); s = await t.at(); ok(s.on === s.ans[0] && s.cmp && !/no/.test(s.cmp), `${tag}: 답을 닫아 보면 검사표의 줄이 모두 맞는다`);
          if (!twice) { twice = true; await t.tap(`[data-k="st-${s.ans[0]}"]`); } else await t.tap('[data-k="commit"]');
          s = await t.at(); ok(s.solved, `${tag}: 같은 역을 한 번 더 누르거나 「답하기」로 답한다`);
        } else if (s.kind === 'cut') {
          ok(s.cutSt === 0 && s.can.slice().sort().join() === s.ids.slice().sort().join(), `${tag}: 끊기 전의 노선도 · 누를 수 있는 곳 ${s.ids.length}`);
          await t.tap(`[data-k="st-${s.cut[0]}"]`); s = await t.at(); ok(s.on === s.cut[0] && s.cutSt >= 1 && s.bdg >= 1 && /쌓임|빔/.test(s.lab) && s.labBtns === 'labreset' && !s.solved, `${tag}: 끊어 보면 ↑↓ 가 보인다(답하기 단추는 없다)`);
          f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 끊어 본 화면이 넘치지 않는다 ${f.join()}`);
          const other = s.ids.find(x => x !== s.cut[0]); await t.tap(`[data-k="st-${other}"]`); s = await t.at(); ok(s.on === other, `${tag}: 다른 곳도 끊어 볼 수 있다`);
          await t.tap(`[data-k="st-${other}"]`); s = await t.at(); ok(!s.on && s.cutSt === 0, `${tag}: 한 번 더 누르면 다시 열린다`);
        } else if (s.kind === 'tk') {
          const no = s.ids.find(x => !s.ans.includes(x)); await t.tap(`[data-k="st-${no}"]`); s = await t.at();
          ok(s.on === no && s.peek === no && /지나는 승객/.test(s.lab) && s.rw === 0 && s.wrong === w0 && !s.picked.length && s.labBtns === 'commit,labreset', `${tag}: 역을 누르면 하는 일과 표가 보이고 틀림으로 세지 않는다`);
          f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 들여다본 화면이 넘치지 않는다 ${f.join()}`);
          await t.tap('[data-k="labreset"]'); s = await t.at(); ok(!s.on && !s.peek, `${tag}: 닫기`);
          for (const a of s.ans) { await t.tap(`[data-k="st-${a}"]`); await t.tap('[data-k="commit"]'); }
          s = await t.at(); ok(s.solved && s.wrong === w0, `${tag}: 들여다보고 답하기로 모두 맞힌다`);
        } else if (s.kind === 'kin') {
          const base = s.svg; let diff = 0;
          for (const o of s.opts) { await t.tap(`[data-k="lab-${o}"]`); s = await t.at(); if (s.on === o && s.labOn === 1 && /저해제/.test(s.lab) && /Km/.test(s.lab)) diff++; }
          ok(diff === 3, `${tag}: 저해제 셋을 바꿔 넣어 볼 수 있다`); f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 넣어 본 화면이 넘치지 않는다 ${f.join()}`);
          await t.tap(`[data-k="lab-${s.opts[2]}"]`); s = await t.at(); ok(!s.on && s.labOn === 0 && s.svg === base, `${tag}: 한 번 더 누르면 물음의 그림으로 돌아온다`);
        } else if (s.kind === 'reveal') {
          const base = s.svg; await t.tap('[data-k="lab-draw"]'); s = await t.at(); ok(s.on && s.labOn === 1 && s.svg !== base && /배/.test(s.lab), `${tag}: 그려 보면 숨긴 선이 나온다`);
          f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 그려 본 화면이 넘치지 않는다 ${f.join()}`);
        } else if (s.kind === 'skip') {
          ok(s.skip === 0 && /\+2/.test(s.lsum), `${tag}: 보내기 전의 장부(순 +2)`); await t.tap('[data-k="lab-skip"]'); s = await t.at();
          ok(s.on && s.skip >= 1 && /순 ATP\s*\?/.test(s.lsum) && /더해 보세요/.test(s.lsum) && !/순 ATP\s*[+−-]?\d/.test(s.lsum), `${tag}: 우회로로 보내면 PGK 의 몫에 줄이 그어지고 합은 비워 둔다 (${s.lsum})`);
          await t.tap('[data-k="lab-skip"]'); s = await t.at(); ok(!s.on && s.skip === 0 && /\+2/.test(s.lsum), `${tag}: 되돌리면 처음 장부`); await t.tap('[data-k="lab-skip"]'); s = await t.at(); f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 보낸 화면이 넘치지 않는다 ${f.join()}`);
        } else if (s.kind === 'sum') {
          ok(!s.sums.length, `${tag}: 바꾸기 전에는 환산 줄이 없다`); await t.tap('[data-k="lab-sum"]'); s = await t.at();
          ok(s.sums.join() === '5,5,20', `${tag}: 구간마다 ATP 로 바꾼 값 ${s.sums} (합은 사람이 낸다)`); f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 바꾼 화면이 넘치지 않는다 ${f.join()}`);
        }
        // 보기 고르기에서 한 번 틀려 본다(틀릴 때마다 사다리가 한 단 저절로)
        s = await t.at();
        if (!s.solved && s.type === 'choose' && !wrongOnce) { wrongOnce = true; const r0 = s.rungs, wr = await t.p.evaluate(() => NS.G.r.ch.findIndex((c, i) => i !== NS.G.r.ans)); await t.tap(`[data-k="ch${wr}"]`); s = await t.at();
          ok(s.said === 'bad' && s.rw === 1 && s.rungs === Math.min(3, r0 + 1) && s.hn === s.rungs, `${tag}: 틀리면 까닭 + 사다리 한 단(${s.rungs})`); }
        if (!s.solved) { await t.right(); s = await t.at(); }
        ok(s.solved && s.card && s.next && s.lab === '' && s.hintOff, `${tag}: 풀리면 카드와 다음 단추 · 해 보기 칸은 사라진다`);
        if (s.id === 'a4') ok(/순 ATP\s*0/.test(s.lsum) && s.skip >= 1, `${tag}: 풀린 뒤에는 장부의 합(순 0)이 보인다 (${s.lsum})`);
        f = await t.p.evaluate(FIT); ok(!f.length, `${tag}: 풀린 화면이 넘치지 않는다 ${f.join()}`);
        await t.tap('#card [data-act="next"]'); await t.settle();
      }
      const e = await t.p.evaluate(() => ({ ov: NS.G.ovId, h: document.querySelector('#ovBody h2').textContent, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k).join(), big: document.querySelector('#ovBody .big').dataset.k, stars: document.querySelectorAll('#ovBody .stars').length, facts: document.querySelectorAll('#ovBody .facts li').length, db: NS.db(), lead: document.querySelector('#ovBody .lead').textContent, bad: /NaN|undefined/.test(document.querySelector('#ovBody').innerHTML) }));
      ok(e.ov === 'end' && e.h === '따라 풀기 끝' && !e.stars && e.facts === n && !e.bad && new RegExp(`물음 ${n}개`).test(e.lead), `${w} ${id}판: 따라 풀기 끝 창 · 지름길 ${n}줄 · 별 없음 (${e.lead})`);
      ok(e.ks === (id < 5 ? 'go,nextst,home' : 'go,home') && e.big === 'go', `${w} ${id}판: 끝 창의 단추 ${e.ks}`);
      ok(e.db.learn[id] === 1 && !e.db.clear[id], `${w} ${id}판: 저장 — 따라 풂 · 별 기록은 없음`);
      const f3 = await t.p.evaluate(FIT); ok(!f3.length, `${w} ${id}판: 끝 창이 넘치지 않는다 ${f3.join()}`);
      await t.p.keyboard.press('Escape'); ok(await t.ov() === 'end', `${w} ${id}판: 끝 창은 Esc 로 닫히지 않는다`);
      if (id < 5 && id % 2) { await t.tap('[data-k="nextst"]'); viaNext = true; } else { await t.tap('[data-k="home"]'); viaNext = false; }
    }
    const ti = await t.p.evaluate(() => ({ mode: NS.G.mode, lrn: document.querySelectorAll('#stages .rec .lrn').length, open: document.querySelectorAll('#stages .stage:not(:disabled)').length, star: document.querySelectorAll('#stages .star.on').length, over: document.querySelector('#scrTitle').scrollWidth > innerWidth + 1 }));
    ok(ti.mode === 'title' && ti.lrn === 5 && ti.open === 5 && !ti.star && !ti.over, `${w} 첫 화면: 「따라 풂」 다섯 · 다섯 판 모두 열림 · 별 없음`);
    ok(!t.err.length, `${w} 오류 없음(따라 풀기) ` + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 3) 따라 푼 뒤의 혼자 풀기: 예전 규칙 그대로 ----------
  {
    const t = await open(1024, 640, '', { db: { how: true, learn: { 1: 1 } } });
    ok(await t.p.evaluate(() => document.querySelectorAll('#stages .stage:not(:disabled)').length === 5 && !!document.querySelector('[data-k="sg1"] .lrn')), '연습판을 따라 풀면 다섯 판이 모두 열린다');
    await t.tap('[data-k="sg2"]'); ok(await t.p.evaluate(() => document.querySelector('#ovBody .big').dataset.k) === 'learn', '아직 안 해 본 판의 판 앞 창은 따라 풀기가 큰 단추');
    await t.tap('[data-k="go"]'); let s = await t.at();
    ok(s.mode === 'play' && !s.learn && s.lab === '' && !s.clock && s.hintN === '' && s.cutSt === 0, '혼자 풀기: 해 보기 칸 없음 · 시계 보임');
    const no = s.ids.find(x => !s.ans.includes(x)); await t.tap(`[data-k="st-${no}"]`); s = await t.at();
    ok(s.said === 'bad' && s.rw === 1 && s.wrong === 1 && !s.on, '혼자 풀기: 역을 누르면 곧바로 답(틀림 한 번)');
    await t.tap('[data-act="hint"]'); s = await t.at(); ok(s.hn === 0 && s.rungs === 0 && !s.card && /귀띔/.test(await t.p.evaluate(() => document.querySelector('#said').textContent)) && !s.hintOff, '혼자 풀기: 귀띔은 예전처럼 한 줄(사다리 없음)');
    for (let k = 0; k < 4; k++) { s = await t.at(); ok(s.lab === '', `혼자 풀기 ${s.id}: 해 보기 칸이 없다`); await t.right(); await t.tap('#card [data-act="next"]'); await t.settle(); }
    const e = await t.p.evaluate(() => ({ ov: NS.G.ovId, stars: document.querySelectorAll('#ovBody .stars .star.on').length, h: document.querySelector('#ovBody h2').textContent, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(x => x.dataset.k).join(), db: NS.db() }));
    ok(e.ov === 'end' && e.h === '판을 풀었습니다' && e.stars >= 1 && e.db.clear[2] && e.db.clear[2].wrong === 1, `혼자 풀기를 끝내면 별과 기록(${e.stars})`);
    await t.tap('[data-k="nextst"]'); ok(await t.ov() === 'intro' && await t.p.evaluate(() => document.querySelector('#ovBody .over').textContent.startsWith('3 ·')), '끝 창의 「다음 판」은 3판의 판 앞 창');
    await t.tap('#ovBody [data-k="close"]'); ok(await t.p.evaluate(() => NS.G.mode === 'title' && document.querySelectorAll('[data-k="sg2"] .star.on').length >= 1), '끝난 판 위에서 연 창을 닫으면 첫 화면 · 별이 보인다');
    // 따라 풀다 그만두기
    await t.tap('[data-k="sg3"]'); await t.tap('[data-k="learn"]'); await t.tap('[data-k="st-cs"]'); ok((await t.at()).on === 'cs', '3판 따라 풀기: 역을 들여다본다'); await t.tap('[data-act="quit"]');
    ok(await t.ov() === '' && await t.p.evaluate(() => NS.G.mode === 'title' && !NS.db().learn[3]), '들여다보기만 하고 그만두면 되묻지 않고 첫 화면(잃을 것이 없다) · 따라 풂은 안 남는다');
    await t.tap('[data-k="sg3"]'); await t.tap('[data-k="learn"]'); await t.right(); await t.tap('#card [data-act="next"]'); await t.settle(); await t.tap('[data-act="quit"]'); ok(await t.ov() === 'quit', '물음을 푼 뒤에 그만두면 되묻는다'); await t.tap('[data-k="quitOk"]');
    ok(await t.p.evaluate(() => NS.G.mode === 'title' && !NS.db().learn[3] && !NS.db().clear[3]), '따라 풀다 그만두면 따라 풂이 안 남는다');
    await t.tap('[data-k="sg3"]'); await t.tap('[data-k="go"]'); s = await t.at(); ok(s.mode === 'play' && !s.learn && s.ri === 0 && s.lab === '' && !s.clock && !s.on, '그만둔 뒤 혼자 풀기를 열면 새 판(해 보기 없음 · 시계 보임)');
    ok(!t.err.length, '오류 없음(혼자 풀기) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 4) 주소 ----------
  {
    let t = await open(1024, 640, '&go=2&learn'); let s = await t.at();
    ok(s.mode === 'play' && s.learn && s.id === 'd1' && s.kind === 'cut' && s.lab.includes('먼저 해 보기'), '?go=2&learn 은 2판 따라 풀기로 바로'); await t.p.close();
    t = await open(1024, 640, '&go=2'); s = await t.at(); ok(s.mode === 'play' && !s.learn && s.lab === '', '?go=2 는 예전처럼 혼자 풀기'); await t.p.close();
    t = await open(1024, 640, '&lv=2', { db: { how: true, learn: { 1: 1 } } });
    ok(await t.p.evaluate(() => NS.OLD && document.querySelector('[data-k="sg2"]').disabled && !document.querySelector('.lrn')), '?lv=2(예전 흐름): 따라 풂이 판을 열지 않고 표시도 없다');
    await t.tap('[data-k="sg1"]'); s = await t.at(); ok(s.ov === '' && s.mode === 'play' && !s.learn && s.arrow === 1, '?lv=2: 판을 누르면 판 앞 창 없이 바로 시작(연습판 화살표)');
    ok(!t.err.length, '오류 없음(주소) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 5) 컨트롤러 ----------
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const t = await open(w, h, '&all', { pad: true, db: { how: true } }); await t.press('down'); await t.press('up'); await t.settle();
    await t.p.evaluate(() => { PD.key = 'sg2'; PD.sync(); }); await t.press('A');
    ok(await t.ov() === 'intro' && await t.p.evaluate(() => document.querySelector('.padc') && document.querySelector('.padc').dataset.k) === 'learn', `${w} 컨트롤러: A 로 판 앞 창 · 손은 따라 풀기에`);
    let wk = await t.p.evaluate(WALK), am = await t.p.evaluate(AIM); ok(wk.miss.length === 0 && wk.nokey.length === 0 && !am.length, `${w} 컨트롤러: 판 앞 창의 모든 단추에 닿는다 ${JSON.stringify(wk.miss)} ${am.join()}`);
    await t.press('A'); let s = await t.at(); ok(s.mode === 'play' && s.learn && s.id === 'd1', `${w} 컨트롤러: A 로 따라 풀기 시작`);
    await t.p.evaluate(() => { PD.key = 'st-cps'; PD.sync(); }); await t.press('A'); s = await t.at(); ok(s.on === 'cps' && !s.solved && s.rw === 0, `${w} 컨트롤러: 역에서 A = 닫아 보기`);
    wk = await t.p.evaluate(WALK); ok(wk.miss.length === 0 && wk.nokey.length === 0, `${w} 컨트롤러: 해 보기 칸의 단추(답하기 · 다시 열기)에도 닿는다 ${JSON.stringify(wk.miss)} ${JSON.stringify(wk.nokey)}`);
    await t.press('Y'); s = await t.at(); ok(s.rungs === 1 && s.hintN === '1/3', `${w} 컨트롤러: Y 로 귀띔 한 단`);
    await t.p.evaluate(() => { PD.key = 'st-otc'; PD.sync(); }); await t.press('A'); s = await t.at(); ok(s.on === 'otc' && !s.solved, `${w} 컨트롤러: 다른 역에서 A = 그 역을 닫아 보기`);
    ok(await t.p.evaluate(() => document.querySelector('.padc') && document.querySelector('.padc').dataset.k) === 'st-otc', `${w} 컨트롤러: 닫아 본 뒤에도 손은 그 역에`);
    await t.press('A'); s = await t.at(); ok(s.solved, `${w} 컨트롤러: 같은 역에서 A 한 번 더 = 답하기`);
    await t.press('X'); s = await t.at(); ok(s.id === 'd2' && !s.solved, `${w} 컨트롤러: X 로 다음 물음`);
    // 4판: 저해제 단추
    await t.p.evaluate(() => { NS.begin(4, true); }); await t.settle(); wk = await t.p.evaluate(WALK); ok(wk.miss.length === 0 && wk.nokey.length === 0, `${w} 컨트롤러: 저해제 단추 셋에 닿는다 ${JSON.stringify(wk.miss)} ${JSON.stringify(wk.nokey)}`);
    await t.p.evaluate(() => { PD.key = 'lab-non'; PD.sync(); }); await t.press('A'); s = await t.at(); ok(s.on === 'non' && await t.p.evaluate(() => document.querySelector('.padc') && document.querySelector('.padc').dataset.k) === 'lab-non', `${w} 컨트롤러: A 로 저해제를 넣어 보고 손은 그 단추에`);
    ok(!t.err.length, `${w} 오류 없음(컨트롤러) ` + t.err.join(' | ')); await t.p.close();
  }

  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
