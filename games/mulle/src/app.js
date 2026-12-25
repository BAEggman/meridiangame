// 천기 물레 — 화면 · 소리 · 한 해의 흐름
(function () {
'use strict';
const D = DATA, ML = globalThis.ML, U = ML.RULE, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FAST = /[?&]fast=1/.test(location.search);                 // 검사할 때는 기다리지 않는다
const wait = ms => new Promise(r => setTimeout(r, FAST ? 0 : ms));
const EL = i => D.els[i], QI = i => D.qi[i];
const hk = x => `${esc(x.h)}<i>${esc(x.k)}</i>`;
const CALLKEY = { tf: 'Q', sh: 'W', dc: 'E', ds: 'R' };
const callNames = c => ML.KEYS.filter(k => c[k]).map(k => ML.NAME[k]);
const kOf = h => (D.rules.find(r => r.h === h) || { k: '' }).k;

// ---------- 저장 ----------
const KEY = 'mulle.v1';
let db = { v: 1, runs: 0, wins: 0, best: 0, sound: true, buzz: true, aBelow: false, seen: false };
function load(extra) { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; } Object.assign(db, extra && extra.db || {}, s || {}); JU.muted = !db.sound; JU.still = db.buzz === false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장이 막힌 곳에서는 이번 방문 동안만 */ } }

// ---------- 소리 · 손맛 ----------
// 소리와 떨림은 손맛 틀(JU · ../kit/juice.js)이 낸다. 물레의 나무 소리 · 실 끊어지는 소리는 녹음이고, 실이 이어질 때의 가락은 줄 뜯는 소리(합성)다.
// 사건마다 소리와 떨림을 같은 박에 놓았다.
const auInit = () => JU.unlock();
const SFX = {
  // 칸 하나가 바늘을 지난다: 딸깍. 왼쪽 물레(五運)는 낮고 왼손에, 오른쪽 물레(六氣)는 높고 오른손에: 눈을 떼도 어느 물레가 넘어갔는지 귀와 손으로 안다
  tick: k => { JU.play('clack', { g: k === 'A' ? .1 : .08, f: k === 'A' ? 900 : 1350 }); JU.feel('tick' + k); },
  // 딸깍과 딸깍 사이: 바퀴가 구르는 결. 소리는 없고 손에만 온다(feel.js 의 ROLL). j 칸 안의 몇째 톱니(1 ~ n - 1): 뒤로 갈수록 세다
  roll: (k, j) => JU.touch(ROLL[k].score, { k: .55 + .45 * j / (ROLL[k].n - 1) }, 'roll' + k),
  pick: () => { JU.play('clack', { g: .16, f: 1150 }); JU.feel('tap'); },
  stop: k => { JU.play('thud', { g: .3 }); JU.play('clack', { g: .2, f: 700 }); JU.feel('brake', { on: k && W[k].box }); },                 // 물레를 세운다: 턱
  // 세우는 「턱」(0초) 뒤에 온다: 0.15초
  ok: () => { JU.play('pluck', { f: JU.note(7), g: .26, dur: .5, at: .15 }); JU.play('pluck', { f: JU.note(10), g: .24, dur: .7, at: .24 }); JU.feel('good', { at: .15, k: .8 }); },      // 맞게 세웠다: 실이 팽팽하게 울린다
  snap: () => { JU.play('snap', { g: .34, at: .15 }); JU.play('pluck', { f: JU.note(4, true), g: .2, dur: .5, at: .2 }); JU.play('thud', { g: .3, at: .21 }); JU.feel('snap', { at: .15 }); },   // 실 한 가닥이 끊어진다: 팅 하고 풀린다
  good: () => { JU.play('run', { notes: [5, 7, 9, 12], inst: 'pluck', gap: .075, g: .2 }); JU.play('chime', { f: JU.note(14), g: .14, at: .3 }); JU.feel('good'); JU.feel('coin', { at: .3 }); },   // 다 맞았다
  // 그해 司天의 하늘이 소리와 떨림으로 온다(feel.js 의 SKY). 떨림의 알갱이와 소리의 알갱이는 같은 씨로 풀어 한 알까지 맞는다
  sky: u => { const q = SKY[u], o = { at: .1, seed: 40 + u }; q.snd.forEach(([n, x]) => JU.play(n, Object.assign({}, x, { at: (x.at || 0) + o.at }))); if (q.tone) JU.play('grain', { score: q.score, tone: q.tone, seed: o.seed, g: q.g, at: o.at }); JU.touch(q.score, o, 'sky' + u); },
  meh: () => { JU.play('thud', { g: .32 }); JU.play('pluck', { f: JU.note(3, true), g: .2, dur: .5, at: .06 }); JU.feel('deny'); },      // 외침이 달랐다
  nudge: () => { JU.play('rim', { g: .2 }); JU.feel('tap'); },
  page: () => { JU.play('paper', { g: .24 }); JU.feel('page'); },
  year: () => { JU.play('drum', { f: 96, g: .4 }); JU.play('whoosh', { up: true, g: .12, at: .04, dur: .3 }); JU.feel('drum', { k: .6 }); },     // 새 해: 둥 하고 물레가 돈다
  win: () => { JU.play('stamp', { g: .7 }); JU.play('gong', { g: .4, at: .05 }); JU.play('run', { notes: [5, 7, 9, 10, 12, 14], at: .12, gap: .085 }); JU.feel('gong'); },
  lose: () => { JU.play('thud', { g: .5 }); JU.play('run', { notes: [7, 5, 3], dark: true, inst: 'pluck', gap: .14, at: .14, g: .17 }); JU.feel('lose'); }
};

