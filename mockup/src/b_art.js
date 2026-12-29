/* 글도깨비의 밤 — 그림: 도깨비 열하나 · 차림 다섯 · 등 뒤에서 본 몸 꼴의 서고 */
'use strict';
const BA = {};
// 얼굴 열하나. 이름을 모르는 동안 부를 별명이 생김새 그대로다
BA.FACE = [
  { n: '푸른 외뿔', s: '#7fb0d3', d: '#2f5876', r: '#7a4a3a', horn: 1, eye: 'dot', mo: 'smile' },
  { n: '붉은 긴 수염', s: '#d9735a', d: '#7e2f1e', r: '#3f5a6e', horn: 2, eye: 'dot', mo: 'flat', be: 'long' },
  { n: '초록 외눈', s: '#8fbb78', d: '#3c5f2b', r: '#6d4a72', horn: 2, eye: 'one', mo: 'smile' },
  { n: '노란 덧니', s: '#e8c661', d: '#81611a', r: '#4d6a4a', horn: 2, eye: 'dot', mo: 'fang' },
  { n: '보라 짙은 눈썹', s: '#a992cf', d: '#54407c', r: '#8a6b34', horn: 1, eye: 'brow', mo: 'flat' },
  { n: '잿빛 안대', s: '#b3b6b8', d: '#55585b', r: '#7d3b36', horn: 2, eye: 'patch', mo: 'smile' },
  { n: '분홍 볼연지', s: '#f0b5b8', d: '#96545a', r: '#46627a', horn: 2, eye: 'sleep', mo: 'o', ch: 1 },
  { n: '밤빛 큰 코', s: '#b98660', d: '#5f3c22', r: '#586b3c', horn: 1, eye: 'dot', mo: 'smile', no: 1 },
  { n: '하늘 점박이', s: '#a8dcd9', d: '#3f7a78', r: '#8c4b5c', horn: 2, eye: 'wide', mo: 'fang', sp: 1 },
  { n: '주황 콧수염', s: '#eda15a', d: '#8a4d14', r: '#4b4f7c', horn: 2, eye: 'dot', mo: 'none', be: 'stache' },
  { n: '흰 세모눈', s: '#ece6da', d: '#847a68', r: '#5b4a3c', horn: 1, eye: 'tri', mo: 'flat', be: 'goat' },
];
const EYE = {
  dot: '<circle cx="40" cy="54" r="3.4"/><circle cx="60" cy="54" r="3.4"/>',
  one: '<circle cx="50" cy="52" r="9" fill="#fff" stroke="#241c17" stroke-width="2"/><circle cx="50" cy="52" r="4"/>',
  brow: '<circle cx="40" cy="56" r="3"/><circle cx="60" cy="56" r="3"/><path d="M31 47l16 4M69 47l-16 4" stroke="#241c17" stroke-width="5" stroke-linecap="round"/>',
  patch: '<circle cx="60" cy="54" r="3.4"/><path d="M26 44l48 6" stroke="#241c17" stroke-width="2.4"/><ellipse cx="40" cy="54" rx="8.5" ry="7.5"/>',
  sleep: '<path d="M34 54c3 4 9 4 12 0M54 54c3 4 9 4 12 0" fill="none" stroke="#241c17" stroke-width="2.6" stroke-linecap="round"/>',
  wide: '<circle cx="39" cy="53" r="7.5" fill="#fff" stroke="#241c17" stroke-width="2"/><circle cx="61" cy="53" r="7.5" fill="#fff" stroke="#241c17" stroke-width="2"/><circle cx="40" cy="54" r="3"/><circle cx="60" cy="54" r="3"/>',
  tri: '<path d="M33 50l14 6-13 3zM67 50l-14 6 13 3z"/>',
};
const MOUTH = {
  smile: '<path d="M42 68c4 5 12 5 16 0" fill="none" stroke="#241c17" stroke-width="2.6" stroke-linecap="round"/>',
  flat: '<path d="M43 69h14" stroke="#241c17" stroke-width="2.8" stroke-linecap="round"/>', o: '<ellipse cx="50" cy="69" rx="3.6" ry="4.4" fill="#8c2f2f"/>', none: '',
  fang: '<path d="M40 66h20c-2 8-18 8-20 0z" fill="#8c2f2f" stroke="#241c17" stroke-width="1.6"/><path d="M43 66l2.6 6 2.6-6zM52 66l2.6 6 2.6-6z" fill="#fff" stroke="#241c17" stroke-width="1"/>',
};
const BEARD = { long: d => `<path d="M34 66c2 30 10 44 16 48 6-4 14-18 16-48-5 9-27 9-32 0z" fill="#f3eee4" stroke="${d}" stroke-width="1.8"/><path d="M50 84v24M43 82l3 18M57 82l-3 18" stroke="${d}" stroke-width="1.2" fill="none"/>`, goat: d => `<path d="M44 74c0 12 3 20 6 24 3-4 6-12 6-24-3 3-9 3-12 0z" fill="#8a7f6e" stroke="${d}" stroke-width="1.6"/>`, stache: () => '<path d="M50 65c-6-5-17-3-21 5 8 1 16 0 21-3 5 3 13 4 21 3-4-8-15-10-21-5z" fill="#3a2414"/>' };
const HATS = {
  mask: '<path d="M27 30c8-7 38-7 46 0l1 32c-6 9-16 13-24 13s-18-4-24-13z" fill="#f7f2e4" stroke="#8f8672" stroke-width="2"/><circle cx="40" cy="52" r="4.6" fill="#241c17"/><circle cx="60" cy="52" r="4.6" fill="#241c17"/><path d="M44 65h12" stroke="#8f8672" stroke-width="2.2"/><path d="M46.500 37c0-7 9-7 9 0 0 4-4.500 4-4.500 7" fill="none" stroke="#b7322a" stroke-width="2.6" stroke-linecap="round"/><path d="M26 40c-7 0-11 3-13 8M74 40c7 0 11 3 13 8" stroke="#8f8672" stroke-width="2" fill="none"/>',
  du: '<path d="M22 44c0-26 12-34 28-34s28 8 28 34c-14-8-42-8-56 0z" fill="#8c6a43" stroke="#432c13" stroke-width="2"/><path d="M22 44c14-8 42-8 56 0l1 6c-16-8-42-8-58 0z" fill="#b08a5c" stroke="#432c13" stroke-width="1.8"/><path d="M77 40l17 8-6 4 4 9-17-13z" fill="#8c6a43" stroke="#432c13" stroke-width="1.8" stroke-linejoin="round"/>',
  bang: '<path d="M27 40l-5-32h56l-5 32c-12-6-34-6-46 0z" fill="#3b4256" stroke="#151a27" stroke-width="2"/><path d="M50 8v29M22 8l28 8 28-8" stroke="#151a27" stroke-width="1.5" fill="none"/><path d="M26 34c13-6 35-6 48 0l-1 7c-12-6-34-6-46 0z" fill="#59617a" stroke="#151a27" stroke-width="1.5"/>',
  qing: '<path d="M18 40c4-22 20-28 32-28s28 6 32 28c-16-7-48-7-64 0z" fill="#c23a2b" stroke="#5e1710" stroke-width="2"/><path d="M50 12l-14 24M50 12l-5 23M50 12l5 23M50 12l14 24" stroke="#7d1f18" stroke-width="1.5"/><path d="M15 41c18-9 52-9 70 0 2 6-1 9-3 9-18-8-46-8-64 0-2 0-5-3-3-9z" fill="#262a33" stroke="#0c0e13" stroke-width="1.8"/><circle cx="50" cy="9" r="4.500" fill="#e8b84a" stroke="#6f4d10" stroke-width="1.5"/>',
  gat: '<ellipse cx="50" cy="38" rx="48" ry="10" fill="#17161a" stroke="#000" stroke-width="1.5" opacity=".94"/><path d="M33 37l3-29c8-3 20-3 28 0l3 29c-9 4-25 4-34 0z" fill="#232128" stroke="#000" stroke-width="1.6"/><path d="M28 44c2 22 12 36 22 38 10-2 20-16 22-38" fill="none" stroke="#e8b84a" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round"/>',
};
// 도깨비 하나(100 × 150 칸). o.arm 'up' 만세 · 'wide' 벌림 · o.turn 고개 돌림
BA.gob = function (f, hat, o = {}) {
  const F = BA.FACE[f], x = o.turn ? 7 : 0, mask = hat === 'mask';
  const arm = o.arm === 'hug' ? `<path d="M28 96C-20 82-80 70-122 78l-3 13c50-6 100 4 150 24zM72 96c48-14 108-26 150-18l3 13c-50-6-100 4-150 24z" fill="${F.r}" stroke="#1a1411" stroke-width="2.200"/><circle cx="-128" cy="85" r="8" fill="${F.s}" stroke="${F.d}" stroke-width="2"/><circle cx="228" cy="85" r="8" fill="${F.s}" stroke="${F.d}" stroke-width="2"/>`
    : o.arm === 'grab' ? `<path d="M28 98c-10 10-14 24-12 38l12 2c0-12 4-20 10-26z" fill="${F.r}" stroke="#1a1411" stroke-width="2"/><path d="M72 98c14-8 26-10 38-10v12c-14 2-24 6-34 14z" fill="${F.r}" stroke="#1a1411" stroke-width="2"/><g transform="translate(104 66)"><rect x="0" y="0" width="15" height="58" rx="2" fill="#d5a24a" stroke="#5a3f0e" stroke-width="2"/><path d="M0 18h15M0 38h15" stroke="#5a3f0e" stroke-width="2"/></g><circle cx="112" cy="93" r="6.500" fill="${F.s}" stroke="${F.d}" stroke-width="1.8"/>`
    : o.arm === 'up' ? `<path d="M29 100C16 88 10 74 8 58l10-3c4 14 12 26 22 34zM71 100c13-12 19-26 21-42l-10-3c-4 14-12 26-22 34z" fill="${F.r}" stroke="#1a1411" stroke-width="2"/><circle cx="12" cy="52" r="6" fill="${F.s}" stroke="${F.d}" stroke-width="1.8"/><circle cx="88" cy="52" r="6" fill="${F.s}" stroke="${F.d}" stroke-width="1.8"/>`
      : `<path d="M28 98c-10 10-14 24-12 38l12 2c0-12 4-20 10-26zM72 98c10 10 14 24 12 38l-12 2c0-12-4-20-10-26z" fill="${F.r}" stroke="#1a1411" stroke-width="2"/>`;
  const horns = F.horn === 1 ? '<path d="M45 30l5-24 5 24z" fill="#f1e3bd" stroke="#8a6b2c" stroke-width="1.6"/>' : '<path d="M25 38L12 18l22 12zM75 38l13-20-22 12z" fill="#f1e3bd" stroke="#8a6b2c" stroke-width="1.6"/>';
  return `<g class="g0"><path d="M22 148c0-36 8-56 28-56s28 20 28 56z" fill="${F.r}" stroke="#1a1411" stroke-width="2.2"/><path d="M38 93l12 18 12-18" fill="#f4ecd8" stroke="#1a1411" stroke-width="1.8"/>${arm}
  <g transform="translate(${x} 0)">${horns}<path d="M22 56l-9-6 3 14zM78 56l9-6-3 14z" fill="${F.s}" stroke="${F.d}" stroke-width="1.8"/><ellipse cx="50" cy="56" rx="28" ry="27" fill="${F.s}" stroke="${F.d}" stroke-width="2"/>
  ${mask ? '' : `<g fill="#241c17">${EYE[F.eye]}</g>${F.ch ? '<circle cx="33" cy="64" r="5" fill="#e4707a" opacity=".7"/><circle cx="67" cy="64" r="5" fill="#e4707a" opacity=".7"/>' : ''}${F.sp ? '<g fill="#3f7a78" opacity=".6"><circle cx="30" cy="62" r="2.500"/><circle cx="35" cy="70" r="2"/><circle cx="70" cy="66" r="2.600"/><circle cx="50" cy="44" r="2"/></g>' : ''}${F.no ? `<ellipse cx="50" cy="61" rx="6.500" ry="5" fill="${F.d}" opacity=".65"/>` : `<path d="M50 57v5" stroke="${F.d}" stroke-width="2.200" stroke-linecap="round"/>`}`}
  ${F.be ? BEARD[F.be](F.d) : ''}${mask ? '' : MOUTH[F.mo]}${HATS[hat]}</g></g>`;
};
BA.port = (f, hat, o = {}) => `<svg class="gp ${o.cls || ''}" viewBox="-4 -4 108 ${o.full ? 156 : 96}" aria-hidden="true">${BA.gob(f, hat, o)}${o.ic ? `<g transform="translate(56 100) scale(.95)">${IC[o.ic]}</g>` : ''}</svg>`;

