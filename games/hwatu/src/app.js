// 약령시 화투 — 화면 · 소리 · 차례 진행
(function () {
'use strict';
const D = DATA, YK = globalThis.YK, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FAST = /[?&]fast=1/.test(location.search);                 // 검사할 때는 기다리지 않는다
const wait = ms => new Promise(r => setTimeout(r, FAST ? 0 : ms));
const nm = c => D.herbs[c].h, grp = c => D.groups[G.S.gOf[c]];
const J = (w, a) => { const ch = w.charCodeAt(w.length - 1); const jong = ch >= 0xAC00 && ch <= 0xD7A3 ? (ch - 0xAC00) % 28 : 0; return w + ({ '은': jong ? '은' : '는', '이': jong ? '이' : '가', '을': jong ? '을' : '를', '과': jong ? '과' : '와', '으로': jong && jong !== 8 ? '으로' : '로' }[a]); };
const hk = c => `${esc(nm(c))}(${esc(D.herbs[c].k)})`;
const same = s => s.replace(/蔘/g, '參');                          // 표마다 글자만 다른 이름은 같은 것으로 본다
const badSay = b => esc(b.say) + (same(b.say).includes(same(nm(b.a))) && same(b.say).includes(same(nm(b.b))) ? '' : ` (여기서는 ${esc(nm(b.a))} · ${esc(nm(b.b))})`);   // 교재의 말 그대로 + 패 이름이 다르면 덧붙임
const pt = (c, a) => J(D.herbs[c].k, a).slice(D.herbs[c].k.length);      // 약재 이름 뒤에 붙는 조사(한글 읽기의 받침을 본다)
const pt2 = (w, a) => J(w, a).slice(w.length);                           // 한글 낱말 뒤에 붙는 조사

// ---------- 사람 · 자리 ----------
// 0 은 나, 1 은 맞고의 너구리, 2 · 3 은 넷이 칠 때 앉는 거간(core.js 의 YK.SEAT 와 같은 차례)
const WHO = [{ n: '나', s: '나', f: '🙂' }, { n: '너구리 거간', s: '너구리', f: '🦝' }, { n: '여우 거간', s: '여우', f: '🦊' }, { n: '오소리 거간', s: '오소리', f: '🦡' }];
const sub = (who, a) => J(WHO[who].s, a);                       // 너구리가 · 여우가 · 오소리가
const won = n => Number(n).toLocaleString('ko-KR');               // 엽전은 세 자리마다 쉼표
const roomNow = () => Math.min(db.room || 0, YK.roomFor(db.money));      // 고른 자리. 엽전이 모자라면 앉을 수 있는 가장 큰 자리

// ---------- 족보 표시 ----------
// 띠 = 포제(빛깔은 갈래: 0 홍단 炒法 · 1 청단 炙法 · 2 초단 其他) · 光 = 이번 판 六經의 引經藥 · 짝 = 七情과 十八反 · 十九畏
const ribOf = c => D.herbs[c].p || [];
const catsOf = c => ribOf(c).map(m => D.methods[m].c).filter((x, i, a) => a.indexOf(x) === i);
const ribText = (c, ct) => ribOf(c).filter(m => D.methods[m].c === ct).map(m => D.methods[m].h).join('·');
const ribTags = c => catsOf(c).map(ct => `<i class="c${ct}">${esc(ribText(c, ct))}</i>`).join('');
const danName = ct => `${YK.DAN[ct]} ${D.cats[ct].h}`;
const dots = d => d.map((n, ct) => `<span class="dn c${ct}">${n}</span>`).join('');
const kindsOf = (c, pairs) => (pairs || []).filter(b => b.a === c || b.b === c).map(b => b.kind).filter((x, i, a) => a.indexOf(x) === i);
// 먹은 패 · 끝 화면의 작은 패: 금테 = 光 · 빛깔 꼬리표 = 띠 · 풀빛 / 붉은 꼬리표 = 좋은 짝 / 나쁜 짝
function chipHtml(c, o) {
  o = o || {};
  return `<span class="m${o.own || ''}${G.S.light[c] ? ' j' : ''}${G.robbed.has(c) ? ' got' : ''}">${esc(nm(c))}${o.small ? `<small>${esc(D.herbs[c].k)}</small>` : ''}${ribTags(c)}${G.S.chen[c] ? '<i class="cn">陳</i>' : ''}${kindsOf(c, o.good).map(k => `<i class="pg">${esc(k)}</i>`).join('')}${kindsOf(c, o.bad).map(k => `<i class="pb">${esc(k)}</i>`).join('')}</span>`;
}

// ---------- 저장 ----------
const KEY = 'yakhwatu.v1', PURSE = 50;
let db = { v: 1, money: PURSE, rounds: 0, wins: 0, loans: 0, taste: 0, mode: 2, room: 0, sound: true, voice: true, buzz: true, seen: false, seen2: false, seen3: false, seen4: false, quiz: true, it: {}, six: [], last6: -1, aBelow: false };
function load(extra) {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  Object.assign(db, extra && extra.db || {}, s || {});
  delete db.padSwap;                                    // 예전 판의 값. 패드 이름을 보고 뒤집어 읽던 때의 것이라 뜻이 달라졌으므로 지운다
  if (!db.it) db.it = {};
  if (!Array.isArray(db.six)) db.six = [];
  if (db.mode !== 4) db.mode = 2;
  if (!YK.ROOMS[db.room]) db.room = 0;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장이 막힌 곳에서는 이번 방문 동안만 */ } }
// ---------- 약재 장부 ----------
// db.it[약재 이름] = [혼자 이음, 틀림 · 놓침, 이름표를 보고 이음, 내 앞에 깔렸는데 못 이은 판, 마지막으로 혼자 이은 때(분)]. 예전 저장에는 앞의 둘만 있다.
// 이 장부로 다음 판의 패를 정한다(core.js 의 YK.needOf → buildDeck · lean): 못 이은 약재 · 틀린 약재는 더 자주, 혼자 이어 본 약재는 이은 횟수가 많을수록 덜.
const HID = {}; D.herbs.forEach((h, i) => { HID[h.h] = i; });
const nowMin = () => Math.floor(Date.now() / 60000);
const led = k => { const r = db.it[k] || (db.it[k] = [0, 0]); while (r.length < 5) r.push(0); return r; };
function mark(c, kind) {                               // d 혼자 이음 · h 이름표를 보고 이음 · w 틀림 · 놓침 · s 깔렸는데 못 이음
  const r = led(nm(c));
  if (kind === 'd') { if (!r[0]) G.firsts.push(c); r[0]++; r[4] = nowMin(); } else { r[{ w: 1, h: 2, s: 3 }[kind]]++; if (kind === 'w') G.wr.add(c); }
}
const need = () => { const o = {}, now = nowMin(); for (const k in db.it) { const v = YK.needOf(db.it[k], now); if (v) o[k] = v; } return o; };
const ledState = r => !r ? 'none' : (r[1] || 0) - (r[0] || 0) * .5 > 0 ? 'slip' : r[0] > 0 ? 'solo' : r[2] > 0 ? 'help' : r[3] > 0 ? 'open' : 'none';
function ledStat() {
  const o = { all: D.herbs.length, solo: 0, help: 0, open: 0, slip: 0, none: 0 };
  D.herbs.forEach(h => { o[ledState(db.it[h.h])]++; });
  return o;
}
// 한의카드 플레이 통계(../kit/stats.js · 이 브라우저의 IndexedDB)에 쌓인 약령시 화투 기록을 장부에 더한다.
// 처음 한 번은 통째로 읽어 맞추고(장부가 생기기 전에 친 판까지), 그 뒤로는 장부에 아직 없는 것(db.ledAt 뒤의 기록: 판 도중에 창을 닫은 것 따위)만 더한다.
function absorb(rows) {
  const since = db.ledAt || 0, got = {};
  let n = 0;
  (rows || []).forEach(row => {
    if (!row || row.side !== 'hwatu') return;
    (row.events || []).forEach(e => {
      if (!e || e.kind !== 'quiz' || !(e.at > since)) return;
      const hit = (keys, i) => (keys || []).forEach(key => {      // 열쇠: g/약 · d/약/띠 · l/六經/약
        const p = String(key).split('/'), name = p[0] === 'l' ? p[2] : p[1]; if (!(name in HID)) return;
        const a = got[name] || (got[name] = [0, 0, 0, 0, 0]); a[i]++; if (!i) a[4] = Math.max(a[4], Math.floor(e.at / 60000)); n++;
      });
      hit(e.direct, 0); hit(e.errors, 1); hit(e.help, 2);
    });
  });
  if (!n) return 0;
  for (const name in got) {
    const a = got[name], r = led(name);
    if (!since) { r[0] = Math.max(r[0] - a[2], a[0]); r[1] = Math.max(r[1], a[1]); r[2] = Math.max(r[2], a[2]); }      // 처음: 예전 장부(맞힘 · 틀림만 셌다)와 같은 판을 두 번 세지 않게 큰 쪽을 쓴다
    else { r[0] += a[0]; r[1] += a[1]; r[2] += a[2]; }
    r[4] = Math.max(r[4], a[4]);
  }
  db.ledAt = Date.now(); save();
  return n;
}
// 이번 판의 光이 될 六經: 여섯을 섞어 차례로 쓴다(여섯 판 안에 모두 한 번씩)
function nextSix() {
  if (FAST && window.__six !== undefined) return window.__six;
  db.six = db.six.filter(x => Number.isInteger(x) && x >= 0 && x < D.six.length);
  if (!db.six.length) { db.six = YK.shuffle(D.six.map((x, i) => i), Math.random); if (db.six[0] === db.last6) db.six.push(db.six.shift()); }
  db.last6 = db.six.shift(); save();
  return db.last6;
}

// ---------- 소리 ----------
// 패 소리는 녹음이다(src/sounds.js · Kenney 의 CC0 녹음을 gen_sounds.py 가 다듬은 것). 신호음만 전자음으로 작게 얹는다.
// 녹음을 풀지 못하는 브라우저에서는 예전 전자음(OLD)으로 친다.
const REC = typeof SND === 'object' && SND ? SND : {};
const AU = { ctx: null, out: null, noise: null, buf: {}, last: {} };
function auLoad(ctx, into) {
  Object.keys(REC).forEach(k => {
    try {
      const bin = atob(REC[k]), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const p = ctx.decodeAudioData(u.buffer, b => { into[k] = b; }, () => {});
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* 이 소리만 전자음으로 */ }
  });
}
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {}); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    AU.ctx = new C(); AU.out = AU.ctx.createGain(); AU.out.gain.value = .6;
    try { const lim = AU.ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; AU.out.connect(lim); lim.connect(AU.ctx.destination); }      // 큰 사건은 소리를 여럿 겹친다. 넘치지 않게 누른다
    catch (e) { AU.out.connect(AU.ctx.destination); }
    const n = AU.ctx.sampleRate * .3, b = AU.ctx.createBuffer(1, n, AU.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = b;
  } catch (e) { AU.ctx = null; return; }
  auLoad(AU.ctx, AU.buf);
}
const auOk = () => { if (!AU.ctx || !db.sound) return false; if (AU.ctx.state === 'running') return true; AU.ctx.resume().catch(() => {}); return false; };   // 컨트롤러만 쓰면 소리 장치가 잠든 채일 수 있다. 그때는 쌓아 두지 않는다
function tone(f, dly, dur, type, vol, to) {
  if (!auOk()) return;
  const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), w = AU.ctx.currentTime + (dly || 0);
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, w); if (to) o.frequency.exponentialRampToValueAtTime(to, w + dur);
  g.gain.setValueAtTime(0.0001, w); g.gain.exponentialRampToValueAtTime(vol || .3, w + .008); g.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  o.connect(g); g.connect(AU.out); o.start(w); o.stop(w + dur + .02);
}
function hiss(dly, dur, vol, freq) {
  if (!auOk()) return;
  const s = AU.ctx.createBufferSource(), f = AU.ctx.createBiquadFilter(), g = AU.ctx.createGain(), w = AU.ctx.currentTime + (dly || 0);
  s.buffer = AU.noise; f.type = 'bandpass'; f.frequency.value = freq || 1500; f.Q.value = .8;
  g.gain.setValueAtTime(vol || .4, w); g.gain.exponentialRampToValueAtTime(0.0001, w + dur);
  s.connect(f); f.connect(g); g.connect(AU.out); s.start(w); s.stop(w + dur + .02);
}
// 녹음 하나를 튼다. 같은 소리의 여러 벌(names) 가운데 바로 앞에 튼 것을 빼고 고르고, 빠르기와 세기를 조금씩 흔들어 같은 소리가 되풀이되지 않게 한다.
// 녹음이 없으면 false(부른 쪽이 전자음으로 대신한다).
function rec(names, o) {
  const have = names.filter(n => AU.buf[n]); if (!have.length) return false;
  if (!auOk()) return true;
  o = o || {};
  const pool = have.length > 1 ? have.filter(n => n !== AU.last[names[0]]) : have, n = pool[Math.floor(Math.random() * pool.length)];
  AU.last[names[0]] = n;
  const s = AU.ctx.createBufferSource(), g = AU.ctx.createGain();
  s.buffer = AU.buf[n]; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * .07);
  g.gain.value = (o.vol === undefined ? 1 : o.vol) * (1 + (Math.random() - .5) * .16);
  s.connect(g); g.connect(AU.out); s.start(AU.ctx.currentTime + (o.dly || 0));
  return true;
}
const OLD = {
  slap: () => { hiss(0, .05, .7, 900); tone(140, 0, .09, 'sine', .5, 60); },
  take: () => { hiss(0, .05, .6, 1100); tone(784, .05, .1, 'triangle', .25); tone(1175, .13, .16, 'triangle', .25); },
  full: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, i * .08, .22, 'triangle', .28)),
  wrong: () => tone(196, 0, .35, 'sawtooth', .2, 98),
  bad: () => { tone(233, 0, .5, 'sawtooth', .22, 87); tone(247, 0, .5, 'square', .08, 92); },
  go: () => { tone(523, 0, .1, 'square', .2); tone(784, .1, .25, 'square', .2); },
  coin: () => [1319, 1568, 2093].forEach((f, i) => tone(f, i * .07, .12, 'sine', .2)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * .14, .25, 'triangle', .22))
};
const SLAP = ['slap1', 'slap2', 'slap3', 'slap4'], TAP = ['tap1', 'tap2', 'tap3'], FLIP = ['flip1', 'flip2'], SWEEP = ['sweep1', 'sweep2'];
// 사건마다의 소리. 숫자는 초(언제) · 세기 · 빠르기. 진동(FEEL)과 같은 박자다.
const SFX = {
  pick: () => { rec(['pick'], { vol: .45 }) || OLD.slap(); },                                  // 손패 집기
  slap: () => { rec(SLAP, { vol: .8 }) || OLD.slap(); },                                       // 내려놓기
  flip: dly => { rec(FLIP, { dly, vol: .6 }); },                                               // 더미에서 한 장 뒤집기
  take: () => { if (!rec(SLAP, { vol: .9 })) return OLD.take(); rec(SWEEP, { dly: .2, vol: .45 }); },   // 먹기: 착, 쓸어 가기
  full: () => {                                                                                // 크게 먹기: 따닥, 쓸어 가기, 엽전
    if (!rec(SLAP, { vol: 1, rate: .9 })) return OLD.full();
    rec(SLAP, { dly: .1, vol: .5, rate: 1.14 }); rec(SWEEP, { dly: .24, vol: .45 }); rec(['coin2'], { dly: .36, vol: .55 });
    [659, 784, 988, 1319].forEach((f, i) => tone(f, .3 + i * .08, .22, 'sine', .11));
  },
  missed: () => { if (!rec(SLAP, { vol: .7 })) return OLD.wrong(); tone(196, .13, .28, 'triangle', .13, 110); },   // 짝을 두고 그냥 내려놓음
  wrong: () => { if (!rec(['thud'], { vol: .6 })) return OLD.wrong(); tone(196, .03, .28, 'triangle', .13, 110); },   // 헛손질
  bad: () => {                                                                                 // 나쁜 짝을 먹음
    if (!rec(SLAP, { vol: .95, rate: .86 })) return OLD.bad();
    rec(['thud'], { dly: .07, vol: .7, rate: .85 }); tone(233, .1, .5, 'triangle', .15, 87); tone(247, .1, .5, 'sine', .08, 92);
  },
  ask: () => { rec(TAP, { vol: .55 }); rec(TAP, { dly: .17, vol: .45 }); },                    // 고? 스톱? (똑똑)
  go: n => {                                                                                   // 고: 둘째는 엽전 하나 더. 셋째부터는(두 배 · 네 배) 탁 탁 쾅, 치솟다가 딱, 엽전이 쏟아진다
    n = n || 1;
    if (n >= 3) {
      if (!rec(SLAP, { vol: .7, rate: .9 })) return OLD.go();
      const up = Math.pow(1.122, Math.min(3, n - 3));
      rec(SLAP, { dly: .14, vol: .85, rate: .95 }); rec(SLAP, { dly: .26, vol: 1, rate: .8 }); rec(['thud'], { dly: .26, vol: 1, rate: .6 }); tone(82, .26, .4, 'sine', .3, 44);
      tone(196 * up, .29, .27, 'sawtooth', .07, 784 * up);
      rec(SLAP, { dly: .56, vol: 1, rate: 1.15 }); rec(['coin1'], { dly: .6, vol: .8 }); rec(['coin2'], { dly: .76, vol: .6 });
      [784, 1047, 1319, 1568].forEach((f, i) => tone(f * up, .58 + i * .07, .16, 'triangle', .12));
      return;
    }
    if (!rec(SLAP, { vol: 1, rate: .86 })) return OLD.go();
    rec(['coin2'], { dly: .13, vol: .6 }); tone(n > 1 ? 587 : 523, .06, .1, 'triangle', .13); tone(n > 1 ? 880 : 784, .16, .25, 'triangle', .13);
    if (n > 1) { rec(SLAP, { dly: .09, vol: .8, rate: 1 }); rec(['coin1'], { dly: .3, vol: .6 }); }
  },
  coin: () => {                                                                                // 이겨서 엽전을 쓸어 옴
    if (!rec(['coin1'], { vol: .9 })) return OLD.coin();
    rec(SWEEP, { dly: .08, vol: .35 }); rec(['coin2'], { dly: .4, vol: .6 }); [1319, 1568, 2093].forEach((f, i) => tone(f, .1 + i * .07, .14, 'sine', .09));
  },
  lose: () => {
    if (!rec(SWEEP, { vol: .65, rate: .9 })) return OLD.lose();
    rec(['coin2'], { dly: .22, vol: .35, rate: .82 }); [392, 330, 262].forEach((f, i) => tone(f, .1 + i * .14, .25, 'triangle', .12));
  },
  deal: () => { if (!rec(['shuf'], { vol: .9 })) return; for (let i = 0; i < 4; i++) rec(TAP, { dly: .66 + i * .075, vol: .35 + i * .05 }); },   // 판 시작: 섞고 돌린다
  // ---------- 박 · 六陳 · 문답 ----------
  bak: () => {                                                                                 // 박을 씌움: 탁, 쿠웅(둘째가 더 깊다) 뒤에 엽전이 세 번 쏟아진다
    if (!rec(SLAP, { vol: 1, rate: .8 })) return OLD.coin();
    rec(SLAP, { dly: .16, vol: 1, rate: .92 }); rec(['thud'], { dly: .16, vol: 1, rate: .6 }); tone(82, .16, .6, 'sine', .34, 40);
    rec(['coin1'], { dly: .34, vol: .9 }); rec(SWEEP, { dly: .4, vol: .45 }); rec(['coin2'], { dly: .6, vol: .7 }); rec(['coin1'], { dly: .82, vol: .8, rate: 1.1 }); rec(['coin2'], { dly: 1.02, vol: .6, rate: 1.15 });
    [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, .34 + i * .08, .18, 'sine', .1));
  },
  bakMe: () => {                                                                               // 박을 씀: 쿵 하고 내려앉은 뒤 엽전이 두 번 쓸려 나간다
    if (!rec(['thud'], { vol: 1, rate: .6 })) return OLD.lose();
    tone(110, 0, .7, 'sine', .3, 38); rec(SWEEP, { dly: .2, vol: .7, rate: .85 }); rec(['coin2'], { dly: .36, vol: .4, rate: .8 }); rec(SWEEP, { dly: .6, vol: .6, rate: .75 }); rec(['coin2'], { dly: .78, vol: .35, rate: .72 });
    [392, 330, 262, 196].forEach((f, i) => tone(f, .2 + i * .16, .28, 'triangle', .12));
  },
  chen: () => {                                                                                // 六陳 석 장: 묵은 종이 두 번 느리게 울리고, 쿵 하며 엽전
    if (!rec(['thud'], { vol: .5, rate: .5 })) return OLD.full();
    tone(196, 0, .34, 'sine', .2); tone(392, 0, .3, 'triangle', .07); rec(['thud'], { dly: .33, vol: .6, rate: .56 }); tone(262, .33, .34, 'sine', .22); tone(523, .33, .3, 'triangle', .08);
    rec(SLAP, { dly: .66, vol: 1, rate: .8 }); rec(['thud'], { dly: .66, vol: .9, rate: .7 }); tone(98, .66, .5, 'sine', .28, 49); [392, 587, 784].forEach((f, i) => tone(f, .68 + i * .02, .6, 'sine', .1));
    rec(['coin1'], { dly: .76, vol: .85 }); rec(['coin2'], { dly: .92, vol: .65 });
  },
  quizOk: () => { if (!rec(TAP, { vol: .8, rate: 1.2 })) return OLD.coin(); rec(['coin2'], { dly: .08, vol: .7, rate: 1.15 }); [1047, 1568].forEach((f, i) => tone(f, .02 + i * .09, .16, 'sine', .13)); },      // 문답을 맞힘: 톡, 짤랑
  // ---------- 고스톱의 사건: 여러 벌을 겹쳐 크게 ----------
  jjok: () => { if (!rec(SLAP, { vol: 1, rate: 1.22 })) return OLD.take(); rec(['pick'], { dly: .07, vol: .9, rate: 1.5 }); tone(1245, .07, .07, 'sine', .16, 2490); rec(['coin2'], { dly: .2, vol: .6, rate: 1.1 }); },      // 쪽: 착, 쪽(높게 튄다), 짤랑
  ttadak: () => { if (!rec(SLAP, { vol: 1, rate: .94 })) return OLD.full(); rec(SLAP, { dly: .075, vol: 1, rate: 1.1 }); rec(['thud'], { dly: .11, vol: .7, rate: .7 }); tone(147, .11, .2, 'sine', .2, 73); rec(SWEEP, { dly: .29, vol: .55 }); rec(['coin1'], { dly: .5, vol: .75 }); [784, 1175].forEach((f, i) => tone(f, .08 + i * .075, .12, 'triangle', .12)); },   // 따닥: 같은 세기로 두 번, 쿵 하고 내려앉은 뒤 쓸어 온다
  sseul: () => { if (!rec(SWEEP, { vol: .9, rate: .8 })) return OLD.full(); rec(SWEEP, { dly: .14, vol: .8, rate: 1.05 }); hiss(0, .42, .35, 2600); rec(SLAP, { dly: .34, vol: 1, rate: .9 }); rec(['coin1'], { dly: .46, vol: .8 }); },   // 쓸: 길게 쓸고 턱
  ppeok: () => { if (!rec(['thud'], { vol: 1, rate: .72 })) return OLD.bad(); rec(SLAP, { vol: .9, rate: .7 }); rec(['thud'], { dly: .13, vol: .8, rate: .6 }); tone(196, .02, .55, 'triangle', .2, 62); tone(98, .02, .5, 'sine', .28, 41); },   // 뻑: 낮고 둔하게 주저앉는다
  eat: () => {                                                                                 // 뻑 먹기: 착 착 쾅, 쓸어 오고 엽전이 쏟아진다
    if (!rec(SLAP, { vol: .8, rate: .95 })) return OLD.full();
    rec(SLAP, { dly: .09, vol: .9, rate: 1.02 }); rec(SLAP, { dly: .18, vol: 1, rate: .86 }); rec(SWEEP, { dly: .3, vol: .6 }); rec(['coin1'], { dly: .46, vol: .85 }); rec(['coin2'], { dly: .7, vol: .6 });
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3 + i * .07, .2, 'sine', .1));
  },
  shake: () => {                                                                               // 흔들기: 손안에서 달그락거리다 탁
    if (!rec(['shuf'], { vol: .9, rate: 1.5 })) return OLD.go();
    for (let i = 0; i < 7; i++) rec(TAP, { dly: i * .055, vol: .4 + i * .06, rate: 1.1 + i * .03 });
    rec(SLAP, { dly: .44, vol: 1, rate: .9 }); tone(330, 0, .42, 'triangle', .1, 880);
  },
  bomb: () => {                                                                                // 폭탄: 탁 탁 탁, 쿠웅(낮은 울림과 터지는 소리), 엽전
    if (!rec(SLAP, { vol: 1, rate: .86 })) return OLD.full();
    rec(SLAP, { dly: .06, vol: 1, rate: .94 }); rec(SLAP, { dly: .12, vol: 1, rate: 1.02 }); rec(['thud'], { dly: .2, vol: 1, rate: .55 });
    tone(110, .2, .75, 'sine', .42, 34); tone(70, .2, .5, 'triangle', .25, 30); hiss(.2, .5, .5, 260); hiss(.22, .22, .3, 3200);
    rec(SWEEP, { dly: .5, vol: .6 }); rec(['coin1'], { dly: .68, vol: .8 });
  },
  chong: () => { SFX.bomb(); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .7 + i * .09, .3, 'triangle', .12)); rec(['coin1'], { dly: 1, vol: .9 }); rec(['coin2'], { dly: 1.3, vol: .7 }); },
  shakeNo: () => { if (!rec(['thud'], { vol: .8 })) return OLD.wrong(); rec(['thud'], { dly: .12, vol: .6, rate: .8 }); tone(175, .03, .35, 'triangle', .14, 98); },      // 헛흔들기
  oppBig: () => { if (!rec(SLAP, { vol: .7, rate: .9 })) return OLD.take(); rec(SLAP, { dly: .08, vol: .6, rate: 1.05 }); rec(SWEEP, { dly: .22, vol: .4, rate: .9 }); tone(233, .1, .3, 'triangle', .08, 175); },   // 상대의 쪽 · 따닥 · 쓸 · 뻑 먹기
  oppBomb: () => { if (!rec(SLAP, { vol: .7, rate: .86 })) return OLD.bad(); rec(SLAP, { dly: .06, vol: .7, rate: .94 }); rec(SLAP, { dly: .12, vol: .7, rate: 1.02 }); rec(['thud'], { dly: .2, vol: .8, rate: .55 }); tone(110, .2, .6, 'sine', .3, 34); hiss(.2, .4, .3, 260); },
  robbed: dly => { rec(SWEEP, { dly, vol: .6, rate: 1.3 }); tone(392, dly + .04, .22, 'triangle', .1, 196); }      // 내 패를 뺏김: 쓱 빠져나간다
};

