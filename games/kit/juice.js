/* 손맛 틀(JU) — 소리(물건 소리는 녹음 · 가락은 합성) · 손에 오는 떨림 · 멈칫 · 흔들림 · 튐 · 조각 · 숫자 올리기 · 박자 맞춰 차례로 울리기.
   games/ 의 게임이 함께 쓴다. build.py 가 이 파일과 녹음(sounds.js)을 게임 페이지에 그대로 넣는다. 녹음이 없으면 모두 합성으로 친다.
   소리는 하나하나가 「(A, t, o) → 소리 마디들을 A.out 에 잇는 함수」라서, 같은 함수를 OfflineAudioContext 에 돌려 파형을 잴 수 있다(kit/test/sound.cjs). */
(function (root) {
  'use strict';
  const JU = root.JU = { muted: false, still: false, synth: false, fast: false, rush: false, calm: false, A: null };   // muted 소리 끔 · still 진동 끔 · synth 녹음을 안 쓴다(검사)
  const doc = root.document;
  JU.fast = !!(root.location && /[?&]fast=1/.test(root.location.search));
  JU.calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- 음 ----------
  // 다섯 음 음계 둘. 밝은 쪽(솔 라 도 레 미)은 맞혔을 때, 어두운 쪽(라 도 레 미 솔)은 틀렸을 때 쓴다. 모든 가락이 이 안에서만 움직여서 소리끼리 부딪치지 않는다.
  JU.BRIGHT = [0, 2, 5, 7, 9]; JU.DARK = [0, 3, 5, 7, 10]; JU.BASE = 196;
  JU.note = (i, dark) => { const s = dark ? JU.DARK : JU.BRIGHT, n = s.length, o = Math.floor(i / n), k = ((i % n) + n) % n; return JU.BASE * Math.pow(2, (o * 12 + s[k]) / 12); };

  // ---------- 소리 장치 ----------
  function chain(ctx) {                                   // 소리 → 크기 → 누르개(겹쳐 울려도 찢어지지 않게) → 스피커
    const out = ctx.createGain(), comp = ctx.createDynamicsCompressor();
    out.gain.value = .8;
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 10; comp.attack.value = .002; comp.release.value = .16;
    out.connect(comp); comp.connect(ctx.destination);
    const n = Math.floor(ctx.sampleRate * 1.2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let s = 22222;                                        // 씨앗이 정해진 잡음: 잴 때마다 같은 파형이 나온다
    for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    return { ctx, out, noise: b };
  }
  JU.chain = chain;
  JU.unlock = () => {
    if (JU.fast) return;
    if (JU.A) { if (JU.A.ctx.state === 'suspended') JU.A.ctx.resume().catch(() => {}); return; }
    try { const C = root.AudioContext || root.webkitAudioContext; JU.A = chain(new C()); } catch (e) { JU.A = null; }
  };
  const live = () => { const A = JU.A; if (!A || JU.muted || JU.fast) return null; if (A.ctx.state === 'running') return A; A.ctx.resume().catch(() => {}); return null; };   // 잠든 장치에는 쌓아 두지 않는다

  // ---------- 소리 조각 ----------
  // 떨림 하나: f 에서 f2 로 미끄러지고, a 초 만에 커졌다가 dur 초에 걸쳐 사라진다
  function osc(A, t, o) {
    const c = A.ctx, s = c.createOscillator(), g = c.createGain(), dur = o.dur || .2, a = o.a || .004;
    s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t);
    if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || dur));
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.f * (o.vibAmt || .012), t + dur * .6); l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur + .05); }
    const lv = Math.max(.0002, o.g || .3), top = o.drive ? 1 : lv;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(top, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let last = s;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); f.Q.value = o.q || .7; last.connect(f); last = f; }
    last.connect(g); last = g;
    if (o.drive) {                                        // 낮은 소리를 살짝 찌그러뜨려 배음을 얹는다: 작은 스피커(노트북 · 휴대폰)는 150Hz 아래를 못 내서, 배음이 없으면 북이 안 들린다
      const w = c.createWaveShaper(), k = o.drive, n = 1024, cv = new Float32Array(n), v = c.createGain();
      for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); }
      w.curve = cv; v.gain.value = lv; last.connect(w); w.connect(v); last = v;
    }
    last.connect(o.to || A.out); s.start(t); s.stop(t + dur + .03);
  }
  // 잡음 한 줌: 거르개(type · f → f2)를 지나 dur 초에 걸쳐 사라진다
  function nz(A, t, o) {
    const c = A.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), dur = o.dur || .08, a = o.a || .002;
    s.buffer = A.noise; s.loop = true; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur); f.Q.value = o.q || .9;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, o.g || .3), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.to || A.out); s.start(t, (o.off || 0) % 1); s.stop(t + dur + .03);
  }
  JU.osc = osc; JU.nz = nz;

  // ---------- 녹음 ----------
  // sounds.js 의 WAV(16비트 · 한 채널)를 직접 풀어 쓴다. 풀어 둔 값은 소리 장치와 상관이 없어서 재는 장치(OfflineAudioContext)에서도 같은 소리가 난다.
  const RECD = root.JU_REC || (typeof JU_REC !== 'undefined' ? JU_REC : null) || { ref: {}, wav: {} }, REF = RECD.ref || {}, pcm = {};
  function pcmOf(name) {
    if (name in pcm) return pcm[name];
    let r = null;
    try {
      const b64 = RECD.wav[name];
      if (b64) {
        const bin = root.atob(b64), n = bin.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
        const v = new DataView(u.buffer); let p = 12, sr = 0, d = null;
        while (p + 8 <= n) {
          const id = bin.substr(p, 4), len = v.getUint32(p + 4, true);
          if (id === 'fmt ') sr = v.getUint32(p + 12, true);
          else if (id === 'data') { const m = Math.min(len, n - p - 8) >> 1; d = new Float32Array(m); for (let k = 0; k < m; k++) d[k] = v.getInt16(p + 8 + k * 2, true) / 32768; }
          p += 8 + len + (len & 1);
        }
        if (sr && d && d.length) r = { sr, d };
      }
    } catch (e) { r = null; }
    return (pcm[name] = r);
  }
  function bufOf(A, name) {
    const m = A.bufs || (A.bufs = {}); if (name in m) return m[name];
    const p = pcmOf(name); let b = null;
    if (p) { try { b = A.ctx.createBuffer(1, p.d.length, p.sr); b.getChannelData(0).set(p.d); } catch (e) { b = null; } }
    return (m[name] = b);
  }
  // 녹음 하나를 튼다. names 를 차례로 돌려 가며(같은 녹음이 잇달아 나오지 않는다) 칠 때마다 높이를 아주 조금 흔든다. o.i 를 주면 그 번호의 녹음을 흔들지 않고 튼다.
  // o.g 크기 · o.rate 빠르기(높이) · o.dur 이만큼만 틀고 줄인다. 녹음이 없으면 false 를 돌려주고, 부른 쪽이 합성으로 친다.
  function rec(A, t, names, o = {}) {
    if (JU.synth) return false;
    const list = names.filter(n => bufOf(A, n)); if (!list.length) return false;
    const turn = A.turn || (A.turn = {}), fixed = o.i !== undefined, k = fixed ? o.i : (turn[names[0]] = (turn[names[0]] || 0) + 1);
    const b = bufOf(A, list[k % list.length]), c = A.ctx, src = c.createBufferSource(), g = c.createGain();
    const rate = Math.max(.25, Math.min(4, (o.rate || 1) * (fixed ? 1 : 1 + (((k * .618034) % 1) - .5) * .05)));
    const lv = Math.max(.0002, o.g === undefined ? 1 : o.g), len = b.duration / rate, dur = o.dur ? Math.min(len, o.dur) : len;
    src.buffer = b; src.playbackRate.value = rate;
    g.gain.setValueAtTime(lv, t);
    if (dur < len) { g.gain.setValueAtTime(lv, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
    src.connect(g); g.connect(o.to || A.out); src.start(t); src.stop(t + dur + .02);
    return true;
  }
  JU.rec = rec; JU.recs = () => Object.keys(RECD.wav || {}).filter(n => pcmOf(n)); JU.REF = REF;

  // ---------- 악기 ----------
  const S = JU.SFX = {};
  // 목탁: 속 빈 나무. 단추를 누를 때
  S.wood = (A, t, o = {}) => { const f = o.f || 830, g = o.g || .5; if (rec(A, t, ['wood1', 'wood2'], { g: g * 1.2, rate: f / (REF.wood || 830) })) { osc(A, t, { f, dur: .07, g: g * .3, a: .001 }); return; }      // 녹음(나무를 친 소리)에 제 음의 울림을 얹어, 높이가 달라도 음이 또렷하다
    osc(A, t, { f, dur: .085, g: g * .9, a: .001 }); osc(A, t, { f: f * 1.51, dur: .05, g: g * .45, a: .001 }); nz(A, t, { f: f * 2.4, dur: .014, g: g * .7, q: 1.2 }); };
  // 딱: 얇고 마른 나무(죽비 · 서랍 닿는 소리)
  S.clack = (A, t, o = {}) => { const g = o.g || .5; if (rec(A, t, ['clack'], { g: g * .85, rate: (o.f || 1250) / (REF.clack || 1250) })) return; nz(A, t, { f: 2600, dur: .02, g: g, q: .8 }); osc(A, t, { f: o.f || 1250, dur: .035, g: g * .5, a: .001, type: 'triangle' }); };
  // 북: 낮고 둥근 가죽. f 가 낮을수록 크고 무겁다
  S.drum = (A, t, o = {}) => { const f = o.f || 96, g = o.g || .85, dur = o.dur || .34; osc(A, t, { f: f * 1.75, f2: f, glide: .045, dur, g: g * .8, a: .002, drive: 2.6 }); osc(A, t, { f: f * 3.1, f2: f * 2.1, glide: .03, dur: dur * .4, g: g * .3, a: .002 }); nz(A, t, { f: 620, f2: 260, dur: .055, g: g * .6, q: .7 }); nz(A, t, { f: 2200, dur: .01, g: g * .3, q: .8 }); };
  // 북 테: 따닥
  S.rim = (A, t, o = {}) => { const g = o.g || .45; if (rec(A, t, ['rim'], { g: g * .68 })) return; nz(A, t, { f: 1800, dur: .018, g, q: 2 }); osc(A, t, { f: 620, dur: .04, g: g * .6, a: .001, type: 'triangle' }); };
  // 징: 여러 쇠 떨림이 서로 조금 어긋나 울렁인다. 큰 마무리에만
  S.gong = (A, t, o = {}) => {
    const f = o.f || 147, g = o.g || .5, dur = o.dur || 2.4;
    [[1, 1], [1.004, .7], [1.49, .5], [2.02, .42], [2.035, .3], [2.74, .22], [3.42, .12]].forEach(([m, v], i) => osc(A, t, { f: f * m * 1.025, f2: f * m, glide: .5, dur: dur * (1 - i * .09), g: g * v * .5, a: .012 }));
    nz(A, t, { type: 'bandpass', f: 520, dur: .09, g: g * .5, q: .6 });
  };
  // 꽹: 얇은 쇠. 아주 짧게, 경고에만
  S.kkwaeng = (A, t, o = {}) => { const g = o.g || .25; if (rec(A, t, ['kkwaeng'], { g: g * 2.3, dur: .2 })) return; [1180, 1890, 2930, 4120].forEach((f, i) => osc(A, t, { f, dur: .16 - i * .02, g: g * (1 - i * .18), a: .001, type: 'triangle' })); nz(A, t, { type: 'highpass', f: 5000, dur: .05, g: g * .5 }); };
  // 맑은 종(편경처럼): 맞혔을 때의 가락
  S.chime = (A, t, o = {}) => { const f = o.f || JU.note(5), g = o.g || .24, dur = o.dur || .9; osc(A, t, { f, dur, g, a: .003 }); osc(A, t, { f: f * 2.76, dur: dur * .5, g: g * .3, a: .002 }); osc(A, t, { f: f * 5.4, dur: dur * .22, g: g * .1, a: .001 }); };
  // 줄 뜯기(가야금처럼): 뜯는 순간 살짝 높았다가 내려앉고, 끝에 떤다
  S.pluck = (A, t, o = {}) => { const f = o.f || JU.note(5), g = o.g || .32, dur = o.dur || .6; osc(A, t, { f: f * 1.03, f2: f, glide: .03, dur, g, a: .002, type: 'triangle', vib: o.vib || 0, vibAmt: .014 }); osc(A, t, { f: f * 2, dur: dur * .35, g: g * .25, a: .002, type: 'sawtooth', lp: 3200, lp2: 700 }); nz(A, t, { f: 2400, dur: .012, g: g * .35 }); };
  // 엽전: 얇은 구리가 부딪치는 소리. i 를 주면 조금씩 다른 높이
  S.coin = (A, t, o = {}) => { const k = 1 + ((o.i || 0) % 5) * .035, g = o.g || .22; if (rec(A, t, ['coin1', 'coin2', 'coin3'], { g: g * 1.5, i: o.i === undefined ? undefined : o.i, rate: o.i === undefined ? 1 : k })) return; osc(A, t, { f: 2680 * k, dur: .11, g, a: .001 }); osc(A, t, { f: 4010 * k, dur: .08, g: g * .6, a: .001 }); osc(A, t, { f: 5370 * k, dur: .05, g: g * .3, a: .001 }); nz(A, t, { type: 'highpass', f: 6000, dur: .012, g: g * .5 }); };
  // 붓: 종이를 쓸고 지나간다
  S.brush = (A, t, o = {}) => rec(A, t, ['brush1', 'brush2'], { g: (o.g || .34) * .45, dur: (o.dur || .2) + .03 }) || nz(A, t, { f: 700, f2: 2600, dur: o.dur || .2, g: o.g || .34, q: .7, a: .03, off: o.off || .1 });
  // 종이: 넘기거나 밀 때
  S.paper = (A, t, o = {}) => { if (rec(A, t, ['paper1', 'paper2'], { g: (o.g || .3) * 1.3, dur: (o.dur || .11) + .07 })) return; nz(A, t, { f: 4200, f2: 3000, dur: o.dur || .11, g: o.g || .3, q: .6, a: .012, off: o.off || .3 }); nz(A, t, { f: 900, dur: .05, g: (o.g || .3) * .4, q: .5, off: .5 }); };
  // 서랍: 나무가 밀려 나오다 턱에 걸린다
  S.slide = (A, t, o = {}) => { const g = o.g || .3; if (rec(A, t, ['slide'], { g: g * .85, i: 0 })) return; nz(A, t, { type: 'lowpass', f: 260, f2: 620, dur: .15, g, q: .6, a: .02, off: .7 }); S.clack(A, t + .14, { g: g * .9, f: 760 }); };
  // 도장: 쾅. 맨 앞의 딱(높은 소리) + 몸통(낮게 떨어지는 소리) + 책상이 울리는 꼬리. 세 겹이 한 점에서 같이 난다
  S.stamp = (A, t, o = {}) => {
    const g = o.g || 1;
    if (rec(A, t, ['stamp1', 'stamp2', 'stamp3'], { g: g * 1.05 })) { osc(A, t, { f: 84, f2: 41, glide: .1, dur: .3, g: g * .3, a: .002, drive: 2 }); return; }   // 녹음(책상을 내리찍는 소리)에 책상이 울리는 낮은 꼬리만 얹는다
    nz(A, t, { f: 3200, dur: .012, g: g * .8, q: .7 }); nz(A, t, { type: 'lowpass', f: 1400, f2: 240, dur: .07, g: g * .7, q: .5 });
    osc(A, t, { f: 420, f2: 150, glide: .05, dur: .09, g: g * .7, a: .001, type: 'triangle' });                 // 나무 책상을 친 「탁」(작은 스피커에서도 남는 가운데 소리)
    osc(A, t, { f: 168, f2: 58, glide: .07, dur: .26, g: g * .8, a: .001, drive: 3 }); osc(A, t, { f: 84, f2: 41, glide: .1, dur: .34, g: g * .5, a: .002, drive: 2 });
    nz(A, t + .012, { type: 'lowpass', f: 520, f2: 140, dur: .2, g: g * .32, q: .4, off: .9 });
  };
  // 둑: 틀렸을 때. 낮고 막힌 소리(귀를 찌르지 않게 높은 쪽을 깎았다)
  S.thud = (A, t, o = {}) => { const g = o.g || .7; if (rec(A, t, ['thud1', 'thud2'], { g: g * 1.05 })) return; osc(A, t, { f: 118, f2: 62, glide: .12, dur: .3, g: g * .8, a: .002, drive: 2.2 }); osc(A, t, { f: 110, dur: .22, g: g * .35, type: 'sawtooth', lp: 520, lp2: 180 }); osc(A, t, { f: 116.5, dur: .22, g: g * .35, type: 'sawtooth', lp: 520, lp2: 180 }); nz(A, t, { type: 'lowpass', f: 500, dur: .05, g: g * .5 }); };
  // 맥: 한 번 뛴다. depth 0(얕게 뜸) ~ 1(깊이 가라앉음) · tight 0(느슨) ~ 1(팽팽) · g 크기
  S.beat = (A, t, o = {}) => {
    const d = o.depth === undefined ? .5 : o.depth, tight = o.tight || 0, g = o.g || .5, f = 150 - d * 62, dur = .2 - tight * .1 + d * .06;
    osc(A, t, { f: f * 1.6, f2: f, glide: .05 - tight * .02, dur, g: g * .85, a: .004 + (1 - tight) * .01, drive: 1.8 + tight });
    nz(A, t, { f: 560 - d * 260 + tight * 700, dur: .03 + (1 - tight) * .015, g: g * (.5 + tight * .5 - d * .15), q: .8 });
    if (o.string) osc(A, t, { f: f * 3, dur: .12, g: g * .22, type: 'triangle', a: .002 });            // 弦: 줄을 누른 듯한 떨림을 얹는다
    if (o.roll) osc(A, t + .07, { f: f * 1.35, f2: f * .95, glide: .05, dur: dur * .8, g: g * .45, a: .012 });   // 滑: 구슬이 굴러 한 번 더 민다
  };
  // 짧은 삑(숫자가 올라갈 때): 음계의 음 하나
  S.tick = (A, t, o = {}) => { const f = o.f || JU.note(5); osc(A, t, { f, dur: o.dur || .055, g: o.g || .2, a: .001, type: 'triangle' }); osc(A, t, { f: f * 2, dur: .03, g: (o.g || .2) * .35, a: .001 }); };
  // 톡: 쪽지가 붙을 때
  S.pop = (A, t, o = {}) => { const f = o.f || 420; osc(A, t, { f, f2: f * 1.9, glide: .05, dur: .08, g: o.g || .24, a: .002 }); };
  // 휙: 화면이 넘어갈 때
  S.whoosh = (A, t, o = {}) => nz(A, t, { f: o.up ? 400 : 2400, f2: o.up ? 2400 : 400, dur: o.dur || .22, g: o.g || .3, q: .8, a: .05, off: .2 });
  // 방울: 딸랑(다음 사람이 들어올 때)
  S.bell = (A, t, o = {}) => { const g = o.g || .16; [0, .09].forEach((d, i) => { osc(A, t + d, { f: 2093 * (i ? 1.19 : 1), dur: .22, g, a: .001 }); osc(A, t + d, { f: 2093 * 2.7 * (i ? 1.19 : 1), dur: .08, g: g * .3, a: .001 }); }); };
  // 부채: 촤락 펴지는 소리(세 번 빠르게 스친다)
  S.fan = (A, t, o = {}) => rec(A, t, ['fan1', 'fan2'], { g: (o.g || .3) * .6 }) || [0, .035, .07].forEach((d, i) => nz(A, t + d, { f: 1800 + i * 900, dur: .045, g: (o.g || .3) * (1 - i * .15), q: 1.1, a: .004, off: .13 * i }));
  // 솥: 쇠솥 뚜껑이 닿는다(단로의 화로). 녹음이 없으면 얇은 쇠 소리로
  S.pot = (A, t, o = {}) => { const g = o.g || .3; if (rec(A, t, ['pot'], { g: g * 1.2, rate: o.rate || 1, dur: o.dur, i: 0 })) return; [640, 1010, 1730].forEach((f, i) => osc(A, t, { f, dur: .4 - i * .1, g: g * (.5 - i * .12), a: .002, type: 'triangle' })); };
  // 불: 화르륵 붙는다
  S.fire = (A, t, o = {}) => { const g = o.g || .3; if (rec(A, t, ['ignite'], { g: g * 1.0, rate: o.rate || 1, dur: o.dur, i: 0 })) return; nz(A, t, { type: 'lowpass', f: 300, f2: 1400, dur: o.dur || .5, g, q: .5, a: .12, off: .4 }); };
  // 실이 끊어진다: 팅
  S.snap = (A, t, o = {}) => { const g = o.g || .3; if (rec(A, t, ['snap'], { g: g * 1.2, i: 0 })) return; nz(A, t, { type: 'bandpass', f: 3200, dur: .12, g, a: .001, q: .6 }); osc(A, t, { f: 1800, f2: 300, glide: .1, dur: .12, g: g * .4, type: 'triangle' }); };
  // 가락: 음계의 음 번호들을 gap 초 간격으로. inst 는 위의 악기 이름
  S.run = (A, t, o = {}) => (o.notes || [5, 6, 7, 9]).forEach((n, i) => S[o.inst || 'chime'](A, t + i * (o.gap || .075), { f: JU.note(n, o.dark), g: (o.g || .14) * (i === (o.notes || [0, 0, 0, 0]).length - 1 ? 1.15 : 1), dur: o.dur }));

  // 지금 울린다. at 은 몇 초 뒤
  // o.at 은 몇 초 뒤, o.t 는 소리 시계의 시각(박에 맞출 때)
  JU.play = (name, o) => { const A = live(); if (!A || !S[name]) return; try { S[name](A, (o && o.t) || A.ctx.currentTime + ((o && o.at) || 0), o || {}); } catch (e) { /* 소리 하나가 안 나도 놀이는 간다 */ } };

  // ---------- 박(박자를 이어 가는 바닥 소리) ----------
  // 맥박 · 북 박처럼 놀이 내내 이어지는 박. 소리 시계로 미리 예약해서 화면이 바빠도 박이 흔들리지 않는다.
  const bed = JU.bed = { on: false, bpm: 72, fn: null, onBeat: null, i: 0, next: 0, t0: 0, timer: 0, hold: false };
  function pump() {
    const A = live(); if (!A || !bed.on || bed.hold) { if (A) bed.next = Math.max(bed.next, A.ctx.currentTime + .05); return; }
    const now = A.ctx.currentTime; if (bed.next < now) bed.next = now + .03;
    while (bed.next < now + .12) {
      const w = bed.next, i = bed.i++; let step = 60 / Math.max(20, bed.bpm), gap = 1;
      try { const r = bed.fn && bed.fn(A, w, i); if (typeof r === 'number') gap = r; } catch (e) { /* 박 하나를 건너뛴다 */ }
      if (bed.onBeat) root.setTimeout(bed.onBeat, Math.max(0, (w - now) * 1000), i);
      bed.t0 = w; bed.next = w + step * gap;
    }
  }
  bed.start = (fn, bpm, onBeat) => { bed.fn = fn; bed.bpm = bpm || bed.bpm; bed.onBeat = onBeat || null; bed.i = 0; bed.next = 0; bed.t0 = 0; bed.on = true; if (!bed.timer && !JU.fast) bed.timer = root.setInterval(pump, 30); };
  // 박을 잘게 나눈 다음 칸이 오는 때: { t: 소리 시계의 시각, ms: 지금부터 몇 ms 뒤, step: 한 칸의 길이(ms) }. 칸은 0.2초를 넘지 않게 나눈다.
  // 누른 순간의 소리는 바로 내고, 뒤따르는 소리(증상이 적히는 소리 같은 것)를 이 칸에 맞추면 박을 타는 것처럼 들린다. 박이 안 돌면 바로
  bed.grid = () => {
    const A = live(), beat = 60 / Math.max(20, bed.bpm); let div = 1; while (beat / div > .2) div *= 2;
    const step = beat / div;
    if (!A || !bed.on || !bed.t0) return { t: 0, ms: 0, step: step * 1000 };
    const now = A.ctx.currentTime, k = Math.ceil((now + .015 - bed.t0) / step), t = bed.t0 + k * step;
    return { t, ms: Math.max(0, (t - now) * 1000), step: step * 1000 };
  };
  bed.stop = () => { bed.on = false; if (bed.timer) { root.clearInterval(bed.timer); bed.timer = 0; } };
  if (doc) doc.addEventListener('visibilitychange', () => { bed.hold = doc.hidden; });

  // ---------- 때 맞추기 ----------
  JU.wait = ms => new Promise(r => (JU.fast || JU.rush || ms <= 0) ? r() : root.setTimeout(r, ms));
  // 멈칫: 움직이던 것이 ms 동안 그대로 얼었다가 간다. 세게 친 순간을 눈에 남긴다
  JU.stop = ms => {
    if (JU.fast || JU.rush || JU.calm || !doc || !doc.getAnimations) return Promise.resolve();
    const an = doc.getAnimations().filter(a => a.playState === 'running'); an.forEach(a => a.pause());
    return new Promise(r => root.setTimeout(() => { an.forEach(a => { try { a.play(); } catch (e) { /* 그새 지워진 것 */ } }); r(); }, ms));
  };
  // 차례로: 하나하나 fn 을 부르고 gap 만큼 쉰다. 뒤로 갈수록 빨라진다(accel < 1)
  JU.cadence = async (items, fn, o = {}) => { let g = o.gap || 150; for (let i = 0; i < items.length; i++) { await fn(items[i], i); await JU.wait(g); g = Math.max(o.min || 60, g * (o.accel || .9)); } };

  // ---------- 움직임 ----------
  // 화면 배율: 스타일이 --u(설계 1px 의 실제 길이 · kit/fit.py)를 정해 둔 게임에서는 흔들림 · 튀는 조각도 같은 배율로 키운다. 안 정한 게임은 1.
  let unit = 0, probe = null;
  JU.unit = () => {
    if (unit) return unit;
    if (!doc || !doc.body) return 1;
    if (!probe) { probe = doc.createElement('i'); probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:fixed;left:0;top:0;width:calc(100 * var(--u, 1px));height:0;visibility:hidden;pointer-events:none'; doc.body.appendChild(probe); root.addEventListener('resize', () => { unit = 0; }); }
    unit = probe.getBoundingClientRect().width / 100 || 1;
    return unit;
  };
  const anim = (el, frames, opt) => { if (!el || !el.animate || JU.fast) return null; try { return el.animate(frames, opt); } catch (e) { return null; } };
  // 흔들림: 세게 맞은 판이 덜덜 떨다 멎는다
  JU.shake = (el, o = {}) => {
    const p = (o.power || 8) * JU.unit() * (JU.calm ? .25 : 1), n = o.n || 7, fr = [{ transform: 'translate(0,0)' }];
    for (let i = 1; i < n; i++) { const k = 1 - i / n, sx = (i % 2 ? 1 : -1) * p * k, sy = ((i * 7) % 3 - 1) * p * .55 * k; fr.push({ transform: `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) rotate(${((o.rot || 0) * k * (i % 2 ? 1 : -1)).toFixed(2)}deg)` }); }
    fr.push({ transform: 'translate(0,0)' });
    return anim(el, fr, { duration: o.ms || 280, easing: 'linear' });
  };
  // 튐: 커졌다가 살짝 눌렸다가 제자리
  JU.punch = (el, o = {}) => anim(el, [{ transform: `scale(${o.from || 1})` }, { transform: `scale(${o.s || 1.16})`, offset: .28 }, { transform: 'scale(.97)', offset: .62 }, { transform: 'scale(1)' }], { duration: o.ms || 240, easing: 'cubic-bezier(.2,.8,.3,1)' });
  // 눌림: 위에서 눌려 납작해졌다가 튀어 오른다
  JU.squash = (el, o = {}) => anim(el, [{ transform: 'scale(1,1)' }, { transform: `scale(${1 + (o.k || .12)},${1 - (o.k || .12)})`, offset: .25 }, { transform: `scale(${1 - (o.k || .12) * .5},${1 + (o.k || .12) * .6})`, offset: .6 }, { transform: 'scale(1,1)' }], { duration: o.ms || 260, easing: 'ease-out' });
  // 떨어져 꽂힘: 위에서 크게 내려와 쾅(도장)
  JU.slam = (el, o = {}) => anim(el, [{ transform: `scale(${o.from || 2.6}) rotate(${o.rot0 || -14}deg)`, opacity: 0 }, { transform: `scale(.92) rotate(${o.rot || -6}deg)`, opacity: 1, offset: .55 }, { transform: `scale(1.05) rotate(${o.rot || -6}deg)`, offset: .75 }, { transform: `scale(1) rotate(${o.rot || -6}deg)`, opacity: 1 }], { duration: o.ms || 220, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' });
  // 들어옴 · 나감
  JU.enter = (el, o = {}) => anim(el, [{ transform: `translate(${(o.x || 0) * JU.unit()}px,${(o.y === undefined ? 14 : o.y) * JU.unit()}px) scale(${o.s || .96})`, opacity: 0 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: o.ms || 200, easing: 'cubic-bezier(.2,.9,.3,1.2)', delay: o.delay || 0, fill: 'backwards' });
  JU.leave = (el, o = {}) => anim(el, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(o.x || 0) * JU.unit()}px,${(o.y === undefined ? -18 : o.y) * JU.unit()}px) rotate(${o.rot || 0}deg)`, opacity: 0 }], { duration: o.ms || 200, easing: 'ease-in', fill: 'forwards' });
  JU.mid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  // ---------- 번쩍 · 조각 · 떠오르는 글 ----------
  let fx = null, parts = [], raf = 0, flashEl = null;
  function layer() {
    if (fx || !doc || JU.fast) return fx;
    fx = doc.createElement('canvas'); fx.id = 'ju-fx'; fx.setAttribute('aria-hidden', 'true');
    fx.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90';
    doc.body.appendChild(fx);
    flashEl = doc.createElement('div'); flashEl.setAttribute('aria-hidden', 'true'); flashEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:89;opacity:0';
    doc.body.appendChild(flashEl);
    return fx;
  }
  function draw() {
    raf = 0; if (!fx) return;
    const dpr = Math.min(2, root.devicePixelRatio || 1), w = root.innerWidth, h = root.innerHeight;
    if (fx.width !== Math.round(w * dpr) || fx.height !== Math.round(h * dpr)) { fx.width = Math.round(w * dpr); fx.height = Math.round(h * dpr); }
    const c = fx.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const now = root.performance.now(); let alive = 0;
    for (const p of parts) {
      const k = (now - p.t0) / p.life; if (k >= 1) continue; alive++;
      const dt = Math.min(.05, (now - p.t) / 1000); p.t = now;
      if (p.ring) { c.globalAlpha = (1 - k) * .8; c.strokeStyle = p.color; c.lineWidth = p.size * (1 - k) + 1; c.beginPath(); c.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3)), 0, 6.283); c.stroke(); continue; }
      p.vy += p.grav * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt;
      c.globalAlpha = k < .7 ? 1 : (1 - k) / .3; c.fillStyle = p.color;
      const s = p.size * (p.shrink ? 1 - k * .7 : 1);
      if (p.shape === 'dot') { c.beginPath(); c.arc(p.x, p.y, s, 0, 6.283); c.fill(); }
      else { c.save(); c.translate(p.x, p.y); c.rotate(p.a); if (p.shape === 'coin') { c.beginPath(); c.ellipse(0, 0, s, s * Math.abs(Math.cos(p.a * 2)) + 1, 0, 0, 6.283); c.fill(); c.globalCompositeOperation = 'destination-out'; c.fillRect(-s * .28, -s * .28, s * .56, s * .56); c.globalCompositeOperation = 'source-over'; } else c.fillRect(-s, -s * .45, s * 2, s * .9); c.restore(); }
    }
    c.globalAlpha = 1;
    if (alive) raf = root.requestAnimationFrame(draw); else { parts = []; c.clearRect(0, 0, w, h); }
  }
  // 조각이 튄다. shape: dot(먹물 · 불티) · shard(종잇조각) · coin(엽전)
  JU.burst = (x, y, o = {}) => {
    if (JU.fast || !layer()) return;
    const n = Math.round((o.n || 14) * (JU.calm ? .4 : 1)), cols = o.colors || ['#fff'], now = root.performance.now(), u = JU.unit(), sp = (o.speed || 320) * u, a0 = o.angle === undefined ? -Math.PI / 2 : o.angle, spread = o.spread === undefined ? Math.PI * 2 : o.spread;
    for (let i = 0; i < n; i++) { const a = a0 + (Math.random() - .5) * spread, v = sp * (.35 + Math.random() * .65); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grav: (o.grav === undefined ? 900 : o.grav) * u, drag: o.drag || 1.6, size: (o.size || 4) * u * (.6 + Math.random() * .7), color: cols[i % cols.length], life: (o.life || 600) * (.7 + Math.random() * .5), t0: now, t: now, a: Math.random() * 6.28, spin: (Math.random() - .5) * 14, shape: o.shape || 'dot', shrink: o.shrink !== false }); }
    if (!raf) raf = root.requestAnimationFrame(draw);
  };
  // 둥근 물결이 퍼진다(친 자리)
  JU.ring = (x, y, o = {}) => { if (JU.fast || JU.calm || !layer()) return; const now = root.performance.now(), u = JU.unit(); parts.push({ ring: true, x, y, r0: (o.r0 || 8) * u, r1: (o.r || 90) * u, size: (o.size || 6) * u, color: o.color || '#fff', life: o.life || 380, t0: now, t: now }); if (!raf) raf = root.requestAnimationFrame(draw); };
  // 번쩍
  JU.flash = (color, o = {}) => { if (JU.fast || !layer()) return; flashEl.style.background = color || '#fff'; anim(flashEl, [{ opacity: (o.a || .35) * (JU.calm ? .4 : 1) }, { opacity: 0 }], { duration: o.ms || 180, easing: 'ease-out' }); };
  // 글이 떠올랐다 사라진다(+3냥 같은 것)
  JU.float = (x, y, html, o = {}) => {
    if (JU.fast || !doc) return;
    const el = doc.createElement('div'); el.className = 'ju-float ' + (o.cls || ''); el.innerHTML = html;
    el.style.cssText = `position:fixed;left:${x}px;top:${y}px;transform:translate(-50%,-50%);pointer-events:none;z-index:91;white-space:nowrap`;
    doc.body.appendChild(el);
    const a = anim(el, [{ transform: 'translate(-50%,-30%) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1.12)', opacity: 1, offset: .2 }, { transform: `translate(-50%,${-(o.rise || 150)}%) scale(1)`, opacity: 1, offset: .7 }, { transform: `translate(-50%,${-(o.rise || 150) - 40}%) scale(1)`, opacity: 0 }], { duration: o.ms || 900, easing: 'ease-out' });
    if (a) a.onfinish = () => el.remove(); else el.remove();
  };
  // 숫자가 차르르 올라간다. 한 칸마다 음이 하나씩 올라가는 삑
  JU.count = async (el, a, b, o = {}) => {
    const fmt = o.fmt || (v => String(v)), n = Math.min(Math.abs(b - a), o.steps || 18);
    if (JU.fast || JU.rush || n <= 0) { el.textContent = fmt(b); return; }
    const gap = Math.max(22, Math.min(70, (o.ms || 520) / n));
    for (let i = 1; i <= n; i++) {
      if (JU.rush) break;
      el.textContent = fmt(Math.round(a + (b - a) * i / n));
      JU.play(o.sfx || 'tick', { f: JU.note((o.note || 5) + Math.floor(i * (o.climb || 8) / n), b < a), g: o.g || .14, i }); JU.feel('tick');
      await JU.wait(gap);
    }
    el.textContent = fmt(b);
  };
  // ---------- 손에 오는 떨림 ----------
  // 컨트롤러의 두 모터를 따로 쓴다: 가벼운 결(빠른 모터 · 톡 · 사락 · 짤랑)과 묵직한 결(느린 모터 · 쿵 · 둑 · 징).
  // 걸음 하나 = [언제(ms), 길이(ms), 가벼운 결 0~1, 묵직한 결 0~1]. 소리와 같은 박자로 짰다(걸음의 「언제」가 소리의 박과 같다).
  // 맞은 것은 가벼운 결이 섞이고 틀린 것은 묵직한 결뿐이라, 화면을 안 봐도 손으로 가려진다.
  JU.FEEL = {
    tap: [[0, 12, .2, 0]],                                              // 고르기 · 표시하기: 톡
    press: [[0, 26, .35, .18]],                                          // 목탁: 단추를 눌러 묻는다
    bell: [[0, 18, .3, 0], [90, 18, .24, 0]],                             // 방울: 딸랑(다음 사람이 들어온다)
    page: [[0, 28, .2, 0], [44, 20, .12, 0]],                            // 종이: 사락
    brush: [[0, 70, .16, 0]],                                            // 붓이 지나간다
    slide: [[0, 130, .2, 0], [140, 40, .3, .5]],                         // 서랍: 밀려 나오다 턱에 탁
    deny: [[0, 45, 0, .5], [90, 45, 0, .38]],                            // 안 되는 일: 묵직하게 둘
    stamp: [[0, 70, .7, 1], [80, 170, 0, .42]],                          // 도장: 쾅 + 책상이 울리는 꼬리
    stampBad: [[0, 90, .25, 1], [100, 240, 0, .6], [380, 90, 0, .3]],     // 틀린 도장: 더 무겁고 오래 남는다
    wrong: [[0, 120, 0, .8], [150, 220, 0, .5]],                         // 둑 + 꽹: 크게 틀렸다
    coin: [[0, 16, .32, 0]],                                             // 엽전 한 닢이 닿는다
    tick: [[0, 9, .15, 0]],                                              // 숫자가 한 칸 올라간다
    rim: [[0, 20, .3, .12]],                                             // 북 테: 딱
    drum: [[0, 60, .15, .7]],                                            // 북: 둥
    gong: [[0, 120, .4, 1], [130, 300, .15, .6], [450, 500, 0, .3], [960, 500, 0, .14]],   // 징: 길게 잦아든다
    good: [[0, 30, .4, .2], [70, 30, .45, .2], [140, 40, .55, .3]],      // 맞혔다: 밝게 셋(가락과 같은 박)
    fan: [[0, 30, .2, 0], [38, 30, .28, 0], [76, 50, .4, .15]],          // 부채: 촤락
    forge: [[0, 90, .15, .2], [90, 250, .3, .5], [360, 40, .6, .5], [410, 200, .25, 0]],   // 지었다: 불이 화르륵 오르고(0.36초 뒤) 솥이 땡
    fizz: [[0, 150, .25, 0], [160, 80, 0, .6]],                          // 헛불: 푸식 하고 꺼지며 둑
    snap: [[0, 30, 1, .3], [60, 140, 0, .6]],                            // 실이 끊어진다: 팅 하고 풀린다
    brake: [[0, 60, .3, .85], [70, 90, 0, .3]],                          // 물레를 세운다: 턱
    lose: [[0, 200, 0, .6], [260, 260, 0, .4], [580, 420, 0, .22]]       // 졌다: 힘이 빠진다
  };
  const hasPad = () => { try { return Array.from((root.navigator.getGamepads && root.navigator.getGamepads()) || []).some(p => p && p.connected !== false && p.vibrationActuator && p.vibrationActuator.playEffect); } catch (e) { return false; } };
  // 한 번 떤다. 컨트롤러가 있으면 컨트롤러가, 없으면 (되는 기기에서는) 휴대폰이 떤다. 휴대폰은 세기가 없어서 길이로 옮기고 아주 여린 것은 뺀다.
  // 소리를 꺼도 떨림은 남는다(JU.still 이 떨림의 스위치다).
  JU.rumble = (ms, weak, strong) => {
    if (JU.still || JU.fast || !(ms > 0)) return;
    weak = Math.max(0, Math.min(1, weak || 0)); strong = Math.max(0, Math.min(1, strong || 0)); if (!weak && !strong) return;
    if (root.__feel) root.__feel.push([Math.round(ms), +weak.toFixed(2), +strong.toFixed(2)]);
    try {
      if (hasPad()) Array.from(root.navigator.getGamepads()).forEach(p => { const m = p && p.vibrationActuator; if (!m || !m.playEffect) return; const q = m.playEffect('dual-rumble', { duration: ms, startDelay: 0, weakMagnitude: weak, strongMagnitude: strong }); if (q && q.catch) q.catch(() => {}); });
      else if (root.navigator.vibrate && Math.max(weak, strong) >= .3) root.navigator.vibrate(Math.max(12, Math.round(ms * (.5 + .5 * Math.max(weak, strong)))));
    } catch (e) { /* 떨지 못하는 기기 */ }
  };
  // 이름으로 떤다. o.at 몇 초 뒤(소리의 at 과 같은 값을 주면 박이 맞는다) · o.k 세기 배수
  JU.feel = (name, o = {}) => {
    const steps = JU.FEEL[name]; if (root.__feelLog) root.__feelLog.push(name);
    if (!steps || JU.still || JU.fast) return;
    const k = o.k === undefined ? 1 : o.k, t0 = (o.at || 0) * 1000;
    steps.forEach(([at, ms, weak, strong]) => { const fire = () => JU.rumble(ms, weak * k, strong * k); if (at + t0 > 0) root.setTimeout(fire, at + t0); else fire(); });
  };

  // ---------- 묶음: 자주 쓰는 한 방 ----------
  // 쾅: 도장 · 판결처럼 가장 센 한 방. 소리 + 손 떨림(o.feel · 기본 stamp) + 멈칫 + 흔들림 + 물결 + 조각이 한 점에서 같이 난다
  JU.bang = async (el, o = {}) => {
    const m = el ? JU.mid(el) : { x: root.innerWidth / 2, y: root.innerHeight / 2 };
    JU.play('stamp', { g: o.g || 1 }); JU.feel(o.feel || 'stamp');
    JU.ring(m.x, m.y, { color: o.color || '#c8372d', r: o.r || 120 });
    JU.burst(m.x, m.y, { n: o.n || 18, colors: o.colors || [o.color || '#c8372d', '#7d1f18', '#e9b9a8'], speed: 420, life: 520, size: 4, grav: 1100 });
    if (o.flash !== false) JU.flash(o.color || '#c8372d', { a: .16 });
    await JU.stop(o.stop === undefined ? 70 : o.stop);
    JU.shake(o.shake || (doc && doc.getElementById('app')) || el, { power: o.power || 9, ms: 300 });
  };
})(typeof window !== 'undefined' ? window : globalThis);
