/* 사기꾼 — 사기 인형의 몸과 그 위의 열두 길. 화면을 모르는 셈만 한다(셈틀에서도 검사할 수 있게).
     BODY.d(x, y, z)       겉에서 얼마나 떨어졌나(안 = 음수). 둥근 덩어리들을 부드럽게 이어 붙인 것
     BODY.skin(칸 크기)    그 겉을 삼각형으로 뜬 것 { pos, nor, idx }
     BODY.lines            경락마다 { id, s 길이, pts [[자리, 결] …], at { 혈 이름: 0~1 } } — x > 0 쪽. 다른 쪽은 x 를 뒤집는다
   앞을 보고 손바닥을 앞으로 한 선 자세(해부 자세). x > 0 은 인형의 왼쪽 = 앞에서 볼 때 오른쪽. 앞은 +z. 키 8.2 */
const BODY = (() => {
  const { ORDER, P } = DATA;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
  const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const D2 = Math.PI / 180;

  // ---------- 뼈대 ----------
  const SH = [1.02, 5.98, -.05], EL = [1.52, 4.68, -.08], WR = [1.93, 3.5, .05];                 // 어깨 · 팔꿈치 · 손목
  const HP = [.45, 3.98, 0], KN = [.68, 2.2, .04], AN = [.84, .52, -.06];                        // 엉덩이 · 무릎 · 발목
  const AX = nrm(sub(WR, EL)), LAT = nrm(cross(AX, [0, 0, 1]).map(v => -v));                     // 손: 뻗은 쪽 · 엄지 쪽(바깥)
  if (LAT[0] < 0) LAT.forEach((v, i) => { LAT[i] = -v; });
  const TOE = 40 * D2, FF = [Math.sin(TOE), 0, Math.cos(TOE)], FL = [Math.cos(TOE), 0, -Math.sin(TOE)];      // 발: 앞 · 바깥
  const hand = (u, v, w = 0) => add(add(add(WR, AX, u), LAT, v), [0, 0, 1], w);                  // u 손끝 쪽 · v 엄지 쪽 · w 손바닥 쪽
  const foot = (u, v, y) => add(add([AN[0], y, AN[2]], FF, u), FL, v);
  // 손가락 다섯(0 엄지 … 4 새끼): 뿌리 · 끝 · 굵기
  const FG = [[.2, .23, 40, .5, .105], [.68, .225, 11, .47, .084], [.72, .075, 2, .53, .087], [.7, -.078, -8, .48, .084], [.62, -.225, -19, .41, .078]].map(([u, v, a, l, r]) => { const b = hand(u, v), d = add(AX.map(c => c * Math.cos(a * D2)), LAT, Math.sin(a * D2)); return { b, t: add(b, d, l), d, l, r, s: nrm(add(LAT.map(c => c * Math.cos(a * D2)), AX, -Math.sin(a * D2))) }; });
  const TO = [[.66, -.17, .33, .115], [.7, -.01, .3, .078], [.67, .105, .27, .072], [.62, .2, .24, .067], [.55, .285, .21, .064]].map(([u, v, l, r]) => ({ b: foot(u, v, r + .015), t: foot(u + l, v * 1.12, r + .015), l, r }));

  // ---------- 살: 덩어리마다 [꼴, 부드럽게 잇는 폭, …] ----------
  const cone = (k, a, b, ra, rb) => { const ba = sub(b, a); return { t: 0, k, a, ba, q: 1 / dot(ba, ba), ra, rb: rb - ra }; }, egg = (k, c, r) => ({ t: 1, k, c, r, q: [1 / r[0], 1 / r[1], 1 / r[2]], m: Math.min(...r) });
  const slab = (k, c, u, v, w, r) => ({ t: 2, k, c, u, v, w, r, q: r.map(x => 1 / x), m: Math.min(...r) });      // 돌려 놓은 납작한 덩어리(손바닥)
  const FLESH = [
    egg(0, [0, 5.5, -.01], [.92, .86, .56]), egg(.3, [0, 4.74, .02], [.72, .8, .5]), egg(.28, [0, 4.14, -.03], [.84, .52, .56]), cone(.22, [0, 6.02, -.06], [.94, 5.99, -.06], .33, .31), cone(.3, [0, 6.05, -.08], [0, 6.95, -.03], .36, .29),
    egg(.2, [.38, 5.64, .34], [.4, .3, .2]), egg(.18, [.38, 3.98, -.3], [.42, .42, .34]), cone(.25, [0, 5.4, -.38], [0, 5.9, -.36], .2, .24),
    cone(.16, SH, EL, .31, .245), cone(.08, EL, WR, .265, .18), egg(.1, mix(EL, WR, .22), [.27, .42, .25]), slab(.09, hand(.4, 0), AX, LAT, [0, 0, 1], [.46, .32, .15]), slab(.06, hand(.28, .17, .05), AX, LAT, [0, 0, 1], [.26, .15, .13]),
    ...FG.map((f, i) => cone(i ? .035 : .07, f.b, f.t, f.r * 1.08, f.r * .86)),
    cone(.2, HP, KN, .5, .33), cone(.1, KN, AN, .32, .195), egg(.14, add(mix(KN, AN, .3), [.0, 0, -.13]), [.27, .52, .25]), egg(.05, add(AN, FL, .16), [.08, .09, .08]), egg(.05, add(AN, FL, -.17), [.08, .1, .08]),
    egg(.1, foot(-.14, 0, .2), [.21, .22, .21]), cone(.12, foot(-.05, .02, .26), foot(.6, .03, .13), .23, .14), cone(.07, foot(0, -.1, .15), foot(.66, -.15, .11), .14, .11), cone(.07, foot(0, .14, .13), foot(.54, .23, .09), .13, .085),
    ...TO.map(f => cone(.04, f.b, f.t, f.r, f.r * .92)),
    egg(.14, [0, 7.48, -.04], [.6, .68, .66]), egg(.16, [0, 7.13, .1], [.44, .38, .46]), cone(.07, [0, 7.4, .6], [0, 7.22, .69], .045, .08), egg(.05, [0, 7.02, .53], [.15, .055, .06]), egg(.05, [.61, 7.34, -.06], [.075, .2, .14]),
  ];
  FLESH.forEach((f, i) => { f.i = i; });
  const vs = new Float32Array(FLESH.length);
  function d(x, y, z, few) {
    x = Math.abs(x); let m = 9; const ls = few || FLESH;
    for (let i = 0; i < ls.length; i++) {
      const f = ls[i]; let v;
      if (f.t === 0) { const a = f.a, b = f.ba, px = x - a[0], py = y - a[1], pz = z - a[2]; let t = (px * b[0] + py * b[1] + pz * b[2]) * f.q; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = px - b[0] * t, qy = py - b[1] * t, qz = pz - b[2] * t; v = Math.sqrt(qx * qx + qy * qy + qz * qz) - f.ra - f.rb * t; }
      else { let px = x - f.c[0], py = y - f.c[1], pz = z - f.c[2]; if (f.t === 2) { const q = [px, py, pz]; px = dot(q, f.u); py = dot(q, f.v); pz = dot(q, f.w); } const a = px * f.q[0], b = py * f.q[1], c = pz * f.q[2], k0 = Math.sqrt(a * a + b * b + c * c), a1 = a * f.q[0], b1 = b * f.q[1], c1 = c * f.q[2], k1 = Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1); v = k1 < 1e-6 ? -f.m : k0 * (k0 - 1) / k1; }
      vs[f.i] = v; if (f.k) { const h = f.k - Math.abs(m - v); m = (m < v ? m : v) - (h > 0 ? h * h * .25 / f.k : 0); } else if (v < m) m = v;
    }
    return m;
  }
  // 한 자리에서 r 안의 겉을 정할 만한 덩어리만 추린다(나머지는 멀어서 상관없다)
  const near1 = (x, y, z, r) => { d(x, y, z); let m = 9; for (let i = 0; i < vs.length; i++) if (vs[i] < m) m = vs[i]; return FLESH.filter(f => vs[f.i] < m + 2.6 * r + .3); };
  const E = .004, grad = (p, few) => nrm([d(p[0] + E, p[1], p[2], few) - d(p[0] - E, p[1], p[2], few), d(p[0], p[1] + E, p[2], few) - d(p[0], p[1] - E, p[2], few), d(p[0], p[1], p[2] + E, few) - d(p[0], p[1], p[2] - E, few)]);
  const dp = p => d(p[0], p[1], p[2]);
  // 안에서 밖으로 나가며 처음 만나는 겉
  const out = (o, dir) => { dir = nrm(dir); let s = 0, p = o; for (let i = 0; i < 400; i++) { const v = dp(p); if (v > -.0015) break; s += Math.max(.006, -v * .7); p = add(o, dir, s); } return p; };
  const stick = (p, n = 4) => { for (let i = 0; i < n; i++) { const v = dp(p); if (Math.abs(v) < .0008) break; p = add(p, grad(p), -v); } return p; };

  // ---------- 자리를 적는 틀. 각도 0 = 앞 · 90 = 바깥 · 180 = 뒤 · −90 = 안쪽 ----------
  const limb = (a, b, turn) => { const ax = nrm(sub(b, a)), l0 = nrm(sub([1, 0, 0], ax.map(v => v * ax[0]))), f0 = cross(l0, ax).map(v => v), s = f0[2] < 0 ? -1 : 1, f1 = f0.map(v => v * s), c = Math.cos(turn * D2), q = Math.sin(turn * D2), F = add(f1.map(v => v * c), l0, q), L = add(l0.map(v => v * c), f1, -q); return (t, g) => out(mix(a, b, t), add(F.map(v => v * Math.cos(g * D2)), L, Math.sin(g * D2))); };
  const FR = {
    ua: limb(SH, EL, 0), fa: limb(EL, WR, 0), th: limb(HP, KN, 14), sh: limb(KN, AN, 26),
    tf: (x, y) => out([x, y, 0], [0, 0, 1]), tb: (x, y) => out([x, y, -.05], [0, 0, -1]), ts: (y, g) => out([0, y, 0], [Math.sin(g * D2), 0, Math.cos(g * D2)]), top: x => out([x, 5.95, -.06], [.06, 1, 0]),
    hd: (lon, lat) => out([0, 7.36, -.02], [Math.sin(lon * D2) * Math.cos(lat * D2), Math.sin(lat * D2), Math.cos(lon * D2) * Math.cos(lat * D2)]), nk: (y, g) => out([0, y, -.05], [Math.sin(g * D2), 0, Math.cos(g * D2)]),
    pm: (u, v, g) => out(hand(u * .74, v * .27), [0, 0, g ? -1 : 1]), ed: (u, v) => out(hand(u * .74, 0), LAT.map(c => c * Math.sign(v))),      // 손바닥(g=0) · 손등(g=1) · 손날
    fg: (i, t, g) => { const f = FG[i]; return out(add(f.b, f.d, f.l * t), add([0, 0, Math.cos(g * D2)], f.s, Math.sin(g * D2))); },
    ft: (u, v, k) => out(foot(u, v, k === 'u' ? .16 : .13), k === 'u' ? [0, 1, 0] : k === 'd' ? [0, -1, 0] : k === 'm' ? add(FL.map(c => -c), [0, 1, 0], .25) : add(FL, [0, 1, 0], .25)),
    to: (i, t, g) => { const f = TO[i], dir = add([0, Math.cos(g * D2), 0], FL, Math.sin(g * D2)); return out(mix(f.b, f.t, t), dir); },
  };
  // 경락의 길: [혈 이름(또는 ''), 틀, 값 …]. 팔은 손목 ~ 팔꿈치 12寸, 다리 바깥은 16寸 · 안쪽은 15寸으로 나누었다
  const PATH = {
    lu: [['中府', 'tf', .8, 5.88], ['', 'tf', .84, 6.03], ['', 'ua', .22, 38], ['', 'ua', .6, 36], ['尺澤', 'fa', .01, 34], ['孔最', 'fa', .417, 48], ['', 'fa', .7, 58], ['列缺', 'fa', .872, 76], ['經渠', 'fa', .93, 54], ['太淵', 'fa', 1, 50], ['魚際', 'pm', .36, .9, 0], ['', 'fg', 0, .3, 40], ['少商', 'fg', 0, .93, 78]],
    li: [['商陽', 'fg', 1, .93, 100], ['二間', 'fg', 1, .16, 105], ['三間', 'pm', .9, .86, 1], ['合谷', 'pm', .52, .8, 1], ['陽谿', 'fa', .99, 118], ['偏歷', 'fa', .75, 124], ['溫溜', 'fa', .583, 122], ['', 'fa', .167, 112], ['曲池', 'fa', .0, 106], ['', 'ua', .55, 98], ['', 'ua', .06, 80], ['', 'top', .84], ['', 'top', .5], ['', 'nk', 6.62, 58], ['', 'hd', 42, -40], ['', 'hd', 18, -28], ['', 'hd', 0, -21], ['迎香', 'hd', -15, -12]],
    st: [['承泣', 'hd', 19, -4], ['', 'hd', 20, -14], ['', 'hd', 21, -30], ['', 'hd', 44, -44], ['', 'nk', 6.72, 34], ['', 'tf', .46, 6.2], ['', 'tf', .45, 5.9], ['', 'tf', .45, 5.52], ['', 'tf', .34, 5.2], ['', 'tf', .25, 5.0], ['天樞', 'tf', .25, 4.62], ['', 'tf', .26, 4.1], ['', 'th', .12, 6], ['', 'th', .5, 14], ['梁丘', 'th', .87, 22], ['', 'sh', .02, 20], ['足三里', 'sh', .19, 26], ['上巨虛', 'sh', .375, 22], ['下巨虛', 'sh', .56, 18], ['豊隆', 'sh', .5, 48], ['', 'sh', .74, 30], ['解谿', 'sh', .985, -2], ['衝陽', 'ft', .24, .03, 'u'], ['陷谷', 'ft', .48, .05, 'u'], ['內庭', 'ft', .62, .04, 'u'], ['厲兌', 'to', 1, .88, 25]],
    sp: [['隱白', 'to', 0, .85, -62], ['大都', 'to', 0, .05, -70], ['太白', 'ft', .54, -.16, 'm'], ['公孫', 'ft', .32, -.14, 'm'], ['商丘', 'sh', 1.0, -52], ['', 'sh', .8, -74], ['', 'sh', .6, -72], ['', 'sh', .467, -60], ['地機', 'sh', .333, -46], ['陰陵泉', 'sh', .1, -50], ['', 'th', .86, -44], ['', 'th', .45, -42], ['', 'th', .08, -26], ['', 'tf', .5, 4.2], ['', 'tf', .5, 4.62], ['', 'tf', .52, 5.0], ['', 'tf', .68, 5.3], ['', 'tf', .76, 5.72], ['大包', 'ts', 5.12, 76]],
    ht: [['極泉', 'tf', .92, 5.42], ['', 'ua', .4, -56], ['', 'ua', .68, -58], ['少海', 'fa', .0, -58], ['', 'fa', .4, -56], ['靈道', 'fa', .872, -56], ['通里', 'fa', .915, -56], ['陰郄', 'fa', .958, -56], ['神門', 'fa', 1.0, -58], ['少府', 'pm', .74, -.58, 0], ['', 'fg', 4, .3, 6], ['少衝', 'fg', 4, .92, 60]],
    si: [['少澤', 'fg', 4, .92, -112], ['前谷', 'fg', 4, .12, -112], ['後谿', 'pm', .78, -.95, 1], ['腕骨', 'pm', .28, -.92, 1], ['陽谷', 'fa', 1.0, -118], ['養老', 'fa', .915, -134], ['支正', 'fa', .583, -128], ['小海', 'fa', .0, -138], ['', 'ua', .55, -150], ['', 'tb', .95, 5.62], ['', 'tb', .62, 5.5], ['', 'tb', .64, 5.9], ['', 'tb', .3, 6.12], ['', 'nk', 6.55, 112], ['', 'nk', 6.76, 76], ['', 'hd', 46, -22], ['', 'hd', 40, -10], ['聽宮', 'hd', 71, -6]],
    bl: [['睛明', 'hd', 8.5, 2], ['', 'hd', 9, 14], ['', 'hd', 10, 45], ['', 'hd', 30, 84], ['', 'hd', 168, 55], ['', 'hd', 168, 8], ['', 'nk', 6.72, 160], ['大杼', 'tb', .22, 6.04], ['肺兪', 'tb', .22, 5.86], ['厥陰兪', 'tb', .22, 5.76], ['', 'tb', .22, 5.66], ['膈兪', 'tb', .22, 5.48], ['肝兪', 'tb', .22, 5.3], ['', 'tb', .22, 4.76], ['', 'tb', .22, 4.3], ['', 'tb', .4, 3.62], ['', 'th', .4, 176], ['委陽', 'th', .97, 150], ['委中', 'sh', .03, 172], ['', 'sh', .3, 176], ['飛揚', 'sh', .56, 146], ['', 'sh', .8, 132], ['崑崙', 'sh', .985, 122], ['申脈', 'ft', .03, .16, 'l'], ['金門', 'ft', .17, .16, 'l'], ['京骨', 'ft', .34, .18, 'l'], ['束骨', 'ft', .5, .2, 'l'], ['足通谷', 'to', 4, .12, 66], ['至陰', 'to', 4, .85, 60]],
    ki: [['湧泉', 'ft', .46, .0, 'd'], ['', 'ft', .36, -.12, 'd'], ['然谷', 'ft', .26, -.13, 'm'], ['太谿', 'sh', .985, -122], ['大鍾', 'ft', -.17, -.1, 'm'], ['水泉', 'ft', -.06, -.12, 'm'], ['照海', 'ft', .05, -.13, 'm'], ['復溜', 'sh', .867, -106], ['', 'sh', .667, -112], ['', 'sh', .3, -108], ['陰谷', 'th', .99, -108], ['', 'th', .55, -88], ['', 'th', .2, -58], ['', 'tf', .12, 3.98], ['', 'tf', .1, 4.62], ['', 'tf', .1, 5.02], ['', 'tf', .24, 5.3], ['兪府', 'tf', .24, 5.98]],
    pc: [['天池', 'tf', .6, 5.46], ['', 'tf', .78, 5.62], ['', 'ua', .2, -8], ['', 'ua', .6, -10], ['曲澤', 'fa', .0, -12], ['郄門', 'fa', .583, -4], ['間使', 'fa', .75, -3], ['內關', 'fa', .833, -2], ['大陵', 'fa', 1.0, 0], ['勞宮', 'pm', .66, .1, 0], ['', 'fg', 2, .3, 0], ['中衝', 'fg', 2, .97, 0]],
    sj: [['關衝', 'fg', 3, .92, -140], ['液門', 'pm', 1.0, -.44, 1], ['中渚', 'pm', .8, -.4, 1], ['陽池', 'fa', 1.0, 178], ['外關', 'fa', .833, 180], ['支溝', 'fa', .75, 180], ['會宗', 'fa', .745, -160], ['', 'fa', .4, 178], ['天井', 'ua', .94, 182], ['', 'ua', .4, 166], ['', 'ua', .02, 150], ['', 'tb', .5, 6.12], ['', 'nk', 6.62, 128], ['', 'hd', 112, -26], ['', 'hd', 116, 2], ['', 'hd', 92, 26], ['', 'hd', 66, 8], ['絲竹空', 'hd', 38, 14]],
    gb: [['瞳子髎', 'hd', 33, 2], ['', 'hd', 62, -4], ['', 'hd', 54, 26], ['', 'hd', 90, 34], ['', 'hd', 126, 8], ['', 'hd', 124, -10], ['', 'hd', 80, 52], ['', 'hd', 24, 32], ['', 'hd', 40, 66], ['', 'hd', 146, 30], ['', 'hd', 146, -20], ['', 'nk', 6.55, 140], ['', 'top', .62], ['', 'tf', .7, 6.02], ['', 'tf', .88, 5.5], ['', 'tf', .84, 5.28], ['日月', 'tf', .5, 5.1], ['京門', 'ts', 4.86, 112], ['', 'ts', 4.5, 92], ['', 'ts', 4.0, 104], ['', 'th', .5, 84], ['', 'th', .92, 80], ['陽陵泉', 'sh', .14, 66], ['外丘', 'sh', .56, 86], ['光明', 'sh', .69, 78], ['陽輔', 'sh', .75, 66], ['絶骨', 'sh', .81, 76], ['丘墟', 'sh', 1.0, 54], ['足臨泣', 'ft', .4, .15, 'u'], ['俠谿', 'ft', .55, .16, 'u'], ['足竅陰', 'to', 3, .86, 22]],
    lv: [['大敦', 'to', 0, .84, 28], ['行間', 'ft', .62, -.07, 'u'], ['太衝', 'ft', .44, -.07, 'u'], ['中封', 'sh', .995, -26], ['蠡溝', 'sh', .667, -44], ['中都', 'sh', .533, -52], ['', 'sh', .467, -64], ['', 'sh', .3, -78], ['', 'sh', .06, -80], ['曲泉', 'th', .97, -82], ['', 'th', .5, -70], ['', 'th', .1, -50], ['', 'tf', .2, 3.98], ['', 'tf', .34, 4.4], ['章門', 'ts', 4.88, 66], ['期門', 'tf', .47, 5.28]],
  };
  // 부드러운 줄로 잇고 겉에 붙인다
  const cr = (p0, p1, p2, p3, t) => { const f = i => { const a = p0[i], b = p1[i], c = p2[i], e = p3[i]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); }; return [f(0), f(1), f(2)]; };
  function lay(ctrl, step = .045, smooth = 0) {
    const n = ctrl.length, pts = [], key = []; const at = i => ctrl[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) { key.push(pts.length); const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), L = len(sub(c, b)), m = Math.max(2, Math.ceil(L / step)); for (let j = 0; j < m; j++) { const t = j / m, s = cr(a, b, c, e, t), l = mix(b, c, t); pts.push(stick(mix(s, l, .35))); } }
    key.push(pts.length); pts.push(ctrl[n - 1]);
    for (let r = 0; r < smooth; r++) { const q = pts.map((p, i) => i === 0 || i === pts.length - 1 ? p : mix(p, mix(pts[i - 1], pts[i + 1], .5), .6)); q.forEach((p, i) => { pts[i] = p; }); } if (smooth) pts.forEach((p, i) => { pts[i] = stick(p); });
    const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + len(sub(pts[i], pts[i - 1]))); return { pts, key, s, L: s[s.length - 1] };
  }
  const lines = {};
  for (const id of ORDER) {
    const c = PATH[id].map(p => FR[p[1]](...p.slice(2))), g = lay(c, .045, 5), at = {}; PATH[id].forEach((p, i) => { if (p[0]) at[p[0]] = g.s[g.key[i]] / g.L; });
    lines[id] = { id, L: g.L, s: g.s.map(v => v / g.L), pts: g.pts, nor: g.pts.map(p => grad(p)), at };
  }
  // 경락 위의 한 자리(0~1): { p 자리, n 결 }
  const spot = (id, f) => { const l = lines[id]; let i = 1; while (i < l.s.length - 1 && l.s[i] < f) i++; const a = l.s[i - 1], b = l.s[i], t = Math.max(0, Math.min(1, (f - a) / (b - a || 1))); return { p: mix(l.pts[i - 1], l.pts[i], t), n: nrm(mix(l.nor[i - 1], l.nor[i], t)) }; };
  const point = n => spot(P[n].m, lines[P[n].m].at[n]);

  // ---------- 겉을 삼각형으로 ----------
  function skin(h = .05) {
    const x0 = -3.02, y0 = -.12, z0 = -.98, nx = Math.ceil(6.04 / h) + 1, ny = Math.ceil(8.5 / h) + 1, nz = Math.ceil(2.1 / h) + 1, nxy = nx * ny, F = new Float32Array(nxy * nz).fill(1), B = 4, far = h * B * .87 * 1.7 + .05;
    const mid = Math.round(-x0 / h), few = new Map(), bk = (i, j, k) => (i - mid) / B + (j / B) * 64 + (k / B) * 8192;      // x = 0 인 칸. 한쪽 절반만 재고 뒤집어 넣는다
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = mid; i < nx; i += B) {
      const X = x0 + (i + B / 2) * h, Y = y0 + (j + B / 2) * h, Z = z0 + (k + B / 2) * h, v = d(X, Y, Z), big = Math.abs(v) > far; let ls = null; if (!big) few.set(bk(i, j, k), ls = near1(X, Y, Z, h * B * .87));
      for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) { const q = big ? (v > 0 ? 1 : -1) : d(x0 + a * h, y0 + b * h, z0 + c * h, ls); F[a + b * nx + c * nxy] = q; const r = 2 * mid - a; if (r >= 0) F[r + b * nx + c * nxy] = q; }
    }
    const at = new Int32Array(nxy * nz).fill(-1), pos = [], idx = [], O = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = i + j * nx + k * nxy; let m = 0; for (let q = 0; q < 8; q++) if (F[o + O[q]] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let a = 0; a < 8; a++) for (const ax of [1, 2, 4]) { if (a & ax) continue; const b = a | ax, ia = (m >> a) & 1, ib = (m >> b) & 1; if (ia === ib) continue; const fa = F[o + O[a]], fb = F[o + O[b]], t = fa / (fa - fb); sx += (a & 1) + (ax === 1 ? t : 0); sy += ((a >> 1) & 1) + (ax === 2 ? t : 0); sz += ((a >> 2) & 1) + (ax === 4 ? t : 0); n++; }
      at[o] = pos.length / 3; pos.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
    }
    const quad = (a, b, c, e, flip) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (flip) idx.push(a, c, b, a, e, c); else idx.push(a, b, c, a, c, e); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = i + j * nx + k * nxy, s = F[o] < 0;
      if (s !== F[o + 1] < 0) quad(at[o - nx - nxy], at[o - nxy], at[o], at[o - nx], !s);
      if (s !== F[o + nx] < 0) quad(at[o - 1 - nxy], at[o - 1], at[o], at[o - nxy], !s);
      if (s !== F[o + nxy] < 0) quad(at[o - 1 - nx], at[o - nx], at[o], at[o - 1], !s);
    }
    const n = pos.length / 3, nor = new Float32Array(n * 3), P3 = new Float32Array(pos);
    const down = v => Math.floor(v / B) * B;
    for (let i = 0; i < n; i++) { let p = [P3[i * 3], P3[i * 3 + 1], P3[i * 3 + 2]]; const ls = few.get(bk(mid + down(Math.floor((Math.abs(p[0]) + 1e-6) / h)), down(Math.floor((p[1] - y0) / h)), down(Math.floor((p[2] - z0) / h)))), g = grad(p, ls), v = d(p[0], p[1], p[2], ls); p = add(p, g, -Math.max(-h * .4, Math.min(h * .4, v))); P3.set(p, i * 3); nor.set(g, i * 3); }
    return { pos: P3, nor, idx: new Uint32Array(idx) };
  }
  // 얼굴: 청화로 그린 눈 · 눈썹 · 입. mood 0 편안 · 1 찡그림 · 2 앓음
  function face(mood) {
    const hd = FR.hd, L = [], pen = (ls, w) => L.push({ g: lay(ls.map(p => hd(p[0], p[1])), .03), w });
    const e = [[[11, 1.5], [15, -1.5], [20, -2.5], [25, -1.5], [28.5, 1.5]], [[11, -1.5], [15, 1.5], [20, 2.2], [25, 1], [28.5, -2]], [[11, -2.5], [15, 1], [20, 1.8], [25, 0], [28.5, -4]]][mood], b = [[[10, 12], [18, 15], [28, 13]], [[9.5, 9.5], [18, 14], [28, 14]], [[9.5, 15.5], [18, 14.5], [29, 9]]][mood], m = [[[-9, -25.5], [-4, -27.8], [0, -28.4], [4, -27.8], [9, -25.5]], [[-8, -27], [-3, -26.8], [0, -26.8], [3, -26.8], [8, -27]], [[-8.5, -29.5], [-4, -27], [0, -26.2], [4, -27], [8.5, -29.5]]][mood];
    pen(e, .034); pen(e.map(p => [-p[0], p[1]]), .034); pen(b, .042); pen(b.map(p => [-p[0], p[1]]), .042); pen(m, .032);
    return L.map(o => ({ pts: o.g.pts, nor: o.g.pts.map(p => grad(p)), s: o.g.s.map(v => v / o.g.L), w: o.w }));
  }
  // 겉의 한 점에 가까운 길들(경락마다 하나, 넷까지): [경락 차례, 마디, 세기]. 붉은 기운이 배어 나오고 금이 가는 자리를 정한다
  function near(pos, sig = .17) {
    const nodes = []; ORDER.forEach((id, m) => { const l = lines[id]; for (let i = 0; i < l.pts.length; i += 3) nodes.push([l.pts[i], m, l.s[i]], [[-l.pts[i][0], l.pts[i][1], l.pts[i][2]], m, l.s[i]]); });
    const G = .5, H = new Map(), key = (a, b, c) => (a + 50) * 10000 + (b + 50) * 100 + c + 50; nodes.forEach(n => { const k = key(...n[0].map(v => Math.floor(v / G))); if (!H.has(k)) H.set(k, []); H.get(k).push(n); });
    const cnt = pos.length / 3, who = new Uint8Array(cnt * 4), where = new Float32Array(cnt * 4), pow = new Float32Array(cnt * 4), best = new Float32Array(12), bs = new Float32Array(12);
    for (let i = 0; i < cnt; i++) {
      best.fill(9); const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = Math.floor(x / G), b = Math.floor(y / G), c = Math.floor(z / G);
      for (let da = -1; da < 2; da++) for (let db = -1; db < 2; db++) for (let dc = -1; dc < 2; dc++) { const ls = H.get(key(a + da, b + db, c + dc)); if (ls) for (const n of ls) { const q = Math.hypot(n[0][0] - x, n[0][1] - y, n[0][2] - z); if (q < best[n[1]]) { best[n[1]] = q; bs[n[1]] = n[2]; } } }
      const o = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].sort((p, q) => best[p] - best[q]); for (let k = 0; k < 4; k++) { const m = o[k]; who[i * 4 + k] = m; where[i * 4 + k] = bs[m]; pow[i * 4 + k] = Math.exp(-(best[m] * best[m]) / (sig * sig)); }
    }
    return { who, where, pow };
  }
  return { d, skin, lines, spot, point, face, near, stick, grad, FR };
})();
