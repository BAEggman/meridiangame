/* 신호탑 — 그림. 카드 · 적 · 길의 표지를 모두 여기서 SVG 로 그린다(밖에서 가져온 그림 없음).
   카드 그림은 biology2 덱 그림의 물건을 따른다: 지게꾼 = G 단백질 · 금 고리 = cAMP · A자 텐트 = PKA · 피자 = PIP₂ · 닭 = DAG · 자갈 = Ca²⁺ … */
(function (root) {
  'use strict';
  const K = '#2a2030';      // 먹선
  const g = (body, o) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="${K}" stroke-width="${(o && o.w) || 2.6}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
  const txt = (s, x, y, size, fill, o) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" text-anchor="middle" fill="${fill || K}" stroke="${(o && o.halo) || 'none'}" stroke-width="${(o && o.hw) || 0}" paint-order="stroke" font-family="Jua,'Noto Sans KR',sans-serif">${s}</text>`;
  // ── 되풀이 쓰는 꼴
  const ring = (c, cut, bold) => `<circle cx="32" cy="33" r="17" stroke="${K}" stroke-width="${bold ? 15 : 12}"/><circle cx="32" cy="33" r="17" stroke="${c}" stroke-width="${bold ? 10 : 7}"/><path d="M22 22a15 15 0 0 1 10-4" stroke="#fff" stroke-width="2.4" opacity=".8"/>` + (cut ? `<path d="M26 4L40 62" stroke="#1f2b3a" stroke-width="11"/><path d="M24 8l6-2M36 56l6-2" stroke="#fff" stroke-width="2"/>` : '');
  const porter = (ch, col, extra) => `<path d="M14 58L28 12M50 58L36 12M18 44h28M22 30h20" stroke="#8a5a2b" stroke-width="5"/><path d="M14 58L28 12M50 58L36 12M18 44h28M22 30h20" stroke="#d9a05b" stroke-width="2"/><circle cx="32" cy="14" r="8" fill="#f6d3b0"/><rect x="21" y="26" width="22" height="20" rx="4" fill="${col}"/>${txt(ch, 32, 42, 17, '#fff')}${extra || ''}`;
  const chip = `<rect x="45" y="6" width="13" height="13" rx="2.5" fill="#5d6470" transform="rotate(14 51 12)"/>`;
  const key = (c, x, y, s) => `<g transform="translate(${x || 0} ${y || 0}) scale(${s || 1})"><circle cx="16" cy="16" r="9" fill="${c}"/><circle cx="16" cy="16" r="3" fill="#fff8"/><path d="M24 20l22 22M38 34l6-6M44 40l5-5" stroke-width="5.6"/><path d="M24 20l22 22M38 34l6-6M44 40l5-5" stroke="${c}" stroke-width="2.6"/></g>`;
  const casta = (label, open) => `<path d="M32 ${open ? 30 : 32}C14 ${open ? 4 : 14} 4 ${open ? 22 : 30} 12 ${open ? 34 : 38}Q22 ${open ? 40 : 40} 32 ${open ? 30 : 32}Z" fill="#b5532e"/><path d="M32 ${open ? 34 : 33}C50 ${open ? 60 : 52} 60 ${open ? 42 : 36} 52 ${open ? 30 : 28}Q42 ${open ? 24 : 26} 32 ${open ? 34 : 33}Z" fill="#8f3d20"/><circle cx="32" cy="32" r="3.2" fill="#f2c04d"/>${label ? `<circle cx="50" cy="14" r="10" fill="#fff"/>${txt(label, 50, 19.5, 15)}` : ''}`;
  const grape = n => `<path d="M32 6v10M32 10q8-6 14-2" stroke="#4d7a2b" stroke-width="3.4"/>${[[24, 22], [40, 22], [32, 22], [28, 33], [36, 33], [32, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.4" fill="#7b4bb0"/>`).join('')}<circle cx="47" cy="47" r="11" fill="#fff"/>${txt(n, 47, 53, 17)}<circle cx="47" cy="34" r="3.6" fill="#f2c04d"/>`;
  const pizza = hole => `<path d="M8 14Q32 2 56 14L32 58Z" fill="#f4c35a"/><path d="M8 14Q32 2 56 14" stroke="#b8713c" stroke-width="6"/>${hole ? [[24, 24], [40, 24], [32, 38]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="#1f2b3a"/>`).join('') : [[25, 24], [39, 26], [32, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#d9483b"/>`).join('')}`;
  const pebble = pts => pts.map(([x, y, r, c]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .78}" fill="${c || '#aab3bd'}"/>`).join('');
  const badge = (t, c, sz) => `<rect x="6" y="16" width="52" height="32" rx="12" fill="${c}"/>${txt(t, 32, 39, sz || 17, '#fff')}`;
  const man = (c, x) => `<circle cx="${x}" cy="17" r="8" fill="#f6d3b0"/><path d="M${x - 12} 56V38q0-10 12-10t12 10v18Z" fill="${c}"/><path d="M${x} 28l-3 6 3 14 3-14Z" fill="#d9483b"/>`;

  const A = {
    // 신호
    epi: `<path d="M16 22h32v30q-16 8-32 0Z" fill="#3f7fb3"/><ellipse cx="32" cy="22" rx="16" ry="6" fill="#1f2b3a"/><path d="M16 34q16 8 32 0M16 44q16 8 32 0"/><ellipse cx="42" cy="9" rx="13" ry="4.6" fill="#6aa5d6" transform="rotate(-24 42 9)"/><path d="M24 14l-4-7M31 12V4M38 15l3-4" stroke="#f2c04d"/>`,
    sig: `<circle cx="28" cy="18" r="10" fill="#f6d3b0"/><path d="M10 58V44q0-14 18-14t18 14v14Z" fill="#b8713c"/><path d="M52 20l2.6 5.6 6 .8-4.4 4.2 1 6-5.2-2.9-5.2 2.9 1-6-4.4-4.2 6-.8Z" fill="#f2c04d"/>`,
    light: `<circle cx="32" cy="32" r="12" fill="#ffd95a"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6" stroke="#f2a53a" stroke-width="4"/>`,
    arg: badge('Arg', '#6c8f4e'), ach: badge('ACh', '#4a86d8'), fasl: badge('FasL', '#3a9b8f', 15), nos: badge('NOS', '#7a6a9c'),
    gf: `<path d="M32 58V30" stroke="#4d7a2b" stroke-width="5"/><path d="M32 34C18 34 12 24 12 14 24 14 32 20 32 34Z" fill="#7cc04e"/><path d="M32 28C44 28 52 20 52 8 40 8 32 14 32 28Z" fill="#9bd66a"/><path d="M20 58h24" stroke="#8a5a2b" stroke-width="6"/>`,
    ster: `<path d="M32 6C18 26 14 34 14 42a18 18 0 0 0 36 0c0-8-4-16-18-36Z" fill="#f2c04d"/><circle cx="26" cy="40" r="3" fill="${K}"/><circle cx="38" cy="40" r="3" fill="${K}"/><path d="M26 49q6 4 12 0"/><path d="M22 28q2-6 6-10" stroke="#fff" stroke-width="2.4"/>`,
    dna: `<path d="M18 6C18 22 46 22 46 34M46 6C46 22 18 22 18 34M18 40c0 6 8 8 10 14M46 40c0 6-8 8-10 14" stroke-width="4.4"/><path d="M22 12h20M24 28h16" stroke="#d9483b"/><path d="M28 36l8 6M36 36l-8 6" stroke="#d9483b" stroke-width="4"/>`,
    sgn: `<path d="M8 40C16 20 26 52 34 32S50 20 56 30" stroke="#b98a5c" stroke-width="9"/><path d="M8 40C16 20 26 52 34 32S50 20 56 30" stroke="#f1d2ad" stroke-width="4.4"/><circle cx="56" cy="29" r="1.6" fill="${K}"/>${txt('!', 20, 20, 20, '#d9483b')}`,
    // 수용체
    gpcr: `<rect x="2" y="24" width="60" height="16" rx="3" fill="#c9b18a"/><path d="M6 12C10 52 14 52 18 32S22 12 26 32 30 52 34 32 38 12 42 32 46 52 50 32 54 12 58 20" stroke="${K}" stroke-width="7.6"/><path d="M6 12C10 52 14 52 18 32S22 12 26 32 30 52 34 32 38 12 42 32 46 52 50 32 54 12 58 20" stroke="#4fa35a" stroke-width="3.8"/><circle cx="6" cy="11" r="4" fill="#4fa35a"/>`,
    rho: `<path d="M12 40a22 22 0 0 1 40 0Z" fill="#cfd8e2" transform="rotate(-24 32 40)"/><path d="M32 40V58M22 58h20" stroke-width="4"/><path d="M52 4L38 24" stroke="#ffd95a" stroke-width="5"/><circle cx="34" cy="30" r="3.4" fill="#f2a53a"/>`,
    nachr: `<rect x="14" y="6" width="36" height="52" rx="5" fill="#4a86d8"/><rect x="20" y="12" width="24" height="18" rx="2" fill="#dff1ff"/><rect x="24" y="15" width="5" height="12" rx="2" fill="#f08a7b"/><rect x="34" y="15" width="5" height="12" rx="2" fill="#8fd0a8"/><rect x="22" y="42" width="20" height="9" rx="2" fill="#1f2b3a"/><circle cx="44" cy="35" r="2.2" fill="#ffd95a"/>`,
    machr: `<path d="M8 32a24 20 0 0 1 48 0Z" fill="#d9483b"/><path d="M24 32h16v20q-8 6-16 0Z" fill="#fff3d8"/><circle cx="22" cy="22" r="4" fill="#fff"/><circle cx="38" cy="18" r="4.6" fill="#fff"/><circle cx="46" cy="27" r="3" fill="#fff"/>`,
    rtk: `<rect x="2" y="6" width="60" height="10" rx="3" fill="#c9b18a"/>${man('#3d5266', 32)}`,
    icr: `<rect x="14" y="8" width="36" height="50" rx="3" fill="#8a94a3"/><path d="M14 24h36M14 41h36"/><path d="M27 16h10M27 33h10M27 49h10" stroke-width="3.6"/><path d="M52 6C46 14 46 20 52 22S58 14 52 6Z" fill="#f2c04d" stroke-width="2"/>`,
    fas: `<rect x="10" y="12" width="44" height="44" rx="5" fill="#8fe0cf" transform="rotate(-8 32 34)"/><path d="M24 40q8-14 18-12-2 12-18 12ZM22 22l4 4M26 22l-4 4M40 44l4 4M44 44l-4 4" stroke-width="2.2"/><path d="M48 10q8 0 8 8" stroke="#fff" stroke-width="3"/>`,
    // G 단백질
    gs: porter('s', '#d9483b', chip), gi: porter('i', '#4a6fa5', `<circle cx="51" cy="13" r="8" fill="#d9483b"/><path d="M46 13h10" stroke="#fff" stroke-width="3.4"/>`), gq: porter('q', '#c9871f', chip), gt: porter('t', '#3a9b8f', `<path d="M40 58q10-8 20 0" stroke-width="3.4"/><path d="M40 58h20" stroke="#d9483b" stroke-width="3"/>`),
    ras: `<ellipse cx="30" cy="38" rx="18" ry="12" fill="#9aa3ad"/><circle cx="46" cy="28" r="9" fill="#9aa3ad"/><circle cx="48" cy="18" r="5" fill="#f2b6b6"/><circle cx="49" cy="27" r="1.8" fill="${K}"/><path d="M12 40Q2 44 6 54" stroke="#f2b6b6" stroke-width="3"/><path d="M22 50v6M36 50v6"/>` + `<rect x="6" y="8" width="13" height="13" rx="2.5" fill="#5d6470" transform="rotate(-12 12 14)"/>`,
    // 효소
    ac: `<rect x="8" y="30" width="48" height="26" rx="4" fill="#7d8792"/><rect x="18" y="8" width="28" height="16" rx="3" fill="#5d6470"/><path d="M32 24v8" stroke-width="6"/><circle cx="14" cy="18" r="6.4" fill="#f2c04d"/><circle cx="46" cy="44" r="6.6" stroke="${K}" stroke-width="6.5"/><circle cx="46" cy="44" r="6.6" stroke="#f2c04d" stroke-width="3"/><path d="M16 44h14" stroke-width="3"/>`,
    plc: `<path d="M44 12A22 22 0 1 0 44 52" stroke="${K}" stroke-width="11"/><path d="M44 12A22 22 0 1 0 44 52" stroke="#cfd8e2" stroke-width="6"/><path d="M40 32h20" stroke="#8a5a2b" stroke-width="6"/><circle cx="32" cy="32" r="3.4" fill="#5d6470"/>`,
    pde: `<path d="M14 10L44 46M50 10L20 46" stroke-width="6.5"/><path d="M14 10L44 46M50 10L20 46" stroke="#cfd8e2" stroke-width="3"/><circle cx="17" cy="51" r="7" stroke="${K}" stroke-width="6"/><circle cx="47" cy="51" r="7" stroke="${K}" stroke-width="6"/><circle cx="17" cy="51" r="7" stroke="#d9483b" stroke-width="2.6"/><circle cx="47" cy="51" r="7" stroke="#d9483b" stroke-width="2.6"/>`,
    gc: `<rect x="8" y="30" width="48" height="26" rx="4" fill="#6b7480"/><rect x="18" y="8" width="28" height="16" rx="3" fill="#4d5560"/><path d="M32 24v8" stroke-width="6"/><circle cx="46" cy="44" r="6.6" stroke="${K}" stroke-width="7.5"/><circle cx="46" cy="44" r="6.6" stroke="#9aa3ad" stroke-width="4"/><path d="M16 44h14" stroke-width="3"/>`,
    c8: casta('8', false), c9: casta('9', false), c3: casta('3', true), ced3: casta('∴', true),
    // 2차 전령 · 퍼지는 것
    camp: ring('#f2c04d'), cgmp: ring('#9aa3ad', false, true), cgdn: ring('#9aa3ad', true, true),
    ip3: pizza(true) + `<path d="M6 30q-6-8 2-12M58 30q6-8-2-12" stroke="#6aa5d6" stroke-width="3"/>`,
    dag: pizza(false) + `<ellipse cx="32" cy="24" rx="13" ry="10" fill="#fff"/><circle cx="43" cy="14" r="6.4" fill="#fff"/><path d="M48 14l6 2-6 2Z" fill="#f2a53a"/><path d="M41 8q2-5 5 0" stroke="#d9483b" stroke-width="3"/><circle cx="44" cy="13" r="1.2" fill="${K}"/>`,
    ca: pebble([[18, 44, 10], [36, 48, 11, '#8f99a5'], [48, 36, 8], [26, 28, 8, '#bcc4cc'], [40, 22, 6]]) + txt('Ca²⁺', 22, 16, 12, '#fff', { halo: K, hw: 3 }),
    cytc: pebble([[18, 42, 8, '#c22f3d'], [34, 48, 8, '#d9483b'], [48, 38, 7, '#c22f3d'], [28, 28, 7, '#e06a5c'], [42, 22, 6, '#c22f3d']]) + txt('c', 14, 20, 20, '#fff', { halo: K, hw: 3 }),
    no: `<path d="M6 42q26 12 52 0l-6 12H12Z" fill="#b8713c"/><circle cx="30" cy="18" r="7" fill="#f6d3b0"/><path d="M30 25v14M30 30l14-4"/><path d="M52 8L26 50" stroke="#8a5a2b" stroke-width="4"/><ellipse cx="24" cy="53" rx="5" ry="3" fill="#8a5a2b" transform="rotate(-58 24 53)"/>`,
    // 인산화효소
    pka: `<path d="M32 8L8 56h48Z" fill="#f0883a"/><path d="M32 30l-9 26h18Z" fill="#7a3f17"/><path d="M32 8V2" stroke-width="3"/>${key('#f2c04d', 34, 0, .55)}`,
    pkc: `<path d="M46 14A20 20 0 1 0 46 50" stroke="${K}" stroke-width="9"/><path d="M46 14A20 20 0 1 0 46 50" stroke="#f2c04d" stroke-width="4.4"/><circle cx="48" cy="12" r="7" fill="#f2c04d"/><path d="M46 50h8v6M40 54v6" stroke-width="4"/>`,
    camk: `<rect x="4" y="40" width="34" height="8" rx="4" fill="#b8713c"/>${pebble([[10, 38, 3.6], [18, 38, 3.6], [26, 38, 3.6], [34, 38, 3.6]])}${key('#f2c04d', 22, 2, .8)}`,
    mapk: `<path d="M6 14l16-6 18 6 18-6v40l-18 6-18-6-16 6Z" fill="#f3e3b3"/><path d="M22 8v40M40 14v40" stroke-width="1.8"/><path d="M12 38q10-14 18-4t20-12" stroke="#d9483b" stroke-dasharray="3 5"/>${key('#f2c04d', 26, 22, .6)}`,
    py: `${man('#3d5266', 22)}<circle cx="46" cy="38" r="13" fill="#fff"/>${key('#d9483b', 35, 27, .42)}${txt('P', 52, 30, 12, '#d9483b')}`,
    // 중계 · 통로 · 그 밖
    cam: `<ellipse cx="32" cy="44" rx="26" ry="9" fill="#b8713c"/>${pebble([[16, 41, 5], [27, 39, 5], [38, 39, 5], [48, 41, 5]])}<circle cx="32" cy="16" r="9" fill="#f6d3b0"/><path d="M27 15q2 2 4 0M33 15q2 2 4 0M29 21q3 2 6 0" stroke-width="1.8"/><path d="M23 12q9-10 18 0" stroke="#e8e8e8" stroke-width="3.4"/>`,
    dimer: man('#3d5266', 20) + man('#4f6a84', 44) + `<path d="M32 22v36" stroke-width="2" stroke-dasharray="3 4"/>`,
    relay: `<rect x="24" y="6" width="16" height="28" rx="8" fill="#5d6470"/><path d="M16 26a16 16 0 0 0 32 0M32 42v12M22 56h20" stroke-width="3.4"/><path d="M28 14h8M28 20h8" stroke="#cfd8e2" stroke-width="2"/>`,
    tf: `<rect x="8" y="22" width="48" height="34" rx="3" fill="#8a94a3"/><rect x="14" y="10" width="26" height="22" rx="2" fill="#fff3d8"/><path d="M19 17h16M19 23h12" stroke-width="2"/><path d="M26 40h12" stroke-width="4"/>`,
    apaf: `${[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * Math.PI * 2 / 7 - Math.PI / 2, x = 32 + Math.cos(a) * 22, y = 32 + Math.sin(a) * 22; return `<path d="M32 32L${x.toFixed(1)} ${y.toFixed(1)}" stroke-width="4.6"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="#d9483b"/>`; }).join('')}<circle cx="32" cy="32" r="7" fill="#f2c04d"/>`,
    bax: `<path d="M6 30h26v24H6Z" fill="#b8713c"/><path d="M6 30l6-10h26l-6 10M32 30l6-10v22l-6 12"/><path d="M40 24q10-14 18 0 2 14-9 30-11-16-9-30Z" fill="#9bd66a"/><ellipse cx="49" cy="34" rx="4" ry="6" fill="#1f2b3a"/>`,
    ced9: `<path d="M2 26h60v12H2Z" fill="#7a5230"/><rect x="22" y="20" width="22" height="24" rx="3" fill="#f2c04d"/><rect x="27" y="25" width="12" height="14" rx="1" fill="#7a5230"/><path d="M33 32h14" stroke-width="3.4"/><path d="M50 12l6-6M54 18l8-2" stroke="#fff" stroke-width="2.4"/>`,
    ced4: `<rect x="12" y="10" width="40" height="46" rx="5" fill="#fff3d8" transform="rotate(6 32 33)"/>${[[24, 24], [40, 26], [22, 40], [38, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${K}"/>`).join('')}`,
    er: `<rect x="8" y="22" width="48" height="34" rx="3" fill="#c79a5c"/><path d="M8 34h48M32 22v34" stroke="#7a5230" stroke-width="2"/><path d="M18 22v-8M32 22v-8M46 22v-8" stroke-width="7"/><path d="M18 22v-8M32 22v-8M46 22v-8" stroke="#e8c48a" stroke-width="3"/>${pebble([[56, 52, 4], [60, 58, 3]])}`,
    pip2: pizza(false),
    nac: `<rect x="12" y="6" width="40" height="52" rx="3" fill="#7a5230"/><rect x="18" y="12" width="28" height="18" rx="2" fill="#5a3b20"/><rect x="18" y="36" width="28" height="16" rx="2" fill="#5a3b20"/><circle cx="44" cy="33" r="3" fill="#f2c04d"/><path d="M4 20l10 26M14 20L4 46" stroke="#d9483b" stroke-width="4"/>`,
    nain: `${[[14, 10, -14], [34, 22, 10], [20, 38, -6]].map(([x, y, r]) => `<g transform="rotate(${r} ${x + 8} ${y + 10})"><rect x="${x}" y="${y}" width="16" height="22" rx="4" fill="#4a86d8"/><path d="M${x} ${y + 7}h16" stroke="#dff1ff" stroke-width="2"/></g>`).join('')}${txt('Na⁺', 48, 56, 13, '#fff', { halo: K, hw: 3 })}`,
    // 반응
    g1p: grape('1'), g6p: grape('6'),
    hyp: `<circle cx="32" cy="30" r="22" fill="#27344a"/><path d="M32 16v22M24 30l8 9 8-9" stroke="#9fc4ff" stroke-width="4.4"/><path d="M12 58h40" stroke="#9fc4ff" stroke-width="3"/>`,
    relax: `<path d="M2 26h14q16-16 32 0h14v12H48q-16 16-32 0H2Z" fill="#e8483b"/><path d="M22 32h20M26 27l-5 5 5 5M38 27l5 5-5 5" stroke="#fff" stroke-width="2.6"/>`,
    contract: `<path d="M8 50q0-22 14-22l4-16h12v14q14 2 16 14 2 12-10 14H14Q8 54 8 50Z" fill="#f6d3b0"/><path d="M26 28q10-4 14 8" stroke-width="2.4"/><path d="M50 8l4 6M56 16l6 2M44 6v6" stroke="#f2a53a" stroke-width="3"/>`,
    slow: `<path d="M32 56C6 38 8 14 22 12q7-1 10 8 3-9 10-8c14 2 16 26-10 44Z" fill="#e8483b"/><path d="M12 34h10l4-6 5 12 4-6h17" stroke="#fff" stroke-width="2.6"/>`,
    divide: `<circle cx="22" cy="32" r="17" fill="#8fd0a8"/><circle cx="42" cy="32" r="17" fill="#8fd0a8"/><circle cx="20" cy="32" r="6" fill="#3d7a5c"/><circle cx="44" cy="32" r="6" fill="#3d7a5c"/><path d="M32 12v40" stroke-dasharray="3 5"/>`,
    gene: `<path d="M14 6h26l10 10v42H14Z" fill="#fff"/><path d="M40 6v10h10"/><path d="M20 26c6-6 10 6 16 0s8 4 8 4M20 38c6-6 10 6 16 0s8 4 8 4" stroke="#4a86d8" stroke-width="2.6"/><path d="M20 50h18" stroke-width="2"/>`,
    death: pebble([[18, 22, 9, '#c9a0dc'], [42, 18, 7, '#b384cc'], [50, 38, 8, '#c9a0dc'], [28, 44, 11, '#b384cc'], [10, 44, 5, '#c9a0dc'], [40, 54, 4.6, '#c9a0dc']]) + `<path d="M22 20l3 3M25 20l-3 3M30 42l4 4M34 42l-4 4" stroke-width="2"/>`,
    // 보통 카드
    hit: `<path d="M14 28q0-10 9-10h20q9 0 9 10v10q0 12-14 12H26Q14 50 14 38Z" fill="#f6d3b0"/><path d="M24 18v12M33 18v12M42 18v12M14 34h38" stroke-width="2.2"/><path d="M4 12l8 6M4 26h7M8 46l6-4" stroke="#f2a53a" stroke-width="3.4"/>`,
    guard: `<path d="M32 6l22 8v16c0 14-9 22-22 28C19 52 10 44 10 30V14Z" fill="#6aa5d6"/><path d="M32 12v40" stroke="#dff1ff"/>`,
    atp: `<circle cx="32" cy="32" r="22" fill="#f2c04d"/><circle cx="32" cy="32" r="15" stroke="#b8862a"/>${txt('ATP', 32, 38, 15, '#7a5a12')}`,
    scaffold: `<rect x="4" y="34" width="56" height="10" rx="3" fill="#b8713c"/><path d="M12 44v12M52 44v12"/><circle cx="16" cy="24" r="7" fill="#f6d3b0"/><circle cx="32" cy="24" r="7" fill="#f6d3b0"/><circle cx="48" cy="24" r="7" fill="#f6d3b0"/>`,
    amplify: `<path d="M8 26v12l10 2 22 14V10L18 24Z" fill="#d9483b"/><path d="M46 22q6 10 0 20M52 14q12 18 0 36" stroke-width="3.4"/><path d="M14 40l4 14h8l-4-13" fill="#8a94a3"/>`,
    bcl2: `<ellipse cx="32" cy="14" rx="18" ry="6" fill="#c79a5c"/><path d="M14 14v38q18 10 36 0V14" fill="#c79a5c"/><path d="M14 28q18 10 36 0v10q-18 10-36 0Z" fill="#5a3b20"/><rect x="25" y="29" width="14" height="14" rx="2" fill="#f2c04d"/>`,
    cola: `<path d="M26 4h12v10q8 6 8 16v24q-14 8-28 0V30q0-10 8-16Z" fill="#5a2a1c"/><path d="M18 34q14 6 28 0v10q-14 6-28 0Z" fill="#d9483b"/><path d="M26 4h12" stroke="#cfd8e2" stroke-width="5"/><path d="M50 16l6-4M52 26h8M12 16l-6-4" stroke="#6aa5d6" stroke-width="3"/>`,
    thresh: `<path d="M6 46h52" stroke="#d9483b" stroke-width="3" stroke-dasharray="5 5"/><path d="M6 54q10 0 14-10t10-24q4-10 8 6t8 28h12" stroke="#4a86d8" stroke-width="4"/>`,
  };
  A.hit2 = A.hit + `<path d="M50 8l3 6 6 1-4 4 1 6-6-3" fill="#f2c04d" stroke-width="1.8"/>`; A.guard2 = A.guard + `<path d="M22 24l8 8 12-14" stroke="#fff" stroke-width="4"/>`;
  const card = id => g(A[id] || badge('?', '#888'));

  // ── 적. 100 × 100
  const eyes = (x, y, d, r) => `<circle cx="${x - d}" cy="${y}" r="${r || 6}" fill="#fff"/><circle cx="${x + d}" cy="${y}" r="${r || 6}" fill="#fff"/><circle cx="${x - d + 1.5}" cy="${y + 1}" r="${(r || 6) * .45}" fill="${K}"/><circle cx="${x + d + 1.5}" cy="${y + 1}" r="${(r || 6) * .45}" fill="${K}"/><path d="M${x - d - 7} ${y - 9}l12 4M${x + d + 7} ${y - 9}l-12 4" stroke-width="3"/>`;
  const big = body => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="${K}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
  const scissors = c => `<path d="M22 8L62 66M78 8L38 66" stroke-width="12"/><path d="M22 8L62 66M78 8L38 66" stroke="#dfe6ee" stroke-width="6"/><circle cx="30" cy="78" r="13" stroke="${K}" stroke-width="12"/><circle cx="70" cy="78" r="13" stroke="${K}" stroke-width="12"/><circle cx="30" cy="78" r="13" stroke="${c}" stroke-width="6"/><circle cx="70" cy="78" r="13" stroke="${c}" stroke-width="6"/><circle cx="50" cy="46" r="13" fill="#dfe6ee"/>${eyes(50, 45, 5.4, 4.2)}`;
  const E = {
    snip: scissors('#d9483b'),
    bigsnip: scissors('#8b2fc9') + `<path d="M36 26l6-12 8 9 8-9 6 12Z" fill="#f2c04d"/>`,
    idle: `<path d="M20 92L40 26M80 92L60 26M26 72h48M32 50h36" stroke="#8a5a2b" stroke-width="8"/><circle cx="50" cy="30" r="15" fill="#f6d3b0"/>${eyes(50, 29, 6, 4.4)}<path d="M30 92q0-34 20-34t20 34Z" fill="#6b7480"/><rect x="66" y="60" width="18" height="18" rx="3" fill="#5d6470" transform="rotate(18 75 69)"/><path d="M44 40q6-4 12 0" stroke-width="2.4"/>`,
    rub: `<rect x="22" y="14" width="56" height="74" rx="12" fill="#f5a6b8"/><path d="M22 58h56v18q0 12-12 12H34q-12 0-12-12Z" fill="#6aa5d6"/>${eyes(50, 38, 10, 7)}<path d="M40 52q10 6 20 0" stroke-width="2.6"/><path d="M78 30l14-8M80 42h14" stroke-width="3"/><circle cx="16" cy="70" r="6" fill="#f2c04d"/>`,
    pump: `<rect x="18" y="38" width="64" height="50" rx="10" fill="#5fa8a0"/><rect x="38" y="10" width="24" height="30" rx="5" fill="#3d7a74"/><path d="M50 10V2M38 4h24" stroke-width="5"/>${eyes(50, 58, 11, 7)}<path d="M82 60h12v-14" stroke-width="7"/><path d="M82 60h12v-14" stroke="#aab3bd" stroke-width="3"/><ellipse cx="94" cy="38" rx="5" ry="4" fill="#aab3bd"/><path d="M38 76q12 6 24 0" stroke-width="2.6"/>`,
    noise: `<path d="M14 60q-6-40 36-44 42 4 36 44l-6 28-10-10-10 12-10-12-10 12-10-12-10 10Z" fill="#7d7096"/>${eyes(50, 46, 12, 8)}<path d="M36 66l6-5 6 5 6-5 6 5 6-5" stroke-width="2.6"/><path d="M6 20l10 6-8 6 10 6M94 16l-10 6 8 6-10 6" stroke="#f2c04d" stroke-width="3"/>`,
    drop: `<circle cx="50" cy="26" r="15" fill="#f6d3b0"/>${eyes(50, 25, 6, 4.4)}<path d="M24 92V62q0-22 26-22t26 22v30Z" fill="#b8713c"/><path d="M24 64L8 40M76 64l16-24" stroke-width="9"/><path d="M24 64L8 40M76 64l16-24" stroke="#f6d3b0" stroke-width="4"/><path d="M45 36q5 3 10 0" stroke-width="2.4"/><path d="M30 6v10M50 2v8M70 6v10" stroke="#9fc4ff" stroke-width="3"/>`,
    bigpump: `<rect x="12" y="34" width="76" height="56" rx="12" fill="#3f8f86"/><rect x="34" y="10" width="32" height="26" rx="5" fill="#2a625c"/><path d="M36 4l5-2 9 8 9-8 5 2-4 10H40Z" fill="#f2c04d"/>${eyes(50, 56, 13, 8.5)}<path d="M88 56h8v-16M12 56H4v-16" stroke-width="7"/><path d="M34 78q16 8 32 0" stroke-width="3"/>`,
    editor: `<circle cx="50" cy="30" r="17" fill="#f6d3b0"/><path d="M31 26q19-26 38 0Z" fill="#3d5266"/><path d="M30 28q-4 10 2 14M70 28q4 10-2 14" stroke-width="5"/>${eyes(50, 31, 7, 4.6)}<path d="M22 94V66q0-20 28-20t28 20v28Z" fill="#8a8f5c"/><path d="M70 52L96 86M94 52L72 86" stroke-width="7"/><path d="M70 52L96 86M94 52L72 86" stroke="#dfe6ee" stroke-width="3"/><path d="M40 10l5-8 5 6 5-6 5 8Z" fill="#f2c04d"/>`,
    mutant: `<rect x="2" y="6" width="96" height="12" rx="3" fill="#c9b18a"/><circle cx="50" cy="36" r="16" fill="#c9e7b0"/>${eyes(50, 35, 7, 5)}<path d="M22 96V70q0-20 28-20t28 20v26Z" fill="#3d5266"/><path d="M50 52l-6 10 6 26 6-26Z" fill="#d9483b"/><path d="M40 8l5-8 5 6 5-6 5 8Z" fill="#f2c04d"/><path d="M14 40l8 8-6 6 8 8M86 40l-8 8 6 6-8 8" stroke="#f2c04d" stroke-width="3.4"/>`,
    tumor: `<path d="M50 8c26 0 42 18 42 42S78 94 50 94 8 76 8 50 24 8 50 8Z" fill="#c9a0dc"/><circle cx="72" cy="22" r="10" fill="#c9a0dc"/><circle cx="22" cy="78" r="9" fill="#c9a0dc"/>${eyes(50, 38, 13, 8.5)}<path d="M8 56h84v14H8Z" fill="#7a5230"/><rect x="39" y="50" width="22" height="26" rx="3" fill="#f2c04d"/><rect x="45" y="56" width="10" height="14" fill="#7a5230"/><path d="M38 6l6-6 6 5 6-5 6 6" fill="#f2c04d"/>`,
  };
  const foe = id => big(E[id] || E.noise);
  const me = big(`<path d="M50 12c24 0 38 16 38 38S74 90 50 90 12 72 12 50 26 12 50 12Z" fill="#ffe9c9"/><circle cx="50" cy="52" r="13" fill="#f2b56a" opacity=".55"/><path d="M20 44q30-44 60 0" stroke-width="5"/><rect x="12" y="42" width="12" height="18" rx="5" fill="#3d5266"/><rect x="76" y="42" width="12" height="18" rx="5" fill="#3d5266"/><path d="M18 60q2 14 18 14" stroke-width="3"/><circle cx="38" cy="74" r="4" fill="#3d5266"/><circle cx="40" cy="46" r="4" fill="${K}"/><circle cx="60" cy="46" r="4" fill="${K}"/><path d="M42 60q8 6 16 0" stroke-width="2.6"/>`);
  // ── 길의 표지 · 작은 표
  const I = {
    f: g(`<path d="M12 52L44 12l8 2 2 8L14 54ZM52 52L20 12l-8 2-2 8L50 54Z" fill="#dfe6ee"/><path d="M8 46l10 10M56 46L46 56" stroke-width="5"/>`),
    e: g(`<path d="M32 6C16 6 8 18 8 30c0 8 4 14 10 18v8h28v-8c6-4 10-10 10-18C56 18 48 6 32 6Z" fill="#f1ece0"/><circle cx="23" cy="30" r="6" fill="${K}"/><circle cx="41" cy="30" r="6" fill="${K}"/><path d="M26 48v8M32 48v8M38 48v8M30 40h4"/>`),
    r: g(`<path d="M32 6c2 12 16 16 16 30a16 16 0 0 1-32 0c0-8 6-10 6-18 6 2 8 8 8 8 2-6 0-12 2-20Z" fill="#f08a3a"/><path d="M32 34c0 6 6 6 6 12a6 6 0 0 1-12 0c0-4 4-6 6-12Z" fill="#ffd95a"/><path d="M12 58h40" stroke-width="5"/>`),
    t: g(`<path d="M8 28h48v26H8Z" fill="#b8713c"/><path d="M8 28q0-16 24-16t24 16Z" fill="#d9a05b"/><rect x="27" y="24" width="10" height="12" rx="2" fill="#f2c04d"/><path d="M8 28h48"/>`),
    b: g(`<path d="M8 50V20l12 12L32 12l12 20 12-12v30Z" fill="#f2c04d"/><path d="M8 56h48" stroke-width="5"/><circle cx="32" cy="38" r="4" fill="#d9483b"/>`),
    sword: g(`<path d="M10 54L46 10l8 0 0 8L16 58Z" fill="#dfe6ee"/><path d="M8 44l12 12" stroke-width="5"/>`),
    shield: g(A.guard), cut: g(A.pde), up: g(`<path d="M32 8l20 22H40v26H24V30H12Z" fill="#d9483b"/>`),
  };
  const relic = {
    grape: g(grape('').replace(/<circle cx="47" cy="47"[^>]*>|<text[^>]*><\/text>/g, '')), coin: g(A.atp), plank: g(A.scaffold), bell: g(`<path d="M32 8c-12 0-16 10-16 22v12l-6 8h44l-6-8V30C48 18 44 8 32 8Z" fill="#d9a441"/><circle cx="32" cy="54" r="5" fill="#8a5a2b"/><path d="M32 8V3"/>`), horn: g(A.amplify), chip: g(`<rect x="14" y="14" width="36" height="36" rx="6" fill="#5d6470" transform="rotate(10 32 32)"/>${txt('GTP', 32, 38, 13, '#fff')}`),
  };
  root.ART = { card, foe, me, icon: I, relic, has: id => !!A[id] };
})(typeof window !== 'undefined' ? window : globalThis);
