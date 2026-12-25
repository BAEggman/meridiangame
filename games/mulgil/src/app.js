/* 열두 물길 — 화면 · 소리 · 조작. 규칙은 core.js(MG), 그림은 icons.js, 손맛과 소리는 kit/juice.js(JU) + kit/water.js, 컨트롤러는 kit/pad.js(PD), 한자와 독음은 kit/hanja.js(HN). */
const $ = id => document.getElementById(id);
const { esc, pp, cell, rb } = HN;
const D = MG.load(DATA), T = D.T, R = MG.RULE, N = T.length;
const KEY = 'mulgil.v1';
let db = { sound: true, buzz: true, aBelow: false, guide: 'slow', best: {}, p: {} };
const G = { S: null, map: '', seed: 0, foe: 0, run: false, busy: false, ended: false, turn: '', hist: [], sel: -1, gate: { bo: [], sa: [] }, sealed: 0, asked: {}, show: {}, flip: {}, bad: {}, slip: false, miss: 0, helps: 0, tip: null, order: [], note: null, news: [], from: {}, turns: 0, lost: 0, draws: 0, won: '', ovId: '', ovDone: null, tab: '' };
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
const markHTML = i => `<small class="mk">${FLAG(T[i].e)}${D.row[T[i].r].ko} ${D.posko[T[i].c]}</small>`;
const stKey = (i, to) => { const t = T[i]; return to === 'P' ? [`os/${t.han}/행`, `${t.han} ${t.ko} → ${D.el[t.e]} ${D.elko[t.e]}`] : [`os/${t.han}/강`, `${t.han} ${t.ko} → ${D.row[t.r].han} ${merKo(t.r)} · ${D.pos[t.c]} ${posKo(t.c)}`]; };
const rxName = x => `${D.mer[x.m].ko} ${x.g > 0 ? '정격' : '승격'}`, rxHTML = x => `<span class="nb">${rb(D.mer[x.m].han, D.mer[x.m].ko)}${rb(x.g > 0 ? '正格' : '勝格', x.g > 0 ? '정격' : '승격', x.g > 0 ? 'jg' : 'sg')}</span>`;
const sayHTML = x => x.say.map(s => s.length > 1 ? `<em class="k${s[1]}">${esc(s[0])}</em>` : esc(s[0])).join('');
const rxKeys = x => x.p.map((i, k) => [`sj/${x.m}${x.g > 0 ? '+' : '-'}/${T[i].han}`, `${rxName(x)} ${k < 2 ? '보' : '사'} → ${T[i].han} ${T[i].ko}`]);      // 사암진법 · 구리 사람과 같은 열쇠
// 아직 안 익은 혈인가(제 강과 자리를 적어 보여 준다)
const green = i => db.guide === 'keep' ? true : db.guide === 'bare' ? false : !(db.p[T[i].han] && db.p[T[i].han].g === 0);
const open = i => !!(G.show[i] || G.flip[i]);

