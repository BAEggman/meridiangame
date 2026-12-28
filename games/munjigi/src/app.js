/* 문과 문지기 — 화면 · 소리 · 조작. 규칙은 core.js(MJ), 그림은 icons.js(IC · GUARD), 손맛과 소리는 kit/juice.js(JU), 컨트롤러는 kit/pad.js(PD). */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = MJ.load(DATA), R = MJ.RULE;
const KEY = 'munjigi.v1';
let db = { sound: true, buzz: true, aBelow: false, lvMode: 'auto', lv: {}, pal: {}, f: {}, mask: {} };
const G = { S: null, run: false, busy: false, ended: false, ovId: '', ovDone: null, peek: [], since: 0, hush: false, say: 0, beat: 0, beatAt: 0, tab: '' };
const Q = new URLSearchParams(location.search);
const hot = window.claude && window.claude.hot;
const RED = '#c8402f', JADE = '#2f9c80', LAMP = ['#ffe9b8', '#ffcf6b', '#d9a441'];
const NTH = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째'];
const PAL = D.topics.map(t => t.id).concat('all');
const MAX = R.gates * 3;

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db);
  delete db.fade;                                          // 예전의 「뜻 · 물건」 단추. 지금은 난이도가 정한다
  if (db.lvMode !== 'auto' && !(db.lvMode >= 1 && db.lvMode <= MJ.TOP)) db.lvMode = 'auto'; if (!db.lv || typeof db.lv !== 'object') db.lv = {};
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// 받침에 따라 조사를 고른다(읽기를 받는다)
const pp = (ko, a, b) => { const r = String(ko).replace(/[^가-힣]/g, ''); return r && (r.charCodeAt(r.length - 1) - 0xAC00) % 28 > 0 ? a : b; };
const anim = (el, fr, o) => { if (!el || !el.animate || JU.fast) return null; try { return el.animate(fr, o); } catch (e) { return null; } };

// ---------- 한자와 독음 ----------
// 이 놀이의 한자는 모두 cell 하나에 담는다: 위에 글자, 밑에 작은 독음. 독음은 어느 단계에서도 가리지 않는다
const cell = (h, k, cls) => `<span class="c${cls ? ' ' + cls : ''}"><b>${esc(h)}</b><i>${esc(k)}</i></span>`;
// 이름 · 책 이름처럼 한자와 읽기가 따로 있는 것
function rb(han, ko, cls) {
  const hs = String(han).split(' '), ks = String(ko).split(' ');
  return hs.map((h, i) => { const a = Array.from(h), b = Array.from(ks[i] || ''); return `<span class="rb${cls ? ' ' + cls : ''}">${a.length === b.length ? a.map((x, j) => cell(x, b[j])).join('') : cell(h, ks[i] || '')}</span>`; }).join(' ');
}
// 우리말 글 속에 섞인 한자. 글자마다의 독음은 원문 · 이름 · 책 이름 · 보기 글자에서 모은다
const RD = (() => {
  const n = {}, put = (h, k) => { const m = n[h] || (n[h] = {}); m[k] = (m[k] || 0) + 1; };
  const two = (h, k) => { const a = Array.from(h.replace(/ /g, '')), b = Array.from(k.replace(/ /g, '')); if (a.length === b.length) a.forEach((x, i) => put(x, b[i])); };
  D.claims.forEach(c => c.lines.forEach(l => { l.c.forEach(x => { if (x.length > 1) put(x[0], x[1]); }); two(l.book, l.bko); }));
  Object.keys(D.who).forEach(w => two(D.who[w].han, D.who[w].ko));
  D.topics.forEach(t => { two(t.han, t.ko); (t.camps || []).forEach(c => two(c.han, c.ko)); });
  const out = Object.assign({}, D.read);
  Object.keys(n).forEach(h => { out[h] = Object.keys(n[h]).sort((a, b) => n[h][b] - n[h][a])[0]; });
  return out;
})();
const HANJA = /[\u3400-\u9fff\uf900-\ufaff]/;
const annot = text => HANJA.test(text) ? `<span class="an">${Array.from(text).map(ch => HANJA.test(ch) ? cell(ch, RD[ch] || '') : esc(ch)).join('')}</span>` : esc(text);
// 원문 한 줄. o.k 이면 외우는 문장과 이어지는 글자에 색을 넣고, o.slots 이면 아직 못 채운 자리를 빈칸으로 둔다. 부호는 앞 글자에 붙여 줄 머리에 오지 않게 한다
function lineHTML(l, o = {}) {
  const k = {}, hole = {}, got = {}; let n = 0;
  if (o.k) l.link.forEach((ls, i) => ls.forEach(p => { k[p] = i; }));
  (o.slots || []).forEach((s, i) => { if (s.done) got[s.at] = 1; else hole[s.at] = i === o.at ? ' at' : ''; });
  const out = [];
  l.c.forEach((x, i) => {
    if (x.length < 2) { const p = `<span class="c p"><b>${esc(x[0])}</b><i></i></span>`; if (out.length) out[out.length - 1] += p; else out.push(p); return; }
    n++;
    out.push(i in hole ? cell('口', '　', 'hole' + hole[i]).replace('口', '　') : cell(x[0], x[1], (i in k ? 'k' + k[i] : '') + (got[i] ? ' got' : '')));
  });
  return `<span class="ln ${n <= 12 ? 's1' : n <= 17 ? 's2' : n <= 21 ? 's3' : 's4'}">${out.map(w => `<span class="w">${w}</span>`).join('')}</span>`;
}
const srcHTML = l => l.book ? `<span class="src">${rb(l.book, l.bko)}</span>` : '<span class="src">교재의 말</span>';
const sayHTML = l => l.say.map(s => s.length > 1 ? `<em class="k${s[1]}">${esc(s[0])}</em>` : esc(s[0])).join('');
const who = c => D.who[c.w], whoRB = w => rb(D.who[w].han, D.who[w].ko);
const palHTML = id => id === 'all' ? '세 궁 섞기' : rb(D.topic[id].han, D.topic[id].ko);
const palKo = id => id === 'all' ? '세 궁 섞기' : D.topic[id].ko;
// 외우는 문장은 그 학설의 첫 줄에만 달려 있을 수 있다. 없으면 같은 사람 · 같은 학설의 첫 줄 것을 쓰되, 글자는 잇지 않는다
const sayOf = (c, l) => l.say.length ? { l, k: true } : c.lines[0].say.length ? { l: c.lines[0], k: false } : null;
// 색 없이 글만(답을 가르쳐 주면 안 되는 자리에서)
const sayPlain = (c, l) => { const s = sayOf(c, l); return s ? `<span class="say">${esc(s.l.say.map(x => x[0]).join(''))}</span>` : '<span class="none">외우는 문장은 아직 없다</span>'; };
const sayBox = (c, l) => { const s = sayOf(c, l); return `<span class="sayb">${icon(c.ic)}${s && s.k ? `<span class="say">${sayHTML(l)}</span>` : sayPlain(c, l)}</span>`; };

// ---------- 난이도 ----------
// 주소에 lv 가 있으면 그 단(검사 · 사진용), 단을 직접 골랐으면 그 단, 맞춤이면 궁마다 따로 잡힌 단. 맞춤은 1단에서 시작한다(2단이나 3단에서 임금을 만난 적이 있는 궁은 2단에서)
// 궁마다의 기록 pal[궁] = { runs 한 판 수, best 가장 많이 켠 등불, pass 임금을 만났는가, top 임금을 만난 가장 높은 단, by { 단: 그 단에서 가장 많이 켠 등불 } }. 난이도가 생기기 전의 기록에는 top · by 가 없고, 그것은 2단의 기록이다
const topOf = id => { const p = db.pal[id]; return !p ? 0 : p.by ? p.top || 0 : p.pass ? 2 : 0; };
const bestOf = (id, lv) => { const p = db.pal[id]; return !p ? undefined : p.by ? p.by[lv] : lv === 2 && p.runs ? p.best : undefined; };
const fixedLv = () => Q.has('lv') ? MJ.level(Q.get('lv')).n : db.lvMode === 'auto' ? 0 : MJ.level(db.lvMode).n;
const autoLv = id => MJ.level(db.lv[id] || (topOf(id) >= 2 ? 2 : 1)).n;
const lvOf = id => fixedLv() || autoLv(id);
const lvName = n => `${n}단 ${MJ.level(n).name}`;
// 2단: 그 궁의 임금을 2단부터 한 번 만나면 다음부터 둘째 · 셋째 원문도 나온다(1단에는 없고 3단에는 처음부터 있다)
const met2 = id => topOf(id) >= 2 || (id === 'all' && D.topics.every(t => topOf(t.id) >= 2));
const lvText = L => {
  const a = R.slots[L.rule[0]], b = R.slots[L.rule[2]];
  return (L.say ? '외우는 문장 · 뜻 · 물건이 늘 보인다.' : L.fade === 'bare' ? '첫 문부터 이름과 원문만 보이고, 비슷한 학설과 같은 사람의 다른 원문까지 섞인다.' : '뜻은 넷째 문부터, 물건은 일곱째 문부터 가린다.')
    + (L.hurt ? ' 누구의 말인지 틀려도 초롱이 꺼진다.' : ` 누구의 말인지 ${L.names === 2 ? '둘' : '넷'} 가운데 고른다.`)
    + ` 빈 글자 ${a === b ? a : `${a} ~ ${b}`}개 · 초롱 ${L.lives}개 · ${L.open ? `맥 짚기 ${L.pulses}번` : `도움은 맥 짚기 ${L.pulses}번뿐`}.`;
};
function drawLv() {
  const m = fixedLv();
  $('lvRow').innerHTML = '<span class="lbl">난이도</span>' + [0].concat(MJ.LEVELS.map(L => L.n)).map(n => `<button class="pill lv" data-act="lv" data-lv="${n || 'auto'}" data-k="lv${n}" aria-pressed="${n === m}">${n ? lvName(n) : '맞춤'}</button>`).join('');
  $('lvNote').innerHTML = m ? `<b>${lvName(m)}</b> · ${lvText(MJ.level(m))}` : `<b>맞춤</b> · 궁마다 1단에서 시작한다. 등불을 ${MJ.FIT.up}개 이상 켜고 임금을 만나면 다음 판에 한 단 오르고, 쫓겨나거나 등불이 ${MJ.FIT.down}개가 안 되면 한 단 내린다.`;
}
function drawPals() {
  $('gung').innerHTML = PAL.map(id => {
    const n = id === 'all' ? D.claims.length : D.claims.filter(c => c.t === id).length, lv = lvOf(id), top = topOf(id), best = bestOf(id, lv);
    return `<li><button class="pal${top ? ' done' : ''}" data-pal="${id}" data-k="p${id}"><span class="plate">${id === 'all' ? '<span class="kor">세 궁<br>섞기</span>' : palHTML(id)}</span><span class="q">${id === 'all' ? '문마다 학설이 바뀐다' : esc(D.topic[id].q)}</span><em class="lvtag">${lvName(lv)}</em><span class="rec">${best === undefined ? (top ? `${top}단에서 임금을 뵘` : `문지기 ${n}명`) : `${top >= lv ? '임금을 뵘 · ' : ''}등불 ${best} / ${MAX}`}</span></button><button class="mini" data-bookof="${id}" data-k="b${id}" aria-label="${palKo(id)} 학설첩">학설첩</button></li>`;
  }).join('');
}

