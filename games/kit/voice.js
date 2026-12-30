/* 추임새(VO) — 맞고 둘(hwatu · matgo)에서 사람이 외치는 말. 「원고!」 「뻑이요!」 「얼씨구!」
   · 내 목소리는 판이 시작될 때 하나를 뽑아 그 판이 끝날 때까지 쓴다. 열두 목소리를 섞어 한 바퀴 다 돌 때까지 같은 목소리가 다시 안 나오고, 마주 앉은 상대의 목소리는 뺀다.
   · 상대의 목소리는 사람마다 정해져 있다(CAST).
   · 녹음은 voice/<목소리><녹음>.js 에 따로 있다(하나에 0.55 MB). 그 판에 앉은 사람의 것만 받는다. 못 받았으면 그 말만 조용히 넘어간다.
   · 한 번에 한 사람만 외친다. 새 일이 생기면 앞의 말을 줄여 끊고(say), 이어지는 말은 앞의 말이 끝난 뒤에 한다(then).
   목소리: A 맞고 아가씨 · L 발랄한 아가씨 · C 시장 아주머니 · J 시골 할머니 · B 걸걸한 아저씨 · D 까부는 총각 · E 시골 영감 · H 호랑이 대감 · F 양반집 부인 · G 여우 마님 · I 아나운서 · K 꼬마 도깨비 */
