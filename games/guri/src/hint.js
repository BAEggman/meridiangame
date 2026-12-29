/* 구리 사람 — 힌트: 지금 판을 베껴서 답을 낼 때까지 대신 풀어 보인다(../kit/show.js). 무엇을 묻고 · 물을 어떻게 읽고 · 답안을 어떻게 내는지를 한 줄씩 적는다.
   묻는 처방과 대롱은 GU.best 와 GU.split 이 고른 것이고(후보를 가장 고르게 가르는 것) 적는 수도 그 셈이 돌려준 것이다. 품은 처방을 미리 들여다보지 않는다: 후보가 하나 남은 뒤에야 답을 말한다.
   보는 동안의 일은 기록 · 별 · 통계의 맞힘에 안 남는다. app.js 보다 먼저 묶이므로 여기에는 함수와 글자만 둔다(app.js 의 상수는 부를 때 읽는다). */

// 남은 후보. 답으로 냈다가 틀린 처방은 뺀다
const hLeft = () => cands().filter(i => !G.wrong[i]);
const hCell = i => `#notes [data-fc="${i}"]`, hCells = () => hLeft().map(i => document.querySelector(hCell(i))), hName = pt => `.tray [data-name="${pt}"]`;
// 조건 하나를 「~라는 조건」 꼴로
function hCond(o, mix) {
  const c = CARD[OPT[o].card], ko = optKo(o), html = mix ? brief(o) : typeof OPT[o].t === 'string' ? law(o) : optHTML(o);
  const verb = /^(bf|sf|tip)$/.test(c.id) || /다$/.test(ko) || (mix && /^(bo|sa|bp|sp)$/.test(c.id));
  return `<b>${html}</b>${verb ? '는' : pp(ko, '이라는', '라는')} 조건`;
}
// 지금 물을 만한 것 하나. 이번 차례의 처방이 정해졌으면 대롱만 고른다. 더 물어도 후보가 안 줄면 없다
function hPick() {
  const P = G.P, L = lefts(), n = hLeft().length, c = G.phase === 'open' ? G.cur : null; if (n < 2 || (c && !c.left)) return null;
  const st = G.prac && PSTEP[G.log.length]; if (st) return !c || c.f === fKey(st[0]) ? { f: fKey(st[0]), k: st[1] } : null;
  const live = L.map((x, k) => k).filter(k => L[k].length > 1 && !(c && c.opened.indexOf(k) >= 0)); if (!live.length) return null;
  let f = c ? c.f : -1; if (!c) { const b = GU.best(P, G.log, Math.min(E().open, live.length)); if (!b) return null; f = b.f; }
  const v = k => GU.split(P, G.log, f, k), cost = k => { const x = v(k); return (x.wet * x.wet + x.dry * x.dry) / Math.max(1, x.wet + x.dry); }, k = live.slice().sort((a, b) => cost(a) - cost(b))[0], x = v(k);
  return c && c.opened.length && Math.max(x.wet, x.dry) >= cands().length ? null : { f, k };
}
// 힌트를 본 뒤 책상에 남겨 두는 한마디
function hTip() {
  if (hLeft().length < 2) return G.drill ? '후보가 하나 남았다. 그 처방에 침을 놓고 답을 낸다.' : '후보가 하나 남았다. <b>답안 내기</b>를 누른다.';
  const q = hPick(); return !q ? '힌트대로 해 보자: <b>차례 끝내기</b>를 누른다.' : G.phase === 'open' ? `힌트대로 해 보자: <b>${LET[q.k]}</b> 대롱을 연다.` : `힌트대로 해 보자: ${fHTML(q.f)}을 고르고 <b>${LET[q.k]}</b> 대롱을 연다.`;
}

