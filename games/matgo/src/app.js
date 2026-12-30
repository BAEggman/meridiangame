/* 학설 맞고 — 화면. 규칙은 core.js(MG) · 학설 자료와 장부는 lib.js(K) · 상대의 얼굴과 말은 foes.js */
'use strict';
const Q = new URLSearchParams(location.search);
const LS = 'matgo.v1';
const db = { coin: MG.PURSE, foe: 0, left: MG.FOES.map(f => f.purse), beat: MG.FOES.map(() => 0), lvMode: 'auto', lv: 1, run: 0, stake: 1, last: '', low: 0, n: 0, win: 0, best: 0, sound: true, voice: true, buzz: true, aBelow: false };
try {
  const s = JSON.parse(localStorage.getItem(LS) || 'null');
  if (s && s.left) Object.assign(db, s);
  else if (K.old) { const a = K.old.a || {}; db.coin = Math.max(MG.PURSE, a.coin || 0); db.n = a.n || 0; db.win = a.win || 0; db.lv = Math.min(MG.TOP, Math.max(1, (K.old.tier || {}).a || 1)); db.sound = K.old.sound !== false; db.buzz = K.old.buzz !== false; }      // 시제품에서 모은 엽전과 단을 이어받는다
} catch (e) { /* 저장이 막힌 창에서도 그대로 논다 */ }
const save = () => { try { localStorage.setItem(LS, JSON.stringify(db)); } catch (e) { /* 위와 같다 */ } };
const G = { S: null, run: 0, busy: false, phase: '', sel: null, fl: null, slot: [], aid: {}, fresh: {}, tries: 0, peek: 0, peeked: {}, log: [], res: {}, shk: null, mood: '', ovId: '', pk: [0, 0] };
const claims = K.claims.map(c => ({ id: c.id, camp: c.camp }));
const W = ms => { const r = G.run; return JU.wait(ms).then(() => r === G.run ? undefined : new Promise(() => {})); };      // 판이 바뀌면 앞 판의 남은 동작은 이어지지 않는다
const narrow = () => innerWidth < 900 || innerHeight < 580, floorCols = () => innerWidth < 600 ? 5 : 7;
const foe = () => MG.FOES[G.S ? G.S.foe : db.foe], level = () => db.lvMode === 'auto' ? db.lv : +db.lvMode, isOpen = i => i === 0 || db.beat[i - 1] > 0;
const nyang = n => `<span class="ny"><i class="yj"></i>${n}<small>냥</small></span>`;
const HUE = [8, 40, 75, 130, 168, 205, 240, 275, 320, 25, 100, 190], KINDS = [['pic', '물건'], ['name', '이름'], ['text', '원문'], ['book', '책']];