// ---------- 처음 화면 ----------
function title() {
  ST.end('quit');                                          // 임금 앞에 닿기 전에 나오면 그만둔 판으로 남는다
  bedStop(); G.S = null; G.run = false; G.busy = false; G.hush = false; JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true; G.ovId = '';
  $('over').innerHTML = D.topics.map(t => rb(t.han, t.ko)).join(' ');
  $('hero').innerHTML = `<span>${GUARD('bowl', ROBE.l, true)}</span><span class="fake">${GUARD('castle', ROBE.r)}</span>`;
  drawLv(); drawPals();
  setOpts(); PD.note(); sync();
}
const peeled = () => D.claims.filter(c => db.mask[c.id]).length;
function setOpts() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('optNote').textContent = `벗긴 가면 ${peeled()} / ${D.claims.length}`;
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · <b>L</b> 왼쪽 문지기 · <b>R</b> 오른쪽 문지기 · 네 칸이 마름모로 놓이면 <b>X · Y · A · B</b> 가 그 자리의 칸 · <b>+</b> 학설첩 · <b>−</b> 놀이법. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A, <b>${st.flip ? '오른쪽' : '아래쪽'}</b>이 B. ${st.flip ? '닌텐도 자리로 돌아가려면' : '아래쪽 단추로 정하고 싶으면'} 「A · B 바꾸기」를 누른다.`;
}

// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: mw/궁/사람/줄 = 이 원문은 누구의 말인가(가려내기의 진짜 · 정체의 가짜). mk/궁/사람/줄/자리 = 그 원문의 빈 글자(암호 한 글자마다)
const han = l => l.c.map(x => x[0]).join('');
const stWho = (c, i) => ['mw/' + c.t + '/' + c.w + '/' + i, `${han(c.lines[i])} → ${who(c).han}`];
const stKey = (c, i, s) => ['mk/' + c.t + '/' + c.w + '/' + i + '/' + s.at, `${who(c).han} · ${c.lines[i].c.map((x, j) => j === s.at ? '□' : x[0]).join('')} → ${s.right}`];

// ---------- 한 판 ----------
function start(id) {
  JU.unlock();
  const seed = Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  const lv = lvOf(id), S = G.S = MJ.run(id, seed, db.f, { lv, deep: Q.has('deep') || met2(id) });
  ST.begin('munjigi', { mode: lvName(lv), name: palKo(id), n: PAL.indexOf(id) + 1 });
  $('btnBook').hidden = !S.L.open;
  G.run = false; G.busy = false; G.ended = false; G.hush = false; JU.rush = false;
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  $('gL').innerHTML = $('gR').innerHTML = $('desk').innerHTML = $('plq').innerHTML = $('pins').innerHTML = ''; $('gate').classList.remove('open');
  drawHud(); note(''); intro();
}
function intro() {
  const S = G.S, id = S.topic;
  JU.play('paper', { g: .26 }); JU.feel('page');
  const one = c => `<span class="one">${icon(c.ic)}${whoRB(c.w)}</span>`;
  const cast = id === 'all' ? '' : D.topic[id].camps ? D.topic[id].camps.map(k => `<div class="cast grp"><span class="gl">${rb(k.han, k.ko)}</span>${D.claims.filter(c => c.t === id && c.camp === k.id).map(one).join('')}</div>`).join('') : `<div class="cast">${D.claims.filter(c => c.t === id).map(one).join('')}</div>`;
  ov('intro', `<h2>${palHTML(id)} <small>${id === 'all' ? '문마다 학설이 바뀐다' : esc(D.topic[id].q)}</small></h2>
    <ol><li><b>누가 진짜인가</b>: 이름과 원문이 맞는 쪽을 고른다.</li><li><b>누구의 말인가</b>: 가짜는 남의 이름을 대고 제 스승의 원문을 말한다. 그 원문을 말한 사람을 고른다.</li><li><b>본디 무어라 했나</b>: 이름을 빼앗긴 사람의 원문에서 빈 글자를 채우면 문이 열린다.</li></ol>
    <p>하나 맞힐 때마다 등불 하나. 가짜를 진짜로 고르면 초롱이 하나 꺼지고, ${S.L.lives}개가 다 꺼지면 쫓겨난다.${S.deep && S.L.deep === 'met' ? ' 이번에는 둘째 원문도 나온다.' : ''}</p>
    <p class="fine" id="introLv">난이도 <b>${lvName(S.lv)}</b>${fixedLv() ? '' : '(맞춤)'} · ${lvText(S.L)}</p>
    ${cast}
    <div class="row"><button class="big" data-act="enter" data-k="enter">첫 문으로<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="book" data-k="book">학설첩 먼저 보기<kbd class="padonly">+</kbd></button><button class="big ghost" data-act="home" data-k="home">돌아가기<kbd class="padonly">B</kbd></button></div>`);
}
function enter() {
  if (!G.S || G.run) return;
  $('ov').hidden = true; G.ovId = ''; G.run = true; G.beatAt = 0;
  JU.play('drum', { f: 66, g: .7 }); JU.play('whoosh', { up: true, g: .14, at: .08 }); JU.feel('drum');
  bedStart(); nextGate();
}
function nextGate() {
  const S = G.S, c = MJ.next(S); if (!c) return;
  G.peek = [false, false, false]; G.busy = false; G.hush = false; JU.rush = false; G.since = performance.now();
  { const g = $('gate'); g.classList.add('snap'); g.classList.remove('open'); g.scrollTop = 0; void g.offsetWidth; g.classList.remove('snap'); }      // 새 문은 처음부터 닫혀 있다
  drawHud(); drawDoor(); drawGuards(); drawDesk();
  JU.play('drum', { f: 72, g: .42, at: .1 }); JU.play('drum', { f: 72, g: .42, at: .26 }); JU.play('clack', { g: .14, f: 620, at: .42 }); JU.feel('drum', { at: .1, k: .7 }); JU.feel('drum', { at: .26, k: .7 });      // 쿵, 쿵: 두 문지기가 막아선다
  JU.enter($('gL'), { x: -60, y: 0, ms: 200, delay: 60 }); JU.enter($('gR'), { x: 60, y: 0, ms: 200, delay: 220 }); JU.enter($('door'), { y: 0, s: .86, ms: 260 });
  if (JU.bed.on) JU.bed.bpm = tempo(S);
  note(); sync();
}

// ---------- 그리기 ----------
const lit = () => { const S = G.S, c = S.cur; return S.lamps + (c && S.log.indexOf(c) < 0 ? c.lamp.filter(Boolean).length : 0); };
function drawHud() {
  const S = G.S, c = S.cur;
  $('hudGate').textContent = S.gate ? NTH[S.gate - 1] + ' 문' : palKo(S.topic) + (S.topic === 'all' ? '' : ' 궁');
  $('hudWay').innerHTML = Array.from({ length: S.n }, (_, i) => { const g = i + 1, q = g === S.gate ? c : S.log[i]; return `<i class="${g === S.gate ? 'now' : g < S.gate ? 'past' : ''}">${[0, 1, 2].map(k => `<u class="${q && q.lamp[k] ? 'on' : ''}"></u>`).join('')}</i>`; }).join('');
  $('hudLv').innerHTML = `${S.lv}단<span class="pc"> ${S.L.name}</span>`;
  $('hudLives').innerHTML = '<span class="lbl">초롱</span>' + Array.from({ length: S.L.lives }, (_, i) => `<i class="cho${i < S.lives ? '' : ' off'}"></i>`).join('');
  $('lampN').textContent = lit();
}
function drawDoor() {
  const S = G.S, c = S.cur, t = D.topic[c.topic], k = c.camp && t.camps.find(x => x.id === c.camp);
  $('scrGame').dataset.st = c.st; $('scrGame').dataset.lv = S.lv;
  $('plq').innerHTML = `<span class="plate">${rb(t.han, t.ko)}</span>${k ? `<span class="sub">${rb(k.han, k.ko)}</span>` : ''}`;
  drawPins();
}
function drawPins() {
  const c = G.S.cur;
  $('pins').innerHTML = G.S.phase === 'lock' || (G.S.phase === 'open' && c.at) ? c.slots.map((s, i) => `<u class="${s.done ? 'on' : i === c.at ? 'at' : ''}"></u>`).join('') : '';
}
// 지금 뜻과 물건이 보이는가. k = 0 가려내기 · 1 정체 · 2 암호. 「뜻 · 물건 보기」는 그 일에만 듣는다
const vis = k => { const b = MJ.shows(G.S.L.fade, G.S.cur.g); return { mean: b.mean || !!G.peek[k], prop: b.prop || !!G.peek[k] }; };
// 문지기 한 사람. 정체가 다 드러난 쪽은 책 이름 · 뜻 · 외우는 문장까지 적어 답안지가 되게 한다
// 1단의 가려내기에서는 그 이름의 외우는 문장을 함께 보여 준다. 가짜에게는 말한 원문이 아니라 빌린 이름의 문장이 붙으므로, 문장과 원문이 어긋난다
function guardHTML(side) {
  const S = G.S, c = S.cur, real = side === c.side, seen = c.picked !== null, bare = c.named !== null || S.out;
  const show = real ? c.t : bare ? c.z : c.y, l = MJ.line(c, real ? 't' : 'z'), full = real ? seen : bare, v = vis(S.phase === 'mask' ? 1 : 0), prop = full || v.prop, p = who(show);
  const cue = S.L.say && S.phase === 'face' ? `<span class="sayb cue">${icon(show.ic)}<span><b class="whose">${esc(p.ko)}</b>${sayPlain(show, MJ.line(c, real ? 't' : 'y'))}</span></span>` : '';
  return `<span class="stand"><span class="fig">${GUARD(prop ? show.ic : '', ROBE[side], side === 'l')}</span><span class="who"><span class="pwb"></span>${prop ? `<span class="tag">${esc(show.tag)}</span>` : ''}<span class="nm">${rb(p.han, p.ko)}</span>${p.aka ? `<span class="aka">${esc(p.aka)}</span>` : ''}${full ? srcHTML(l) : ''}</span></span>
    <span class="scroll">${lineHTML(l, { k: full })}${full || v.mean ? `<span class="mean">${esc(l.mean)}</span>` : ''}${full ? sayBox(show, l) : cue}</span>
    ${seen ? `<span class="st ${real ? 'jin' : 'ga'}">${real ? cell('眞', '진') : cell('假', '가')}</span>` : ''}<kbd class="kf keyonly">${side === 'l' ? 'F' : 'J'}</kbd><kbd class="kf padonly">${side === 'l' ? 'L' : 'R'}</kbd>`;
}
function drawGuard(side) {
  const S = G.S, c = S.cur, el = $(side === 'l' ? 'gL' : 'gR'), real = side === c.side, seen = c.picked !== null;
  el.className = 'guard ' + side + (S.L.say && S.phase === 'face' ? ' cued' : '') + (seen && !real ? ' fake' : '') + (S.phase === 'mask' ? (real ? ' rest' : ' talk') : '');
  el.disabled = S.phase !== 'face'; el.innerHTML = guardHTML(side);
  el.setAttribute('aria-label', `${side === 'l' ? '왼쪽' : '오른쪽'} 문지기 ${who(real ? c.t : c.y).ko}`);
}
function drawGuards() { drawGuard('l'); drawGuard('r'); }
const padKey = i => (PD.flip ? ['Y', 'X', 'B', 'A'] : ['X', 'Y', 'A', 'B'])[i], ARROW = ['↑', '←', '→', '↓'];
const tileKeys = i => `<kbd class="keyonly">${ARROW[i]}</kbd><kbd class="padonly">${padKey(i)}</kbd>`;
// 이름 · 글자 칸이 놓이는 자리: 넷이면 위 · 왼쪽 · 오른쪽 · 아래, 둘(1단의 이름)이면 왼쪽 · 오른쪽
const seats = n => n === 2 ? [1, 2] : [0, 1, 2, 3];
const canPeek = () => { const S = G.S, k = MJ.step(S); if (k < 0 || !S.L.open) return false; const v = vis(k); return !v.mean || !v.prop; };
function helpRow(k) {
  if (!G.S.L.open) return '';
  const peek = canPeek() ? `<button class="help" data-act="mean" data-k="mean">뜻 · 물건 보기<kbd class="keyonly">S</kbd><kbd class="padonly">L</kbd></button>` : '';
  return `<div class="helps">${peek}<button class="help" data-act="book" data-k="hbook">학설첩<kbd class="keyonly">R</kbd><kbd class="padonly">+</kbd></button></div>`;
}
function drawDesk() {
  const S = G.S, c = S.cur, el = $('desk'); el.className = S.phase;
  if (S.phase === 'face') {
    const t = D.topic[c.topic], k = c.camp && t.camps.find(x => x.id === c.camp);
    el.innerHTML = `<div class="dq"><h2>누가 진짜인가</h2><p>${S.L.say ? '원문이 밑의 외우는 문장과 맞는 쪽을 고른다.' : '이름과 원문이 맞는 쪽을 고른다.'} <span id="cost"${c.help[0] ? ' class="used"' : ''}>${c.help[0] ? '도움을 받아서 이번 등불은 켜지지 않는다.' : '도움을 받으면 이번 등불은 켜지지 않는다.'}</span></p>${k ? `<p>${rb(k.han, k.ko)} 쪽의 문이라, 두 이름 모두 삼초에 꼴이 ${k.id === 'no' ? '없다' : '있다'}고 한 사람의 것이다.</p>` : ''}</div>
      <div class="helps big3"><button class="help" data-act="pulse" data-k="pulse"${S.pulses && !c.pulse ? '' : ' disabled'}><b>맥 짚기<span class="left">${Array.from({ length: S.L.pulses }, (_, i) => `<u class="${i < S.pulses ? 'on' : ''}"></u>`).join('')}</span></b><small>거짓말하는 쪽은 맥이 빠르다</small><kbd class="keyonly">D</kbd><kbd class="padonly">X</kbd></button>${canPeek() ? `<button class="help" data-act="mean" data-k="mean"><b>뜻 · 물건 보기</b><small>가려진 것을 이 문에서만 연다</small><kbd class="keyonly">S</kbd><kbd class="padonly">Y</kbd></button>` : ''}${S.L.open ? '<button class="help" data-act="book" data-k="hbook"><b>학설첩</b><small>누가 무어라 했는지 다 적혀 있다</small><kbd class="keyonly">R</kbd><kbd class="padonly">+</kbd></button>' : ''}</div>`;
  } else if (S.phase === 'mask') {
    const v = vis(1), at = seats(c.names.length);
    el.innerHTML = `<div class="dq"><h2>이 말은 누구의 말인가</h2><p>가짜는 ${esc(who(c.y).ko)}의 이름을 빌렸을 뿐이다. 이 원문을 말한 사람을 고른다.${S.L.hurt ? ' 틀리면 초롱이 하나 꺼진다.' : ''}</p>${helpRow(1)}</div>
      <div class="dia names${at.length === 2 ? ' two' : ''}">${c.names.map((w, j) => { const i = at[j], q = D.claims.find(x => x.t === c.topic && x.w === w) || D.claims.find(x => x.w === w), nm = `${v.prop ? icon(q.ic) : ''}${whoRB(w)}`; return `<button class="tile" data-tile="${i}" data-k="t${i}">${S.L.say ? `<span class="tw">${nm}</span>${sayPlain(q, q.lines[0])}` : nm}${tileKeys(i)}</button>`; }).join('')}</div>`;
  } else {
    const l = MJ.line(c, 'y'), v = vis(2), p = who(c.y), done = c.at >= c.slots.length || S.out;
    const head = `<h2>${done || v.prop ? icon(c.y.ic) : ''}${rb(p.han, p.ko)}${done ? srcHTML(l) : `<span class="jo">${pp(p.ko, '은', '는')} 본디 무어라 했나</span>`}</h2>`;
    if (!done) {
      const s = c.slots[c.at];
      el.innerHTML = `<div class="dq">${head}${lineHTML(l, { slots: c.slots, at: c.at })}${v.mean ? `<span class="mean">${esc(l.mean)}</span>` : ''}${S.L.say ? sayPlain(c.y, l) : helpRow(2)}</div>
        <div class="dia chars">${s.picks.map((ch, i) => `<button class="tile${s.gone.indexOf(i) >= 0 ? ' gone' : ''}" data-tile="${i}" data-k="t${i}"${s.gone.indexOf(i) >= 0 ? ' disabled' : ''}>${cell(ch, D.read[ch] || RD[ch] || '')}${tileKeys(i)}</button>`).join('')}</div>`;
    } else {
      const say = sayOf(c.y, l);
      el.innerHTML = `<div class="dq">${head}${lineHTML(l, { k: true })}<span class="mean">${esc(l.mean)}</span>${say ? `<span class="say">${say.k ? sayHTML(say.l) : esc(say.l.say.map(x => x[0]).join(''))}</span>` : ''}</div>
        <div class="enter"><div class="three" id="three">${c.lamp.map((on, i) => `<i class="lampi${on ? '' : ' off'}" data-l="${i}"></i>`).join('')}</div><button class="big" id="btnGo" data-act="go" data-k="go">${S.out ? '물러난다' : S.gate >= S.n ? '임금 앞으로' : '들어간다'}<kbd class="padonly">A</kbd></button></div>`;
    }
  }
}
// 아래 한 줄. msg 가 없으면 비워 둔다
function note(msg, cls) {
  clearTimeout(G.say);
  const el = $('msg'); el.textContent = msg || ''; el.className = cls || '';
  if (msg) { JU.punch(el, { s: 1.05 }); G.say = setTimeout(() => note(), 4200); }
}

// ---------- 이 놀이에만 있는 소리와 떨림 ----------
// 문 · 빗장 · 발소리는 녹음(sounds.js). 녹음이 안 풀리면 합성으로 친다
{
  const F = JU.SFX, rec = JU.rec, osc = JU.osc, nz = JU.nz;
  F.door = (A, t, o = {}) => { const g = o.g || .5; if (rec(A, t, ['door'], { g: g * 1.5, i: 0 })) return; osc(A, t, { f: 170, f2: 250, glide: .5, dur: .7, g: g * .25, a: .08, type: 'sawtooth', lp: 900, q: 6 }); nz(A, t + .1, { type: 'lowpass', f: 300, f2: 160, dur: .7, g: g * .5, a: .1 }); };
  F.shut = (A, t, o = {}) => { const g = o.g || .6; if (rec(A, t, ['shut'], { g: g * 1.4, i: 0 })) return; osc(A, t, { f: 120, f2: 55, glide: .1, dur: .4, g, a: .002, drive: 2 }); nz(A, t, { type: 'lowpass', f: 700, f2: 180, dur: .18, g: g * .6 }); };
  F.bolt = (A, t, o = {}) => { const g = o.g || .5; if (rec(A, t, ['bolt'], { g: g * 1.4, i: 0 })) return; nz(A, t, { type: 'highpass', f: 2600, dur: .05, g: g * .5 }); F.clack(A, t + .09, { g, f: 700 }); };
  F.pin = (A, t, o = {}) => { const g = o.g || .4, r = o.rate || 1; if (rec(A, t, ['pin1', 'pin2'], { g: g * 1.4, rate: r })) return; F.clack(A, t, { g, f: 1500 * r }); osc(A, t, { f: 2200 * r, dur: .05, g: g * .3, a: .001 }); };
  F.foot = (A, t, o = {}) => { const g = o.g || .4; if (rec(A, t, ['step1', 'step2'], { g: g * 1.4 })) return; nz(A, t, { type: 'lowpass', f: 420, f2: 160, dur: .1, g }); osc(A, t, { f: 90, f2: 60, dur: .09, g: g * .5, drive: 1.6 }); };
  // 심장: 쿵 쿵. 문이 깊어질수록 무겁고 크다
  F.heart = (A, t, o = {}) => { const g = o.g || .2; F.beat(A, t, { depth: .8, g }); F.beat(A, t + (o.gap || .28), { depth: .95, g: g * .62 }); };
}
const CALM = [0, 760, 1520], RACE = [0, 340, 680, 1020, 1360, 1700], ONE = 2100;       // 느긋한 맥 셋 · 빠른 맥 여섯(ms). 두 손이 짚는 시간은 같다. 떨림(src/feel.js 의 calm · race)도 같은 때에 뛴다

// ---------- 깔린 가락(심장 소리) ----------
// 한 칸이 심장 한 번. 문이 깊어질수록 빠르고 크며, 넷째 문 · 일곱째 문에서 한 겹씩 붙는다. 가려내기에서 오래 머뭇거리면 차츰 빨라지고, 고르는 순간 멎는다
const tempo = S => 56 + 2 * Math.max(1, S.gate);
function bedStart() {
  bedStop(); if (JU.fast || !G.S) return;
  const F = JU.SFX;
  JU.bed.start((A, t, i) => {
    const S = G.S; if (!S || G.hush) return;
    const g = Math.max(1, S.gate), st = MJ.stage(g), b = i % 4, one = 60 / JU.bed.bpm;
    if (S.phase === 'open') { if (b === 0) F.chime(A, t, { f: JU.note(5), g: .035, dur: 1.2 }); if (b === 2) F.chime(A, t, { f: JU.note(7), g: .028, dur: 1.2 }); return; }      // 문이 열려 있는 동안은 심장이 가라앉는다
    F.heart(A, t, { g: .13 + .018 * g, gap: one * .28 });
    if (st >= 1) { if (b === 0) F.pluck(A, t, { f: JU.note(-5), g: .11, dur: .6 }); if (b === 2) F.wood(A, t + one * .5, { f: 290, g: .045 }); }
    if (st >= 2) { if (b === 3) F.pluck(A, t + one * .5, { f: JU.note(-3), g: .1, dur: .5 }); if (b % 2) F.rim(A, t + one * .5, { g: .035 }); }
  }, tempo(G.S), () => { G.beatAt = performance.now(); beat(); });
}
function bedStop() { JU.bed.stop(); }
// 심장 한 번: 횃불이 한 번 밝아진다. 안쪽 문에서는 손에도 온다
function beat() {
  const S = G.S, el = $('scrGame'); if (!S || !G.run || G.hush) return;
  if (!JU.calm && !JU.fast) { el.classList.add('beat'); clearTimeout(G.beat); G.beat = setTimeout(() => el.classList.remove('beat'), 130); }
  if (S.phase !== 'face' || !$('ov').hidden) { JU.bed.bpm = tempo(S); return; }
  if (S.cur.st === 2) JU.feel('heart');
  const idle = (performance.now() - G.since) / 1000 - 12;
  JU.bed.bpm = tempo(S) + (idle > 0 ? Math.min(26, idle * 1.3) : 0);
}
// 소리가 꺼져 있거나 소리 장치가 잠들어 있으면 깔린 가락이 박을 주지 않는다. 그때는 화면 시계가 같은 빠르기로 박을 준다
function frame(t) {
  const S = G.S;
  if (S && G.run && !JU.bed.hold) {
    const ms = 60000 / Math.max(20, JU.bed.bpm);
    if (!G.beatAt || t < G.beatAt) G.beatAt = t;
    if (t - G.beatAt > ms * 1.6) { G.beatAt = t - ms * .6; try { beat(); } catch (e) { console.error(e); } }
  } else G.beatAt = 0;
  requestAnimationFrame(frame);
}

// ---------- 등불 ----------
// 맞힌 자리에서 불씨가 날아가 위의 등불에 붙는다. 한 문에서 둘째 · 셋째로 켤수록 음이 높다
function lamp(from) {
  const S = G.S, to = $('hudLamps'), n = S.cur.lamp.filter(Boolean).length;
  const land = () => { if (G.S !== S) return; drawHud(); JU.play('chime', { f: JU.note(7 + n * 2), g: .16, dur: .8 }); JU.feel('coin'); JU.punch($('lampN'), { s: 1.4, ms: 180 }); };
  if (JU.fast || JU.calm || !from || !from.animate) return land();
  const a = JU.mid(from), b = JU.mid(to.querySelector('.lampi')), u = JU.unit(), h = 9 * u, e = document.createElement('i'); e.className = 'spark'; document.body.appendChild(e);
  const an = e.animate([{ transform: `translate(${a.x - h}px,${a.y - h}px) scale(.4)`, opacity: 0 }, { transform: `translate(${a.x - h}px,${a.y - h - 46 * u}px) scale(2)`, opacity: 1, offset: .3 }, { transform: `translate(${b.x - h}px,${b.y - h}px) scale(.9)`, opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'both' });
  an.onfinish = () => { e.remove(); land(); };
}

// 방금 꺼진 초롱
function snuff(S) { const off = $('hudLives').querySelectorAll('.cho')[S.lives]; if (off) { JU.punch(off, { s: 1.7, ms: 320 }); JU.play('whoosh', { g: .12, dur: .3, at: .16 }); } }
const leftOf = S => S.lives ? `초롱이 ${S.lives}개 남았다` : '초롱이 다 꺼졌다';

// ---------- ① 가려내기 ----------
// 차례: 누른 순간 창이 부딪치고 심장이 멎는다 → 0.4초 뒤 도장이 떨어진다. 맞으면 眞 쾅, 옆의 가짜가 땀을 흘리고, 틀리면 문이 코앞에서 닫히고 초롱이 꺼진다
async function pick(side) {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'face' || !$('ov').hidden) return;
  const c = S.cur, el = $(side === 'l' ? 'gL' : 'gR'), res = MJ.pick(S, side); if (!res) return;
  G.busy = true; G.hush = true; JU.rush = false; note();
  ST.ask({ right: res.ok ? [stWho(c.t, c.li.t)] : [], wrong: res.ok ? [] : [stWho(c.t, c.li.t)], hint: c.help[0] || S.L.say, q: `${who(c.t).han} · ${who(c.y).han} 가운데 진짜`, a: who(res.ok ? c.t : c.y).han });
  el.classList.add('aim'); $('gL').disabled = $('gR').disabled = true;
  JU.play('kkwaeng', { g: .07 }); JU.play('clack', { g: .3, f: 900 }); JU.feel('clash');
  await JU.wait(410);
  if (G.S !== S) return;
  drawGuards();
  const real = $(c.side === 'l' ? 'gL' : 'gR'), fake = $(c.side === 'l' ? 'gR' : 'gL');
  if (res.ok) {
    JU.slam(real.querySelector('.st'), { ms: 130, from: 2.4, rot: -8, rot0: -22 });
    await JU.bang(real, { color: JADE, colors: [JADE, '#7ed8c0', LAMP[1]], shake: $('gate'), power: 8 });
    if (G.S !== S) return;
    JU.play('run', { notes: [5, 7, 9], at: .03, gap: .07, g: .13 });
    if (res.lamp) lamp(real.querySelector('.st'));
    JU.play('pop', { f: 300, g: .22, at: .2 }); JU.feel('press', { at: .2, on: fake }); JU.slam(fake.querySelector('.st'), { ms: 260, from: 1.8, rot: -8 }); JU.shake(fake, { power: 6, ms: 320 });
    note(res.lamp ? '맞다. 등불 하나' : '맞다', 'good');
  } else {
    JU.play('shut', { g: .7 }); JU.play('thud', { g: .5, at: .03 }); JU.feel('slam');
    JU.slam(fake.querySelector('.st'), { ms: 160, from: 2.6, rot: -8, rot0: -24 }); JU.flash('#000', { a: .34, ms: 260 }); JU.shake($('gate'), { power: 11, ms: 340, rot: .5 });
    drawHud(); snuff(S);
    note(`가짜였다. 진짜는 ${who(c.t).ko}. ${leftOf(S)}`, 'warn');
  }
  await JU.wait(res.ok ? 560 : 900);
  if (G.S !== S) return;
  G.hush = false; G.busy = false;
  if (S.out) { drawGuards(); drawDesk(); drawHud(); JU.enter($('desk'), { y: 14, ms: 180 }); focusGo(); return sync(); }
  drawDesk(); JU.enter($('desk'), { y: 14, ms: 180 }); JU.play('paper', { g: .2 }); JU.feel('page');
  if (fake.scrollIntoView && $('gate').scrollHeight > $('gate').clientHeight + 4) fake.scrollIntoView({ block: 'nearest', behavior: 'smooth' });      // 좁은 화면: 가짜의 말이 보이게
  sync();
}

// ---------- ② 정체 ----------
async function nameIt(i) {
  const S = G.S, c = S.cur, w = c.names[seats(c.names.length).indexOf(i)], tile = $('desk').querySelector(`[data-tile="${i}"]`); if (!w || !tile) return;
  const res = MJ.name(S, w); if (!res) return;
  G.busy = true; JU.rush = false;
  ST.ask({ right: res.ok ? [stWho(c.z, c.li.z)] : [], wrong: res.ok ? [] : [stWho(c.z, c.li.z)], hint: c.help[1] || S.L.say, q: han(MJ.line(c, 'z')), a: D.who[w].han });
  const side = c.side === 'l' ? 'r' : 'l', el = $(side === 'l' ? 'gL' : 'gR');
  $('desk').querySelectorAll('.tile').forEach((b, j) => { b.disabled = true; if (c.names[j] === res.w) b.classList.add('yes'); else if (b === tile) b.classList.add('no'); });
  if (res.ok) { JU.play('wood', { f: JU.note(7), g: .34 }); JU.feel('press', { on: tile }); JU.punch(tile, { s: 1.12 }); } else { JU.play('thud', { g: .5 }); JU.feel('deny', { on: tile }); JU.shake(tile, { power: 6, ms: 240 }); }
  // 탈이 벗겨진다: 문지기가 옆으로 돌아서며 제 모습이 된다
  const a = anim(el, [{ transform: 'perspective(900px) rotateY(0deg)' }, { transform: 'perspective(900px) rotateY(88deg)' }], { duration: 130, easing: 'ease-in', fill: 'forwards' });
  await JU.wait(130);
  if (G.S !== S) return;
  drawGuards(); if (a) a.cancel();
  anim(el, [{ transform: 'perspective(900px) rotateY(-88deg)' }, { transform: 'perspective(900px) rotateY(8deg)', offset: .7 }, { transform: 'perspective(900px) rotateY(0deg)' }], { duration: 240, easing: 'ease-out' });
  JU.play('fan', { g: .32 }); JU.feel(res.ok ? 'unmask' : 'page');
  if (res.ok) { JU.play('run', { notes: [7, 9, 12], at: .1, gap: .07, g: .14 }); const m = JU.mid(el); JU.burst(m.x, m.y, { n: 12, shape: 'shard', colors: ['#f4ecd8', RED, LAMP[1]], speed: 300, life: 560 }); if (res.lamp) lamp(el.querySelector('.fig')); }
  const hurt = !res.ok && S.L.hurt;
  note(res.ok ? `맞다. ${D.who[res.w].ko}의 말이다` : `${D.who[w].ko}의 말이 아니라 ${D.who[res.w].ko}의 말이다${hurt ? `. ${leftOf(S)}` : ''}`, res.ok ? 'good' : 'warn');
  drawHud(); if (hurt) snuff(S);
  await JU.wait(res.ok ? 760 : 1150);
  if (G.S !== S) return;
  if (S.out) { G.busy = false; drawGuards(); drawDesk(); JU.enter($('desk'), { y: 14, ms: 180 }); focusGo(); return sync(); }      // 3단: 마지막 초롱이 여기서 꺼지면 답을 다 보여 주고 끝난다
  G.busy = false; drawDesk(); drawPins(); JU.enter($('desk'), { y: 14, ms: 180 }); JU.enter($('pins'), { y: -12, ms: 180, s: 1.3 }); JU.play('bolt', { g: .3 }); JU.feel('rim');
  sync();
}

// ---------- ③ 암호 ----------
async function keyIt(i) {
  const S = G.S, c = S.cur, tile = $('desk').querySelector(`[data-tile="${i}"]`), s = c.slots[c.at], res = MJ.key(S, i); if (!res || !tile) return;
  const k = stKey(c.y, c.li.y, s);
  if (!res.ok) {                                          // 틀린 글자는 사라지고 다시 고른다. 처음 틀렸을 때만 틀린 것으로 적는다
    if (s.gone.length === 1) ST.ask({ wrong: [k], hint: c.help[2] || S.L.say, q: k[1].split(' → ')[0], a: res.ch });
    tile.classList.add('gone'); tile.disabled = true;
    JU.play('thud', { g: .42 }); JU.feel('deny'); JU.shake($('pins'), { power: 6, ms: 240 }); JU.shake($('desk').querySelector('.ln'), { power: 5, ms: 220 });
    note('그 글자가 아니다', 'warn'); return sync();
  }
  if (s.gone.length) ST.show([k]); else ST.ask({ right: [k], hint: c.help[2] || S.L.say, q: k[1].split(' → ')[0], a: res.ch });      // 지워 가다 맞힌 글자는 답을 본 것으로
  G.busy = true; JU.rush = false;
  const n = res.slot, hole = $('desk').querySelector('.hole.at');
  JU.play('pin', { g: .42, rate: 1 + n * .12 }); JU.play('chime', { f: JU.note(5 + n * 2), g: .13, dur: .5 }); JU.feel('pin');
  // 글자가 빈칸으로 날아가 박힌다
  if (hole && !JU.calm) { const a = JU.mid(tile), b = JU.mid(hole); anim(tile, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${(b.x - a.x).toFixed(0)}px,${(b.y - a.y).toFixed(0)}px) scale(.55)`, opacity: .9 }], { duration: 150, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }); }
  await JU.wait(150);
  if (G.S !== S) return;
  if (!res.done) { drawPins(); drawDesk(); const g = $('desk').querySelectorAll('.got'); JU.punch(g[n], { s: 1.3 }); G.busy = false; return sync(); }
  // 빗장이 풀리고 문이 열린다
  drawPins(); drawGuards(); drawDesk();
  JU.play('bolt', { g: .6 }); JU.feel('unlock');
  await JU.wait(170);
  if (G.S !== S) return;
  const all = c.lamp.every(Boolean);
  $('gate').classList.add('open');
  JU.play('door', { g: .6 }); JU.feel('door', { at: .04 }); JU.play('whoosh', { up: true, g: .12, dur: .5, at: .1 });
  JU.play('run', { notes: all ? [5, 7, 9, 10, 12, 14] : [5, 7, 9], at: .28, gap: .08, g: .13 }); if (all) { JU.play('gong', { f: 196, g: .16, at: .3, dur: 1.8 }); JU.feel('good', { at: .34 }); }
  const m = JU.mid($('leaves')); JU.ring(m.x, m.y, { color: LAMP[1], r: 190, life: 620 }); if (all) JU.burst(m.x, m.y, { n: 22, colors: LAMP, speed: 380, life: 800, grav: 260 });
  if (res.lamp) lamp($('three') || tile);
  drawHud();
  note(all ? '등불 셋을 다 켰다' : res.lamp ? '문이 열렸다. 등불 하나' : '문이 열렸다', 'good');
  G.busy = false; focusGo(); sync();
}
function tileAt(i) {
  const S = G.S; if (!S || !G.run || G.busy || !$('ov').hidden) return;
  if (S.phase === 'mask') return nameIt(i);
  if (S.phase === 'lock') return keyIt(i);
}
function focusGo() { if (!PD.on) { const b = $('btnGo'); if (b && b.focus) b.focus({ preventScroll: true }); } }

