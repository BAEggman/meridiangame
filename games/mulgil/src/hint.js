/* 열두 물길 — 힌트: 지금 판을 베껴서 한 차례씩 대신 두어 보인다(../kit/show.js). 어떤 패가 왜 묶이고 · 어디를 눌러 놓고 · 언제 차례를 끝내는지를 한 줄씩 적는다.
   두는 수는 MG.best 가 고른 것이고(이번 차례에 가장 많이 내는 길 · 바닥의 패는 덜 옮기는 쪽) 연습에서는 정해 둔 묶음이다. 보는 동안의 일은 기록 · 별 · 통계의 맞힘에 안 남는다.
   app.js 보다 먼저 묶이므로 여기에는 함수와 글자만 둔다(app.js 의 상수는 부를 때 읽는다). */

const hTile = i => `#field .tile[data-i="${i}"]`, hTiles = ls => ls.map(hTile), hMer = r => `${rb(D.row[r].han, D.row[r].ko)}경`, hEl = e => cell(D.el[e], D.elko[e]);
// 패 여러 장을 이어 적는다. 여섯 장이 넘으면 수로 말한다
const hList = (ls, a, b) => ls.length > 5 ? `이 ${jang(ls.length)}${pp('장', a, b)}` : ls.map(nameHTML).join(' · ') + pp(T[ls[ls.length - 1]].ko, a, b);
const hJang = (n, a, b) => jang(n) + pp('장', a, b);
// 이번 차례에 둘 것. 낼 것이 없으면 덜 된 묶음을 채우는 길, 그것도 없으면 null(패를 뜬다)
function hPlan() {
  const L = G.S.loc.slice();
  if (G.prac) { const z = PRAC[G.prac.n]; return { n: z.goal.length - 1, rx: null, moves: z.goal.map(byHan).sort((a, b) => (L[a] === 'A') - (L[b] === 'A')).map(i => ({ i, from: L[i], to: z.k })) }; }
  const b = MG.best(L, 'A', G.map, !G.sealed && !G.cha); if (b) return b;
  const f = MG.fix(L, 'A', G.map); return f && f.length ? { n: 0, moves: f, rx: null } : null;
}
// 같은 묶음으로 가는 패끼리 모은다: hand 손에서 내는 것 · table 바닥에서 옮겨 오는 것. 손의 패만으로 되는 쉬운 것부터
const hKey = (i, to) => to + (to === 'R' ? T[i].r : T[i].e);
function hGroups(p) {
  const gs = []; p.moves.forEach(m => { const id = hKey(m.i, m.to); let g = gs.find(x => x.id === id); if (!g) gs.push(g = { id, to: m.to, k: m.to === 'R' ? T[m.i].r : T[m.i].e, hand: [], table: [] }); (m.from === 'A' ? g.hand : g.table).push(m.i); });
  return gs.sort((a, b) => a.table.length - b.table.length);
}
// 판에 남겨 두는 표시: 낼 패를 빛낸다. 빛나는 패를 집으면 갈 묶음(없으면 빈 바닥)이 빛난다
function hTip() {
  const p = hPlan(), on = {}; if (!p) return { tip: null, say: G.sealed ? '힌트대로 해 보자: <b>차례 끝내기</b>를 누른다.' : G.S.deck.length ? '힌트대로 해 보자: 낼 패가 없으니 <b>패 뜨기</b>를 누른다.' : '힌트대로 해 보자: 낼 패가 없으니 차례를 넘긴다.' };
  p.moves.forEach(m => { on[m.i] = m.to; }); if (p.rx) p.rx.p.forEach(i => { on[i] = 'K'; });
  return { tip: { on, rx: p.rx }, say: '힌트대로 해 보자: 빛나는 패를 누르면 갈 데가 빛난다.' };
}