// ---------- 패 ----------
// aid 2 면 패 머리에 물건 그림이 붙는다
function faceOf(k, aid, hue) {
  const q = K.by[k.id], f = q.ph[k.ph], t = K.TOPIC[q.t], pic = aid === 2 && k.k !== 'pic';
  let b = '';
  if (k.k === 'pic') b = `<span class="pc">${icon(q.ic)}</span><span class="lb">${esc(q.tag)}</span>${k.bird ? '<span class="bird">새</span>' : ''}`;
  else if (k.k === 'name') b = `<span class="rib"><span class="vt n${q.who.han.length}">${Array.from(q.who.han).map((h, i) => HN.cell(h, Array.from(q.who.ko)[i])).join('')}</span></span>`;
  else if (k.k === 'text') b = `${k.v === 'gwang' ? '<span class="gw">광</span>' : ''}${K.rows(f, 'r' + f.han.length)}`;
  else b = (f.brow ? `<span class="bk">${K.rows(f.brow, 'r' + f.brow.han.length)}</span>` : `<span class="bk mn">${esc(f.m)}</span>`) + (k.two ? '<span class="ssp">쌍피</span>' : '');
  return `<span class="tp${pic ? ' hp' : ''}" style="--h:${hue}"><span class="tt"><b>${t.han}</b><i>${t.ko}</i></span>${pic ? icon(q.ic, 'ap') : ''}</span><span class="bd2">${b}</span>`;
}
const aidOf = c => { const k = G.S.cards[c], a = G.aid[k.id]; return a === 2 || (G.fresh[k.id] && (k.k === 'text' || (k.k === 'book' && G.fresh[k.id] === 2))) ? 2 : a; };
const card = (c, o = {}) => { const k = G.S.cards[c], p = K.CAMP[k.camp]; return `<button class="hc k-${k.k} v-${k.v}${o.cls ? ' ' + o.cls : ''}" data-act="${o.act || ''}" data-c="${c}" data-k="c-${c}" style="--cc:${p.col};--cd:${p.dark}${o.st ? ';' + o.st : ''}">${faceOf(k, aidOf(c), HUE[G.S.ids.indexOf(k.id)])}</button>`; };
// 먹은 패는 작게
function mini(c) {
  const k = G.S.cards[c], q = K.by[k.id], f = q.ph[k.ph], st = `--cc:${K.CAMP[k.camp].col}`, z = f.han.length - 1;
  if (k.v === 'yeol') return `<span class="mn2 m-y${k.bird ? ' bd' : ''}" data-c="${c}">${icon(q.ic)}</span>`;
  if (k.v === 'tti') return `<span class="mn2 m-t" data-c="${c}" style="${st}">${rb(q.who.han, q.who.ko)}</span>`;
  if (k.v === 'gwang') return `<span class="mn2 m-g" data-c="${c}">${rb(f.han[z], f.ko[z])}</span>`;
  return `<span class="mn2 m-p${k.two ? ' m2' : ''}" data-c="${c}"></span>`;
}
function pile(p) {
  const S = G.S, by = v => S.piles[p].filter(c => S.cards[c].v === v), t = by('tti').sort((a, b) => S.use.indexOf(S.cards[a].camp) - S.use.indexOf(S.cards[b].camp));
  const box = (n, l, a, v, need) => { const m = MG.count(S, p, v); return `<span class="pg pg-${n}${m >= need ? ' full' : ''}"><i>${l} <b>${m}</b><small>/${need}</small></i><span class="in">${a.map(mini).join('')}</span></span>`; };
  return box('g', '광', by('gwang'), 'gwang', 3) + box('y', '열끗', by('yeol'), 'yeol', S.R.five) + box('t', '띠', t, 'tti', S.R.five) + box('p', '피', by('pi'), 'pi', S.R.pi);
}
const ptLine = p => { const s = MG.score(G.S, p); return `<b>${s.pt}</b><small>/${G.S.R.stop}점</small>${G.S.goes[p] ? `<em>${G.S.goes[p]}고</em>` : ''}${G.S.shook[p].length ? `<em class="sh">×${Math.pow(2, G.S.shook[p].length)}</em>` : ''}`; };
function missionChip() {
  const S = G.S; if (!S.mission) return ''; const q = K.by[S.mission], st = MG.missionOf(S);
  return `<span class="msn ${st}">${icon(q.ic)}<span><b>미션 ×2</b><i>${esc(q.tag)}</i></span>${KINDS.map(([k, n]) => { const c = S.mission + ':' + k; return `<span class="dot${S.piles[0].includes(c) ? ' me' : S.piles[1].includes(c) ? ' op' : ''}">${n}</span>`; }).join('')}</span>`;
}
const sprite = (p, m) => FACE(p ? foe().id : 'me', m);
function render() {
  const S = G.S, h = S.hands[0], f = foe(), left = db.left[S.foe];
  $('#aOpp').innerHTML = `<span class="who">${sprite(1, G.mood === 'op' ? 'up' : G.mood === 'me' ? 'down' : '')}<span><b>${f.name}</b><i>손패 ${S.hands[1].length} · ${left}냥</i><span class="pb"><u style="width:${left / f.purse * 100}%"></u></span></span></span><span class="pt">${ptLine(1)}</span><span class="pl">${pile(1)}</span>`;
  $('#aMe').innerHTML = `<span class="who">${sprite(0, G.mood === 'me' ? 'up' : G.mood === 'op' ? 'down' : '')}<span><b>나</b><i>${db.coin}냥</i></span></span><span class="pt">${ptLine(0)}</span><span class="pl">${pile(0)}</span>`;
  $('#aOpp').classList.toggle('turn', S.turn === 1 && !S.over); $('#aMe').classList.toggle('turn', S.turn === 0 && !S.over);
  $('#aMis').innerHTML = missionChip();
  $('#aStock').innerHTML = `<span class="back${S.stock.length ? '' : ' none'}"></span><i>더미 ${S.stock.length}</i>`;
  $('#aFlip').innerHTML = G.fl && !G.slot.some(x => x && x.includes(G.fl)) ? card(G.fl, { cls: 'fl', act: 'fl' }) : '';
  const cols = floorCols(), last = G.slot.reduce((m, x, i) => x && x.length ? i : m, 0), rows = Math.max(2, Math.floor(last / cols) + 1); while (G.slot.length < rows * cols) G.slot.push(null);
  $('#aFloor').innerHTML = G.slot.slice(0, rows * cols).map(x => `<span class="sl${x && x.length > 2 ? ' stk' : ''}">${(x || []).map((c, j) => card(c, { act: 'floor', cls: (j ? 'over' : '') + (G.glow && G.glow.includes(c) ? ' glow' : ''), st: `--j:${j}` })).join('')}</span>`).join('');
  const fl = $('#aFloor'), one = fl.firstElementChild; fl.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; fl.style.removeProperty('--cw'); const room = $('#aTable').clientHeight, gap = one.offsetHeight ? 8 * JU.unit() : 0; if (one.offsetHeight * rows + gap * (rows - 1) > room) fl.style.setProperty('--cw', Math.floor((room - gap * (rows - 1)) / rows / 1.5) + 'px');      // 줄이 늘면 패를 줄여 바닥 안에 담는다
  $('#aHand').innerHTML = h.map(c => card(c, { act: 'hand', cls: G.sel === c || (G.shk && G.shk.includes(c)) ? 'sel' : '' })).join(''); $('#aHand').className = 'hand n' + S.R.hand + (G.shk ? ' shk' : '');
  acts();
}
const mineNow = () => !!G.S && G.S.turn === 0 && !G.busy && !G.S.over;
function acts() {
  const S = G.S, my = mineNow(), tgt = my && (G.phase === 'flip' || G.sel), b = (id, act, html, on, key, cls) => `<button class="btn${cls ? ' ' + cls : ''}" id="${id}" data-act="${act}" data-k="${act}"${on ? '' : ' disabled'}>${html}${key ? `<kbd class="padonly">${key}</kbd>` : ''}</button>`, tri = my && G.phase === 'hand' && S.R.tell && MG.triples(S, 0).length;
  if (G.shk) { $('#aActs').innerHTML = b('aShake', 'shake', G.shk.length === 3 ? '석 장 흔들기' : `석 장 고르기 ${G.shk.length}/3`, G.shk.length === 3, 'X', 'hot') + b('aNo', 'shno', '그만두기', true, 'B'); return; }
  const small = narrow(), c = G.phase === 'flip' ? G.fl : G.sel;
  $('#aActs').innerHTML = b('aPut', 'put', small ? '짝 없음' : G.phase === 'flip' ? '뒤집은 패, 짝 없음' : '짝 없음 · 내려놓기', tgt, 'Y')
    + b('aShake', 'shake', small ? '흔들기' : '흔들기 · 폭탄', my && G.phase === 'hand' && S.hands[0].length > 2, 'X', tri ? 'hot' : '')
    + (S.free[0] ? b('aPass', 'pass', `뒤집기만 ${S.free[0]}`, my && G.phase === 'hand', '') : '')
    + (S.R.peek ? b('aPeek', 'peek', `귀띔 ${G.peek}`, tgt && G.peek > 0 && !aidOf(c) && !G.peeked[S.cards[c].id], 'L') : '');
}
// 그리기 전후의 자리를 견주어 패가 미끄러져 가게 한다. slam 은 내리치는 패, spin 은 뒤집히는 패
function paint(from, ms, o = {}) {
  const root = $('#scrGame'), old = {}; $$('[data-c]', root).forEach(e => { old[e.dataset.c] = e.getBoundingClientRect(); });
  if (from) Object.keys(from).forEach(c => { const e = typeof from[c] === 'string' ? $(from[c]) : null; if (e) old[c] = e.getBoundingClientRect(); });
  render();
  if (!JU.fast) $$('[data-c]', root).forEach(e => {
    const a = old[e.dataset.c]; if (!a) return; const r = e.getBoundingClientRect(), dx = a.left - r.left, dy = a.top - r.top, s = a.width / r.width; if (Math.abs(dx) + Math.abs(dy) < 3 || !r.width) return;
    const slam = o.slam && o.slam.includes(e.dataset.c), spin = o.spin === e.dataset.c; e.style.zIndex = slam || spin ? 12 : 9;
    const fr = slam ? [{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: `translate(${dx * .18}px,${dy * .18 - 26 * JU.unit()}px) scale(1.24) rotate(-4deg)`, offset: .62, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'none' }]
      : spin ? [{ transform: `translate(${dx}px,${dy}px) scale(${s}) rotateY(180deg)`, filter: 'brightness(.35)' }, { transform: `translate(${dx * .4}px,${dy * .4 - 18 * JU.unit()}px) scale(1.12) rotateY(90deg)`, offset: .5, filter: 'brightness(.6)' }, { transform: 'none', filter: 'none' }] : [{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: 'none' }];
    fr.forEach(f => { f.transformOrigin = slam || spin ? '50% 50%' : '0 0'; }); if (slam || spin) { const cx = a.left + a.width / 2 - r.left - r.width / 2, cy = a.top + a.height / 2 - r.top - r.height / 2; fr[0].transform = `translate(${cx}px,${cy}px) scale(${s})${spin ? ' rotateY(180deg)' : ''}`; }
    const an = e.animate(fr, { duration: ms || 280, easing: slam ? 'cubic-bezier(.2,.7,.4,1)' : 'cubic-bezier(.2,.8,.25,1)' }); an.onfinish = () => { e.style.zIndex = ''; };
  });
  PD.sync();
}
const at = c => $(`#aFloor [data-c="${CSS.escape(c)}"]`);
// 패가 바닥에 닿는 순간: 물결 · 먼지 · 판 흔들림. k 는 세기
function land(c, k, col) {
  const e = at(c); if (!e || JU.fast) return; const m = JU.mid(e);
  JU.ring(m.x, m.y, { color: col || 'rgba(255,236,190,.9)', r: 70 + 60 * k, size: 4 + 3 * k, life: 300 }); if (k > .5) JU.burst(m.x, m.y, { n: Math.round(12 * k), colors: ['#f6e3b4', '#c9b27c', '#8fa3c8'], speed: 260 + 160 * k, size: 3, life: 420, grav: 700 });
  JU.squash(e, { k: .05 + .06 * k, ms: 200 }); JU.shake($('#aTable'), { power: 2 + 5 * k, ms: 180 });
}
const msg = (a, b) => { $('#aMsg').innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; };
const ORDER = { 7: [2, 3, 4, 9, 10, 11, 1, 5, 8, 12, 0, 6, 7, 13], 5: [2, 7, 3, 8, 1, 6, 4, 9, 0, 5, 12, 11, 13, 10, 14] };      // 바닥은 가운데부터 채운다
const spare = () => { let i = ORDER[floorCols()].find(j => !G.slot[j] || !G.slot[j].length); if (i === undefined) { G.slot.push(null); i = G.slot.length - 1; } return i; };
const slotOf = c => G.slot.findIndex(x => x && x.includes(c));
function place(c, to) { if (to) G.slot[slotOf(to)].push(c); else G.slot[spare()] = [c]; }
const WHO = p => p ? foe().name.split(' ')[0] : '나';
function log(p, html, cls) { G.log.unshift(`<p class="${p ? 'op' : 'me'}${cls ? ' ' + cls : ''}">${html}</p>`); G.log.length = Math.min(G.log.length, 40); $('#aLog').innerHTML = G.log.join(''); JU.enter($('#aLog').firstElementChild, { y: -8, ms: 160 }); }
const uniq = a => Array.from(new Set(a));
function shows(ids) { const u = uniq(ids).slice(0, 2); if (!u.length) return; $('#aSheet').innerHTML = u.map(id => K.sheet(id, { cls: 'sm', i: G.S.ph[id] })).join(''); $$('#aSheet .sheet').forEach((e, i) => JU.enter(e, { x: 20, y: 0, ms: 220, delay: i * 90 })); }
function banner(t, sub, col, big) { const b = $('#aBan'); b.innerHTML = `<b>${t}</b>${sub ? `<i>${sub}</i>` : ''}`; b.style.setProperty('--b', col || '#c8372d'); b.classList.toggle('bigger', !!big); b.classList.add('on'); JU.slam(b, { from: big ? 2.6 : 1.9, ms: 260, rot: -3 }); return W(big ? 900 : 700).then(() => b.classList.remove('on')); }
// 상대의 한마디. 바닥 위에 잠깐 떴다 사라진다
function say(kind) { const t = LINE[foe().id][kind], b = $('#aSay'); if (!t || !b) return; b.textContent = t; b.classList.add('on'); JU.enter(b, { y: -10, ms: 180 }); clearTimeout(G.sayT); G.sayT = setTimeout(() => b.classList.remove('on'), 1900); }
const EV = {
  ppuk: ['뻑!', '석 장이 눌러앉았습니다', 'ppeok'], ttadak: ['따닥!', '넉 장 모두', 'ttadak'], jjok: ['쪽!', '', 'jjok'], sweep: ['쓸!', '바닥을 비움', 'sseul'],
  ppukeat: ['뻑 먹기!', '넉 장 모두', 'eat'], jappuk: ['자뻑!', '넉 장 모두', 'eat'], four: ['넉 장!', '한 학설을 통째로', 'take'], bomb: ['폭탄!', '넉 장 모두', 'bomb'],
};
// ---------- 추임새(../kit/voice.js) ----------
// 0 나(판마다 다른 목소리 하나) · 1 상대(늘 제 목소리). 한 차례에 일어난 일을 큰 것부터 셋까지 이어서 외친다
const VOE = { ppukeat: 'eat' };
function shout(p, r, was, now) {
  if (r.ev[0] === 'ppuk') { VO.say(p, 'ppuk'); if (++G.pk[p] > 1) VO.then(1 - p, 'again'); return; }      // 두 번째로 싸면 맞은편이 놀린다
  const has = (s, k) => s.list.filter(l => l.k === k).length, q = r.ev.filter(e => e !== 'bomb').map(e => VOE[e] || e);      // 폭탄은 낼 때 이미 외쳤다
  if (r.stole.length && Math.random() < .75) q.push('rob');
  if (has(now, 'godori') > has(was, 'godori')) q.push('godori');
  if (now.gw > was.gw && G.S.R.light[now.gw]) q.push('g' + now.gw);
  if (!q.length && has(now, 'dan') > has(was, 'dan')) q.push('good');
  if (q.length) { if (r.ev.includes('bomb')) q.forEach(w => VO.then(p, w)); else VO.run(p, q.slice(0, 3)); } else if (!r.ev.length && r.got.length && now.pt > was.pt) VO.say(p, 'good', { p: p ? .35 : .5 });
}
const tally = p => Object.assign(MG.score(G.S, p), { gw: MG.count(G.S, p, 'gwang') });

