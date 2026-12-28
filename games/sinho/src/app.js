/* 신호탑 — 화면 · 소리 · 조작. 규칙은 core.js(CORE), 자료는 data.js(DATA), 그림은 art.js(ART). */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chem = s => esc(s).replace(/²⁺/g, '<sup>2+</sup>').replace(/⁺/g, '<sup>+</sup>').replace(/⁻/g, '<sup>−</sup>').replace(/₂/g, '<sub>2</sub>').replace(/₃/g, '<sub>3</sub>');      // 글꼴에 없는 위 · 아래 글자를 태그로
const { NODES, PLAIN, EDGE, KIND, ENEMY, FLOORS, ROWS, RELIC } = DATA, KEY = 'sinho.v1';
let db = { sound: true, music: true, buzz: true, aBelow: false, clear: {}, miss: {}, guided: {}, how: false, save: null };
const G = { run: null, F: null, node: null, mode: 'title', ovId: '', ovDone: null, busy: false, aim: 0, arm: 0, peek: false, guide: false, tally: null, V: { hp: 0, blk: 0 }, said: null, R: Math.random };
const Q = new URLSearchParams(location.search), hot = window.claude && window.claude.hot;
const nm = id => DATA.card(id).n, edgeKey = (a, b) => 'sg:' + a + '>' + b, edgeName = (a, b) => `${nm(a)} → ${nm(b)}`;
// 화살표마다 틀린 정도. 틀리면 하나 오르고 맞히면 조금씩 내려간다. 도감의 붉은 표가 이것을 본다
const err = k => { db.miss[k] = Math.min(6, (db.miss[k] || 0) + 1); save(); }, fit = k => { if (!db.miss[k]) return; db.miss[k] = Math.round((db.miss[k] - .34) * 100) / 100; if (db.miss[k] < .1) delete db.miss[k]; save(); };

function load(d) {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') db = Object.assign(db, s); } catch (e) { /* 저장소를 못 쓰는 곳에서는 기록 없이 논다 */ }
  if (d && d.db) db = Object.assign(db, d.db); JU.muted = !db.sound; JU.still = db.buzz === false;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 위와 같음 */ } if (hot && hot.snapshot) hot.snapshot(() => ({ db })); }
const snd = (n, o) => JU.play(n, o), feel = (n, o) => JU.feel(n, o), wait = ms => JU.wait(ms);

// ---------- 음악 ----------
// 다섯 음으로 도는 느린 가락. 싸우는 동안에는 북이 붙고, 줄이 길어지면 한 옥타브 위가 겹친다
const TUNE = [[3, 0, 5, 0, 7, 0, 5, 0, 8, 0, 7, 0, 5, 3, 0, 0], [3, 0, 5, 0, 8, 0, 7, 5, 6, 0, 5, 0, 3, 0, 0, 0], [1, 0, 3, 0, 5, 0, 3, 0, 6, 0, 5, 0, 3, 1, 0, 0], [3, 5, 7, 0, 8, 0, 10, 8, 7, 0, 5, 0, 3, 0, 0, 0]], BASS = [0, 2, -1, 1];
function band(A, t, i) {
  const b = i % 16, bar = Math.floor(i / 16), m = TUNE[[0, 1, 2, 1, 0, 3, 2, 1][bar % 8]][b], play = G.mode === 'fight', long = G.F && G.F.line.length >= 4, low = G.run && G.run.hp < 18, v = G.run ? .8 : .6;
  if (m) { const f = JU.note(m); JU.osc(A, t, { f, dur: .3, g: .05 * v, a: .004, type: 'triangle' }); if (long) JU.osc(A, t, { f: f * 2, dur: .12, g: .016 * v, a: .002 }); }
  if (b % 4 === 0) JU.osc(A, t, { f: JU.note(BASS[bar % 4] - 5), dur: .36, g: .07 * v, a: .004, type: 'triangle', lp: 620 });
  if (play) { if (b % 8 === 0) JU.osc(A, t, { f: 110, f2: 50, glide: .06, dur: .16, g: .1, a: .002, drive: 1.6 }); if (b % 8 === 4) JU.nz(A, t, { f: 1600, dur: .06, g: .04, q: .8 }); if (b % 4 === 2) JU.nz(A, t, { type: 'highpass', f: 7000, dur: .02, g: .012 }); }
  if (low && b % 8 === 0) JU.osc(A, t, { f: 98, dur: .5, g: .05, type: 'sawtooth', lp: 300 });
}
function music() { if (db.sound && db.music && !JU.fast) { if (!JU.bed.on) JU.bed.start(band, 4 * 92); } else JU.bed.stop(); }

