/* 힌트: 손이 대신 몇 수를 두어 보이고, 밑의 띠에 무엇을 왜 하는지 적는다(틀은 ../../games/kit/show.js 의 SH).
   베낀 판에서 두므로, 끝나거나 그만두면 하던 판이 그대로 돌아온다. 보는 동안(G.demo)에는 저장도 되새김도 안 적는다 */
const HINT = (() => {
  const cell = (r, c) => () => B()._cl[r * 8 + c], slot = i => `#tray [data-i="${i}"]`, head = c => `#board .hc[data-c="${c}"]`, rowh = r => `#board .hr[data-r="${r}"]`;
  // 무지 천을 왜 거기 놓나. seats 는 처방 조각이 들어갈 수 있는 자리의 수
  const seats = S => S.T.kinds.reduce((a, k) => a + JB.homes(S, k).length, 0);
  function reason(S, h, b, L) {
    const lines = L.rows.length + L.cols.length; if (lines > 1) return `무지 천입니다. 여기 놓으면 줄 ${lines}개가 한꺼번에 꽉 차서 지워집니다.`; if (lines) return `무지 천입니다. 여기 놓으면 ${L.rows.length ? '가로' : '세로'} 한 줄이 꽉 차서 지워집니다.`;
    const T = JB.wake(JB.pack(S), 1), n = seats(S); L.cs.forEach(([r, c]) => { T.b[r * 8 + c] = { sg: 0 }; }); const m = seats(T); return `무지 천은 한쪽에 붙여 놓습니다. ${m === n ? '처방 자리를 하나도 막지 않습니다.' : m ? `처방 조각이 들어갈 자리가 ${m}곳 남습니다.` : '나중에 줄을 채워 처방 자리를 엽니다.'}`;
  }
  async function script(s) {
    let n = 0;
    for (;;) {
      const S = G.S; if (S.over) return; const b = S.hand.some(h => h && JB.fits(S, h.k)) ? JB.tip(S) : null;
      if (!b) { await s.say('지금은 어느 조각도 들어갈 자리가 없습니다. 이때는 판의 천을 걷고 이어 갑니다.'); return; }
      const h = S.hand[b.i], k = KIND[h.k], L = JB.look(S, h.k, b.r, b.c), rx = L.rx, spots = L.cs.map(([r, c]) => cell(r, c)), mid = spots[Math.floor(spots.length / 2)], keep = () => { G.hold = null; };
      if (rx) {
        const X = MER[rx.m], t = tail(k.g)[1], me = `${X.ko}${t}`, a = L.cs.map(([r, c], j) => ({ r, c, g: k.cells[j][3] })), gold = a.filter(x => x.g).map(x => cell(x.r, x.c)), own = a.filter(x => !x.g).map(x => cell(x.r, x.c));
        await s.say(`<b>${t} 조각</b>이 있습니다. ${X.ko} 줄에 맞추면 <b>${me}</b>입니다.`, { at: [slot(b.i), rowh(rx.row)], hand: slot(b.i) });
        await s.say(why(rx.m, rx.g), { at: [rowh(rx.row), head(rx.col[0]), head(rx.col[1])] });
        await s.say(`금테 두 칸을 이 금칸 두 곳에 올립니다.`, { at: gold }); await s.say(`그러면 나란한 두 칸이 ${X.ko} 줄에 옵니다.`, { at: own.concat(rowh(rx.row)) });
        await s.press(slot(b.i), () => { keep(); take(b.i, { spot: { r: b.r, c: b.c } }); }); await s.look(mid); await s.press(mid, () => place()); await s.until(() => !G.busy);
        const p = rx.p.map(x => PT[x].ko); await s.say(`<b>${me}</b>. ${p[0]} · ${p[1]}${pp(p[1], '을', '를')} 보하고 ${p[2]} · ${p[3]}${pp(p[3], '을', '를')} 사합니다.`, { at: phone() ? [] : ['#card'] });
      } else {
        await s.say(reason(S, h, b, L), { at: [slot(b.i)].concat(spots), hand: slot(b.i) });
        await s.press(slot(b.i), () => { keep(); take(b.i, { spot: { r: b.r, c: b.c } }); }); await s.press(mid, () => place()); await s.until(() => !G.busy);
      }
      n++; if (G.S.over) return; if (rx || n >= 3) { const go = await s.ask('더 볼까요? 그만 보면 하던 판으로 돌아갑니다.', [['me', '이제 내가 하기'], ['more', '더 보기']], 'me'); if (go !== 'more') return; n = 0; }
    }
  }
  function start() {
    if (SH.on || !G.S || G.S.ask || G.S.over || !$('#ov').hidden || G.stuck) return; if (G.guide !== null) { JU.punch($('#say'), { s: 1.06 }); snd('bell', { g: .1 }); tip(); return; }
    release(true); clearFx(); const keep = { S: G.S, card: G.card, cur: G.cur, last: G.last }, S = G.S; G.demo = true; G.S = JB.wake(JB.pack(S), 4649); G.busy = false; snd('bell', { g: .1 }); draw();
    SH.start({ script, done: () => { G.demo = false; G.hold = G.drag = null; G.stuck = false; G.busy = false; G.msg = null; Object.assign(G, keep); clearFx(); try { speechSynthesis.cancel(); } catch (e) { /* 목소리가 없는 브라우저 */ } draw(); } });
  }
  return { start };
})();
