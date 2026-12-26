/* 듀얼센스 이어 주기(DS) — 케이블로 꽂은 듀얼센스의 떨림판을 게임마다 저절로 잇는다(떠는 일은 grain.js 의 GR).
   크롬에 마이크를 한 번 허락해 두었으면(그래야 소리 장치의 이름이 보인다) 아무것도 묻지 않고 잇는다. 묻는 것은 단추를 눌렀을 때뿐이다.
   끄는 것은 마우스나 자판으로 단추를 누른 때뿐이다(컨트롤러로 누른 것으로는 안 꺼진다). 끄면 이 사이트의 모든 게임에서 꺼 두고, 다시 켤 때까지 스스로 잇지 않는다.
   기억하는 곳: localStorage 의 feel.ds { off, route, two, gain, v, stale }
     v      2: off 는 손으로 끈 것만 적는다. 그 앞에 적힌 off 는 컨트롤러가 스친 것 · 시연판에서 견주던 것일 수 있어 한 번 지운다
            (2026-12-26: 꺼진 줄 모른 채 하루를 보통 진동으로 놀았다)
     stale  이 듀얼센스가 모터 흉내 떨림(크롬의 playEffect)을 받았다. 받고 나면 떨림판이 소리를 안 받는다. 깨우거나(GR.wake) 케이블을 뺐다 꽂으면 지운다.
            적혀 있는 동안은 잇지 않고 보통 진동으로 떤다(이으면 아무 떨림도 안 온다)
     DS.init({ audio: () => 게임의 AudioContext })      맥의 소리 출력이 듀얼센스로 가 있으면 게임 소리는 스피커로 돌려놓는다
     DS.go()    켜고 끈다(마우스로 누른 때에만 켤 수 있다)      DS.done(GR.usb 의 답)  다른 데서 이은 것을 기억한다      DS.st  off · wait 마우스로 한 번 누르기를 기다린다 · on
     DS.rest()  이 창에서만 끈다(기억하지 않는다)                DS.mark(패드)  그 패드에 모터 떨림을 보냈다(제 손으로 playEffect 를 부르는 데서)
     DS.poke()  이 게임을 품은 화면이 마우스 · 자판으로 눌렸다(한의카드 첫 화면의 머리줄)
     DS.face()  { here 보일 때인가, on, ask 손이 가야 하나, label 머리줄에 둘 짧은 말, say 한 줄 }      첫 화면이 머리줄의 단추에 그대로 옮긴다
   화면에는 [data-act="dual"] 단추와 #dualNote 글 줄을 둔다. 듀얼센스가 잡혀 있거나 이어졌을 때만 보인다. */