// ---------- 카드 ----------
const X = '<u>×증폭</u>';
function fxText(c) {
  if (!c.sig) return chem(c.text);
  const f = c.fx, out = [];
  if (c.start) out.push('새 줄을 엽니다');
  if (f.exec) out.push(`체력이 절반 아래인 적을 쓰러뜨립니다 · 아니면 피해 ${f.exec}${X}`);
  if (f.d) out.push(`피해 ${f.d}${X}`); if (f.da) out.push(`모든 적에게 ${f.da}${X}`); if (f.b) out.push(`방어 ${f.b}${X}`); if (f.heal) out.push(`회복 ${f.heal}${X}`);
  if (f.weak) out.push(`적 약화 ${f.weak}턴`); if (f.vuln) out.push(`적 취약 ${f.vuln}턴`); if (f.str) out.push(`힘 +${f.str}(이 층 내내)`); if (f.en) out.push(`기력 +${f.en}`); if (f.draw) out.push(`카드 ${f.draw}장`);
  return out.join(' · ');
}
const kindOf = c => c.tag || KIND[c.kind];
const face = id => { const c = DATA.card(id); return `<span class="cost">${c.cost}</span><b class="nm${c.n.length > 8 ? ' long' : ''}">${chem(c.n)}</b><i class="art">${ART.card(id)}</i><em class="kd">${esc(kindOf(c))}</em><span class="fx">${fxText(c)}</span>`; };
const mini = (id, cls) => `<span class="mini k-${DATA.card(id).kind} ${cls || ''}"><i>${ART.card(id)}</i><b>${chem(nm(id))}</b></span>`;
const small = (id, o) => `<li class="card small k-${DATA.card(id).kind}">${face(id)}${o && o.hook && DATA.card(id).hook ? `<span class="hook">${esc(DATA.card(id).hook)}</span>` : ''}</li>`;

// ---------- 첫 화면 ----------
function toggles() {
  document.querySelectorAll('[data-act="sound"]').forEach(b => { b.textContent = db.sound ? '소리 켬' : '소리 끔'; }); document.querySelectorAll('[data-act="music"]').forEach(b => { b.textContent = db.music ? '음악 켬' : '음악 끔'; });
  $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; PD.note && PD.note();
}
function padNote(s) { const el = $('padNote'); if (!el) return; el.textContent = s.on ? `컨트롤러 이어짐 · ${s.flip ? 'A 아래쪽 · B 오른쪽' : 'A 오른쪽 · B 아래쪽'} · 방향으로 카드 고르기 · A 내기 · X 턴 끝내기 · + 덱 · − 도감` : ''; }
function title() {
  G.run = null; G.F = null; G.mode = 'title'; G.busy = false; G.aim = G.arm = 0; $('scrGame').hidden = true; $('scrTitle').hidden = false; document.body.dataset.mode = 'title';
  const open = i => i === 0 || db.clear[i] || Q.has('all');      // 앞 층을 깨면 다음 층이 열린다
  $('floors').innerHTML = FLOORS.map((f, i) => { const c = db.clear[f.id], on = open(i), sv = db.save && db.save.run.floor === f.id; return `<li><button class="floor${c ? ' done' : ''}${on && !c ? ' next' : ''}" data-act="floor" data-id="${f.id}" data-k="fl${f.id}" ${on ? '' : 'disabled'} style="--a:${f.tone[0]};--b:${f.tone[1]}"><span class="no">${f.id}층</span><b>${chem(f.n)}</b><em>${on ? chem(f.lead) : '아래층을 오르면 열립니다'}</em><span class="rec">${sv ? '오르던 중 · ' + (db.save.run.row + 1) + '번째 줄' : c ? `올랐음 · 헛돎 ${c.wrong}번` : ''}</span></button></li>`; }).reverse().join('');
  toggles(); music(); PD.sync();
}

