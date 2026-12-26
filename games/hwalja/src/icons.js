/* 살아 있는 활자 — 그림. 판은 활자를 심는 나무 틀(한 칸 = 60)이고, 그 위에 맥과 물길이 지나간다. 한자는 그림에 넣지 않고 화면이 글자로 얹는다(밑에 독음을 달아야 해서). */
const U = 60;
const TUBE = { '血': 'tA', '津': 'tJ', '精': 'tS', '氣': 'tQ', '濁': 'tZ', '水': 'tJ', '穀': 'tG', '營': 'tA', '衛': 'tQ', '火': 'tF' };
const tcls = k => TUBE[k] || 'tQ';
// 방울: 피 · 물 · 정
const DROP = k => `<svg viewBox="-30 -30 60 60" aria-hidden="true"><g class="dr ${tcls(k)}"><path class="b" d="M0 -23 C16 -3 20 8 0 21 C-20 8 -16 -3 0 -23Z"/><path class="h" d="M-7 -2 C-10 4 -9 9 -5 12"/><circle class="e" cx="-5" cy="4" r="2.7"/><circle class="e" cx="5" cy="4" r="2.7"/><circle class="p" cx="-4.6" cy="4.4" r="1.2"/><circle class="p" cx="5.4" cy="4.4" r="1.2"/></g></svg>`;
// 나: 氣는 구름. 힘이 붙으면(養) 볼이 붉고 팔을 걷는다
const CLOUD = () => `<svg viewBox="-30 -30 60 60" aria-hidden="true"><g class="cl"><path class="arm" d="M-21 6 C-29 4 -29 -6 -23 -8 M21 6 C29 4 29 -6 23 -8"/><path class="b" d="M-22 10 C-28 -6 -14 -20 0 -18 C12 -26 28 -10 22 4 C26 18 8 22 0 18 C-10 24 -22 20 -22 10Z"/><g class="face"><g class="eyes"><circle cx="-6" cy="0" r="3.2"/><circle cx="8" cy="0" r="3.2"/></g><path class="nap" d="M-10 0 q4 3.4 8 0 M4 0 q4 3.4 8 0"/><path class="mo" d="M-3 8 Q1 11 5 8"/><path class="mo2" d="M-4 7 Q1 14 6 7Z"/><circle class="ck" cx="-12" cy="6" r="3.2"/><circle class="ck" cx="14" cy="6" r="3.2"/></g></g></svg>`;
// 어혈 덩이
const CLOT = () => `<svg viewBox="-30 -30 60 60" aria-hidden="true"><path class="ctb" d="M-23 14 C-29 0 -22 -14 -10 -14 C-8 -25 11 -27 14 -15 C26 -15 29 2 23 12 C22 24 2 21 0 20 C-8 25 -20 23 -23 14Z"/><path class="cth" d="M-14 -4 C-12 -10 -6 -11 -2 -10"/><path class="ctf" d="M-11 -1 l8 3 M11 -1 l-8 3 M-6 11 Q0 6 6 11"/></svg>`;
const PUD = () => `<svg viewBox="-30 -30 60 60" aria-hidden="true"><path class="pdb" d="M-25 4 C-28 -10 -12 -17 0 -14 C14 -20 29 -8 25 5 C27 18 8 20 -1 17 C-14 21 -25 15 -25 4Z"/><path class="pdw" d="M-14 -3 q5 -4 10 0 t10 0 M-8 7 q4 -3 8 0 t8 0"/></svg>`;