// 서고: 등 뒤에서 본 몸. 그래서 왼쪽 항아리가 左, 오른쪽 항아리가 右 다
const KID = '<path d="M-52 -84C-10 -112 62 -96 74 -26 84 34 62 92 10 96 -34 98 -58 74 -40 44 -26 20 -30 4 -48 -14 -70 -36 -76 -68 -52 -84z"/>';
const books = (x, y, w, seed) => { let s = '', at = x; const r = K.rng(seed), col = ['#8c4a3a', '#5e6f4d', '#3f5f7a', '#9a7a3c', '#6b4a6e', '#7a5a44']; while (at < x + w) { const bw = 9 + r() * 11, bh = 34 + r() * 16; s += `<rect x="${at.toFixed(1)}" y="${(y - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${col[Math.floor(r() * 6)]}" stroke="#1a1310" stroke-width="1.2"/>`; at += bw + 1; } return s + `<path d="M${x - 6} ${y}h${w + 14}" stroke="#1a1310" stroke-width="7"/><path d="M${x - 6} ${y - 1}h${w + 14}" stroke="#7a5433" stroke-width="4"/>`; };
let roomNo = 0;
BA.room = function (sc) {
  const no = ++roomNo;      // 감춘 화면의 같은 이름을 가리키면 색이 사라진다: 그릴 때마다 새 이름
  const fire = sc === 2, calm = sc === 3, glow = sc === 1 ? '#ffce7a' : fire ? '#ff9a4a' : '#8fb0dc';
  const spine = Array.from({ length: 11 }, (_, i) => `<rect x="${486 - (i % 2)}" y="${248 + i * 22}" width="30" height="16" rx="6" fill="${i === 6 ? '#e8b84a' : '#c9b596'}" stroke="#3a2a1c" stroke-width="1.6"/>`).join('');
  const lamp = (a, b, c, tf) => `<g transform="${tf}"><path d="M-16 0h32l-6-10h-20z" fill="${a}" stroke="${c}" stroke-width="2"/><path d="M0-10v-16" stroke="${c}" stroke-width="4"/><path d="M-15-26h30l-5 9h-20z" fill="${b}" stroke="${c}" stroke-width="2"/>`;
  return `<defs><radialGradient id="gl${no}" cx="500" cy="${calm ? 60 : 460}" r="${fire ? 540 : 500}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${glow}" stop-opacity="${calm ? .34 : fire ? .56 : .44}"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
  <linearGradient id="wd${no}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4130"/><stop offset="1" stop-color="#33241b"/></linearGradient></defs>
  <rect width="1000" height="650" fill="#17131c"/>
  <path d="M500 8c58 0 92 38 92 84l190 36c112 30 150 88 150 170v306H68V298c0-82 38-140 150-170l190-36c0-46 34-84 92-84z" fill="url(#wd${no})" stroke="#8b6843" stroke-width="7"/>
  <g stroke="#241912" stroke-width="1.6" opacity=".55"><path d="M72 372h856M68 488h864M120 190h760"/><path d="M210 132v240M790 132v240"/></g>
  ${books(150, 232, 210, 11)}${books(640, 232, 210, 23)}${books(98, 312, 84, 31)}${books(828, 312, 78, 47)}
  ${spine}
  <g><path d="M500 172c-36-27-51-43-51-65 0-23 36-29 51-6 15-23 51-17 51 6 0 22-15 38-51 65z" transform="translate(0 22)" fill="#ff7a4a" stroke="#7d2a14" stroke-width="3"/><circle cx="500" cy="136" r="22" fill="#ffe2a0" opacity=".85"/><path d="M500 44v44" stroke="#241912" stroke-width="3"/>
  <path d="M424 106c10-44 142-44 152 0 14 44 2 88-22 112-16 14-92 14-108 0-24-24-36-68-22-112z" fill="#f2d9d0" opacity=".3" stroke="#f7e8e0" stroke-width="2.500"/><path d="M446 86c-8 44 0 90 14 138M554 86c8 44 0 90-14 138M476 76c-2 50 0 98 6 152M524 76c2 50 0 98-6 152" stroke="#f7e8e0" stroke-width="1.400" fill="none" opacity=".5"/></g>
  <g transform="translate(268 388)"><g fill="#3f7a88" stroke="#16323a" stroke-width="4">${KID}</g><path d="M-30-40c20-10 60-10 84 4M-26 60c24 14 58 10 74-8" stroke="#9fd2dc" stroke-width="4" fill="none" opacity=".6"/><circle cx="14" cy="-30" r="27" fill="#f4ecd8" stroke="#16323a" stroke-width="3"/><text x="14" y="-23" text-anchor="middle" class="zh">左</text><text x="14" y="-8" text-anchor="middle" class="ko">좌</text></g>
  <g transform="translate(732 388)"><g transform="scale(-1 1)"><g fill="#a5493a" stroke="#4a1a12" stroke-width="4">${KID}</g><path d="M-30-40c20-10 60-10 84 4M-26 60c24 14 58 10 74-8" stroke="#f0b49a" stroke-width="4" fill="none" opacity=".6"/></g><circle cx="-14" cy="-30" r="27" fill="#f4ecd8" stroke="#4a1a12" stroke-width="3"/><text x="-14" y="-23" text-anchor="middle" class="zh">右</text><text x="-14" y="-8" text-anchor="middle" class="ko">우</text></g>
  <g transform="translate(500 604)"><path d="M-62 0v-52c0-40 124-40 124 0V0z" fill="#1a1216" stroke="#b08a5c" stroke-width="6"/><path d="M-56-2v-48l26 9v39zM56-2v-48l-26 9v39z" fill="#7d4a2a" stroke="#2a180e" stroke-width="2"/><circle cx="0" cy="-34" r="22" fill="#f4ecd8" stroke="#5e3a22" stroke-width="3"/><text x="0" y="-29" text-anchor="middle" class="zh s">胞</text><text x="0" y="-16" text-anchor="middle" class="ko">포</text></g>
  ${sc === 1 ? lamp('#b08a3c', '#d8b45c', '#3a2a10', 'translate(500 520)') + '<path d="M0-54c10 13 10 20 0 26-10-6-10-13 0-26z" fill="#ffd36a" stroke="#d9762a" stroke-width="2"/></g>' : ''}
  ${fire ? '<g transform="translate(500 512)">' + lamp('#b08a3c', '#d8b45c', '#3a2a10', 'translate(-14 0) rotate(-70)') + '</g><path d="M4 8c-30-24-12-50 4-80 7 20 18 25 23 43 9-9 9-18 7-29 25 29 25 56-5 68z" fill="#ff8a2e" stroke="#b3390e" stroke-width="2.500"/><path d="M14 4c-14-14-5-28 5-44 5 14 14 21 11 35-2 7-9 11-16 9z" fill="#ffdf7a"/></g>' : ''}
  ${calm ? '<g transform="translate(500 520)">' + lamp('#8a7038', '#a88b48', '#2a1e0c', 'rotate(-70)') + '</g><path d="M8-14c-10-22 14-28 4-52M24-12c-8-16 10-24 2-44" stroke="#cfd6e2" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/></g>' : ''}
  <rect width="1000" height="650" fill="url(#gl${no})" pointer-events="none"/>`;
};
// 도깨비가 선 자리(발끝의 x · y). 둘째 순간은 학설이 정하고, 첫째 · 셋째는 둘러앉은 자리에 섞어 앉힌다
BA.RUN = { nan: [742, 606, .8], wan: [852, 512, .8], yi: [770, 296, .74], ubak: [500, 432, .84, 'hug'], hwal: [640, 298, .74, 'up'], jo: [418, 530, .72], son: [584, 530, .72, 'grab'], jang: [392, 616, .8], go: [612, 616, .8], gyu: [404, 236, .76, 'up'], seo: [172, 612, .84] };
// 둘러앉은 자리: 가운데(등잔)를 비우고 앞줄 · 뒷줄
BA.ring = n => { const back = Math.floor(n / 2), front = n - back, k = n <= 6 ? 1.06 : n <= 9 ? .92 : .84, out = [];
  const row = (m, y, s, x0, x1) => { const l = Math.ceil(m / 2), r = m - l, w = (x1 - x0) / 2 - 62; for (let i = 0; i < l; i++) out.push([x0 + w * (i + .5) / l, y, s]); for (let i = 0; i < r; i++) out.push([x1 - w + w * (i + .5) / r, y, s]); };
  row(back, 484, k * .9, 110, 890); row(front, 616, k, 80, 920); return out; };