// ---------- 문으로 들어간다 ----------
async function goIn() {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'open' || !$('ov').hidden) return;
  const to = MJ.go(S); G.busy = true; JU.rush = false; note();
  if (to === 'out') return endRun();
  JU.play('foot', { g: .5 }); JU.play('foot', { g: .5, at: .3 }); JU.play('whoosh', { up: true, g: .16, dur: .4, at: .12 }); JU.feel('foot');
  const d = $('door').getBoundingClientRect(), g = $('gate').getBoundingClientRect();
  $('gate').style.transformOrigin = `${(d.left + d.width / 2 - g.left).toFixed(0)}px ${(d.top + d.height * .62 - g.top).toFixed(0)}px`;
  const a = JU.calm ? null : anim($('gate'), [{ transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }, { transform: 'scale(3.1)', opacity: 1, filter: 'brightness(1.5)', offset: .82 }, { transform: 'scale(3.6)', opacity: 0, filter: 'brightness(2)' }], { duration: 560, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
  JU.leave($('desk'), { y: 30, ms: 260 });
  await JU.wait(570);
  if (G.S !== S) return;
  if (a) a.cancel(); $('desk').getAnimations && $('desk').getAnimations().forEach(x => x.cancel());
  if (to === 'king') return endRun();
  nextGate();
}

// ---------- 도움 ----------
const no = (msg, cls) => { JU.play('rim', { g: .16 }); JU.feel('deny'); note(msg, cls); }, ONLY = '3단에서는 맥 짚기 말고 다른 도움이 없다';
// 맥 짚기: 왼쪽부터 차례로 맥이 뛴다. 왼쪽 문지기의 맥은 왼손에, 오른쪽 문지기의 맥은 오른손에 온다. 거짓말하는 쪽은 같은 동안 두 배로 뛴다. 소리 · 진동이 없어도 물결과 글로 보인다
async function pulse() {
  const S = G.S; if (!S || !G.run || G.busy || S.phase !== 'face' || !$('ov').hidden) return;
  const c = S.cur;
  if (!MJ.help(S, 'pulse')) return no(c.pulse ? '이 문에서는 이미 짚었다' : '맥을 짚을 기회를 다 썼다', 'warn');
  ST.hint('맥 짚기'); G.busy = true; G.hush = true; JU.rush = false; drawDesk(); note();
  for (const side of ['l', 'r']) {
    const el = $(side === 'l' ? 'gL' : 'gR'), lie = side !== c.side, at = lie ? RACE : CALM, box = el.querySelector('.pwb');
    el.classList.add('feel');
    box.innerHTML = `<span class="pw ${lie ? 'race' : 'calm'}">${wave(at)}</span>`;
    const path = box.querySelector('path'), len = path.getTotalLength ? path.getTotalLength() : 0;
    if (len) anim(path, [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], { duration: ONE, easing: 'linear' });
    JU.feel(lie ? 'race' : 'calm', { side: side === 'l' ? -.9 : .9 }); at.forEach(ms => JU.play('beat', { depth: lie ? .35 : .7, tight: lie ? .6 : .1, g: .42, at: ms / 1000 }));
    await JU.wait(ONE);
    if (G.S !== S) return;
    box.insertAdjacentHTML('beforeend', `<span class="pwt ${lie ? 'race' : 'calm'}">${lie ? '맥이 빠르다' : '맥이 느긋하다'}</span>`);
    el.classList.remove('feel');
  }
  G.busy = false; G.hush = false; note(`${c.side === 'l' ? '오른쪽' : '왼쪽'}의 맥이 빠르다`); sync();
}
// 맥의 물결: 뛸 때마다 한 번 솟는다
function wave(at) {
  let d = 'M0 24'; at.forEach(ms => { const x = 6 + ms / ONE * 200; d += ` L${x.toFixed(1)} 24 l3 -3 l4 -17 l5 26 l4 -8 l3 2`; });
  return `<svg viewBox="0 0 210 34" aria-hidden="true"><path d="${d} L208 24"/></svg>`;
}
function peek() {
  const S = G.S; if (!S || !G.run || G.busy || !$('ov').hidden) return;
  const k = MJ.step(S); if (k < 0) return;
  if (!canPeek()) return no(S.L.open ? '뜻과 물건이 이미 다 보인다' : ONLY);
  MJ.help(S, 'mean'); ST.hint('뜻 보기'); G.peek[k] = true;
  JU.play('paper', { g: .3 }); JU.feel('page');
  const pw = ['gL', 'gR'].map(id => { const b = $(id).querySelector('.pwb'); return b ? b.innerHTML : ''; });
  drawGuards(); drawDesk(); if (k === 0) ['gL', 'gR'].forEach((id, i) => { $(id).querySelector('.pwb').innerHTML = pw[i]; });      // 짚어 둔 맥은 그대로 둔다
  note('뜻과 물건을 열었다. 이번 등불은 켜지지 않는다'); sync();
}

// ---------- 끝 ----------
const KING = '<svg viewBox="0 0 210 132" aria-hidden="true"><defs><radialGradient id="kg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fffbe6"/><stop offset=".55" stop-color="#ffd873"/><stop offset="1" stop-color="#ffb23e" stop-opacity="0"/></radialGradient></defs><ellipse cx="105" cy="66" rx="92" ry="62" fill="url(#kg)"/><path d="M66 128V52c0-10 14-16 39-16s39 6 39 16v76z" fill="#7d1f1a" stroke="#d9a441" stroke-width="3"/><path d="M75 128V96c0-22 12-32 30-32s30 10 30 32v32z" fill="#b5382b" stroke="#5e1710" stroke-width="2"/><path d="M93 66h24l-5 9H98z" fill="#f4ecd8"/><circle cx="105" cy="50" r="14" fill="#f1d2ab" stroke="#7a4a20" stroke-width="1.6"/><path d="M89 42c2-14 30-14 32 0z" fill="#221d2b"/><path d="M82 38h46l-4-6H86z" fill="#221d2b" stroke="#d9a441" stroke-width="1.5"/><path d="M86 38v11M92 38v11M98 38v11M112 38v11M118 38v11M124 38v11" stroke="#ffe9b8" stroke-width="1.6" stroke-dasharray="1.500 2"/><path d="M99 51h4M107 51h4M101 57c2 2 6 2 8 0" stroke="#2a1b10" stroke-width="1.700" fill="none" stroke-linecap="round"/><circle cx="105" cy="99" r="12" fill="#ffe9b8" stroke="#d9a441" stroke-width="2"/><path d="M105 107c-6-4.500-8.500-7-8.500-10.200 0-3.600 6-4.500 8.500-.8 2.500-3.700 8.500-2.800 8.500.8 0 3.200-2.500 5.700-8.500 10.200z" fill="#e8483a"/><g stroke="#d9a441" stroke-width="1.200" opacity=".55"><path d="M20 8v118M30 8v118M40 8v118M50 8v118M160 8v118M170 8v118M180 8v118M190 8v118"/></g><path d="M10 4h190v7H10z" fill="#7d1f1a" stroke="#d9a441" stroke-width="1.500"/></svg>';
const SHUT = '<svg viewBox="0 0 210 132" aria-hidden="true"><path d="M55 14h100v118H55z" fill="#45110d"/><path d="M61 20h43v112H61zM106 20h43v112h-43z" fill="#6b1a15" stroke="#2a0907" stroke-width="1.500"/><g fill="#8a6a3a"><circle cx="72" cy="34" r="2.600"/><circle cx="92" cy="34" r="2.600"/><circle cx="118" cy="34" r="2.600"/><circle cx="138" cy="34" r="2.600"/><circle cx="72" cy="56" r="2.600"/><circle cx="92" cy="56" r="2.600"/><circle cx="118" cy="56" r="2.600"/><circle cx="138" cy="56" r="2.600"/><circle cx="72" cy="110" r="2.600"/><circle cx="92" cy="110" r="2.600"/><circle cx="118" cy="110" r="2.600"/><circle cx="138" cy="110" r="2.600"/></g><path d="M82 76h46v9H82z" fill="#8a6a3a" stroke="#2a0907" stroke-width="1.500"/><path d="M40 6h130l10 12H30z" fill="#27423f"/><g fill="#2a2d45" stroke="#565d8c" stroke-width="1.500"><rect x="20" y="58" width="16" height="22" rx="6"/><rect x="174" y="58" width="16" height="22" rx="6"/></g><path d="M28 58V42M182 58V42" stroke="#565d8c" stroke-width="1.500"/></svg>';
// 임금의 자리에 적힌 글: 『素問』 靈蘭秘典論
const THRONE = { c: [['心', '심'], ['者', '자'], [','], ['君', '군'], ['主', '주'], ['之', '지'], ['官', '관'], ['也', '야'], [','], ['神', '신'], ['明', '명'], ['出', '출'], ['焉', '언']], link: [] };
async function endRun() {
  const S = G.S; if (!S || G.ended) return;
  G.ended = true; G.run = false; G.busy = true; JU.rush = false; bedStop(); note();
  const r = MJ.result(S), had = peeled(); MJ.note(db, S); ST.end(r.pass ? 'clear' : 'loss', { points: r.lamps });
  const id = S.topic, lv0 = S.lv, auto = !fixedLv(), p = db.pal[id] || (db.pal[id] = { best: 0, runs: 0, pass: false });
  if (!p.by) { p.top = p.pass ? 2 : 0; p.by = p.runs ? { 2: p.best } : {}; }      // 난이도가 생기기 전의 기록은 2단의 것이다
  const isBest = p.by[lv0] !== undefined && r.lamps > p.by[lv0], lv1 = auto ? MJ.adapt(lv0, r) : lv0, had2 = met2(id);
  p.runs++; p.best = Math.max(p.best, r.lamps); p.by[lv0] = Math.max(p.by[lv0] || 0, r.lamps); if (r.pass) { p.pass = true; p.top = Math.max(p.top, lv0); }
  if (auto) db.lv[id] = lv1;                                // 직접 고른 판은 맞춤 단을 움직이지 않는다
  save();
  const more = !had2 && met2(id) && lv1 === 2;              // 다음 판부터 둘째 원문이 섞인다
  const lvLine = !auto ? `난이도 ${lvName(lv0)}(직접 고름)` : lv1 === lv0 ? `맞춤 난이도: 다음 판도 <b>${lvName(lv0)}</b>${lv0 < MJ.TOP ? `. 등불을 ${MJ.FIT.up}개 이상 켜고 임금을 만나면 한 단 오른다` : ''}` : `맞춤 난이도: 다음 판은 <b>${lvName(lv1)}</b>${pp(MJ.level(lv1).name, '으로', '로')} ${lv1 > lv0 ? '오른다' : '내린다'}. ${lvText(MJ.level(lv1))}`;
  const miss = [], put = (c, i) => { if (!miss.some(m => m.c === c && m.i === i)) miss.push({ c, i }); };
  S.log.forEach(c => { if (!c.ok) put(c.t, c.li.t); if (c.named && !c.nameOk) put(c.z, c.li.z); if (c.bad) put(c.y, c.li.y); });
  const nm = peeled() - had;
  ov('end', `<div class="king${r.pass ? '' : ' no'}">${r.pass ? KING + lineHTML(THRONE) : SHUT}</div>
    <p class="verdict${r.pass ? ' pass' : ''}">${r.pass ? '아홉 문을 지나 임금 앞에 섰다. 심장은 임금이고, 거기서 밝은 정신이 나온다.' : `${NTH[r.gates - 1]} 문에서 쫓겨났다.`}</p>
    <div class="tally"><i class="lampi"></i><span><b id="endN">0</b> <span class="of">/ ${r.max}</span></span></div>
    <p class="sum">진짜를 가려낸 문 ${r.right} · 누구의 말인지 맞힌 문 ${r.named} · 빈 글자를 한 번에 채운 문 ${r.keyed}${isBest ? ' · 새 기록' : ''}${nm > 0 ? ` · 새로 벗긴 가면 ${nm}` : ''}</p>
    <p class="sum fine" id="endLv">${lvLine}</p>
    ${more ? '<p class="sum fine">2단에서는 다음부터 같은 사람의 둘째 원문도 나온다.</p>' : ''}
    ${miss.length ? `<h3>이번에 놓친 것</h3>${miss.map(m => entry(m.c, [m.i])).join('')}` : ''}
    <div class="row"><button class="big" data-act="again" data-k="again">한 번 더</button><button class="big ghost" data-act="home" data-k="home">궁 고르기</button></div>`);
  if (r.pass) { JU.play('gong', { g: .5 }); JU.play('run', { notes: [5, 7, 9, 10, 12, 14, 17], at: .2, gap: .1 }); JU.feel('gong'); const m = JU.mid($('ovBody').querySelector('.king')); JU.burst(m.x, m.y, { n: 30, colors: LAMP, speed: 460, life: 1100, grav: 320 }); JU.flash('#ffe9b8', { a: .4, ms: 420 }); }
  else { JU.play('shut', { g: .8 }); JU.play('drum', { f: 58, g: .5, at: .12 }); JU.feel('lose'); }
  await JU.wait(420);
  if (G.S !== S || G.ovId !== 'end') return;
  await JU.count($('endN'), 0, r.lamps, { ms: 900, steps: 27, note: 5, climb: 9 });
  JU.punch($('endN'), { s: 1.25 }); G.busy = false; sync();
}

// ---------- 겹쳐 뜨는 창 ----------
function ov(id, html, done) {
  G.ovId = id; G.ovDone = done || null;
  $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0;
  JU.enter($('ovBox'), { y: 18, ms: 180, s: .98 });
  sync();
  if (!PD.on) { const f = $('ovBody').querySelector('.big'); if (f && f.focus) f.focus({ preventScroll: true }); }
}
function ovClose() {
  if ($('ov').hidden || G.ovId === 'end' || G.ovId === 'intro') return;      // 판의 시작 · 끝 창은 제 단추로만 닫힌다
  $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 }); G.since = performance.now();
  const f = G.ovDone; G.ovDone = null; if (f) f(); else focusGo();
  sync();
}
// 학설첩: 한 사람에 한 칸. 원문마다 책 이름 · 독음 · 뜻 · 외우는 문장이 붙는다
function entry(c, only) {
  const p = who(c), n = db.mask[c.id];
  return `<div class="ent">${icon(c.ic)}<div><div class="hd">${rb(p.han, p.ko)}${p.aka ? `<span class="aka">${esc(p.aka)}</span>` : ''}<span class="tag">${esc(c.tag)}</span>${n ? '<span class="pl">가면을 벗김</span>' : ''}</div>
    ${c.lines.map((l, i) => only && only.indexOf(i) < 0 ? '' : `<div class="one">${srcHTML(l)}${lineHTML(l, { k: true })}<span class="mean">${esc(l.mean)}</span>${l.say.length ? `<span class="say">${sayHTML(l)}</span>` : ''}${l.note ? `<p class="fine">${annot(l.note)}</p>` : ''}</div>`).join('')}
    ${!only && p.note ? `<p class="fine">${annot(p.note)}</p>` : ''}</div></div>`;
}
function bookBody(id, warn) {
  const t = D.topic[id], cs = D.claims.filter(c => c.t === id);
  return `<h2>학설첩 <small>${esc(t.q)}</small></h2>
    <div class="tabs">${D.topics.map(x => `<button data-tab="${x.id}" data-k="tab${x.id}" class="${x.id === id ? 'on' : ''}">${rb(x.han, x.ko)}</button>`).join('')}</div>
    ${warn ? '<p class="fine warn">학설첩을 폈다. 이번 등불은 켜지지 않는다.</p>' : ''}
    ${t.camps ? t.camps.map(k => `<div class="gh">${rb(k.han, k.ko)}</div>${cs.filter(c => c.camp === k.id).map(c => entry(c)).join('')}`).join('') : cs.map(c => entry(c)).join('')}
    <div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
}
// id 를 주면 그 궁의 학설첩(처음 화면에서). 놀이 중에 펴면 지금 하는 일의 등불이 안 켜진다
function openBook(id) {
  const S = G.S, back = G.ovId === 'intro' && !$('ov').hidden ? intro : null;
  if ((!$('ov').hidden && !back) || G.busy) return;
  if (S && G.run && !S.L.open) return no(ONLY);
  let warn = false;
  if (S && G.run && MJ.step(S) >= 0) { MJ.help(S, 'book'); ST.hint('학설첩'); warn = true; }
  const t = id && id !== 'all' ? id : S && S.cur ? S.cur.topic : S && S.topic !== 'all' ? S.topic : 'sb';
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page'); G.warn = warn;
  ov('book', bookBody(t, warn), back || (warn && S.phase === 'face' ? () => { const e = $('cost'); if (e) { e.textContent = '도움을 받아서 이번 등불은 켜지지 않는다.'; e.className = 'used'; } } : null)); G.tab = t;
}
function turn(id) {
  if (G.ovId !== 'book' || $('ov').hidden || !D.topic[id]) return;
  G.tab = id; $('ovBody').innerHTML = bookBody(id, G.warn); $('ovBody').scrollTop = 0; JU.play('paper', { g: .24 }); JU.feel('page');
  sync(); if (PD.on) { const b = $('ovBody').querySelector(`[data-tab="${id}"]`); if (b) PD.set(b, false, true); }
}
const turnBy = d => { const ids = D.topics.map(t => t.id); turn(ids[(ids.indexOf(G.tab) + d + ids.length) % ids.length]); };
function openHow() {
  if (!$('ov').hidden || G.busy) return;
  JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>놀이법</h2>
    <ol>
      <li><b>누가 진짜인가.</b> 문마다 문지기가 둘 선다. 이름과 원문이 맞는 쪽이 진짜다. 가짜를 고르면 초롱이 하나 꺼지고, 다 꺼지면 쫓겨난다.</li>
      <li><b>누구의 말인가.</b> 가짜는 남의 이름과 물건을 빌렸지만 입에서는 제 스승의 원문이 나온다. 그 원문을 말한 사람을 고른다.</li>
      <li><b>본디 무어라 했나.</b> 이름을 빼앗긴 사람의 원문에서 빈 글자를 채운다. 다 채우면 문이 열린다.</li>
      <li>셋을 도움 없이 한 번에 맞힐 때마다 <b>등불</b>이 하나 켜진다. 아홉 문에 ${MAX}개.</li>
      <li>틀린 학설은 두 문 뒤부터 다시 나온다. 2단부터는 누구의 말인지 도움 없이 맞힌 학설이 <b>벗긴 가면</b>으로 남는다. 모두 ${D.claims.length}개.</li>
      <li><b>난이도</b>는 세 단이다. 「맞춤」이면 궁마다 1단에서 시작해, 등불을 ${MJ.FIT.up}개 이상 켜고 임금을 만나면 오르고, 쫓겨나거나 ${MJ.FIT.down}개가 안 되면 내린다. 직접 골라 둘 수도 있다.${MJ.LEVELS.map(L => `<br><b>${lvName(L.n)}</b> ${lvText(L)}`).join('')}</li>
    </ol>
    <p>도움 셋: <b>맥 짚기</b>(거짓말하는 쪽의 맥이 빠르다) · <b>뜻 · 물건 보기</b> · <b>학설첩</b>. 도움을 받은 자리에서는 등불이 켜지지 않는다.</p>
    <p class="fine">글쇠: <b>F</b>(또는 ←) 왼쪽, <b>J</b>(또는 →) 오른쪽 문지기 · 네 칸은 화살표가 그 자리의 칸 · <b>Enter</b> 들어간다 · <b>D</b> 맥 짚기 · <b>S</b> 뜻 · 물건 · <b>R</b> 학설첩 · <b>M</b> 소리.</p>
    <p class="fine padonly">컨트롤러: <b>L</b> 왼쪽, <b>R</b> 오른쪽 문지기 · <b>X</b> 맥 짚기 · <b>Y</b> 뜻 · 물건 · 네 칸은 <b>X · Y · A · B</b> 가 그 자리의 칸이고 이때 뜻 · 물건은 <b>L</b> · <b>+</b> 학설첩 · <b>−</b> 놀이법.</p>
    <p class="fine">외우는 문장과 물건은 직접 써 둔 노랫말에서, 원문은 총강과 고전에서 옮겼다. 책마다 글자가 조금 다른 곳은 학설첩에 적어 두었다.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (!$('ov').hidden || G.busy) return;
  ov('quit', `<h2>여기서 돌아갈까</h2><p>돌아가면 이번 판의 등불은 기록에 남지 않는다.</p><div class="row"><button class="big" data-act="close" data-k="close">계속한다</button><button class="big ghost" data-act="home" data-k="home">돌아간다</button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  how: openHow, book: () => openBook(), quit: openQuit, close: ovClose, enter, go: goIn, pulse, mean: peek,
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (db.sound) { JU.unlock(); JU.play('wood'); } if (G.S && G.run) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  dual() { DS.go(); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  lv(t) { const v = t.dataset.lv; db.lvMode = v === 'auto' ? 'auto' : MJ.level(v).n; save(); JU.play('tick', { f: JU.note(5 + 2 * (db.lvMode === 'auto' ? 0 : db.lvMode)), g: .16 }); JU.feel('tap'); drawLv(); drawPals(); PD.sync(); },
  again() { const id = G.S.topic; $('ov').hidden = true; G.ovId = ''; start(id); },
  home() { title(); },
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button');
  if (!t) { if (e.target === $('ov')) ovClose(); return; }
  JU.unlock();
  if (t.dataset.side) return pick(t.dataset.side);
  if (t.dataset.tile !== undefined) return tileAt(+t.dataset.tile);
  if (t.dataset.pal) return start(t.dataset.pal);
  if (t.dataset.bookof) return openBook(t.dataset.bookof);
  if (t.dataset.tab) return turn(t.dataset.tab);
  const f = ACT[t.dataset.act]; if (f) f(t);
});
// 연출이 도는 동안 한 번 더 누르면 남은 연출을 건너뛴다
document.addEventListener('pointerdown', () => { if (G.busy) JU.rush = true; });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { ovClose(); return; }
  // 글자 글쇠는 자리(code)로 읽는다: 한글 자판 상태에서도 그대로 먹는다
  const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'm' && !e.repeat) return ACT.sound();
  if (!$('ov').hidden) { if (G.ovId === 'book' && k === 'r' && !e.repeat) ovClose(); return; }
  const S = G.S; if (!S || !G.run || e.repeat) return;
  const arrow = ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].indexOf(k); if (arrow >= 0) e.preventDefault();
  if (G.busy) { if (arrow >= 0 || k === 'Enter' || k === ' ' || k === 'f' || k === 'j') JU.rush = true; return; }
  if (k === 'r') return openBook();
  if (k === 's') return peek();
  if (S.phase === 'face') {
    if (k === 'f' || k === 'ArrowLeft') return pick('l');
    if (k === 'j' || k === 'ArrowRight') return pick('r');
    if (k === 'd') return pulse();
  } else if (S.phase === 'open') { if (k === 'ArrowUp') goIn(); }
  else if (arrow >= 0) tileAt(arrow);
});