// ---------- 창 ----------
function ov(id, html, done) { G.ovId = id; G.ovDone = done || null; $('ovBody').className = 'v-' + id; $('ovBody').innerHTML = html; $('ov').hidden = false; $('ovBody').scrollTop = 0; JU.enter($('ovBox'), { y: 18 }); PD.sync(); }
function ovClose() { const f = G.ovDone; $('ov').hidden = true; G.ovId = ''; G.ovDone = null; if (f) f(); PD.sync(); }
const fixed = () => ['end', 'reward', 'relic', 'rest'].includes(G.ovId);      // B · Esc 로 닫히지 않는 창(단추로 답해야 한다)
function how(done) {
  ov('how', `<h2>놀이법</h2><ol class="steps">
<li><b>턴마다 기력 3</b>, 카드 다섯 장. 카드 왼쪽 위 숫자가 드는 기력입니다. 적 머리 위에는 다음에 할 일이 보입니다.</li>
<li><b>신호 카드는 줄에 잇습니다.</b> 기력 0 인 신호 카드로 줄을 열고, 그다음에 오는 것을 차례대로 냅니다. 예: 에피네프린 다음은 GPCR.</li>
<li><b>이을수록 증폭.</b> 줄이 한 칸 길어질 때마다 「×증폭」이 1 씩 커집니다. 넷째 카드의 「피해 3×증폭」은 12 입니다.</li>
<li><b>안 이어지는 카드를 내면 헛돕니다.</b> 기력 1 을 잃고 카드는 손에 남습니다. 어느 카드가 이어지는지는 알려 주지 않습니다. 헛돈 뒤에는 바른 다음 카드를 보여 줍니다.</li>
<li><b>줄을 끝까지 이으면</b> 줄이 비고 한 장을 더 뽑습니다. 「치기」 · 「막기」 같은 보통 카드는 줄과 상관없이 냅니다.</li>
<li><b>적은 줄을 끊습니다.</b> 가위꾼은 cAMP 를, 주저앉은 지게꾼은 G 단백질을, 지우개 심판은 인산화효소를 끕니다. 끊긴 카드와 그 뒤가 줄에서 빠집니다.</li>
<li>도감을 전투 중에 펴면 그 턴에 이은 것은 「도움 받음」으로 적힙니다.</li></ol>
<div class="row end"><button class="big" data-act="close" data-k="close">알겠습니다</button></div>`, done);
}
// 길 도감. 층 하나(fl) 또는 전부
function book(fl) {
  if (G.mode === 'fight' && !G.peek) { G.peek = true; ST.hint('도감'); }
  const fls = fl ? [FLOORS[fl - 1]] : FLOORS.filter((f, i) => i === 0 || db.clear[i] || db.clear[f.id] || db.guided[f.id] || Q.has('all'));
  const chain = p => `<div class="chain">${p.map((id, i) => (i ? `<span class="ar${db.miss[edgeKey(p[i - 1], id)] ? ' hot' : ''}">→</span>` : '') + mini(id)).join('')}</div><ul class="facts">${p.slice(1).map((id, i) => { const k = p[i] + '>' + id; return `<li class="${db.miss[edgeKey(p[i], id)] ? 'hot' : ''}">${chem(EDGE[k])}</li>`; }).join('')}</ul>`;
  ov('book', `<h2>신호 길 도감</h2><p class="lead">붉은 줄은 요즘 헛돈 자리입니다.</p>${fls.map(f => `<section><h3>${f.id}층 · ${chem(f.n)}</h3>${f.paths.map(chain).join('')}</section>`).join('')}
<section><h3>끄는 것</h3><ul class="facts">${['snip', 'idle', 'rub', 'pump', 'drop'].map(k => `<li><b>${esc(ENEMY[k].n)}</b>(${chem(ENEMY[k].sub)}) — ${chem(ENEMY[k].cutSay)}</li>`).join('')}</ul></section>
<div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}
function pile(which) {
  const F = G.F, list = which === 'deck' ? G.run.deck : which === 'draw' ? F.draw : F.disc, name = { deck: '덱', draw: '뽑을 더미', disc: '버린 더미' }[which];
  const ids = list.map(c => c.id).sort((a, b) => (NODES[a] ? 0 : 1) - (NODES[b] ? 0 : 1) || nm(a).localeCompare(nm(b), 'ko'));
  ov('pile', `<h2>${name} · ${ids.length}장</h2>${which === 'draw' ? '<p class="lead">차례는 섞여 있습니다.</p>' : ''}<ul class="cards">${ids.map(id => small(id)).join('') || '<li class="none">비었습니다</li>'}</ul><div class="row end"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
}
function intro(id) {
  const f = FLOORS[id - 1], sv = db.save && db.save.run.floor === id;
  ov('intro', `<p class="over">${id}층</p><h2>${chem(f.n)}</h2><p class="lead">${chem(f.lead)}</p>
<p class="starts">여는 신호: ${f.deck.filter(c => NODES[c] && NODES[c].start).map(c => mini(c)).join(' ')}</p>
<p class="fine">전투 넷과 우두머리 <b>${esc(ENEMY[f.boss].n)}</b>. 덱 ${f.deck.length}장으로 시작합니다.</p>
<div class="row end">${sv ? `<button class="big" data-act="resume" data-k="resume">이어 오르기</button><button class="btn" data-act="go" data-id="${id}" data-k="go">처음부터</button>` : `<button class="big" data-act="go" data-id="${id}" data-k="go">오르기</button>`}<button class="btn" data-act="bookOf" data-id="${id}" data-k="peek">길 미리 보기</button><button class="btn" data-act="close" data-k="close">닫기</button></div>`);
}

// ---------- 한 층 ----------
function start(id) {
  $('ov').hidden = true; G.ovId = ''; db.save = null;
  G.run = CORE.newRun(id, Math.floor(Math.random() * 2 ** 31)); G.tally = { made: 0, wrong: 0, miss: {}, picked: [] };
  G.guide = !db.guided[id];
  ST.begin('sinho', { mode: '오르기', name: FLOORS[id - 1].n, n: id });
  showGame(); toMap();
}
function resume() {
  const s = db.save; if (!s) return; $('ov').hidden = true; G.ovId = ''; G.run = s.run; G.tally = s.tally; G.guide = false;
  ST.begin('sinho', { mode: '이어 오르기', name: FLOORS[G.run.floor - 1].n, n: G.run.floor });
  showGame(); toMap();
}
function showGame() { $('scrTitle').hidden = true; $('scrGame').hidden = false; }
function keep() { db.save = { run: G.run, tally: G.tally }; save(); }
function hud() {
  const r = G.run, f = FLOORS[r.floor - 1], hp = G.mode === 'fight' ? G.V.hp : r.hp;
  $('where').innerHTML = `<b>${r.floor}층</b> ${chem(f.n)} · ${Math.min(r.row + 1, ROWS.length)} / ${ROWS.length}`;
  const h = $('hp'); h.setAttribute('aria-valuemax', r.max); h.setAttribute('aria-valuenow', hp); h.querySelector('b').style.width = Math.max(0, 100 * hp / r.max) + '%'; h.querySelector('span').textContent = `체력 ${hp} / ${r.max}`; h.classList.toggle('low', hp < r.max * .3);
  $('relics').innerHTML = r.relics.map(k => `<span class="relic" title="${esc(RELIC[k].n + ' — ' + RELIC[k].text)}">${ART.relic[k]}</span>`).join('') + (r.str ? `<span class="chip str">힘 +${r.str}</span>` : '');
}
const nodeSay = (n, run) => { const f = FLOORS[run.floor - 1]; return n[0] === 'r' ? ['쉼터', `체력 +${Math.min(run.max - run.hp, Math.round(run.max * CORE.TUNE.heal))}`] : n[0] === 't' ? ['보물', '유물 하나'] : n[0] === 'b' ? ['우두머리', ENEMY[f.boss].n] : [n[0] === 'e' ? '센 적' : '전투', f.foes[n[1]].map(e => ENEMY[e].n).join(' · ') + (n[0] === 'e' ? ' · 이기면 유물' : '')]; };
function toMap() {
  G.mode = 'map'; G.F = null; G.busy = false; document.body.dataset.mode = 'map'; $('map').hidden = false; $('fight').hidden = true; keep(); hud();
  const r = G.run;
  $('map').innerHTML = `<ol class="tower">${ROWS.map((row, ri) => `<li class="${ri < r.row ? 'past' : ri === r.row ? 'now' : 'far'}">${row.map((n, i) => { const [a, b] = nodeSay(n, r), went = G.tally.picked[ri] === i; return `<button class="node t-${n[0]}${went ? ' went' : ''}" data-act="node" data-i="${i}" data-k="n${ri}_${i}" ${ri === r.row ? '' : 'disabled'}><i>${ART.icon[n[0]]}</i><b>${a}</b><em>${chem(b)}</em></button>`; }).join('')}</li>`).reverse().join('')}</ol><p class="fine">줄마다 하나를 골라 위로 오릅니다.</p>`;
  music(); PD.sync();
}
function enter(i) {
  const r = G.run, n = CORE.choices(r)[i]; if (!n) return; G.node = n; G.tally.picked[r.row] = i;
  if (n[0] === 'r') { const got = CORE.rest(r); snd('fire', { g: .3 }); feel('good'); hud(); return ov('rest', `<div class="pic">${ART.icon.r}</div><h2>쉼터</h2><p class="lead">체력을 ${got} 되찾았습니다.</p><div class="row end"><button class="big" data-act="next" data-k="next">오르기</button></div>`); }
  if (n[0] === 't') return relic(next);
  G.F = CORE.fight(r, CORE.foesAt(r, n), Math.floor(Math.random() * 2 ** 31)); G.mode = 'fight'; G.peek = false; G.aim = G.arm = 0; G.V = { hp: G.F.p.hp, blk: G.F.p.blk }; G.said = null;
  document.body.dataset.mode = 'fight'; $('map').hidden = true; $('fight').hidden = false; { const tn = FLOORS[r.floor - 1].tone; $('fight').style.setProperty('--a', tn[0]); $('fight').style.setProperty('--b', tn[1]); } $('line').innerHTML = ''; $('said').innerHTML = ''; snd('drum', { g: .5 }); music();
  G.F.take(); render(); deal();
  if (G.guide) say('info', '빛나는 카드가 지금 줄에 이어지는 카드입니다. 이 층의 첫 줄을 다 이을 때까지만 알려 줍니다.');
}
function next() { $('ov').hidden = true; G.ovId = ''; CORE.advance(G.run); if (G.run.over) return finish(true); toMap(); }
function relic(done) {
  const k = CORE.relicPick(G.run, Math.random); if (!k) return done();
  G.run.relics.push(k); snd('coin', { g: .3 }); feel('coin'); hud();
  ov('relic', `<div class="pic">${ART.relic[k]}</div><p class="over">유물</p><h2>${esc(RELIC[k].n)}</h2><p class="lead">${esc(RELIC[k].text)}</p><div class="row end"><button class="big" data-act="got" data-k="got">챙기기</button></div>`, done);
}
function reward() {
  const ids = CORE.rewards(G.run, Math.random);
  ov('reward', `<h2>카드 한 장을 덱에 넣습니다</h2><ul class="cards pick">${ids.map(id => `<li><button class="card k-${DATA.card(id).kind}" data-act="take" data-id="${id}" data-k="rw-${id}">${face(id)}</button></li>`).join('')}</ul><div class="row end"><button class="btn" data-act="take" data-id="" data-k="skip">안 넣기</button></div>`);
}
function finish(win) {
  const r = G.run, t = G.tally, f = FLOORS[r.floor - 1], old = db.clear[r.floor];
  ST.end(win ? 'clear' : 'loss', { points: win ? r.hp : 0 }); db.save = null;
  if (win && (!old || t.wrong < old.wrong)) db.clear[r.floor] = { wrong: t.wrong, hp: r.hp };
  save();
  const miss = Object.keys(t.miss).sort((a, b) => t.miss[b] - t.miss[a]).slice(0, 8), nextF = FLOORS[r.floor];
  if (win) { snd('run', { notes: [5, 7, 9, 12, 14], g: .2 }); feel('done'); JU.burst(innerWidth / 2, innerHeight / 3, { n: 40, colors: f.tone.concat('#fff'), speed: 520 }); } else { snd('gong', { g: .4 }); feel('lose'); }
  ov('end', `<p class="over">${r.floor}층 · ${chem(f.n)}</p><h2>${win ? '끝까지 올랐습니다' : '쓰러졌습니다'}</h2>
<p class="lead">이은 화살표 ${t.made} · 헛돈 것 ${t.wrong}${win ? ` · 남은 체력 ${r.hp}` : ` · ${Math.min(r.row + 1, ROWS.length)}번째 줄에서`}</p>
${miss.length ? `<h3>헛돈 자리</h3><ul class="facts">${miss.map(k => { const [a, b] = k.split('>'); return `<li class="hot">${mini(a)}<span class="ar">→</span>${mini(b)}<span>${chem(EDGE[k])}</span></li>`; }).join('')}</ul>` : win ? '<p class="fine">한 번도 헛돌지 않았습니다.</p>' : ''}
<div class="row end">${win && nextF ? `<button class="big" data-act="go" data-id="${nextF.id}" data-k="nextf">${nextF.id}층 오르기</button><button class="btn" data-act="go" data-id="${r.floor}" data-k="again">다시 오르기</button>` : `<button class="big" data-act="go" data-id="${r.floor}" data-k="again">다시 오르기</button>`}<button class="btn" data-act="home" data-k="home">층 고르기</button></div>`);
}

// ---------- 전투 화면 ----------
const itHTML = it => [it.a ? `<span class="it atk">${ART.icon.sword}<b>${it.a}${it.x > 1 ? '×' + it.x : ''}</b></span>` : '', it.b ? `<span class="it">${ART.icon.shield}<b>${it.b}</b></span>` : '', it.str ? `<span class="it">${ART.icon.up}<b>힘 +${it.str}</b></span>` : '', it.cut ? `<span class="it cut">${ART.icon.cut}<b>끊기</b></span>` : ''].join('');
const cutNames = it => { const inDeck = G.run.deck.map(c => c.id); return it.cut.filter(id => inDeck.includes(id)).map(nm).join(' · '); };
function drawFoes() {
  const F = G.F;
  $('foes').innerHTML = F.foes.map(e => {
    if (e.hp <= 0) return `<div class="foe dead" data-i="${e.i}"></div>`;
    const it = F.intent(e), E = ENEMY[e.id];
    return `<button class="foe${e.boss ? ' boss' : ''}" data-act="foe" data-i="${e.i}" data-k="foe${e.i}" ${G.aim ? '' : 'disabled'}><span class="intent">${itHTML(it)}</span>${it.cut ? `<span class="cutsay">${chem(cutNames(it) || '줄')} 끊기</span>` : ''}<i class="body">${ART.foe(e.id)}</i><b class="nm">${esc(e.n)}</b><em class="sub">${chem(E.sub || '')}</em><span class="bar"><i style="width:${100 * e.hp / e.max}%"></i><span>${e.hp} / ${e.max}</span></span><span class="marks">${e.blk ? `<span class="mk blk">방어 ${e.blk}</span>` : ''}${e.str ? `<span class="mk">힘 +${e.str}</span>` : ''}${e.weak ? `<span class="mk weak">약화 ${e.weak}</span>` : ''}${e.vuln ? `<span class="mk vuln">취약 ${e.vuln}</span>` : ''}</span></button>`;
  }).join('');
}
function drawMe() { const F = G.F; $('me').innerHTML = `<i class="body">${ART.me}</i><b class="nm">세포</b><span class="marks">${G.V.blk ? `<span class="mk blk">방어 ${G.V.blk}</span>` : ''}${F.p.str ? `<span class="mk">힘 +${F.p.str}</span>` : ''}${F.ampPlus ? `<span class="mk">증폭 +${F.ampPlus}</span>` : ''}${F.hold ? '<span class="mk">G 단백질 안 꺼짐</span>' : ''}${F.ward ? `<span class="mk">턴마다 방어 ${F.ward}</span>` : ''}</span>`; hud(); }
function drawLine() {
  const F = G.F, L = F.line;
  $('line').innerHTML = `<span class="lab">신호 줄</span>` + (L.length ? L.map((t, i) => `${i ? `<span class="ar${t.from !== L[i - 1].id ? ' fork' : ''}">${t.from !== L[i - 1].id ? '↳' : '→'}</span>` : ''}${mini(t.id, t.stop ? 'stop' : '')}`).join('') : '<span class="none">비어 있습니다 · 기력 0 인 신호 카드로 엽니다</span>') + `<span class="amp${L.length ? '' : ' off'}" id="amp">증폭 <b>×${F.amp()}</b><em>다음 카드 ×${F.amp() + 1}</em></span>`;
}
function drawHand() {
  const F = G.F, n = F.hand.length;
  $('hand').innerHTML = F.hand.map((c, i) => { const d = DATA.card(c.id), glow = F.glow[c.u] || (G.guide && d.sig && (F.line.length ? !d.start && F.links(c.id) : d.start)); return `<button class="card k-${d.kind}${d.cost > F.energy ? ' poor' : ''}${glow ? ' glow' : ''}${G.aim === c.u || G.arm === c.u ? ' held' : ''}" data-act="card" data-u="${c.u}" data-k="c${c.u}" style="--i:${i - (n - 1) / 2};--n:${n}">${face(c.id)}<kbd class="keyonly">${i + 1}</kbd></button>`; }).join('');
  $('hand').dataset.n = n; $('hand').classList.toggle('many', n > 6);
  const o = $('orb'); o.querySelector('b').textContent = F.energy; o.classList.toggle('empty', !F.energy);
  document.querySelector('[data-pile="draw"] i').textContent = F.draw.length; document.querySelector('[data-pile="disc"] i').textContent = F.disc.length;
  document.querySelector('[data-act="end"]').classList.toggle('ready', !F.hand.some(c => DATA.card(c.id).cost <= F.energy));
}
function render() { if (!G.F) return; G.V.hp = G.F.p.hp; G.V.blk = G.F.p.blk; drawFoes(); drawMe(); drawLine(); drawHand(); document.body.classList.toggle('aiming', !!G.aim); PD.sync(); }
function deal() { [...$('hand').children].forEach((el, i) => JU.enter(el, { y: 40, x: -30 })); snd('paper', { g: .3 }); }
function say(cls, html, ms) { $('said').innerHTML = `<p class="${cls}">${html}</p>`; JU.enter($('said').firstChild, { y: 8 }); G.said = cls; }
function toast(html, cls, ms) { const t = document.createElement('div'); t.className = 'ts ' + (cls || ''); t.innerHTML = `<span>${html}</span>`; const b = $('toast'); while (b.children.length > 1) b.firstChild.remove(); b.appendChild(t); JU.enter(t, { y: -10 }); setTimeout(() => { if (t.isConnected) t.remove(); }, JU.fast ? 60 : ms || 2200); }
const foeEl = i => document.querySelector(`.foe[data-i="${i}"]`), at = el => el ? JU.mid(el) : { x: innerWidth / 2, y: innerHeight / 2 };
const pop = (el, html, cls) => { const p = at(el); JU.float(p.x + (Math.random() - .5) * 30 * JU.unit(), p.y - 20 * JU.unit(), html, { cls }); };

// 규칙이 알려 준 일 하나 → 소리 · 글 · 기록. slow 면 적의 차례라 하나씩 보여 준다
async function on(e, slow) {
  const F = G.F, me = $('me');
  if (e.t === 'link') {
    const a = e.amp; snd('pluck', { f: JU.note(1 + Math.min(a, 12)), g: .3 }); if (a >= 4) snd('pluck', { f: JU.note(3 + Math.min(a, 12)), g: .16, at: .06 }); feel(a >= 7 ? 'link3' : a >= 4 ? 'link2' : 'link');
    G.tally.made++;
    if (e.from) { const k = e.from + '>' + e.id, name = [edgeKey(e.from, e.id), edgeName(e.from, e.id)], help = e.helped || G.peek || G.guide; ST.ask({ right: [name], hint: help, q: `${nm(e.from)} 다음`, a: nm(e.id) }); if (!help) fit(name[0]); say('good', `<b>✓</b> ${chem(EDGE[k])}${e.note ? ` <em>${chem(e.note)}</em>` : ''}`); }
    else say('info', `<b>${chem(nm(e.id))}</b> — 새 줄을 열었습니다`);
    drawLine(); const am = $('amp'); if (am) { JU.punch(am, { s: 1.25 }); } const tk = $('line').querySelectorAll('.mini'); if (tk.length) JU.enter(tk[tk.length - 1], { y: -16, s: .7 });
  } else if (e.t === 'wrong') {
    snd('thud', { g: .5 }); snd('whoosh', { g: .2 }); feel('spin'); G.tally.wrong++;
    const el = document.querySelector(`.card[data-u="${e.u}"]`); if (el) JU.shake(el, { n: 5, d: 7 });
    if (e.empty) { ST.ask({ miss: true, q: '빈 줄', a: nm(e.id) }); say('bad', `<b>✗</b> 줄이 비어 있습니다. 기력 0 인 신호 카드로 먼저 줄을 엽니다.`); }
    else {
      const pairs = []; e.tips.forEach(t => NODES[t].next.forEach(s => { if (e.want.includes(s)) pairs.push([t, s]); }));
      const names = pairs.map(([a, b]) => [edgeKey(a, b), edgeName(a, b)]); ST.ask({ wrong: names, shown: names, q: e.tips.map(nm).join(' · ') + ' 다음', a: nm(e.id) });
      pairs.forEach(([a, b]) => { err(edgeKey(a, b)); const k = a + '>' + b; G.tally.miss[k] = (G.tally.miss[k] || 0) + 1; });
      const by = {}; pairs.forEach(([a, b]) => { (by[a] = by[a] || []).push(b); });
      say('bad', `<b>✗</b> 「${chem(nm(e.id))}」 은(는) 여기에 안 이어집니다. ` + Object.keys(by).map(a => `<span class="fix">${mini(a)}<span class="ar">→</span>${by[a].map(b => mini(b)).join('<span class="or">·</span>')}</span>`).join(' ') + (pairs.length === 1 ? ` <em>${chem(EDGE[pairs[0].join('>')])}</em>` : ''));
    }
  } else if (e.t === 'play') { snd(DATA.card(e.id).kind === 'atk' ? 'whoosh' : 'paper', { g: .25 }); feel('tap'); }
  else if (e.t === 'hit') { const el = foeEl(e.i); if (e.n || e.stop) pop(el, e.n ? `-${e.n}` : '막음', e.n ? 'dmg' : 'blocked'); if (el) JU.shake(el, { n: 4, d: Math.min(12, 3 + e.n / 3) }); snd(e.n >= 20 ? 'drum' : 'thud', { g: Math.min(.8, .3 + e.n / 60) }); if (e.n >= 20) { feel('stamp', { on: el }); JU.flash('#fff', { a: .12 }); } else feel('press', { on: el }); }
  else if (e.t === 'exec') { JU.flash('#c9a0dc', { a: .4 }); snd('gong', { g: .4 }); pop(foeEl(e.i), '조각남', 'dmg'); }
  else if (e.t === 'die') { const el = foeEl(e.i); snd('snap', { g: .4 }); feel('kill', { on: el }); if (el) { const p = at(el); JU.burst(p.x, p.y, { n: 22, colors: ['#fff', '#f2c04d', '#d9483b'] }); el.classList.add('dying'); } }
  else if (e.t === 'blk') { pop(me, `방어 +${e.n}`, 'blk'); snd('clack', { g: .3 }); G.V.blk = e.blk; }
  else if (e.t === 'heal') { if (e.n) pop(me, `+${e.n}`, 'heal'); G.V.hp = e.hp; }
  else if (e.t === 'en') { pop($('orb'), `기력 +${e.n}`, 'blk'); snd('coin', { g: .25 }); }
  else if (e.t === 'str') { pop(me, '힘 +1', 'blk'); snd('bell'); }
  else if (e.t === 'mark') { pop(foeEl(e.i), e.k === 'weak' ? '약화' : '취약', 'blocked'); }
  else if (e.t === 'done') { snd('run', { notes: [5, 7, 9, 12], g: .18 }); feel('done'); const p = at($('line')); JU.burst(p.x, p.y, { n: 26, colors: ['#f2c04d', '#fff', '#8fd0a8'] }); say('good', `<b>✓</b> 신호가 끝까지 갔습니다 (${e.n}칸). 줄을 비우고 한 장을 더 뽑습니다.`); if (G.guide) { G.guide = false; db.guided[G.run.floor] = 1; save(); } }
  else if (e.t === 'drop') { toast('앞의 줄을 버리고 새 줄을 엽니다', 'info', 1600); }
  else if (e.t === 'act') { document.querySelectorAll('.foe.acting').forEach(x => x.classList.remove('acting')); const el = foeEl(e.i); if (el) { el.classList.add('acting'); JU.punch(el, { s: 1.1 }); } await wait(380); }
  else if (e.t === 'hurt') { G.V.hp = e.hp; G.V.blk = Math.max(0, G.V.blk - e.stop); drawMe(); pop(me, e.n ? `-${e.n}` : '막음', e.n ? 'dmg' : 'blocked'); if (e.n) { JU.shake($('fight'), { n: 5, d: Math.min(14, 4 + e.n / 2) }); JU.flash('#d9483b', { a: .22 }); snd('drum', { g: .6 }); feel('hurt'); } else { snd('clack', { g: .4 }); feel('press'); } await wait(slow ? 320 : 0); }
  else if (e.t === 'cut') {
    const E = ENEMY[F.foes[e.i].id];
    if (e.miss) { say('info', `<b>${esc(E.n)}</b> — ${e.held ? 'G 단백질이 꺼지지 않습니다(콜레라 독소)' : '끊을 것이 줄에 없었습니다'}`); await wait(slow ? 300 : 0); return; }
    snd('snap', { g: .5 }); feel('snip'); say('cut', `<b>✂ ${esc(E.n)}</b> — ${chem(E.cutSay)}. ${e.ids.map(id => mini(id)).join('')} 이(가) 줄에서 빠졌습니다.`);
    $('line').querySelectorAll('.mini').forEach((el, i) => { const t = el.querySelector('b').textContent; if (e.ids.some(id => chem(nm(id)).replace(/<[^>]+>/g, '') === t)) el.classList.add('lost'); });
    await wait(slow ? 700 : 0); drawLine();
  }
  else if (e.t === 'fblk') { pop(foeEl(e.i), `방어 ${e.n}`, 'blocked'); snd('clack', { g: .25 }); }
  else if (e.t === 'fstr') { pop(foeEl(e.i), `힘 +${e.n}`, 'dmg'); snd('rim'); }
  else if (e.t === 'turn') { G.peek = false; await wait(slow ? 200 : 0); }
  else if (e.t === 'shuffle') snd('paper', { g: .2 });
}
async function flush(slow) {
  const F = G.F; if (!F) return;
  for (const e of F.take()) { await on(e, slow); if (G.F !== F) return; }
  render();
  if (F.state === 'win') { G.busy = true; await wait(650); if (G.F !== F) return; G.busy = false; won(); }
  else if (F.state === 'lose') { G.busy = true; await wait(650); if (G.F !== F) return; G.busy = false; finish(false); }
}
function won() {
  const n = G.node; hud(); snd('run', { notes: [5, 9, 12], g: .18 }); feel('good');
  if (n[0] === 'b') return next();
  const after = () => reward();
  if (n[0] === 'e') return relic(after);
  after();
}
function playCard(u, ti) {
  const F = G.F; if (!F || G.busy || F.state !== 'play' || !$('ov').hidden) return;
  const c = F.hand.find(x => x.u === u); if (!c) return; const d = DATA.card(c.id);
  if (ti === undefined && F.needsAim(c.id) && (d.sig ? (d.start || F.links(c.id)) : d.cost <= F.energy) && d.cost <= F.energy) { G.arm = 0; G.aim = G.aim === u ? 0 : u; render(); if (G.aim) { snd('tick', { g: .2 }); say('info', '어느 적에게 낼지 고르세요'); } return; }
  const r = F.play(u, ti, { force: G.arm === u });
  if (!r.ok && r.why === 'energy') { snd('clack', { g: .3 }); feel('deny'); JU.shake($('orb'), { n: 4, d: 5 }); toast('기력이 모자랍니다', 'bad', 1300); return; }
  if (!r.ok && r.why === 'drop') { G.arm = u; G.aim = 0; render(); snd('tick', { g: .2 }); feel('deny'); say('info', `지금 줄(${F.line.length}칸)을 버리고 새 줄을 엽니다. <b>한 번 더 누르면</b> 엽니다.`); return; }
  G.aim = G.arm = 0; flush(false);
}
async function endTurn() {
  const F = G.F; if (!F || G.busy || F.state !== 'play' || !$('ov').hidden) return;
  G.busy = true; G.aim = G.arm = 0; document.body.classList.add('theirs'); snd('slide', { g: .3 }); $('hand').innerHTML = ''; F.endTurn();
  await flush(true); document.body.classList.remove('theirs'); document.querySelectorAll('.foe.acting').forEach(x => x.classList.remove('acting'));
  if (G.F === F && F.state === 'play') { G.busy = false; deal(); PD.sync(); }
}

// ---------- 조작 ----------
const ACT = {
  floor: b => intro(+b.dataset.id), go: b => { const id = +b.dataset.id; if (db.how) return start(id); db.how = true; save(); how(() => start(id)); },      // 처음에는 놀이법부터. 창을 닫아야 판이 열린다(판이 열린 뒤에 누른 것만 「한 것」으로 센다)
  resume, close: ovClose, home: () => { $('ov').hidden = true; G.ovId = ''; title(); }, how: () => how(), bookAll: () => book(0), book: () => book(G.run ? G.run.floor : 0), bookOf: b => book(+b.dataset.id),
  deck: () => pile('deck'), pile: b => pile(b.dataset.pile), node: b => enter(+b.dataset.i), next, got: ovClose,
  take: b => { if (b.dataset.id) { CORE.addCard(G.run, b.dataset.id); snd('paper', { g: .3 }); feel('good'); } next(); },
  card: b => playCard(+b.dataset.u), foe: b => { if (G.aim) playCard(G.aim, +b.dataset.i); }, end: endTurn,
  sound: () => { db.sound = !db.sound; JU.muted = !db.sound; save(); toggles(); music(); }, music: () => { db.music = !db.music; save(); toggles(); music(); }, buzz: () => { db.buzz = !db.buzz; JU.still = !db.buzz; save(); toggles(); feel('press'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.note(); },
  quit: () => { if (!ST.open()) { ST.end('quit'); return title(); } ov('quit', '<h2>오르기를 그만둘까요?</h2><p class="lead">지금 줄의 처음부터는 다음에 이어 오를 수 있습니다.</p><div class="row end"><button class="big" data-act="close" data-k="close">이어 하기</button><button class="btn" data-act="quitOk" data-k="quitOk">그만두기</button></div>'); }, quitOk: () => { ST.end('quit'); $('ov').hidden = true; G.ovId = ''; title(); },
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); music(); if (!['card', 'foe', 'end', 'take', 'node'].includes(b.dataset.act)) { snd('wood', { g: .22 }); feel('tap'); } const f = ACT[b.dataset.act]; if (f) f(b, e); });
const unaim = () => { G.aim = G.arm = 0; render(); };
const rootEl = () => !$('ov').hidden ? $('ovBody') : G.mode === 'title' ? $('scrTitle') : G.aim ? $('foes') : $('scrGame');
function step(dx, dy) { const ls = [...rootEl().querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), cur = ls.includes(document.activeElement) ? document.activeElement : null; if (!ls.length) return; if (!cur) return ls[0].focus(); const m = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = m(cur); let best = null, bs = 1e9; for (const e of ls) { if (e === cur) continue; const [a, b] = m(e), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (f < 6) continue; const k = f + s * 2.2; if (k < bs) { bs = k; best = e; } } if (best) best.focus(); }
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; document.body.classList.add('keys'); if (ar) { e.preventDefault(); return step(...ar); }
  if (k === 'Escape') { if (!$('ov').hidden) { if (!fixed()) { e.preventDefault(); ovClose(); } } else if (G.aim || G.arm) { e.preventDefault(); unaim(); } else if (G.run) { e.preventDefault(); ACT.quit(); } return; }
  if (G.mode !== 'fight' || !$('ov').hidden) return;
  if (/^[1-9]$/.test(k)) { if (G.aim) { const f = G.F.alive()[+k - 1]; if (f) playCard(G.aim, f.i); } else { const c = G.F.hand[+k - 1]; if (c) playCard(c.u); } }
  else if (k === 'e' || k === 'E' || k === 'ㄷ') { if (!e.repeat) endTurn(); }
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