// ---------- 통계 ----------
const stK = id => { const c = K.by[id]; return ['hs/' + id, `${c.who.han} · ${K.CAMP[c.camp].topic} · ${c.tag}`]; };
const cardName = c => { const k = G.S.cards[c], q = K.by[k.id], f = q.ph[k.ph]; return k.k === 'pic' ? q.tag : k.k === 'name' ? q.who.han : k.k === 'text' ? '「' + f.han.join('') + '」' : f.brow ? '《' + f.brow.han.join('') + '》' : f.m; };

// ---------- 한 판 ----------
function start(foeAt) {
  if (foeAt !== undefined && isOpen(foeAt)) db.foe = foeAt;
  const again = G.ovId === 'end'; VO.round([MG.FOES[db.foe].id]);
  const lv = level(), seed = window.__seed || Math.floor(Math.random() * 1e9), rng = MG.rng(seed); G.run++; clearTimeout(G.sayT);
  G.rng = rng; const S = G.S = MG.deal(claims, lv, rng, { need: K.need, near: K.near, phrase: id => K.phrase(id, rng), foe: db.foe, first: db.last === 'lose' ? 1 : 0, stake: db.stake }), cups = MG.cups(db.low); S.cups = cups; S.skill = MG.dull(S.skill, cups);
  Object.assign(G, { busy: false, phase: 'hand', sel: null, fl: null, glow: null, shk: null, tries: 0, peek: S.R.peek, peeked: {}, log: [], res: {}, mood: '', booked: false, slot: Array(14).fill(null), aid: {}, fresh: {}, pk: [0, 0] });
  S.floor.forEach(c => { G.slot[spare()] = [c]; });
  S.ids.forEach(id => { G.aid[id] = K.aid(id, lv); const f = K.by[id].ph[S.ph[id]]; if (K.fresh(id, S.ph[id])) G.fresh[id] = f.book !== K.by[id].ph[0].book ? 2 : 1; });      // 처음 나온 구절은 그 원문 패에(책이 바뀌었으면 책 패에도) 그림이 붙는다
  save(); ST.begin('matgo', { mode: K.LEVEL[lv], name: foe().name, n: db.foe + 1, level: K.LEVEL[lv] });
  shell(); shut(); $('#scrTitle').hidden = true; $('#scrGame').hidden = false; render(); PD.ctx = null; PD.sync(); JU.rush = false; JU.play('deal'); JU.feel('deal'); if (again) VO.say(0, 'more', { p: .6 }); VO.then(S.turn, 'open');
  $$('#aHand .hc').forEach((e, i) => JU.enter(e, { y: 46, ms: 240, delay: 80 + i * 38 })); $$('#aFloor .hc').forEach((e, i) => JU.enter(e, { y: -40, ms: 220, delay: i * 24 }));
  $('#aSheet').innerHTML = `<div class="tip"><b>이번 판의 편</b>${S.use.map(k => K.CAMP[k]).map(p => `<span class="cp" style="--c:${p.col}">${rb(p.han, p.ko)}<small>${p.topic} 세 학설</small></span>`).join('')}${S.stake > 1 ? `<p class="stk2">지난 판이 나가리라 이번 판은 <b>×${S.stake}</b></p>` : ''}${cups ? `<p class="stk2">내리 ${db.low}판을 져서 ${foe().name}${HN.pp(foe().name, '이', '가')} <b>${cups > 1 ? '두 잔' : '한잔'}</b> 했습니다. 패를 덜 알아봅니다.</p>` : ''}<p>${lv < 3 ? '같은 학설의 <b>물건 · 이름 · 원문 · 책</b>끼리 먹으세요. 먹으면 여기에 그 학설 한 장이 펼쳐집니다.' : '먹은 학설은 여기에 펼쳐집니다.'}</p></div>`;
  $('#aLog').innerHTML = ''; say(cups ? 'cup' : 'hi'); if (S.turn === 1) oppTurn(); else hint();
}
function shell() {
  $('#scrGame').innerHTML = `<div class="aw"><header class="ah"><button class="mini" data-act="quit" data-k="quit">그만</button><b class="nm">학설 맞고</b><span class="tn">${K.LEVEL[G.S.tier]}</span><span class="tn gd">점당 ${foe().unit}냥</span>${G.S.stake > 1 ? `<span class="tn rd">×${G.S.stake}</span>` : ''}${G.S.cups ? `<span class="tn cup"><s>상대가 </s>${G.S.cups > 1 ? '두 잔' : '한잔'}<s> 함</s></span>` : ''}<span id="aMis"></span><span class="sp"></span><button class="mini" data-act="book" data-k="book">학설첩<kbd class="padonly">+</kbd></button><button class="mini" data-act="how" data-k="how">놀이법<kbd class="padonly">−</kbd></button><button class="mini snd" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></header>
  <main><div id="aOpp" class="side"></div><div id="aTable"><div class="lf"><div id="aStock"></div><div id="aFlip"></div></div><div id="aFloor"></div><div id="aSay" aria-live="polite"></div><div id="aBan" aria-hidden="true"></div></div><p id="aMsg" aria-live="polite"></p><div id="aMe" class="side"></div><div id="aHand" class="hand"></div><div id="aActs" class="acts"></div></main>
  <aside><div id="aSheet"></div><div id="aLog"></div></aside></div>`;
}
function hint() {
  const S = G.S; if (!S || S.turn !== 0 || S.over || G.busy) return;
  if (G.shk) { msg('같은 학설 석 장을 고르세요.', '바닥에 넷째 장이 있으면 그 패를 짚어 폭탄'); return; }
  if (G.phase === 'flip') { const id = S.cards[G.fl].id; msg('뒤집은 패의 짝을 바닥에서 짚으세요.', aidOf(G.fl) || G.peeked[id] ? K.say(K.by[id]) : ''); return; }
  if (!G.sel) {
    const t = S.R.tell ? MG.triples(S, 0)[0] : null;
    if (t) { msg(t.four ? '폭탄을 낼 수 있습니다.' : '같은 학설 석 장이 모였습니다. 흔들면 두 배입니다.', S.R.tell === 2 ? `${K.name(K.by[t.id])} · ${esc(K.by[t.id].tag)}` : '어느 학설인지 찾아보세요.'); return; }
    msg('낼 패를 고르세요.', S.tier < 3 ? '고르면 외우는 문장이 보입니다.' : ''); return;
  }
  const id = S.cards[G.sel].id; msg('바닥에서 같은 학설을 짚으세요.', aidOf(G.sel) || G.peeked[id] ? K.say(K.by[id]) : '');
}
function tapHand(b) {
  if (!mineNow() || G.phase !== 'hand') return; const c = b.dataset.c;
  if (G.shk) { const i = G.shk.indexOf(c); if (i >= 0) G.shk.splice(i, 1); else { if (G.shk.length > 2) G.shk.shift(); G.shk.push(c); } } else { G.sel = G.sel === c ? null : c; G.tries = 0; G.glow = null; }
  JU.play('pick'); JU.feel('pick', { on: b }); paint(null, 120); hint();
}
function tapFloor(b) {
  if (!mineNow()) return; const t = b.dataset.c, S = G.S;
  if (G.shk) { if (G.shk.length === 3) shakeNow(t); else msg('먼저 손에서 석 장을 고르세요.'); return; }
  const c = G.phase === 'flip' ? G.fl : G.sel; if (!c) { const id = S.cards[t].id; msg('먼저 손패를 고르세요.', aidOf(t) ? K.say(K.by[id]) : ''); return; }
  if (S.cards[t].id === S.cards[c].id) right(c, t); else wrong(c, t);
}
// 맞는 짝을 짚었다. 첫 손에 맞혔을 때만 아는 것으로 적는다
function right(c, t) {
  const S = G.S, id = S.cards[c].id, aided = !!(aidOf(c) || aidOf(t) || G.peeked[id] || G.booked), txt = [c, t].some(x => /text|book/.test(S.cards[x].k));
  if (!G.tries) { K.rec(id, true, aided, txt ? S.ph[id] : undefined); if (G.res[id] !== 'no') G.res[id] = aided && G.res[id] !== 'ok' ? 'aid' : 'ok'; S.stat.ok++; ST.ask({ right: [stK(id)], hint: aided, q: cardName(c), a: cardName(t) }); }
  G.booked = false; JU.play('chime', { g: .14, f: JU.note(6 + Math.min(6, S.piles[0].length / 3)), at: .16 });
  if (G.phase === 'flip') flipDone(t); else mine(c, t);
}
function wrong(c, t) {
  const S = G.S, a = S.cards[c].id, z = S.cards[t].id; if (!G.tries) { S.stat.no++; ST.ask({ wrong: [stK(a)], q: cardName(c), a: cardName(t) }); } G.tries++; K.rec(a, false); G.res[a] = 'no'; G.aid[a] = 2; if (G.aid[z] < 2) G.aid[z] = 2;
  JU.play('miss'); JU.feel('wrong', { on: at(t) }); shows([a, z]); VO.say(0, 'oops', { p: .35 }); const left = G.tries <= S.R.retry; paint(null, 100); JU.shake(at(t), { power: 7 });
  msg('다른 학설입니다.', `낸 패는 ${K.short(a)}, 짚은 패는 ${K.short(z)}. ${left ? narrow() ? '다시 짚으세요.' : '오른쪽을 보고 다시 짚으세요.' : '이번에는 바닥에 놓입니다.'}`);
  if (!left) { G.busy = true; acts(); W(1300).then(() => { if (G.phase === 'flip') flipDone(null); else mine(c, null); }); }
}
function putDown() {
  if (!mineNow() || G.shk) return; const S = G.S, c = G.phase === 'flip' ? G.fl : G.sel; if (!c) return; const m = MG.mates(S, c), id = S.cards[c].id;
  if (m.length) {
    if (S.R.retry > 1) { G.glow = m; G.tries++; JU.play('rim', { g: .3 }); JU.feel('missed'); paint(null, 100); msg('짝이 있습니다. 빛나는 패를 짚으세요.', K.say(K.by[id])); return; }
    S.stat.miss++; K.rec(id, false); G.res[id] = 'no'; G.aid[id] = 2; ST.ask({ wrong: [stK(id)], q: cardName(c), a: '짝 없음' }); shows([id]); log(0, `놓친 짝: ${K.short(id)}`, 'bad'); JU.play('miss'); JU.feel('missed'); VO.say(0, 'oops', { p: .6 });
  }
  if (G.phase === 'flip') flipDone(null); else mine(c, null);
}
function peek() { const S = G.S; if (!mineNow() || !G.peek) return; const c = G.phase === 'flip' ? G.fl : G.sel; if (!c) return; const id = S.cards[c].id; if (aidOf(c) || G.peeked[id]) return; G.peek--; G.peeked[id] = true; ST.hint('귀띔'); JU.play('bell', { g: .12 }); JU.feel('tap'); render(); hint(); }
// 손패 한 장을 내리친다
async function hit(p, c, to, from) {
  const k = to ? (p ? .55 : 1) : p ? .3 : .55; place(c, to); paint(from, to ? 230 : 210, { slam: [c] }); JU.play('slap', { at: .15, g: .5 + k * .5, rate: to ? 1 : .94 }); JU.feel(p ? 'opp' : 'slap', { at: .15, on: at(c) }); await W(150); land(c, k); await W(p ? 210 : 150);
}
async function mine(c, to) { G.busy = true; G.sel = null; G.glow = null; G.tries = 0; G.st = MG.put(G.S, 0, c, to); await hit(0, c, to); await flip(0); }
async function flip(p) {
  const S = G.S; if (!S.stock.length) return settle(p, null, null); const s = MG.flip(S); G.fl = s; paint({ [s]: '#aStock .back' }, 260, { spin: s }); JU.play('turn'); JU.feel('flip', { k: p ? .5 : 1 }); await W(p ? 420 : 300);
  const st = G.st, same = st.c && S.cards[s].id === S.cards[st.c].id && st.to, m = MG.mates(S, s);
  if (same) { await hit(p, s, st.c); return settle(p, s, null); }
  if (p === 1) { const t = MG.aiFlip(S, 1, s, S.skill, G.rng, foe()); await hit(1, s, t); return settle(1, s, t); }
  if (!m.length && S.R.retry > 1) { await hit(0, s, null); return settle(0, s, null); }
  G.phase = 'flip'; G.busy = false; G.tries = 0; JU.rush = false; render(); hint(); PD.sync();
}
async function flipDone(t) { const s = G.fl; G.busy = true; G.phase = 'hand'; G.glow = null; G.tries = 0; await hit(0, s, t); settle(0, s, t); }
async function settle(p, s, sto) {
  const S = G.S, had = MG.missionOf(S), b4 = tally(p), was = b4.pt, r = MG.settle(S, G.st, s, sto), ids = uniq(r.got.map(c => S.cards[c].id)); G.fl = null; G.mood = '';
  G.slot = G.slot.map(x => { const y = (x || []).filter(c => S.floor.includes(c)); return y.length ? y : null; });
  const ev = r.ev, pt = MG.score(S, p).pt, big = ev.length || pt - was >= 3;
  if (ev.length) { const e = ev[0], own = p === 0 || e === 'ppuk'; JU.play(own ? EV[e][2] : e === 'bomb' ? 'oppBomb' : 'oppBig'); JU.feel(p === 0 ? EV[e][2] : e === 'ppuk' ? 'oppPpeok' : e === 'bomb' ? 'oppBomb' : 'oppBig'); if (e === 'bomb') { JU.flash('#ffcf6b', { a: .4 }); JU.shake($('#aTable'), { power: 14, ms: 460, n: 11 }); } }
  if (r.got.length) {
    if (!ev.length) { JU.play(p ? 'take' : pt > was ? 'big' : 'take', { g: p ? .3 : .5 }); JU.feel(p ? 'oppTake' : pt > was ? 'big' : 'take'); } G.mood = big ? (p ? 'op' : 'me') : ''; paint(null, 340); if (p === 0) shows(ids);
    log(p, `<b>${WHO(p)}</b> ${ids.map(K.short).join(', ')}`);
  } else paint(null, 100);
  shout(p, r, b4, tally(p));
  await W(240);
  for (const e of ev) { const n = r.stole.length; log(p, `<b>${EV[e][0].replace('!', '')}</b>${e === 'ppuk' ? '' : n ? ` · 피 ${n}장 뺏음` : ''}`, e === 'ppuk' ? 'bad' : 'ev'); if (p === 1 || e === 'ppuk') say(e === 'ppuk' ? (p ? 'ppuk' : 'take') : e === 'bomb' ? 'bomb' : 'take'); else say('hurt'); await banner(EV[e][0], [EV[e][1], e !== 'ppuk' && n ? `피 ${n}장 뺏음` : ''].filter(Boolean).join(' · '), e === 'ppuk' ? '#5b4a78' : p ? '#4a6b2f' : '#c8372d', e === 'bomb'); }
  if (p === 1 && r.stole.length) { JU.play('robbed'); JU.feel('robbed'); }
  if (had === 'on' && MG.missionOf(S) === 'yes') { JU.play('go', { n: 3 }); JU.feel('go3'); VO.say(0, 'mission'); log(0, '<b>미션 완성</b> · 이기면 ×2', 'ev'); await banner('미션!', '이기면 두 배', '#8a5a00', true); }
  await W(p ? 220 : 120);
  if (MG.canStop(S, p)) return goStop(p); next(p);
}
function next(p) {
  const S = G.S; if (S.over) return; const q = MG.next(S, p); if (q < 0) return endRound(-1); S.turn = q; G.phase = 'hand'; G.sel = null; G.shk = null; G.booked = false;
  if (q === 1) { G.busy = true; render(); oppTurn(); return; }
  if (!S.hands[0].length) { G.busy = true; render(); msg('손패가 없어 뒤집기만 합니다.'); W(320).then(() => { G.st = MG.pass(S, 0); flip(0); }); return; }
  G.busy = false; JU.rush = false; render(); hint(); PD.sync();
}
async function oppTurn() {
  const S = G.S, f = foe(), hand = '#aOpp .who'; G.busy = true; msg(`${f.name} 차례입니다.`); render(); await W(480);
  if (!S.hands[1].length) { G.st = MG.pass(S, 1); return flip(1); }
  const t = MG.aiShake(S, 1, S.skill, G.rng);
  if (t) {
    const r = MG.shake(S, 1, t.cards, t.four);
    if (r.bomb) { G.st = r.st; t.cards.forEach(c => place(c, t.four)); paint(Object.fromEntries(t.cards.map(c => [c, hand])), 280, { slam: t.cards }); JU.play('oppBomb'); JU.feel('oppBomb'); VO.say(1, 'bomb'); await W(420); return flip(1); }
    if (r.ok) { JU.play('shake'); JU.feel('oppBig'); VO.say(1, 'shake'); say('shake'); log(1, `<b>흔들기</b> ${K.short(t.id)}`, 'ev'); render(); await banner('흔들기!', `${f.name} · 이기면 두 배`, '#4a6b2f'); }
  }
  const mv = MG.ai(S, 1, S.skill, G.rng, S.cups ? { ...f, wit: f.wit * (1 - MG.EASE.wit * S.cups) } : f); G.st = MG.put(S, 1, mv.c, mv.to); await hit(1, mv.c, mv.to, { [mv.c]: hand }); await W(120); await flip(1);
}