// ---------- 추임새(../kit/voice.js) ----------
// 0 나(판마다 다른 목소리 하나) · 1 너구리 · 2 여우 · 3 오소리(늘 제 목소리). 한 차례에 일어난 일을 큰 것부터 셋까지 이어서 외친다
const seats = () => ['nuguri', 'yeou', 'osori'].slice(0, db.mode === 4 ? 3 : 1);
const VOE = { jjok: 'jjok', ttadak: 'ttadak', sseul: 'sweep', eat: 'eat', eatOwn: 'jappuk' }, DANV = ['hong', 'cheong', 'cho'];      // 폭탄은 noteShake 가 외친다
const other = who => who ? 0 : 1 + Math.floor(Math.random() * (G.S.n - 1));      // 맞은편(넷이 칠 때 내 맞은편은 셋 가운데 하나)
function newVoice() { const again = G.ovId === 'end'; VO.round(seats()); if (again) VO.say(0, 'more', { p: .6 }); }      // 판이 바뀔 때마다 내 목소리를 새로 뽑는다
function shout(who, r, evs) {
  const S = G.S, q = evs.map(e => VOE[e.kind]).filter(Boolean), up = k => r.news.filter(i => i.kind === k && i.d > 0);
  if (evs.some(e => e.robbed.length) && Math.random() < .75) q.push('rob');
  if (up('chen').some(i => i.d >= S.R.chen)) q.unshift('yukjin');
  const n = S.piles[who].filter(c => S.light[c]).length, m = Math.min(5, n); if (m >= 3 && n - r.took.filter(c => S.light[c]).length < m) q.push('g' + m);      // 光 석 장 · 넉 장 · 다섯 장째
  up('dan').filter(i => i.d >= S.R.dan).forEach(i => q.push(DANV[+i.key.slice(3)]));
  if (!q.length && r.sweep) q.push('four');
  if (q.length) VO.run(who, q.slice(0, 3));
  else if (r.news.some(i => i.kind === 'bad')) VO.say(who, 'oops', { p: .6 });
  else if (r.full || up('chan').length || up('good').length || up('meth').length || up('top').length) VO.say(who, 'good', { p: who ? .35 : .5 });
}
// 끝난 판: 이긴 쪽이 박(없으면 났다)을, 이어서 진 쪽이 한마디
function shoutEnd(w, pay) {
  const S = G.S; if (w < 0) { VO.then(Math.random() < .5 ? 0 : other(0), 'nagari'); return; }
  const lost = i => i !== w && (w === 0 || i === 0), b = (pay.bak || []).filter((x, i) => lost(i)), q = [];
  if (b.some(x => x.light)) q.push('gwangbak'); if (b.some(x => x.pile)) q.push('pibak'); if (S.goes.some((g, i) => lost(i) && g > 0)) q.push('gobak');
  (q.length ? q.slice(0, 2) : ['win']).forEach(x => VO.then(w, x)); VO.then(other(w), 'lose');
}

// ---------- 손맛(진동) ----------
// 떨림의 악보는 feel.js(FEEL), 떠는 일은 ../kit/grain.js(GR)가 한다. 소리와 같은 박자다. 내가 한 일은 컨트롤러가 짚고 있던 패 쪽 손에 조금 더 온다.
const NEAR = { pick: .9, slap: .5, take: .5, big: .5, missed: .5, wrong: .5, bad: .5, jjok: .5, ttadak: .5, ppeok: .5, eat: .5, shakeNo: .5 };
let felt = 0;
function feel(name, dly = 0) {
  if (!db.buzz) return;
  const side = NEAR[name] ? GR.sideOf(document.querySelector('.padc'), NEAR[name]) : 0;
  if (window.__feel) window.__feel.push([name, Math.round(dly), 1, +side.toFixed(2)]);                 // 검사가 읽는 기록
  felt = felt % 97 + 1; GR.play(GR.toward(FEEL[name], side), { at: dly, seed: felt });
}

// ---------- 상태 ----------
const G = { S: null, sel: null, known: new Set(), met: new Set(), wr: new Set(), firsts: [], peek: false, busy: false, helps: 3, stake: 1, first: 0, run: 0, res: '', news: '', flash: {}, log: [], logN: -1, shk: null, robbed: new Set(), big: false, ovKeys: null, ovId: '', ovTab: 0, pk: [0, 0, 0, 0] };
const myTurn = () => G.S && !G.S.over && G.S.turn === 0 && !G.busy;

// ---------- 기록 ----------
// 손패 위에 떴다 지나가는 글(누가 무엇을 먹었는지 · 헛손질 · 놓친 짝 · 붙거나 깎인 점수)을 그 판 동안 차례대로 모아 둔다.
// 넓은 창에서는 오른쪽 칸에 늘 보이고(머리줄의 「기록」으로 접는다), 좁은 창 · 휴대폰에서는 「기록」을 누르면 창으로 뜬다.
const LOGW = '(min-width:1100px) and (min-height:560px)';          // style.css 의 기록 칸 조건과 같은 값
const logWide = () => matchMedia(LOGW).matches;
function logAdd(who, html, news, kind) { G.log.push({ who, html, news: news || '', kind: kind || '', turn: G.S ? G.S.turn : 0 }); }
function logHtml() {
  return G.log.map((e, i) => {
    const head = !i || G.log[i - 1].who !== e.who;
    return `<div class="lg w${e.who < 0 ? 'x' : e.who}${e.kind ? ' ' + e.kind : ''}${head ? ' hd' : ''}">${head && e.who >= 0 ? `<span class="lf">${WHO[e.who].f}</span><b class="ln">${esc(WHO[e.who].n)}</b>` : ''}<p>${e.html}</p>${e.news ? `<p class="lnw">${e.news}</p>` : ''}</div>`;
  }).join('') || '<p class="fine">아직 기록이 없어.</p>';
}
function logDraw() {
  document.body.classList.toggle('logon', !db.logOff);
  const b = $('btnLog'); if (b) b.classList.toggle('on', !db.logOff && logWide());
  if (G.logN === G.log.length) return;
  G.logN = G.log.length;
  const el = $('logList'); el.innerHTML = logHtml(); el.scrollTop = el.scrollHeight;          // 새 줄이 아래에 붙고, 늘 맨 아래가 보인다
}
function ovLog() {
  openOv(`<h2>이번 판 기록</h2><div class="loglist">${logHtml()}</div>
    <div class="next">${PADV}<span class="keyonly"></span><button class="big" data-act="close">닫기${KA}</button></div>`, { Enter: closeOv, Space: closeOv, Escape: closeOv }, 'log');
  $('ovBody').scrollTop = $('ovBody').scrollHeight;
}
function logToggle() {
  if (!logWide()) return ovLog();
  db.logOff = !db.logOff; save(); G.logN = -1; render();
}

