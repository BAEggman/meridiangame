/* 구리 사람 — 화면 · 소리 · 조작. 규칙은 core.js(GU), 그림은 icons.js, 손맛과 소리는 kit/juice.js(JU), 컨트롤러는 kit/pad.js(PD), 한자와 독음은 kit/hanja.js(HN). */
const $ = id => document.getElementById(id);
const { esc, pp, cell, rb, annot } = HN;
const D = GU.load(DATA), R = GU.RULE, N = D.F.length;
const KEY = 'guri.v1';
let db = { sound: true, buzz: true, aBelow: false, guide: 'slow', best: {}, f: {} };
const G = { P: null, exam: '', seed: 0, foe: 0, t: 0, log: [], rows: [], cur: null, out: {}, tries: 0, rv: [], phase: '', run: false, busy: false, ended: false, miss: 0, helps: 0, peeked: false, note: null, ovId: '', ovDone: null, tab: '', last: -1, say: 0 };
const Q = new URLSearchParams(location.search);
const hot = window.claude && window.claude.hot;
const EXAM = {
  eum: { name: '초시', sub: '음경', q: '음경의 처방 열둘 · 대롱 셋', cl: 'five' },
  yang: { name: '초시', sub: '양경', q: '양경의 처방 열둘 · 대롱 셋', cl: 'nan64' },
  bok: { name: '복시', sub: '열두 경', q: '처방 스물넷 · 대롱 넷', cl: 'nan68' },
  chwi: { name: '취재', sub: '혈 이름의 글자까지', q: '처방 스물넷 · 대롱 다섯', cl: 'yo' },
};
const FOE = ['의생', '의관', '어의'], NUM = ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟'], NTH = ['첫', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째'];
const GUIDES = ['slow', 'keep', 'bare'], GUIDE = { slow: '점점 가림', keep: '늘 보임', bare: '처음부터 가림' };
const BU = '#c23327', XI = '#2c4f8f', WATER = '#3d97c9';

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db);
  if (GUIDES.indexOf(db.guide) < 0) db.guide = 'slow';
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const anim = (el, fr, o) => { if (!el || !el.animate || JU.fast) return null; try { return el.animate(fr, o); } catch (e) { return null; } };

// ---------- 한자와 독음 ----------
D.pts.forEach(p => HN.learn(p.han, p.ko)); D.order.forEach(m => { HN.learn(D.mer[m].han, D.mer[m].ko); HN.learn(D.mer[m].full, D.mer[m].fko); }); D.el.forEach((h, i) => HN.learn(h, D.elko[i])); D.pos.forEach((h, i) => HN.learn(h, D.posko[i]));
HN.learn('補瀉正勝格陰陽', '보사정승격음양');
// 고전 원문. 저마다 책 이름과 뜻이 붙는다(뜻은 여기서 지은 우리말)
const CLASSIC = {
  dongin: { h: '中穴則針入而汞出, 稍差則針不可入矣.', k: '중혈즉침입이홍출 초차즉침불가입의', book: '齊東野語', bko: '제동야어', mean: '혈에 맞으면 침이 들어가 수은이 나오고, 조금만 어긋나도 침이 들어가지 않는다.' },
  five: { h: '所出爲井, 所溜爲滎, 所注爲腧, 所行爲經, 所入爲合.', k: '소출위정 소류위형 소주위수 소행위경 소입위합', book: '靈樞 九鍼十二原', bko: '영추 구침십이원', mean: '나오는 데가 정, 흐르기 시작하는 데가 형, 쏟아져 모이는 데가 수, 지나가는 데가 경, 들어가는 데가 합이다.' },
  nan64: { h: '陰井木, 陽井金. 陰滎火, 陽滎水. 陰兪土, 陽兪木. 陰經金, 陽經火. 陰合水, 陽合土.', k: '음정목 양정금 음형화 양형수 음수토 양수목 음경금 양경화 음합수 양합토', book: '難經 六十四難', bko: '난경 육십사난', mean: '음경은 정혈이 목에서, 양경은 정혈이 금에서 떠나 저마다 상생 차례로 간다.' },
  nan68: { h: '井主心下滿, 滎主身熱, 兪主體重節痛, 經主喘咳寒熱, 合主逆氣而泄.', k: '정주심하만 형주신열 수주체중절통 경주천해한열 합주역기이설', book: '難經 六十八難', bko: '난경 육십팔난', mean: '정혈은 명치 밑이 그득한 데, 형혈은 몸의 열, 수혈은 몸이 무겁고 마디가 아픈 데, 경혈은 숨차고 기침하며 추웠다 더웠다 하는 데, 합혈은 기가 치밀고 설사하는 데를 맡는다.' },
  yo: { h: '知其要者, 一言而終. 不知其要, 流散無窮.', k: '지기요자 일언이종 부지기요 유산무궁', book: '靈樞 九鍼十二原', bko: '영추 구침십이원', mean: '요점을 아는 이는 한마디로 끝내고, 모르는 이는 끝없이 흩어진다.' },
  bosa: { h: '虛者補其母, 實者瀉其子. 當先補之, 然後瀉之.', k: '허자보기모 실자사기자 당선보지 연후사지', book: '難經 六十九難', bko: '난경 육십구난', mean: '비면 그 어미를 보하고, 차면 그 자식을 사한다. 먼저 보하고 그다음에 사한다.' },
};
const classic = (id, o) => HN.classic(CLASSIC[id], o);

// ---------- 경과 처방 ----------
const F = D.F, mer = i => D.mer[F[i].m];
const gName = g => g > 0 ? '정격' : '승격', gHan = g => g > 0 ? '正格' : '勝格';
const fName = i => `${mer(i).ko} ${gName(F[i].g)}`, fHTML = i => `<span class="nb">${rb(mer(i).han, mer(i).ko)}${rb(gHan(F[i].g), gName(F[i].g), F[i].g > 0 ? 'jg' : 'sg')}</span>`;
const ptRB = i => rb(D.pts[i].han, D.pts[i].ko);
const rxKey = i => F[i].m + (F[i].g > 0 ? '+' : '-');
const sayHTML = i => F[i].say.map(s => s.length > 1 ? `<em class="k${s[1]}">${esc(s[0])}</em>` : esc(s[0])).join('');
// 처방 한 장: 네 혈 + 외우는 문장. miss = 이번에 맞힌 자리(없으면 다 보통)
function rxCard(i, hit, o = {}) {
  const one = k => `<span class="pt e${D.pts[F[i].p[k]].el}${hit && !hit[k] ? ' no' : ''}">${FLAG(D.pts[F[i].p[k]].el)}${ptRB(F[i].p[k])}</span>`;
  return `<div class="rxc"><div class="hd">${fHTML(i)}</div><div class="four"><span class="grp bu">${cell('補', '보')}${one(0)}${one(1)}</span><span class="grp xi">${cell('瀉', '사')}${one(2)}${one(3)}</span></div>${o.bare ? '' : `<p class="mn">${sayHTML(i)}</p>`}</div>`;
}

// ---------- 조건을 글로 ----------
const OPT = GU.OPT, CARD = GU.CARD;
const optKo = o => { const t = OPT[o].t; return typeof t === 'string' ? t : t.el !== undefined ? D.elko[t.el] : t.pos !== undefined ? D.posko[t.pos] : t.ko; };
const optHTML = o => { const t = OPT[o].t; return typeof t === 'string' ? `<span class="tx">${annot(t)}</span>` : t.el !== undefined ? cell(D.el[t.el], D.elko[t.el]) : t.pos !== undefined ? cell(D.pos[t.pos], D.posko[t.pos]) : rb(t.h, t.ko); };
const optCls = o => { const t = OPT[o].t; return t.el !== undefined ? ' e' + t.el : t.pos !== undefined ? ' ps' : typeof t === 'string' ? ' tx' : ' hn'; };
// 섞인 대롱 · 풀이에 쓰는 한 줄 글. tiny = 대롱에 적는 짧은 말
function brief(o, tiny) {
  const c = CARD[OPT[o].card].id, h = optHTML(o), k = optKo(o);
  if (c === 'je') return `제 경이 ${h}`;
  if (c === 'bo') return `${h}${pp(k, '을', '를')} 보한다`;
  if (c === 'sa') return `${h}${pp(k, '을', '를')} 사한다`;
  if (c === 'bp') return `${h}${pp(k, '을', '를')} 보한다`;
  if (c === 'sp') return `${h}${pp(k, '을', '를')} 사한다`;
  if (/^yuk/.test(c)) return `제 경이 ${h}`;
  if (c === 'bf') return `보하는 본혈이 ${tiny ? k.slice(0, 2) : k}`;
  if (c === 'sf') return `사하는 본혈이 ${tiny ? k.slice(0, 2) : k}`;
  if (c === 'tip') return `${k}이 ${tiny ? '끝 쪽' : '끝에 더 가깝다'}`;
  if (CARD[c].kind === 'name') return `${annot(CARD[c].t)} ${k}`;
  return h;
}
// 진짜 조건 하나를 온전한 말로
const law = o => { const c = CARD[OPT[o].card]; return /^(je|bo|sa|bp|sp)$/.test(c.id) ? `${c.t} ${optHTML(o)}` : brief(o); };
const tubeName = b => b.card === 'mix' ? '셋 가운데 하나' : CARD[b.card].t;
const MARK = ['①', '②', '③'];

