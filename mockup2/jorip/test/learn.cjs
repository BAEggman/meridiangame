// 따라 풀기 검사: node test/learn.cjs
// 판을 누르면 카드가 먼저 나오는가 · 따라 풀기가 다섯 판 모두 끝까지 도는가 · 단계마다 「풀이 석 줄」이 정한 만큼 열려 있는가(풀어 둔 예 → 빈칸 하나 → 둘 → 셋)
// · 풀이 줄의 글이 규칙의 답과 같은가 · 풀어 둔 예는 답에 표시가 붙는가 · 귀띔과 틀림이 빈 줄을 하나씩 여는가 · 끝나면 다음 판이 열리고 별은 안 남는가
// · 혼자 풀기는 풀이 줄 없이 예전 규칙 그대로인가 · 창 크기 넷에서 그림이 물음을 덮지 않는가 · 컨트롤러로 모든 단추에 닿는가
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
const UI = fs.readFileSync(__dirname + '/ui.cjs', 'utf8'), { WALK, AIM, STATE, target, BTN } = new Function(UI.slice(UI.indexOf('const WALK ='), UI.indexOf('(async () => {')) + '; return { WALK, AIM, STATE, target, BTN };')();      // 컨트롤러 검사와 「지금 단계」는 ui.cjs 의 것을 그대로 쓴다
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const SOLN = ['빈칸 셋', '빈칸 둘', '빈칸 하나', '풀어 둔 예'];
// 배치: 가로로 안 넘친다 · 단추끼리 안 덮는다 · 작업대의 그림이 지시 줄과 물음을 덮지 않는다 · 넓은 화면은 굴러가지 않고 단추가 창 안 · 풀이 줄 글자가 작지 않다
const FIT = `(() => { const out = [], R = e => e.getBoundingClientRect(), ov = !document.querySelector('#ov').hidden, wide = innerWidth >= 760 && innerHeight >= 475, W = innerWidth, H = innerHeight, k = b => b.dataset.k || b.id;
  if (document.documentElement.scrollWidth > W + 1) out.push('문서가 가로로 넘침');
  const r0 = ov ? document.querySelector('#ovBody') : JR.G.mode === 'title' ? document.querySelector('#scrTitle') : document.querySelector('#scrGame'), bs = [...r0.querySelectorAll('button')].filter(b => b.offsetParent), rs = bs.map(R);
  bs.forEach((b, i) => { const r = rs[i]; if (r.right > W + 1 || r.left < -1) { if (!b.closest('.dna, .mrna, .pre, .rows, .pairs')) out.push(k(b) + ' 창 옆'); } if ((ov ? b.closest('.row.acts') : wide) && (r.top < -1 || r.bottom > H + 1)) out.push(k(b) + ' 창 밖'); });
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = rs[i], c = rs[j], ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 3 && oy > 3 && !bs[i].contains(bs[j]) && !bs[j].contains(bs[i])) out.push(k(bs[i]) + '×' + k(bs[j])); }
  if (ov || JR.G.mode !== 'play') return out;
  const w = document.querySelector('#work'), bench = document.querySelector('#bench'), ask = R(document.querySelector('#ask')), order = R(document.querySelector('#order'));
  if (w.scrollWidth > w.clientWidth + 2) out.push('작업대가 가로로 넘침'); if (wide && w.scrollHeight > w.clientHeight + 2) out.push('넓은 화면인데 굴러감 ' + (w.scrollHeight - w.clientHeight));
  let lo = 0, hi = 1e9; for (const e of bench.querySelectorAll('*')) { const r = R(e); if (r.width && r.height) { lo = Math.max(lo, r.bottom); hi = Math.min(hi, r.top); } }
  if (lo > ask.top + 1) out.push('그림이 물음을 덮음 ' + Math.round(lo - ask.top)); if (hi < order.bottom - 1) out.push('그림이 지시 줄을 덮음 ' + Math.round(order.bottom - hi));
  const sol = document.querySelector('#ask .sol'); if (sol) { const r = R(sol); if (r.right > W + 1 || r.left < -1) out.push('풀이 줄이 창 옆으로'); for (const e of sol.querySelectorAll('.st, li, li b')) if (parseFloat(getComputedStyle(e).fontSize) < 14.9) out.push('풀이 줄 글자가 작음'); const op = document.querySelector('#opts'); if (op.children.length && R(op).top < r.bottom - 1) out.push('풀이 줄이 보기를 덮음'); }
  return out; })()`;
