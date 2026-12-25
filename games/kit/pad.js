/* 컨트롤러 틀(PD) — 방향 단추 · 스틱으로 「지금 누를 수 있는 단추」 사이를 옮겨 다니고 A 로 누른다. games/ 의 게임이 함께 쓴다.
   브라우저가 맞춰 주는 표준 배열을 읽는다: 0 아래 · 1 오른쪽 · 2 왼쪽 · 3 위 · 4 L · 5 R · 6 ZL · 7 ZR · 8 − · 9 + · 12~15 방향 단추 · 축 0,1 왼쪽 스틱 · 축 3 오른쪽 스틱 위아래.
   어느 패드든 단추를 자리로 읽는다(닌텐도 자리): 오른쪽이 A · 아래가 B · 위가 X · 왼쪽이 Y. 패드 이름이나 단추에 찍힌 글자는 보지 않는다.
   cfg.swap() 이 참이면 손으로 뒤집은 것이다: 아래가 A · 오른쪽이 B · 왼쪽이 X · 위가 Y.
   짚은 자리는 줄 단위로 옮긴다(누를 수 있는 단추들을 세로 위치로 묶어 줄을 만든다). 화면이 여러 구역(차트 · 약장처럼 나란히 놓인 판)이면
   줄은 구역 안에서만 만들고, 구역 끝에서 더 누르면 그 방향에 있는 다른 구역의 가장 가까운 단추로 건너간다(옆에 아무것도 없을 때만 줄 끝에서 반대쪽으로 넘어간다).

   PD.init({
     root:  () => 지금 단추를 찾을 곳(창이 떠 있으면 그 창),
     ctx:   () => 상황 이름. 바뀌면 짚을 자리를 pick 으로 다시 정한다,
     pick:  (단추들, 상황, 방금 있던 자리) => 처음 짚을 단추(없으면 null: 미리 짚지 않는다),
     key:   단추 → 다시 그려도 같은 이름(없으면 id · data-k),
     zone:  단추 → 구역 이름(없으면 화면 전체가 한 구역),
     wrap:  단추 → 줄 끝에서 반대쪽 끝으로 넘어가는가(옆 구역이 없을 때),
     scroll: () => ▲▼ 로 더 갈 줄이 없을 때 굴릴 곳(없으면 null),
     back:  () => 지금 B 로 되돌릴 일(부를 함수: 창 닫기 · 고른 것 놓기 · 무르기). 없으면 null 이고, 그때 B 는 첫 화면으로 나가는 단추다,
     on:    { x, y, plus, minus, l, r, zl, zr } 단추마다 부를 함수(상황 이름을 받는다). back 을 안 주면 B 도 여기에 적는다,
     swap:  () => 「A · B 바꾸기」로 뒤집었는가(아래쪽 단추가 A),
     note:  ({ on, name, flip, blocked }) => 안내 줄을 고쳐 쓴다,
     dir:   (방향, 지금 짚은 단추) => 그 방향이면 바로 갈 단추(없으면 null: 보통대로 옮긴다). 네 칸이 단추 자리와 같은 마름모일 때 쓴다,
     move:  () => 자리를 옮겼을 때(소리),
     any:   () => 어느 단추든 새로 눌렸을 때
   })
   PD.sync()  다시 그린 뒤 · 창을 여닫은 뒤에 부른다      PD.step(t)  한 번 읽고 움직인다(검사에서 직접 부른다)
   PD.jump(구역, 고르기)  그 구역에서 마지막에 짚었던 단추로(없으면 고르기(단추들) · 첫 단추)      PD.move(방향)  1 왼 · 2 오 · 3 위 · 4 아래
   PD.held()  첫 화면이 「그만둘까요」를 묻는 중인가. 시간이 가는 게임은 그동안 시계를 세운다      PD.wait  아무 일도 안 하는 되돌리기(누르면 빨라지는 동안의 B)

   첫 화면(cards/index.html)이 게임을 제 머리줄 아래에 띄우면 그 틀(frameElement)로 말을 주고받는다:
     stepBack()  게임이 적는다. 지금 B 로 되돌릴 것이 있는가. 없을 때 누른 B 는 첫 화면이 읽고 게임을 나간다
     asking      첫 화면이 적는다. 묻는 창이 떠 있는 동안에는 패드를 게임이 읽지 않는다 */
