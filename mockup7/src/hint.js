/* 진천뢰 해체 — 힌트: 지금 보던 장치를 손이 대신 풀어 보인다(../games/kit/show.js). 무엇이 답인지와 왜 그런지는 모두 CORE.next 가 돌려준 것이다.
   보는 동안 심지는 멈추고, 끝나면 하던 폭탄 그대로 돌아온다. 보고 푼 것은 설명서의 지운 칸에 안 들어간다.
   app.js 보다 먼저 묶이므로 여기에는 함수만 둔다. */
const hCell = k => () => document.querySelector(`#cells [data-k="${k}"]`);
const HINT = {
  async thread(s, i) {
    const D = G.B.mods[i];
    await s.say(say('유주는 가슴에서 손끝, 얼굴, 발끝을 지나 다시 가슴으로 돕니다. 그래서 手三陰은 손끝에서, 手三陽은 얼굴에서, 足三陽은 발끝에서, 足三陰은 가슴에서 끝납니다.'));
    while (!D.done) {
      const n = CORE.next(G.B, i), w = D.cords[n.a.c], m = MER[w.m], c = hCell('w' + n.a.c), p = hCell('p' + n.a.p), t = tagOf(w);
      await s.say(`${t === m.han ? '' : `${say(t)}${CORE.pp(tagKo(w), '은', '는')} ${say(m.han)}입니다. `}${say(n.why)}. 이 실의 <b>${n.end === 'a' ? '시작' : '끝'}</b>을 그 자리에 꽂습니다.`, { at: [c, p], hand: c });
      await s.press(c, () => pickCord(n.a.c)); await s.press(p, () => plug(n.a.p)); await s.rest(260);
    }
  },
  async pin(s, i) {
    const D = G.B.mods[i], dev = G.W.devs[i]; let r = -1;
    while (!D.done) {
      const cur = D.rounds[D.r];
      if (r !== D.r) { r = D.r; await s.say('가운데 등에 글자가 차례로 뜹니다. 그 차례를 먼저 봅니다.', { at: lampBox, ms: 1700 }); dev.play(); await s.until(() => !dev.showing()); await s.say(`${cur.seq.map(x => say(SET[cur.set].list[x][0])).join(', ')}${cur.seq.length > 1 ? ' 차례로' : pp1(cur)} 떴습니다. 그 차례대로 ${say(SET[cur.set].han)}을 누릅니다.`, { at: lampBox }); }
      const n = CORE.next(G.B, i), h = hCell('h' + n.a.h);
      await s.say(say(n.why) + '.', { at: h, hand: h }); await s.press(h, () => act(i, n.a)); await s.rest(420);
    }
  },
  async lever(s, i) {
    const D = G.B.mods[i]; let q = -1;
    while (!D.done) {
      const n = CORE.next(G.B, i);
      if (q !== D.q) { q = D.q; await s.say(`종이에 적힌 것은 ${say(n.q.say)}입니다.`, { at: slipBox }); await s.say(say(n.why) + `. ${n.q.set.length > 1 ? n.q.set.length + '개만' : '이것만'} 올립니다.`, { at: n.q.set.map(m => hCell('s' + m)) }); }
      const k = n.a.t === 'pull' ? 'pull' : 's' + n.a.m; if (k === 'pull') { await s.say('다 올렸으면 손잡이를 당깁니다. 당겨야 맞았는지 가려집니다.', { at: hCell(k), hand: hCell(k) }); await s.press(hCell(k), () => act(i, n.a)); await s.rest(700); } else await s.press(hCell(k), () => act(i, n.a), true);
    }
  },
  async dial(s, i) {
    const D = G.B.mods[i], K = KIND[D.kind], m = MER[D.m];
    if (D.ask === 'm') await s.say(`${say(m.han)}의 ${say(K.han)}을 왼쪽부터 차례대로 맞추는 자물쇠입니다.`); else await s.say(`먼저 어느 경락인지 찾습니다. ${say(CORE.askWhy(G.B, D))}. 그래서 ${say(m.han)}의 ${say(K.han)}을 맞춥니다.`, { at: '#hour' });
    if (D.label === 'el') await s.say(`바퀴 이름이 ${say('五行')}으로 적혀 있습니다. ${m.yin ? say('陰經은 木火土金水') : say('陽經은 金水木火土')} 차례로 ${say('井滎兪經合')}입니다.`);
    if (D.label === 'ill') await s.say(`바퀴 이름이 ${say('主治')}로 적혀 있습니다. 井 心下滿 · 滎 身熱 · 兪 體重節痛 · 經 喘咳寒熱 · 合 逆氣而泄입니다.`.replace(/[\u4e00-\u9fff]+/g, x => say(x)));
    let j = -1;
    while (!D.done) {
      const n = CORE.next(G.B, i); if (n.a.t === 'open') { await s.say('모두 맞췄습니다. 이제 엽니다.', { at: hCell('open'), hand: hCell('open') }); await s.press(hCell('open'), () => act(i, n.a)); await s.rest(500); continue; }
      const c = hCell('d' + n.a.w); if (j !== n.a.w) { j = n.a.w; await s.say(say(n.why) + '. 그 이름이 가운데 올 때까지 돌립니다.', { at: c, hand: c }); } await s.press(c, () => act(i, n.a), true);
    }
  },
};
const lampBox = () => document.querySelector('#cells .mk'), slipBox = () => document.querySelector('#cells .mk'), pp1 = r => CORE.pp(SET[r.set].list[r.seq[0]][1], '이', '가');
function hint() {
  if (SH.on || G.at !== 'play' || !$('ov').hidden) return; let i = G.foc; if (i === null || G.B.mods[i].done) i = G.B.mods.findIndex(D => !D.done); if (i < 0) return;
  JU.unlock(); $('hand').hidden = true; $('toast').innerHTML = ''; G.sel = null; const keep = Object.assign({}, G, { B: JSON.parse(JSON.stringify(G.B)) }); G.demo = true; G.wait = 0;
  SH.start({
    async script(s) {
      if (G.foc !== i) focus(i); layout(true); await s.rest(500); let first = true;
      for (;;) {
        const D = G.B.mods[i]; if (first) await s.say(`대신 풀어 보입니다. 보는 동안 심지는 멈추고, 끝나면 하던 그대로 돌아옵니다. 이것은 <b>${DEV[D.k].n}</b> 장치입니다. ${DEV[D.k].say}.`); first = false;
        await HINT[D.k](s, i); const left = G.B.mods.findIndex(x => !x.done); if (left < 0) { await s.say('장치가 모두 풀렸습니다. 이제 직접 해 보세요.'); break; }
        if (await s.ask('이 장치가 풀렸습니다. 다음 장치도 볼까요?', [['me', '내가 할게요'], ['more', '다음 장치도 보기']], 'me') !== 'more') break; i = left; focus(i); await s.rest(600); await s.say(`<b>${DEV[G.B.mods[i].k].n}</b> 장치입니다. ${DEV[G.B.mods[i].k].say}.`);
      }
    },
    done() { SH.back(G, keep, {}); G.demo = false; G.W.build(G.B, tall()); G.sel = null; cells(); hud(); layout(); todo(); if (G.foc !== null) wake(); PD.sync(); },
  });
}
