/* 쿵덕 사암 — 화면과 박자. 때는 모두 「소리가 귀에 닿는 때」로 센다: 소리 시계 − 소리가 나가는 데 걸리는 시간 − 곡의 첫 박.
   주소 끝에 ?stop=1 을 붙이면 스스로 돌지 않는다(검사가 KD_APP.step(때) 로 한 장면씩 넘긴다). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), STOP = Q.has('stop'), KEY = 'kungdeok.v1';
  const { C, EC, EI } = SCENE, { RX, STAGES, EL, WHO } = CORE, { line, mer, say: SAY } = SAAM, SPEED = { slow: .8, mid: 1, fast: 1.2 };
  const JG = '#1f4e86', SG = '#a8431b', bu = (t = '보') => `<b class="bu">${t}</b>`, sa = (t = '사') => `<b class="sa">${t}</b>`;
  const pp = (w, a, b) => (w.charCodeAt(w.length - 1) - 0xAC00) % 28 > 0 ? a : b, ge = x => x.g > 0 ? '정격' : '승격', nameOf = key => `${mer[key.slice(0, 2)].ko} ${key[2] === '+' ? '정격' : '승격'}`;

  // ---------- 기억 ----------
  const db = Object.assign({ mem: {}, stars: {}, speed: 'mid', sound: true, music: true, speak: true, buzz: true, cal: 0, aBelow: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장이 막힌 창에서는 이 창에서만 */ } };
  const apply = () => { JU.muted = !db.sound; JU.still = !db.buzz; KD.music = db.music; KD.speak = db.speak; };

  // ---------- 떨림 ----------
  Object.assign(JU.FEEL, { kung: [GR.hit(0, .95, { d: 20, lo: .85, pan: -.9 })], deok: [GR.hit(0, .72, { d: 7, lo: .1, snap: 1, pan: .9 })], deong: [GR.hit(0, 1, { d: 24, lo: .9, pan: -.7 }), GR.hit(0, .75, { d: 8, lo: .1, snap: 1, pan: .7 })], dull: [GR.hit(0, .45, { d: 26, lo: 1 })] });

  // ---------- 상태 ----------
  const G = { at: 'title', g: null, id: '', t: 0, t0: 0, lat: 0, auto: false, sched: 0, called: -1, pops: [], orbs: [], hit: { L: -9, R: -9 }, glow: -9, glowCol: '', bar: null, barAt: -9, sick: 0, shown: 0, clean: 0, joy: 0, hold: 0, ov: '', count: 0, frames: 0 };
  let L = null, bg = null, cv = $('cv'), cx = cv.getContext('2d'), dpr = 1, wall = 0;

  // ---------- 시계 ----------
  let off = null;
  const live = () => JU.A && JU.A.ctx.state === 'running' ? JU.A.ctx : null;
  function clock(ms) {                                    // 화면 시계(ms) → 소리 시계(초). 소리 시계는 계단처럼 가므로 어긋남을 고르게 편다
    const c = live(), m = c ? c.currentTime - performance.now() / 1000 : off === null ? 0 : off;
    if (off === null) off = m; else if (Math.abs(m - off) > .06) { G.t0 += m - off; off = m; } else off += (m - off) * .03;
    return ms / 1000 + off;
  }
  const latency = () => { const c = live(); return c ? Math.min(.35, c.outputLatency || c.baseLatency || 0) : 0; };
  const songAt = ms => clock(ms) - G.t0 - G.lat;

  // ---------- 치기 ----------
  function strike(hand, t, auto) {
    if (G.at !== 'play') return; G.hit[hand] = wall; if (G.auto && !auto) { KD.hit(hand, -1); return; }
    const r = G.g.hit(hand, t); JU.feel(r === 'both' ? 'deong' : r === 'wrong' || r === 'stray' ? 'dull' : hand === 'L' ? 'kung' : 'deok'); flush();
  }
  const press = (hand, ms) => strike(hand, G.at === 'play' ? STOP ? G.t : songAt(ms) : 0), when = e => Math.abs(e.timeStamp - performance.now()) < 1000 ? e.timeStamp : performance.now();
  const pop = (ko, han, col, o) => { const p = Object.assign({ ko, han, col, at: wall, dx: 0 }, o); G.pops = G.pops.filter(q => p.dx && q.dx && q.dx !== p.dx); G.pops.push(p); };      // 같은 자리에 겹쳐 뜨지 않게
  function flush() {
    for (const e of G.g.take()) {
      const n = e.note;
      if (e.type === 'right') {
        KD.hit(e.hand, n.el, true, n.big); G.glow = wall; G.glowCol = n.kind === 'L' ? C.buL : n.kind === 'R' ? C.saL : C.gold; const c = G.g.combo;
        if (n.bar.type === 'warm') pop(n.big ? '덩!' : e.hand === 'L' ? '쿵' : '덕', '', n.big ? C.gold : e.hand === 'L' ? C.buL : C.saL, { dx: n.e8 % 2 ? 34 : -34 }); else pop(n.ko, n.han, n.kind === 'L' ? C.buL : n.kind === 'R' ? C.saL : '#fff', { sub: G.auto ? '' : e.fine ? '득기' : '좋다', dx: n.big ? 0 : n.e8 % 2 ? 40 : -40 });
        if (n.bar.type === 'rx' && !n.big) G.orbs.push({ at: wall, el: RX[n.bar.key].e, out: n.kind === 'R', col: n.kind === 'L' ? C.buL : C.saL });
        if (c && c % 25 === 0) KD.cheer('eol');
      } else if (e.type === 'empty') KD.hit(e.hand, -1, false);
      else if (e.type === 'both') { /* 소리는 첫 손에서 이미 덩으로 났다 */ }
      else if (e.type === 'wrong' || e.type === 'stray' || e.type === 'miss') {
        if (e.type !== 'miss') { KD.hit(e.hand, -1, false); KD.off(); } G.glow = wall; G.glowCol = '#e04a34'; pop(e.type === 'miss' ? '놓침' : e.type === 'wrong' ? '반대 손' : '헛침', '', '#ffb09c', { small: true }); const w = why(n, e.type); if (w) tell(w, true);
      } else if (e.type === 'pass') { if (n.fake) pop(n.want.ko, n.want.han, '#fff', { sub: '옳지', dx: n.e8 % 2 ? 40 : -40 }); }
      else if (e.type === 'start') turn(e.bar);
      else if (e.type === 'bar') { if (e.clean && !e.bar.auto) { G.clean++; if (G.clean % 4 === 0 && G.g.combo % 25 > 3) KD.cheer('good'); } else G.clean = 0; if (e.bar.type === 'rx') { db.mem = Object.assign({}, G.g.mem); save(); } }
      else if (e.type === 'over') finish();
    }
    hud();
  }
  // 틀린 까닭 한 줄
  function why(n, how) {
    const b = n.bar; if (b.type === 'warm') return n.kind === 'L' ? `초록은 왼손, ${bu('보')}입니다` : n.kind === 'R' ? `자주는 오른손, ${sa('사')}입니다` : '';
    if (b.type === 'line') { if (how === 'miss' || !n.want) return ''; const w = line[n.el]; return n.org ? `${w.ko}의 주인은 ${n.ko}${pp(n.ko, '이', '가')} 아니라 ${n.want.ko}` : `${EL[n.el]} 자리는 ${n.ko}${pp(n.ko, '이', '가')} 아니라 ${n.want.ko}`; }
    const x = RX[b.key], me = mer[x.m].ko, r = CORE.role(b.key, n.el), rel = { mo: `${me}${pp(me, '을', '를')} 낳는 어미`, gwan: `${me}${pp(me, '을', '를')} 이기는 관`, ja: `${me}${pp(me, '이', '가')} 낳는 자식`, jae: '' }[r];
    if (n.big) return ''; if (n.kind === '-') return `${n.ko}${pp(n.ko, '은', '는')} ${EL[n.el]}${rel ? ', ' + rel : ''}. ${nameOf(b.key)}에는 안 씁니다`;
    return `${n.ko}${pp(n.ko, '은', '는')} ${EL[n.el]}, ${rel}. ${ge(x)}에서는 ${n.kind === 'L' ? bu('보 · 왼손') : sa('사 · 오른손')}`;
  }
  function tell(html, bad) { const s = $('say'); if (!bad && wall < G.hold) { G.after = html; return; } G.after = ''; s.innerHTML = `<span>${html}</span>`; s.classList.toggle('bad', !!bad); if (bad) { G.hold = wall + 2.6; G.after = caption(G.bar); } }
  function caption(b) {
    if (!b) return ''; if (b.type === 'warm') return { L: `초록이 동그라미에 들어올 때 왼손으로 쿵. 북돋우는 ${bu()}입니다`, R: `자주가 들어올 때 오른손으로 덕. 덜어 내는 ${sa()}입니다`, jg: '정격은 모두 이 장단입니다. 덕덕 쿵쿵 덩', sg: '승격은 모두 이 장단입니다. 쿵쿵 쉬고 덩 덕덕' }[b.say];
    if (b.type === 'line') return b.fakes ? '줄에 안 맞는 이름이 끼어듭니다. 그것은 치지 않고 보냅니다' : b.hide === 'own' ? '주인을 가렸습니다. 입으로 부르며 칩니다' : b.hide === 'name' ? '이름을 가렸습니다. 입으로 부르며 칩니다' : '대돈 간, 소부 심, 태백 비, 경거 폐, 음곡 신. 아무 손으로나 칩니다';
    const x = RX[b.key], me = mer[x.m].ko, at = `${me}${pp(me, '은', '는')} ${EL[x.e]}`;
    if (b.lv === 0) return x.g > 0 ? `${at}. 바로 앞 ${EL[x.bu]} 자리를 ${bu()}, 두 칸 앞 ${EL[x.sa]} 자리를 ${sa()}` : `${at}. 두 칸 앞 ${EL[x.bu]} 자리를 ${bu()}, 바로 뒤 ${EL[x.sa]} 자리를 ${sa()}`;
    if (b.lv === 1) return `색이 빠졌습니다. 이름을 보고 ${bu()}는 왼손, ${sa()}는 오른손, 나머지는 보냅니다`; if (b.lv === 2) return '이름도 가렸습니다. 입으로 부르며 칩니다'; return '차례가 섞였습니다. 이름을 보고 가릅니다';
  }
  function turn(b) { const k = G.bar && G.bar.key; G.bar = b; if (b.key !== k || b.say) G.barAt = wall; G.sick = b.type === 'rx' ? 1 : 0; const t = caption(b); if (t !== G.cap || wall >= G.hold) tell(t); G.cap = t; }
  const heal = () => { const b = G.bar; if (!b || b.type !== 'rx') return 0; let n = 0; for (const x of b.notes) if (x.kind !== '-' && (x.done === 'fine' || x.done === 'good')) n++; return 1 - n / 5; };

  // ---------- 한 판 ----------
  function begin(id, o = {}) {
    JU.unlock(); shut(); KD.hush(); const g = CORE.Game(id, { seed: o.seed || Date.now() % 1e9, mem: db.mem, speed: SPEED[db.speed] || 1 });
    Object.assign(G, { at: 'play', g, id, auto: !!o.auto, sched: 0, called: -1, pops: [], orbs: [], hit: { L: -9, R: -9 }, bar: null, sick: 0, clean: 0, joy: 0, hold: 0, cap: '', count: 0, after: '', coda: false });
    $('scrTitle').hidden = true; $('scrGame').hidden = false; size(); turn(g.bars[0]); $('hudName').textContent = g.st.name; hud(); if (document.activeElement) document.activeElement.blur();
    const go = () => { if (G.g !== g) return; KD.warm(g.beat); G.lat = latency() + db.cal; G.t0 = clock(performance.now()) + g.beat * 5 + .35 - G.lat; G.ready = true; PD.sync(); }; G.ready = false; G.t = -9;
    if (STOP) { G.ready = true; G.t = -5 * g.beat; } else if (live() || !db.sound) go(); else { let n = 0; const wait = () => { if (live() || n++ > 12) go(); else setTimeout(wait, 60); }; wait(); }
  }
  function advance(t) {
    const g = G.g; if (!G.ready) return; G.t = t; const b = g.beat, c = live();
    if (t < 0) { const k = Math.floor(t / b) + 6; if (k > G.count && k > 0 && k < 6) { G.count = k; pop(['하나', '둘', '셋', '넷', '다섯'][k - 1], '', '#fff', { big: true }); } }
    if (c && !G.precount) { G.precount = g; for (let i = -5; i < 0; i++) KD.play('tak', { t: G.t0 + i * b, g: i === -5 ? .6 : .42, music: true }); KD.play('buk', { t: G.t0 - 5 * b, g: .5, music: true }); }
    if (c && KD.music) while (G.sched < g.bars.length && c.currentTime > G.t0 + g.bars[G.sched].t - .45) { const q = g.bars[G.sched]; KD.bar(G.sched, q.ord || [0, 1, 2, 3, 4], g.combo >= 45 ? 3 : g.combo >= 22 ? 2 : g.combo >= 8 ? 1 : 0, G.t0 + q.t, b, G.sched === g.bars.length - 1); G.sched++; }
    if (c && !G.coda && c.currentTime > G.t0 + g.len - .3) { G.coda = true; const e = G.t0 + g.len; KD.play('jing', { t: e, g: .6 }); KD.play('kung', { t: e, g: .8 }); [0, 4, 7, 12].forEach((n, i) => KD.play('gaya', { n, t: e + i * .05, g: .4 })); }
    const nx = g.bars.find(q => !q.state); if (nx && nx.type === 'rx' && nx.i !== G.called && t > nx.t - b * 1.35) { const pv = g.bars[nx.i - 1]; G.called = nx.i; if (!pv || pv.key !== nx.key) KD.say(nameOf(nx.key)); }
    g.auto = G.auto; if (G.auto) for (const n of g.notes) { if (n.t > t) break; if (!n.done && n.kind !== '-' && n.t > t - .12) { if (n.kind === 'B') { strike('L', n.t, true); strike('R', n.t, true); } else strike(n.kind === 'A' ? (n.e8 % 2 ? 'R' : 'L') : n.kind, n.t, true); } }
    g.tick(t); flush(); if (G.after && wall >= G.hold) tell(G.after);
    const s = heal(); G.sick += (s - G.sick) * .2;
  }
  function hud() { const g = G.g; if (!g) return; const r = g.total - g.shown > 0 ? Math.max(0, g.rate()) : 0; $('gauge').firstElementChild.style.width = (r * 100).toFixed(1) + '%'; $('gauge').classList.toggle('full', r >= CORE.PASS); $('gauge').setAttribute('aria-valuenow', Math.round(r * 100)); $('hudNum').textContent = `${Math.min(g.bars.length, Math.max(1, g.now + 1))} / ${g.bars.length}`; const s = $('hud').querySelector('[data-act="show"]'); s.classList.toggle('on', G.auto); s.firstElementChild.textContent = G.auto ? '내가 칠게' : '대신 쳐 줘'; }
  function pause() { if (G.at !== 'play' || !G.ready) return; G.at = 'pause'; KD.hush(); open('pause', `<h2>멈춤</h2><div class="row"><button class="big" data-act="resume" data-k="resume">이어서<kbd class="keyonly">Space</kbd></button><button class="big calm" data-act="again" data-k="again">처음부터</button><button class="big calm" data-act="home" data-k="home">그만</button></div><p class="note">두 박 앞에서 다시 시작합니다</p>`, true); }
  function resume() {
    shut(); G.at = 'play'; const g = G.g, t = G.t - 2 * g.beat; KD.hush(); G.lat = latency() + db.cal; G.t0 = clock(performance.now()) - G.lat - t; G.t = t; G.sched = Math.max(0, g.bars.findIndex(q => q.t + 5 * g.beat > t)); G.coda = false; if (t < 0) { G.precount = null; G.count = 0; } PD.sync();
  }
  function finish() {
    const g = G.g; G.at = 'end'; if (!g.shown || g.right > g.shown) { const s = g.stars(); if (s > (db.stars[G.id] || 0)) db.stars[G.id] = s; } db.mem = Object.assign({}, g.mem); save(); const stars = g.right ? g.stars() : 0; if (stars) KD.cheer('win2'); setTimeout(() => { if (G.at === 'end' && G.g === g) endCard(stars); }, STOP ? 0 : 900);
  }

  // ---------- 그리기 ----------
  function size() {
    const W = innerWidth, H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    L = SCENE.layout(W, H); const title = G.at === 'title'; if (title) { const m = $('scrTitle').querySelector('.mast').getBoundingClientRect(), s = $('scrTitle').querySelector('.sheet').getBoundingClientRect(), top = m.bottom / L.u + 8, floor = s.top / L.u - 16; L.title = { floor, s: Math.max(.3, Math.min((floor - top) / 214, L.gap / (L.tall ? 88 : 118))) }; }
    const hs = $('say').style; hs.top = L.cap.y * L.u + 'px'; hs.height = L.cap.h * L.u + 'px'; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d'); c.scale(dpr * L.u, dpr * L.u); SCENE.backdrop(c, L, title); SCENE.clear();
  }
  function troupe(t, now) {
    const title = G.at === 'title', g = G.g, b = title ? null : G.bar, beat = title ? .68 : g.beat, bf = (title ? now : t) / beat, ph = bf - Math.floor(bf), slot = ((Math.floor(bf) % 5) + 5) % 5, on = title ? slot : t < 0 || !b ? -1 : t >= g.len ? -2 : (b.ord || [0, 1, 2, 3, 4])[slot], x = b && b.type === 'rx' ? RX[b.key] : null, s = title ? L.title.s : L.s, fl = title ? L.title.floor : L.floor;
    for (const i of [0, 4, 1, 3, 2]) {
      const me = x && x.e === i, m = me ? x.m : line[i].m, hop = on === i || on === -2 ? ph : ph * .999, seen = b && b.notes.some(n => n.el === i && !n.org && n.done), hide = b && !seen && (b.type === 'line' ? b.hide === 'name' || b.fakes > 0 : b.type === 'rx' && b.lv > 1);
      const lit = on === i || on === -2; SCENE.person(cx, { x: L.VW / 2 + (i - 2) * L.gap, y: fl - (lit ? 0 : Math.sin(Math.PI * ph) * 3 * s), s, el: i, han: mer[m].han, ko: mer[m].ko, flag: { han: line[i].han, ko: line[i].ko, hide }, hop: lit ? hop : 0, spin: now * (lit ? 9 : 2) + i, sick: me ? G.sick : 0, how: x ? x.g : 0, lit: lit ? 1 - ph * .6 : 0, tag: x && b.lv === 0 ? i === x.bu ? ['보', C.bu] : i === x.sa ? ['사', C.sa] : me ? ['나', C.ink] : null : null }, now);
    }
  }
  const lookOf = n => { const b = n.bar; if (n.done && n.done !== 'pass') return 'gone'; if (n.big) return 'me'; if (b.type === 'warm') return n.kind === 'L' ? 'bu' : 'sa'; if (n.blank || b.lv === 2 && b.type === 'rx') return n.done ? n.org ? 'seal' : 'faint' : 'blank'; if (n.org) return b.fakes ? 'mark' : 'seal'; if (b.type === 'rx' && b.lv === 0) return n.kind === 'L' ? 'bu' : n.kind === 'R' ? 'sa' : 'faint'; return 'plain'; };
  function plateOf(b) {
    if (b.type === 'warm') return { L: { big: '왼손', small: '쿵 = 보', col: C.bu }, R: { big: '오른손', small: '덕 = 사', col: C.sa }, jg: { big: '정격', small: '장단', col: JG }, sg: { big: '승격', small: '장단', col: SG } }[b.say];
    if (b.type === 'line') return { big: '다섯 이름', small: b.fakes ? '가려 치기' : b.hide === 'own' ? '주인 부르기' : b.hide === 'name' ? '이름 부르기' : '따라 치기', col: JG }; const x = RX[b.key], m = mer[x.m]; return { han: m.han, big: m.ko, small: ge(x), col: x.g > 0 ? JG : SG, of: b.rep ? 3 : 0, n: b.rep };
  }
  const headOf = q => q.type === 'rx' ? [nameOf(q.key), RX[q.key].g > 0 ? JG : SG] : [{ L: '왼손', R: '오른손', jg: '정격 장단', sg: '승격 장단' }[q.say], plateOf(q).col];
  function draw(now) {
    const c = cx; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(dpr * L.u, 0, 0, dpr * L.u, 0, 0); G.frames++;
    if (G.at === 'title') { troupe(0, now); return; } const g = G.g, t = G.t, beat = g.beat, ln = L.lane, mid = ln.y + ln.h / 2, px = dpr * L.u; G.joy += ((g.combo >= 45 ? 1 : 0) - G.joy) * .06; if (G.joy > .02) SCENE.petals(c, L, now, G.joy); troupe(t, now);
    // 띠
    const beats = [], b0 = Math.floor((t - 2 * beat) / beat), span = Math.ceil(L.VW / ln.beat) + 3; for (let i = b0; i < b0 + span; i++) { if (i < 0 || i > g.bars.length * 5) continue; const q = g.bars[Math.floor(i / 5)], lv = q && q.lv; beats.push({ dt: i - t / beat, bar: i % 5 === 0, el: q && q.type !== 'warm' && (q.type === 'line' ? true : lv < 2) ? (q.ord || [0, 1, 2, 3, 4])[i % 5] : -1 }); }
    const ph = ((t / beat) % 1 + 1) % 1; SCENE.strip(c, L, { beats, pulse: 1 - ph, glow: Math.max(0, 1 - (now - G.glow) / .22) * .75, glowCol: G.glowCol });
    if (!L.tall) for (let i = 1; i < g.bars.length; i++) { const q = g.bars[i], dt = (q.t - t) / beat; if (dt < -2 || dt > span) continue; const p = g.bars[i - 1]; if (q.type === 'rx' ? q.key !== p.key : q.say !== p.say) SCENE.post(c, L, dt, ...headOf(q)); }
    for (let i = g.notes.length - 1; i >= 0; i--) { const n = g.notes[i], x = ln.x + (n.t - t) / beat * ln.beat; if (x > L.VW + 60) continue; if (x < -60) break; if (n.done === 'fine' || n.done === 'good') continue; const look = lookOf(n), org = n.org || n.big; c.globalAlpha = n.done ? .62 : 1; SCENE.put(c, SCENE.chip(look, look === 'blank' ? (n.org ? 'q' : '') : n.ko, look === 'blank' ? '' : look === 'bu' && n.bar.type === 'warm' ? '補' : look === 'sa' && n.bar.type === 'warm' ? '瀉' : n.han, org || look === 'blank' ? n.el : 0, ln.r, px), x, mid); }
    const cur = plateOf(G.bar), nb = G.bar && g.bars[G.bar.i + 1]; if (L.tall && nb && (nb.type === 'rx' ? nb.key !== G.bar.key : nb.say !== G.bar.say)) { cur.next = '다음 ' + headOf(nb)[0]; cur.nextCol = headOf(nb)[1]; }      // 세운 화면에서는 푯말이 다음 처방 깃발을 가려서 푯말 안에 적는다
    c.globalAlpha = 1; SCENE.plate(c, L, Object.assign({ age: now - G.barAt }, cur));
    // 기운: 보는 환자에게 들어가고 사는 환자에게서 나온다
    const s = L.s; G.orbs = G.orbs.filter(o => now - o.at < .42); for (const o of G.orbs) { let k = (now - o.at) / .42; if (o.out) k = 1 - k; const x0 = ln.x, y0 = mid, x1 = L.VW / 2 + (o.el - 2) * L.gap, y1 = L.floor - 58 * s, X = SCENE.mix(x0, x1, k), Y = SCENE.mix(y0, y1, k) - Math.sin(Math.PI * k) * 46; c.beginPath(); c.arc(X, Y, 10, 0, 7); c.fillStyle = o.col; c.fill(); c.lineWidth = 3; c.strokeStyle = C.ink; c.stroke(); }
    SCENE.janggu(c, L, { L: now - G.hit.L, R: now - G.hit.R }, { keyL: PD.on ? '← · L' : touch ? '' : 'F', keyR: PD.on ? 'A · R' : touch ? '' : 'J' });
    if (g.combo > 4) { const y = L.jg.y, w = L.jg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = `400 ${L.tall ? 44 : 54}px ${SCENE.KO}`; c.lineWidth = 9; c.strokeStyle = C.ink; const k = 1 + Math.max(0, .18 - (now - G.glow)) * .9; c.save(); c.translate(w.x, y - 4); c.scale(k, k); c.strokeText(g.combo, 0, 0); c.fillStyle = '#fff'; c.fillText(g.combo, 0, 0); c.restore(); }
    // 튀어나오는 이름
    G.pops = G.pops.filter(p => now - p.at < .8); for (const p of G.pops) { const a = now - p.at, k = 1 - Math.pow(1 - Math.min(1, a / .3), 3), y = ln.y - 14 - k * 34, z = 1.25 - .25 * k; c.save(); c.globalAlpha = a > .55 ? 1 - (a - .55) / .25 : 1; c.translate(ln.x + p.dx * (L.tall ? .8 : 1), y); c.scale(z, z); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = C.ink; c.font = `400 ${p.small ? 27 : (L.tall ? 29 : 34) * (p.big ? 1.6 : 1)}px ${SCENE.KO}`; c.lineWidth = 8; c.strokeText(p.ko, 0, 0); c.fillStyle = p.col; c.fillText(p.ko, 0, 0); if (p.han) { c.font = `900 17px ${SCENE.HAN}`; c.lineWidth = 6; c.strokeText(p.han, 0, -27); c.fillStyle = '#fff'; c.fillText(p.han, 0, -27); } c.restore(); }
  }

  // ---------- 창 ----------
  function open(id, html, slim) { G.ov = id; const b = $('ovBox'); b.innerHTML = html; b.classList.toggle('slim', !!slim); $('ov').hidden = false; b.scrollTop = 0; PD.sync(); }
  function shut() { G.ov = ''; $('ov').hidden = true; if (tap) { clearInterval(tap.timer); tap = null; } PD.sync(); }
  const cell = (top, big, low, cls = '', eg = '') => `<div class="cell ${cls}"><small>${top}</small><u>${big}</u><small>${low}</small><b>${eg}</b></div>`;
  // 장단 그림: 넷째 줄은 폐 처방일 때의 이름
  const egOf = (key, el) => el < 0 ? '' : `${EL[el]} ${line[el].ko} ${mer.LU.pts[el].ko}`;
  const STRIP = { jg: [['두 칸 앞', '덕덕', '관을 사', 'sa', egOf('LU+', 1)], ['바로 앞', '쿵쿵', '어미를 보', 'bu', egOf('LU+', 2)], ['나', '덩', '내 장부', 'me', `${EL[3]} 폐`], ['바로 뒤', '쉼', '', 'no'], ['두 칸 뒤', '쉼', '', 'no']], sg: [['두 칸 앞', '쿵쿵', '관을 보', 'bu', egOf('LU-', 1)], ['바로 앞', '쉼', '', 'no'], ['나', '덩', '내 장부', 'me', `${EL[3]} 폐`], ['바로 뒤', '덕덕', '자식을 사', 'sa', egOf('LU-', 4)], ['두 칸 뒤', '쉼', '', 'no']] };
  const strip = k => `<div class="strip">${STRIP[k].map(a => cell(...a)).join('')}</div>`, flags = () => `<div class="strip">${line.map((w, i) => `<div class="cell flag" style="--bg:${EC[i]};--fg:${EI[i]}"><small>${EL[i]}</small><u>${w.ko}</u><span class="han">${w.han}</span><small>주인 ${mer[w.m].ko}</small></div>`).join('')}</div>`;
  const hands = () => `<div class="keysline"><div class="l"><strong>쿵 = 보(補)</strong>북돋우기 · 왼손<br>자판 F · 컨트롤러 방향 단추, L · 화면 왼쪽</div><div class="r"><strong>덕 = 사(瀉)</strong>덜어 내기 · 오른손<br>자판 J · 컨트롤러 A B X Y, R · 화면 오른쪽</div></div>`;
  const CARD = {
    warm: () => `<h2>왼손은 보, 오른손은 사</h2>${hands()}<p>흘러오는 음이 동그라미에 들어올 때 칩니다.</p>`,
    line: () => `<h2>외울 이름은 다섯</h2>${flags()}<p>이름과 주인이 번갈아 옵니다. 아무 손으로나 치면 됩니다.<br>뒤쪽에서는 엉뚱한 이름이 끼어듭니다. 그것만 치지 않고 보냅니다.</p>`,
    jg: () => `<h2>정격은 모두 한 장단</h2>${strip('jg')}<p>虛하면 나를 낳는 어미를 보하고, 나를 이기는 관을 사합니다.<br>다섯 이름은 빙빙 돕니다. 어미는 늘 바로 앞, 관은 늘 두 칸 앞입니다.</p><p class="note">세 번씩 칩니다. 색을 보고, 이름만 보고, 이름도 가리고. 맨 아랫줄은 폐 정격입니다.</p>`,
    sg: () => `<h2>승격도 모두 한 장단</h2>${strip('sg')}<p>實하면 나를 이기는 관을 보하고, 내가 낳는 자식을 사합니다.<br>다섯 이름은 빙빙 돕니다. 관은 늘 두 칸 앞, 자식은 늘 바로 뒤입니다.</p><p class="note">세 번씩 칩니다. 색을 보고, 이름만 보고, 이름도 가리고. 맨 아랫줄은 폐 승격입니다.</p>`,
    mix: () => `<h2>열두 처방 섞어 치기</h2>${strip('jg')}${strip('sg')}<p>위가 정격, 아래가 승격입니다. 처방이 섞여 나오고, 뒤쪽에서는 이름 차례까지 섞입니다.</p>`,
  };
  function card(id) { JU.unlock(); G.pick = id; open('card', `${CARD[id]()}<div class="row"><button class="big" data-act="go" data-k="go">시작<kbd class="keyonly">Space</kbd></button><button class="big calm" data-act="demo" data-k="demo">대신 쳐 줘<kbd class="keyonly">E</kbd></button><button class="big calm" data-act="close" data-k="close">닫기</button></div>`); }
  const how = () => open('how', `<h2>하는 법</h2>${hands()}<p>흘러오는 음이 동그라미에 들어올 때 칩니다. 처방에 드는 네 혈과 내 장부만 치고, 나머지는 보냅니다.</p><p class="note">잘 치면 색이 빠지고, 더 잘 치면 이름도 가려집니다. 틀리면 다음 마디에 색이 돌아옵니다. 소리와 손이 어긋나면 「박자 맞추기」를 한 번 하세요.</p><div class="row"><button class="big" data-act="close" data-k="close">닫기</button></div>`);
  const starHtml = n => [0, 1, 2].map(i => i < n ? '★' : '<i>★</i>').join('');
  function sentence(key) { return SAY[key].map(([w, k]) => k === undefined ? w : `<em class="${k < 2 ? 'bu' : 'sa'}">${w}</em>`).join(''); }
  function endCard(stars) {
    const g = G.g, seen = {}; g.log.forEach(e => { const k = e.key === 'line' ? 'l' + e.el : e.key; seen[k] = (seen[k] || 0) + 1; }); const top = Object.entries(seen).filter(([k]) => k !== 'warm').sort((a, b) => b[1] - a[1]).slice(0, 3), next = STAGES[STAGES.findIndex(s => s.id === G.id) + 1], n = g.total - g.shown;
    const slip = ([k, c]) => { if (k[0] === 'l') { const w = line[+k[1]]; return `<div class="slip"><strong>${EL[+k[1]]} 자리</strong><p class="four">${w.ko} <span class="han">${w.han}</span> · 주인 ${mer[w.m].ko}</p></div>`; } const f = CORE.four(RX[k]); return `<div class="slip"><strong>${nameOf(k)}</strong><p class="four">${bu('보')} ${f.bu.map(p => p.ko).join(' ')} &nbsp;${sa('사')} ${f.sa.map(p => p.ko).join(' ')}</p><p>${sentence(k)}</p></div>`; };
    open('end', `<h2>${n <= 0 ? '다 보여 드렸습니다' : ['조금만 더', '통과했습니다', '좋다, 잘한다', '신명 났다'][stars]}</h2>${n > 0 ? `<div class="sum"><div class="bigstars" aria-label="별 ${stars}개">${starHtml(stars)}</div><div class="score"><span>맞힘 <b>${g.right}</b> / ${n}</span><span>득기 <b>${g.fine}</b></span><span>이어치기 <b>${g.best}</b></span></div></div>` : ''}${top.length ? `<p class="note">자주 틀린 곳</p><div class="slips">${top.map(slip).join('')}</div>` : ''}<div class="row">${stars && next ? `<button class="big" data-act="next" data-k="next">다음 판: ${next.name}</button><button class="big calm" data-act="again" data-k="again">다시</button>` : `<button class="big" data-act="${n <= 0 ? 'mine' : 'again'}" data-k="again">${n <= 0 ? '이제 내가 치기' : '다시'}</button>`}<button class="big calm" data-act="home" data-k="home">처음으로</button></div>`);
  }
  function home() { KD.hush(); shut(); G.at = 'title'; G.g = null; G.auto = false; $('scrGame').hidden = true; $('scrTitle').hidden = false; title(); size(); PD.sync(); }
  const nextStage = () => STAGES.find(s => !db.stars[s.id]) || STAGES[4];
  function title() {
    const nx = nextStage().id, SUB = { warm: '왼손 보, 오른손 사', line: '대돈 소부 태백 경거 음곡', jg: '덕덕 쿵쿵 덩', sg: '쿵쿵 쉬고 덩 덕덕', mix: '정격 · 승격 열둘' }, lamp = k => { const v = db.mem[k] || 0; return `<span class="lamp${v > 3 ? ' max' : ''}" style="--k:${v}" title="${nameOf(k)} ${v}단계">${mer[k.slice(0, 2)].han.slice(-1)}</span>`; };
    $('stages').innerHTML = STAGES.map(s => `<button class="stage${s.id === nx ? ' next' : ''}" data-act="stage" data-id="${s.id}" data-k="st-${s.id}"><h2>${s.name}</h2><p>${SUB[s.id]}</p><span class="stars" aria-label="별 ${db.stars[s.id] || 0}개">${starHtml(db.stars[s.id] || 0)}</span>${s.g ? `<span class="lamps">${WHO.map(m => lamp(m + (s.g > 0 ? '+' : '-'))).join('')}</span>` : s.id === 'mix' ? `<p>다 외운 처방 ${Object.keys(RX).filter(k => db.mem[k] > 3).length} / 12</p>` : ''}</button>`).join('');
    $('segSpeed').innerHTML = [['slow', '느리게'], ['mid', '보통'], ['fast', '빠르게']].map(([k, t]) => `<button data-act="speed" data-id="${k}" data-k="sp-${k}" class="${db.speed === k ? 'on' : ''}" aria-pressed="${db.speed === k}">${t}</button>`).join(''); labels();
  }
  function labels() { for (const [act, on, t] of [['sound', db.sound, '소리'], ['music', db.music, '반주'], ['speak', db.speak, '처방 부르기'], ['buzz', db.buzz, '진동']]) { const b = document.querySelector(`[data-act="${act}"]`); b.textContent = `${t} ${on ? '켬' : '끔'}`; b.classList.toggle('off', !on); } document.querySelector('[data-act="speak"]').hidden = !KD.canSay(); }

  // ---------- 박자 맞추기 ----------
  let tap = null;
  function calibrate() {
    JU.unlock(); open('cal', `<h2>박자 맞추기</h2><p>딱 소리에 맞춰 아무 키나 열 번 누르세요. 소리와 손이 어긋난 만큼 당겨 드립니다.</p><div id="dot">0</div><p class="note" id="calNote">지금 값 ${Math.round(db.cal * 1000)}ms</p><div class="row"><button class="big calm" data-act="calzero" data-k="calzero">0으로</button><button class="big calm" data-act="close" data-k="close">닫기</button></div>`, true);
    const T = tap = { t0: 0, n: 0, list: [], step: .6, done: false }; const start = () => { if (tap !== T) return; if (!live()) { T.wait = (T.wait || 0) + 1; if (T.wait > 20) { $('calNote').textContent = '소리가 켜져 있어야 맞출 수 있습니다'; return; } setTimeout(start, 80); return; } T.t0 = live().currentTime + .5; T.lat = latency(); T.timer = setInterval(() => { const c = live(); if (!c || T.done) return; while (T.t0 + T.n * T.step < c.currentTime + .2) { KD.play('tak', { t: T.t0 + T.n * T.step, g: .8 }); T.n++; } const k = (c.currentTime - T.lat - T.t0) / T.step, d = $('dot'); if (d) d.classList.toggle('on', k > 0 && k % 1 < .2); }, 25); }; start();
  }
  function calTap(ms) {
    const T = tap; if (!T || !T.t0 || T.done) return; const k = (clock(ms) - T.lat - T.t0) / T.step, e = (k - Math.round(k)) * T.step; if (k < -.4) return; T.list.push(e); $('dot').textContent = T.list.length; KD.hit('L', -1, false);
    if (T.list.length >= 10) { T.done = true; const a = T.list.slice(2).sort((p, q) => p - q), m = (a[3] + a[4]) / 2, w = a[6] - a[1]; if (w > .16) { $('calNote').textContent = '고르지 않아서 못 쟀습니다. 한 번 더 해 보세요'; T.list = []; T.done = false; $('dot').textContent = 0; return; } db.cal = Math.max(-.25, Math.min(.25, m)); save(); $('calNote').textContent = `맞췄습니다. 손이 ${Math.abs(Math.round(m * 1000))}ms ${m >= 0 ? '늦어서 그만큼 당깁니다' : '빨라서 그만큼 늦춥니다'}`; }
  }

  // ---------- 누름 ----------
  const flip = k => { db[k] = !db[k]; save(); apply(); labels(); };
  const ACT = {
    stage: b => card(b.dataset.id), go: () => begin(G.pick), demo: () => begin(G.pick, { auto: true }), mine: () => begin(G.id), next: () => { const s = STAGES[STAGES.findIndex(q => q.id === G.id) + 1]; home(); card(s.id); }, again: () => begin(G.id), home, close: shut, how, cal: calibrate, calzero: () => { db.cal = 0; save(); $('calNote').textContent = '0ms 로 되돌렸습니다'; },
    speed: b => { db.speed = b.dataset.id; save(); title(); PD.sync(); }, sound: () => { flip('sound'); JU.unlock(); }, music: () => flip('music'), speak: () => { flip('speak'); if (db.speak) KD.say('폐 정격'); }, buzz: () => { flip('buzz'); JU.feel('deong'); }, dual: () => DS.go(), swap: () => { db.aBelow = !db.aBelow; save(); PD.sync(); },
    show: () => { if (G.at !== 'play') return; G.auto = !G.auto; hud(); }, pause, resume,
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; JU.unlock(); if (!['show', 'cal'].includes(b.dataset.act)) KD.play('tak', { g: .4 }); ACT[b.dataset.act](b); if (e.detail) b.blur(); });
  let touch = matchMedia('(hover: none)').matches;
  cv.addEventListener('pointerdown', e => { JU.unlock(); touch = e.pointerType === 'touch'; if (G.at !== 'play') return; e.preventDefault(); press(e.clientX < innerWidth / 2 ? 'L' : 'R', when(e)); });
  $('ov').addEventListener('pointerdown', e => { if (G.ov === 'cal' && !e.target.closest('button')) calTap(when(e)); });
  const LEFT = ['KeyF', 'KeyD', 'KeyS', 'KeyA', 'ArrowLeft'], RIGHT = ['KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'ArrowRight'];
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; document.body.classList.add('keys'); touch = false; const k = e.code; JU.unlock();
    if (G.at === 'play') { const h = LEFT.includes(k) ? 'L' : RIGHT.includes(k) ? 'R' : ''; if (h) { e.preventDefault(); if (!e.repeat) press(h, when(e)); return; } if (e.repeat) return; if (k === 'Escape' || k === 'KeyP') pause(); else if (k === 'KeyE') ACT.show(); else if (k === 'Space') e.preventDefault(); return; }
    if (e.repeat) return; if (G.ov === 'cal' && !['Escape', 'Tab', 'Enter'].includes(k)) { e.preventDefault(); calTap(when(e)); return; }
    if (k === 'Escape') { if (G.ov === 'pause') resume(); else if (G.ov === 'end') home(); else if (G.ov) shut(); return; }
    if (k === 'KeyE' && G.ov === 'card') { ACT.demo(); return; }
    if (k === 'Space' || k === 'Enter') { const f = document.activeElement; if (f && f.tagName === 'BUTTON' && document.body.classList.contains('keys')) return; e.preventDefault(); if (G.ov) { const b = $('ovBox').querySelector('.big'); if (b) b.click(); } else if (G.at === 'title') card(nextStage().id); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  // 컨트롤러: 창에서는 단추 사이를 옮겨 다니고(PD), 치는 동안에는 왼쪽 단추 모두가 쿵, 오른쪽 단추 모두가 덕이다
  PD.init({
    root: () => G.at === 'play' ? null : !$('ov').hidden ? $('ovBox') : $('scrTitle'), ctx: () => G.at === 'play' ? 'play' : G.ov || 'title', pick: ls => (G.ov ? ls.find(b => b.classList.contains('big')) : ls.find(b => b.classList.contains('next'))) || ls[0] || null, swap: () => db.aBelow, scroll: () => G.ov ? $('ovBox').querySelector('.slips') || $('ovBox') : null, move: () => KD.play('tak', { g: .2, rate: 1.4 }), any: () => JU.unlock(),
    back: () => G.at === 'play' ? PD.wait : G.ov === 'pause' ? resume : G.ov === 'end' ? home : G.ov ? shut : null, on: { plus: () => { if (G.at === 'play') pause(); else if (G.ov === 'pause') resume(); else if (!G.ov) card(nextStage().id); }, minus: () => { if (G.at === 'play') ACT.show(); else if (!G.ov) how(); } },
    note: o => { $('padNote').textContent = o.on ? `컨트롤러 「${o.name}」. 치는 동안에는 왼쪽 단추가 모두 쿵, 오른쪽 단추가 모두 덕입니다` : ''; },
  });
  const PL = [4, 6, 10, 12, 13, 14, 15], PR = [0, 1, 2, 3, 5, 7, 11]; let held = {};
  function pads() {
    if (G.at !== 'play' && G.ov !== 'cal' || !PD.on) { held = null; return; } let ls = []; try { ls = Array.from(navigator.getGamepads() || []).filter(Boolean); } catch (e) { return; } const now = {}, t = performance.now(); let fresh = !held; held = held || {};
    for (const p of ls) for (const [h, set] of [['L', PL], ['R', PR]]) for (const i of set) { const b = p.buttons[i]; if (!b || !(b.pressed || b.value > .4)) continue; const k = p.index + '/' + i; now[k] = 1; if (!fresh && !held[k]) G.ov === 'cal' ? i !== 0 && i !== 1 && calTap(t) : press(h, t); } held = now;
  }
  if (!STOP) setInterval(pads, 4);

  // ---------- 돌리기 ----------
  function frame(ms) { wall = ms / 1000; if (G.at === 'play') { if (PD.held()) pause(); else if (G.ready) advance(songAt(ms)); } draw(wall); }
  const loop = ms => { requestAnimationFrame(loop); if (!document.hidden) frame(performance.now()); };
  apply(); title(); size(); if (KD.canSay && window.speechSynthesis) try { speechSynthesis.addEventListener('voiceschanged', labels); } catch (e) { /* 없는 브라우저 */ }
  DS.init({ audio: () => JU.A && JU.A.ctx }); addEventListener('resize', size);
  if (document.fonts) { const words = [...line, ...SAAM.foreign, ...Object.values(mer), ...Object.values(mer).flatMap(m => m.pts)], ko = words.map(w => w.ko).join('') + '정격승격장단왼오른손쿵덕덩보사나놓침헛반대득기좋다옳지하나둘셋넷다섯이름따라치기가려주인부르기준비 =·0123456789', han = words.map(w => w.han).join('') + EL.join('') + '補瀉'; for (const [f, t] of [['400 30px "Do Hyeon"', ko], ['900 20px "Noto Serif KR"', han]]) document.fonts.load(f, t).then(size).catch(() => {}); document.fonts.addEventListener('loadingdone', () => { SCENE.clear(); if (G.at === 'title') size(); }); }
  const idle = () => { const q = Object.keys(KD.INST).map(k => [k]).concat(KD.MEL.flatMap(n => [['gaya', n], ['namu', n]])); const one = () => { const a = q.shift(); if (!a) return; KD.synth(...a); setTimeout(one, 30); }; setTimeout(one, 700); }; if (!STOP) idle();
  window.KD_APP = { G, db, why, caption, tell, time: () => songAt(performance.now()), card, begin, home, pause, resume, press, frame, endCard, size, layout: () => L, step: (t, blind) => { wall = t + 1000; if (G.at === 'play') advance(t); if (!blind) draw(wall); } };
  if (STOP) { wall = 1000; draw(wall); } else requestAnimationFrame(loop);
})();
