/* 사암진법 — 힌트: 지금 판을 베껴서 한 경을 대신 두어 보인다(../kit/show.js). 무엇을 보고 · 무엇을 고르고 · 어디를 누르는지를 한 줄씩 적는다.
   놓는 처방은 SJ.best 가 고른 것이고(이번 경에 등불을 가장 덜 잃고 다음 경까지 편한 길 · 연습에서는 정해 둔 처방), 적는 수는 모두 SJ.preview 가 돌려준 것이다. 보는 동안의 일은 기록 · 별 · 통계의 맞힘에 안 남는다.
   app.js 보다 먼저 묶이므로 여기에는 함수와 글자만 둔다(app.js 의 상수는 부를 때 읽는다). */
const SLOW = ['한', '두', '세', '네', '다섯'], OF = { 1: '실', 0: '평', '-1': '허' }, NUMKO = ['영', '일', '이', '삼', '사', '오'];

// 여러 데서 쓰는 말
const hOrg = r => rb(mer(r).han, mer(r).ko), hRx = ([r, g]) => `${hOrg(r)} <b>${gName(g)}</b>`;
const hNum = (n, a, b) => { const w = NUM[Math.min(5, n - 1)]; return w + pp(w, a, b); };
const hRow = r => () => [orgEl(r)].concat(G.S.foes.filter(f => f.r === r).map(f => tokEl(f.id)));
const hBtn = ([r, g]) => `[data-rx="${r},${g}"]`;
// 이 줄에 무엇이 서 있고, 경이 끝나면 장부가 어떻게 되나
function hFoes(r) {
  const f = G.S.foes.filter(x => x.r === r), a = f.filter(x => x.kind < 0).length, b = f.length - a, ko = mer(r).ko, who = [a ? `허깨비 ${NUM[a - 1]}` : '', b ? `실뭉치 ${NUM[b - 1]}` : ''].filter(Boolean), last = NUM[(b || a) - 1];
  return `${hOrg(r)} 줄에 <b>${who.join('와 ')}</b>${pp(last, '이', '가')} 서 있다. 경이 끝나면 ${a ? `허깨비는 ${ko}${pp(ko, '을', '를')} 한 칸씩 <b>비우고</b>` : ''}${a && b ? ', ' : ''}${b ? `실뭉치는 ${a ? '' : ko + pp(ko, '을', '를') + ' '}한 칸씩 <b>채운다</b>` : ''}.`.replace('<b>비우고</b>.', '<b>비운다</b>.');
}
const hIs = w => w + (w === '허' ? '다' : '이다'), hOb = w => `<b>${w}</b>${w === '허' ? '를' : '을'}`;
function hFall(r, k) {
  const ko = mer(r).ko, dn = k.net < 0, edge = dn ? -1 : 1, one = `${ko}${pp(ko, '은', '는')}`, step = `${SLOW[Math.min(4, Math.abs(k.net) - 1)]} 칸 ${dn ? '내려가면' : '올라가면'}`;
  if (!k.loss) return `${one} 지금 <b>${hIs(OF[k.now])}</b>. ${step} ${OF[k.to]}${k.to < 0 ? '가' : '이'} 될 뿐이라 괜찮다. 등불은 눈금 밖으로 넘칠 때만 꺼진다.`;
  return `${one} 지금 ${k.now === edge ? '벌써 ' : ''}<b>${hIs(OF[k.now])}</b>. ${step} 맨 ${dn ? '밑' : '위'}의 ${hOb(OF[edge])} 넘어선다. 넘어선 만큼 <b>등불이 ${NUM[k.loss - 1]} 꺼진다</b>. 붉은 테가 그 표시다.`;
}
// 처방이 한 일을 지난 일로
function hDone(V, mv) {
  const n = f => V.ev.filter(f).length, dead = k => n(x => x.t === 'hurt' && x.dead && x.by === k), ko = mer(mv[0]).ko, out = [];
  const push = n(x => x.t === 'push'), bump = dead('bump'), xie = dead('xie'), weak = n(x => x.t === 'hurt' && !x.dead), block = n(x => x.t === 'block');
  if (bump) out.push(`부딪친 사기 ${hNum(bump, '이', '가')} 사라졌다`); if (xie) out.push(`사기 ${hNum(xie, '을', '를')} 뽑았다`); if (push) out.push(`사기 ${hNum(push, '을', '를')} 밀어냈다`);
  if (!bump && !xie && weak) out.push('사기의 기운을 하나 뺐다'); if (block) out.push(`솟을 자리 ${hNum(block, '을', '를')} 막았다`);
  out.push(`${ko}${pp(ko, '이', '가')} 한 칸 ${mv[1] > 0 ? '찼다' : '비었다'}`);
  return out.join('. ') + '.';
}
// 침 하나가 닿는 자리에서 벌어질 일(그 자리에 아무것도 없으면 빈 글)
function hHere(V, c, k) {
  const at = x => (x.r === c.r || x.from === c.r) && x.c === c.c, ev = V.ev.filter(at);
  if (k < 2) { if (ev.some(x => x.t === 'block')) return ' 새 사기가 솟을 자리라, 보하면 못 솟는다.'; const p = ev.find(x => x.t === 'push' || x.t === 'bump'); return !p ? '' : p.t === 'bump' ? ' 여기 선 사기가 밀려나 앞의 사기와 부딪친다.' : ` 여기 선 사기는 ${mer(p.to).ko} 줄로 밀려난다.`; }
  const h = ev.find(x => x.t === 'hurt' && x.by === 'xie'); return !h ? '' : h.dead ? ' 여기 선 사기가 뽑힌다.' : ' 여기 선 사기의 기운이 하나 빠진다.';
}