// 문의 그림(한 칸 60 × 60). 글자는 화면이 얹는다. ice 얼음 · knot 엉킨 매듭 · bar 빗장 지른 문 · hole 새는 틈(열리면 그물이 덮인다) · dry 갈라진 흙 · mist 안개 · stone 돌
const GATE = {
  ice: '<rect class="g0" x="3" y="3" width="54" height="54" rx="7"/><path class="g1" d="M9 24 L24 9 M34 52 L52 34 M12 46 L20 38"/><path class="g2" d="M40 10 l6 6 M14 14 l4 4"/>',
  knot: '<rect class="g0" x="3" y="3" width="54" height="54" rx="7"/><path class="g1" d="M8 16 C24 30 36 30 52 16 M8 44 C24 30 36 30 52 44 M16 8 C30 24 30 36 16 52 M44 8 C30 24 30 36 44 52"/>',
  bar: '<rect class="g0" x="3" y="3" width="54" height="54" rx="4"/><path class="g2" d="M30 4 V56"/><rect class="g1b" x="1" y="23" width="58" height="14" rx="3"/>',
  hole: '<rect class="g0" x="3" y="3" width="54" height="54" rx="7"/><ellipse class="g3" cx="30" cy="31" rx="21" ry="19"/><path class="net" d="M9 18 H51 M9 30 H51 M9 42 H51 M18 9 V51 M30 9 V51 M42 9 V51"/>',
  dry: '<rect class="g0" x="3" y="3" width="54" height="54" rx="7"/><path class="g1" d="M30 5 L26 20 L34 30 L24 42 L30 55 M26 20 L10 16 M34 30 L52 26 M24 42 L8 46"/>',
  mist: '<rect class="g0" x="3" y="3" width="54" height="54" rx="7"/><path class="g1" d="M8 20 q7 -7 14 0 t14 0 t14 0 M10 32 q7 -7 14 0 t14 0 t12 0 M8 44 q7 -7 14 0 t14 0 t14 0"/>',
  stone: '<rect class="g0" x="3" y="3" width="54" height="54" rx="9"/><path class="g1" d="M12 40 q8 -8 16 -2 t18 -6"/>',
};