// ---------- 흔들기 · 폭탄 ----------
function shakeMode() {
  const S = G.S; if (!mineNow() || G.phase !== 'hand' || S.hands[0].length < 3) return;
  if (G.shk) { if (G.shk.length === 3) shakeNow(null); return; }
  G.sel = null; G.glow = null; const t = S.R.tell === 2 ? MG.triples(S, 0)[0] : null; G.shk = t ? t.cards.slice() : []; if (t && t.four) G.glow = [t.four]; JU.play('pick'); JU.feel('pick'); paint(null, 120); hint();
  if (t) msg(t.four ? '바닥의 넷째 장을 짚으면 폭탄입니다.' : '「석 장 흔들기」를 누르세요.', K.say(K.by[t.id])); else if (S.R.tell && !MG.triples(S, 0).length) msg('지금은 같은 학설 석 장이 없습니다.', '그만두고 한 장을 내세요.');
}
function shakeQuit() { if (!G.shk) return; G.shk = null; G.glow = null; JU.play('pick'); render(); hint(); PD.sync(); }
async function shakeNow(to) {
  const S = G.S, cs = G.shk.slice(), r = MG.shake(S, 0, cs, to), ids = cs.map(c => S.cards[c].id);
  if (!r.ok) {
    if (r.again) { G.shk = null; msg('이미 흔든 석 장입니다.', '바닥에 넷째 장이 나오면 폭탄을 낼 수 있습니다.'); render(); return; }
    const odd = cs.every((c, i) => ids[i] === ids[0]) ? [S.cards[to].id] : uniq(ids).length === 3 ? uniq(ids) : uniq(ids).filter(id => ids.filter(x => x === id).length === 1);      // 섞여 든 학설만 틀린 것으로 적는다
    odd.forEach(id => { K.rec(id, false); G.res[id] = 'no'; G.aid[id] = 2; }); S.stat.no++; ST.ask({ wrong: odd.map(stK), q: to ? '폭탄' : '흔들기', a: cs.concat(to || []).map(cardName).join(' · ') });
    G.shk = null; G.glow = null; JU.play('shakeNo'); JU.feel('shakeNo'); VO.say(0, 'shakeno'); shows(uniq(ids.concat(to ? S.cards[to].id : []))); render(); log(0, `<b>헛흔들기</b>${S.R.fine ? ' · −1점' : ''}`, 'bad'); msg('한 학설이 아닙니다.', `섞인 것: ${odd.map(K.short).join(', ')}`); PD.sync(); return;
  }
  const id = r.id, aided = G.aid[id] > 0 || S.R.tell === 2; K.rec(id, true, aided); G.res[id] = G.res[id] === 'no' ? 'no' : aided ? 'aid' : 'ok'; S.stat.ok++; ST.ask({ right: [stK(id)], hint: aided, q: r.bomb ? '폭탄' : '흔들기', a: cs.map(cardName).join(' · ') });
  G.shk = null; G.glow = null; shows([id]);
  if (r.bomb) { G.busy = true; G.st = r.st; cs.forEach(c => place(c, to)); paint(null, 300, { slam: cs }); JU.play('bomb', { at: .06 }); JU.feel('bomb', { at: .06 }); VO.say(0, 'bomb'); await W(230); land(cs[2], 1.6, '#ffcf6b'); JU.flash('#ffcf6b', { a: .3 }); await W(420); return flip(0); }
  JU.play('shake'); JU.feel('shake'); VO.say(0, 'shake'); JU.shake($('#aHand'), { power: 9, ms: 420, n: 11 }); log(0, `<b>흔들기</b> ${K.short(id)}`, 'ev'); G.busy = true; render(); await banner('흔들기!', '이기면 두 배', '#c8372d'); G.busy = false; render(); hint(); PD.sync();
}
async function passTurn() { const S = G.S; if (!mineNow() || G.phase !== 'hand' || !S.free[0]) return; G.busy = true; G.sel = null; G.shk = null; G.st = MG.pass(S, 0); render(); await flip(0); }