(function (root) {
  'use strict';
  const VO = root.VO = {};
  // 상대마다의 목소리: 두꺼비 영감 · 까치 서방 · 자라 부인 · 여우 마님 · 호랑이 대감(학설 맞고) / 너구리 거간 · 여우 거간 · 오소리 거간(약령시 화투)
  VO.CAST = { toad: 'E', magpie: 'D', turtle: 'F', fox: 'G', tiger: 'H', nuguri: 'B', yeou: 'G', osori: 'E' };
  // 일 → 외칠 말. 여럿이면 그 판에서 덜 한 말부터 고른다. 여기 없는 이름은 그 이름의 말 하나(stop · jjok · eat · mission …)
  VO.SAY = {
    open: ['first', 'deal'], ppuk: ['ppuk', 'ssat', 'ssane', 'ppuk1'], ttadak: ['ttadak', 'ttadak2'], sweep: ['sweep', 'sweep2'], rob: ['rob', 'rob2'],
    shake: ['shake', 'shake2'], bomb: ['bomb', 'bomb2'], win: ['win', 'win2'], good: ['good', 'eol'],
  };
  const ALL = Array.from('ABCDEFGHIJKL'), KEY = 'chuimsae.v1';
  const LAG = .12, GAP = .09, VOL = .95, LATE = 4000;          // 패 소리보다 이만큼(초) 늦게 · 이어지는 말 사이 · 크기 · 이보다(ms) 밀린 말은 버린다
  const REST = { oops: 9000, good: 4000 };                     // 잦으면 시끄러운 말은 이만큼 쉰다
  let cfg = { dir: '', ctx: () => null, on: () => false, dry: false };
  const PK = {}, asked = {}, BUF = {};
  let foes = [], next = '', used = {}, last = {}, now = null, pend = false, line = [], tok = 0, tm = 0, mem = [];
  const rnd = a => a[Math.floor(Math.random() * a.length)], tell = (what, c, o) => { if (root.__vo) root.__vo.push(Object.assign({ do: what }, c, o)); };      // __vo 는 검사가 읽는 기록

  // ---------- 꾸러미 받기 ----------
  VO.pack = (k, m) => { PK[k] = m; };
  function load(k) {
    if (!k || cfg.dry || !cfg.on() || PK[k] || asked[k]) return;
    const s = root.document.createElement('script'); asked[k] = 1; s.async = true; s.src = cfg.dir + k + '.js';
    s.onload = () => s.remove(); s.onerror = () => { delete asked[k]; s.remove(); };      // 못 받았으면 다음 판에 다시
    root.document.head.appendChild(s);
  }
  // 섞은 열두 목소리를 앞에서부터 하나씩 꺼낸다. 남은 것이 모두 상대의 목소리면 새로 섞는다
  const bag = () => { try { const b = JSON.parse(root.localStorage.getItem(KEY)); return Array.isArray(b) ? b.filter(v => ALL.includes(v)) : mem; } catch (e) { return mem; } };
  const keep = b => { mem = b; try { root.localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) { /* 저장이 막힌 창에서는 이 창에서만 */ } };
  const mix = () => { const a = ALL.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function draw() {
    const no = foes.map(f => VO.CAST[f]); let b = bag(), i = b.findIndex(v => !no.includes(v));
    if (i < 0) { b = mix(); i = b.findIndex(v => !no.includes(v) && v !== (VO.me || '')[0]); }
    const v = b.splice(i, 1)[0]; keep(b); return v + rnd('12');
  }
  // 자리에 앉은 상대(차례대로). 그 녹음과 다음 판에 쓸 내 목소리를 미리 받아 둔다
  VO.seat = list => {
    foes = list.slice(); foes.forEach(f => load(VO.CAST[f] + '1'));
    if (next && foes.some(f => VO.CAST[f] === next[0])) { keep([next[0]].concat(bag())); next = ''; }
    if (!next) next = draw(); load(next);
  };
  // 판이 시작된다: 내 목소리를 정한다. 다음 판 것은 조금 있다가 받는다
  VO.round = list => {
    VO.stop(); VO.seat(list); VO.me = next; next = ''; used = {}; last = {}; tell('round', { k: VO.me, foes: foes.slice() });
    const on = foes.map(f => VO.CAST[f] + '1').concat(VO.me); Object.keys(BUF).forEach(x => { if (!on.includes(x.split('/')[0])) delete BUF[x]; });
    clearTimeout(tm); if (!cfg.dry) tm = setTimeout(() => VO.seat(foes), 5000);
  };

  // ---------- 고르기 ----------
  // who 0 은 나, 1 부터는 앉은 차례대로 상대. o.n 몇 번째 고 · o.p 외칠 몫(0 ~ 1)
  function choose(who, what, o) {
    if (!cfg.on() || (o.p !== undefined && Math.random() >= o.p)) return null;
    const k = who ? VO.CAST[foes[who - 1]] && VO.CAST[foes[who - 1]] + '1' : VO.me, t = Date.now(), u = used[who] || (used[who] = {}); if (!k) return null;
    if (REST[what] && t - (last[what] || 0) < REST[what]) return null; last[what] = t;
    let ids = VO.SAY[what] || [what]; if (what === 'go') ids = o.n > 5 || (!u.nogo && Math.random() < .2) ? ['nogo'] : ['go' + (o.n || 1)];      // 「못 먹어도 고!」는 한 판에 한 번쯤
    const least = Math.min(...ids.map(i => u[i] || 0)), id = rnd(ids.filter(i => (u[i] || 0) === least)); u[id] = (u[id] || 0) + 1;
    return { who, k, id, what };
  }

  // ---------- 외치기 ----------
  const clip = (A, c, ok) => {                                  // 꾸러미의 글자를 소리로. 그 판에서 한 번 푼 것은 둔다
    const key = c.k + '/' + c.id, m = PK[c.k]; if (BUF[key]) return ok(BUF[key]); if (!m || !m[c.id]) return ok(null);
    let done = false; const end = b => { if (done) return; done = true; if (b) { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .02) i++; b.lead = i < d.length ? Math.max(0, i / b.sampleRate - .012) : 0; BUF[key] = b; } ok(b || null); };      // lead: 풀 때 앞에 붙는 빈 자리(브라우저마다 다르다)
    try { const s = root.atob(m[c.id]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const p = A.decodeAudioData(u.buffer, end, () => end(null)); if (p && p.catch) p.catch(() => end(null)); } catch (e) { end(null); }
  };
  function hush(A, at) {                                        // 하던 말을 at 에 맞춰 줄여 끊는다
    const n = now; now = null; if (!n) return; n.s.onended = null;
    if (n.at > A.currentTime - .03) { n.g.disconnect(); return; }                          // 아직 입을 떼기 전이면 없던 일로
    try { const t = Math.max(A.currentTime, at - .05); n.g.gain.setValueAtTime(VOL, t); n.g.gain.linearRampToValueAtTime(.0001, t + .06); n.s.stop(t + .07); } catch (e) { /* 이미 끝난 소리 */ }
  }
  const after = () => { while (line.length) { const x = line.shift(); if (x.by > Date.now()) return play(x.c, GAP); tell('late', x.c); } };
  function play(c, wait) {
    if (cfg.dry) return tell('say', c);
    const my = ++tok, t0 = Date.now() + wait * 1000; pend = true;
    (function go(n) {
      if (my !== tok) return; const A = cfg.ctx(), miss = why => { pend = false; tell('miss', c, { why }); if (!now) after(); };
      if (!A || A.state !== 'running') return n < 6 ? void setTimeout(go, 80, n + 1) : miss('asleep');      // 첫 누름에 소리 장치가 깨는 동안만 기다린다
      clip(A, c, b => {
        if (my !== tok) return; if (!b) return miss('none'); pend = false;
        const s = A.createBufferSource(), g = A.createGain(), at = A.currentTime + Math.max(.01, (t0 - Date.now()) / 1000); s.buffer = b; g.gain.value = VOL; s.connect(g); hush(A, at);
        const side = c.who && foes.length > 1 && A.createStereoPanner ? (c.who - 1) / (foes.length - 1) * .9 - .45 : 0; if (side) { const p = A.createStereoPanner(); p.pan.value = side; g.connect(p); p.connect(A.destination); } else g.connect(A.destination);      // 넷이 칠 때는 앉은 쪽에서 들린다
        now = { s, g, at }; s.onended = () => { if (now && now.s === s) { now = null; after(); } }; s.start(at, b.lead); tell('say', c, { at, dur: b.duration - b.lead });
      });
    })(0);
  }
  VO.say = (who, what, o = {}) => { const c = choose(who, what, o); if (!c) return false; line = []; play(c, LAG); return true; };
  VO.then = (who, what, o = {}) => { const c = choose(who, what, o); if (!c) return false; if (cfg.dry || !(now || pend || line.length)) play(c, LAG); else if (line.length < 3) line.push({ c, by: Date.now() + LATE }); return true; };
  // 여러 말을 차례로: 첫 말은 지금, 나머지는 이어서
  VO.run = (who, list) => list.forEach((w, i) => (i ? VO.then : VO.say)(who, w));
  VO.stop = () => { tok++; line = []; pend = false; const A = cfg.ctx(); if (A && now) hush(A, A.currentTime); now = null; };
  // 켰을 때 들려주는 한마디: 다음 판에 쓸 내 목소리로
  VO.hello = () => { VO.stop(); VO.seat(foes); const k = next, c = { who: 0, k, id: rnd(VO.SAY.good), what: 'good' }, my = tok; if (cfg.dry) return play(c, 0); (function f(n) { if (my !== tok || !cfg.on()) return; if (PK[k]) play(c, 0); else if (n < 40) setTimeout(f, 80, n + 1); })(0); };
  // 판 도중에 소리를 켰을 때: 못 받아 둔 녹음을 받는다
  VO.wake = () => { foes.forEach(f => load(VO.CAST[f] + '1')); load(VO.me); load(next); };
  VO.init = o => { cfg = Object.assign(cfg, o); };
  VO.has = k => !!PK[k];
})(typeof globalThis !== 'undefined' ? globalThis : this);
