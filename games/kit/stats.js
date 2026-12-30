// games/ 의 게임이 한의카드 「플레이 통계」에 판을 적는 장치.
// 한의카드(cards/index.html 의 journalStore)와 같은 저장 자리(IndexedDB hanui.play.v1 · segments)에 같은 꼴로 쓴다.
// 그래서 한의카드의 통계 화면 · 회상률 · 내보내기가 이 기록을 함께 읽는다. 서버로 보내는 것은 없다.
// 저장 자리를 못 여는 곳(claude.ai 미리 보기 · 저장이 막힌 브라우저)에서는 아무 일도 하지 않는다.
//
//   ST.begin('hwatu', { mode: '맞고', name: '첫째 판' })     판을 연다(첫 기록이 생길 때 저장된다)
//   ST.ask({ right: [[열쇠, 글]], wrong: [[열쇠, 글]], shown: [[열쇠, 글]], hint: 도움을 받았나, q: 물음, a: 낸 답 })
//   ST.show([[열쇠, 글]])                                     답을 보여 줬다(회상률의 기준 시각만 옮긴다)
//   ST.hint('무엇을 봤나')                                    도움을 썼다
//   ST.end('clear' | 'loss' | 'draw' | 'quit', { points })    판을 닫는다
//   ST.open()                                                 그만두면 잃을 것이 있나: 판을 연 뒤에 무엇이든 눌렀고 아직 끝나지 않았다(첫 화면이 묻고 나갈지 여기서 안다)
const ST = (() => {
  const DB = 'hanui.play.v1', VER = 1, STORE = 'segments';      // cards/index.html 과 같아야 한다(cards/check-games.cjs 가 맞대 본다)
  const GAMES = { hwatu: 100, danro: 101, mulle: 102, gogae: 103, geomsu: 104, jaepan: 105, maek: 106, munjigi: 107, jinbeop: 108, guri: 109, mulgil: 110, hwalja: 111, kongpat: 112, calvin: 113, mulkko: 114, sinho: 115, simsa: 116, gongbang: 117, matgo: 118, hwanyak: 119 };      // 한의카드의 게임 번호(0 ~ 7) 뒤에 둔 자리. cards/index.html 의 sideGames 와 같아야 한다
  const IDLE = 90000;                                           // 조작이 없은 지 90초가 넘으면 시간을 세지 않는다(한의카드와 같다)
  let chan = null, seg = null, order = 0, lastT = 0, lastIn = 0, hands = 0, dirty = false;
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const uid = () => { try { return crypto.randomUUID(); } catch (e) { return Date.now().toString(36) + '-' + Math.round(clock() * 1000) + '-' + (++order) + '-' + Math.random().toString(36).slice(2); } };
  const ready = new Promise(res => {
    try {
      const rq = indexedDB.open(DB, VER);
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: 'key' });
      rq.onsuccess = () => { chan = rq.result; chan.onversionchange = () => { chan.close(); chan = null; }; res(chan); };
      rq.onerror = rq.onblocked = () => res(null);
    } catch (e) { res(null); }
  });
  const put = row => ready.then(() => { if (!chan) return; try { chan.transaction(STORE, 'readwrite').objectStore(STORE).put(row); } catch (e) { /* 못 쓰면 이번 기록은 버린다 */ } });
  const save = () => { if (!seg || !seg.events.length) return; seg.updated = Date.now(); dirty = false; put(JSON.parse(JSON.stringify(seg))); };
  const seen = () => typeof document === 'undefined' || !document.hidden;
  let vis = true;                                               // 지난번에 잴 때 화면이 보였나(가려지는 순간까지는 센다)
  function tick() {
    const t = clock();
    if (seg && vis) {
      const till = lastIn + IDLE, counted = Math.max(0, Math.min(t, till) - lastT);
      if (counted > 0) { seg.play += counted; dirty = true; }
      if (t > till) seg.idle += t - Math.max(lastT, till);
    }
    lastT = t; vis = seen();
  }
  function input() { tick(); lastIn = lastT; hands++; }
  function begin(game, meta) {
    if (seg) end('quit');
    const i = GAMES[game]; if (i === undefined) return;
    const t = Date.now(), m = meta || {};
    seg = { key: uid(), order: ++order, version: 1, i, side: game, id: uid(), since: t, partial: false, gate: uid(), retry: false, start: t,
      play: 0, shop: 0, study: 0, show: 0, idle: 0, stops: 0, starts: 1, events: [], dict: {}, outcome: '',
      unit: '판', extra: true, last: true, rating: 0, mode: String(m.mode || ''), name: String(m.name || ''), n: m.n || 1, level: String(m.level || ''), goal: m.goal };
    lastT = lastIn = clock(); hands = 0; dirty = false;
  }
  function log(kind, p) {
    if (!seg) return;
    input();
    const e = Object.assign({ kind, at: Date.now(), ms: Math.round(seg.play) }, p || {});
    if (e.dict) { Object.assign(seg.dict, e.dict); delete e.dict; }
    seg.events.push(e); save();
  }
  const keys = (list, dict) => (list || []).filter(x => x && x[0]).map(x => { dict[x[0]] = String(x[1] === undefined ? x[0] : x[1]); return String(x[0]); });
  function ask(o) {
    if (!seg) return;
    const dict = {}, right = keys(o.right, dict), wrong = keys(o.wrong, dict), shown = keys(o.shown, dict), hint = !!o.hint;
    log('quiz', { dict, direct: hint ? [] : right, help: hint ? right : [], errors: wrong, exposed: shown, hint, wrong: wrong.length > 0 || !!o.miss, question: String(o.q || ''), answer: String(o.a || '') });
  }
  function show(list) { if (!seg) return; const dict = {}, shown = keys(list, dict); if (shown.length) log('show', { dict, exposed: shown }); }
  function hint(source) { log('hint', { source: String(source || '') }); }
  function end(outcome, extra) {
    if (!seg) return;
    tick();
    if (seg.events.length) { Object.assign(seg, extra || {}); seg.outcome = outcome || 'quit'; seg.finish = Date.now(); save(); }
    seg = null;
  }
  const all = () => ready.then(() => new Promise(res => { if (!chan) return res([]); try { const q = chan.transaction(STORE).objectStore(STORE).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); } catch (e) { res([]); } }));
  if (typeof window !== 'undefined' && window.addEventListener) {
    for (const ev of ['pointerdown', 'keydown', 'click']) window.addEventListener(ev, input, { capture: true, passive: true });
    const park = () => { tick(); if (dirty) save(); };
    document.addEventListener('visibilitychange', park); window.addEventListener('pagehide', park);
    setInterval(() => { if (seg) park(); }, 5000);
  }
  return { begin, ask, show, hint, end, input, all, ready, on: () => !!chan, peek: () => seg, open: () => !!seg && !seg.outcome && hands > 0, GAMES, DB, VER, STORE };
})();
