/* 페이지 안에서 도는 가상 손: 진짜 자판 사건을 보내 걷고 집고 일한다. ui.cjs 와 pad.cjs 가 함께 쓴다(pad.cjs 는 HAND.dev 로 가짜 컨트롤러를 끼운다) */
window.HAND = (() => {
  const G = K.G, me = {}, key = (c, d) => me.dev ? me.dev(c, d) : document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true, cancelable: true })), on = {}, SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const set = (c, v) => { if (!!on[c] !== !!v) { on[c] = v; key(c, v); } }, tick = (n = 1) => { for (let i = 0; i < n; i++) K.frame(1 / 30, true); }, stop = () => { for (const c in on) set(c, 0); };
  const cell = ch => [Math.round(ch.x + (G.S.W - 1) / 2), Math.round(ch.z + (G.S.H - 1) / 2)];
  function walk(s, max = 260) {
    const S = G.S, goal = new Map(); for (const [c, r] of s.tiles) for (const [a, b] of SIDE) if (!S.solid(c + a, r + b)) goal.set((c + a) + ',' + (r + b), [c, r]);
    for (let n = 0; n < max && G.S === S && !G.ended; n++) {
      const ch = S.chefs[S.me], [c0, r0] = cell(ch); if (S.aim(ch) === s && goal.has(c0 + ',' + r0)) { stop(); tick(); if (S.aim(ch) === s) return true; }
      const prev = new Map([[c0 + ',' + r0, null]]), q = [[c0, r0]]; let hit = null; while (q.length) { const [c, r] = q.shift(); if (goal.has(c + ',' + r)) { hit = [c, r]; break; } for (const [a, b] of SIDE) { const k = (c + a) + ',' + (r + b); if (S.solid(c + a, r + b) || prev.has(k)) continue; prev.set(k, [c, r]); q.push([c + a, r + b]); } } if (!hit) { stop(); return false; }
      const path = []; for (let p = hit; p; p = prev.get(p.join())) path.unshift(p); let tx, tz; if (path.length === 1) { const [c, r] = goal.get(path[0].join()); tx = S.wx(c); tz = S.wz(r); } else { tx = S.wx(path[1][0]); tz = S.wz(path[1][1]); if (path[1][0] - c0 ? Math.abs(ch.z - S.wz(r0)) > .22 : Math.abs(ch.x - S.wx(c0)) > .22) { tx = S.wx(c0); tz = S.wz(r0); } }
      const dx = tx - ch.x, dz = tz - ch.z, hz = Math.abs(dx) > Math.abs(dz); set('ArrowRight', hz && dx > .04); set('ArrowLeft', hz && dx < -.04); set('ArrowDown', !hz && dz > .04); set('ArrowUp', !hz && dz < -.04); tick();
    }
    stop(); return false;
  }
  const tap = c => { set(c, 1); tick(2); set(c, 0); tick(2); };
  // 연습 글이 시키는 대로만 한다. 끝까지 갔으면 { ok, n, log }
  function follow(max = 260, look) {
    const log = []; let n = 0, same = 0, was = ''; while (G.tut && n++ < max) {
      if (look) look(); const r = K.lesson(); if (!r) { tick(2); continue; } const [s, t] = r, txt = t.replace(/<[^>]+>/g, ''); if (txt !== was) { log.push(txt); same = 0; was = txt; } else if (++same > 14) return { ok: false, n, log, stuck: txt, st: s && s.type };
      if (!s) { tap('KeyQ'); continue; } if (s.run && s.make && !s.make.steps[s.step].hold) { tick(6); continue; } if (!walk(s)) return { ok: false, n, log, far: txt, st: s.type };
      const at = q => txt.trim().startsWith(K.keyName(q)); if (at('x')) { set('KeyE', 1); for (let i = 0; i < 60 && G.tut && K.lesson() && K.lesson()[0] === s; i++) { tick(); if (!s.run) break; } set('KeyE', 0); tick(2); continue; }
      if (/누르고 있기/.test(txt)) { set('Space', 1); for (let i = 0; i < 80 && G.tut; i++) { tick(); const q = K.lesson(); if (!q || q[1] !== t) break; } set('Space', 0); tick(2); } else if (at('a')) tap('Space'); else tick(6);
    }
    return { ok: !G.tut, n, log };
  }
  return Object.assign(me, { walk, tap, set, stop, tick, follow });
})();