// ---------- 물레 ----------
const W = { A: { k: 'A', n: 5 }, B: { k: 'B', n: 6 } };
const RAD = Math.PI / 180, R1 = 84, R0 = 24, RL = 56;
const P = (r, a) => [+(r * Math.sin(a * RAD)).toFixed(2), +(-r * Math.cos(a * RAD)).toFixed(2)];
function wheelSvg(k) {
  const n = W[k].n, s = 360 / n;
  let secs = '', labs = '', pos = '';
  for (let i = 0; i < n; i++) {
    const a0 = i * s - s / 2, a1 = i * s + s / 2, el = k === 'A' ? i : QI(i).el;
    const sub = k === 'B' && D.qi.findIndex(q => q.el === el) !== i ? ' sub' : '';        // 같은 五行이 두 번째로 나오는 칸(相火)은 빛깔을 조금 달리
    const [x0, y0] = P(R0, a0), [x1, y1] = P(R1, a0), [x2, y2] = P(R1, a1), [x3, y3] = P(R0, a1), [lx, ly] = P(RL, i * s);
    secs += `<path class="sec e${el}${sub}" d="M${x0} ${y0}L${x1} ${y1}A${R1} ${R1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${R0} ${R0} 0 0 0 ${x0} ${y0}Z"/>`;
    labs += `<g class="lab e${el}${sub}" data-x="${lx}" data-y="${ly}">` + (k === 'A'
      ? `<text class="t1" y="7">${esc(EL(i).h)}</text><text class="t3" y="21">${esc(EL(i).k)}</text>`
      : `<text class="t2" y="-1">${esc(QI(i).name)}</text><text class="t2 r" y="15">${esc(QI(i).root)}</text>`) + '</g>';
  }
  // 바깥 자리 이름: 물레와 함께 돌지 않는다. 위에서 시계 방향으로.
  const names = k === 'A' ? D.ord.map(o => o + '運') : [3, 4, 5, 6, 1, 2].map(x => x + '기');
  const side = k === 'B' ? { 1: '司天 左', 2: '在泉 右', 4: '在泉 左', 5: '司天 右' } : {};      // 천기패: 사천 左 4기 · 右 2기, 재천 左 1기 · 右 5기
  for (let i = 1; i < n; i++) {
    if (k === 'B' && i === 3) continue;
    const [x, y] = P(104, i * s);
    pos += `<text class="pos" x="${x}" y="${y + (side[i] ? -1 : 4)}">${names[i]}</text>` + (side[i] ? `<text class="pos sub" x="${x}" y="${y + 10}">${side[i]}</text>` : '');
  }
  const puffs = [[-74, 8], [-55, 10], [-34, 9], [-12, 10], [10, 9], [32, 10], [54, 9], [74, 8]].map(p => `<circle cx="${p[0]}" cy="1" r="${p[1]}"/>`).join('');
  const cloud = k === 'B' ? `<g class="cloud"><path d="M${-R1 - 2} 0A${R1 + 2} ${R1 + 2} 0 0 1 ${R1 + 2} 0Z"/>${puffs}</g>` : '';
  return `<svg viewBox="-120 -124 240 250" aria-hidden="true">
    <circle class="rim" r="${R1 + 3}"/>
    <g class="disc">${secs}${labs}</g>${cloud}
    <circle class="hub" r="${R0 - 3}"/><text class="hubt" y="5">${k === 'A' ? '五運' : '六氣'}</text>
    <path class="ptr" d="M0 ${-R1 + 7}L-8 ${-R1 - 11}L8 ${-R1 - 11}Z"/><text class="pos top" y="-111">${k === 'A' ? '大運' : '司天'} · ${names[0]}</text>
    ${k === 'B' ? `<path class="ptr" d="M0 ${R1 - 7}L-8 ${R1 + 11}L8 ${R1 + 11}Z"/><text class="pos top" y="120">在泉 · ${names[3]}</text>` : ''}
    ${pos}</svg>`;
}
function buildWheels() {
  for (const k of ['A', 'B']) {
    const w = W[k]; w.btn = $('wheel' + k); w.box = $('box' + k); w.cap = $('cap' + k);
    w.btn.innerHTML = wheelSvg(k);
    w.disc = w.btn.querySelector('.disc'); w.secs = Array.from(w.btn.querySelectorAll('.sec'));
    w.labs = Array.from(w.btn.querySelectorAll('.lab')).map(g => ({ g, x: g.dataset.x, y: g.dataset.y }));
    w.th = 0; w.w = 0; w.on = false; w.idx = null; w.shown = null; w.ease = null; w.last = -1; w.ok = null;
    draw(w);
  }
}
function draw(w) {
  w.disc.setAttribute('transform', `rotate(${w.th.toFixed(2)})`);
  const back = (-w.th).toFixed(2);
  for (const L of w.labs) L.g.setAttribute('transform', `translate(${L.x} ${L.y}) rotate(${back})`);     // 글자는 늘 바로 선다
}
function mark(w, idx) {                          // 바늘 밑의 칸만 밝게(六氣 물레는 아래 바늘의 칸도)
  const at = i => idx !== null && i === idx, at2 = i => idx !== null && w.k === 'B' && i === (idx + 3) % 6;
  w.secs.forEach((p, i) => { p.classList.toggle('at', at(i)); p.classList.toggle('at2', at2(i)); });
  w.labs.forEach((L, i) => { L.g.classList.toggle('at', at(i)); L.g.classList.toggle('at2', at2(i)); });
  w.btn.classList.toggle('stopped', idx !== null); w.shown = idx;
}
function ring(w, ok) { w.ok = ok; w.box.classList.toggle('ok', ok === true); w.box.classList.toggle('no', ok === false); }
function easeTo(w, to, ms, back) {
  if (FAST || ms <= 0) { w.th = to; w.ease = null; draw(w); return; }
  w.ease = { from: w.th, to, t: 0, dur: ms / 1000, back: !!back };
}
const outBack = p => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
const inOut = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

