/* 열두 물길 — 화면 · 소리 · 조작. 바닥에는 실제로 놓인 묶음만 있다(G.melds). 규칙은 core.js(MG), 그림은 icons.js, 손맛과 소리는 kit/juice.js(JU) + kit/water.js, 컨트롤러는 kit/pad.js(PD), 한자와 독음은 kit/hanja.js(HN). */
const $ = id => document.getElementById(id);
const { esc, pp, cell, rb } = HN;
const D = MG.load(DATA), T = D.T, R = MG.RULE, N = T.length;
const KEY = 'mulgil.v1';
let db = { sound: true, buzz: true, aBelow: false, guide: 'slow', best: {}, p: {}, prac: false, pdone: 0, lastX: '' };      // prac 연습을 열어 봤나 · pdone 마친 연습 · lastX 마지막에 고른 판
const G = { S: null, map: '', seed: 0, foe: 0, run: false, busy: false, ended: false, turn: '', hist: [], sel: -1, gate: { bo: [], sa: [] }, sealed: 0, asked: {}, show: {}, flip: {}, bad: {}, miss: 0, helps: 0, tip: null, tipped: {}, order: [], note: null, news: [], from: {}, turns: 0, lost: 0, draws: 0, won: '', ovId: '', ovDone: null, tab: '', melds: [], mid: 0, touch: {}, replay: null, dim: null, memo: null, prac: null, cha: null };
const Q = new URLSearchParams(location.search);
const hot = window.claude && window.claude.hot;
const MAPX = {
  eum: { name: '그늘 여섯 강', sub: '음경', q: '패 서른. 강은 이어서 셋, 못은 셋부터', cl: 'chul' },
  yang: { name: '볕 여섯 강', sub: '양경', q: '패 서른. 강은 이어서 셋, 못은 셋부터', cl: 'nan64' },
  dul: { name: '열두 강', sub: '음경과 양경', q: '패 예순. 강은 이어서 셋, 못은 넷부터', cl: 'sui' },
  mun: { name: '열두 강과 수문', sub: '사암 처방까지', q: '정격 · 승격의 네 혈을 모으면 수문이 열린다', cl: 'bosa' },
};
const FOE = ['사공', '물길잡이', '치수관'], NUM = ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const num = n => NUM[n - 1] || String(n), jang = n => n < 5 ? ['한', '두', '세', '네'][n - 1] + ' 장' : num(n) + (n > 10 ? '장' : ' 장');
const GUIDES = ['slow', 'keep', 'bare'], GUIDE = { slow: '점점 가림', keep: '늘 보임', bare: '처음부터 가림' };
const WATER = ['#dff3fb', '#7fc3e3', '#2f7fb4'], SPARK = ['#fff', '#bfe6f5', '#d9b25c'];

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db);
  if (GUIDES.indexOf(db.guide) < 0) db.guide = 'slow';
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const anim = (el, fr, o) => { if (!el || !el.animate || JU.fast) return null; try { return el.animate(fr, o); } catch (e) { return null; } };

// ---------- 한자와 독음 ----------
T.forEach(t => HN.learn(t.han, t.ko)); D.row.forEach(m => { HN.learn(m.han, m.ko); HN.learn(m.full, m.fko); }); D.el.forEach((h, i) => HN.learn(h, D.elko[i])); D.pos.forEach((h, i) => HN.learn(h, D.posko[i]));
HN.learn('補瀉正勝格陰陽', '보사정승격음양');
// 靈樞 經水: 열두 경이 짝하는 열두 강. [강, 독음, 원문, 원문의 독음, 뜻의 꼬리]
const RIVER = {
  LR: ['澠水', '승수', '足厥陰外合于澠水, 內屬于肝.', '족궐음외합우승수 내속우간'],
  HT: ['濟水', '제수', '手少陰外合于濟水, 內屬于心.', '수소음외합우제수 내속우심'],
  PC: ['漳水', '장수', '手心主外合于漳水, 內屬于心包.', '수심주외합우장수 내속우심포'],
  SP: ['湖水', '호수', '足太陰外合于湖水, 內屬于脾.', '족태음외합우호수 내속우비'],
  LU: ['河水', '하수', '手太陰外合于河水, 內屬于肺.', '수태음외합우하수 내속우폐'],
  KI: ['汝水', '여수', '足少陰外合于汝水, 內屬于腎.', '족소음외합우여수 내속우신'],
  GB: ['渭水', '위수', '足少陽外合于渭水, 內屬于膽.', '족소양외합우위수 내속우담'],
  SI: ['淮水', '회수', '手太陽外合淮水, 內屬小腸, 而水道出焉.', '수태양외합회수 내속소장 이수도출언', ' 물길이 여기서 난다.'],
  TE: ['漯水', '탑수', '手少陽外合于漯水, 內屬于三焦.', '수소양외합우탑수 내속우삼초'],
  ST: ['海水', '해수', '足陽明外合于海水, 內屬于胃.', '족양명외합우해수 내속우위'],
  LI: ['江水', '강수', '手陽明外合于江水, 內屬于大腸.', '수양명외합우강수 내속우대장'],
  BL: ['清水', '청수', '足太陽外合清水, 內屬膀胱, 而通水道焉.', '족태양외합청수 내속방광 이통수도언', ' 물길을 통하게 한다.'],
};
Object.keys(RIVER).forEach(m => HN.learn(RIVER[m][0], RIVER[m][1]));
// 고전 원문. 저마다 책 이름과 뜻이 붙는다(뜻은 여기서 지은 우리말)
const CLASSIC = {
  sui: { h: '經脈十二者, 外合於十二經水, 而內屬於五藏六府.', k: '경맥십이자 외합어십이경수 이내속어오장육부', book: '靈樞 經水', bko: '영추 경수', mean: '열두 경맥은 밖으로 열두 강물에 짝하고, 안으로 오장육부에 이어진다.' },
  chul: { h: '所出爲井, 所流爲滎, 所注爲兪, 所行爲經, 所入爲合.', k: '소출위정 소류위형 소주위수 소행위경 소입위합', book: '東醫寶鑑 鍼灸篇', bko: '동의보감 침구편', mean: '솟아나는 데가 정, 흐르기 시작하는 데가 형, 쏟아져 드는 데가 수, 지나가는 데가 경, 들어가는 데가 합이다.' },
  nan64: { h: '陰井木, 陽井金. 陰滎火, 陽滎水. 陰兪土, 陽兪木. 陰經金, 陽經火. 陰合水, 陽合土.', k: '음정목 양정금 음형화 양형수 음수토 양수목 음경금 양경화 음합수 양합토', book: '難經 六十四難', bko: '난경 육십사난', mean: '음경은 정혈이 목에서, 양경은 정혈이 금에서 떠나 저마다 상생 차례로 간다.' },
  bosa: { h: '虛者補其母, 實者瀉其子. 當先補之, 然後瀉之.', k: '허자보기모 실자사기자 당선보지 연후사지', book: '難經 六十九難', bko: '난경 육십구난', mean: '비면 그 어미를 보하고, 차면 그 자식을 사한다. 먼저 보하고 그다음에 사한다.' },
};
const riverQ = r => { const m = D.row[r], v = RIVER[m.id]; return { h: v[2], k: v[3], book: '靈樞 經水', bko: '영추 경수', mean: `${six(r).ko}은 밖으로 ${v[1]}에 짝하고, 안으로 ${m.ko}에 이어진다.${v[4] || ''}` }; };
// 강 하나가 다 이어졌을 때의 말. 두 줄(소장 · 방광)은 길어서 조금 작게 쓴다
const seaSay = r => { const q = riverQ(r); return `<span class="cq${q.h.length > 18 ? ' lg' : ''}">${classic(q, { bare: true })}</span><span class="cm">${merKo(r)} 다섯 혈이 바다까지 이어졌다. ${q.mean}</span>`; };
const classic = (id, o) => HN.classic(typeof id === 'string' ? CLASSIC[id] : id, o);
// 경의 이름 가운데 손발과 음양만: 手太陰
const six = r => ({ h: Array.from(D.row[r].full).slice(0, 3).join(''), ko: Array.from(D.row[r].fko).slice(0, 3).join('') });
// 혈마다의 원문. 강에 놓으면 「手太陰脈之所流爲滎」(東醫寶鑑 鍼灸篇의 혈 풀이), 못에 놓으면 「陰滎火」(難經 64난)
const VERB = [['出', '출', '솟아나는'], ['流', '류', '흐르기 시작하는'], ['注', '주', '쏟아져 드는'], ['行', '행', '지나가는'], ['入', '입', '들어가는']];
const PLAIN = ['中衝', '大敦', '少衝', '委中', '陰陵泉'];      // 책의 그 혈 풀이에는 이 꼴이 온전히 없어서 경의 이름 없이 총론의 줄만 쓴다
function clause(i, to) {
  const t = T[i], v = VERB[t.c], s = six(t.r), p = D.pos[t.c], pk = D.posko[t.c];
  if (to === 'P') return { h: `${t.yy ? '陽' : '陰'}${p}${D.el[t.e]}`, k: `${t.yy ? '양' : '음'}${pk}${D.elko[t.e]}`, mean: `${t.yy ? '양경' : '음경'}의 ${pk}혈은 ${D.elko[t.e]}` };
  const bare = PLAIN.indexOf(t.han) >= 0, ya = t.han === '商陽';
  return { h: `${bare ? '' : s.h + '脈之'}所${v[0]}${ya ? '也' : ''}爲${p}`, k: `${bare ? '' : s.ko + '맥지'}소${v[1]}${ya ? '야' : ''}위${pk}`, mean: `${s.ko}의 맥이 ${v[2]} 데` };
}
const lineHTML = q => { const a = Array.from(q.h), b = Array.from(q.k); return `<span class="rb cl">${a.map((x, j) => cell(x, b[j])).join('')}</span>`; };

// ---------- 패의 이름 ----------
const merKo = r => D.row[r].ko + '경', posKo = c => D.posko[c] + '혈';
const markHTML = i => `<small class="mk">${FLAG(T[i].e)}<b>${D.elko[T[i].e]}</b>${D.row[T[i].r].ko} ${D.posko[T[i].c]}</small>`;
const stKey = (i, to) => { const t = T[i]; return to === 'P' ? [`os/${t.han}/행`, `${t.han} ${t.ko} → ${D.el[t.e]} ${D.elko[t.e]}`] : [`os/${t.han}/강`, `${t.han} ${t.ko} → ${D.row[t.r].han} ${merKo(t.r)} · ${D.pos[t.c]} ${posKo(t.c)}`]; };
const rxName = x => `${D.mer[x.m].ko} ${x.g > 0 ? '정격' : '승격'}`, rxHTML = x => `<span class="nb">${rb(D.mer[x.m].han, D.mer[x.m].ko)}${rb(x.g > 0 ? '正格' : '勝格', x.g > 0 ? '정격' : '승격', x.g > 0 ? 'jg' : 'sg')}</span>`;
const sayHTML = x => x.say.map(s => s.length > 1 ? `<em class="k${s[1]}">${esc(s[0])}</em>` : esc(s[0])).join('');
const rxKeys = x => x.p.map((i, k) => [`sj/${x.m}${x.g > 0 ? '+' : '-'}/${T[i].han}`, `${rxName(x)} ${k < 2 ? '보' : '사'} → ${T[i].han} ${T[i].ko}`]);      // 사암진법 · 구리 사람과 같은 열쇠
// 아직 안 익은 혈인가(제 경과 자리를 적어 보여 준다)
const green = i => db.guide === 'keep' ? true : db.guide === 'bare' ? false : !(db.p[T[i].han] && db.p[T[i].han].g === 0);
const open = i => !!(G.show[i] || G.flip[i]);

