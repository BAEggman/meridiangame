/* 진동 시연판의 화면 — A 새것 · B 예전 것 · X 좋음 · Y 별로 · L R 칸 옮기기 · ZL ZR 세기 · + 결과 · − 컨트롤러 */
const $ = id => document.getElementById(id), esc = HN.esc, rb = HN.rb;
const db = Object.assign({ gain: 1, marks: {}, quiz: {}, sound: true }, (() => { try { return JSON.parse(localStorage.getItem('feel.v1')) || {}; } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem('feel.v1', JSON.stringify(db)); } catch (e) { /* 저장 못 하는 창: 이 창을 닫을 때까지만 남는다 */ } };
const TABS = ['rain', 'qi', 'maek', 'games'], G = { tab: 'rain', item: 'rain:shower', game: 'hwatu', pulse: '浮', timers: [], ov: '', q: null, sony: false, said: '' };

// ---------- 떨림 하나 ----------
HN.learn('關', '관');
const FAMS = [['浮', '부'], ['沈', '침'], ['遲', '지'], ['數', '삭'], ['虛', '허'], ['實', '실']];
const PS = PULSE.data.map(([han, ko, fam, depth, rate, pattern, , mean]) => ({ han, ko, fam, depth, rate, pattern, mean })), pulseOf = h => PS.find(p => p.han === h);
// 二十八脈 게임이 보통 컨트롤러에 보내는 한 박(사용자가 정한 값): 네 깊이 가운데 가장 또렷한 것
function oldPulse(p) { const sum = q => q.reduce((a, [ms, s, w]) => a + ms * (s + w), 0), seq = p.depth.split('').map(c => PULSE.shapes[c] || []).reduce((a, b) => sum(b) > sum(a) ? b : a); let at = 0; return seq.map(([ms, s, w, rest = 0]) => { const r = [at, ms, w, s]; at += ms + rest; return r; }); }
const TIGHT = { 弦: .9, 緊: .9, 革: .8, 牢: .7, 動: .6, 促: .5 }, QI = OHENG.concat(YUKGI), memo = {};
function item(key) {
  if (memo[key]) return memo[key];
  const [k, a, b] = key.split(':'); let o;
  if (k === 'rain') { const r = RAINS.find(x => x.id === a); o = { name: r.name, say: r.say, where: '우산', steps: OLD.guri.flow }; }
  else if (k === 'qi') { const e = QI.find(x => x.id === a); o = { name: e.wk ? `${e.k} ${e.wk}` : e.k, say: e.say, where: e.wk ? '육기' : '오행', score: e.score, snd: e.snd, tone: e.tone, g: e.g }; }
  else if (k === 'maek') { const p = pulseOf(a), m = MAEK[a], lo = m.b.map(s => Array.isArray(s.lo) ? s.lo[1] : s.lo).reduce((x, y) => x + y, 0) / m.b.length, mx = Math.max(...m.b.map(s => s.a)); o = { name: `${p.ko}맥`, say: m.say, where: '맥', score: m.b, steps: oldPulse(p), snd: [['beat', { depth: lo, tight: TIGHT[a] || .1, string: a === '弦', roll: a === '滑', g: .16 + mx * .4 }]], pulse: p }; }
  else if (k === 'ev') { const e = EV[a][b]; o = { name: e[0], where: a === 'kit' ? '여러 게임' : GAMES.find(g => g.id === a).name, score: NEW[a][b], steps: OLD[a] && OLD[a][b], snd: e[1], tone: e[2] && e[2].tone, g: e[2] && e[2].g }; }
  else { const g = GAMES.find(x => x.id === a); o = { name: '한 장면', where: g.pulses ? '이십팔맥' : g.name, scene: g }; }
  o.key = key; o.seed = 7 + key.length * 13;
  if (o.score) o.dur = Math.max(...GR.expand(o.score, o.seed).hits.map(h => h.t + h.d * 3), ...o.score.filter(s => s.k === 'hum').map(s => s.t + s.dur), 0);
  if (o.steps) o.odur = Math.max(...o.steps.map(s => s[0] + s[1]));
  return (memo[key] = o);
}
const evKey = (g, n) => 'ev:' + (NEW[g] && NEW[g][n] ? g : 'kit') + ':' + n;
// 한 장면에서 언제 무엇이 떨리나
function sceneOf(g) {
  if (g.pulses) { const out = []; g.pulses.forEach((h, i) => [0, 800].forEach(d => out.push([i * 1900 + d, 'maek:' + h, 1]))); return out; }
  return g.play.map(([at, n, k]) => [at, evKey(g.id, n), k || 1]);
}
const sceneLen = g => Math.max(...sceneOf(g).map(([at, key]) => at + Math.max(item(key).dur, item(key).odur || 0))) + 120;

// ---------- 떨리고 소리 내기 ----------
function sound(f) { const A = JU.A; if (!A || JU.muted || JU.fast || A.ctx.state !== 'running') return; try { f(A, A.ctx.currentTime + .004); } catch (e) { /* 소리 하나가 안 나도 떨림은 간다 */ } }
const later = (ms, f) => { if (ms <= 0) f(); else G.timers.push(setTimeout(f, ms)); };
function halt() { G.timers.forEach(clearTimeout); G.timers = []; if (!RAIN.on) GR.stop(); document.querySelectorAll('.nd').forEach(n => n.getAnimations().forEach(a => a.cancel())); if ($('cap')) $('cap').textContent = ''; }
function noise(o) { (o.snd || []).forEach(([n, x]) => JU.play(n, x)); if (o.tone) JU.play('grain', { score: o.score, tone: o.tone, seed: o.seed, g: o.g }); }
function ring(o, old, k, mute) { if (window.__rang) window.__rang.push([o.key, !!old]); if (old && o.steps) GR.playSteps(o.steps, { k }); else if (!old) GR.play(o.score, { k, seed: o.seed }); if (!mute) noise(o); }
const sweep = (box, T) => { const n = box && box.querySelector('.nd'); if (n && n.animate && !JU.fast) n.animate([{ left: 0, opacity: .9 }, { left: '100%', opacity: .9 }], { duration: T, easing: 'linear' }); };
function beatsOf(p) { const seq = PULSE.repeat[p.pattern], out = [], rest = p.pattern > 2; let t = 0, n = 0; while (n < (rest ? 8 : 24) && t < (rest ? 12000 : 4400)) { out.push(t); t += 60000 / p.rate * seq[n++ % seq.length]; } return out; }
function play(key, old, mute) {
  const o = item(key); if (old && !o.steps && !o.scene) return tell(`<b>${esc(o.name)}</b>은 새로 만든 결이라 예전 것이 없습니다`);
  if (key.startsWith('rain:')) {
    const r = RAINS.find(x => 'rain:' + x.id === key), same = RAIN.on && RAIN.kind === r && RAIN.old === !!old;
    RAIN.kind = r; RAIN.old = !!old; RAIN.on = !same; GR.stop(); RAIN.sync(); rainUi(); return;
  }
  halt(); if (!mute) tell(`<b>${esc(o.name)}</b> · ${old ? '예전 것' : '새것'}`);
  const box = document.querySelector(`[data-item="${key}"] .wv`);
  if (o.scene) { const T = sceneLen(o.scene); sweep(box, T); sceneOf(o.scene).forEach(([at, k, a]) => later(at, () => { const e = item(k); $('cap').textContent = e.pulse ? `${e.name} · ${e.say}` : e.name; ring(e, old, a); })); later(T + 900, () => { if ($('cap')) $('cap').textContent = ''; }); return; }
  if (o.pulse) { beatsOf(o.pulse).forEach(t => later(t, () => { ring(o, old, 1, mute); if (!mute) { sweep(box, 620); sweep($('pd') && $('pd').querySelector('.wv'), 620); } })); return; }
  ring(o, old, 1, mute); sweep(box, span(o));
}
const span = o => o.pulse ? 620 : o.scene ? sceneLen(o.scene) : Math.max(300, o.dur + 20, (o.odur || 0) + 20);

// ---------- 떨림의 모양 ----------
// 새것(호박빛): 위로 뻗은 것이 왼손, 아래로 뻗은 것이 오른손. 예전 것(잿빛): 네모 토막
function paint(box) {
  const o = item(box.closest('[data-item],[data-show]').dataset.item || box.closest('[data-show]').dataset.show), cv = box.firstElementChild, d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return;
  cv.width = w; cv.height = h; const c = cv.getContext('2d'), T = span(o), evs = o.scene ? sceneOf(o.scene).map(([at, k, a]) => [at, item(k), a]) : [[0, o, 1]], both = !!(o.steps || o.scene), y1 = both ? h * .16 : 0, h1 = h * .15, y2 = both ? h * .67 : h / 2, h2 = both ? h * .32 : h * .48;
  c.fillStyle = 'rgba(143,165,182,.35)'; if (both) c.fillRect(0, y1 - .5 * d, w, d); c.fillStyle = 'rgba(241,180,90,.4)'; c.fillRect(0, y2 - .5 * d, w, d);
  const up = new Float32Array(w), dn = new Float32Array(w);
  for (const [at, e, k] of evs) {
    if (both) { c.fillStyle = '#8fa5b6'; for (const [t, ms, a, b] of e.steps || []) { const v = Math.max(a, b) * k * h1; c.fillRect((at + t) / T * w, y1 - v, Math.max(1.4 * d, ms / T * w - (ms / T * w > 4 ? d * .7 : 0)), v * 2); } }
    const q = GR.wave(e.score, 1500, e.seed); for (let i = 0; i < q.L.length; i++) { const x = Math.floor((at + i / 1.5) / T * w); if (x >= w) break; up[x] = Math.max(up[x], Math.abs(q.L[i]) * k); dn[x] = Math.max(dn[x], Math.abs(q.R[i]) * k); }
  }
  c.fillStyle = '#f1b45a'; for (let x = 0; x < w; x++) if (up[x] > .012 || dn[x] > .012) c.fillRect(x, y2 - up[x] * h2, 1, (up[x] + dn[x]) * h2);
}
const wv = '<span class="wv"><canvas></canvas><i class="nd"></i></span>';
const repaint = () => document.querySelectorAll('.wv').forEach(b => { if (b.offsetParent) paint(b); });
const mk = key => `<span class="mk"${db.marks[key] ? ` data-m="${db.marks[key]}"` : ''}></span>`;
const card = (key, cls, inner) => `<button class="fc ${cls}" data-item="${key}" data-k="i:${key}">${inner}${wv}${mk(key)}</button>`;

// ---------- 네 칸 ----------
const quizSay = id => { const a = db.quiz[id], b = db.quiz[id + ':old']; return a || b ? ` · 지난번 ${[a && `새것 ${a.right}/${a.n}`, b && `예전 것 ${b.right}/${b.n}`].filter(Boolean).join(' · ')}` : ''; };
function renderQi() {
  const band = (z, list, n, h2, src, qz) => `<div class="band"><div class="bh"><h2>${h2}</h2><p>${src}</p><button class="pill" data-act="quiz" data-g="${qz}" data-k="q:${qz}">가리고 맞히기${quizSay(qz)}</button></div><div class="cells n${n}" data-z="${z}">${list.map(e => card('qi:' + e.id, 'el', `<span class="top"><span class="hz">${rb(e.h, e.k)}</span>${e.w ? `<span class="wz">${rb(e.w, e.wk)}</span>` : ''}</span><span class="q">${rb(e.q, e.qk)}</span><span class="say">${esc(e.say)}</span>`)).join('')}</div></div>`;
  $('tab-qi').innerHTML = band('oh', OHENG, 5, rb('五行', '오행'), '손이 외우는 다섯 결. 원문은 서경 홍범의 다섯 구절입니다.', 'oh') + band('yuk', YUKGI, 6, rb('六氣', '육기'), '하늘의 여섯 기운. 천기 물레에서 그해의 하늘이 멎을 때 오는 결입니다. 원문은 소문 천원기대론입니다.', 'yuk');
}
function renderMaek() {
  $('tab-maek').innerHTML = `<div id="fams">${FAMS.map(([h, k], i) => `<div class="fam" data-z="fam"><div><span>${k}맥 무리</span><button class="pill" data-act="quiz" data-g="f${i}" data-k="q:f${i}">맞히기</button></div>${PS.filter(p => p.fam === i).map(p => card('maek:' + p.han, 'pu', `<span class="hz">${rb(p.han, p.ko)}</span>`)).join('')}</div>`).join('')}</div><div id="pd"></div>`;
  pulseUi();
}
function pulseUi() {
  const p = pulseOf(G.pulse), m = MAEK[p.han], el = $('pd'); if (!el) return; el.dataset.show = 'maek:' + p.han;
  el.innerHTML = `<div class="hz">${rb(p.han, p.ko)}</div><div class="q">${rb(m.q, m.qk)}</div><p class="say">${esc(m.say)}</p><p class="sm">${HN.annot(p.mean)}</p><p class="sm">1분에 ${p.rate}번${p.pattern === 1 ? ', 간격이 흩어진다' : p.pattern === 2 ? ', 고르지 않다' : p.pattern === 3 ? ', 가끔 불쑥 멎는다' : p.pattern === 4 ? ', 세 번 뛰고 길게 쉰다' : ''}${quizSay('f' + p.fam) ? ` · ${FAMS[p.fam][1]}맥 무리 맞히기${quizSay('f' + p.fam)}` : ''}</p>${wv}<div class="leg"><span><i class="o"></i>예전 것 (보통 컨트롤러에는 지금도)</span><span><i class="n"></i>새것 (위 왼손, 아래 오른손)</span></div>`;
  if (!$('tab-maek').hidden) paint(el.querySelector('.wv'));
}
function renderGames() {
  $('tab-games').innerHTML = `<div id="gl" data-z="gl">${GAMES.map(g => `<button data-item="scene:${g.id}" data-k="i:scene:${g.id}"><span>${g.pulses ? '이십팔맥' : esc(g.name)}</span><small>${g.pulses ? 28 : g.use.length + Object.keys(NEW[g.id] || {}).length}가지</small></button>`).join('')}</div><div id="gd"></div>`;
  gameUi();
}
// 한 게임 안에서 손에 비슷하게 닿을 짝이 몇인가. 맥은 빠르기와 쉼으로도 가려지므로 셈하지 않는다
const verdicts = {};
function verdict(g) {
  if (g.pulses) return 'A 새것, B 예전 것을 번갈아 눌러 보세요';
  if (verdicts[g.id]) return verdicts[g.id];
  const its = Object.keys(NEW[g.id] || {}).concat(g.use).map(n => item(evKey(g.id, n))), old = its.filter(o => o.steps).map(o => [o.name, GR.motorSteps(o.steps)]), nw = its.map(o => [o.name, GR.motor(o.score, o.seed)]), n = (l, t) => ALIKE.pairs(l, t).length;
  return (verdicts[g.id] = `손에 비슷하게 닿을 짝을 셈하면 예전 것 ${n(old, ALIKE.FAST)}, 새것 ${n(nw, ALIKE.FAST)} (모터가 굼뜬 컨트롤러에서는 ${n(old, ALIKE.SLOW)}, ${n(nw, ALIKE.SLOW)})`);
}
function gameUi() {
  const g = GAMES.find(x => x.id === G.game), own = Object.keys(NEW[g.id] || {}), el = $('gd'); if (!el) return;
  const evs = g.pulses ? PS.map(p => card('maek:' + p.han, 'pl', `<span class="nm">${esc(p.ko)}맥</span>`)) : own.map(n => card(`ev:${g.id}:${n}`, '', `<span class="nm">${esc(EV[g.id][n][0])}</span>`)).concat(g.use.map(n => card('ev:kit:' + n, 'shared', `<span class="nm">${esc(EV.kit[n][0])}</span>`)));
  el.innerHTML = `<button id="scene" data-item="scene:${g.id}" data-k="scene"><span class="sh"><h2>${g.pulses ? rb('二十八脈', '이십팔맥') : esc(g.name)}</h2><p>한 장면을 처음부터 끝까지 이어서 느끼기 (${Math.round(sceneLen(g) / 1000)}초)</p><span class="leg"><span><i class="o"></i>예전 것</span><span><i class="n"></i>새것</span></span></span>${wv}<span id="cap" data-idle="${esc(verdict(g))}"></span>${mk('scene:' + g.id)}</button><div id="evs" data-z="evs"${evs.length > 30 ? ' class="many"' : ''}>${evs.join('')}</div>`;      // 떨림이 서른을 넘는 게임(살아 있는 활자)은 칸을 촘촘히
  lit(); if (!$('tab-games').hidden) repaint();
}
function rainUi() {
  const K = RAIN.kind;
  $('rains').innerHTML = RAINS.map(r => `<button data-item="rain:${r.id}" data-k="i:rain:${r.id}" aria-pressed="${RAIN.on && r === K}">${r.name}${mk('rain:' + r.id)}</button>`).join('');
  $('rainSay').innerHTML = RAIN.on ? RAIN.old ? `<b>${K.name}, 예전 게임의 방식</b>물은 네모난 떨림 여섯 토막을 되풀이했습니다. 방울과 상관이 없습니다` : `<b>${K.name}</b>${K.say}` : '<b>우산에 떨어지는 비</b>방울 하나가 닿을 때마다 손이 한 번 떨립니다. 오른쪽 스틱이나 마우스로 우산을 기울여 보세요';
  $('lvDots').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i <= RAIN.level ? 'on' : ''}"></i>`).join('');
  tell(RAIN.on ? `<b>${K.name}</b> · ${RAIN.old ? '예전 것' : '새것'} · 한 번 더 누르면 멈춥니다` : `<b>${item(G.item).name}</b>`); PD.sync();
}
function lit() {
  document.querySelectorAll('[data-item]').forEach(b => b.classList.toggle('on', b.dataset.item === G.item || (b.parentNode.id === 'gl' && b.dataset.item === 'scene:' + G.game)));
  const m = db.marks[G.item]; document.querySelectorAll('#acts [data-act=good],#acts [data-act=bad]').forEach(b => b.setAttribute('aria-pressed', String(m === b.dataset.act)));
}
// 고른다(떨리지는 않는다)
function sel(key) {
  const [k, a] = key.split(':'); G.item = key;
  if (k === 'maek' && a !== G.pulse) { G.pulse = a; pulseUi(); }
  if (k === 'scene' && a !== G.game) { halt(); G.game = a; gameUi(); }
  lit(); const o = item(key); if (k !== 'rain' || !RAIN.on) tell(`${esc(o.where)} · <b>${esc(o.name)}</b>`);
}
function tell(html) { G.said = html; $('now').innerHTML = html + (GR.look() === 'none' && !PD.on ? ' <span>(컨트롤러 없이 소리와 그림만)</span>' : ''); }
function go(tab) {
  halt(); G.tab = tab; $('app').dataset.tab = tab; TABS.forEach(t => { $('tab-' + t).hidden = t !== tab; }); document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-current', String(b.dataset.tab === tab)));
  if (tab === 'rain') RAIN.start($('sky')); else { RAIN.on = false; RAIN.stop(); GR.stop(); }
  if (tab === 'rain') { G.item = 'rain:' + RAIN.kind.id; rainUi(); lit(); } else sel(tab === 'qi' ? 'qi:mok' : tab === 'maek' ? 'maek:' + G.pulse : 'scene:' + G.game);
  repaint(); PD.sync();
}
function mark(m) { const k = G.item; if (db.marks[k] === m) delete db.marks[k]; else db.marks[k] = m; save(); document.querySelectorAll(`[data-item="${k}"] > .mk`).forEach(e => { if (db.marks[k]) e.dataset.m = db.marks[k]; else delete e.dataset.m; }); lit(); }
function gain(d) { db.gain = Math.round(Math.max(.3, Math.min(2, db.gain + d)) * 10) / 10; GR.gain = db.gain; $('gainSay').textContent = Math.round(db.gain * 100) + '%'; DS.keep({ gain: db.gain }); save(); }      // 세기는 게임들도 따른다
function snd() { JU.muted = !db.sound; $('btnSnd').textContent = db.sound ? '소리 켬' : '소리 끔'; RAIN.sync(); }

