/* 듀얼센스 이어 주기(DS) — 케이블로 꽂은 듀얼센스의 떨림판을 게임마다 저절로 잇는다(떠는 일은 grain.js 의 GR).
   크롬에 마이크를 한 번 허락해 두었으면(그래야 소리 장치의 이름이 보인다) 아무것도 묻지 않고 잇는다. 묻는 것은 단추를 눌렀을 때뿐이다.
   단추로 끄면 이 사이트의 모든 게임에서 꺼 두고, 다시 켤 때까지 스스로 잇지 않는다. 기억하는 곳: localStorage 의 feel.ds { off, route, two, gain }
     DS.init({ audio: () => 게임의 AudioContext })      맥의 소리 출력이 듀얼센스로 가 있으면 게임 소리는 스피커로 돌려놓는다
     DS.go()  켜고 끈다(마우스로 누른 때에만 켤 수 있다)      DS.done(GR.usb 의 답)  다른 데서 이은 것을 기억한다      DS.st  off · wait 마우스로 한 번 누르기를 기다린다 · on
   화면에는 [data-act="dual"] 단추와 #dualNote 글 줄을 둔다. 듀얼센스가 잡혀 있거나 이어졌을 때만 보인다. */
(function (root) {
  'use strict';
  const GR = root.GR, doc = root.document, nav = root.navigator, KEY = 'feel.ds';
  const DS = root.DS = { st: 'off', why: '', stolen: false, cfg: {} };
  const mem = DS.mem = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const keep = DS.keep = o => { try { root.localStorage.setItem(KEY, JSON.stringify(Object.assign(mem(), o))); } catch (e) { /* 저장 못 하는 창: 이 창을 닫을 때까지만 */ } };
  const on = () => GR.out === 'usb' || GR.out === 'bt';
  const SAY = {
    on: '듀얼센스의 떨림판에 이어졌다. 왼손과 오른손이 따로 떤다. 떨리지 않으면 케이블을 뺐다 꽂는다.',
    wait: '화면을 마우스로 한 번 누르면 듀얼센스가 켜진다.',
    off: '듀얼센스를 케이블로 꽂았으면 「듀얼센스 끔」을 마우스로 눌러 켠다. 비가 한 알씩 듣는 듯한 떨림은 켜야만 온다. 크롬이 마이크를 묻는데, 장치의 이름만 읽고 녹음하지 않는다.',
    click: '크롬은 마우스로 누를 때만 켜 준다. 「듀얼센스 끔」을 마우스로 누른다.',
    none: '듀얼센스를 소리 장치에서 못 찾았다. 충전 전용이 아닌 케이블로 꽂혀 있는지 보고 다시 누른다.',
    denied: '크롬이 허락을 받지 못했다. 주소창 왼쪽 단추에서 마이크를 허용하고 다시 누른다.',
    route: '맥의 사운드 출력을 DualSense 로 바꾸고 다시 누른다.',
    two: '크롬이 듀얼센스를 두 채널로만 보고 있다. 「진동 시연판」의 컨트롤러 창에 고치는 법이 있다.',
    old: '이 브라우저에서는 켤 수 없다. 맥이나 윈도의 크롬에서 연다.',
  };
  function paint() {
    const here = on() || DS.st === 'wait' || GR.sony(), say = SAY[on() ? (DS.why === 'two' ? 'two' : 'on') : DS.st === 'wait' ? 'wait' : DS.why || 'off'];
    doc.querySelectorAll('[data-act="dual"]').forEach(b => { const t = on() ? '듀얼센스 켬' : '듀얼센스 끔'; if (b.hidden === here) b.hidden = !here; if (b.textContent !== t) b.textContent = t; });
    const p = doc.getElementById('dualNote'); if (p) { if (p.hidden === here) p.hidden = !here; if (p.textContent !== say) p.textContent = say; }
  }
  const set = (st, why = '') => { DS.st = st; DS.why = why; GR.hold = st === 'wait'; paint(); if (DS.cfg.change) DS.cfg.change(); };
  // 맥의 소리 출력까지 듀얼센스로 가 있으면 게임 소리가 컨트롤러의 작은 스피커에서 난다. 다른 스피커로 돌린다
  const moved = new WeakSet();
  async function free() {
    const c = DS.cfg.audio && DS.cfg.audio(); if (!DS.stolen || !on() || !c || !c.setSinkId || moved.has(c)) return; moved.add(c);
    try { const ls = (await GR.outputs()).filter(d => d.deviceId !== 'default' && d.label && !/dualsense|wireless controller/i.test(d.label)), to = ls.find(d => /내장|스피커|built-?in|macbook|speaker/i.test(d.label)) || ls[0]; if (to) await c.setSinkId(to.deviceId); } catch (e) { /* 소리는 컨트롤러에서 난다 */ }
  }
  DS.done = r => { if (r.ok) { DS.stolen = !!r.stolen; keep({ off: false, route: !r.named, two: !r.four }); set('on', r.four ? '' : 'two'); GR.wake(true); free(); } else set('off', r.why); return r; };
  // 묻지 않고 이을 수 있으면 잇는다
  let busy = false;
  async function auto() {
    const m = mem(); if (busy || m.off || on() || !nav.mediaDevices) return; busy = true;
    let r; try { r = await GR.usb({ quiet: true, route: m.route, two: m.route && m.two, pair: m.two }); } finally { busy = false; }
    if (r.ok) DS.done(r); else if (r.why === 'click') set('wait'); else set('off', r.why === 'two' ? 'two' : '');
  }
  // 왼손 두 번, 오른손 두 번: 켜졌는지 손으로 안다
  DS.hands = () => GR.play([GR.hit(0, .8, { d: 14, lo: .3, snap: .8, pan: -1 }), GR.hit(240, .5, { d: 10, lo: .3, pan: -1 }), GR.hit(620, .8, { d: 14, lo: .3, snap: .8, pan: 1 }), GR.hit(860, .5, { d: 10, lo: .3, pan: 1 })]);
  DS.go = async () => { if (on()) { GR.plain(); keep({ off: true }); set('off'); return; } if (busy) return; busy = true; let r; try { r = DS.done(await GR.usb({})); } finally { busy = false; } if (r.ok) DS.hands(); };
  DS.init = cfg => {
    DS.cfg = cfg || {}; const g = mem().gain; if (g > 0) GR.gain = g;
    const poke = e => { if (!e.isTrusted) return; if (DS.st === 'wait') auto(); root.setTimeout(free, 60); };      // 컨트롤러로 누른 것(코드가 부른 click)은 크롬이 누른 것으로 안 친다
    for (const ev of ['pointerdown', 'click', 'keydown']) root.addEventListener(ev, poke, true);
    if (nav.mediaDevices && nav.mediaDevices.addEventListener) nav.mediaDevices.addEventListener('devicechange', async () => { if (GR.out !== 'usb') return auto(); if (!await GR.alive()) { GR.plain(); set('off'); } });      // 케이블을 뽑으면 보통 진동으로, 꽂으면 다시 잇는다
    for (const ev of ['gamepadconnected', 'gamepaddisconnected']) root.addEventListener(ev, paint);
    paint(); auto(); root.setInterval(paint, 1000);
  };
})(window);