(function (root) {
  'use strict';
  const GR = root.GR, doc = root.document, nav = root.navigator, KEY = 'feel.ds', VER = 2, SONY = /dualsense|wireless controller/i;
  const DS = root.DS = { st: 'off', why: '', stolen: false, cfg: {} };
  const mem = DS.mem = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const keep = DS.keep = o => { try { root.localStorage.setItem(KEY, JSON.stringify(Object.assign(mem(), o))); } catch (e) { /* 저장 못 하는 창: 이 창을 닫을 때까지만 */ } };
  const on = () => GR.out === 'usb' || GR.out === 'bt', now = () => root.performance.now();
  const SAY = {
    on: '듀얼센스의 떨림판에 이어졌다. 왼손과 오른손이 따로 떤다. 떨리지 않으면 케이블을 뺐다 꽂는다.',
    wait: '화면을 마우스로 한 번 누르면 듀얼센스가 켜진다.',
    link: '듀얼센스를 잇고 있다.',
    off: '듀얼센스를 케이블로 꽂았으면 「듀얼센스 끔」을 마우스로 눌러 켠다. 비가 한 알씩 듣는 듯한 떨림은 켜야만 온다. 크롬이 마이크를 묻는데, 장치의 이름만 읽고 녹음하지 않는다.',
    click: '크롬은 마우스로 누를 때만 켜 준다. 「듀얼센스 끔」을 마우스로 누른다.',
    none: '듀얼센스를 소리 장치에서 못 찾았다. 충전 전용이 아닌 케이블로 꽂혀 있는지 보고 다시 누른다.',
    denied: '크롬이 허락을 받지 못했다. 주소창 왼쪽 단추에서 마이크를 허용하고 다시 누른다.',
    route: '맥의 사운드 출력을 DualSense 로 바꾸고 다시 누른다.',
    two: '크롬이 듀얼센스를 두 채널로만 보고 있다. 「진동 시연판」의 컨트롤러 창에 고치는 법이 있다.',
    old: '이 브라우저에서는 켤 수 없다. 맥이나 윈도의 크롬에서 연다.',
    cable: '듀얼센스가 케이블로 꽂혀 있지 않다. 비가 한 알씩 듣는 듯한 떨림은 케이블로 꽂아야 오고, 꽂으면 저절로 켜진다. 블루투스로는 보통 진동만 간다.',
    stale: '듀얼센스가 보통 진동을 받은 뒤라 떨림판이 쉬고 있다. 「듀얼센스 끔」을 마우스로 눌러 깨우거나(크롬이 띄우는 목록에서 컨트롤러를 고른다) 케이블을 뺐다 꽂으면 켜진다.',
    pick: '크롬이 띄운 목록에서 컨트롤러(DualSense)를 골라 「연결」을 누른다. 쉬고 있는 떨림판을 깨우는 데에만 쓴다.',
    hand: '컨트롤러로는 끄지 않는다. 끄려면 「듀얼센스 켬」을 마우스로 누른다.',
    woke: '쉬고 있던 떨림판을 깨워 이었다. 떨리지 않으면 케이블을 뺐다 꽂는다.',
    rest: '이 창에서만 꺼 두었다. 「듀얼센스 끔」을 누르면 다시 켠다.',
  };
  // 게임을 품은 첫 화면이 머리줄에 두는 짧은 말. 게임의 처음 화면을 지나면 위의 한 줄이 안 보이기 때문이다
  const TAG = { on: '듀얼센스 켬', link: '듀얼센스 · 잇는 중', wait: '듀얼센스 · 화면을 한 번 누르기', off: '듀얼센스 끔 · 눌러 켜기', click: '듀얼센스 · 마우스로 누르기', none: '듀얼센스 · 케이블로 꽂기', cable: '듀얼센스 · 케이블로 꽂기', denied: '듀얼센스 · 마이크 허용하기', route: '듀얼센스 · 소리 출력 바꾸기', two: '듀얼센스 · 두 채널로만 보임', old: '듀얼센스 · 이 브라우저는 안 됨', stale: '듀얼센스 · 눌러서 깨우기', pick: '듀얼센스 · 목록에서 고르기', hand: '듀얼센스 켬 · 끄기는 마우스로', woke: '듀얼센스 켬 · 안 떨리면 뺐다 꽂기', rest: '듀얼센스 끔 · 눌러 켜기' };
  // hand: 마우스 · 자판으로 마지막에 누른 때. 컨트롤러가 누른 것(코드가 부른 click)은 크롬도 누른 것으로 안 치고 여기서도 안 친다
  let hand = -1e9, shut = false, note = '', noteT = 0, busy = false;      // busy: 잇는 중(장치를 찾고 소리 틀을 여는 사이 · 길면 1초)
  const real = () => now() - hand < 700;
  DS.face = () => { const k = note || (on() ? (DS.why === 'two' ? 'two' : 'on') : busy ? 'link' : DS.st === 'wait' ? 'wait' : DS.why || 'off'); return { here: on() || DS.st === 'wait' || GR.sony(), on: on(), ask: !on() && !shut && !busy && k !== 'old', key: k, label: on() && !note ? TAG.on : TAG[k] || TAG.off, say: SAY[k] || SAY.off }; };
  function paint() {
    const f = DS.face();
    doc.querySelectorAll('[data-act="dual"]').forEach(b => { const t = f.on ? '듀얼센스 켬' : '듀얼센스 끔'; if (b.hidden === f.here) b.hidden = !f.here; if (b.textContent !== t) b.textContent = t; });
    const p = doc.getElementById('dualNote'); if (p) { if (p.hidden === f.here) p.hidden = !f.here; if (p.textContent !== f.say) p.textContent = f.say; }
  }
  const tell = () => { paint(); if (DS.cfg.change) DS.cfg.change(); };
  const set = (st, why = '') => { DS.st = st; DS.why = why; GR.hold = st === 'wait'; tell(); };
  const hint = k => { note = k; root.clearTimeout(noteT); if (k) noteT = root.setTimeout(() => hint(''), 6000); paint(); };      // 잠깐 보이는 말
  // 맥의 소리 출력까지 듀얼센스로 가 있으면 게임 소리가 컨트롤러의 작은 스피커에서 난다. 다른 스피커로 돌린다
  const moved = new WeakSet();
  async function free() {
    const c = DS.cfg.audio && DS.cfg.audio(); if (!DS.stolen || !on() || !c || !c.setSinkId || moved.has(c)) return; moved.add(c);
    try { const ls = (await GR.outputs()).filter(d => d.deviceId !== 'default' && d.label && !SONY.test(d.label)), to = ls.find(d => /내장|스피커|built-?in|macbook|speaker/i.test(d.label)) || ls[0]; if (to) await c.setSinkId(to.deviceId); } catch (e) { /* 소리는 컨트롤러에서 난다 */ }
  }
  // 모터 떨림을 받은 듀얼센스(stale). 소리 장치의 이름이 보이는데 듀얼센스가 없으면 케이블이 아니다: 블루투스로 받은 떨림은 케이블의 떨림판과 상관없고, 뽑았다 꽂으면 새것이다
  let marked = false;
  const outs = async () => { try { return GR.named() ? await GR.outputs() : []; } catch (e) { return []; } };
  const away = ls => ls.some(d => d.label) && !ls.some(d => SONY.test(d.label));
  const fresh = () => { marked = false; if (mem().stale) keep({ stale: false }); return false; };
  DS.mark = async p => { if (marked || (p && !GR.isSony(p))) return; marked = true; if (!away(await outs()) && !mem().stale) keep({ stale: true }); };
  DS.done = r => { if (r.ok) { DS.stolen = !!r.stolen; shut = false; keep({ off: false, route: !r.named, two: !r.four }); set('on', r.four ? '' : 'two'); GR.wake(true); free(); } else set('off', r.why); return r; };
  // 묻지 않고 이을 수 있으면 잇는다. 잇는 동안에는 모터 떨림이 끼어들지 않게 잡아 둔다(GR.hold)
  async function auto() {
    const m = mem(); if (busy || m.off || on() || !nav.mediaDevices) return; busy = true; GR.hold = true; let r, stale = !!m.stale, woke = false, ls = [];
    try {
      if (stale) { ls = await outs(); if (away(ls)) stale = fresh(); else if (await GR.wake(true)) { stale = fresh(); woke = true; } }      // 뽑혀 있으면 다시 꽂힐 때 새것이다. 전에 고른 적이 있으면 묻지 않고 깨운다
      r = stale ? { why: 'stale' } : await GR.usb({ quiet: true, route: m.route, two: m.route && m.two, pair: m.two });
      if (r.why === 'none') ls = await outs();
    } catch (e) { r = { why: 'old' }; } finally { busy = false; }
    if (r.ok) { DS.done(r); if (woke) hint('woke'); } else if (r.why === 'click') set('wait');
    else set('off', r.why === 'two' ? 'two' : r.why === 'stale' && m.route !== undefined ? 'stale' : r.why === 'none' && away(ls) ? 'cable' : '');      // 한 번도 켠 적이 없으면 켜는 법부터 말한다
  }
  // 왼손 두 번, 오른손 두 번: 켜졌는지 손으로 안다
  DS.hands = () => GR.play([GR.hit(0, .8, { d: 14, lo: .3, snap: .8, pan: -1 }), GR.hit(240, .5, { d: 10, lo: .3, pan: -1 }), GR.hit(620, .8, { d: 14, lo: .3, snap: .8, pan: 1 }), GR.hit(860, .5, { d: 10, lo: .3, pan: 1 })]);
  DS.go = async () => {
    if (on()) { if (!real()) return hint('hand'); GR.plain(); shut = true; keep({ off: true }); set('off'); return; }
    if (busy) return; busy = true; let r, woke = false;
    try {
      if (mem().stale) { woke = true; if (!await GR.wake(true) && real() && nav.hid) { hint('pick'); await GR.wake(); } hint(''); fresh(); }      // 깨운다. 처음에는 크롬이 컨트롤러를 고르라고 한다. 고르지 않아도 이어는 본다
      r = await GR.usb({});
    } finally { busy = false; }
    DS.done(r); if (r.ok) { DS.hands(); if (woke) hint('woke'); }      // 답은 busy 를 내린 뒤에 적는다(그래야 「잇는 중」이 아니라 그 답을 말한다)
  };
  DS.rest = () => { if (on()) { GR.plain(); set('off', 'rest'); } };
  const touch = DS.poke = () => { hand = now(); if (DS.st === 'wait') auto(); root.setTimeout(free, 60); };
  DS.init = cfg => {
    DS.cfg = cfg || {}; const m = mem(); if (m.gain > 0) GR.gain = m.gain;
    if (m.v !== VER) keep(m.off ? { off: false, stale: true, v: VER } : { v: VER });      // 예전에 적힌 off 는 지운다. 그동안 보통 진동을 받았을 테니 깨워야 한다
    shut = !!mem().off; GR.rumbled = p => { DS.mark(p); };
    const poke = e => { if (e.isTrusted) touch(); };                     // 컨트롤러로 누른 것(코드가 부른 click)은 크롬이 누른 것으로 안 친다
    for (const ev of ['pointerdown', 'click', 'keydown']) root.addEventListener(ev, poke, true);
    if (nav.mediaDevices && nav.mediaDevices.addEventListener) nav.mediaDevices.addEventListener('devicechange', async () => { marked = false; if (GR.out !== 'usb') return auto(); if (!await GR.alive()) { GR.plain(); fresh(); set('off'); } });      // 케이블을 뽑으면 보통 진동으로, 꽂으면 다시 잇는다
    for (const ev of ['gamepadconnected', 'gamepaddisconnected']) root.addEventListener(ev, paint);
    auto(); paint(); root.setInterval(paint, 1000);      // auto 가 먼저: 잇는 동안에는 「끔」이 아니라 「잇는 중」이라고 말한다
  };
})(window);
