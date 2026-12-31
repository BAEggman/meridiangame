// 화면으로 해 본다: node test/ui.cjs [tut mouse keys hint all]
//   tut 처음 온 사람(길잡이)      mouse 마우스로 한 판을 끝까지      keys 자판만으로      hint 힌트가 두는 것      all 열두 처방 판(두 처방 고르기까지)
const T = require('./page.cjs'), only = process.argv.slice(2), want = k => !only.length || only.includes(k); let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };
const best = p => p.evaluate(() => { const S = K.G.S, m = S.best(), r = m && m.a === 'brew' && K.DATA.RX[m.k]; return m && Object.assign({}, m, r ? { org: r.org, bu: r.bu, xi: r.xi } : {}); }), skip = (p, s) => p.evaluate(s => K.skip(s), s), names = p => p.innerText('#ask');
// 규칙이 아는 가장 좋은 수를 사람 손으로 둔다. pick(e, 단계) 가 자리 고르기, press(무엇) 가 누르기
const play = async (p, name, press, pick, each) => {
  let g = 0, s; while (g++ < 900) {
    s = await p.st(); if (s.ov === 'end') break; if (s.ov === 'which') { await press('w0'); continue; }
    if (s.at === 'place') { if (s.pl.step === 'done') { await press('go'); continue; } const k = s.pl.k, e = await p.evaluate(([k, st]) => K.DATA.RX[k][st], [k, s.pl.step]); await pick(e, s.pl); continue; }
    if (s.at !== 'play') { await skip(p, .5); await p.waitForTimeout(5); if (g > 890) ok(false, name + ' 멈춤 ' + s.at + ' ' + s.ov); continue; }
    const m = await best(p); if (each) await each(s, m); if (!m) { await skip(p, 1); continue; } if (m.a === 'brew') await press('o' + m.org); else if (m.a === 'merge') await press('p' + m.e); else await press(m.a); await skip(p, .25);
  }
  ok(s.ov === 'end' && s.S.over, `${name}: 끝 창까지 간다 (${s.S.won ? '이김' : '짐'} · 물결 ${s.S.wave + 1})`); return s;
};