const hTry = () => PD.on ? '단추를 짚으면' : matchMedia('(hover: none)').matches ? '단추를 한 번 누르면' : '단추에 대면';
// 그 처방이 건드릴 자리들(미리 그려진 길이 있는 칸)
const hTouch = V => () => V.ev.filter(x => x.id !== undefined && x.t !== 'stay').map(x => x.from !== undefined ? cellEl(x.from, x.c) : x.r !== undefined ? cellEl(x.r, x.c) : null);
const hPeek = async (s, mv) => { await s.look(hBtn(mv)); peekRx(document.querySelector(hBtn(mv))); };

// 처방 하나를 놓아 보인다. long = 처음 보는 처방이라 네 혈을 하나씩 짚는다 · why = 왜 이 처방인가
async function hCast(s, mv, long, why) {
  const [r, g] = mv, S = G.S, V = SJ.preview(S, r, g), cs = SJ.cells(S, r, g), m = S.rows[r], pt = k => ptRB(cs[k].pt), spot = k => G.dan === 1 ? () => cellEl(cs[k].r, cs[k].c) : `[data-name="${cs[k].pt}"]`;
  await hPeek(s, mv); await s.say(why, { at: [hBtn(mv), '#foreLine', hTouch(V)], hand: hBtn(mv) });
  await s.press(hBtn(mv), () => choose(r, g)); await s.until(() => !!G.aim);
  if (long) await s.say('처방마다 찌를 혈이 넷 정해져 있다. <b>보</b>할 둘을 먼저, <b>사</b>할 둘을 나중에 찌른다.', { at: '.slots' });
  for (let k = 0; k < 4; k++) {
    if (long) await s.say(`<b>${k < 2 ? '보' : '사'} ${k % 2 ? '둘째' : '첫째'}</b> ${pt(k)} : ${role(m, g, k)}.${hHere(V, cs[k], k)}`, { at: spot(k), hand: spot(k) });
    else if (k % 2 === 0) await s.say(`<b>${k ? '사' : '보'}</b>할 둘은 ${pt(k)} · ${pt(k + 1)}.${hHere(V, cs[k], k) || hHere(V, cs[k + 1], k + 1)}`, { at: [spot(k), spot(k + 1)], hand: spot(k) });
    await s.press(spot(k), () => stab(cs[k].pt));
  }
  if (long) await s.say('네 침을 다 놓았다. 판에 그려진 길이 이제 벌어질 일이다. <b>진 확정</b>을 눌러야 진짜로 일어난다.', { at: '#btnFire', hand: '#btnFire' });
  await s.press('#btnFire', fire); await s.until(() => !G.busy && !G.aim);
  await s.say(`${hDone(V, mv)} 이대로 끝내면 꺼질 원기는 <b>${SJ.preview(S).loss}</b>.`, { at: [() => orgEl(r), '#foreLine'] });
}
// 한 경을 처음부터 끝까지. n = 이번 보기에서 몇째 경인가
async function hTurn(s, n, seen) {
  const S = G.S, P = G.prac, V = SJ.preview(S), worst = V.rows.map((k, r) => ({ k, r })).filter(x => x.k.net).sort((a, b) => b.k.loss - a.k.loss || Math.abs(b.k.net) - Math.abs(a.k.net))[0], lamps = S.lamps;
  const moves = P ? P.rx.filter(x => !P.used[x.join()]).slice(P.n === 1 ? -1 : 0) : S.acts ? SJ.best(S, 8).path[0].slice() : [];
  if (!n) {
    await s.say('대신 두어 보인다. 하던 판은 그대로 남으니 편하게 보면 된다.');
    await s.say(P ? `지킬 것은 위의 <b>등불 ${NUM[lamps - 1]}</b>, 곧 원기다. 이번 경(한 차례)이 끝날 때 하나도 안 꺼지게 한다.` : `지킬 것은 위의 <b>등불 ${NUM[lamps - 1]}</b>, 곧 원기다. 한 판은 <b>다섯 경</b>(다섯 차례)이고, 다 지날 때까지 하나라도 남으면 이긴다.`, { at: '#hudLamps' });
  } else await s.say(`<b>${GY[Math.min(4, S.turn)][1]}경</b>이다. 이번에도 처방을 ${NUM[S.acts - 1]}까지 놓는다. 먼저 위험한 줄부터 찾는다.`, { at: '#hudGyeong' });
  if (!worst) await s.say('지금은 장부를 칠 사기가 없다.');
  else if (S.acts) {
    await s.say(hFoes(worst.r), { at: hRow(worst.r) });
    await s.say(hFall(worst.r, worst.k), { at: () => orgEl(worst.r) });
  }
  for (let i = 0; i < moves.length && G.S.acts > 0; i++) {
    const mv = moves[i], T = G.S, a = SJ.preview(T), b = SJ.preview(T, mv[0], mv[1]), long = !n && !i, to = `꺼질 원기가 <b>${a.loss}에서 ${b.loss}</b>${pp(NUMKO[b.loss] || '', '이', '가')} 된다`; let why;
    if (long && a.loss) {
      // 처음 한 번은 고르는 법까지: 위험한 장부를 바로 받치는 처방에 먼저 대어 보고, 더 나은 것이 있으면 견준다
      const own = P && P.n === 1 ? P.rx[0] : [worst.r, worst.k.net < 0 ? 1 : -1], same = own.join() === mv.join(), c = SJ.preview(T, own[0], own[1]), ko = mer(own[0]).ko;
      await s.say(`막을 처방을 찾는다. ${hTry()} 놓기 전에 <b>꺼질 원기</b>를 알려 준다. 0이 되는 것을 고르면 된다.`, { at: '#board .rx' });
      const first = `${hRx(own)}에 대어 본다. ${ko}${pp(ko, '을', '를')} 미리 한 칸 ${own[1] > 0 ? '채워' : '비워'} 두는 처방이다. 꺼질 원기가 <b>${a.loss}에서 ${c.loss}</b>${pp(NUMKO[c.loss] || '', '이', '가')} 된다.`;
      if (same) why = first + ' <b>이것을 고른다.</b>';
      else { await hPeek(s, own); await s.say(first, { at: [hBtn(own), '#foreLine', () => orgEl(own[0])], hand: hBtn(own) }); await hPeek(s, mv); await s.say(`${hRx(mv)}에도 대어 본다. ${didHTML(b, mv)}`, { at: [hBtn(mv), hTouch(b)], hand: hBtn(mv) }); why = b.loss < c.loss ? `이쪽은 꺼질 원기가 <b>${b.loss}</b>이다. <b>이것을 고른다.</b>` : `꺼질 원기는 똑같이 <b>${b.loss}</b>인데 다음 경까지 편하다. <b>이쪽을 고른다.</b>`; }
    } else if (long) why = `지금 꺼질 등불은 없다. 남는 손으로 다음 경을 미리 돕는다. ${hRx(mv)} : ${didHTML(b, mv)}`;
    else why = `${a.loss > b.loss ? `${hRx(mv)}에 대면 ${to}.` : `${i ? '하나 더. ' : ''}꺼질 등불은 없으니 다음 경을 돕는다. ${hRx(mv)} :`} ${didHTML(b, mv)}`;
    await hCast(s, mv, long, why); seen.push(mv);
  }
  const left = G.S.acts, lost = SJ.preview(G.S).loss;
  await s.say(`${!moves.length && left ? '이대로 두어도 된다.' : left ? '처방이 남았지만 안 놓아도 된다.' : '처방을 다 놓았다.'} <b>경 끝내기</b>를 누르면 남은 사기가 장부를 친다.${lost ? '' : ' 지금은 쳐도 등불이 안 꺼진다.'}`, { at: ['#btnEnd', '#foreLine'], hand: '#btnEnd' });
  await s.press('#btnEnd', endTurn); await s.until(() => !G.busy);
  const now = G.S.lamps;
  if (G.S.over === 'win') return s.say(`다섯 경을 다 버텼다. 등불이 ${NUM[now - 1]} 남아 <b>이긴 판</b>이다.`, { at: '#hudLamps' });
  await s.say(now < lamps ? `등불이 ${hNum(lamps - now, '이', '가')} 꺼져 ${NUM[Math.max(0, now - 1)]} 남았다. 이 판에서는 이것이 가장 덜 잃는 길이다.` : `등불이 ${NUM[now - 1]} 그대로다. <b>이번 경을 막아 냈다.</b>`, { at: '#hudLamps' });
  if (n) return;
  await s.say('남은 사기는 점선을 따라 다음 장부로 건너갔고, 금이 간 자리에서는 새 사기가 솟았다.', { at: () => G.S.foes.map(f => cellEl(f.r, f.c)) });
  await s.say(`<b>요령</b> : 붉은 테를 두른 장부를 찾고, ${hTry()} 나오는 <b>꺼질 원기</b>가 0이 되는 처방을 고른다. 나머지 하나로는 다음 경을 돕는다.`);
}
// 힌트를 부른다. 하던 판(놓다 만 침까지)은 그대로 두고, 베낀 판으로 갈아 끼웠다가 끝나면 되돌린다
function hint() {
  if (SH.on || !ready()) return;
  const keep = Object.assign({}, G), seen = [], P = G.prac;
  JU.play('bell', { g: .1 }); JU.feel('bell'); toast(); ST.hint('힌트');
  const from = SJ.clone(G.S), set = () => { Object.assign(G, { demo: true, busy: false, touch: false, S: SJ.clone(from), aim: null, pre: null, tip: null, shown: null, log: [], prac: P ? Object.assign({}, P, { seen: {}, used: Object.assign({}, P.used) }) : null }); G.snap = { S: SJ.clone(G.S), log: 0, last: G.last }; $('scrGame').dataset.t = G.S.turn; drawBoard(); paint(); desk(); };
  set();
  SH.start({
    async script(s) {
      for (let n = 0; ; n++) {
        await hTurn(s, n, seen);
        const end = !!P || !!G.S.over, k = await s.ask(P ? '이 연습은 한 경으로 끝난다. <b>이제 같은 판을 직접 해 본다.</b>' : end ? '여기까지다. <b>이제 직접 해 본다.</b> 하던 자리로 돌아간다.' : '한 경이 끝났다. 이렇게 <b>다섯 경을 버티면</b> 이긴다. 가만히 두면 다음 경도 보여 준다.', [['mine', '내가 해 본다'], end ? ['again', '다시 본다'] : ['more', '다음 경도 본다']], end ? '' : 'more');
        if (k === 'mine') return; if (k === 'again') { set(); n = -1; }
      }
    },
    done() {
      keep.helps++; if (keep.aim) { if (!keep.aim.guide) keep.aim.peek = true; } else if (!P) keep.peeked = true;      // 보고 나서 놓는 처방은 도움을 받은 것으로 적힌다
      SH.back(G, keep, { busy: false, shown: null, pre: keep.aim ? keep.pre : null }); toast(); if (JU.bed.on) JU.bed.bpm = tempo(G.S);      // 침을 놓다 말았으면 그 처방의 예고(pre)도 그대로 둔다
      $('scrGame').dataset.t = G.S.turn; drawBoard();
      const A = G.aim; if (A) A.put.forEach(p => { const [r, c] = G.S.at[p.pt]; needle(cellEl(r, c), p.bu, !p.ok); });
      else if (!P && G.S.acts) G.tip = tipOf(G.S);
      paint(); desk(); focusGo();
      const ks = {}; seen.forEach(([r, g]) => [0, 1, 2, 3].forEach(k => { const e = stKey(G.S.rows[r], g, k); ks[e[0]] = e; })); if (Object.keys(ks).length) ST.show(Object.values(ks));
    },
  });
}
