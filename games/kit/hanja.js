/* 한자와 독음(HN) — 한자 한 글자마다 밑에 작은 독음을 단다. 독음은 어느 단계에서도 가리지 않는다. games/ 의 게임이 함께 쓴다(구리 사람 · 열두 물길 · 살아 있는 활자).
   한 글자 = <span class="c"><b>한자</b><i>독음</i></span>. 이 꼴을 kit/test/hanja.cjs 가 훑어서 독음이 빠지거나 작거나 흐린 데를 찾는다.
     HN.cell('肺', '폐')            글자 하나
     HN.rb('太白', '태백')          낱말 하나(빈칸으로 여러 낱말)
     HN.learn('太白', '태백')       글자마다의 독음을 외워 둔다(annot 이 쓴다)
     HN.annot('네 이름에 谷이')      우리말 글 속의 한자에 독음을 단다
     HN.classic({ h 원문, k 독음, book 책, bko 책의 독음, mean 뜻 })      고전 원문 한 줄. o.bare 면 뜻을 뺀다
     HN.pp('폐', '이', '가')        받침에 맞는 조사 */
(function (root) {
  'use strict';
  const HANJA = /[\u3400-\u9fff\uf900-\ufaff]/, RD = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pp = (ko, a, b) => { const r = String(ko).replace(/[^가-힣]/g, ''); return r && (r.charCodeAt(r.length - 1) - 0xAC00) % 28 > 0 ? a : b; };
  const cell = (h, k, cls) => `<span class="c${cls ? ' ' + cls : ''}"><b>${esc(h)}</b><i>${esc(k)}</i></span>`;
  function rb(han, ko, cls) {
    const ks = String(ko).split(' ');
    return String(han).split(' ').map((h, i) => { const a = Array.from(h), b = Array.from(ks[i] || ''); return `<span class="rb${cls ? ' ' + cls : ''}">${a.length === b.length ? a.map((x, j) => cell(x, b[j])).join('') : cell(h, ks[i] || '')}</span>`; }).join(' ');
  }
  // 먼저 배운 독음이 이긴다(같은 글자를 두 가지로 읽으면 앞의 것)
  const learn = (han, ko) => { const a = Array.from(String(han).replace(/ /g, '')), b = Array.from(String(ko).replace(/ /g, '')); if (a.length === b.length) a.forEach((x, i) => { if (HANJA.test(x) && !RD[x]) RD[x] = b[i]; }); };
  // 잇달아 나온 한자는 한 낱말로 묶어 줄이 가운데서 갈리지 않게 한다
  const annot = text => HANJA.test(text) ? `<span class="an">${String(text).split(/([\u3400-\u9fff\uf900-\ufaff]+)/).map((w, i) => i % 2 ? `<span class="rb">${Array.from(w).map(ch => cell(ch, RD[ch] || '')).join('')}</span>` : esc(w)).join('')}</span>` : esc(text);
  // 구두점은 앞 글자에 붙여 줄 머리로 넘어가지 않게 한다
  function classic(q, o = {}) {
    const ks = Array.from(q.k.replace(/ /g, '')), out = []; let i = 0;
    Array.from(q.h.replace(/ /g, '')).forEach(ch => { if (HANJA.test(ch)) out.push(cell(ch, ks[i++])); else out[out.length - 1] += `<span class="c p"><b>${ch}</b><i></i></span>`; });
    return `<span class="qt"><span class="ln">${out.map(w => `<span class="w">${w}</span>`).join('')}</span><span class="src">${rb(q.book, q.bko)}</span>${o.bare ? '' : `<span class="mean">${annot(q.mean)}</span>`}</span>`;
  }
  root.HN = { HANJA, RD, esc, pp, cell, rb, learn, annot, classic };
})(typeof globalThis !== 'undefined' ? globalThis : this);