// ---------- 처음 화면 ----------
const starsOf = id => (db.best[id] && db.best[id].stars) || [false, false, false], foeOf = id => (db.best[id] && db.best[id].foe) || 0;
const known = () => T.filter(t => db.p[t.han] && db.p[t.han].ok > 0).length;
function title() {
  ST.end('quit');                                          // 끝나기 전에 나오면 그만둔 판으로 남는다
  bedStop(); Object.assign(G, { S: null, run: false, busy: false, sel: -1, turn: '', ovId: '', tip: null }); JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true; document.body.classList.remove('has');
  if (!$('hero').firstChild) $('hero').innerHTML = HERO();
  $('motto').innerHTML = classic('sui');
  $('maps').innerHTML = MG.MAPS.map(M => { const x = MAPX[M.id], b = db.best[M.id]; return `<li><button class="mapc" data-map="${M.id}" data-k="x${M.id}"><b>${x.name}</b><small>${x.sub}</small><span class="eq">${x.q}</span><span class="ss">${starsOf(M.id).map(STAR).join('')}</span><span class="rec">${b && b.runs ? `${b.runs}번 가운데 ${b.wins}번 이김 · ` : ''}상대 ${FOE[foeOf(M.id)]}</span></button></li>`; }).join('');
  setOpts(); PD.note(); sync();
}
function setOpts() {
  $('btnGuide').textContent = '패의 자리: ' + GUIDE[db.guide];
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('optNote').textContent = { slow: '처음 보는 혈은 패에 제 강과 자리를 적어 준다. 한 번 바르게 놓으면 다음 판부터 가리고, 틀리면 다시 적어 준다.', keep: '패마다 제 강과 자리를 늘 적어 준다.', bare: '처음 보는 혈도 제 강과 자리를 안 적어 준다.' }[db.guide] + ` 안 보고 맞힌 혈 ${known()} / ${N}`;
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추로 옮기고 <b>A</b> 집기와 놓기 · <b>B</b> 되돌리기 · <b>X</b> 차례 끝내기 · <b>Y</b> 패 뜨기 · <b>L</b> 지도와 내 패 사이 · <b>R</b> 정리 · <b>ZL</b> 훈수 · <b>ZR</b> 이 패 알아보기 · <b>+</b> 오수혈 표. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A.`;
}

// ---------- 한 판 ----------
const M = () => MG.map(G.map), loc = i => G.S.loc[i], hand = w => MG.hand(G.S.loc, w), chk = () => MG.check(G.S.loc, G.map);
const mine = () => !!(G.S && G.run && !G.busy && !G.ended && G.turn === 'A' && $('ov').hidden);
// 이번 차례에 놓은 패를 도로 손에 든 셈으로 본 자리들(훈수 · 수문이 쓴다)
const base = () => { const L = G.S.loc.slice(); L.forEach((v, i) => { if (v === 'K') L[i] = (G.from && G.from[i]) || 'A'; }); G.start.forEach(i => { if (L[i] === 'R' || L[i] === 'P') L[i] = 'A'; }); return L; };
// 이번 차례에 내 손에서 나간 패의 수
const putN = () => G.start ? G.start.filter(i => loc(i) !== 'A').length : 0;
function start(id, seed) {
  JU.unlock();
  const s = seed !== undefined ? seed : Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  Object.assign(G, { S: MG.deal(id, s), map: id, seed: s, foe: foeOf(id), run: false, busy: false, ended: false, turn: '', hist: [], sel: -1, gate: { bo: [], sa: [] }, sealed: 0, asked: {}, show: {}, flip: {}, bad: {}, slip: false, miss: 0, helps: 0, tip: null, note: null, turns: 0, lost: 0, draws: 0, won: '', start: null, from: {}, peeked: false, fresh: -1, sorted: '', spot: '', at: '', idx: 0, news: [] });
  G.order = hand('A'); G.order.forEach(i => { G.show[i] = green(i); }); JU.rush = false;
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('scrGame').className = id;
  drawMap(); sortBy('r', true); paint(); intro();
}
function intro() {
  const x = MAPX[G.map], m = M(), who = m.side === 0 ? '음경의 오수혈 서른' : m.side === 1 ? '양경의 오수혈 서른' : '열두 경의 오수혈 예순';
  JU.play('paper', { g: .26 }); JU.feel('page');
  ov('intro', `<h2>${x.name} <small>${x.sub}</small></h2><ol>
    <li>패는 ${who}이다. 저마다 <b>${jang(m.hand)}</b>씩 들고 시작해, 먼저 다 놓는 쪽이 이긴다.</li>
    <li><b>강</b>: 같은 경의 혈을 정 · 형 · 수 · 경 · 합 차례로 <b>이어서 셋</b> 이상 놓으면 물이 흐른다.</li>
    <li><b>못</b>: 같은 오행의 혈을 <b>${num(m.pond)}</b> 이상 모으면 물이 고인다.</li>
    <li>이미 놓인 패도 강과 못 사이로 옮길 수 있다. 차례가 끝날 때 <b>모든 강과 못에 물이 들어 있으면</b> 된다.</li>
    <li>놓을 것이 없으면 패를 하나 뜬다. 엉뚱한 자리에 놓아 보면 그 차례 끝에 하나 더 뜬다.</li>
    ${m.gate ? `<li><b>수문</b>: 정격이나 승격의 네 혈을 모아 넣으면 넷이 한꺼번에 나가고 상대가 패를 ${num(R.gate)} 더 뜬다. 지도에 놓인 패를 써도 된다.</li>` : ''}</ol>${classic(x.cl)}
    <div class="row"><button class="big" data-act="enter" data-k="enter">시작한다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="table" data-k="table">오수혈 표 먼저 보기<kbd class="padonly">+</kbd></button><button class="big ghost" data-act="home" data-k="home">돌아가기</button></div>`);
}
function enter() {
  if (!G.S || G.run) return;
  $('ov').hidden = true; G.ovId = ''; G.run = true;
  ST.begin('mulgil', { mode: MAPX[G.map].sub, name: MAPX[G.map].name, n: MG.MAPS.indexOf(M()) + 1, level: '상대 ' + FOE[G.foe] });
  bedStart(); document.querySelectorAll('#tray .tile').forEach((e, i) => JU.enter(e, { y: 26, ms: 200, delay: i * 24 })); JU.play('jagi', { g: .24 }); [.07, .14, .21].forEach((at, i) => JU.play('jagi', { g: .16, f: 1500 + i * 160, at })); JU.feel('spread');
  myTurn();
}
function myTurn() {
  if (!G.S || G.ended) return;
  Object.assign(G, { turn: 'A', busy: false, hist: [], sel: -1, gate: { bo: [], sa: [] }, sealed: 0, slip: false, tip: null, peeked: false, from: {}, start: hand('A') }); G.turns++; JU.rush = false; G.note = null; if (G.news.length) tell(G.news.join(' ') + ' 내 차례.', 'news'); G.news = [];
  paint(); if (JU.bed.on) JU.bed.bpm = tempo();
  look(); focusGo(); sync();
}

// ---------- 그리기: 지도 ----------
const halves = () => M().side < 0 ? [0, 1] : [M().side];
const COLS = y => y ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];      // 음경은 산에서 왼쪽으로, 양경은 오른쪽으로 흐른다
const bed = '<span class="bed"><i class="wa"></i></span>';
function drawMap() {
  const h = halves();
  const half = y => {
    const sea = '<span class="hd"></span>', hd = COLS(y).map(c => { const e = T[D.at[y * 6][c]].e; return `<span class="hd e${e}">${cell(D.pos[c], D.posko[c])}${FLAG(e)}${cell(D.el[e], D.elko[e], 'el')}</span>`; }).join('');
    const rows = [0, 1, 2, 3, 4, 5].map(q => { const r = y * 6 + q, m = D.row[r], v = RIVER[m.id], lab = `<span class="sea" data-sea="${r}"><span class="mr">${rb(m.han, m.ko)}</span><span class="rn">${rb(v[0], v[1])}</span>${BOAT}</span>`; const cs = COLS(y).map(c => `<button class="cell p${c}" data-cell="${r}-${c}" data-k="c${r}-${c}" disabled>${bed}<span class="on"></span></button>`).join(''); return y ? cs + lab : lab + cs; }).join('');
    return `<div class="half ${y ? 'yang' : 'eum'}"><div class="ridge">${RIDGE(h.length > 1 ? y : undefined)}</div>${y ? hd + sea : sea + hd}${rows}</div>`;
  };
  $('map').className = h.length > 1 ? 'both' : 'one'; $('map').innerHTML = h.map(half).join('');
}
const cellEl = (r, c) => $('map').querySelector(`[data-cell="${r}-${c}"]`);
const L3 = i => T[i].han.length > 2 ? ' l3' : '';      // 이름이 세 글자인 혈(陰陵泉 …)은 좁은 칸에서 조금 작게 쓴다
const tileIn = i => `<span class="tile" data-i="${i}">${rb(T[i].han, T[i].ko)}</span>`;
// 집은 패가 갈 수 있는 데인가. 이름이 적혀 있거나(안 익은 혈) 지도에 놓였던 패, 훈수에 든 패는 갈 데가 빛난다
const lit = i => i >= 0 && (loc(i) !== 'A' || open(i) || !!(G.tip && G.tip.on[i]));
function paintMap(C) {
  const s = G.sel, me = mine(), moved = s >= 0 && loc(s) === 'R';
  C.rivers.forEach((v, r) => {
    if (!cellEl(r, 0)) return; const ok = v.ok && v.on.length > 0, full = v.on.length === 5;
    for (let c = 0; c < 5; c++) {
      const el = cellEl(r, c), i = D.at[r][c], on = loc(i) === 'R', want = on ? String(i) : '';
      if (el.dataset.has !== want) { el.dataset.has = want; el.querySelector('.on').innerHTML = on ? tileIn(i) : ''; }
      el.classList.toggle('wet', ok && on); el.classList.toggle('dry', !ok && on); el.classList.toggle('sel', on && i === s); el.classList.toggle('aim', s >= 0 && !on && i === s && lit(s)); el.classList.toggle('tip', !!(on && G.tip && G.tip.on[i]));
      el.disabled = !me || (on ? s >= 0 && i !== s && loc(s) === 'A' : s < 0); el.classList.toggle('free', me && s >= 0 && !on && !moved);
      el.setAttribute('aria-label', on ? `${T[i].ko}, ${merKo(r)} ${posKo(c)}` : `${merKo(r)} ${posKo(c)} 자리`);
    }
    const sea = $('map').querySelector(`[data-sea="${r}"]`); sea.classList.toggle('wet', ok); sea.classList.toggle('full', full); sea.dataset.need = !v.ok ? `${num(v.need)} 더` : '';
  });
}
// ---------- 그리기: 못과 수문 ----------
function paintLow(C) {
  const s = G.sel, me = mine(), m = M(), gate = m.gate, el = $('low'); el.className = gate ? 'gated' : '';
  const pond = p => { const e = p.e, ok = p.ok && p.on.length > 0, free = me && s >= 0 && loc(s) !== 'P', aim = free && T[s].e === e && lit(s);
    return `<div class="pond e${e}${ok ? ' wet' : p.on.length ? ' dry' : ''}${free ? ' free' : ''}${aim ? ' aim' : ''}" data-pond="${e}"><button class="pt" data-pond="${e}" data-k="p${e}"${free ? '' : ' disabled'} aria-label="${D.elko[e]} 못">${FLAG(e)}${cell(D.el[e], D.elko[e])}<em>${!p.on.length ? `${num(m.pond)}부터` : p.ok ? `${p.on.length}` : `${num(p.need)} 더`}</em></button><div class="in n1">${p.on.map(i => `<button class="tile${i === s ? ' sel' : ''}${G.tip && G.tip.on[i] ? ' tip' : ''}" data-i="${i}" data-k="i${i}"${me && (s < 0 || i === s || loc(s) !== 'A') ? '' : ' disabled'}>${rb(T[i].han, T[i].ko)}</button>`).join('')}</div></div>`; };
  const side = k => { const ls = G.gate[k], bu = k === 'bo', free = me && s >= 0 && loc(s) !== 'K' && ls.length < 2, aim = free && !!(G.tip && G.tip.rx && G.tip.rx.p.indexOf(s) >= 0) && G.tip.rx.p.indexOf(s) < 2 === bu; return `<button class="gs ${bu ? 'bu' : 'xi'}${free ? ' free' : ''}${aim ? ' aim' : ''}" data-gate="${k}" data-k="g${k}"${free || (me && s < 0 && ls.length) ? '' : ' disabled'}>${cell(bu ? '補' : '瀉', bu ? '보' : '사')}${[0, 1].map(j => `<span class="sl">${ls[j] === undefined ? '' : tileIn(ls[j])}</span>`).join('')}</button>`; };
  const seals = G.S.gates, last = seals[seals.length - 1];
  el.innerHTML = C.ponds.map(pond).join('') + (gate ? `<div id="gate" class="${G.gate.bo.length + G.gate.sa.length ? 'ing' : ''}">${GATE}<div class="gh"><b>수문</b><small>${last ? `${last.who === 'A' ? '내가' : FOE[G.foe] + pp(FOE[G.foe], '이', '가')} 연 ${rxName(D.rx[last.k])}` : '정격 · 승격의 네 혈'}</small></div>${side('bo')}${side('sa')}</div>` : '');
  el.querySelectorAll('.in').forEach(b => { for (let k = 2; k < 5 && b.scrollHeight > b.clientHeight + 1; k++) b.className = 'in n' + k; });      // 많이 모이면 패를 한 단계씩 줄인다
}
// ---------- 그리기: 내 패 ----------
function paintTray() {
  const s = G.sel, me = mine(), ls = G.order, n = ls.length, el = $('tray'), cols = Math.max(n > 24 ? Math.ceil(n / 3) : Math.ceil(n / 2), n > 9 ? 9 : n || 1);
  el.style.setProperty('--n', Math.max(cols, 7)); el.className = n > 24 ? 'r3' : n > 9 ? 'r2' : 'r1';
  el.innerHTML = ls.map(i => `<button class="tile${L3(i)}${open(i) ? ' op' : ''}${i === s ? ' sel' : ''}${G.tip && G.tip.on[i] ? ' tip' : ''}${G.fresh === i ? ' fresh' : ''}" data-i="${i}" data-k="i${i}"${me ? '' : ' disabled'} aria-label="${T[i].ko}${open(i) ? `, ${merKo(T[i].r)} ${posKo(T[i].c)}, ${D.elko[T[i].e]}` : ''}">${rb(T[i].han, T[i].ko)}${open(i) ? markHTML(i) : ''}</button>`).join('') || '<p class="none">내 패를 다 놓았다.</p>';
}
function paintBar(C) {
  const me = mine(), s = G.sel, n = putN(), g = G.gate.bo.length + G.gate.sa.length, can = me && n > 0 && C.ok && !g, sel = s >= 0 && loc(s) === 'A' && !open(s), deck = G.S.deck.length;
  const thin = C.rivers.filter(v => !v.ok).map(v => `${D.row[v.r].ko}경 강에 ${num(v.need)}`).concat(C.ponds.filter(p => !p.ok).map(p => `${D.elko[p.e]} 못에 ${num(p.need)}`));
  let say = G.note ? G.note.html : '', cls = G.note ? G.note.cls || '' : '';
  if (!say) say = !G.run || G.turn !== 'A' ? (G.turn === 'B' ? `${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 놓을 데를 살핀다.` : '') : s >= 0 ? (loc(s) === 'A' ? `<b>${T[s].ko}</b>${pp(T[s].ko, '을', '를')} 어디에 놓을까. 제 강의 제 자리 또는 제 오행의 못.` : `<b>${T[s].ko}</b>${pp(T[s].ko, '은', '는')} ${merKo(T[s].r)}의 ${posKo(T[s].c)}, ${D.elko[T[s].e]}이다. 한 번 더 누르면 ${loc(s) === 'R' ? `${D.elko[T[s].e]} 못` : '제 강'}으로 간다.`) : thin.length ? `덜 찼다: ${thin.slice(0, 3).join(', ')}${thin.length > 3 ? ' …' : ''} 더.` : g ? '수문에 넷을 다 넣거나 빼야 한다.' : n ? `${jang(n)} 놓았다. 더 놓거나 차례를 끝낸다.` : '내 차례. 놓을 패를 고른다.';
  $('bar').innerHTML = `<p class="say ${cls}" aria-live="polite">${say}</p><div class="btns">${sel ? '<button class="help" data-act="peek" data-k="peek">이 패 알아보기<kbd class="keyonly">G</kbd><kbd class="padonly">ZR</kbd></button>' : ''}<button class="help" data-act="tip" data-k="tip"${me ? '' : ' disabled'}>훈수<kbd class="keyonly">E</kbd><kbd class="padonly">ZL</kbd></button><button class="help" data-act="sort" data-k="sort"${me ? '' : ' disabled'}>정리<kbd class="keyonly">T</kbd><kbd class="padonly">R</kbd></button><button class="help" data-act="undo" data-k="undo"${me && G.hist.length ? '' : ' disabled'}>되돌리기<kbd class="keyonly">Z</kbd><kbd class="padonly">B</kbd></button><button class="big ghost" data-act="draw" data-k="draw"${me && !G.sealed ? '' : ' disabled'}>${deck ? '패 뜨기' : '넘기기'}<kbd class="keyonly">D</kbd><kbd class="padonly">Y</kbd></button><button class="big" data-act="end" data-k="end"${can ? '' : ' disabled'}>차례 끝내기<kbd class="keyonly">Space</kbd><kbd class="padonly">X</kbd></button></div>`;
}
function hud() {
  const x = MAPX[G.map], n = hand('B').length;
  $('hudName').innerHTML = `${x.name}<small>${x.sub}</small>`;
  $('hudFoe').innerHTML = `${FOEF(G.foe)}<span class="ft"><b>${FOE[G.foe]}</b><small>남은 패 <u>${n}</u></small></span><span class="bk">${'<i></i>'.repeat(Math.min(n, 16))}</span>`; $('hudFoe').classList.toggle('turn', G.turn === 'B');
  $('hudDeck').innerHTML = `<small>쌓인 패</small> <b>${G.S.deck.length}</b>`; $('hudDeck').setAttribute('aria-label', `쌓인 패 ${G.S.deck.length}장`);
}
function paint() { const C = chk(); document.body.classList.toggle('has', G.sel >= 0); hud(); paintMap(C); paintLow(C); paintTray(); paintBar(C); return C; }
// 끌기 시작할 때: 패를 다시 그리지 않고 표시만 바꾼다(손가락이 짚은 단추가 사라지면 끌기가 끊긴다)
function paintSel() {
  const s = G.sel, me = mine(); document.body.classList.toggle('has', s >= 0); paintMap(chk()); document.querySelectorAll('#tray .tile, #low .tile').forEach(e => e.classList.toggle('sel', +e.dataset.i === s));
  document.querySelectorAll('.pond').forEach(p => { const free = me && s >= 0 && loc(s) !== 'P'; p.classList.toggle('free', free); p.classList.toggle('aim', free && T[s].e === +p.dataset.pond && lit(s)); p.querySelector('.pt').disabled = !free; });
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
const news = html => { G.news.push(html); tell(G.news.join(' '), 'news'); paintBar(chk()); };
// 화면이 창보다 길 때(휴대폰): 지금 볼 데로 굴린다
function look(el) {
  const s = document.scrollingElement; if (!$('ov').hidden || s.scrollHeight <= innerHeight + 4) return; const e = el || $('map'), a = e.getBoundingClientRect(), top = $('hud').offsetHeight + 4, bottom = innerHeight - $('desk').offsetHeight - 6;
  const by = a.top < top ? a.top - top : a.bottom > bottom ? Math.min(a.top - top, a.bottom - bottom) : 0; if (Math.abs(by) > 4) s.scrollBy({ top: by, behavior: JU.fast || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// ---------- 이 놀이에만 있는 떨림 ----------
// 사기 패는 가볍고 딱딱하게, 물은 길고 부드럽게, 둑이 무너질 때는 묵직하게 허물어진다. 보 · 사의 결은 사암진법 · 구리 사람과 같다
Object.assign(JU.FEEL, {
  lift: [[0, 14, .22, 0]],                                              // 패를 집는다
  set: [[0, 20, .3, .24], [38, 16, .14, 0]],                             // 패를 놓는다: 짤깍
  spread: [[0, 14, .2, .06], [54, 14, .22, .06], [108, 14, .24, .06], [162, 18, .28, .1]],      // 패를 늘어놓는다
  flow: [[0, 90, .22, .05], [90, 110, .36, .08], [200, 120, .28, .04], [320, 140, .38, .08], [460, 160, .26, .03], [620, 190, .15, 0]],      // 물이 든다
  sea: [[0, 120, .2, .06], [120, 160, .3, .14], [280, 200, .42, .3], [480, 260, .5, .5], [740, 320, .36, .24], [1060, 380, .2, .06]],      // 강 하나가 바다까지 이어진다
  dam: [[0, 70, .1, .85], [84, 60, .06, .5], [160, 52, 0, .3], [232, 44, 0, .16]],      // 둑이 허물어진다: 틀린 자리
  bu: [[0, 34, .14, 0], [36, 34, .3, .12], [72, 52, .55, .36]],          // 보: 차오른다
  xi: [[0, 52, .55, .36], [54, 34, .3, .12], [90, 34, .14, 0]],          // 사: 빠진다
  gate: [[0, 34, .14, 0], [36, 34, .3, .12], [72, 52, .55, .36], [190, 52, .55, .36], [244, 34, .3, .12], [280, 34, .14, 0], [380, 300, .3, .6]],      // 보가 차오르고 사가 빠지고 문이 열린다
  take: [[0, 26, .1, .12], [34, 16, .16, 0]],                            // 패를 뜬다
});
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
const mem = () => { G.hist.push({ loc: G.S.loc.slice(), gate: { bo: G.gate.bo.slice(), sa: G.gate.sa.slice() }, order: G.order.slice() }); };
function pick(i) {
  if (!mine()) return;
  const w = loc(i); tell('');
  if (G.sel === i) { if (w === 'R' || w === 'P') return send(i); if (w === 'K') return unhook(i); G.sel = -1; JU.play('jagi', { g: .1, f: 1200 }); JU.feel('tap'); paint(); focusGo(); sync(); return; }
  G.sel = i; G.fresh = -1; JU.play('jagi', { g: .16, f: 1900 }); JU.feel('lift'); paint();
  if (w !== 'A' || lit(i)) { const t = w === 'R' ? $('low').querySelector(`.pond[data-pond="${T[i].e}"]`) : cellEl(T[i].r, T[i].c); if (t) { JU.punch(t, { s: 1.05, ms: 200 }); look(t); } }
  focusGo(); sync();
}
// 지도에 놓인 패를 한 번 더 누르면 제 다른 자리로 간다
const send = i => loc(i) === 'R' ? put(i, 'P', { e: T[i].e }) : put(i, 'R', { r: T[i].r, c: T[i].c });
// 수문에 넣었던 패를 도로 뺀다
function unhook(i) { const h = G.from[i]; mem(); ['bo', 'sa'].forEach(k => { G.gate[k] = G.gate[k].filter(j => j !== i); }); G.S.loc[i] = h || 'A'; if (G.S.loc[i] === 'A' && G.order.indexOf(i) < 0) G.order.push(i); G.sel = -1; slide(paint); JU.play('jagi', { g: .16, f: 1200 }); JU.feel('tap'); focusGo(); sync(); }
// 놓는다. to = 'R'(강: r 줄 · c 자리) · 'P'(못: e 오행) · 'K'(수문: k 보 bo · 사 sa) · 'A'(내 손으로 거둔다)
function put(i, to, at = {}) {
  if (!mine() || i < 0) return; const t = T[i], w = loc(i), own = w === 'A';
  if (to === 'A') { if (w === 'A' || G.start.indexOf(i) < 0) { G.sel = -1; paint(); sync(); return; } mem(); takeOut(i); G.S.loc[i] = 'A'; G.order.push(i); G.sel = -1; tell(''); slide(paint); JU.play('jagi', { g: .14, f: 1200 }); JU.feel('tap'); focusGo(); sync(); return; }
  if (to === 'K') { if (!M().gate || G.gate[at.k].length > 1 || w === 'K') return; mem(); G.from[i] = w; takeOut(i); G.S.loc[i] = 'K'; G.gate[at.k].push(i); G.sel = -1; tell(''); slide(paint); JU.play('jagi', { g: .26, f: 1400 }); JU.play('clack', { g: .16, at: .03 }); JU.feel(at.k === 'bo' ? 'bu' : 'xi'); if (G.gate.bo.length + G.gate.sa.length === 4) return unlock(); focusGo(); sync(); return; }
  if (to === 'R' && loc(D.at[at.r][at.c]) === 'R') return;      // 이미 찬 칸
  const ok = to === 'R' ? at.r === t.r && at.c === t.c : at.e === t.e;
  if (!ok) return own ? slip(i, to, at) : refuse(i, to, at);
  const C0 = chk(); mem(); takeOut(i); G.S.loc[i] = to; G.sel = -1; if (own) learn(i, to); if (G.tip) delete G.tip.on[i];
  const q = clause(i, to); tell(`<span class="cq">${lineHTML(q)}</span><span class="cm"><b>${t.ko}</b> ${q.mean}</span>`, 'q');
  const C = slide(paint); clink(i); JU.feel('set'); splash(C0, C); look(to === 'R' ? cellEl(t.r, t.c) : $('low')); focusGo(); sync();
}
const takeOut = i => { G.order = G.order.filter(j => j !== i); ['bo', 'sa'].forEach(k => { G.gate[k] = G.gate[k].filter(j => j !== i); }); };
// 다섯이 다 이어진 강: 돛배가 산에서 바다까지 떠내려간다
function sail(r, delay = 0) {
  const s = $('map').querySelector(`[data-sea="${r}"]`), b = s && s.querySelector('.boat'); if (!b) return;
  const dx = JU.mid(s.closest('.half').querySelector('.ridge')).x - JU.mid(s).x, at = (k, y, opacity, offset) => ({ transform: `translate(${dx * k}px, ${y * JU.unit()}px)`, opacity, offset });
  anim(b, [at(1, 0, 0, 0), at(.88, -3, 1, .1), at(.6, 3, 1, .36), at(.3, -3, 1, .64), at(0, 0, 1, .92), at(0, 0, 0, 1)], { duration: 1900, delay, easing: 'linear', fill: 'backwards' });
}
// 새로 물이 든 강과 못: 소리와 떨림, 다섯이 다 이어지면 바다까지
function splash(a, b, soft) {
  let full = -1, wet = 0, dry = 0; b.rivers.forEach((v, r) => { const u = a.rivers[r], on = v.ok && v.on.length, was = u.ok && u.on.length; if (on && v.on.length === 5 && u.on.length < 5) full = r; else if (on && (!was || v.on.length > u.on.length)) wet++; if (was && !v.ok) dry++; }); b.ponds.forEach((p, e) => { const q = a.ponds[e]; if (p.ok && p.on.length && !(q.ok && q.on.length)) wet++; if (q.ok && q.on.length && !p.ok) dry++; });
  if (full >= 0) { JU.play('pour', { g: .36, dur: 1.7, seed: 21 + full, at: .06 }); JU.play('run', { notes: [2, 4, 5, 7, 9], gap: .08, g: .14, at: .1 }); JU.feel('sea'); sail(full, 200); const e = $('map').querySelector(`[data-sea="${full}"]`), m = JU.mid(e); JU.burst(m.x, m.y, { n: 18, colors: SPARK, speed: 240, grav: 300, life: 620, size: 3.5 }); if (!soft) { tell(seaSay(full), 'q'); paintBar(b); } }
  else if (wet) { JU.play('pour', { g: .24, dur: .8, seed: 40 + wet, at: .05 }); JU.feel('flow'); }
  else if (dry) JU.play('gurgle', { g: .16, seed: 9 });
}
// 맞게 놓은 것을 적는다. 한 판에 혈마다 강 · 못 한 번씩만 센다
function learn(i, to) {
  const k = i + to; if (G.asked[k]) return; G.asked[k] = 1; const t = T[i], free = !!G.show[i], hint = !!(G.flip[i] || G.peeked || (G.tip && G.tip.on[i]));
  if (free) ST.show([stKey(i, to)]); else ST.ask({ right: [stKey(i, to)], hint, q: t.ko, a: to === 'R' ? `${merKo(t.r)} ${posKo(t.c)}` : D.elko[t.e] });
  const p = db.p[t.han] || (db.p[t.han] = { n: 0, ok: 0, miss: 0, g: 1 }); p.n++; if (!G.bad[i]) p.g = 0; if (!free && !hint && !G.bad[i]) p.ok++; save();
}
// 엉뚱한 자리: 둑이 무너진다. 바른 자리를 알려 주고, 이번 차례 끝에 패를 하나 더 뜬다
function slip(i, to, at) {
  const t = T[i], el = to === 'R' ? cellEl(at.r, at.c) : $('low').querySelector(`.pond[data-pond="${at.e}"]`), p = db.p[t.han] || (db.p[t.han] = { n: 0, ok: 0, miss: 0, g: 1 });
  G.miss++; G.slip = true; G.bad[i] = 1; G.flip[i] = 1; p.n++; p.miss++; p.g = 1; save(); ST.ask({ wrong: [stKey(i, to)], q: t.ko, a: to === 'R' ? `${merKo(at.r)} ${posKo(at.c)}` : D.elko[at.e] });
  JU.play('crumble', { g: .5 }); JU.play('hollow', { f: 180, g: .2 }); JU.feel('dam'); if (el) { JU.shake(el, { power: 5, ms: 260 }); const m = JU.mid(el); JU.burst(m.x, m.y, { n: 10, colors: ['#b9a37c', '#8f7a55', '#d8c9a5'], speed: 130, grav: 500, life: 460, size: 3 }); }
  tell(whyNot(i, to, at), 'warn'); paint(); focusGo(); sync();
}
function whyNot(i, to, at) {
  const t = T[i], n = t.ko, tail = ` 이번 차례 끝에 패를 하나 더 뜬다.`;
  if (to === 'P') return `<b>${n}</b>${pp(n, '은', '는')} ${merKo(t.r)}의 ${posKo(t.c)}이다. ${t.yy ? '양경' : '음경'}의 ${posKo(t.c)}은 ${D.elko[at.e]}${pp(D.elko[at.e], '이', '가')} 아니라 <b>${D.elko[t.e]}</b>.${tail}`;
  return `<b>${n}</b>${pp(n, '은', '는')} ${at.r === t.r ? `${merKo(t.r)}이 맞지만 ${posKo(at.c)}이 아니라 <b>${posKo(t.c)}</b>이다.` : at.c === t.c ? `${posKo(t.c)}이 맞지만 ${merKo(at.r)}이 아니라 <b>${merKo(t.r)}</b>이다.` : `<b>${merKo(t.r)}의 ${posKo(t.c)}</b>이다.`}${tail}`;
}
// 지도에 놓였던 패는 제 자리가 다 드러나 있다. 엉뚱한 데를 누르면 그냥 안 간다
function refuse(i) { JU.play('tick', { g: .1 }); JU.feel('nope'); const e = document.querySelector(`#field .tile[data-i="${i}"]`); if (e) JU.shake(e, { power: 3, ms: 180 }); }

// ---------- 수문 ----------
const gateSay = (x, tail) => `<span class="cq">${rxHTML(x)}</span><span class="cm">${tail} <span class="rs">${sayHTML(x)}</span></span>`;
async function unlock() {
  const { bo, sa } = G.gate, rx = MG.formula(bo, sa), all = bo.concat(sa), P = G.S; G.busy = true; paint(); await JU.wait(320); if (G.S !== P) return; G.busy = false;
  // 넷을 저마다 있던 데로 돌려보낸다
  const back = (html, bad) => {
    all.forEach(i => { G.S.loc[i] = G.from[i]; if (G.from[i] === 'A' && G.order.indexOf(i) < 0) G.order.push(i); }); G.gate = { bo: [], sa: [] }; G.sel = -1; G.hist = G.hist.filter(h => !h.gate.bo.length && !h.gate.sa.length); while (G.hist.length && G.hist[G.hist.length - 1].loc.every((v, i) => v === G.S.loc[i])) G.hist.pop();
    if (bad) { G.miss++; G.slip = true; JU.play('crumble', { g: .5 }); JU.feel('dam'); } else { JU.play('hollow', { f: 220, g: .3 }); JU.feel('nope'); }
    JU.shake($('gate'), { power: 5, ms: 260 }); tell(html, 'warn'); slide(paint); focusGo(); sync();
  };
  if (!rx) {
    const same = (a, b) => a.every(i => b.indexOf(i) >= 0), x = D.rx.find(q => same(bo, q.p.slice(0, 2))), y = D.rx.find(q => same(sa, q.p.slice(2)));
    if (x) ST.ask({ wrong: rxKeys(x).slice(2), q: rxName(x), a: sa.map(i => T[i].ko).join(' ') });
    const tail = ' 이번 차례 끝에 패를 하나 더 뜬다.', pair = (z, k) => `${T[z.p[k]].ko}${pp(T[z.p[k]].ko, '과', '와')} ${T[z.p[k + 1]].ko}`;
    return back((x ? `보하는 둘은 <b>${rxName(x)}</b>의 것이다. 사할 혈은 ${pair(x, 2)}.` : y ? `사하는 둘은 <b>${rxName(y)}</b>의 것이다. 보할 혈은 ${pair(y, 0)}.` : '이 넷으로 되는 처방은 없다. 보할 혈 둘과 사할 혈 둘이라야 한다.') + tail, true);
  }
  if (!all.some(i => G.from[i] === 'A')) return back('지도의 패만으로는 수문이 안 열린다. 내 패가 하나는 들어가야 한다.');
  if (!MG.fix(base(), 'A', G.map, all)) return back(`<b>${rxName(rx)}</b>이 맞지만, 이 넷을 빼면 지도에 남은 패에 물이 들 길이 없다.`);
  G.busy = true; const hint = !!(G.peeked || (G.tip && G.tip.rx && G.tip.rx.k === rx.k)); if (hint) ST.ask({ right: rxKeys(rx), hint: true, q: rxName(rx), a: all.map(i => T[i].ko).join(' ') }); else ST.ask({ right: rxKeys(rx), q: rxName(rx), a: all.map(i => T[i].ko).join(' ') });
  const g = $('gate'); g.classList.add('go'); JU.play('winch', { g: .4 }); JU.play('gong', { g: .4, at: .42 }); JU.play('pour', { g: .4, dur: 1.6, seed: 5, at: .46 }); JU.play('run', { notes: rx.g > 0 ? [2, 5, 7, 9] : [9, 7, 5, 2], gap: .09, g: .14, at: .5 }); JU.feel('gate');
  await JU.wait(620); if (G.S !== P) return; const m = JU.mid(g); JU.burst(m.x, m.y, { n: 26, colors: WATER, speed: 340, grav: 600, life: 700, size: 4 }); JU.flash('#dff4fb', { a: .3, ms: 320 });
  MG.seal(G.S, 'A', rx); G.sealed++; G.gate = { bo: [], sa: [] }; G.hist = []; G.tip = null; const n = MG.draw(G.S, 'B', R.gate).length; tell(gateSay(rx, `수문이 열렸다.${n ? ` ${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 패를 ${num(n)} 더 떴다.` : ''}`), 'q'); G.busy = false; paint(); JU.punch($('hudFoe'), { s: 1.12, ms: 300 }); focusGo(); sync();
}

// ---------- 되돌리기 · 정리 · 도움 ----------
function undo() {
  if (!mine()) return; if (G.sel >= 0) { G.sel = -1; tell(''); JU.play('jagi', { g: .1, f: 1200 }); JU.feel('tap'); paint(); focusGo(); sync(); return; }
  const h = G.hist.pop(); if (!h) return; G.S.loc = h.loc; G.gate = h.gate; G.order = h.order; tell(''); slide(paint); JU.play('jagi', { g: .16, f: 1200 }); JU.feel('tap'); focusGo(); sync();
}
// 자리가 적힌 패만 가지런히 한다. 가려진 패는 뒤에 그대로 둔다(정리가 답을 알려 주지 않게)
function sortBy(k, quiet) { const v = i => k === 'r' ? T[i].r * 10 + T[i].c : T[i].e * 100 + T[i].r, a = G.order.filter(open).sort((x, y) => v(x) - v(y)), b = G.order.filter(i => !open(i)); G.order = a.concat(b); G.sorted = k; if (!quiet) { tell(a.length ? `자리가 적힌 패를 ${k === 'r' ? '강' : '오행'} 차례로 놓았다.${b.length ? ' 가려진 패는 뒤에 두었다.' : ''}` : '자리가 적힌 패가 없다. 패를 끌어 옮겨 차례를 바꿀 수 있다.'); slide(paint); JU.play('jagi', { g: .16, f: 1500 }); JU.play('jagi', { g: .12, f: 1700, at: .05 }); JU.feel('spread'); focusGo(); sync(); } }
function sort() { if (!mine()) return; G.sel = -1; sortBy(G.sorted === 'r' ? 'e' : 'r'); }
function peek(i) {
  const k = i === undefined || i.nodeType ? G.sel : i; if (!mine() || k < 0 || loc(k) !== 'A' || open(k)) return;
  G.flip[k] = 1; G.helps++; ST.hint('이 패 알아보기'); JU.play('paper', { g: .26 }); JU.feel('page'); tell(`<b>${T[k].ko}</b>${pp(T[k].ko, '은', '는')} ${merKo(T[k].r)}의 ${posKo(T[k].c)}, ${D.elko[T[k].e]}이다.`, 'tip'); paint(); focusGo(); sync();
}
// 훈수: 지금 놓을 수 있는 가장 좋은 길에 드는 패를 빛낸다
function advise() {
  if (!mine()) return; G.sel = -1; const L = base(), b = MG.best(L, 'A', G.map, !G.sealed), f = b ? null : MG.fix(L, 'A', G.map), on = {}; G.helps++; ST.hint('훈수'); JU.play('bell', { g: .1 }); JU.feel('bell');
  // 지금 있는 데와 가야 할 데가 다른 패만 빛낸다. 이번 차례에 놓았지만 길에 안 드는 패는 손으로 거둔다
  const to = L.slice(); (b ? b.moves : f || []).forEach(m => { to[m.i] = m.to; }); if (b && b.rx) b.rx.p.forEach(i => { to[i] = 'K'; }); to.forEach((w, i) => { if (w !== loc(i)) on[i] = w; });
  const n = Object.keys(on).length, mv = Object.keys(on).filter(i => L[i] !== 'A').length, take = Object.keys(on).some(i => on[i] === 'A'); G.tip = n ? { on, rx: b && b.rx } : null;
  tell(!b && !n ? `지금은 놓을 패가 없다. ${G.S.deck.length ? '패를 뜬다' : '차례를 넘긴다'}.` : !n ? '더 놓을 것이 없다. 차례를 끝낸다.' : !b ? '지금은 놓을 패가 없다. 빛나는 패를 도로 거둔다.' : `${b.rx ? `<b>${rxName(b.rx)}</b>의 네 혈이 다 있다. ` : ''}이번 차례에 ${jang(b.n)}까지 놓을 수 있다.${mv ? ` 지도의 패를 ${jang(mv)} 옮겨야 한다.` : ''}${take ? ' 잘못 놓은 패는 도로 거둔다.' : ''} 빛나는 패를 고르면 갈 데가 보인다.`, 'tip'); paint(); focusGo(); sync();
}

// ---------- 차례 끝내기 · 패 뜨기 ----------
async function endTurn() {
  if (!mine() || G.gate.bo.length + G.gate.sa.length) return; const C = chk(); if (!C.ok || !putN()) return;
  const n = putN(); G.busy = true; G.sel = -1; G.tip = null; G.S.t++; G.S.pass = 0; G.news = []; tell(''); JU.play('stamp', { g: .34 }); JU.feel('stamp'); wave(); paint();
  const o = MG.over(G.S); if (o) return finish(o); await penalty(); void n; await foeTurn();
}
// 물이 든 칸을 산에서 바다 쪽으로 한 번 훑는다
function wave() { document.querySelectorAll('#map .cell.wet .wa').forEach(e => { const c = +e.closest('.cell').dataset.cell.split('-')[1]; anim(e, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', offset: .4 }, { filter: 'brightness(1)' }], { duration: 420, delay: c * 60 }); }); }
async function penalty() { if (!G.slip) return; const got = MG.draw(G.S, 'A', R.slip); G.slip = false; if (!got.length) return; take(got, '엉뚱한 자리에 놓아 본 값으로 하나 더 떴다'); await JU.wait(520); }
const names = got => got.map(i => `<b>${T[i].ko}</b>`).join(', ');
function take(got, why) { got.forEach(i => { G.show[i] = green(i); G.order.push(i); G.fresh = i; }); slide(paint, { from: $('hudDeck').getBoundingClientRect(), ms: 260 }); JU.play('slide', { g: .12 }); JU.play('jagi', { g: .22, f: 1300, at: .12 }); JU.feel('take'); news(`${why}: ${names(got)}.`); }
async function drawOne() {
  if (!mine() || G.sealed) return; if (G.hist.length) { const h = G.hist[0]; G.S.loc = h.loc; G.order = h.order; G.gate = { bo: [], sa: [] }; G.hist = []; }
  G.busy = true; G.sel = -1; G.tip = null; G.news = []; tell(''); if (MG.best(G.S.loc, 'A', G.map, true)) G.lost++; G.S.t++; G.draws++;
  const got = MG.draw(G.S, 'A', 1); if (got.length) { G.S.pass = 0; take(got, '패를 하나 떴다'); } else { G.S.pass++; paint(); JU.play('paper', { g: .2 }); JU.feel('tap'); news('쌓인 패가 없어 차례를 넘겼다.'); }
  await JU.wait(420); await penalty(); const o = MG.over(G.S); if (o) return finish(o); await foeTurn();
}
// 상대의 차례. 지도의 패를 먼저 옮기고, 제 패를 하나씩 놓는다
async function foeTurn() {
  const P = G.S; G.busy = true; G.turn = 'B'; paint(); look(); const face = $('hudFoe'); JU.punch(face, { s: 1.06, ms: 260 });
  await JU.wait(560); if (G.S !== P) return; const p = MG.think(P, G.foe); P.t++; G.was = P.loc.slice();
  if (!p) { const got = MG.draw(P, 'B', 1); P.pass = got.length ? 0 : P.pass + 1; hud(); JU.play('slide', { g: .1 }); JU.play('jagi', { g: .12, f: 1100, at: .1 }); news(got.length ? `${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 놓을 것이 없어 패를 하나 떴다.` : `${FOE[G.foe]}${pp(FOE[G.foe], '은', '는')} 놓을 것도 뜰 패도 없다.`); await JU.wait(620); }
  else {
    const C0 = chk(), from = face.querySelector('.foe').getBoundingClientRect(); P.pass = 0;
    if (p.rx) {
      const g = $('gate'); G.gate = { bo: p.rx.p.slice(0, 2), sa: p.rx.p.slice(2) }; p.rx.p.forEach(i => { P.loc[i] = 'K'; }); slide(paint, { from, ms: 300 }); JU.play('jagi', { g: .24 }); JU.play('jagi', { g: .2, f: 1400, at: .06 }); look($('gate')); await JU.wait(700); if (G.S !== P) return;
      $('gate').classList.add('go'); void g; JU.play('winch', { g: .34 }); JU.play('gong', { g: .3, at: .42 }); JU.play('pour', { g: .3, dur: 1.4, seed: 6, at: .46 }); JU.feel('gate'); await JU.wait(760); if (G.S !== P) return; MG.seal(P, 'B', p.rx); G.gate = { bo: [], sa: [] };
      const got = MG.draw(P, 'A', R.gate); got.forEach(i => { G.show[i] = green(i); G.order.push(i); G.fresh = i; }); slide(paint, { from: $('hudDeck').getBoundingClientRect() }); news(`${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} <b>${rxName(p.rx)}</b>으로 수문을 열었다. <span class="rs">${sayHTML(p.rx)}</span>${got.length ? ` 내가 패를 ${num(got.length)} 더 떴다: ${names(got)}.` : ''}`); await JU.wait(700); if (G.S !== P) return;
    }
    const step = p.moves.length > 7 ? 130 : 210;
    for (const m of p.moves) { P.loc[m.i] = m.to; slide(paint, { from, ms: 260 }); clink(m.i, .16, .2); JU.feel('tap'); await JU.wait(step); if (G.S !== P) return; }
    splash(C0, chk(), true); wave(); news(`${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} ${jang(p.n - (p.rx ? p.rx.p.filter(i => G.was[i] === 'B').length : 0))} 놓았다.`); await JU.wait(480); if (G.S !== P) return;
  }
  const o = MG.over(P); if (o) return finish(o); myTurn();
}

// ---------- 끝 ----------
async function finish(o) {
  const P = G.S; if (!P || G.ended) return; const win = o.win === 'A', draw = !o.win; tell('');
  Object.assign(G, { ended: true, run: false, busy: true, sel: -1, tip: null, turn: '', won: o.win }); JU.rush = false; bedStop();
  const clean = !G.miss, alone = !G.helps, st = win ? [true, clean, alone] : [false, false, false], b = db.best[G.map] || (db.best[G.map] = { runs: 0, wins: 0, stars: [false, false, false], foe: 0, lose: 0 }), foe0 = b.foe; b.runs++;
  if (win) { b.wins++; b.lose = 0; b.foe = Math.min(2, Math.max(b.foe, G.foe + 1)); } else if (!draw && ++b.lose >= 2) { b.lose = 0; b.foe = Math.max(0, b.foe - 1); }      // 이기면 한 급 위, 거푸 지면 한 급 아래
  b.stars = b.stars.map((v, i) => v || st[i]); save(); const mineLeft = hand('A').length, foeLeft = hand('B').length; ST.end(win ? 'clear' : draw ? 'draw' : 'loss', { points: win ? foeLeft : 0 });
  paint();
  if (win) { JU.play('pour', { g: .42, dur: 2.2, seed: 5 }); JU.play('gong', { g: .4, at: .05 }); JU.play('run', { notes: [2, 4, 5, 7, 9, 10, 12], at: .2, gap: .1 }); JU.feel('sea'); $('map').classList.add('flood'); T.filter(t => t.c === 0).forEach((t, k) => sail(t.r, 60 * (k % 6))); JU.flash('#dff4fb', { a: .35, ms: 500 }); await JU.wait(2100); }
  else { JU.play('crumble', { g: .4 }); JU.play('drum', { f: 52, g: .6, dur: .9 }); JU.feel(draw ? 'tap' : 'lose'); await JU.wait(900); }
  if (G.S !== P) return; const bad = Object.keys(G.bad).map(Number), left = hand('A').filter(i => bad.indexOf(i) < 0), card = i => { const q = clause(i, 'R'); return `<div class="pc"><span class="tile">${rb(T[i].han, T[i].ko)}</span><span class="pi"><b>${merKo(T[i].r)} ${posKo(T[i].c)} · ${D.elko[T[i].e]}</b>${lineHTML(q)}</span></div>`; };
  ov('end', `<h2>${win ? '내가 먼저 다 놓았다' : draw ? '비겼다' : o.why === 'out' ? `${FOE[G.foe]}${pp(FOE[G.foe], '이', '가')} 먼저 다 놓았다` : `더 놓을 데가 없다`} <small>${o.why === 'stuck' ? `남은 패 나 ${mineLeft} · ${FOE[G.foe]} ${foeLeft}` : win ? `${FOE[G.foe]}에게 ${foeLeft}장이 남았다` : `내게 ${mineLeft}장이 남았다`}${b.foe !== foe0 ? `. 다음 상대는 ${FOE[b.foe]}` : ''}</small></h2>
    <div class="stars">${[['상대보다 먼저 다 놓음', st[0]], ['엉뚱한 자리에 안 놓음', st[1]], ['도움을 안 받음', st[2]]].map(([t, on], i) => `<span class="st${on ? ' on' : ''}" data-i="${i}">${STAR(on)}<small>${t}</small></span>`).join('')}</div>
    <p class="sum">${G.turns}차례 · 패를 뜬 것 ${G.draws}번${G.lost ? `, 그 가운데 ${G.lost}번은 놓을 수 있는 패가 있었다` : ''}</p>
    ${bad.length ? `<h3>틀린 혈</h3><div class="pcs">${bad.map(card).join('')}</div>` : ''}${left.length && !win ? `<h3>못 놓은 혈</h3><div class="pcs">${left.slice(0, 12).map(card).join('')}</div>` : ''}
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
// 오수혈 표: 지도와 같은 자리에 예순 혈을 다 적는다
function tableBody(id, warn) {
  const y = id === 'yang' ? 1 : 0, cs = [0, 1, 2, 3, 4];
  const body = id === 'rx' ? `<div class="cards">${D.rx.map(x => `<div class="rxc"><div class="hd">${rxHTML(x)}</div><p class="four"><span class="bu">${cell('補', '보')}${rb(T[x.p[0]].han, T[x.p[0]].ko)} ${rb(T[x.p[1]].han, T[x.p[1]].ko)}</span><span class="xi">${cell('瀉', '사')}${rb(T[x.p[2]].han, T[x.p[2]].ko)} ${rb(T[x.p[3]].han, T[x.p[3]].ko)}</span></p><p class="mn">${sayHTML(x)}</p></div>`).join('')}</div>`
    : `<div class="os"><span></span>${cs.map(c => { const e = T[D.at[y * 6][c]].e; return `<span class="oh e${e}">${cell(D.pos[c], D.posko[c])}${FLAG(e)}${cell(D.el[e], D.elko[e])}</span>`; }).join('')}${[0, 1, 2, 3, 4, 5].map(q => { const r = y * 6 + q; return `<span class="om">${rb(D.row[r].han, D.row[r].ko)}<small>${rb(RIVER[D.row[r].id][0], RIVER[D.row[r].id][1])}</small></span>${cs.map(c => `<span class="ot${L3(D.at[r][c])}">${rb(T[D.at[r][c]].han, T[D.at[r][c]].ko)}</span>`).join('')}`; }).join('')}</div>`;
  return `<h2>오수혈 표 <small>강은 경, 칸은 자리. 음경은 정혈이 목, 양경은 정혈이 금에서 떠난다</small></h2>
    ${warn ? '<p class="fine red">표를 폈다. 이번 차례에 놓는 패는 도움을 받은 것으로 적힌다.</p>' : ''}
    <div class="tabs">${[['eum', '음경'], ['yang', '양경'], ['rx', '사암 처방']].map(t => `<button data-tab="${t[0]}" data-k="tab${t[0]}" class="${t[0] === id ? 'on' : ''}">${t[1]}</button>`).join('')}</div>${body}${classic(id === 'rx' ? 'bosa' : 'chul')}
    <div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
}
function openTable() {
  const back = G.ovId === 'intro' && !$('ov').hidden ? intro : null; if ((!$('ov').hidden && !back) || G.busy) return;
  let warn = false; if (G.run && !back) { if (!G.peeked) { G.helps++; ST.hint('오수혈 표'); } G.peeked = true; warn = true; }
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page'); G.warn = warn; const id = G.S && M().side === 1 ? 'yang' : 'eum'; ov('table', tableBody(id, warn), back); G.tab = id;
}
function turnTab(id) {
  if (G.ovId !== 'table' || $('ov').hidden) return; G.tab = id; $('ovBody').innerHTML = tableBody(id, G.warn); $('ovBody').scrollTop = 0; JU.play('paper', { g: .24 }); JU.feel('page');
  sync(); if (PD.on) { const b = $('ovBody').querySelector(`[data-tab="${id}"]`); if (b) PD.set(b, false, true); }
}
function openHow() {
  if (!$('ov').hidden || G.busy) return; JU.play('paper', { g: .3 }); JU.feel('page');
  ov('how', `<h2>놀이법</h2>
    <ol>
      <li>패에는 혈 이름만 적혀 있다. 먼저 다 놓는 쪽이 이긴다.</li>
      <li><b>강</b>은 경 하나다. 산에서 바다 쪽으로 정 · 형 · 수 · 경 · 합 자리가 있다. 이어서 <b>셋 이상</b> 놓으면 물이 흐른다.${classic('chul')}</li>
      <li><b>못</b>은 오행 하나다. 같은 오행의 혈을 모은다. 여섯 강의 판에서는 <b>셋</b>, 열두 강의 판에서는 <b>넷</b>부터 물이 고인다.</li>
      <li>패를 고르고 놓을 데를 누른다(끌어다 놓아도 된다). 이미 놓인 패도 강과 못 사이로 옮길 수 있다. 놓인 패를 두 번 누르면 바로 옮겨 간다. 차례가 끝날 때 <b>모든 강과 못에 물이 들어 있어야</b> 한다.</li>
      <li>놓을 것이 없으면 <b>패 뜨기</b>. 엉뚱한 자리에 놓아 보면 바른 자리를 알려 주지만, 그 차례 끝에 패를 하나 더 뜬다.</li>
      <li><b>수문</b>(넷째 판): 정격 · 승격의 네 혈을 보할 것 둘, 사할 것 둘로 나눠 넣는다. 넷이 한꺼번에 나가고 상대가 패를 둘 더 뜬다.</li>
      <li>상대는 사공, 물길잡이, 치수관 차례로 세진다. 이기면 한 급 위가 나온다.</li>
    </ol>
    <p class="fine">도움: <b>훈수</b>는 놓을 수 있는 패를 빛내 준다 · <b>이 패 알아보기</b> · <b>오수혈 표</b>. 도움을 받으면 셋째 별이 안 켜진다.</p>
    <p class="fine">글쇠: 화살표와 <b>Enter</b> · <b>Space</b> 차례 끝내기 · <b>D</b> 패 뜨기 · <b>Z</b> 되돌리기 · <b>T</b> 정리 · <b>E</b> 훈수 · <b>G</b> 이 패 알아보기 · <b>R</b> 오수혈 표 · <b>Tab</b> 지도와 내 패 사이 · <b>Esc</b> 집은 것 놓기 · <b>M</b> 소리.</p>
    <p class="fine padonly">컨트롤러: <b>A</b> 집기와 놓기 · <b>B</b> 되돌리기 · <b>X</b> 차례 끝내기 · <b>Y</b> 패 뜨기 · <b>L</b> 지도와 내 패 사이 · <b>R</b> 정리 · <b>ZL</b> 훈수 · <b>ZR</b> 이 패 알아보기 · <b>+</b> 오수혈 표 · <b>−</b> 놀이법.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() { if (!$('ov').hidden || G.busy) return; ov('quit', `<h2>여기서 돌아갈까</h2><p>돌아가면 이 판은 이긴 것으로 남지 않는다.</p><div class="row"><button class="big" data-act="close" data-k="close">계속 둔다</button><button class="big ghost" data-act="home" data-k="home">돌아간다</button></div>`); }

// ---------- 누르기 ----------
const ACT = {
  how: openHow, table: openTable, quit: openQuit, close: ovClose, enter, end: endTurn, draw: drawOne, undo, sort, tip: advise, peek: () => peek(),
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (db.sound) { JU.unlock(); JU.play('jagi', { g: .3 }); } if (G.S && G.run) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  guide() { db.guide = GUIDES[(GUIDES.indexOf(db.guide) + 1) % 3]; save(); setOpts(); JU.play('tick', { f: JU.note(6 + GUIDES.indexOf(db.guide) * 2), g: .16 }); JU.feel('tap'); },
  again() { $('ov').hidden = true; G.ovId = ''; start(G.map, Q.has('seed') ? (G.seed * 31 + 7) >>> 0 : undefined); },
  home() { title(); },
};
// 눌린 데가 어디인가: 칸 · 못 · 수문 · 내 패 놓는 곳
function spot(t) {
  const g = t.closest('[data-gate]'); if (g) return { to: 'K', at: { k: g.dataset.gate } }; const c = t.closest('[data-cell]'); if (c) { const [r, q] = c.dataset.cell.split('-').map(Number); return { to: 'R', at: { r, c: q } }; }
  const p = t.closest('.pond'); if (p) return { to: 'P', at: { e: +p.dataset.pond } }; return t.closest('#tray') ? { to: 'A', at: {} } : null;
}
document.addEventListener('click', e => {
  if (G.dragged) { G.dragged = false; return; }
  const t = e.target.closest && e.target.closest('button'), any = e.target.closest ? e.target : null;
  if (!t || t.disabled) { if (e.target === $('ov')) return ovClose(); if (any && mine() && G.sel >= 0) { const s = spot(any); if (s) put(G.sel, s.to, s.at); } return; }
  JU.unlock();
  if (t.dataset.map) return start(t.dataset.map);
  if (t.dataset.tab) return turnTab(t.dataset.tab);
  if (t.dataset.act) { const f = ACT[t.dataset.act]; return f && f(t); }
  if (!mine()) return;
  if (t.dataset.gate && G.sel < 0) { const z = any.closest('.tile'), ls = G.gate[t.dataset.gate], i = z ? +z.dataset.i : ls[ls.length - 1]; return i === undefined ? undefined : unhook(i); }
  const ti = t.dataset.i !== undefined ? +t.dataset.i : t.dataset.has ? +t.dataset.has : -1, s = spot(t);
  if (ti >= 0 && (G.sel < 0 || G.sel === ti || loc(ti) === 'A' || loc(G.sel) !== 'A')) return pick(ti);
  if (G.sel >= 0 && s) put(G.sel, s.to, s.at);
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
  drag.g.style.transform = `translate(${e.clientX - drag.w / 2}px,${e.clientY - drag.h * .7}px)`; const o = document.elementFromPoint(e.clientX, e.clientY), s = o && spot(o), k = s ? JSON.stringify(s) : ''; if (k !== drag.k) { drag.k = k; document.querySelectorAll('.over').forEach(q => q.classList.remove('over')); const q = o && (o.closest('[data-cell],.pond,[data-gate]')); if (q && s.to !== 'A') { q.classList.add('over'); JU.feel('tick'); } }
  e.preventDefault();
}, { passive: false });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, e => {
  if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (!d.g) return; d.g.remove(); document.querySelectorAll('.over').forEach(q => q.classList.remove('over')); G.dragged = ev === 'pointerup'; setTimeout(() => { G.dragged = false; }, 60);
  const o = document.elementFromPoint(e.clientX, e.clientY), s = ev === 'pointerup' && o && spot(o); if (!mine() || G.sel !== d.i) return;
  if (s && s.to === 'A' && loc(d.i) === 'A') { const ls = Array.from($('tray').querySelectorAll('.tile')), k = ls.findIndex(x => { const b = x.getBoundingClientRect(); return e.clientY < b.bottom && e.clientX < b.left + b.width / 2; }), at = k < 0 ? ls.length : k, from = G.order.indexOf(d.i); G.order.splice(from, 1); G.order.splice(at > from ? at - 1 : at, 0, d.i); G.sel = -1; slide(paint); JU.play('jagi', { g: .14, f: 1400 }); JU.feel('tap'); sync(); return; }
  if (s) put(d.i, s.to, s.at); else { G.sel = -1; paint(); sync(); }
});

// 다음에 누를 데에 미리 가 있는다(마우스 · 손가락으로 노는 동안은 테가 안 보인다)
function target() {
  const s = G.sel, q = x => document.querySelector(x); if (s >= 0) { if (G.tip && G.tip.on[s] === 'K') return $('low').querySelector(`[data-gate="${G.tip.rx.p.indexOf(s) < 2 ? 'bo' : 'sa'}"]`); if (lit(s)) return (G.tip && G.tip.on[s] === 'P') || loc(s) === 'R' ? $('low').querySelector(`.pt[data-pond="${T[s].e}"]`) : cellEl(T[s].r, T[s].c); const l = G.spot && q(G.spot); return l && !l.disabled ? l : cellEl(M().side === 1 ? 6 : 0, 2); }
  const k = G.at && $('tray').querySelector(`[data-i="${G.at}"]`); if (k) return k; const ls = $('tray').querySelectorAll('.tile'); return ls[Math.min(ls.length - 1, G.idx || 0)] || q('#bar [data-act="end"]');
}
function focusGo() {
  if (PD.on || !G.run || !$('ov').hidden || G.busy) return; const e = target(); if (e && e.focus && !e.disabled) e.focus({ preventScroll: true });
}
const remember = el => { if (!el || !el.dataset) return; if (el.closest('#tray') && el.dataset.i) { G.at = el.dataset.i; G.idx = G.order.indexOf(+el.dataset.i); } else if (el.dataset.cell) G.spot = `[data-cell="${el.dataset.cell}"]`; else if (el.classList.contains('pt')) G.spot = `.pt[data-pond="${el.dataset.pond}"]`; };
// 글쇠로 옮기기: 그 방향에 있는 가장 가까운 단추
function kbMove(d) {
  const ls = Array.from($('scrGame').querySelectorAll('button[data-k]')).filter(b => !b.disabled && b.offsetParent), cur = ls.indexOf(document.activeElement) >= 0 ? document.activeElement : null; if (!cur) return target();
  const p = cur.getBoundingClientRect(), px = p.left + p.width / 2, py = p.top + p.height / 2, ax = d < 3; let best = null, bs = 1e9;
  ls.forEach(b => { if (b === cur) return; const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - px, dy = q.top + q.height / 2 - py, a = ax ? (d === 1 ? -dx : dx) : d === 3 ? -dy : dy, s = Math.abs(ax ? dy : dx); if (a < 5) return; const v = a + s * 2.6; if (v < bs) { bs = v; best = b; } });
  return best;
}
const zoneNow = () => { const e = PD.on ? PD.cur() : document.activeElement; return e && e.closest && e.closest('#desk') ? 'desk' : 'map'; };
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
  if (k === 'Tab') { e.preventDefault(); const to = zoneNow() === 'desk' ? $('scrGame').querySelector('#map .cell:not(:disabled), #low button:not(:disabled)') : $('tray').querySelector('.tile'); if (to) { to.focus({ preventScroll: true }); remember(to); } return; }
  if (k === 'd') drawOne(); else if (k === 'z' || k === 'Backspace') undo(); else if (k === 't') sort(); else if (k === 'e') advise(); else if (k === 'g') { const a = document.activeElement; peek(G.sel >= 0 ? G.sel : a && a.dataset.i ? +a.dataset.i : -1); } else if (k === 'r') openTable(); else if (k === 'h') openHow();
});

// ---------- 컨트롤러 ----------
const inGame = () => !!(G.S && G.run && $('ov').hidden);
function sync() { PD.sync(); }
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.busy ? 'b' : 'g' + G.turns + (G.sel >= 0 ? 's' + G.sel + loc(G.sel) + (lit(G.sel) ? '*' : '') + G.miss : ''),
  pick: (ls, ctx) => {
    if (ctx[0] === 'o' && !$('ov').hidden) return ls.find(e => e.classList.contains('big')) || ls[0] || null;
    if (ctx === 't') return ls.find(e => e.dataset.map) || null;
    if (G.busy) return null; const t = target(); return t && ls.indexOf(t) >= 0 ? t : ls.find(e => e.closest('#tray')) || null;
  },
  zone: el => el.closest('#hud') ? 'hud' : el.closest('#map') ? 'map' : el.closest('#low') ? 'low' : el.closest('#tray') ? 'tray' : el.closest('#bar') ? 'bar' : '',
  wrap: el => !!el.closest('#tray'),
  scroll: () => !$('ov').hidden ? $('ovBody') : document.scrollingElement.scrollHeight > innerHeight + 4 ? document.scrollingElement : null,
  swap: () => db.aBelow, note: st => { padNote(st); if (inGame() && !G.busy) paintBar(chk()); },
  move: () => { const e = PD.cur(); remember(e); if (inGame() && e) look(e); JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; },
  on: {
    back: () => { if (!$('ov').hidden) ovClose(); else undo(); },
    x: () => { if (inGame()) endTurn(); }, y: () => { if (inGame()) drawOne(); },
    l: () => { if (!$('ov').hidden) { if (G.ovId === 'table') tabStep(-1); } else if (inGame()) { const z = zoneNow() === 'desk' ? 'map' : 'tray'; if (PD.jump(z)) { remember(PD.cur()); JU.play('tick', { g: .06, f: JU.note(9) }); JU.feel('tick'); } } },
    r: () => { if (!$('ov').hidden) { if (G.ovId === 'table') tabStep(1); } else if (inGame()) sort(); },
    zl: () => { if (inGame()) advise(); }, zr: () => { if (inGame()) { const e = PD.cur(); peek(G.sel >= 0 ? G.sel : e && e.closest('#tray') && e.dataset.i ? +e.dataset.i : -1); } },
    plus: () => { if (G.ovId === 'table' && !$('ov').hidden) ovClose(); else if ($('ov').hidden || G.ovId === 'intro') openTable(); }, minus: () => { if (G.ovId === 'how' && !$('ov').hidden) ovClose(); else if ($('ov').hidden) openHow(); },
  },
});
const tabStep = d => { const ls = ['eum', 'yang', 'rx'], k = ls.indexOf(G.tab) + d; if (ls[k]) turnTab(ls[k]); };

// ---------- 시작 ----------
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  title();
  if (Q.has('go') && MAPX[Q.get('go')]) start(Q.get('go'));
}
window.MULGIL = { G, D, MG, T, MAPX, RIVER, CLASSIC, db: () => db, start, enter, pick, put, endTurn, drawOne, undo, advise, sort, peek, chk, hand, base, clause, riverQ, whyNot, open, slide, paint, look };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