// ---------- 고 · 스톱 · 판의 끝 ----------
const jok = l => l.k === 'dan' ? `${rb(K.CAMP[l.camp].han, K.CAMP[l.camp].ko)} 단 <b>${l.pt}</b>` : `${l.name} <b>${l.pt}</b>`;
const chips = f => `<div class="chips">${f.list.map(l => `<span>${jok(l)}</span>`).join('')}${f.go ? `<span>${f.go}고 <b>+${f.go}</b></span>` : ''}${f.x.map(x => `<span class="x">${x}</span>`).join('')}</div>`;
async function goStop(p) {
  const S = G.S, left = S.hands[p].length + S.free[p], f = foe();
  if (p === 1) { if (left && MG.aiGo(S, 1, G.rng, f)) { MG.go(S, 1); JU.play('go', { n: S.goes[1] }); JU.feel('oppGo'); VO.say(1, 'go', { n: S.goes[1] }); say('go'); log(1, `<b>${S.goes[1]}고</b>`, 'ev'); render(); await banner(`${S.goes[1]}고!`, f.name, '#4a6b2f'); return next(1); } if (left) VO.say(1, 'stop'); return endRound(1); }
  if (!left) return endRound(0);
  const now = MG.final(S, 0), his = MG.score(S, 1).pt, n = S.goes[0] + 1; G.phase = 'go'; G.busy = false; JU.rush = false; JU.play('knock'); JU.feel('ask'); VO.then(1, 'ask');
  open('gostop', `<h2>고? 스톱?</h2>${chips(now)}<p class="sum">지금 멈추면 <b>${now.total}점</b> ${nyang(Math.min(now.total * f.unit, db.left[S.foe]))}</p><p>${f.name}은(는) ${his}점, 내 손패는 ${S.hands[0].length}장 남았습니다.</p><div class="foot"><button class="btn big" data-act="stop" data-k="stop">스톱</button><button class="btn" data-act="go" data-k="go">${n}고 <small>${n < 3 ? '+1점' : `+1점 · ×${Math.pow(2, n - 2)}`}</small></button></div>`.replace('은(는)', HN.pp(f.name, '은', '는')), { close: false });
}
async function goOn() { const S = G.S; if (G.phase !== 'go') return; shut(); G.phase = 'hand'; MG.go(S, 0); G.busy = true; const n = S.goes[0]; JU.play('go', { n }); JU.feel(n >= 3 ? 'go3' : 'go'); VO.say(0, 'go', { n }); log(0, `<b>${n}고</b>`, 'ev'); render(); await banner(`${n}고!`, n >= 3 ? `이기면 ×${Math.pow(2, n - 2)}` : '한 점 더', '#c8372d', n >= 3); next(0); }
const halt = () => { if (G.phase !== 'go') return; VO.say(0, 'stop'); endRound(0); };
// 끝난 판의 추임새: 이긴 쪽이 박(없으면 났다)을, 이어서 진 쪽이 한마디. 주머니를 다 털었으면 그 말로
function shoutEnd(w, fin, bust) {
  if (w < 0) { VO.then(Math.random() < .5 ? 0 : 1, 'nagari'); return; }
  const bak = [['광박', 'gwangbak'], ['피박', 'pibak'], ['고박', 'gobak']].filter(b => fin.x.some(x => x.startsWith(b[0]))).slice(0, 2);
  if (bak.length) bak.forEach(b => VO.then(w, b[1])); else VO.then(w, 'win'); if (bust) VO.then(0, 'bust'); else VO.then(1 - w, 'lose');
}
// w 0 내가 남 · 1 상대가 남 · -1 나가리
async function endRound(w = 0) {
  const S = G.S; if (S.over && G.ovId === 'end') return; shut(); G.run++; S.over = true; S.win = w; G.phase = 'over'; G.busy = true; G.sel = null; G.shk = null; JU.rush = false;
  const f = foe(), fin = w >= 0 ? MG.final(S, w) : null, pay = MG.pay(w, fin ? fin.total : 0, S.foe, db.coin, db.left[S.foe]), was = db.coin, had = db.left[S.foe], first = pay.bust && !db.beat[S.foe];
  db.n++; db.coin = pay.mine; db.left[S.foe] = pay.left; db.last = w === 0 ? 'win' : w === 1 ? 'lose' : 'draw'; db.low = w === 0 ? 0 : (db.low || 0) + (w === 1 ? 1 : 0); db.stake = w < 0 ? Math.min(8, S.stake * 2) : 1; if (w === 0) { db.win++; db.best = Math.max(db.best, fin.total); }
  if (pay.bust) { db.beat[S.foe]++; db.left[S.foe] = f.purse; }
  const n = S.stat.ok + S.stat.no + S.stat.miss, rate = S.stat.ok / Math.max(1, n), lv0 = db.lv; if (db.lvMode === 'auto') { const z = MG.fit(db.lv, db.run, rate, n); db.lv = z.lv; db.run = z.run; }
  save(); ST.end(w === 0 ? 'clear' : w === 1 ? 'loss' : 'draw', { points: w === 0 ? fin.total : 0 });
  G.mood = w === 0 ? 'me' : w === 1 ? 'op' : ''; const bak = fin && fin.x.some(x => /박/.test(x)); render(); JU.play(w === 0 ? (bak ? 'bak' : 'win') : w === 1 ? (bak ? 'bakMe' : 'lose') : 'knock'); JU.feel(w === 0 ? (bak ? 'bak' : 'win') : w === 1 ? (bak ? 'bakMe' : 'lose') : 'ask'); say(w === 0 ? (pay.bust ? 'bust' : 'lose') : w === 1 ? 'win' : ''); shoutEnd(w, fin, pay.bust);
  if (w === 0) { const e = $('#aOpp .who'), m = JU.mid(e); JU.burst(m.x, m.y, { n: 34, shape: 'coin', colors: ['#e8b84a', '#c98f2a', '#f6d98a'], size: 8, speed: 620, life: 1100, grav: 1200, angle: Math.PI / 2, spread: 2.4 }); }
  await W(w < 0 ? 400 : 820);
  const ids = S.ids, no = ids.filter(id => G.res[id] === 'no'), yes = ids.filter(id => G.res[id] === 'ok' || G.res[id] === 'aid'), next = pay.bust && S.foe < MG.FOES.length - 1 ? S.foe + 1 : -1;
  const lvSay = db.lvMode !== 'auto' ? '' : db.lv > lv0 ? `두 판 잇달아 잘 맞혀 다음 판은 「${K.LEVEL[db.lv]}」입니다.` : db.lv < lv0 ? `다음 판은 한 단 내려 「${K.LEVEL[db.lv]}」입니다.` : '';
  open('end', `<div class="eh">${sprite(1, w === 0 ? 'down' : w === 1 ? 'up' : '')}<div><h2>${w === 0 ? `이겼습니다. ${fin.total}점` : w === 1 ? `${f.name}${HN.pp(f.name, '이', '가')} ${fin.total}점으로 났습니다` : '나가리. 아무도 못 났습니다'}</h2>${fin ? chips(fin) : '<p>다음 판은 ×' + db.stake + '</p>'}</div></div>
    <div class="pays"><span><i>내 엽전</i><b id="eCoin">${was}</b><small>냥</small></span><span class="ar">${w === 0 ? '←' : w === 1 ? '→' : '·'}<small>${pay.want ? Math.abs(pay.got) + '냥' : ''}</small></span><span><i>${f.name}의 주머니</i><b id="eLeft">${had}</b><small>/${f.purse}냥</small><span class="pb"><u id="eBar" style="width:${had / f.purse * 100}%"></u></span></span>${pay.bust ? '<span class="seal" id="eSeal">다 털음</span>' : ''}</div>
    ${pay.bust ? `<p class="won">${first && next > 0 ? `<b>${MG.FOES[next].name}</b>${HN.pp(MG.FOES[next].name, '이', '가')} 기다립니다. 점당 ${MG.FOES[next].unit}냥.` : S.foe === MG.FOES.length - 1 ? '다섯 주머니를 모두 털었습니다. <b>장원</b>입니다.' : `${f.name}${HN.pp(f.name, '은', '는')} 주머니를 채워 다시 옵니다.`}</p>` : ''}${pay.alms ? `<p class="won">주머니가 비어 개평 ${pay.alms}냥을 받았습니다.</p>` : ''}${lvSay ? `<p class="won">${lvSay}</p>` : ''}
    ${no.length ? `<h3>다시 볼 학설 ${no.length}<small class="fn">다음에는 그림이 붙어서 나옵니다</small></h3><div class="grid2">${no.map(id => K.sheet(id, { cls: 'sm', i: S.ph[id] })).join('')}</div>` : S.stat.ok ? '<h3>틀린 학설이 없습니다</h3>' : ''}
    <p class="fn">맞춘 짝 ${S.stat.ok} · 다른 학설을 짚음 ${S.stat.no}${S.stat.miss ? ` · 놓친 짝 ${S.stat.miss}` : ''}</p>${yes.length ? `<div class="got">${yes.map(id => `<span>${icon(K.by[id].ic)}${rb(K.by[id].who.han, K.by[id].who.ko)}</span>`).join('')}</div>` : ''}
    <div class="foot"><button class="btn big" data-act="start" data-foe="${first && next > 0 ? next : S.foe}" data-k="again">${first && next > 0 ? MG.FOES[next].name.split(' ')[0] + '에게 가기' : '한 판 더'}</button><button class="btn" data-act="title" data-k="title">상대 고르기</button></div>`, { close: false, cls: 'wide' });
  const run = G.run; await JU.wait(260); if (run !== G.run || G.ovId !== 'end') return; const bar = $('#eBar'); if (bar) bar.style.width = (pay.bust ? 0 : pay.left / f.purse * 100) + '%';
  if ($('#eCoin')) JU.count($('#eCoin'), was, pay.mine, { ms: 700, sfx: 'coin', g: .1 }); if ($('#eLeft')) await JU.count($('#eLeft'), had, pay.bust ? 0 : pay.left, { ms: 700, sfx: 'tick', g: .04 });
  if (pay.bust && run === G.run && $('#eSeal')) { $('#eSeal').classList.add('on'); JU.slam($('#eSeal'), { from: 3, ms: 260, rot: -9 }); JU.bang($('#eSeal'), { n: 26 }); }
}

