/* 사암진법 — 화면 · 소리 · 조작. 규칙은 core.js(SJ), 그림은 icons.js, 손맛과 소리는 kit/juice.js(JU), 컨트롤러는 kit/pad.js(PD). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = SJ.load(DATA), R = SJ.RULE;
const KEY = 'jinbeop.v1';
// prac: 연습을 한 번이라도 열어 보았나(처음 온 사람에게만 바로 연다) · pdone: 마친 연습의 번호 · lastN: 지난번에 고른 밤
let db = { sound: true, buzz: true, aBelow: false, guide: 'slow', best: {}, f: {}, told: false, prac: false, pdone: 0, lastN: 'yin1' };
const G = { S: null, night: '', dan: 1, seed: 0, run: false, busy: false, ended: false, aim: null, snap: null, undo: 0, miss: 0, helps: 0, peeked: false, log: [], last: null, tip: null, pre: null, shown: null, prac: null, demo: false, touch: false, ovId: '', ovDone: null, tab: '', kr: 0, kc: 0, say: 0 };
const Q = new URLSearchParams(location.search);
const hot = window.claude && window.claude.hot;
const NIGHT = {
  yin: { name: '음경의 밤', q: '사기가 이기는 장부로 건너간다' },
  yang: { name: '양경의 밤', q: '오수혈의 오행이 음경과 다르게 놓인다' },
  pc: { name: '심포의 밤', q: '심장으로 갈 사기를 심포가 대신 받는다' },
  te: { name: '삼초의 밤', q: '여섯 줄에 사기가 가장 많다' },
};
const NIGHTS = Object.keys(NIGHT), NUM = ['하나', '둘', '셋', '넷', '다섯', '여섯'], GY = [['初', '초'], ['二', '이'], ['三', '삼'], ['四', '사'], ['五', '오']];
const GUIDES = ['slow', 'keep', 'bare'], GUIDE = { slow: '점점 가림', keep: '늘 보임', bare: '처음부터 가림' };
const EC = ['#1f7a6d', '#c8372d', '#d39a16', '#f6f1e4', '#2b2f3a'], HEO = '#6d86b5', SIL = '#8e2148', GOLD = '#c98a1b', INK = '#1d1a16';

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db);
  if (GUIDES.indexOf(db.guide) < 0) db.guide = 'slow';
  JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }

// 받침에 따라 조사를 고른다(읽기를 받는다)
const pp = (ko, a, b) => { const r = String(ko).replace(/[^가-힣]/g, ''); return r && (r.charCodeAt(r.length - 1) - 0xAC00) % 28 > 0 ? a : b; };
const anim = (el, fr, o) => { if (!el || !el.animate || JU.fast) return null; try { return el.animate(fr, o); } catch (e) { return null; } };

// ---------- 한자와 독음 ----------
// 이 놀이의 한자는 모두 cell 하나에 담는다: 위에 글자, 밑에 작은 독음. 독음은 어느 단계에서도 가리지 않는다
const cell = (h, k, cls) => `<span class="c${cls ? ' ' + cls : ''}"><b>${esc(h)}</b><i>${esc(k)}</i></span>`;
function rb(han, ko, cls) {
  const hs = String(han).split(' '), ks = String(ko).split(' ');
  return hs.map((h, i) => { const a = Array.from(h), b = Array.from(ks[i] || ''); return `<span class="rb${cls ? ' ' + cls : ''}">${a.length === b.length ? a.map((x, j) => cell(x, b[j])).join('') : cell(h, ks[i] || '')}</span>`; }).join(' ');
}
const RD = (() => {
  const n = { 補: '보', 瀉: '사', 正: '정', 勝: '승', 格: '격', 虛: '허', 實: '실', 平: '평', 本: '본', 穴: '혈', 母: '모', 官: '관', 子: '자', 更: '경', 邪: '사', 氣: '기', 難: '난', 經: '경' };
  const two = (h, k) => { const a = Array.from(h), b = Array.from(k); if (a.length === b.length) a.forEach((x, i) => { if (!n[x]) n[x] = b[i]; }); };
  D.pts.forEach(p => two(p.han, p.ko)); Object.keys(D.mer).forEach(m => { two(D.mer[m].han, D.mer[m].ko); two(D.mer[m].full, D.mer[m].fko); }); D.el.forEach((h, i) => two(h, D.elko[i])); D.pos.forEach((h, i) => two(h, D.posko[i]));
  return n;
})();
const HANJA = /[\u3400-\u9fff\uf900-\ufaff]/;
const annot = text => HANJA.test(text) ? `<span class="an">${Array.from(text).map(ch => HANJA.test(ch) ? cell(ch, RD[ch] || '') : esc(ch)).join('')}</span>` : esc(text);
// 고전 원문. 저마다 책 이름과 뜻이 붙는다(뜻은 여기서 지은 우리말)
const CLASSIC = {
  bosa: { h: '虛者補其母, 實者瀉其子. 當先補之, 然後瀉之.', k: '허자보기모 실자사기자 당선보지 연후사지', book: '難經 六十九難', bko: '난경 육십구난', mean: '비면 그 어미를 보하고, 차면 그 자식을 사한다. 먼저 보하고 그다음에 사한다.' },
  jeon: { h: '七傳者, 傳其所勝也. 間藏者, 傳其子也.', k: '칠전자 전기소승야 간장자 전기자야', book: '難經 五十三難', bko: '난경 오십삼난', mean: '칠전은 제가 이기는 장부로 건너가는 것이고, 간장은 제 자식 장부로 건너가는 것이다.' },
  silsil: { h: '無實實虛虛, 損不足而益有餘.', k: '무실실허허 손부족이익유여', book: '難經 八十一難', bko: '난경 팔십일난', mean: '찬 것을 더 채우고 빈 것을 더 비우지 말라. 모자란 데서 덜어 남는 데에 보태는 짓이다.' },
  simpo: { h: '諸邪之在於心者, 皆在於心之包絡.', k: '제사지재어심자 개재어심지포락', book: '靈樞 邪客', bko: '영추 사객', mean: '사기가 심장에 있다는 것은 모두 심장을 싼 포락에 있는 것이다.' },
  jeonggi: { h: '正氣存內, 邪不可干.', k: '정기존내 사불가간', book: '素問 刺法論', bko: '소문 자법론', mean: '바른 기운이 안에 있으면 사기가 범하지 못한다.' },
};
function classic(id, o = {}) {
  const q = CLASSIC[id], ks = Array.from(q.k.replace(/ /g, '')), out = []; let i = 0;
  Array.from(q.h.replace(/ /g, '')).forEach(ch => { if (HANJA.test(ch)) out.push(cell(ch, ks[i++])); else out[out.length - 1] += `<span class="c p"><b>${ch}</b><i></i></span>`; });
  return `<span class="qt"><span class="ln">${out.map(w => `<span class="w">${w}</span>`).join('')}</span><span class="src">${rb(q.book, q.bko)}</span>${o.bare ? '' : `<span class="mean">${esc(q.mean)}</span>`}</span>`;
}

// ---------- 경과 처방 ----------
const mer = r => D.mer[G.S.rows[r]];
const gName = g => g > 0 ? '정격' : '승격', gHan = g => g > 0 ? '正格' : '勝格';
const ptRB = i => rb(D.pts[i].han, D.pts[i].ko);
const rxKey = (m, g) => m + (g > 0 ? '+' : '-');
const sayHTML = rx => rx.say.map(s => s.length > 1 ? `<em class="k${s[1]}">${esc(s[0])}</em>` : esc(s[0])).join('');
// 네 자리의 노릇. 정격은 어미를 보하고 관(나를 이기는 놈)을 사한다. 승격은 관을 보하고 자식을 사한다
function role(m, g, k) {
  const e = D.mer[m].el, t = (g > 0 ? [4, 4, 3, 3] : [3, 3, 1, 1])[k], who = { 4: '어미', 3: '관', 1: '자식' }[t], el = D.elko[(e + t) % 5];
  return k % 2 ? `제 경의 ${el}혈` : `${who} ${el}의 본혈`;
}
// 처방 한 장: 네 혈 + 외우는 문장. miss = 이번에 놓친 자리
function rxCard(m, g, miss, o = {}) {
  const rx = D.rx[rxKey(m, g)], M = D.mer[m];
  const one = k => `<span class="pt e${D.pts[rx.p[k]].el}${miss && !miss[k] ? ' no' : ''}">${FLAG(D.pts[rx.p[k]].el)}${ptRB(rx.p[k])}</span>`;
  return `<div class="rxc"><div class="hd">${rb(M.han, M.ko)}${rb(gHan(g), gName(g), g > 0 ? 'jg' : 'sg')}</div><div class="four"><span class="grp bu">${cell('補', '보')}${one(0)}${one(1)}</span><span class="grp xi">${cell('瀉', '사')}${one(2)}${one(3)}</span></div>${o.bare ? '' : `<p class="mn">${sayHTML(rx)}</p>`}</div>`;
}

// ---------- 처음 화면 ----------
const starsOf = (n, d) => (db.best[n + d] && db.best[n + d].stars) || [false, false, false];
function title() {
  ST.end('quit');                                          // 날이 새기 전에 나오면 그만둔 판으로 남는다
  bedStop(); Object.assign(G, { S: null, run: false, busy: false, aim: null, prac: null, pre: null, ovId: '' }); JU.rush = false;
  $('scrGame').hidden = true; $('scrTitle').hidden = false; $('ov').hidden = true; delete $('scrGame').dataset.prac;
  $('hero').innerHTML = HEROMAP();
  // 연습 둘: 정해 둔 판으로 조작을 익힌다. 다 마치기 전에는 맨 위에서 권한다
  $('pracRow').className = 'pracrow' + (db.pdone >= 2 ? ' done' : '');
  $('pracRow').innerHTML = `<span class="pl">${db.pdone >= 2 ? '연습 다시 하기' : '처음이면 연습부터'}</span>${[1, 2].map(n => `<button class="pbtn${db.pdone >= n ? ' ok' : ''}" data-prac="${n}" data-k="p${n}"><b>연습 ${n}</b><span>${PRAC[n].name}</span><small>${db.pdone >= n ? '마침' : PRAC[n].sub}</small></button>`).join('')}`;
  $('nights').innerHTML = NIGHTS.map(id => {
    const rows = SJ.NIGHTS.find(x => x.id === id).rows;
    const dan = d => { const b = db.best[id + d]; return `<button class="dan${db.lastN === id + d && b && b.runs ? ' last' : ''}" data-night="${id}" data-dan="${d}" data-k="n${id}${d}"><span class="dn">${d === 1 ? '이름 보고 짚기' : '이름 고르기'}</span><span class="ss">${starsOf(id, d).map(STAR).join('')}</span><span class="rec">${b && b.runs ? `${b.runs}번 가운데 ${b.wins}번 버팀` : d === 1 ? '혈 이름이 판에 적혀 있다' : '판의 이름을 가린다'}</span></button>`; };
    return `<li><h2>${NIGHT[id].name}</h2><div class="orgs">${rows.map(m => `<span class="o e${D.mer[m].el}">${FLAG(D.mer[m].el)}${rb(D.mer[m].han, D.mer[m].ko)}</span>`).join('')}</div><p>${esc(NIGHT[id].q)}</p>${dan(1)}${dan(2)}</li>`;
  }).join('');
  setOpts(); PD.note(); sync();
}
const known = () => Object.keys(D.rx).filter(k => [k, k + '2'].some(f => db.f[f] && db.f[f].ok > 0)).length;
function setOpts() {
  $('btnGuide').textContent = '네 자리: ' + GUIDE[db.guide];
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('optNote').textContent = { slow: '처음 쓰는 처방은 네 자리를 보여 준다. 다음부터는 가리고, 헛찌르면 다시 보여 준다.', keep: '처방을 쓸 때마다 네 자리를 보여 준다.', bare: '처음 쓰는 처방도 네 자리를 안 보여 준다.' }[db.guide] + ` · 안 보고 맞힌 처방 ${known()} / ${Object.keys(D.rx).length}`;
}
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없다.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 누른다.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · 방향 단추로 줄을 고르고 <b>L</b> 정격 · <b>R</b> 승격 · <b>A</b> 찌르기 · <b>B</b> 거두기 · 침 취소 · <b>X</b> 경 끝내기 · 진 확정 · <b>Y</b> 무르기 · <b>ZL</b> 힌트 · <b>ZR</b> 네 자리 보기 · <b>+</b> 처방 표. 단추는 닌텐도 자리로 읽는다. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A, <b>${st.flip ? '오른쪽' : '아래쪽'}</b>이 B. ${st.flip ? '닌텐도 자리로 돌아가려면' : '아래쪽 단추로 정하고 싶으면'} 「A · B 바꾸기」를 누른다.`;
}

// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: sj/처방/혈. 침 넷을 한 처방이 끝날 때 한꺼번에 적는다
const stKey = (m, g, k) => { const p = D.pts[D.rx[rxKey(m, g)].p[k]]; return [`sj/${rxKey(m, g)}/${p.han}`, `${D.mer[m].ko} ${gName(g)} ${k < 2 ? '보' : '사'} → ${p.han} ${p.ko}`]; };

// ---------- 한 밤 ----------
function start(night, dan, seed) {
  JU.unlock();
  Object.assign(G, { night, dan, seed: seed !== undefined ? seed : Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0, S: null, run: false, busy: false, ended: false, aim: null, snap: null, undo: R.undo, miss: 0, helps: 0, peeked: false, log: [], last: null, tip: null, pre: null, shown: null, kr: 0, kc: 0 });
  JU.rush = false; G.prac = null; delete $('scrGame').dataset.prac;
  if (db.lastN !== night + dan) { db.lastN = night + dan; save(); }
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('board').innerHTML = $('desk').innerHTML = ''; $('scrGame').dataset.t = '0';
  G.S = SJ.open(night, G.seed);
  drawBoard(); paint(); desk(); intro();
}

// ---------- 연습: 정해 둔 판에서 조작을 익힌다 ----------
// 규칙 창 없이 바로 판이 열린다. 쓸 처방 둘만 켜 두고, 네 혈은 판에 미리 표시한다. 한 경으로 끝난다.
//   1 = 음경의 밤 95번 초경을 한 수로(腎 정격과 肝 승격을 견준다) · 2 = 1443번 초경을 두 수로(한 수는 지금의 피해, 한 수는 솟을 자리)
const PRAC = {
  1: { name: '한 수로 등불 지키기', sub: '1분', seed: 95, acts: 1, rx: [['KI', 1], ['LR', -1]] },
  2: { name: '두 수: 막고 지키기', sub: '2분', seed: 1443, acts: 2, rx: [['KI', -1], ['HT', 1]] },
};
function practice(n) {
  const P = PRAC[n]; if (!P) return;
  JU.unlock(); ST.end('quit');
  Object.assign(G, { night: 'yin', dan: 1, seed: P.seed, S: null, run: false, busy: false, ended: false, aim: null, snap: null, undo: R.undo, miss: 0, helps: 0, peeked: false, log: [], last: null, tip: null, pre: null, shown: null, kr: 0, kc: 0 });
  JU.rush = false; $('ov').hidden = true; G.ovId = '';
  $('scrTitle').hidden = true; $('scrGame').hidden = false; $('board').innerHTML = $('desk').innerHTML = ''; $('scrGame').dataset.t = '0'; $('scrGame').dataset.prac = n;
  const S = G.S = SJ.open('yin', P.seed); S.acts = P.acts;
  G.prac = { n, acts: P.acts, rx: P.rx.map(([m, g]) => [S.rows.indexOf(m), g]), seen: {}, used: {}, S0: SJ.clone(S), ans: 0 };
  [G.kr, G.kc] = [G.prac.rx[0][0], G.prac.rx[0][1] > 0 ? 0 : 1];
  if (!db.prac) { db.prac = true; save(); }
  drawBoard(); G.run = true;
  ST.begin('jinbeop', { mode: '연습', name: P.name, n });
  bedStart(); turnOpen();
}
const pracRx = (r, g) => !G.prac || G.prac.rx.some(x => x[0] === r && x[1] === g && !G.prac.used[r + ',' + g]);
// 연습에서 지금 할 일을 말해 준다
function coach() {
  const P = G.prac, S = G.S, A = G.aim, n = P.n, nm = ([r, g]) => `${rb(mer(r).han, mer(r).ko)} ${gName(g)}`, [a, b] = P.rx, both = P.seen[a.join()] && P.seen[b.join()];
  if (G.demo) return '대신 두는 중이다. 손가락이 가리키는 곳을 보자.';
  if (A) return A.taps > 3 ? `판에 그려진 길이 이 처방이 일으킬 일이다. 맞으면 <b>진 확정</b>을 누른다.` : `네 혈을 판에 표시해 두었다. <b class="bu">보</b> 둘을 먼저, <b class="xi">사</b> 둘을 나중에 짚는다.`;
  if (S.acts <= 0) return `처방을 다 놓았다. <b>경 끝내기</b>를 누르면 남은 사기가 장부를 친다.`;
  if (n === 1) return both ? `둘 다 등불을 지킨다. 마음에 드는 쪽을 ${G.touch ? '한 번 더 ' : ''}눌러 고른다.` : `<b>${rb('腎', '신')}에 허깨비가 둘이다. 한 수로 등불을 지켜라.</b> 실선은 지금 치는 장부, 점선은 치고 나서 건너갈 자리다. ${nm(a)}과 ${nm(b)}에 번갈아 ${G.touch ? '눌러' : '대어'} 보자. 견주는 데는 침이 안 든다.`;
  if (S.acts === 2) return `<b>이번에는 두 수다.</b> ${rb('腎', '신')}에 실뭉치가 둘 서 있고, 금이 간 바닥에서는 다음 경에 새 사기가 솟는다. 한 수는 지금의 피해를 없애고, 한 수는 솟을 자리를 막아라. ${nm(a)}과 ${nm(b)}에 ${G.touch ? '눌러' : '대어'} 보자.`;
  const left = P.rx.find(x => !P.used[x.join()]);
  return `한 수가 남았다. ${nm(left)}${left === b ? '은 금이 간 바닥에 보하는 침이 닿아 새 사기가 못 솟는다' : '은 실뭉치 하나를 뽑고 장부를 한 칸 비운다'}.`;
}
function intro() {
  const id = G.night, rows = G.S.rows, d2 = G.dan === 2;
  JU.play('paper', { g: .26 }); JU.feel('page');
  const li = [
    `<b class="heo">허깨비</b>는 제가 선 줄의 장부를 한 칸 비우고, <b class="sil">실뭉치</b>는 한 칸 채운다. 빈 장부가 더 비거나 찬 장부가 더 차면 원기가 하나 꺼진다. 셋이 다 꺼지면 진다.`,
    `한 경에 처방을 ${NUM[R.acts - 1]} 놓는다. <b>정격</b>은 장부를 한 칸 채우고 <b>승격</b>은 한 칸 비운다. ${d2 ? '여덟 이름 가운데 네 혈을 고르고' : '판에서 네 혈을 짚고'} <b>진 확정</b>을 눌러야 장부가 움직인다. 단추에 대어 보면 그 처방으로 꺼질 원기가 미리 보인다.`,
    `<b>보</b>한 자리의 사기는 자식 장부의 줄로 밀려나고, <b>사</b>한 자리의 사기는 기운이 하나 빠진다. 솟을 자리에 보하면 못 솟는다.`,
  ];
  const more = id === 'pc' ? `<p>심장으로 건너갈 사기는 심포가 대신 받는다. <b>자식</b>이라고 적힌 사기는 이기는 장부가 아니라 자식 장부로 건너간다.</p>${classic('simpo')}` : id === 'te' ? `<p>삼초 줄에는 건너오는 사기가 없고 솟기만 한다. <b>자식</b>이라고 적힌 사기는 자식 장부로 건너간다.</p>${classic('jeon')}` : id === 'yang' ? `<p>양경은 정혈이 금에서 시작한다. 표의 칸은 오행 차례라서 음경과 정형수경합의 자리가 다르다.</p>${classic('silsil')}` : classic('bosa');
  ov('intro', `<h2>${NIGHT[id].name} <small>${d2 ? '판의 혈 이름을 가린다' : '판에 혈 이름이 적혀 있다'}</small></h2><div class="orgs">${rows.map(m => `<span class="o e${D.mer[m].el}">${FLAG(D.mer[m].el)}${rb(D.mer[m].han, D.mer[m].ko)}</span>`).join('')}</div><ol>${li.map(x => `<li>${x}</li>`).join('')}</ol>${more}
    <div class="row"><button class="big" data-act="enter" data-k="enter">초경을 연다<kbd class="padonly">A</kbd></button><button class="big ghost" data-act="table" data-k="table">처방 표 먼저 보기<kbd class="padonly">+</kbd></button><button class="big ghost" data-act="home" data-k="home">돌아가기<kbd class="padonly">B</kbd></button></div>`);
}
function enter() {
  if (!G.S || G.run) return;
  $('ov').hidden = true; G.ovId = ''; G.run = true; G.peeked = false;
  ST.begin('jinbeop', { mode: G.dan === 2 ? '이름 고르기' : '이름 보고 짚기', name: NIGHT[G.night].name, n: NIGHTS.indexOf(G.night) + 1 });
  bedStart(); turnOpen();
}
// 경이 열린다: 몇째 경인지 그 수만큼 북을 친다(경은 북으로 알렸다)
function turnOpen() {
  const S = G.S; if (!S || S.over) return;
  G.busy = false; G.aim = null; G.tip = null; JU.rush = false;
  G.snap = { S: SJ.clone(S), log: G.log.length, last: G.last };
  $('scrGame').dataset.t = S.turn;
  paint(); desk();
  for (let i = 0; i <= S.turn; i++) { JU.play('drum', { f: 74, g: .55, at: .06 + i * .26, dur: .42 }); JU.feel('drum', { at: .06 + i * .26, k: .8 }); }
  const now = $('hudGyeong').children[S.turn]; if (now) JU.punch(now, { s: 1.3, ms: 340 });
  if (JU.bed.on) JU.bed.bpm = tempo(S);
  if (!G.prac && !G.demo && !db.told && S.turn === 0 && G.night === 'yin') { db.told = true; save(); advise(); }      // 첫 밤의 첫 경에는 무엇부터 할지 한 번 짚어 준다
  focusGo(); sync();
}

// ---------- 그리기 ----------
const area = (r, c) => `grid-row:${r + 2};grid-column:${c + 2}`;
function drawBoard() {
  const S = G.S, el = $('board'), n = S.rows.length;
  el.className = `n${n} d${G.dan}`; el.style.setProperty('--n', n);
  let h = `<span class="corner" style="grid-row:1;grid-column:1">${rb('五輸穴', '오수혈')}</span>`;
  // 한 밤에는 음경만 또는 양경만 나온다 → 칸의 오행마다 정형수경합이 하나로 정해진다. 그래서 머리에 한 번만 적는다(64난: 음경은 井이 木, 양경은 井이 金)
  for (let c = 0; c < 5; c++) { const q = D.pts[S.pt[0][c]].pos; h += `<span class="ch e${c}" style="grid-row:1;grid-column:${c + 2}">${FLAG(c)}${cell(D.el[c], D.elko[c])}<span class="ps">${cell(D.pos[q], D.posko[q])}</span></span>`; }
  h += `<span class="rh" style="grid-row:1;grid-column:7/9">처방</span>`;
  S.rows.forEach((m, r) => {
    h += `<div class="org e${S.el[r]}${Array.from(D.mer[m].han).length > 1 ? ' w2' : ''}" data-org="${r}" style="grid-row:${r + 2};grid-column:1"><span class="onm">${FLAG(S.el[r])}${rb(D.mer[m].han, D.mer[m].ko)}</span><span class="gz"></span></div>`;
    for (let c = 0; c < 5; c++) {
      const i = S.pt[r][c], p = D.pts[i], own = S.main[c] === r;
      h += `<button class="cell e${c}${own ? ' own' : ''}${SJ.wood(S, r, c) ? ' wood' : ''}" data-cell="${r},${c}" data-k="c${r}_${c}" style="${area(r, c)}" disabled aria-label="${D.mer[m].ko}경 ${D.elko[c]}혈${G.dan === 1 ? ' ' + p.ko : ''}">${own ? BANNER(c) : ''}<span class="nm${Array.from(p.han).length > 2 ? ' l3' : ''}">${ptRB(i)}</span></button>`;
    }
    h += [1, -1].map(g => `<button class="rx ${g > 0 ? 'jg' : 'sg'}" data-rx="${r},${g}" data-k="${g > 0 ? 'j' : 's'}${r}" style="grid-row:${r + 2};grid-column:${g > 0 ? 7 : 8}" aria-label="${D.mer[m].ko} ${gName(g)}"><b>${gName(g)}</b><small>${g > 0 ? '▲ 채움' : '▼ 비움'}</small></button>`).join('');
  });
  el.innerHTML = h + '<svg id="threat" aria-hidden="true"></svg><svg id="lines" aria-hidden="true"></svg>';
}
const cellEl = (r, c) => $('board').querySelector(`[data-cell="${r},${c}"]`);
const orgEl = r => $('board').querySelector(`[data-org="${r}"]`);
const tokEl = id => $('board').querySelector(`[data-tok="${id}"]`);
const clamp = v => Math.max(-1, Math.min(1, v));
// 예고: 지금 마음에 둔 처방(G.pre)을 놓고 경을 끝내면 벌어질 일. 규칙의 진짜 판정을 베낀 판에서 그대로 돌린 것이다(SJ.preview).
//   고르는 동안에는 「네 침이 다 맞으면」, 네 침을 다 놓은 뒤에는 실제로 맞은 침으로 셈한다
function view() {
  const A = G.aim, p = G.pre;
  return SJ.preview(G.S, p ? p.r : null, p ? p.g : 0, A && A.taps > 3 ? A.hit : undefined);
}
// 이 줄의 장부가 어떻게 될까. 일이 벌어지는 동안에는 화면에 보인 데까지만(G.shown)
function look(r, P) {
  const S = G.S;
  if (G.shown) { const g = G.shown[r], net = S.foes.reduce((a, f) => a + (f.r === r ? f.kind : 0), 0), v = g + net, to = clamp(v); return { now: g, net, to, loss: Math.abs(v - to), dbl: Math.abs(v - to) ? to : 0 }; }
  const k = (P || view()).rows[r];
  return { now: k.now, net: k.net, to: k.to, loss: k.loss, dbl: k.loss > k.pre ? k.to : k.pre ? k.now : 0 };
}
const LV = { 1: '실', 0: '평', '-1': '허' };
function gauge(r, P) {
  const pre = !G.shown && G.pre && G.pre.r === r ? G.pre.g : 0, k = look(r, P), el = orgEl(r); if (!el) return;
  el.querySelector('.gz').innerHTML = [1, 0, -1].map(v => `<i class="nt v${v}${v === k.now ? ' on' : ''}${v === k.to && k.to !== k.now ? ' to' : ''}${k.loss && v === k.dbl ? ' over' : ''}"><b>${LV[v]}</b>${k.loss && v === k.dbl ? `<em>−${k.loss}</em>` : ''}</i>`).join('')
    + (k.net ? `<u class="ar ${k.net > 0 ? 'up' : 'dn'}">${Array.from({ length: Math.min(3, Math.abs(k.net)) }, () => k.net > 0 ? '▲' : '▼').join('')}</u>` : '');
  el.classList.toggle('risk', k.loss > 0); el.classList.toggle('pre', !!pre);
  el.setAttribute('aria-label', `${mer(r).ko} 지금 ${LV[k.now]}, 경이 끝나면 ${LV[k.to]}${k.loss ? `, 원기 ${k.loss} 잃음` : ''}`);
}
const gauges = P => { const V = P || (G.shown ? null : view()); G.S.rows.forEach((_, r) => gauge(r, V)); };
// 사기 하나 · 솟을 자리 하나
const nextHTML = (r, go) => { const m = mer(SJ.goal(G.S, r, go)); return `<span class="nx${go === 1 ? ' kid' : ''}">${go === 1 ? '<em>자식</em>' : ''}${DOTS}${rb(m.han, m.ko)}</span>`; };
const foeHTML = f => `${FOE(f.kind)}<span class="hp">${f.hp > 1 ? f.hp : ''}</span>${nextHTML(f.r, f.go)}`;
function tokens() {
  const S = G.S, box = $('board'), want = {};
  S.foes.forEach(f => { want[f.id] = { f, mark: false }; }); S.marks.forEach(f => { if (!want[f.id]) want[f.id] = { f, mark: true }; });
  box.querySelectorAll('[data-tok]').forEach(e => { if (!want[e.dataset.tok]) e.remove(); });
  Object.keys(want).forEach(id => {
    const { f, mark } = want[id]; let e = tokEl(id);
    if (!e) { e = document.createElement('span'); e.dataset.tok = id; box.appendChild(e); }
    e.className = `tok ${mark ? 'mark' : 'foe'} ${f.kind < 0 ? 'heo' : 'sil'}`; e.style.gridRow = f.r + 2; e.style.gridColumn = f.c + 2;
    e.innerHTML = mark ? `${CRACK}<span class="hole">${FOE(f.kind)}</span><span class="hp">${f.hp > 1 ? f.hp : ''}</span>` : foeHTML(f);
    e.setAttribute('aria-label', mark ? `${f.kind < 0 ? '허깨비' : '실뭉치'}가 솟을 자리` : f.kind < 0 ? '허깨비' : '실뭉치');
  });
}
function hud() {
  const S = G.S;
  $('hudName').innerHTML = `${NIGHT[G.night].name}<small>${G.dan === 2 ? '이름 고르기' : '이름 보고 짚기'}</small>`;
  $('hudGyeong').innerHTML = GY.map((g, i) => `<span class="gy${i < S.turn ? ' past' : i === S.turn ? ' now' : ''}">${cell(g[0], g[1])}${cell('更', '경')}</span>`).join('');
  $('hudLamps').innerHTML = `<span class="lbl">원기</span>${Array.from({ length: R.lamps }, (_, i) => LAMP(i < S.lamps)).join('')}`;
  $('scrGame').style.setProperty('--t', S.turn);
}
function paint() {
  const S = G.S, A = G.aim, idle = G.run && !G.busy && !A && !S.over;
  const V = G.shown ? null : view();
  hud(); tokens(); gauges(V); fore(V);
  $('board').querySelectorAll('.rx').forEach(b => { const [r, g] = b.dataset.rx.split(',').map(Number); b.disabled = !idle || S.acts <= 0 || !pracRx(r, g); b.classList.toggle('pk', !!G.prac && !b.disabled); b.classList.toggle('pv', !A && !!G.pre && G.pre.r === r && G.pre.g === g); b.classList.toggle('at', !!A && A.r === r && A.g === g); b.classList.toggle('tip', !!G.tip && G.tip.r === r && G.tip.g === g); });
  $('board').classList.toggle('aiming', !!A);
  $('board').querySelectorAll('.cell').forEach(b => {
    const [r, c] = b.dataset.cell.split(',').map(Number), k = A ? A.cs.findIndex(x => x.r === r && x.c === c) : -1, show = A && k >= 0 && (A.guide || A.help);
    b.disabled = !(A && !G.busy && G.dan === 1); b.classList.toggle('row', !!A && A.r === r);
    b.classList.toggle('gd', !!show && !A.hit[k]); b.classList.toggle('gbu', !!show && k < 2); b.classList.toggle('gxi', !!show && k >= 2);
    b.classList.toggle('seen', !!A && k >= 0 && (!!A.hit[k] || !!show)); b.dataset.g = show && !A.hit[k] ? (k < 2 ? '보' : '사') : '';
  });
}
// 이대로 끝내면 무슨 일이 생기나(말로)
function warnHTML() {
  const rows = SJ.preview(G.S).rows, bad = G.S.rows.map((_, r) => [r, rows[r]]).filter(x => x[1].loss > 0);
  if (!bad.length) return '<p class="ok">이대로 끝내도 원기는 안 꺼진다.</p>';
  const more = bad.length > 3 ? ` 밖에 ${NUM[bad.length - 4]}` : '';      // 넷이 넘으면 셋만 적는다. 나머지는 판의 붉은 테로 보인다
  return `<p class="warn">이대로 끝내면 ${bad.slice(0, 3).map(([r, k]) => { const m = mer(r); return `<span class="nb">${rb(m.han, m.ko)} ${k.to > 0 ? rb('實實', '실실') : rb('虛虛', '허허')}</span>`; }).join(', ')}${more}. 원기 ${NUM[Math.min(5, bad.reduce((a, x) => a + x[1].loss, 0) - 1)]}${bad.reduce((a, x) => a + x[1].loss, 0) === 1 ? '가' : '이'} 꺼진다.</p>`;
}
// 처방이 일으킬 길을 판에 그려도 되나: 네 혈이 어차피 보이는 때(연습 · 네 자리를 보여 주는 처방)와 네 침을 다 놓은 뒤.
//   네 자리를 가린 처방은 꺼질 원기만 알려 준다(길을 그리면 보할 혈이 드러난다)
function foreOpen() {
  const A = G.aim, p = G.pre; if (!p) return false;
  if (G.prac || G.demo) return true;
  if (A) return A.guide || A.help || A.taps > 3;
  return needGuide(rxKey(G.S.rows[p.r], p.g) + (G.dan === 2 ? '2' : ''));
}
// 예고 한 줄: 「꺼질 원기 1 → 0 · 다음 경의 사기 3 · 부딪쳐 둘이 사라진다」. 앞의 수는 그냥 끝낼 때, 뒤의 수는 이 처방을 놓고 끝낼 때.
//   책상의 두 줄에 들어가야 해서 벌어질 일은 무거운 것부터 둘까지만 적는다(나머지는 판의 그림에 있다)
function foreHTML(V) {
  const p = G.pre, A = G.aim, V0 = SJ.preview(G.S), W = V || view(), m = mer(p.r), done = !!A && A.taps > 3, bits = [];
  const cnt = f => W.ev.filter(f).length, dead = k => cnt(x => x.t === 'hurt' && x.dead && x.by === k), num = (n, a, b) => { const w = NUM[Math.min(5, n - 1)]; return w + pp(w, a, b); };
  if (done && !A.hit.every(Boolean)) bits.push('헛침이 있어 장부는 안 움직인다');
  else if (foreOpen()) {
    const bump = cnt(x => x.t === 'bump'), push = cnt(x => x.t === 'push'), xie = cnt(x => x.t === 'hurt' && x.by === 'xie'), block = cnt(x => x.t === 'block');
    if (bump) bits.push(dead('bump') ? `부딪쳐 ${num(dead('bump'), '이', '가')} 사라진다` : '부딪쳐 기운이 빠진다');
    if (block) bits.push(`솟을 자리 ${num(block, '을', '를')} 막는다`);
    if (xie) bits.push(dead('xie') === xie ? `사기 ${num(xie, '을', '를')} 뽑는다` : '사기의 기운을 뺀다');
    if (push) bits.push(`사기 ${num(push, '을', '를')} 민다`);
  }
  const next = !W.last && !(G.prac && G.prac.n === 1) ? ` <b class="fv">다음 경의 사기 ${W.next}</b>` : '';
  return `${A ? `<span class="ft">${done ? '이대로 진을 치면' : '정확히 짚으면'}</span> ` : `<span class="fh">${rb(m.han, m.ko)}${rb(gHan(p.g), gName(p.g), p.g > 0 ? 'jg' : 'sg')}</span>`}${foreNum(V0, W)}${next}${bits.length ? `<span class="fw">${bits.slice(0, 2).join(' · ')}</span>` : ''}${!A && G.touch ? '<em class="again">한 번 더 누르면 고른다</em>' : ''}`;
}
const foreNum = (V0, W) => `<b class="fv${W.loss < V0.loss ? ' good' : W.loss > V0.loss ? ' bad' : ''}">꺼질 원기 ${V0.loss} → ${W.loss}</b>`;
// 책상의 한 줄: 침을 놓는 동안에는 지금 할 일, 처방에 마음이 가 있으면 그 처방의 예고, 아니면 힌트가 남긴 말이나 「이대로 끝내면」
function lineHTML(V) {
  const A = G.aim;
  if (A && A.taps < 4) return G.prac ? `<p class="coach" id="coachLine">${coach()}</p>` : `<p class="todo">${A.taps < 2 ? '<b class="bu">보</b>' : '<b class="xi">사</b>'}할 혈${A.taps % 2 ? '을 하나 더' : ' 둘을'} ${G.dan === 1 ? '판에서 짚는다' : '고른다'}</p>`;
  if (G.pre && !G.shown) return `<p class="fore">${foreHTML(V)}</p>`;
  return G.tip ? `<p class="tipline">${G.tip.say}</p>` : warnHTML();
}
function line(V) { const e = $('foreLine'); if (e) e.innerHTML = lineHTML(V); const c = $('coachLine'); if (c && G.prac) c.innerHTML = coach(); }

// ---------- 위협 선과 예고 그림 ----------
// 실선 = 사기가 지금 칠 장부(제 줄의 바닥을 따라 장부 눈금까지). 점선 = 치고 나서 건너갈 자리.
// 처방에 마음이 가 있으면 그 처방이 일으킬 일(밀려남 · 부딪침 · 뽑힘 · 막힘)을 겹쳐 그린다. 그리는 것은 모두 SJ.preview 가 돌려준 것이다
const MK = ['heo', 'sil', 'go', 'mv'].map(k => `<marker id="mk_${k}" class="${k}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="${k === 'mv' ? 3.4 : 5.5}" markerHeight="${k === 'mv' ? 3.4 : 5.5}" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker>`).join('');
const BANG = (x, y, r) => `<path class="bang" d="M${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? r * .45 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L')}z"/>`;
function fore(V) {
  const svg = $('threat'), S = G.S, box = $('board'); if (!svg || !S) return;
  box.querySelectorAll('.tok.dying,.tok.shut,.tok.away').forEach(e => e.classList.remove('dying', 'shut', 'away'));
  const any = box.querySelector('.tok.foe .fo');
  if (!G.run || G.shown || S.over || !V || !any) { svg.innerHTML = ''; return; }
  const b = box.getBoundingClientRect(), rc = e => { const q = e.getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top, w: q.width, h: q.height }; };
  const tk = any.closest('.tok'), c0 = rc(cellEl(+tk.style.gridRow - 2, +tk.style.gridColumn - 2)), f0 = rc(any), dx = f0.x + f0.w / 2 - c0.x, rad = f0.w / 2;
  const seat = (r, c) => { const q = rc(cellEl(r, c)); return { x: q.x + dx, y: q.y + q.h - 4 - rad, foot: q.y + q.h - 2 }; };
  const open = foreOpen(), W = open || !G.pre ? V : SJ.preview(S), n = v => v.toFixed(1), kd = f => f.kind < 0 ? 'heo' : 'sil';
  let h = `<defs>${MK}</defs>`;
  W.foes.forEach(f => { const a = seat(f.r, f.c), o = rc(orgEl(f.r).querySelector('.gz')), y = a.foot - (f.kind > 0 ? 3.5 : 0); h += `<path class="hit ${kd(f)}" data-f="${f.id}" marker-end="url(#mk_${kd(f)})" d="M${n(a.x)} ${n(y)}L${n(o.x + o.w + 7)} ${n(y)}"/>`; });
  // 한 칸보다 멀리 가는 길은 옆으로 휘어서, 같은 칸 줄의 다른 길과 겹치지 않게 한다
  const way = (X, y0, y1, far, side) => far ? `M${n(X)} ${n(y0)}Q${n(X + side * rad * 2.1)} ${n((y0 + y1) / 2)} ${n(X)} ${n(y1)}` : `M${n(X)} ${n(y0)}L${n(X)} ${n(y1)}`;
  W.endEv.forEach(x => { if (x.t !== 'move') return; const a = seat(x.from, x.c), z = seat(x.to, x.c), up = z.y < a.y, X = a.x + rad * .62 + (x.from % 3 - 1) * 4; h += `<path class="go" data-f="${x.id}" marker-end="url(#mk_go)" d="${way(X, a.y, z.y + (up ? rad : -rad) * 1.15, false)}"/><circle class="go" cx="${n(z.x)}" cy="${n(z.y)}" r="${n(rad * .82)}"/>`; });
  if (open) V.ev.forEach(x => {
    const e = x.id !== undefined ? tokEl(x.id) : null;
    if (x.t === 'push' || x.t === 'bump') {
      const a = seat(x.from, x.c), z = seat(x.to, x.c), up = z.y < a.y, X = a.x - rad * .62, d = way(X, a.y, z.y + (up ? rad : -rad) * (x.t === 'bump' ? 1.25 : .35), Math.abs(x.to - x.from) > 1, -1);
      h += `<path class="mv halo" d="${d}"/><path class="mv" data-f="${x.id}" marker-end="url(#mk_mv)" d="${d}"/>`;
      if (x.t === 'bump') h += BANG(X, z.y + (up ? rad : -rad) * 1.25, rad * .62);
      else { if (e) e.classList.add('away'); const f = V.foes.find(q => q.id === x.id); h += `<circle class="ghost ${f ? kd(f) : ''}" cx="${n(z.x)}" cy="${n(z.y)}" r="${n(rad * .9)}"/>`; }
    } else if (x.t === 'hurt') { if (x.dead) { if (e) e.classList.add('dying'); } else { const a = seat(x.r, x.c); h += `<text class="dmg" x="${n(a.x)}" y="${n(a.y - rad - 3)}" text-anchor="middle">−1</text>`; } }
    else if (x.t === 'block' && e) e.classList.add('shut');
  });
  svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`); svg.innerHTML = h;
}
addEventListener('resize', () => { if (G.S && G.run && !G.shown) fore(view()); });

function desk() {
  const S = G.S, A = G.aim, el = $('desk'), P = G.prac;
  if (!A) {
    const L = G.last, moved = !!G.snap && S.acts < G.snap.S.acts;
    el.className = 'idle' + (P ? ' prac' : '');
    el.innerHTML = `<div class="dk now"><h2>${cell(GY[Math.min(4, S.turn)][0], GY[Math.min(4, S.turn)][1])}${cell('更', '경')}<small>${S.acts ? `처방을 <b>${NUM[S.acts - 1]}</b> ${P && S.acts === P.acts ? '' : '더 '}놓을 수 있다` : '처방을 다 놓았다'}</small></h2><div id="foreLine">${lineHTML()}</div>
      <div class="btns"><button class="big${S.acts ? ' ghost' : ''}" id="btnEnd" data-act="end" data-k="end">경 끝내기<kbd class="keyonly">Space</kbd><kbd class="padonly">X</kbd></button><button class="help" data-act="undo" data-k="undo"${G.undo && moved ? '' : ' disabled'}>무르기 ${G.undo}<kbd class="keyonly">U</kbd><kbd class="padonly">Y</kbd></button></div></div>
      <div class="dk last">${P ? `<p class="plab">연습 ${P.n} · ${PRAC[P.n].name}</p><p class="coach" id="coachLine">${coach()}</p><div class="btns"><button class="help" data-act="how" data-k="phow">규칙 보기</button><button class="help" data-act="pskip" data-k="pskip">연습 건너뛰기</button></div>` : L ? rxCard(L.m, L.g, L.hit) : `<p class="empty">줄마다 정격과 승격 가운데 하나를 누른다.</p>${classic('bosa')}`}</div>`;
    return;
  }
  const m = mer(A.r), rx = SJ.rxOf(S, A.r, A.g), show = A.guide || A.help, done = A.taps > 3;
  const slot = k => { const p = A.put[k]; return `<span class="sl${p ? (p.ok ? ' ok' : ' bad') : A.taps === k ? ' at' : ''}">${p ? ptRB(p.pt) : ''}</span>`; };
  el.className = 'aim d' + G.dan + (P ? ' prac' : '');
  el.innerHTML = `<div class="dk now"><h2>${rb(m.han, m.ko)}${rb(gHan(A.g), gName(A.g), A.g > 0 ? 'jg' : 'sg')}${done ? '' : `<small class="fb">정확히 짚으면 ${foreNum(SJ.preview(S), view())}</small>`}</h2><div id="foreLine">${lineHTML()}</div>
    <div class="btns">${done ? `<button class="big" id="btnFire" data-act="fire" data-k="fire">진 확정<kbd class="keyonly">Enter</kbd><kbd class="padonly">X</kbd></button>` : show ? '' : `<button class="help" data-act="shape" data-k="shape">네 자리 보기<kbd class="keyonly">G</kbd><kbd class="padonly">ZR</kbd></button>`}${A.taps ? `<button class="help" data-act="unput" data-k="unput">마지막 입력 취소<kbd class="keyonly">Esc</kbd><kbd class="padonly">B</kbd></button>` : `<button class="help" data-act="drop" data-k="drop">거두기<kbd class="keyonly">Esc</kbd><kbd class="padonly">B</kbd></button>`}</div></div>
    <div class="dk pick"><div class="slots"><span class="grp bu">${cell('補', '보')}${slot(0)}${slot(1)}</span><span class="grp xi">${cell('瀉', '사')}${slot(2)}${slot(3)}</span></div>
    ${G.dan === 2 ? `<div class="tray">${A.tray.map((i, n) => { const done = A.put.some(p => p && p.pt === i), k = rx.p.indexOf(i); return `<button class="name${show && k >= 0 ? (k < 2 ? ' gbu' : ' gxi') : ''}" data-name="${i}" data-k="t${n}"${done || G.busy ? ' disabled' : ''}>${ptRB(i)}<kbd class="keyonly">${n + 1}</kbd></button>`; }).join('')}</div>` : show ? `<div class="shape">${FORM(A.g, [0, 1, 2, 3].map(k => role(S.rows[A.r], A.g, k)))}</div>` : `<p class="empty">${A.g > 0 ? '정격은 어미를 보하고, 나를 이기는 관을 사한다.' : '승격은 나를 이기는 관을 보하고, 자식을 사한다.'}</p>`}</div>`;
}
// 책상 위 한 줄 말(잠깐 떠 있다 사라진다)
function toast(html, cls) { const old = document.querySelector('.toast'); if (old) old.remove(); if (!html) return; const e = document.createElement('div'); e.className = 'toast ' + (cls || '') + (G.aim ? ' in' : ''); e.innerHTML = html; $('field').appendChild(e); JU.enter(e, { y: 10, ms: 160 }); clearTimeout(G.say); G.say = setTimeout(() => e.remove(), 3000); }

// 오음: 木 角(미) · 火 徵(솔) · 土 宮(도) · 金 商(레) · 水 羽(라). 침이 꽂힌 칸의 소리가 난다
const TONE = [4, 5, 2, 3, 6];
const tone = (el, own, o = {}) => { const f = JU.note(TONE[el] + (own ? 0 : 5)); JU.play('pluck', Object.assign({ f, g: .3, dur: .7 }, o)); JU.play('chime', Object.assign({ f, g: .05, dur: .5 }, o)); };

// ---------- 깔린 가락(밤을 지키는 북) ----------
const tempo = S => 60 + 5 * S.turn;
function bedStart() {
  bedStop(); if (JU.fast || !G.S) return;
  const F = JU.SFX;
  JU.bed.start((A, t, i) => {
    const S = G.S; if (!S || !G.run || G.busy) return;
    const b = i % 8, one = 60 / JU.bed.bpm, k = G.aim ? .5 : 1;
    if (b % 4 === 0) F.drum(A, t, { f: 62, g: .14 * k, dur: .5 });
    if (S.turn >= 1 && b % 4 === 2) F.rim(A, t, { g: .05 * k });
    if (S.turn >= 2 && b % 2 === 1) F.wood(A, t + one * .5, { f: 330, g: .035 * k });
    if (S.turn >= 3 && b % 8 === 6) { F.drum(A, t + one * .5, { f: 78, g: .1 * k, dur: .3 }); }
    if (S.turn >= 4 && b % 4 === 3) F.rim(A, t + one * .5, { g: .045 * k });
    if (b === 0) F.pluck(A, t, { f: JU.note(-3), g: .07 * k, dur: 1.4 });
    if (b === 4) F.pluck(A, t, { f: JU.note(-5), g: .06 * k, dur: 1.4 });
  }, tempo(G.S));
}
function bedStop() { JU.bed.stop(); }

// ---------- 처방 고르기 ----------
const ready = () => !!(G.S && G.run && !G.busy && !G.S.over && $('ov').hidden);
const needGuide = fk => db.guide === 'keep' ? true : db.guide === 'bare' ? false : !(db.f[fk] && db.f[fk].g === 0);
function choose(r, g) {
  if (!ready() || G.aim || G.S.acts <= 0 || r >= G.S.rows.length || !pracRx(r, g)) return;
  const S = G.S, m = S.rows[r], key = rxKey(m, g), fk = key + (G.dan === 2 ? '2' : '');
  // first[k] = 그 자리를 처음에 바로 맞혔나 · redo[n] = n번째 침을 헛찌르고 거둔 적이 있나(고쳐 맞혀도 처음 틀린 것은 기록에 남는다)
  G.aim = { r, g, m, key, fk, cs: SJ.cells(S, r, g), hit: [0, 0, 0, 0], first: [1, 1, 1, 1], redo: {}, put: [], taps: 0, guide: G.prac || G.demo ? true : needGuide(fk), help: false, peek: G.peeked, tray: G.dan === 2 ? trayOf(r, g) : null };
  G.kr = r; G.kc = g > 0 ? 0 : 1; G.tip = null; G.pre = { r, g }; if (G.prac) G.prac.seen[r + ',' + g] = 1;
  JU.play('fan', { g: .22 }); JU.play('drum', { f: g > 0 ? 104 : 82, g: .3, dur: .22 }); JU.feel('fan');
  paint(); desk(); JU.enter($('desk').querySelector('.pick'), { y: 10, ms: 150 }); JU.punch(orgEl(r), { s: 1.05, ms: 200 });
  focusGo(); sync();
}
// 이름 고르기의 여덟 이름: 바른 넷 + 다른 격의 두 혈 + 제 경의 안 쓰는 혈 + 남의 본혈
function trayOf(r, g) {
  const S = G.S, rnd = SJ.rng((S.seed ^ (S.turn * 977 + S.acts * 131 + r * 17 + g)) >>> 0), four = SJ.rxOf(S, r, g).p, pool = [], put = i => { if (four.indexOf(i) < 0 && pool.indexOf(i) < 0) pool.push(i); };
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  mix(SJ.rxOf(S, r, -g).p.slice()).forEach(put); mix(S.pt[r].slice()).slice(0, 1).forEach(put); mix(S.main.map((q, e) => S.pt[q][e])).forEach(put); mix([].concat(...S.pt)).forEach(put);
  return mix(four.concat(pool.slice(0, 4)));
}
function drop() {
  const A = G.aim; if (!A || A.taps || G.busy) return;
  G.aim = null; G.pre = null; JU.play('paper', { g: .2 }); JU.feel('tap'); paint(); desk(); focusGo(); sync();
}
function shape() {
  const A = G.aim; if (!A || G.busy || A.guide || A.help) return;
  A.help = true; G.helps++; ST.hint('네 자리 보기'); JU.play('paper', { g: .3 }); JU.feel('page'); paint(); desk(); focusGo(); sync();
}
// 혈 하나를 찌른다. 보 둘을 먼저, 그다음에 사 둘. 짝 안의 차례는 상관없다.
// 네 침을 다 놓아도 바로 나가지 않는다: 판에 그려진 길을 보고 「진 확정」을 눌러야 진이 선다
function stab(pt) {
  const A = G.aim, S = G.S; if (!A || G.busy || !$('ov').hidden || A.taps > 3 || A.put.some(p => p && p.pt === pt)) return;
  const bu = A.taps < 2, k = (bu ? [0, 1] : [2, 3]).find(q => A.cs[q].pt === pt && !A.hit[q]), ok = k !== undefined, [r, c] = S.at[pt], el = cellEl(r, c);
  if (ok && A.redo[A.taps]) A.first[k] = 0;
  A.put[A.taps++] = { pt, ok, bu, k }; A.back = null;
  if (ok) {
    A.hit[k] = 1; tone(c, S.main[c] === r, bu ? {} : { dur: .5 }); JU.play(bu ? 'pop' : 'tick', { f: bu ? 300 : 900, g: .12 }); JU.feel(bu ? 'bu' : 'xi', { on: el });
    needle(el, bu); const m = JU.mid(el); JU.ring(m.x, m.y, bu ? { color: EC[c] === '#f6f1e4' ? GOLD : EC[c], r0: 6, r: 56, life: 340 } : { color: EC[c] === '#f6f1e4' ? GOLD : EC[c], r0: 56, r: 6, life: 340 });
  } else {
    G.miss++; JU.play('thud', { g: .6 }); JU.play('snap', { g: .1 }); JU.feel('bent', { on: el });
    needle(el, bu, true); JU.shake(el, { power: 5, ms: 260 }); toast(whyNot(pt), 'warn');
  }
  if (A.taps === 2 && ok) JU.play('rim', { g: .16, at: .14 });
  if (A.taps > 3) { JU.play('wood', { f: 520, g: .2, at: .1 }); JU.feel('tick'); }
  paint(); desk(); focusGo(); sync();
}
// 마지막에 놓은 침 하나를 거둔다. 헛찌른 침을 거두고 다시 맞혀도 처음에 틀린 것은 기록에 남고, 셋째 별도 안 켜진다
function unput() {
  const A = G.aim; if (!A || G.busy || !A.taps || !$('ov').hidden) return;
  const p = A.put[--A.taps]; A.put.length = A.taps;
  if (p.ok) A.hit[p.k] = 0; else A.redo[A.taps] = 1;
  A.back = p.pt;                                                       // 거둔 그 자리에 손이 가 있는다(바로 다시 놓거나 옮긴다)
  const at = G.S.at[p.pt], pins = cellEl(at[0], at[1]).querySelectorAll('.pin'); if (pins.length) pins[pins.length - 1].remove();
  JU.play('paper', { g: .2 }); JU.feel('tap'); toast(); paint(); desk(); focusGo(); sync();
  if (PD.on) { const e = backEl(); if (e && !e.disabled) PD.set(e, false, true); }
}
// 진 확정: 네 침을 다 놓은 뒤에만
function fire() { const A = G.aim; if (!A || G.busy || A.taps < 4 || !$('ov').hidden) return; resolve(); }
// 왜 아닌가를 짚어 준다
function whyNot(pt) {
  const A = G.aim, S = G.S, n = D.pts[pt].ko, bu = A.taps <= 2, rx = SJ.rxOf(S, A.r, A.g).p, op = SJ.rxOf(S, A.r, -A.g).p, k = rx.indexOf(pt), q = op.indexOf(pt);
  if (k >= 0) return `${n}${pp(n, '은', '는')} ${k < 2 ? '보' : '사'}할 혈이다. 지금은 ${bu ? '보' : '사'}할 차례.`;
  if (q >= 0) return `${n}${pp(n, '은', '는')} ${mer(A.r).ko} ${gName(-A.g)}에서 ${q < 2 ? '보' : '사'}하는 혈이다.`;
  return `${n}${pp(n, '은', '는')} ${D.mer[D.pts[pt].m].ko}경의 ${D.elko[D.pts[pt].el]}혈이다. 이 처방에는 없다.`;
}
// 침이 떨어져 꽂힌다
function needle(el, bu, bent) {
  const e = document.createElement('span'); e.className = 'pin ' + (bu ? 'bu' : 'xi') + (bent ? ' bent' : ''); e.innerHTML = NEEDLE(bu); el.appendChild(e);
  anim(e, [{ transform: 'translate(-50%,-190%) rotate(8deg)', opacity: 0 }, { transform: 'translate(-50%,-4%) rotate(0)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,0) rotate(0)', opacity: 1 }], { duration: 130, easing: 'cubic-bezier(.6,0,.9,.5)' });
  anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: .5 }, { transform: 'scale(.94)', offset: .62 }, { transform: 'scale(1)' }], { duration: 230 });
}

// ---------- 진이 서고 일이 벌어진다 ----------
const at = (r, c) => JU.mid(cellEl(r, c));
// 네 자리를 잇는 선. 본혈 보 → 제 혈 보 → 제 혈 사 → 본혈 사
function lines(cs) {
  const svg = $('lines'), b = $('board').getBoundingClientRect(), p = [0, 1, 3, 2].map(k => at(cs[k].r, cs[k].c)).map(m => [m.x - b.left, m.y - b.top]);
  svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`); svg.innerHTML = `<path class="glow" d="M${p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}"/><path d="M${p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}"/>`;
  svg.querySelectorAll('path').forEach(x => { const n = x.getTotalLength ? x.getTotalLength() : 0; if (n) anim(x, [{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: 260, easing: 'ease-in-out' }); });
  svg.classList.add('on');
}
const unline = () => { const s = $('lines'); if (s) { s.classList.remove('on'); s.innerHTML = ''; } };
async function resolve() {
  // clean = 진이 섰나(네 침이 다 맞음) · got = 처음에 바로 맞힌 자리(거두고 고쳐 맞힌 자리는 빠진다 — 기록에는 틀린 것으로 남는다)
  const S = G.S, A = G.aim, ks = [0, 1, 2, 3], clean = A.hit.every(Boolean), got = ks.map(k => A.hit[k] && A.first[k] ? 1 : 0), pure = got.every(Boolean), free = A.guide, hint = A.help || A.peek;
  G.busy = true; G.pre = null; paint(); desk();
  const said = A.put.map(p => D.pts[p.pt].ko).join(' ');
  if (G.demo) { /* 대신 둔 것은 기록에 안 남긴다. 본 처방은 끝난 뒤 hint() 가 「본 것」으로 적는다 */ }
  else if (free) ST.show(ks.map(k => stKey(A.m, A.g, k)));      // 네 혈을 보여 준 처방(연습은 모두)은 「본 것」으로만 남는다
  else ST.ask({ right: ks.filter(k => got[k]).map(k => stKey(A.m, A.g, k)), wrong: ks.filter(k => !got[k]).map(k => stKey(A.m, A.g, k)), hint, q: `${mer(A.r).ko} ${gName(A.g)}`, a: said });
  if (!G.prac && !G.demo) {
    const f = db.f[A.fk] || (db.f[A.fk] = { n: 0, ok: 0, miss: 0, g: 1 }); f.n++;
    if (pure) { f.g = 0; if (!free && !hint) f.ok++; } else { f.g = 1; f.miss++; }
    save();
  } else if (G.prac) G.prac.used[A.r + ',' + A.g] = 1;
  G.shown = S.g.slice(); const ev = SJ.strike(S, A.r, A.g, A.hit);
  G.log.push({ m: A.m, g: A.g, hit: got, free, hint }); G.last = { m: A.m, g: A.g, hit: got }; G.peeked = false;
  await JU.wait(150); if (G.S !== S) return;
  if (clean) {
    lines(A.cs); ks.forEach(k => { const c = A.cs[k]; JU.play('pluck', { f: JU.note(TONE[c.c] + (k % 2 ? 5 : 0)), g: .16, at: .02 + [0, 1, 3, 2].indexOf(k) * .07 }); });
    await JU.wait(280); if (G.S !== S) return;
    JU.play('stamp', { g: .5 }); JU.play('run', { notes: A.g > 0 ? [2, 5, 7] : [7, 5, 2], inst: 'chime', gap: .06, g: .1, at: .04 }); JU.feel('form'); JU.shake($('board'), { power: 4, ms: 220 });
    await JU.stop(50);
  } else {
    A.cs.forEach((c, k) => { if (!A.hit[k]) { const e = cellEl(c.r, c.c); e.classList.add('miss', 'seen'); e.dataset.g = k < 2 ? '보' : '사'; } });
    JU.play('thud', { g: .35 }); toast(`${mer(A.r).ko} ${gName(A.g)}의 네 침이 다 맞지 않아 장부가 안 움직인다.`, 'warn');
    await JU.wait(900); if (G.S !== S) return;
  }
  await play(ev, S); if (G.S !== S) return;
  await JU.wait(clean ? 260 : 700); if (G.S !== S) return;
  unline(); $('board').querySelectorAll('.pin').forEach(e => { const a = JU.leave(e, { y: -10, ms: 140 }); if (a) a.onfinish = () => e.remove(); else e.remove(); });
  $('board').querySelectorAll('.cell.miss').forEach(e => { e.classList.remove('miss'); e.dataset.g = ''; });
  G.aim = null; G.shown = null; G.busy = false; JU.rush = false;
  if (S.over && !G.demo) return finish();
  paint(); desk(); JU.enter($('desk').querySelector('.last'), { y: 10, ms: 170 });
  focusGo(); sync();
}
// 그 자리에서 새 자리로 미끄러진다
function glide(e, fn, o = {}) {
  if (!e) return; const a = e.getBoundingClientRect(); fn(); const b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
  anim(e, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx * .1}px,${dy * .1}px) scale(1.08)`, offset: .75 }, { transform: 'translate(0,0)' }], { duration: o.ms || 260, easing: o.ease || 'cubic-bezier(.3,0,.3,1)' });
}
const seat = (e, r, c) => { e.style.gridRow = r + 2; e.style.gridColumn = c + 2; };
const pips = (e, n) => { const h = e && e.querySelector('.hp'); if (h) h.textContent = n > 1 ? n : ''; };
// 일어난 일을 차례로 보여 준다. 뒤로 갈수록 빨라진다
async function play(ev, S) {
  let gap = 230, streak = 0;
  const rest = async k => { await JU.wait(gap * (k || 1)); gap = Math.max(110, gap * .93); };
  for (let i = 0; i < ev.length; i++) {
    const x = ev[i], e = x.id !== undefined ? tokEl(x.id) : null; if (G.S !== S) return;
    if (x.t === 'block') {
      const m = at(x.r, x.c); JU.play('wood', { f: 420, g: .4 }); JU.play('stamp', { g: .3 }); JU.feel('rim', { on: m.x }); JU.ring(m.x, m.y, { color: GOLD, r: 46 }); JU.float(m.x, m.y - 10, '못 솟는다');
      const a = JU.leave(e, { y: 16, ms: 200 }); if (a) a.onfinish = () => e.remove(); else if (e) e.remove(); await rest();
    } else if (x.t === 'push') {
      JU.play('whoosh', { g: .32, dur: .18, up: true }); JU.play('slide', { g: .28 }); JU.feel('push', { on: e }); glide(e, () => seat(e, x.to, x.c), { ms: 240 }); const nx = e && e.querySelector('.nx'); if (nx) nx.outerHTML = nextHTML(x.to, x.go); gauges(); await rest();
    } else if (x.t === 'bump') {
      const o = tokEl(x.other), a = JU.mid(e), b = o ? JU.mid(o) : a;
      anim(e, [{ transform: 'translate(0,0)' }, { transform: `translate(${(b.x - a.x) * .6}px,${(b.y - a.y) * .6}px)`, offset: .45, easing: 'ease-in' }, { transform: 'translate(0,0)' }], { duration: 260 });
      await JU.wait(110); JU.play('thud', { g: .55 }); JU.play('clack', { g: .3, f: 700 }); JU.feel('bump', { on: (a.x + b.x) / 2 }); JU.shake(o, { power: 7, ms: 240 }); JU.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { n: 10, colors: [GOLD, '#fff', INK], speed: 260, life: 360, size: 3 }); await rest(.6);
    } else if (x.t === 'hurt') {
      const ghost = e && e.classList.contains('heo'), m = e ? JU.mid(e) : at(x.r, x.c); pips(e, x.hp);
      if (x.by === 'xie') { JU.ring(m.x, m.y, { color: ghost ? HEO : SIL, r0: 50, r: 8, life: 300 }); }
      if (x.dead) {
        streak++; JU.play(ghost ? 'fan' : 'snap', { g: .34 }); JU.play('chime', { f: JU.note(6 + streak * 2), g: .14, dur: .5 }); JU.feel(ghost ? 'fan' : 'snap', { k: .8, on: m.x });
        JU.burst(m.x, m.y, ghost ? { n: 12, colors: ['#dfe7f5', '#a9bbdc', '#fff'], speed: 190, grav: -260, life: 620, size: 4 } : { n: 18, colors: [SIL, '#c14b73', '#5b132d'], speed: 340, life: 560, size: 4, shape: 'shard' });
        const a = e && JU.leave(e, { y: ghost ? -34 : 6, rot: ghost ? 0 : 40, ms: 220 }); if (a) a.onfinish = () => e.remove(); else if (e) e.remove(); gauges(); await rest();
      } else { JU.play('tick', { f: JU.note(3), g: .16 }); JU.feel('tap', { on: m.x }); if (e) JU.punch(e, { s: .8, ms: 220 }); await rest(.7); }
    } else if (x.t === 'tilt') await tilt(x, S);
    else if (x.t === 'hit') {
      const heavy = x.ids.some(id => { const q = tokEl(id); return q && q.classList.contains('sil'); });
      x.ids.forEach(id => { const q = tokEl(id); if (!q) return; const a = JU.mid(q), b = JU.mid(orgEl(x.r)); anim(q, [{ transform: 'translate(0,0)' }, { transform: 'translate(14%,0) scale(.96)', offset: .25 }, { transform: `translate(${(b.x - a.x) * .8}px,0) scale(1.1)`, offset: .6, easing: 'ease-in' }, { transform: 'translate(0,0)' }], { duration: 420 }); });
      JU.play('whoosh', { g: .16, dur: .2 }); await JU.wait(240); if (G.S !== S) return;
      if (heavy) { JU.play('drum', { f: 92, g: .62, dur: .3 }); JU.feel('silHit', { on: orgEl(x.r) }); } else { JU.play('fan', { g: .5 }); JU.play('whoosh', { g: .36, dur: .24 }); JU.feel('heoHit', { on: orgEl(x.r) }); }
      JU.shake(orgEl(x.r), { power: heavy ? 7 : 4, ms: 240 });
      if (!x.net) JU.float(JU.mid(orgEl(x.r)).x, JU.mid(orgEl(x.r)).y, '허와 실이 맞비긴다');
    } else if (x.t === 'move' || x.t === 'stay') {
      const all = []; while (i < ev.length && (ev[i].t === 'move' || ev[i].t === 'stay')) all.push(ev[i++]); i--;
      JU.play('brush', { g: .3 }); JU.play('slide', { g: .14, at: .05 }); JU.feel('slide');
      all.forEach(y => { const q = tokEl(y.id); if (q && y.t === 'move') glide(q, () => seat(q, y.to, y.c), { ms: 380 }); else if (q) JU.shake(q, { power: 3, ms: 200 }); });
      await JU.wait(420);
    } else if (x.t === 'rise' || x.t === 'merge') {
      const all = []; while (i < ev.length && (ev[i].t === 'rise' || ev[i].t === 'merge')) all.push(ev[i++]); i--;
      if (G.S !== S) return; tokens(); gauges();
      all.forEach((y, n) => { const q = tokEl(y.id); JU.play('pop', { f: 210 + n * 40, g: .26, at: n * .07 }); JU.feel('tap', { at: n * .07, on: q }); JU.enter(q, { y: 22, ms: 240, s: .6, delay: n * 70 }); });
      await JU.wait(300 + all.length * 60);
    }
  }
}
// 장부가 한 칸 기운다. 빈 데가 더 비거나 찬 데가 더 차면 원기가 꺼진다
async function tilt(x, S) {
  const el = orgEl(x.r), gz = el.querySelector('.gz'), m = JU.mid(gz); if (G.shown) G.shown[x.r] = x.to;
  gz.querySelectorAll('.nt').forEach(n => { n.classList.toggle('on', n.classList.contains('v' + x.to)); n.classList.remove('to', 'over'); const m = n.querySelector('em'); if (m) m.remove(); }); const ar = gz.querySelector('.ar'); if (ar) ar.remove();
  if (x.to !== x.from) { JU.play('run', { notes: x.to > x.from ? [3, 5] : [5, 3], inst: 'pluck', gap: .08, g: .2 }); JU.feel('gauge', { on: gz }); JU.punch(gz.querySelector('.on'), { s: 1.25, ms: 240 }); }
  if (x.loss) {
    const w = x.d > 0 ? ['實實', '실실'] : ['虛虛', '허허'];
    await JU.wait(120); if (G.S !== S) return;
    JU.play('kkwaeng', { g: .16 }); JU.play('thud', { g: .8, at: .02 }); JU.play('whoosh', { g: .2, dur: .4, at: .1 }); JU.feel('dark');
    JU.flash('#0b1024', { a: .42, ms: 380 }); JU.shake($('field'), { power: 9, ms: 320 }); JU.float(m.x, m.y, `${rb(w[0], w[1])} 원기 −${x.loss}`, { cls: 'bad', ms: 1300 });
    const lamps = $('hudLamps').querySelectorAll('.lp'); for (let i = x.lamps; i < x.lamps + x.loss; i++) if (lamps[i]) { lamps[i].classList.add('off'); JU.punch(lamps[i], { s: 1.6, ms: 340 }); }
    await JU.stop(80); await JU.wait(420);
  } else await JU.wait(200);
}

// ---------- 경 끝내기 · 무르기 ----------
async function endTurn() {
  if (!ready() || G.aim) return;
  const S = G.S; G.busy = true; G.tip = null; G.pre = null; toast(); paint();
  JU.play('gong', { f: 196, g: .16, dur: 1 }); JU.feel('rim');
  G.shown = S.g.slice(); const ev = SJ.end(S), next = S.marks;
  if (!S.over) S.marks = [];                                           // 새로 솟을 자리는 앞의 일이 다 끝난 뒤에 보인다
  await play(ev, S); if (G.S !== S) return;
  S.marks = next; G.shown = null;
  if (S.over && !G.prac && !G.demo) return finish();
  await JU.wait(120); if (G.S !== S) return;
  if (G.demo) { if (S.over || G.prac) { G.busy = false; paint(); desk(); } else turnOpen(); return; }
  if (G.prac) return pracEnd();
  turnOpen();
}
function undo() {
  if (!ready() || G.aim || !G.undo || !G.snap || G.S.acts >= G.snap.S.acts) return;
  G.undo--; if (G.prac) G.prac.used = {}; G.S = SJ.clone(G.snap.S); G.snap = { S: SJ.clone(G.S), log: G.snap.log, last: G.snap.last }; G.log.length = G.snap.log; G.last = G.snap.last; G.tip = null; G.pre = null;
  JU.play('paper', { g: .3 }); JU.play('run', { notes: [7, 5, 3], inst: 'pluck', gap: .06, g: .12 }); JU.feel('page');
  paint(); desk(); toast('이번 경의 처음으로 되돌렸다.'); focusGo(); sync();
}
// 한마디: 남은 경을 다 내다보고 지금 놓을 처방 하나를 까닭과 함께. 첫 밤의 첫 경에 거저 주고(advise), 힌트를 본 뒤에도 판에 남겨 둔다(hint.js)
function tipOf(S, free) {
  const mv = SJ.best(S, 8).path[0][0]; if (!mv) return null;
  const [r, g] = mv, m = D.mer[S.rows[r]], V0 = SJ.preview(S), V1 = SJ.preview(S, r, g), a = V0.rows[r], b = V1.rows[r], ev = V1.ev, n = k => ev.filter(x => x.t === k).length, why = [];
  if (a.loss > b.loss) why.push(`${m.ko}${pp(m.ko, '이', '가')} ${a.to > 0 ? '찬 데서 더 차려' : '빈 데서 더 비려'} 한다`);
  else if (V0.loss > V1.loss) why.push(`이대로 끝내면 꺼질 원기를 ${V0.loss}에서 ${V1.loss}까지 줄인다`);
  if (n('push') + n('bump')) why.push(`보하는 자리에 선 사기를 민다`); if (ev.some(x => x.t === 'hurt' && x.by === 'xie')) why.push('사하는 자리에 선 사기의 기운을 뺀다'); if (n('block')) why.push('솟을 자리를 막는다');
  if (!why.length) why.push(g > 0 ? '비어 가는 장부를 미리 채운다' : '차오르는 장부를 미리 비운다');
  return { r, g, say: `<b>${free ? '먼저 이렇게 해 보자' : '힌트대로 놓아 보자'}: ${rb(m.han, m.ko)}${rb(gHan(g), gName(g), g > 0 ? 'jg' : 'sg')}</b> ${(free ? why : why.slice(0, 2)).join('. ')}.` };
}
function advise() {
  if (!ready() || G.aim || G.S.acts <= 0 || G.prac) return;
  const t = tipOf(G.S, true); if (!t) return;
  G.tip = t; G.kr = t.r; G.kc = t.g > 0 ? 0 : 1;
  JU.play('bell', { g: .1 }); JU.feel('bell'); paint(); desk(); JU.punch($('board').querySelector('.rx.tip'), { s: 1.14, ms: 300 }); focusGo(); sync();
}

// ---------- 끝 ----------
const DAWN = '<svg viewBox="0 0 420 120" aria-hidden="true"><circle class="sun" cx="210" cy="84" r="42"/><g class="ray"><path d="M210 30V10M165 44l-13-16M255 44l13-16M136 78l-22-9M284 78l22-9"/></g><path class="hill" d="M0 96c50-26 90-26 130-6 26-22 54-22 80 0 30-24 62-22 90 2 34-20 78-22 120 4v24H0z"/></svg>';
const NIGHTFALL = '<svg viewBox="0 0 420 120" aria-hidden="true"><circle class="moon" cx="300" cy="38" r="20"/><circle class="shade" cx="309" cy="33" r="18"/><path class="hill" d="M0 96c50-26 90-26 130-6 26-22 54-22 80 0 30-24 62-22 90 2 34-20 78-22 120 4v24H0z"/></svg>';
async function finish() {
  const S = G.S; if (!S || G.ended) return;
  G.ended = true; G.run = false; G.busy = true; G.aim = null; JU.rush = false; bedStop(); toast(); paint();
  const win = S.over === 'win', clean = !G.miss && !G.helps, st = SJ.stars(S, clean), k = G.night + G.dan, b = db.best[k] || (db.best[k] = { runs: 0, wins: 0, stars: [false, false, false] });
  b.runs++; if (win) b.wins++; b.stars = b.stars.map((v, i) => v || st[i]); save(); ST.end(win ? 'clear' : 'loss', { points: S.lamps });
  if (win) { $('scrGame').dataset.t = '5'; JU.play('gong', { g: .42 }); JU.play('gong', { g: .36, at: .42 }); JU.play('gong', { g: .3, at: .84 }); JU.play('run', { notes: [2, 5, 7, 9, 10, 12], at: 1.1, gap: .09 }); JU.feel('dawn'); await JU.wait(900); }
  else { JU.play('drum', { f: 52, g: .8, dur: .9 }); JU.play('whoosh', { g: .3, dur: .8 }); JU.feel('lose'); JU.flash('#0b1024', { a: .8, ms: 900 }); await JU.wait(700); }
  if (G.S !== S) return;
  const seen = {}, miss = G.log.filter(l => { const id = l.m + l.g; if (l.hit.every(Boolean) || seen[id]) return false; seen[id] = 1; return true; });
  const free = G.log.filter(l => !l.free && !l.hint), right = free.filter(l => l.hit.every(Boolean)).length;
  ov('end', `<div class="sky${win ? '' : ' no'}">${win ? DAWN : NIGHTFALL}${win ? classic('jeonggi') : classic('silsil')}</div>
    <h2>${win ? '날이 샜다' : `${GY[Math.min(4, S.turn)][1]}경에 원기가 다 꺼졌다`}</h2>
    <div class="stars">${[['다섯 경을 버팀', st[0]], ['원기를 하나도 안 잃음', st[1]], ['헛침도 도움도 없음', st[2]]].map(([t, on], i) => `<span class="st${on ? ' on' : ''}" data-i="${i}">${STAR(on)}<small>${t}</small></span>`).join('')}</div>
    <p class="sum">안 보고 놓은 처방 ${free.length} 가운데 네 침이 다 맞은 것 ${right} · 물리친 사기 ${S.kills} · 막은 솟을 자리 ${S.blocked}</p>
    ${miss.length ? `<h3>헛찌른 처방</h3><div class="cards">${miss.map(l => rxCard(l.m, l.g, l.hit)).join('')}</div>` : ''}
    ${!win && S.path ? `<h3>이 밤을 버티는 길 하나</h3><ol class="way">${S.path.map((mv, i) => `<li><b>${GY[i][1]}경</b> ${mv.length ? mv.map(([r, g]) => `${mer(r).ko} ${gName(g)}`).join(', ') : '그냥 넘김'}</li>`).join('')}</ol>` : ''}
    <div class="row"><button class="big" data-act="again" data-k="again">${win ? '새 밤 한 번 더' : '새 밤으로'}</button><button class="big ghost" data-act="same" data-k="same">같은 밤 다시</button><button class="big ghost" data-act="home" data-k="home">밤 고르기</button></div>`);
  const ss = Array.from($('ovBody').querySelectorAll('.st'));
  for (let i = 0; i < 3; i++) { if (!st[i]) continue; await JU.wait(260); if (G.S !== S || G.ovId !== 'end') return; JU.play('stamp', { g: .4 }); JU.play('chime', { f: JU.note(7 + i * 2), g: .2 }); JU.feel('stamp', { k: .6 }); JU.slam(ss[i].querySelector('.star'), { ms: 170, rot: 0, rot0: -30, from: 2.2 }); const m = JU.mid(ss[i].querySelector('.star')); JU.burst(m.x, m.y, { n: 12, colors: ['#ffd873', '#e9a53a', '#fff3c9'], speed: 280, life: 480 }); }
  G.busy = false; sync();
}

// ---------- 연습의 끝 ----------
// 연습은 한 경으로 끝난다. 연습 1 은 두 처방의 결과를 나란히 놓고 하나를 묻는다. 적힌 수는 모두 처음 판(S0)에서 규칙으로 다시 셈한 것이다
function pracEnd() {
  const S = G.S, P = G.prac; if (!S || !P) return;
  G.run = false; G.busy = false; G.aim = null; G.pre = null; bedStop(); toast(); paint();
  P.good = S.lost === 0 && (P.n === 1 || S.blocked > 0);
  ST.end(P.good ? 'clear' : 'loss', { points: S.lamps });
  if (P.good && db.pdone < P.n) { db.pdone = P.n; save(); }
  if (P.good) { JU.play('gong', { g: .3 }); JU.play('run', { notes: [2, 5, 7, 9], at: .2, gap: .08 }); JU.feel('stamp'); } else { JU.play('drum', { f: 60, g: .5, dur: .6 }); JU.feel('dark'); }
  pracOv();
}
// 처방이 일으킨 일을 짧은 말로(끝 창의 칸에 적는다)
function didHTML(V, mv) {
  const cnt = f => V.ev.filter(f).length, dead = k => cnt(x => x.t === 'hurt' && x.dead && x.by === k), num = (n, a, b) => { const w = NUM[Math.min(5, n - 1)]; return w + pp(w, a, b); }, out = [];
  if (!mv) return '남은 사기가 그대로 장부를 친다.';
  const push = cnt(x => x.t === 'push'), bump = cnt(x => x.t === 'bump'), xie = dead('xie'), block = cnt(x => x.t === 'block'), m = mer(mv[0]);
  if (push) out.push(`사기 ${num(push, '이', '가')} 자식 장부의 줄로 밀려난다`);
  if (bump) out.push(dead('bump') ? `밀려난 사기가 앞의 사기와 부딪쳐 ${num(dead('bump'), '이', '가')} 사라진다` : '밀려난 사기가 앞의 사기와 부딪친다');
  if (xie) out.push(`사기 ${num(xie, '을', '를')} 뽑는다`);
  if (block) out.push(`솟을 자리 ${num(block, '을', '를')} 막는다`);
  out.push(`${m.ko}${pp(m.ko, '을', '를')} 한 칸 ${mv[1] > 0 ? '채운다' : '비운다'}`);
  return out.join('. ') + '.';
}
function pracOv() {
  const P = G.prac, S = G.S, n = P.n, rxn = ([r, g]) => `${rb(mer(r).han, mer(r).ko)}${rb(gHan(g), gName(g), g > 0 ? 'jg' : 'sg')}`;
  const again = `<button class="big ghost" data-act="pagain" data-k="pagain">이 연습 다시</button>`, home = `<button class="big ghost" data-act="home" data-k="home">밤 고르기</button>`;
  if (!P.good) return ov('prac', `<h2>${S.lost ? '등불이 꺼졌다' : '솟을 자리를 못 막았다'}</h2><p>${S.lost ? '경이 끝날 때 빈 장부가 더 비거나 찬 장부가 더 차면 원기가 꺼진다. 처방에 대어 보고 「꺼질 원기」가 0이 되는 쪽을 고르자.' : '등불은 지켰지만 금이 간 바닥에서 새 사기가 솟았다. 보하는 침이 그 바닥에 닿는 처방을 찾아보자.'}</p><div class="row"><button class="big" data-act="pagain" data-k="pagain">다시 해 본다</button>${home}</div>`);
  if (n === 1) {
    const V = [SJ.preview(P.S0), SJ.preview(P.S0, P.rx[0][0], P.rx[0][1]), SJ.preview(P.S0, P.rx[1][0], P.rx[1][1])], best = V[1].next <= V[2].next ? 1 : 2, mine = S.foes.length;
    const col = (t, v, k) => `<div class="pc${P.ans && k === best ? ' best' : ''}"><h3>${t}</h3><p class="pn"><span>꺼지는 원기</span><b>${v.loss}</b></p><p class="pn"><span>다음 경의 사기</span><b>${P.ans ? v.next : '?'}</b></p><p class="pw">${didHTML(v, k ? P.rx[k - 1] : null)}</p></div>`;
    const b = P.rx[best - 1], LR = S.rows[b[0]];
    return ov('prac', `<h2>등불 셋을 지켰다</h2>
      <p class="pq"><b>${rxn(P.rx[0])}도 ${rxn(P.rx[1])}도 등불 셋을 지킨다. 어느 쪽이 다음 경에 더 유리할까?</b></p>
      <div class="pcs">${col('그냥 끝내기', V[0], 0)}${col(rxn(P.rx[0]), V[1], 1)}${col(rxn(P.rx[1]), V[2], 2)}</div>
      ${!P.ans ? `<div class="row">${[1, 2].map(k => `<button class="big" data-act="pq" data-v="${k}" data-k="pq${k}">${mer(P.rx[k - 1][0]).ko} ${gName(P.rx[k - 1][1])}</button>`).join('')}</div>`
        : `<p class="pv ${P.ans === best ? 'yes' : 'no'}"><b>${P.ans === best ? '맞다.' : '아니다.'}</b> ${rxn(b)} 쪽이다. 사기 둘이 서로 부딪쳐 사라져서 다음 경에 ${NUM[V[best].next - 1]}만 남는다. 다른 쪽은 밀어내기만 해서 ${NUM[V[3 - best].next - 1]}${pp(NUM[V[3 - best].next - 1], '이', '가')} 그대로 남는다. 방금 놓은 처방으로는 ${NUM[Math.max(0, mine - 1)]}${pp(NUM[Math.max(0, mine - 1)], '이', '가')} 남았다.</p>
        ${rxCard(LR, b[1], null, { bare: true })}
        <p class="pnote"><b>놀이의 규칙</b> ${annot('보한 자리에 선 사기는 그 줄 장부의 자식 장부 줄로 밀려난다. 經渠는 肺의 줄이라, 거기 선 허깨비가 肺의 자식인 腎의 줄로 밀려나 거기 있던 허깨비와 부딪쳤다.')}</p>
        <p class="pnote"><b>혈을 고르는 원리</b> ${annot('肝은 木이다. 승격은 나를 이기는 金을 보하고(經渠 · 中封) 내 자식인 火를 사한다(少府 · 行間). 사기가 밀려나는 쪽과 혈을 고르는 까닭은 서로 다른 이야기다.')}</p>
        <div class="row"><button class="big" data-act="pnext" data-k="pnext">다음 연습: 두 수</button>${again}${home}</div>`}`);
  }
  ov('prac', `<h2>두 수로 등불을 지키고 솟을 자리를 막았다</h2>
    <p>${annot('腎 승격은 실뭉치 하나를 뽑고 腎을 한 칸 비워서, 찬 데가 더 차는 일을 막았다. 心 정격은 보하는 침이 금이 간 바닥에 닿아 새 사기가 못 솟았다.')}</p>
    <p>진짜 밤은 다섯 경이다. 경마다 두 수를 놓고, 처방에 대어 보고 고르는 법은 같다. 한 번 바르게 놓은 처방은 다음부터 네 혈을 가리니, 그때는 외운 대로 짚는다.</p>
    <div class="row"><button class="big" data-act="pgo" data-k="pgo">음경의 밤을 연다</button>${again}${home}</div>`);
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
  if ($('ov').hidden || G.ovId === 'end' || G.ovId === 'intro' || G.ovId === 'prac') return;      // 밤의 시작 · 끝 창과 연습의 끝 창은 제 단추로만 닫힌다
  $('ov').hidden = true; G.ovId = ''; JU.play('paper', { g: .18 });
  const f = G.ovDone; G.ovDone = null; if (f) f(); else focusGo();
  sync();
}
// 처방 표: 경마다 정격 · 승격 한 장씩. 위에 두 모양을 그려 둔다
function tableBody(id, warn) {
  const rows = SJ.NIGHTS.find(x => x.id === (id === 'yang' ? 'te' : 'pc')).rows;
  return `<h2>처방 표 <small>정격은 열두 경이 모두 한 모양, 승격도 열두 경이 모두 한 모양이다</small></h2>
    ${warn ? '<p class="fine red">처방 표를 폈다. 다음 처방은 도움을 받은 것으로 적힌다.</p>' : ''}
    <div class="two"><div>${FORM(1, ['어미의 본혈', '제 경의 어미혈', '관의 본혈', '제 경의 관혈'])}<p>${rb('正格', '정격', 'jg')} 어미를 보하고, 나를 이기는 관을 사한다.</p></div><div>${FORM(-1, ['관의 본혈', '제 경의 관혈', '자식의 본혈', '제 경의 자식혈'])}<p>${rb('勝格', '승격', 'sg')} 관을 보하고, 자식을 사한다.</p></div></div>
    <div class="tabs">${[['yin', '음경'], ['yang', '양경']].map(t => `<button data-tab="${t[0]}" data-k="tab${t[0]}" class="${t[0] === id ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
    <div class="cards">${rows.map(m => rxCard(m, 1) + rxCard(m, -1)).join('')}</div>
    <div class="row"><button class="big" data-act="close" data-k="close">덮기<kbd class="padonly">B</kbd></button></div>`;
}
function openTable() {
  const back = G.ovId === 'intro' && !$('ov').hidden ? intro : null;
  if ((!$('ov').hidden && !back) || G.busy) return;
  let warn = false;
  if (G.run && !back) { if (!G.peeked && !(G.aim && G.aim.peek)) { G.helps++; ST.hint('처방 표'); } if (G.aim) { if (!G.aim.guide) G.aim.peek = true; } else G.peeked = true; warn = true; }
  JU.play('paper', { g: .3, dur: .16 }); JU.feel('page'); G.warn = warn;
  const id = G.S && D.mer[G.S.rows[0]].yy ? 'yang' : 'yin'; ov('table', tableBody(id, warn), back); G.tab = id;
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
      <li><b>판</b>은 오수혈 표다. 줄은 경, 칸은 혈의 오행이고 둘 다 목화토금수 차례다. 깃발이 선 칸이 그 경의 본혈이다.</li>
      <li><b class="heo">허깨비</b>는 제 줄의 장부를 한 칸 비우고 <b class="sil">실뭉치</b>는 한 칸 채운다. 한 줄에 함께 있으면 맞비긴다. 장부 옆의 ▲ ▼ 가 경이 끝날 때 벌어질 일이다.</li>
      <li>빈 장부가 더 비거나 찬 장부가 더 차면 <b>원기</b>가 하나 꺼진다. ${R.lamps}개가 다 꺼지면 진다.${classic('silsil')}</li>
      <li>한 경에 <b>처방 ${NUM[R.acts - 1]}</b>. 정격은 장부를 한 칸 채우고 승격은 한 칸 비운다. 보할 혈 둘을 먼저, 사할 혈 둘을 나중에 찌른다. 네 침을 다 놓으면 그 처방이 일으킬 길이 판에 그려지고, <b>진 확정</b>을 눌러야 진이 선다. 그 전에는 <b>마지막 입력 취소</b>로 침을 하나씩 거둘 수 있다. 헛찌른 채 확정하면 장부가 안 움직인다.${classic('bosa')}</li>
      <li><b>보</b>한 자리의 사기는 자식 장부의 줄로 밀려난다. 앞이 막혀 있으면 부딪쳐 둘 다 기운이 하나 빠진다. <b>사</b>한 자리의 사기는 기운이 하나 빠진다. 머리만 내민 자리에 보하면 못 솟는다.</li>
      <li>경이 끝나면 사기가 치고, 저마다 적힌 장부로 건너간다. 거의 다 제가 이기는 장부로 간다. 사기에서 장부로 뻗은 <b>실선</b>은 지금 칠 장부, <b>점선</b>은 치고 나서 건너갈 자리다. <b>금이 간 바닥</b>에서는 다음 경에 새 사기가 솟는다.${classic('jeon')}</li>
      <li>정격 · 승격 단추에 대면(손가락으로는 한 번 누르면) 그 처방을 놓고 경을 끝낼 때 <b>꺼질 원기</b>가 책상에 적힌다. 대어 보는 데는 침이 안 든다. 네 혈을 가린 처방은 수만 알려 주고, 길은 네 침을 다 놓은 뒤에 그려진다.</li>
      <li>풀이 난 칸은 정격 · 승격에 안 쓰는 혈이다. 거기 선 사기에는 침이 안 닿는다.</li>
    </ol>
    <p><b>네 자리의 모양은 둘뿐이다.</b> 정격은 어미 줄과 관 줄, 승격은 관 줄과 자식 줄을 쓴다. 표의 끝과 끝이 이어진다고 보면 열두 경이 모두 같은 모양이다.</p>
    <p><b>어떻게 두는지 모르겠으면 「힌트」를 누른다.</b> 지금 판을 베껴서 한 경을 대신 두어 보이고, 무엇을 왜 하는지 밑에 적는다. 다 보면 하던 자리로 돌아온다.</p>
    <p class="fine">도움: <b>힌트</b> · <b>네 자리 보기</b>는 그 처방의 네 혈을 보여 준다 · <b>처방 표</b>. 도움을 받거나 한 번이라도 헛찌르면(거두고 고쳐 맞혀도) 셋째 별이 안 켜진다. <b>무르기</b>는 하룻밤에 ${R.undo}번, 이번 경의 처음으로 되돌린다.</p>
    <p class="fine">글쇠: 화살표와 <b>Enter</b> · 숫자는 줄 · <b>D</b> 정격 · <b>F</b> 승격 · <b>Space</b> 경 끝내기 · <b>Enter</b> 진 확정 · <b>U</b> 무르기 · <b>E</b> 힌트 · <b>G</b> 네 자리 보기 · <b>R</b> 처방 표 · <b>Esc</b> 거두기(침을 놓은 뒤에는 마지막 침 취소) · <b>M</b> 소리.</p>
    <p class="fine padonly">컨트롤러: 방향 단추로 줄을 고르고 <b>L</b> 정격 · <b>R</b> 승격 · <b>A</b> 찌르기 · <b>B</b> 거두기(침을 놓은 뒤에는 마지막 침 취소) · <b>X</b> 경 끝내기(네 침을 놓은 뒤에는 진 확정) · <b>Y</b> 무르기 · <b>ZL</b> 힌트 · <b>ZR</b> 네 자리 보기 · <b>+</b> 처방 표 · <b>−</b> 놀이법.</p>
    <div class="row"><button class="big" data-act="close" data-k="close">알겠다<kbd class="padonly">B</kbd></button><button class="pill" data-act="sound" data-k="snd">${db.sound ? '소리 켬' : '소리 끔'}</button></div>`);
}
function openQuit() {
  if (!$('ov').hidden || G.busy) return;
  ov('quit', `<h2>여기서 돌아갈까</h2><p>${G.prac ? '연습은 처음 화면에서 언제든 다시 할 수 있다.' : '돌아가면 이 밤은 버틴 것으로 남지 않는다.'}</p><div class="row"><button class="big" data-act="close" data-k="close">계속한다</button><button class="big ghost" data-act="home" data-k="home">돌아간다</button></div>`);
}

// ---------- 누르기 ----------
const ACT = {
  how: openHow, table: openTable, quit: openQuit, close: ovClose, enter, end: endTurn, undo, hint, shape, drop, unput, fire,
  pq(t) { if (!G.prac || G.prac.ans) return; G.prac.ans = +t.dataset.v; JU.play('stamp', { g: .3 }); JU.feel('stamp', { k: .5 }); pracOv(); },
  pnext() { practice(2); }, pagain() { practice(G.prac ? G.prac.n : 1); }, pskip() { title(); },
  pgo() { $('ov').hidden = true; G.ovId = ''; start('yin', 1); },
  sound() { db.sound = !db.sound; JU.muted = !db.sound; save(); setOpts(); if (db.sound) { JU.unlock(); JU.play('wood'); } if (G.S && G.run) bedStart(); },
  buzz() { db.buzz = !db.buzz; JU.still = !db.buzz; save(); setOpts(); JU.feel('press'); },
  dual() { DS.go(); },
  swap() { db.aBelow = !db.aBelow; save(); PD.note(); },
  guide() { db.guide = GUIDES[(GUIDES.indexOf(db.guide) + 1) % 3]; save(); setOpts(); JU.play('tick', { f: JU.note(6 + GUIDES.indexOf(db.guide) * 2), g: .16 }); JU.feel('tap'); },
  again() { $('ov').hidden = true; G.ovId = ''; start(G.night, G.dan, (G.seed * 31 + 7) >>> 0); },
  same() { $('ov').hidden = true; G.ovId = ''; start(G.night, G.dan, G.seed); },
  home() { title(); },
};
// 정격 · 승격 단추에 마음이 가 있으면(가리키거나 짚으면) 그 줄의 장부가 어떻게 될지 미리 보인다
function peekRx(b) {
  if (!G.S || !G.run || G.aim || G.busy) return;
  const v = b && !b.disabled ? b.dataset.rx.split(',').map(Number) : null, was = G.pre;
  if ((was && v && was.r === v[0] && was.g === v[1]) || (!was && !v)) return;
  G.pre = v ? { r: v[0], g: v[1] } : null; if (v) { G.kr = v[0]; G.kc = v[1] > 0 ? 0 : 1; if (G.prac) G.prac.seen[v[0] + ',' + v[1]] = 1; }
  const V = view(); gauges(V); fore(V); line(V);
  $('board').querySelectorAll('.rx').forEach(x => x.classList.toggle('pv', !!v && x.dataset.rx === v[0] + ',' + v[1]));
}
const rxOver = e => e.target.closest && e.target.closest('[data-rx]');
// 손가락으로 누른 뒤에는, 가만히 있는 마우스 아래에서 화면이 바뀌어 생기는 가짜 pointerover 가 예고를 지우지 않게 한다. 마우스가 진짜로 움직이면 다시 마우스로 본다
document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch' && !G.touch) peekRx(rxOver(e)); });
document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) G.touch = false; });
document.addEventListener('focusin', e => { if (!G.mute) peekRx(rxOver(e)); });
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('button');
  if (!t) { if (e.target === $('ov')) ovClose(); return; }
  JU.unlock();
  if (t.dataset.night) return start(t.dataset.night, +t.dataset.dan);
  if (t.dataset.prac) return practice(+t.dataset.prac);
  // 손가락으로는 댈 수가 없으니, 처음 누르면 예고만 보이고 같은 처방을 한 번 더 누르면 고른다
  if (t.dataset.rx) { const [r, g] = t.dataset.rx.split(',').map(Number); if (G.touch && G.was !== t.dataset.rx && !G.aim) { peekRx(t); line(); return; } return choose(r, g); }
  if (t.dataset.cell) { const [r, c] = t.dataset.cell.split(',').map(Number); return stab(G.S.pt[r][c]); }
  if (t.dataset.name) return stab(+t.dataset.name);
  if (t.dataset.tab) return turnTab(t.dataset.tab);
  const f = ACT[t.dataset.act]; if (f) f(t);
});
// 연출이 도는 동안 한 번 더 누르면 남은 연출을 건너뛴다
document.addEventListener('pointerdown', e => { document.body.classList.remove('kb'); if (G.busy) JU.rush = true; G.touch = e.pointerType === 'touch'; G.was = G.pre ? G.pre.r + ',' + G.pre.g : ''; });
// 글쇠와 컨트롤러가 함께 쓰는 옮기기. d = 1 왼 · 2 오른 · 3 위 · 4 아래. 판은 끝과 끝이 이어진다: 정격이면 어느 경에서나 손이 같은 길로 간다
function step(d, cur) {
  const S = G.S, A = G.aim, wrap = (v, n) => (v + n) % n, dx = d === 1 ? -1 : d === 2 ? 1 : 0, dy = d === 3 ? -1 : d === 4 ? 1 : 0; if (!S || !G.run || !$('ov').hidden) return null;
  if (A && G.dan === 1) { const v = cur && cur.dataset.cell ? cur.dataset.cell.split(',').map(Number) : null; return v ? cellEl(wrap(v[0] + dy, S.rows.length), wrap(v[1] + dx, 5)) : startCell(); }
  if (A) { const ls = Array.from($('desk').querySelectorAll('.name')), i = cur ? ls.indexOf(cur) : -1; if (i < 0) return ls.find(b => !b.disabled) || null; const per = ls.filter(b => Math.abs(b.offsetTop - ls[0].offsetTop) < 4).length || 4, rows = Math.ceil(ls.length / per); let r = Math.floor(i / per), c = i % per; for (let n = 0; n < 8; n++) { if (dx) c = wrap(c + dx, per); else r = wrap(r + dy, rows); const b = ls[r * per + c]; if (b && !b.disabled) return b; } return null; }
  if (cur && cur.dataset.rx) { const [r, g] = cur.dataset.rx.split(',').map(Number); if (dy) { if (r + dy >= S.rows.length || r + dy < 0) return null; return $('board').querySelector(`[data-rx="${r + dy},${g}"]`); } return $('board').querySelector(`[data-rx="${r},${dx < 0 ? 1 : -1}"]`); }
  return null;
}
const startCell = () => { const A = G.aim, S = G.S; return cellEl(A.r, S.el[A.r]); };      // 제 줄의 제 오행 칸에서 떠난다
const nameNear = () => { const A = G.aim, ls = Array.from($('desk').querySelectorAll('.name')), i = A.taps ? A.tray.indexOf(A.put[A.taps - 1].pt) : 0; for (let n = 0; n < ls.length; n++) { const b = ls[(i + n) % ls.length]; if (!b.disabled) return b; } return null; };
const backEl = () => G.dan === 1 ? cellEl(...G.S.at[G.aim.back]) : $('desk').querySelector(`[data-name="${G.aim.back}"]`);
const homeRx = () => $('board').querySelector(`[data-rx="${G.kr},${G.kc ? -1 : 1}"]`);
// 다음에 누를 데에 미리 가 있는다(마우스 · 손가락으로 노는 동안은 테가 안 보인다)
function focusGo() {
  if (PD.on || !G.run || !$('ov').hidden) return;
  const A = G.aim, keep = A && A.taps && A.taps < 4 && A.back == null && document.activeElement && document.activeElement.dataset && (document.activeElement.dataset.cell || document.activeElement.dataset.name) && !document.activeElement.disabled;
  if (keep) return;
  const e = A ? (A.taps > 3 ? $('btnFire') : A.back != null ? backEl() : G.dan === 1 ? (A.taps ? cellEl(...G.S.at[A.put[A.taps - 1].pt]) : startCell()) : nameNear()) : G.S.acts ? homeRx() : $('btnEnd');
  if (e && e.focus && !e.disabled) { G.mute = true; e.focus({ preventScroll: true }); G.mute = false; }
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  document.body.classList.add('kb');                                   // 짚은 자리의 테는 글쇠로 놀 때만 보인다
  if (e.key === 'Escape') { if (!$('ov').hidden) ovClose(); else if (G.aim && G.aim.taps) unput(); else drop(); return; }
  if (e.key === 'Backspace' && $('ov').hidden) { unput(); return; }
  // 글자 글쇠는 자리(code)로 읽는다: 한글 자판 상태에서도 그대로 먹는다
  const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : /^Digit\d$/.test(e.code || '') ? e.code[5] : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'm' && !e.repeat) return ACT.sound();
  if (!$('ov').hidden) { if (G.ovId === 'table' && k === 'r' && !e.repeat) ovClose(); return; }
  if (!G.S || !G.run) return;
  const d = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(k) + 1;
  if (G.busy) { if (!e.repeat) JU.rush = true; if (d || k === ' ') e.preventDefault(); return; }
  if (d) {
    e.preventDefault(); const cur = document.activeElement, on = cur && cur.dataset && (cur.dataset.cell || cur.dataset.name || cur.dataset.rx) ? cur : null;
    const to = on ? step(d, on) : G.aim ? step(d, null) : homeRx(); if (to) { to.focus({ preventScroll: true }); JU.play('tick', { g: .05, f: JU.note(8) }); }
    return;
  }
  if (e.repeat) return;
  if (k === ' ') { e.preventDefault(); if (G.aim) { const cur = document.activeElement; if (G.aim.taps > 3) fire(); else if (cur && (cur.dataset.cell || cur.dataset.name)) cur.click(); } else endTurn(); return; }
  if (k === 'e') return hint();
  if (G.aim) { if (k === 'g') shape(); else if (k === 'r') openTable(); else if (G.dan === 2 && /^[1-8]$/.test(k)) { const b = $('desk').querySelector(`[data-k="t${+k - 1}"]`); if (b && !b.disabled) b.click(); } return; }
  if (/^[1-6]$/.test(k)) { if (+k <= G.S.rows.length) { G.kr = +k - 1; const b = homeRx(); if (b && !b.disabled) b.focus({ preventScroll: true }); } return; }
  if (k === 'd') choose(G.kr, 1); else if (k === 'f') choose(G.kr, -1); else if (k === 'u') undo(); else if (k === 'r') openTable(); else if (k === 'h') openHow();
});

// ---------- 컨트롤러 ----------
const inGame = () => !!(G.S && G.run && $('ov').hidden);
const padRow = () => { const e = PD.cur(); if (e && e.dataset.rx) G.kr = +e.dataset.rx.split(',')[0]; return G.kr; };
function sync() { PD.sync(); }
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovId : !G.S ? 't' : G.aim ? 'a' + G.S.turn + '_' + G.S.acts + G.aim.key + (G.aim.taps > 3 ? 'f' : '') : 'g' + G.S.turn + '_' + G.S.acts,
  pick: (ls, ctx, pt) => {
    if (ctx[0] === 'o') return ls.find(e => e.classList.contains('big')) || ls[0] || null;
    if (ctx === 't') return (db.pdone < 2 && ls.find(e => e.dataset.prac && !e.classList.contains('ok'))) || ls.find(e => e.classList.contains('last')) || ls.find(e => e.dataset.night) || null;
    if (G.aim) { if (G.aim.taps > 3) return ls.find(e => e.id === 'btnFire') || null; if (G.aim.back != null) return backEl(); if (G.dan === 1) return G.busy ? null : startCell(); const ns = ls.filter(e => e.dataset.name); return ns.length ? (pt && G.aim.taps ? PD.near(ns, pt) : ns[0]) : null; }
    return G.S.acts ? ls.find(e => e === homeRx()) || null : ls.find(e => e.id === 'btnEnd') || null;
  },
  dir: (d, cur) => inGame() ? step(d, cur) : null,
  zone: el => el.closest('#hud') ? 'hud' : el.closest('#board') ? 'board' : el.closest('#desk') ? 'desk' : '',
  wrap: () => false,
  scroll: () => !$('ov').hidden ? $('ovBody') : G.S && $('scrGame').scrollHeight > innerHeight + 4 ? document.scrollingElement : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); peekRx(document.querySelector('.padc[data-rx]')); },
  any: () => { JU.unlock(); if (G.busy) JU.rush = true; },
  back: () => !$('ov').hidden && G.ovId === 'intro' ? ACT.home : !$('ov').hidden && G.ovId !== 'end' ? ovClose : !$('ov').hidden && G.ovId === 'prac' ? null : G.busy ? PD.wait : inGame() && G.aim ? (G.aim.taps ? unput : drop) : null,
  on: {
    x: () => { if (inGame()) { if (G.aim) fire(); else endTurn(); } }, y: () => { if (inGame()) undo(); },
    l: () => { if (!$('ov').hidden) { if (G.ovId === 'table') turnTab('yin'); } else if (inGame()) choose(padRow(), 1); },
    r: () => { if (!$('ov').hidden) { if (G.ovId === 'table') turnTab('yang'); } else if (inGame()) choose(padRow(), -1); },
    zl: () => { if (inGame()) hint(); }, zr: () => { if (inGame()) shape(); },
    plus: () => { if (!$('ov').hidden) { if (G.ovId === 'table') ovClose(); else if (G.ovId === 'intro') openTable(); } else openTable(); },
    minus: () => { if (!$('ov').hidden) { if (G.ovId === 'how') ovClose(); } else openHow(); },
  },
});

// ---------- 시작 ----------
function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast');
  DS.init({ audio: () => JU.A && JU.A.ctx });
  title();
  // 처음 온 사람에게는 규칙 창 없이 연습 판을 바로 연다. 한 번 열어 본 뒤로는 밤 고르기에서 시작한다
  if (Q.has('go') && NIGHT[Q.get('go')]) start(Q.get('go'), Q.get('dan') === '2' ? 2 : 1);
  else if (PRAC[Q.get('prac')]) practice(+Q.get('prac'));
  else if (!db.prac) practice(1);
}
window.JINBEOP = { G, D, R, SJ, NIGHT, PRAC, db: () => db, look, view, choose, stab, unput, fire, endTurn, practice, hint };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