// ---------- 상태 ----------
const G = { R: null, run: 0, phase: '', t: 0, frac: 1, call: null, msg: '', hold: false, timeout: false, ovKeys: null, ovKind: '', next: null };
const paused = () => !$('ov').hidden || G.hold;

let raf = 0, lastT = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(.1, Math.max(0, (now - lastT) / 1000)); lastT = now;      // 탭을 떠났다 오면 그 사이는 세지 않는다
  if (!G.R) return;
  for (const k of ['A', 'B']) {
    const w = W[k];
    if (w.ease) {
      const e = w.ease; e.t += dt; const p = Math.min(1, e.t / e.dur);
      w.th = e.from + (e.to - e.from) * (e.back ? outBack(p) : inOut(p));
      if (p >= 1) { w.th = e.to; w.ease = null; }
      draw(w);
    } else if (w.on && !paused()) {
      w.th -= w.w * dt;
      const t = ML.top(w.th, w.n), n = ROLL[k].n, c = Math.floor((-w.th / (360 / w.n) + .5) * n);      // c 한 칸을 n 으로 나눈 톱니. 칸이 넘어가는 자리의 톱니가 딸깍이고 나머지가 구르는 결이다
      if (t !== w.last) { w.last = t; w.cog = c; SFX.tick(k); }
      else if (c !== w.cog) { w.cog = c; if (c % n) SFX.roll(k, c % n); }
      draw(w);
    }
  }
  if (G.phase === 'spin' && !paused()) {
    G.t += dt; drawBar();
    if (G.t >= G.R.Y.limit) timeUp();
  }
}
function drawBar() {
  const Y = G.R && G.R.Y, f = $('barFill'); if (!f || !Y) return;
  const left = G.phase === 'spin' ? Math.max(0, 1 - G.t / Y.limit) : G.frac;
  f.style.width = (left * 100).toFixed(1) + '%'; f.parentNode.classList.toggle('low', left < .3);
}

// ---------- 그리기 ----------
function resRows(Y) {
  const y = Y.y, Wh = Y.wheels, C = Y.call, rows = [];
  if (!Wh) return '';
  const row = (ok, label, body) => `<div class="r ${ok ? 'ok' : 'no'}"><span>${label}</span><div>${body}</div><em>${ok ? '맞음' : '틀림'}</em></div>`;
  rows.push(row(Wh.okA, '五運 물레', Wh.okA ? `<b>${esc(EL(y.d).h)}運</b>` : `<b>${esc(EL(y.d).h)}運</b> <u>${esc(EL(Y.a).h)}에 세움</u>`));
  rows.push(row(Wh.okB, '六氣 물레', Wh.okB ? `司天 <b>${esc(QI(y.u).h)}</b>` : `司天 <b>${esc(QI(y.u).h)}</b> <u>${esc(QI(Y.b).h)}에 세움</u>`));
  if (C) {
    const truth = ML.verdict(y).join(' · ') || '해당 없음', said = callNames(C.said).join(' · ') || '고르지 않음';
    rows.push(row(C.okTg, '太過 · 不及', C.okTg ? `<b>${y.yang ? '太過' : '不及'}</b>` : `<b>${y.yang ? '太過' : '不及'}</b> <u>${C.said.tg ? '太過' : '不及'}라고 외침</u>`));
    rows.push(row(C.okSame, '同化', C.okSame ? `<b>${esc(truth)}</b>` : `<b>${esc(truth)}</b> <u>${callNames(C.said).length ? esc(said) + '라고 외침' : '고르지 않고 외침'}</u>`));
  }
  return `<div class="res">${rows.join('')}</div>`;
}
function panelHtml() {
  const R = G.R, Y = R.Y, y = Y.y, S = D.stems[y.s], B = D.branches[y.b];
  if (G.phase === 'spin' || G.phase === 'judge') {
    const li = (k, txt) => `<li class="${W[k].on ? '' : 'set'}">${txt}</li>`;
    return `<h3>물레 세우기</h3><ol class="steps">
      ${li('A', `天干 <b>${esc(S.h)}</b> → <b>왼쪽 물레</b>를 大運에<kbd>F</kbd><kbd class="padonly">ZL</kbd>`)}
      ${li('B', `地支 <b>${esc(B.h)}</b> → <b>오른쪽 물레</b>를 司天에<kbd>J</kbd><kbd class="padonly">ZR</kbd>`)}</ol>
      <p class="fine">${Y.cloud ? '<b class="cl">구름 낀 해.</b> 위쪽이 안 보여. 아래 바늘에 올 在泉을 보고 세워.' : '맞는 칸이 위 바늘 밑에 왔을 때 물레를 눌러.<span class="kb"> <kbd>Space</kbd> 는 왼쪽부터 차례로 세워.</span>'}</p>`;
  }
  if (G.phase === 'call') {
    const c = G.call, opt = (v, h, k, key) => `<button class="opt${c.tg === v ? ' on' : ''}" data-tg="${v}">${h}<i>${k}</i><kbd>${key}</kbd></button>`;
    const tog = k => `<button class="opt${c[k] ? ' on' : ''}" data-tog="${k}">${ML.NAME[k]}<i>${esc(kOf(ML.NAME[k]))}</i><kbd>${CALLKEY[k]}</kbd></button>`;
    return `<h3>외침 <span class="fine">세운 두 물레를 보고 골라</span></h3>
      <div class="seg">${opt(1, '太過', '태과', '1')}${opt(0, '不及', '불급', '2')}</div>
      <div class="seg four">${ML.KEYS.map(tog).join('')}</div>
      <p class="fine">${c.tf && c.sh ? '<b class="cl">天符 + 歲會 = 太乙天符</b>' : '맞는 이름을 모두 골라. 아무것도 아니면 고르지 말고 외쳐.'}</p>
      <button class="big" data-act="shout">외치기<kbd>Enter</kbd><kbd class="padonly">X</kbd></button>`;
  }
  const why = ML.why(D, y).map(l => `<li class="${l.t}">${esc(l.text)}</li>`).join('');
  const gain = `<p class="gain">실 <b>+${Y.gain}자</b>${Y.peek ? ' <span class="cl">표를 봐서 덤 없음</span>' : Y.mult > 1 ? ` <span>이음 ×${Y.mult}</span>` : ''}</p>`;
  return `${resRows(Y)}<ul class="why">${why}</ul>${gain}<button class="big" data-act="next">${R.over ? '결과 보기' : '다음 해'}<kbd>Enter</kbd></button>`;
}
function capHtml(k) {
  const w = W[k], Y = G.R.Y, y = Y.y, name = k === 'A' ? '五運 물레' : '六氣 물레', key = k === 'A' ? 'F' : 'J';
  if (G.phase === 'spin') return w.on ? `${name} <span class="fine">도는 중</span><kbd>${key}</kbd><kbd class="padonly">${k === 'A' ? 'ZL' : 'ZR'}</kbd>` : `${name} <span class="fine">섰어</span>`;
  if (k === 'A') return `大運 <b>${hk(EL(y.d))}</b>`;
  return `司天 <b>${esc(QI(y.u).h)}</b> · 在泉 <b>${esc(QI(y.v).h)}</b>`;
}
function render() {
  const R = G.R, Y = R && R.Y; if (!Y) return;
  const y = Y.y, S = D.stems[y.s], B = D.branches[y.b], m = ML.mult(R);
  $('hudYear').innerHTML = `<b>${Y.n + 1}</b> / ${U.years}해${Y.cloud ? ' <span class="cl">구름</span>' : ''}`;
  $('hudLives').innerHTML = `가닥<span class="lv">${Array.from({ length: U.lives }, (_, i) => `<i class="${i < R.lives ? '' : 'off'}"></i>`).join('')}</span>`;
  $('hudCombo').innerHTML = R.combo > 0 ? `${R.combo}해 이음 · 다음 ×${m}` : '';
  $('hudThread').innerHTML = `실 <b>${R.thread}</b>자`;
  $('plate').innerHTML = `<div class="gz"><span class="s">${hk(S)}</span><span class="b">${hk(B)}</span><em>年</em></div>
    <div class="arrows"><span>← 天干은 五運</span><span>地支는 六氣 →</span></div><div id="bar"><i id="barFill"></i></div>`;
  $('panel').innerHTML = panelHtml();
  $('capA').innerHTML = capHtml('A'); $('capB').innerHTML = capHtml('B');
  W.B.box.classList.toggle('cloudy', Y.cloud && G.phase === 'spin');
  for (const k of ['A', 'B']) W[k].box.classList.toggle('spin', W[k].on);
  $('msg').innerHTML = G.msg || '';
  drawBar();
  PD.sync();
}