// ---------- 첫 화면 ----------
const LVSAY = { auto: () => `지금은 「${K.LEVEL[db.lv]}」입니다. 두 판 잇달아 잘 맞히면 한 단 오르고, 많이 틀리면 한 단 내립니다.`, 1: () => '패마다 물건 그림이 붙어 있어 그림만 맞추면 됩니다. 틀려도 다시 짚습니다. 손패 일곱 장, 5점부터.', 2: () => '그림을 떼고, 고르면 외우는 문장이 보입니다. 틀려도 다시 짚습니다. 손패 일곱 장, 5점부터.', 3: () => '이름 · 원문 · 책만 보입니다. 다시 짚기 한 번, 귀띔 세 번. 손패 열 장, 7점부터.', 4: () => '헷갈리는 학설끼리 모여 나옵니다. 다시 짚기와 귀띔이 없습니다. 손패 열 장, 7점부터.' };
function title() {
  if (G.S && !G.S.over) ST.end('quit'); G.run++; G.S = null; G.busy = false; clearTimeout(G.sayT); VO.stop(); shut(); $('#scrGame').hidden = true; $('#scrGame').innerHTML = ''; $('#scrTitle').hidden = false; draw(); PD.ctx = null; PD.sync();
}
function draw() {
  if (!isOpen(db.foe)) db.foe = 0; const f = MG.FOES[db.foe], met = K.claims.filter(c => !K.isNew(c.id)).length, solo = K.claims.filter(c => { const r = K.know(c.id); return r[0] > 0 && r[3]; }).length;
  $('#mine').innerHTML = `${FACE('me', db.last === 'win' ? 'up' : '')}<span><i>내 엽전</i><b>${db.coin}<small>냥</small></b><i>${db.n ? `${db.n}판 ${db.win}승${db.best ? ` · 최고 ${db.best}점` : ''}` : '첫 판입니다'}</i></span>`;
  $('#foes').innerHTML = MG.FOES.map((x, i) => { const op = isOpen(i), left = db.left[i]; return `<button class="foe${i === db.foe ? ' on' : ''}${op ? '' : ' shut'}" data-act="foe" data-foe="${i}" data-k="foe${i}"${op ? '' : ' disabled'}>${op ? FACE(x.id, i === db.foe ? '' : '') : `<span class="fc shade">${FACE(x.id, '', '')}</span>`}<b>${x.name}</b><i class="un">점당 ${x.unit}냥</i>${op ? `<span class="pb"><u style="width:${left / x.purse * 100}%"></u></span><i class="lf2">주머니 ${left}/${x.purse}</i><span class="sy">${x.say}</span>` : `<span class="lk">${MG.FOES[i - 1].name}의 주머니를 털면 열립니다</span>`}${db.beat[i] ? `<span class="seal on">털음${db.beat[i] > 1 ? ' ' + db.beat[i] : ''}</span>` : ''}</button>`; }).join('');
  $('#lvRow').innerHTML = `<span class="lab">난이도</span>` + [['auto', '맞춤'], [1, '입문'], [2, '쉬움'], [3, '보통'], [4, '어려움']].map(([v, n]) => `<button class="pill${String(db.lvMode) === String(v) ? ' on' : ''}" data-act="lv" data-lv="${v}" data-k="lv${v}">${n}</button>`).join('');
  $('#lvNote').textContent = LVSAY[db.lvMode](); $('#btnStart').innerHTML = `${f.name}${HN.pp(f.name, '과', '와')} 한 판${db.stake > 1 ? ` <small>지난 판 나가리 ×${db.stake}</small>` : ''}`;
  $$('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('#btnVoice').textContent = db.voice ? '추임새 켬' : '추임새 끔'; $('#btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; VO.seat([f.id]); $('#optNote').textContent = `이어 본 학설 ${met} / ${K.claims.length} · 도움 없이 이은 학설 ${solo}`;
}
function padNote(st) {
  const el = $('#padNote'); if (!el) return;
  el.innerHTML = st.on ? `${esc(st.name)} · ${st.flip ? '아래가 A, 오른쪽이 B' : '오른쪽이 A, 아래가 B'} · A 고르기 · B 되돌리기 · Y 짝 없음 · X 흔들기 · L 귀띔` : st.blocked ? '' : '컨트롤러를 잇고 아무 단추나 누르면 바로 됩니다. 자판은 숫자로 손패, Space 짝 없음, S 흔들기.';
}

// ---------- 창 ----------
function open(id, html, o = {}) { G.ovId = id; G.ovShut = o.close !== false; const b = $('#ovBody'); b.className = 'panel ' + (o.cls || ''); b.innerHTML = html; $('#ov').hidden = false; b.scrollTop = 0; JU.enter(b, { y: 18, ms: 200 }); if (G.ovShut) { JU.play('paper', { g: .2 }); JU.feel('page'); } PD.sync(); }
function shut() { $('#ov').hidden = true; G.ovId = ''; $('#ovBody').innerHTML = ''; PD.sync(); }
function toast(t, ms) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(G.tt); G.tt = setTimeout(() => e.classList.remove('on'), ms || 1800); }
function book(b) { if (G.S && !G.S.over && G.ovId !== 'book' && mineNow()) { G.booked = true; ST.hint('학설첩'); } open('book', K.book((b && b.dataset && b.dataset.t) || (G.ovId === 'book' ? G.bkAt : '') || 'sb'), { cls: 'wide' }); G.bkAt = (b && b.dataset && b.dataset.t) || G.bkAt || 'sb'; }
function how() {
  const lv = G.S ? G.S.tier : level(), R = MG.RULE[lv], id = 'mm-son', p = K.CAMP.mm, ex = (k, v, n, x) => `<span class="exi"><span class="hc k-${k} v-${v}" style="--cc:${p.col};--cd:${p.dark}">${faceOf({ id, k, v, ph: 0, bird: false, two: false }, 0, 0)}</span><b>${n}</b><i>${x}</i></span>`;
  open('how', `<h2>학설 맞고, 놀이법</h2><div class="exs">${ex('pic', 'yeol', '물건', '열끗')}${ex('name', 'tti', '이름', '띠')}${ex('text', 'pi', '원문', '피 · 금빛은 광')}${ex('book', 'pi', '책', '피 · 쌍피')}<p>이 넉 장이 한 학설, 화투로 치면 한 달입니다. 패 머리의 ${K.badge(K.by['sb-jo'])} ${K.badge(K.by['sc-dang'])} ${K.badge(K.by['mm-jo'])} 는 무엇에 대한 학설인지입니다. 같은 사람이라도 머리가 다르면 다른 학설입니다.</p></div>
  <ol class="how"><li>손패 하나를 고르고 바닥에서 <b>같은 학설</b>을 짚습니다. 없으면 「짝 없음」.</li><li>더미에서 한 장이 뒤집힙니다. 그 짝도 짚습니다.</li><li><b>${R.stop}점</b>이 되면 고 · 스톱을 고릅니다. 3고부터 두 배씩 붙습니다.</li><li>이긴 점수만큼 상대의 주머니에서 엽전을 받습니다. 다 털면 다음 상대가 열립니다.</li></ol>
  <div class="jt"><span><b>광</b>3장 ${R.light[3]}점, 4장 ${R.light[4]}점${R.light[5] ? `, 5장 ${R.light[5]}점` : ''}</span><span><b>단</b>같은 편 이름 셋 3점</span><span><b>고도리</b>「새」 붙은 물건 셋 5점</span><span><b>띠 · 열끗</b>${R.five}장부터 한 장에 1점</span><span><b>피</b>${R.pi}장부터 한 장에 1점 · 쌍피는 두 장</span><span><b>피 뺏기</b>쪽 · 따닥 · 쓸 · 뻑 먹기 · 폭탄</span><span><b>흔들기</b>손에 같은 학설 석 장 ×2${R.fine ? ' · 틀리면 −1점' : ''}</span><span><b>폭탄</b>석 장 + 바닥의 넷째 장</span><span><b>미션</b>그 학설 넉 장을 다 모으면 ×2</span><span><b>박</b>피 ${R.bak}장 밑 · 광 없음 · 고 부르고 짐 ×2</span></div>
  <p class="fn">처음 보는 학설과 지난번에 틀린 학설은 어느 난이도에서나 그림이 붙습니다. 몇 번 이은 학설은 다른 원문 구절로도 나옵니다.</p><div class="foot"><button class="btn big" data-act="close" data-k="ok">알겠습니다</button></div>`, { cls: 'wide' });
}