// 약군 이름표: 뜻으로 끊어 두 줄. 세 글자는 한 줄, 다섯 글자는 둘 + 셋(發散 / 風寒藥), 일곱 글자는 셋 + 넷(澁精縮尿 / 止帶藥만 넷 + 셋)
const cutGroup = h => h.length < 4 ? [h] : h.length < 6 ? [h.slice(0, 2), h.slice(2)] : h[3] === '尿' ? [h.slice(0, 4), h.slice(4)] : [h.slice(0, 3), h.slice(3)];
const emHtml = h => `<em${h.length >= 6 ? ' class="lg"' : ''}>${cutGroup(h).map(t => `<span>${esc(t)}</span>`).join('')}</em>`;
// 패 한 장. 이름표가 보일 때만 약군 · 띠 · 光이 함께 보인다.
function cardHtml(c, o) {
  o = o || {};
  const h = D.herbs[c], show = o.show || G.known.has(c) || (o.hand && G.peek), cats = show ? catsOf(c) : [], lit = show && G.S.light[c];
  const cls = ['card', 'l' + Math.min(5, h.h.length), show ? 'show' : '', cats.length ? 'hasrb' : '', lit ? 'lit' : '', G.S.lock[c] ? 'lock' : '', o.cls || '', G.flash[c] || ''].filter(Boolean).join(' ');
  const tag = o.btn === false ? 'div' : 'button';
  const rb = cats.length ? `<span class="rb">${cats.map(ct => { const t = ribText(c, ct); return `<u class="c${ct}${t.length > 3 || cats.length > 1 ? ' lg' : ''}">${esc(t)}</u>`; }).join('')}</span>` : '';
  return `<${tag} class="${cls}" data-c="${c}"${o.dis && tag === 'button' ? ' disabled' : ''}>${rb}${lit ? '<span class="lt">光</span>' : ''}${G.S.lock[c] ? '<span class="lk">뻑</span>' : ''}<b>${esc(h.h)}</b><i>${esc(h.k)}</i>${emHtml(grp(c).h)}</${tag}>`;
}
function pileHtml(who) {
  const S = G.S, pile = S.piles[who], sc = YK.score(S, who);
  const sets = S.sets.map(s => ({ s, mine: s.cards.filter(c => pile.includes(c)) })).filter(x => x.mine.length);
  if (!sets.length) return '<span class="none">아직 먹은 패가 없어</span>';
  return sets.map(x => `<span class="set${x.mine.length === x.s.cards.length ? ' full' : ''}"><span class="gl">${esc(D.groups[x.s.g].h)}<u>${x.mine.length}/${x.s.cards.length}</u></span>${x.mine.map(c => chipHtml(c, { good: sc.goods, bad: sc.bads })).join('')}</span>`).join('');
}
const WAYS = YK.RULE.cross ? '같은 약군 · 같은 빛깔 띠 · 光끼리' : '같은 약군';
function prompt() {
  const S = G.S;
  if (S.over) return '';
  if (S.turn !== 0) return `${WHO[S.turn].n}의 차례야.`;
  if (G.shk) return `<b>흔들기</b>: 같은 약군 석 장을 골라. 바닥의 넷째 장을 짚으면 <b>폭탄</b>, 넉 장이면 <b>총통</b>. <span class="ways">틀리면 −${S.R.fine}점</span>`;
  if (S.phase === 'flip') return `${S.solo ? '손패가 없어 뒤집기만 해. ' : ''}더미에서 <b>${hk(S.flip)}</b>${pt(S.flip, '이')} 나왔어. 짝이 되는 바닥 패를 짚어 <span class="ways">(${WAYS})</span>. 없으면 「짝 없음」.`;
  if (S.phase === 'play') return G.sel === null ? '네 차례야. 손패 한 장을 골라.' : `<b>${hk(G.sel)}</b>${pt(G.sel, '과')} 짝이 되는 바닥 패를 짚어 <span class="ways">(${WAYS})</span>. 없으면 「짝 없음 · 내려놓기」.`;
  return '';
}
function render() {
  const S = G.S; if (!S) return;
  const me = myTurn(), label = S.taste.label, sc = S.hands.map((h, i) => YK.score(S, i));
  $('hudRound').innerHTML = `<b>${db.rounds + 1}번째 판</b><span class="wide"> · ${esc(S.taste.name)}${S.n > 2 ? ' · 넷이' : ''}</span>`;
  $('hudStake').innerHTML = `<span class="wide">${esc(YK.ROOMS[S.room].name)} · </span>점당 ${S.unit}냥` + (S.stake > 1 ? ` · 판돈 ×${S.stake}` : '');
  $('hudMoney').textContent = `엽전 ${won(db.money)}냥`;
  document.body.classList.toggle('n4', S.n > 2);
  $('btnJok').innerHTML = `<span class="lt">光</span> ${esc(D.six[S.six].h)} · 족보<kbd class="padonly">+</kbd>`;
  for (let i = 1; i < WHO.length; i++) {                         // 거간들의 칸(넷이 칠 때는 셋이 나란히)
    const box = $(i === 1 ? 'opp' : 'opp' + i); box.hidden = i >= S.n; if (i >= S.n) continue;
    box.classList.toggle('turn', !S.over && S.turn === i);
    $(i === 1 ? 'oppHand' : 'oppHand' + i).innerHTML = `${S.n > 2 ? shkTag(i) : ''}<span>손패 ${S.hands[i].length} · 먹은${S.n > 2 ? '<i class="wide"> 패</i>' : ' 패'} ${S.piles[i].length}</span><span>光 ${sc[i].lights} · 띠 ${dots(sc[i].dan)}</span>${S.n > 2 ? '' : shkTag(i)}`;
    $('pts' + i).textContent = sc[i].total + '점'; $('pile' + i).innerHTML = pileHtml(i);
  }
  $('mine').classList.toggle('turn', !S.over && S.turn === 0);
  $('myNote').innerHTML = `<span>먹은 패 ${S.piles[0].length}</span><span>光 ${sc[0].lights} · 띠 ${dots(sc[0].dan)}</span>${shkTag(0)}`;
  $('pts0').textContent = sc[0].total + '점';
  $('pile0').innerHTML = pileHtml(0);
  $('stockN').textContent = `더미 ${S.stock.length}장`; $('stock').style.visibility = S.stock.length ? 'visible' : 'hidden';
  $('flipBox').innerHTML = S.flip !== null ? cardHtml(S.flip, { btn: false, hand: true }) + '<span>뒤집은 패</span>' : '';
  if (S.flip !== G.turned) { G.turned = S.flip; G.turnT = performance.now(); }
  const fl = $('flipBox').firstElementChild, gone = performance.now() - G.turnT;      // 뒤집은 패는 소리와 같은 때에 넘어가며 나타난다. 그사이 화면을 다시 그려도 이어서 돈다
  if (fl && !FAST && gone < FLIP_AT * 1000 + 160) { fl.classList.add('turn'); fl.style.animationDelay = Math.round(FLIP_AT * 1000 - gone) + 'ms'; }
  if (me) { S.hands[0].forEach(c => G.met.add(c)); S.floor.forEach(c => G.met.add(c)); if (S.flip !== null) G.met.add(S.flip); }      // 내 차례에 내 앞에 있던 패(장부의 「깔렸는데 못 이음」)
  if (!me || S.phase !== 'play') G.shk = null;
  const shk = G.shk, canFloor = me && (S.phase === 'flip' || (S.phase === 'play' && (shk ? shk.size === 3 : G.sel !== null)));
  $('floor').innerHTML = S.floor.map(c => cardHtml(c, { show: label, dis: !canFloor })).join('');
  $('hand').innerHTML = S.hands[0].map(c => cardHtml(c, { hand: true, cls: c === G.sel || (shk && shk.has(c)) ? 'sel' : '', dis: !(me && S.phase === 'play') })).join('');
  const sb = $('btnShake'), sn = $('btnShakeNo'), canShake = me && S.phase === 'play' && S.R.events && S.hands[0].length >= 3;
  sb.hidden = !S.R.events; sb.disabled = !canShake || (shk && shk.size < 3); sb.classList.toggle('go', !!(shk && shk.size >= 3));
  sb.innerHTML = shk ? (shk.size === 4 ? '총통!' : `흔들기! (${shk.size}/3)`) : '흔들기<span class="wide"> · 폭탄</span>'; sn.hidden = !shk;
  document.body.classList.toggle('shaking', !!shk);
  const put = $('btnPut'); put.hidden = !!shk; put.disabled = !canFloor || !!shk; put.innerHTML = (S.phase === 'flip' ? '짝 없음' : '짝 없음 · 내려놓기') + '<kbd class="padonly">X</kbd>'; put.classList.toggle('go', canFloor);
  const help = $('btnHelp'); help.disabled = !me || G.helps <= 0 || G.peek; help.innerHTML = `이름표 <span class="wide">잠깐 </span>보기 (${G.helps})<kbd class="padonly">Y</kbd>`;
  $('msgRes').innerHTML = G.res || ''; $('msgNews').innerHTML = G.news || ''; $('msgAsk').innerHTML = G.busy && S.turn === 0 ? '' : prompt();
  logDraw();
  fitFloor();
  G.flash = {};
  padSync();
}

const shkTag = i => (G.S.shakes[i] ? `<span class="shk">흔듦 ×${Math.pow(G.S.R.shakeX, G.S.shakes[i])}</span>` : '') + (G.S.mission[i] && G.S.R.mission > 1 ? `<span class="shk msn">미션 ×${G.S.R.mission}</span>` : '');
// 큰 사건: 판 한가운데에 도장 글자가 찍히고 판이 흔들린다. 놀이는 멈추지 않는다(글자는 1초쯤 뒤에 스스로 사라진다)
function boom(txt, tone, big) {
  const el = $('boom'), sc = $('scrGame'); if (!el) return;
  el.textContent = txt; el.className = ''; sc.classList.remove('quake', 'quake2'); void el.offsetWidth;
  el.className = 'on ' + tone + (big ? ' big' : ''); if (!FAST) sc.classList.add(big ? 'quake2' : 'quake');
  clearTimeout(boom.t); boom.t = setTimeout(() => { el.className = ''; sc.classList.remove('quake', 'quake2'); }, 1150);
}
// 바닥 패를 자리가 허락하는 만큼 크게. 줄 수를 바꿔 가며 가장 커지는 칸 수를 고른다.
// 패가 몇 장 늘고 주는 것 · 쪽지가 뜨고 지는 것으로는 크기가 바뀌지 않게, 열네 장(휴대폰은 열 장)까지는 같은 크기로 두고 글 칸은 가장 낮을 때의 높이로 셈한다.
function fitFloor() {
  const fl = $('floor'), tb = $('table'), px = (e, k) => parseFloat(getComputedStyle(e)[k]) || 0;
  fl.style.removeProperty('--cw');
  const hand = $('btnPut').offsetWidth ? px($('stock'), 'width') : 0; if (!hand) return;
  const phone = innerWidth <= 760, base = phone ? $('flipBox').offsetWidth - 4 : hand, gap = px(fl, 'columnGap');
  const W = tb.clientWidth - px(tb, 'paddingLeft') * 2 - $('left').offsetWidth - px(tb, 'columnGap') - px(fl, 'paddingLeft') * 2 - 1;
  const H = tb.clientHeight + ($('msg').offsetHeight - px($('msg'), 'minHeight')) - px(tb, 'paddingTop') * 2 - px(fl, 'paddingTop') - px(fl, 'paddingBottom') - 1;
  const n = Math.max(G.S.floor.length, phone ? 10 : 14);
  let best = 0, cols = 0;
  for (let c = 3; c <= 12; c++) { const rows = Math.ceil(n / c), w = Math.min((W - gap * (c - 1)) / c, (H - gap * (rows - 1)) / rows / 1.5, base * 1.4); if (w > best + .5) { best = w; cols = c; } }
  fl.style.setProperty('--cw', Math.max(best, Math.min(base, 46)).toFixed(1) + 'px'); fl.style.setProperty('--ch', 'calc(var(--cw) * 1.5)'); fl.style.setProperty('--cols', cols || 7);
}
addEventListener('resize', () => { if (G.S && !$('scrGame').hidden) { logDraw(); fitFloor(); } });

// 이 짝을 먹으면 나쁜 짝이 새로 생기는가(일부러 피한 것을 「놓쳤다」고 하지 않으려고)
const poison = (who, a, b) => { const S = G.S, have = new Set(S.piles[who].concat([a, b])); return D.bad.some(x => have.has(x.a) && have.has(x.b) && [a, b].some(c => c === x.a || c === x.b)); };
const marksTxt = c => { const t = catsOf(c).map(ct => ribText(c, ct)).join('·'); return (t ? ` · 띠 ${esc(t)}` : '') + (G.S.light[c] ? ' · 光' : ''); };
// 먹은 패에 붙은 족보와 이번 수로 달라진 점수를 작은 쪽지로
function newsHtml(r) {
  const S = G.S, out = [];
  r.took.forEach(c => {
    catsOf(c).forEach(ct => out.push(`<span class="nw c${ct}">${esc(nm(c))} ${ribOf(c).filter(m => D.methods[m].c === ct).map(m => `${esc(D.methods[m].h)} ${esc(D.methods[m].trait)}`).join(' · ')}</span>`));
    if (S.light[c]) out.push(`<span class="nw au">光 ${esc(nm(c))} = ${YK.marks(S, c).chans.map(i => esc(D.chans[i].h)).join(' · ')} <b>+${YK.RULE.light}</b></span>`);
  });
  r.news.forEach(i => {
    if (i.kind === 'light') return;
    const d = `<b>${i.d > 0 ? '+' : '−'}${Math.abs(i.d)}</b>`;
    if (i.kind === 'chan') { const ch = D.chans[+i.key.slice(4)]; out.push(`<span class="nw au">${esc(i.label)} ${d} · ${esc(ch.say)}</span>`); }
    else if (i.kind === 'good') { const b = D.good[+i.key.slice(4)]; out.push(`<span class="nw pl">좋은 짝 · ${esc(i.label)} ${d} · ${esc(b.mean)}</span>`); }
    else if (i.kind === 'bad') { const b = D.bad[+i.key.slice(3)]; out.push(`<span class="nw mn">${b.kind === '相惡' ? '효능이 깎였어' : '독이 들었어'} · ${esc(b.kind)} ${badSay(b)} ${d}${b.mean ? ' · ' + esc(b.mean) : ''}</span>`); }
    else if (i.kind === 'chen') out.push(`<span class="nw au">${esc(i.label)} ${d} · 묵을수록 좋은 여섯: ${esc(D.chenSay)}</span>`);
    else if (i.kind === 'meth') { const m = D.methods[+i.key.slice(4)]; out.push(`<span class="nw c${m.c}">같은 제법 ${esc(i.label)} ${d} · ${esc(m.trait)}</span>`); }
    else if (i.kind === 'top') out.push(`<span class="nw pl">같은 대분류 ${esc(i.label)} ${d}</span>`);
    else out.push(`<span class="nw${i.kind === 'dan' ? ' c' + i.key.slice(3) : ''}">${esc(i.label)} ${d}</span>`);
  });
  return out.join('');
}
// ---------- 한의카드 플레이 통계에 남기는 기록(../kit/stats.js) ----------
// 열쇠: g/약 = 그 약의 약군 · d/약/띠 = 그 약의 포제 띠 · l/六經/약 = 그 六經의 引經藥
const stG = c => ['g/' + nm(c), `${nm(c)} = ${grp(c).h}`];
const stD = (c, ct) => ['d/' + nm(c) + '/' + ct, `${nm(c)} ${ribText(c, ct)} = ${danName(ct)}`];
const stL = c => { const six = D.six[G.S.six]; return ['l/' + six.h + '/' + nm(c), `${nm(c)} = ${six.h} 引經藥`]; };
const stWhy = (r, cs) => r.why.g ? cs.map(stG) : r.why.dan.length ? cs.map(c => stD(c, r.why.dan[0])) : cs.map(stL);