// 묶음 하나를 만든다(또는 이어 붙인다). home = 패마다 이번 차례가 끝날 때 있을 묶음. 아직 안 옮긴 패는 거기 없다
async function hGroup(s, g, first, home) {
  const run = g.to === 'R', all = g.table.concat(g.hand), kind = `<b>${run ? '강' : '못'}</b>`, own = () => G.melds.find(m => m.t.some(j => home[j] === g.id)), old = own(), pond = M().pond;
  const inRow = ls => ls.slice().sort((a, b) => T[a].c - T[b].c), poss = ls => inRow(ls).map(i => cell(D.pos[T[i].c], D.posko[T[i].c])).join(' · '), hd = run ? inRow(g.hand) : g.hand, lone = hd.length === 1;
  G.tip = { on: {} }; all.forEach(i => { G.tip.on[i] = g.to; }); paint();
  // 왜 묶이나
  if (old && hd.length) await s.say(`바닥에 ${run ? hMer(g.k) : hEl(g.k)} ${kind}이 있다. 손의 ${hList(hd, '도', '도')} ${run ? `${hMer(g.k)}의 ${poss(hd)}${lone ? '혈' : ''}이라 빈틈없이 이어진다.` : `${hEl(g.k)}${pp(D.elko[g.k], '이라', '라')} 붙일 수 있다.`}`, { at: hTiles(hd).concat(`.meld[data-meld="${old.id}"]`) });
  else if (!g.table.length) await s.say(run ? `손의 ${hList(hd, '은', '는')} 모두 ${hMer(g.k)}이고, ${poss(hd)} 차례로 빈틈없이 이어진다. <b>세 장</b>부터 ${kind}이 된다.` : `손의 ${hList(hd, '은', '는')} 모두 ${hEl(g.k)}${pp(D.elko[g.k], '이다', '다')}. 같은 오행이 <b>${jang(pond)}</b>부터 ${kind}이 된다.`, { at: hTiles(hd) });
  else if (hd.length) await s.say(run ? `손의 ${hList(hd, '은', '는')} ${hMer(g.k)}의 ${poss(hd)}${lone ? '혈' : ''}이다. 이어지는 세 장이 안 돼 이대로는 ${kind}이 못 된다.` : `손의 ${hList(hd, '은', '는')} ${lone ? '' : '모두 '}${hEl(g.k)}${pp(D.elko[g.k], '이지만', '지만')}, ${kind}은 <b>${jang(pond)}</b>부터라 ${hd.length < pond ? `${jang(pond - hd.length)}이 모자란다` : '바닥의 것까지 모은다'}.`, { at: hTiles(hd) });
  // 바닥에서 빌려 온다
  if (g.table.length) {
    const from = G.melds.filter(m => m.t.some(i => g.table.indexOf(i) >= 0)), stay = from.map(m => m.t.filter(j => home[j] !== undefined && g.table.indexOf(j) < 0)), whole = stay.every(t => t.length && stateOf(t).ok), gone = stay.every(t => !t.length);
    await s.say(`바닥의 ${from.map(m => meldName(m.t)).join('과 ')}에 있는 ${hList(g.table, '이', '가')} ${run ? `${hMer(g.k)}의 ${poss(g.table)}${g.table.length === 1 ? '혈' : ''}이다` : `${hEl(g.k)}${pp(D.elko[g.k], '이다', '다')}`}. ${hd.length ? '빌려 온다' : '옮겨 온다'}. ${whole ? (from.length > 1 ? '빼도 남은 묶음은 그대로다.' : `빼도 ${hJang(stay[0].length, '이', '가')} 남아 그대로다.`) : gone ? '그 묶음은 이번에 다 풀어 쓴다.' : '빠진 자리는 곧 다시 채운다.'}${first ? ' 바닥의 묶음은 <b>누가 놓았든</b> 풀어 써도 된다.' : ''}`, { at: hTiles(g.table).concat(from.map(m => `.meld[data-meld="${m.id}"]`)) });
  }
  for (let k = 0; k < all.length; k++) {
    const i = all[k], quick = k > 0; await s.press(hTile(i), () => pick(i), quick);
    const m = own(); if (!k && first) await s.say(m ? '패를 누르면 갈 묶음이 빛난다. 거기를 누르면 붙는다.' : '패를 누르고 <b>빈 바닥</b>을 누르면 새 묶음이 생긴다.', { at: [hTile(i), m ? `.meld[data-meld="${m.id}"]` : '.newm'], hand: m ? `.meld[data-meld="${m.id}"]` : '.newm' });
    await s.press(m ? `.meld[data-meld="${m.id}"]` : '.newm', () => join(i, m ? m.id : -1), quick); home[i] = g.id;
  }
  const m = own(); if (first && m && stateOf(m.t).ok) await s.say('빠진 데 없이 모이면 묶음이 <b>물빛</b>으로 찬다. 모자라면 붉은 점선이다.', { at: `.meld[data-meld="${m.id}"]` });
}
// 수문: 처방의 네 혈을 넣는다
async function hGate(s, x) {
  G.tip = { on: {}, rx: x }; x.p.forEach(i => { G.tip.on[i] = 'K'; }); paint();
  await s.say(`${rxHTML(x)}의 네 혈이 손과 바닥에 다 있다. <b>수문</b>에 넣으면 넷이 한꺼번에 나가고 상대는 패를 ${num(R.gate)} 더 뜬다.`, { at: hTiles(x.p).concat('#gate') });
  for (let k = 0; k < 4; k++) { const i = x.p[k], w = k < 2 ? 'bo' : 'sa'; if (k % 2 === 0) await s.say(`<b>${k ? '사' : '보'}</b>할 둘은 ${hList(x.p.slice(k, k + 2), '이다', '다')}.`, { at: hTiles(x.p.slice(k, k + 2)).concat(`[data-gate="${w}"]`) }); await s.press(hTile(i), () => pick(i), k > 0); await s.press(`[data-gate="${w}"]`, () => toGate(i, w), k > 0); }
  await s.until(() => !G.busy);
}
// 한 차례. n = 이번 보기에서 몇째 차례인가
async function hTurn(s, n) {
  const solo = !!(G.prac || G.cha), who = FOE[G.foe], foe0 = hand('B').length, p = hPlan(), pond = M().pond;
  if (!n) {
    await s.say('대신 두어 보인다. 하던 판은 그대로 남으니 편하게 보면 된다.');
    await s.say(solo ? '아래가 <b>내 패</b>다. 묶음을 만들어 바닥에 내려놓는다. 이 판은 한 차례만 둔다.' : `아래가 <b>내 패</b>다. 묶음을 만들어 바닥에 내려놓는다. 상대보다 <b>먼저 손을 비우면</b> 이긴다.`, { at: '#tray' });
    await s.say('패마다 <b>오행</b>과, <b>어느 경의 어느 자리</b>인지 적어 두었다. 이 둘만 보고 묶는다.', { at: hTiles(G.order.slice(0, 1)) });
    await s.say(`묶음은 두 가지다. 같은 <b>경</b>의 혈이 차례로 세 장 이상 이어지면 <b>강</b>, 같은 <b>오행</b>의 혈이 ${jang(pond)} 이상 모이면 <b>못</b>이다.`, { at: '#tray' });
  } else await s.say(`다시 내 차례다. 손에 <b>${jang(hand('A').length)}</b> 남았다.`, { at: '#tray' });
  if (!p && !G.sealed) {
    const b = '#bar [data-act="draw"]', deck = G.S.deck.length;
    await s.say(`같은 경으로 이어지는 세 장도, 같은 오행 ${jang(pond)}도 없고 바닥에 붙일 패도 없다. 이럴 때는 <b>${deck ? '패 뜨기' : '넘기기'}</b>를 누른다.${deck ? ' 한 장을 받고 차례가 넘어간다.' : ''}`, { at: b, hand: b });
    await s.press(b, drawOne);
  } else {
    if (p && p.rx) await hGate(s, p.rx);
    const gs = p ? hGroups(p) : [], out = {}, home = {}; if (p) p.moves.forEach(m => { out[m.i] = 1; });
    G.melds.forEach(m => m.t.forEach(j => { if (!out[j]) home[j] = hKey(j, loc(j)); }));
    for (let k = 0; k < gs.length; k++) await hGroup(s, gs[k], !n && !k, home);
    G.tip = null; paint(); const b = '#bar [data-act="end"]', left = hand('A').length; if (!allOk() || !putN()) throw new Error('힌트가 묶음을 다 못 채웠다');
    await s.say(`이번 차례에 <b>${jang(putN())}</b>을 냈다. ${left ? `${gs.length && !n ? '남은 패로는 더 낼 것이 없다. ' : ''}바닥의 묶음이 모두 물빛이면 ${solo ? '<b>확정</b>을' : '<b>차례 끝내기</b>를'} 누른다.` : '<b>손이 비었다.</b>'}`, { at: b, hand: b });
    await s.press(b, endTurn);
  }
  await s.until(() => mine() || G.ended); if (G.ended) return true;
  const now = hand('B').length, d = foe0 - now, mv = Object.keys(G.touch);
  await s.say(d > 0 ? `${who}${pp(who, '이', '가')} ${hJang(d, '을', '를')} 냈다. 주황 테를 두른 패가 방금 건드린 것이다. 상대 손에는 <b>${jang(now)}</b> 남았다.` : `${who}${pp(who, '은', '는')} 낼 것이 없어 패를 떴다. 상대 손에는 <b>${jang(now)}</b> 남았다.`, { at: ['#hudFoe'].concat(d > 0 ? hTiles(mv) : []) });
  if (!n) await s.say(`<b>요령</b> : 손에서 이어지는 세 장, 같은 오행 ${hJang(pond, '을', '를')} 먼저 찾는다. 없으면 바닥의 묶음에 붙이거나 한 장 빌려 온다.`);
  return false;
}
// 힌트를 부른다. 하던 판(이번 차례에 옮겨 보던 것까지)은 그대로 두고, 차례의 처음으로 돌린 베낀 판에서 보여 준 뒤 되돌린다
function hint() {
  if (SH.on || !mine()) return;
  const keep = Object.assign({}, G), h0 = keep.hist[0], moved = keep.hist.length > 0; let went = '';
  JU.play('bell', { g: .1 }); JU.feel('bell'); ST.hint('힌트');
  const set = () => {
    const h = h0 || keep, loc0 = (h0 ? h0.loc : keep.S.loc).slice(), flip = Object.assign({}, keep.flip); MG.hand(loc0, 'A').forEach(i => { flip[i] = 1; });      // 보는 동안에는 패마다 제 자리를 적어 둔다
    Object.assign(G, { demo: true, busy: false, ended: false, turn: 'A', S: Object.assign({}, keep.S, { loc: loc0, deck: keep.S.deck.slice(), gates: keep.S.gates.slice() }), melds: copyMelds(h.melds), order: h.order.slice(), gate: { bo: [], sa: [] }, from: {}, hist: [], sel: -1, tip: null, note: null, news: [], start: keep.start.slice(), sealed: keep.sealed,
      show: Object.assign({}, keep.show), flip, bad: Object.assign({}, keep.bad), asked: Object.assign({}, keep.asked), tipped: Object.assign({}, keep.tipped), touch: {}, replay: null, dim: null, memo: null, turns: keep.turns, prac: keep.prac ? Object.assign({}, keep.prac) : null });
    sortBy('r', true); paint();
  };
  set();
  SH.start({
    async script(s) {
      for (let n = 0; ; n++) {
        const over = await hTurn(s, n), solo = !!(G.prac || G.cha);
        if (!over) { if (await s.ask('한 차례가 끝났다. 이렇게 <b>손을 먼저 비우면</b> 이긴다. 가만히 두면 다음 차례도 보여 준다.', [['mine', '내가 해 본다'], ['more', '다음 차례도 본다']], 'more') === 'mine') return; continue; }
        await s.say(solo ? '손에 든 패끼리 안 묶여도, <b>바닥의 묶음을 풀어 다시 짜면</b> 낼 수 있다.' : G.won === 'A' ? '손을 먼저 비워 <b>이긴 판</b>이다.' : G.won ? '이 판은 상대가 먼저 손을 비웠다. 패가 안 붙는 날도 있다.' : '더 낼 것도 뜰 패도 없어 비긴 판이다.', { at: solo ? '#table' : '#hudFoe' });
        const k = await s.ask('여기까지다. <b>이제 직접 해 본다.</b> 하던 자리로 돌아간다.', keep.cha ? [['mine', '내가 해 본다'], ['new', '다음 도전'], ['again', '다시 본다']] : [['mine', '내가 해 본다'], ['again', '다시 본다']]);
        if (k !== 'again') { went = k; return; } set(); n = -1;
      }
    },
    done() {
      SH.back(G, keep, { busy: false }); G.helps++; JU.rush = false; if (JU.bed.on) JU.bed.bpm = tempo();
      G.peeked = true;      // 자리가 적힌 패를 보았으니 이번 차례에 내는 것은 도움을 받은 것으로 적힌다
      if (went === 'new') return challenge();
      if (moved) tell('힌트는 이번 차례의 처음부터 둔 것이다. 그대로 해 보려면 <b>차례 전체 복원</b>부터 누른다.', 'tip'); else { const t = hTip(); G.sel = -1; G.tip = t.tip; if (!G.prac) tell(t.say, 'tip'); }
      paint(); focusGo();
    },
  });
}
