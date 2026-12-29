/* 대신 두어 보이기(SH) — 「힌트」 단추가 부른다. 손 하나가 누를 곳으로 가서 누르고, 화면 밑의 띠에 무엇을 왜 하는지 적는다. 보는 사람은 가만히 있으면 된다.
   사암진법 · 구리 사람 · 열두 물길이 함께 쓴다(build.py 가 이 파일을 KIT 에, show.css 를 style.css 뒤에 넣는다).

   SH.start({
     script: async s => { … },     보여 줄 차례. 아래 s 의 함수로 적는다
     done:   why => { … },         끝났거나('end') 그만두었을 때('stop') 한 번. 게임이 하던 판을 그대로 되돌려 놓는다
   })
     SH.back(G, keep, { … })       done 에서 쓴다: 판 G 를 시작할 때 베껴 둔 keep 과 똑같게 되돌린다(셋째 값만 다르게)
     s.say(글, { at: 칸 | [칸, …], hand: 칸, ms })   글을 적고 그 칸만 밝힌다(나머지는 어둡게). hand 를 주면 손이 그리로 가고, 안 주면 손은 숨는다.
                                            글을 읽을 만큼 기다린다. 멈춰 두면 「다음」을 누를 때까지 기다린다
     s.look(칸)                             손이 그 칸에 가서 머문다(대어 보기)
     s.press(칸, 할 일, 빨리)               손이 가서 누르고 할 일을 부른다. 밝힌 것을 걷어 판이 다 보이게 한다. 되풀이하는 누름은 빨리(참)
     s.until(() => 참)                      게임이 제 일을 마칠 때까지 기다린다
     s.ask(글, [[이름, 단추 글], …], 이름)  단추를 내놓고 고른 이름을 돌려준다. 셋째 값을 주면 가만히 있을 때 잠시 뒤 그것으로 이어 간다
   칸 = 요소 · 고르개(CSS 선택자, 걸리는 것 모두) · 요소를 돌려주는 함수. 다시 그려도 따라가도록 장면마다 새로 찾는다

   보는 동안 게임은 누름 · 글쇠 · 컨트롤러를 하나도 받지 않는다(여기서 먼저 받아 막는다):
     아무 데나 · Space · Enter · → · A = 다음      P · Y = 멈춤 / 이어서      S · X = 빠르기(느리게 · 보통 · 빠르게, 세 게임이 함께 기억한다)      Esc · B = 그만 보기 */