// ---------- 처음 화면 ----------
const starsOf = id => (db.best[id] && db.best[id].stars) || [false, false, false], foeOf = id => (db.best[id] && db.best[id].foe) || 0;
const known = () => T.filter(t => db.p[t.han] && db.p[t.han].ok > 0).length;
function title() {
  ST.end('quit');                                          // 끝나기 전에 나오면 그만둔 판으로 남는다
  bedStop(); Object.assign(G, { S: null, run: false, busy: false, sel: -1, turn: '', ovId: '', tip: null, prac: null, cha: null }); JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true; document.body.classList.remove('has');
  if (!$('hero').firstChild) $('hero').innerHTML = HERO();
  $('motto').innerHTML = classic('sui');
  const c = db.best.cha, last = k => db.lastX === k ? ' last' : '';
  $('pracRow').className = 'pracrow' + (db.pdone >= 2 ? ' done' : ''); $('pracRow').innerHTML = `<span class="pl">${db.pdone >= 2 ? '연습 다시 하기' : '처음이면 연습부터'}</span>`
    + `<button class="pbtn" data-act="prac1" data-k="prac1"><b>연습 1</b><span>바닥에서 한 장 빌리기</span>${db.pdone >= 1 ? '<small>해 봄</small>' : ''}</button><button class="pbtn" data-act="prac2" data-k="prac2"><b>연습 2</b><span>상대 묶음에서 꺼내기</span>${db.pdone >= 2 ? '<small>해 봄</small>' : ''}</button>`
    + `<button class="pbtn cha${last('cha')}" data-act="cha" data-k="cha"><b>도전</b><span>다시 짜야 풀리는 한 차례</span>${c && c.runs ? `<small>${c.runs}번 가운데 ${c.wins}번</small>` : ''}</button>`;
  $('maps').innerHTML = MG.MAPS.map(M => { const x = MAPX[M.id], b = db.best[M.id]; return `<li><button class="mapc${last(M.id)}" data-map="${M.id}" data-k="x${M.id}"><b>${x.name}</b><small>${x.sub}</small><span class="eq">${x.q}</span><span class="ss">${starsOf(M.id).map(STAR).join('')}</span><span class="rec">${b && b.runs ? `${b.runs}번 가운데 ${b.wins}번 이김 · ` : ''}상대 ${FOE[foeOf(M.id)]}</span></button></li>`; }).join('');
  setOpts(); PD.note(); sync();
}
function setOpts() {
  $('btnGuide').textContent = '패의 자리: ' + GUIDE[db.guide];
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('optNote').textContent = { slow: '처음 보는 혈은 패에 제 경과 자리를 적어 준다. 한 번 바르게 내면 다음 판부터 가리고, 헷갈리면 다시 적어 준다.', keep: '패마다 제 경과 자리를 늘 적어 준다.', bare: '처음 보는 혈도 제 경과 자리를 안 적어 준다.' }[db.guide] + ` 안 보고 낸 혈 ${known()} / ${N}`;
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추로 옮기고 <b>A</b> 집기와 놓기 · <b>B</b> 한 수 취소 · <b>X</b> 차례 끝내기 · <b>Y</b> 패 뜨기 · <b>L</b> 바닥과 내 패 사이 · <b>R</b> 정리 · <b>ZL</b> 훈수 · <b>ZR</b> 이 패 알아보기 · <b>+</b> 오수혈 지도. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A.`;
}

// ---------- 한 판 ----------
const M = () => MG.map(G.map), loc = i => G.S.loc[i], hand = w => MG.hand(G.S.loc, w), chk = () => MG.check(G.S.loc, G.map);
const mine = () => !!(G.S && G.run && !G.busy && !G.ended && G.turn === 'A' && $('ov').hidden);
// 이번 차례에 내 손에서 나간 패의 수
const putN = () => G.start ? G.start.filter(i => loc(i) !== 'A').length : 0;
// 판마다 새로 시작하는 것들
const fresh = () => ({ run: false, busy: false, ended: false, turn: '', hist: [], sel: -1, gate: { bo: [], sa: [] }, sealed: 0, asked: {}, show: {}, flip: {}, bad: {}, miss: 0, helps: 0, tip: null, tipped: {}, note: null, turns: 0, lost: 0, draws: 0, won: '', start: null, from: {}, peeked: false, fresh: -1, sorted: '', spot: '', at: '', idx: 0, news: [], melds: [], mid: 0, touch: {}, replay: null, dim: null, memo: null, prac: null, cha: null });
function start(id, seed) {
  JU.unlock();
  const s = seed !== undefined ? seed : Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  Object.assign(G, fresh(), { S: MG.deal(id, s), map: id, seed: s, foe: foeOf(id) });
  G.order = hand('A'); G.order.forEach(i => { G.show[i] = green(i); }); JU.rush = false; if (db.lastX !== id || !db.prac) { db.lastX = id; db.prac = true; save(); }
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('scrGame').className = id;
  sortBy('r', true); paint(); intro();
}
const RULES = m => `<li>패에는 혈 이름만 적혀 있다. <b>먼저 손을 비우는 쪽</b>이 이긴다.</li>
    <li><b>강</b>: 같은 경의 혈을 ${an('井 · 滎 · 兪 · 經 · 合')} 차례로 <b>빈틈없이 석 장 이상</b>.</li>
    <li><b>못</b>: 같은 오행의 혈을 <b>${m ? jang(m.pond) : '넉 장(여섯 강의 판에서는 석 장)'} 이상</b>.</li>
    <li>손에 든 패끼리 묶어 빈 바닥에 놓거나, 바닥의 묶음에 붙인다. <b>바닥의 묶음은 누가 놓았든 풀어서 다시 짤 수 있다.</b></li>
    <li>차례를 끝낼 때 <b>바닥의 묶음이 모두 다 차 있고</b> 내 패가 한 장 이상 나갔으면 된다. 그 전에는 마음껏 옮겨 보고 되돌린다(틀려도 벌이 없다).</li>
    <li>낼 것이 없으면 패를 한 장 뜬다.</li>`;
function intro() {
  const x = MAPX[G.map], m = M(), who = m.side === 0 ? '음경의 오수혈 서른' : m.side === 1 ? '양경의 오수혈 서른' : '열두 경의 오수혈 예순';
  JU.play('paper', { g: .26 }); JU.feel('page');
  ov('intro', `<h2>${x.name} <small>${x.sub} · 패는 ${who} · 저마다 ${jang(m.hand)}씩 들고 시작</small></h2><ol class="rules">${RULES(m)}
    ${m.gate ? `<li><b>수문</b>: 정격이나 승격의 네 혈을 모아 넣으면 넷이 한꺼번에 나가고 상대가 패를 ${num(R.gate)} 더 뜬다. 바닥에 놓인 패를 써도 된다.</li>` : ''}</ol>${classic(x.cl)}
    <div class="row"><button class="big" data-act="enter" data-k="enter">시작한다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="table" data-k="table">오수혈 지도 먼저 보기<kbd class="padonly">+</kbd></button><button class="big ghost" data-act="home" data-k="home">돌아가기<kbd class="padonly">B</kbd></button></div>`);
}
function enter() {
  if (!G.S || G.run) return;
  $('ov').hidden = true; G.ovId = ''; G.run = true;
  ST.begin('mulgil', G.prac ? { mode: '연습', name: G.prac.n === 1 ? '바닥에서 한 장 빌리기' : '상대 묶음에서 꺼내기', n: G.prac.n } : G.cha ? { mode: '도전', name: '다시 짜야 풀리는 한 차례', n: 1 } : { mode: MAPX[G.map].sub, name: MAPX[G.map].name, n: MG.MAPS.indexOf(M()) + 1, level: '상대 ' + FOE[G.foe] });
  bedStart(); document.querySelectorAll('#tray .tile').forEach((e, i) => JU.enter(e, { y: 26, ms: 200, delay: i * 24 })); JU.play('jagi', { g: .24 }); [.07, .14, .21].forEach((at, i) => JU.play('jagi', { g: .16, f: 1500 + i * 160, at })); JU.feel('spread');
  myTurn();
}
function myTurn() {
  if (!G.S || G.ended) return;
  Object.assign(G, { turn: 'A', busy: false, hist: [], sel: -1, gate: { bo: [], sa: [] }, sealed: 0, tip: null, peeked: false, from: {}, start: hand('A'), dim: null }); G.turns++; JU.rush = false; G.note = null; if (G.news.length) tell(G.news.join(' ') + ' 내 차례.', 'news'); G.news = [];
  paint(); if (JU.bed.on) JU.bed.bpm = tempo();
  look(); focusGo(); sync();
}

// ---------- 바닥의 묶음 ----------
// G.melds = [{ id, t: [패 …] }]. 바닥에 놓인 패는 모두 어느 묶음에 든다. 묶음의 갈래는 든 패가 정한다: 같은 경이면 강(R), 같은 오행이면 못(P), 한 장이면 아직 모른다(1)
const kindOf = t => MG.kind(t);
const meldOf = i => G.melds.find(m => m.t.indexOf(i) >= 0) || null, meldBy = id => G.melds.find(m => m.id === id) || null;
const meldEl = id => $('table').querySelector(`.meld[data-meld="${id}"]`);
// 묶음 하나가 다 됐나. 눈에 보이는 묶음마다 따로 본다(같은 오행이 두 장씩 두 묶음이면 둘 다 덜 된 것이다): ok · need 모자란 장수 · gap 가운데가 끊김
const stateOf = t => MG.group(t, G.map);
const lack = s => s.ok ? '' : s.gap ? '가운데가 끊김' : `${s.need}장 부족`;
const ordered = t => { const k = kindOf(t); return t.slice().sort((a, b) => k === 'R' ? T[a].c - T[b].c : T[a].r - T[b].r); };
const meldName = t => { const k = kindOf(t); return k === 'R' ? `${merKo(T[t[0]].r)} 강` : k === 'P' ? `${D.elko[T[t[0]].e]} 못` : '새 묶음'; };
// 패가 그 묶음에 붙을 수 있나: 같은 경이거나 같은 오행
const fits = (i, t) => { const u = t.filter(j => j !== i); return !u.length || kindOf(u.concat(i)) !== 'X'; };
// 묶음에서 자리(loc)를 다시 적는다: 강의 패는 R, 못의 패는 P(한 장짜리는 R). 규칙(core.js)은 이 자리로 판을 읽는다
const syncLoc = () => { G.melds = G.melds.filter(m => m.t.length); G.melds.forEach(m => { const k = kindOf(m.t) === 'P' ? 'P' : 'R'; m.t.forEach(i => { G.S.loc[i] = k; }); }); };
const allOk = () => G.melds.every(m => stateOf(m.t).ok);
// 자리만 있는 판에서 묶음을 짓는다: 강마다 하나, 못마다 하나
const meldsFrom = L => { const out = []; D.at.forEach(ls => { const t = ls.filter(i => L[i] === 'R'); if (t.length) out.push({ id: ++G.mid, t }); }); [0, 1, 2, 3, 4].forEach(e => { const t = T.filter(x => x.e === e && L[x.i] === 'P').map(x => x.i); if (t.length) out.push({ id: ++G.mid, t }); }); return out; };
const copyMelds = ms => ms.map(m => ({ id: m.id, t: m.t.slice() }));

// ---------- 그리기: 바닥 ----------
const L3 = i => T[i].han.length > 2 ? ' l3' : '';      // 이름이 세 글자인 혈(陰陵泉 …)은 좁은 칸에서 조금 작게 쓴다
const tileIn = i => `<span class="tile${L3(i)}" data-i="${i}">${rb(T[i].han, T[i].ko)}</span>`;
// 집은 패가 갈 수 있는 묶음을 빛내도 되는가. 자리가 적혀 있거나(안 익은 혈) 바닥에 놓였던 패, 훈수에 든 패만 빛낸다(가린 패는 스스로 떠올린다)
const lit = i => i >= 0 && (loc(i) !== 'A' || open(i) || !!(G.tip && G.tip.on[i]));
// 훈수가 가리키는 묶음: 있으면 그 번호, 새로 지어야 하면 -1, 훈수에 없으면 null
const tipMeld = i => {
  const w = G.tip && G.tip.on[i]; if (w !== 'R' && w !== 'P') return null; const same = x => x.t.indexOf(i) < 0 && x.t.every(j => w === 'R' ? T[j].r === T[i].r : T[j].e === T[i].e);
  const m = G.melds.find(x => same(x) && kindOf(x.t) === w) || G.melds.find(x => same(x) && x.t.length === 1 && G.tip.on[x.t[0]] === undefined); return m ? m.id : -1;      // 한 장짜리 묶음은 제자리에 간 패일 때만(아직 옮길 패가 아닐 때만)
};
const aims = (i, m) => { if (i < 0 || m.t.indexOf(i) >= 0 || !lit(i)) return false; const tm = tipMeld(i); return tm === null ? fits(i, m.t) : tm === m.id; };
function paintTable() {
  const s = G.sel, me = mine(), el = $('table'), tch = G.touch || {}, dim = G.dim, gate = M().gate;
  const tile = (i, st) => `<button class="tile${L3(i)}${i === s ? ' sel' : ''}${G.tip && G.tip.on[i] ? ' tip' : ''}${tch[i] ? ' mv' : ''}" data-i="${i}" data-k="i${i}"${me ? '' : ' disabled'} aria-label="${T[i].ko}, ${merKo(T[i].r)} ${posKo(T[i].c)}, ${D.elko[T[i].e]}">${rb(T[i].han, T[i].ko)}${st.k === 'P' ? `<small class="mk">${D.row[T[i].r].ko} ${D.posko[T[i].c]}</small>` : `<small class="mk">${FLAG(T[i].e)}<b>${D.elko[T[i].e]}</b>${D.posko[T[i].c]}</small>`}</button>`;
  const meld = m => {
    const st = stateOf(m.t), ls = ordered(m.t), a = ls[0], was = Object.keys(tch).map(Number).filter(i => tch[i].from === m.id && m.t.indexOf(i) < 0);
    const head = st.k === 'R' ? `<span class="mh">${rb(D.row[T[a].r].han, D.row[T[a].r].ko)}<small>강</small></span>` : st.k === 'P' ? `<span class="mh e${T[a].e}">${FLAG(T[a].e)}${cell(D.el[T[a].e], D.elko[T[a].e])}<small>못</small></span>` : '<span class="mh q"><small>한 장</small></span>';
    return `<div class="meld k${st.k}${st.ok ? ' wet' : ' dry'}${me && s >= 0 && m.t.indexOf(s) < 0 ? ' free' : ''}${aims(s, m) ? ' aim' : ''}${G.tip && G.tip.meld === m.id ? ' tip' : ''}${dim && !dim[m.id] ? ' still' : ''}" data-meld="${m.id}" aria-label="${meldName(m.t)} ${m.t.length}장${st.ok ? '' : ', ' + lack(st)}">${head}<div class="mtl">${ls.map(i => tile(i, st)).join('')}${was.map(i => `<span class="tile was" aria-hidden="true">${esc(T[i].ko)}</span>`).join('')}</div><em class="ms${st.ok ? ' ok' : ''}">${st.ok ? '✓' : lack(st)}</em>${G.memo && G.memo[m.id] ? `<p class="memo">${G.memo[m.id]}</p>` : ''}</div>`;
  };
  const side = k => { const ls = G.gate[k], bu = k === 'bo', free = me && s >= 0 && loc(s) !== 'K' && ls.length < 2, aim = free && !!(G.tip && G.tip.rx && G.tip.rx.p.indexOf(s) >= 0) && G.tip.rx.p.indexOf(s) < 2 === bu; return `<button class="gs ${bu ? 'bu' : 'xi'}${free ? ' free' : ''}${aim ? ' aim' : ''}" data-gate="${k}" data-k="g${k}"${free || (me && s < 0 && ls.length) ? '' : ' disabled'}>${cell(bu ? '補' : '瀉', bu ? '보' : '사')}${[0, 1].map(j => `<span class="sl">${ls[j] === undefined ? '' : tileIn(ls[j])}</span>`).join('')}</button>`; };
  const seals = G.S.gates, last = seals[seals.length - 1], fresh = me && s >= 0 && !(meldOf(s) && meldOf(s).t.length === 1);
  el.innerHTML = (G.melds.length ? G.melds.map(meld).join('') : '<p class="none">바닥에 놓인 묶음이 아직 없다.</p>')
    + `<button class="newm${fresh ? ' free' : ''}${fresh && tipMeld(s) === -1 ? ' aim' : ''}" data-new="1" data-k="new"${fresh ? '' : ' disabled'}>빈 바닥<small>여기에 놓으면 새 묶음</small></button>`
    + (gate ? `<div id="gate" class="${G.gate.bo.length + G.gate.sa.length ? 'ing' : ''}">${GATE}<div class="gh"><b>수문</b><small>${last ? `${last.who === 'A' ? '내가' : FOE[G.foe] + pp(FOE[G.foe], '이', '가')} 연 ${rxName(D.rx[last.k])}` : '정격 · 승격의 네 혈'}</small></div>${side('bo')}${side('sa')}</div>` : '');
  fitTable();
}
// 바닥이 칸을 넘치지 않을 때까지 패를 한 단씩 줄인다(큼 · 보통 · 촘촘 · 아주 촘촘). 그래도 넘치면 칸 안에서 밀어 본다. 휴대폰은 화면 전체가 밀리므로 한 가지 크기다
const DENSE = ['few', 'some', 'many', 'tiny'];
function fitTable() {
  const el = $('table'), flood = el.classList.contains('flood') ? ' flood' : ''; el.className = 'few';
  if (getComputedStyle(el).overflowY === 'visible') { el.className = 'flow' + flood; return; }
  for (let k = G.melds.length > 8 ? 2 : G.melds.length > 5 ? 1 : 0; k < 4; k++) { el.className = DENSE[k]; if (el.scrollHeight <= el.clientHeight + 1) break; }
  if (flood) el.classList.add('flood');
}
addEventListener('resize', () => { if (G.S && !$('scrGame').hidden) fitTable(); });
// ---------- 그리기: 내 패 ----------
function paintTray() {
  const s = G.sel, me = mine(), ls = G.order, n = ls.length, el = $('tray'), cols = Math.max(n > 24 ? Math.ceil(n / 3) : Math.ceil(n / 2), n > 9 ? 9 : n || 1);
  el.style.setProperty('--n', Math.max(cols, 7)); el.className = n > 24 ? 'r3' : n > 9 ? 'r2' : 'r1';
  el.innerHTML = ls.map(i => `<button class="tile${L3(i)}${open(i) ? ' op' : ''}${i === s ? ' sel' : ''}${G.tip && G.tip.on[i] ? ' tip' : ''}${G.fresh === i ? ' fresh' : ''}" data-i="${i}" data-k="i${i}"${me ? '' : ' disabled'} aria-label="${T[i].ko}${open(i) ? `, ${merKo(T[i].r)} ${posKo(T[i].c)}, ${D.elko[T[i].e]}` : ''}">${rb(T[i].han, T[i].ko)}${open(i) ? markHTML(i) : ''}</button>`).join('') || '<p class="none">내 패를 다 놓았다.</p>';
}
function paintBar() {
  const me = mine(), s = G.sel, n = putN(), g = G.gate.bo.length + G.gate.sa.length, bad = G.melds.filter(m => !stateOf(m.t).ok), can = me && n > 0 && !bad.length && !g && (!G.prac || pracOk()), sel = s >= 0 && loc(s) === 'A' && !open(s), deck = G.S.deck.length, solo = !!(G.prac || G.cha);
  let say = G.note ? G.note.html : '', cls = G.note ? G.note.cls || '' : '';
  if (!say) say = !G.run || G.turn !== 'A' ? (G.turn === 'B' ? `${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 바닥을 살핀다.` : '')
    : s >= 0 ? (loc(s) === 'A' ? `<b>${T[s].ko}</b>${pp(T[s].ko, '을', '를')} 어디에 붙일까. 같은 경의 강, 같은 오행의 못, 아니면 빈 바닥.` : `<b>${T[s].ko}</b>${pp(T[s].ko, '은', '는')} ${merKo(T[s].r)}의 ${posKo(T[s].c)}, ${D.elko[T[s].e]}이다. 다른 묶음이나 빈 바닥으로 옮길 수 있다.`)
    : G.prac ? pracSay() : bad.length ? `덜 된 묶음: ${bad.slice(0, 3).map(m => `${meldName(m.t)} ${lack(stateOf(m.t))}`).join(' · ')}${bad.length > 3 ? ' …' : ''}`
    : g ? '수문에 넷을 다 넣거나 빼야 한다.' : G.cha ? `바닥을 다시 짜서 <b>두 장 이상</b> 낸다. ${n ? `지금 ${jang(n)} 냈다.` : '손에 든 패끼리는 묶이지 않는다.'}` : n ? `${jang(n)} 냈다. 더 내거나 차례를 끝낸다.` : '내 차례. 낼 패를 고르거나, 바닥의 패를 집어 다시 짠다.';
  const B = (act, k, label, on, cls2, keys) => `<button class="${cls2}" data-act="${act}" data-k="${k}"${on ? '' : ' disabled'}>${label}${keys || ''}</button>`;
  $('bar').className = G.prac ? 'prac' : '';
  $('bar').innerHTML = `<p class="say ${cls}" aria-live="polite">${say}</p><div class="btns"><span class="bl">`
    + (G.replay && !G.hist.length && me ? B('replay', 'replay', '방금 수 다시 보기', true, 'help', '<kbd class="keyonly">V</kbd>') : '')
    + (sel ? B('peek', 'peek', '이 패 알아보기', true, 'help', '<kbd class="keyonly">G</kbd><kbd class="padonly">ZR</kbd>') : '')
    + B('tip', 'tip', G.prac ? '도움' : '훈수', me, 'help', '<kbd class="keyonly">E</kbd><kbd class="padonly">ZL</kbd>')
    + B('sort', 'sort', '정리', me, 'help', '<kbd class="keyonly">T</kbd><kbd class="padonly">R</kbd>') + '</span><span class="br">'
    + B('undo', 'undo', '한 수 취소', me && G.hist.length > 0, 'help', '<kbd class="keyonly">Z</kbd><kbd class="padonly">B</kbd>')
    + B('reset', 'reset', '차례 전체 복원', me && G.hist.length > 0, 'help', '<kbd class="keyonly">C</kbd>')
    + (solo ? '' : B('draw', 'draw', deck ? '패 뜨기' : '넘기기', me && !G.sealed, 'big ghost', '<kbd class="keyonly">D</kbd><kbd class="padonly">Y</kbd>'))
    + B('end', 'end', solo ? '확정' : '차례 끝내기', can, 'big', '<kbd class="keyonly">Space</kbd><kbd class="padonly">X</kbd>') + '</span></div>';
}
function hud() {
  const x = MAPX[G.map], n = hand('B').length;
  $('hudName').innerHTML = G.prac ? `연습 ${G.prac.n}<small>${G.prac.n === 1 ? '바닥에서 한 장 빌리기' : '상대 묶음에서 꺼내기'}</small>` : G.cha ? `도전<small>바닥을 다시 짜야 풀리는 판</small>` : `${x.name}<small>${x.sub}</small>`;
  $('hudFoe').innerHTML = `${FOEF(G.foe)}<span class="ft"><b><small>상대</small> ${FOE[G.foe]}</b><small>남은 패 <u>${n}</u></small></span><span class="bk">${'<i></i>'.repeat(Math.min(n, 16))}</span>`; $('hudFoe').classList.toggle('turn', G.turn === 'B');
  $('hudDeck').hidden = !!(G.prac || G.cha); $('hudDeck').innerHTML = `<small>쌓인 패</small> <b>${G.S.deck.length}</b>`; $('hudDeck').setAttribute('aria-label', `쌓인 패 ${G.S.deck.length}장`);
  const q = $('hud').querySelector('[data-act="quit"]'), h = $('hud').querySelector('[data-act="how"]'); q.firstChild.nodeValue = G.prac ? '연습 건너뛰기' : '그만'; h.firstChild.nodeValue = G.prac ? '규칙 보기' : '놀이법';
}
function paint() { document.body.classList.toggle('has', G.sel >= 0); hud(); paintTable(); paintTray(); paintBar(); }
// 끌기 시작할 때: 패를 다시 그리지 않고 표시만 바꾼다(손가락이 짚은 단추가 사라지면 끌기가 끊긴다)
function paintSel() {
  const s = G.sel, me = mine(); document.body.classList.toggle('has', s >= 0); document.querySelectorAll('#tray .tile, #table .tile[data-i]').forEach(e => e.classList.toggle('sel', +e.dataset.i === s));
  G.melds.forEach(m => { const e = meldEl(m.id); if (!e) return; e.classList.toggle('free', me && s >= 0 && m.t.indexOf(s) < 0); e.classList.toggle('aim', aims(s, m)); });
  const nw = $('table').querySelector('.newm'), fresh = me && s >= 0 && !(meldOf(s) && meldOf(s).t.length === 1); if (nw) { nw.disabled = !fresh; nw.classList.toggle('free', fresh); }
  document.querySelectorAll('.gs').forEach(g => { const free = me && s >= 0 && loc(s) !== 'K' && G.gate[g.dataset.gate].length < 2; g.classList.toggle('free', free); g.disabled = !free; });
}
const tell = (html, cls) => { G.note = html ? { html, cls } : null; };
// 다시 그리면서, 자리가 바뀐 패는 있던 데에서 미끄러져 온다. 처음 나타나는 패는 from(상대의 얼굴 · 쌓인 패)에서 온다
function slide(render, o = {}) {
  const was = {}; if (!JU.fast) document.querySelectorAll('#field .tile[data-i]').forEach(e => { was[e.dataset.i] = e.getBoundingClientRect(); });
  const out = render(); if (JU.fast) return out;
  document.querySelectorAll('#field .tile[data-i]').forEach(e => {
    const a = was[e.dataset.i] || o.from, b = e.getBoundingClientRect(); if (!a || !b.width) return; const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2; if (Math.abs(dx) + Math.abs(dy) < 3) return;
    const k = was[e.dataset.i] ? Math.max(.6, Math.min(1.6, a.width / b.width)) : .5; anim(e, [{ transform: `translate(${dx}px,${dy}px) scale(${k})`, zIndex: 9 }, { transform: `translate(0,0) scale(1.06)`, zIndex: 9, offset: .8 }, { transform: 'none', zIndex: 9 }], { duration: o.ms || 210, easing: 'cubic-bezier(.3,.8,.3,1)' });
  });
  return out;
}
// 내 차례가 끝난 뒤부터 다음 차례까지 있었던 일. 막대에 이어 적고, 내 차례가 와도 패를 고를 때까지 남는다
const news = html => { G.news.push(html); tell(G.news.join(' '), 'news'); paintBar(); };
// 화면이 창보다 길 때(휴대폰): 지금 볼 데로 굴린다
function look(el) {
  const s = document.scrollingElement; if (!$('ov').hidden || s.scrollHeight <= innerHeight + 4) return; const e = el || $('table'), a = e.getBoundingClientRect(), top = $('hud').offsetHeight + 4, bottom = innerHeight - $('desk').offsetHeight - 6;
  const by = a.top < top ? a.top - top : a.bottom > bottom ? Math.min(a.top - top, a.bottom - bottom) : 0; if (Math.abs(by) > 4) s.scrollBy({ top: by, behavior: JU.fast || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// ---------- 이 놀이에만 있는 소리(모두 합성. 물소리는 kit/water.js) ----------
// 사기 패: 얇은 사기가 맞닿는 짧고 맑은 소리. f 로 높낮이를 바꾼다
Object.assign(JU.SFX, {
  jagi(A, t, o = {}) { const g = o.g || .3, f = o.f || 1650; [[1, 1, .09], [1.58, .5, .07], [2.42, .42, .05], [3.9, .18, .03]].forEach(([m, v, d]) => JU.osc(A, t, { f: f * m, dur: d, g: g * v, a: .001 })); JU.osc(A, t, { f: f * .31, dur: .05, g: g * .5, a: .001, type: 'triangle' }); JU.nz(A, t, { type: 'highpass', f: 4200, dur: .012, g: g * .7 }); },
  // 둑이 허물어진다: 낮은 덩이가 떨어지고 흙이 흘러내린다
  crumble(A, t, o = {}) { const g = o.g || .5; JU.osc(A, t, { f: 118, f2: 58, glide: .12, dur: .26, g, a: .002, drive: 2.2 }); [[0, 900, .1], [.07, 620, .1], [.15, 440, .12], [.24, 320, .14]].forEach(([at, f, d], i) => JU.nz(A, t + at, { type: 'bandpass', f, f2: f * .6, dur: d, g: g * (.7 - i * .13), q: .8 })); },
  // 수문이 올라간다: 나무가 긁히다 턱에 걸린다
  winch(A, t, o = {}) { const g = o.g || .4; for (let i = 0; i < 5; i++) { JU.osc(A, t + i * .09, { f: 150 + i * 14, dur: .06, g: g * .7, a: .002, type: 'triangle', drive: 1.8 }); JU.nz(A, t + i * .09, { f: 1100 + i * 120, dur: .03, g: g * .5, q: 1.4 }); } },
});
// 오음: 木 角(미) · 火 徵(솔) · 土 宮(도) · 金 商(레) · 水 羽(라)
const TONE = [4, 5, 2, 3, 6];
const clink = (i, at = 0, g = .3) => { JU.play('jagi', { g, f: 1500 + T[i].c * 90, at }); JU.play('pluck', { f: JU.note(TONE[T[i].e] + 5), g: g * .55, dur: .5, at }); };

// ---------- 깔린 가락 ----------
// 상대의 남은 패가 줄수록 조금씩 빨라진다
const tempo = () => { const n = hand('B').length, m = M().hand; return 62 + Math.round(20 * Math.max(0, 1 - n / m)); };
function bedStart() {
  bedStop(); if (JU.fast || !G.S) return; const F = JU.SFX, TUNE = [0, 2, 4, null, 3, 2, 0, null, -1, 0, 2, null, 1, 0, -3, null];
  JU.bed.start((A, t, i) => {
    if (!G.S || !G.run) return; const b = i % 16, one = 60 / JU.bed.bpm, k = G.busy ? .5 : 1, v = TUNE[b];
    if (v !== null) F.pluck(A, t, { f: JU.note(v), g: .07 * k, dur: 1.3 }); if (b % 8 === 0) F.pluck(A, t, { f: JU.note(-5), g: .07 * k, dur: 1.9 });
    if (b % 4 === 2) F.drip(A, t + one * .5, { f: 900 + (b % 3) * 180, g: .035 * k });
  }, tempo());
}
function bedStop() { JU.bed.stop(); }

// ---------- 집기와 놓기 ----------
// 한 수마다 판을 통째로 적어 둔다: 「한 수 취소」는 하나를, 「차례 전체 복원」은 처음 것을 되살린다
const mem = () => { G.hist.push({ loc: G.S.loc.slice(), melds: copyMelds(G.melds), gate: { bo: G.gate.bo.slice(), sa: G.gate.sa.slice() }, order: G.order.slice(), from: Object.assign({}, G.from) }); G.touch = {}; };
const back = h => { G.S.loc = h.loc; G.melds = h.melds; G.gate = h.gate; G.order = h.order; G.from = h.from; };
function pick(i) {
  if (!mine()) return;
  const w = loc(i); tell('');
  if (G.sel === i) { if (w === 'K') return unhook(i); G.sel = -1; JU.play('jagi', { g: .1, f: 1200 }); JU.feel('tap'); paint(); focusGo(); sync(); return; }
  G.sel = i; G.fresh = -1; JU.play('jagi', { g: .16, f: 1900 }); JU.feel('lift', { on: document.querySelector(`#field .tile[data-i="${i}"]`) }); paint();
  if (lit(i)) { const m = G.melds.find(x => aims(i, x)), t = m ? meldEl(m.id) : null; if (t) { JU.punch(t, { s: 1.03, ms: 200 }); look(t); } }
  focusGo(); sync();
}
// 수문에 넣었던 패를 도로 뺀다
function unhook(i) { mem(); const h = G.from[i]; ['bo', 'sa'].forEach(k => { G.gate[k] = G.gate[k].filter(j => j !== i); }); homeOf(i, h); G.sel = -1; syncLoc(); slide(paint); JU.play('jagi', { g: .16, f: 1200 }); JU.feel('tap'); focusGo(); sync(); }
// 수문에서 나온 패가 돌아갈 데: 손, 또는 있던 묶음(그새 없어졌으면 새 묶음)
const homeOf = (i, h) => { if (!h || h === 'A') { G.S.loc[i] = 'A'; if (G.order.indexOf(i) < 0) G.order.push(i); return; } const m = meldBy(h); if (m && fits(i, m.t)) m.t.push(i); else G.melds.push({ id: ++G.mid, t: [i] }); G.S.loc[i] = 'R'; };
const takeOut = i => { G.order = G.order.filter(j => j !== i); ['bo', 'sa'].forEach(k => { G.gate[k] = G.gate[k].filter(j => j !== i); }); const m = meldOf(i); if (m) m.t = m.t.filter(j => j !== i); };
// 묶음에 붙인다(id < 0 이면 빈 바닥에 새 묶음). 붙일 수 없는 묶음이면 까닭을 말하고 그대로 둔다. 임시로 옮기는 것은 아무 데도 안 적는다: 기록은 차례를 끝낼 때 한다
function join(i, id) {
  if (!mine() || i < 0) return; const t = T[i], own = loc(i) === 'A', from = meldOf(i), to = id < 0 ? null : meldBy(id);
  if (id >= 0 && !to) return; if ((to && to === from) || (!to && from && from.t.length === 1)) { G.sel = -1; paint(); focusGo(); sync(); return; }      // 제 묶음에 다시 놓았다
  if (to && !fits(i, to.t)) return miss(i, to);
  const ok0 = to ? stateOf(to.t).ok : false, n0 = to ? to.t.length : 0; mem(); if (loc(i) === 'K') delete G.from[i]; takeOut(i);
  const m = to || { id: ++G.mid, t: [] }; if (!to) G.melds.push(m); m.t.push(i); syncLoc(); G.sel = -1; if (G.tip) { delete G.tip.on[i]; G.tip.meld = 0; }
  const st = stateOf(m.t); if (own && st.k !== '1' && !G.prac) { const q = clause(i, st.k); tell(`<span class="cq">${lineHTML(q)}</span><span class="cm"><b>${t.ko}</b> ${q.mean}</span>`, 'q'); } else tell('');
  slide(paint); const el = meldEl(m.id); clink(i); JU.feel('set', { on: el });
  if (st.ok && st.k === 'R' && m.t.length === 5 && n0 < 5) { JU.play('pour', { g: .36, dur: 1.7, seed: 21 + t.r, at: .06 }); JU.play('run', { notes: [2, 4, 5, 7, 9], gap: .08, g: .14, at: .1 }); JU.feel('sea'); const c = JU.mid(el); JU.burst(c.x, c.y, { n: 18, colors: SPARK, speed: 240, grav: 300, life: 620, size: 3.5 }); tell(seaSay(t.r), 'q'); paintBar(); }
  else if (st.ok && !ok0) { JU.play('pour', { g: .28, dur: .9, seed: 40 + m.id, at: .05 }); JU.feel('flow', { on: el }); }
  else if (st.k !== '1') stream(st.k === 'R' ? SHU[t.c] : PHASE[t.e], el, 50 + i);
  if (from && from.t.length && !stateOf(from.t).ok) JU.play('gurgle', { g: .14, seed: 9 });
  look(el); focusGo(); sync();
}
// 내 손으로 거둔다. 이번 차례에 내 손에서 나간 패만 된다(바닥에 있던 패는 바닥에 남아야 한다)
function toHand(i) {
  if (!mine() || i < 0) return; if (loc(i) === 'A') { G.sel = -1; paint(); sync(); return; }
  if (G.start.indexOf(i) < 0) { JU.play('tick', { g: .1 }); JU.feel('nope'); tell(`<b>${T[i].ko}</b>${pp(T[i].ko, '은', '는')} 바닥에 있던 패다. 손으로는 못 가져온다. 다른 묶음에 붙이거나 제 묶음에 돌려놓는다.`, 'warn'); paint(); focusGo(); sync(); return; }
  mem(); if (loc(i) === 'K') delete G.from[i]; takeOut(i); G.S.loc[i] = 'A'; G.order.push(i); syncLoc(); G.sel = -1; if (G.tip) delete G.tip.on[i]; tell(''); slide(paint); JU.play('jagi', { g: .14, f: 1200 }); JU.feel('tap'); focusGo(); sync();
}
// 수문에 넣는다
function toGate(i, k) {
  if (!mine() || i < 0 || !M().gate || G.gate[k].length > 1 || loc(i) === 'K') return; const m = meldOf(i);
  mem(); G.from[i] = m ? m.id : 'A'; takeOut(i); G.S.loc[i] = 'K'; G.gate[k].push(i); syncLoc(); G.sel = -1; if (G.tip) delete G.tip.on[i]; tell(''); slide(paint); JU.play('jagi', { g: .26, f: 1400 }); JU.play('clack', { g: .16, at: .03 }); JU.feel(k === 'bo' ? 'bu' : 'xi'); if (G.gate.bo.length + G.gate.sa.length === 4) return unlock(); focusGo(); sync();
}
// 놓는 것을 맞는 것으로 적는다. 차례를 끝낼 때 부른다. 한 판에 혈마다 강 · 못 한 번씩만 센다
function learn(i, to) {
  const k = i + to; if (G.asked[k]) return; G.asked[k] = 1; const t = T[i], free = !!G.show[i], hint = !!(G.flip[i] || G.peeked || G.tipped[i]);
  if (free) ST.show([stKey(i, to)]); else ST.ask({ right: [stKey(i, to)], hint, q: t.ko, a: to === 'R' ? `${merKo(t.r)} ${posKo(t.c)}` : D.elko[t.e] });
  if (G.prac) return;      // 연습에서 본 것은 「본 것」으로만 남는다
  const p = db.p[t.han] || (db.p[t.han] = { n: 0, ok: 0, miss: 0, g: 1 }); p.n++; if (!G.bad[i]) p.g = 0; if (!free && !hint && !G.bad[i]) p.ok++; save();
}
// 붙지 않는 묶음. 패는 그대로 있고, 벌로 뜨는 패도 통계의 오답도 없다. 자리를 가린 패였으면 그 혈의 자리를 알려 준다(그 패는 이제 도움을 받은 패다 · 다음 판에는 자리를 적어 준다)
function miss(i, m) {
  const t = T[i], st = stateOf(m.t), el = meldEl(m.id), blind = loc(i) === 'A' && !open(i), a = m.t[0];
  if (blind) { const p = db.p[t.han] || (db.p[t.han] = { n: 0, ok: 0, miss: 0, g: 1 }); G.miss++; G.bad[i] = 1; G.flip[i] = 1; p.miss++; p.g = 1; save(); ST.hint('안 붙는 묶음'); JU.play('crumble', { g: .4 }); JU.play('hollow', { f: 180, g: .2 }); JU.feel('dam', { on: el }); }
  else { JU.play('tick', { g: .1 }); JU.feel('nope'); }
  if (el) JU.shake(el, { power: blind ? 5 : 3, ms: 220 });
  tell(`<b>${t.ko}</b>${pp(t.ko, '은', '는')} ${merKo(t.r)}의 ${posKo(t.c)}, <b>${D.elko[t.e]}</b>이다. ${st.k === 'P' ? `${D.elko[T[a].e]} 못` : st.k === 'R' ? `${merKo(T[a].r)} 강` : `${T[a].ko}(${merKo(T[a].r)} · ${D.elko[T[a].e]})`}에는 안 붙는다.`, 'warn'); paint(); focusGo(); sync();
}
// 놓은 자리의 물(강 · SHU)이나 오행(못 · PHASE)이 소리와 떨림으로 온다(feel.js). 떨림의 알갱이와 소리의 알갱이는 같은 씨로 푼다
function stream(q, on, seed) { const at = .13; q.snd.forEach(([n, x]) => JU.play(n, Object.assign({}, x, { at: (x.at || 0) + at }))); if (q.tone) JU.play('grain', { score: q.score, tone: q.tone, seed, g: q.g, at }); JU.touch(q.score, { at, on, seed }, 'stream'); }

// ---------- 수문 ----------
const gateSay = (x, tail) => `<span class="cq">${rxHTML(x)}</span><span class="cm">${tail} <span class="rs">${sayHTML(x)}</span></span>`;
async function unlock() {
  const { bo, sa } = G.gate, rx = MG.formula(bo, sa), all = bo.concat(sa), P = G.S; G.busy = true; paint(); await JU.wait(320); if (G.S !== P) return; G.busy = false;
  // 넷을 저마다 있던 데로 돌려보낸다(수문에 넣기 전의 판으로)
  const undoGate = (html, bad) => {
    let at = G.hist.length - 1; while (at >= 0 && G.hist[at].gate.bo.length + G.hist[at].gate.sa.length) at--; if (at >= 0) { back(G.hist[at]); G.hist = G.hist.slice(0, at); } G.sel = -1; syncLoc();
    if (bad) { G.miss++; JU.play('crumble', { g: .5 }); JU.feel('dam'); } else { JU.play('hollow', { f: 220, g: .3 }); JU.feel('nope'); }
    JU.shake($('gate'), { power: 5, ms: 260 }); tell(html, 'warn'); slide(paint); focusGo(); sync();
  };
  if (!rx) {
    const same = (a, b) => a.every(i => b.indexOf(i) >= 0), x = D.rx.find(q => same(bo, q.p.slice(0, 2))), y = D.rx.find(q => same(sa, q.p.slice(2)));
    if (x) ST.ask({ wrong: rxKeys(x).slice(2), q: rxName(x), a: sa.map(i => T[i].ko).join(' ') });
    const pair = (z, k) => `${T[z.p[k]].ko}${pp(T[z.p[k]].ko, '과', '와')} ${T[z.p[k + 1]].ko}`;
    return undoGate(x ? `보하는 둘은 <b>${rxName(x)}</b>의 것이다. 사할 혈은 ${pair(x, 2)}.` : y ? `사하는 둘은 <b>${rxName(y)}</b>의 것이다. 보할 혈은 ${pair(y, 0)}.` : '이 넷으로 되는 처방은 없다. 보할 혈 둘과 사할 혈 둘이라야 한다.', true);
  }
  if (!all.some(i => G.start.indexOf(i) >= 0)) return undoGate('바닥의 패만으로는 수문이 안 열린다. 내 패가 하나는 들어가야 한다.');
  if (!MG.fix(base(), 'A', G.map, all)) return undoGate(`<b>${rxName(rx)}</b>이 맞지만, 이 넷을 빼면 바닥에 남은 패로 묶음을 다 채울 길이 없다.`);
  G.busy = true; const hint = !!(G.peeked || (G.tip && G.tip.rx && G.tip.rx.k === rx.k)); if (hint) ST.ask({ right: rxKeys(rx), hint: true, q: rxName(rx), a: all.map(i => T[i].ko).join(' ') }); else ST.ask({ right: rxKeys(rx), q: rxName(rx), a: all.map(i => T[i].ko).join(' ') });
  const g = $('gate'); g.classList.add('go'); JU.play('winch', { g: .4 }); JU.play('gong', { g: .4, at: .42 }); JU.play('pour', { g: .4, dur: 1.6, seed: 5, at: .46 }); JU.play('run', { notes: rx.g > 0 ? [2, 5, 7, 9] : [9, 7, 5, 2], gap: .09, g: .14, at: .5 }); JU.feel('gate');
  await JU.wait(620); if (G.S !== P) return; const m = JU.mid(g); JU.burst(m.x, m.y, { n: 26, colors: WATER, speed: 340, grav: 600, life: 700, size: 4 }); JU.flash('#dff4fb', { a: .3, ms: 320 });
  // 수문으로 나간 넷은 이제 못 돌아온다: 되돌릴 기록을 비우고, 이 차례의 처음을 지금으로 삼는다
  MG.seal(G.S, 'A', rx); G.sealed++; G.gate = { bo: [], sa: [] }; G.hist = []; G.from = {}; G.tip = null;
  const n = MG.draw(G.S, 'B', R.gate).length; tell(gateSay(rx, `수문이 열렸다.${n ? ` ${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 패를 ${num(n)} 더 떴다.` : ''}`), 'q'); G.busy = false; paint(); JU.punch($('hudFoe'), { s: 1.12, ms: 300 }); focusGo(); sync();
}

// ---------- 되돌리기 · 정리 · 도움 ----------
// 한 수 취소: 집은 패가 있으면 그것부터 놓는다
function undo() {
  if (!mine()) return; if (G.sel >= 0) { G.sel = -1; tell(''); JU.play('jagi', { g: .1, f: 1200 }); JU.feel('tap'); paint(); focusGo(); sync(); return; }
  const h = G.hist.pop(); if (!h) return; back(h); tell(''); slide(paint); JU.play('jagi', { g: .16, f: 1200 }); JU.feel('tap'); focusGo(); sync();
}
// 차례 전체 복원: 이번 차례에 옮긴 것을 모두 되돌린다(수문을 연 뒤라면 그 뒤의 것만)
function resetTurn() {
  if (!mine() || !G.hist.length) return; back(G.hist[0]); G.hist = []; G.sel = -1; tell('이번 차례를 처음으로 되돌렸다.'); slide(paint); JU.play('jagi', { g: .16, f: 1200 }); JU.play('jagi', { g: .12, f: 1000, at: .06 }); JU.feel('spread'); focusGo(); sync();
}
// 자리가 적힌 패만 가지런히 한다. 가려진 패는 뒤에 그대로 둔다(정리가 답을 알려 주지 않게)
function sortBy(k, quiet) { const v = i => k === 'r' ? T[i].r * 10 + T[i].c : T[i].e * 100 + T[i].r, a = G.order.filter(open).sort((x, y) => v(x) - v(y)), b = G.order.filter(i => !open(i)); G.order = a.concat(b); G.sorted = k; if (!quiet) { tell(a.length ? `자리가 적힌 패를 ${k === 'r' ? '경' : '오행'} 차례로 놓았다.${b.length ? ' 가려진 패는 뒤에 두었다.' : ''}` : '자리가 적힌 패가 없다. 패를 끌어 옮겨 차례를 바꿀 수 있다.'); slide(paint); JU.play('jagi', { g: .16, f: 1500 }); JU.play('jagi', { g: .12, f: 1700, at: .05 }); JU.feel('spread'); focusGo(); sync(); } }
function sort() { if (!mine()) return; G.sel = -1; sortBy(G.sorted === 'r' ? 'e' : 'r'); }
function peek(i) {
  const k = i === undefined || i.nodeType ? G.sel : i; if (!mine() || k < 0 || loc(k) !== 'A' || open(k)) return;
  G.flip[k] = 1; G.helps++; ST.hint('이 패 알아보기'); JU.play('paper', { g: .26 }); JU.feel('page'); tell(`<b>${T[k].ko}</b>${pp(T[k].ko, '은', '는')} ${merKo(T[k].r)}의 ${posKo(T[k].c)}, ${D.elko[T[k].e]}이다.`, 'tip'); paint(); focusGo(); sync();
}
// 이번 차례를 시작할 때의 자리(훈수 · 수문이 쓴다)
const base = () => (G.hist.length ? G.hist[0].loc : G.S.loc).slice();
// 훈수: 지금 낼 수 있는 가장 좋은 길에 드는 패를 빛낸다. 빛나는 패를 집으면 갈 묶음(없으면 빈 바닥)이 빛난다. 옮겨 보던 것이 있으면 차례의 처음으로 되돌리고 보여 준다
function advise() {
  if (!mine()) return; if (G.prac) return pracHelp(); const undone = G.hist.length > 0; if (undone) { back(G.hist[0]); G.hist = []; } G.sel = -1;
  const L = G.S.loc.slice(), b = MG.best(L, 'A', G.map, !G.sealed && !G.cha), f = b ? null : MG.fix(L, 'A', G.map), on = {}; G.helps++; ST.hint('훈수'); JU.play('bell', { g: .1 }); JU.feel('bell');
  (b ? b.moves : f || []).forEach(m => { on[m.i] = m.to; }); if (b && b.rx) b.rx.p.forEach(i => { on[i] = 'K'; });
  const n = Object.keys(on).length, mv = (b ? b.moves : f || []).filter(m => m.from !== 'A').length; G.tip = n ? { on, rx: b && b.rx } : null; Object.keys(on).forEach(i => { G.tipped[i] = 1; });
  tell((undone ? '차례를 처음으로 되돌렸다. ' : '') + (!b && !n ? `지금은 낼 패가 없다. ${G.cha ? '' : G.S.deck.length ? '패를 뜬다.' : '차례를 넘긴다.'}` : !b ? '낼 패는 없다. 빛나는 패를 옮겨 덜 된 묶음을 채운다.' : `${b.rx ? `<b>${rxName(b.rx)}</b>의 네 혈이 다 있다. ` : ''}이번 차례에 <b>${jang(b.n)}</b>까지 낼 수 있다.${mv ? ` 바닥의 패를 ${jang(mv)} 옮겨야 한다.` : ''} 빛나는 패를 집으면 갈 데가 빛난다.`), 'tip'); slide(paint); focusGo(); sync();
}

// ---------- 차례 끝내기 · 패 뜨기 ----------
async function endTurn() {
  if (!mine() || G.gate.bo.length + G.gate.sa.length) return; syncLoc(); if (!allOk() || !putN() || !chk().ok || (G.prac && !pracOk())) return;
  // 기록은 여기서 한다: 이번 차례에 내 손에서 나가 바닥에 남은 패만
  G.start.filter(i => loc(i) === 'R' || loc(i) === 'P').forEach(i => learn(i, loc(i)));
  const n = putN(); G.busy = true; G.sel = -1; G.tip = null; G.hist = []; G.touch = {}; G.replay = null; G.S.t++; G.S.pass = 0; G.news = []; tell(''); JU.play('stamp', { g: .34 }); JU.feel('stamp'); tidy(); slide(paint); wave();
  if (G.prac) return pracDone(); if (G.cha) return chaDone(n);
  const o = MG.over(G.S); if (o) return finish(o); await foeTurn();
}
// 물이 든 묶음을 한 번 훑는다
function wave() { document.querySelectorAll('#table .meld.wet').forEach((e, k) => anim(e, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.12)', offset: .4 }, { filter: 'brightness(1)' }], { duration: 420, delay: k * 50 })); }
const names = got => got.map(i => `<b>${T[i].ko}</b>`).join(', ');
function take(got, why) { got.forEach(i => { G.show[i] = green(i); G.order.push(i); G.fresh = i; }); slide(paint, { from: $('hudDeck').getBoundingClientRect(), ms: 260 }); JU.play('slide', { g: .12 }); JU.play('jagi', { g: .22, f: 1300, at: .12 }); JU.feel('take'); news(`${why}: ${names(got)}.`); }
async function drawOne() {
  if (!mine() || G.sealed || G.prac || G.cha) return; if (G.hist.length) { back(G.hist[0]); G.hist = []; }      // 옮겨 보던 것은 되돌리고 뜬다
  G.busy = true; G.sel = -1; G.tip = null; G.touch = {}; G.replay = null; G.news = []; tell(''); if (MG.best(G.S.loc, 'A', G.map, true)) G.lost++; G.S.t++; G.draws++;
  const got = MG.draw(G.S, 'A', 1); if (got.length) { G.S.pass = 0; take(got, '패를 하나 떴다'); } else { G.S.pass++; paint(); JU.play('paper', { g: .2 }); JU.feel('tap'); news('쌓인 패가 없어 차례를 넘겼다.'); }
  await JU.wait(420); const o = MG.over(G.S); if (o) return finish(o); await foeTurn();
}
// 상대가 패 하나를 옮긴다: 강으로 가면 그 경의 강에, 못으로 가면 그 오행의 못에(없으면 새 묶음). 한 장 남은 묶음은 자리(loc)로 갈래를 안다
function tableMove(i, to) {
  const from = meldOf(i); if (from) from.t = from.t.filter(j => j !== i); G.S.loc[i] = to;
  const m = G.melds.find(x => x.t.length && x.t.every(j => G.S.loc[j] === to && (to === 'R' ? T[j].r === T[i].r : T[j].e === T[i].e)));
  if (m) m.t.push(i); else G.melds.push({ id: ++G.mid, t: [i] }); G.melds = G.melds.filter(x => x.t.length); return from;
}
// 차례가 끝나면 같은 오행의 못은 하나로 모은다(같은 오행은 한 못이다 · 다음 차례의 셈과 훈수가 눈에 보이는 묶음과 늘 같아진다)
function tidy() {
  G.melds = G.melds.filter(m => m.t.length);
  [0, 1, 2, 3, 4].forEach(e => { const ps = G.melds.filter(m => m.t.every(j => G.S.loc[j] === 'P' && T[j].e === e)); ps.slice(1).forEach(m => { ps[0].t = ps[0].t.concat(m.t); m.t = []; }); });
  syncLoc();
}
// 상대의 차례. 바닥의 패를 먼저 옮기고, 제 패를 하나씩 낸다. 건드린 패에는 표를 남기고, 떠난 묶음에는 빈 윤곽을 남긴다
async function foeTurn() {
  const P = G.S; G.busy = true; G.turn = 'B'; paint(); look(); const face = $('hudFoe'); JU.punch(face, { s: 1.06, ms: 260 });
  await JU.wait(560); if (G.S !== P) return; const p = MG.think(P, G.foe); P.t++; G.was = P.loc.slice(); G.touch = {}; G.replay = null;
  if (!p) { const got = MG.draw(P, 'B', 1); P.pass = got.length ? 0 : P.pass + 1; hud(); JU.play('slide', { g: .1 }); JU.play('jagi', { g: .12, f: 1100, at: .1 }); news(got.length ? `${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 낼 것이 없어 패를 하나 떴다.` : `${FOE[G.foe]}${pp(FOE[G.foe], '은', '는')} 낼 것도 뜰 패도 없다.`); await JU.wait(620); }
  else {
    const from = face.querySelector('.foe').getBoundingClientRect(); P.pass = 0;
    if (p.rx) {
      G.gate = { bo: p.rx.p.slice(0, 2), sa: p.rx.p.slice(2) }; p.rx.p.forEach(i => { const m = meldOf(i); if (m) m.t = m.t.filter(j => j !== i); P.loc[i] = 'K'; }); G.melds = G.melds.filter(m => m.t.length); slide(paint, { from, ms: 300 }); JU.play('jagi', { g: .24 }); JU.play('jagi', { g: .2, f: 1400, at: .06 }); look($('gate')); await JU.wait(700); if (G.S !== P) return;
      $('gate').classList.add('go'); JU.play('winch', { g: .34 }); JU.play('gong', { g: .3, at: .42 }); JU.play('pour', { g: .3, dur: 1.4, seed: 6, at: .46 }); JU.feel('gate'); await JU.wait(760); if (G.S !== P) return; MG.seal(P, 'B', p.rx); G.gate = { bo: [], sa: [] };
      const got = MG.draw(P, 'A', R.gate); got.forEach(i => { G.show[i] = green(i); G.order.push(i); G.fresh = i; }); slide(paint, { from: $('hudDeck').getBoundingClientRect() }); news(`${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} <b>${rxName(p.rx)}</b>으로 수문을 열었다. <span class="rs">${sayHTML(p.rx)}</span>${got.length ? ` 내가 패를 ${num(got.length)} 더 떴다: ${names(got)}.` : ''}`); await JU.wait(700); if (G.S !== P) return;
    }
    const before = { melds: copyMelds(G.melds), loc: P.loc.slice() }, step = p.moves.length > 7 ? 130 : 210, ok0 = G.melds.filter(m => stateOf(m.t).ok).length;
    for (const m of p.moves) { const f = tableMove(m.i, m.to); G.touch[m.i] = { from: f ? f.id : 0 }; slide(paint, { from, ms: 260 }); clink(m.i, .16, .2); JU.feel('tap'); await JU.wait(step); if (G.S !== P) return; }
    tidy(); G.replay = { melds: before.melds, loc: before.loc, moves: p.moves.map(m => ({ i: m.i, to: m.to })) }; paint();
    if (G.melds.length > ok0 || p.moves.length) { JU.play('pour', { g: .24, dur: .8, seed: 40 + p.moves.length, at: .05 }); JU.feel('flow'); } wave();
    const mv = p.moves.filter(m => m.from !== 'B').length; news(`${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} ${jang(p.n - (p.rx ? p.rx.p.filter(i => G.was[i] === 'B').length : 0))} 냈다.${mv ? ` 바닥의 패도 ${jang(mv)} 옮겼다.` : ''}`); await JU.wait(480); if (G.S !== P) return;
  }
  const o = MG.over(P); if (o) return finish(o); myTurn();
}
// 방금 수 다시 보기: 상대가 두기 전의 바닥으로 돌아가, 바뀐 묶음만 밝힌 채 한 장씩 다시 둔다. 판은 그대로다
async function replay() {
  if (!mine() || !G.replay || G.hist.length) return; const P = G.S, now = { melds: copyMelds(G.melds), loc: P.loc.slice(), touch: G.touch }, rp = G.replay, dim = {}, face = $('hudFoe').querySelector('.foe').getBoundingClientRect();
  const mark = () => rp.moves.forEach(m => { const x = meldOf(m.i); if (x) dim[x.id] = 1; });
  G.busy = true; G.sel = -1; G.tip = null; tell(`${FOE[G.foe]}의 방금 수를 다시 본다.`); G.melds = copyMelds(rp.melds); P.loc = rp.loc.slice(); G.touch = {}; mark(); G.dim = dim; paint(); JU.play('paper', { g: .2 }); await JU.wait(700);
  for (const m of rp.moves) { if (G.S !== P) return; const f = tableMove(m.i, m.to); G.touch[m.i] = { from: f ? f.id : 0 }; mark(); slide(paint, { from: face, ms: 320 }); clink(m.i, .16, .2); JU.feel('tap'); await JU.wait(460); }
  if (G.S !== P) return; await JU.wait(500); if (G.S !== P) return; G.melds = now.melds; P.loc = now.loc; G.touch = now.touch; G.dim = null; G.busy = false; JU.rush = false; tell(''); paint(); focusGo(); sync();
}

// ---------- 연습 둘 · 도전 ----------
const PRAC = [null, { goal: ['經渠', '商丘', '關衝', '商陽'], lend: '經渠', k: 'P' }, { goal: ['太淵', '經渠', '尺澤'], lend: '經渠', k: 'R' }];
const RECAP = [null, ['손에 든 金은 석 장뿐이라 못(넉 장부터)이 안 됐다.', '바닥의 폐경 강은 넉 장이라, 끝의 한 장을 빼도 석 장이 이어진다.', '뺀 經渠가 金이라 金이 넉 장이 됐다.'],
  ['손의 太淵 · 尺澤은 폐경의 兪 · 合이라 가운데 經이 비었다.', '상대의 金 못은 다섯 장이라, 한 장을 꺼내도 넉 장이 남는다.', '꺼낸 經渠가 폐경의 經혈이라 강이 이어졌다.']];
const byHan = h => T.find(t => t.han === h).i, nameHTML = i => `<span class="nb">${rb(T[i].han, T[i].ko)}</span>`, an = HN.annot;
// 정해 둔 묶음이 되었나: 목표의 패가 모두 한 묶음에 있고 그 묶음이 다 찼다
const pracOk = () => { const z = PRAC[G.prac.n], g = z.goal.map(byHan), m = meldOf(g[0]); return !!m && g.every(i => m.t.indexOf(i) >= 0) && kindOf(m.t) === z.k && allOk(); };
function pracSay() {
  const n = G.prac.n, z = PRAC[n], lend = byHan(z.lend), m = meldOf(lend), moved = !!m && kindOf(m.t) !== (n === 1 ? 'R' : 'P'), out = putN();
  if (pracOk()) return '다 됐다. <b>확정</b>을 누른다.';
  if (n === 1) return !moved ? '손에 든 패끼리는 묶이지 않는다. <b>바닥에서 한 장을 빌려 보자.</b>' : `${nameHTML(lend)}${pp(T[lend].ko, '은', '는')} ${an('金')}이다. 손에서 <b>${an('金')} 석 장</b>을 찾아 붙인다.${out ? '' : ' 폐경 강은 석 장이 남아 그대로 흐른다.'}`;
  return !moved ? `상대가 ${an('金')} 다섯 장을 놓았다. <b>여기서 한 장을 꺼내 내 강을 잇는다.</b>` : `${nameHTML(lend)}${pp(T[lend].ko, '은', '는')} 폐경의 ${an('經')}혈이다. 손에서 폐경의 <b>${an('兪')}혈과 ${an('合')}혈</b>을 찾아 붙인다.${out ? '' : ` ${an('金')} 못은 넉 장이 남아 그대로다.`}`;
}
// 도움: 한 번은 「한 장을 빼도 되는 묶음」, 두 번째는 뺄 패와 붙일 패
function pracHelp() {
  const n = G.prac.n, z = PRAC[n], lend = byHan(z.lend), m = meldOf(lend), moved = !!m && kindOf(m.t) !== (n === 1 ? 'R' : 'P'); G.prac.help++; G.helps++; ST.hint('연습 도움'); JU.play('bell', { g: .1 }); JU.feel('bell'); G.sel = -1;
  if (G.prac.help === 1 && m && !moved) { G.tip = { on: {}, meld: m.id }; tell(n === 1 ? '<b>한 장을 빼도 석 장이 남는 줄</b>을 찾는다. 강은 빈틈없이 석 장이면 된다.' : '<b>한 장을 빼도 넉 장이 남는 못</b>을 찾는다. 못은 넉 장이면 된다.', 'tip'); }
  else { const on = {}; if (!moved) on[lend] = z.k; z.goal.map(byHan).forEach(i => { if (i !== lend && loc(i) === 'A') on[i] = z.k; }); G.tip = { on }; tell(moved ? '빛나는 패를 집어 그 묶음에 붙인다.' : `${nameHTML(lend)}${pp(T[lend].ko, '을', '를')} 집어 <b>빈 바닥</b>에 놓는다. 그리고 빛나는 패를 거기에 붙인다.`, 'tip'); }
  paint(); focusGo(); sync();
}
function practice(n) {
  JU.unlock(); const S = MG.scene(n); if (!S) return;
  Object.assign(G, fresh(), { S, map: 'dul', seed: S.seed, foe: 0, prac: { n, help: 0 }, cha: null }); G.melds = meldsFrom(S.loc); G.order = hand('A'); G.order.forEach(i => { G.show[i] = true; });
  if (!db.prac) { db.prac = true; save(); }
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('scrGame').className = 'dul prac'; sortBy('r', true); paint(); enter();
}
async function pracDone() {
  const P = G.S, n = G.prac.n, goal = PRAC[n].goal.map(byHan), m = meldOf(goal[0]); G.ended = true; G.run = false; G.turn = ''; bedStop();
  if (m) { G.memo = {}; G.memo[m.id] = an(n === 1 ? '陰經의 經金 두 장, 陽經의 井金 두 장' : '폐경의 兪 · 經 · 合이 빈틈없이 이어졌다'); }
  paint(); JU.play('pour', { g: .36, dur: 1.6, seed: 5 }); JU.play('run', { notes: [2, 4, 5, 7, 9], at: .15, gap: .09 }); JU.feel('sea'); if (m && meldEl(m.id)) { const c = JU.mid(meldEl(m.id)); JU.burst(c.x, c.y, { n: 18, colors: SPARK, speed: 240, grav: 300, life: 620, size: 3.5 }); }
  db.pdone = Math.max(db.pdone || 0, n); save(); ST.end('clear', { points: putN() }); await JU.wait(1500); if (G.S !== P) return;
  ov('end', `<h2>${n === 1 ? '완성된 강에서 한 장을 빼서 세 장을 냈다' : '상대의 못에서 한 장을 꺼내 두 장을 냈다'}</h2>
    <ol class="recap">${RECAP[n].map(x => `<li>${an(x)}</li>`).join('')}</ol>
    <p class="fine">바닥의 묶음은 누가 놓았든 내 차례에 풀어서 다시 짤 수 있다. 차례가 끝날 때 묶음이 모두 다 차 있으면 된다.</p>
    <div class="row">${n === 1 ? '<button class="big" data-act="prac2" data-k="prac2">둘째 연습</button>' : '<button class="big" data-map="dul" data-k="go">열두 강을 한다</button>'}<button class="big ghost" data-act="pagain" data-k="pagain">다시 해 본다</button><button class="big ghost" data-act="home" data-k="home">처음 화면</button></div>`);
  G.busy = false; sync();
}
// 도전: 바닥을 안 건드리고는 낼 패가 없지만 다시 짜면 둘 이상 낼 수 있는 한 차례
function challenge(seed) {
  JU.unlock(); const s = seed !== undefined ? seed : Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0, z = MG.puzzle(s); if (!z) return;
  Object.assign(G, fresh(), { S: z.S, map: 'dul', seed: s, foe: 0, prac: null, cha: { max: z.n } }); G.melds = meldsFrom(z.S.loc); G.order = hand('A'); G.order.forEach(i => { G.show[i] = green(i); });
  db.lastX = 'cha'; save(); $('scrTitle').hidden = true; $('scrGame').hidden = false; $('scrGame').className = 'dul cha'; sortBy('r', true); paint(); enter();
}
async function chaDone(n) {
  const P = G.S, max = G.cha.max, win = n >= 2, b = db.best.cha || (db.best.cha = { runs: 0, wins: 0, tops: 0 }); G.ended = true; G.run = false; G.turn = ''; bedStop(); b.runs++; if (win) b.wins++; if (n >= max) b.tops++; save(); ST.end(win ? 'clear' : 'loss', { points: n }); paint();
  JU.play(win ? 'pour' : 'paper', { g: .3, dur: 1.2, seed: 5 }); if (win) JU.feel('sea'); await JU.wait(900); if (G.S !== P) return;
  ov('end', `<h2>${n >= max ? `${jang(n)}을 냈다. 가장 많이 낼 수 있는 수다` : win ? `${jang(n)}을 냈다` : `${jang(n)}만 냈다`} <small>가장 많이 낼 수 있는 수 ${max}장${G.helps ? ' · 훈수를 받았다' : ''}</small></h2>
    <p class="sum">도전 ${b.runs}번 가운데 ${b.wins}번 두 장 이상 · ${b.tops}번 가장 많이</p>${classic('sui')}
    <div class="row"><button class="big" data-act="cha" data-k="again">다음 도전</button><button class="big ghost" data-act="home" data-k="home">처음 화면</button></div>`);
  G.busy = false; sync();
}

// ---------- 끝 ----------
async function finish(o) {
  const P = G.S; if (!P || G.ended) return; const win = o.win === 'A', draw = !o.win; tell('');
  Object.assign(G, { ended: true, run: false, busy: true, sel: -1, tip: null, turn: '', won: o.win, touch: {}, replay: null }); JU.rush = false; bedStop();
  const clean = !G.miss, alone = !G.helps, st = win ? [true, clean, alone] : [false, false, false], b = db.best[G.map] || (db.best[G.map] = { runs: 0, wins: 0, stars: [false, false, false], foe: 0, lose: 0 }), foe0 = b.foe; b.runs++;
  if (win) { b.wins++; b.lose = 0; b.foe = Math.min(2, Math.max(b.foe, G.foe + 1)); } else if (!draw && ++b.lose >= 2) { b.lose = 0; b.foe = Math.max(0, b.foe - 1); }      // 이기면 한 급 위, 거푸 지면 한 급 아래
  b.stars = b.stars.map((v, i) => v || st[i]); save(); const mineLeft = hand('A').length, foeLeft = hand('B').length; ST.end(win ? 'clear' : draw ? 'draw' : 'loss', { points: win ? foeLeft : 0 });
  paint();
  if (win) { JU.play('pour', { g: .42, dur: 2.2, seed: 5 }); JU.play('gong', { g: .4, at: .05 }); JU.play('run', { notes: [2, 4, 5, 7, 9, 10, 12], at: .2, gap: .1 }); JU.feel('sea'); $('table').classList.add('flood'); wave(); JU.flash('#dff4fb', { a: .35, ms: 500 }); await JU.wait(1700); }
  else { JU.play('crumble', { g: .4 }); JU.play('drum', { f: 52, g: .6, dur: .9 }); JU.feel(draw ? 'tap' : 'lose'); await JU.wait(900); }
  if (G.S !== P) return; const bad = Object.keys(G.bad).map(Number), left = hand('A').filter(i => bad.indexOf(i) < 0), card = i => { const q = clause(i, 'R'); return `<div class="pc"><span class="tile">${rb(T[i].han, T[i].ko)}</span><span class="pi"><b>${merKo(T[i].r)} ${posKo(T[i].c)} · ${D.elko[T[i].e]}</b>${lineHTML(q)}</span></div>`; };
  ov('end', `<h2>${win ? '내가 먼저 손을 비웠다' : draw ? '비겼다' : o.why === 'out' ? `${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 먼저 손을 비웠다` : `더 낼 것이 없다`} <small>${o.why === 'stuck' ? `남은 패 나 ${mineLeft} · ${FOE[G.foe]} ${foeLeft}` : win ? `${FOE[G.foe]}에게 ${foeLeft}장이 남았다` : `내게 ${mineLeft}장이 남았다`}${b.foe !== foe0 ? `. 다음 상대는 ${FOE[b.foe]}` : ''}</small></h2>
    <div class="stars">${[['상대보다 먼저 손을 비움', st[0]], ['가린 패를 엉뚱한 묶음에 안 붙임', st[1]], ['도움을 안 받음', st[2]]].map(([t, on], i) => `<span class="st${on ? ' on' : ''}" data-i="${i}">${STAR(on)}<small>${t}</small></span>`).join('')}</div>
    <p class="sum">${G.turns}차례 · 패를 뜬 것 ${G.draws}번${G.lost ? `, 그 가운데 ${G.lost}번은 낼 수 있는 패가 있었다` : ''}</p>
    ${bad.length ? `<h3>헷갈린 혈</h3><div class="pcs">${bad.map(card).join('')}</div>` : ''}${left.length && !win ? `<h3>못 낸 혈</h3><div class="pcs">${left.slice(0, 12).map(card).join('')}</div>` : ''}
    ${classic(win ? 'chul' : 'sui')}
    <div class="row"><button class="big" data-act="again" data-k="again">한 판 더</button><button class="big ghost" data-act="home" data-k="home">판 고르기</button></div>`);
  const ss = Array.from($('ovBody').querySelectorAll('.st'));
  for (let i = 0; i < 3; i++) { if (!st[i]) continue; await JU.wait(260); if (G.S !== P || G.ovId !== 'end') return; JU.play('stamp', { g: .4 }); JU.play('chime', { f: JU.note(7 + i * 2), g: .2 }); JU.feel('stamp', { k: .6 }); JU.slam(ss[i].querySelector('.star'), { ms: 170, rot: .01, rot0: -30, from: 2.2 }); const m = JU.mid(ss[i].querySelector('.star')); JU.burst(m.x, m.y, { n: 12, colors: SPARK, speed: 280, life: 480 }); }
  G.busy = false; sync();
}

// ---------- 겹쳐 뜨는 창 ----------
function ov(id, html, done) {
  G.ovId = id; G.ovDone = done || null;
  $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; $('ovBox').className = id;
  JU.enter($('ovBox'), { y: 18, ms: 180, s: .98 });
  sync();
  if (!PD.on) { const f = $('ovBody').querySelector('.big'); if (f && f.focus) f.focus({ preventScroll: true }); }
}
function ovClose() {
  if ($('ov').hidden || G.ovId === 'end' || G.ovId === 'intro') return;      // 판의 시작 · 끝 창은 제 단추로만 닫힌다
  $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 });
  const f = G.ovDone; G.ovDone = null; if (f) f(); else { if (G.S && G.run) paint(); focusGo(); }
  sync();
}
// 오수혈 지도: 강은 경, 칸은 자리. 예순 혈을 제자리에 다 적는다. 판을 하는 동안에는 바닥에 놓인 패에 물빛을 칠한다
function tableBody(id, warn) {
  const y = id === 'yang' ? 1 : 0, cs = [0, 1, 2, 3, 4], on = i => !!(G.S && G.run && (loc(i) === 'R' || loc(i) === 'P'));
  const body = id === 'rx' ? `<div class="cards">${D.rx.map(x => `<div class="rxc"><div class="hd">${rxHTML(x)}</div><p class="four"><span class="bu">${cell('補', '보')}${rb(T[x.p[0]].han, T[x.p[0]].ko)} ${rb(T[x.p[1]].han, T[x.p[1]].ko)}</span><span class="xi">${cell('瀉', '사')}${rb(T[x.p[2]].han, T[x.p[2]].ko)} ${rb(T[x.p[3]].han, T[x.p[3]].ko)}</span></p><p class="mn">${sayHTML(x)}</p></div>`).join('')}</div>`
    : `<div class="os"><span></span>${cs.map(c => { const e = T[D.at[y * 6][c]].e; return `<span class="oh e${e}">${cell(D.pos[c], D.posko[c])}${FLAG(e)}${cell(D.el[e], D.elko[e])}</span>`; }).join('')}${[0, 1, 2, 3, 4, 5].map(q => { const r = y * 6 + q; return `<span class="om">${rb(D.row[r].han, D.row[r].ko)}<small>${rb(RIVER[D.row[r].id][0], RIVER[D.row[r].id][1])}</small></span>${cs.map(c => `<span class="ot${L3(D.at[r][c])}${on(D.at[r][c]) ? ' on' : ''}">${rb(T[D.at[r][c]].han, T[D.at[r][c]].ko)}</span>`).join('')}`; }).join('')}</div>`;
  return `<h2>오수혈 지도 <small>강은 경, 칸은 자리. 음경은 정혈이 목, 양경은 정혈이 금에서 떠난다${G.S && G.run ? '. 물빛 칸은 바닥에 놓인 패' : ''}</small></h2>
    ${warn ? '<p class="fine red">지도를 폈다. 이번 차례에 내는 패는 도움을 받은 것으로 적힌다.</p>' : ''}
    <div class="tabs">${[['eum', '음경'], ['yang', '양경'], ['rx', '사암 처방']].map(t => `<button data-tab="${t[0]}" data-k="tab${t[0]}" class="${t[0] === id ? 'on' : ''}">${t[1]}</button>`).join('')}</div>${body}${classic(id === 'rx' ? 'bosa' : 'chul')}
    <div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
}
function openTable() {
  const back = G.ovId === 'intro' && !$('ov').hidden ? intro : null; if ((!$('ov').hidden && !back) || G.busy) return;
  let warn = false; if (G.run && !back && !G.prac) { if (!G.peeked) { G.helps++; ST.hint('오수혈 지도'); } G.peeked = true; warn = true; }      // 연습의 패는 처음부터 다 적혀 있다
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page'); G.warn = warn; const id = G.S && M().side === 1 ? 'yang' : 'eum'; ov('table', tableBody(id, warn), back); G.tab = id;
}
function turnTab(id) {
  if (G.ovId !== 'table' || $('ov').hidden) return; G.tab = id; $('ovBody').innerHTML = tableBody(id, G.warn); $('ovBody').scrollTop = 0; JU.play('paper', { g: .24 }); JU.feel('page');
  sync(); if (PD.on) { const b = $('ovBody').querySelector(`[data-tab="${id}"]`); if (b) PD.set(b, false, true); }
}
function openHow() {
  if (!$('ov').hidden || G.busy) return; JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>${G.prac ? '규칙' : '놀이법'}</h2>
    <ol class="rules">${RULES(G.S ? M() : null)}
      <li>집기와 붙이기: 패를 누르고 붙일 묶음을 누른다(끌어다 놓아도 된다). <b>빈 바닥</b>에 놓으면 새 묶음이 생긴다. 묶음 옆의 「한 장 부족」 · 「가운데가 끊김」은 덜 된 묶음이다.</li>
      <li><b>한 수 취소</b>는 방금 옮긴 것 하나를, <b>차례 전체 복원</b>은 이번 차례에 옮긴 것을 모두 되돌린다. 바닥에 있던 패는 손으로 못 가져온다.</li>
      <li>상대가 건드린 패에는 주황 테가 남고, 패가 떠난 자리에는 빈 윤곽이 남는다. <b>방금 수 다시 보기</b>는 바뀐 묶음만 다시 보여 준다.</li>
      <li><b>수문</b>(넷째 판): 정격 · 승격의 네 혈을 보할 것 둘, 사할 것 둘로 나눠 넣는다. 넷이 한꺼번에 나가고 상대가 패를 둘 더 뜬다.</li>
      <li><b>도전</b>: 바닥을 안 건드리면 낼 패가 없는 한 차례. 다시 짜서 두 장 이상 낸다.</li>
      <li>상대는 사공, 물길잡이, 치수관 차례로 세진다. 이기면 한 급 위가 나온다.</li>
    </ol>${classic('chul')}
    <p class="fine">도움: <b>훈수</b>는 낼 수 있는 패를 빛내 준다 · <b>이 패 알아보기</b> · <b>오수혈 지도</b>. 도움을 받으면 셋째 별이 안 켜진다.</p>
    <p class="fine">글쇠: 화살표와 <b>Enter</b> · <b>Space</b> 차례 끝내기 · <b>D</b> 패 뜨기 · <b>Z</b> 한 수 취소 · <b>C</b> 차례 전체 복원 · <b>V</b> 방금 수 다시 보기 · <b>T</b> 정리 · <b>E</b> 훈수 · <b>G</b> 이 패 알아보기 · <b>R</b> 오수혈 지도 · <b>Tab</b> 바닥과 내 패 사이 · <b>Esc</b> 집은 것 놓기 · <b>M</b> 소리.</p>
    <p class="fine padonly">컨트롤러: <b>A</b> 집기와 놓기 · <b>B</b> 한 수 취소 · <b>X</b> 차례 끝내기 · <b>Y</b> 패 뜨기 · <b>L</b> 바닥과 내 패 사이 · <b>R</b> 정리 · <b>ZL</b> 훈수 · <b>ZR</b> 이 패 알아보기 · <b>+</b> 오수혈 지도 · <b>−</b> 놀이법.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (!$('ov').hidden || G.busy) return; if (G.prac) return title();      // 연습 건너뛰기: 묻지 않고 처음 화면으로
  ov('quit', `<h2>여기서 돌아갈까</h2><p>${G.cha ? '돌아가면 이 도전은 푼 것으로 남지 않는다.' : '돌아가면 이 판은 이긴 것으로 남지 않는다.'}</p><div class="row"><button class="big" data-act="close" data-k="close">계속 둔다</button><button class="big ghost" data-act="home" data-k="home">돌아간다</button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  how: openHow, table: openTable, quit: openQuit, close: ovClose, enter, end: endTurn, draw: drawOne, undo, reset: resetTurn, replay, sort, tip: advise, peek: () => peek(),
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (db.sound) { JU.unlock(); JU.play('jagi', { g: .3 }); } if (G.S && G.run) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  dual() { DS.go(); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  guide() { db.guide = GUIDES[(GUIDES.indexOf(db.guide) + 1) % 3]; save(); setOpts(); JU.play('tick', { f: JU.note(6 + GUIDES.indexOf(db.guide) * 2), g: .16 }); JU.feel('tap'); },
  again() { $('ov').hidden = true; G.ovId = ''; start(G.map, Q.has('seed') ? (G.seed * 31 + 7) >>> 0 : undefined); },
  prac1() { $('ov').hidden = true; practice(1); }, prac2() { $('ov').hidden = true; practice(2); }, pagain() { $('ov').hidden = true; practice(G.prac ? G.prac.n : 1); },
  cha() { $('ov').hidden = true; challenge(G.cha && Q.has('seed') ? (G.seed * 31 + 7) >>> 0 : undefined); },
  home() { title(); },
};
// 눌린 데가 어디인가: 수문 · 묶음 · 빈 바닥 · 내 패 놓는 곳
function spot(t) {
  const g = t.closest('[data-gate]'); if (g) return { to: 'K', k: g.dataset.gate }; const m = t.closest('.meld'); if (m) return { to: 'M', id: +m.dataset.meld };
  if (t.closest('#tray')) return { to: 'A' }; return t.closest('#table') && !t.closest('#gate') ? { to: 'N' } : null;
}
const drop = (i, s) => s.to === 'K' ? toGate(i, s.k) : s.to === 'M' ? join(i, s.id) : s.to === 'N' ? join(i, -1) : toHand(i);
document.addEventListener('click', e => {
  if (G.dragged) { G.dragged = false; return; }
  const t = e.target.closest && e.target.closest('button'), any = e.target.closest ? e.target : null;
  if (!t || t.disabled) { if (e.target === $('ov')) return ovClose(); if (any && mine() && G.sel >= 0) { const s = spot(any); if (s) drop(G.sel, s); } return; }
  JU.unlock();
  if (t.dataset.map) return start(t.dataset.map);
  if (t.dataset.tab) return turnTab(t.dataset.tab);
  if (t.dataset.act) { const f = ACT[t.dataset.act]; return f && f(t); }
  if (!mine()) return;
  if (t.dataset.gate && G.sel < 0) { const z = any.closest('.tile'), ls = G.gate[t.dataset.gate], i = z ? +z.dataset.i : ls[ls.length - 1]; return i === undefined ? undefined : unhook(i); }
  if (t.dataset.new) return G.sel >= 0 ? join(G.sel, -1) : undefined;
  // 패를 눌렀다: 집은 것이 없거나, 집은 패와 같은 묶음의 패면 그 패를 집는다. 다른 묶음의 패면 집은 패를 그 묶음에 붙인다.
  // 이번 차례에 낸 패를 집은 채 손의 패를 누르면 손으로 거둔다(휴대폰은 내 패 칸에 빈 데가 없다)
  const ti = t.dataset.i !== undefined ? +t.dataset.i : -1, s = spot(t);
  if (ti >= 0) { const a = G.sel, mb = meldOf(ti); if (a >= 0 && a !== ti && !mb && meldOf(a) && G.start.indexOf(a) >= 0) return toHand(a); if (a < 0 || a === ti || !mb || mb === meldOf(a)) return pick(ti); return join(a, mb.id); }
  if (G.sel >= 0 && s) drop(G.sel, s);
});
// 끌어다 놓기. 조금이라도 끌면 패가 손가락을 따라오고, 놓은 데가 곧 누른 데다. 내 패끼리는 끌어서 차례를 바꾼다
let drag = null;
document.addEventListener('pointerdown', e => {
  document.body.classList.remove('kb'); G.dragged = false; if (G.busy) JU.rush = true;      // 연출이 도는 동안 한 번 더 누르면 남은 연출을 건너뛴다
  if (e.button || !mine()) return; const el = e.target.closest && e.target.closest('#field .tile[data-i]'); if (!el) return; drag = { i: +el.dataset.i, x: e.clientX, y: e.clientY, id: e.pointerId, el, g: null };
});
document.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.g && Math.hypot(dx, dy) < 9) return;
  if (!drag.g) { if (!mine()) { drag = null; return; } if (G.sel !== drag.i) { G.sel = drag.i; tell(''); paintSel(); JU.play('jagi', { g: .16, f: 1900 }); JU.feel('lift'); } const src = document.querySelector(`#field .tile[data-i="${drag.i}"]`), b = src.getBoundingClientRect(), g = src.cloneNode(true); g.className = 'tile ghost'; g.removeAttribute('data-i'); g.removeAttribute('data-k'); g.style.width = b.width + 'px'; g.style.height = b.height + 'px'; document.body.appendChild(g); drag.g = g; drag.w = b.width; drag.h = b.height; }
  drag.g.style.transform = `translate(${e.clientX - drag.w / 2}px,${e.clientY - drag.h * .7}px)`; const o = document.elementFromPoint(e.clientX, e.clientY), s = o && spot(o), k = s ? JSON.stringify(s) : '';
  if (k !== drag.k) { drag.k = k; document.querySelectorAll('.over').forEach(q => q.classList.remove('over')); const q = !s || s.to === 'A' ? null : s.to === 'N' ? $('table').querySelector('.newm:not(:disabled)') : o.closest('.meld,[data-gate]'); if (q && !(s.to === 'M' && meldOf(drag.i) && meldOf(drag.i).id === s.id)) { q.classList.add('over'); JU.feel('tick'); } }
  e.preventDefault();
}, { passive: false });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, e => {
  if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (!d.g) return; d.g.remove(); document.querySelectorAll('.over').forEach(q => q.classList.remove('over')); G.dragged = ev === 'pointerup'; setTimeout(() => { G.dragged = false; }, 60);
  const o = document.elementFromPoint(e.clientX, e.clientY), s = ev === 'pointerup' && o && spot(o); if (!mine() || G.sel !== d.i) return;
  if (s && s.to === 'A' && loc(d.i) === 'A') { const ls = Array.from($('tray').querySelectorAll('.tile')), k = ls.findIndex(x => { const b = x.getBoundingClientRect(); return e.clientY < b.bottom && e.clientX < b.left + b.width / 2; }), at = k < 0 ? ls.length : k, from = G.order.indexOf(d.i); G.order.splice(from, 1); G.order.splice(at > from ? at - 1 : at, 0, d.i); G.sel = -1; slide(paint); JU.play('jagi', { g: .14, f: 1400 }); JU.feel('tap'); sync(); return; }
  if (s) drop(d.i, s); else { G.sel = -1; paint(); sync(); }
});

