/* 잔 떨림(GR) — 떨림을 네모 토막이 아니라 획 셋으로 적고, 기기마다 낼 수 있는 만큼 잘게 그려 낸다.
     GR.hit(언제, 세기, { d 잦아드는 ms · lo 0 가볍고 높다 ~ 1 묵직하고 낮다 · f Hz · snap 첫머리의 딱 · pan -1 왼손 ~ 1 오른손 })      부딪침
     GR.grains(언제, 길이, { n 몇 알 · a 세기 · wild 세기가 들쭉날쭉 · jit 때가 들쭉날쭉 · pace 1 고르다 · 2 뒤로 갈수록 뜸하다 · .5 뒤로 갈수록 잦다 · env · d · lo · f · pan })      알갱이(비 · 불 · 모래 · 긁힘)
     GR.hum(언제, 길이, { a · lo · f 또는 [처음, 끝] · env · beat 초에 몇 번 일렁이나 · depth 얼마나 깊이 · rough 거칠기 · pan })      울림(차오름 · 잦아듦 · 맥놀이 · 문지름)
   악보 = 획의 배열. 같은 악보와 같은 씨(seed)는 어디서나 같은 알갱이로 풀린다. 그래서 그림 · 소리 · 떨림이 한 알까지 맞는다.
     GR.play(악보, { k 세기 곱 · seed · at 몇 ms 뒤 })      GR.playSteps(옛 표의 걸음, …)      GR.stop()
   내보내는 길(GR.out):
     pad   보통 컨트롤러. 모터 둘(가벼운 것 · 묵직한 것)의 세기를 16ms 마다 새로 준다. 크롬에서 닌텐도 방식으로 잡힌 것은 GR.nin 을 볼 것
     usb   듀얼센스를 USB 로 꽂았을 때. 네 채널짜리 소리 장치로 잡히고 셋째 · 넷째 채널이 왼손 · 오른손의 떨림판이다. 떨림의 물결을 그대로 보낸다
     bt    듀얼센스를 블루투스로 이었을 때(실험). WebHID 로 3000Hz 물결을 64바이트씩 보낸다
     phone 떨 줄 아는 휴대폰 · none 아무것도 없다 */