// ---------- 누르기 ----------
const ACT = {
  start: b => start(b.dataset.foe === undefined ? undefined : +b.dataset.foe), foe: b => { db.foe = +b.dataset.foe; save(); JU.play('pick'); JU.feel('tap', { on: b }); draw(); say2(b); PD.sync(); }, lv: b => { db.lvMode = b.dataset.lv === 'auto' ? 'auto' : +b.dataset.lv; save(); JU.play('pick'); JU.feel('tap', { on: b }); draw(); PD.sync(); },
  hand: tapHand, floor: tapFloor, fl: () => {}, put: putDown, shake: shakeMode, shno: shakeQuit, pass: passTurn, peek, stop: halt, go: goOn, how, book, close: shut, title,
  quit: () => { if (!ST.open()) return title(); open('quit', `<h2>판을 그만둘까요?</h2><p>엽전은 그대로 두고, 이 판은 통계에 「그만둠」으로 남습니다.</p><div class="foot"><button class="btn big" data-act="close" data-k="stay">이어 하기</button><button class="btn" data-act="title" data-k="leave">그만두기</button></div>`); },
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); if (db.sound) { JU.play('slap'); VO.wake(); } else VO.stop(); $$('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); }, voice: () => { db.voice = !db.voice; save(); if (db.voice) VO.hello(); else VO.stop(); draw(); PD.sync(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); if (db.buzz) JU.feel('slap'); draw(); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
};
function say2(b) { const f = MG.FOES[+b.dataset.foe], e = $(`.foe[data-foe="${b.dataset.foe}"] .fc`); JU.punch(e, { s: 1.12 }); toast(`「${LINE[f.id].hi}」`, 1400); }
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); const f = ACT[b.dataset.act]; if (f) f(b, e); });
document.addEventListener('pointerdown', () => { JU.unlock(); if (G.busy && G.S && !G.S.over) JU.rush = true; }, true);
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; JU.unlock();
  if (e.key === 'Escape') { if (!$('#ov').hidden) { if (G.ovShut) { e.preventDefault(); shut(); } } else if (G.shk) shakeQuit(); else if (G.sel && mineNow()) { G.sel = null; render(); hint(); } else if (G.S) ACT.quit(); return; }
  if (!$('#ov').hidden) { if (G.ovId === 'gostop') { if (e.key === 's' || e.key === 'S') halt(); else if (e.key === 'g' || e.key === 'G') goOn(); } return; }
  if (!G.S) return; const n = '1234567890'.indexOf(e.key);
  if (n >= 0) { const b = $$('#aHand .hc')[n]; if (b) tapHand(b); } else if (e.key === ' ') { e.preventDefault(); putDown(); } else if (e.key === 's' || e.key === 'S') shakeMode(); else if (e.key === 'h' || e.key === 'H') peek();
});
addEventListener('resize', () => { if (G.S && !$('#scrGame').hidden) render(); });

