// ---------- 엽전 놀이의 화면 ----------
// app.js 안(/*{{ROOM}}*/ 자리)에 그대로 들어간다. 규칙은 yeop.js. 물레를 돌리지 않는 동안에는 #main 대신 #room(빚 · 가게 · 내 노리개, 또는 서찰)이 뜬다
const YJ = ML.YJ, coin = () => !!(G.R && G.R.Z), nyang = n => n.toLocaleString('en-US'), inRoom = () => G.phase === 'room' || G.phase === 'letter';
const jieOf = (Z, d) => ML.JIE[(Z.step % 6) * 4 + d], stepOf = (Z, n) => { const s = (n === undefined ? Z.step : n); return (s >= 6 ? '이듬해 ' : '') + ML.STEP[s % 6][0] + '之氣'; };
const elC = (e, t) => `<b class="c${e}">${t || EL(e).h}</b>`, seal = c => `<i class="seal${typeof c.c === 'number' ? ' q' + c.c : c.c === 'g' ? ' qg' : ''}">${c.h}</i>`;
const CNUM = ['', '한', '두', '세', '네', '다섯', '여섯'];
SFX.coin = n => { JU.play('pluck', { f: JU.note(6 + Math.min(8, n * 2)), g: .2, dur: .35 }); JU.feel('tap'); };          // 셈이 한 줄씩 늘 때마다 한 음씩 높게
SFX.cash = big => { JU.play('run', { notes: big ? [7, 9, 12, 14, 16, 19] : [9, 12, 14], inst: 'pluck', gap: .06, g: .2 }); JU.play('chime', { f: JU.note(big ? 19 : 14), g: .15, at: .22 }); if (big) JU.play('gong', { g: .3 }); JU.feel(big ? 'gong' : 'coin'); };
SFX.buy = () => { JU.play('stamp', { g: .45 }); JU.play('chime', { f: JU.note(12), g: .1, at: .08 }); JU.feel('press'); };