(function (root) {
  'use strict';
  const doc = root.document, STOP = { stop: true };
  const PACE = [['느리게', .6], ['보통', 1], ['빠르게', 1.8]], KEY = 'show.pace';
  const SH = root.SH = { on: false, held: false, rate: 1, log: [] };      // rate 는 검사에서만 바꾼다(빨리 돌려 보기) · log 는 이번에 적은 글들
  const HAND = '<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M19 3c-3.200 0-5.500 2.400-5.500 5.600v24.200l-3.300-3.500c-2.300-2.400-5.700-2.500-7.700-.6-2 2-1.900 4.800-.2 7.300l9.900 14.600C15 54.500 18.800 57 24 57h6.500C39 57 45 51 45 42.500V27.800c0-3-2.100-5-4.700-5-1.500 0-2.800.6-3.700 1.700-.6-2.400-2.500-3.900-4.900-3.900-1.600 0-3 .7-3.900 1.900-.7-1.500-2-2.400-3.300-2.600V8.600C24.500 5.400 22.200 3 19 3z"/><path class="ln" d="M27.800 24v8M36.600 25.500v7"/></svg>';
  let pace = 1; try { const v = root.localStorage.getItem(KEY); if (v !== null && PACE[+v]) pace = +v; } catch (e) { /* 저장이 막힌 곳 */ }
  let cfg = null, els = null, wake = null, picks = null, stopping = false, raf = 0, kept = null, born = 0, at0 = 0, drawn = '', marks = [], tip = null, pos = null;
  const now = () => root.performance.now();
  const live = () => { if (stopping) throw STOP; };

  function build() {
    if (els) return;
    const make = (id, html, host) => { const e = doc.createElement('div'); e.id = id; e.hidden = true; e.innerHTML = html; host.appendChild(e); return e; };
    const dim = make('showDim', '<svg aria-hidden="true"><defs><mask id="showMask"><rect width="100%" height="100%" fill="#fff"/><g fill="#000"></g></mask></defs><rect class="shade" width="100%" height="100%" mask="url(#showMask)"/><g class="rims"></g></svg>', doc.body);
    const hand = make('showHand', HAND, doc.body);
    const bar = make('showBar', '<i class="sh-time" aria-hidden="true"></i><p class="sh-say" aria-live="polite"></p><div class="sh-btns"></div>', doc.getElementById('app') || doc.body);
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '대신 두어 보이기');
    els = { dim, holes: dim.querySelector('mask g'), rims: dim.querySelector('.rims'), hand, bar, say: bar.querySelector('.sh-say'), btns: bar.querySelector('.sh-btns'), time: bar.querySelector('.sh-time') };
  }

  // ---------- 밝히는 자리와 손 ----------
  const find = t => typeof t === 'function' ? [].concat(t() || []) : typeof t === 'string' ? Array.from(doc.querySelectorAll(t)) : [t];
  const boxes = ts => ts.reduce((a, t) => a.concat(find(t)), []).filter(e => e && e.isConnected).map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
  function shade() {
    const rs = boxes(marks), u = root.JU.unit(), pad = 5 * u, key = rs.map(r => [r.left, r.top, r.width, r.height].map(Math.round).join()).join(';');
    if (key === drawn) return; drawn = key;
    els.dim.classList.toggle('on', rs.length > 0); if (!rs.length) return;
    els.holes.innerHTML = els.rims.innerHTML = rs.map(r => `<rect x="${(r.left - pad).toFixed(1)}" y="${(r.top - pad).toFixed(1)}" width="${(r.width + pad * 2).toFixed(1)}" height="${(r.height + pad * 2).toFixed(1)}" rx="${(8 * u).toFixed(1)}"/>`).join('');
  }
  // 손끝은 칸의 가운데보다 조금 아래를 짚는다(칸에 적힌 글을 덜 가리게). 다시 그려져 칸이 없어지면 있던 자리에 머문다
  function aim() { const r = tip && boxes([tip.t])[0]; if (r) tip.to = { x: r.left + r.width * .5, y: r.top + r.height * .66 }; return tip && tip.to; }
  function reach() {
    const to = aim(); els.hand.classList.toggle('on', !!to); if (!to) return;      // 숨어도 있던 자리(pos)는 기억한다: 다음에는 거기서 떠난다
    const k = tip.ms ? Math.min(1, (now() - tip.t0) / tip.ms) : 1, e = k < .5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2;
    pos = { x: tip.from.x + (to.x - tip.from.x) * e, y: tip.from.y + (to.y - tip.from.y) * e };
    els.hand.style.transform = `translate(${pos.x.toFixed(1)}px,${pos.y.toFixed(1)}px)`;
  }
  function frame() { raf = 0; if (!SH.on) return; shade(); reach(); raf = root.requestAnimationFrame(frame); }
  // 손을 옮긴다. 걸리는 시간(ms)을 돌려준다
  function point(t) {
    if (!t) { tip = null; return 0; }
    const r = boxes([t])[0]; if (!r) return 0;
    const to = { x: r.left + r.width * .5, y: r.top + r.height * .66 }, from = pos || { x: root.innerWidth * .5, y: els.bar.getBoundingClientRect().top }, far = Math.hypot(to.x - from.x, to.y - from.y) / root.JU.unit();
    tip = { t, from, to, t0: now(), ms: root.JU.fast || root.JU.calm ? 0 : Math.min(1250, 520 + far * .9) };
    return tip.ms;
  }
  // 제 안에서 굴러가는 칸(패가 많은 내 패 칸 …)에 가려 있으면 그 칸을 굴린다
  function unhide(e) {
    for (let p = e.parentElement; p && p !== doc.body; p = p.parentElement) {
      if (p.scrollHeight <= p.clientHeight + 2 || !/auto|scroll/.test(root.getComputedStyle(p).overflowY)) continue;
      const a = p.getBoundingClientRect(), b = e.getBoundingClientRect(); if (b.top < a.top) p.scrollTop += b.top - a.top - 8; else if (b.bottom > a.bottom) p.scrollTop += Math.min(b.top - a.top - 8, b.bottom - a.bottom + 8);
    }
  }
  // 굴러가는 화면(휴대폰)에서는 말하는 자리가 띠와 윗줄 사이에 오게 굴린다. 밑에 붙어 있는 책상(열두 물길의 내 패)이 있으면 그 위까지다
  let goal = 0, goalAt = -1e9; const calm = () => root.JU.fast || root.JU.calm, roll = top => { goal = Math.max(0, Math.min(top, doc.scrollingElement.scrollHeight - root.innerHeight)); goalAt = now(); root.scrollTo({ top: goal, behavior: calm() ? 'auto' : 'smooth' }); };
  function bring(ts) {
    const se = doc.scrollingElement; if (now() - goalAt < 900 && Math.abs(root.scrollY - goal) > 1) root.scrollTo({ top: goal, behavior: 'auto' });      // 아직 굴러가는 중이면 다 간 자리에서 잰다
    doc.documentElement.style.setProperty('--showh', els.bar.offsetHeight + 'px');
    ts.forEach(t => find(t).forEach(e => { if (e && e.isConnected) unhide(e); }));
    if (se.scrollHeight <= root.innerHeight + 2) return;
    const rs = boxes(ts), hud = doc.getElementById('hud'), stuck = hud && root.getComputedStyle(hud).position === 'sticky'; if (!rs.length) return;
    if (stuck && ts.some(t => find(t).some(e => e && hud.contains(e)))) { if (rs.some(r => r.top < 0)) roll(0); return; }      // 붙어 있는 윗줄의 것은 맨 위로 굴려야 다 나온다
    const desk = doc.getElementById('desk'), low = desk && root.getComputedStyle(desk).position === 'sticky' ? desk : null; if (low && ts.every(t => find(t).every(e => e && low.contains(e)))) return;      // 붙어 있는 책상 안의 것은 늘 보인다
    const a = (stuck ? hud.getBoundingClientRect().bottom : 0) + 10, b = (low || els.bar).getBoundingClientRect().top - 10;
    const top = Math.min(...rs.map(r => r.top)), bot = Math.max(...rs.map(r => r.bottom)); if (top >= a && bot <= b) return;
    roll(root.scrollY + (bot - top > b - a ? top - a : (top + bot) / 2 - (a + b) / 2));
  }

  // ---------- 때 ----------
  // ms 동안 쉰다. read 면 글을 읽는 때라서 멈춰 두면 시간이 안 간다. 「다음」이면 바로 끝난다. 화면이 가려지거나 첫 화면이 묻는 동안에도 안 간다
  function nap(ms, read) {
    live(); if ((root.JU.fast && !(read && SH.held)) || ms <= 0) return Promise.resolve().then(live);      // 연출을 끈 채로도 멈춰 두면 한 마디씩 볼 수 있다(검사)
    return new Promise((ok, no) => {
      let left = ms, last = now(), id = 0;
      const end = why => { root.cancelAnimationFrame(id); wake = null; if (read) els.time.style.transform = 'scaleX(0)'; if (why === 'stop') no(STOP); else ok(); };
      const go = () => {
        const t = now(), dt = Math.min(200, t - last) * SH.rate * PACE[pace][1]; last = t;
        if (!(read && SH.held) && !(root.PD && root.PD.held())) left -= dt;
        if (read) els.time.style.transform = `scaleX(${Math.max(0, left / ms).toFixed(3)})`;
        if (left <= 0) end(); else id = root.requestAnimationFrame(go);
      };
      wake = { end, read }; id = root.requestAnimationFrame(go);
    });
  }
  const reading = () => 1800 + 130 * els.say.textContent.replace(/\s/g, '').length;      // 소리 내어 읽는 빠르기에 밝힌 칸을 찾아볼 틈을 더한 것
  function write(html) { els.say.innerHTML = html; SH.log.push(els.say.textContent.replace(/\s+/g, ' ').trim()); }
  const S = {
    async say(html, o = {}) { live(); write(html); marks = o.at ? [].concat(o.at) : []; bring(marks); if (o.hand) point(o.hand); else tip = null; if (root.JU.fast) shade(); await nap(o.ms || reading(), true); live(); },
    async look(t) { live(); bring([t]); await nap(point(t)); live(); },
    async press(t, fn, quick) {
      live(); bring([t]); await nap(point(t) * (quick ? .75 : 1)); await nap(quick ? 80 : 260);
      els.hand.classList.add('tap'); if (pos) root.JU.ring(pos.x, pos.y, { color: '#ffd24a', r0: 6, r: 46, life: 320 });
      await nap(130); els.hand.classList.remove('tap'); live();
      marks = []; root.JU.rush = false; if (fn) fn(); await nap(quick ? 160 : 420); live();
    },
    async until(fn) { for (;;) { live(); if (fn()) { root.JU.rush = false; return; } await new Promise(r => root.setTimeout(r, root.JU.fast ? 0 : 40)); } },
    async rest(ms) { await nap(ms); live(); },
    async ask(html, list, auto) {
      live(); write(html); marks = []; tip = null; bring(marks); const held = SH.held; SH.held = false;
      const k = await new Promise((ok, no) => { picks = { ok, no, list }; buttons(); if (auto && !held) nap(reading() + 2500, true).then(() => ok(auto), no); });
      picks = null; if (wake) wake.end(); SH.held = held; buttons(); live(); return k;
    },
  };

  // ---------- 띠의 단추 ----------
  const kbd = (key, pad) => `<kbd class="keyonly">${key}</kbd><kbd class="padonly">${pad}</kbd>`;
  function buttons() {
    els.btns.innerHTML = picks ? picks.list.map(([k, t], i) => `<button class="${i ? '' : 'main'}" data-show="pick" data-v="${k}" data-k="sh${k}">${t}</button>`).join('')
      : `<button data-show="hold" data-k="shhold">${SH.held ? '이어서' : '멈춤'}${kbd('P', 'Y')}</button><button class="main" data-show="next" data-k="shnext">다음${kbd('Space', 'A')}</button><button data-show="pace" data-k="shpace" aria-label="빠르기 ${PACE[pace][0]}, 누르면 바뀐다">빠르기 <b>${PACE[pace][0]}</b>${kbd('S', 'X')}</button><button data-show="stop" data-k="shstop">그만 보기${kbd('Esc', 'B')}</button>`;
    els.bar.classList.toggle('asking', !!picks); els.bar.classList.toggle('held', SH.held); doc.documentElement.style.setProperty('--showh', els.bar.offsetHeight + 'px');
    if (root.PD) root.PD.sync();
  }
  function act(what, b) {
    if (!SH.on || now() - born < 350 && !root.JU.fast) return;      // 「힌트」를 두 번 누른 둘째 누름은 흘린다
    if (what === 'pick' && picks) { root.JU.play('tick', { g: .12 }); return picks.ok(b.dataset.v); }
    if (what === 'stop') { stopping = true; root.JU.rush = true; if (picks) picks.no(STOP); if (wake) wake.end('stop'); return; }
    if (picks) return;
    if (what === 'hold') { SH.held = !SH.held; root.JU.play('tick', { g: .12 }); return buttons(); }
    if (what === 'pace') { pace = (pace + 1) % PACE.length; try { root.localStorage.setItem(KEY, pace); } catch (e) { /* 저장이 막힌 곳 */ } root.JU.play('tick', { g: .12 }); return buttons(); }
    if (what === 'next') { if (wake) wake.end(); else root.JU.rush = true; }      // 게임이 움직이는 동안에는 그 움직임을 빨리 돌린다
  }
  const inBar = t => t && t.closest ? t.closest('#showBar button') : null;
  // 게임보다 먼저(창에서 · 내려가는 길에) 듣고 아래로 내려보내지 않는다
  function hear(e) {
    if (!SH.on) return;
    if (e.type === 'keydown' || e.type === 'keyup') {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.stopImmediatePropagation(); if (!/^F\d+$/.test(e.key)) e.preventDefault(); if (e.type === 'keyup' || e.repeat) return;
      const ls = Array.from(els.btns.querySelectorAll('button')), cur = ls.indexOf(doc.activeElement), step = d => { const b = ls[(cur < 0 ? (d > 0 ? 0 : ls.length - 1) : (cur + d + ls.length) % ls.length)]; doc.body.classList.add('kb'); if (b) b.focus(); };
      if (e.key === 'Escape' || e.key === 'Backspace') return act('stop');
      if (e.key === 'Tab') return step(e.shiftKey ? -1 : 1);
      if (e.key === 'Enter' || e.key === ' ') { const b = ls[cur] || (picks ? ls[0] : null); if (!b) return act('next'); act(b.dataset.show, b); if (!b.isConnected && SH.on) { const same = els.btns.querySelector(`[data-k="${b.dataset.k}"]`); if (same) same.focus(); } return; }
      if (picks) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') step(e.key === 'ArrowRight' ? 1 : -1); return; }
      if (e.key === 'ArrowRight') return act('next');
      if (e.code === 'KeyP' || e.key === 'p') return act('hold');
      if (e.code === 'KeyS' || e.key === 's') return act('pace');
      return;
    }
    e.stopImmediatePropagation();
    if (e.type !== 'click') return;
    e.preventDefault(); const b = inBar(e.target); if (b) { act(b.dataset.show, b); if (b.isConnected) b.blur(); } else if (!(e.target.closest && e.target.closest('#showBar'))) act('next');
  }
  const EVS = ['pointerdown', 'pointerup', 'pointermove', 'pointerover', 'pointerout', 'pointercancel', 'mousedown', 'mouseup', 'mousemove', 'mouseover', 'dblclick', 'contextmenu', 'dragstart', 'click', 'keydown', 'keyup', 'focusin'];
  const pads = ['root', 'ctx', 'pick', 'key', 'zone', 'wrap', 'scroll', 'back', 'on', 'dir', 'move', 'any'];
  function takePad(on) {
    const c = root.PD && root.PD.cfg; if (!c) return;
    if (!on) { pads.forEach(k => { c[k] = kept[k]; }); kept = null; return; }
    kept = {}; pads.forEach(k => { kept[k] = c[k]; });
    Object.assign(c, { root: () => els.bar, ctx: () => picks ? 'showask' : 'show', pick: ls => ls.find(b => b.classList.contains('main')) || ls[0] || null, key: null, zone: null, wrap: () => true, scroll: () => doc.scrollingElement,
      back: () => () => act('stop'), on: { y: () => act('hold'), x: () => act('pace') }, dir: null, move: () => root.JU.play('tick', { g: .05 }), any: () => root.JU.unlock() });
  }

  // ---------- 시작과 끝 ----------
  SH.start = async c => {
    if (SH.on) return; build();
    cfg = c; stopping = false; marks = []; tip = pos = null; drawn = ''; picks = wake = null; born = now(); at0 = root.scrollY;
    SH.on = true; SH.held = false; SH.log = []; root.JU.rush = false;
    if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
    EVS.forEach(k => root.addEventListener(k, hear, true)); takePad(true);
    els.say.textContent = ''; els.bar.hidden = els.dim.hidden = els.hand.hidden = false; doc.documentElement.classList.add('showing'); buttons();
    root.dispatchEvent(new root.Event('resize'));      // 화면이 띠만큼 줄었다: 배율과 판 위의 선을 다시 잰다
    root.JU.enter(els.bar, { y: 40, ms: 220, s: 1 }); frame();
    let why = 'end';
    try { await c.script(S); } catch (e) { why = 'stop'; if (e !== STOP) { why = 'error'; root.console.error(e); } }      // 보여 주다 잘못돼도 하던 판은 되돌려 놓는다
    SH.on = false; SH.held = false; stopping = true; marks = []; picks = wake = null; root.cancelAnimationFrame(raf); raf = 0; root.JU.rush = false;
    EVS.forEach(k => root.removeEventListener(k, hear, true)); takePad(false);
    els.dim.classList.remove('on'); els.hand.classList.remove('on', 'tap'); els.bar.hidden = els.dim.hidden = els.hand.hidden = true; doc.documentElement.classList.remove('showing'); doc.documentElement.style.removeProperty('--showh');
    root.dispatchEvent(new root.Event('resize'));
    cfg = null; c.done(why); root.scrollTo(0, at0); if (root.PD) root.PD.sync();
  };
  // 판을 갈아 끼웠다가 되돌리기: G 를 keep 과 똑같게 한다. 보는 동안 새로 생긴 값은 지운다
  SH.back = (G, keep, more) => { Object.keys(G).forEach(k => { if (!(k in keep)) delete G[k]; }); return Object.assign(G, keep, more); };
  SH.stop = () => act('stop');
  SH.waiting = () => picks ? 'ask' : wake && wake.read ? 'say' : '';      // 검사가 본다: 글을 읽는 때인가 · 고르기를 기다리는 때인가
})(window);