(function (root) {
  'use strict';
  const doc = root.document, nav = root.navigator;
  const PD = root.PD = { on: false, name: '', flip: false, blocked: !(nav && nav.getGamepads), old: {}, dir: 0, at: 0, t: 0, key: '', ctx: null, cx: 0, pt: null, cfg: null, last: {}, was: null };
  const frame = root.frameElement || null;
  PD.held = () => !!(frame && frame.asking);
  PD.wait = () => {};
  const mid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; };
  PD.nice = id => (String(id).replace(/\s*\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || '컨트롤러').slice(0, 30);
  const keyOf = el => (PD.cfg.key && PD.cfg.key(el)) || (el.id ? '#' + el.id : el.dataset.k || '');
  const zoneOf = el => (PD.cfg.zone && PD.cfg.zone(el)) || '';
  function list() { const r = PD.cfg.root(); return r ? Array.from(r.querySelectorAll('button,[data-pad]')).filter(b => !b.disabled && b.offsetParent !== null && keyOf(b)) : []; }
  function rows(ls) {
    const out = [];
    ls.map(e => Object.assign(mid(e), { e })).sort((a, b) => a.y - b.y).forEach(o => { const r = out[out.length - 1]; if (r && Math.abs(o.y - r.y) < Math.min(o.h, r.h) * .5) r.it.push(o); else out.push({ y: o.y, h: o.h, it: [o] }); });
    out.forEach(r => r.it.sort((a, b) => a.x - b.x));
    return out;
  }
  PD.near = (ls, pt) => ls.reduce((a, b) => { const p = mid(a), q = mid(b); return Math.hypot(q.x - pt.x, q.y - pt.y) < Math.hypot(p.x - pt.x, p.y - pt.y) ? b : a; });
  function show() {
    doc.querySelectorAll('.padc').forEach(e => e.classList.remove('padc'));
    if (!PD.on || !PD.key) return null;
    const el = list().find(e => keyOf(e) === PD.key) || null;
    if (el) el.classList.add('padc');
    return el;
  }
  PD.cur = show;
  function set(el, keepX, still) {
    PD.key = el ? keyOf(el) : '';
    const on = show(); if (!on) return;
    const m = mid(on); PD.pt = { x: m.x, y: m.y }; if (!keepX) PD.cx = m.x;
    PD.last[zoneOf(on)] = PD.key;
    if (!still && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  PD.set = set;
  PD.sync = () => {
    if (!PD.on || !PD.cfg) return;
    const ls = list(), ctx = PD.cfg.ctx();
    const moved = ctx !== PD.ctx;
    let el = ls.find(e => keyOf(e) === PD.key) || null;
    if (moved) {                                       // 창을 열었다 닫으면 열기 전에 짚던 자리로 돌아온다
      const was = PD.was; PD.was = { ctx: PD.ctx, key: PD.key }; PD.ctx = ctx; PD.last = {};
      el = (was && was.ctx === ctx && ls.find(e => keyOf(e) === was.key)) || null;
    }
    if (!el) el = PD.cfg.pick ? PD.cfg.pick(ls, ctx, PD.pt) : ls[0] || null;
    set(el, false, moved);                             // 화면이 바뀐 순간에는 굴리지 않는다(긴 창이 맨 아래 단추까지 내려가 버리지 않게)
  };
  // 다른 구역에서 그 방향에 있는 가장 가까운 단추. 옆으로 갈 때는 나란히 놓인 것(세로로 겹치는 것)만 본다
  function cross(ls, cur, d) {
    const p = cur.getBoundingClientRect(), pm = mid(cur), z = zoneOf(cur); let best = null, bs = Infinity;
    for (const e of ls) {
      if (zoneOf(e) === z) continue;
      const q = e.getBoundingClientRect(), qm = mid(e);
      const there = d === 1 ? q.right <= p.left + 2 : d === 2 ? q.left >= p.right - 2 : d === 3 ? q.bottom <= p.top + 2 : q.top >= p.bottom - 2;
      if (!there || (d < 3 && !(q.bottom > p.top + 2 && q.top < p.bottom - 2))) continue;
      const sc = d < 3 ? Math.abs(qm.y - pm.y) * 4 + Math.abs(qm.x - pm.x) : Math.abs(qm.x - PD.cx) * 4 + Math.abs(qm.y - pm.y);
      if (sc < bs) { bs = sc; best = e; }
    }
    return best;
  }
  function move(d) {                                   // 1 왼쪽 · 2 오른쪽 · 3 위 · 4 아래. 옮겼으면 true
    const ls = list(); if (!ls.length) return false;
    const cur = ls.find(e => keyOf(e) === PD.key);
    if (!cur) { set((PD.cfg.pick && PD.cfg.pick(ls, PD.ctx, PD.pt)) || (PD.pt ? PD.near(ls, PD.pt) : ls[0])); return true; }
    const z = zoneOf(cur), rs = rows(ls.filter(e => zoneOf(e) === z)), ri = rs.findIndex(r => r.it.some(o => o.e === cur)), row = rs[ri], ci = row.it.findIndex(o => o.e === cur);
    if (d < 3) {
      const k = ci + (d === 1 ? -1 : 1);
      const to = row.it[k] ? row.it[k].e : cross(ls, cur, d) || (PD.cfg.wrap && PD.cfg.wrap(cur) ? row.it[(k + row.it.length) % row.it.length].e : null);
      if (to && to !== cur) { set(to); return true; }
      return false;
    }
    const nr = rs[ri + (d === 3 ? -1 : 1)];
    if (nr) { set(nr.it.reduce((a, b) => Math.abs(b.x - PD.cx) < Math.abs(a.x - PD.cx) ? b : a).e, true); return true; }      // 위아래로 갈 때는 처음 있던 세로줄을 기억한다
    const to = cross(ls, cur, d);
    if (to) { set(to); return true; }
    return false;
  }
  PD.move = move;
  PD.jump = (z, first) => {
    const ls = list().filter(e => zoneOf(e) === z); if (!ls.length) return false;
    const el = ls.find(e => keyOf(e) === PD.last[z]) || (first && first(ls)) || ls[0];
    if (keyOf(el) === PD.key) return false;
    set(el); return true;
  };
  function read() {
    let ls;
    try { ls = nav.getGamepads(); } catch (e) { PD.blocked = true; note(); return null; }
    const o = { n: 0, b: {}, x: 0, y: 0, ry: 0, name: '', flip: false }, flip = !!(PD.cfg.swap && PD.cfg.swap());
    for (const p of Array.from(ls || [])) {
      if (!p || p.connected === false || !p.buttons) continue;
      const dn = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .55));
      const put = (k, v) => { if (v) o.b[k] = true; };
      put('ok', dn(flip ? 0 : 1)); put('back', dn(flip ? 1 : 0)); put('x', dn(flip ? 2 : 3)); put('y', dn(flip ? 3 : 2));
      put('l', dn(4)); put('r', dn(5)); put('zl', dn(6)); put('zr', dn(7)); put('minus', dn(8)); put('plus', dn(9)); put('up', dn(12)); put('down', dn(13)); put('left', dn(14)); put('right', dn(15));
      const ax = p.axes || [], big = (v, w) => Math.abs(v || 0) > Math.abs(w) ? v : w;
      o.x = big(ax[0], o.x); o.y = big(ax[1], o.y); o.ry = big(ax[3], o.ry);
      if (!o.n++) { o.name = p.id; o.flip = flip; }
    }
    return o.n ? o : null;
  }
  function note() { if (PD.cfg && PD.cfg.note) PD.cfg.note({ on: PD.on, name: PD.nice(PD.name), flip: PD.flip, blocked: PD.blocked }); }
  PD.note = note;
  PD.step = t => {
    const o = read(), cfg = PD.cfg;
    if (!o) { if (PD.on) { PD.on = false; PD.name = ''; doc.body.classList.remove('padon'); show(); note(); } PD.old = {}; PD.dir = 0; return; }
    const dt = Math.min(50, Math.max(0, t - PD.t)); PD.t = t;
    const dir = o.b.left ? 1 : o.b.right ? 2 : o.b.up ? 3 : o.b.down ? 4 : Math.max(Math.abs(o.x), Math.abs(o.y)) < .5 ? 0 : Math.abs(o.x) > Math.abs(o.y) ? (o.x < 0 ? 1 : 2) : (o.y < 0 ? 3 : 4);
    if (!PD.on || o.name !== PD.name || o.flip !== PD.flip) {
      const first = !PD.on;
      PD.on = true; PD.name = o.name; PD.flip = o.flip; doc.body.classList.add('padon'); note();
      if (first) { PD.ctx = null; PD.sync(); PD.old = o.b; PD.dir = dir; PD.at = t + 380; return; }      // 처음 잡힐 때 눌려 있던 단추는 누른 것으로 치지 않는다
    }
    if (PD.held()) { PD.old = o.b; PD.dir = dir; PD.at = t + 380; return; }      // 묻는 창에 답한 단추는 게임에서 누른 것으로 치지 않는다
    const prev = PD.old, just = k => !!o.b[k] && !prev[k];
    const step = !!dir && (dir !== PD.dir || t >= PD.at);
    if (step) PD.at = t + (dir === PD.dir ? 170 : 380);
    const hits = Object.keys(o.b).filter(k => !prev[k]);
    if (cfg.any && hits.length) cfg.any();
    if (typeof ST !== 'undefined' && (step || hits.some(k => k !== 'back'))) ST.input();      // 플레이 통계는 화면 · 자판만 듣는다. 컨트롤러로 한 것도 조작으로 센다(되돌리고 나가는 B 는 빼고)
    PD.old = o.b; PD.dir = dir;
    const box = cfg.scroll && cfg.scroll();
    if (step) { const to = cfg.dir ? cfg.dir(dir, show()) : null; if (to) set(to); const went = to ? true : move(dir); if (went && cfg.move) cfg.move(); if (!went && box && dir > 2) box.scrollTop += (dir === 3 ? -1 : 1) * 70; }
    if (box && Math.abs(o.ry) > .3) box.scrollTop += o.ry * dt * .9;
    if (just('ok')) { const el = show(); if (el) el.click(); return; }
    if (just('back') && cfg.back) { const f = cfg.back(); if (f) f(); return; }
    for (const k of ['back', 'x', 'y', 'plus', 'minus', 'l', 'r', 'zl', 'zr']) if (just(k) && cfg.on && cfg.on[k]) { cfg.on[k](PD.ctx); break; }
  };
  PD.init = cfg => {
    PD.cfg = cfg; note();
    if (frame && cfg.back) frame.stepBack = () => !!cfg.back();
    if (PD.blocked || (root.JU && root.JU.fast) || /[?&]fast=1/.test(root.location.search)) return;       // 검사에서는 스스로 읽지 않는다(PD.step 을 직접 부른다)
    const loop = t => { try { PD.step(t); } catch (e) { root.console.error(e); } root.requestAnimationFrame(loop); };
    root.requestAnimationFrame(loop);
  };
})(window);