// 화면의 풀이 줄과 표시
const SEE = `(() => { const G = JR.G, P = G.P, q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)], sol = q('#ask .sol');
  return { learn: G.learn, rung: G.rung, fade: P && !G.fin ? CORE.fade(P) : -1, sol: !!sol, cls: sol ? sol.className : '', st: sol ? sol.querySelector('.st').textContent : '', open: qa('#ask .sol li:not(.off)').length, off: qa('#ask .sol li.off').length, hinted: qa('#ask .sol li.hinted').length, lines: qa('#ask .sol li:not(.off) span').map(e => e.textContent),
    hintN: q('#hintN').textContent.trim(), hintOff: q('#hud [data-act="hint"]').disabled, clock: q('#clock').hidden, guide: !!q('#ask .guide'), said: q('#said p') ? q('#said p').className : '', saidT: q('#said').textContent,
    tut: qa('#scrGame .tut').map(e => e.dataset.k).join(), tutV: qa('#scrGame .tut').map(e => e.dataset.v).join(), wrong: P ? P.wrong : 0, help: P ? P.help : 0, sub: P ? P.sub.i : 0, cur: G.cur ? G.cur.id + ':' + G.cur.start + ':' + G.cur.wrong + ':' + G.cur.opened : '' }; })()`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.db) localStorage.setItem('jorip.v1', JSON.stringify(o.db)); }, o);
    await p.goto('file://' + file + '?fast=1' + (q || '')); await p.waitForFunction('window.JR && document.querySelector("#stages li")');
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('못 누름 ' + s); e.click(); }, s);
    const press = (...ks) => p.evaluate(is => { for (const i of is) for (const on of [true, false]) { const b = window.__pads[0].buttons[i]; b.pressed = on; b.value = on ? 1 : 0; window.__t += 20; PD.step(window.__t); } }, ks.map(k => BTN[k]));
    const st = () => p.evaluate(STATE), see = () => p.evaluate(SEE), fit = async name => { const f = await p.evaluate(FIT); ok(!f.length, `${w}×${h} ${name}: ${f.slice(0, 5).join(' / ')}`); };
    // 지금 단계의 답을 화면의 단추로 낸다(붙이기는 염기 하나)
    const right = async s => { if (s.kind === 'segs' || s.kind === 'multi') { for (const i of s.want) await tap(s.kind === 'segs' ? `[data-act="seg"][data-v="${i}"]` : `#opts [data-act="tog"][data-v="${i}"]`); await tap('[data-act="go"]'); } else await tap(target(s)); };
    const wrong = async s => { if (s.kind === 'strand') await tap(`[data-act="strand"][data-v="${s.want === 'top' ? 'bot' : 'top'}"]`); else if (s.kind === 'build') await tap(`#opts [data-v="${s.want === 'T' ? 'A' : 'T'}"]`); else if (s.kind === 'pick' || s.kind === 'mut') await tap(`#opts [data-v="${s.want === 0 ? 1 : 0}"]`); else if (s.kind === 'codon') await tap(s.w === 'start' ? `[data-act="nt"][data-v="0"]` : `[data-act="cod"][data-v="0"]`); else { await tap(s.kind === 'segs' ? '[data-act="seg"][data-v="0"]' : '#opts [data-act="tog"][data-v="3"]'); await tap('[data-act="go"]'); } };
    return { p, err, tap, press, st, see, fit, right, wrong, at: () => p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k : null; }) };
  };

  // ---------- 0) 규칙: 풀이 석 줄이 답과 같은가 · 빈칸이 늘어나는 차례 ----------
  {
    const t = await open(1280, 720);
    const R = await t.p.evaluate(() => {
      const C = JR.CORE, D = JR.DATA, e = [], seen = {};
      for (const S of D.STAGES) {
        const steps = S.orders.flatMap(o => o.steps);
        if (C.FADE[steps[0].id] !== 3) e.push(`${S.id}판: 첫 단계는 풀어 둔 예여야 한다`); if (C.FADE[steps[steps.length - 1].id] !== 0) e.push(`${S.id}판: 마지막 단계는 혼자(빈칸 셋)여야 한다`);
        for (const O of S.orders) O.steps.forEach((T, i) => { const f = C.FADE[T.id]; if (!(f >= 0 && f <= 3) || f !== Math.round(f)) e.push(`${T.id}: 줄 수 ${f}`); if (i && f > C.FADE[O.steps[i - 1].id]) e.push(`${T.id}: 같은 작업 안에서 줄이 늘었다`); });
        const P = C.newPlay(S.id); let g = 0, lastF = 9, lastId = '';
        while (!P.done && g++ < 200) {
          const { O, T } = C.at(P), w = C.worked(P), f = C.fade(P), want = C.want(P), has = s => w.concl.includes(s), tag = T.id + (T.kind === 'build' ? '#' + P.sub.i : ''); seen[T.id] = 1;
          if (!w || !w.look || !w.key || !w.concl) e.push(`${tag}: 풀이 줄이 비었다`);
          if (w.look !== T.hint) e.push(`${tag}: 첫 줄은 그 단계의 귀띔이어야 한다`);
          if (/undefined|NaN|null/.test(w.key + w.concl)) e.push(`${tag}: 빠진 값 ${w.key} ${w.concl}`);
          if (T.kind === 'build') { const L = C.layout(O.gene), n = L.mrna.length, i = P.sub.i; if (f !== Math.max(0, C.FADE[T.id] - Math.floor(i * 3 / n))) e.push(`${tag}: 붙이기의 줄 수 ${f}`); if (T.id === lastId && f > lastF) e.push(`${tag}: 붙이는 동안 줄이 늘었다`); if (!has(`짝 ${L.mrna[i]} `) || !w.key.includes(`주형 염기는 ${L.read[i]} `)) e.push(`${tag}: ${w.key} / ${w.concl}`); }
          else if (f !== C.FADE[T.id]) e.push(`${tag}: 줄 수 ${f}`);
          if (T.kind === 'strand') { if (!has(`${want === 'top' ? '위' : '아래'} 가닥`) || has(`${want === 'top' ? '아래' : '위'} 가닥`) || !/5′→3′/.test(w.key) || !/3′→5′/.test(w.key)) e.push(`${tag}: ${w.concl}`); const L = C.layout(O.gene), m = w.key.match(/위 가닥은 (\S+), 아래 가닥은 (\S+) /); if (!m || (m[1] === '3′→5′') !== (L.tpl === 'top') || (m[2] === '3′→5′') !== (L.tpl === 'bot')) e.push(`${tag}: 방향 ${w.key}`); }
          if (T.kind === 'segs') { if (!has(`조각 ${want.map(i => i + 1).join(' · ')} `) || O.segs.some((s, i) => !w.key.includes(`${i + 1}번 ${s.a.slice(0, 2)}…${s.z.slice(-2)}`))) e.push(`${tag}: ${w.key} / ${w.concl}`); }
          if (T.kind === 'multi') { if (T.codons.some((c, i) => has(c) !== want.includes(i)) || T.codons.some(c => !w.key.includes(`${c} 는 ${c[2]}`))) e.push(`${tag}: ${w.concl}`); }
          if (T.kind === 'codon') { const tr = C.translate(O.rna, C.firstAUG(O.rna)); if (T.want === 'start' ? !has(`${want + 1}번째 염기의 AUG`) || O.rna.slice(want, want + 3) !== 'AUG' : !has(`${want + 1}번째 칸의 ${tr.cods[want].c} `) || !w.key.includes(tr.cods.map(c => c.c).join(' '))) e.push(`${tag}: ${w.key} / ${w.concl}`); }
          if (T.kind === 'mut') { const names = D.TYPES.map(x => x[1]), nm = names[want]; if (!has(nm + '입니다') || names.some(x => x !== nm && has(x))) e.push(`${tag}: ${w.concl}`); const o = C.mutInfo(D.LAB, T.m); if (o.dl ? !w.key.includes(`${Math.abs(o.dl)}개`) || !w.key.includes(`나머지는 ${Math.abs(o.dl) % 3} `) : !w.key.includes(`${o.c0} → ${o.c1}`)) e.push(`${tag}: ${w.key}`); }
          if (T.kind === 'pick') {
            const okO = T.opts[want], txt = okO.t.replace(/<[^>]+>/g, '');
            if (O.gene) { if (!has(txt) || !w.key.includes(`5′-${O.gene.coding}-3′`) || T.opts.some((o, i) => i !== want && has(o.t))) e.push(`${tag}: ${w.concl}`); }
            else if (C.ROW[T.id]) { const [cid, ri] = C.ROW[T.id], row = D.CARDS[cid].rows[ri]; if (D.CARDS[cid].stage !== S.id || !S.cards.includes(cid) || w.key !== '가르는 기준: ' + row[1] || w.concl !== row[2]) e.push(`${tag}: 카드의 줄 ${cid} ${ri}`); }
            else if (okO.v !== undefined) { if (!new RegExp(`= ${okO.v}(개| nt)`).test(w.concl) || T.opts.some((o, i) => i !== want && new RegExp(`= ${o.v}(개| nt)`).test(w.concl))) e.push(`${tag}: 숫자 ${w.concl}`); }
            else if (O.lanes) { if (!has(txt) || T.opts.some((o, i) => i !== want && has(o.t)) || !w.key.includes(`${O.lanes[T.lane].n} ${O.lanes[T.lane].kda} kDa`)) e.push(`${tag}: ${w.concl}`); }
            else if (O.band) { if (!has('인트론 1') || !/인트론 1/.test(txt) || !w.key.includes(`${O.band} − 300 = 90`)) e.push(`${tag}: ${w.key} / ${w.concl}`); }
            else if (O.rna) { if (!has(txt.slice(0, 3)) || !/^Leu/.test(txt)) e.push(`${tag}: ${w.concl}`); }
            else if (S.id === 2) { if (!has('유지') || !/유지/.test(txt) || !w.key.includes('60 ÷ 3 = 20')) e.push(`${tag}: ${w.key} / ${w.concl}`); }
            else e.push(`${tag}: 풀이를 낼 길이 없다`);
          }
          lastF = f; lastId = T.id; if (!C.answer(P, want).ok) { e.push(`${tag}: 답이 안 맞음`); break; }
        }
        if (!P.done) e.push(`${S.id}판이 끝나지 않음`);
      }
      const all = D.STAGES.flatMap(S => S.orders.flatMap(o => o.steps.map(t => t.id)));
      if (Object.keys(C.FADE).sort().join() !== all.slice().sort().join()) e.push('줄 수 표와 단계 목록이 다르다'); if (all.some(id => !seen[id])) e.push('안 지나간 단계');
      if (C.RUNGS !== 3) e.push('귀띔은 세 줄');
      return { e, n: all.length };
    });
    ok(!R.e.length && R.n === 32, `규칙: 단계 ${R.n}개의 풀이 석 줄이 규칙의 답과 같고 빈칸은 작업 안에서 늘기만 한다 ` + R.e.slice(0, 4).join(' | '));
    for (const x of R.e.slice(0, 14)) ok(false, x);
    ok(!t.err.length, '오류 없음(규칙) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 1) 판 앞 창 · 처음 온 사람의 혼자 풀기 ----------
  {
    const t = await open(1280, 720);
    await t.tap('[data-k="stg1"]');
    const v = await t.p.evaluate(() => ({ ov: JR.G.ovId, cards: document.querySelectorAll('#ovBody .kcard').length, line: document.querySelector('#ovBody .kcard .line').textContent, want: JR.DATA.CARDS.c1.line, big: document.querySelector('#ovBody .big').dataset.k, ks: [...document.querySelectorAll('#ovBody .row.acts button')].map(e => e.dataset.k).join(), ways: document.querySelectorAll('#ovBody .ways li').length, st2: document.querySelector('[data-k="stg2"]').disabled, book: Object.keys(JR.db().cards).length }));
    ok(v.ov === 'intro' && v.cards === 1 && v.line === v.want && v.ways === 2, `판 앞 창에 그 판의 카드가 먼저: ${v.line}`);
    ok(v.ks === 'learn,solo,close' && v.big === 'learn', `단추는 따라 풀기(큰 것) · 혼자 풀기 · 닫기: ${v.ks}`); ok(v.st2 && v.book === 0, '처음에는 2판이 잠겨 있고 카드를 미리 보아도 도감에는 안 들어간다'); await t.fit('판 앞 창');
    await t.p.keyboard.press('Escape'); ok(await t.p.evaluate(() => document.querySelector('#ov').hidden && JR.G.mode === 'title'), 'Esc 로 닫으면 첫 화면 그대로');
    await t.tap('[data-k="stg1"]'); await t.tap('[data-k="solo"]'); ok((await t.st()).ov === 'how' && /따라 풀기/.test(await t.p.evaluate(() => document.querySelector('#ovBody').textContent)), '처음에는 놀이법부터 · 따라 풀기 한 줄'); await t.tap('#ovBody [data-act="close"]');
    const s = await t.see(); ok(!s.learn && !s.sol && s.guide && s.tut === 'st-bot' && !s.clock && s.hintN === '' && !s.hintOff && /연습판/.test(s.saidT), '처음 온 사람의 혼자 풀기: 연습판 화살표와 글 · 풀이 줄 없음 · 시계 보임'); await t.fit('혼자 풀기 첫 단계');
    ok(!t.err.length, '오류 없음(판 앞 창) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 2) 다섯 판을 따라 푼다 ----------
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844], [844, 390]]) {
    const t = await open(w, h); let viaNext = false;
    for (const id of [1, 2, 3, 4, 5]) {
      if (!viaNext) { ok(!(await t.p.evaluate(id => document.querySelector(`[data-k="stg${id}"]`).disabled, id)), `${w} ${id}판이 열려 있다(앞 판을 따라 풀면 열린다)`); await t.tap(`[data-k="stg${id}"]`); }
      ok((await t.st()).ov === 'intro' && await t.p.evaluate(id => document.querySelector('#ovBody .over').textContent.startsWith(id + '판') && document.querySelectorAll('#ovBody .kcard').length === JR.CORE.stage(id).cards.length, id), `${w} ${id}판의 판 앞 창 · 그 판의 카드`); await t.fit(`${id}판 앞 창`);
      await t.tap('[data-k="learn"]'); if (id === 1) { ok((await t.st()).ov === 'how', `${w} 처음에는 놀이법`); await t.tap('#ovBody [data-act="close"]'); }
      let v = await t.see(); ok(v.learn && v.sol && v.clock && /따라 풀기/.test(v.saidT), `${w} ${id}판 따라 풀기 시작 · 시계 숨김`);
      let didHint = false, didWrong = false, steps = 0, ex = 0, opened = 0, self = 0, lastId = '', clean = true, start = 0, heads = {};
      for (let g = 0; g < 160; g++) {
        const s = await t.st(); if (s.ov) break;
        if (s.fin) { v = await t.see(); ok(!v.sol && v.hintN === '' && v.hintOff && !v.tut, `${w} ${id}판: 작업을 마친 화면에는 풀이 줄이 없다`); await t.fit(`${id}판 완성품`); await t.tap('[data-act="next"]'); continue; }
        v = await t.see(); const tag = `${w} ${s.id}${s.kind === 'build' ? '#' + v.sub : ''}`, fresh = s.id !== lastId;
        if (fresh) { if (lastId) { steps++; if (start === 3) ex++; else if (clean) self++; } lastId = s.id; clean = true; start = v.fade; }
        ok(v.sol && v.rung === v.fade && v.open === v.fade && v.off === 3 - v.fade && v.hinted === 0 && v.st === SOLN[v.fade] && v.cls === `sol s${v.fade}` && v.hintN === `${v.fade}/3` && v.hintOff === (v.fade === 3) && !v.guide, `${tag}: 풀이 줄이 ${v.fade}줄 열려 있다(${v.st})`);
        heads[v.st] = 1;
        // 풀어 둔 예: 답에 표시
        const wantK = s.kind === 'strand' ? 'st-' + s.want : s.kind === 'segs' ? s.want.map(i => 'sg' + i).join() : s.kind === 'multi' ? s.want.map(i => 'op' + i).join() : s.kind === 'codon' ? (s.w === 'start' ? [0, 1, 2].map(i => 'nt' + (s.want + i)).join() : 'cd' + s.want) : s.kind === 'build' ? 'b' + s.want : 'op' + s.want;
        ok(v.fade === 3 ? v.tut === wantK : v.tut === '', `${tag}: ${v.fade === 3 ? '풀어 둔 예는 답에 표시' : '빈칸이 있으면 표시가 없다'} (${v.tut})`);
        if (fresh || s.kind !== 'build' || [0, 3, 6].includes(v.sub)) await t.fit(`${s.id} ${v.st}`);
        // 귀띔으로 빈 줄을 하나씩(판마다 한 번, 빈칸이 있는 첫 단계에서 끝까지)
        if (!didHint && v.fade < 3 && s.kind !== 'build') { didHint = true; clean = false;
          for (let r = v.fade + 1; r <= 3; r++) { await t.tap('#hud [data-act="hint"]'); opened++; const x = await t.see(); ok(x.rung === r && x.open === r && x.hinted === r - v.fade && x.hintN === `${r}/3` && x.hintOff === (r === 3) && x.st === SOLN[v.fade] && (r === 3 ? x.tut === wantK : x.tut === ''), `${tag}: 귀띔 ${r}/3 — 한 줄이 열린다${r === 3 ? ' · 답에 표시' : ''}`); }
          await t.fit(`${s.id} 귀띔을 다 연 화면`); v = await t.see(); }
        // 한 번 틀려 본다(판마다 한 번): 까닭 + 빈 줄 하나가 저절로
        else if (!didWrong && v.fade < 3 && v.fade > 0) { didWrong = true; clean = false; const w0 = v.wrong; await t.wrong(s); const x = await t.see(); opened++;
          ok(x.said === 'bad' && x.wrong === w0 + 1 && x.rung === v.fade + 1 && x.open === v.fade + 1 && x.hinted === 1 && !/귀띔 ·/.test(x.saidT), `${tag}: 틀리면 까닭 한 줄 + 빈 줄 하나가 열린다(${x.rung}/3)`); await t.fit(`${s.id} 틀린 화면`); }
        await t.right(s);
      }
      if (lastId) { steps++; if (start === 3) ex++; else if (clean) self++; }
      const e = await t.p.evaluate(() => ({ ov: JR.G.ovId, h: document.querySelector('#ovBody h2').textContent, ks: [...document.querySelectorAll('#ovBody .row.acts button')].map(x => x.dataset.k).join(), big: document.querySelector('#ovBody .big').dataset.k, stars: document.querySelectorAll('#ovBody .stars').length, cards: document.querySelectorAll('#ovBody .kcard').length, db: JR.db(), lead: document.querySelector('#ovBody .lead').textContent, lt: JR.G.lt, bad: /NaN|undefined/.test(document.querySelector('#ovBody').innerHTML), sc: JR.CORE.stage(JR.G.P.sid).cards, all: JR.CORE.stage(JR.G.P.sid).orders.reduce((a, o) => a + o.steps.length, 0) }));
      ok(e.ov === 'end' && e.h === '따라 풀기 끝' && !e.stars && e.cards === e.sc.length && !e.bad, `${w} ${id}판: 따라 풀기 끝 창 · 카드 ${e.cards}장 · 별 없음`);
      ok(e.lt.n === e.all && steps === e.all && e.lt.ex === ex && e.lt.self === self && e.lt.opened === opened && e.lead === `단계 ${e.all}개 · 풀어 둔 예 ${ex}개 · 빈칸을 귀띔 없이 한 번에 채운 것 ${self}개 · 귀띔으로 연 줄 ${opened}줄`, `${w} ${id}판: 끝 창의 셈 (${e.lead})`);
      ok(e.ks === (id < 5 ? 'solo,nextS,home' : 'solo,home') && e.big === 'solo', `${w} ${id}판: 끝 창의 단추 ${e.ks}`);
      ok(e.db.learn[id] === 1 && !e.db.clear[id] && e.sc.every(c => e.db.cards[c]), `${w} ${id}판: 저장 — 따라 풂 · 카드는 도감에 · 별 기록은 없음`);
      ok(heads['풀어 둔 예'] && heads['빈칸 셋'] && (heads['빈칸 하나'] || heads['빈칸 둘']), `${w} ${id}판: 풀어 둔 예에서 빈칸 셋까지 간다 (${Object.keys(heads)})`);
      await t.fit(`${id}판 끝 창`); await t.p.keyboard.press('Escape'); ok((await t.st()).ov === 'end', `${w} ${id}판: 끝 창은 Esc 로 닫히지 않는다`);
      if (id < 5 && id % 2) { await t.tap('[data-k="nextS"]'); viaNext = true; } else { await t.tap('[data-k="home"]'); viaNext = false; }
    }
    const ti = await t.p.evaluate(() => ({ mode: JR.G.mode, lrn: document.querySelectorAll('#stages .rec .lrn').length, open: document.querySelectorAll('#stages .stage:not(:disabled)').length, star: /★/.test(document.querySelector('#stages').textContent), cards: Object.keys(JR.db().cards).length }));
    ok(ti.mode === 'title' && ti.lrn === 5 && ti.open === 5 && !ti.star && ti.cards === 6, `${w} 첫 화면: 「따라 풂」 다섯 · 다섯 판 모두 열림 · 별 없음 · 카드 여섯 장`); await t.fit('첫 화면');
    ok(!t.err.length, `${w} 오류 없음(따라 풀기) ` + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 3) 붙이기: 한 작업 안에서 줄이 비워진다 ----------
  {
    const t = await open(1024, 640, '&go=1&learn', { db: { how: true } }); await t.right(await t.st()); const heads = [];
    for (let i = 0; i < 9; i++) { const s = await t.st(), v = await t.see(); heads.push(v.fade); ok(s.kind === 'build' && v.sub === i && v.open === v.fade && (v.fade === 3 ? v.tut === 'b' + s.want : v.tut === '') && (v.fade >= 2 ? v.lines[1].includes('주형 염기는') : true), `붙이기 ${i + 1}번째 염기: ${v.st}`); await t.right(s); }
    ok(heads.join('') === '333222111', `붙이기 아홉 염기: 셋은 풀어 둔 예 · 셋은 빈칸 하나 · 셋은 빈칸 둘 (${heads.join('')})`);
    // 붙이다 틀리면 그 염기에서만 한 줄이 열리고 다음 염기는 다시 정한 줄 수
    await t.p.evaluate(() => JR.start(1, true)); await t.right(await t.st()); for (let i = 0; i < 4; i++) await t.right(await t.st());
    let s = await t.st(), v = await t.see(); ok(v.sub === 4 && v.fade === 2, '다섯째 염기는 빈칸 하나'); await t.wrong(s); v = await t.see(); ok(v.rung === 3 && v.tut === 'b' + s.want && v.said === 'bad', '틀리면 답 줄이 열리고 표시가 붙는다');
    await t.right(s); v = await t.see(); ok(v.sub === 5 && v.rung === 2 && v.tut === '', '다음 염기는 다시 빈칸 하나');
    ok(!t.err.length, '오류 없음(붙이기) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 4) 따라 푼 뒤의 혼자 풀기: 예전 규칙 그대로 ----------
  {
    const t = await open(1024, 640, '', { db: { how: true, learn: { 1: 1 } } });
    ok(await t.p.evaluate(() => document.querySelectorAll('.stage:not(:disabled)').length === 2 && !!document.querySelector('[data-k="stg1"] .lrn')), '1판을 따라 풀면 2판이 열리고 「따라 풂」이 붙는다');
    await t.tap('[data-k="stg1"]'); ok(await t.p.evaluate(() => document.querySelector('#ovBody .big').dataset.k) === 'solo', '따라 푼 판의 판 앞 창은 혼자 풀기가 큰 단추'); await t.tap('[data-k="solo"]');
    let v = await t.see(), s = await t.st(); ok(!v.learn && !v.sol && !v.guide && v.tut === '' && !v.clock && v.hintN === '' && !v.hintOff && !/연습판/.test(v.saidT), '따라 푼 뒤의 혼자 풀기: 화살표 · 길잡이 글 · 풀이 줄 없음 · 시계 보임');
    await t.wrong(s); v = await t.see(); ok(v.said === 'bad' && v.wrong === 1 && !v.sol && !/귀띔 ·/.test(v.saidT), '혼자 풀기: 한 번 틀리면 까닭만');
    await t.wrong(s); v = await t.see(); ok(v.wrong === 2 && /귀띔 ·/.test(v.saidT) && v.help === 1 && !v.sol, '혼자 풀기: 두 번 틀리면 귀띔이 저절로(도움으로 센다)');
    await t.right(s); s = await t.st(); await t.tap('#hud [data-act="hint"]'); v = await t.see(); ok(v.said === 'info' && /귀띔/.test(v.saidT) && v.help === 2 && !v.sol, '혼자 풀기: 귀띔 단추는 예전처럼 한 줄');
    for (let g = 0; g < 60; g++) { s = await t.st(); if (s.ov) break; if (s.fin) { await t.tap('[data-act="next"]'); continue; } v = await t.see(); ok(!v.sol && v.tut === '' && !v.guide, `혼자 풀기 ${s.id}: 풀이 줄과 표시가 없다`); await t.right(s); }
    ok((await t.st()).ov === 'card', '혼자 풀기를 끝내면 카드'); await t.tap('[data-act="cardOk"]');
    const e = await t.p.evaluate(() => ({ ov: JR.G.ovId, h: document.querySelector('#ovBody h2').textContent, stars: document.querySelectorAll('#ovBody .stars i.on').length, ks: [...document.querySelectorAll('#ovBody .row.acts button')].map(x => x.dataset.k + ':' + x.dataset.act).join(), db: JR.db() }));
    ok(e.ov === 'end' && e.h === '판을 풀었습니다' && e.stars === 1 && e.db.clear[1] && e.db.clear[1].wrong === 2 && e.db.clear[1].help === 2, `혼자 풀기의 끝 창: 별 ${e.stars}(틀림 2 · 귀띔 2) · 기록`);
    ok(e.ks === 'nextS:stage,again:solo,home:home', `끝 창의 단추: ${e.ks}`);
    await t.tap('[data-k="again"]'); v = await t.see(); ok(!v.learn && !v.sol && (await t.st()).id === 's1a' && !v.clock, '「다시 하기」는 판 앞 창 없이 혼자 풀기로 바로');
    await t.p.evaluate(() => { while (!JR.G.P.done) { if (JR.G.fin) JR.next(); else JR.give(JR.CORE.want(JR.G.P)); } JR.next(); }); await t.tap('[data-act="cardOk"]'); await t.tap('[data-k="nextS"]'); ok((await t.st()).ov === 'intro' && await t.p.evaluate(() => document.querySelector('#ovBody .over').textContent.startsWith('2판')), '끝 창의 「다음 판」은 2판의 판 앞 창');
    await t.tap('#ovBody [data-k="close"]'); ok(await t.p.evaluate(() => JR.G.mode === 'title' && /★/.test(document.querySelector('[data-k="stg1"] .rec').textContent) && !document.querySelector('[data-k="stg1"] .lrn')), '끝난 판 위에서 연 창을 닫으면 첫 화면 · 별이 「따라 풂」 자리에 선다');
    // 따라 풀다 그만두기
    await t.tap('[data-k="stg2"]'); await t.tap('[data-k="learn"]'); await t.right(await t.st()); await t.tap('[data-act="next"]'); await t.tap('[data-act="quit"]'); if ((await t.st()).ov === 'quit') await t.tap('[data-k="quitOk"]');      // 되묻는 것은 손으로 누른 적이 있을 때뿐(kit 의 ST.open)
    ok(await t.p.evaluate(() => JR.G.mode === 'title' && !JR.db().learn[2] && !JR.db().cards.c2), '따라 풀다 그만두면 따라 풂도 카드도 안 남는다');
    await t.tap('[data-k="stg2"]'); await t.tap('[data-k="solo"]'); v = await t.see(); ok(!v.learn && !v.sol && !v.clock && (await t.st()).id === 's2a', '그만둔 뒤 혼자 풀기를 열면 새 판(풀이 줄 없음 · 시계 보임)');
    ok(!t.err.length, '오류 없음(혼자 풀기) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 5) 주소 ----------
  {
    let t = await open(1024, 640, '&go=2&learn', { db: { how: true } }); let v = await t.see();
    ok(v.learn && v.sol && v.st === '풀어 둔 예' && (await t.st()).id === 's2a' && v.tut === 'sg1,sg3', '?go=2&learn 은 2판 따라 풀기로 바로(조각 둘에 표시)'); await t.p.close();
    t = await open(1024, 640, '&go=2', { db: { how: true } }); v = await t.see(); ok(!v.learn && !v.sol && (await t.st()).id === 's2a', '?go=2 는 예전처럼 혼자 풀기'); await t.p.close();
    t = await open(1024, 640, '&lv=2', { db: { how: true, learn: { 1: 1 } } });
    ok(await t.p.evaluate(() => JR.OLD && document.querySelector('[data-k="stg2"]').disabled && !document.querySelector('.lrn')), '?lv=2(예전 흐름): 따라 풂이 판을 열지 않고 표시도 없다');
    await t.tap('[data-k="stg1"]'); v = await t.see(); ok(!(await t.st()).ov && !v.learn && v.tut === 'st-bot' && v.guide && /연습판/.test(v.saidT), '?lv=2: 판을 누르면 판 앞 창 없이 바로 시작(연습판 화살표와 글)');
    ok(!t.err.length, '오류 없음(주소) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 6) 컨트롤러 ----------
  for (const [w, h] of [[1280, 720], [1024, 640]]) {
    const t = await open(w, h, '&all', { pad: true, db: { how: true } }); await t.press('down'); await t.press('up');
    const walk = async name => { const r = await t.p.evaluate(WALK), a = await t.p.evaluate(AIM); ok(!r.miss.length && !r.nokey.length, `${w} 컨트롤러 ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey}`); ok(!a.length, `${w} 컨트롤러 ${name}: 눈앞의 단추를 건너뛴다 ${a.slice(0, 5).join(' / ')}`); };
    await t.p.evaluate(() => { PD.key = 'stg2'; PD.sync(); }); await t.press('A'); ok((await t.st()).ov === 'intro' && await t.at() === 'learn', `${w} 컨트롤러: A 로 판 앞 창 · 손은 따라 풀기에`); await walk('판 앞 창');
    await t.press('B'); ok(await t.p.evaluate(() => document.querySelector('#ov').hidden && JR.G.mode === 'title'), `${w} 컨트롤러: B 로 판 앞 창을 닫는다`);
    await t.p.evaluate(() => { PD.key = 'stg2'; PD.sync(); }); await t.press('A'); await t.press('A'); let v = await t.see(); ok(v.learn && (await t.st()).id === 's2a', `${w} 컨트롤러: A 로 따라 풀기 시작`); await walk('2판 풀어 둔 예');
    for (const k of ['sg1', 'sg3', 'go']) { await t.p.evaluate(k => { PD.key = k; PD.sync(); }, k); await t.press('A'); }
    ok((await t.st()).fin, `${w} 컨트롤러: 표시된 조각 둘을 고르고 자르기`); await t.p.evaluate(() => { PD.key = 'next'; PD.sync(); }); await t.press('A');
    v = await t.see(); ok(v.rung === 2 && v.hintN === '2/3', `${w} 컨트롤러: 다음 단계는 빈칸 하나`); await walk('2판 빈칸 하나');
    await t.press('Y'); v = await t.see(); ok(v.rung === 3 && v.hintN === '3/3' && v.tut === 'op1' && v.hintOff, `${w} 컨트롤러: Y 로 빈 줄을 연다 · 답에 표시`); await walk('2판 귀띔을 연 화면');
    await t.press('Y'); v = await t.see(); ok(v.rung === 3, `${w} 컨트롤러: 다 열린 뒤의 Y 는 아무 일도 없다`);
    await t.press('X'); ok((await t.st()).ov === 'codes', `${w} 컨트롤러: X 코돈표는 그대로`); await t.press('B');
    await t.p.evaluate(() => { PD.key = 'op1'; PD.sync(); }); await t.press('A'); ok((await t.st()).id === 's2c', `${w} 컨트롤러: A 로 답`);
    await t.p.evaluate(() => { while (!JR.G.P.done) { if (JR.G.fin) JR.next(); else JR.give(JR.CORE.want(JR.G.P)); } JR.next(); }); ok((await t.st()).ov === 'end' && await t.at() === 'solo', `${w} 컨트롤러: 끝 창에서 손은 혼자 풀기에`); await walk('따라 풀기 끝 창');
    await t.press('B'); ok((await t.st()).ov === 'end', `${w} 컨트롤러: 끝 창은 B 로 닫히지 않는다`);
    ok(!t.err.length, `${w} 오류 없음(컨트롤러) ` + t.err.join(' | ')); await t.p.close();
  }

  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
