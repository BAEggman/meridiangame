/* 천 — 판의 모시와 조각의 비단을 그 자리에서 짠다(밖에서 가져온 그림은 없다). 짠 것은 CSS 변수로 내놓는다.
     --x-r0 ~ r4  빈 칸의 모시(木火土金水)      --x-g0 ~ g4  本穴 칸(금실로 테를 두른 모시)      --x-p0 ~ p3  무지 천 조각
     --x-b · --x-s  補 · 瀉 조각(제 혈)          --x-bg · --x-sg  補 · 瀉 조각(남의 本穴 · 금테) */
const CLOTH = (() => {
  const SZ = 176, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }, al = (h, a) => `rgba(${hex(h).join()},${a})`;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = SZ; return [c, c.getContext('2d')]; };
  const EL = ['#4f9d7c', '#d9665a', '#dba32f', '#b3ad9d', '#4c628f'], TINT = ['#bfe0cd', '#f6cdc4', '#f8e2aa', '#f7f4ea', '#c3cee3'], PLAIN = ['#a8744a', '#7d8f63', '#8c8792', '#96708a'];
  // 올: 가로세로 실이 성글게 지나간다. 군데군데 굵은 마디가 있다
  function weave(x, light, dark, k = 1, gap = 3) {
    for (let i = 0; i < SZ; i += gap) { x.fillStyle = al(light, (.12 + rnd() * .3) * k); x.fillRect(0, i, SZ, 1); x.fillStyle = al(dark, (.03 + rnd() * .09) * k); x.fillRect(0, i + 1, SZ, 1); x.fillStyle = al(light, (.1 + rnd() * .24) * k); x.fillRect(i, 0, 1, SZ); x.fillStyle = al(dark, (.02 + rnd() * .07) * k); x.fillRect(i + 1, 0, 1, SZ); }
    for (let i = 0; i < 16; i++) { x.fillStyle = al(rnd() < .5 ? light : dark, .16 * k); const l = 14 + rnd() * 40; if (rnd() < .5) x.fillRect(rnd() * SZ, Math.floor(rnd() * SZ / gap) * gap, l, 2); else x.fillRect(Math.floor(rnd() * SZ / gap) * gap, rnd() * SZ, 2, l); }
  }
  const stitch = (x, at, col, w, dash, lw = 2.6) => { x.save(); x.setLineDash(dash); x.lineCap = 'round'; x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.roundRect(at, at, w - at * 2, w - at * 2, 5); x.stroke(); x.restore(); };
  function ramie(e, gold) {
    const [c, x] = sheet(), t = TINT[e]; x.fillStyle = gold ? mix(t, EL[e], .26) : t; x.fillRect(0, 0, SZ, SZ);
    const g = x.createRadialGradient(SZ * .45, SZ * .35, 6, SZ * .5, SZ * .5, SZ * .8); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, SZ, SZ);
    weave(x, '#ffffff', mix(EL[e], '#3a3030', .3), .9);
    // 쌈솔: 이은 자리는 천이 겹쳐 짙다
    const s = mix(EL[e], '#5a4a44', .35), b = 7; x.fillStyle = al(s, .3); x.fillRect(0, 0, SZ, b); x.fillRect(0, SZ - b, SZ, b); x.fillRect(0, b, b, SZ - b * 2); x.fillRect(SZ - b, b, b, SZ - b * 2); x.strokeStyle = al(s, .42); x.lineWidth = 1.5; x.strokeRect(b, b, SZ - b * 2, SZ - b * 2);
    if (gold) {
      x.strokeStyle = '#8f6512'; x.lineWidth = 9; x.beginPath(); x.roundRect(12, 12, SZ - 24, SZ - 24, 9); x.stroke(); const q = x.createLinearGradient(0, 0, SZ, SZ); q.addColorStop(0, '#fff0b8'); q.addColorStop(.35, '#e0ae3b'); q.addColorStop(.6, '#ffe594'); q.addColorStop(1, '#c08a1f'); x.strokeStyle = q; x.lineWidth = 6; x.beginPath(); x.roundRect(12, 12, SZ - 24, SZ - 24, 9); x.stroke();
      stitch(x, 12, 'rgba(120,80,10,.55)', SZ, [2, 7], 5);
    }
    return c;
  }
  function silk(col, o = {}) {
    const [c, x] = sheet(), r = 13; x.beginPath(); x.roundRect(1.5, 1.5, SZ - 3, SZ - 3, r); x.save(); x.clip();
    const g = x.createLinearGradient(0, 0, SZ, SZ); g.addColorStop(0, mix(col, '#ffffff', .24)); g.addColorStop(.42, col); g.addColorStop(1, mix(col, '#1c1018', .26)); x.fillStyle = g; x.fillRect(0, 0, SZ, SZ);
    x.lineWidth = 1.2; for (let i = -SZ; i < SZ; i += 5) { x.strokeStyle = al('#ffffff', .05 + rnd() * .06); x.beginPath(); x.moveTo(i, SZ); x.lineTo(i + SZ, 0); x.stroke(); x.strokeStyle = al('#000000', .05); x.beginPath(); x.moveTo(i + 2.5, SZ); x.lineTo(i + SZ + 2.5, 0); x.stroke(); }
    weave(x, '#ffffff', '#000000', .3, 4);
    // 윤: 비단이 접힌 자리에 도는 빛
    const w = x.createLinearGradient(0, SZ * .1, SZ, SZ * .9); w.addColorStop(.16, 'rgba(255,255,255,0)'); w.addColorStop(.3, 'rgba(255,255,255,.2)'); w.addColorStop(.42, 'rgba(255,255,255,0)'); x.fillStyle = w; x.fillRect(0, 0, SZ, SZ);
    // 보는 더하기 무늬, 사는 물결 무늬를 옅게 짜 넣는다
    if (o.mark) { x.strokeStyle = 'rgba(255,255,255,.13)'; x.lineWidth = 3; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const px = 20 + a * 34, py = 20 + b * 34 + (a % 2 ? 17 : 0); x.beginPath(); if (o.mark > 0) { x.moveTo(px - 6, py); x.lineTo(px + 6, py); x.moveTo(px, py - 6); x.lineTo(px, py + 6); } else { x.moveTo(px - 10, py); x.quadraticCurveTo(px - 5, py - 7, px, py); x.quadraticCurveTo(px + 5, py + 7, px + 10, py); } x.stroke(); } }
    x.fillStyle = 'rgba(255,255,255,.32)'; x.fillRect(0, 0, SZ, 4); x.fillRect(0, 0, 4, SZ); x.fillStyle = 'rgba(20,8,12,.34)'; x.fillRect(0, SZ - 6, SZ, 6); x.fillRect(SZ - 5, 0, 5, SZ); x.restore();
    if (o.gold) { x.strokeStyle = '#6f4a08'; x.lineWidth = 15; x.beginPath(); x.roundRect(11, 11, SZ - 22, SZ - 22, 9); x.stroke(); const q = x.createLinearGradient(0, 0, SZ, SZ); q.addColorStop(0, '#fff3c4'); q.addColorStop(.3, '#eab944'); q.addColorStop(.55, '#fff0b0'); q.addColorStop(1, '#cf9522'); x.strokeStyle = q; x.lineWidth = 11; x.beginPath(); x.roundRect(11, 11, SZ - 22, SZ - 22, 9); x.stroke(); stitch(x, 11, 'rgba(120,78,6,.6)', SZ, [2.5, 8], 9); }
    else stitch(x, 14, al(mix(col, '#ffffff', .72), .85), SZ, [10, 8]);
    return c;
  }
  const url = c => { const s = c.toDataURL('image/webp', .92); return `url(${s.startsWith('data:image/webp') ? s : c.toDataURL()})`; };
  function make() {
    const st = document.documentElement.style, set = (k, c) => st.setProperty('--x-' + k, url(c)); for (let e = 0; e < 5; e++) { set('r' + e, ramie(e)); set('g' + e, ramie(e, true)); } PLAIN.forEach((c, i) => set('p' + i, silk(c)));
    set('b', silk('#c0352b', { mark: 1 })); set('bg', silk('#c0352b', { mark: 1, gold: true })); set('s', silk('#2d5cab', { mark: -1 })); set('sg', silk('#2d5cab', { mark: -1, gold: true }));
  }
  return { make, EL, TINT, PLAIN };
})();
