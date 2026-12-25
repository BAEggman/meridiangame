// 게임마다의 화면 검사가 함께 쓰는 훑기: 보이는 한자마다 바로 밑에 독음이 있는가(칸 하나에 한 글자 · 독음 한 글자 · 가려지지 않음 · 너무 작거나 흐리지 않음 · 글자 바로 아래).
//   const r = await page.evaluate(require('../../kit/test/hanja.cjs'), { min: 8.5, dimOk: '.가려도 되는 자리' })   → { n 한자 수, bad 어긋난 것, small 가장 작은 독음 px, dim 가장 흐린 독음의 대비 }
// 한자는 <span class="c"><b>한자</b><i>독음</i></span> 하나에 담겨 있어야 한다.
module.exports = opt => {
  const H = /[\u3400-\u9fff\uf900-\ufaff]/, bad = []; let n = 0, small = 99, dim = 99; const min = (opt && opt.min) || 9;
  const lum = c => { const f = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const rgb = s => { const m = (s.match(/[\d.]+/g) || []).map(Number); return m.length < 3 ? null : { c: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
  const ground = el => { for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e), b = rgb(cs.backgroundColor); if (b && b.a > .8) return b.c; if (/gradient/.test(cs.backgroundImage)) { const g = cs.backgroundImage.match(/rgb\([^)]*\)/g); if (g && g.length > 1) return rgb(g[Math.floor(g.length / 2)]).c; } } return [255, 255, 255]; };
  const w = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode, s = t.nodeValue.trim(), b = t.parentElement; if (!H.test(s) || !b || b.closest('[hidden],svg')) continue;
    const r = b.getBoundingClientRect(); if (!r.width || getComputedStyle(b).visibility === 'hidden') continue;
    n++;
    const c = b.parentElement, i = c && c.querySelector(':scope > i'), at = ((b.closest('[id]') || {}).id || '') + ' ' + s; let why = '';
    if (b.tagName !== 'B' || !c.classList.contains('c')) why = '독음 칸 밖의 한자';
    else if (Array.from(s).length !== 1) why = '한 칸에 여러 글자';
    else if (!i || !/^[가-힣]$/.test(i.textContent)) why = '독음 없음 「' + (i && i.textContent) + '」';
    else {
      const q = i.getBoundingClientRect(), cs = getComputedStyle(i), px = parseFloat(cs.fontSize); let op = 1;
      for (let e = i; e; e = e.parentElement) { const v = getComputedStyle(e); if (v.display === 'none' || v.visibility === 'hidden') op = 0; if (!(opt && opt.dimOk && e.closest(opt.dimOk))) op *= +v.opacity; }
      if (!q.height || op < .3) why = '독음이 안 보임 ' + op.toFixed(2); else if (px < min - .01) why = '독음이 너무 작음 ' + px;
      else if (!(q.top >= r.top + r.height * .55 && q.top <= r.bottom + r.height * .5)) why = '독음이 글자 밑이 아님';
      else if (Math.abs((q.left + q.right) / 2 - (r.left + r.right) / 2) > Math.max(4, r.width * .3)) why = '독음이 옆으로 벗어남';
      else { const a = lum(rgb(cs.color).c), g = lum(ground(i)), k = (Math.max(a, g) + .05) / (Math.min(a, g) + .05); small = Math.min(small, px); if (!(opt && opt.dimOk && b.closest(opt.dimOk)) && !b.closest(':disabled')) { dim = Math.min(dim, k); if (k < 3.6) why = '독음이 흐림 ' + k.toFixed(1); } }
    }
    if (why) bad.push(at + ' ' + why);
  }
  return { n, bad, small, dim };
};