// ---------- 처음 화면 ----------
const starsOf = id => (db.best[id] && db.best[id].stars) || [false, false, false];
const foeOf = id => (db.best[id] && db.best[id].foe) || 0;
const known = () => F.filter(f => db.f[rxKey(f.i)] && db.f[rxKey(f.i)].ok > 0).length;
function title() {
  ST.end('quit');                                          // 끝나기 전에 나오면 그만둔 판으로 남는다
  bedStop(); Object.assign(G, { P: null, run: false, busy: false, cur: null, phase: '', ovId: '' }); JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true;
  if (!$('hero').firstChild) { const k = F.findIndex(f => f.m === 'LU' && f.g > 0); $('hero').innerHTML = MAN('h', F[k].p.map((pt, j) => JET(...holeOf(pt), -1, j)).join('') + pinsOf(F[k].p.map((pt, j) => ({ pt, bu: j < 2 }))).svg); $('hero').firstChild.classList.add('win'); }
  $('motto').innerHTML = classic('dongin');
  $('exams').innerHTML = GU.EXAMS.map(E => { const x = EXAM[E.id], b = db.best[E.id]; return `<li><button class="exam" data-exam="${E.id}" data-k="x${E.id}"><span class="en"><b>${x.name}</b><small>${x.sub}</small></span><span class="eq">${x.q}</span><span class="ss">${starsOf(E.id).map(STAR).join('')}</span><span class="rec">${b && b.runs ? `${b.runs}번 가운데 ${b.wins}번 맞힘${b.quick ? ` · 빠르면 ${b.quick}차례` : ''}` : '아직 안 봄'} · 상대 ${FOE[foeOf(E.id)]}</span></button></li>`; }).join('');
  setOpts(); PD.note(); sync();
}
function setOpts() {
  $('btnGuide').textContent = '네 혈: ' + GUIDE[db.guide];
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('optNote').textContent = { slow: '처음 놓는 처방은 네 혈을 보여 준다. 다음부터는 가리고, 틀리면 다시 보여 준다.', keep: '처방을 놓을 때마다 네 혈을 보여 준다.', bare: '처음 놓는 처방도 네 혈을 안 보여 준다.' }[db.guide] + ` · 안 보고 맞힌 처방 ${known()} / ${N}`;
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추로 옮기고 <b>A</b> 고르기 · <b>B</b> 거두기 · <b>Y</b> 처방 지우기 · <b>L</b> 대롱과 표 사이 · <b>X</b> 차례 끝내기 · <b>R</b> 답 내기 · <b>ZL</b> 훈수 · <b>ZR</b> 네 혈 보기 · <b>+</b> 처방 표. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A, <b>${st.flip ? '오른쪽' : '아래쪽'}</b>이 B. ${st.flip ? '닌텐도 자리로 돌아가려면' : '아래쪽 단추로 정하고 싶으면'} 「A · B 바꾸기」를 누른다.`;
}

// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: sj/처방/혈. 사암진법과 같은 열쇠를 써서 두 놀이의 기록이 한 문제로 이어진다
const stKey = (i, k) => { const p = D.pts[F[i].p[k]]; return [`sj/${rxKey(i)}/${p.han}`, `${fName(i)} ${k < 2 ? '보' : '사'} → ${p.han} ${p.ko}`]; };

// ---------- 시험 하나 ----------
// 품은 처방은 아직 안 보고 맞힌 적이 없는 것에서 더 자주 나온다
const like = (pool, rnd) => { const weak = pool.filter(i => !(db.f[rxKey(i)] && db.f[rxKey(i)].ok > 0)), ls = weak.length && rnd() < .7 ? weak : pool; return ls[Math.floor(rnd() * ls.length)]; };
function start(id, seed) {
  JU.unlock();
  const s = seed !== undefined ? seed : Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0, foe = foeOf(id), P = GU.make(id, s, Q.has('seed') || seed !== undefined ? null : like);
  Object.assign(G, { P, exam: id, seed: s, foe, t: 0, log: [], rows: [], cur: null, out: {}, tries: R.tries, rv: GU.rival(P, foe), phase: 'idle', run: false, busy: false, ended: false, miss: 0, helps: 0, peeked: false, note: null, last: -1, lastHit: null });
  JU.rush = false;
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('desk').innerHTML = '';
  $('fig').innerHTML = MAN('g', '<g id="pins"></g><g id="jets"></g>'); $('flags').innerHTML = '';
  drawRack(); paint(); desk(); intro();
}
const E = () => GU.exam(G.exam);
function intro() {
  const x = EXAM[G.exam], e = E(), who = { eum: '음경의 정격과 승격, 열둘', yang: '양경의 정격과 승격, 열둘' }[G.exam] || '정격과 승격, 스물넷';
  JU.play('paper', { g: .26 }); JU.feel('page');
  ov('intro', `<h2>${x.name} <small>${x.sub}</small></h2><ol>
    <li>구리 사람이 <b>처방 하나</b>를 품고 있다. ${who} 가운데 하나다.</li>
    <li>처방을 골라 네 혈에 침을 놓고 대롱을 연다. 한 차례에 <b>${NUM[e.open - 1]}</b>까지. 침이 빗나가면 그만큼 덜 열린다.</li>
    <li>대롱에 적힌 조건은 <b>하나만 진짜</b>다. 놓은 처방이 진짜 조건에 맞으면 물이 나오고, 안 맞으면 마른다.</li>
    <li>품은 처방은 <b>모든 대롱의 진짜 조건</b>에 맞는다. 알아냈으면 그 처방에 침을 놓고 답을 낸다. 기회는 ${NUM[R.tries - 1]}.</li>
    <li>옆방에서 <b>${FOE[G.foe]}</b>${pp(FOE[G.foe], '이', '가')} 같은 문제를 푼다. ${NUM[R.long - 1]} 차례 안에, 늦지 않게 맞힌다.</li>
    ${e.kinds.indexOf('mix') >= 0 ? '<li>「셋 가운데 하나」라고 적힌 대롱은 서로 다른 조건이 섞여 있다. 놓은 처방이 둘에 맞을 수도, 하나도 안 맞을 수도 있다.</li>' : ''}</ol>${classic(x.cl)}
    <div class="row"><button class="big" data-act="enter" data-k="enter">시험을 본다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="table" data-k="table">처방 표 먼저 보기<kbd class="padonly">+</kbd></button><button class="big ghost" data-act="home" data-k="home">돌아가기</button></div>`);
}
function enter() {
  if (!G.P || G.run) return;
  $('ov').hidden = true; G.ovId = ''; G.run = true; G.peeked = false;
  ST.begin('guri', { mode: EXAM[G.exam].sub, name: EXAM[G.exam].name, n: GU.EXAMS.indexOf(E()) + 1, level: '상대 ' + FOE[G.foe] });
  bedStart(); turnOpen();
}
function turnOpen() {
  if (!G.P || G.ended) return;
  G.busy = false; G.cur = null; G.phase = 'idle'; JU.rush = false;
  pins([]); paint(); desk();
  JU.play('drip', { f: 760, g: .3 }); JU.play('drip', { f: 1010, g: .2, at: .16 }); JU.feel('tap');
  if (JU.bed.on) JU.bed.bpm = tempo();
  look(); focusGo(); sync();
}

// ---------- 그리기: 대롱 ----------
const lefts = () => GU.left(G.P, G.log);
function drawRack() {
  const P = G.P, el = $('rack'), n = P.tubes.length; el.className = 'n' + n; el.style.setProperty('--cols', P.tubes.map(b => `minmax(0, ${b.card === 'mix' ? 1.4 : 1}fr)`).join(' '));      // 섞인 대롱은 글이 길어 조금 넓다. 적은 줄도 같은 폭을 쓴다
  const card = (b, k) => b.card === 'mix' ? b.o.map((o, j) => `<span class="op ln" data-o="${o}"><u>${MARK[j]}</u>${brief(o, true)}</span>`).join('') : b.o.map(o => `<span class="op${optCls(o)}" data-o="${o}">${optHTML(o)}</span>`).join('');
  el.innerHTML = `${PIPE}<span class="corner"></span>${P.tubes.map((b, k) => `<button class="tube" data-tube="${k}" data-k="t${k}" disabled>${SPOUT}<span class="tn">${b.card === 'mix' ? '셋 가운데 하나' : annot(CARD[b.card].t)}</span><span class="os o${b.o.length}${b.card === 'mix' ? ' mix' : ''}">${card(b, k)}</span><kbd class="keyonly">${k + 1}</kbd></button>`).join('')}<ol id="log">${Array.from({ length: R.long }, (_, i) => `<li data-row="${i}"></li>`).join('')}</ol>`;
}
const tubeEl = k => $('rack').querySelector(`[data-tube="${k}"]`);
// 이 처방은 이 대롱의 어느 조건에 맞나
const meets = (i, k) => G.P.tubes[k].o.filter(o => GU.fits(o, i));
const canOpen = k => G.phase === 'open' && !G.busy && G.cur.left > 0 && G.cur.opened.indexOf(k) < 0 && lefts()[k].length > 1;
const liveTubes = () => G.P.tubes.map((_, k) => k).filter(canOpen);
function rack() {
  const P = G.P, L = lefts(), c = G.cur;
  P.tubes.forEach((b, k) => {
    const el = tubeEl(k), done = L[k].length === 1, at = c && G.phase === 'open' ? meets(c.f, k) : [];
    el.disabled = !canOpen(k); el.classList.toggle('can', canOpen(k)); el.classList.toggle('done', done);
    el.querySelectorAll('.op').forEach(q => { const o = q.dataset.o; q.classList.toggle('dead', L[k].indexOf(o) < 0); q.classList.toggle('hit', done && L[k][0] === o); q.classList.toggle('at', at.indexOf(o) >= 0); });
    el.setAttribute('aria-label', `${NTH[k]} 대롱 ${tubeName(b)}: 남은 조건 ${L[k].map(optKo).join(', ')}`);
  });
  $('rack').querySelector('.corner').innerHTML = c && G.phase === 'open' ? `<small>열 수 있는 대롱</small><b>${c.left}</b>` : '';
  for (let i = 0; i < R.long; i++) {
    const li = $('log').children[i], r = G.rows[i] || (i === G.t && c && G.phase === 'open' ? { f: c.f, res: c.res } : null);
    li.className = `${i < G.t ? 'past' : i === G.t ? 'now' : 'next'}${r && r.said === false ? ' bad' : ''}`;
    li.innerHTML = `<span class="fn">${r ? fName(r.f) : `<i>${i + 1}</i>`}</span>` + P.tubes.map((b, k) => {
      if (!r) return '<span></span>'; const m = meets(r.f, k), w = r.res[k], t = b.card === 'mix' ? (m.length ? m.map(o => MARK[b.o.indexOf(o)]).join('') : '없음') : m.map(o => optKo(o).replace(' 있다', '').replace('하는 침', '')).join('');
      return `<span class="${w === undefined ? 'no' : w ? 'wet' : 'dry'}">${w === undefined ? '' : w ? DROP : DRYX}${esc(t)}</span>`;
    }).join('') + (r && r.said === false ? '<em class="wrong">답 아님</em>' : '');
  }
}
function hud() {
  const x = EXAM[G.exam], v = foeNow();
  $('hudName').innerHTML = `${x.name}<small>${x.sub}</small>`;
  $('hudFoe').innerHTML = `${FOEF(G.foe)}<span class="ft"><b>${FOE[G.foe]}</b><small>${v.say ? '답을 냈다' : `남은 처방 <u>${v.left}</u>`}</small></span>`; $('hudFoe').classList.toggle('said', !!v.say);
  $('hudTry').innerHTML = `<small>답 낼 기회</small>${Array.from({ length: R.tries }, (_, i) => `<i class="${i < G.tries ? 'on' : ''}"></i>`).join('')}`;
}
// 상대가 지금 어디까지 왔나: 지난 차례까지의 결과
const foeNow = () => G.t ? G.rv[Math.min(G.t, G.rv.length) - 1] : { left: G.P.pool.length };
function paint() { hud(); rack(); }

// ---------- 그리기: 공책(처방 스물넷)과 책상 ----------
const COLS = [0, 1, 2, 3, 4, 5];
// 자리 → 처방 번호. 줄: 음 정격 · 음 승격 · 양 정격 · 양 승격. 칸: 오행 차례(간 심 심포 비 폐 신 / 담 소장 삼초 위 대장 방광)
const cellF = (row, c) => (row >> 1) * 12 + c * 2 + (row & 1);
const noteRows = () => E().side < 0 ? [0, 1, 2, 3] : E().side ? [2, 3] : [0, 1];
function notes() {
  const rows = noteRows(), free = G.phase === 'idle' && !G.busy, live = G.phase === 'idle' || G.phase === 'open';
  return `<div id="notes" class="r${rows.length}"><span class="nh"></span>${COLS.map(c => { const e = F[cellF(rows[0], c)].el; return `<span class="nh e${e}">${FLAG(e)}${cell(D.el[e], D.elko[e])}</span>`; }).join('')}
    ${rows.map(r => `<span class="rh ${r & 1 ? 'sg' : 'jg'}">${rb(gHan(r & 1 ? -1 : 1), gName(r & 1 ? -1 : 1))}</span>${COLS.map(c => { const i = cellF(r, c), was = G.rows.some(x => x.f === i), now = G.cur && G.cur.f === i; return `<div class="fc${G.out[i] ? ' out' : ''}${was ? ' was' : ''}${now ? ' now' : ''}" data-fc="${i}"><button class="fn" data-f="${i}" data-k="f${i}" aria-label="${fName(i)}${G.out[i] ? ', 지움' : ''}"${free || (live && PD.on) ? '' : ' disabled'}>${rb(mer(i).han, mer(i).ko)}</button><button class="x" data-x="${i}" aria-label="${fName(i)} ${G.out[i] ? '되살리기' : '지우기'}"${live && !G.busy ? '' : ' disabled'}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.500 3.500l9 9M12.500 3.500l-9 9"/></svg></button><svg class="cross" viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true"><path d="M4 38C30 26 66 14 97 5"/></svg></div>`; }).join('')}`).join('')}</div>`;
}
const restN = () => G.P.pool.filter(i => !G.out[i]).length;
function desk() {
  const c = G.cur, el = $('desk'), rest = restN();
  el.className = G.phase; $('field').className = G.phase; plate();
  if (G.phase === 'aim') return deskAim(el, c);
  if (G.phase === 'end') { el.innerHTML = `<div class="bar"><h2>${fHTML(G.P.secret)}</h2><p class="say">${G.won ? '맞혔다. 네 구멍에서 물이 쏟아진다.' : '구리 사람이 품고 있던 처방이다.'}</p></div>${notes()}`; return; }
  const say = G.note ? `<p class="say ${G.note.cls || ''}">${G.note.html}</p>` : '';
  if (G.phase === 'open') {
    const n = liveTubes().length;
    el.innerHTML = `<div class="bar"><h2>${fHTML(c.f)}</h2>${say || `<p>${G.busy ? '꼭지를 돌린다.' : n ? `물길을 볼 대롱을 연다. <b>${NUM[Math.min(c.left, n) - 1]}</b> 더 열 수 있다.` : '더 열 대롱이 없다.'}</p>`}<div class="btns"><button class="big ans" data-act="answer" data-k="ans"${G.busy ? ' disabled' : ''}>이 처방이 답이다<kbd class="keyonly">F</kbd><kbd class="padonly">R</kbd></button><button class="big ghost" data-act="next" data-k="next"${G.busy || (!c.opened.length && n) ? ' disabled' : ''}>차례 끝내기<kbd class="keyonly">Space</kbd><kbd class="padonly">X</kbd></button></div></div>${notes()}`;
    return;
  }
  el.innerHTML = `<div class="bar"><h2>${NTH[Math.min(G.t, 7)]} 차례</h2>${say || `<p>${rest === 1 ? '안 지운 처방이 하나 남았다. 골라서 침을 놓고 답을 낸다.' : G.t ? `될 수 없는 처방을 지우고, 다음에 놓을 처방을 고른다. 안 지운 처방 <b>${rest}</b>` : '아무 처방이나 하나 골라 침을 놓는다.'}</p>`}<div class="btns"><button class="help" data-act="tip" data-k="tip"${G.log.length && !G.busy ? '' : ' disabled'}>훈수<kbd class="keyonly">E</kbd><kbd class="padonly">ZL</kbd></button></div></div>${notes()}`;
}
function deskAim(el, c) {
  const show = c.guide || c.help, bu = c.taps < 2;
  el.innerHTML = `<div class="bar"><h2>${fHTML(c.f)}</h2><p class="todo">${bu ? '<b class="bu">보</b>' : '<b class="xi">사</b>'}할 혈${c.taps % 2 ? '을 하나 더' : ' 둘을'} 고른다${c.guide ? '. 처음 놓는 처방이라 테를 둘러 보여 준다' : ''}</p><div class="btns">${show ? '' : `<button class="help" data-act="shape" data-k="shape">네 혈 보기<kbd class="keyonly">G</kbd><kbd class="padonly">ZR</kbd></button>`}${c.taps ? '' : `<button class="help" data-act="drop" data-k="drop">거두기<kbd class="keyonly">Esc</kbd><kbd class="padonly">B</kbd></button>`}</div></div>
    <div class="tray">${c.tray.map((i, n) => { const done = c.put.some(p => p && p.pt === i), k = F[c.f].p.indexOf(i); return `<button class="name${show && k >= 0 ? (k < 2 ? ' gbu' : ' gxi') : ''}" data-name="${i}" data-k="n${n}"${done || G.busy ? ' disabled' : ''}>${ptRB(i)}<kbd class="keyonly">${(n + 1) % 10}</kbd></button>`; }).join('')}</div>`;
}
// ---------- 그리기: 감실 아래의 처방 판 ----------
// 침을 놓는 동안에는 빈칸 넷, 다 놓은 뒤에는 바른 네 혈과 외우는 문장. 차례가 넘어가도 다음 처방을 고를 때까지 남아 있다
function plate() {
  const c = G.cur, i = c ? c.f : G.last, el = $('plate'); el.className = c || G.phase === 'end' ? G.phase : 'rest';
  if (i < 0) { el.innerHTML = classic('dongin', { bare: true }); return; }
  const aim = c && G.phase === 'aim', hit = c ? c.hit : G.lastHit, say = !aim || c.guide || c.help;
  const slot = k => { const p = aim ? c.put[k] : { pt: F[i].p[k], ok: !hit || hit[k] }; return `<span class="sl${p ? (p.ok ? ' ok' : ' bad') : c.taps === k ? ' at' : ''}">${p ? ptRB(p.pt) : ''}</span>`; };
  el.innerHTML = `<div class="hd">${fHTML(i)}</div><div class="slots"><span class="grp bu">${cell('補', '보')}${slot(0)}${slot(1)}</span><span class="grp xi">${cell('瀉', '사')}${slot(2)}${slot(3)}</span></div><p class="mn">${say ? sayHTML(i) : ''}</p>`;
}
// 화면이 창보다 길 때(휴대폰): 이번에 볼 데가 창 밖에 있으면 그리로 굴린다. 침을 놓을 때는 구리 사람부터, 그 밖에는 대롱부터
function look() {
  const s = document.scrollingElement; if (!$('ov').hidden || s.scrollHeight <= innerHeight + 4) return;
  const hud = $('hud'), top = $(G.phase === 'aim' ? 'niche' : 'rack').getBoundingClientRect().top - (getComputedStyle(hud).position === 'sticky' ? hud.offsetHeight : 0) - 4;
  const end = (G.phase === 'open' && $('desk').querySelector('.bar') || $('desk')).getBoundingClientRect().bottom + 8 - innerHeight, by = top < 0 ? top : end > 0 ? Math.min(top, end) : 0;
  if (Math.abs(by) > 4) s.scrollBy({ top: by, behavior: JU.fast || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
// 책상 위 한 줄 말
const tell = (html, cls) => { G.note = html ? { html, cls } : null; };

// ---------- 그리기: 구리 사람 위의 침과 이름표 ----------
const holeOf = pt => HOLE[D.pts[pt].m][D.pts[pt].pos];
// 이름표 자리: 음경은 보는 쪽 왼편, 양경은 오른편. 팔꿈치 둘레의 혈은 팔 위, 손과 다리의 혈은 손 아래에 차례로 건다
function pinsOf(list) {
  const top = [138, 181, 224], low = [404, 447, 490, 533], up = list.map((p, i) => i).filter(i => holeOf(list[i].pt)[1] < 290), dn = list.map((p, i) => i).filter(i => up.indexOf(i) < 0), out = [];
  const by = (a, b) => holeOf(list[a].pt)[1] - holeOf(list[b].pt)[1]; up.sort(by); dn.sort(by);
  const put = (i, y) => { const p = list[i], [x, hy] = holeOf(p.pt), left = !D.mer[D.pts[p.pt].m].yy, fx = left ? 40 : 300; out[i] = { x: left ? -24 : 364, y, left, svg: PIN(x, hy, fx, y, `${p.bu ? 'bu' : 'xi'}${p.bad ? ' bad' : ''}`) }; };
  up.forEach((i, n) => put(i, top[n + Math.max(0, 3 - up.length) >> 0] || top[2])); dn.forEach((i, n) => put(i, low[n]));
  return { svg: out.map(o => o.svg).join(''), at: out };
}
function pins(list) {
  const p = pinsOf(list), g = $('pins'); if (!g) return;
  g.innerHTML = p.svg; $('flags').innerHTML = list.map((q, i) => { const a = p.at[i]; return `<span class="flag ${q.bu ? 'bu' : 'xi'}${q.bad ? ' bad' : ''} ${a.left ? 'lf' : 'rt'}" style="left:${(a.x / 3.4).toFixed(2)}%;top:${(a.y / 6).toFixed(2)}%">${ptRB(q.pt)}</span>`; }).join('');
  $('fig').querySelectorAll('.line').forEach(e => e.classList.toggle('on', list.some(q => D.pts[q.pt].m === e.dataset.mer)));
}
const pinList = c => c.put.filter(Boolean).map(p => ({ pt: p.pt, bu: p.bu, bad: !p.ok }));
const holeAt = pt => { const s = $('fig').querySelector('svg').getBoundingClientRect(), [x, y] = holeOf(pt); return { x: s.left + x / 340 * s.width, y: s.top + y / 600 * s.height }; };

// ---------- 이 놀이에만 있는 떨림 ----------
// 보 · 사는 사암진법과 같은 결이다. 물은 길고 부드럽게 흐르고, 마른 대롱은 딱 한 번 친다. 눈을 감아도 갈린다
Object.assign(JU.FEEL, {
  bu: [[0, 34, .14, 0], [36, 34, .3, .12], [72, 52, .55, .36]],
  xi: [[0, 52, .55, .36], [54, 34, .3, .12], [90, 34, .14, 0]],
  bent: [[0, 60, 0, .75], [80, 90, 0, .3]],                            // 헛침: 침이 휜다
  valve: [[0, 24, .14, .12], [64, 24, .16, .14], [128, 30, .2, .2]],   // 꼭지가 돌아간다
  flow: [[0, 90, .22, .05], [90, 110, .36, .08], [200, 120, .28, .04], [320, 140, .38, .08], [460, 160, .26, .03], [620, 190, .15, 0]],      // 물이 흐른다
  dry: [[0, 46, 0, .85], [70, 34, .1, .22]],                           // 빈 관을 친다
  scratch: [[0, 18, .18, 0], [26, 20, .24, .04]],                      // 공책에 긋는다
  jets: [[0, 150, .5, .9], [170, 220, .38, .18], [390, 280, .42, .14], [670, 340, .34, .1], [1010, 420, .24, .04]],      // 네 구멍에서 쏟아진다
  nope: [[0, 140, 0, 1], [170, 220, 0, .42]],                          // 답이 아니다
});
// ---------- 이 놀이에만 있는 소리(모두 합성) ----------
// 물방울 소리는 공기 방울이 떨리며 높아지는 소리다: 짧은 사인파가 빠르게 위로 미끄러진다. 여러 개가 겹치면 흐르는 물이 된다
const roll = seed => { let a = seed >>> 0 || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
Object.assign(JU.SFX, {
  drip(A, t, o = {}) { const f = o.f || 900, g = o.g || .3; JU.osc(A, t, { f, f2: f * 1.9, glide: .05, dur: .1, g, a: .002 }); JU.osc(A, t + .05, { f: f * 1.35, f2: f * 2.3, glide: .04, dur: .07, g: g * .35, a: .002 }); },
  pour(A, t, o = {}) {
    const dur = o.dur || .9, g = o.g || .3, r = roll(o.seed || 77), n = Math.round(dur * 34);
    JU.nz(A, t, { type: 'bandpass', f: 520, f2: 1250, dur, g: g * .3, q: .7, a: .08 }); JU.nz(A, t + .05, { type: 'bandpass', f: 2600, f2: 3400, dur: dur * .9, g: g * .07, q: .6, a: .1 });
    for (let i = 0; i < n; i++) { const at = t + .03 + r() * dur * .86, f = 300 + r() * r() * 1300; JU.osc(A, at, { f, f2: f * (1.25 + r() * .5), glide: .04, dur: .05 + r() * .06, g: g * (.16 + r() * .34), a: .003 }); }
  },
  gurgle(A, t, o = {}) { const g = o.g || .24, r = roll(o.seed || 9); for (let i = 0; i < 6; i++) { const f = 120 + r() * 130; JU.osc(A, t + i * .06 + r() * .03, { f, f2: f * 1.5, glide: .06, dur: .1, g: g * (.5 + r() * .5), a: .006, drive: 1.6 }); } },
  hollow(A, t, o = {}) { const g = o.g || .5, f = o.f || 212; [[1, .8, .3], [2.32, .5, .2], [4.25, .28, .12], [6.63, .12, .07]].forEach(([m, v, d]) => JU.osc(A, t, { f: f * m, dur: d, g: g * v, a: .001 })); JU.nz(A, t, { f: 900, dur: .03, g: g * .5, q: .8 }); },
  ting(A, t, o = {}) { const g = o.g || .2, f = o.f || 1760; [[1, 1, .42], [2.76, .45, .26], [5.4, .2, .12]].forEach(([m, v, d]) => JU.osc(A, t, { f: f * m, dur: d, g: g * v, a: .001 })); JU.nz(A, t, { type: 'highpass', f: 5200, dur: .012, g: g * .8 }); },
});
// 오음: 木 角(미) · 火 徵(솔) · 土 宮(도) · 金 商(레) · 水 羽(라)
const TONE = [4, 5, 2, 3, 6];
const tone = (el, own, o = {}) => { const f = JU.note(TONE[el] + (own ? 0 : 5)); JU.play('pluck', Object.assign({ f, g: .28, dur: .7 }, o)); JU.play('ting', { f: f * 4, g: .07 }); };

// ---------- 깔린 가락(물시계) ----------
// 상대의 남은 처방이 줄수록 물방울이 잦아진다
const tempo = () => { const v = foeNow(), k = v.say ? 1 : 1 - Math.log2(Math.max(1, v.left)) / Math.log2(G.P.pool.length); return 54 + Math.round(26 * k) + (G.t >= R.long - 1 ? 10 : 0); };
function bedStart() {
  bedStop(); if (JU.fast || !G.P) return;
  const S = JU.SFX;
  JU.bed.start((A, t, i) => {
    if (!G.P || !G.run || G.busy) return;
    const b = i % 8, one = 60 / JU.bed.bpm, k = G.phase === 'aim' ? .55 : 1;
    S.drip(A, t, { f: b % 2 ? 1040 : 820, g: .055 * k });
    if (b === 3 || b === 6) S.drip(A, t + one * .5, { f: 1380, g: .03 * k });
    if (b === 0) S.pluck(A, t, { f: JU.note(-3), g: .06 * k, dur: 1.6 });
    if (b === 4) S.pluck(A, t, { f: JU.note(-5), g: .05 * k, dur: 1.6 });
    if (JU.bed.bpm >= 72 && b % 4 === 2) S.rim(A, t, { g: .035 * k });
  }, tempo());
}
function bedStop() { JU.bed.stop(); }

// ---------- 처방을 골라 침을 놓는다 ----------
const ready = () => !!(G.P && G.run && !G.busy && !G.ended && $('ov').hidden);
const needGuide = key => db.guide === 'keep' ? true : db.guide === 'bare' ? false : !(db.f[key] && db.f[key].g === 0);
function choose(i) {
  if (!ready() || G.phase !== 'idle' || G.P.pool.indexOf(i) < 0) return;
  const key = rxKey(i);
  G.cur = { f: i, key, hit: [0, 0, 0, 0], put: [], taps: 0, guide: needGuide(key), help: false, peek: G.peeked, tray: trayOf(i), left: 0, opened: [], res: {} };
  G.phase = 'aim'; G.last = i; tell('');
  JU.play('fan', { g: .22 }); JU.play('ting', { g: .08 }); JU.feel('fan');
  pins([]); paint(); desk(); JU.enter($('desk').querySelector('.tray'), { y: 10, ms: 150 });
  look(); focusGo(); sync();
}
// 고르기판의 열 이름: 같은 음양의 다섯 본혈 + 제 경의 다섯 수혈. 겹치면(본혈을 빌려주는 경) 같은 음양의 다른 혈 하나를 보탠다. 정격이든 승격이든 이 안에 다 있다
function trayOf(i) {
  const f = F[i], rnd = GU.rng((G.P.seed ^ (G.t * 977 + i * 131)) >>> 0), own = m => D.mer[m].pts.find(p => D.pts[p].el === D.mer[m].el), side = D.order.filter(m => (D.mer[m].yy ? 1 : 0) === f.yy), ls = [];
  const put = p => { if (ls.indexOf(p) < 0) ls.push(p); };
  side.filter(m => D.mer[m].lend).forEach(m => put(own(m))); D.mer[f.m].pts.forEach(put); GU.mix([].concat(...side.map(m => D.mer[m].pts)), rnd).forEach(p => { if (ls.length < 10) put(p); });
  return GU.mix(ls, rnd);
}
function drop() {
  const c = G.cur; if (!c || G.phase !== 'aim' || c.taps || G.busy) return;
  G.cur = null; G.phase = 'idle'; JU.play('paper', { g: .2 }); JU.feel('tap'); paint(); desk(); look(); focusGo(); sync();
}
function shape() {
  const c = G.cur; if (!c || G.phase !== 'aim' || G.busy || c.guide || c.help || !$('ov').hidden) return;
  c.help = true; G.helps++; ST.hint('네 혈 보기'); JU.play('paper', { g: .3 }); JU.feel('page'); desk(); focusGo(); sync();
}
// 혈 하나. 보 둘을 먼저, 그다음에 사 둘. 짝 안의 차례는 상관없다
function stab(pt) {
  const c = G.cur; if (!c || G.phase !== 'aim' || G.busy || !$('ov').hidden || c.taps > 3 || c.put.some(p => p && p.pt === pt)) return;
  const bu = c.taps < 2, p4 = F[c.f].p, k = (bu ? [0, 1] : [2, 3]).find(q => p4[q] === pt && !c.hit[q]), ok = k !== undefined, x = D.pts[pt], h = holeAt(pt);
  c.put[c.taps++] = { pt, ok, bu };
  if (ok) {
    c.hit[k] = 1; tone(x.el, x.el === D.mer[x.m].el, bu ? {} : { dur: .5 }); JU.feel(bu ? 'bu' : 'xi');
    JU.ring(h.x, h.y, bu ? { color: BU, r0: 4, r: 40, life: 320 } : { color: XI, r0: 40, r: 4, life: 320 });
  } else {
    G.miss++; JU.play('hollow', { f: 330, g: .3 }); JU.play('snap', { g: .12 }); JU.feel('bent');
    JU.shake($('fig'), { power: 4, ms: 240 }); tell(whyNot(pt), 'warn');
  }
  pins(pinList(c)); const last = $('pins').lastElementChild; if (last) anim(last, [{ transform: 'translate(0,-46px)', opacity: 0 }, { transform: 'translate(0,2px)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 150, easing: 'cubic-bezier(.6,0,.9,.5)' });
  const fl = $('flags').lastElementChild; if (fl) JU.enter(fl, { y: -8, ms: 160 });
  if (c.taps >= 4) return settle();
  desk(); if (!ok) toast(G.note.html);
  focusGo(); sync();
}
function whyNot(pt) {
  const c = G.cur, n = D.pts[pt].ko, bu = c.taps <= 2, f = F[c.f], k = f.p.indexOf(pt), op = F.find(x => x.m === f.m && x.g === -f.g), q = op.p.indexOf(pt);
  if (k >= 0) return `${n}${pp(n, '은', '는')} ${k < 2 ? '보' : '사'}할 혈이다. 지금은 ${bu ? '보' : '사'}할 차례.`;
  if (q >= 0) return `${n}${pp(n, '은', '는')} ${D.mer[f.m].ko} ${gName(-f.g)}에서 ${q < 2 ? '보' : '사'}하는 혈이다.`;
  return `${n}${pp(n, '은', '는')} ${D.mer[D.pts[pt].m].ko}경의 ${D.elko[D.pts[pt].el]}혈이다. 이 처방에는 없다.`;
}
// 잠깐 떠 있다 사라지는 한 줄
function toast(html, cls) { const old = document.querySelector('.toast'); if (old) old.remove(); if (!html) return; const e = document.createElement('div'); e.className = 'toast ' + (cls || ''); e.innerHTML = html; $('field').appendChild(e); JU.enter(e, { y: 10, ms: 160 }); clearTimeout(G.say); G.say = setTimeout(() => e.remove(), 3200); }
// 네 침이 다 놓였다. 틀린 데를 바로잡아 보여 주고 대롱을 열 차례가 된다
async function settle() {
  const P = G.P, c = G.cur, miss = c.hit.filter(v => !v).length, free = c.guide, hint = c.help || c.peek, ks = [0, 1, 2, 3], open = E().open;
  G.busy = true; desk(); $('desk').querySelectorAll('.name').forEach(b => { b.disabled = true; });
  if (free) ST.show(ks.map(k => stKey(c.f, k)));
  else ST.ask({ right: ks.filter(k => c.hit[k]).map(k => stKey(c.f, k)), wrong: ks.filter(k => !c.hit[k]).map(k => stKey(c.f, k)), hint, q: fName(c.f), a: c.put.map(p => D.pts[p.pt].ko).join(' ') });
  const f = db.f[c.key] || (db.f[c.key] = { n: 0, ok: 0, miss: 0, g: 1 }); f.n++;
  if (!miss) { f.g = 0; if (!free && !hint) f.ok++; } else { f.g = 1; f.miss++; }
  save(); G.peeked = false; c.miss = miss; c.left = Math.max(1, open - miss);
  await JU.wait(miss ? 700 : 260); if (G.P !== P) return;
  if (!miss) { JU.play('stamp', { g: .4 }); JU.play('run', { notes: F[c.f].g > 0 ? [2, 5, 7] : [7, 5, 2], inst: 'chime', gap: .06, g: .1, at: .04 }); JU.feel('stamp'); }
  else tell(`네 혈은 이렇다. 침이 ${NUM[miss - 1]} 빗나가 대롱을 ${NUM[c.left - 1]}만 연다.`, 'warn');
  pins(F[c.f].p.map((pt, k) => ({ pt, bu: k < 2 })));
  G.phase = 'open'; G.busy = false; paint(); desk(); toast('');
  $('rack').querySelectorAll('.tube.can').forEach((e, i) => JU.enter(e.querySelector('.tap'), { y: -6, ms: 180, delay: i * 50 }));
  look(); focusGo(); sync();
}

// ---------- 대롱 열기 ----------
async function openTube(k) {
  if (!ready() || !canOpen(k)) return;
  const P = G.P, c = G.cur, el = tubeEl(k), wet = GU.water(P, c.f, k), was = lefts()[k].length, b = P.tubes[k];
  G.busy = true; tell(''); desk(); rack();
  el.classList.add('turn'); JU.play('slide', { g: .16 }); JU.play('clack', { g: .2, at: .08, f: 900 }); JU.play('clack', { g: .16, at: .16, f: 1000 }); JU.feel('valve');
  await JU.wait(240); if (G.P !== P) return;
  JU.play('gurgle', { g: .2, seed: 9 + k }); JU.shake(el.querySelector('.spout'), { power: 2, ms: 300 });
  await JU.wait(c.left === 1 ? 460 : 340); if (G.P !== P) return;
  G.log.push({ f: c.f, k, wet }); c.opened.push(k); c.res[k] = wet; c.left--;
  const m = JU.mid(el.querySelector('.spout')), L = lefts()[k], got = L.length === 1;
  if (wet) {
    el.classList.add('wet'); JU.play('pour', { g: .34, dur: 1, seed: 40 + k }); JU.play('chime', { f: JU.note(7), g: .1, at: .06 }); JU.feel('flow');
    anim(el.querySelector('.stream'), [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 150, easing: 'ease-in' }); JU.burst(m.x, m.y + 14, { n: 12, colors: ['#bfe6f5', WATER, '#fff'], speed: 170, grav: 700, life: 460, size: 3 });
  } else {
    el.classList.add('dry'); JU.play('hollow', { g: .5 }); JU.feel('dry'); JU.shake(el.querySelector('.spout'), { power: 5, ms: 220 }); JU.burst(m.x, m.y + 6, { n: 7, colors: ['#b9a37c', '#8f7a55', '#d8c9a5'], speed: 90, grav: 120, life: 420, size: 3 });
  }
  await JU.wait(wet ? 520 : 300); if (G.P !== P) return;
  if (!wet && !G.out[c.f]) { G.out[c.f] = 1; }                          // 마른 대롱이 하나라도 있으면 이 처방은 답이 아니다
  const at = meets(c.f, k).map(o => b.card === 'mix' ? MARK[b.o.indexOf(o)] : `<b class="oo${optCls(o)}">${optHTML(o)}</b>`), name = b.card === 'mix' ? '섞인 대롱' : annot(CARD[b.card].t);
  tell(wet ? (got ? `물이 나왔다. 진짜는 <b>${law(L[0])}</b>.` : `물이 나왔다. 진짜는 ${L.map(o => MARK[b.o.indexOf(o)]).join(' ')} 가운데 하나다.`) : got ? `말랐다. 남은 하나가 진짜다: <b>${law(L[0])}</b>.` : at.length ? `말랐다. ${name}: ${at.join(' ')} 아니다.` : '말랐다. 이 처방에 맞는 조건이 여기 없으니 당연하다.', wet ? 'wet' : 'dry');
  G.busy = false; paint(); desk();
  if (got) { const h = el.querySelector('.op.hit'); JU.play('stamp', { g: .34, at: .02 }); JU.slam(h, { ms: 170, rot: h.classList.contains('ln') ? .01 : -4, rot0: -14, from: 1.8 }); } else if (was !== L.length) el.querySelectorAll('.op.dead').forEach(q => JU.punch(q, { s: .9, ms: 160 }));
  focusGo(); sync();
}

// ---------- 차례 끝내기 · 답 내기 ----------
async function next() {
  if (!ready() || G.phase !== 'open') return;
  const c = G.cur; if (!c.opened.length && liveTubes().length) return;
  closeRow(); await rivalMove();
}
function closeRow(said) { const c = G.cur; G.rows.push({ f: c.f, res: c.res, miss: c.miss, free: c.guide, hint: c.help || c.peek, said }); G.lastHit = c.hit.slice(); $('rack').querySelectorAll('.tube').forEach(e => e.classList.remove('turn', 'wet', 'dry')); }
async function rivalMove() {
  const P = G.P; G.busy = true; G.phase = 'idle'; G.cur = null; tell('');
  const a = foeNow(); G.t++; const b = foeNow(), v = $('hudFoe');
  pins([]); rack(); desk();
  if (G.t >= R.long && !G.ended) { hud(); return finish(false, 'time'); }
  if (!a.say) {
    JU.play('wood', { f: 520, g: .24 }); JU.play('wood', { f: 620, g: .2, at: .12 }); JU.feel('tap');
    if (b.say) { hud(); JU.play('bell', { g: .3 }); JU.feel('bell'); JU.punch(v, { s: 1.2, ms: 360 }); toast(`<b>${FOE[G.foe]}</b>${pp(FOE[G.foe], '이', '가')} 먼저 답을 냈다. 그래도 끝까지 풀 수 있다.`, 'warn'); await JU.wait(700); }
    else { hud(); const u = v.querySelector('u'); if (u && a.left !== b.left) { JU.punch(u, { s: 1.5, ms: 300 }); } await JU.wait(260); }
    if (G.P !== P) return;
  }
  turnOpen();
}
async function answer() {
  if (!ready() || G.phase !== 'open') return;
  const P = G.P, c = G.cur, ok = c.f === P.secret;
  G.busy = true; tell('구리 사람이 답을 헤아린다.'); desk(); rack();
  JU.play('drum', { f: 70, g: .5, dur: .3 }); [.22, .42, .6, .76, .9, 1.02].forEach((at, i) => { JU.play('drum', { f: 74 + i * 3, g: .2 + i * .05, dur: .16, at }); JU.feel('tap', { at }); });
  JU.shake($('fig'), { power: 2, ms: 1000 });
  await JU.wait(1180); if (G.P !== P) return;
  if (ok) { closeRow(true); return finish(true); }
  G.tries--; G.out[c.f] = 1; closeRow(false);
  JU.play('hollow', { f: 150, g: .7 }); JU.play('thud', { g: .6 }); JU.feel('nope'); JU.flash('#10231f', { a: .4, ms: 360 }); JU.shake($('niche'), { power: 9, ms: 320 });
  toast(`<b>${fName(c.f)}</b>${pp(fName(c.f), '은', '는')} 답이 아니다. ${G.tries ? `기회가 ${NUM[G.tries - 1]} 남았다.` : '기회를 다 썼다.'}`, 'warn');
  hud(); rack(); await JU.wait(900); if (G.P !== P) return;
  if (!G.tries) { G.t++; return finish(false, 'tries'); }
  await rivalMove();
}

// ---------- 공책 · 훈수 ----------
function cross(i, on) {
  if (!ready() || G.phase === 'aim' || G.P.pool.indexOf(i) < 0) return;
  const v = on === undefined ? !G.out[i] : on; if (!!G.out[i] === v) return;
  if (v) G.out[i] = 1; else delete G.out[i];
  JU.play(v ? 'brush' : 'paper', { g: v ? .2 : .16, dur: .12 }); JU.feel('scratch');
  const e = $('notes').querySelector(`[data-fc="${i}"]`); e.classList.toggle('out', v); if (v) { const p = e.querySelector('.cross path'); anim(p, [{ strokeDasharray: '120 120', strokeDashoffset: 120 }, { strokeDasharray: '120 120', strokeDashoffset: 0 }], { duration: 130 }); }
  const b = e.querySelector('.fn'); b.setAttribute('aria-label', fName(i) + (v ? ', 지움' : '')); e.querySelector('.x').setAttribute('aria-label', `${fName(i)} ${v ? '되살리기' : '지우기'}`);
  const n = $('desk').querySelector('.bar p b'); if (G.phase === 'idle' && n && !G.note && restN() > 1) n.textContent = restN(); else if (G.phase === 'idle' && !G.note) { const bar = $('desk').querySelector('.bar p'); if (restN() === 1) bar.textContent = '안 지운 처방이 하나 남았다. 골라서 침을 놓고 답을 낸다.'; else bar.innerHTML = `될 수 없는 처방을 지우고, 다음에 놓을 처방을 고른다. 안 지운 처방 <b>${restN()}</b>`; }
}
// 훈수: 지금까지 나온 물로 보아 될 수 없는 처방을 모두 지우고, 잘못 지운 것은 되살린다
function advise() {
  if (!ready() || G.phase === 'aim' || !G.log.length) return;
  const C = GU.cands(G.P, G.log, false), wrong = C.filter(i => G.out[i]), add = G.P.pool.filter(i => C.indexOf(i) < 0 && !G.out[i]);
  G.helps++; ST.hint('훈수'); G.P.pool.forEach(i => { if (C.indexOf(i) < 0) G.out[i] = 1; else delete G.out[i]; });
  JU.play('bell', { g: .1 }); JU.play('brush', { g: .3, dur: .3 }); JU.feel('bell');
  tell(`${add.length ? `${NUM[add.length - 1] || add.length + '개'}${add.length > 8 ? '를' : pp(NUM[add.length - 1], '을', '를')} 더 지웠다. ` : '지울 것은 다 지워져 있었다. '}${wrong.length ? `잘못 지운 ${wrong.map(fName).join(', ')}${pp(fName(wrong[wrong.length - 1]), '을', '를')} 되살렸다. ` : ''}남은 처방 <b>${C.length}</b>`, 'tip');
  desk(); focusGo(); sync();
}

// ---------- 끝 ----------
async function finish(win, why) {
  const P = G.P; if (!P || G.ended) return;
  G.ended = true; G.run = false; G.busy = true; G.phase = 'end'; G.won = win; G.cur = null; G.last = P.secret; G.lastHit = null; JU.rush = false; bedStop(); tell(''); toast(''); rack(); desk();
  const turns = win ? G.rows.length : G.t, at = G.rv.findIndex(x => x.say) + 1, late = at && turns > at, clean = !G.miss && !G.helps && G.tries === R.tries, st = win ? [true, !late, clean] : [false, false, false];
  const b = db.best[G.exam] || (db.best[G.exam] = { runs: 0, wins: 0, stars: [false, false, false], foe: 0, lose: 0, quick: 0 }), foe0 = b.foe; b.runs++;
  if (win) { b.wins++; b.quick = b.quick ? Math.min(b.quick, turns) : turns; }
  b.stars = b.stars.map((v, i) => v || st[i]);
  if (win && !late) { b.lose = 0; b.foe = Math.min(2, Math.max(b.foe, G.foe + 1)); } else if (++b.lose >= 2) { b.lose = 0; b.foe = Math.max(0, b.foe - 1); }      // 이기면 한 급 위, 거푸 지면 한 급 아래
  save(); ST.end(win ? 'clear' : 'loss', { points: turns });
  const four = F[P.secret].p; hud();
  if (win) {
    const man = $('fig').querySelector('.man'); man.classList.add('win'); pins(four.map((pt, k) => ({ pt, bu: k < 2 })));
    $('jets').innerHTML = four.map((pt, k) => JET(...holeOf(pt), D.mer[D.pts[pt].m].yy ? 1 : -1, k)).join('');
    JU.play('pour', { g: .42, dur: 2.2, seed: 5 }); four.forEach((pt, k) => { JU.play('chime', { f: JU.note(TONE[D.pts[pt].el] + 5), g: .16, at: .1 + k * .16 }); }); JU.play('gong', { g: .4, at: .05 }); JU.play('run', { notes: [2, 5, 7, 9, 10, 12], at: .9, gap: .09 }); JU.feel('jets');
    G.P.tubes.forEach((_, k) => tubeEl(k).classList.add('wet')); JU.flash('#dff4fb', { a: .3, ms: 420 });
    await JU.wait(2100);
  } else { JU.play('hollow', { f: 96, g: .7 }); JU.play('drum', { f: 52, g: .7, dur: .9 }); JU.feel('lose'); JU.flash('#10231f', { a: .7, ms: 800 }); await JU.wait(700); }
  if (G.P !== P) return;
  const seen = {}, bad = G.rows.filter(r => r.miss && r.f !== P.secret && !seen[r.f] && (seen[r.f] = 1)), laws = P.tubes.map(t => t.act);
  const foeSay = at ? (win ? (late ? `${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} ${at}차례 만에 먼저 냈다` : `${FOE[G.foe]}${pp(FOE[G.foe], '은', '는')} ${at}차례가 걸린다`) : `${FOE[G.foe]}${pp(FOE[G.foe], '은', '는')} ${at}차례 만에 맞혔다`) : `${FOE[G.foe]}도 못 맞혔다`;
  ov('end', `<h2>${win ? `${turns}차례 만에 맞혔다` : why === 'time' ? `${NUM[R.long - 1]} 차례가 다 지났다` : '두 번 다 틀렸다'} <small>${foeSay}${b.foe !== foe0 ? `. 다음 상대는 ${FOE[b.foe]}` : ''}</small></h2>
    <div class="stars">${[['품은 처방을 맞힘', st[0]], ['상대보다 늦지 않음', st[1]], ['헛침도 틀린 답도 도움도 없음', st[2]]].map(([t, on], i) => `<span class="st${on ? ' on' : ''}" data-i="${i}">${STAR(on)}<small>${t}</small></span>`).join('')}</div>
    <div class="reveal"><div class="cards one">${rxCard(P.secret)}</div><div class="why"><h3>${win ? '왜 이 처방뿐인가' : '이 처방일 수밖에 없는 까닭'}</h3><ul>${P.tubes.map((t, k) => { const ls = P.pool.filter(i => GU.fits(laws[k], i)); return `<li><b>${law(laws[k])}</b><span>${ls.map(i => i === P.secret ? `<em>${fName(i)}</em>` : fName(i)).join(' · ')}</span></li>`; }).join('')}</ul></div></div>
    ${bad.length ? `<h3>헛찌른 처방</h3><div class="cards">${bad.map(r => rxCard(r.f)).join('')}</div>` : ''}
    ${classic('dongin')}<p class="fine">송나라 책에 나오는 구리 사람 이야기다. 조선에서도 속에 물이나 수은을 넣은 구리 사람으로 의관의 솜씨를 겨루게 했다(승정원일기 1747년).</p>
    <div class="row"><button class="big" data-act="again" data-k="again">새 문제</button><button class="big ghost" data-act="home" data-k="home">시험 고르기</button></div>`);
  const ss = Array.from($('ovBody').querySelectorAll('.st'));
  for (let i = 0; i < 3; i++) { if (!st[i]) continue; await JU.wait(260); if (G.P !== P || G.ovId !== 'end') return; JU.play('stamp', { g: .4 }); JU.play('chime', { f: JU.note(7 + i * 2), g: .2 }); JU.feel('stamp', { k: .6 }); JU.slam(ss[i].querySelector('.star'), { ms: 170, rot: 0, rot0: -30, from: 2.2 }); const m = JU.mid(ss[i].querySelector('.star')); JU.burst(m.x, m.y, { n: 12, colors: ['#bfe6f5', WATER, '#fff'], speed: 280, life: 480 }); }
  G.busy = false; sync();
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
  if ($('ov').hidden || G.ovId === 'end' || G.ovId === 'intro') return;      // 시험의 시작 · 끝 창은 제 단추로만 닫힌다
  $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 });
  const f = G.ovDone; G.ovDone = null; if (f) f(); else focusGo();
  sync();
}
function tableBody(id, warn) {
  return `<h2>처방 표 <small>정격은 어미를 보하고 관을 사한다. 승격은 관을 보하고 자식을 사한다</small></h2>
    ${warn ? '<p class="fine red">처방 표를 폈다. 다음에 놓는 처방은 도움을 받은 것으로 적힌다.</p>' : ''}
    <div class="tabs">${[['yin', '음경'], ['yang', '양경']].map(t => `<button data-tab="${t[0]}" data-k="tab${t[0]}" class="${t[0] === id ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
    <div class="cards">${F.filter(f => f.yy === (id === 'yang' ? 1 : 0)).map(f => rxCard(f.i)).join('')}</div>
    <div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
}
function openTable() {
  const back = G.ovId === 'intro' && !$('ov').hidden ? intro : null;
  if ((!$('ov').hidden && !back) || G.busy) return;
  let warn = false;
  if (G.run && !back) { if (G.phase === 'aim') { if (!G.cur.guide) { if (!G.cur.peek && !G.cur.help) { G.helps++; ST.hint('처방 표'); } G.cur.peek = true; warn = true; } } else { if (!G.peeked) { G.helps++; ST.hint('처방 표'); } G.peeked = true; warn = true; } }
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page'); G.warn = warn;
  const id = G.P && (G.cur ? F[G.cur.f].yy : E().side === 1) ? 'yang' : 'yin'; ov('table', tableBody(id, warn), back); G.tab = id;
}
function turnTab(id) {
  if (G.ovId !== 'table' || $('ov').hidden) return;
  G.tab = id; $('ovBody').innerHTML = tableBody(id, G.warn); $('ovBody').scrollTop = 0; JU.play('paper', { g: .24 }); JU.feel('page');
  sync(); if (PD.on) { const b = $('ovBody').querySelector(`[data-tab="${id}"]`); if (b) PD.set(b, false, true); }
}
function openHow() {
  if (!$('ov').hidden || G.busy) return;
  JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>놀이법</h2>
    <ol>
      <li>구리 사람이 정격 · 승격 가운데 <b>처방 하나</b>를 품고 있다. 그것을 알아맞힌다.</li>
      <li>아래 공책에서 처방을 고르고 네 혈의 이름을 짚는다. 보할 혈 둘을 먼저, 사할 혈 둘을 나중에. 침은 혈 자리의 구멍에 꽂힌다(그림의 자리는 대강이다).${classic('bosa')}</li>
      <li>대롱을 연다. 대롱마다 조건이 여럿 적혀 있지만 <b>하나만 진짜</b>다. 놓은 처방이 어느 조건에 맞는지는 파란 테로 보인다. 진짜에 맞으면 <b>물이 나오고</b> 아니면 마른다. 아닌 것이 드러난 조건은 저절로 지워진다.</li>
      <li>품은 처방은 모든 대롱의 진짜 조건에 맞는다. 그런 처방은 하나뿐이다. 될 수 없는 처방은 공책에서 <b>×</b>로 지운다. 이름을 누르면 그 처방에 침을 놓는다.</li>
      <li>알아냈으면 그 처방에 침을 놓고 <b>이 처방이 답이다</b>를 누른다. 대롱을 다 열어 보지 않아도 된다. 기회는 ${NUM[R.tries - 1]}, 차례는 ${NUM[R.long - 1]}까지다.</li>
      <li>상대는 의생, 의관, 어의 차례로 세진다. 이기면 한 급 위가 나온다.</li>
    </ol>
    <p class="fine">도움: <b>훈수</b>는 될 수 없는 처방을 대신 지워 준다 · <b>네 혈 보기</b> · <b>처방 표</b>. 도움을 받으면 셋째 별이 안 켜진다.</p>
    <p class="fine">글쇠: 화살표와 <b>Enter</b> · 숫자는 대롱이나 이름 · <b>X</b> 처방 지우기 · <b>Space</b> 차례 끝내기 · <b>F</b> 답 내기 · <b>E</b> 훈수 · <b>G</b> 네 혈 보기 · <b>R</b> 처방 표 · <b>Esc</b> 거두기 · <b>M</b> 소리.</p>
    <p class="fine padonly">컨트롤러: <b>A</b> 고르기 · <b>B</b> 거두기 · <b>Y</b> 처방 지우기 · <b>L</b> 대롱과 공책 사이 · <b>X</b> 차례 끝내기 · <b>R</b> 답 내기 · <b>ZL</b> 훈수 · <b>ZR</b> 네 혈 보기 · <b>+</b> 처방 표 · <b>−</b> 놀이법.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (!$('ov').hidden || G.busy) return;
  ov('quit', `<h2>여기서 돌아갈까</h2><p>돌아가면 이 문제는 맞힌 것으로 남지 않는다.</p><div class="row"><button class="big" data-act="close" data-k="close">계속 푼다</button><button class="big ghost" data-act="home" data-k="home">돌아간다</button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  how: openHow, table: openTable, quit: openQuit, close: ovClose, enter, next, answer, tip: advise, shape, drop,
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (db.sound) { JU.unlock(); JU.play('drip', { g: .4 }); } if (G.P && G.run) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  guide() { db.guide = GUIDES[(GUIDES.indexOf(db.guide) + 1) % 3]; save(); setOpts(); JU.play('tick', { f: JU.note(6 + GUIDES.indexOf(db.guide) * 2), g: .16 }); JU.feel('tap'); },
  again() { $('ov').hidden = true; G.ovId = ''; start(G.exam, Q.has('seed') ? (G.seed * 31 + 7) >>> 0 : undefined); },
  home() { title(); },
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button');
  if (!t) { if (e.target === $('ov')) ovClose(); return; }
  JU.unlock();
  if (t.dataset.exam) return start(t.dataset.exam);
  if (t.dataset.f) return choose(+t.dataset.f);
  if (t.dataset.x) { if (e.detail === 0) cross(+t.dataset.x); return; }                      // 손가락 · 마우스는 아래의 긋기가 받는다
  if (t.dataset.tube) return openTube(+t.dataset.tube);
  if (t.dataset.name) return stab(+t.dataset.name);
  if (t.dataset.tab) return turnTab(t.dataset.tab);
  const f = ACT[t.dataset.act]; if (f) f(t);
});
// 공책 긋기: × 를 누른 채 옆으로 지나가면 지나간 처방이 모두 같이 지워진다(되살릴 때도 같다)
let drag = null;
const xAt = e => { const q = document.elementFromPoint(e.clientX, e.clientY), b = q && q.closest && q.closest('[data-x]'); return b && !b.disabled ? +b.dataset.x : -1; };
document.addEventListener('pointerdown', e => {
  document.body.classList.remove('kb'); if (G.busy) JU.rush = true;      // 연출이 도는 동안 한 번 더 누르면 남은 연출을 건너뛴다
  if (e.button) return; const i = xAt(e); if (i < 0 || !ready()) return; drag = { on: !G.out[i], id: e.pointerId }; cross(i, drag.on); e.preventDefault();
});
document.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const i = xAt(e); if (i >= 0) cross(i, drag.on); });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { drag = null; });