// ---------- 컨트롤러 ----------
const picking = () => !!(G.sel || G.phase === 'flip');
PD.init({
  root: () => !$('#ov').hidden ? $('#ovBody') : G.S ? $('#scrGame') : $('#scrTitle'),
  ctx: () => !$('#ov').hidden ? 'o' + G.ovId + (G.bkAt || '') : !G.S ? 't' : 'g' + G.run + (G.shk ? 's' : picking() ? 'f' : 'h'),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls.find(e => e.classList.contains('on')) || ls[0] : ctx === 't' ? $('#btnStart') : picking() ? ls.find(e => e.closest('#aFloor')) : ls.find(e => e.closest('#aHand')) || ls[0],
  zone: el => el.closest('#aFloor') ? 'floor' : el.closest('#aHand') ? 'hand' : el.closest('.ah') ? 'top' : el.closest('#aActs') ? 'act' : '',
  wrap: el => !!el.closest('#aHand'),
  scroll: () => !$('#ov').hidden ? $('#ovBody') : !G.S ? $('#scrTitle') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy && G.S && !G.S.over) JU.rush = true; },
  back: () => { if (!$('#ov').hidden) return G.ovId === 'end' ? null : G.ovShut ? shut : PD.wait; if (!G.S) return null; if (G.shk) return shakeQuit; if (G.sel && !G.busy) return () => { G.sel = null; JU.play('pick'); render(); hint(); PD.sync(); }; return G.busy && !G.S.over ? PD.wait : null; },
  on: { y: () => { if ($('#ov').hidden) putDown(); }, x: () => { if ($('#ov').hidden) shakeMode(); }, l: () => { if ($('#ov').hidden) peek(); }, zl: () => { if ($('#ov').hidden) peek(); },
    plus: () => { if ($('#ov').hidden) book(); else if (G.ovId === 'book') shut(); }, minus: () => { if ($('#ov').hidden) how(); else if (G.ovId === 'how') shut(); } },
});

// ---------- 시작 ----------
JU.muted = !db.sound; JU.still = !db.buzz; if (JU.fast) document.documentElement.classList.add('fast');
DS.init({ audio: () => JU.A && JU.A.ctx }); VO.init({ dir: '../kit/voice/', ctx: () => JU.A && JU.A.ctx, on: () => db.sound && db.voice, dry: JU.fast });
title();
ST.ready.then(() => ST.all()).then(rows => { K.readPast(rows); });
window.MATGO = { G, db, MG, K, start, endRound, title };