// 한 수의 결과를 글 · 소리 · 진동으로
const FLIP_AT = .34;                                              // 내려친 뒤 이만큼(초) 있다가 더미의 패가 뒤집힌다(style.css 의 .card.turn 과 같은 값)
const EVN = { jjok: '쪽', ttadak: '따닥', sseul: '쓸', eat: '뻑 먹기', eatOwn: '자뻑', bomb: '폭탄' };
const EVS = { jjok: () => { SFX.jjok(); feel('jjok'); }, ttadak: () => { SFX.ttadak(); feel('ttadak'); }, sseul: () => { SFX.sseul(); feel('sseul'); }, eat: () => { SFX.eat(); feel('eat'); }, eatOwn: () => { SFX.eat(); feel('eat'); }, bomb: () => { SFX.bomb(); feel('bomb'); } };
// 사건의 이름과 뺏은 패를 글로. 뺏긴 패는 이름표가 드러나고, 먹은 패 칸에서 잠깐 빛난다
function evHtml(who, evs) {
  const mine = who === 0;
  return evs.map(e => {
    const rb = e.robbed; rb.forEach(x => { G.known.add(x.card); G.robbed.add(x.card); });
    const whose = x => x.from === 0 ? '네' : esc(WHO[x.from].s) + '의', last = rb.length ? rb[rb.length - 1].card : null;
    return ` <span class="evn">${EVN[e.kind]}!</span> ` + (rb.length ? rb.map(x => `${whose(x)} <b>${esc(nm(x.card))}</b>`).join(' · ') + pt(last, '을') + (mine ? ' 뺏어 왔어.' : ' 뺏어 갔어.') : '뺏을 맨 패가 없었어.');
  }).join('');
}
// 사건의 소리 · 떨림 · 도장. 내 것은 크게, 상대 것은 판이 울리는 만큼. 내 패를 뺏기면 쓱 빠져나가는 소리가 뒤따른다
function evFx(who, evs) {
  const mine = who === 0, e = evs[evs.length - 1], big = evs.length > 1 || e.kind !== 'jjok';
  G.big = true;
  if (mine) EVS[e.kind](); else if (e.kind === 'bomb') { SFX.oppBomb(); feel('oppBomb'); } else { SFX.oppBig(); feel('oppBig'); }
  if (!mine && evs.some(x => x.robbed.some(y => y.from === 0))) { SFX.robbed(.38); feel('robbed', 380); }
  boom(evs.map(x => EVN[x.kind]).join(' · '), mine ? 'good' : 'opp', big);
}
function note(who, r, flip) {
  const S = G.S, mine = who === 0, by = mine ? '' : sub(who, '이') + ' ', evs = (r.ev || []).filter(e => e.kind !== 'ppeok');
  G.robbed = new Set(); G.big = false;
  if (r.ppeok) {                                                  // 뻑: 먹었던 두 장과 뒤집은 패가 바닥에 묶인다
    const cs = r.ppeok.cards, g = D.groups[r.ppeok.g];
    cs.forEach(c => { G.known.add(c); G.flash[c] = 'miss'; });
    G.news = ''; G.big = true;
    G.res = `<span class="bad">${by}뻑!</span> ${cs.map(c => esc(nm(c))).join(' · ')} = <b>${esc(g.h)}</b>(${esc(g.k)}). 석 장이 바닥에 묶였어. 넷째 장을 내면 다 가져가.`;
    SFX.ppeok(); feel(mine ? 'ppeok' : 'oppPpeok'); boom('뻑', mine ? 'bad' : 'opp', true); VO.say(who, 'ppuk'); if (++G.pk[who] > 1) VO.then(other(who), 'again');      // 두 번째로 싸면 맞은편이 놀린다
    ST.show(cs.map(stG));
    logAdd(who, `<i class="sr">더미</i> ${G.res}`, '', mine ? 'bd' : 'ev');
    if (mine) G.peeked = false;
    return;
  }
  const read = G.peeked || (r.took.length > 1 && r.took.slice(0, 2).every(c => G.known.has(c)));      // 이름표를 보고 낸 수는 통계에 도움으로 남는다
  G.news = '';
  if (r.took.length) {
    r.took.forEach(c => { G.known.add(c); });
    const t = r.took[1], six = D.six[S.six];
    let why;
    if (r.why.g) { const g = D.groups[r.g]; why = `= <b>${esc(g.h)}</b>(${esc(g.k)})` + (r.full ? ' · 다 모았어!' : r.sweep ? ' · 한꺼번에!' : ''); }
    else why = '· ' + r.why.dan.map(ct => `<b>띠끼리</b> (${esc(ribText(r.card, ct))} · ${esc(ribText(t, ct))} = ${esc(danName(ct))})`).concat(r.why.light ? [`<b>光끼리</b> (둘 다 ${esc(six.h)} 引經藥)`] : []).join(' · ');
    G.res = `<span class="${mine ? 'good' : ''}">${mine ? '먹었다!' : by + '먹었어.'}</span> ${r.took.map(c => esc(nm(c))).join(' · ')} ${why}` + evHtml(who, evs);
    G.news = newsHtml(r);
    const big = r.full || r.news.some(i => i.kind === 'dan' || i.kind === 'chan' || i.kind === 'good' || i.kind === 'meth' || i.kind === 'top');
    const chenNew = r.news.find(i => i.kind === 'chen' && i.d > 0), bonus = r.news.find(i => (i.kind === 'meth' || i.kind === 'top') && i.d > 0);
    if (S.chenOn && !chenNew) { const n = S.piles[who].filter(c => S.chen[c]).length; if (r.took.some(c => S.chen[c]) && n < S.R.chenN) G.res += ` <span class="evn">六陳</span> ${n}/${S.R.chenN}`; }
    if (chenNew) { G.big = true; if (mine) { SFX.chen(); feel('chen'); } else { SFX.oppBig(); feel('oppBig'); } boom('六陳', mine ? 'good' : 'opp', true); }      // 六陳 석 장: 가장 큰 족보
    else if (evs.length) evFx(who, evs);
    else if (r.news.some(i => i.kind === 'bad')) { SFX.bad(); feel(mine ? 'bad' : 'oppTake'); }
    else if (big) { SFX.full(); feel(mine ? 'big' : 'oppTake'); if (bonus) boom(bonus.kind === 'meth' ? D.methods[+bonus.key.slice(4)].h + ' 석 장' : bonus.key.slice(3), mine ? 'good' : 'opp', false); } else { SFX.take(); feel(mine ? 'take' : 'oppTake'); }
    shout(who, r, evs);
    if (mine) r.took.slice(0, 2).forEach(c => mark(c, read ? 'h' : 'd'));
    const pair = stWhy(r, r.took.slice(0, 2));
    if (mine) ST.ask({ right: pair, hint: read, q: nm(r.took[0]), a: nm(r.took[1]) }); else ST.show(pair);
  } else if (r.wrong) {
    const [a, b] = r.wrong; G.known.add(a); G.known.add(b); G.flash[a] = 'miss'; G.flash[b] = 'miss';
    G.res = `<span class="bad">${by}헛손질.</span> ${esc(nm(a))}${pt(a, '은')} <b>${esc(grp(a).h)}</b>${marksTxt(a)}, ${esc(nm(b))}${pt(b, '은')} <b>${esc(grp(b).h)}</b>${marksTxt(b)}.`;
    SFX.wrong(); feel(mine ? 'wrong' : 'opp'); VO.say(who, 'oops', { p: .35 }); if (mine) { mark(a, 'w'); mark(b, 'w'); S.slips.push({ kind: 'wrong', a, b }); ST.ask({ wrong: [stG(a), stG(b)], hint: G.peeked, q: nm(a), a: nm(b) }); }
  } else {
    G.flash[r.card] = 'new';
    const c = r.card, could = r.could.filter(x => !poison(0, c, x)), also = r.also.filter(x => !poison(0, c, x));
    if (!mine) { G.res = `${by}${esc(nm(c))}${pt(c, '을')} 내려놓았어.`; SFX.slap(); feel('opp'); }
    else if (could.length) {
      G.known.add(c); could.forEach(x => { G.known.add(x); G.flash[x] = 'miss'; });
      G.res = `내려놓았어. <span class="bad">바닥에 짝이 있었어:</span> ${could.map(x => esc(nm(x))).join(' · ')} = <b>${esc(grp(c).h)}</b>.`;
      SFX.missed(); feel('missed'); VO.say(0, 'oops', { p: .6 }); mark(c, 'w'); S.slips.push({ kind: 'missed', a: c, b: could[0] });
      ST.ask({ wrong: [stG(c)], shown: [stG(could[0])], hint: G.peeked, q: nm(c), a: '내려놓음' });
    } else if (also.length) {
      const x = also[0], w = YK.link(S, c, x); G.known.add(c); G.known.add(x); G.flash[x] = 'miss';
      G.res = w.dan.length ? `내려놓았어. <span class="bad">바닥에 띠 짝이 있었어:</span> ${esc(nm(c))} ${esc(ribText(c, w.dan[0]))} · ${esc(nm(x))} ${esc(ribText(x, w.dan[0]))} = <b>${esc(danName(w.dan[0]))}</b>.`
        : `내려놓았어. <span class="bad">바닥에 光 짝이 있었어:</span> ${esc(nm(c))} · ${esc(nm(x))} = <b>${esc(D.six[S.six].h)} 引經藥</b>.`;
      SFX.missed(); feel('missed'); VO.say(0, 'oops', { p: .6 }); mark(c, 'w'); S.slips.push(w.dan.length ? { kind: 'dan', a: c, b: x, ct: w.dan[0] } : { kind: 'light', a: c, b: x });
      ST.ask(w.dan.length ? { wrong: [stD(c, w.dan[0])], shown: [stD(x, w.dan[0])], hint: G.peeked, q: nm(c), a: '내려놓음' } : { wrong: [stL(c)], shown: [stL(x)], hint: G.peeked, q: nm(c), a: '내려놓음' });
    } else { G.res = r.could.length || r.also.length ? '내려놓았어. 나쁜 짝은 잘 피했어.' : '내려놓았어. 바닥에 짝이 없었어.'; SFX.slap(); feel('slap'); }
  }
  // 기록 칸: 손패로 낸 것인지 더미에서 뒤집힌 것인지, 낸 패 이름, 먹은 뒤의 점수를 덧붙인다
  const bare = !r.took.length && !r.wrong;
  logAdd(who, `<i class="sr">${flip ? '더미' : '손패'}</i> ${bare && mine ? `<b>${esc(nm(r.card))}</b>${pt(r.card, '을')} ` : ''}${G.res}${r.took.length ? ` <u class="sc">${mine ? '내' : esc(WHO[who].s)} 점수 ${YK.score(S, who).total}점</u>` : ''}`,
    G.news, evs.length ? (mine ? 'ev' : 'evo') : r.took.length ? (r.news.some(i => i.kind === 'bad') ? 'mn' : 'tk') : r.wrong || (mine && (r.could.length || r.also.length) && /class="bad"/.test(G.res)) ? 'bd' : '');
  if (S.phase === 'flip') { SFX.flip(FLIP_AT); if (mine) feel('flip', FLIP_AT * 1000); }      // 낸 다음에는 더미에서 한 장이 뒤집힌다
  if (mine && S.phase !== 'flip') G.peeked = false;                                          // 도움(패 엿보기)은 그 차례의 기록에만 남는다
}

// 흔들기 · 폭탄 · 총통의 결과를 글 · 소리 · 진동으로
function noteShake(who, r) {
  const S = G.S, mine = who === 0, by = mine ? '' : sub(who, '이') + ' ', names = cs => cs.map(c => esc(nm(c))).join(' · ');
  G.robbed = new Set(); G.big = false; G.news = '';
  if (r.again) { G.res = '그 약군은 이미 흔들었어.'; return; }
  const read = G.peeked;
  if (!r.ok) {                                                    // 헛흔들기: 고른 패의 약군이 드러난다
    const cs = r.cards.concat(r.target === null || r.target === undefined ? [] : [r.target]);
    cs.forEach(c => { G.known.add(c); G.flash[c] = 'miss'; });
    G.res = `<span class="bad">${by}헛흔들기 −${S.R.fine}점.</span> 같은 약군이 아니야: ${cs.map(c => `${esc(nm(c))}${pt(c, '은')} <b>${esc(grp(c).h)}</b>`).join(', ')}.`;
    SFX.shakeNo(); feel('shakeNo'); VO.say(who, 'shakeno');
    if (mine) { cs.forEach(c => mark(c, 'w')); const b = cs.find(c => S.gOf[c] !== S.gOf[cs[0]]); S.slips.push({ kind: 'wrong', a: cs[0], b: b === undefined ? cs[1] : b }); ST.ask({ wrong: cs.map(stG), hint: read, q: nm(cs[0]), a: '흔들기' }); }
    logAdd(who, G.res, '', 'bd');
    return;
  }
  const g = D.groups[r.g], is = `= <b>${esc(g.h)}</b>(${esc(g.k)})`, x2 = `이기면 <b>${S.R.shakeX}배</b>`;
  (r.took || r.cards).forEach(c => G.known.add(c));
  if (mine) { r.cards.forEach(c => mark(c, read ? 'h' : 'd')); ST.ask({ right: r.cards.map(stG), hint: read, q: nm(r.cards[0]), a: EVN[r.kind] || (r.kind === 'chong' ? '총통' : '흔들기') }); } else ST.show(r.cards.map(stG));
  G.big = true;
  if (r.kind === 'shake') {
    G.res = `<span class="${mine ? 'good' : 'bad'}">${by}흔들었${mine ? '다!' : '어.'}</span> ${names(r.cards)} ${is}. ${mine ? x2 + '.' : sub(who, '이') + ' ' + x2 + '로 받아 가.'}`;
    SFX.shake(); feel(mine ? 'shake' : 'oppBig'); boom('흔들기', mine ? 'good' : 'opp', false); VO.say(who, 'shake');
  } else if (r.kind === 'bomb') {
    G.res = `<span class="${mine ? 'good' : 'bad'}">${by}폭탄!</span> ${names(r.cards)} + ${esc(nm(r.target))} ${is}.` + evHtml(who, r.ev).replace(/ <span class="evn">폭탄!<\/span>/, '') + ` ${x2}.`;
    G.news = newsHtml(r);
    if (mine) { SFX.bomb(); feel('bomb'); } else { SFX.oppBomb(); feel('oppBomb'); if (r.ev.some(e => e.robbed.some(y => y.from === 0))) { SFX.robbed(.5); feel('robbed', 500); } }
    boom('폭탄', mine ? 'good' : 'opp', true); VO.say(who, 'bomb'); if (r.ev.some(e => e.robbed.length)) VO.then(who, 'rob', { p: .75 });
    SFX.flip(FLIP_AT);
  } else {
    G.res = `<span class="${mine ? 'good' : 'bad'}">${by}총통!</span> ${names(r.cards)} ${is}. 넉 장을 다 들어서 그 자리에서 ${S.R.chong}점으로 났어.`;
    if (mine) { SFX.chong(); feel('chong'); } else { SFX.oppBomb(); feel('oppBomb'); }
    boom('총통', mine ? 'good' : 'opp', true); VO.say(who, 'chong');
  }
  logAdd(who, `<i class="sr">손패</i> ${G.res}`, G.news, mine ? 'ev' : 'evo');
  if (mine) G.peeked = false;
}
function doShake(target) {
  const S = G.S; if (!myTurn() || S.phase !== 'play' || !G.shk || G.shk.size < 3) return;
  const cards = [...G.shk]; G.shk = null; G.sel = null; G.busy = true;
  const r = YK.shake(S, 0, cards.length === 4 ? cards : cards.slice(0, 3), cards.length === 4 ? null : target);
  noteShake(0, r);
  if (r.ok && r.kind !== 'shake') return advance();
  G.busy = false; render();
}

