// 컨트롤러만으로 해 본다: node test/pad.cjs [play reach tut]      닌텐도 자리: 오른쪽이 A · 아래가 B
//   play 한 판을 끝까지      reach 화면마다 모든 단추에 닿는가      tut 처음 온 사람의 첫 연습을 컨트롤러로
const T = require('./page.cjs'), only = process.argv.slice(2), want = k => !only.length || only.includes(k); let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const A = 1, B = 0, Y = 2, X = 3, L = 4, R = 5, ZL = 6, ZR = 7, MINUS = 8, PLUS = 9, D = { 3: 12, 4: 13, 1: 14, 2: 15 };
// 짚은 자리에서 그 단추 쪽으로 방향 단추를 눌러 간다. 몇 번 눌렀는지 돌려준다(못 가면 0)
const walk = async (p, key) => { const tried = {}; for (let i = 0; i < 26; i++) { const a = await p.at_(); if (a === key) return i + 1; const ds = await p.evaluate(T.way, key); if (!ds) return 0; const seen = tried[a] || (tried[a] = new Set()), d = ds.find(x => !seen.has(x)) || ds[0]; seen.add(d); await p.press_(D[d]); } return 0; };
const wake = async p => { await p.evaluate(() => PD.step(__t += 20)); await p.press_(D[4]); };