// 다음에 누를 데에 미리 가 있는다(마우스 · 손가락으로 노는 동안은 테가 안 보인다)
function target() {
  const s = G.sel, q = x => document.querySelector(x), nw = () => { const e = q('#table .newm'); return e && !e.disabled ? e : null; };
  if (s >= 0) {
    if (G.tip && G.tip.on[s] === 'K') return $('table').querySelector(`[data-gate="${G.tip.rx.p.indexOf(s) < 2 ? 'bo' : 'sa'}"]`);
    if (lit(s)) { const m = G.melds.find(x => aims(s, x)), e = m && meldEl(m.id); if (e) return e.querySelector('.tile[data-i]'); if (nw()) return nw(); }
    const l = G.spot && q(G.spot); return l && !l.disabled && +l.dataset.i !== s ? l : nw() || q(`#field .tile[data-i="${s}"]`);
  }
  if (G.tip && G.tip.meld) { const e = meldEl(G.tip.meld); if (e) return e.querySelector('.tile[data-i]'); }
  const k = G.at && $('tray').querySelector(`[data-i="${G.at}"]`); if (k) return k; const ls = $('tray').querySelectorAll('.tile'); return ls[Math.min(ls.length - 1, G.idx || 0)] || q('#bar [data-act="end"]');
}
function focusGo() {
  if (PD.on || !G.run || !$('ov').hidden || G.busy) return; const e = target(); if (e && e.focus && !e.disabled) e.focus({ preventScroll: true });
}
const remember = el => { if (!el || !el.dataset) return; if (el.closest('#tray') && el.dataset.i) { G.at = el.dataset.i; G.idx = G.order.indexOf(+el.dataset.i); } else if (el.closest('#table') && el.dataset.i) G.spot = `#table .tile[data-i="${el.dataset.i}"]`; else if (el.dataset.new) G.spot = '#table .newm'; };
// 글쇠로 옮기기: 그 방향에 있는 가장 가까운 단추
function kbMove(d) {
  const ls = Array.from($('scrGame').querySelectorAll('button[data-k]')).filter(b => !b.disabled && b.offsetParent), cur = ls.indexOf(document.activeElement) >= 0 ? document.activeElement : null; if (!cur) return target();
  const p = cur.getBoundingClientRect(), px = p.left + p.width / 2, py = p.top + p.height / 2, ax = d < 3; let best = null, bs = 1e9;
  ls.forEach(b => { if (b === cur) return; const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - px, dy = q.top + q.height / 2 - py, a = ax ? (d === 1 ? -dx : dx) : d === 3 ? -dy : dy, s = Math.abs(ax ? dy : dx); if (a < 5) return; const v = a + s * 2.6; if (v < bs) { bs = v; best = b; } });
  return best;
}
const zoneNow = () => { const e = PD.on ? PD.cur() : document.activeElement; return e && e.closest && e.closest('#desk') ? 'desk' : 'table'; };
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  document.body.classList.add('kb');                                   // 짚은 자리의 테는 글쇠로 놀 때만 보인다
  if (e.key === 'Escape') { if (!$('ov').hidden) ovClose(); else if (mine() && G.sel >= 0) undo(); return; }
  // 글자 글쇠는 자리(code)로 읽는다: 한글 자판 상태에서도 그대로 먹는다
  const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'm' && !e.repeat) return ACT.sound();
  if (!$('ov').hidden) { if (G.ovId === 'table' && k === 'r' && !e.repeat) ovClose(); return; }
  if (!G.S || !G.run) return;
  const d = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(k) + 1;
  if (G.busy) { if (!e.repeat) JU.rush = true; if (d || k === ' ' || k === 'Tab') e.preventDefault(); return; }
  if (d) { e.preventDefault(); const to = kbMove(d); if (to) { to.focus({ preventScroll: true }); remember(to); look(to); JU.play('tick', { g: .05, f: JU.note(8) }); } return; }
  if (e.repeat) return;
  if (k === ' ') { e.preventDefault(); endTurn(); return; }
  if (k === 'Tab') { e.preventDefault(); const to = zoneNow() === 'desk' ? $('table').querySelector('button:not(:disabled)') : $('tray').querySelector('.tile'); if (to) { to.focus({ preventScroll: true }); remember(to); } return; }
  if (k === 'd') drawOne(); else if (k === 'z' || k === 'Backspace') undo(); else if (k === 'c') resetTurn(); else if (k === 'v') replay(); else if (k === 't') sort(); else if (k === 'e') advise(); else if (k === 'g') { const a = document.activeElement; peek(G.sel >= 0 ? G.sel : a && a.dataset.i ? +a.dataset.i : -1); } else if (k === 'r') openTable(); else if (k === 'h') openHow();
});

