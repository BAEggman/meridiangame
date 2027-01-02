/* 대사 노선도 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const marks = s => String(s).replace(/[₀-₉]+/g, m => '<sub>' + [...m].map(c => SUB.indexOf(c)).join('') + '</sub>').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => '<sup>' + [...m].map(c => c === '⁺' ? '+' : c === '⁻' ? '−' : SUP.indexOf(c)).join('') + '</sup>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const chem = s => marks(esc(s)), html = s => marks(s);      // html: 자료에 적어 둔 <b> 만 쓰는 글
const { STAGES, TK } = DATA, KEY = 'noseon.v1';
let db = { sound: true, buzz: true, aBelow: false, how: false, clear: {}, seen: {}, miss: {}, learn: {} };
const G = { mode: 'title', st: null, ri: 0, r: null, picked: [], solved: false, rw: 0, helped: false, bad: null, tkOn: new Set(), tally: null, ovId: '', ovDone: null, guide: false, clock: 0, learn: false, lab: { on: null, used: false, shut: false }, rungs: 0, lt: null };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const OLD = Q.get('lv') === '2';      // 예전 흐름(판을 누르면 바로 시작 · 따라 풀기 없음). 검사(test/ui.cjs · flow.cjs)가 쓴다
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o);
const keyOf = r => 'ns:' + r.id, nameOf = r => { const st = DATA.stageOf(r.id); return `${st.n} · ${r.card.k}`; };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const open = id => id === 1 || !!db.clear[1] || (!OLD && !!db.learn[1]) || Q.has('all');      // 연습판을 풀면(따라 풀기만 끝내도) 모두 열린다
const tkText = tk => Object.keys(tk || {}).map(t => `${TK[t]} ${tk[t] > 0 ? '+' : '−'}${Math.abs(tk[t])}`).join(' · ');
const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const LVW = { up: '↑', down: '↓', norm: '그대로' };

// ---------- 첫 화면 ----------
function toggles() { document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 역 고르기 · A 누르기 · X 다음 · Y 귀띔 · + 도감 · − 놀이법` : ''; }
function title() {
  G.mode = 'title'; G.st = null; G.r = null; stopClock(); $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  $('stages').innerHTML = STAGES.map(s => { const c = db.clear[s.id], on = open(s.id); return `<li><button class="stage${c ? ' done' : ''}${on && !c ? ' next' : ''}" data-act="stage" data-id="${s.id}" data-k="sg${s.id}" ${on ? '' : 'disabled'} style="--a:${s.tone}"><span class="no">${s.id}</span><b>${chem(s.n)}${s.practice ? ' <em class="tag">연습</em>' : ''}</b><em>${on ? chem(s.lead) : '연습판을 풀면 열립니다'}</em><span class="rec"><span class="ss">${[0, 1, 2].map(i => ART.star(c && c.stars > i)).join('')}</span><small>${c ? fmt(c.ms) : !OLD && db.learn[s.id] ? '<i class="lrn">따라 풂</i>' : `물음 ${s.rounds.length}`}</small></span></button></li>`; }).join('');
  toggles(); PD.sync();
}

// ---------- 창 ----------
function ov(id, body, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = body; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => G.ovId === 'end';
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>노선도</b>: 선 위를 흐르는 점이 승객(대사물), 동그라미가 역(효소), 마름모가 전원(조효소 · 빛)입니다.</li>
<li><b>역을 누르거나 보기를 고릅니다.</b> 판마다 짧은 물음이 서넛 있고, 한 판은 1 ~ 2분이면 끝납니다.</li>
<li><b>닫힌 역 앞에는 승객이 쌓이고(↑) 뒤는 빕니다(↓).</b> 검사표의 ↑ · ↓ 사이가 막힌 자리입니다.</li>
<li><b>표</b>: ATP · NADH · FADH₂ 는 역을 지날 때 들어오고 나가는 표입니다. 승객이 둘이면 표도 두 배입니다.</li>
<li>틀리면 왜 틀렸는지 한 줄로 알려 줍니다. 두 번 틀리면 귀띔이 저절로 나옵니다.</li>
<li>풀면 <b>핵심직관 카드</b>(지름길 한 줄 + 헷갈리는 것 비교표)가 나오고 도감에 모입니다.</li>
<li><b>별 셋</b>: 틀림 1번까지 · 귀띔 · 도감 없이 · 기준 시간 안.</li>
${OLD ? '' : '<li><b>처음이면 「따라 풀기」부터.</b> 답하기 전에 노선도의 역을 닫아 보거나 저해제를 넣어 볼 수 있고, 귀띔이 세 단으로 하나씩 열립니다. 시간과 별은 재지 않습니다.</li>'}
<li class="fine">ATP 환산: NADH 2.5 · FADH₂ 1.5 · GTP 1 (레닝거 관행). 세포질 NADH 는 글리세롤-3-인산 셔틀(1.5)로 셉니다.</li></ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
const cardHTML = (r, o) => { const c = r.card, miss = db.miss[r.id]; return `<div class="kcard${miss && o && o.book ? ' hot' : ''}"><p class="kk"><span>핵심직관</span>${chem(c.k)}</p><table><thead><tr>${c.h.map(h => `<th>${chem(h)}</th>`).join('')}</tr></thead><tbody>${c.t.map(row => `<tr>${row.map(x => `<td>${chem(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
function book() {
  if (G.mode === 'play' && !G.solved && G.r) { G.helped = true; G.tally.help++; ST.hint('도감'); }
  const n = STAGES.reduce((a, s) => a + s.rounds.filter(r => db.seen[r.id]).length, 0), all = STAGES.reduce((a, s) => a + s.rounds.length, 0);
  ov('book', `<h2>핵심직관 도감</h2><p class="lead">모은 카드 ${n} / ${all} · 붉은 테는 자주 틀린 것</p>${STAGES.map(s => `<section><h3>${s.id} · ${chem(s.n)}</h3><div class="kcards">${s.rounds.map(r => db.seen[r.id] || Q.has('all') ? cardHTML(r, { book: 1 }) : '<div class="kcard lock"><p class="kk">아직 못 푼 물음</p></div>').join('')}</div></section>`).join('')}
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 한 판 ----------
// 판 앞 창: 그 판의 지름길(카드의 첫 줄)을 먼저 보이고 따라 풀기 · 혼자 풀기를 고른다(?lv=2 는 이 창 없이 바로 시작)
function intro(id) {
  if (!open(id)) return; const st = STAGES[id - 1], c = db.clear[id], did = c || db.learn[id];
  ov('intro', `<p class="over">${st.id} · ${chem(st.n)}</p><h2>먼저 보는 지름길</h2><p class="lead">${chem(st.lead)}</p>
<ul class="facts first">${st.rounds.map(r => `<li>${chem(r.card.k)}</li>`).join('')}</ul>
<ul class="ways"><li><b>따라 풀기</b>물음 ${st.rounds.length}개를 시간을 재지 않고 풉니다. 답하기 전에 <em>먼저 해 볼 수</em> 있습니다 — 노선도의 역을 닫아 보고, 그래프에 저해제를 넣어 봅니다. 귀띔은 세 단(어디를 볼까 → 지름길 → 카드)으로 하나씩 열립니다. 별은 없습니다.</li><li><b>혼자 풀기</b>같은 물음을 해 보기 없이 풉니다. 별 셋.${c ? ` 지난 기록 ${'★'.repeat(c.stars)}${'☆'.repeat(3 - c.stars)} · ${fmt(c.ms)}` : ''}</li></ul>
<div class="row end"><button class="${did ? 'btn' : 'big'}" data-act="learn" data-id="${id}" data-k="learn">따라 풀기</button><button class="${did ? 'big' : 'btn'}" data-act="go" data-id="${id}" data-k="go">혼자 풀기</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`, G.mode === 'end' ? title : null);      // 끝난 판 위에서 열었으면 닫을 때 첫 화면으로
}
function go(id, learn) { if (!open(id)) return; if (db.how) return begin(id, learn); db.how = true; save(); how(() => begin(id, learn)); }      // 처음에는 놀이법부터
function begin(id, learn) {
  $('ov').hidden = true; G.ovId = ''; G.st = STAGES[id - 1]; G.ri = 0; G.tkOn = new Set(); G.tally = { wrong: 0, help: 0, shown: 0, t0: Date.now(), ms: 0 }; G.learn = !!learn; G.lt = { n: 0, clean: 0, lab: 0 };
  G.guide = !learn && !!G.st.practice && !db.clear[id] && !Q.has('noguide') && (OLD || !db.learn[id]);      // 연습판 화살표는 처음 온 사람이 혼자 풀기부터 고를 때만
  G.mode = 'play'; document.body.dataset.mode = 'play'; $('scrTitle').hidden = true; $('scrGame').hidden = false; $('clock').hidden = G.learn;
  ST.begin('noseon', { mode: learn ? '따라 풀기' : '판', name: G.st.n, n: id }); if (G.learn) stopClock(); else startClock(); round();
}
function round() {
  G.r = G.st.rounds[G.ri]; G.picked = []; G.solved = false; G.rw = 0; G.helped = false; G.bad = null; G.rungs = 0;
  G.lab = { on: null, used: false, shut: G.learn && G.st.rounds.length > 1 && G.ri === G.st.rounds.length - 1 && !!CORE.lab(G.r) };      // 따라 풀기의 마지막 물음은 해 보기를 덮어 둔다(먼저 짐작)
  if (G.r.map === 'gly' && G.r.skip) ['hk', 'pfk', 'gapdh', 'pgk', 'pk'].forEach(e => G.tkOn.add(e));      // 우회로 물음은 해당 장부를 펴 두고 시작한다
  $('said').innerHTML = G.guide && G.r.guide ? `<p class="info">${html(G.r.guide)}</p>` : ''; $('card').innerHTML = '';
  render(); snd('slide', { g: .2 });
}
function startClock() { stopClock(); G.clock = setInterval(() => { if (G.mode === 'play' && !PD.held()) $('clock').textContent = fmt(Date.now() - G.tally.t0); }, 500); }
function stopClock() { if (G.clock) clearInterval(G.clock); G.clock = 0; }
// 따라 풀기에서 지금 열려 있는 「먼저 해 보기」. 푼 뒤 · 덮어 둔 동안 · 혼자 풀기에서는 null
const labOf = () => G.learn && !G.solved && G.r && !G.lab.shut ? CORE.lab(G.r) : null;
function mapState() {
  const r = G.r, M = DATA.map(r.map), mk = {}; (r.mk || []).forEach(([m, l, note]) => { mk[m] = [l, note]; });
  const L = labOf(), onMap = L && (L.kind === 'cut' || L.kind === 'tk'), T = L && L.kind === 'cut' && G.lab.on ? CORE.tryCut(r, G.lab.on) : null;      // T = 닫아 본 결과
  const cut = new Set(T ? [T.id] : L && L.kind === 'cut' ? [] : r.cut || (G.solved && r.mk ? r.ans : [])), tk = {};
  G.tkOn.forEach(e => { if (M.e[e] && M.e[e].tk) tk[e] = tkText(M.e[e].tk); });
  if (L && L.kind === 'tk' && G.lab.on && M.e[G.lab.on]) tk[G.lab.on] = M.e[G.lab.on].tk ? tkText(M.e[G.lab.on].tk) : '표 없음';      // 들여다본 역의 표
  const target = G.guide && r.type === 'pick' && !G.solved ? r.ans.find(a => !G.picked.includes(a)) : G.rw >= 3 && !G.solved && r.type === 'pick' ? r.ans.find(a => !G.picked.includes(a)) : null;
  return { lv: G.solved ? CORE.after(r) : T ? T.lv : null, cut, show: (r.show || []).concat(G.solved ? r.showAfter || [] : []), alt: r.alt, mk: T ? {} : mk, tk, can: new Set(onMap ? L.ids : r.type === 'pick' && !G.solved ? CORE.cands(r) : []), picked: new Set(G.picked), guide: target, bad: G.bad, peek: onMap ? G.lab.on : null };
}
function drawMap() {
  const r = G.r, L = labOf(), t = L && G.lab.on;
  if (r.map !== 'kin') { $('mapBox').innerHTML = ART.board(DATA.map(r.map), mapState()); return; }
  $('mapBox').innerHTML = t && L.kind === 'kin' ? ART.kin({ inh: t, calc: t === r.inh ? r.calc : null }, true) : ART.kin(r, G.solved || !!t);      // 저해제를 바꿔 넣어 본 그림 · 숨긴 선을 그려 본 그림
}
// 먼저 해 보기(따라 풀기): 노선도 밑의 칸. 무엇을 해 볼 수 있는지와 해 본 결과를 적는다
const INH = { comp: '경쟁적', non: '비경쟁적', unc: '반경쟁적' };
const times = x => x === 1 ? '그대로' : x === 2 ? '2배' : x === .5 ? '½배' : `${Math.round(x * 100) / 100}배`;
function drawLab() {
  const el = $('lab'), r = G.r, L0 = G.learn && !G.solved && r ? CORE.lab(r) : null; if (!L0) { el.innerHTML = ''; return; }
  const head = '<span class="lt">먼저 해 보기</span>', btn = (act, k, t, o) => `<button class="lbtn${o && o.on ? ' on' : ''}${o && o.go ? ' go' : ''}" data-act="${act}" data-k="${k}"${o && o.v ? ` data-v="${o.v}"` : ''}>${t}</button>`;
  if (G.lab.shut) { el.innerHTML = `${head}<span class="lx">마지막 물음입니다. 이번에는 해 보기 전에 먼저 짐작해 보세요. 막히면 열어도 됩니다.</span><span class="lrow">${btn('labopen', 'labopen', '해 보기 열기')}</span>`; return; }
  const M = r.map !== 'kin' && r.map !== 'all' ? DATA.map(r.map) : null, X = id => M.e[id] || M.p[id], isP = id => !!(M.p && M.p[id]), ms = a => a.map(m => chem(M.m[m].n)).join(' · ');
  let h = head;
  if (L0.kind === 'cut') {
    const T = G.lab.on ? CORE.tryCut(r, G.lab.on) : null;
    if (!T) h += `<span class="lx">${r.type === 'pick' ? '역(동그라미)이나 전원(마름모)을 눌러 닫아 보세요. 닫힌 곳 앞은 쌓이고(↑) 뒤는 빕니다(↓). 검사표와 같아지는 곳이 답입니다.' : `${r.cut.map(id => `「${chem(X(id).n)}」`).join(' · ')}${r.cut.some(isP) ? ' 전원' : ' 역'}을 눌러 끊어 보세요. 다른 곳도 끊어서 견줘 볼 수 있습니다.`}</span>`;
    else {
      h += `<span class="lx"><b>「${chem(X(T.id).n)}」 ${isP(T.id) ? '전원을 끊으면' : '역을 닫으면'}</b> ${T.up.length ? `쌓임 ↑ ${ms(T.up)}` : ''}${T.up.length && T.down.length ? ' · ' : ''}${T.down.length ? `빔 ↓ ${ms(T.down)}` : ''}${T.up.length || T.down.length ? '' : '달라지는 것이 없습니다'}</span>`;
      if (T.mk.length) h += `<span class="lcmp">검사표와 견주면${T.mk.map(x => `<i class="${x.ok ? 'ok' : 'no'}">${chem(M.m[x.m].n)} ${LVW[x.want]} ${x.ok ? '✓' : `✗ 여기서는 ${LVW[x.got]}`}</i>`).join('')}</span>`;
      h += `<span class="lrow">${r.type === 'pick' ? btn('commit', 'commit', `이 ${isP(T.id) ? '전원' : '역'}으로 답하기`, { go: 1 }) : ''}${btn('labreset', 'labreset', '다시 열기')}</span>`;
    }
  } else if (L0.kind === 'tk') {
    const P = G.lab.on ? CORE.peekTk(r, G.lab.on) : null;
    if (!P) h += '<span class="lx">역을 눌러 보면 그 역이 하는 일과 표(ATP · NADH …)가 보입니다. 찾는 역이면 한 번 더 누르거나 「답하기」를 누릅니다.</span>';
    else h += `<span class="lx"><b>「${chem(X(P.id).n)}」</b> ${chem(P.say)} · 표 ${P.tk ? chem(tkText(P.tk)) : '없음'} · 지나는 승객 ${P.n}명</span><span class="lrow">${btn('commit', 'commit', '이 역으로 답하기', { go: 1 })}${btn('labreset', 'labreset', '닫기')}</span>`;
  } else if (L0.kind === 'kin') {
    const t = G.lab.on, I = t ? CORE.tryInh(t) : null;
    h += `<span class="lx">${I ? `<b>${INH[t]} 저해제</b> 겉보기 Km ${times(I.Km)} · Vmax ${times(I.Vmax)} → 라인위버-버크에서 ${I.sameY ? 'y 절편(1/Vmax)이 같습니다' : I.sameX ? 'x 절편(−1/Km)이 같습니다' : I.sameSlope ? '기울기(Km/Vmax)가 같습니다(평행)' : '절편과 기울기가 모두 달라집니다'}.` : '저해제를 바꿔 넣어 보세요. 개찰구 그림과 두 그래프가 함께 바뀝니다(회색 점선이 저해 전).'}</span><span class="lrow">${L0.opts.map(k => btn('labset', 'lab-' + k, INH[k], { v: k, on: t === k })).join('')}</span>`;
  } else if (L0.kind === 'reveal') {
    const two = r.inh === 'two', a = CORE.agon(30, 1), b = CORE.agon(15, 1), on = !!G.lab.on;
    const said = two ? `0.01 mM 에서 A 의 속도는 B 의 ${Math.round(CORE.mm(.01, 100, 1) / CORE.mm(.01, 1000, 50) * 100) / 100}배 — kcat/Km 이 A 100 · B 20 입니다.` : `수용체를 절반 없애면 꼭대기는 ${Math.round(b.Emax / a.Emax * 100) / 100}배 · EC₅₀ 는 ${Math.round(b.EC50 / a.EC50 * 100) / 100}배(오른쪽으로).`;
    h += `<span class="lx">${on ? `<b>그려 보았습니다</b> ${said}` : two ? '낮은 [S] 에서 B 의 선을 그려 A 와 견줘 보세요.' : '수용체를 절반 없앤 뒤의 곡선을 그려 보세요.'}</span><span class="lrow">${btn('labset', 'lab-draw', on ? '지우기' : '그려 보기', { v: '1', on })}</span>`;
  } else if (L0.kind === 'skip') {
    const on = !!G.lab.on; h += `<span class="lx">${on ? '<b>우회로로 보냈습니다</b> 장부에서 PGK 의 몫에만 줄이 그어집니다. 남은 역의 표는 그대로 셉니다.' : '1,3-BPG 를 모두 우회로(점선)로 보내 보고, 아래 장부에서 무엇이 빠지는지 보세요.'}</span><span class="lrow">${btn('labset', 'lab-skip', on ? '되돌리기' : '우회로로 보내 보기', { v: '1', on })}</span>`;
  } else if (L0.kind === 'sum') {
    const on = !!G.lab.on; h += `<span class="lx">${on ? '<b>ATP 로 바꿨습니다</b> 구간마다의 값을 더하면 답입니다.' : '아래 장부의 구간을 하나씩 ATP 로 바꿔 보세요(NADH 2.5 · FADH₂ 1.5 · 세포질 NADH 1.5).'}</span><span class="lrow">${btn('labset', 'lab-sum', on ? '되돌리기' : 'ATP 로 바꿔 보기', { v: '1', on })}</span>`;
  }
  el.innerHTML = h;
}
// 장부: 이 판에서 드러난 표를 승객 수만큼 곱해 더한다
function drawLed() {
  const r = G.r, el = $('led');
  const LB = labOf(), S = LB && LB.kind === 'sum' && G.lab.on ? CORE.sumRows() : null;      // 따라 풀기: 구간마다 ATP 로 바꾼 칸
  if (r.map === 'all') { const g = CORE.glucose(); el.innerHTML = `<table class="ledger"><thead><tr><th>구간</th>${['atp', 'nadh', 'fadh', 'gtp', 'co2'].map(t => `<th>${chem(TK[t])}</th>`).join('')}</tr></thead><tbody>${g.rows.map(([n, v]) => `<tr><td>${chem(n)}</td>${['atp', 'nadh', 'fadh', 'gtp', 'co2'].map(t => `<td>${v[t] ? (v[t] > 0 ? '+' : '') + v[t] : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>${S ? `<ul class="sums">${S.rows.map(x => `<li><b>${chem(x[0])}</b>${chem(x[1])} = <em>${x[2]}</em></li>`).join('')}</ul>` : ''}`; return; }
  if (!['gly', 'tca'].includes(r.map) || !G.tkOn.size) { el.innerHTML = ''; return; }
  const L = CORE.ledger(r.map, { from: r.map === 'tca' ? 'acoa' : undefined, skip: G.solved || (LB && LB.kind === 'skip' && G.lab.on) ? r.skip : null }), rows = [];
  [...G.tkOn].filter(e => L.by[e]).forEach(e => { const b = L.by[e], E = DATA.map(r.map).e[e]; for (const t in b.tk) rows.push(`<span class="lchip ${b.tk[t] < 0 ? 'neg' : ''}${b.k < 1 ? ' skip' : ''}"><b>${chem(E.n)}</b> ${chem(TK[t])} ${b.tk[t] > 0 ? '+' : '−'}${Math.abs(b.tk[t])}${b.n > 1 ? ` × ${b.n}` : ''}${b.k < 1 ? ' → 0' : ''}</span>`); });
  const done = r.map === 'gly' && ['hk', 'pfk', 'pgk', 'pk', 'gapdh'].every(e => G.tkOn.has(e)), tot = L.tot, mine = !G.solved && !!(LB && LB.kind === 'skip' && G.lab.on);      // 따라 풀기에서 우회로로 보내 본 동안은 합을 비워 둔다(더하는 것은 사람 몫)
  el.innerHTML = `<span class="ltitle">장부${r.map === 'tca' ? ' · 아세틸-CoA 1분자' : ' · 포도당 1분자'}</span>${rows.join('')}${done ? `<span class="lsum">순 ATP <b>${mine ? '?' : (tot.atp > 0 ? '+' : '') + tot.atp}</b> · NADH <b>+${tot.nadh}</b>${mine ? ' <em>남은 표를 더해 보세요</em>' : ''}</span>` : ''}`;
}
function render() {
  const r = G.r, st = G.st;
  $('where').innerHTML = `<b>${st.id}</b> ${chem(st.n)}`;
  $('dots').innerHTML = st.rounds.map((x, i) => `<li class="${i < G.ri || (i === G.ri && G.solved) ? 'ok' : i === G.ri ? 'now' : ''}"></li>`).join('');
  drawMap(); drawLed(); drawLab();
  $('q').innerHTML = html(r.q);
  $('mk').innerHTML = r.mk ? `<span class="mt">검사표</span>${r.mk.map(([m, l, note]) => `<span class="mc ${l}">${chem(DATA.map(r.map).m[m].n)} <b>${LVW[l]}</b>${note ? `<em>${chem(note)}</em>` : ''}</span>`).join('')}` : '';
  const kind = r.graph === 'dr' ? 'dr' : 'lb';
  $('chs').innerHTML = r.type === 'choose' ? r.ch.map((c, i) => G.solved && i !== r.ans ? '' : `<button class="ch${c.g ? ' g' : ''}${G.solved ? ' right' : ''}" data-act="ch" data-i="${i}" data-k="ch${i}" ${G.solved ? 'disabled' : ''}><kbd class="keyonly">${i + 1}</kbd>${c.g ? ART.thumb(kind, c.g) : ''}<span>${html(c.t)}</span></button>`).join('') : '';
  if (G.solved) $('card').innerHTML = cardHTML(r) + `<div class="row end"><button class="big" data-act="next" data-k="next">${G.ri + 1 < st.rounds.length ? '다음 물음' : '판 마치기'}<kbd class="padonly">X</kbd></button></div>`;
  document.querySelector('[data-act="hint"]').disabled = G.solved || (G.learn && G.rungs >= CORE.RUNGS); $('hintN').textContent = G.learn ? ` ${G.rungs}/${CORE.RUNGS}` : '';      // 따라 풀기: 귀띔 사다리의 몇 단째인가
  PD.sync();
}
function say(cls, h) { $('said').innerHTML = `<p class="${cls}">${h}</p>`; JU.enter($('said').firstChild, { y: 8 }); }
function wrong(r, why, what) {
  G.rw++; G.tally.wrong++; db.miss[r.id] = Math.min(6, (db.miss[r.id] || 0) + 1); save();
  ST.ask({ wrong: [[keyOf(r), nameOf(r)]], q: r.q.replace(/<[^>]+>/g, ''), a: what });
  snd('thud', { g: .5 }); feel('wrong');
  let h = `<b>✗</b> ${why}`;
  if (G.learn) { climb(true); h += `<br>${rungsHTML()}`; }      // 따라 풀기: 틀릴 때마다 사다리가 한 단씩 저절로 열린다
  else if (G.rw === 2 && !G.helped) { G.helped = true; G.tally.help++; ST.hint('귀띔'); h += `<br><span class="hn">귀띔 · ${html(r.hint)}</span>`; }
  if (G.rw >= 3 && r.type === 'choose') h += `<br><span class="hn">답: ${html(r.ch[r.ans].t)}</span>`;
  if (G.rw === 3) { G.tally.shown++; ST.show([[keyOf(r), nameOf(r)]]); }
  say('bad', h);
}
function solve() {
  const r = G.r; G.solved = true; db.seen[r.id] = 1;
  if (!G.helped && db.miss[r.id]) { db.miss[r.id] = Math.round((db.miss[r.id] - .5) * 10) / 10; if (db.miss[r.id] <= 0) delete db.miss[r.id]; }
  save();
  if (G.learn) { G.lt.n++; if (!G.rungs && !G.rw) G.lt.clean++; if (G.lab.used) G.lt.lab++; }
  ST.ask({ right: [[keyOf(r), nameOf(r)]], hint: G.helped || (G.guide && !!r.guide) || (G.learn && G.lab.used), q: r.q.replace(/<[^>]+>/g, ''), a: r.type === 'choose' ? r.ch[r.ans].t.replace(/<[^>]+>/g, '') : r.ans.join(',') });
  if (r.tk) { const M = DATA.map(r.map); Object.keys(M.e).filter(e => r.map === 'tca' ? M.e[e].tk && e !== 'pdh' : CORE.tkFits(r, e)).forEach(e => G.tkOn.add(e)); }
  if (r.id === 'g4') ['hk', 'pfk', 'gapdh', 'pgk', 'pk'].forEach(e => G.tkOn.add(e));
  const lv = CORE.after(r), up = lv ? Object.keys(lv).filter(m => lv[m] === 'up').length : 0;
  snd('pluck', { f: JU.note(9), g: .3 }); snd('pluck', { f: JU.note(12), g: .2, at: .08 }); feel(up ? 'jam' : 'good');
  say('good', `<b>✓</b> ${r.type === 'pick' && r.mk ? '맞습니다. 닫힌 곳 앞이 쌓이고 뒤가 비었습니다.' : '맞습니다.'}`);
  render(); const c = $('card').firstChild; if (c) JU.enter(c, { y: 14 });
  const sd = $('side'), nb = $('card').querySelector('[data-act="next"]');      // 옆 칸이 길면 옆 칸만 내려 다음 단추를 보인다(휴대폰은 쪽 전체가 내려가므로 노선도를 그대로 둔다)
  if (nb && getComputedStyle(sd).overflowY === 'auto' && sd.scrollHeight > sd.clientHeight + 1) { const d = nb.getBoundingClientRect().bottom - sd.getBoundingClientRect().bottom + 8; if (d > 0) sd.scrollTop += d; }
}
// 따라 풀기: 해 보기가 열려 있으면 처음 누른 역은 「해 보기」(닫아 본다 · 표를 들여다본다), 같은 역을 한 번 더 누르거나 「답하기」를 누르면 답
function pickAt(id, sure) {
  const r = G.r; if (G.mode !== 'play' || G.solved || !$('ov').hidden) return;
  const L = labOf();
  if (!sure && L && (L.kind === 'cut' || L.kind === 'tk')) {
    if (!L.ids.includes(id)) return;
    if (G.lab.on === id) { if (r.type === 'pick') return commit(); G.lab.on = null; } else G.lab.on = id;
    G.lab.used = true; G.bad = null; snd('slide', { g: .2 }); feel('tap'); render(); return;
  }
  if (r.type !== 'pick') return;
  const M = DATA.map(r.map), res = CORE.pick(r, id, G.picked), E = M.e[id] || M.p[id];
  if (res.none || res.again) return;
  if (res.ok) {
    G.picked.push(id); if (r.tk) G.tkOn.add(id); G.bad = null;
    snd('coin', { g: .25 }); feel('ticket');
    if (res.done) return solve();
    say('good', `<b>✓</b> ${chem(E.n)} — ${chem(E.say || '')} <em>${r.ans.length - G.picked.length}곳 더</em>`); render();
    if (G.guide && PD.on) { const t = document.querySelector('#mapBox .st.guide'); if (t) PD.set(t); }      // 연습판: 컨트롤러 자리도 화살표를 따라간다
    return;
  }
  G.bad = id;
  const what = M.p && M.p[id] ? `「${chem(E.n)}」 전원을 끊으면` : `「${chem(E.n)}」 역을 닫으면`;
  const why = res.miss ? `${what} → ${res.miss.map(([m, got]) => `${chem(M.m[m].n)} ${LVW[got]}`).join(' · ')}. 검사표는 ${res.miss.map(([m, , want]) => `${chem(M.m[m].n)} ${LVW[want]}`).join(' · ')} 입니다.`
    : `${chem(E.n)} — ${chem(E.say || '')}${r.tk ? ` <em>표: ${E.tk ? chem(tkText(E.tk)) : '없음'}</em>` : ''}`;
  wrong(r, why, E.n); render();
  const el = document.querySelector(`[data-id="${id}"]`); if (el) JU.shake(el, { n: 4, d: 6 });
}
function chooseAt(i) {
  const r = G.r; if (G.mode !== 'play' || G.solved || r.type !== 'choose' || !$('ov').hidden || !r.ch[i]) return;
  const res = CORE.choose(r, i);
  if (res.ok) return solve();
  const el = document.querySelector(`[data-i="${i}"]`); if (el) { el.classList.add('no'); JU.shake(el, { n: 4, d: 6 }); }
  wrong(r, html(res.why), r.ch[i].t.replace(/<[^>]+>/g, ''));
  if (el) setTimeout(() => el.isConnected && el.classList.remove('no'), JU.fast ? 0 : 900);
}
function commit() { const id = G.lab.on; if (!id || !labOf() || G.r.type !== 'pick') return; G.lab.on = null; pickAt(id, true); }
function labSet(v) { const L = labOf(); if (!L || !['kin', 'reveal', 'skip', 'sum'].includes(L.kind) || (L.kind === 'kin' && !L.opts.includes(v))) return; G.lab.on = G.lab.on === v ? null : v; G.lab.used = true; snd('slide', { g: .2 }); feel('tap'); render(); }
function labReset() { if (!labOf()) return; G.lab.on = null; render(); }
function labOpen() { if (!G.learn || G.solved || !G.lab.shut) return; G.lab.shut = false; snd('slide', { g: .2 }); render(); }
// 귀띔 사다리(따라 풀기): 누를 때마다 한 단 더. 1 어디를 볼까 · 2 지름길 · 3 카드
const rungsHTML = () => Array.from({ length: G.rungs }, (_, i) => { const g = CORE.rung(G.r, i + 1); return `<span class="hn">귀띔 ${i + 1} · ${g.t}${g.card ? ' — 아래에 카드를 폈습니다.' : ': ' + (i ? chem(g.say) : html(g.say))}</span>`; }).join('<br>');
function climb(auto) {
  if (G.solved || G.rungs >= CORE.RUNGS) return false; G.rungs++; if (!G.helped) { G.helped = true; G.tally.help++; ST.hint('귀띔'); }
  if (G.rungs >= CORE.RUNGS) $('card').innerHTML = cardHTML(G.r);
  if (!auto) { snd('bell', { g: .2 }); say('info', rungsHTML()); render(); } return true;
}
function hint() { const r = G.r; if (G.mode !== 'play' || G.solved || !r) return; if (G.learn) return void climb(); if (!G.helped) { G.helped = true; G.tally.help++; ST.hint('귀띔'); } snd('bell', { g: .2 }); say('info', `귀띔 · ${html(r.hint)}`); }
function next() { if (G.mode !== 'play' || !G.solved || !$('ov').hidden) return; G.ri++; if (G.ri >= G.st.rounds.length) return finish(); round(); }
// 따라 풀기 끝: 별은 없고 다음 판이 열린다(연습판이면 모두)
function learnEnd() {
  const st = G.st, L = G.lt, nx = STAGES[st.id], first = !db.clear[1] && !db.learn[1] && st.id === 1; db.learn[st.id] = 1; save(); ST.end('clear', { points: 0 });
  snd('run', { notes: [5, 7, 9, 12], g: .2 }); feel('clear');
  ov('end', `<p class="over">${st.id} · ${chem(st.n)}</p><h2>따라 풀기 끝</h2><p class="lead">물음 ${L.n}개 가운데 귀띔 없이 한 번에 푼 것 ${L.clean}개 · 먼저 해 본 것 ${L.lab}개</p>
${first ? '<p class="lead">연습판을 따라 풀어 나머지 판이 모두 열렸습니다.</p>' : ''}<p class="lead sub">이제 해 보기 없이 혼자 풉니다. 막히면 언제든 다시 따라 풀 수 있습니다.</p>
<h3>이 판의 지름길</h3><ul class="facts">${st.rounds.map(r => `<li class="${db.miss[r.id] ? 'hot' : ''}">${chem(r.card.k)}</li>`).join('')}</ul>
<div class="row end"><button class="big" data-act="go" data-id="${st.id}" data-k="go">혼자 풀기</button>${nx ? `<button class="btn" data-act="stage" data-id="${nx.id}" data-k="nextst">${nx.id} · ${chem(nx.n)}</button>` : ''}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
  G.mode = 'end';
}
function finish() {
  if (G.learn) return learnEnd();
  const st = G.st, t = G.tally; t.ms = Date.now() - t.t0; stopClock();
  const s = CORE.stars(st, t), old = db.clear[st.id], first = !db.clear[1] && st.id === 1;
  if (!old || s.n > old.stars || (s.n === old.stars && t.ms < old.ms)) db.clear[st.id] = { stars: s.n, ms: t.ms, wrong: t.wrong };
  save(); ST.end('clear', { points: s.n });
  snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('clear'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 36, colors: [st.tone, '#fff', '#f2c04d'] });
  const nx = STAGES[st.id];
  ov('end', `<p class="over">${st.id} · ${chem(st.n)}</p><h2>판을 풀었습니다</h2><div class="stars">${[0, 1, 2].map(i => ART.star(s.n > i)).join('')}</div>
<ul class="why"><li class="${s.few ? 'on' : ''}">적은 시도 · 틀림 ${t.wrong}번</li><li class="${s.alone ? 'on' : ''}">도움 없음 · 귀띔 · 도감 ${t.help}번</li><li class="${s.fast ? 'on' : ''}">시간 · ${fmt(t.ms)} (기준 ${fmt(st.par * 1000)})</li></ul>
${first ? '<p class="lead">연습판을 풀어 나머지 판이 모두 열렸습니다.</p>' : ''}
<h3>이 판의 지름길</h3><ul class="facts">${st.rounds.map(r => `<li class="${db.miss[r.id] ? 'hot' : ''}">${chem(r.card.k)}</li>`).join('')}</ul>
<div class="row end">${nx ? `<button class="big" data-act="stage" data-id="${nx.id}" data-k="nextst">${nx.id} · ${chem(nx.n)}</button>` : ''}<button class="${nx ? 'btn' : 'big'}" data-act="stage" data-id="${st.id}" data-k="again">다시 하기</button><button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
  G.mode = 'end';
}

// ---------- 조작 ----------
const ACT = {
  stage: b => OLD ? go(+b.dataset.id) : intro(+b.dataset.id), go: b => go(+b.dataset.id), learn: b => go(+b.dataset.id, true), commit, labset: b => labSet(b.dataset.v), labreset: labReset, labopen: labOpen, close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how: () => how(), book,
  st: b => pickAt(b.dataset.id), ch: b => chooseAt(+b.dataset.i), next, hint,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { const busy = G.mode === 'play' && (ST.open() || G.ri > 0 || G.picked.length || G.rw); if (!busy) { if (G.mode === 'play') ST.end('quit'); return title(); } ov('quit', '<h2>이 판을 그만둘까요?</h2><p class="lead">푼 물음의 카드는 도감에 남습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); },
  quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); if (!['st', 'ch'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
const padList = () => [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && (b.id || b.dataset.k));
// 그 방향으로 나란히(겹쳐) 놓인 단추 가운데 가장 가까운 것. 없으면 null(틀이 줄 · 구역으로 옮긴다)
function ahead(d, cur) {
  if (!cur) return null; const p = cur.getBoundingClientRect(), px = p.left + p.width / 2, py = p.top + p.height / 2; let best = null, bs = 1e9;
  for (const q of padList()) { if (q === cur) continue; const r = q.getBoundingClientRect(), qx = r.left + r.width / 2, qy = r.top + r.height / 2, along = d === 1 ? px - qx : d === 2 ? qx - px : d === 3 ? py - qy : qy - py, lap = d < 3 ? Math.min(p.bottom, r.bottom) - Math.max(p.top, r.top) : Math.min(p.right, r.right) - Math.max(p.left, r.left), size = d < 3 ? Math.min(p.width, r.width) : Math.min(p.height, r.height);
    if (along <= Math.max(6, size * .4) || lap <= 4) continue; const sc = along + Math.abs(d < 3 ? qy - py : qx - px) * .05; if (sc < bs) { bs = sc; best = q; } }
  return best;
}
function step(dx, dy) {      // 자판 화살표: 나란히 놓인 것이 없으면 그쪽 반쪽에서 가장 가까운 것
  const ls = padList(), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus();
  let to = ahead(dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : 4, cur);
  if (!to) { const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, sd = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f > 6 && f + sd * 2.2 < bs) { bs = f + sd * 2.2; to = e; } } }
  if (to) to.focus();
}
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.mode === 'play') { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'play' || !$('ov').hidden) return;
  if (/^[1-9]$/.test(k)) chooseAt(+k - 1);
  else if (k === 'h' || k === 'H' || k === 'ㅗ') hint();
  else if ((k === 'n' || k === 'N' || k === 'ㅜ') && G.solved) next();
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode === 'title' ? 't' : 'r' + (G.r ? G.r.id : '') + (G.solved ? 's' : ''),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('stage')) || ls[0]
    : G.solved ? ls.find(e => e.dataset.act === 'next') || ls[0] : ls.find(e => e.classList.contains('guide')) || ls.find(e => e.dataset.act === 'ch') || ls.find(e => e.dataset.act === 'st') || ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#mapBox') ? 'map' : e.closest('#lab') ? 'lab' : e.closest('#side') ? 'side' : e.closest('.foot') ? 'foot' : '', wrap: () => false, dir: ahead,
  scroll: () => !$('ov').hidden ? $('ovBody') : G.mode === 'play' ? $('side') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => JU.unlock(),
  back: () => !$('ov').hidden ? (fixed() ? null : ovClose) : null,
  on: { x: () => { if ($('ov').hidden) next(); }, y: () => { if ($('ov').hidden) hint(); }, plus: () => { if ($('ov').hidden) book(); }, minus: () => { if ($('ov').hidden) how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) { db.how = true; begin(+Q.get('go') || 1, Q.has('learn')); }      // ?go=2&learn = 2판 따라 풀기로 바로
}
window.NS = { G, db: () => db, OLD, intro, go, begin, title, pick: pickAt, commit, labSet, labReset, labOpen, climb, choose: chooseAt, next, hint, ahead, test: { finish, book, how, render }, CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
