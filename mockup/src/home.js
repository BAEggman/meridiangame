/* 고르는 화면 · 함께 쓰는 단추 · 컨트롤러 */
'use strict';
function show(id) {
  ['home', 'gA', 'gB', 'gC'].forEach(x => { $('#' + x).hidden = x !== id; });
  K.now = id; if (K.C) K.C.pause(id !== 'gC');
  document.body.style.background = id === 'home' ? '' : getComputedStyle($('#' + id)).backgroundColor; PD.sync();
}
// 다음에 무슨 단이 맞는가: 아홉에 여덟 넘게 맞히면 하나 위, 반을 틀리면 하나 아래
K.suggest = (tier, rate, n) => {
  const t = n >= 4 && rate >= .88 && tier < 4 ? tier + 1 : n >= 3 && rate < .5 && tier > 1 ? tier - 1 : tier;
  return { tier: t, html: t > tier ? `<p class="sug">거의 다 맞혔습니다. 「${K.TIER[t].name}」을 해 볼 만합니다.</p>` : t < tier ? `<p class="sug">절반 넘게 틀렸습니다. 「${K.TIER[t].name}」에서 한 번 더 익히는 편이 낫습니다.</p>` : '' };
};
const ART = { a: '', b: '', c: '' };
ART.a = (() => {
  const one = ([r, x, k, d, c]) => {
    const y = k === 'pic' || k === 'book' ? 62 : 46;
    const inner = k === 'pic' ? `<circle cx="17" cy="38" r="11" fill="#d8483d"/><g transform="translate(-26 38) scale(1.1)">${IC[d]}</g>`
      : k === 'name' ? '<g transform="rotate(-6 0 66)"><rect x="-17" y="28" width="34" height="76" fill="#c8372d" stroke="#8a1f18" stroke-width="2"/><text x="0" y="56" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="25" fill="#fff">虞</text><text x="0" y="68" text-anchor="middle" font-family="-apple-system,Apple SD Gothic Neo,Noto Sans KR,sans-serif" font-weight="700" font-size="9" fill="#fff">우</text><text x="0" y="89" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="25" fill="#fff">搏</text><text x="0" y="99" text-anchor="middle" font-family="-apple-system,Apple SD Gothic Neo,Noto Sans KR,sans-serif" font-weight="700" font-size="9" fill="#fff">박</text></g>'
        : k === 'text' ? '<circle cx="0" cy="64" r="30" fill="#ffd66e" opacity=".9"/><circle cx="0" cy="64" r="14" fill="#c8372d"/><text x="0" y="71" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="18" fill="#fff">光</text><text x="0" y="88" text-anchor="middle" font-family="-apple-system,Apple SD Gothic Neo,Noto Sans KR,sans-serif" font-weight="700" font-size="9.5" fill="#3a2600">광</text>'
          : '<rect x="-24" y="32" width="50" height="68" rx="3" fill="#38628a" stroke="#16314c" stroke-width="2"/><rect x="-8" y="40" width="24" height="50" fill="#fbf4e0"/>';
    return `<g transform="translate(${x} ${y}) rotate(${r} 0 60)"><rect x="-37" y="0" width="74" height="112" rx="7" fill="${k === 'text' ? '#121a30' : '#f8efda'}" stroke="#160b0b" stroke-width="4"/><rect x="-35" y="2" width="70" height="17" fill="${c}"/>${inner}</g>`;
  };
  const quilt = Array.from({ length: 24 }, (_, i) => `<path d="M${i * 34 - 200} 0l200 200M${i * 34} 0l-200 200"/>`).join('');
  return `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><rect width="400" height="200" fill="#1d3152"/><g stroke="#fff" stroke-opacity=".07">${quilt}</g>${[[-23, 96, 'pic', 'mailbox', '#2f7d55'], [-8, 160, 'name', '', '#c8372d'], [8, 226, 'text', '', '#b7791a'], [23, 290, 'book', '', '#2b5fa8']].map(one).join('')}</svg>`;
})();
ART.b = (() => {
  const g = (f, hat, x, y, k, o) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="50" cy="150" rx="46" ry="9" fill="#000" opacity=".4"/>${BA.gob(f, hat, o)}${o.tag ? '<g transform="translate(50 162)"><rect x="-16" y="-13" width="32" height="27" rx="8" fill="#f4ecd8" stroke="#1a1310" stroke-width="2"/><text y="7" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="21" fill="#8a1f18">?</text></g>' : ''}</g>`;
  return `<svg viewBox="180 200 640 320" preserveAspectRatio="xMidYMid slice">${BA.room(2)}${g(4, 'bang', 235, 262, 1.25, { arm: 'up', tag: 1 })}${g(1, 'du', 560, 250, 1.2, { arm: 'wide', turn: 1, tag: 1 })}${g(2, 'mask', 398, 296, 1.32, { tag: 1 })}</svg>`;
})();
ART.c = (() => {
  const zh = (t, k, y, z, c, x = 0) => Array.from(t).map((h, i, a) => { const at = (x + (i - (a.length - 1) / 2) * z * 1.03).toFixed(1); return `<text x="${at}" y="${y}" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="${z}" fill="${c || '#1c1612'}">${h}</text><text x="${at}" y="${y + z * .56}" text-anchor="middle" font-family="-apple-system,Apple SD Gothic Neo,Noto Sans KR,sans-serif" font-weight="700" font-size="${(z * .5).toFixed(1)}" fill="#5c4d3d">${k[i]}</text>`; }).join('');
  const ball = (x, y, r, bg, m, col, inner) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${bg}" stroke="#5b4530" stroke-opacity=".25" stroke-width="5"/>${[1, 2, 4, 8].map((b, i) => { if (!(m & b)) return ''; const a = -Math.PI * .75 + i * Math.PI / 2 + .08, z = a + Math.PI / 2 - .16; return `<path d="M${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}A${r} ${r} 0 0 1 ${(Math.cos(z) * r).toFixed(1)} ${(Math.sin(z) * r).toFixed(1)}" fill="none" stroke="${col}" stroke-width="5"/>`; }).join('')}<ellipse cx="${-r * .3}" cy="${-r * .5}" rx="${r * .34}" ry="${r * .18}" fill="#fff" opacity=".6"/>${inner}</g>`;
  const ic = (id, s, x = 0, y = 0) => `<g transform="translate(${x - 24 * s} ${y - 24 * s}) scale(${s})">${IC[id]}</g>`;
  return `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice"><rect width="400" height="200" fill="#e6d3aa"/><path d="M0 150h400v50H0z" fill="#c9a873"/><path d="M88 34v128q0 24 24 24h176q24 0 24-24V34z" fill="#f7edd6"/>
  ${ball(134, 146, 34, '#f7cfc4', 3, '#c8372d', ic('box', .72, 0, -11) + zh('虞搏', '우박', 17, 15, '#8a1f18'))}${ball(208, 142, 38, '#bfdcf5', 7, '#b7791a', ic('milk', .68, -13, -13) + zh('唐', '당', -7, 17, '#7a4d0c', 15) + zh('油膜', '유막', 18, 16))}${ball(276, 149, 30, '#d3ebb4', 4, '#2b5fa8', zh('丹田', '단전', 4, 20))}${ball(170, 84, 29, '#fbe3a6', 1, '#c8372d', ic('mailbox', .86))}${ball(246, 78, 29, '#d3ebb4', 2, '#2b5fa8', zh('徐大椿', '서대춘', 3, 16, '#1d3f73'))}
  <path d="M88 30v132q0 28 28 28h168q28 0 28-28V30" fill="none" stroke="#6b3c1d" stroke-width="9"/><path d="M246 14v28" stroke="#6b3c1d" stroke-dasharray="3 5" stroke-width="2"/></svg>`;
})();
const GAMES3 = [
  ['a', '학설 맞고', '맞고', '화투의 한 달이 학설 하나입니다. 물건 · 이름 · 원문 · 책 넉 장을 이어 먹고, 두꺼비 영감과 고 · 스톱을 겨룹니다. 학설 스물여섯에서 골라 나옵니다.', () => { const a = K.db.a; return a.n ? `${a.n}판 · ${a.win || 0}번 이김 · 엽전 ${a.coin}냥` : '아직 안 해 봄'; }],
  ['b', '글도깨비의 밤', '오브라 딘 호의 귀환', '불이 나 명패가 모두 탔습니다. 멈춘 세 순간을 둘러보고, 누가 누구인지 밝혀 명부를 채웁니다. 셋을 맞힐 때마다 도장이 찍힙니다. 명문 학설 열하나만 나옵니다.', () => { const n = Object.keys(K.db.b.done || {}); return n.length ? `푼 단: ${n.map(t => K.TIER[t].name).join(' · ')}` : '아직 안 해 봄'; }],
  ['c', '환약 단지', '수박게임', '단지에 환약을 떨어뜨립니다. 같은 학설끼리 닿으면 붙어서 커지고, 넷이 다 모이면 터지며 약장 서랍 하나가 채워집니다. 서랍은 스물여섯입니다.', () => { const c = K.db.c; return c.best ? `최고 ${c.best}점 · 약장 ${Object.keys(c.box || {}).length} / 26` : '아직 안 해 봄'; }]];