// ---------- 한 해 ----------
// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: un/天干 = 그 干의 大運 · qi/地支 = 그 支의 司天 · tg/天干 = 太過 不及 · sm/干支 = 그해의 同化
const stUn = y => ['un/' + D.stems[y.s].h, `${D.stems[y.s].h} → ${EL(y.d).h}運`];
const stQi = y => ['qi/' + D.branches[y.b].h, `${D.branches[y.b].h} → 司天 ${QI(y.u).h}`];
const stTg = y => ['tg/' + D.stems[y.s].h, `${D.stems[y.s].h} → ${y.yang ? '太過' : '不及'}`];
const stSm = y => ['sm/' + y.id, `${y.id} → ${ML.verdict(y).join(' · ') || '同化 없음'}`];

function startRun() {
  auInit(); closeOv();
  G.run++;
  const seed = FAST && window.__seed ? window.__seed : (Date.now() ^ (db.runs * 2654435761)) >>> 0;
  G.R = ML.newRun(D, seed);
  ST.begin('mulle', { mode: '열 해', name: '물레 둘' });
  for (const k of ['A', 'B']) { const w = W[k]; w.th = -G.R.rnd() * 360; w.ease = null; w.last = -1; }
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  if (!db.seen) { db.seen = true; save(); }
  if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); }
  startYear();
}
function startYear() {
  closeOv();
  const R = G.R, Y = ML.newYear(R);
  G.phase = 'spin'; G.t = 0; G.frac = 1; G.call = null; G.timeout = false; G.peeked = false; G.auto = {};
  for (const k of ['A', 'B']) { const w = W[k]; w.on = true; w.idx = null; w.w = (360 / w.n) / Y.dwell; mark(w, null); ring(w, null); }
  G.msg = Y.free ? '첫 해야. 막히면 <b>표</b>를 봐. 첫 해는 거저야.' : Y.cloud ? '<b class="cl">구름 낀 해.</b> 六氣 물레는 아래 바늘의 在泉을 보고 세워.' : `${Y.n + 1}번째 해. 물레가 조금 더 빨라졌어.`;
  SFX.year(); render();
}
function stopWheel(k) {
  const w = W[k];
  if (!G.R || G.phase !== 'spin' || !w.on || !$('ov').hidden) return;
  if (!paused()) w.th -= w.w * Math.min(.05, Math.max(0, (performance.now() - lastT) / 1000));   // 마지막으로 그린 뒤 누른 순간까지 돈 만큼
  w.on = false; w.idx = ML.top(w.th, w.n);
  easeTo(w, ML.angleAt(w.th, w.idx, w.n), 170, true); mark(w, w.idx);
  SFX.stop(k);
  if (!W.A.on && !W.B.on) return judge();
  G.msg = '하나 섰어. 남은 물레도 세워.'; render();
}
function timeUp() {
  if (G.phase !== 'spin') return;
  G.auto = { A: W.A.on, B: W.B.on };                       // 시간이 다 돼 저절로 선 물레는 통계에 틀림으로 남기지 않는다(답만 본 것으로)
  for (const k of ['A', 'B']) { const w = W[k]; if (w.on) { w.on = false; w.idx = ML.top(w.th, w.n); easeTo(w, ML.angleAt(w.th, w.idx, w.n), 170, true); mark(w, w.idx); } }
  G.timeout = true; judge();
}
async function judge() {
  const R = G.R, Y = R.Y, y = Y.y, run = G.run;
  G.phase = 'judge';
  G.frac = G.timeout ? 0 : Math.max(0, 1 - G.t / Y.limit);
  const r = ML.judgeWheels(R, W.A.idx, W.B.idx, G.frac), both = r.okA && r.okB;
  ring(W.A, r.okA); ring(W.B, r.okB);
  { const right = [], wrong = [], shown = [];
    (G.auto.A ? shown : r.okA ? right : wrong).push(stUn(y)); (G.auto.B ? shown : r.okB ? right : wrong).push(stQi(y));
    ST.ask({ right, wrong, shown, hint: G.peeked, miss: G.timeout, q: y.id + '年 물레', a: `${EL(W.A.idx).h}運 · ${QI(W.B.idx).h}` }); }
  if (both) { SFX.ok(); G.msg = `<span class="good">둘 다 맞게 세웠어.</span> 실 +${r.pts}자${r.speed ? ` (빨라서 +${r.speed})` : ''}`; }
  else {
    SFX.snap();
    const wrong = [];
    if (!r.okA) wrong.push(`五運 물레는 <b>${esc(EL(y.d).h)}</b>${ML.josa(EL(y.d).k, '이')} 맞아`);
    if (!r.okB) wrong.push(`六氣 물레는 <b>${esc(QI(y.u).h)}</b>${ML.josa(QI(y.u).k, '이')} 맞아`);
    G.msg = `<span class="bad">${G.timeout ? '시간이 다 됐어. ' : ''}실 한 가닥이 끊어졌어.</span> ${wrong.join(' · ')}.`;
  }
  render();
  await wait(both ? 450 : 900);
  if (run !== G.run) return;
  if (!r.okA) { easeTo(W.A, ML.angleAhead(W.A.th, y.d, 5), 700); mark(W.A, y.d); }      // 틀린 물레는 제자리로 돌려 보여 준다
  if (!r.okB) { easeTo(W.B, ML.angleAhead(W.B.th, y.u, 6), 700); mark(W.B, y.u); }
  if (!both) { await wait(800); if (run !== G.run) return; }
  if (Y.phase === 'done') return closeYear();                                              // 가닥이 다 끊어졌으면 외침 없이 해를 닫는다
  G.phase = 'call'; G.call = { tg: null, tf: false, sh: false, dc: false, ds: false };
  SFX.sky(y.u); G.msg += ` <span class="sky"><b>${SKY[y.u].h}</b><i>${SKY[y.u].k}</i> ${SKY[y.u].say}.</span> 이제 외쳐.`; render();
}
function setTg(v) { if (G.phase !== 'call') return; G.call.tg = v; SFX.pick(); render(); }
function toggle(k) { if (G.phase !== 'call') return; G.call[k] = !G.call[k]; SFX.pick(); render(); }
function shout() {
  if (G.phase !== 'call') return;
  if (G.call.tg === null) { G.msg = '<span class="bad">太過인지 不及인지 먼저 골라.</span>'; SFX.nudge(); return render(); }
  const C = ML.judgeCall(G.R, G.call), y = G.R.Y.y;
  ST.ask({ right: [C.okTg && stTg(y), C.okSame && stSm(y)], wrong: [!C.okTg && stTg(y), !C.okSame && stSm(y)], hint: G.peeked, q: y.id + '年 외침', a: (C.said.tg ? '太過' : '不及') + (callNames(C.said).length ? ' · ' + callNames(C.said).join(' · ') : '') });
  closeYear();
}
function closeYear() {
  const R = G.R, Y = R.Y, C = Y.call;
  ML.endYear(R);
  G.phase = 'done';
  if (R.over) { db.runs++; if (R.won) db.wins++; if (R.thread > db.best) db.best = R.thread; save(); ST.end(R.won ? 'clear' : 'loss', { points: R.thread }); }
  if (!C) { G.msg = '<span class="bad">가닥이 다 끊어졌어.</span> 풀이를 읽고 결과를 봐.'; SFX.lose(); }
  else if (Y.perfect) { G.msg = `<span class="good">다 맞았어!</span> 실 +${Y.gain}자${Y.mult > 1 ? ` (이음 ×${Y.mult})` : ''}`; SFX.good(); }
  else if (C.okTg && C.okSame) { G.msg = `<span class="good">외침은 맞았어.</span> 실 +${Y.gain}자`; SFX.ok(); }
  else { G.msg = `<span class="bad">외침이 달랐어.</span> 아래 풀이를 읽고 넘어가. 실 +${Y.gain}자`; SFX.meh(); }
  render();
}
function next() {
  if (G.phase !== 'done' || !G.R) return;
  if (G.R.over) ovEnd(); else startYear();
}