// 배당표: 오행마다의 값(제철은 두 배)과 이름마다의 곱. 노리개와 서찰로 달라진 것까지
function payHtml(names) {
  const R = G.R, Z = R.Z, se = YJ.season(D, Z.step), sm = YJ.seasonMul(Z), m = n => YJ.mulOf(Z, n), pair = (h, v) => `<span><b>${h}</b> ×${v}</span>`;
  const ns = [pair('天符', m('tf')), pair('歲會', m('sh')), ...(m('dc') === m('ds') ? [pair('同天符 · 同歲會', m('dc'))] : [pair('同天符', m('dc')), pair('同歲會', m('ds'))]), pair('太乙天符', m('tf') + m('sh') + m('tai'))];
  if (Z.step >= YJ.RULE.xing) ns.push(pair('天刑', m('xg'))); if (YJ.none(Z) > 1) ns.push(pair('이름 없는 해', YJ.none(Z)));
  return `<div class="pay">${[0, 1, 2, 3, 4].map(e => `<span class="${e === se ? 'se' : ''}">${elC(e)} ${YJ.val(Z, e) * (e === se ? sm : 1)}</span>`).join('')}</div>${names ? `<div class="pay nm">${ns.join('')}</div>` : ''}`;
}
// 물레가 도는 동안 쓰는 노리개
function actsHtml() {
  const Z = G.R.Z, xs = Z.charms.filter(c => YJ.C[c.id].act);
  return xs.length ? `<div class="acts">${xs.map((c, i) => `<button class="act" data-use="${c.id}"${c.left ? '' : ' disabled'}>${seal(YJ.C[c.id])}${YJ.C[c.id].name}<kbd>${i + 1}</kbd></button>`).join('')}</div>` : '';
}
// 한 해의 셈: 세운 칸 → 이름의 곱 → 노리개
function calcHtml(s) {
  const Z = G.R.Z, rows = [], x = v => '×' + (Math.round(v * 100) / 100);
  rows.push(['세운 칸', `${s.cells.map(c => c.ok ? `<span class="${c.s > 1 ? 'se' : ''}">${elC(c.el)}${c.v}</span>` : `<s>${EL(c.el).h}${c.v}</s>`).join(' + ')} = <b>${s.total}</b>`]);
  if (s.parts.length) rows.push(['이름의 곱', `${s.parts.map(p => `${p.n === 'tai' ? '太乙' : YJ.NAME[p.n]} ${p.v}`).join(' + ')} = <b>${x(s.mul)}</b>`]);
  else if (s.mul > 1) rows.push(['빈 종이', `<b>${x(s.mul)}</b>`]);
  else rows.push(['이름의 곱', `<span class="dim">${G.R.Y.peek ? '표를 봐서 없음' : G.R.Y.call.all ? '이름 없는 해' : '외침이 틀려서 없음'}</span>`]);
  s.xs.forEach(v => rows.push([YJ.C[v.id].name, `<b>${x(v.x)}</b>`]));
  const run = G.fresh && !FAST ? ' run' : '';
  return `<div class="calc${run}">${rows.map((r, i) => `<p style="--i:${i}"><span>${r[0]}</span><span>${r[1]}</span></p>`).join('')}<p class="sum" style="--i:${rows.length}"><span>번 엽전</span><b>${nyang(s.gain)}닢</b></p></div>`;
}
const calcRows = s => 2 + s.xs.length;
// 큰 벌이에는 엽전이 쏟아진다. part 빚에 견준 벌이(반이면 넉넉히)
function rain(part) {
  if (FAST || part < .12 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const el = document.createElement('div'); el.className = 'rain';
  el.innerHTML = Array.from({ length: Math.min(70, Math.round(8 + part * 60)) }, (_, i) => `<i style="left:${(i * 61.8 + Math.random() * 9) % 100}%;animation-delay:${(Math.random() * .7).toFixed(2)}s;--d:${(.9 + Math.random() * .7).toFixed(2)}s"></i>`).join('');
  $('scrGame').appendChild(el); setTimeout(() => el.remove(), 2600);
}
// 머리줄: 도는 동안에는 지금 절기 · 빚까지 모은 것 · 이 절기에 번 것, 가게에서는 타래와 궤짝
function hudCoin() {
  const R = G.R, Z = R.Z, debt = YJ.debtOf(Z, Z.step), room = inRoom(), [j, k] = jieOf(Z, Math.min(3, Z.day));
  $('hudYear').innerHTML = G.phase === 'letter' ? `<b>${stepOf(Z)}</b>` : room ? `<b>${stepOf(Z)}</b><span class="more1"> · ${CNUM[Z.day + 1] === '한' ? '첫' : ORD(Z.day)} 절기</span>` : `<b>${j}</b><span class="more1">(${k})</span> · <b>${Math.min(Z.today, Z.today - Z.left + (G.phase === 'done' ? 0 : 1))}</b> / ${Z.today}해<span class="lvn"> · ${lvName(R.lv)}</span>`;
  $('hudLives').innerHTML = room ? '' : `<span class="more1">모은 </span><b>${nyang(Z.box + Z.coins)}</b> / <span class="more1">빚 </span>${nyang(debt)}닢`;
  $('hudCombo').innerHTML = room ? `<span class="tr">타래 <b>${Z.tare}</b></span>` : Z.streak > 1 ? `<span class="more1">다 맞힌 해 ${Z.streak}번 이어짐</span>` : '';
  $('hudThread').innerHTML = room ? `궤짝 <b>${nyang(Z.box)}</b>닢` : `<span class="more1">이 절기에 </span><b>${nyang(Z.coins)}</b><span class="more1">닢</span>`;
}
// 가게의 카드 한 장
function goodHtml(id, i) {
  const Z = G.R.Z; if (!id) return `<div class="ware gone">팔림</div>`;
  const c = YJ.C[id], cost = YJ.costOf(id), w = YJ.worth(D, Z, id), poor = Z.tare < cost, full = Z.charms.length >= Z.slots;
  return `<button class="ware r${c.rank}${poor || full ? ' no' : ''}" data-buy="${i}"><span class="wh">${seal(c)}<b>${c.name}</b><em>타래 ${cost}</em></span><span>${c.say}</span><i class="est">${c.grow ? '맞힐수록 자라' : w > 0 ? `다 맞히면 한 해에 +${nyang(w)}닢쯤` : c.act ? '물레가 돌 때 눌러서 써' : ''}</i><kbd>${i + 1}</kbd></button>`;
}
function ownHtml(c, j) {
  const v = YJ.C[c.id], sell = G.selling === j, more = v.grow ? (c.id === 'ring' ? `값 +${Math.floor(c.g / 4)}` : `곱 +${c.g}`) : '';
  return `<button class="own${sell ? ' sell' : ''}" data-sell="${j}">${seal(v)}<span><b>${v.name}</b>${more ? `<em>지금 ${more}</em>` : ''}<small>${sell ? `한 번 더 누르면 팔아 · 타래 +${YJ.sellFor(c.id)}` : v.say}</small></span></button>`;
}
function doors(Z) {                                        // 할 수 있는 것을 차례로. 첫째가 큰 단추
  const left = YJ.RULE.days - Z.day, n = YJ.spins(Z, 0), t = k => `타래 +${YJ.tareOf(Z, k)}`, out = [];
  if (YJ.canPay(Z)) out.push({ act: 'pay', b: '빚 갚기', i: `남은 절기 ${left} · 타래 +${left * YJ.RULE.early}` });
  out.push({ go: 0, b: `${CNUM[n]} 해 돌리기`, i: t(0) }, { go: 1, b: '한 해만 돌리기', i: t(1) });
  return out;
}
function roomTip(Z) {
  const debt = YJ.debtOf(Z, Z.step), need = debt - Z.box, left = YJ.RULE.days - Z.day;
  if (G.phase === 'letter') return Z.letters[0].dark ? '天刑에 당한 빚이라 검은 서찰이 왔어. 얻는 만큼 내줘야 해.' : '서찰 하나를 골라. 이 판이 끝날 때까지 이어져.';
  if (G.warn) return G.warn;
  if (need <= 0) return `빚만큼 모였어. 지금 갚으면 남은 절기마다 타래 ${YJ.RULE.early}개를 받고, 더 벌고 갚아도 돼.`;
  if (Z.step === YJ.RULE.xing && !Z.day) return '<span class="bad">이제부터 天刑도 외쳐.</span> 司天(오른쪽)이 大運(왼쪽)을 克하는 해야. 못 알아보면 그 절기에 번 엽전을 잃어.';
  if (!Z.step && !Z.day) return Z.charms.length ? '이제 물레를 돌려. 번 엽전은 절기가 끝날 때 궤짝에 들어가.' : `절기 넷 안에 ${nyang(debt)}닢을 모아야 해. 가게부터 둘러봐.`;
  return left === 1 ? `<span class="bad">마지막 절기야.</span> ${nyang(need)}닢이 더 있어야 해.` : `절기 ${left === 3 ? '셋' : left === 2 ? '둘' : '넷'}이 남았고 ${nyang(need)}닢이 더 있어야 해.`;
}
function renderRoom() {
  const R = G.R, Z = R.Z, el = $('room'), debt = YJ.debtOf(Z, Z.step), s = G.sum, top = el.scrollTop;
  hudCoin(); $('main').hidden = true; el.hidden = false;
  if (G.phase === 'letter') {
    const nx = Object.assign({}, Z, { step: Z.step + 1, cut: 1 });
    el.className = 'letter';
    el.innerHTML = `<div class="paidup"><h2>${stepOf(Z)}의 빚 <b>${nyang(G.paid.debt)}닢</b>을 갚았어</h2><p>남은 엽전 ${nyang(Z.box)}닢${G.paid.tare ? ` · 일찍 갚아서 타래 +${G.paid.tare}` : ''} · 다음은 <b>${stepOf(Z, Z.step + 1)}</b>의 빚 <b>${nyang(YJ.debtOf(nx, nx.step))}닢</b></p></div>
      <div class="letters">${Z.letters.map((a, i) => `<button class="letr${a.dark ? ' dark' : ''}${i ? '' : ' first'}" data-letter="${i}"><b>${YJ.letterSay(Z, a)}</b><kbd>${i + 1}</kbd></button>`).join('')}</div>`;
  } else {
    const ds = doors(Z), se = YJ.season(D, Z.step), roll = YJ.rollCost(Z), slot = YJ.slotCost(Z), KY = ['Enter', 'Q', 'W'];
    el.className = '';
    el.innerHTML = `<section class="debt">
        <h2>${stepOf(Z)}<i>${ML.STEP[Z.step % 6][1]}지기</i>의 빚 <b>${nyang(debt)}닢</b></h2>
        <div class="dbar"><i style="width:${Math.min(100, Z.box / debt * 100).toFixed(1)}%"></i><span>궤짝 ${nyang(Z.box)}닢</span></div>
        <ol class="days">${[0, 1, 2, 3].map(d => `<li class="${d < Z.day ? 'was' : d === Z.day ? 'on' : ''}">${jieOf(Z, d)[0]}</li>`).join('')}</ol>
        ${s ? `<p class="fine did">${s.lost ? '<span class="bad">天刑에 잃고</span> ' : ''}번 엽전 ${nyang(s.coins)}닢${s.interest ? ` · 이자 ${nyang(s.interest)}닢` : ''} · 타래 +${s.tare}</p>` : ''}
        <div class="doors">${ds.map((d, i) => `<button class="door${i ? '' : ' big'}" ${d.act ? `data-act="${d.act}"` : `data-go="${d.go}"`}><b>${d.b}</b><i>${d.i}</i><kbd>${KY[i]}</kbd></button>`).join('')}</div>
        <h3>배당표 <span class="fine">${elC(se)}가 제철이라 값이 ${YJ.seasonMul(Z) === 2 ? '두' : '네'} 배</span></h3>${payHtml(true)}
        ${Z.step < 6 ? `<h3 class="rd">빚의 차례</h3><ol class="road">${YJ.RULE.debt.map((x, i) => { const T = i === Z.step ? Z : Object.assign({}, Z, { cut: 1 }); return `<li class="${i < Z.step ? 'was' : i === Z.step ? 'on' : ''}"><span>${ML.STEP[i][0]}之氣</span>${elC(YJ.season(D, i))}<em>${nyang(YJ.debtOf(T, i))}</em></li>`; }).join('')}</ol>` : ''}
      </section>
      <section class="shop">
        <h3>가게<span class="tr">타래 <b>${Z.tare}</b></span><button class="mini" data-act="roll"${Z.tare < roll ? ' disabled' : ''}>다시 놓기 · ${roll ? '타래 ' + roll : '거저'}<kbd>R</kbd><kbd class="padonly">X</kbd></button></h3>
        <div class="wares">${Z.shop.map(goodHtml).join('')}</div>
        <h3>내 노리개 <span class="fine">${Z.charms.length} / ${Z.slots}</span>${slot ? `<button class="mini" data-act="slot"${Z.tare < slot ? ' disabled' : ''}>자리 늘리기 · 타래 ${slot}<kbd>T</kbd></button>` : ''}</h3>
        <div class="mine">${Z.charms.map(ownHtml).join('')}${Array.from({ length: Math.max(0, Z.slots - Z.charms.length) }, () => '<div class="own empty">빈자리</div>').join('')}</div>
        <div class="low"><h3>배당표 <span class="fine">${elC(se)}가 제철</span></h3>${payHtml(true)}</div>
      </section>`;
  }
  el.scrollTop = top; $('msg').innerHTML = roomTip(Z); PD.sync();
}
function showRoom() { G.phase = G.R.Z.phase; G.selling = -1; G.warn = ''; $('room').scrollTop = 0; render(); $('room').scrollTop = 0; }
// 가게에서 하는 일
function buy(i) {
  const r = YJ.buy(G.R, i); if (!r) return; G.selling = -1;
  if (r === 'ok') { G.warn = ''; SFX.buy(); } else { G.warn = r === 'tare' ? '<span class="bad">타래가 모자라.</span> 한 해만 돌리거나 빚을 일찍 갚으면 타래가 모여.' : '<span class="bad">노리개를 달 자리가 없어.</span> 내 노리개를 하나 팔거나 자리를 늘려.'; SFX.nudge(); }
  render();
}
function sellAt(j) {
  if (G.selling !== j) { G.selling = j; SFX.pick(); return render(); }
  YJ.sell(G.R, j); G.selling = -1; G.warn = ''; SFX.page(); render();
}
function reroll() { if (G.phase !== 'room') return; G.selling = -1; if (YJ.reroll(G.R)) { G.warn = ''; SFX.page(); } else { G.warn = '<span class="bad">타래가 모자라.</span>'; SFX.nudge(); } render(); }
function addSlot() { if (G.phase !== 'room') return; if (YJ.addSlot(G.R)) { G.warn = ''; SFX.buy(); } else { G.warn = '<span class="bad">타래가 모자라.</span>'; SFX.nudge(); } render(); }
function openDay(k) { if (G.phase === 'room' && YJ.go(G.R, k)) { G.sum = null; G.warn = ''; startYear(); } }
function payDebt() {
  const R = G.R, p = G.phase === 'room' && YJ.pay(R); if (!p) return;
  settled(p);
}
function settled(p) {                                      // 빚을 갚았다: 서찰을 고르거나, 여섯째면 끝
  const R = G.R, Z = R.Z, r = rec('coin'); G.paid = p; G.sum = null; r.deep = Math.max(r.deep || 0, Z.paid); save();
  if (Z.phase === 'won') return finish(true);
  SFX.win(); showRoom();
}
function letter(i) { if (G.phase === 'letter' && YJ.choose(G.R, i)) { G.sum = null; SFX.buy(); showRoom(); } }
function useCharm(id) {
  if (G.phase !== 'spin' || paused() || !YJ.use(G.R, id)) return;
  SFX.buy();
  if (id === 'wind') return startYear();
  if (id === 'stick') {                                    // 물레채: 아직 도는 물레 가운데 왼쪽 것을 맞는 칸에 세운다. 통계에는 도움으로 남는다
    const k = live().find(x => W[x].on), w = W[k]; w.ease = null; w.on = false; w.idx = w.q.want; G.auto[k] = true; easeTo(w, ML.angleAhead(w.th, w.idx, w.n), 420); mark(w, w.idx); SFX.stop(k);
    G.msg = `물레채로 ${SIDE[k]} 물레를 세웠어.`; if (!live().some(x => W[x].on)) return judge(); return render();
  }
  G.msg = '<b>곱돌을 걸었어.</b> 다 맞히면 벌이가 세 배, 하나라도 틀리면 없어.'; render();
}
// 한 해를 닫는다. 셈은 한 줄씩 나타난다
async function closeCoin() {
  const R = G.R, Z = R.Z, Y = R.Y, C = Y.call, q = Y.q, run = G.run; ML.endYear(R); const s = Y.pay, names = ML.truth(Y.y);
  G.phase = 'done'; if (q.tag) note([[q.tag, !Y.perfect ? 'x' : live().some(k => G.auto[k]) ? 'h' : 'o']]);      // 물레채가 세워 준 해는 혼자 맞힌 해가 아니다
  if (names.length) G.links = { names, miss: names.filter(k => C.said.sm.indexOf(k) < 0) };
  G.msg = (s.lost || s.xing ? `<span class="bad">天刑을 못 알아봤어.</span> 이 절기에 번 엽전 ${nyang(s.lost)}닢을 잃었어.` : Y.perfect ? `<span class="good">다 맞았어!</span> +${nyang(s.gain)}닢` : C.all ? `<span class="good">외침은 맞았어.</span> +${nyang(s.gain)}닢` : `<span class="bad">외침이 달랐어.</span> 곱이 없어서 +${nyang(s.gain)}닢`)
    + (s.fixed ? ' 덧댄 실이 틀린 칸 하나를 덮어 줬어.' : '') + (s.grew.length ? ` ${s.grew.map(id => YJ.C[id].name).join(', ')}${ML.josa(YJ.C[s.grew[s.grew.length - 1]].name, '이')} 자랐어.` : '');
  G.fresh = true; render(); G.fresh = false;
  if (G.links) { drawLinks(false); if (C.all) names.forEach((k, i) => SFX.link(i)); }
  if (s.xing) return SFX.lose();
  for (let i = 0; i < calcRows(s); i++) { await wait(170); if (run !== G.run || G.phase !== 'done') return; SFX.coin(i); }
  await wait(170); if (run !== G.run || G.phase !== 'done') return;
  if (s.gain) rain(s.gain / YJ.debtOf(Z, Z.step)); if (s.gain) SFX.cash(s.mul >= 8 || s.gain >= YJ.debtOf(Z, Z.step) / 2); else SFX.meh();
}
function nextCoin() {
  const R = G.R, Z = R.Z; if (Z.left > 0) return startYear();
  const lost = R.log.slice(-Z.today).some(x => x.pay && x.pay.xing), o = YJ.endDay(R); o.lost = lost; G.sum = o;
  if (Z.phase === 'over') return finish(false); if (o.due) return settled(o.due);
  SFX.page(); showRoom();
}
// 판의 끝: 여섯을 다 갚았거나(더 갈 수 있다), 넷째 절기가 끝났는데 모자라거나
function finish(won) {
  const R = G.R, Z = R.Z, r = rec('coin'), was = r.seenOpen || 0, more = G.more; G.phase = 'end'; G.gap = YJ.debtOf(Z, Z.step) - Z.box;
  if (!more) { r.runs++; if (won) r.wins++; if (db.lvMode === 'auto' && !Q.has('lv')) { db.lv.coin = YJ.fit(R.lv, Z); G.moved = db.lv.coin - R.lv; } }
  r.best = Math.max(r.best || 0, Z.top); r.deep = Math.max(r.deep || 0, Z.paid); G.news = YJ.CHARMS.filter(c => c.open > was && c.open <= r.deep); r.seenOpen = Math.max(was, r.deep); save();
  ST.end(won || more ? 'clear' : 'loss', { points: Z.total }); (won ? SFX.win : SFX.lose)(); ovCoin(won);
}
function goOn() { if (!coin() || G.R.Z.phase !== 'won') return; YJ.goOn(G.R.Z); G.more = true; ST.begin('mulle', { mode: lvName(G.R.lv), name: '엽전 놀이 · 더 갚기' }); closeOv(); showRoom(); }
function ovCoin(won) {
  const R = G.R, Z = R.Z, L = R.log, calls = L.filter(x => x.call), big = L.reduce((a, x) => x.pay && x.pay.gain > (a ? a.pay.gain : 0) ? x : a, null), slips = slipsOf(R), r = rec('coin');
  const head = won ? `여섯 빚을 다 갚았어 · <span class="em">엽전 ${nyang(Z.total)}닢</span>` : `${stepOf(Z)}의 빚을 못 갚았어 · <span class="em">${nyang(G.gap)}닢이 모자랐어</span>`;
  openOv(`<h2>${head}</h2>
    <div class="sumrow"><div><b>${Z.paid}</b>갚은 빚${Z.paid >= r.deep && Z.paid ? ' · 최고' : ''}</div><div><b>${nyang(big ? big.pay.gain : 0)}닢</b>가장 큰 한 해${big ? ` · ${big.q.id}` : ''}</div><div><b>${L.filter(x => x.wheels.all).length} / ${L.length}</b>물레를 다 맞게 세운 해</div><div><b>${calls.filter(x => x.call.all).length} / ${calls.length}</b>외침을 다 맞힌 해</div></div>
    ${G.moved ? `<p class="moved">맞춤 난이도가 <b>${lvName(R.lv + G.moved)}</b>으로 ${G.moved > 0 ? '올랐어' : '내려갔어'}. 다음 판부터야.</p>` : ''}
    ${G.news.length ? `<p class="moved">다음 판부터 가게에 처음부터 나와: <b>${G.news.map(c => c.name).join(' · ')}</b></p>` : ''}
    ${slips.length ? `<h3>이번에 틀린 대목 <span class="fine">굵은 글씨가 맞는 답</span></h3><ul class="slips">${slips.map(s => `<li>${s}</li>`).join('')}</ul>` : '<p>틀린 대목이 없어.</p>'}
    <div class="next"><span class="row"><button class="pill" data-act="title">처음으로</button><button class="pill" data-act="sixty">60갑자</button>${won ? '<button class="pill" data-act="again">새 판</button>' : ''}</span><button class="big" data-act="${won ? 'more' : 'again'}">${won ? '이듬해 빚도 갚기' : '다시 해 보기'}<kbd>Enter</kbd></button></div>`, { Enter: won ? goOn : startRun }, 'end');
}