function home() {
  K.shut();
  const cards = GAMES3.map(([k, n, of, p, st]) => {
    const rec = K.db.tier[k] || 1, ts = [1, 2, 3, 4].map(t => `<button data-act="play" data-g="${k}" data-tier="${t}" data-k="${k}${t}" class="${t === rec ? 'rec' : ''}">${K.TIER[t].name}</button>`).join('');
    return `<article class="gc g${k.toUpperCase()}"><div class="art">${ART[k]}</div><div class="bd"><span class="of">본뜬 놀이: ${of}</span><h2>${n}</h2><p>${p}</p><span class="st">${st()}</span><div class="tiers">${ts}</div></div></article>`;
  }).join('');
  $('#home').innerHTML = `<div class="hm"><div class="hmh"><h1>${rb('命門', '명문')}${rb('心包', '심포')}${rb('三焦', '삼초')}</h1><p>시제품 셋입니다. 하나씩 해 보고 키울 것만 고르면 됩니다. 한 놀이에서 익힌 학설은 다른 놀이에도 이어집니다.</p><button class="btn" data-act="book" data-k="book">학설첩 펴 보기</button></div>
  <div class="g3">${cards}</div><div class="tl">${K.TIER.slice(1).map(t => `<div><b>${t.name}</b>${t.say}</div>`).join('')}</div>
  <p class="fn">처음 보는 학설과 지난번에 틀린 학설은 어느 단에서나 그림이 붙어서 나옵니다. 원문과 독음은 어느 단에서도 가리지 않습니다. <button class="mini lt" data-act="sound" data-k="sound">${K.db.sound ? '소리 켬' : '소리 끔'}</button> <button class="mini lt" data-act="dual" data-k="dual" hidden>듀얼센스 끔</button></p><p class="fn" id="dualNote" hidden></p></div>`;
  show('home');
}
function book(b) {
  const at = b && b.dataset && b.dataset.t || 'sb', T = [['sb', '心包', '심포'], ['sc', '三焦', '삼초'], ['mm', '命門', '명문']];
  const tabs = T.map(([t, h, k]) => `<button class="btn${t === at ? ' on' : ''}" data-act="book" data-t="${t}" data-k="bk-${t}">${rb(h, k)}<small>${K.claims.filter(c => c.t === t).length}</small></button>`).join('');
  K.open('book', `<div class="bar"><h2>학설첩</h2><span class="sp"></span>${tabs}<button class="btn" data-act="close" data-k="x">닫기</button></div><div class="grid2">${K.claims.filter(c => c.t === at).map(c => K.sheet(c.id, { cls: 'sm' })).join('')}</div>`, { cls: 'wide' });
}
Object.assign(K.act, {
  home, book, close: () => { const f = K.ov.close; if (f) f(); },
  play: b => { const g = b.dataset.g, t = +b.dataset.tier; JU.play('wood'); JU.feel('press'); ({ a: K.A, b: K.B, c: K.C })[g].start(t); },
  sound: () => { K.db.sound = !K.db.sound; JU.muted = !K.db.sound; K.save(); $$('[data-act="sound"]').forEach(e => { e.textContent = K.db.sound ? '소리 켬' : '소리 끔'; }); JU.play('wood'); },
  dual: () => DS.go(),
});
JU.muted = !K.db.sound;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ov').hidden && K.ov.close) K.ov.close(); });
const PADG = () => { const g = ({ gA: K.A, gB: K.B, gC: K.C })[K.now]; return g && g.pad ? g.pad : null; };
PD.init({
  root: () => !$('#ov').hidden ? $('#ovBody') : K.now === 'gC' && K.C.playing() ? null : $('#' + (K.now || 'home')),
  ctx: () => !$('#ov').hidden ? 'o' + K.ov.id : PADG() ? PADG().ctx() : K.now || 'home',
  pick: (ls, ctx, pt) => !$('#ov').hidden ? ls.find(e => e.classList.contains('big')) || ls[0] : K.now === 'home' ? ls.find(e => e.classList.contains('rec')) || ls[0] : (PADG() && PADG().pick(ls, ctx, pt)) || ls[0] || null,
  zone: el => $('#ov').hidden && PADG() && PADG().zone ? PADG().zone(el) : '',
  scroll: () => !$('#ov').hidden ? $('#ovBody') : K.now === 'home' ? $('#home') : null,
  back: () => !$('#ov').hidden ? K.ov.close || (() => {}) : K.now === 'home' ? null : (PADG() && PADG().back && PADG().back()) || home,
  on: {
    x: () => { const g = PADG(); if ($('#ov').hidden && g && g.on && g.on.x) g.on.x(); },
    y: () => { const g = PADG(); if ($('#ov').hidden && g && g.on && g.on.y) g.on.y(); },
    l: () => { const g = PADG(); if ($('#ov').hidden && g && g.on && g.on.l) g.on.l(); },
    r: () => { const g = PADG(); if ($('#ov').hidden && g && g.on && g.on.r) g.on.r(); },
    plus: () => { if ($('#ov').hidden) book(); else if (K.ov.id === 'book') K.ov.close(); },
    minus: () => {},
  },
  swap: () => false, note: () => {}, move: () => { JU.play('tick', { g: .05, f: JU.note(8) }); JU.feel('tick'); }, any: () => JU.unlock(),
});
home();
// 듀얼센스 떨림판. 이 틀 없이 떨림을 보내면 떨림판이 쉰 것을 적어 두지 못해, 같은 사이트의 다른 게임까지 떨림이 멎는다
DS.init({ audio: () => JU.A && JU.A.ctx });