// 다음에 누를 데에 미리 가 있는다(마우스 · 손가락으로 노는 동안은 테가 안 보인다)
const alive = i => G.P.pool.filter(j => !G.out[j]);
function target() {
  if (G.phase === 'aim') { const ls = Array.from($('desk').querySelectorAll('.name')), i = G.cur.taps ? G.cur.tray.indexOf(G.cur.put[G.cur.taps - 1].pt) : 0; for (let n = 0; n < ls.length; n++) { const b = ls[(i + n) % ls.length]; if (!b.disabled) return b; } return null; }
  if (G.phase === 'open') { const k = liveTubes(); return k.length ? tubeEl(k.find(x => x > (G.cur.opened.slice(-1)[0] === undefined ? -1 : G.cur.opened.slice(-1)[0])) || k[0]) : $('desk').querySelector('[data-act="next"]'); }
  const ls = alive(), i = G.last >= 0 && !G.out[G.last] ? G.last : ls[0]; return i === undefined ? null : $('desk').querySelector(`[data-f="${i}"]`);
}
function focusGo() {
  if (PD.on || !G.run || !$('ov').hidden) return;
  const e = target(); if (e && e.focus && !e.disabled) e.focus({ preventScroll: true });
}
// 글쇠로 옮기기: 그 방향에 있는 가장 가까운 단추
function kbMove(d) {
  const ls = Array.from($('scrGame').querySelectorAll('button[data-k]')).filter(b => !b.disabled && b.offsetParent), cur = ls.indexOf(document.activeElement) >= 0 ? document.activeElement : null; if (!cur) return target();
  const p = cur.getBoundingClientRect(), px = p.left + p.width / 2, py = p.top + p.height / 2, ax = d < 3; let best = null, bs = 1e9;
  ls.forEach(b => { if (b === cur) return; const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - px, dy = q.top + q.height / 2 - py, a = ax ? (d === 1 ? -dx : dx) : d === 3 ? -dy : dy, s = Math.abs(ax ? dy : dx); if (a < 5) return; const v = a + s * 2.6; if (v < bs) { bs = v; best = b; } });
  return best;
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  document.body.classList.add('kb');                                   // 짚은 자리의 테는 글쇠로 놀 때만 보인다
  if (e.key === 'Escape') { if (!$('ov').hidden) ovClose(); else drop(); return; }
  // 글자 글쇠는 자리(code)로 읽는다: 한글 자판 상태에서도 그대로 먹는다
  const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : /^Digit\d$/.test(e.code || '') ? e.code[5] : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'm' && !e.repeat) return ACT.sound();
  if (!$('ov').hidden) { if (G.ovId === 'table' && k === 'r' && !e.repeat) ovClose(); return; }
  if (!G.P || !G.run) return;
  const d = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(k) + 1;
  if (G.busy) { if (!e.repeat) JU.rush = true; if (d || k === ' ') e.preventDefault(); return; }
  if (d) { e.preventDefault(); const to = kbMove(d); if (to) { to.focus({ preventScroll: true }); JU.play('tick', { g: .05, f: JU.note(8) }); } return; }
  if (e.repeat) return;
  const cur = document.activeElement, on = cur && cur.dataset || {};
  if (k === ' ') { e.preventDefault(); if (G.phase === 'open') next(); else if (on.name || on.f) cur.click(); return; }
  if (k === 'x' || k === 'Delete' || k === 'Backspace') { if (on.f) cross(+on.f); return; }
  if (/^\d$/.test(k)) { if (G.phase === 'aim') { const b = $('desk').querySelector(`[data-k="n${(+k + 9) % 10}"]`); if (b && !b.disabled) b.click(); } else if (G.phase === 'open' && +k) openTube(+k - 1); return; }
  if (k === 'f') answer(); else if (k === 'e') advise(); else if (k === 'g') shape(); else if (k === 'r') openTable(); else if (k === 'h') openHow();
});

