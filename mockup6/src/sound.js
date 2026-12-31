/* 쿵덕 사암 — 소리(KD). 악기는 모두 여기서 셈으로 빚는다: 장구의 궁편 · 채편, 가야금, 거문고, 실로폰 같은 나무 가락, 대금, 북, 소고, 꽹과리, 징.
   가락의 다섯 음은 五音이다: 木 角(미) · 火 徵(솔) · 土 宮(도) · 金 商(레) · 水 羽(라). 그래서 다섯 이름 한 줄이 늘 같은 가락 한 도막이고, 그 밑에서 화음만 바뀐다.
   synth() 와 band() 는 화면도 소리 장치도 없이 돈다(test/sound.cjs 가 파형을 잰다). */
const KD = (() => {
  'use strict';
  const SR = 44100, MEL = [4, 7, 12, 14, 9], hz = n => 261.6256 * Math.pow(2, n / 12), TAU = Math.PI * 2;
  const seeded = s => () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1;
  const make = (sec, f) => { const n = Math.round(sec * SR), d = new Float32Array(n); f(d, n); const tail = Math.min(n, 400); for (let i = 0; i < tail; i++) d[n - 1 - i] *= i / tail; return d; };
  const norm = (d, peak) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d; };
  // 가죽 · 쇠 · 나무: 떨림 여럿(비율 · 크기 · 잦아드는 때)이 같이 울리고, 친 순간의 잡음이 얹힌다
  function body(sec, o) {
    return norm(make(sec, (d, n) => {
      const r = seeded(o.seed || 7), ph = o.modes.map(() => 0); let lp = 0, hp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR, bend = 1 + (o.drop || 0) * Math.exp(-t / (o.fall || .02)); let v = 0;
        o.modes.forEach(([k, a, tau], j) => { ph[j] += TAU * o.f * k * bend / SR; v += a * Math.exp(-t / tau) * Math.sin(ph[j]) * (o.beat ? 1 + .25 * Math.sin(TAU * (o.beat + j * .7) * t) : 1); });
        const w = r(); lp += (w - lp) * (o.nlp || .2); hp = w - lp;
        v += (o.low || 0) * lp * Math.exp(-t / (o.lowT || .012)) + (o.high || 0) * hp * Math.exp(-t / (o.highT || .006));
        d[i] = Math.tanh(v * (o.drive || 1)) * Math.min(1, t / (o.a || .0008));
      }
    }), o.peak || .9);
  }
  // 줄: 뜯은 잡음이 줄을 오가며 닳는다
  function string(f, sec, o) {
    return norm(make(sec, (d, n) => {
      const r = seeded(o.seed || 11), L = SR / f - o.damp, N = Math.ceil(L) - 1, fr = N + 1 - L, q = new Float32Array(N + 1); let lp = 0;
      for (let i = 0; i <= N; i++) { lp += (r() - lp) * o.soft; q[i] = lp; }
      const p = Math.max(1, Math.round(N * .18)), c = q.slice(); for (let i = 0; i <= N; i++) q[i] = c[i] - .8 * c[(i + p) % (N + 1)];
      let k = 0, prev = 0, ph = 0;
      for (let i = 0; i < n; i++) {
        const a = q[k], b = q[(k + 1) % (N + 1)], v = a * (1 - fr) + b * fr, y = (v * (1 - o.damp) + prev * o.damp) * o.keep; prev = v; q[k] = y; k = (k + 1) % (N + 1);
        const t = i / SR; ph += TAU * f / SR; d[i] = (v + (o.sine || 0) * Math.sin(ph) * Math.exp(-t / .4) + (o.knock || 0) * r() * Math.exp(-t / .004)) * Math.min(1, t / .001);
      }
    }), .8);
  }
  // 대금: 배음 다섯에 숨소리, 길게 불수록 떨린다
  function flute(f, sec) {
    return norm(make(sec, (d, n) => {
      const r = seeded(5); let ph = 0, bp = 0, lo = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR, e = Math.min(1, t / .07) * Math.min(1, (sec - t) / .14), vib = 1 + .009 * Math.min(1, Math.max(0, t - .25) / .5) * Math.sin(TAU * 5.2 * t) - .02 * Math.exp(-t / .04); ph += TAU * f * vib / SR;
        let v = 0; [1, .4, .22, .09, .05, .02, .03].forEach((a, j) => { v += a * Math.sin(ph * (j + 1)); });
        const w = r(); lo += (w - lo) * .3; bp += (lo - bp) * .12; d[i] = (v * (1 + .08 * Math.sin(TAU * 5.2 * t)) + (lo - bp) * .5) * e;
      }
    }), .7);
  }
  const bank = {}, get = (k, f) => bank[k] || (bank[k] = f());
  const INST = {
    kung: () => body(.6, { f: 92, drop: .7, fall: .016, modes: [[1, 1, .13], [1.58, .55, .09], [2.24, .4, .07], [2.92, .24, .05], [4.1, .14, .03]], low: 1.4, lowT: .01, high: .16, highT: .004, drive: 1.7 }),
    deok: () => body(.32, { f: 372, drop: .16, fall: .008, modes: [[1, .8, .06], [1.47, .6, .045], [2.09, .5, .03], [2.61, .34, .024], [3.4, .3, .016], [5.7, .3, .009], [.46, .5, .05]], high: 1.5, highT: .005, nlp: .45, drive: 1.5 }),
    buk: () => body(.5, { f: 62, drop: .9, fall: .02, modes: [[1, 1, .16], [1.6, .4, .08], [2.3, .25, .05]], low: .9, lowT: .008, drive: 1.8, peak: .85 }),
    sogo: () => body(.09, { f: 1450, modes: [[1, .12, .012]], high: 1, highT: .014, nlp: .55, seed: 31, peak: .5 }),
    tak: () => body(.14, { f: 880, modes: [[1, .8, .02], [2.3, .5, .012], [3.9, .3, .008]], high: .5, highT: .003, seed: 17, peak: .7 }),
    kkwaeng: () => body(.5, { f: 742, modes: [[1, .6, .16], [1.34, .7, .13], [1.76, .6, .1], [2.31, .5, .08], [2.93, .4, .06], [3.87, .35, .04], [5.2, .25, .025]], high: .5, highT: .004, drive: 1.2, beat: 9, peak: .7 }),
    jing: () => body(3.4, { f: 98, drop: -.035, fall: .22, modes: [[1, .8, 1.5], [1.51, .55, 1.2], [2.01, .7, 1], [2.74, .4, .7], [3.38, .3, .5], [4.22, .24, .34], [5.4, .16, .2]], low: .3, lowT: .03, beat: 1.4, a: .006, peak: .8 }),
  };
  const synth = (inst, n = 0, sec = 0) => get(inst + '/' + n + '/' + sec.toFixed(2), () => inst === 'gaya' ? string(hz(n), 1.5, { soft: .75, damp: .36, keep: .9965, knock: .25 }) : inst === 'geo' ? string(hz(n), 1.1, { soft: .22, damp: .5, keep: .993, sine: .35, knock: .3, seed: 23 })
    : inst === 'namu' ? body(.7, { f: hz(n), modes: [[1, 1, .2], [3.98, .28, .05], [9.1, .1, .015]], high: .12, highT: .003, peak: .6 }) : inst === 'daegeum' ? flute(hz(n), sec) : INST[inst]());

  // ---------- 반주 ----------
  // 다섯 박을 셋 + 둘로 탄다. 가락은 늘 같고 화음만 여덟 마디를 돈다
  const CH = { C: [-12, 0, 4, 7], Am: [-15, -3, 0, 4], F: [-19, -7, -3, 0], G: [-17, -5, 2, 7], Em: [-20, -8, -5, 2] }, PROG = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'];
  const LONG = { C: [16, 14], Am: [12, 16], F: [12, 9], G: [14, 11], Em: [11, 7] };
  // i 째 마디의 반주. ord 는 박마다 오는 오행 · heat 0 ~ 3 은 잇달아 맞힌 만큼 두터워지는 정도. 돌려주는 것 [여덟째 음 자리, 악기, 음, 크기, 좌우, 길이(박)]
  function band(i, ord, heat, last) {
    const c = CH[PROG[i % 16]], out = [], add = (at, inst, n, g, pan = 0, len = 0) => out.push([at, inst, n, g, pan, len]), B = (i % 16) >= 8;
    if (i % 8 === 0) add(0, 'jing', 0, .34, -.2);
    add(0, 'buk', 0, .6); add(6, 'buk', 0, .52); if (heat > 0) add(3, 'buk', 0, .26); if (i % 4 === 3) add(9, 'buk', 0, .34);
    add(4, 'tak', 0, .17, .3); add(8, 'tak', 0, .19, .3); if (heat > 1) add(9, 'tak', 0, .09, .3);
    for (let e = 0; e < 10; e++) add(e, 'sogo', 0, e % 2 ? .1 : .16, -.35);
    if (heat > 2) { add(2, 'kkwaeng', 0, .07, .45); add(5, 'kkwaeng', 0, .05, .45); add(8, 'kkwaeng', 0, .08, .45); }
    add(0, 'geo', c[0], .5); add(3, 'geo', c[0], .3); add(6, 'geo', c[0] + 7, .4); add(8, 'geo', c[0] + 12, .3);
    ord.forEach((el, b) => add(b * 2, 'namu', MEL[el], b ? .2 : .25, .1));
    if (i > 0) [2, 1, 3, 1, 2].forEach((k, b) => add(b * 2 + 1, 'gaya', c[k] + (c[k] < -4 ? 12 : 0), .1 + heat * .015, -.3));
    if (heat > 1 || B) { const [a, z] = LONG[PROG[i % 16]]; add(0, 'daegeum', a, .1, .25, 2.8); add(6, 'daegeum', z, .1, .25, 1.8); }
    if (last) { add(9, 'buk', 0, .5); }
    return out;
  }

  // ---------- 틀기 ----------
  const P = { music: true, speak: true, bufs: {} };
  const ctxOf = () => { const A = JU.A; return A && A.ctx.state === 'running' && !JU.muted ? A : null; };
  function bus(A) { if (!A.kd) { const m = A.ctx.createGain(), h = A.ctx.createGain(); m.gain.value = .95; h.gain.value = .8; m.connect(A.out); h.connect(A.out); A.kd = { m, h }; } return A.kd; }
  function buf(A, inst, n, sec) { const k = inst + '/' + n + '/' + sec.toFixed(2); if (!P.bufs[k]) { const d = synth(inst, n, sec), b = A.ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); P.bufs[k] = b; } return P.bufs[k]; }
  // t 는 소리 시계의 때(0 이면 지금)
  P.play = (inst, o = {}) => {
    const A = ctxOf(); if (!A) return null; const c = A.ctx; if (o.music && o.t < c.currentTime - .02) return null; const s = c.createBufferSource(), g = c.createGain(), t = Math.max(o.t || 0, c.currentTime); let to = bus(A)[o.music ? 'm' : 'h'];
    s.buffer = buf(A, inst, o.n || 0, o.sec || 0); if (o.rate) s.playbackRate.value = o.rate; g.gain.value = o.g === undefined ? 1 : o.g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = o.pan; p.connect(to); to = p; }
    s.connect(g); g.connect(to); s.start(t); if (o.music) { P.live = (P.live || []).filter(x => x.end > c.currentTime); P.live.push({ s, g, end: t + s.buffer.duration }); } return s;
  };
  P.bar = (i, ord, heat, t0, beat, last) => { if (P.music) for (const [at, inst, n, g, pan, len] of band(i, ord, heat, last)) P.play(inst, { t: t0 + at * beat / 2, n, g, pan, sec: len ? Math.round(len * beat * 20) / 20 : 0, music: true }); };
  P.hush = () => { const A = JU.A; (P.live || []).forEach(x => { try { x.g.gain.setTargetAtTime(0, A.ctx.currentTime, .03); x.s.stop(A.ctx.currentTime + .2); } catch (e) { /* 이미 끝난 소리 */ } }); P.live = []; };
  // 미리 빚어 둔다(처음 칠 때 멈칫하지 않게)
  P.warm = beat => { const A = JU.A; if (!A) return; for (const k of Object.keys(INST)) buf(A, k, 0, 0); for (let i = 0; i < 16; i++) for (const [, inst, n, , , len] of band(i, [0, 1, 2, 3, 4], 3)) buf(A, inst, n, len ? Math.round(len * beat * 20) / 20 : 0); for (const n of MEL) buf(A, 'gaya', n, 0); };
  // 장구. 맞은 음이면 그 오행의 가야금 줄이 같이 울린다
  P.hit = (hand, el, ok, big) => {
    if (hand === 'L' || big) P.play('kung', { g: ok === false ? .55 : .95, pan: -.18 }); if (hand === 'R' || big) P.play('deok', { g: ok === false ? .4 : .7, pan: .18, rate: 1 });
    if (ok && el >= 0) { P.play('gaya', { n: MEL[el], g: .5 }); if (big) { P.play('gaya', { n: MEL[el] - 12, g: .42 }); P.play('gaya', { n: MEL[el] + 7, g: .2 }); } }
  };
  P.off = () => P.play('tak', { rate: .55, g: .5 });
  // 추임새 녹음 한마디(얼씨구 · 좋다 · 났네 났어)
  const said = {};
  P.cheer = async word => {
    const A = ctxOf(); if (!A) return; const k = 'BCEL'[Math.floor(Math.random() * 4)] + word;
    try { if (!said[k]) { const s = atob(CHEER[k]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); said[k] = await A.ctx.decodeAudioData(u.buffer); } const s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = said[k]; g.gain.value = .7; s.connect(g); g.connect(A.out); s.start(); } catch (e) { /* 말 한마디가 안 나도 놀이는 간다 */ }
  };
  // 「폐 정격」처럼 다음 처방을 부르는 말: 브라우저에 한국어 목소리가 있을 때만
  let voice;
  const find = () => { const S = globalThis.speechSynthesis; if (!S) return null; const v = S.getVoices().filter(x => /^ko/i.test(x.lang)); voice = v.find(x => x.localService) || v[0] || null; return voice; };
  if (globalThis.speechSynthesis) { find(); try { speechSynthesis.addEventListener('voiceschanged', find); } catch (e) { /* 없으면 부를 때 다시 찾는다 */ } }
  P.canSay = () => !!(voice || find());
  P.say = text => { if (!P.speak || JU.muted || !P.canSay()) return; try { const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = 'ko-KR'; u.rate = 1.25; u.volume = .85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* 말이 안 나와도 푯말은 보인다 */ } };
  return Object.assign(P, { SR, MEL, hz, synth, band, PROG, INST });
})();