// ---------- 겹쳐 뜨는 창 ----------
function openOv(html, keys, kind) { $('ovBody').innerHTML = html; $('ov').hidden = false; G.ovKeys = keys || {}; G.ovKind = kind || ''; $('ovBody').scrollTop = 0; $('scrTitle').inert = $('scrGame').inert = true; PD.sync(); }
function closeOv() { $('ov').hidden = true; G.ovKeys = null; G.ovKind = ''; $('scrTitle').inert = $('scrGame').inert = false; lastT = performance.now(); PD.sync(); }
function tableHtml() {
  const S = D.stems, B = D.branches, th = xs => `<tr>${xs.map(x => `<th>${x}</th>`).join('')}</tr>`, td = xs => `<tr>${xs.map(x => `<td>${x}</td>`).join('')}</tr>`;
  const run = [0, 1, 2, 3, 4].map(i => td([`${S[i].h} · ${S[i + 5].h}`, `<b class="c${S[i].d}">${EL(S[i].d).h}運</b>`])).join('');
  const sky = D.pairs.map(p => { const b = B.find(x => x.h === p[0]); return td([`${p[0]} · ${p[1]}`, `<b class="c${QI(b.u).el}">${QI(b.u).h}</b>`, `<b class="c${QI((b.u + 3) % 6).el}">${QI((b.u + 3) % 6).h}</b>`]); }).join('');
  const brEl = D.els.map((e, i) => `${B.filter(b => b.el === i).map(b => b.h).join('')} <b class="c${i}">${e.h}</b>`).join(' · ');
  const rules = D.rules.map(r => td([`<b>${r.h}</b><i>${esc(r.k)}</i>`, esc(r.rule), `${r.n}해`])).join('');
  return `<div class="tabs2">
    <div><h3>天干 → 大運</h3><table>${th(['天干', '大運'])}${run}</table>
      <p>陽干 ${S.filter(s => s.yang).map(s => s.h).join(' ')} → <b>太過</b><br>陰干 ${S.filter(s => !s.yang).map(s => s.h).join(' ')} → <b>不及</b></p></div>
    <div><h3>地支 → 司天 · 在泉</h3><table>${th(['地支', '司天 · 3기', '在泉 · 6기'])}${sky}</table>
      <p>물레에서 司天과 在泉은 늘 마주 봐.</p></div>
    <div class="wide"><h3>運氣同化</h3><table>${th(['이름', '판정 기준', '60갑자 가운데'])}${rules}</table>
      <p>歲支의 五行: ${brEl}<br>正位: ${B.filter(b => b.reg).map(b => b.h).join(' ')}</p></div></div>
    <p class="fine">읽는 법: 대운 = 大運 · 사천 = 司天 · 재천 = 在泉 · 세지 = 歲支(그해의 地支) · 정위 = 正位. 五運 물레를 세우면 위에서 시계 방향으로 읽은 것이 그해 객운(初運은 大運에서 시작)이야. 六氣 물레는 司天이 아래를, 在泉이 위를 보고 선 것으로 쳐서 그렸어. 그래서 司天의 왼쪽인 4기가 그림에서는 오른쪽에 와.</p>`;
}
function ovTable() {
  const R = G.R, live = R && R.Y && !R.Y.closed;
  let note = '';
  if (live) { G.peeked = true; ST.hint('표'); const p = ML.peek(R); note = p.free ? '첫 해라 거저야.' : '표를 봤으니 이번 해에는 덤(빠르기 · 이음 곱)이 없어.'; render(); }
  openOv(`<h2>표 · <span class="em">${live ? note : '운기 한눈에'}</span></h2>${tableHtml()}
    <div class="next"><span class="fine">${live && G.phase === 'spin' ? '표를 보는 동안 물레와 시간은 멈춰 있어.' : ''}</span><button class="big" data-act="close">닫기<kbd>Enter</kbd></button></div>`, { Enter: closeOv, Escape: closeOv, KeyH: closeOv }, 'table');
}
function ovHow(first) {
  const go = first ? startRun : closeOv;
  openOv(`<h2>놀이법 · <span class="em">세우고, 외친다</span></h2>
    <ol><li>해 이름(干支)이 뜨면 물레 둘이 돌아. 왼쪽은 <b>五運</b>, 오른쪽은 <b>六氣</b>.</li>
    <li><b>天干</b>을 보고 왼쪽 물레를, 그해 <b>大運</b>이 위 바늘 밑에 왔을 때 눌러 세워. <b>地支</b>를 보고 오른쪽 물레를, 그해 <b>司天</b>이 위 바늘 밑에 왔을 때 세워. 司天을 맞추면 <b>在泉</b>은 저절로 아래 바늘에 와.</li>
    <li>두 물레가 제자리에 서면 그해 <b>司天의 하늘</b>이 소리와 떨림으로 와. 風은 바람, 熱은 숯불, 濕은 이슬비, 火는 번개, 燥는 마른 잎, 寒은 우박이야.</li>
    <li>하나라도 틀리게 세우거나 시간이 다 되면 <b>실 가닥</b>이 하나 끊어져. 세 가닥이 다 끊어지면 끝이야.</li>
    <li>다 세웠으면 <b>외쳐</b>. 太過인지 不及인지, 그리고 天符 · 歲會 · 同天符 · 同歲會 가운데 맞는 것을 모두. 아무것도 아니면 고르지 않고 외쳐.</li>
    <li>맞힌 만큼 <b>실</b>을 자아. 다 맞힌 해가 이어지면 곱이 붙어(×3까지). 해가 갈수록 물레가 빨라지고, 다섯째 해부터는 구름이 껴서 아래쪽만 보이는 해도 있어.</li>
    <li>막히면 <b>표</b>를 봐. 대신 그해에는 덤이 없어. 첫 해는 거저야.</li></ol>
    <p>물레가 한 칸 도는 것은 한 해가 가는 것과 같아. 실제로 大運도 司天도 해마다 이 방향으로 한 칸씩 옮겨 가.</p>
    <div class="next"><span></span><button class="big" data-act="${first ? 'go' : 'close'}">${first ? '시작' : '알았어'}<kbd>Enter</kbd></button></div>`, { Enter: go, Escape: closeOv }, 'how');
}
function ovEnd() {
  const R = G.R, L = R.log, slips = [];
  const nW = L.filter(x => x.okA && x.okB).length, nC = L.filter(x => x.said && x.okTg && x.okSame).length, calls = L.filter(x => x.said).length;
  L.forEach(x => {
    const y = D.years[x.yi];
    if (!x.okA) slips.push(`<b>${y.id}</b>${esc(y.k)} · 大運은 <b>${EL(y.d).h}運</b> <u>${EL(x.a).h}에 세움</u>`);
    if (!x.okB) slips.push(`<b>${y.id}</b>${esc(y.k)} · 司天은 <b>${QI(y.u).h}</b> <u>${QI(x.b).h}에 세움</u>`);
    if (x.said && !x.okTg) slips.push(`<b>${y.id}</b>${esc(y.k)} · <b>${y.yang ? '太過' : '不及'}</b> <u>${x.said.tg ? '太過' : '不及'}라고 외침</u>`);
    if (x.said && !x.okSame) slips.push(`<b>${y.id}</b>${esc(y.k)} · <b>${ML.verdict(y).join(' · ') || '해당 없음'}</b> <u>${callNames(x.said).length ? callNames(x.said).join(' · ') + '라고 외침' : '고르지 않고 외침'}</u>`);
  });
  const head = R.won ? `열 해를 다 자았어 · <span class="em">실 ${R.thread}자</span>` : `가닥이 다 끊어졌어 · <span class="em">${L.length}번째 해에서 멈춤</span>`;
  (R.won ? SFX.win : SFX.lose)();
  G.next = startRun;
  openOv(`<h2>${head}</h2>
    <div class="sumrow"><div><b>${R.thread}자</b>자은 실${R.thread >= db.best && R.thread > 0 ? ' · 최고' : ''}</div><div><b>${nW} / ${L.length}</b>두 물레를 다 맞게 세운 해</div><div><b>${nC} / ${calls}</b>외침을 다 맞힌 해</div><div><b>${R.best}</b>가장 길게 이은 해</div></div>
    ${slips.length ? `<h3>이번에 틀린 대목 <span class="fine">굵은 글씨가 맞는 답</span></h3><ul class="slips">${slips.map(s => `<li>${s}</li>`).join('')}</ul>` : '<p>틀린 대목이 없어.</p>'}
    <div class="next"><button class="pill" data-act="title">처음으로</button><button class="big" data-act="again">다시 열 해<kbd>Enter</kbd></button></div>`, { Enter: startRun }, 'end');
}
function title() {
  ST.end('quit');                                          // 열 해를 다 가기 전에 나오면 그만둔 판으로 남는다
  G.run++; G.R = null; G.phase = ''; closeOv();
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  $('scrGame').hidden = true; $('scrTitle').hidden = false;
  $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔';
  $('best').textContent = db.runs ? `${db.runs}판 해서 ${db.wins}판을 열 해까지 감 · 가장 긴 실 ${db.best}자` : '기록은 이 브라우저에만 남아.';
  PD.note(); PD.sync();
}

