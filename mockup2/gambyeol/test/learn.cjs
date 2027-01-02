// 따라 풀기 검사: node test/learn.cjs
// 판을 누르면 카드가 먼저 나오는가 · 따라 풀기가 다섯 판 모두 끝까지 도는가(가상 손은 예상표를 읽지 않고 규칙으로 푼다)
// · 걸음마다 제 도움이 나오는가(펴 놓은 패 · 예상표 · 덮은 예상표 · 무리 표시 · 식 · 미리 연 중간값) · 예상표가 맞는 줄을 대신 짚지 않는가
// · 끝나면 카드가 모이고 별은 안 남는가 · 혼자 풀기는 도움 없이 예전 규칙 그대로인가 · 창 크기 셋에서 넘치지 않는가 · 컨트롤러로 모든 단추에 닿는가
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), file = process.env.PAGE || root + '/index.html';
const WALK = fs.readFileSync(__dirname + '/ui.cjs', 'utf8').match(/^const WALK = `([^`]*)`;$/m)[1];      // 방향 단추만으로 모든 단추에 닿는가(ui.cjs 의 것을 그대로 쓴다)
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
// 넘침: 문서가 가로로 넘치는가 · 예상표가 제 칸보다 넓은가 · 말 줄이 창 밖인가 · 창의 단추 줄이 창 밖인가
const FIT = `(() => { const out = [], R = e => e.getBoundingClientRect(), ov = !document.querySelector('#ov').hidden;
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로로 넘침 ' + document.documentElement.scrollWidth);
  const t = document.querySelector('.pred table'), b = document.querySelector('#board'); if (t && R(t).right > R(b).right + 1) out.push('예상표가 칸보다 넓음');
  const s = document.querySelector('#said'); if (!ov && s.offsetParent && R(s).bottom > innerHeight + 1) out.push('말 줄이 창 밖');
  if (ov) for (const e of document.querySelectorAll('#ovBody .row.end button')) { const r = R(e); if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1) out.push('창 단추가 밖 ' + e.dataset.k); }
  const bs = [...document.querySelectorAll(ov ? '#ovBody button' : '#scrGame button')].filter(e => e.offsetParent);
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = R(bs[i]), c = R(bs[j]); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) out.push('겹침 ' + bs[i].dataset.k + '×' + bs[j].dataset.k); }
  return out; })()`;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const open = async (w, h, q, o = {}) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), err = []; p.setDefaultTimeout(60000); p.on('pageerror', e => err.push((e.stack || '' + e).slice(0, 300)));
    await p.addInitScript(o => { window.__pads = o.pad ? [{ id: 'Pro Controller', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }] : []; window.__t = 1000; navigator.getGamepads = () => window.__pads; if (o.db) localStorage.setItem('gambyeol.v1', JSON.stringify(o.db)); }, o);
    await p.goto('file://' + file + '?fast=1&seed=3' + (q || '')); await p.waitForFunction('window.GB && document.querySelector("#stages li")');
    const tap = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('없음 ' + s); if (e.disabled) throw new Error('못 누름 ' + s); e.click(); }, s);
    const at = () => p.evaluate(() => { const G = GB.G, S = G.T && G.T.S, L = G.learn; return { mode: G.mode, ov: document.querySelector('#ov').hidden ? '' : G.ovId, i: L && L.i, n: L && L.plan.length, help: L && L.cur && (L.cur.open ? 'open' : L.cur.help), type: S && S.type, step: S && S.step, hidden: S && S.hidden, cands: S && S.cands, guide: G.guide, ri: G.T && G.T.ri }; });
    return { p, err, tap, at };
  };
  // 남은 후보를 가장 많이 줄이는 기계(없으면 null)
  const BEST = `(() => { const S = GB.G.T.S, C = GB.CORE; if (S.kind === 'calc') return null; const L = C.left(S); if (L.length === 1) return null; let best = null, bk = -1; for (const m of S.mach) { if (m.id in S.runs) continue; const r = Object.assign({}, S.runs); r[m.id] = C.out(S, m.id, S.hidden); const k = L.length - C.left(S, r).length; if (k > bk) { bk = k; best = m.id; } } return best; })()`;
  const solve = async t => { for (let k = 0; k < 12; k++) { const s = await t.at(); if (s.step !== 'ask') break; const m = await t.p.evaluate(BEST); await t.tap(m ? `[data-k="m-${m}"]` : `[data-k="c-${s.hidden}"]`); } if ((await t.at()).step === 'dist') await t.tap('[data-k="d-ok"]'); };

  // ---------- 1) 판 앞 창: 카드 먼저 · 단추 둘 ----------
  {
    const t = await open(1280, 720);
    ok(await t.p.evaluate(() => document.querySelector('[data-k="st1"]').classList.contains('next')), '처음에는 1판의 테두리가 뛴다');
    ok(!(await t.p.evaluate(() => document.querySelector('#stages').textContent)).includes('연습판'), '첫 화면에 「연습판」 글이 없다(카드와 따라 풀기가 그 자리)');
    await t.tap('[data-k="st1"]'); let s = await t.at();
    ok(s.ov === 'intro' && s.mode === 'title', `판을 누르면 판 앞 창이 뜬다: ${s.ov}`);
    const v = await t.p.evaluate(() => ({ card: !!document.querySelector('#ovBody .kcard:not(.lock) table'), cut: document.querySelector('#ovBody .kcard .cut').textContent, big: document.querySelector('#ovBody .big').dataset.k, ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join() }));
    ok(v.card && v.cut.includes('미토콘드리아'), `판 앞 창에 그 판의 카드가 열려 있다: ${v.cut}`);
    ok(v.ks === 'learn,go,close' && v.big === 'learn', `단추는 따라 풀기(큰 것) · 혼자 풀기 · 닫기: ${v.ks} · ${v.big}`);
    ok(!(await t.p.evaluate(FIT)).length, '판 앞 창이 넘치지 않는다');
    await t.tap('[data-k="close"]'); ok((await t.at()).ov === '', '닫기로 닫힌다');
    // 혼자 풀기를 먼저 고르면 예전의 연습판(화살표)이 그대로 나온다
    await t.tap('[data-k="st1"]'); await t.tap('[data-k="go"]'); s = await t.at();
    ok(s.mode === 'play' && s.i === null && s.guide === 1 && s.hidden === 'XR', `혼자 풀기를 먼저 고르면 연습판: ${JSON.stringify(s)}`);
    ok(!(await t.p.evaluate(() => document.querySelector('.pred'))), '혼자 풀기에는 예상표가 없다');
    ok(!t.err.length, '오류 없음(판 앞 창) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 2) 다섯 판을 따라 푼다 ----------
  for (const [w, h] of [[1280, 720], [1024, 640], [390, 844]]) {
    const t = await open(w, h), seenHelp = {};
    for (const id of [1, 2, 3, 4, 5]) {
      await t.tap(`[data-k="st${id}"]`); await t.tap('[data-k="learn"]');
      let s = await t.at(); const plan = await t.p.evaluate(() => GB.G.learn.plan.map(p => p.open ? 'open' : p.help));
      ok(s.mode === 'play' && s.i === 0 && s.n === plan.length && s.guide === 0, `${w} ${id}판 따라 풀기 시작: ${JSON.stringify(s)}`);
      ok(await t.p.evaluate(() => document.querySelector('#tries').hidden && document.querySelector('#clock').hidden && document.querySelector('#where').textContent.includes('따라 풀기 1 /')), `${w} ${id}판 머리줄: 시도 · 시간은 숨고 걸음 수가 보인다`);
      for (let g = 0; g < 40; g++) {
        s = await t.at(); if (s.ov) break; seenHelp[s.help] = 1;
        const f = await t.p.evaluate(FIT); ok(!f.length, `${w} ${id}판 ${s.i + 1}걸음(${s.help}) 넘침: ${f}`);
        const v = await t.p.evaluate(() => ({ pred: !!document.querySelector('.pred'), peeks: document.querySelectorAll('.peek').length, face: !!document.querySelector('.faceup'), rules: document.querySelectorAll('.faceup .rule').length, sol: !!document.querySelector('.sol'), form: !!document.querySelector('.form'), tags: document.querySelectorAll('.tile:not(.par) em').length, ran: document.querySelectorAll('.mach.ran').length, mach: GB.G.T.S.mach.length, rows: document.querySelectorAll('.pred tbody tr').length, cands: document.querySelectorAll('#cand .cand').length, said: document.querySelector('#said').textContent, hint: !document.querySelector('[data-act="hint"]').hidden }));
        if (s.help === 'open') {
          ok(s.step === 'done' && v.cands === 0, `${w} ${id}판 ${s.i + 1}걸음: 펴 놓은 걸음은 고를 것이 없다`);
          if (s.type === 'table') ok(v.face && v.rules === v.mach && v.ran === v.mach, `${w} ${id}판 ${s.i + 1}걸음: 펴 놓은 패에 기계마다 결과와 까닭 ${v.rules} / ${v.mach}`);
          else ok(v.sol && (s.type !== 'tiles' || v.tags === 6), `${w} ${id}판 ${s.i + 1}걸음: 풀어 둔 예에 풀이${s.type === 'tiles' ? ' · 무리 여섯에 바뀐 유전자' : ''}`);
        } else {
          ok(s.step === 'ask' && v.cands === s.cands.length, `${w} ${id}판 ${s.i + 1}걸음: 후보 ${v.cands} / ${s.cands.length}`);
          if (s.help === 'pred') ok(v.pred && v.rows === s.cands.length && v.peeks === 0, `${w} ${id}판 ${s.i + 1}걸음: 예상표에 후보 줄 ${v.rows}`);
          if (s.help === 'cover') {
            ok(v.pred && v.peeks === s.cands.length * v.mach, `${w} ${id}판 ${s.i + 1}걸음: 덮은 예상표의 칸 ${v.peeks}`);
            await t.tap('.peek'); ok(await t.p.evaluate(() => document.querySelectorAll('.peek').length) === v.peeks - 1 && await t.p.evaluate(() => GB.G.learn.peeks) === 1, `${w} ${id}판 ${s.i + 1}걸음: 칸 하나를 들춰 본다`);
          }
          if (s.help === 'tags') { await t.tap('.tile:not(.par)'); ok(await t.p.evaluate(() => document.querySelectorAll('.tile.open em').length) === 1, `${w} ${id}판 ${s.i + 1}걸음: 연 무리에 바뀐 유전자가 적힌다`); }
          if (s.help === 'tip') { await t.tap('.tile:not(.par)'); ok(await t.p.evaluate(() => document.querySelectorAll('.tile.open em').length) === 0, `${w} ${id}판 ${s.i + 1}걸음: 표시 없이 푼다`); }
          if (s.help === 'form') ok(v.form && !v.pred, `${w} ${id}판 ${s.i + 1}걸음: 식만 보인다`);
          if (s.help === 'pre') ok(v.ran === v.mach && v.said.includes('미리'), `${w} ${id}판 ${s.i + 1}걸음: 중간값이 미리 열려 있다 ${v.ran} / ${v.mach}`);
          if (s.help === 'pred' && s.type === 'table' && s.cands.length >= 3 && !seenHelp.wrong) {      // 한 번은 틀려 보고 · 이르게 답해 본다
            seenHelp.wrong = 1; const m = await t.p.evaluate(BEST); await t.tap(`[data-k="m-${m}"]`);
            const g = await t.p.evaluate(() => ({ col: document.querySelectorAll('.pred td.col').length, hit: document.querySelectorAll('.pred .hit, .pred .same, .pred .match').length, got: document.querySelector('.pred tr.got td:not(.none)').textContent, out: GB.G.T.S.cands.find(c => !GB.CORE.fits(GB.G.T.S, c)), left: GB.CORE.left(GB.G.T.S) }));
            ok(g.col === s.cands.length && g.hit === 0 && g.got.length > 0, `${w} 예상표: 돌린 기계의 줄만 밝히고 맞는 칸은 짚지 않는다 ${JSON.stringify(g)}`);
            if (g.out) { await t.tap(`[data-k="c-${g.out}"]`); ok(await t.p.evaluate(c => document.querySelector(`[data-k="c-${c}"]`).disabled && !!document.querySelector('.pred tr.gone') && document.querySelector('#said .bad') !== null, g.out), `${w} 따라 풀기에서 틀리면 까닭이 나오고 그 줄이 지워진다`); }
            if (g.left.length > 1) { await t.tap(`[data-k="c-${g.left.find(c => c !== s.hidden) || s.hidden}"]`); }
          }
          await solve(t); s = await t.at();
          ok(s.step === 'done' && await t.p.evaluate(() => !!document.querySelector('.sol')), `${w} ${id}판 ${s.i + 1}걸음: 풀면 풀이가 나온다`);
          if (s.help === 'cover') ok(await t.p.evaluate(() => document.querySelectorAll('.peek').length === 0 && document.querySelector('#cand .note').textContent.includes('들춰 본 칸 1')), `${w} ${id}판: 풀면 덮은 표가 다 열리고 들춰 본 칸 수가 나온다`);
        }
        await t.tap('[data-k="next"]');
      }
      s = await t.at(); const e = await t.p.evaluate(id => ({ h: document.querySelector('#ovBody h2').textContent, card: !!document.querySelector('#ovBody .kcard table'), stars: !!document.querySelector('#ovBody .stars'), ks: [...document.querySelectorAll('#ovBody .row.end button')].map(e => e.dataset.k).join(), db: GB.db(), id }), id);
      ok(s.ov === 'end' && e.h === '따라 풀기 끝' && e.card && !e.stars, `${w} ${id}판 끝 창: ${e.h}`);
      ok(e.ks === (id < 5 ? 'go,nexts,home' : 'go,home'), `${w} ${id}판 끝 창 단추: ${e.ks}`);
      ok(e.db.learn[id] === 1 && e.db.cards[id] === 1 && !e.db.best[id], `${w} ${id}판: 따라 풂 · 카드는 남고 별은 없다`);
      ok(!(await t.p.evaluate(FIT)).length, `${w} ${id}판 끝 창이 넘치지 않는다`);
      ok(plan.join() === { 1: 'open,open,pred,open,pred,open,pred,open,pred,open,cover', 2: 'open,tags,open,tip', 3: 'open,pred,open,form,pre', 4: 'pre,pre,pre,pre', 5: 'open,open,pred,open,pred,open,cover,pre,open,open,pred,open,pred,open,cover,pre' }[id], `${w} ${id}판 걸음의 차례: ${plan}`);
      await t.tap('[data-k="home"]');
    }
    const tl = await t.p.evaluate(() => ({ rec: [...document.querySelectorAll('.stage .rec')].map(e => e.textContent).join('|'), next: !!document.querySelector('.stage.next') }));
    ok(tl.rec === '따라 풂|따라 풂|따라 풂|따라 풂|따라 풂' && !tl.next, `${w} 첫 화면: 다섯 판 모두 「따라 풂」 · 뛰는 테두리 없음: ${tl.rec}`);
    await t.tap('[data-act="book"]'); ok(await t.p.evaluate(() => document.querySelectorAll('#ovBody .kcard:not(.lock)').length) === 5, `${w} 도감에 카드 다섯`); await t.tap('[data-k="close"]');
    // 따라 푼 뒤의 판 앞 창: 혼자 풀기가 큰 단추 · 연습판 없이 예전 규칙 그대로
    await t.tap('[data-k="st1"]'); ok(await t.p.evaluate(() => document.querySelector('#ovBody .big').dataset.k) === 'go', `${w} 따라 푼 판은 혼자 풀기가 큰 단추`);
    await t.tap('[data-k="go"]'); let s = await t.at();
    ok(s.mode === 'play' && s.i === null && s.guide === 0 && s.cands.length === 6, `${w} 혼자 풀기: 연습판 없이 후보 여섯 ${JSON.stringify(s)}`);
    ok(await t.p.evaluate(() => !document.querySelector('.pred') && !document.querySelector('#tries').hidden && !document.querySelector('#clock').hidden && document.querySelectorAll('.mach.ran').length === 0), `${w} 혼자 풀기: 예상표 없음 · 시도와 시간이 보임 · 기계는 안 돌린 채`);
    await solve(t); await t.tap('[data-k="next"]'); await solve(t); await t.tap('[data-k="next"]');
    const e = await t.p.evaluate(() => ({ ov: GB.G.ovId, stars: document.querySelectorAll('#ovBody .stars .on').length, again: document.querySelector('[data-k="again"]').dataset.act, best: GB.db().best[1] }));
    ok(e.ov === 'end' && e.stars === 3 && e.best && e.best.stars === 3 && e.again === 'go', `${w} 혼자 풀기를 마치면 별 셋 · 「다시」는 바로 다시: ${JSON.stringify(e)}`);
    ok(!t.err.length, `${w} 오류 없음 ` + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 3) 컨트롤러: 판 앞 창 · 펴 놓은 패 · 예상표 · 덮은 예상표 · 끝 창에서 모든 단추에 닿는다 ----------
  {
    const t = await open(1280, 720, '', { pad: true }); await t.p.evaluate(() => { window.__t += 20; PD.step(window.__t); });
    const see = async (name, min) => { const r = await t.p.evaluate(WALK); ok(!r.miss.length && !r.nokey.length && r.n >= min, `컨트롤러 ${name}: 못 가는 곳 ${r.miss} · 이름 없는 단추 ${r.nokey} · 단추 ${r.n}`); };
    const cur = () => t.p.evaluate(() => { const e = document.querySelector('.padc'); return e ? e.dataset.k || e.id : null; });
    await t.tap('[data-k="st1"]'); await see('판 앞 창', 3); ok(await cur() === 'learn', `판 앞 창의 첫 자리는 따라 풀기: ${await cur()}`);
    await t.tap('[data-k="learn"]'); await see('펴 놓은 패', 3); ok(await cur() === 'next', `펴 놓은 패의 첫 자리는 다음 단추: ${await cur()}`);
    await t.tap('[data-k="next"]'); await t.tap('[data-k="next"]'); await see('예상표', 8);
    // 마지막 걸음(덮은 예상표)으로 건너뛴다: 지금 문제를 풀고 차례를 끝 앞으로 옮긴다
    await solve(t); await t.p.evaluate(() => { GB.G.learn.i = GB.G.learn.plan.length - 2; }); await t.tap('[data-k="next"]');
    let s = await t.at(); ok(s.help === 'cover', `덮은 예상표 걸음: ${s.help}`); await see('덮은 예상표', 24 + 4 + 6);
    await solve(t); await t.tap('[data-k="next"]'); s = await t.at(); ok(s.ov === 'end', '끝 창'); await see('끝 창', 3); ok(await cur() === 'go', `끝 창의 첫 자리는 혼자 풀기: ${await cur()}`);
    // 끝 창에서 다음 판을 눌러 판 앞 창을 열었다가 닫으면, 끝난 판이 아니라 첫 화면으로 간다
    await t.tap('[data-k="nexts"]'); s = await t.at(); ok(s.ov === 'intro' && await t.p.evaluate(() => document.querySelector('#ovBody .over').textContent.startsWith('2판')), `끝 창의 다음 판 단추는 2판의 판 앞 창: ${s.ov}`);
    await t.tap('[data-k="close"]'); s = await t.at(); ok(s.ov === '' && s.mode === 'title', `그 창을 닫으면 첫 화면: ${s.mode}`);
    ok(!t.err.length, '오류 없음(컨트롤러) ' + t.err.join(' | ')); await t.p.close();
  }

  // ---------- 4) 예전 흐름(?lv=2): 판을 누르면 바로 시작 ----------
  {
    const t = await open(1280, 720, '&lv=2'); await t.tap('[data-k="st2"]'); const s = await t.at();
    ok(s.mode === 'play' && s.ov === '' && s.i === null, `lv=2 는 판 앞 창 없이 바로: ${JSON.stringify(s)}`); await t.p.close();
  }
  await b.close();
  console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
})();