(async () => {
  const b = await T.launch(), jobs = [];
  if (want('tut')) jobs.push((async () => {
    const p = await T.open(b, { q: 'seed=5' }); ok(await p.isVisible('[data-k="start"]'), '시작 단추'); await p.k('how'); ok((await p.st()).ov === 'how', '놀이법'); await p.k('close'); await p.k('book'); await p.k('bKI'); await p.k('bg-'); ok(/腎 勝格/.test(await p.innerText('.det')) && /大敦/.test(await p.innerText('.det')) && /太白/.test(await p.innerText('.det')), '처방 고리에서 腎 勝格을 고르면 그 처방'); await p.k('close'); await p.k('start');
    // 다섯 걸음: 시키는 것 말고는 막힌다
    let s = await p.st(); ok(s.tut === 0 && /뽑기/.test(s.todo) && s.S.goal === 'LU+', '첫 판은 길잡이로 시작한다'); ok(await p.isVisible('#hand'), '손이 짚어 준다'); ok(await p.isHidden('#stick'), '산통은 아직 없다'); await skip(p, 6); s = await p.st(); ok(s.S.foes === 0 && s.S.wave === -1, '길잡이 동안은 도깨비가 안 온다');
    await p.k('p2'); await p.k('oLU'); s = await p.st(); ok(s.tut === 0 && s.at === 'play', '다른 것은 아직 안 된다'); for (let i = 0; i < 4; i++) await p.k('pull'); s = await p.st(); ok(s.tut === 1 && s.S.ben[2] === 4 && s.S.coins === 16, '태백 넷'); await p.k('pull'); ok((await p.st()).S.coins === 16, '합치기 전에는 더 안 뽑힌다'); await p.k('p2'); s = await p.st(); ok(s.tut === 2 && s.S.own.LU2 === 1 && s.S.ben[2] === 1, '셋을 합치면 태연'); for (let i = 0; i < 4; i++) await p.k('pull'); await p.k('p1'); s = await p.st(); ok(s.tut === 4 && s.S.own.LU1 === 1, '소부 셋을 합치면 어제'); await p.k('oLU'); s = await p.st(); ok(s.at === 'place' && s.pl.view === 0, '폐를 누르면 자리 고르기'); ok(await p.isHidden('[data-k="later"]'), '길잡이에서는 「나중에」가 없다'); ok(await p.isVisible('#hand'), '손이 자리도 짚는다');
    await p.k('p2'); await p.waitForTimeout(20); s = await p.st(); ok(s.pl && s.pl.step === 'xi', '채울 자리 다음은 쏟을 자리'); await p.k('p1'); await p.waitForTimeout(20); s = await p.st(); ok(s.pl && s.pl.step === 'done' && s.said === '폐 정격, 태백 태연 보, 소부 어제 사', '노래 한 줄을 읽는다 ' + s.said); await p.waitForTimeout(200); ok((await p.st()).at === 'place', '처음 놓은 처방은 누를 때까지 기다린다'); await p.k('go'); s = await p.st(); ok(s.at === 'play' && s.tut === -1 && s.S.hero['LU+'] === 1 && s.S.coins === 16, '폐가 깨어나고 길잡이가 끝난다'); ok(await p.isVisible('#stick'), '산통이 나온다'); await skip(p, 4); ok((await p.st()).S.foes > 0, '이제 도깨비가 온다'); ok(s.lv['LU+'] === 1, '다음에는 자리를 스스로 고른다');
    await p.go('seed=6'); await p.k('start'); ok((await p.st()).tut === -1, '둘째 판부터는 길잡이가 없다'); await p.k('quit'); ok((await p.st()).ov === 'quit', '그만둘지 묻는다'); await p.k('home'); ok((await p.st()).at === 'title', '그만두기'); await p.context().close();
  })());
  if (want('mouse')) jobs.push((async () => {
    const p = await T.open(b, { q: 'seed=5&notut=1' }); await p.k('lveasy'); await p.k('stjung'); await p.k('start'); let views = {}, wrong = 0, late = 0, peek = 0;
    // 모자라는 것을 누르면 까닭을 말한다
    await p.k('p0'); ok(/셋이 모이면/.test(await p.innerText('#toast')), '모자란 자리를 누르면 까닭'); await p.k('oLU'); ok(/더 있어야/.test(await p.innerText('#toast')), '모자란 장부를 누르면 무엇이 없는지');
    let s = await play(p, '마우스', k => p.k(k), async (e, pl) => {
      views[pl.view] = (views[pl.view] || 0) + 1; const tap = async e => pl.view === 2 ? p.click(`.tile[data-e="${e}"]`) : p.k('p' + e), me = await p.evaluate(k => K.DATA.ORG[K.DATA.RX[k].org].el, pl.k);
      if (pl.view === 1 && pl.step === 'bu' && !late) { late++; const was = (await p.st()).S; await p.k('later'); const now = await p.st(); ok(now.at === 'play' && JSON.stringify(now.S.ben) === JSON.stringify(was.ben) && JSON.stringify(now.S.own) === JSON.stringify(was.own), '「나중에」를 누르면 독이 그대로'); return; }
      if (pl.view === 1 && pl.step === 'xi' && !peek) { peek++; await p.k('hint'); const now = await p.st(); ok(now.pl.view === 0 && now.pl.miss === 1 && /두 칸 뒤/.test(await names(p)), '놓다가 막히면 힌트가 자리를 알려 준다'); return; }
      if (pl.view === 2 && pl.step === 'bu' && !wrong) { wrong++; const x = [0, 1, 2, 3, 4].find(x => x !== e && x !== me); await tap(x); const now = await p.st(); ok(now.pl.view === 0 && now.pl.miss === 1 && /아닙니다/.test(await names(p)), '틀리면 까닭과 맞는 자리'); await p.k('p' + e); await p.waitForTimeout(15); return; }
      if (pl.view === 2) ok((await p.$$('.tile')).length === (pl.step === 'bu' ? 4 : 3) && (await p.st()).at === 'place', '이름 짝을 내놓는다'); await tap(e); await p.waitForTimeout(12);
    }); ok(views[0] && views[1], '보고 놓기 · 스스로 고르기를 다 지난다 ' + JSON.stringify(views)); ok(s.S.won, '쉬움은 이 수로 이긴다'); ok(/마당을 지켰습니다/.test(await p.innerText('#ovBody')), '이긴 창'); ok((await p.$$('.made li')).length >= 4, '놓은 처방이 적힌다');
    await p.k('ebook'); ok((await p.st()).ov === 'book', '끝 창에서 처방 고리'); await p.k('close'); ok((await p.st()).ov === 'end', '닫으면 끝 창으로'); await p.k('home'); ok((await p.st()).at === 'title', '처음으로'); const lv = (await p.st()).lv; ok(Object.values(lv).some(v => v > 0), '배운 단이 남는다 ' + JSON.stringify(lv)); await p.go('notut=1'); ok((await p.$$('#stages .g1, #stages .g2, #stages .g3')).length > 0, '다시 열어도 첫 화면에 남는다');
    // 늘 알려 줌 · 안 알려 줌
    await p.k('hpoff'); await p.k('start'); await p.give('LU+'); await p.k('oLU'); ok((await p.st()).pl.view === 2, '안 알려 줌은 이름만'); await p.k('later'); await p.k('quit'); await p.k('home'); await p.k('hpon'); await p.k('start'); await p.give('LU+'); await p.k('oLU'); ok((await p.st()).pl.view === 0, '늘 알려 줌은 화살표'); await p.context().close();
  })());
  if (want('keys')) jobs.push((async () => {
    const p = await T.open(b, { q: 'seed=8&notut=1', db: { level: 'easy', lv: { 'LU+': 2, 'SP+': 2, 'KI+': 1 } } }), key = k => p.keyboard.press(k), foc = () => p.evaluate(() => { const a = document.activeElement; return a && a.dataset ? a.dataset.k || a.id : ''; });
    let far = 0; const AR = [, 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], walk = async k => { if (!await foc()) await key('ArrowDown'); for (let i = 0; i < 12; i++) { if (await foc() === k) { far = Math.max(far, i); return true; } const w = await p.way(k); if (!w || !w.length) return false; await key(AR[w[0]]); } return false; };
    ok(await walk('start'), '화살표로 시작 단추까지'); await key('Enter'); ok((await p.st()).at === 'play', 'Enter 로 시작'); await key('b'); ok((await p.st()).ov === 'book', 'B 로 처방 고리'); await key('Escape'); ok((await p.st()).ov === '', 'Esc 로 닫는다'); await key('s'); ok(await p.evaluate(() => K.G.speed) === 2, 'S 로 빠르게'); await key('Escape'); ok((await p.st()).ov === 'quit', 'Esc 는 그만둘지 묻는다'); await key('Escape'); let tiles = 0;
    await play(p, '자판', async k => { if (k === 'pull') return key(' '); if (k === 'stick') return key('d'); if (k === 'go') return key(' '); ok(await walk(k), k + ' 까지 ← ' + await foc()); return key('Enter'); }, async (e, pl) => {
      if (pl.view === 2) { const i = await p.evaluate(e => [...document.querySelectorAll('.tile')].findIndex(t => +t.dataset.e === e), e); tiles++; await key(String(i + 1)); } else { const f = await foc(); if (pl.view) ok(f !== 'p' + e || pl.step === 'xi', '처음 짚은 자리가 답을 귀띔하지 않는다 ' + f); ok(await walk('p' + e), '자리까지 ' + e + ' ← ' + await foc()); await key('Enter'); } await p.waitForTimeout(12);
    }); ok(tiles > 0, '숫자로 이름 짝을 고른다'); ok(far <= 7, '화살표를 가장 많이 누른 횟수 ' + far); console.log('  화살표 최대 ' + far + '번'); await p.context().close();
  })());
  if (want('hint')) jobs.push((async () => {
    const p = await T.open(b, { live: true, q: 'seed=5&notut=1' }), wait = f => p.waitForFunction(f, null, { timeout: 40000, polling: 60 }); await p.evaluate(() => { SH.rate = 8; K.start({ seed: 5 }); K.G.S.coins = 90; K.render(); });
    await p.evaluate(() => K.hint()); await wait(() => SH.on); const t0 = await p.evaluate(() => K.G.S.t); await wait(() => !SH.on); let s = await p.st(), log = await p.evaluate(() => SH.log.join(' / ')); ok(/지금 모으는 것은/.test(log), '무엇을 모으는지 말한다'); ok(s.S.pulls !== 0 && s.at === 'play' && !s.pl, '두고 나면 판으로 돌아온다'); ok(await p.evaluate(t => K.G.S.t - t < 2.5, t0), '보는 동안 놀이의 시간이 멈춘다'); ok(/한 칸 뒤.*두 칸 뒤.*자리 둘만/.test(log) ? s.S.hero[Object.keys(s.S.hero)[0]] === 1 : /모일 때까지|떨어졌습니다|안 나올 때도/.test(log), '처방을 놓거나 왜 멈추는지 말한다 ' + log.slice(-60)); ok(!Object.keys(s.lv).length, '힌트가 놓은 것은 배운 것으로 안 친다');
    // 놓는 도중에 그만두면 독이 남는다
    await p.evaluate(() => { K.start({ seed: 7 }); const S = K.G.S, r = K.DATA.RX['SP+']; S.ben = [0, 0, 0, 0, 0]; for (const e of [r.bu, r.xi]) { S.ben[e]++; S.own[r.org + e] = 1; } K.render(); K.hint(); }); await wait(() => K.G.pl && K.G.pl.step === 'xi'); await p.keyboard.press('Escape'); await wait(() => !SH.on); s = await p.st(); ok(s.at === 'play' && !s.pl && s.S.own.SP1 === 1 && s.S.own.SP0 === 1 && !s.S.hero['SP+'], '그만두면 독이 그대로 남는다'); await p.waitForTimeout(300); ok((await p.st()).at === 'play', '늦게 끝난 붓기가 판을 안 건드린다'); await p.context().close();
  })());
  if (want('all')) jobs.push((async () => {
    const p = await T.open(b, { q: 'seed=9&notut=1', db: { stage: 'all', level: 'easy', help: 'off' } }); await p.k('start'); ok((await p.$$('#cells .org')).length === 6, '心包까지 여섯'); await p.give('LU+'); await p.give('LU-'); await p.k('oLU'); ok((await p.st()).ov === 'which', '두 처방이 다 모이면 고른다'); ok(/肺虛/.test(await p.innerText('#ovBody')) && /肺實/.test(await p.innerText('#ovBody')), '虛 · 實로 묻는다'); await p.k('w1'); ok((await p.st()).pl.k === 'LU-', '實이면 勝格'); await p.k('later'); let two = 0;
    const s = await play(p, '열두 처방', async k => { if (k === 'w0') { two++; const i = await p.evaluate(() => { const g = K.G.S.goal(), l = [...document.querySelectorAll('.opt')].findIndex(o => o.dataset.v === g); return l < 0 ? 0 : l; }); return p.k('w' + i); } return p.k(k); }, async e => { await p.click(`.tile[data-e="${e}"]`); await p.waitForTimeout(12); }); ok(s.S.won, '열두 처방 쉬움을 이긴다'); ok(Object.keys(s.sure).length >= 4, '이름만 보고 맞힌 처방이 적힌다 ' + Object.keys(s.sure).length); await p.context().close();
  })());
  const r = await Promise.allSettled(jobs); r.filter(x => x.reason).forEach(x => ok(false, String(x.reason.stack || x.reason).slice(0, 700))); await b.close(); T.errs.forEach(e => ok(false, '오류 ' + e)); console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지 모두 맞음`); process.exit(bad.length ? 1 : 0);
})();