// ---------- 컨트롤러 ----------
const inGame = () => !!(G.P && G.run && $('ov').hidden);
function sync() { PD.sync(); }
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.P ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.P ? 't' : G.phase + G.t,
  pick: (ls, ctx, pt) => {
    if (ctx[0] === 'o' && !$('ov').hidden) return ls.find(e => e.classList.contains('big')) || ls[0] || null;
    if (ctx === 't') return ls.find(e => e.dataset.exam) || null;
    if (G.busy) return null; if (G.phase === 'aim' && pt && G.cur.taps) { const ns = ls.filter(e => e.dataset.name); return ns.length ? PD.near(ns, pt) : null; }
    const t = target(); return t && ls.indexOf(t) >= 0 ? t : null;
  },
  zone: el => el.closest('#hud') ? 'hud' : el.closest('#rack') ? 'rack' : el.closest('#notes') ? 'notes' : el.closest('#desk') ? 'desk' : '',
  wrap: el => !!el.closest('#notes,.tray,#rack'),
  scroll: () => !$('ov').hidden ? $('ovBody') : document.scrollingElement.scrollHeight > innerHeight + 4 ? document.scrollingElement : null,
  swap: () => db.aBelow, note: st => { padNote(st); if (inGame() && !G.busy && G.phase !== 'aim') desk(); },
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; },
  on: {
    back: () => { if (!$('ov').hidden) ovClose(); else drop(); },
    x: () => { if (inGame()) next(); }, y: () => { const e = PD.cur(); if (inGame() && e && e.dataset.f) cross(+e.dataset.f); },
    l: () => { if (!$('ov').hidden) { if (G.ovId === 'table') turnTab('yin'); } else if (inGame() && G.phase === 'open') { const e = PD.cur(), z = e && e.closest('#rack') ? 'notes' : 'rack'; if (PD.jump(z)) { JU.play('tick', { g: .06, f: JU.note(9) }); JU.feel('tick'); } } },
    r: () => { if (!$('ov').hidden) { if (G.ovId === 'table') turnTab('yang'); } else if (inGame()) answer(); },
    zl: () => { if (inGame()) advise(); }, zr: () => { if (inGame()) shape(); },
    plus: () => { if (!$('ov').hidden) { if (G.ovId === 'table') ovClose(); else if (G.ovId === 'intro') openTable(); } else openTable(); },
    minus: () => { if (!$('ov').hidden) { if (G.ovId === 'how') ovClose(); } else openHow(); },
  },
});

// ---------- 시작 ----------
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  title();
  if (Q.has('go') && EXAM[Q.get('go')]) start(Q.get('go'));
}
window.GURI = { G, D, R, GU, EXAM, db: () => db, choose, stab, openTube, next, answer, cross, advise, foeNow, lefts, meets };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