// 관의 칸 가운데들을 잇는 줄
const mid = (L, c) => [(c % L.W + .5) * U, (Math.floor(c / L.W) + .5) * U];
const pathOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
// 터진 자리가 어느 쪽으로 벌어지나: 가로 관은 밑, 세로 관은 오른쪽(그쪽에 관이 또 있으면 반대쪽)
function tearSide(L, T, i) {
  const c = T.cells[i], a = T.cells[i - 1] === undefined ? T.cells[i + 1] : T.cells[i - 1], flat = Math.abs(c - a) === 1, free = q => q < 0 || L.tube[q] < 0;
  if (flat) return free(HW.next(L, c, 'D')) ? 0 : 180;
  return free(HW.next(L, c, 'R')) ? 270 : 90;
}
function BOARD(L) {
  const w = L.W * U, h = L.H * U, at = (x, y) => y < 0 || x < 0 || x >= L.W || y >= L.H ? 1 : L.wall[y * L.W + x];
  let s = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect class="b0" width="${w}" height="${h}"/>`;
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) if (!at(x, y)) s += `<rect class="b1" x="${x * U + 1.5}" y="${y * U + 1.5}" width="${U - 3}" height="${U - 3}" rx="4"/>`;
  // 막대: 활자 사이를 메우는 나무토막. 잇닿은 것은 한 덩어리로 보인다
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) if (L.wall[y * L.W + x]) {
    const X = x * U, Y = y * U, k = (y * 13) % 5, v = (x * 7 + y * 3) % 4;
    s += `<rect class="w0" x="${X}" y="${Y}" width="${U + .5}" height="${U + .5}"/><path class="wg" d="M${X} ${Y + 17 + k * 2} q15 ${v * 2 - 3} 30 0 t30 0 M${X} ${Y + 43 - k} q15 ${3 - v * 2} 30 0 t30 0"/>`;
    if (!at(x, y - 1)) s += `<rect class="w1" x="${X}" y="${Y}" width="${U + .5}" height="4"/>`;
    if (!at(x, y + 1)) s += `<rect class="w2" x="${X}" y="${Y + U - 5}" width="${U + .5}" height="5"/>`;
  }
  // 문: 서 있는 문장에 따라 열리고 닫힌다. 방: 제 활자가 들어갈 자리
  L.gates.forEach((g, i) => { s += `<g class="gate g-${g.look || 'stone'}" data-g="${i}" transform="translate(${(g.c % L.W) * U} ${Math.floor(g.c / L.W) * U})">${GATE[g.look] || GATE.stone}</g>`; });
  L.homes.forEach((h, i) => { s += `<g class="home" data-h="${i}" transform="translate(${(h.c % L.W) * U} ${Math.floor(h.c / L.W) * U})"><rect class="h0" x="4" y="4" width="52" height="52" rx="8"/><path class="h1" d="M12 20 V12 H20 M40 12 H48 V20 M48 40 V48 H40 M20 48 H12 V40"/></g>`; });
  L.tubes.forEach((T, k) => {
    const pts = T.cells.map(c => mid(L, c)); if (T.pot >= 0) pts.unshift(mid(L, T.pot)); if (T.end >= 0) pts.push(mid(L, T.end)); if (T.into) { const a = mid(L, T.cells[T.cells.length - 1]), b = mid(L, L.tubes[T.into[0]].cells[T.into[1]]); pts.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
    // 솥이 없는 관은 첫 칸의 바깥 가장자리에서 시작한다(판 끝이면 밖에서 이어져 들어오는 것처럼 보이고, 안쪽이면 막힌 끝으로 보인다)
    let in0 = pts;
    if (T.pot < 0 && !T.ring) { const p = pts[0], q = pts[1], ux = Math.sign(p[0] - q[0]), uy = Math.sign(p[1] - q[1]), out = p[0] + ux * U < 0 || p[0] + ux * U > w || p[1] + uy * U < 0 || p[1] + uy * U > h, e = n => [p[0] + ux * n, p[1] + uy * n]; in0 = [e(out ? 30 : 21)].concat(pts.slice(1)); pts[0] = e(out ? 30 : 27); }
    // 장부도 이음새도 없는 끝은 마지막 칸을 다 채운다(솥에서 한 칸만 나온 관이면 앞 점이 솥이다)
    if (T.end < 0 && !T.into && !T.ring) { const n = pts.length - 1, p = pts[n], q = pts[n - 1], ux = Math.sign(p[0] - q[0]), uy = Math.sign(p[1] - q[1]), z = [p[0] + ux * 30, p[1] + uy * 30]; if (in0 !== pts) in0[n] = z; pts[n] = z; }
    // 고리로 도는 관은 끝을 처음에 잇는다. 脈 밖으로 다니는 길(bare)은 대롱 없이 자국만 그린다
    const Z = T.ring ? 'Z' : '';
    s += `<g class="tube ${tcls(T.k)}${T.ring ? ' ring' : ''}${T.bare ? ' bare' : ''}" data-t="${k}"><path class="t0" d="${pathOf(pts)}${Z}"/><path class="t1" d="${pathOf(in0)}${Z}"/><path class="t2" d="${pathOf(in0)}${Z}"/></g>`;
  });
  // 큰 관이 이음새를 덮지 않게 이음 고리와 터진 자리는 맨 나중에 그린다
  L.tubes.forEach((T, k) => {
    if (T.into) { const a = mid(L, T.cells[T.cells.length - 1]), b = mid(L, L.tubes[T.into[0]].cells[T.into[1]]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, v = a[0] === b[0]; s += `<g class="joint" data-j="${k}"><rect x="${x - (v ? 25 : 6)}" y="${y - (v ? 6 : 25)}" width="${v ? 50 : 12}" height="${v ? 12 : 50}" rx="4"/></g>`; }
    T.tear.forEach((t, i) => { if (!t) return; const p = mid(L, T.cells[i]), r = tearSide(L, T, i); s += `<g class="tear" data-t="${k}" data-c="${i}" transform="translate(${p[0]} ${p[1]}) rotate(${r})"><path class="hole" d="M-20 28 V15 l8 8 l4 -7 l6 9 l6 -10 l5 9 l11 -10 V28 z"/><path class="rip" d="M-21 14 l9 9 l4 -7 l6 9 l6 -10 l5 9 l12 -11"/><circle class="hold" r="25"/></g>`; });
    // 밸브: 그 칸으로 들어가는 어귀를 가로지른 빗장. 문장이 서면 돌아가 열린다
    Object.keys(T.lock).forEach(i => { const n = T.cells.length, a = mid(L, T.cells[T.ring ? (+i - 1 + n) % n : i - 1]), b = +i < T.cells.length ? mid(L, T.cells[i]) : mid(L, T.end), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, v = a[0] === b[0]; s += `<g class="valve" data-t="${k}" data-v="${i}" transform="translate(${x} ${y}) rotate(${v ? 90 : 0})"><g class="vi"><rect class="v0" x="-5" y="-29" width="10" height="58" rx="3"/><circle class="v1" r="7.5"/></g></g>`; });
    if (T.pot >= 0 && T.look === 'vent') { const p = mid(L, T.pot); s += `<g class="pot src vent ${tcls(T.k)}" data-t="${k}" transform="translate(${p[0]} ${p[1]})"><circle class="s0" r="26"/><circle class="s1" r="17"/><path class="s2" d="M-9 -4 q4.5 -6 9 0 t9 0 M-9 6 q4.5 -6 9 0 t9 0"/></g>`; }
    else if (T.pot >= 0 && T.look === 'organ') { const p = mid(L, T.pot); s += `<g class="pot src org any ${tcls(T.k)}" data-t="${k}" transform="translate(${p[0]} ${p[1]})"><g class="in"><path class="hb" d="M-25 -8 C-25 -29 25 -29 25 -8 V10 C25 31 -25 31 -25 10Z"/><path class="hh" d="M-17 -8 C-17 -15 -11 -18 -6 -18"/></g></g>`; }
    else if (T.pot >= 0) { const p = mid(L, T.pot); s += `<g class="pot ${tcls(T.k)}" data-t="${k}" transform="translate(${p[0]} ${p[1] - 2}) scale(.94)"><g class="fire"><path d="M-19 33 q-9 -9 -3 -19 q3 6 6 5 q0 -9 7 -12 q1 7 6 9 q5 -4 5 -10 q8 5 6 13 q5 0 7 -6 q7 11 -2 20z"/></g><path class="iron" d="M-24 -9 H24 C26 13 15 22 0 22 C-15 22 -26 13 -24 -9Z"/><rect class="rim" x="-27" y="-14" width="54" height="8" rx="4"/><path class="grain" d="M-18 -14 q4 -8 9 -3 q3 -8 9 -4 q5 -6 9 1 q6 -3 9 6z"/><g class="steam"><path d="M-9 -20 q-4 -5 0 -9 M2 -23 q-4 -5 0 -9 M12 -20 q-4 -5 0 -9"/></g></g>`; }
    if (T.end >= 0 && T.organ !== '心' && T.organ !== '膀胱') { const p = mid(L, T.end); s += `<g class="org any ${tcls(T.k)}" data-t="${k}" transform="translate(${p[0]} ${p[1]})"><g class="in"><path class="hb" d="M-25 -8 C-25 -29 25 -29 25 -8 V10 C25 31 -25 31 -25 10Z"/><path class="hh" d="M-17 -8 C-17 -15 -11 -18 -6 -18"/></g></g>`; }
    else if (T.end >= 0) { const p = mid(L, T.end); s += T.organ === '心' ? `<g class="org heart" data-t="${k}" transform="translate(${p[0]} ${p[1]})"><g class="in" transform="translate(0 -3) scale(.88)"><path class="ao" d="M1 -20 C-1 -33 11 -39 19 -36"/><path class="hb" d="M0 34 C-44 6 -30 -30 0 -15 C30 -30 44 6 0 34Z"/><path class="hh" d="M-20 -8 C-19 -16 -12 -19 -7 -17"/></g></g>` : `<g class="org sac" data-t="${k}" transform="translate(${p[0]} ${p[1]})"><g class="in" transform="translate(0 -3) scale(.9)"><path class="hb" d="M-6 -26 H6 L9 -18 C30 -14 33 20 12 28 L6 34 H-6 L-12 28 C-33 20 -30 -14 -9 -18Z"/><path class="hh" d="M-19 -2 C-19 -9 -14 -12 -10 -13"/></g></g>`; }
  });
  if (L.sea >= 0) { const p = mid(L, L.sea); s += `<g class="sea" transform="translate(${p[0]} ${p[1]})"><circle class="s0" r="27"/><path class="s1" d="M-21 6 C-21 -13 1 -22 13 -11 C23 -2 15 13 4 11 C-5 9 -5 -2 2 -3"/><path class="s1" d="M20 -8 C24 10 6 24 -9 18"/></g>`; }
  return s + '</svg>';
}
const ARROW = d => `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 -8 L8 5 H-8Z" transform="rotate(${{ U: 0, R: 90, D: 180, L: 270 }[d]})"/></svg>`;
// 판심의 물고기 꼬리
const TAIL = up => `<svg class="tail" viewBox="0 0 40 26" preserveAspectRatio="none" aria-hidden="true"><path d="${up ? 'M0 0 H40 V26 L20 10 L0 26Z' : 'M0 26 H40 V0 L20 16 L0 0Z'}"/></svg>`;