// 네 혈을 차례로 짚는다
async function hFour(s, first) {
  const p = F[aimOf().f].p;
  for (const a of [0, 2]) {
    await s.say(`${a ? '' : first}<b>${a ? '사' : '보'}</b>할 둘은 ${ptRB(p[a])} · ${ptRB(p[a + 1])}.`, { at: [hName(p[a]), hName(p[a + 1])], hand: hName(p[a]) });
    for (const k of [a, a + 1]) await s.press(hName(p[k]), () => stab(p[k]));
  }
}
// 대롱 하나를 열고 물을 읽는다. long = 처음 보는 대롱이라 한 마디씩 끊어 말한다
async function hTube(s, k, long) {
  const c = G.cur, b = G.P.tubes[k], mix = b.card === 'mix', tube = `[data-tube="${k}"]`, v = GU.split(G.P, G.log, c.f, k), at = meets(c.f, k), marks = at.map(o => MARK[b.o.indexOf(o)]).join(' '), was = hLeft().length;
  const cond = mix ? `<b>${marks}</b>` : hCond(at[0]), both = `물이 나오면 후보가 <b>${v.wet}개</b>, 마르면 <b>${v.dry}개</b> 남는다.`;
  await s.say(mix ? `<b>${LET[k]}</b> 대롱에는 서로 다른 조건 셋이 섞여 있다. 이 처방은 ${cond}에 맞는다. ${both}` : long ? `<b>${LET[k]}</b> 대롱을 연다. 물이 나오면 ${cond}이 진짜라 후보가 <b>${v.wet}개</b>로 줄고, 마르면 가짜라 <b>${v.dry}개</b>가 남는다.` : `${c.opened.length ? '이어서' : '이번에는'} <b>${LET[k]}</b> 대롱을 연다. ${both}`, { at: tube, hand: tube });
  await s.press(tube, () => openTube(k)); await s.until(() => !G.busy);
  const L = lefts()[k], got = L.length === 1, now = hLeft().length;
  const said = c.res[k] ? (got ? `<b>물이 나왔다.</b> ${mix ? hCond(L[0], true) : cond}이 진짜다.` : `<b>물이 나왔다.</b> ${marks} 가운데 하나가 진짜다.`) : `<b>말랐다.</b> ${cond}${mix ? '' : '은'}${mix ? ' 쪽은' : ''} 가짜다.${got ? ` 남은 ${hCond(L[0], mix)}이 진짜다.` : ''}`;
  const down = now < was ? `후보가 <b>${was}개에서 ${now}개</b>로 줄었다.` : '후보는 그대로지만 가짜 하나를 걸러 냈다.';
  if (!long) return s.say(`${said} ${down}`, { at: [tube, hCells] });
  await s.say(said + (c.res[k] ? '' : ' 마른 것도 단서다.'), { at: tube });
  await s.say(`${mix ? '이 대답과 안 맞는' : c.res[k] ? '그 조건에 안 맞는' : '그 조건에 맞는'} 처방은 답이 아니니 표에서 저절로 지워진다. ${down}`, { at: hCells });      // 마르면 그 조건이 가짜라, 거기 맞는 처방이 지워진다
}
// 후보가 하나 남았다: 답안을 낸다
async function hAnswer(s, known) {
  const f = known === undefined ? hLeft()[0] : known, cell = hCell(f), btn = '[data-act="answer"]', end = () => G.phase === 'end' && !G.busy;
  await s.say(known !== undefined ? `처방은 벌써 맞혔다. ${fHTML(f)}의 네 혈만 바로 짚으면 된다.` : `후보가 <b>하나</b> 남았다. 숨은 처방은 ${fHTML(f)}이다.`, { at: cell });
  if (G.drill) {
    if (G.phase === 'open' && G.cur.f !== f) { await s.say('답을 내려면 그 처방에 침을 놓아야 한다. 이번 차례는 끝낸다.', { at: '[data-act="next"]', hand: '[data-act="next"]' }); await s.press('[data-act="next"]', next); await s.until(() => !G.busy); if (G.phase === 'end') return; }
    if (G.phase === 'idle') { await s.press(`${cell} .fn`, () => choose(f)); await hFour(s, ''); await s.until(() => G.phase === 'open' && !G.busy); }
    await s.say('이제 <b>이 처방이 답이다</b>를 누른다.', { at: btn, hand: btn }); await s.press(btn, answer); await s.until(end);
  } else {
    if (G.phase !== 'pick') { await s.say('<b>답안 내기</b>를 누르고, 표에서 그 처방을 고른다.', { at: [btn, cell], hand: btn }); await s.press(btn, answer); }
    await s.press(`${cell} .fn`, () => choose(f));
    await hFour(s, '답안에는 그 처방의 네 혈도 짚는다. '); await s.until(end);
  }
}
// 한 차례. n = 이번 보기에서 몇째 차례인가. 돌려주는 값: 답까지 냈으면 참
async function hTurn(s, n, known) {
  const open = E().open;
  if (!n) {
    await s.say('대신 풀어 보인다. 하던 판은 그대로 남으니 편하게 보면 된다.');
    await s.say(`구리 사람이 이 표의 처방 가운데 <b>하나</b>를 숨기고 있다. 그것을 알아맞히는 놀이다. ${G.log.length ? '지금 남은 후보는' : '아직은 모두 후보라서'} <b>${hLeft().length}개</b>다.`, { at: G.log.length ? hCells : '#notes' });
    if (known !== undefined || hLeft().length < 2) { await hAnswer(s, known); return true; }
    await s.say('단서는 위의 대롱이다. 대롱마다 조건이 여럿 적혀 있지만 <b>진짜는 하나씩</b>이다. 숨은 처방은 그 진짜 조건에 모두 맞는다.', { at: '.tube' });
    await s.say('처방을 하나 골라 대롱을 열면 물이 대답한다. 그 처방이 진짜 조건에 <b>맞으면 물이 나오고</b>, 안 맞으면 마른다.', { at: '.tube' });
  }
  if (G.phase === 'idle') {
    const f = hPick().f, cell = hCell(f), gone = !!GU.gone(G.P, G.log)[f];
    await s.say(n || G.log.length ? `${NTH[Math.min(7, G.t)]} 차례다. 남은 후보는 <b>${hLeft().length}개</b>. 이번에는 ${fHTML(f)}으로 묻는다.${gone ? ' 표에서 지워진 처방도 질문에는 쓸 수 있다.' : ''}` : `물어볼 처방을 고른다. 답이 아니어도 된다. 후보를 가장 고르게 나누는 ${fHTML(f)}을 누른다.`, { at: cell, hand: `${cell} .fn` });
    await s.press(`${cell} .fn`, () => choose(f));
    if (G.drill) { await hFour(s, '자침 수련이라 물을 때마다 네 혈부터 짚는다. '); await s.until(() => G.phase === 'open' && !G.busy); }
  } else await s.say(`이번 차례에 묻는 처방은 ${fHTML(G.cur.f)}이다.${G.cur.left ? ` 대롱을 <b>${NUM[G.cur.left - 1]}</b> 더 열 수 있다.` : ''}`, { at: hCell(G.cur.f) });
  if (!n && hPick()) await s.say('파란 테가 이 처방이 맞는 조건이다. 이것이 진짜인지 대롱을 열어 확인한다.', { at: '#rack .op.at' });
  for (let i = 0; i < open; i++) {
    const q = hPick(); if (!q) break;
    if (!n && i === 1) await s.say(`한 차례에 대롱을 <b>${NUM[open - 1]}</b>까지 연다. 같은 처방으로 하나 더 묻는다.`, { at: '.tube.can' });
    await hTube(s, q.k, !n && !i);
  }
  if (hLeft().length < 2) { await hAnswer(s); return true; }
  const nx = '[data-act="next"]';
  await s.say(`${G.cur.left && liveTubes().length ? '더 열어도 이번에는 후보가 안 준다.' : '이번 차례에 열 대롱은 다 열었다.'} <b>차례 끝내기</b>를 누른다.`, { at: nx, hand: nx });
  await s.press(nx, next); await s.until(() => !G.busy); if (G.phase === 'end') return true;
  const v = foeNow(), who = FOE[G.foe];
  if (!n) await s.say(v.say ? `옆방의 ${who}${pp(who, '이', '가')} 먼저 답을 냈다. 그래도 끝까지 풀 수 있다.` : `옆방의 ${who}도 같은 문제를 푼다. 저쪽 후보는 <b>${v.left}개</b> 남았다. 저쪽보다 늦지 않게 맞히면 이긴다.`, { at: '#hudFoe' });
  return false;
}
// 판을 통째로 다시 그린다: 대롱에 남은 물 자국 · 구리 사람의 침까지
function hDraw() {
  const c = G.cur, a = G.phase === 'aim' || G.phase === 'fix' ? aimOf() : null;
  drawRack(); if (c) c.opened.forEach(k => tubeEl(k).classList.add('turn', c.res[k] ? 'wet' : 'dry'));
  $('jets').innerHTML = ''; $('fig').querySelector('.man').classList.remove('win');
  pins(a ? pinList(a) : c && G.phase !== 'pick' ? fourPins(c.f) : []); paint(); desk();
}
// 힌트를 부른다. 하던 판(올려 둔 처방 · 짚다 만 답안까지)은 그대로 두고, 베낀 판으로 갈아 끼웠다가 끝나면 되돌린다
function hint() {
  if (SH.on || !ready()) return;
  const keep = Object.assign({}, G), c0 = keep.cur, asked = c0 && (keep.drill ? keep.phase === 'open' : c0.opened.length > 0), known = keep.phase === 'fix' && !keep.drill ? keep.ans.f : undefined; let went = '', four = false;
  JU.play('bell', { g: .1 }); JU.feel('bell'); toast(''); ST.hint('힌트');
  const set = () => { Object.assign(G, { demo: true, busy: false, P: Object.assign({}, keep.P), log: keep.log.slice(), rows: keep.rows.slice(), out: {}, wrong: Object.assign({}, keep.wrong), shown: Object.assign({}, keep.shown), t: keep.t, tries: keep.tries, last: keep.last, lastHit: keep.lastHit, ans: null, back: '', note: null, peeked: false,
    cur: asked ? Object.assign({}, c0, { opened: c0.opened.slice(), res: Object.assign({}, c0.res) }) : null, phase: asked ? 'open' : 'idle', prac: keep.prac ? Object.assign({}, keep.prac, { asked: true }) : null }); hDraw(); };
  const first = Object.assign({}, keep.shown), all = Object.assign({}, keep.shown);
  set();
  SH.start({
    async script(s) {
      for (let n = 0; ; n++) {
        const over = await hTurn(s, n, known); Object.assign(all, G.shown);
        if (!over) { if (await s.ask('한 차례가 끝났다. 이렇게 후보가 <b>하나</b> 남을 때까지 묻는다. 가만히 두면 다음 차례도 보여 준다.', [['mine', '내가 해 본다'], ['more', '다음 차례도 본다']], 'more') === 'mine') return; continue; }
        four = true;
        if (G.won) {
          await s.say(`네 구멍에서 물이 쏟아진다. <b>맞혔다.</b> 대롱을 모두 <b>${G.log.length}번</b> 열었다.`, { at: '#niche' });
          await s.say('<b>요령</b> : 물이 나오든 마르든 후보가 <b>비슷하게 줄어드는</b> 대롱부터 연다. 하나가 남으면 답안을 낸다.');
        } else await s.say('여덟 차례가 다 지나 끝난 판이다. 물을 때마다 후보를 <b>반씩</b> 줄이면 두세 차례에 맞힐 수 있다.');
        const k = await s.ask('여기까지다. <b>이제 직접 해 본다.</b>', keep.prac ? [['mine', '내가 해 본다'], ['again', '다시 본다']] : [['mine', '이 문제를 내가 푼다'], ['new', '새 문제를 푼다'], ['again', '다시 본다']]);
        if (k !== 'again') { went = k; return; } set(); n = -1;
      }
    },
    done() {
      Object.assign(all, G.shown); keep.helps++;
      if (four) { if (keep.ans && !keep.ans.guide) keep.ans.peek = true; else if (!keep.prac) keep.peeked = true; }      // 답안의 네 혈까지 보았으면 다음에 짚는 것은 도움을 받은 것으로 적힌다
      SH.back(G, keep, { busy: false, shown: all }); toast(''); if (JU.bed.on) JU.bed.bpm = tempo();
      if (!G.prac && (G.phase === 'idle' || G.phase === 'open') && !(G.drill && G.phase === 'open')) tell(hTip(), 'tip');
      hDraw(); focusGo();
      Object.keys(all).filter(f => !first[f]).forEach(f => ST.show([0, 1, 2, 3].map(q => stKey(+f, q))));
      if (went === 'new') start(G.exam);
    },
  });
}