PD.init({
  root: rootEl, ctx: () => !$('ov').hidden ? 'o' + G.ovId : G.mode === 'title' ? 't' : G.mode === 'map' ? 'm' + G.run.row : G.aim ? 'a' : 'f' + (G.F ? G.F.turn : 0),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] : ctx === 't' ? ls.find(e => e.classList.contains('next')) || ls.find(e => e.classList.contains('floor')) || ls[0] : ctx[0] === 'm' ? ls.find(e => e.classList.contains('node')) || ls[0] : ctx === 'a' ? ls[0] : ls.find(e => e.classList.contains('card')) || ls.find(e => e.dataset.act === 'end') || ls[0],
  zone: e => e.closest('#hud') ? 'hud' : e.closest('#hand') ? 'hand' : e.closest('#left') ? 'left' : e.closest('#right') ? 'right' : e.closest('#foes') ? 'foes' : e.closest('#map') ? 'map' : e.closest('.foot') ? 'foot' : '', wrap: () => false, scroll: () => !$('ov').hidden ? $('ovBody') : null, swap: () => db.aBelow, note: padNote,
  move: () => { snd('tick', { g: .05, f: JU.note(8) }); feel('tick'); }, any: () => { JU.unlock(); music(); },
  back: () => !$('ov').hidden ? (G.ovId === 'end' ? null : fixed() ? PD.wait : ovClose) : G.aim || G.arm ? unaim : G.busy ? PD.wait : null,
  on: { x: () => { if (G.mode === 'fight' && $('ov').hidden) endTurn(); }, plus: () => { if (!$('ov').hidden) return; if (G.run) pile('deck'); else book(0); }, minus: () => { if (!$('ov').hidden) return; if (G.run) book(G.run.floor); else how(); } },
});

function boot(d) {
  load(d); if (JU.fast) document.documentElement.classList.add('fast'); DS.init({ audio: () => JU.A && JU.A.ctx });
  title(); if (Q.has('go')) start(+Q.get('go') || 1);
}
window.SH = { G, db: () => db, start, title, enter, play: playCard, end: endTurn, test: { reward, relic, finish, render, how, book, pile }, CORE, DATA };
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