// ---------- 차례 진행 ----------
async function advance() {
  const S = G.S, run = G.run;
  render();
  if (S.over) { await wait(1000); if (run === G.run) ovEnd(); return; }
  if (S.turn === 0) {
    if (S.phase === 'go') { await wait(500); if (run === G.run) ovGo(); return; }
    if (YK.forced(S)) {                                           // 뻑은 짚을 것 없이 난다
      G.busy = true; render(); await wait(FLIP_AT * 1000 + 420); if (run !== G.run) return;
      note(0, YK.resolve(S, 0, null), true); return advance();
    }
    if (S.solo === 1) { S.solo = 2; SFX.flip(0); feel('flip'); }      // 폭탄 뒤에 손패가 먼저 떨어지면 뒤집기만 한다
    G.busy = false; render(); return;
  }
  const w = S.turn, T = S.n > 2 ? [1300, 800, 650] : [1800, 1100, 900];      // 넷이 칠 때는 거간 셋이 이어 두니 조금 빠르게
  G.busy = true; render();
  await wait(G.news || G.big ? T[0] : S.phase === 'play' ? T[1] : T[2]); if (run !== G.run) return;      // 읽을 쪽지가 있으면 조금 더 기다린다
  if (S.phase === 'play') {
    const sh = YK.aiShake(S, w);
    if (sh) {                                                     // 거간도 흔든다. 폭탄 · 총통이면 그것으로 낸 것이다
      const a = YK.shake(S, w, sh.cards, sh.target); noteShake(w, a);
      if (a.ok && a.kind !== 'shake') return advance();
      render(); await wait(T[1]); if (run !== G.run) return;
    }
    const m = YK.aiPlay(S, w); note(w, YK.play(S, w, m.card, m.target), false);
  }
  else if (S.phase === 'flip') { note(w, YK.resolve(S, w, YK.aiFlip(S, w)), true); }
  else if (S.phase === 'go') { const go = YK.aiGo(S, w); YK.decide(S, w, go); G.news = ''; G.res = go ? `<span class="bad">${WHO[w].s}: 고!</span> 점수가 더 나기 전에 네가 먼저 나야 해.` : `<span class="bad">${WHO[w].s}: 스톱!</span>`; logAdd(w, G.res, '', 'go'); if (!go) VO.say(w, 'stop'); if (go) { SFX.go(1); VO.say(w, 'go', { n: S.goes[w] }); feel('oppGo'); boom(S.goes[w] > 1 ? S.goes[w] + '고' : '고', 'opp', false); } }
  return advance();
}
function pickHand(c) {
  if (!myTurn() || G.S.phase !== 'play') return;
  if (G.shk) {                                                    // 흔들 석 장(총통은 넉 장)을 고르는 중
    if (G.shk.has(c)) G.shk.delete(c); else if (G.shk.size < 4) G.shk.add(c); else return;
    SFX.pick(); feel('pick'); render(); return;
  }
  G.sel = G.sel === c ? null : c; G.res = ''; G.news = ''; SFX.pick(); feel('pick'); render();
}
function pickFloor(t) {
  const S = G.S; if (!myTurn()) return;
  if (S.phase === 'play' && G.shk) { if (t !== null && G.shk.size === 3) doShake(t); return; }
  if (S.phase === 'play' && G.sel !== null) { const c = G.sel; G.sel = null; G.busy = true; note(0, YK.play(S, 0, c, t), false); advance(); }
  else if (S.phase === 'flip') { G.busy = true; note(0, YK.resolve(S, 0, t), true); advance(); }
}
function useHelp() {
  if (!myTurn() || G.helps <= 0 || G.peek) return;
  G.helps--; G.peek = true; G.peeked = true; ST.hint('이름표 보기'); render();
  const run = G.run; setTimeout(() => { if (run === G.run) { G.peek = false; render(); } }, 4000);
}
// 판 시작 문답(2026-12-27): 본초사로 선을 정하고, 氣味 총론 한 문제(미션)를 맞히면 그 판을 이길 때 두 배. 두 번 누르면 판이 시작된다.
//   검사(?fast=1)에서는 window.__quiz 를 줄 때만 묻는다. 처음 화면의 「문답 켬 / 끔」(db.quiz)으로 끌 수 있다.
// 덱의 표 물음 「腎 · 苦?」를 「腎의 苦?」로 읽기 좋게 바꾼다. 五味所走는 덱이 《九鍼論》의 표와 따로 실은 표다
const quizText = q => q.replace(/^(\S+) · (.+)\?$/, '$1의 $2?').replace('오미소주 첫째 표의 배속', '五味所走(《九鍼論》이 아닌 표)');
const quizOn = () => db.quiz !== false && !!D.books && (!FAST || !!window.__quiz);
function begin() { if (quizOn()) ovQuiz(); else startRound(); }
function ovQuiz() {
  auInit(); newVoice();
  const rnd = FAST && window.__seed ? YK.rng(window.__seed * 31 + db.rounds) : Math.random, B = D.books;
  let a, b; do { a = Math.floor(rnd() * B.length); b = Math.floor(rnd() * B.length); } while (B[a].era === B[b].era);      // 시대가 다른 두 책(책은 시대순으로 실려 있다)
  const pair = rnd() < .5 ? [a, b] : [b, a], early = Math.min(a, b), late = Math.max(a, b);
  const q0 = D.quiz[Math.floor(rnd() * D.quiz.length)], q = Object.assign({}, q0, { q: quizText(q0.q) }), opts = YK.shuffle([q.a].concat(q.x), rnd);
  const pre = { quiz: true, first: 0, mission: false, lines: [], stats: [] }, bk = i => `${esc(B[i].h)}(${esc(D.eras[B[i].era])} · ${esc(B[i].by)})`;
  const rival = db.mode === 4 && G.first > 0 ? G.first : 1;                          // 틀리면 선은 거간에게(넷이 칠 때는 앞 판에 난 거간)
  let step = 0;
  const done = () => { const run = G.run; setTimeout(() => { if (run === G.run && G.ovId === 'quiz') startRound(pre); }, FAST ? 0 : 750); };
  const pick1 = k => {
    if (step !== 0) return; step = 1;
    const ok = pair[k] === early; pre.first = ok ? 0 : rival;
    pre.lines.push(`<b>선 정하기</b> · ${bk(early)}${pt2(B[early].k, '이')} ${bk(late)}보다 먼저야. ${ok ? '<span class="good">맞았어, 네가 선!</span>' : `<span class="bad">틀렸어, ${esc(WHO[rival].s)}가 선.</span>`}`);
    pre.stats.push({ [ok ? 'right' : 'wrong']: [['h/' + B[early].h + '<' + B[late].h, `${B[early].h}(${D.eras[B[early].era]}) → ${B[late].h}(${D.eras[B[late].era]})`]], q: B[pair[0]].h + ' · ' + B[pair[1]].h, a: B[pair[k]].h });
    if (ok) { SFX.quizOk(); feel('quizOk'); } else { SFX.wrong(); feel('wrong'); }
    VO.say(pre.first, 'first');
    draw();
  };
  const pick2 = k => {
    if (step !== 1) return; step = 2;
    if (k >= 0) { const ok = opts[k] === q.a; pre.mission = ok; pre.picked = k;
      pre.lines.push(`<b>미션</b> · ${esc(q.q)} <b>${esc(q.a)}</b>${q.note ? ` <span class="fine">(${esc(q.note.replace(/\s+\/\s+/g, ' · '))})</span>` : ''}. ${ok ? `<span class="good">맞았어! 이 판을 이기면 ${YK.RULE.mission}배.</span>` : `<span class="bad">틀렸어(${esc(opts[k])}).</span>`}`);
      pre.stats.push({ [ok ? 'right' : 'wrong']: [['q/' + q0.q, `${q.q} ${q.a}`]], q: q.q, a: opts[k] });
      if (ok) { SFX.quizOk(); feel('quizOk'); VO.say(0, 'mission'); } else { SFX.wrong(); feel('wrong'); } }
    draw(); done();
  };
  const draw = () => {
    const keys = step === 0 ? { Digit1: () => pick1(0), Digit2: () => pick1(1) } : step === 1 ? { Digit1: () => pick2(0), Digit2: () => pick2(1), Digit3: () => pick2(2), Digit0: () => pick2(-1), Escape: () => pick2(-1) } : {};
    const cls1 = k => step === 0 ? '' : pair[k] === early ? ' right' : ' wrongp', cls2 = k => step < 2 ? '' : opts[k] === q.a ? ' right' : pre.picked === k ? ' wrongp' : ' dimp';
    openOv(`<h2>판 시작 · <span class="em">${step === 0 ? '선 정하기' : '미션'}</span></h2>
      <p class="qq">어느 책이 <b>먼저</b> 나왔을까? <span class="fine">맞히면 네가 선이야.</span></p>
      <div class="qz">${pair.map((i, k) => `<button class="big qa${cls1(k)}" data-quiz="a${k}"${step ? ' disabled' : ''}><b>${esc(B[i].h)}</b><small>${esc(B[i].k)}${step ? ' · ' + esc(D.eras[B[i].era]) + ' · ' + esc(B[i].by) : ''}</small><kbd class="keyonly">${k + 1}</kbd>${step ? '' : `<kbd class="padonly">${k ? '▶' : '◀'}</kbd>`}</button>`).join('')}</div>
      ${step === 0 ? '' : `<p class="qres">${pre.lines[0]}</p>
      <p class="qq"><b>미션</b> · ${esc(q.q)} <span class="fine">${esc(q.src)} · 맞히면 이 판을 이길 때 ${YK.RULE.mission}배</span></p>
      <div class="qz">${opts.map((o, k) => `<button class="big qa${cls2(k)}" data-quiz="b${k}"${step > 1 ? ' disabled' : ''}><b>${esc(o)}</b><kbd class="keyonly">${k + 1}</kbd>${step > 1 || (k && k < opts.length - 1) ? '' : `<kbd class="padonly">${k ? '▶' : '◀'}</kbd>`}</button>`).join('')}</div>
      ${step > 1 ? (pre.lines[1] ? `<p class="qres">${pre.lines[1]}</p>` : '') : `<div class="next"><button class="pill" data-quiz="b-1">건너뛰기<kbd class="keyonly">0</kbd><kbd class="padonly">B</kbd></button></div>`}`}`, keys, 'quiz');
  };
  G.quiz = { pick1, pick2 };
  draw(); SFX.ask(); feel('ask');
}
function startRound(pre) {
  pre = pre && pre.quiz ? pre : null;
  if (pre) G.first = pre.first; else newVoice();
  auInit(); closeOv();
  GR.stop(); G.run++; G.sel = null; G.known = new Set(); G.met = new Set(); G.wr = new Set(); G.firsts = []; G.peek = false; G.peeked = false; G.busy = false; G.helps = 3; G.flash = {}; G.log = []; G.logN = -1; G.shk = null; G.robbed = new Set(); G.big = false; G.pk = [0, 0, 0, 0]; PAD.hi = 0;
  const seed = (Date.now() ^ (db.rounds * 2654435761)) >>> 0;
  const S = G.S = YK.newRound(D, FAST && window.__seed ? window.__seed : seed, { taste: db.taste, first: G.first, stake: G.stake, need: need(), six: nextSix(), players: db.mode, room: roomNow() });
  const six = D.six[S.six];
  G.res = `이번 판의 <b>光</b>은 <b>${esc(six.h)}</b> 引經藥 ${S.lights.length}장이야 (${six.ch.map(i => esc(D.chans[i].h)).join(' · ')}).` + (S.focus.length ? ` 덜 이은 약재 ${S.focus.length}장을 짝과 함께 네 손패와 바닥에 놓았어.` : ''); G.news = '';
  if (S.chenOn) G.res += ` <b>六陳</b>(묵을수록 좋은 여섯 약) ${Object.keys(S.chen).length}장이 들었어: ${S.R.chenN}장을 모으면 ${S.R.chen}점.`;
  logAdd(-1, `<b>${db.rounds + 1}번째 판</b> · ${G.res}`);
  if (pre) { if (pre.mission) S.mission[0] = 1; pre.lines.forEach(l => logAdd(-1, l)); G.res = pre.lines.join('<br>') + '<br>' + G.res; }
  $('scrTitle').hidden = true; $('scrGame').hidden = false;
  if (!db.seen || !db.seen2 || !db.seen3 || !db.seen4) { db.seen = db.seen2 = db.seen3 = db.seen4 = true; save(); }
  ST.begin('hwatu', { mode: S.n > 2 ? '넷이' : '맞고', name: `${six.h} 引經藥 판`, n: db.rounds + 1, level: YK.ROOMS[S.room].name });
  if (pre) pre.stats.forEach(x => ST.ask(x));
  SFX.deal(); feel('deal'); VO.then(S.turn, pre ? 'deal' : 'open');
  advance();
}