// ---------- 창 ----------
let back = null;
function openOv(name, html) { if (!G.ov) back = document.activeElement; G.ov = name; $('ovBox').innerHTML = html; $('ov').hidden = false; $('ovBox').scrollTop = 0; const f = $('ovBox').querySelector('[data-first]') || $('ovBox').querySelector('button'); if (f) f.focus({ preventScroll: true }); PD.sync(); }
function closeOv() { if (!G.ov) return; halt(); G.ov = ''; G.q = null; $('ov').hidden = true; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; if (G.tab === 'qi') renderQi(); if (G.tab === 'maek') renderMaek(); lit(); repaint(); PD.sync(); }

// 가리고 맞히기: 떨림만 주고 고르게 한다
const GROUP = { oh: { name: '오행 다섯', keys: OHENG.map(e => 'qi:' + e.id) }, yuk: { name: '육기 여섯', keys: YUKGI.map(e => 'qi:' + e.id) } };
FAMS.forEach(([, k], i) => { GROUP['f' + i] = { name: k + '맥 무리', keys: PS.filter(p => p.fam === i).map(p => 'maek:' + p.han) }; });
const face = key => { const [k, a] = key.split(':'); if (k === 'maek') return rb(a, pulseOf(a).ko); const e = QI.find(x => x.id === a); return rb(e.w || e.h, e.wk || e.k); };
const ro = w => { const c = (w.charCodeAt(w.length - 1) - 0xAC00) % 28; return c && c !== 8 ? '으로' : '로'; };      // 받침이 있으면 으로, 없거나 ㄹ 이면 로
const tag = key => { const [k, a] = key.split(':'); if (k === 'maek') return pulseOf(a).ko; const e = QI.find(x => x.id === a); return e.wk || e.k; };
function quizOpen(id) {
  const g = GROUP[id], f = id[0] === 'f';
  openOv('quiz0', `<h2>가리고 맞히기 · ${g.name}</h2><p>손에 떨림만 갑니다. 그림과 소리는 가립니다. 열 번 맞히면 어느 것끼리 헷갈리는지 적어 둡니다.</p>${GR.look() === 'none' ? '<p class="dim">컨트롤러가 안 잡혀 있어서 떨림 대신 소리를 들려줍니다.</p>' : ''}<div class="row"><button class="big" data-act="quizgo" data-g="${id}" data-k="qgo" data-first>새것으로 시작</button>${f ? `<button class="big g" data-act="quizgo" data-g="${id}" data-old="1" data-k="qgoo">예전 것으로 시작</button>` : ''}<button class="big g" data-act="close" data-k="close">닫기</button></div>`);
}
function quizGo(id, old) { const ks = GROUP[id].keys, r = GR.roll(window.__seed || Date.now() % 1e9), seq = []; while (seq.length < 10) seq.push(...ks.map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1])); G.q = { id, old, seq: seq.slice(0, 10), i: 0, res: [], miss: {} }; quizUi(); later(420, quizPlay); }
function quizPlay() { const q = G.q; if (!q || q.i >= 10) return; const quiet = GR.look() !== 'none'; const keep = G.timers; G.timers = []; keep.forEach(clearTimeout); GR.stop(); if (quiet) play(q.seq[q.i], q.old, true); else { const o = item(q.seq[q.i]); (o.pulse ? beatsOf(o.pulse).slice(0, 5) : [0]).forEach(t => later(t, () => noise(o))); } }
function quizUi() {
  const q = G.q, g = GROUP[q.id];
  openOv('quiz', `<h2>${g.name} · ${q.old ? '예전 것' : '새것'}</h2><div id="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < q.res.length ? (q.res[i] ? 'ok' : 'no') : i === q.i ? 'now' : ''}"></i>`).join('')}</div><p>방금 떨린 것은 어느 것입니까?</p><div id="opts" class="${g.keys.some(k => face(k).split('class="c"').length > 2) ? 'w2' : ''}" style="--n:${g.keys.length}">${g.keys.map((k, i) => `<button data-pick="${k}" data-k="p:${k}"${i ? '' : ' data-first'}>${face(k)}</button>`).join('')}</div><div class="row"><button class="big g" data-act="again" data-k="again">한 번 더 떨기<kbd class="padonly" style="margin-left:8px">X</kbd></button><button class="big g" data-act="close" data-k="close">그만두기<kbd class="padonly" style="margin-left:8px">B</kbd></button></div>`);
}
function quizPick(key) {
  const q = G.q; if (!q || q.lock) return; const t = q.seq[q.i], ok = t === key; q.res.push(ok); q.lock = true; if (!ok) { const a = tag(t), b = tag(key), m = `${a}${HN.pp(a, '을', '를')} ${b}${ro(b)}`; q.miss[m] = (q.miss[m] || 0) + 1; }
  halt(); document.querySelectorAll('#opts button').forEach(b => { if (b.dataset.pick === t) b.dataset.r = 'ok'; else if (b.dataset.pick === key) b.dataset.r = 'no'; });
  const next = () => { if (G.q !== q) return; q.lock = false; q.i++; if (q.i < 10) { quizUi(); later(260, quizPlay); } else quizEnd(); };
  if (JU.fast) next(); else later(ok ? 620 : 1500, next);
}
function quizEnd() {
  const q = G.q, n = q.res.filter(Boolean).length, id = q.id + (q.old ? ':old' : ''), g = GROUP[q.id], miss = Object.entries(q.miss).sort((a, b) => b[1] - a[1]); db.quiz[id] = { right: n, n: 10, miss: q.miss, out: GR.out }; save(); const other = db.quiz[q.old ? q.id : q.id + ':old'];
  openOv('quiz1', `<h2>열 번 가운데 ${n}번 맞혔습니다</h2><p>${miss.length ? '헷갈린 것: ' + miss.map(([m, c]) => esc(m) + (c > 1 ? ` ${c}번` : '')).join(', ') : '헷갈린 것이 없습니다.'}</p><p class="dim">찍어서 맞힐 확률은 ${Math.round(100 / g.keys.length)}%입니다.${other ? ` ${q.old ? '새것' : '예전 것'}으로는 ${other.right}번이었습니다.` : ''}</p><div class="row"><button class="big" data-act="quizgo" data-g="${q.id}"${q.old ? ' data-old="1"' : ''} data-k="qgo" data-first>다시</button><button class="big g" data-act="close" data-k="close">닫기</button></div>`);
}

// 컨트롤러 잇기
const allows = f => { try { const p = document.permissionsPolicy || document.featurePolicy; return !p || p.allowsFeature(f); } catch (e) { return true; } };
const WHY = {
  old: '이 브라우저는 소리 장치를 골라 보낼 수 없습니다. 맥이나 윈도의 크롬에서 열어 주세요.',
  click: '크롬은 이 창을 마우스로 한 번 누른 뒤에만 열어 줍니다. 이 단추를 마우스로 눌러 주세요.',
  route: '맥의 소리 출력이 아직 듀얼센스가 아닙니다. 시스템 설정의 사운드에서 출력을 DualSense 로 바꾸고 다시 누르세요. 이미 바꿨다면 크롬이 채널을 둘로만 본 것입니다. 「오디오 MIDI 설정」의 스피커 구성에서 왼쪽을 뒤 왼쪽(Back Left), 오른쪽을 뒤 오른쪽(Back Right)으로 돌려놓고 <button class="pill" data-act="usb2" data-k="usb2">두 채널로 켜기</button>',
  denied: '크롬이 허락을 받지 못했습니다. 주소창 왼쪽 단추에서 마이크를 허용하거나, 맥의 소리 출력을 DualSense 로 바꾸고 다시 누르세요.',
  none: '듀얼센스를 소리 장치에서 못 찾았습니다. 충전 전용이 아닌 케이블로 꽂혀 있는지 보고 다시 누르세요.',
  cancel: '고르지 않고 닫았습니다.', hid: '컨트롤러를 열지 못했습니다. 다른 앱이 쓰고 있지 않은지 보고 다시 누르세요.',
  cable: '지금은 케이블로 꽂혀 있습니다. 위의 USB 단추를 쓰거나, 케이블을 빼고 블루투스로 이으세요.' };
function devUi(msg) {
  const o = GR.look(), desk = !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), hid = desk && allows('hid') && !!navigator.hid, pad = PD.on ? esc(PD.nice(PD.name)) : '', m = msg || {}, own = o === 'pad' && !G.sony;      // own: 듀얼센스가 아닌 보통 컨트롤러가 이미 잡혀 있다
  const line = (k) => m[k] ? `<p class="${m[k][0]}">${m[k][1]}</p>` : '';
  openOv('dev', `<h2>컨트롤러 잇기</h2>
  <div class="way${o === 'pad' ? ' on' : ''}"><h3>보통 컨트롤러</h3><p>${pad ? `${pad} 잡힘. 모터 두 개의 세기를 1초에 ${GR.slow ? '서른' : '예순'} 번씩 바꿔 잘게 떱니다. 떨림이 늦게 오거나 뭉치면 <button class="pill" data-act="slow" data-k="slow" aria-pressed="${GR.slow}">느슨하게 보내기</button>` : '이 화면을 한 번 누르고 컨트롤러의 아무 단추나 누르면 잡힙니다.'}</p>${o === 'pad' && GR.nin() ? '<p class="tip">크롬은 닌텐도 방식으로 잡힌 컨트롤러에 오른손(가벼운 떨림)을 10분의 1 세기로만 보냅니다. 그래서 왼손에 몰아 보냅니다. 엑스박스 방식으로도 이을 수 있는 컨트롤러면 그쪽이 양손 다 제대로 떱니다.</p>' : ''}${o === 'usb' || o === 'bt' ? '<button class="big g" data-act="plain" data-k="plain">이 방식으로</button>' : o === 'pad' ? `<button class="big${own ? '' : ' g'}" data-act="test" data-k="test1"${own ? ' data-first' : ''}>시험</button>` : ''}</div>
  ${desk ? `<div class="way${o === 'usb' ? ' on' : ''}"><h3>듀얼센스 · USB 케이블</h3><p>${GR.named() ? '케이블로 꽂고 누르세요. 크롬이 마이크를 묻는데, 소리 장치의 이름을 읽으려는 것이고 녹음하지 않습니다.' : '케이블로 꽂고, 맥의 시스템 설정에서 사운드 출력을 DualSense 로 바꾼 뒤 누르세요. 그동안 맥의 소리는 컨트롤러로 갑니다.'} 비가 한 알씩 떨어지는 결은 이 방식에서만 제대로 납니다.</p>${line('usb')}<button class="big${o === 'usb' || own ? ' g' : ''}" data-act="${o === 'usb' ? 'test' : 'usb'}" data-k="usb"${own ? '' : ' data-first'}>${o === 'usb' ? '왼손 오른손 시험' : '켜기'}</button></div>` : ''}
  ${o === 'usb' ? `<div class="way"><h3>켰는데 떨리지 않으면</h3><p>듀얼센스가 보통 진동 방식에 머물러 있는 것입니다. 케이블을 뺐다 꽂${hid ? '거나, 깨우기를 눌러 목록에서 컨트롤러를 고르세요' : '고 다시 켜세요'}. 맥의 사운드 설정에서 이 장치의 음량이 0인지도 보세요.</p>${line('wake')}${hid ? '<button class="big g" data-act="wake" data-k="wake">깨우기</button>' : ''}</div>` : ''}
  ${hid ? `<div class="way${o === 'bt' ? ' on' : ''}"><h3>듀얼센스 · 블루투스 (실험)</h3><p>공개된 방법을 보고 만들었지만 실물로 확인하지 못했습니다. 안 되면 케이블을 쓰세요.</p>${line('bt')}<button class="big g" data-act="${o === 'bt' ? 'test' : 'bt'}" data-k="bt">${o === 'bt' ? '왼손 오른손 시험' : '켜기'}</button></div>` : ''}
  <div class="row"><button class="big g" data-act="close" data-k="close">닫기</button></div>`); chip();
}
function chip() { const o = GR.look(); $('btnDev').dataset.out = o; $('devSay').textContent = o === 'usb' ? '듀얼센스 · 잔 떨림 (USB)' : o === 'bt' ? '듀얼센스 · 잔 떨림 (블루투스)' : DS.st === 'wait' ? '듀얼센스 · 화면을 한 번 누르면 켜짐' : o === 'pad' ? `${PD.nice(PD.name || '컨트롤러')} · ${G.sony ? '잔 떨림 켜기' : GR.nin() ? '왼손 위주로 떪' : '보통 진동'}` : o === 'phone' ? '휴대폰 진동' : PD.on ? '이 컨트롤러는 못 떱니다' : '컨트롤러의 아무 단추나 누르세요'; }
const handTest = () => { halt(); GR.play([GR.hit(0, .8, { d: 14, lo: .3, snap: .8, pan: -1 }), GR.hit(240, .5, { d: 10, lo: .3, pan: -1 }), GR.hit(900, .8, { d: 14, lo: .3, snap: .8, pan: 1 }), GR.hit(1140, .5, { d: 10, lo: .3, pan: 1 })]); };
async function usbGo(two) {
  const r = DS.done(await GR.usb({ two })); if (!r.ok) return devUi({ usb: ['err', WHY[r.why] + (r.list && r.list.length ? ' 지금 보이는 장치: ' + r.list.map(d => esc(d.name)).join(', ') : '')] });
  devUi({ usb: r.four ? ['ok', '켜졌습니다. 왼손 두 번, 오른손 두 번이 느껴지면 된 것입니다.' + (GR.named() ? ' 이 사이트의 게임들도 이제 저절로 이어집니다.' : '')] : ['err', '크롬이 채널을 둘로만 봐서 두 채널로 보냈습니다. 떨림 대신 소리가 나면 「오디오 MIDI 설정」의 스피커 구성에서 왼쪽을 뒤 왼쪽(Back Left), 오른쪽을 뒤 오른쪽(Back Right)으로 돌려놓으세요.'] }); handTest();
}
async function btGo() { const r = await GR.bt(); devUi({ bt: r.ok ? ['ok', '보내기 시작했습니다. 왼손 두 번, 오른손 두 번이 느껴지면 된 것입니다.'] : ['err', WHY[r.why] || WHY.hid] }); if (r.ok) handTest(); }

// 결과: 붙여 넣기만 하면 되는 글
function report() {
  const out = { pad: '보통 진동', usb: '듀얼센스 잔 떨림(USB)', bt: '듀얼센스 잔 떨림(블루투스)', phone: '휴대폰', none: '컨트롤러 없음' }, by = m => Object.keys(db.marks).filter(k => db.marks[k] === m).map(k => `${item(k).where} ${item(k).name}`);
  const qz = Object.entries(db.quiz).map(([id, q]) => { const [a, o] = id.split(':'); return `${GROUP[a].name} ${o ? '예전 것' : '새것'} ${q.right}/${q.n} (${out[q.out] || ''}${Object.keys(q.miss).length ? ', 헷갈림: ' + Object.entries(q.miss).map(([m, c]) => m + (c > 1 ? ` ${c}번` : '')).join(', ') : ''})`; });
  return ['진동 시연 결과', `기기: ${out[GR.look()]}${PD.on ? ' · ' + PD.nice(PD.name) : ''} · 세기 ${Math.round(db.gain * 100)}%`, `좋음(${by('good').length}): ${by('good').join(' / ') || '없음'}`, `별로(${by('bad').length}): ${by('bad').join(' / ') || '없음'}`, `가리고 맞히기: ${qz.join(' / ') || '안 함'}`].join('\n');
}
function resUi(said) { openOv('result', `<h2>결과</h2><p>이 글을 스레드에 붙여 주시면 그대로 고칩니다. 별로인 까닭을 한마디 덧붙여 주시면 더 좋습니다.</p><textarea id="resTx" spellcheck="false" aria-label="결과 글">${esc(report())}</textarea><div class="row"><button class="big" data-act="copy" data-k="copy" data-first>${said || '복사'}</button><button class="big g" data-act="close" data-k="close">닫기</button><button class="big g" data-act="wipe" data-k="wipe">표시와 기록 지우기</button></div>`); }
async function copy() { const t = $('resTx'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch (x) { /* 손으로 복사 */ } } const b = document.querySelector('[data-act=copy]'); if (b) b.textContent = ok ? '복사했습니다' : '글을 골라 두었습니다. ⌘C 를 누르세요'; }

// ---------- 누르기 ----------
function act(a, el) {
  if (a === 'new' || a === 'old') return play(G.item, a === 'old');
  if (a === 'good' || a === 'bad') return mark(a);
  if (a === 'gain-' || a === 'gain+') { gain(a === 'gain+' ? .1 : -.1); if (!RAIN.on) GR.play(NEW.kit.press); return; }
  if (a === 'lv-' || a === 'lv+') { RAIN.level = Math.max(1, Math.min(5, RAIN.level + (a === 'lv+' ? 1 : -1))); RAIN.sync(); return rainUi(); }
  if (a === 'sound') { db.sound = !db.sound; save(); return snd(); }
  if (a === 'dev') return devUi(); if (a === 'result') return resUi(); if (a === 'close') return closeOv(); if (a === 'copy') return copy();
  if (a === 'wipe') { db.marks = {}; db.quiz = {}; save(); renderQi(); renderMaek(); gameUi(); if (G.tab === 'rain') rainUi(); lit(); return resUi(); }
  if (a === 'quiz') return quizOpen(el.dataset.g); if (a === 'quizgo') return quizGo(el.dataset.g, !!el.dataset.old); if (a === 'again') return quizPlay();
  if (a === 'usb') return usbGo(); if (a === 'usb2') return usbGo(true); if (a === 'bt') return btGo(); if (a === 'test') return handTest(); if (a === 'plain') { if (GR.out === 'usb' || GR.out === 'bt') DS.rest(); else GR.plain(); return devUi(); }      // 견주려고 잠깐 끄는 것이다. 사이트의 다른 게임까지 꺼 두지 않는다
  if (a === 'slow') { db.slow = GR.slow = !GR.slow; save(); devUi(); return handTest(); }
  if (a === 'wake') return GR.wake().then(ok => { devUi({ wake: ok ? ['ok', '깨웠습니다. 다시 시험해 보세요.'] : ['err', '못 깨웠습니다. 케이블을 뺐다 꽂아 주세요.'] }); if (ok) handTest(); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; JU.unlock(); const d = b.dataset;
  if (d.tab) go(d.tab); else if (d.pick) quizPick(d.pick); else if (d.item) { sel(d.item); play(d.item, false); } else if (d.act) act(d.act, b);
});
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === 'TEXTAREA') { if (e.key === 'Escape') closeOv(); return; } const k = e.key.toLowerCase(); JU.unlock();
  if (k === 'escape') return closeOv(); if (G.ov) { if (k === 'x' && G.ov === 'quiz') quizPlay(); return; }
  if (k === 'a') act('new'); else if (k === 'b') act('old'); else if (k === 'x') act('good'); else if (k === 'y') act('bad'); else if (k >= '1' && k <= '4') go(TABS[k - 1]);
});
$('tab-rain').addEventListener('pointermove', e => { if (e.pointerType === 'touch' && !e.buttons) return; const r = $('sky').getBoundingClientRect(); RAIN.tilt = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width * 2 - 1) * 1.15)); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { halt(); if (RAIN.on) { RAIN.on = false; RAIN.sync(); rainUi(); } GR.stop(); } });
let fitT = 0; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(repaint, 120); });

RAIN.meter = (l, r) => { $('handL').style.setProperty('--v', l.toFixed(2)); $('handR').style.setProperty('--v', r.toFixed(2)); };
// 오른쪽 스틱으로 우산을 기울인다
(function stick() { try { for (const p of Array.from(navigator.getGamepads ? navigator.getGamepads() : [])) if (p && p.axes && Math.abs(p.axes[2] || 0) > .12) { RAIN.tilt = Math.max(-1, Math.min(1, p.axes[2] * 1.1)); G.held = true; } else if (p && G.held) { RAIN.tilt *= .9; if (Math.abs(RAIN.tilt) < .02) { RAIN.tilt = 0; G.held = false; } } } catch (e) { /* 컨트롤러를 못 읽는 창 */ } if (!JU.fast) requestAnimationFrame(stick); })();

if (!('gain' in DS.mem())) DS.keep({ gain: db.gain }); else db.gain = DS.mem().gain; GR.slow = !!db.slow; gain(0); snd(); renderQi(); renderMaek(); renderGames();
const shut = f => () => { if (G.ov) closeOv(); else f(); }, tabBy = d => { if (!G.ov) go(TABS[(TABS.indexOf(G.tab) + d + 4) % 4]); };
PD.init({
  root: () => G.ov ? $('ovBox') : $('app'), ctx: () => G.ov ? 'ov:' + G.ov : G.tab,
  pick: ls => ls.find(e => e.hasAttribute('data-first')) || ls.find(e => e.dataset.item === G.item) || ls.find(e => e.dataset.item) || ls[0] || null,
  zone: el => { const z = el.closest('[data-z]'); return z ? z.dataset.z : ''; }, scroll: () => G.ov ? $('ovBox') : G.tab === 'games' ? $('evs') : null,
  on: { back: shut(() => act('old')), x: () => { if (G.ov === 'quiz') quizPlay(); else if (!G.ov) act('good'); }, y: () => { if (!G.ov) act('bad'); }, plus: shut(resUi), minus: shut(devUi), l: () => tabBy(-1), r: () => tabBy(1), zl: () => { if (!G.ov) act(G.tab === 'rain' ? 'lv-' : 'gain-'); }, zr: () => { if (!G.ov) act(G.tab === 'rain' ? 'lv+' : 'gain+'); } },
  move: () => { const el = PD.cur(); if (el && el.dataset.item && !G.ov) sel(el.dataset.item); }, any: () => JU.unlock(),
  note: ({ on, name }) => { const was = G.sony; G.sony = on && /dualsense|054c.*0(ce6|df2)/i.test(PD.name); if (GR.out === 'pad' || GR.out === 'none') GR.out = 'none'; chip(); tell(G.said); if (G.sony && !was && !G.ov && GR.out !== 'usb' && GR.out !== 'bt' && !JU.fast) setTimeout(() => { if (!G.ov && DS.st === 'off') devUi(); }, 300); },
});
DS.init({ audio: () => JU.A && JU.A.ctx, change: chip });
go('rain');
if (document.fonts && document.fonts.ready) document.fonts.ready.then(repaint);
window.__fe = { G, db, item, play, sel, go, act, report, sceneOf, sceneLen, beatsOf, span, GROUP, quizGo, RAIN, chip };          // 검사용 창구