// ---------- 입력 ----------
let tabbed = false;
document.addEventListener('pointerdown', e => {
  tabbed = false;
  const w = e.target.closest && e.target.closest('[data-w]');          // 물레는 손을 뗄 때가 아니라 누르는 순간에 선다
  if (w && e.isPrimary !== false && (e.button === 0 || e.button === undefined) && G.R && $('ov').hidden) { auInit(); stopWheel(w.dataset.w); }
});
document.addEventListener('click', e => {
  const t = e.target;
  if (!tabbed && document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();   // 눌러서 고른 단추에 자판 초점이 남지 않게
  if (G.R && $('ov').hidden) {
    const w = t.closest('[data-w]'); if (w) { auInit(); return stopWheel(w.dataset.w); }
    const tg = t.closest('[data-tg]'); if (tg) { auInit(); return setTg(+tg.dataset.tg); }
    const tog = t.closest('[data-tog]'); if (tog) { auInit(); return toggle(tog.dataset.tog); }
  }
  const b = t.closest('[data-act]'); if (!b) return;
  auInit();
  const a = b.dataset.act;
  if (a === 'start') { if (!db.seen) ovHow(true); else startRun(); }
  else if (a === 'go' || a === 'again') startRun();
  else if (a === 'how') ovHow(false);
  else if (a === 'close') closeOv();
  else if (a === 'sound') { db.sound = !db.sound; JU.muted = !db.sound; save(); if (db.sound) { JU.unlock(); JU.play('wood'); } $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; }
  else if (a === 'buzz') { db.buzz = !db.buzz; JU.still = !db.buzz; save(); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; JU.feel('press'); }
  else if (a === 'dual') DS.go();
  else if (a === 'swap') { db.aBelow = !db.aBelow; save(); PD.note(); }
  else if (a === 'table') { SFX.page(); ovTable(); }
  else if (a === 'shout') shout();
  else if (a === 'next') next();
  else if (a === 'title' || a === 'quit') title();
});
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Tab') { tabbed = true; return; }
  if (tabbed && (e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
  if (!$('ov').hidden) { const f = G.ovKeys && G.ovKeys[e.code]; if (f) { e.preventDefault(); auInit(); f(); } return; }
  if (!G.R) { if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); $('scrTitle').querySelector('[data-act="start"]').click(); } return; }
  const k = e.code.replace(/^Key|^Digit|^Numpad/, '');
  if (e.repeat) return;                                              // 누르고 있다고 물레가 둘 다 서지 않게
  if (k === 'H') { e.preventDefault(); auInit(); SFX.page(); return ovTable(); }
  if (G.phase === 'spin') {
    if (k === 'F') { e.preventDefault(); auInit(); return stopWheel('A'); }
    if (k === 'J') { e.preventDefault(); auInit(); return stopWheel('B'); }
    if (k === 'Space') { e.preventDefault(); auInit(); return stopWheel(W.A.on ? 'A' : 'B'); }
    return;
  }
  if (G.phase === 'call') {
    if (k === '1') { e.preventDefault(); return setTg(1); }
    if (k === '2') { e.preventDefault(); return setTg(0); }
    const tk = ML.KEYS.find(x => CALLKEY[x] === k); if (tk) { e.preventDefault(); return toggle(tk); }
    if (k === 'Enter') { e.preventDefault(); return shout(); }
    return;
  }
  if (G.phase === 'done' && k === 'Enter') { e.preventDefault(); auInit(); next(); }       // Space 는 세우기에만 쓴다: 넘기다가 새 해의 물레를 세우는 일이 없게
});