// ---------- 컨트롤러 ----------
const inGame = () => !!(G.S && G.run && $('ov').hidden);
// 컨트롤러가 짚은 바닥의 자리가 머리줄 · 내 패 칸에 가리지 않게 한다(휴대폰은 바닥이 길어 밀린다)
function sync() { PD.sync(); if (PD.on && inGame() && !G.busy) { const e = PD.cur(); if (e && e.closest('#table')) look(e); } }
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.busy ? 'b' : 'g' + G.turns + 'h' + G.hist.length + (G.sel >= 0 ? 's' + G.sel + loc(G.sel) + (lit(G.sel) ? '*' : '') + G.miss : '') + (G.tip && G.tip.meld ? 'm' : ''),
  pick: (ls, ctx) => {
    if (ctx[0] === 'o' && !$('ov').hidden) return ls.find(e => e.classList.contains('big')) || ls[0] || null;
    if (ctx === 't') return ls.find(e => e.classList.contains('last')) || ls.find(e => db.pdone >= 2 ? e.dataset.map : e.dataset.act === 'prac' + ((db.pdone || 0) + 1)) || null;
    if (G.busy) return null; const t = target(); return t && ls.indexOf(t) >= 0 ? t : ls.find(e => e.closest('#tray')) || null;
  },
  zone: el => el.closest('#hud') ? 'hud' : el.closest('#table') ? 'table' : el.closest('#tray') ? 'tray' : el.closest('#bar') ? 'bar' : '',
  wrap: el => !!el.closest('#tray'),
  scroll: () => !$('ov').hidden ? $('ovBody') : document.scrollingElement.scrollHeight > innerHeight + 4 ? document.scrollingElement : null,
  swap: () => db.aBelow, note: st => { padNote(st); if (inGame() && !G.busy) paintBar(); },
  move: () => { const e = PD.cur(); remember(e); if (inGame() && e) look(e); JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; },
  back: () => !$('ov').hidden && G.ovId === 'intro' ? ACT.home : !$('ov').hidden && G.ovId !== 'end' ? ovClose : G.busy ? PD.wait : mine() && (G.sel >= 0 || G.hist.length) ? undo : null,
  on: {
    x: () => { if (inGame()) endTurn(); }, y: () => { if (inGame()) drawOne(); },
    l: () => { if (!$('ov').hidden) { if (G.ovId === 'table') tabStep(-1); } else if (inGame()) { const z = zoneNow() === 'desk' ? 'table' : 'tray'; if (PD.jump(z)) { remember(PD.cur()); JU.play('tick', { g: .06, f: JU.note(9) }); JU.feel('tick'); } } },
    r: () => { if (!$('ov').hidden) { if (G.ovId === 'table') tabStep(1); } else if (inGame()) sort(); },
    zl: () => { if (inGame()) advise(); }, zr: () => { if (inGame()) { const e = PD.cur(); peek(G.sel >= 0 ? G.sel : e && e.closest('#tray') && e.dataset.i ? +e.dataset.i : -1); } },
    plus: () => { if (G.ovId === 'table' && !$('ov').hidden) ovClose(); else if ($('ov').hidden || G.ovId === 'intro') openTable(); }, minus: () => { if (G.ovId === 'how' && !$('ov').hidden) ovClose(); else if ($('ov').hidden) openHow(); },
  },
});
const tabStep = d => { const ls = ['eum', 'yang', 'rx'], k = ls.indexOf(G.tab) + d; if (ls[k]) turnTab(ls[k]); };

// ---------- 시작 ----------
// 처음 들어온 사람에게는 규칙 창 없이 첫 연습이 바로 열린다. 그 뒤로는 처음 화면(마지막에 고른 판에 금테)
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  DS.init({ audio: () => JU.A && JU.A.ctx });
  title();
  if (Q.has('go') && MAPX[Q.get('go')]) start(Q.get('go')); else if (Q.has('cha')) challenge(); else if (Q.has('prac') || !db.prac) practice(Q.get('prac') === '2' ? 2 : 1);
}
window.MULGIL = { G, D, MG, T, MAPX, RIVER, CLASSIC, db: () => db, start, enter, pick, join, toHand, toGate, endTurn, drawOne, undo, resetTurn, replay, advise, sort, peek, practice, challenge, chk, hand, base, clause, riverQ, open, slide, paint, look, kindOf, stateOf, meldOf, allOk, pracOk, putN, fits, lit, mine };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