// ---------- 겹쳐 뜨는 창 ----------
function openOv(html, keys, id) { $('ovBody').innerHTML = html; $('ov').hidden = false; G.ovKeys = keys || {}; G.ovId = id || ''; $('ovBody').scrollTop = 0; $('scrTitle').inert = $('scrGame').inert = true; padSync(); }
function closeOv() { $('ov').hidden = true; G.ovKeys = null; G.ovId = ''; $('scrTitle').inert = $('scrGame').inert = false; padSync(); }
const KA = '<kbd class="keyonly">Enter</kbd><kbd class="padonly">A</kbd>';          // 글쇠 이름. 컨트롤러를 쓰는 동안은 컨트롤러 단추 이름
const PADV = '<span class="fine padonly">▲▼ 글 넘기기 · B 닫기</span>';
const tallyHtml = (who, title) => { const sc = YK.score(G.S, who); return `<div><h4>${title}</h4><ul>${sc.items.map(i => `<li class="${i.pts < 0 ? 'minus' : ''}"><span>${esc(i.label)}</span><span>${i.pts > 0 ? '+' : ''}${i.pts}</span></li>`).join('') || '<li><span>아직 점수 없음</span><span></span></li>'}<li class="sum"><span>합계</span><span>${sc.total}점</span></li></ul></div>`; };
function ovGo() {
  const S = G.S, sc = YK.score(S, 0).total, left = S.hands[0].length;
  const go = () => { closeOv(); YK.decide(S, 0, true); const n = S.goes[0], x = S.R.bak && n >= 3 ? Math.pow(2, n - 2) : n >= 3 ? 2 : 1; G.news = ''; G.res = `<span class="good">${n > 1 ? n + '고!' : '고!'}</span> ${x > 1 ? `이기면 <b>${x}배</b>. ` : n === 2 && S.R.bak ? '한 번 더 부르면 두 배. ' : ''}점수를 더 내야 다시 멈출 수 있어.`; logAdd(0, G.res, '', 'go'); SFX.go(n); VO.say(0, 'go', { n }); feel(n >= 3 ? 'go3' : 'go'); boom(n > 1 ? n + '고' : '고', 'good', n >= 3); advance(); };
  const stop = () => { closeOv(); VO.say(0, 'stop'); YK.decide(S, 0, false); logAdd(0, '<span class="good">스톱!</span>', '', 'go'); advance(); };
  openOv(`<h2>${sc}점이 났어 · <span class="em">고? 스톱?</span></h2>
    <p><b>스톱</b>하면 지금 점수대로 이겨. <b>고</b>하면 판을 이어 가서 더 크게 먹을 수 있지만(고 한 번에 +1점${S.R.bak ? ' · 세 번째는 2배 · 네 번째는 4배' : ''}), 그 사이 ${S.n > 2 ? '다른 사람이' : '너구리가'} 먼저 나면 두 배로 물어 줘야 해. 남은 손패 ${left}장.</p>
    <div class="tally">${tallies()}</div>
    <p class="fine padonly">방향 단추 ◀ ▶ 로 고르고 A 로 정해.</p>
    <div class="next"><button class="big gold" data-act="go">고<kbd class="keyonly">G</kbd><kbd class="padonly">◀</kbd></button><button class="big" data-act="stop">스톱<kbd class="keyonly">S</kbd><kbd class="padonly">▶</kbd></button></div>`, { KeyG: go, KeyS: stop }, 'go');
  G.go = go; G.stop = stop;
  SFX.ask(); feel('ask'); VO.then(other(0), 'ask');
}
const tallies = () => G.S.hands.map((h, i) => tallyHtml(i, i ? WHO[i].s + ' 점수' : '내 점수')).join('');
const ownOf = c => { const i = G.S.piles.findIndex(p => p.includes(c)); return i < 0 ? '' : i === 0 ? ' me' : i === 1 ? ' op' : ' op' + i; };
function boardHtml(info) {
  const S = G.S;
  return S.sets.map(s => { const g = D.groups[s.g]; return `<span class="set"><span class="gl">${esc(g.h)} ${esc(g.k)}</span>${s.cards.map(c => chipHtml(c, { own: ownOf(c), small: true, good: info.good, bad: info.bad })).join('')}</span>`; }).join('');
}
// 판이 끝난 뒤: 이번 판의 光 · 띠 · 짝을 모두 펼쳐 보인다
function reviewHtml(info) {
  const S = G.S, six = D.six[S.six], sc = S.hands.map((h, i) => YK.score(S, i));
  const who = key => { const w = sc.findIndex(x => x.items.some(i => i.key === key)); return w < 0 ? '' : ` <i class="got">${w ? sub(w, '이') : '내가'} 먹음</i>`; };
  const lights = six.ch.map(i => { const ch = D.chans[i]; return `<li><b>${esc(ch.h)}</b> <span class="k">${esc(ch.k)}</span> ${ch.herbs.map(c => chipHtml(c, { own: ownOf(c) })).join('')}${who('chan' + i).replace('먹음', '다 모음')}<span class="say">${esc(ch.say)}${ch.parts ? ' · ' + ch.parts.map(p => esc(p[0]) + ' ' + esc(p[1])).join(' · ') : ''}</span></li>`; }).join('');
  const dan = info.dan.map((cs, ct) => cs.length ? `<li><span class="dn c${ct}">${esc(danName(ct))}</span> ${cs.map(c => `<span class="m${ownOf(c)}">${esc(nm(c))}<i class="c${ct}">${esc(ribText(c, ct))}</i></span>`).join('')}</li>` : '').join('');
  const pairs = info.good.map(b => `<li><span class="nw pl">좋은 짝 +${YK.RULE.good}</span> <b>${esc(b.kind)}</b> ${esc(b.say)}${who('good' + D.good.indexOf(b))}<span class="say">${esc(b.mean)}</span></li>`)
    .concat(info.bad.map(b => `<li><span class="nw mn">나쁜 짝 −${YK.RULE.bad}</span> <b>${esc(b.kind)}</b> ${badSay(b)}${who('bad' + D.bad.indexOf(b))}${b.mean ? `<span class="say">${esc(b.mean)}</span>` : ''}</li>`)).join('');
  return `<h3>이번 판의 光 · ${esc(six.h)} 引經藥</h3><ul class="rev">${lights}</ul>
    <h3>이번 판의 띠</h3><ul class="rev">${dan}</ul>
    <h3>이번 판의 짝</h3><ul class="rev">${pairs}</ul>`;
}
function ovEnd() {
  const S = G.S, w = S.winner, pay = YK.payout(S), info = YK.roundInfo(S), coin = Math.abs(pay.coins[0]), top0 = YK.roomFor(db.money);
  db.rounds++;
  ST.end(w === 0 ? 'clear' : w > 0 ? 'loss' : 'draw', { points: coin });
  const bakOf = b => (b.light ? ['光박'] : []).concat(b.pile ? ['피박'] : []), bakAll = (pay.bak || []).reduce((a, b) => a.concat(bakOf(b)), []), bakMe = pay.bak && w > 0 ? bakOf(pay.bak[0]) : [];
  const bakWon = w === 0 && bakAll.length > 0;                  // 내가 이기며 박을 씌웠다 / 내가 박을 썼다
  if (w === 0) { db.wins++; db.money += coin; if (bakWon) { SFX.bak(); feel('bak'); } else { SFX.coin(); feel('win'); } } else if (w > 0) { db.money -= coin; if (bakMe.length) { SFX.bakMe(); feel('bakMe'); } else { SFX.lose(); feel('lose'); } }
  shoutEnd(w, pay);
  const bakTxt = bakWon ? [...new Set(bakAll)].join(' · ') : bakMe.join(' · ');
  if (bakTxt) logAdd(-1, `<span class="${bakWon ? 'good' : 'bad'}">${bakTxt}!</span> ${bakWon ? (S.n > 2 ? '박을 쓴 사람은 두 배로 물어.' : '너구리가 두 배로 물어.') : '내가 두 배로 물어.'}`, '', bakWon ? 'ev' : 'bd');
  if (bakTxt) logDraw();
  let loan = '';
  if (db.money <= 0) { db.loans++; db.money = PURSE; loan = `<p>밑천이 떨어져서 너구리가 ${PURSE}냥을 꿔 줬어.</p>`; }
  // 자리: 엽전이 늘어 새 자리가 열렸거나, 모자라서 지금 자리에 더는 못 앉게 됐으면 알린다
  const top1 = YK.roomFor(db.money), R1 = YK.ROOMS[top1], nextRoom = roomNow(), RN = YK.ROOMS[nextRoom], R0 = YK.ROOMS[S.room];
  let move = '', up = '';
  if (nextRoom < S.room) move = `<p class="roomup">엽전이 ${won(R0.open)}냥 아래로 내려가서 다음 판은 <b>${esc(RN.name)}</b>(점당 ${RN.unit}냥)에서 쳐. 다시 모으면 ${esc(R0.name)}${pt2(R0.name, '으로')} 돌아가.</p>`;
  else if (nextRoom > S.room) move = `<p class="roomup">엽전이 ${won(RN.open)}냥을 넘어서 다음 판은 다시 <b>${esc(RN.name)}</b>(점당 ${RN.unit}냥)에서 쳐.</p>`;      // 앞서 골라 둔 자리로 돌아간다
  else if (top1 > top0 && top1 > S.room) { move = `<p class="roomup">엽전이 ${won(R1.open)}냥을 넘어서 <b>${esc(R1.name)}</b>(점당 ${R1.unit}냥) 자리가 열렸어. ${esc(R1.note)}</p>`; up = `<button class="big gold" data-act="up" data-to="${top1}">${esc(R1.name)}${pt2(R1.name, '으로')} 옮기기</button>`; }
  G.stake = w < 0 ? Math.min(4, S.stake * 2) : 1; if (w >= 0) G.first = w;
  const mineSet = new Set(S.piles[0]);                       // 장부: 내 앞에 깔렸는데 내가 먹지 못한 약재(틀리거나 놓친 것은 이미 적혔다)
  G.met.forEach(c => { if (!mineSet.has(c) && !G.wr.has(c)) mark(c, 's'); });
  G.met = new Set(); db.ledAt = Date.now();
  save();
  const firsts = G.firsts.length ? `<h3>이번 판에 처음 혼자 이은 약재 ${G.firsts.length}가지</h3><p class="firsts">${G.firsts.map(c => `<span class="m ld-solo">${esc(nm(c))}<small>${esc(D.herbs[c].k)}</small></span>`).join('')}</p>` : '';
  const slips = S.slips.slice(-8).map(x => x.kind === 'wrong' ? `<li>${esc(nm(x.a))} <b>${esc(grp(x.a).h)}</b> ≠ ${esc(nm(x.b))} <b>${esc(grp(x.b).h)}</b></li>`
    : x.kind === 'missed' ? `<li>${esc(nm(x.a))} = ${esc(nm(x.b))} <b>${esc(grp(x.a).h)}</b> (놓친 짝)</li>`
    : x.kind === 'dan' ? `<li>${esc(nm(x.a))} ${esc(ribText(x.a, x.ct))} · ${esc(nm(x.b))} ${esc(ribText(x.b, x.ct))} = <b>${esc(danName(x.ct))}</b> (놓친 띠 짝)</li>`
    : `<li>${esc(nm(x.a))} · ${esc(nm(x.b))} = <b>${esc(D.six[S.six].h)} 引經藥</b> (놓친 光 짝)</li>`).join('');
  const next = () => begin();
  const paid = S.n > 2 && w > 0 ? ` · 내가 무는 것 ${pay.each[0]}점${pay.each[0] !== pay.base ? `(${(S.goes[0] > 0 ? ['고를 불렀던 터라'] : []).concat(bakMe).join(' · ')} 두 배)` : ''}` : '';
  openOv(`${bakTxt ? `<div class="bakst ${bakWon ? 'good' : 'bad'}">${bakTxt}</div>` : ''}<h2>${w === 0 ? `네가 났어 · <span class="em">+${won(coin)}냥</span>` : w > 0 ? `${sub(w, '이')} 났어 · <span class="em">−${won(coin)}냥</span>` : '아무도 못 났어 · <span class="em">나가리</span>'}</h2>
    <p>${pay.lines.map(esc).join(' · ')}${paid} · 지금 엽전 <b>${won(db.money)}냥</b></p>${loan}${move}
    <p class="fine padonly">▲▼ 로 아래의 복기를 넘겨 봐.</p>
    <div class="tally">${tallies()}</div>
    ${slips ? `<h3>이번 판에 헷갈린 것</h3><ul class="slips">${slips}</ul>` : ''}${firsts}
    <p class="legend"><span class="m me">내가 먹음</span>${S.hands.slice(1).map((h, i) => `<span class="m op${i ? i + 1 : ''}">${sub(i + 1, '이')} 먹음</span>`).join('')}<span style="background:var(--paper)">남음</span> · 금테 = 光 · 빛깔 꼬리표 = 띠(포제) · 풀빛 / 붉은 꼬리표 = 좋은 짝 / 나쁜 짝</p>
    ${reviewHtml(info)}
    <h3>이번 판의 약군과 패</h3>
    <div class="board">${boardHtml(info)}</div>
    <div class="next"><button class="pill" data-act="title">처음으로</button>${up}<button class="big" data-act="start">다음 판${KA}</button></div>`, { Enter: next, Space: next }, 'end');
}
// 판 도중에 보는 창: 이번 판에 무엇이 몇 장 섞였는지만(어느 약재인지는 알려 주지 않는다)
function ovGroups() {
  const S = G.S; if (!S) return;
  const info = YK.roundInfo(S), six = D.six[S.six], sc = S.hands.map((h, i) => YK.score(S, i)), R = S.R;
  const each = f => sc.map((x, i) => `${WHO[i].s} ${f(x, i)}`).join(' · ');
  const rows = S.sets.map(s => { const g = D.groups[s.g]; return `<div><b>${esc(g.h)}</b><span>${esc(g.k)}${g.top ? ' · ' + esc(g.top) : ''}</span><i>${s.cards.length}장 가운데 ${each((x, i) => YK.count(S, i, s.g))}</i></div>`; }).join('');
  openOv(`<h2>이번 판 족보 · <span class="em">光 ${esc(six.h)}</span></h2>
    <p>이 판에 무엇이 몇 장 섞였는지만 알려 줘. 어느 약재가 띠 · 光 · 짝인지는 떠올려야 해.</p>
    <div class="jok">
      <div><h4><span class="lt">光</span> ${esc(six.h)} 引經藥 ${info.lights.length}장</h4><p>${six.ch.map(i => `${esc(D.chans[i].h)}(${esc(D.chans[i].k)}) ${D.chans[i].herbs.length}장`).join(' · ')}</p><p class="fine">光 한 장에 ${R.light}점 · 한 經의 光을 다 모으면 덤 ${R.chan}점${R.cross ? ' · 光끼리도 먹을 수 있어' : ''}.</p><i>${each(x => x.lights)}</i></div>
      <div><h4>띠 = 포제</h4><p>${info.dan.map((cs, ct) => `<span class="dn c${ct}">${esc(danName(ct))} ${cs.length}장</span>`).join(' ')}</p><p class="fine">같은 빛깔 ${R.danN}장에 ${R.dan}점, 그 뒤 한 장에 1점${R.cross ? ' · 같은 빛깔 띠끼리도 먹을 수 있어' : ''}.</p><i>${each(x => dots(x.dan))}</i></div>
      <div><h4>짝 = 七情</h4><p>좋은 짝 ${info.good.length}쌍 · 나쁜 짝 ${info.bad.length}쌍</p><p class="fine">둘을 함께 먹으면 좋은 짝(相須 · 相使 · 相畏 · 相殺) +${R.good}점, 나쁜 짝(十八反 · 十九畏 · 相惡) −${R.bad}점.</p><i>${each(x => (x.goods.length ? '+' + x.goods.length * R.good : 0) + (x.bads.length ? ' −' + x.bads.length * R.bad : ''))}</i></div>
      ${R.meth || R.top || R.chen ? `<div><h4>본초 족보</h4><p>${S.chenOn ? `<b>六陳</b> ${Object.keys(S.chen).length}장이 들었어 · ` : ''}같은 제법 ${R.methN}장 · 같은 대분류의 약군 둘</p><p class="fine">${S.chenOn ? `六陳(묵을수록 좋은 여섯 약) ${R.chenN}장에 ${R.chen}점, 그 뒤 한 장에 1점 · ` : ''}같은 제법(이를테면 醋炙) 띠 ${R.methN}장에 덤 ${R.meth}점 · 같은 대분류의 약군 둘을 저마다 석 장 넘게 먹으면 덤 ${R.top}점.</p><i>${each(x => x.items.filter(i => ['chen', 'meth', 'top'].includes(i.kind)).reduce((a, i) => a + i.pts, 0) + '점')}</i></div>` : ''}
    </div>
    <h3>이번 판의 약군 ${S.sets.length}가지</h3>
    <div class="glist">${rows}</div>
    <div class="next">${PADV}<span class="keyonly"></span><button class="big" data-act="close">닫기${KA}</button></div>`, { Enter: closeOv, Space: closeOv, Escape: closeOv }, 'groups');
}
function ovHow(again) {
  const R = YK.ruleOf(db.mode), R4 = YK.ruleOf(4), rooms = YK.ROOMS;
  const GS = `<li><b>쪽 · 따닥 · 쓸.</b> 내려놓은 패를 뒤집은 패로 바로 먹으면 <b>쪽</b>, 한 차례에 손패와 뒤집은 패로 한 약군 넉 장을 다 먹으면 <b>따닥</b>, 바닥을 비우면 <b>쓸</b>. 그때마다 상대가 먹은 <b>맨 패</b>(띠 · 光 · 짝이 없는 패) 한 장을 뺏어 와.</li>
    <li><b>뻑.</b> 손패로 두 장을 먹었는데 뒤집은 패가 또 그 약군이면 먹은 것을 도로 내놓고 석 장이 바닥에 묶여. 넷째 장을 내는 사람이 넉 장을 다 가져가며 한 장을 뺏어(제 뻑을 제가 먹으면 두 장).</li>
    <li><b>흔들기 · 폭탄 · 총통.</b> 손패에 같은 약군 석 장이 있으면 「흔들기 · 폭탄」을 누르고 그 석 장을 골라 보여 줘. 맞으면 그 판을 이길 때 <b>${R.shakeX}배</b>. 바닥에 넷째 장이 있으면 그 패까지 짚어 <b>폭탄</b>: 넉 장을 다 먹고 한 장을 뺏고 ${R.shakeX}배, 그 뒤 두 번은 뒤집기만 해. 넉 장을 다 들었으면 넉 장을 골라 <b>총통</b>, 그 자리에서 ${R.chong}점으로 나. 틀리게 고르면 헛흔들기로 −${R.fine}점.</li>`;
  const GS2 = `<li><b>박 · 고 배수.</b> 이긴 사람이 한 經의 光을 다 모았는데 光을 한 장도 못 먹은 사람은 <b>光박</b>, 이긴 사람이 장 수 점수(먹은 패 ${R.countFrom}장부터)를 냈는데 먹은 패가 ${R.bakPile}장이 안 되는 사람은 <b>피박</b>. 저마다 두 배로 물어. 고는 세 번째에 2배, 네 번째에 4배.</li>
    <li><b>본초 족보.</b> <b>六陳</b>(묵을수록 좋은 여섯 약)이 든 판에서 ${R.chenN}장을 모으면 ${R.chen}점 · 같은 <b>제법</b>(이를테면 醋炙)의 띠 ${R.methN}장에 덤 ${R.meth}점 · 같은 <b>대분류</b>의 약군 둘을 저마다 석 장 넘게 먹으면 덤 ${R.top}점.</li>
    <li><b>판 시작 문답.</b> 본초서 두 권 가운데 먼저 나온 책을 맞히면 네가 선이야. 이어서 氣味 총론 한 문제(미션)를 맞히면 그 판을 이길 때 <b>${R.mission}배</b>. 틀려도 깎이지는 않아. 처음 화면의 「문답」으로 끌 수 있어.</li>`;
  openOv(`<h2>${again === 3 ? '박과 본초 족보가 들어왔어' : again === 2 ? '고스톱 규칙이 들어왔어' : again ? '족보가 늘었어' : '놀이법'} · <span class="em">${again === 3 ? '光박 · 피박 · 六陳 · 문답' : again === 2 ? '뻑 · 따닥 · 쪽 · 쓸 · 흔들기' : again ? '띠 · 光 · 짝' : '약군이 화투의 달'}</span></h2>
    ${again === 3 ? `<p>박과 고 배수, 본초 족보 셋, 판 시작 문답이 생겼어. 아래 놀이법의 끝 세 줄을 봐.</p>` : again === 2 ? `<p>판을 뒤집는 사건 넷과 흔들기 · 폭탄 · 총통이 생겼어. 아래 놀이법의 <b>고스톱</b> 줄을 봐.</p>` : again ? `<p>${R.cross ? '먹는 길이 둘 늘었고(띠끼리 · 光끼리) ' : ''}점수 족보가 셋 생겼어. 고 · 스톱은 이제 ${R.goMin}점부터야.</p>` : ''}
    <ol><li>패에는 약재 이름만 적혀 있어. <b>같은 약군</b>이면 같은 달이야. 한 판에는 약군 열두어 개가 나오고, 약군마다 넉 장(작은 약군은 두 장)이야.</li>
    <li>네 차례에 <b>손패 한 장</b>을 고르고 짝이 되는 <b>바닥 패</b>를 짚으면 둘 다 먹어. 짝이 아니면 헛손질이라 손패만 바닥에 남아. 짝이 없으면 「짝 없음 · 내려놓기」. 그다음 <b>더미에서 한 장</b>이 뒤집히고, 이것도 똑같이 짚어.</li>
    ${R.cross ? '<li>짝이 되는 길은 셋이야. <b>같은 약군</b>이거나, <b>같은 빛깔 띠</b>끼리거나, <b>光</b>끼리.</li>' : '<li>짝은 <b>같은 약군</b>끼리만 돼. 띠 · 光 · 짝은 먹은 뒤의 점수야.</li>'}
    <li><b>띠 = 포제.</b> 포제 표에 실린 약재에는 제법 이름이 적힌 띠가 붙어. <span class="dn c0">홍단 炒法</span> <span class="dn c1">청단 炙法</span> <span class="dn c2">초단 其他</span> 같은 빛깔 ${R.danN}장에 ${R.dan}점, 그 뒤 한 장에 1점.</li>
    <li><b>光 = 引經藥.</b> 판마다 六經 하나(이를테면 陽明 = 手陽明大腸 · 足陽明胃)가 정해지고, 그 經의 引經藥이 그 판의 光이야. 光 한 장에 ${R.light}점, 한 經의 光을 다 모으면 덤 ${R.chan}점.</li>
    <li><b>짝 = 七情.</b> 相須 · 相使 · 相畏 · 相殺 짝을 함께 먹으면 +${R.good}점. <b>十八反 · 十九畏 · 相惡</b> 짝을 함께 먹으면 독이 들거나 효능이 깎여서 −${R.bad}점. 甘草를 먹었으면 甘遂는 피해.</li>
    <li>그 밖의 점수: 한 약군 넉 장 ${R.full4}점(석 장 ${R.three}점 · 두 장짜리 약군 ${R.full2}점) · 먹은 패 ${R.countFrom}장부터 한 장에 1점. <b>${R.goMin}점</b>이 넘으면 <b>고</b>(이어 가기)와 <b>스톱</b>(이기고 끝)을 골라. 고를 부르고 지면 두 배로 물어.</li>
    ${GS}
    ${GS2}
    <li><b>넷이 칠 때</b>는 너구리 · 여우 · 오소리 거간과 함께 쳐. 손패가 다섯 장이고 <b>${R4.goMin}점</b>부터 고 · 스톱, 먹은 패는 ${R4.countFrom}장부터 점수야. 이기면 셋에게서 저마다 받고, 지면 이긴 사람에게 내 몫만 물어. 여우는 띠 · 光 · 짝에, 오소리는 약군에 밝아.</li>
    <li><b>자리</b>마다 점당 엽전이 달라: ${rooms.map(r => `${esc(r.name)} ${r.unit}냥`).join(' · ')}. 가진 엽전이 ${rooms.slice(1).map(r => won(r.open)).join(' · ')}냥이 되면 차례로 열리고, 모자라면 다시 닫혀. 큰 자리일수록 거간들이 패를 더 알고 수도 더 읽어: 버릴 패를 가리고, 네 족보를 끊고, 고도 가려 불러. 마지막 「${esc(rooms[rooms.length - 1].name)}」의 거간은 모든 패를 알아서, 너도 거의 다 알아야 이겨.</li></ol>
    <p class="fine">띠와 光은 이름표가 보이는 패(이름표 판의 바닥 패 · 먹은 패 · 헛손질한 패)에만 보여. 어느 약재끼리 짝인지는 함께 먹었을 때 알려 줘. 처음 화면의 「족보 표」에서 포제 · 引經 · 七情 표를 통째로 볼 수 있고, 판이 끝나면 그 판의 光 · 띠 · 짝을 모두 펼쳐 보여 줘.</p>
    <p class="fine">컨트롤러로도 칠 수 있어. 방향 단추나 스틱으로 옮기고 <b>A</b> 고르기 · <b>B</b> 물리기 · <b>X</b> 짝 없음 · <b>Y</b> 이름표 보기 · <b>+</b> 이번 판 족보 · <b>−</b> 놀이법.</p>
    <div class="next">${PADV}<span class="keyonly"></span><button class="big" data-act="close">알았어${KA}</button></div>`, { Enter: closeOv, Space: closeOv, Escape: closeOv }, 'how');
}
// 처음 화면의 족보 표: 덱에 실린 포제 · 引經 · 七情 표를 그대로
const hchip = c => `<span class="m">${esc(nm(c))}<small>${esc(D.herbs[c].k)}</small></span>`;
function ovBook(tab) {
  tab = tab || 0; G.ovTab = tab;
  const R = YK.RULE;
  const tabs = ['띠 · 포제', '光 · 引經', '짝 · 七情'].map((t, i) => `<button class="pill${i === tab ? ' on' : ''}" data-book="${i}">${t}</button>`).join('');
  let body;
  if (tab === 0) {
    body = `<p>포제 표에 실린 약재에는 그 제법 이름이 적힌 띠가 붙어. 갈래가 띠의 빛깔이야. 같은 빛깔 ${R.danN}장에 ${R.dan}점, 그 뒤 한 장에 1점.</p>` + D.cats.map((ct, c) => {
      const ms = D.methods.filter(m => m.c === c);
      return `<h3 class="bt"><span class="dn c${c}">${esc(danName(c))}</span> <span class="k">${esc(ct.k)} · 제법 ${ms.length}가지</span></h3><div class="bk">${ms.map(m => `<div><div class="bh"><b>${esc(m.h)}</b><span class="k">${esc(m.k)}</span><i class="c${c}">${esc(m.trait)}</i></div><div class="bd"><span class="say">${esc(m.note)}</span>${m.herbs.map(hchip).join('')}${m.rest.map(x => `<span class="m off">${esc(x)}</span>`).join('')}</div></div>`).join('')}</div>`;
    }).join('') + '<p class="fine">흐린 이름은 포제 표에는 있지만 약군 표에 없어 패로는 안 나오는 것이야.</p>';
  } else if (tab === 1) {
    body = `<p>판마다 六經 하나가 정해지고, 그 두 經의 引經藥이 그 판의 光이야. 光 한 장에 ${R.light}점, 한 經의 光을 다 모으면 덤 ${R.chan}점.</p>` + D.six.map(s => `<h3 class="bt"><span class="lt">光</span> ${esc(s.h)} <span class="k">${esc(s.k)}</span></h3><div class="bk">${s.ch.map(i => { const ch = D.chans[i]; return `<div><div class="bh"><b>${esc(ch.h)}</b><span class="k">${esc(ch.k)}</span></div><div class="bd">${ch.herbs.map(hchip).join('')}<span class="say">${esc(ch.say)}${ch.parts ? ' · ' + ch.parts.map(p => esc(p[0]) + ' ' + esc(p[1])).join(' · ') : ''}</span></div></div>`; }).join('')}</div>`).join('');
  } else {
    const plus = ['相須', '相使', '相畏', '相殺'], minus = ['相惡', '相反'];
    body = `<p>두 약재를 함께 먹으면 점수가 붙거나 깎여. 좋은 짝 +${R.good}점, 나쁜 짝 −${R.bad}점.</p><h3 class="bt">七情</h3><div class="bk">${D.seven.map(s => `<div><div class="bh"><b>${esc(s.h)}</b><span class="k">${esc(s.k)}</span><i class="${plus.includes(s.h) ? 'pg' : minus.includes(s.h) ? 'pb' : 'pn'}">${esc(s.label)}</i></div><div class="bd"><span class="say">${esc(s.mean)}</span><span class="ex">${esc(s.say || s.ex.join(' · '))}</span><span class="k">${plus.includes(s.h) ? '좋은 짝 +' + R.good : minus.includes(s.h) ? '나쁜 짝 −' + R.bad : '점수 없음'}</span></div></div>`).join('')}</div>`
      + ['十八反', '十九畏'].map(kind => `<h3 class="bt">${kind} <span class="k">나쁜 짝 −${R.bad}</span></h3><ul class="rev">${D.ban.filter(x => x.kind === kind).map(x => `<li><b>${esc(x.a)}</b> <span class="k">${esc(x.ak)}</span> ${kind === '十八反' ? '反' : '畏'} ${x.bs.map(b => `<span class="m${b[2] ? '' : ' off'}">${esc(b[0])}<small>${esc(b[1])}</small></span>`).join('')}</li>`).join('')}</ul>`).join('')
      + '<p class="fine">흐린 짝은 한쪽 약재가 약군 표에 없어 패로는 안 나와. 烏頭는 川烏頭 · 草烏, 貝母는 川貝母 · 浙貝母, 官桂는 肉桂 패로 쳐. 相畏와 相殺는 같은 짝(半夏 · 生薑)을 두 쪽에서 본 것이라 한 번만 치고, 相反은 十八反의 甘草 反 甘遂야.</p>';
  }
  openOv(`<h2>족보 표 · <span class="em">${['띠', '光', '짝'][tab]}</span></h2><div class="row tabs">${tabs}</div>${body}
    <div class="next"><span class="fine padonly">◀ ▶ 쪽 넘기기 · ▲▼ 글 넘기기 · B 닫기</span><span class="keyonly"></span><button class="big" data-act="close">닫기${KA}</button></div>`, { Enter: closeOv, Space: closeOv, Escape: closeOv, Digit1: () => ovBook(0), Digit2: () => ovBook(1), Digit3: () => ovBook(2) }, 'book');
}
function title() {
  ST.end('quit');                                          // 판 도중에 나오면 그만둔 판으로 남는다(끝난 판은 이미 닫혔다)
  if (G.S) { db.ledAt = Date.now(); save(); }              // 그 판에서 이은 것 · 틀린 것은 장부에 남긴다
  GR.stop(); VO.stop(); G.run++; G.S = null; closeOv(); VO.seat(seats());
  $('scrGame').hidden = true; $('scrTitle').hidden = false;
  document.body.classList.remove('n4');
  $('modes').innerHTML = '<span class="fine">사람</span>' + [[2, '둘이 · 맞고'], [4, '넷이']].map(([n, t]) => `<button class="pill${db.mode === n ? ' on' : ''}" data-mode="${n}">${t}</button>`).join('');
  $('tastes').innerHTML = '<span class="fine">판</span>' + YK.TASTE.map((t, i) => `<button class="pill${db.taste === i ? ' on' : ''}" data-taste="${i}">${esc(t.name)}</button>`).join('');
  $('tasteNote').textContent = (db.mode === 4 ? '거간 셋(너구리 · 여우 · 오소리)과 넷이 쳐. 손패는 다섯 장. ' : '') + YK.TASTE[db.taste].note;
  const top = YK.roomFor(db.money), cur = roomNow(), nx = YK.ROOMS[top + 1];
  $('rooms').innerHTML = '<span class="fine">자리 · 점당</span>' + YK.ROOMS.map((r, i) => `<button class="pill${cur === i ? ' on' : ''}" data-room="${i}"${i > top ? ' disabled' : ''}>${esc(r.name)} ${r.unit}냥${i > top ? `<small>${won(r.open)}냥부터</small>` : ''}</button>`).join('');
  $('roomNote').textContent = YK.ROOMS[cur].note + (nx ? ` 엽전 ${won(nx.open)}냥이면 「${nx.name}」${pt2(nx.name, '이')} 열려.` : ' 모든 자리가 열렸어.');
  $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; $('btnVoice').textContent = db.voice ? '추임새 켬' : '추임새 끔'; $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; $('btnQuiz').textContent = db.quiz !== false ? '문답 켬' : '문답 끔';
  $('best').textContent = db.rounds ? `엽전 ${won(db.money)}냥 · ${db.rounds}판 ${db.wins}승${db.loans ? ' · 꾼 돈 ' + db.loans + '번' : ''}` : `밑천 ${PURSE}냥으로 시작해. 기록은 이 브라우저에만 남아.`;
  const ls = ledStat(), left = ls.help + ls.open;
  $('ledNote').textContent = ls.solo + left + ls.slip ? `약재 ${ls.all}가지 가운데 혼자 이어 본 것 ${ls.solo} · 아직 못 이은 것 ${left}${ls.slip ? ' · 틀린 것이 남은 것 ' + ls.slip : ''}. 못 이은 약재와 틀린 약재가 더 자주, 많이 이어 본 약재일수록 덜 나와.` : '';
  padNote(); padSync();
}
// 처음 화면의 약재 장부: 약군마다 어느 약재를 혼자 이어 봤고 어느 것이 남았는지
const LED = { solo: '혼자 이어 봄', help: '이름표를 보고 이음', open: '깔렸는데 못 이음', slip: '틀리거나 놓침', none: '아직 안 깔림' };
function ovLedger() {
  const ls = ledStat();
  const rows = D.groups.map(g => {
    const st = g.herbs.map(h => ledState(db.it[D.herbs[h].h]));
    return `<div><div class="bh"><b>${esc(g.h)}</b><span class="k">${esc(g.k)}</span><i class="pn">${st.filter(x => x === 'solo').length}/${g.herbs.length}</i></div><div class="bd">${g.herbs.map((h, i) => `<span class="m ld-${st[i]}">${esc(nm(h))}<small>${esc(D.herbs[h].k)}</small></span>`).join('')}</div></div>`;
  }).join('');
  openOv(`<h2>약재 장부 · <span class="em">혼자 이어 본 약재 ${ls.solo}/${ls.all}</span></h2>
    <p>네가 친 판의 기록으로 다음 판의 패를 골라. <b>혼자 이어 본 약재</b>는 이은 횟수가 많을수록 덜 나와(한 번 이으면 반, 세 번이면 넷에 한 번꼴). 며칠 지나 잊을 만하면 보통으로 돌아와. <b>깔렸는데 못 이은 약재</b>, <b>이름표를 보고서야 이은 약재</b>, <b>틀리거나 놓친 약재</b>는 더 자주 나오고, 판마다 그 가운데 몇 장은 짝과 함께 네 손패와 바닥에 놓여.</p>
    <p class="legend">${Object.keys(LED).map(k => `<span class="m ld-${k}">${LED[k]} ${ls[k]}</span>`).join('')}</p>
    <div class="bk led">${rows}</div>
    <p class="fine">「한의카드 플레이 통계」에 쌓인 약령시 화투 기록도 함께 읽어. 기록은 이 브라우저에만 있어.</p>
    <div class="next">${PADV}<span class="keyonly"></span><button class="big" data-act="close">닫기${KA}</button></div>`, { Enter: closeOv, Space: closeOv, Escape: closeOv }, 'ledger');
}

