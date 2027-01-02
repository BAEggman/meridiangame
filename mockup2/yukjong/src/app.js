/* 육종가의 추리 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 글꼴에 없을 수 있는 위 · 아래 글자를 태그로: F₁ · (1/2)⁸ · Xᴬ
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUBS = '₀₁₂₃₄₅₆₇₈₉';
const tags = s => String(s).replace(/[₀-₉]+/g, m => '<sub>' + m.split('').map(c => SUBS.indexOf(c)).join('') + '</sub>').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '<sup>' + m.split('').map(c => SUPS.indexOf(c)).join('') + '</sup>').replace(/ⁿ/g, '<sup>n</sup>').replace(/ᴬ/g, '<sup>A</sup>').replace(/ᵃ/g, '<sup>a</sup>'), fmt = s => tags(esc(s));
const { STAGES, CARDS, CROSS, EPI, SEX, COL, FLOWER } = DATA, KEY = 'yukjong.v1';
let db = { sound: true, buzz: true, aBelow: false, done: {}, runs: {}, miss: {}, cards: {}, guided: {}, how: false, learn: {} };
const G = { S: null, mode: 'title', ovId: '', ovDone: null, guide: false, said: '', lastGuide: '' };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const OLD = Q.get('lv') === '2';      // 예전 흐름(판을 누르면 바로 시작 · 따라 풀기 없음). 검사(test/ui.cjs · nodom.cjs)가 쓴다

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), wait = ms => JU.wait(ms);
const P = () => G.S && CORE.cur(G.S), stg = () => STAGES[G.S.id - 1];
// 자주 틀린 것: 틀리면 하나 오르고 맞히면 조금씩 내려간다. 도감의 붉은 줄이 이것을 본다
const err = ([k, t]) => { const m = db.miss[k] || { n: 0, t }; m.n = Math.min(6, m.n + 1); m.t = t; db.miss[k] = m; save(); };
const fit = ([k]) => { const m = db.miss[k]; if (!m) return; m.n = Math.round((m.n - .34) * 100) / 100; if (m.n < .1) delete db.miss[k]; save(); };

// ---------- 첫 화면 ----------
function toggles() { document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note(); }
function padNote(s) { const el = $('padNote'); if (el) el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 고르기 · A 누르기 · B 닫기 · X 더 키우기 · Y 귀띔 · + 도감 · − 놀이법` : ''; }
const starTxt = s => [0, 1, 2].map(i => s && s[i] ? '★' : '☆').join('');
function title() {
  G.S = null; G.mode = 'title'; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  const open = i => i === 0 || db.done[i] || (!OLD && db.learn[i]) || Q.has('all');      // 앞 판을 풀면(따라 풀기만 끝내도) 다음이 열린다
  $('stages').innerHTML = STAGES.map((s, i) => { const d = db.done[s.id], on = open(i); return `<li><button class="stage${on && !d ? ' next' : ''}" data-act="stage" data-id="${s.id}" data-k="st${s.id}" ${on ? '' : 'disabled'} style="--a:${s.tone[0]};--b:${s.tone[1]}"><span class="no">${s.id}판</span><b>${fmt(s.n)}${s.guide ? ' <small>(연습)</small>' : ''}</b><em>${on ? fmt(s.lead) : '앞 판을 풀면 열립니다'}</em><span class="rec">${d ? starTxt(d.s) + `<small>틀림 ${d.wrong} · 계절 ${d.gens}</small>` : !OLD && db.learn[s.id] ? '<i class="lrn">따라 풂</i>' : ''}</span></button></li>`; }).join('');
  toggles(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); else if (G.S) render(); PD.sync(); }
const fixed = () => ['solve', 'clear'].includes(G.ovId);      // B · Esc 로 닫히지 않는 창(단추로 답해야 한다)
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>수수께끼 개체</b>의 숨은 것(유전자형 · 두 유전자의 배치 · 유전 방식)을 밝힙니다.</li>
<li><b>교배를 하나 고르면 한 계절</b>이 지나고 자손 수가 나옵니다.</li>
<li>자손은 확률로 나와 작은 표본은 흔들립니다. <b>더 키우기</b>는 같은 교배의 자손을 늘립니다(계절은 그대로).</li>
<li>답을 고릅니다. 틀리면 왜 틀렸는지 한 줄로 알려 줍니다. 막히면 <b>귀띔</b>.</li>
<li>별 셋: 틀리지 않기 · 귀띔과 도감 없이 · 목표 계절 안에.</li>
<li>판을 풀면 <b>핵심직관 카드</b>가 열려 도감에 모입니다.</li>${OLD ? '' : '<li><b>처음이면 「따라 풀기」부터.</b> 답을 펴 놓은 패로 먼저 보고, 같은 꼴을 덮은 패로 풉니다. 교배 결과 곁에 후보마다의 예상표가 붙습니다.</li>'}</ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
function cardHTML(c, o = {}) {
  if (o.locked) return `<div class="card locked"><div class="ct"><small>${c.id}판</small><b>${fmt(c.n)}</b></div><p class="note">${c.id}판을 풀면 열립니다.</p></div>`;
  const hotList = Object.keys(db.miss).filter(k => k.startsWith('yj:' + c.key)).sort((a, b) => db.miss[b].n - db.miss[a].n).slice(0, 2).map(k => db.miss[k].t);
  return `<div class="card"><div class="ct"><small>${c.id}판 · 핵심직관</small><b>${fmt(c.n)}</b></div><p class="short">${fmt(c.short)}</p>
<table><thead><tr>${c.head.map(h => `<th>${fmt(h)}</th>`).join('')}</tr></thead><tbody>${c.rows.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="note">${fmt(c.note)}</p>${hotList.length ? `<p class="hot">요즘 틀린 것: ${hotList.map(fmt).join(' · ')}</p>` : ''}</div>`;
}
function book() {
  if (G.S && !G.S.over && G.mode === 'game') { if (!G.S.help) { G.S.help = true; hud(); } ST.hint('도감'); }
  ov('book', `<h2>핵심직관 도감</h2><p class="over">판을 풀 때마다 한 장씩 열립니다${G.S && !G.S.learn ? ' · 판 도중에 펴면 「도움 없이」 별이 꺼집니다' : ''}.</p><div class="cards">${CARDS.map(c => cardHTML(c, { locked: !db.cards[c.id] && !Q.has('all') && !(G.S && G.S.learn && !G.S.over && stg().card === c.id) })).join('')}</div><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}

// 판 앞 창: 그 판의 핵심직관 카드를 먼저 보이고 따라 풀기 · 혼자 풀기를 고른다(?lv=2 는 이 창 없이 바로 시작)
function intro(id) {
  const st = STAGES[id - 1], card = CARDS.find(c => c.id === st.card), d = db.done[id], did = d || db.learn[id], n = st.puzzles.length;
  ov('intro', `<p class="over">${id}판 · ${fmt(st.n)}</p><h2>먼저 보는 카드</h2>${cardHTML(card)}
<ul class="ways"><li><b>따라 풀기</b>수수께끼마다 답을 <em>펴 놓은 패</em>로 먼저 보고, 같은 꼴을 <em>덮은 패</em>로 풉니다(${n * 2}걸음). 교배 결과 곁에 후보마다의 예상표가 붙습니다. 별은 없습니다.</li><li><b>혼자 풀기</b>수수께끼 ${n}개. 예상표 없이 자손 수만 보고 고릅니다. 별 셋.${d ? ` 지난 기록 ${starTxt(d.s)}` : ''}</li></ul>
<div class="row end"><button class="${did ? 'btn' : 'big'}" data-act="learn" data-id="${id}" data-k="learn">따라 풀기</button><button class="${did ? 'big' : 'btn'}" data-act="go" data-id="${id}" data-k="go">혼자 풀기</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`, G.S && G.S.over ? title : null);      // 끝난 판 위에서 열었으면 닫을 때 첫 화면으로
}

// ---------- 한 판 ----------
function begin(id, learn) { if (db.how) return start(id, learn); db.how = true; save(); how(() => start(id, learn)); }      // 처음에는 놀이법부터. 창을 닫아야 판이 열린다
function start(id, learn) {
  $('ov').hidden = true; G.ovId = ''; let run;
  if (learn) { run = +Q.get('seed') || 1 + Math.floor(Math.random() * 1e9); G.S = CORE.newStage(id, run, { plan: CORE.learnPlan(id, run) }); }      // 따라 풀기: 펴 놓은 패 → 덮은 패의 차례
  else { run = db.runs[id] || 0; db.runs[id] = run + 1; save(); G.S = CORE.newStage(id, run); }
  G.mode = 'game'; G.guide = !learn && !!STAGES[id - 1].guide && !db.guided[id] && (OLD || !db.learn[id]); G.lastGuide = ''; G.said = '';      // 연습판 화살표는 처음 온 사람이 혼자 풀기부터 고를 때만
  ST.begin('yukjong', { mode: learn ? '따라 풀기' : run ? '다시' : '처음', name: STAGES[id - 1].n, n: id });
  $('scrTitle').hidden = true; $('scrGame').hidden = false; document.body.dataset.mode = 'game'; $('said').innerHTML = '';
  const st = STAGES[id - 1]; $('scrGame').style.setProperty('--a', st.tone[0]); $('scrGame').style.setProperty('--b', st.tone[1]);
  render(); snd('chime', { g: .25 });
}
function hud() {
  const S = G.S, st = stg(), s = CORE.stars(S);
  $('where').innerHTML = S.learn ? `<b>${S.id}판</b> 따라 풀기 · ${Math.min(S.i + 1, S.P.length)} / ${S.P.length}` : `<b>${S.id}판</b> ${fmt(st.n)} · 수수께끼 ${Math.min(S.i + 1, S.P.length)} / ${S.P.length}`;
  $('gens').hidden = !!S.learn; $('stars').hidden = !!S.learn;      // 따라 풀기는 계절 · 별을 재지 않는다
  $('gens').innerHTML = `계절 <b>${S.gens}</b> · 목표 ${S.par}`;
  $('stars').innerHTML = s.map(x => `<span class="${x ? '' : 'off'}">★</span>`).join('');
}
const crossOf = (c, kind) => Object.assign({}, CROSS[c], CROSS[c][kind] || {});      // 판의 갈래에 맞춘 교배 이름 · 그림
function mystery() {
  const p = P(), d = p.def, t = p.truth;
  let pic, h, tag, intro;
  if (d.kind === 'mono') { pic = ART.herb({ glow: 1, leaf: 'round' }, { q: 1, size: 70 }); h = '수수께끼 빛풀'; tag = '빛남 · AA 또는 Aa'; intro = d.intro; }
  else if (d.kind === 'two') { pic = ART.herb({ glow: 1, leaf: 'round' }, { q: 1, size: 70 }); h = 'AaBb 빛풀'; tag = '배치를 모름'; intro = d.intro; }
  else if (d.kind === 'map') { pic = ART.herb({ glow: 1, leaf: 'round' }, { q: 1, size: 70 }); h = 'F₁ 빛풀 (AaBb)'; tag = d.ask === 'dist' ? '배치를 앎 · 거리를 모름' : d.ask === 'aabb' ? '배치와 거리를 앎' : '거리를 앎 · 배치를 모름'; intro = d.intro(t.arr, t.r); }
  else if (d.kind === 'epi') { const e = EPI[t], ph = g => CORE.PHEN.epi(t)(g), nm = k => FLOWER.find(f => f[0] === k)[1]; pic = ART.herb({ flower: ph('AaBb') }, { q: 1, size: 70 }); h = 'F₁ 빛풀 (AaBb)'; tag = '꽃 색을 정하는 두 유전자';
    intro = `${nm(ph(e.pg[0]))} 순계 × ${nm(ph(e.pg[1]))} 순계 → F₁ 은 모두 ${nm(ph('AaBb'))}. 두 유전자는 서로 다른 염색체에 있습니다.`; }
  else { pic = ART.mouse('m', 1, { size: 56 }) + ART.mouse('f', 1, { size: 56 }); h = '은빛 꼬리 구름쥐'; tag = '은빛 계통 × 보통 계통 (순계)'; intro = d.intro; }
  $('mystery').className = p.open ? 'open' : G.S.learn ? 'shut' : '';
  $('mystery').innerHTML = `<div class="pic">${pic}</div><h3>${fmt(h)}</h3><span class="tag">${fmt(p.open ? '펴 놓은 패 · ' + openLabel(p) : G.S.learn ? '덮은 패 · ' + tag : tag)}</span><p>${fmt(intro)}</p>`;
}
// 펴 놓은 패의 이름(답). 후보가 숫자인 수수께끼(거리 재기 · aabb 셈)는 풀어 둔 셈이 답을 보여 준다
const openLabel = p => { const d = p.def, t = p.truth; return d.kind === 'mono' ? t : d.kind === 'two' ? CORE.ARR[t.arr] : d.kind === 'map' ? (d.ask === 'arr' ? CORE.ARR[t.arr] : '풀어 둔 셈') : d.kind === 'epi' ? `${EPI[t].ratio} · ${EPI[t].n}` : SEX[t].n; };
// 예상표(따라 풀기): 이 교배에서 후보마다 나올 자손. 펴 놓은 패에서는 답의 줄을 밝히고, 마지막 덮은 패에서는 표를 덮어 둔다(들춰 볼 수 있다)
function expHTML(p, c) {
  const E = CORE.expect(p, c); if (!E) return '';
  if (p.cover && !p.peek[c]) return `<div class="exp shut"><span>예상표를 덮어 두었습니다. 후보마다 이 교배에서 무엇이 나올지 먼저 떠올려 보세요.</span><button class="peek" data-act="peek" data-c="${c}" data-k="pk-${c}">들춰 보기</button></div>`;
  const kind = p.def.kind === 'map' ? 'two' : p.def.kind, seg = (x, f) => `<u style="width:${CORE.r1(f * x.p)}%;--c:${barColor(kind, x.k)}"></u>`;
  const mini = r => kind === 'sex' ? ['m', 'f'].map(sx => `<span class="half">${r.probs.filter(x => x.k[0] === sx && x.p > 1e-9).map(x => seg(x, 200)).join('')}</span>`).join('') : r.probs.filter(x => x.p > 1e-9).map(x => seg(x, 100)).join('');
  return `<div class="exp"><h4>예상표 · 이 교배에서 후보마다 나올 자손${p.open ? '' : ' — 위의 자손과 같은 줄을 찾으세요'}</h4><ul>${kind === 'sex' ? '<li class="hd"><b></b><span class="mini two lab"><i>아들</i><i>딸</i></span><em></em></li>' : ''}${E.rows.map(r => { const on = p.open && r.id === E.truth; return `<li class="${on ? 'on' : ''}" data-id="${esc(r.id)}"><b>${fmt(r.name)}</b><span class="mini${kind === 'sex' ? ' two' : ''}">${mini(r)}</span><em>${fmt(r.say)}${on ? ' <i class="tagp">펴 놓은 패</i>' : ''}</em></li>`; }).join('')}</ul><p class="xn">${fmt(E.note)}</p></div>`;
}
// 자손 수를 16칸(자가수분) · 4칸(검정교배) 비로 바꾼 줄(따라 풀기의 꽃 색 판)
const convHTML = (r, c) => { const n = c === 'self2' ? 16 : 4; return `<p class="conv"><b>${n}칸으로 바꾸면</b> ≈ ${r.cls.map((x, i) => [x.n.replace(' 꽃', ''), CORE.r1(n * r.counts[i] / r.N)]).filter((x, i) => r.counts[i] > 0).map(x => x[0] + ' ' + x[1]).join(' : ')} <small>(자손 수 ÷ ${CORE.r1(r.N / n)})</small></p>`; };
// 교배 단추. 한 번 한 교배는 그 자리에서 「더 키우기」 단추가 된다(같은 교배의 자손을 늘린다 · 계절은 그대로)
function crosses() {
  const p = P(), d = p.def;
  $('crosses').innerHTML = d.crosses.map(c => { const X = crossOf(c, d.kind), r = p.res[c], ic = X.sex ? ART.mouse(X.sex[0], 1, { size: 40 }) : ART.herb(X.art, { size: 34 }), shut = p.phase === 'done';
    if (!r) return `<button class="cross" data-act="cross" data-c="${c}" data-k="x-${c}" ${shut ? 'disabled' : ''}><i>${ic}</i><b>${fmt(X.n)}</b><em>${fmt(X.who)}</em><span class="cost">한 계절</span></button>`;
    const left = d.max - r.k;
    return `<button class="cross grown" data-act="more" data-c="${c}" data-k="x-${c}" ${left > 0 && !shut ? '' : 'disabled'}><i>${ic}</i><b>${fmt(X.n)}</b><em>${left > 0 ? `더 키우기 +${d.more} · 지금 ${r.N}` : `다 키웠음 · ${r.N}`}</em><span class="cost">${left > 0 ? '계절 그대로' : '했음 ✓'}<kbd class="padonly">X</kbd><kbd class="keyonly">X</kbd></span></button>`; }).join('');
}
const barColor = (kind, k) => kind === 'mono' ? ART.MONOC[k] : kind === 'epi' ? COL[k] : kind === 'sex' ? (k[1] === '1' ? '#9fb4d8' : ART.FUR) : ART.TWOC[k];
function rowHTML(kind, c, n, N) { return `<li class="${n ? '' : 'zero'}"><i>${ART.icon(c, kind === 'sex' ? 34 : 26)}</i><span class="nm">${c.code ? `<b>${fmt(c.code)}</b>` : ''}${fmt(c.n)}</span><span class="bar"><u style="width:${N ? 100 * n / N : 0}%;--c:${barColor(kind, c.k)}"></u></span><span class="ct">${n}</span><span class="pc">${N ? CORE.r1(100 * n / N) : 0} %</span></li>`; }
function field() {
  const p = P(), d = p.def, L = !!G.S.learn, W = L ? CORE.work(p) : null, work = W ? `<p class="work"><b>${p.open ? '풀어 둔 셈' : '빈칸 셈'}</b>${fmt(p.open ? W.full : W.blank)}</p>` : '';
  if (!p.order.length) { $('field').innerHTML = work + `<div class="empty">${d.par === 0 ? '교배하기 전에 셈해서 고를 수 있습니다.<br>자가수분으로 확인해도 됩니다(한 계절).' : '교배를 고르면<br>한 계절 뒤에 자손이 나옵니다.'}</div>`; return; }
  $('field').innerHTML = work + p.order.map(c => { const r = p.res[c], X = crossOf(c, d.kind), more = L ? (d.kind === 'epi' ? convHTML(r, c) : '') + expHTML(p, c) : '';
    const head = `<header><h3>${fmt(X.n)}</h3><span class="n">${fmt(X.who)}</span><span class="sp"></span><span class="n">자손 <b>${r.N}</b>${r.k ? ` (더 키움 ${r.k})` : ''}</span></header>`;
    if (d.kind === 'sex') { const at = k => r.counts[r.cls.findIndex(x => x.k === k)], m = at('m1') + at('m0'), f = at('f1') + at('f0'), row = k => rowHTML('sex', r.cls.find(x => x.k === k), at(k), k[0] === 'm' ? m : f);
      return `<div class="res" data-c="${c}">${head}<div class="sexed"><div><h4>아들 ${m}</h4><ul class="cls">${row('m1')}${row('m0')}</ul></div><div><h4>딸 ${f}</h4><ul class="cls">${row('f1')}${row('f0')}</ul></div></div>${more}</div>`; }
    return `<div class="res" data-c="${c}">${head}<ul class="cls">${r.cls.map((x, i) => rowHTML(d.kind, x, r.counts[i], r.N)).join('')}</ul>${more}</div>`; }).join('');
}
function askbar() {
  const p = P(), a = CORE.ask(p);
  if (p.phase === 'done') { $('q').innerHTML = ''; $('opts').innerHTML = ''; return; }
  $('q').innerHTML = (a.follow ? '<span class="tag">덤</span>' : '') + fmt(a.q);
  $('opts').innerHTML = a.ready ? a.list.map(([id, t], i) => { const no = p.tried.includes(p.phase + ':' + id), shown = !!p.open && id === a.ans; return `<button class="opt${no ? ' no' : ''}${shown ? ' shown' : ''}" data-act="ans" data-id="${esc(id)}" data-k="o-${esc(id)}" ${no ? 'disabled' : ''}>${fmt(t)}${shown ? '<small>펴 놓은 패</small>' : ''}<kbd class="keyonly">${i + 1}</kbd></button>`; }).join('') : '<span class="wait">교배를 해서 자손을 본 뒤에 고릅니다.</span>';
}
function say(cls, html) { $('said').innerHTML = `<p class="${cls}">${html}</p>`; JU.enter($('said').firstChild, { y: 8 }); G.said = cls; }
function toast(html, ms) { const t = document.createElement('div'); t.className = 'ts'; t.innerHTML = html; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 1600); }
// 연습판: 지금 누를 곳에 화살표와 말
function guideStep() {
  const p = P(); if (!G.guide || !p || p.phase === 'done') return null;
  if (!p.order.length) return { sel: '[data-act="cross"][data-c="test1"]', say: p.n === 0 ? '수수께끼 빛풀은 빛납니다. AA 인지 Aa 인지는 겉으로 모릅니다. 어두운 빛풀(aa)과 <b>검정교배</b>해 봅시다.' : '이번에도 <b>검정교배</b>부터 해 봅시다.' };
  const r = p.res.test1 || p.res.self1, dark = r.counts[1], base = p.res.test1 ? '1/2' : '3/4';
  if (dark) return { sel: '[data-act="ans"][data-id="Aa"]', say: `어두운 자손이 ${dark} 그루 나왔습니다. aa 는 양쪽 부모에게서 a 를 하나씩 받아야 하니, 수수께끼 빛풀도 a 를 가졌습니다 → <b>Aa</b>.` };
  if (r.k < 1) return { sel: `[data-act="more"][data-c="${r.c}"]`, say: `${r.N} 그루가 모두 빛납니다. 그래도 Aa 일 수 있습니다(Aa 인데 ${r.N} 그루가 모두 빛날 확률 (${base})${CORE.sup(r.N)}). <b>더 키워</b> 봅시다.` };
  return { sel: '[data-act="ans"][data-id="AA"]', say: `${r.N} 그루가 모두 빛납니다. Aa 였다면 이럴 확률은 (${base})${CORE.sup(r.N)} — 거의 없습니다 → <b>AA</b>.` };
}
// 따라 풀기: 지금 할 일 한 줄(화살표는 없다 — 고르는 일은 사람이 한다)
function learnStep() {
  const S = G.S, p = P(); if (!S || !S.learn || !p || p.phase !== 'main') return null;
  const d = p.def, calc = d.kind === 'map' && d.ask !== 'arr', crossed = p.order.length > 0, what = d.kind === 'sex' ? '집안' : '빛풀', name = esc(openLabel(p));
  if (p.open) {
    if (calc) return { say: crossed || d.par === 0 ? '<b>펴 놓은 패</b> 「풀어 둔 셈」을 한 줄씩 따라 읽고, 금빛 테두리의 답을 누르세요.' : '<b>펴 놓은 패</b> 교배를 하면 자손 수로 셈을 풀어 보입니다. 교배를 고르세요.' };
    return { say: crossed ? `<b>펴 놓은 패</b> 이 ${what}의 답은 「${name}」. 자손이 예상표의 그 줄과 같은지 보고, 금빛 테두리의 답을 누르세요.` : `<b>펴 놓은 패</b> 이 ${what}의 답은 「${name}」 입니다. 교배해서 어떤 자손이 나오는지 먼저 보세요.` };
  }
  if (calc) return { say: crossed || d.par === 0 ? '<b>덮은 패</b> 「빈칸 셈」의 빈칸(□)을 채워 답을 고르세요. 방금 풀어 보인 셈과 같은 차례입니다.' : '<b>덮은 패</b> 이번에는 숨겼습니다. 교배를 고르세요.' };
  if (!crossed) return { say: `<b>덮은 패</b> 이번에는 답을 숨겼습니다. 교배를 고르세요${d.crosses.length > 1 ? '(둘 다 해 봐도 됩니다)' : ''}.` };
  return { say: p.cover ? '<b>마지막 · 덮은 패</b> 예상표도 덮어 두었습니다. 후보마다 무엇이 나올지 먼저 떠올리고, 막히면 들춰 보세요.' : '<b>덮은 패</b> 위의 자손이 예상표의 어느 줄과 같은지 찾아 답을 고르세요. 비슷한 줄이 둘이면 더 키우거나 다른 교배를 해 봅니다.' };
}
function render() {
  if (!G.S || G.S.over) return; hud(); mystery(); crosses(); field(); askbar();
  document.querySelectorAll('.point').forEach(e => e.classList.remove('point'));
  const g = guideStep() || learnStep(); if (g) { const el = g.sel ? document.querySelector(g.sel) : null; if (el) el.classList.add('point'); if (g.say !== G.lastGuide) { G.lastGuide = g.say; say('guide', tags(g.say)); } }
  document.querySelector('[data-act="hint"]').classList.toggle('lit', !G.guide && P().wrong > 0 && !G.S.help);
  PD.sync();
}

// ---------- 하는 일 ----------
function doCross(c) {
  const S = G.S; if (!S || !$('ov').hidden) return; const r = CORE.cross(S, c); if (!r) return;
  snd('brush', { g: .35 }); feel('sow', { on: document.querySelector(`[data-c="${c}"]`) }); render();
  const el = document.querySelector(`.res[data-c="${c}"]`); if (el) { JU.enter(el, { y: 16 }); el.scrollIntoView && el.scrollIntoView({ block: 'nearest' }); }
  snd('pop', { g: .25, at: .2 }); if (!G.guide && !S.learn) say('info', `${fmt(crossOf(c, P().def.kind).n)} — 한 계절이 지나 자손 ${r.N} 마리가 났습니다.`);
}
function doMore(c) {
  const S = G.S, p = P(); if (!S || !$('ov').hidden || !p) return; const k = c || [...p.order].reverse().find(x => p.res[x].k < p.def.max); if (!k) return;
  const r = CORE.more(S, k); if (!r) return; snd('pop', { g: .3 }); snd('pop', { g: .2, at: .09 }); feel('grow', { on: document.querySelector(`.res[data-c="${k}"]`) }); render(); toast(`같은 교배에서 자손 +${p.def.more} · 모두 ${r.N}`);
}
async function doAns(id) {
  const S = G.S; if (!S || !$('ov').hidden) return; const p = P(), r = CORE.answer(S, id); if (!r) return;
  const seen = !!S.learn && (p.open || !p.cover || Object.keys(p.peek).length > 0 || !!CORE.work(p));      // 따라 풀기: 답 · 예상표 · 풀어 둔 셈을 보고 고른 답은 「도움」
  const help = S.help || G.guide || seen, k = [r.key[0], r.key[1]];
  ST.ask(r.ok ? { right: [k], hint: help, q: r.q, a: r.pick } : { wrong: [k], q: r.q, a: r.pick });
  const btn = document.querySelector(`[data-act="ans"][data-id="${id}"]`);
  if (!r.ok) { if (!p.open) err(k); snd('thud', { g: .5 }); feel('wrong', { on: btn }); if (btn) JU.shake(btn, { n: 5, d: 7 }); render(); say('bad', `<b>✗</b> ${fmt(r.why)}${!S.help && !G.guide ? ' <em>막히면 귀띔(Y · H).</em>' : ''}`); return; }
  if (!help) fit(k); snd('pluck', { f: JU.note(9), g: .3 }); feel('good', { on: btn }); if (btn) { btn.classList.add('yes'); JU.punch(btn, { s: 1.12 }); }
  if (r.next === 'follow') { render(); say('good', `<b>✓</b> 맞았습니다 — ${fmt(r.pick)}. 덤 문제 하나만 더.${S.learn ? ` <em>첫 걸음: ${fmt(CORE.hint(p))}</em>` : ''}`); return; }
  say('good', `<b>✓</b> 맞았습니다 — ${fmt(r.pick)}.`); render(); await wait(450); if (G.S === S && P() === p) solveOv();
}
function solveOv() {
  const p = P(), s = CORE.solve(p), figs = ART.solve(p), last = G.S.i === G.S.P.length - 1; snd('bell', { g: .25 });
  const L = !!G.S.learn, go = L ? (last ? '따라 풀기 끝내기' : p.open ? '패를 덮고 같은 꼴 풀기' : '다음 패') : last ? '판 끝내기' : '다음 수수께끼';
  ov('solve', `<p class="over">${L ? `${G.S.id}판 따라 풀기 · ${G.S.i + 1} / ${G.S.P.length} · ${p.open ? '펴 놓은 패' : '덮은 패'}` : `${G.S.id}판 · 수수께끼 ${G.S.i + 1} / ${G.S.P.length}`}</p><h2>${fmt(s.h)}</h2><ul class="lines">${s.t.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>
<div class="figs">${figs.map(([cap, svg]) => `<figure class="fig">${svg}<figcaption>${fmt(cap)}</figcaption></figure>`).join('')}</div>
<div class="row end"><button class="big" data-act="next" data-k="next">${go}</button></div>`);
}
function next() {
  const S = G.S; if (!S || !CORE.advance(S)) return; $('ov').hidden = true; G.ovId = '';
  if (S.over) return finish();
  G.lastGuide = ''; $('said').innerHTML = ''; render(); if (!G.guide && !S.learn) say('info', `수수께끼 ${S.i + 1} / ${S.P.length}`);
}
// 따라 풀기 끝: 별은 없고, 카드가 도감에 들어가고 다음 판이 열린다
function learnEnd() {
  const S = G.S, st = stg(), card = CARDS.find(c => c.id === st.card), shut = S.P.filter(p => !p.open), clean = shut.filter(p => p.wrong === 0).length, nx = STAGES[S.id];
  const fresh = !db.cards[card.id]; db.cards[card.id] = 1; db.learn[S.id] = 1; save();
  ST.end('clear', { points: 0 }); snd('run', { notes: [5, 7, 9, 12], g: .2 }); feel('clear');
  ov('clear', `<p class="over">${S.id}판 · ${fmt(st.n)}</p><h2>따라 풀기 끝</h2><p class="lead">덮은 패 ${shut.length}개 가운데 한 번에 맞힌 것 ${clean}개${fresh ? ' · 핵심직관 카드가 도감에 들어갔습니다.' : ''}</p>
<p class="lead sub">이제 예상표 없이 혼자 풉니다. 막히면 언제든 다시 따라 풀 수 있습니다.</p>${cardHTML(card)}
<div class="row end"><button class="big" data-act="go" data-id="${S.id}" data-k="go">혼자 풀기</button>${nx ? `<button class="btn" data-act="stage" data-id="${nx.id}" data-k="nexts">${nx.id}판으로</button>` : ''}<button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
  G.S.over = true;
}
function finish() {
  if (G.S.learn) return learnEnd();
  const S = G.S, st = stg(), s = CORE.stars(S), n = s.filter(Boolean).length, old = db.done[S.id], card = CARDS.find(c => c.id === st.card);
  if (!old || n > old.s.filter(Boolean).length || (n === old.s.filter(Boolean).length && S.wrong < old.wrong)) db.done[S.id] = { s, wrong: S.wrong, gens: S.gens };
  const fresh = !db.cards[card.id]; db.cards[card.id] = 1; if (st.guide) db.guided[S.id] = 1; save();
  ST.end('clear', { points: n }); snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('clear'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 36, colors: st.tone.concat('#fff'), speed: 480 });
  const nx = STAGES[S.id], lab = ['틀리지 않음', '귀띔 · 도감 없이', `계절 ${S.gens} / 목표 ${S.par}`];
  ov('clear', `<p class="over">${S.id}판 · ${fmt(st.n)}</p><h2>풀었습니다</h2><div class="stars3">${s.map((x, i) => `<span class="${x ? 'on' : ''}"><i>★</i>${lab[i]}</span>`).join('')}</div>
<p class="lead">틀린 답 ${S.wrong} · 쓴 계절 ${S.gens}${fresh ? ' · 새 핵심직관 카드가 도감에 들어갔습니다.' : ''}</p>${cardHTML(card)}
<div class="row end">${nx ? `<button class="big" data-act="stage" data-id="${nx.id}" data-k="nexts">${nx.id}판으로</button>` : ''}<button class="${nx ? 'btn' : 'big'}" data-act="stage" data-id="${S.id}" data-k="again">다시 하기</button><button class="btn" data-act="home" data-k="home">판 고르기</button></div>`);
  G.S.over = true;
}
function doHint() {
  const S = G.S, p = P(); if (!S || !p || p.phase === 'done' || !$('ov').hidden) return;
  if (!S.help) { S.help = true; ST.hint('귀띔'); } snd('chime', { g: .2 }); feel('tap'); hud(); render(); say('info', `<b>귀띔</b> ${fmt(CORE.hint(p))}`);
}

// ---------- 조작 ----------
const ACT = {
  stage: b => { const id = +b.dataset.id; if (OLD) return begin(id); intro(id); },      // 판을 누르면 판 앞 창(카드 먼저)
  go: b => begin(+b.dataset.id), learn: b => begin(+b.dataset.id, true),
  peek: b => { const p = P(); if (!p || !p.peek || !$('ov').hidden) return; p.peek[b.dataset.c] = 1; render(); },      // 덮어 둔 예상표 들춰 보기
  close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how: () => how(), bookAll: book, book,
  cross: b => doCross(b.dataset.c), more: b => doMore(b.dataset.c), ans: b => doAns(b.dataset.id), next, hint: doHint,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (!G.S || G.S.over || !G.S.gens) { if (G.S && !G.S.over) ST.end('quit'); return title(); } ov('quit', '<h2>이 판을 그만둘까요?</h2><p class="lead">다음에 다시 하면 수수께끼의 답이 바뀔 수 있습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); },
  quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); if (!['ans', 'cross', 'more'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.S) { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'game' || !$('ov').hidden || !G.S || G.S.over) return;
  if (/^[1-9]$/.test(k)) { const b = document.querySelectorAll('#opts .opt')[+k - 1]; if (b && !b.disabled) doAns(b.dataset.id); }
  else if (k === 'x' || k === 'X' || k === 'ㅌ') { if (!e.repeat) doMore(); }
  else if (k === 'h' || k === 'H' || k === 'ㅗ') { if (!e.repeat) doHint(); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl,
  ctx: () => { if (!$('ov').hidden) return 'o' + G.ovId; if (G.mode === 'title') return 't'; const p = P(); return p ? `g${G.S.id}-${G.S.i}-${p.phase}-${p.order.length}-${p.tried.length}-${p.peek ? Object.keys(p.peek).length : 0}` : 'g'; },
  pick: (ls, ctx) => {
    if (ctx[0] === 'o') return ls.find(e => e.classList.contains('big')) || ls[0];
    if (ctx === 't') return ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('stage')) || ls[0];
    const g = ls.find(e => e.classList.contains('point')); if (g) return g;
    const p = P(); if (p && !p.order.length && p.def.par > 0) return ls.find(e => e.classList.contains('cross')) || ls[0];
    return ls.find(e => e.classList.contains('shown')) || ls.find(e => e.classList.contains('opt')) || ls.find(e => e.classList.contains('cross')) || ls[0];      // 펴 놓은 패에서는 금빛 테두리의 답부터
  },
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#who') ? 'who' : e.closest('#field') ? 'field' : e.closest('#askbar') ? 'ask' : e.closest('.foot') ? 'foot' : e.closest('#stages') ? 'stages' : '',
  wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : G.mode === 'game' ? $('field') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); },
  back: () => !$('ov').hidden ? (G.ovId === 'clear' ? null : fixed() ? PD.wait : ovClose) : null,
  on: { x: () => { if (G.mode === 'game' && $('ov').hidden) doMore(); }, y: () => { if (G.mode === 'game' && $('ov').hidden) doHint(); }, plus: () => { if ($('ov').hidden) book(); }, minus: () => { if ($('ov').hidden) how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) start(+Q.get('go') || 1, Q.has('learn'));      // ?go=2&learn = 2판 따라 풀기로 바로
}
window.YJ = { G, db: () => db, OLD, intro, begin, start, title, render, cross: doCross, more: doMore, ans: doAns, next, hint: doHint, book, how, finish, solveOv, CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