// ---------- 컨트롤러 ----------
// 물레는 ZL · L(왼쪽 물레)과 ZR · R(오른쪽 물레)로 세운다: 두 손이 두 물레를 하나씩 맡는다. A 는 짚은 것을 누른다(돌 때는 도는 물레를 짚고 있다).
// 나머지는 방향 단추 · 스틱으로 옮기고 A 로 누른다(손맛 틀의 PD). 단추는 자리로 읽는다(닌텐도 자리: 오른쪽 A · 아래 B · 위 X · 왼쪽 Y).
function padNote(st) {
  const el = $('padNote'); if (!el) return;
  if (st.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없어.';
  else if (!st.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 눌러.';
  else el.innerHTML = `컨트롤러 <b>${esc(st.name)}</b> · <b>ZL</b>(L) 왼쪽 물레 세우기 · <b>ZR</b>(R) 오른쪽 물레 세우기 · 방향 단추나 스틱으로 옮기고 <b>A</b> 고르기 · <b>X</b> 외치기 · <b>B</b> 창 닫기 · <b>+</b> 표 · <b>−</b> 놀이법. 칸이 바늘을 지날 때마다 왼쪽 물레는 왼손에, 오른쪽 물레는 오른손에 톡 하고 와. 단추는 닌텐도 자리로 읽어. 지금은 <b>${st.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A 야.`;
}
const inGame = () => !!(G.R && $('ov').hidden && !$('scrGame').hidden);
const padStop = k => { if (inGame() && G.phase === 'spin') stopWheel(k); };
PD.init({
  root: () => !$('ov').hidden ? $('ovBody') : G.R ? $('scrGame') : $('scrTitle'),
  ctx: () => !$('ov').hidden ? 'o' + G.ovKind : !G.R ? 't' : G.phase + (G.phase === 'spin' ? (W.A.on ? 'a' : '') + (W.B.on ? 'b' : '') : '') + (G.R.Y ? G.R.Y.n : ''),
  pick: (ls, ctx) => ctx[0] === 'o' ? ls.find(e => e.classList.contains('big')) || ls[0] || null : ctx === 't' ? ls.find(e => e.dataset.act === 'start') || null
    : G.phase === 'spin' ? ls.find(e => e.dataset.w === (W.A.on ? 'A' : 'B')) || null : G.phase === 'call' ? ls.find(e => e.dataset.tg !== undefined) || null : ls.find(e => e.classList.contains('big')) || null,
  key: el => { const d = el.dataset; return d.w ? 'w' + d.w : d.tg !== undefined ? 'g' + d.tg : d.tog ? 'c' + d.tog : d.act ? 'a' + d.act : ''; },
  zone: el => el.closest('#hud') ? 'hud' : '',
  wrap: el => el.classList.contains('opt'),
  scroll: () => !$('ov').hidden ? $('ovBody') : null,
  swap: () => db.aBelow, note: padNote,
  move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); },
  any: () => JU.unlock(),
  on: {
    zl: () => padStop('A'), l: () => padStop('A'), zr: () => padStop('B'), r: () => padStop('B'),
    back: () => { if (!$('ov').hidden) { const f = G.ovKeys && G.ovKeys.Escape; if (f) f(); } },
    x: () => { if (inGame() && G.phase === 'call') shout(); },
    plus: () => { if (!$('ov').hidden) { if (G.ovKind === 'table') closeOv(); } else if (inGame()) { SFX.page(); ovTable(); } },
    minus: () => { if (!$('ov').hidden) { if (G.ovKind === 'how') { const f = G.ovKeys && G.ovKeys.Escape; if (f) f(); } } else ovHow(false); }
  }
});

// ---------- 시작 ----------
function boot(d) { load(d); DS.init({ audio: () => JU.A && JU.A.ctx }); buildWheels(); title(); }
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
window.__ml = {                                                       // 검사용 창구
  G, W, ML, D, SFX, db: () => db, top: k => ML.top(W[k].th, W[k].n),
  stopAt: (k, i) => { const w = W[k]; w.ease = null; w.th = ML.angleAt(w.th, i, w.n); stopWheel(k); },
  timeUp: () => timeUp(), hold: v => { G.hold = !!v; }
};
})();