// ---------- 입력 ----------
document.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (card && !card.disabled && G.S && $('ov').hidden) {
    const c = +card.dataset.c; auInit();
    if (card.parentNode.id === 'hand') return pickHand(c);
    if (card.parentNode.id === 'floor') return pickFloor(c);
  }
  const b = e.target.closest('[data-act],[data-taste],[data-book],[data-mode],[data-room],[data-quiz]'); if (!b) return;
  auInit();
  if (b.dataset.quiz !== undefined) { const k = +b.dataset.quiz.slice(1); if (G.quiz && G.ovId === 'quiz') (b.dataset.quiz[0] === 'a' ? G.quiz.pick1 : G.quiz.pick2)(k); return; }
  if (b.dataset.taste !== undefined) { db.taste = +b.dataset.taste; save(); return title(); }
  if (b.dataset.mode !== undefined) { db.mode = +b.dataset.mode === 4 ? 4 : 2; G.first = 0; G.stake = 1; save(); return title(); }
  if (b.dataset.room !== undefined) { db.room = +b.dataset.room; G.stake = 1; save(); return title(); }
  if (b.dataset.book !== undefined) return ovBook(+b.dataset.book);
  const a = b.dataset.act;
  if (a === 'start') {
    if ((!db.seen || !db.seen2 || !db.seen3 || !db.seen4) && $('ov').hidden) {         // 처음이거나 규칙이 늘어난 뒤 처음이면 놀이법을 먼저 보여 준다
      ovHow(!db.seen ? 0 : !db.seen2 ? 1 : !db.seen3 ? 2 : 3); G.ovKeys = { Enter: begin, Space: begin, Escape: closeOv }; $('ovBody').querySelector('[data-act="close"]').dataset.act = 'start'; db.seen = db.seen2 = db.seen3 = db.seen4 = true; save(); padSync();
    } else begin();
  }
  else if (a === 'how') ovHow();
  else if (a === 'book') ovBook(0);
  else if (a === 'ledger') ovLedger();
  else if (a === 'groups') ovGroups();
  else if (a === 'log') logToggle();
  else if (a === 'close') closeOv();
  else if (a === 'swap') { db.aBelow = !db.aBelow; save(); }
  else if (a === 'quiz') { db.quiz = db.quiz === false; save(); $('btnQuiz').textContent = db.quiz !== false ? '문답 켬' : '문답 끔'; }
  else if (a === 'sound') { db.sound = !db.sound; save(); if (db.sound) { SFX.slap(); VO.wake(); } else VO.stop(); $('btnSound').textContent = db.sound ? '소리 켬' : '소리 끔'; }
  else if (a === 'voice') { db.voice = !db.voice; save(); if (db.voice) { auInit(); VO.hello(); } else VO.stop(); $('btnVoice').textContent = db.voice ? '추임새 켬' : '추임새 끔'; }
  else if (a === 'buzz') { db.buzz = !db.buzz; if (!db.buzz) GR.stop(); save(); feel('slap'); $('btnBuzz').textContent = db.buzz ? '진동 켬' : '진동 끔'; }
  else if (a === 'dual') DS.go();
  else if (a === 'put') { if (myTurn() && (G.S.phase === 'flip' || G.sel !== null)) pickFloor(null); }
  else if (a === 'help') useHelp();
  else if (a === 'shake') {
    if (!myTurn() || G.S.phase !== 'play') return;
    if (!G.shk) { G.shk = new Set(G.sel !== null ? [G.sel] : []); G.sel = null; G.res = ''; G.news = ''; SFX.pick(); render(); } else doShake(null);
  }
  else if (a === 'shakeNo') { G.shk = null; render(); }
  else if (a === 'go') G.go && G.go();
  else if (a === 'stop') G.stop && G.stop();
  else if (a === 'up') { db.room = +b.dataset.to; save(); startRound(); }
  else if (a === 'title') title();
  else if (a === 'quit') title();
});
let tabbed = false;
document.addEventListener('pointerdown', () => { tabbed = false; });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Tab') { tabbed = true; return; }
  if (tabbed && (e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
  if (!$('ov').hidden) { const f = G.ovKeys && G.ovKeys[e.code]; if (f) { e.preventDefault(); auInit(); f(); } return; }
  if (!G.S) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); $('scrTitle').querySelector('[data-act="start"]').click(); } return; }
  if (e.code === 'Escape' && G.shk) { e.preventDefault(); G.shk = null; render(); return; }
  const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
  if (m && myTurn() && G.S.phase === 'play') { const i = (+m[1] + 9) % 10, c = G.S.hands[0][i]; if (c !== undefined) { e.preventDefault(); auInit(); pickHand(c); } }
});