(async () => {
  const b = await T.launch(), jobs = [];
  if (want('play')) jobs.push((async () => {
    const p = await T.open(b, { q: 'seed=21', pad: true, db: { tut: true, level: 'mid' } }); await wake(p); ok(await p.at_() === 'start' || await walk(p, 'start') > 0, '첫 화면에서 시작 단추를 짚는다'); await p.press_(MINUS); ok((await p.st()).ov === 'how', '− 는 놀이법'); await p.press_(B); ok((await p.st()).ov === '', 'B 로 닫는다'); await p.press_(PLUS); let s = await p.st(); ok(s.at === 'play', '+ 로 시작'); ok(/^m/.test(await p.at_()), '몸 위의 경락을 짚고 있다 ' + await p.at_()); ok(await p.evaluate(() => getComputedStyle(document.querySelector('#btnGrow .padonly')).display !== 'none'), '컨트롤러를 쓰면 단추 이름이 보인다');
    let g = 0, far = 0, once = 0; const go = async k => { const w = await walk(p, k); if (!w) { ok(false, `${k} 까지 못 간다 ← ${await p.at_()}`); throw new Error('막힘 ' + k); } n++; far = Math.max(far, w - 1); await p.press_(A); };
    while (g++ < 700) {
      s = await p.st(); if (s.ov === 'end') break; const a = await p.advise(); if (s.S.over || a.do === 'wait') { await p.skip(s.S.over ? .3 : 1); continue; }
      if (a.do === 'spread') { if (s.sel !== a.a) await go('m' + a.a); await go('m' + a.b); if (!once++) { await p.press_(B); ok(!(await p.st()).sel, 'B 로 고른 것을 놓는다'); } } else if (a.do === 'grow' || a.do === 'sym') { await p.press_(X); ok((await p.st()).grow, 'X 로 키우기를 연다'); for (let i = 0; i < 3 && (await p.st()).tab !== a.tab; i++) await p.press_(R); await go((a.do === 'sym' ? 'y' : 'z') + (a.s || a.id)); await go(a.do === 'sym' ? 'm' + a.s : 'buy'); await p.press_(X); ok(!(await p.st()).grow, 'X 로 닫는다'); } else await go('m' + a.m); await p.skip(.5);
    }
    ok(s.ov === 'end', `컨트롤러만으로 끝까지 간다 (${s.S.over} · ${s.S.t.toFixed(0)}초)`); console.log('  가장 먼 걸음 ' + far); await p.press_(B); ok((await p.st()).at === 'title', '끝 창에서 B 는 처음으로'); await p.press_(PLUS); await p.press_(A); ok((await p.st()).S.started, 'A 로 들어간다'); await p.press_(ZL); ok((await p.st()).pause, 'ZL 로 멈춘다'); await p.press_(ZL); await p.press_(ZR); ok((await p.st()).speed === 2, 'ZR 로 빠르게'); await p.press_(B); await p.press_(B); ok((await p.st()).ov === 'quit', '고른 것이 없으면 B 는 그만둘지 묻는다'); await p.press_(B); ok((await p.st()).ov === '', '한 번 더 누르면 이어 한다'); await p.press_(Y); ok(await p.evaluate(() => SH.on || SH.log.length > 0), 'Y 는 힌트'); await p.context().close();
  })());
  if (want('reach')) jobs.push((async () => {
    const p = await T.open(b, { q: 'seed=5', pad: true, db: { tut: true, level: 'mid' } }); await wake(p); let worst = 0;
    // 방향 단추 넷으로 갈 수 있는 곳을 모두 찾아 간다(너비 우선) · 몸 위 이름표에서 다른 이름표까지 몇 번인가도 센다
    const all = async name => {
      const r = await p.evaluate(() => {
        const ls = () => [...document.querySelectorAll('button')].filter(e => !e.disabled && e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && (document.getElementById('ov').hidden ? !e.closest('#ov') : e.closest('#ovBody')) && (e.dataset.k || e.id)), nm = e => e.dataset.k || e.id, cur = document.querySelector('.padc'); if (!cur) return { lost: ['짚은 곳 없음'], n: 0 };
        const from = s => { const seen = { [s]: 0 }, q = [s]; while (q.length) { const at = q.shift(); for (let d = 1; d < 5; d++) { const e = ls().find(x => nm(x) === at); K.G.trail = null; const to = PD.cfg.dir(d, e); if (to && seen[nm(to)] === undefined) { seen[nm(to)] = seen[at] + 1; q.push(nm(to)); } } } return seen; };
        const names = ls().map(nm), seen = from(nm(cur)); let far = [0]; for (const a of names.filter(x => /^[myz]/.test(x))) { const f = from(a); for (const c of names) if (/^[myz]/.test(c) && c[0] === a[0] && (f[c] === undefined ? 99 : f[c]) > far[0]) far = [f[c] === undefined ? 99 : f[c], a, c]; }
        return { lost: names.filter(x => seen[x] === undefined), n: names.length, far, slid: Math.max(...['app', 'scrGame', 'scrTitle'].map(i => document.getElementById(i).scrollTop), document.scrollingElement.scrollTop) };
      }); ok(!r.slid, name + ': 화면이 밀림 ' + r.slid); ok(!r.lost.length, `${name}: 못 가는 단추 ${r.lost.join(' ')}`); worst = Math.max(worst, r.far ? r.far[0] : 0); console.log(`  ${name} ${r.n}곳 · 가장 먼 길 ${r.far}`);
    };
    await all('첫 화면'); await p.press_(PLUS); await all('들어가기 전'); await p.press_(A); await p.evaluate(() => { K.G.S.dna = 30; K.skip(6); }); await all('놀이'); await p.press_(X); await all('키우기 · 길'); await p.press_(R); await all('키우기 · 병증'); await p.press_(R); await all('키우기 · 깊이'); await p.press_(L); await p.press_(L); ok((await p.st()).tab === 0, 'L · R 로 칸을 넘긴다'); await p.press_(X); await p.press_(B); ok((await p.st()).ov === 'quit', 'B 로 그만둘지 묻는다'); await all('그만두기'); await p.press_(B); await p.evaluate(() => { K.how(); PD.sync(); }); await all('놀이법'); await p.press_(B); await p.evaluate(() => { K.G.S.over = 'win'; K.G.S.gi = 0; K.finish(); }); await all('끝'); ok(worst <= 8, '이름표에서 이름표까지 여덟 번 안에 간다 ' + worst); await p.context().close();
  })());
  if (want('tut')) jobs.push((async () => {
    const p = await T.open(b, { q: 'seed=5', pad: true }), till = async n => { for (let i = 0; i < 60 && (await p.st()).tut === n; i++) await p.skip(.5); }, go = async k => { ok(await walk(p, k) > 0, k + ' ← ' + await p.at_()); await p.press_(A); }; await wake(p); await p.press_(PLUS); ok((await p.st()).tut === 0, '첫 연습으로 시작'); ok(await p.at_() === 'mlu', '肺를 짚고 있다 ' + await p.at_()); await p.press_(A); await till(1); await go('mlu'); await till(3); if ((await p.st()).sel !== 'lu') await go('mlu'); await go('mli'); await till(5); await p.press_(X); ok((await p.st()).tut === 7, 'X 로 키우기를 연다'); await go('ylu'); await go('mlu'); await till(9); await go('mlu'); ok((await p.st()).tut === -1, '첫 연습을 컨트롤러로 마친다'); await p.context().close();
  })());
  const r = await Promise.allSettled(jobs); r.filter(x => x.reason).forEach(x => ok(false, String(x.reason.stack || x.reason).slice(0, 700))); await b.close(); T.errs.forEach(e => ok(false, '오류 ' + e)); console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지 모두 맞음`); process.exit(bad.length ? 1 : 0);
})();
