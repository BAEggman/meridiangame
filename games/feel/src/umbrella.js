/* 우산에 떨어지는 비 — 방울 하나가 종이에 닿을 때마다 그림 · 소리 · 떨림이 한 번씩 난다. 떨어진 자리가 왼쪽이면 왼손, 오른쪽이면 오른손이다.
     RAIN.start(캔버스) · RAIN.stop()      RAIN.kind 비의 갈래 · RAIN.level 1~5 세기 · RAIN.tilt -1~1 기울기 · RAIN.on 떨림을 켰나 · RAIN.old 지금 게임의 물 떨림으로
   그림은 우산 속에서 올려다본 것이다: 꼭지에서 살이 부챗살로 퍼지고, 종이 너머로 방울이 젖은 자국을 남기고, 큰 방울은 살을 따라 굴러 처마에서 떨어진다. */
const RAINS = [
  { id: 'drizzle', name: '이슬비', say: '잔 방울이 성글게, 톡 톡', rate: 8, a: [.12, .3], lo: .1, d: 4, wash: 0, tone: 'patter' },
  { id: 'shower', name: '소나기', say: '굵고 가는 방울이 섞여 후두두둑', rate: 34, a: [.14, .85], lo: .34, d: 7, wash: .2, tone: 'patter' },
  { id: 'eaves', name: '처마 낙숫물', say: '줄지어 떨어지는 물, 똑 똑 똑', rate: 3, a: [.1, .24], lo: .1, d: 4, wash: 0, tone: 'patter', spouts: [[-.82, 760], [-.36, 1040], [.12, 640], [.58, 900], [.9, 1280]] },
  { id: 'tree', name: '나무 밑', say: '바람이 가지를 털면 굵은 방울이 와르르', rate: 1.6, a: [.45, 1], lo: .55, d: 13, wash: 0, tone: 'patter', shake: 2600 },
  { id: 'hail', name: '우박', say: '딱딱한 알이 튀어 오른다', rate: 17, a: [.35, 1], lo: .06, d: 3, snap: .9, wash: 0, tone: 'hail', bounce: true },
];
const RAIN = (() => {
  const R = { kind: RAINS[1], level: 3, tilt: 0, on: false, old: false, run: false, n: 0 };
  const RIB = 17, SPAN = 1.42;                                            // 살의 수 · 부채꼴의 반 폭(라디안)
  let cv, c, W = 0, H = 0, k = 1, bg = null, um = null, raf = 0, last = 0, wash = 0, loop = 0, shook = 0, pan = 0, spots = [], beads = [], falls = [], streaks = [], hand = [0, 0], sunk = { a: 0, t: 0 };
  const r = GR.roll(20261224), sp = new Map(), lerp = (a, b, x) => a + (b - a) * x;
  // 우산 위의 자리(각 th, 꼭지에서 rr) → 화면
  const at = (th, rr) => ({ x: W * .5 + Math.sin(th) * rr * W * .66, y: H * -.05 + Math.cos(th) * rr * H * .6 });
  const edge = th => { const f = (th + SPAN) / (2 * SPAN) * (RIB - 1), u = f - Math.floor(f); return 1 - .05 * Math.sin(Math.PI * u); };      // 살과 살 사이의 종이는 조금 들려 있다
  function paint() {
    const mk = (w, h) => { const e = document.createElement('canvas'); e.width = Math.ceil(w); e.height = Math.ceil(h); return e; };
    // 뒤: 비 오는 밤 골목. 기와 처마와 등불, 젖은 길에 비친 불빛
    bg = mk(W * 1.16, H); const b = bg.getContext('2d'), BW = bg.width; let g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b131c'); g.addColorStop(.6, '#1d2f3e'); g.addColorStop(.68, '#22384a'); g.addColorStop(1, '#0c151e'); b.fillStyle = g; b.fillRect(0, 0, BW, H);
    const hz = H * .73, q = GR.roll(77), lights = [];
    // 기와집 한 채: 벽, 불 켜진 창호, 처마 끝이 살짝 들린 지붕(기왓골 · 용마루 · 취두)
    const house = (x, w, y, h, roof, wall, rim, lit) => {
      const e = w * .5, t = w * .3, up = h * .3, base = hz + H * .004; b.fillStyle = wall; b.fillRect(x - w * .36, y - h * .1, w * .72, base - y + h * .1);
      for (let i = 0; i < lit; i++) {
        const ww = w * .13, wh = (base - y) * .5, wx = x + (i - (lit - 1) / 2) * w * .21 - ww / 2, wy = y + (base - y) * .3, g2 = b.createLinearGradient(0, wy, 0, wy + wh); g2.addColorStop(0, '#ffd896'); g2.addColorStop(1, '#f0a144'); lights.push([wx + ww / 2, wy + wh / 2, w * .3]); b.fillStyle = g2; b.fillRect(wx, wy, ww, wh);
        b.strokeStyle = 'rgba(62,32,10,.8)'; b.lineWidth = Math.max(1, 1.3 * k); b.beginPath(); for (let n = 0; n <= 4; n++) { b.moveTo(wx + ww * n / 4, wy); b.lineTo(wx + ww * n / 4, wy + wh); } for (let n = 0; n <= 4; n++) { b.moveTo(wx, wy + wh * n / 4); b.lineTo(wx + ww, wy + wh * n / 4); } b.stroke();
      }
      b.fillStyle = roof; b.beginPath(); b.moveTo(x - e, y - up); b.quadraticCurveTo(x - t * 1.16, y - h * .42, x - t, y - h); b.lineTo(x + t, y - h); b.quadraticCurveTo(x + t * 1.16, y - h * .42, x + e, y - up); b.quadraticCurveTo(x + e * .62, y + h * .07, x, y + h * .07); b.quadraticCurveTo(x - e * .62, y + h * .07, x - e, y - up); b.closePath(); b.fill();
      b.save(); b.clip(); b.strokeStyle = rim; b.lineWidth = Math.max(1, k); b.globalAlpha = .34; b.beginPath(); for (let n = -13; n <= 13; n++) { const u = n / 13; b.moveTo(x + u * t * .98, y - h); b.quadraticCurveTo(x + u * t * 1.1, y - h * .4, x + u * e * .98, y + h * .07); } b.stroke(); b.restore();
      b.fillStyle = roof; b.fillRect(x - t * 1.03, y - h * 1.1, t * 2.06, h * .15); b.fillRect(x - t * 1.06, y - h * 1.24, w * .018, h * .28); b.fillRect(x + t * 1.06 - w * .018, y - h * 1.24, w * .018, h * .28);
      b.strokeStyle = rim; b.lineWidth = Math.max(1, 1.3 * k); b.beginPath(); b.moveTo(x - t * 1.03, y - h * 1.1); b.lineTo(x + t * 1.03, y - h * 1.1); b.stroke(); b.globalAlpha = .6; b.beginPath(); b.moveTo(x - e, y - up); b.quadraticCurveTo(x - e * .62, y + h * .07, x, y + h * .07); b.quadraticCurveTo(x + e * .62, y + h * .07, x + e, y - up); b.stroke(); b.globalAlpha = 1;
    };
    for (const [x, w] of [[.02, .23], [.265, .2], [.5, .22], [.745, .2], [.975, .23]]) house(BW * x, BW * w, H * .6, H * .075, '#192b39', '#16262f', 'rgba(120,152,176,.55)', 0);
    for (const [x, w, y, n] of [[.13, .3, .648, 2], [.4, .22, .652, 1], [.645, .25, .65, 2], [.9, .28, .648, 2]]) house(BW * x, BW * w, H * y, H * .085, '#0d1822', '#111e28', 'rgba(140,172,196,.6)', n);
    b.fillStyle = '#0c1821'; b.fillRect(0, hz, BW, H - hz); g = b.createLinearGradient(0, hz, 0, H); g.addColorStop(0, 'rgba(60,92,114,.5)'); g.addColorStop(1, 'rgba(10,20,28,0)'); b.fillStyle = g; b.fillRect(0, hz, BW, H - hz);
    for (const [x, y, w] of lights) { g = b.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(255,190,104,.42)'); g.addColorStop(1, 'rgba(255,170,80,0)'); b.fillStyle = g; b.fillRect(x - w, y - w, w * 2, w * 2); for (let i = 0; i < 16; i++) { const yy = hz + (H - hz) * (i / 16), l = w * (.14 + q() * .16) * (1 + i * .05); b.fillStyle = `rgba(255,184,100,${(.36 * (1 - i / 17)).toFixed(3)})`; b.fillRect(x - l + (q() - .5) * w * .1, yy, l * 2, Math.max(1, H * .0045)); } }
    // 우산: 기름 먹인 종이 · 대나무 살 · 받침살 · 오색실
    um = mk(W * 1.3, H * .8); const u = um.getContext('2d'); u.translate(W * .15, H * .06);
    const th = i => -SPAN + 2 * SPAN * i / (RIB - 1), hub = at(0, 0);
    for (let i = 0; i < RIB - 1; i++) {
      const p = at(th(i), 1), q2 = at(th(i + 1), 1), m = at((th(i) + th(i + 1)) / 2, .9); u.beginPath(); u.moveTo(hub.x, hub.y); u.lineTo(p.x, p.y); u.quadraticCurveTo(m.x, m.y, q2.x, q2.y); u.closePath();
      const gl = u.createRadialGradient(W * .5, H * .34, W * .03, W * .5, H * .2, W * .62); gl.addColorStop(0, '#f6cf88'); gl.addColorStop(.3, '#dda04e'); gl.addColorStop(.7, '#9c5f27'); gl.addColorStop(1, '#5d3517'); u.fillStyle = gl; u.fill();
      const sh = u.createLinearGradient(p.x, p.y, q2.x, q2.y); sh.addColorStop(0, 'rgba(60,28,8,.34)'); sh.addColorStop(.5, 'rgba(255,226,160,.12)'); sh.addColorStop(1, 'rgba(60,28,8,.3)'); u.fillStyle = sh; u.fill();
      u.lineWidth = 2 * k; u.strokeStyle = 'rgba(52,26,9,.75)'; u.beginPath(); u.moveTo(p.x, p.y); u.quadraticCurveTo(m.x, m.y, q2.x, q2.y); u.stroke();
    }
    const fib = GR.roll(5); for (let i = 0; i < 900; i++) { const t = (fib() * 2 - 1) * SPAN, rr = .1 + fib() * .84, p = at(t, rr), l = (3 + fib() * 11) * k, a = fib() * 3.1; u.strokeStyle = fib() < .5 ? 'rgba(255,238,196,.13)' : 'rgba(84,42,12,.13)'; u.lineWidth = .8 * k; u.beginPath(); u.moveTo(p.x, p.y); u.lineTo(p.x + Math.cos(a) * l, p.y + Math.sin(a) * l); u.stroke(); }      // 닥 섬유
    const run = { x: W * .5, y: H * .285 };
    for (let i = 0; i < RIB; i++) { const p = at(th(i), 1.004), s = at(th(i), .54); u.lineCap = 'round'; u.strokeStyle = '#4b2a10'; u.lineWidth = 5 * k; u.beginPath(); u.moveTo(hub.x, hub.y); u.lineTo(p.x, p.y); u.stroke(); u.strokeStyle = 'rgba(226,170,96,.5)'; u.lineWidth = 1.3 * k; u.beginPath(); u.moveTo(hub.x - k, hub.y); u.lineTo(p.x - k, p.y); u.stroke(); u.strokeStyle = '#5d3615'; u.lineWidth = 3.4 * k; u.beginPath(); u.moveTo(run.x, run.y); u.lineTo(s.x, s.y); u.stroke(); }
    ['#b8402c', '#2f6f7c', '#d9a441'].forEach((col, j) => { u.strokeStyle = col; u.lineWidth = 1.7 * k; u.beginPath(); for (let i = 0; i < RIB; i++) { const p = at(th(i), .2 + j * .035 + (i % 2) * .032); i ? u.lineTo(p.x, p.y) : u.moveTo(p.x, p.y); } u.stroke(); });
    u.fillStyle = '#3a200c'; u.beginPath(); u.ellipse(run.x, run.y, W * .021, H * .021, 0, 0, 7); u.fill(); u.fillStyle = '#6a4018'; u.beginPath(); u.ellipse(run.x, run.y - H * .008, W * .017, H * .013, 0, 0, 7); u.fill();
  }
  function size() { const b = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(b.width * d), h = Math.round(b.height * d); if (!w || !h) return false; if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; k = W / 1160; paint(); streaks = Array.from({ length: 150 }, () => ({ x: r(), y: r(), l: .5 + r(), v: .7 + r() * .6 })); } return true; }
  // 방울 하나가 닿았다. x 는 왼쪽 -1 ~ 오른쪽 1, a 세기, dly 는 이 그림 안에서 몇 ms 뒤인가
  function hit(x, a, dly, big) {
    const K = R.kind, th = x * SPAN * .93, rr = .26 + Math.sqrt(r()) * .7; R.n++;
    if (spots.length < 260) spots.push({ th, rr, a, t: 0, ice: !!K.bounce }); if (!K.bounce && (big || a > .5) && beads.length < 40) beads.push({ th, rr, v: .1, a });
    if (!R.on) return; const p = Math.max(-1, Math.min(1, x * 1.15)); hand[p < 0 ? 0 : 1] = Math.max(hand[p < 0 ? 0 : 1], a); if (Math.abs(p) < .4) hand[p < 0 ? 1 : 0] = Math.max(hand[p < 0 ? 1 : 0], a * .6);
    const fine = GR.out === 'usb' || GR.out === 'bt', t = performance.now() + dly, m = Math.min(1, .24 + a * .8), left = sunk.a * Math.exp(-Math.max(0, t - sunk.t) / GR.SINK);
    if (!R.old && !fine && m >= left * 1.15) { sunk = { a: m, t }; GR.play([GR.hit(0, m, { d: K.d, lo: K.lo * (.4 + a * 1.1), snap: K.snap || (a > .7 ? .4 : 0), pan: p })], { at: dly }); }      // 모터 둘: 앞 방울에 묻힐 것은 보내지 않고, 남은 것은 조금 세게. 그래야 웅 하지 않고 후두둑 한다
    if (!R.old && fine) { const h = [GR.hit(0, a, { d: K.d * (.7 + a * .8), lo: K.lo * (.5 + a), snap: K.snap || (a > .7 ? .3 : 0), pan: p })]; if (K.bounce && a > .55) h.push(GR.hit(52, a * .42, { d: 3, lo: 0, pan: p }), GR.hit(84, a * .2, { d: 2.5, lo: 0, pan: p })); GR.play(h, { at: dly, seed: 1 + R.n % 997 }); }
    sound((A, t) => { TONE[K.tone](A, t + dly / 1000, a * .6, r()); if (K.bounce && a > .55) TONE.hail(A, t + dly / 1000 + .052, a * .25, r()); });
  }
  const grade = () => [.45, .7, 1, 1.5, 2.2][R.level - 1];
  const size1 = ([lo, hi]) => { const v = r(); return lerp(lo, hi, v * v * v) * (R.level > 3 ? 1.12 : R.level < 3 ? .88 : 1); };      // 잔 것이 많고 굵은 것은 드물다
  const place = () => { const v = (r() * 2 - 1), t = R.tilt; return Math.max(-1, Math.min(1, v * (1 - Math.abs(t) * .55) + t * .55)); };      // 기울인 쪽으로 몰린다
  function rain(dt) {
    const K = R.kind, now = performance.now(), g = grade(); let n = K.rate * g * dt / 1000; n = Math.floor(n) + (r() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) hit(place(), size1(K.a), r() * dt);
    for (const s of K.spouts || []) { const per = s[1] / (.6 + g * .4); let nx = sp.get(s); if (nx === undefined || nx < now - per * 2) nx = now + r() * per; while (nx <= now + dt) { hit(Math.max(-1, Math.min(1, s[0] + R.tilt * .3)), .6 + r() * .16, Math.max(0, nx - now), true); if (R.on && !R.old && (GR.out === 'usb' || GR.out === 'bt')) GR.play([GR.hit(0, .2, { d: 3, lo: 0, pan: s[0] })], { at: Math.max(0, nx - now) + 46 }); nx += per * (.96 + r() * .08); } sp.set(s, nx); }
    if (K.shake && now - shook > K.shake / (.6 + g * .4)) { shook = now; const m = Math.round(7 + 5 * g), base = place(); for (let i = 0; i < m; i++) { const d = Math.pow(r(), 1.6) * 520; setTimeout(() => { if (R.run && R.kind === K) hit(Math.max(-1, Math.min(1, base * .5 + (r() - .5) * 1.5)), lerp(.3, .95, r()), 0, true); }, d); } }
    if (R.on && R.old && now >= loop) { GR.playSteps(OLD.guri.flow, { k: [.6, .8, 1, 1.2, 1.4][R.level - 1] }); loop = now + 812; }      // 지금 게임들이 물을 그리는 방식: 네모 토막 여섯
    if (R.on && !R.old && K.wash && (GR.out === 'usb' || GR.out === 'bt') && now >= wash) { GR.play([GR.hum(0, 520, { a: K.wash * (.5 + g * .5), lo: .5, env: [[0, 0], [.23, 1], [.77, 1], [1, 0]], rough: 1 })], { seed: 1 + Math.floor(now) % 9973 }); wash = now + 400; }
  }
  let bed = null;                                                          // 바닥에 깔린 빗소리
  function hush(on) {
    const A = JU.A; if (!on || !A || JU.muted) { if (bed) { try { bed.g.gain.setTargetAtTime(0, bed.A.ctx.currentTime, .12); bed.s.stop(bed.A.ctx.currentTime + .7); } catch (e) { /* 이미 멈춤 */ } bed = null; } return; }
    if (!bed) { const x = A.ctx, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = A.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .35; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(A.out); s.start(); bed = { A, s, g }; }
    const v = ({ drizzle: .012, shower: .05, eaves: .014, tree: .012, hail: .03 })[R.kind.id] * grade(); bed.g.gain.setTargetAtTime(v, A.ctx.currentTime, .2);
  }
  function draw(dt) {
    pan += (R.tilt - pan) * Math.min(1, dt / 130); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, -W * .08 - pan * W * .05, 0);
    // 우산 밖의 빗줄기
    const g = grade(), K = R.kind, m = Math.min(150, ({ drizzle: 26, shower: 74, eaves: 16, tree: 14, hail: 40 })[K.id] * g), sl = .1 + pan * .16; c.lineCap = 'round';
    c.strokeStyle = K.bounce ? 'rgba(232,242,250,.75)' : 'rgba(186,212,230,.34)'; c.lineWidth = (K.bounce ? 3 : 1.3) * k; c.beginPath();
    for (let i = 0; i < m; i++) { const s = streaks[i], l = (K.bounce ? .008 : .05 + (K.id === 'drizzle' ? 0 : .04)) * s.l * H; s.y += dt / 1000 * s.v * (K.id === 'drizzle' ? 1.1 : 1.9); if (s.y > 1.05) { s.y = .3 + r() * .1; s.x = r() * 1.2 - .1; } const x = s.x * W + s.y * sl * W * .4, y = s.y * H; c.moveTo(x, y); c.lineTo(x - sl * l, y - l); } c.stroke();
    // 우산 살 끝에서 떨어지는 방울
    c.strokeStyle = 'rgba(214,232,244,.85)'; c.lineWidth = 2.4 * k; c.beginPath(); for (const f of falls) { f.v += dt * .0042; f.y += f.v * dt * k; c.moveTo(f.x, f.y); c.lineTo(f.x, f.y - Math.min(26, 5 + f.v * 15) * k); } c.stroke(); falls = falls.filter(f => f.y < H * 1.03);
    c.save(); c.translate(W * .5 + pan * W * .03, H * 1.2); c.rotate(pan * .085); c.translate(-W * .5, -H * 1.2); c.drawImage(um, -W * .15, -H * .06);
    for (const s of spots) { s.t += dt; const u = s.t / (s.ice ? 260 : 620), p = at(s.th, s.rr), R0 = (5 + s.a * 24) * k; if (u >= 1) continue; const e = 1 - Math.pow(1 - Math.min(1, u * 2.6), 3), f = 1 - u; c.fillStyle = s.ice ? `rgba(46,24,8,${(.55 * f).toFixed(3)})` : `rgba(70,32,8,${(.42 * f).toFixed(3)})`; c.beginPath(); c.ellipse(p.x, p.y, R0 * (s.ice ? .5 : e), R0 * (s.ice ? .42 : e * .74), 0, 0, 7); c.fill(); if (!s.ice) { c.strokeStyle = `rgba(255,240,200,${(.8 * f * f).toFixed(3)})`; c.lineWidth = 1.6 * k; c.beginPath(); c.ellipse(p.x, p.y, R0 * e * 1.22, R0 * e * .92, 0, 0, 7); c.stroke(); } }
    spots = spots.filter(s => s.t < (s.ice ? 260 : 620));
    c.fillStyle = 'rgba(64,30,8,.5)'; for (const b of beads) { b.v += dt * .0000011 * 1000; b.rr += b.v * dt / 1000; const p = at(b.th, b.rr); c.beginPath(); c.ellipse(p.x, p.y, 3.4 * k, 4.6 * k, 0, 0, 7); c.fill(); }
    beads = beads.filter(b => { if (b.rr < edge(b.th)) return true; const p = at(b.th, edge(b.th)); falls.push({ x: p.x + pan * W * .03, y: p.y + 4 * k, v: .05 }); return false; });
    const px = W * .5, pw = W * .0125, pg = c.createLinearGradient(px - pw, 0, px + pw, 0); pg.addColorStop(0, '#5c3414'); pg.addColorStop(.35, '#d99a4c'); pg.addColorStop(.6, '#b0702f'); pg.addColorStop(1, '#4a270d'); c.fillStyle = pg; c.fillRect(px - pw, H * .285, pw * 2, H); c.fillStyle = 'rgba(58,28,8,.7)'; for (const y of [.46, .66, .86, 1.04]) c.fillRect(px - pw * 1.12, H * y, pw * 2.24, 3.4 * k); c.restore();
    hand[0] *= Math.exp(-dt / 70); hand[1] *= Math.exp(-dt / 70);
  }
  function frame(t) { raf = 0; if (!R.run) return; const dt = Math.min(48, Math.max(1, t - last)); last = t; if (size()) { if (!document.hidden) rain(dt); draw(dt); if (R.meter) R.meter(hand[0], hand[1]); } raf = requestAnimationFrame(frame); }
  R.start = canvas => { cv = canvas; c = cv.getContext('2d'); if (R.run) return; R.run = true; last = performance.now(); W = H = 0; if (!raf) raf = requestAnimationFrame(frame); };
  R.stop = () => { R.run = false; if (raf) cancelAnimationFrame(raf); raf = 0; hush(false); };
  R.sync = () => { wash = loop = 0; if (!R.on || !R.run) GR.stop(); hush(R.on && R.run); };
  R.step = dt => { if (size()) { rain(dt); draw(dt); } };                    // 검사용: 한 걸음
  R.spots = () => spots.length;
  return R;
})();