// ---------- 컨트롤러 ----------
// 브라우저가 맞춰 주는 표준 배열을 읽는다: 0 아래 · 1 오른쪽 · 2 왼쪽 · 3 위 · 4 L · 5 R · 8 − · 9 + · 12~15 방향 단추 · 축 0,1 왼쪽 스틱 · 축 3 오른쪽 스틱 위아래.
// 어느 패드든 단추를 자리로 읽는다(닌텐도 자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y. 패드 이름이나 단추에 찍힌 글자는 보지 않는다.
// 처음 화면의 「A · B 바꾸기」(db.aBelow)를 누르면 뒤집는다: 아래가 A · 오른쪽이 B · 왼쪽이 X · 위가 Y.
// 짚은 자리는 줄 단위로 옮긴다(지금 누를 수 있는 단추들을 세로 위치로 묶어 줄을 만든다). 겹쳐 뜨는 창에서는 위아래가 글 넘기기다.
// 고르는 창(고 · 스톱 · 문답)만은 위아래도 짚은 자리를 옮긴다 — 답이 아랫줄에 나오는데 ▼ 가 듣지 않으면 고를 수 없다(2026-12-28).
const PAD = { on: false, name: '', flip: false, blocked: !navigator.getGamepads, old: {}, dir: 0, at: 0, t: 0, key: '', ctx: '', hi: 0, cx: 0, pt: null };
const padKey = el => el.classList.contains('card') ? (el.parentNode.id === 'hand' ? 'h' : 'f') + el.dataset.c : el.id ? '#' + el.id : el.dataset.act ? 'a' + el.dataset.act : el.dataset.taste !== undefined ? 't' + el.dataset.taste : el.dataset.mode !== undefined ? 'm' + el.dataset.mode : el.dataset.room !== undefined ? 'r' + el.dataset.room : el.dataset.book !== undefined ? 'k' + el.dataset.book : el.dataset.quiz !== undefined ? 'q' + el.dataset.quiz : '';
const padNice = id => (String(id).replace(/\s*\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || '컨트롤러').slice(0, 30);
const padMid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; };
function padList() {                                  // 지금 누를 수 있는 단추들(창이 떠 있으면 창 안의 것만)
  const root = !$('ov').hidden ? $('ovBody') : G.S ? $('scrGame') : $('scrTitle');
  return Array.from(root.querySelectorAll('button')).filter(b => !b.disabled && b.offsetParent !== null);
}
function padRows(list) {
  const rows = [];
  list.map(e => Object.assign(padMid(e), { e })).sort((a, b) => a.y - b.y).forEach(o => {
    const row = rows[rows.length - 1];
    if (row && Math.abs(o.y - row.y) < Math.min(o.h, row.h) * .5) row.it.push(o); else rows.push({ y: o.y, h: o.h, it: [o] });
  });
  rows.forEach(r => r.it.sort((a, b) => a.x - b.x));
  return rows;
}
const padNear = (list, pt) => list.reduce((a, b) => { const p = padMid(a), q = padMid(b); return Math.hypot(q.x - pt.x, q.y - pt.y) < Math.hypot(p.x - pt.x, p.y - pt.y) ? b : a; });
// 상황이 바뀌었을 때 짚을 자리: 손패를 고를 때는 손패, 바닥 패를 짚을 때는 방금 있던 자리에서 가장 가까운 바닥 패
function padDefault(list) {
  const q = sel => list.find(e => e.matches(sel)) || null;
  if (!$('ov').hidden) return G.ovId === 'go' || G.ovId === 'quiz' ? null : q('.big') || list[0] || null;      // 고 · 스톱과 문답은 미리 짚어 두지 않는다(잘못 눌러 정해지지 않게)
  if (!G.S) return q('[data-act="start"]');
  if (PAD.ctx[0] === 'f') { const fl = list.filter(e => e.parentNode.id === 'floor'); return fl.length ? (PAD.pt ? padNear(fl, PAD.pt) : fl[0]) : q('#btnPut'); }
  if (PAD.ctx[0] === 'h') { const hd = list.filter(e => e.parentNode.id === 'hand'); return hd[Math.min(PAD.hi, hd.length - 1)] || null; }
  return null;                                        // 너구리 차례에는 짚을 패가 없다
}
function padShow() {
  document.querySelectorAll('.padc').forEach(e => e.classList.remove('padc'));
  if (!PAD.on || !PAD.key) return null;
  const el = padList().find(e => padKey(e) === PAD.key) || null;
  if (el) el.classList.add('padc');
  return el;
}
function padSet(el, keepX) {
  PAD.key = el ? padKey(el) : '';
  const on = padShow(); if (!on) return;
  const m = padMid(on); PAD.pt = { x: m.x, y: m.y }; if (!keepX) PAD.cx = m.x;
  if (on.parentNode.id === 'hand') PAD.hi = Array.prototype.indexOf.call(on.parentNode.children, on);
  const box = on.closest('#floor,#scrTitle');           // 가려진 자리에 있으면 그 칸만 굴려서 보이게 한다
  if (box) { const a = on.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.top < b.top) box.scrollTop -= b.top - a.top + 8; else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8; }
}
// 다시 그린 뒤 · 창을 여닫은 뒤에 부른다
function padSync() {
  if (!PAD.on) return;
  const S = G.S, list = padList();
  const ctx = !$('ov').hidden ? 'o' + G.ovId : !S ? 't' : !myTurn() ? 'w' : S.phase === 'flip' ? 'fx' + S.flip : G.sel !== null ? 'f' + G.sel : 'h';
  let el = list.find(e => padKey(e) === PAD.key) || null;
  const moved = ctx !== PAD.ctx; PAD.ctx = ctx;
  if (moved || !el) el = padDefault(list);
  padSet(el);
}
const padPick = () => !$('ov').hidden && (G.ovId === 'go' || G.ovId === 'quiz');      // 고르는 창
function padSee(el) {                                 // 창 안에서 옮겨 간 자리가 가려져 있으면 창을 굴려 보이게 한다
  const box = $('ovBody'), a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (a.top < b.top) box.scrollTop -= b.top - a.top + 8; else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom + 8;
}
// 옮겼으면 true
function padMove(d) {                                 // 1 왼쪽 · 2 오른쪽 · 3 위 · 4 아래
  const list = padList(); if (!list.length) return false;
  const ov = !$('ov').hidden, cur = list.find(e => padKey(e) === PAD.key);
  if (!cur) {                                         // 아직 짚은 데가 없다
    let to = padDefault(list);
    if (!to) { const big = ov ? list.filter(e => e.classList.contains('big')) : [], from = big.length ? big : list; to = d === 2 ? from[from.length - 1] : from[0]; }      // 고르는 창: ▶ 는 맨 오른쪽 답, 나머지 방향은 맨 왼쪽 답(「건너뛰기」로 튀지 않게)
    padSet(to); if (ov) padSee(to);
    return true;
  }
  const rows = padRows(list), ri = rows.findIndex(r => r.it.some(o => o.e === cur)), row = rows[ri], ci = row.it.findIndex(o => o.e === cur);
  let to = null, keepX = false;
  if (d < 3) {                                        // 패의 줄은 끝에서 반대쪽 끝으로 넘어간다(손패 열 장을 덜 누르고 다니게). 단추 줄은 끝에서 멈춘다
    const k = ci + (d === 1 ? -1 : 1); const o = row.it[k] || (cur.classList.contains('card') ? row.it[(k + row.it.length) % row.it.length] : null);
    to = o && o.e;
    if (!to && ov) { const nr = rows[ri + (d === 1 ? -1 : 1)]; if (nr) to = (d === 1 ? nr.it[nr.it.length - 1] : nr.it[0]).e; }      // 창 안에서는 줄 끝에서 ◀▶ 로 윗줄 · 아랫줄 단추에 넘어간다(문답의 「건너뛰기」)
  } else {
    const nr = rows[ri + (d === 3 ? -1 : 1)];
    if (nr) { to = nr.it.reduce((a, b) => Math.abs(b.x - PAD.cx) < Math.abs(a.x - PAD.cx) ? b : a).e; keepX = true; }      // 위아래로 갈 때는 처음 있던 세로줄을 기억한다
  }
  if (!to || to === cur) return false;
  padSet(to, keepX); if (ov) padSee(to);
  return true;
}
function padRead() {
  let list;
  try { list = navigator.getGamepads(); } catch (e) { PAD.blocked = true; padNote(); return null; }
  const o = { n: 0, b: {}, x: 0, y: 0, ry: 0, name: '', flip: false }, flip = !!db.aBelow;
  for (const p of Array.from(list || [])) {
    if (!p || p.connected === false || !p.buttons) continue;
    const dn = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .55));
    const set = (k, v) => { if (v) o.b[k] = true; };
    set('ok', dn(flip ? 0 : 1)); set('back', dn(flip ? 1 : 0)); set('put', dn(flip ? 2 : 3)); set('help', dn(flip ? 3 : 2));
    set('l', dn(4)); set('r', dn(5)); set('minus', dn(8)); set('plus', dn(9)); set('up', dn(12)); set('down', dn(13)); set('left', dn(14)); set('right', dn(15));
    const ax = p.axes || [], big = (v, w) => Math.abs(v || 0) > Math.abs(w) ? v : w;
    o.x = big(ax[0], o.x); o.y = big(ax[1], o.y); o.ry = big(ax[3], o.ry);
    if (!o.n++) { o.name = p.id; o.flip = flip; }
  }
  return o.n ? o : null;
}
function padNote() {
  const el = $('padNote'); if (!el) return;
  if (PAD.blocked) el.textContent = '이 브라우저에서는 컨트롤러 입력을 읽을 수 없어.';
  else if (!PAD.on) el.textContent = '컨트롤러를 쓰려면 연결한 뒤 아무 단추나 눌러.';
  else el.innerHTML = `컨트롤러 <b>${esc(padNice(PAD.name))}</b> · 방향 단추나 스틱으로 옮기고 <b>A</b> 고르기 · <b>B</b> 물리기 · <b>X</b> 짝 없음 · <b>Y</b> 이름표 보기 · <b>+</b> 족보 · <b>−</b> 놀이법<br>단추는 닌텐도 자리로 읽어. 지금은 <b>${PAD.flip ? '아래쪽' : '오른쪽'}</b> 단추가 A, <b>${PAD.flip ? '오른쪽' : '아래쪽'}</b>이 B. ${PAD.flip ? '닌텐도 자리로 돌아가려면' : '아래쪽 단추로 정하고 싶으면'} 「A · B 바꾸기」를 눌러.`;
}
function padPress() { const el = padShow(); if (el) el.click(); }
// 첫 화면(cards/)이 이 게임을 제 머리줄 아래에 띄우면 그 틀로 말을 주고받는다(../kit/pad.js 의 stepBack · asking 과 같은 약속).
// padBack: 지금 B 로 되돌릴 일(창 닫기 · 고른 패 물리기). 없으면 null 이고, 그때 B 는 첫 화면으로 나가는 단추다
const padFrame = window.frameElement;
const padBack = () => !$('ov').hidden ? G.ovKeys && G.ovKeys.Escape : G.shk && myTurn() ? () => { G.shk = null; render(); } : G.sel !== null && myTurn() ? () => pickHand(G.sel) : null;
if (padFrame) padFrame.stepBack = () => !!padBack();
function padEsc() { const f = G.ovKeys && G.ovKeys.Escape; if (f) { auInit(); f(); } }
// 한 번 읽고 움직인다. t 는 지금 시각(ms)
function padStep(t) {
  const o = padRead();
  if (!o) { if (PAD.on) { PAD.on = false; PAD.name = ''; document.body.classList.remove('padon'); padShow(); padNote(); } PAD.old = {}; PAD.dir = 0; return; }
  const dt = Math.min(50, Math.max(0, t - PAD.t)); PAD.t = t;
  const dir = o.b.left ? 1 : o.b.right ? 2 : o.b.up ? 3 : o.b.down ? 4 : Math.max(Math.abs(o.x), Math.abs(o.y)) < .5 ? 0 : Math.abs(o.x) > Math.abs(o.y) ? (o.x < 0 ? 1 : 2) : (o.y < 0 ? 3 : 4);
  if (!PAD.on || o.name !== PAD.name || o.flip !== PAD.flip) {
    const first = !PAD.on;
    PAD.on = true; PAD.name = o.name; PAD.flip = o.flip; document.body.classList.add('padon'); padNote();
    if (first) { PAD.ctx = ''; padSync(); PAD.old = o.b; PAD.dir = dir; PAD.at = t + 380; return; }      // 처음 잡힐 때 눌려 있던 단추는 누른 것으로 치지 않는다
  }
  if (padFrame && padFrame.asking) { PAD.old = o.b; PAD.dir = dir; PAD.at = t + 380; return; }      // 첫 화면이 그만둘지 묻는 동안의 단추는 그 창의 것이다
  const prev = PAD.old, just = k => !!o.b[k] && !prev[k];
  const step = !!dir && (dir !== PAD.dir || t >= PAD.at);
  if (step) PAD.at = t + (dir === PAD.dir ? 170 : 380);
  PAD.old = o.b; PAD.dir = dir;
  if (!$('ov').hidden) {
    if (padPick() && dir >= 3) { if (step && !padMove(dir)) $('ovBody').scrollTop += dir === 3 ? -60 : 60; }      // 고르는 창: ▲▼ 도 짚은 자리를 옮긴다. 더 갈 줄이 없을 때만 창을 굴린다
    else { const vy = dir === 3 ? -1 : dir === 4 ? 1 : Math.abs(o.ry) > .3 ? o.ry : 0; if (vy) $('ovBody').scrollTop += vy * (dt * .9 + (step ? 60 : 0)); }
    const turn = step && dir < 3 ? dir : just('l') ? 1 : just('r') ? 2 : 0;
    if (turn && G.ovId === 'book') ovBook((G.ovTab + (turn === 1 ? 2 : 1)) % 3);
    else if (step && dir < 3) padMove(dir);
    if (just('ok')) padPress();
    else if (just('back') || just('minus') || (just('plus') && (G.ovId === 'groups' || G.ovId === 'book'))) padEsc();
    return;
  }
  if (step) padMove(dir);
  if (just('ok')) padPress();
  else if (!G.S) { if (just('plus')) ovBook(0); else if (just('minus')) ovHow(); }
  else if (just('back')) { const f = padBack(); if (f) f(); }
  else if (just('put')) { if (!$('btnPut').disabled) $('btnPut').click(); }
  else if (just('help')) { if (!$('btnHelp').disabled) $('btnHelp').click(); }
  else if (just('plus')) ovGroups();
  else if (just('minus')) ovHow();
}
function padLoop(t) { if (PAD.blocked) return; try { padStep(t); } catch (e) { console.error(e); } requestAnimationFrame(padLoop); }

// ---------- 시작 ----------
function boot(d) {
  load(d); DS.init({ audio: () => AU.ctx }); VO.init({ dir: '../kit/voice/', ctx: () => AU.ctx, on: () => db.sound && db.voice, dry: FAST }); title();
  ST.all().then(rows => { if (absorb(rows) && !G.S) title(); });      // 플레이 통계에 쌓인 기록을 장부에 더한다(저장 자리가 막힌 곳에서는 빈 목록이 온다)
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ db }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
if (!PAD.blocked && !FAST) requestAnimationFrame(padLoop);       // 검사할 때는 검사가 한 걸음씩 부른다
window.__yk = { G, YK, D, WHO, cardHtml, db: () => db, need, absorb, ledStat, ovEnd, PAD, padStep, AU, SFX, FEEL, FLIP_AT, auLoad, render, advance, closeOv, begin, quizText };          // 검사용 창구
})();