// ---------- 컨트롤러 ----------
// 네 칸이 마름모로 놓이면 X · Y · A · B 가 곧 그 자리의 칸이다. A 는 짚은 단추를 누르는 글쇠라서, 방향 단추를 안 쓴 동안은 A 자리의 칸을 짚어 두고 테를 숨긴다
const tiles = () => { const S = G.S; return !!(S && G.run && $('ov').hidden && (S.phase === 'mask' || S.phase === 'lock')); };
const facing = () => { const S = G.S; return !!(S && G.run && $('ov').hidden && S.phase === 'face'); };
const spot = k => ({ ok: PD.flip ? 3 : 2, back: PD.flip ? 2 : 3, x: PD.flip ? 1 : 0, y: PD.flip ? 0 : 1 })[k];
const tileEl = i => { const e = $('desk').querySelector(`[data-tile="${i}"]`); return e && !e.disabled ? e : null; };
const diamond = () => { const r = [0, 1, 2].map(i => { const e = $('desk').querySelector(`[data-tile="${i}"]`); return e && e.getBoundingClientRect(); }); return r[0] ? r[1].top > r[0].top + 8 && r[1].left < r[0].left : !!r[1] && r[2].left > r[1].left; };      // 좁은 화면에서는 네 칸이 줄로 놓인다. 칸이 둘이면 언제나 왼쪽 · 오른쪽이다
const hasTile = i => !!$('desk').querySelector(`[data-tile="${i}"]`);
function sync() { document.body.classList.remove('padmoved'); PD.sync(); if (PD.on && tiles()) PD.set(tileEl(spot('ok')), false, true); }
const shoulder = side => { if (facing()) pick(side); else if (tiles()) peek(); else if (!$('ov').hidden && G.ovId === 'book') turnBy(side === 'l' ? -1 : 1); };
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : 'g' + G.S.gate + G.S.phase + (G.S.cur ? G.S.cur.at : 0),
  pick: (ls, ctx) => {
    if (ctx[0] === 'o') return ls.find(e => e.classList.contains('big')) || ls[0] || null;
    if (ctx === 't') return ls.find(e => e.dataset.pal !== undefined) || null;
    if (tiles()) return tileEl(spot('ok'));
    return ls.find(e => e.id === 'btnGo') || null;        // 가려내기에서는 미리 짚지 않는다: 앞 화면의 A 가 이어져 한쪽을 고르지 않게
  },
  dir: (d, cur) => {
    if (facing() && !(cur && cur.closest('#desk,#hud'))) { if (d === 1) return $('gL'); if (d === 2) return $('gR'); if (d === 4) return $('desk').querySelector('.help:not(:disabled)'); return null; }
    if (tiles() && (!cur || cur.dataset.tile !== undefined) && diamond()) {
      const e = tileEl([1, 2, 0, 3][d - 1]); if (e && (e !== cur || !document.body.classList.contains('padmoved'))) return e;
      if (d === 1) return $('desk').querySelector('.help');                        // 왼쪽 칸에서 한 번 더 왼쪽: 도움 단추로
    }
    return null;
  },
  zone: el => el.closest('#hud') ? 'hud' : el.closest('.dia') ? 'dia' : el.closest('#desk') ? 'desk' : el.closest('#gate') ? 'gate' : '',
  wrap: () => false,
  scroll: () => !$('ov').hidden ? $('ovBody') : G.S && $('gate').scrollHeight > $('gate').clientHeight + 4 ? $('gate') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { document.body.classList.add('padmoved'); JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; },
  back: () => !$('ov').hidden && G.ovId === 'intro' ? ACT.home : !$('ov').hidden && G.ovId !== 'end' ? ovClose : G.busy ? PD.wait : tiles() && hasTile(spot('back')) ? () => tileAt(spot('back')) : null,      // 네 칸이 놓인 동안 B 는 그 자리의 칸이다. 칸이 둘뿐이라 그 자리가 비었으면 첫 화면으로 나가는 단추다
  on: {
    x: () => { if (facing()) pulse(); else if (tiles()) tileAt(spot('x')); },
    y: () => { if (facing()) peek(); else if (tiles()) tileAt(spot('y')); },
    l: () => shoulder('l'), zl: () => shoulder('l'), r: () => shoulder('r'), zr: () => shoulder('r'),
    plus: () => { if (!$('ov').hidden) { if (G.ovId === 'book') ovClose(); else if (G.ovId === 'intro') openBook(); } else openBook(); },
    minus: () => { if (!$('ov').hidden) { if (G.ovId === 'how') ovClose(); } else openHow(); },
  },
});

// ---------- 시작 ----------
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  DS.init({ audio: () => JU.A && JU.A.ctx });
  title();
  if (Q.has('go') && PAL.indexOf(Q.get('go')) >= 0) start(Q.get('go'));
  if (!JU.fast) requestAnimationFrame(frame);
}
window.MUNJIGI = { G, D, R, MJ, RD, beat, seats, db: () => db };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
