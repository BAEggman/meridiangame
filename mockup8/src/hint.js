/* 정기호 — 힌트: 지금 싸움을 베껴서 손이 대신 몇 수 두어 보인다(../games/kit/show.js). 무엇을 할지는 가상 놀이꾼과 같은 CORE.think 가 고르고, 여기서는 까닭을 말로 적는다.
   말하는 동안은 배가 멎고, 끝나거나 그만두면 하던 싸움이 그대로 돌아온다. app.js 보다 먼저 묶이므로 여기에는 함수만 둔다. */
const hName = id => rb(UNITS[id].han, UNITS[id].kor), hJo = (id, a, b) => hName(id) + HN.pp(UNITS[id].kor, a, b), hK = k => `[data-k="${k}"]`, hW = (h, k) => rb(h, k);
function hGo(a) {
  const S = G.S, u = UNITS[a.to], r = S.f.rooms[a.to], c = CREW[a.c], out = [];
  if (a.fire && !r.sick) out.push(`${hName(a.to)} 방에 불이 붙었습니다. 번지기 전에 끕니다.`);
  else if (r.seen) out.push(`${hJo(a.to, '이', '가')} 앓는 것이 드러났습니다.`);
  else { const y = u.say[r.say]; out.push(`「${y.t}」 — ${hW(y.h, y.k)}. ${hJo(a.to, '이', '가')} 앓을 때의 말입니다.`); if (u.own && S.pw[u.own]) out.push(`${hW(u.own, OWN[u.own].k)}(${OWN[u.own].n})${HN.pp(OWN[u.own].n, '이', '가')} 꺼진 것도 단서입니다. ${hW('是主' + u.own + '所生病', '시주' + OWN[u.own].k + '소생병')}의 경락이 ${hName(a.to)}입니다.`); }
  const why = r.sick && a.c === 'won' && u.jang ? `${hJo(a.to, '은', '는')} 五臟이라 原 침의가 두 배로 빨리 고칩니다.` : r.sick && a.c === 'geuk' && r.age < CORE.K.fresh ? '막 생긴 병이라 郄 침의가 세 배로 빨리 고칩니다.' : r.sick && a.c === 'lak' && S.f.rooms[PAIR[a.to]].sick ? `짝인 ${hName(PAIR[a.to])}도 앓으니 絡 침의가 가면 둘이 함께 낫습니다.` : `가장 빨리 닿는 ${hW(c.h, c.k)} 침의를 보냅니다.`;
  return [out, HN.annot(why)];
}
async function hStep(s, a) {
  const S = G.S; if (a.t === 'go') {
    const [say, why] = hGo(a), r = S.f.rooms[a.to]; for (const t of say) await s.say(t, { at: r.sick ? hK('c_' + a.to) : hK('r_' + a.to), hand: r.sick ? hK('c_' + a.to) : hK('r_' + a.to) }); await s.say(why, { at: [hK('k_' + a.c), hK('r_' + a.to)], hand: hK('k_' + a.c) });
    await s.press(hK('k_' + a.c), () => pickCrew(a.c)); await s.press(hK('r_' + a.to), () => send(a.to));
  } else if (a.t === 'fire') {
    const g = S.f.guns[a.g], w = GUNS[g.k], ok = g.k === a.n; await s.say(ok ? `적의 ${hW(w.h, w.k)}${HN.pp(w.k, '이', '가')} 차고 있습니다. ${hW(w.h, w.k)}${HN.pp(w.k, '은', '는')} ${hJo2(a.n, '이', '가')} 고칩니다(難經 68難). 다 찬 ${hW(a.n, NK[a.n])} 침을 쏩니다.` : `${hW(a.n, NK[a.n])} 침이 찼는데 맞는 무기가 없습니다. 곧 쏠 무기를 늦추는 데 씁니다.`, { at: [hK('n_' + a.n), hK('g_' + a.g)], hand: hK('n_' + a.n) });
    await s.press(hK('n_' + a.n), () => needle(a.n)); await s.press(hK('g_' + a.g), () => gun(a.g));
  } else if (a.t === 'load') { const g = S.f.guns.find(x => x.k === a.n), w = g && GUNS[g.k]; await s.say(`${w ? `적에게 ${hW(w.h, w.k)}${HN.pp(w.k, '이', '가')} 있으니 ` : ''}${hW(a.n, NK[a.n])} 침을 채우기 시작합니다. 經氣가 방을 지날 때마다 찹니다.`, { at: hK('n_' + a.n), hand: hK('n_' + a.n) }); await s.press(hK('n_' + a.n), () => needle(a.n)); }
  else if (a.t === 'pw') { const up = a.n > S.pw[a.k], o = OWN[a.k]; await s.say(up ? `남은 氣를 ${hW(a.k, o.k)}(${o.n})에 넣습니다. ${HN.annot(o.does)}.` : `${hW(a.k, o.k)}(${o.n})에서 氣를 하나 뺍니다. 지금은 다른 데가 더 급합니다.`, { at: hK((up ? 'p_' : 'm_') + a.k), hand: hK((up ? 'p_' : 'm_') + a.k) }); await s.press(hK((up ? 'p_' : 'm_') + a.k), () => power(a.k, up ? 1 : -1)); }
  else if (a.t === 'hole') { const h = HOLES[a.id]; await s.say(`${a.why}. ${hW(h.of, h.ofk)}${HN.pp(h.ofk, '이', '가')} 모이는 혈은 ${hW(a.id, h.k)}입니다. ${HN.annot(h.does)}.`, { at: hK('h_' + a.id), hand: hK('h_' + a.id) }); await s.press(hK('h_' + a.id), () => hole(a.id)); }
}
const hJo2 = (n, a, b) => hW(n, NK[n]) + HN.pp(NK[n], a, b);
async function hScript(s) {
  await s.say('하던 싸움은 그대로 두고 제가 몇 수 대신 두어 보이겠습니다. 가만히 보시면 됩니다.', {}); let n = 0, wait = 0, told = false;
  while (n < 7 && !G.S.f.over) {
    G.pause = 'demo'; const a = CORE.think(G.S); if (a) { await hStep(s, a); n++; wait = 0; continue; }
    const t0 = G.S.f.t, stuck = G.S.f.bead.stop; if (stuck) await s.say('침의가 고치는 동안 기다립니다. 다 나으면 經氣가 다시 돕니다.', {}); else if (!told) { told = true; await s.say('지금은 급한 일이 없습니다. 經氣가 돌며 침을 채우는 동안 조금 흘려보냅니다.', {}); } G.pause = ''; await s.until(() => G.S.f.over || CORE.think(G.S) || G.S.f.t - t0 > 9); G.pause = 'demo'; if (++wait > 3) break;
  }
  await s.say('여기까지입니다. 증상을 읽어 방을 찾고, 經氣가 막히기 전에 고치고, 찬 침을 맞는 무기에 쏘면 됩니다.', {});
}
function hint() {
  if (!G.S || !G.S.f || G.S.f.over || G.tut >= 0 || SH.on || !$('ov').hidden) return; aimOff(); const keep = Object.assign({}, G); G.demo = true; G.S = CORE.clone(G.S); G.S.f.ev = []; G.W.clear(); G.W.set(G.S); G.pause = 'demo'; build(); layout();
  SH.start({ script: hScript, done: () => { SH.back(G, keep, { demo: false, pause: 'user', aim: '' }); G.W.clear(); G.W.set(G.S); build(); layout(); PD.sync(); } });
}