(function (root) {
  'use strict';
  const GR = root.GR = { out: 'none', gain: 1, still: false, slow: false, name: '' };
  const S = GR.S = 16;                                                   // 모터에 세기를 다시 주는 간격(ms)
  const SINK = GR.SINK = 55;                                             // 모터가 잦아드는 데 걸리는 어림(ms)
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, x) => a + (b - a) * x;
  const roll = seed => { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  GR.roll = roll;

  // ---------- 획 ----------
  GR.hit = (t, a, o) => Object.assign({ k: 'hit', t, a, d: 12, lo: .4, snap: 0, pan: 0 }, o);
  GR.grains = (t, dur, o) => Object.assign({ k: 'grains', t, dur, n: 10, a: .4, d: 5, lo: .1, wild: .5, jit: .5, pace: 1, env: 'flat', snap: 0, pan: 0 }, o);
  GR.hum = (t, dur, o) => Object.assign({ k: 'hum', t, dur, a: .5, lo: .5, env: 'bell', beat: 0, depth: 1, rough: 0, pan: 0 }, o);
  // 악보를 뒤로 밀거나 세기를 곱한다
  GR.shift = (score, t, k = 1) => score.map(s => Object.assign({}, s, { t: s.t + t, a: s.a * k }));
  // 한쪽 손으로 기울인다(-1 왼손 ~ 1 오른손). 화면 왼쪽에서 난 일은 왼손에 온다
  GR.toward = (score, side) => side ? score.map(s => Object.assign({}, s, { side })) : score;
  // 화면의 요소(또는 가로 자리 px)가 어느 손 쪽인가. most: 끝에 있을 때 얼마나 기우나(1 이면 다른 손에는 안 온다)
  GR.sideOf = (at, most = .6) => { const b = at && at.getBoundingClientRect ? at.getBoundingClientRect() : null, x = typeof at === 'number' ? at : b && b.width ? b.left + b.width / 2 : NaN; return x === x ? clamp((x / (root.innerWidth || 1) - .5) * 2.5, -1, 1) * most : 0; };
  const freq = lo => 300 * Math.pow(62 / 300, lo);                       // 가벼운 결 300Hz ~ 묵직한 결 62Hz
  const at2 = (v, x) => Array.isArray(v) ? lerp(v[0], v[1], x) : v, lean1 = (pan, s) => clamp(pan + (s.side || 0), -1, 1);
  // 0 ~ 1 사이의 세기 변화
  function env(e, x) {
    if (x < 0 || x > 1) return 0;
    if (Array.isArray(e)) { for (let i = 1; i < e.length; i++) if (x <= e[i][0]) { const [x0, y0] = e[i - 1], [x1, y1] = e[i]; return x1 === x0 ? y1 : lerp(y0, y1, (x - x0) / (x1 - x0)); } return e[e.length - 1][1]; }
    if (e === 'up') return Math.pow(x, 1.5) * Math.min(1, (1 - x) / .03);                 // 차오르다 뚝 그친다
    if (e === 'down') return Math.min(1, x / .02) * Math.pow(1 - x, 1.6);                  // 잦아든다
    if (e === 'bell') return Math.pow(Math.sin(Math.PI * x), 1.2);
    return Math.min(1, x / .05, (1 - x) / .05);                                            // flat
  }
  GR.env = env;
  // 알갱이를 부딪침 하나하나로 푼다. 돌려주는 것: { hits, hums, dur }
  GR.expand = (score, seed = 7) => {
    const r = roll(seed), hits = [], hums = []; let dur = 0;
    for (const s of score) {
      if (s.k === 'hit') hits.push({ t: s.t, a: s.a, d: s.d, lo: s.lo, f: s.f || freq(s.lo), snap: s.snap, pan: lean1(s.pan, s) });
      else if (s.k === 'hum') hums.push(s);
      else for (let i = 0; i < s.n; i++) {
        const x0 = s.n > 1 ? Math.pow(i / (s.n - 1), s.pace) : 0, x = clamp(x0 + (r() - .5) * s.jit * 2 / s.n, 0, 1);
        const g = r() + r() + r() - 1.5, m = lerp(1, Math.min(1.5, Math.exp(g * 1.1 - .25)), s.wild), lo = at2(s.lo, x), a = s.a * env(s.env, clamp(x, .02, .98)) * m;
        const f = (s.f ? at2(s.f, x) : freq(lo)) * (1 + (r() - .5) * .24), pan = lean1(s.pan === 'wander' ? (r() - .5) * 1.8 : at2(s.pan, x), s);
        if (a > .02) hits.push({ t: s.t + x * s.dur, a, d: s.d * (.7 + r() * .6), lo, f, snap: s.snap, pan, grain: true });
      }
    }
    hits.sort((p, q) => p.t - q.t);
    for (const h of hits) dur = Math.max(dur, h.t + h.d * 5); for (const h of hums) dur = Math.max(dur, h.t + h.dur);
    return { hits, hums, dur };
  };

  // ---------- 물결(듀얼센스의 떨림판 · 그림 · 소리로 듣기) ----------
  const side = p => [Math.min(1, 1 - p), Math.min(1, 1 + p)];
  GR.wave = (score, rate = 3000, seed = 7) => {
    const x = GR.expand(score, seed), n = Math.ceil((x.dur + 12) / 1000 * rate), L = new Float32Array(n), R = new Float32Array(n), r = roll(seed + 991);
    for (const h of x.hits) {
      const i0 = Math.round(h.t / 1000 * rate), m = Math.ceil(h.d * 6 / 1000 * rate) + 2, [pl, pr] = side(h.pan); let ph = 0;
      for (let i = 0; i < m; i++) {
        const k = i0 + i; if (k >= n) break; const ms = i / rate * 1000;
        ph += 2 * Math.PI * h.f * (1 + .35 * Math.exp(-ms / 9)) / rate;
        let v = Math.min(1, ms / .7) * Math.exp(-ms / h.d) * Math.sin(ph); if (h.snap && ms < 9) v += h.snap * .7 * Math.exp(-ms / 1.7) * Math.sin(2 * Math.PI * 420 * ms / 1000);
        v *= h.a; L[k] += v * pl; R[k] += v * pr;
      }
    }
    for (const h of x.hums) {
      const i0 = Math.round(h.t / 1000 * rate), m = Math.round(h.dur / 1000 * rate); let ph = r() * 6, lp = 0, hp = 0;
      for (let i = 0; i < m; i++) {
        const k = i0 + i; if (k >= n) break; const u = i / m, f = h.f ? at2(h.f, u) : freq(at2(h.lo, u)), c = Math.min(.9, 2 * Math.PI * f * 1.8 / rate); ph += 2 * Math.PI * f / rate;
        lp += c * ((r() * 2 - 1) - lp); hp += c * .25 * (lp - hp);                                       // 거친 결: 낮은 데와 높은 데를 덜어 낸 잡음
        const am = h.beat ? 1 - h.depth * .5 * (1 - Math.cos(2 * Math.PI * h.beat * i / rate)) : 1, v = h.a * env(h.env, u) * am * (Math.sin(ph) * (1 - .7 * h.rough) + (lp - hp) * 1.5 * h.rough), [pl, pr] = side(lean1(at2(h.pan, u), h));
        L[k] += v * pl; R[k] += v * pr;
      }
    }
    const soft = v => Math.tanh(v * 1.15) / Math.tanh(1.15); for (let i = 0; i < n; i++) { L[i] = clamp(soft(L[i]), -1, 1); R[i] = clamp(soft(R[i]), -1, 1); }
    return { L, R, rate, dur: n / rate * 1000 };
  };
  // 옛 표(네모 토막)를 듀얼센스에서 견주려고 모터처럼 흉내 낸 물결: 묵직한 모터 62Hz · 가벼운 모터 170Hz, 켜고 끌 때 조금 늦는다
  GR.waveSteps = (steps, rate = 3000) => {
    const T = Math.max(...steps.map(s => s[0] + s[1])) + 120, n = Math.ceil(T / 1000 * rate), L = new Float32Array(n), kw = 1 - Math.exp(-1000 / rate / 12), kh = 1 - Math.exp(-1000 / rate / 24); let w = 0, h = 0;
    for (let i = 0; i < n; i++) { const t = i / rate * 1000; let W = 0, H = 0; for (const [at, ms, x, y] of steps) if (t >= at && t < at + ms) { W = x; H = y; } w += (W - w) * kw; h += (H - h) * kh; L[i] = clamp(.8 * w * Math.sin(2 * Math.PI * 170 * t / 1000) + .95 * h * Math.sin(2 * Math.PI * 62 * t / 1000), -1, 1); }
    return { L, R: L, rate, dur: T };
  };

  // ---------- 모터 둘 ----------
  // 획을 16ms 칸으로 나눈 두 줄: w 가벼운 모터 · h 묵직한 모터. 겹친 획은 힘으로 더한다
  GR.motor = (score, seed = 7) => {
    const x = GR.expand(score, seed), n = Math.ceil(x.dur / S) + 1, w = new Float32Array(n), h = new Float32Array(n), r = roll(seed + 77);
    const lean = (lo, pan) => clamp(lo - pan * .28, 0, 1);                // 모터가 둘인 패드는 묵직한 것이 왼쪽, 가벼운 것이 오른쪽에 있다. 왼쪽 것은 조금 묵직하게, 오른쪽 것은 조금 가볍게 옮긴다
    const put = (i, a, lo) => { if (i < 0 || i >= n) return; const p = a * Math.min(1, 2 * (1 - lo)), q = a * Math.min(1, 2 * lo); w[i] += p * p; h[i] += q * q; };
    let left = 0, lt = 0;                                                  // 앞 알갱이가 모터에 남긴 힘
    for (const e of x.hits) {
      const now = left * Math.exp(-(e.t - lt) / SINK); if (e.grain && e.a < now * 1.15) continue; if (e.a > now) { left = e.a; lt = e.t; }      // 앞의 알에 묻혀 안 느껴질 잔 알은 보내지 않는다. 그 사이에 모터가 잦아들어야 다음 알이 또렷하다
      const i0 = Math.round(e.t / S), D = Math.max(e.d * 1.1, 10), a = e.a * (e.d < 9 ? 1.3 : 1), hold = Math.round(e.a * e.lo * 2.6);      // 아주 짧은 알은 모터가 다 못 따라오므로 조금 세게, 묵직한 것은 무거운 추가 도는 동안(두세 칸) 그대로 민다
      for (let j = 0; ; j++) { const v = a * Math.exp(-Math.max(0, j - hold) * S / D); if (v < .05 && j) break; put(i0 + j, v, lean(e.lo, e.pan)); if (!j && e.snap) put(i0, a * e.snap * .7, 0); }
    }
    for (const e of x.hums) for (let i = Math.floor(e.t / S); i * S < e.t + e.dur; i++) {
      const t = (i + .5) * S - e.t, u = t / e.dur; if (u < 0 || u > 1) continue;
      const am = e.beat ? 1 - e.depth * .5 * (1 - Math.cos(2 * Math.PI * e.beat * t / 1000)) : 1; put(i, e.a * env(e.env, u) * am * (1 - e.rough * .75 * r()), lean(at2(e.lo, u), lean1(at2(e.pan, u), e)));
    }
    for (let i = 0; i < n; i++) { w[i] = Math.min(1, Math.sqrt(w[i])); h[i] = Math.min(1, Math.sqrt(h[i])); }
    return { w, h, n };
  };
  GR.motorSteps = steps => { const T = Math.max(...steps.map(s => s[0] + s[1])), n = Math.ceil(T / S), w = new Float32Array(n), h = new Float32Array(n); for (let i = 0; i < n; i++) for (const [at, ms, x, y] of steps) if ((i + .5) * S >= at && (i + .5) * S < at + ms) { w[i] = x; h[i] = y; } return { w, h, n }; };

  const now = () => root.performance.now(), nav = root.navigator || {};
  const pads = () => { try { return Array.from((nav.getGamepads && nav.getGamepads()) || []).filter(p => p && p.connected !== false && p.vibrationActuator && p.vibrationActuator.playEffect); } catch (e) { return []; } };
  // 크롬은 닌텐도 프로 컨트롤러(와 그 흉내를 내는 패드)에 묵직한 쪽을 왼손으로 90%, 가벼운 쪽을 오른손으로 10% 세기로만 보낸다(크롬의 device/gamepad/nintendo_controller.cc).
  // 그대로 두면 가벼운 결이 손에 안 오므로 묵직한 쪽에도 실어 보낸다
  const nin = p => /057e|nintendo|pro controller|joy-?con/i.test(p.id || '') && /Chrome\//.test(nav.userAgent || ''), NIN = .7;
  GR.nin = () => pads().some(nin);
  // 듀얼센스에 모터 흉내 떨림을 한 번이라도 보내면 떨림판이 소리를 안 받는 일이 있다. 그래서 떨림판으로 잇는 중이거나(hold) 이었으면 그 패드에는 모터 떨림을 보내지 않는다
  const sony = p => /dualsense|054c[^0-9a-f]+(product: *)?(0ce6|0df2)/i.test(p.id || ''), fine = () => GR.out === 'usb' || GR.out === 'bt';
  GR.sony = () => pads().some(sony); GR.isSony = sony; GR.hold = false;
  GR.rumbled = null;                                                    // 듀얼센스에 모터 떨림을 보냈을 때 부를 것(dual.js 가 적어 둔다: 그 뒤로는 깨우거나 다시 꽂아야 떨림판이 듣는다)
  const motors = () => fine() || GR.hold ? pads().filter(p => !sony(p)) : pads();
  const tracks = []; let timer = 0, lw = 0, lh = 0, sent = 0;
  function send(w, h, ms, x = [w, h]) {                                    // x: 닌텐도 방식 컨트롤러에 보낼 값
    if (root.__grain) root.__grain.push([Math.round(now()), +w.toFixed(2), +h.toFixed(2)]);
    for (const p of motors()) try { const [a, b] = nin(p) ? x : [w, h], q = p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: ms, weakMagnitude: a, strongMagnitude: b }); if (q && q.catch) q.catch(() => {}); if (GR.rumbled && sony(p)) GR.rumbled(p); } catch (e) { /* 떨지 못하는 기기 */ }
    lw = w; lh = h; sent = now();
  }
  function pump() {
    timer = 0; const t = now(), M = GR.slow ? 2 : 1, on = v => { v = Math.min(1, Math.sqrt(v) * GR.gain); return v < .03 ? 0 : v; }; let w = 0, h = 0, x = 0, y = 0;       // w h 모두 · x y 그 가운데 새 악보의 몫. slow: 무선이 밀리는 컨트롤러에는 두 칸(32ms)마다, 그 사이의 가장 센 값을
    for (let i = tracks.length - 1; i >= 0; i--) { const q = tracks[i], j = Math.floor((t - q.t0) / S); if (j >= q.n) { tracks.splice(i, 1); continue; } if (j + M <= 0) continue; let a = 0, b = 0; for (let n = Math.max(0, j); n < Math.min(q.n, j + M); n++) { a = Math.max(a, q.w[n]); b = Math.max(b, q.h[n]); } w += a * a; h += b * b; if (!q.raw) { x += a * a; y += b * b; } }
    const lean = [on(w + y), on(h + x * NIN)]; w = on(w); h = on(h);
    if (Math.abs(w - lw) > .015 || Math.abs(h - lh) > .015 || ((w || h) && t - sent > S * 3)) send(w, h, w || h ? S * 6 * M : 1, lean);      // 값이 바뀔 때만 보내고, 그대로면 끊기기 전에 잇는다
    if (tracks.length) timer = root.setTimeout(pump, Math.max(2, S * M - (now() - t)));
  }
  const onMotor = (m, at, k, raw) => { tracks.push({ raw, t0: now() + at, n: m.n, w: m.w.map(v => v * k), h: m.h.map(v => v * k) }); if (!timer) pump(); };
  function onPhone(m, k) { const out = []; let on = false, len = 0; for (let i = 0; i <= m.n; i++) { const v = i < m.n && Math.max(m.w[i], m.h[i]) * k > .24; if (v === on) len += S; else { if (on || out.length) out.push(len); on = v; len = S; } } try { if (out.length) nav.vibrate(out); } catch (e) { /* 떨지 못하는 기기 */ } }

  // ---------- 듀얼센스: USB 소리 장치의 셋째 · 넷째 채널 ----------
  let U = null;                                                          // { ctx, bus }
  const SONY = /dualsense|wireless controller/i;
  GR.outputs = async () => (await nav.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput');
  // 크롬은 마이크를 허락해야 소리 장치의 이름을 보여 준다. 파일로 연 창(file:)에서는 허락해도 안 보여 주고, 미리 보기 창에서는 물을 수도 없다(크롬 158 에서 확인)
  GR.named = () => { try { const q = root.document.permissionsPolicy || root.document.featurePolicy; return root.location.protocol !== 'file:' && !!nav.mediaDevices && 'setSinkId' in root.AudioContext.prototype && (!q || q.allowsFeature('microphone')); } catch (e) { return false; } };
  const four = c => (c.destination.maxChannelCount || 2) >= 4;
  // 소리 틀을 연다. 창을 한 번도 누르지 않았으면 크롬이 열어 주지 않는다(컨트롤러 단추는 누른 것으로 안 친다)
  async function openCtx(id) { const c = new root.AudioContext({ latencyHint: 'interactive' }); if (id) await c.setSinkId(id); await Promise.race([c.resume(), new Promise(r => root.setTimeout(r, 900))]); if (c.state === 'running') return c; try { c.close(); } catch (e) { /* 이미 닫힘 */ } return null; }
  function wire(ctx, name, id) {
    const q = four(ctx), d = ctx.destination; d.channelCount = q ? 4 : 2; d.channelCountMode = 'explicit'; d.channelInterpretation = 'discrete';
    const bus = ctx.createGain(), sp = ctx.createChannelSplitter(2), mg = ctx.createChannelMerger(q ? 4 : 2); bus.channelCount = 2; bus.channelCountMode = 'explicit';
    bus.connect(sp); sp.connect(mg, 0, q ? 2 : 0); sp.connect(mg, 1, q ? 3 : 1); mg.connect(d);
    if (U) try { U.ctx.close(); } catch (e) { /* 이미 닫힘 */ }
    U = { ctx, bus, id, q }; GR.out = 'usb'; GR.hold = false; GR.name = name; return { ok: true, four: q, name, named: !!id };
  }
  // 이름이 보이면 이름으로 찾고, 안 보이면 맥의 소리 출력(기본 장치)이 네 채널인지 본다. 네 채널이면 그것이 듀얼센스다(노트북 스피커와 이어폰은 둘). 둘 다 아니고 물을 수 있으면 마이크를 물어 이름을 읽는다
  // 돌려주는 것: { ok, four } 또는 { why: 'old' 브라우저가 못 한다 | 'click' 창을 먼저 눌러야 한다 | 'route' 소리 출력을 바꿔야 한다 | 'denied' 허락하지 않음 | 'none' 못 찾음, list: 보이는 장치 }
  // two: 크롬이 듀얼센스를 두 채널로만 볼 때. 맥의 「오디오 MIDI 설정」에서 왼쪽 · 오른쪽을 뒤 왼쪽 · 뒤 오른쪽으로 돌려놓았으면 두 채널로도 떨림판에 닿는다
  // quiet: 아무것도 묻지 않고 될 때만 잇는다(게임을 열 때). route: 전에 기본 장치로 이은 적이 있으면 그것도 본다. pair: 두 채널로 이은 적이 있으면 두 채널이어도 된다
  GR.usb = async ({ two, quiet, route, pair } = {}) => {
    if (!root.AudioContext) return { why: 'old' };
    const seek = async () => (GR.named() ? await GR.outputs() : []).find(d => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications' && SONY.test(d.label));
    try {
      let dev = two ? null : await seek();
      if (!dev) {
        if (quiet && !route) return { why: 'none' };
        const c = await openCtx(); if (!c) return { why: 'click' }; if (four(c) || two) return wire(c, '소리 출력'); c.close(); if (quiet || !GR.named()) return { why: 'route' };
        try { (await nav.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); } catch (e) { return { why: e && e.name === 'NotFoundError' ? 'none' : 'denied', list: [] }; }      // 이름만 읽고 바로 끈다
        dev = await seek(); if (!dev) return { why: 'none', list: (await GR.outputs()).filter(d => d.deviceId !== 'default' && d.label).map(d => ({ id: d.deviceId, name: d.label })) };
      }
      const ctx = await openCtx(dev.deviceId); if (!ctx) return { why: 'click' }; if (quiet && !pair && !four(ctx)) { ctx.close(); return { why: 'two' }; } const def = (await GR.outputs()).find(o => o.deviceId === 'default');
      return Object.assign(wire(ctx, dev.label, dev.deviceId), { stolen: !!(def && SONY.test(def.label)) });
    } catch (e) { return { why: e && e.name === 'NotAllowedError' ? 'denied' : 'old', say: String(e && e.message || e) }; }
  };
  // 아직 꽂혀 있나. 케이블을 뽑으면 소리 장치가 사라진다
  GR.alive = async () => { if (!U) return false; try { return U.id ? (await GR.outputs()).some(d => d.deviceId === U.id) : !U.q || four(U.ctx); } catch (e) { return true; } };
  const RATE = 8000;
  function onUsb(w, at, k) { if (U.ctx.state !== 'running') U.ctx.resume().catch(() => {}); const A = U.ctx, b = A.createBuffer(2, w.L.length, RATE), s = A.createBufferSource(), g = A.createGain(); b.copyToChannel(w.L, 0); b.copyToChannel(w.R, 1); s.buffer = b; g.gain.value = k * GR.gain; s.connect(g); g.connect(U.bus); s.start(A.currentTime + at / 1000); U.live = (U.live || new Set()).add(s); s.onended = () => U.live.delete(s); }

  // ---------- 듀얼센스: 블루투스(WebHID) ----------
  // 보고 0x32(141바이트) = 차례 1 + 0x11 묶음(7바이트 · 마지막이 세는 수) + 0x12 묶음(부호 있는 8비트 · 왼손 오른손 번갈아 64개) + 빈칸 + CRC32. 만든 사람: egormanga/SAxense
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let j = 0; j < 8; j++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; t[i] = c >>> 0; } return t; })();
  GR.crc = bytes => { let c = 0xFFFFFFFF; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
  GR.packet = (samples, n) => {
    const d = new Uint8Array(141); d.set([0, 0x91, 7, 0xFE, 0, 0, 0, 0, 0xFF, n & 255, 0x92, 64]); d.set(new Uint8Array(samples.buffer, samples.byteOffset, 64), 12);
    const head = new Uint8Array(139); head[0] = 0xA2; head[1] = 0x32; head.set(d.subarray(0, 137), 2); const c = GR.crc(head); d[137] = c & 255; d[138] = c >>> 8 & 255; d[139] = c >>> 16 & 255; d[140] = c >>> 24 & 255; return d;
  };
  let B = null;                                                          // { dev, ring, head(쓴 데), n, t0 }
  const BT = 3000, FR = 32;                                              // 한 묶음 = 32칸(왼 · 오른) = 10.67ms
  const HID = [{ vendorId: 0x054C, productId: 0x0CE6 }, { vendorId: 0x054C, productId: 0x0DF2 }];
  const report = (dev, id) => { for (const c of dev.collections || []) for (const r of c.outputReports || []) if (r.reportId === id) return r; return null; };
  async function hid(quiet) { if (!nav.hid) return null; const [dev] = quiet ? (await nav.hid.getDevices()).filter(d => HID.some(h => h.vendorId === d.vendorId && h.productId === d.productId)) : await nav.hid.requestDevice({ filters: HID }); if (dev && !dev.opened) await dev.open(); return dev || null; }
  GR.bt = async () => {
    if (!nav.hid) return { why: 'old' };
    try {
      const dev = await hid(); if (!dev) return { why: 'cancel' }; if (!report(dev, 0x32)) return { why: 'cable' };                    // 케이블로 꽂힌 것은 USB 길로
      try { await dev.receiveFeatureReport(0x05); } catch (e) { /* 이미 깨어 있다 */ }                                                     // 이것을 읽으면 블루투스의 온전한 꼴로 바뀐다
      B = { dev, ring: new Float32Array(BT * 2 * 12), n: 0, sent: 0, t0: now(), idle: 0, on: false }; GR.out = 'bt'; GR.name = dev.productName; return { ok: true, name: dev.productName };
    } catch (e) { return { why: e && e.name === 'SecurityError' ? 'click' : 'hid', say: String(e && e.message || e) }; }
  };
  // 케이블로 꽂은 듀얼센스가 예전 방식(모터 흉내)에 머물러 있으면 떨림판이 소리를 안 받는다. 빈 보고 하나로 되돌린다. quiet: 전에 고른 적이 있을 때만, 묻지 않고
  GR.wake = async quiet => { try { const dev = await hid(quiet); if (!dev) return false; const r = report(dev, 0x02); if (!r) return false; const bits = (r.items || []).reduce((a, i) => a + i.reportSize * i.reportCount, 0); await dev.sendReport(0x02, new Uint8Array(Math.max(1, bits >> 3))); return true; } catch (e) { return false; } };
  function btPump() {
    if (!B || !B.on) return; const due = Math.floor((now() - B.t0) / 1000 * BT / FR) + 2, N = B.ring.length;
    if (due - B.sent > 8) B.sent = due - 2;                              // 창이 멈췄다 돌아오면 밀린 것은 버린다
    while (B.sent < due) { const s = new Int8Array(64), p = (B.sent * FR * 2) % N; let any = false; for (let i = 0; i < 64; i++) { const v = clamp(B.ring[(p + i) % N], -1, 1); s[i] = Math.round(v * 127); B.ring[(p + i) % N] = 0; if (s[i]) any = true; } B.idle = any ? 0 : B.idle + 1; B.dev.sendReport(0x32, GR.packet(s, B.n++)).catch(() => {}); B.sent++; }
    if (B.idle > 60) { B.on = false; return; } root.setTimeout(btPump, 5);
  }
  function onBt(w, at, k) {
    if (!B.on) { B.on = true; B.idle = 0; B.t0 = now(); B.sent = 0; B.ring.fill(0); btPump(); }
    const N = B.ring.length, p0 = (Math.floor((now() - B.t0 + at) / 1000 * BT) + FR * 3) * 2; for (let i = 0; i < w.L.length && i * 2 < N - 256; i++) { B.ring[(p0 + i * 2) % N] += w.L[i] * k * GR.gain; B.ring[(p0 + i * 2 + 1) % N] += w.R[i] * k * GR.gain; }
  }

  // ---------- 틀기 ----------
  // 지금 무엇이 떨 수 있나. 듀얼센스를 켜 두었으면 그대로 둔다
  GR.look = () => { if (GR.out === 'usb' || GR.out === 'bt') return GR.out; GR.out = pads().length ? 'pad' : /Android/i.test(nav.userAgent || '') && nav.vibrate ? 'phone' : 'none'; return GR.out; };
  GR.plain = () => { if (U) try { U.ctx.close(); } catch (e) { /* 닫힘 */ } U = null; B = null; GR.out = 'none'; return GR.look(); };
  const go = (mk, wv, o) => { if (GR.still) return; const k = o.k === undefined ? 1 : o.k, at = o.at || 0; GR.look(); if (GR.out === 'usb') onUsb(wv(RATE), at, k); if (GR.out === 'bt') onBt(wv(BT), at, k); if (fine() && !motors().length) return; if (GR.out === 'phone') root.setTimeout(() => onPhone(mk(), k), at); else if (GR.out !== 'none' || root.__grain) onMotor(mk(), at, k, o.raw); };
  GR.play = (score, o = {}) => go(() => GR.motor(score, o.seed), r => GR.wave(score, r, o.seed), o);
  GR.playSteps = (steps, o = {}) => go(() => GR.motorSteps(steps), r => GR.waveSteps(steps, r), Object.assign({ raw: true }, o));      // raw: 지금 게임이 보내는 그대로
  GR.stop = () => { tracks.length = 0; if (lw || lh) send(0, 0, 1); if (U && U.live) for (const s of U.live) try { s.stop(); } catch (e) { /* 끝남 */ } if (B) B.ring.fill(0); if (GR.out === 'phone') try { nav.vibrate(0); } catch (e) { /* 못 떤다 */ } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
