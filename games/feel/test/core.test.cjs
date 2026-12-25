// 진동 시연판 검사(화면 없이): 떨림을 그려 내는 틀(kit/grain.js), 함께 쓰는 악보(kit/feel.js)와 게임마다의 악보(<게임>/src/feel.js), 차림표(src/scores.js).   node test/core.test.cjs
const vm = require('vm'), fs = require('fs'), path = require('path');
const K = path.resolve(__dirname, '../../kit'), S = path.resolve(__dirname, '../src'), rd = p => fs.readFileSync(p, 'utf8');
let n = 0; const bad = []; const ok = (c, msg) => { n++; if (!c) { bad.push(msg); console.log('  ✗ ' + msg); } };
const game = f => rd(path.resolve(__dirname, '../..', f)), box = { console, performance, setTimeout, clearTimeout, Math, innerWidth: 1000, JU: { note: i => 200 + i * 20, SFX: {} } }; box.globalThis = box.window = box; vm.createContext(box);
vm.runInContext([rd(K + '/grain.js'), rd(K + '/feel.js'), rd(K + '/weather.js'), game('maek/pulses.js')].join('\n'), box); const GR = box.GR;
// build.py 가 묶는 것과 같은 꼴로 게임마다의 악보를 모은다
const own = (g, back = 'JU.FEEL') => `(JU => {\n${game(g + '/src/feel.js')}\nreturn ${back}; })({ FEEL: {} })`, OWN = ['munjigi', 'jinbeop', 'guri', 'hwalja'];
const T = vm.runInContext(['const NEW = { kit: GR.FEEL };', ...OWN.map(g => `NEW.${g} = ${own(g)};`), `NEW.hwatu = ${own('hwatu', 'FEEL')};`, `const [SKY, ROLL] = ${own('mulle', '(NEW.mulle = JU.FEEL, [SKY, ROLL])')};`, `const [SHU, PHASE] = ${own('mulgil', '(NEW.mulgil = JU.FEEL, [SHU, PHASE])')};`, rd(S + '/scores.js'), rd(S + '/alike.js'), ';({ NEW, OHENG, YUKGI, MAEK, EV, GAMES, ALIKE, SKY, SHU, PHASE, RAINS: GR.RAINS })'].join('\n'), box);
const max = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0), sum = a => a.reduce((m, v) => m + v * v, 0);

// ---------- 획을 푸는 셈 ----------
const G = o => [GR.grains(0, 1000, Object.assign({ n: 40, a: .5, wild: 0, jit: 0 }, o))], ts = (s, seed) => GR.expand(s, seed).hits.map(h => h.t);
ok(JSON.stringify(GR.expand(G({ wild: 1, jit: 1 }), 5)) === JSON.stringify(GR.expand(G({ wild: 1, jit: 1 }), 5)), '같은 씨는 같은 알갱이');
ok(JSON.stringify(ts(G({ jit: 1 }), 5)) !== JSON.stringify(ts(G({ jit: 1 }), 6)), '씨가 다르면 다른 알갱이');
{ const g = t => [t[1] - t[0], t[t.length - 1] - t[t.length - 2]]; const [a, b] = g(ts(G({ pace: 2 }))), [c, d] = g(ts(G({ pace: .5 }))), [e, f] = g(ts(G({}))); ok(b > a * 3 && c > d * 3 && Math.abs(e - f) < 1, `pace: 2 는 뒤로 갈수록 뜸하고 .5 는 잦다 ${[a, b, c, d].map(Math.round)}`); }
ok(ts(G({ jit: 1 }), 9).every((t, i, a) => !i || t >= a[i - 1]) && ts(G({ jit: 1 }), 9).every(t => t >= 0 && t <= 1000), '알갱이는 때 차례로, 길이 안에');
ok(GR.expand(G({ pan: 'wander' })).hits.some(h => h.pan < -.4) && GR.expand(G({ pan: 'wander' })).hits.some(h => h.pan > .4), 'wander 는 두 손에 흩어진다');
ok([['up', .9, .2], ['down', .1, .8], ['bell', .5, .05]].every(([e, hi, lo]) => GR.env(e, hi) > GR.env(e, lo) + .3) && GR.env([[0, 0], [.5, 1], [1, 0]], .25) === .5 && GR.env('flat', .5) === 1 && GR.env('flat', 1.2) === 0, '세기 변화의 꼴');

// ---------- 비와 손 ----------
{ const R = (id, o, d = 900) => GR.rain(id, d, o), J = JSON.stringify; ok(T.RAINS.length === 5 && T.RAINS.every(r => J(R(r.id, { seed: 4 })) === J(R(r.id, { seed: 4 })) && J(R(r.id, { seed: 4 })) !== J(R(r.id, { seed: 5 }))), '비 다섯: 같은 씨는 같은 비, 씨가 다르면 다른 비');
  ok(T.RAINS.every(r => R(r.id, { seed: 4 }).every((s, i, a) => s.t >= 0 && s.t <= 1000 && s.a > 0 && s.a <= 1 && (!i || s.t >= a[i - 1].t))), '비는 길이 안에, 때 차례로'); ok(R('shower', { g: 2 }).length > R('shower', {}).length * 1.6 && Math.max(...R('drizzle', { k: 2 }).map(s => s.a)) > Math.max(...R('drizzle', {}).map(s => s.a)) * 1.5, 'g 는 잦기, k 는 세기');
  const wt = l => l.reduce((a, s) => a + s.a * s.lo, 0) / l.reduce((a, s) => a + s.a, 0), H = id => R(id, { g: 3, seed: 8 }, 2000).filter(s => s.k === 'hit'); ok(wt(H('drizzle')) < .12 && wt(H('tree')) > .4 && H('hail').some(s => s.snap > .5) && H('drizzle').every(s => !s.snap), '이슬비는 가볍고 나무 밑은 굵고 우박은 딱딱하다'); { const e = R('eaves', {}, 3000).filter(s => s.a > .4), pans = new Set(e.map(s => s.pan)); ok(pans.size === 5, '낙숫물은 다섯 줄기 ' + pans.size); }
  const up = R('shower', { env: 'up', seed: 2 }).filter(s => s.k === 'hit'), pow = (l, a, z) => l.filter(s => s.t >= a && s.t < z).reduce((x, s) => x + s.a, 0); ok(pow(up, 600, 900) > pow(up, 0, 300) * 3, 'env 로 몰려오는 비'); }
{ const el = (left, width = 100) => ({ getBoundingClientRect: () => ({ left, width }) }), near = (a, b) => Math.abs(a - b) < 1e-9; ok(near(GR.sideOf(0), -.6) && near(GR.sideOf(1000), .6) && near(GR.sideOf(500), 0) && near(GR.sideOf(el(0)), -.6) && near(GR.sideOf(el(900), .9), .9) && near(GR.sideOf(el(450)), 0) && GR.sideOf(el(0, 0)) === 0 && GR.sideOf(null) === 0, '화면의 왼쪽은 왼손, 오른쪽은 오른손, 가운데와 안 보이는 것은 두 손');
  const s0 = GR.FEEL.stamp, was = JSON.stringify(s0), e = s => { const w = GR.wave(GR.toward(s0, s), 3000, 7); return sum(w.L) / sum(w.R); }; ok(e(-.6) > 3 && e(.6) < 1 / 3 && e(0) === 1 && JSON.stringify(s0) === was, '한쪽으로 기울이면 그 손이 더 세고, 악보는 그대로다'); const m = s => { const q = GR.motor(GR.toward([GR.hit(0, .6, { lo: .5 })], s), 7); return max(q.h) / max(q.w); }; ok(m(-.9) > 1.3 && m(.9) < .8, '모터 둘인 컨트롤러에서도 왼쪽 일은 왼쪽 모터로 기운다'); }

// ---------- 물결 ----------
const all = []; for (const g in T.NEW) for (const k in T.NEW[g]) all.push([`${g}.${k}`, T.NEW[g][k]]); T.OHENG.concat(T.YUKGI).forEach(e => all.push([e.k, e.score])); T.RAINS.forEach(r => all.push([r.name, GR.rain(r.id, 1200)])); Object.keys(T.MAEK).forEach(h => all.push([h, T.MAEK[h].b]));
{ const L = GR.wave([GR.hit(0, 1, { pan: -1, d: 20 })], 3000), R = GR.wave([GR.hit(0, 1, { pan: 1, d: 20 })], 3000), M = GR.wave([GR.hit(0, 1, { d: 20 })], 3000); ok(max(L.L) > .4 && max(L.R) === 0 && max(R.R) > .4 && max(R.L) === 0 && max(M.L) === max(M.R), '왼쪽은 왼손에만, 오른쪽은 오른손에만'); }
{ const zc = s => { const w = GR.wave(s, 3000).L; let c = 0; for (let i = 1; i < 900; i++) if (w[i - 1] < 0 !== w[i] < 0) c++; return c / .6; }; const lo = zc([GR.hum(0, 400, { a: .5, lo: 1, env: 'flat' })]), hi = zc([GR.hum(0, 400, { a: .5, lo: 0, env: 'flat' })]); ok(lo > 50 && lo < 75 && hi > 260 && hi < 330, `묵직한 결 62Hz · 가벼운 결 300Hz (${lo.toFixed(0)}, ${hi.toFixed(0)})`); }
{ const w = GR.wave([GR.hum(0, 1000, { a: .8, lo: .5, env: 'flat', beat: 5, depth: 1 })], 3000).L, e = []; for (let i = 0; i < 1000; i += 10) e.push(max(w.slice(i * 3, i * 3 + 45))); let dips = 0; for (let i = 1; i < e.length - 1; i++) if (e[i] < .12 && e[i] <= e[i - 1] && e[i] < e[i + 1]) dips++; ok(dips >= 4 && dips <= 6, 'beat 5 는 1초에 다섯 번 일렁인다 ' + dips); }
let waveBad = [], motorBad = [];
for (const [name, s] of all) {
  const w = GR.wave(s, 3000, 7), m = GR.motor(s, 7), p = Math.max(max(w.L), max(w.R)), q = Math.max(max(m.w), max(m.h));
  if (!(p > .1 && p <= 1) || [...w.L, ...w.R].some(v => !Number.isFinite(v)) || w.dur > 3200) waveBad.push(`${name} ${p.toFixed(2)} ${Math.round(w.dur)}`);
  if (!(q > .1 && q <= 1) || [...m.w, ...m.h].some(v => !(v >= 0 && v <= 1)) || m.n * GR.S > 3200) motorBad.push(`${name} ${q.toFixed(2)} ${m.n * GR.S}`);
  const l = Math.max(max(w.L.slice(-9)), max(w.R.slice(-9))); if (l > .05) waveBad.push(`${name} 끝이 뚝 끊긴다 ${l.toFixed(2)}`);
}
ok(!waveBad.length, `물결 ${all.length}가지: 크기 · 길이 · 끝맺음 ${waveBad.join(' / ')}`); ok(!motorBad.length, `모터 ${all.length}가지: 0 ~ 1 사이 · 길이 ${motorBad.join(' / ')}`);

// ---------- 모터 둘 ----------
{ const h = GR.motor([GR.hit(0, 1, { lo: 1 })]), l = GR.motor([GR.hit(0, 1, { lo: 0 })]), c = GR.motor([GR.hit(0, 1, { lo: .5 })]); ok(max(h.h) > .9 && max(h.w) < .05 && max(l.w) > .9 && max(l.h) < .05 && Math.abs(max(c.w) - max(c.h)) < .1, '묵직한 것은 묵직한 모터, 가벼운 것은 가벼운 모터'); }
{ const a = GR.motor([GR.hit(0, .8, { lo: .5, pan: -1 })]), b = GR.motor([GR.hit(0, .8, { lo: .5, pan: 1 })]); ok(max(a.h) > max(a.w) && max(b.w) > max(b.h), '왼손은 묵직한 쪽으로, 오른손은 가벼운 쪽으로 기운다'); }
{ const on = m => m.w.filter((v, i) => v > .02 || m.h[i] > .02).length, big = GR.hit(0, .9, { d: 5, lo: .3 }), rest = o => GR.grains(4, 100, Object.assign({ n: 24, a: .1, d: 5, lo: .3, wild: 0, jit: 0 }, o)), alone = on(GR.motor([big])), late = on(GR.motor([big, GR.grains(260, 100, { n: 24, a: .1, d: 5, lo: .3, wild: 0, jit: 0 })]));
  ok(on(GR.motor([big, rest()])) === alone, '센 떨림 바로 뒤의 여린 알은 모터로 보내지 않는다'); ok(on(GR.motor([big, rest({ a: .9 })])) > alone + 3 && late > alone + 1, '센 알과, 잦아든 뒤의 여린 알은 보낸다');
  const far = [GR.hit(0, .9, { d: 5 }), GR.hit(50, .2, { d: 5 })]; ok(max(GR.motor(far).w.slice(3)) > max(GR.motor([far[0]]).w.slice(3)) + .05, '따로 적은 부딪침은 약해도 보낸다'); }
{ const st = [[0, 40, .5, 0], [60, 40, 0, .7]], m = GR.motorSteps(st); ok(m.n === 7 && Math.abs(m.w[0] - .5) < 1e-6 && m.w[3] === 0 && m.h[3] === 0 && Math.abs(m.h[4] - .7) < 1e-6, '옛 표는 네모 토막 그대로'); const w = GR.waveSteps(st, 3000); ok(max(w.L) > .2 && w.L === w.R, '옛 표의 물결은 두 손이 같다'); }

// ---------- 듀얼센스 블루투스 꾸러미 ----------
ok(GR.crc(Buffer.from('123456789')) === 0xcbf43926, 'CRC32 셈');
{ const s = new Int8Array(64).map((_, i) => i % 2 ? -5 : 9), p = GR.packet(s, 200), head = Buffer.concat([Buffer.from([0xA2, 0x32]), Buffer.from(p.slice(0, 137))]), c = GR.crc(head); ok(p.length === 141 && p[1] === 0x91 && p[2] === 7 && p[9] === 200 && p[10] === 0x92 && p[11] === 64 && new Int8Array(p.buffer, 12, 64).every((v, i) => v === s[i]) && (p[137] | p[138] << 8 | p[139] << 16 | p[140] << 24) >>> 0 === c, '0x32 보고의 꼴과 끝자리 셈'); }

// ---------- 악보와 이름 ----------
{ const miss = []; for (const g in T.NEW) for (const k in T.NEW[g]) if (!T.EV[g] || !T.EV[g][k]) miss.push(g + '.' + k); for (const g in T.EV) for (const k in T.EV[g]) if (!T.NEW[g][k]) miss.push('악보 없음 ' + g + '.' + k); ok(!miss.length, '떨림마다 이름과 소리가 있다 ' + miss); }
{ const names = {}; const dup = []; for (const g of T.GAMES) { const its = Object.keys(T.NEW[g.id] || {}).map(k => T.EV[g.id][k][0]).concat(g.use.map(k => T.EV.kit[k][0])); its.forEach((x, i) => { if (its.indexOf(x) !== i) dup.push(g.name + ' ' + x); }); names[g.id] = its.length; } ok(!dup.length, '한 게임 안에 같은 이름이 없다 ' + dup); }
{ const lost = []; for (const g of T.GAMES) { if (g.pulses) { g.pulses.forEach(h => T.MAEK[h] || lost.push(h)); continue; } g.use.forEach(k => T.NEW.kit[k] || lost.push(g.id + ' kit.' + k)); g.play.forEach(([at, k], i) => { if (!(T.NEW[g.id] && T.NEW[g.id][k]) && !g.use.includes(k)) lost.push(g.id + ' 장면 ' + k); if (i && at < g.play[i - 1][0]) lost.push(g.id + ' 차례 ' + k); }); } ok(!lost.length, '한 장면은 그 게임이 정말 쓰는 떨림으로만, 때 차례로 ' + lost); }
// 게임의 코드가 부르는 떨림의 이름이 시연판에 빠짐없이 있나
{ const lost = [], extra = []; let seen = 0; for (const g of T.GAMES) { if (g.pulses) continue; const src = game(g.id + '/src/app.js'), called = new Set(), known = new Set([...Object.keys(T.NEW[g.id] || {}), ...Object.keys(T.NEW.kit)]);
  for (const m of src.matchAll(/\bfeel(?:\(([^;]*?)\)|: ([^,}]*))/g)) for (const q of (m[1] || m[2] || '').matchAll(/'([A-Za-z]\w*)'/g)) if (known.has(q[1])) called.add(q[1]);
  if (/JU\.bang\(/.test(src)) called.add('stamp'); if (/JU\.count\(/.test(src)) called.add('tick'); if (/\bstream\(/.test(src)) for (let i = 0; i < 5; i++) for (const k of ['shu', 'pond']) called.add(k + i); if (/sky: u =>/.test(src)) for (let i = 0; i < 6; i++) called.add('sky' + i); for (const c of called) { seen++; if (!(T.NEW[g.id] && T.NEW[g.id][c]) && !g.use.includes(c)) lost.push(g.id + ' ' + c); }
  for (const u of g.use) if (!called.has(u)) extra.push(g.id + ' ' + u); }
  { const none = []; let calls = 0; for (const g of T.GAMES) { if (g.pulses) continue; const src = rd(path.resolve(__dirname, `../../${g.id}/src/app.js`)).replace(/^\s*\/\/.*$/gm, ''), known = new Set([...Object.keys(T.NEW[g.id] || {}), ...(g.id === 'hwatu' ? [] : Object.keys(T.NEW.kit))]); for (const m of src.matchAll(/(?<!function )\bfeel\(((?:[^(),]|\([^()]*\))*)/g)) for (const q of m[1].matchAll(/([=!]==? *)?'([^']*)'( *[=!]==?)?/g)) if (!q[1] && !q[3]) { calls++; if (!known.has(q[2])) none.push(g.id + ' ' + q[2]); } } ok(calls > 180 && !none.length, `게임이 부르는 이름은 모두 있다(${calls}곳): 없는 것 ` + none); }
  ok(!lost.length, `게임 코드가 부르는 떨림 ${seen}가지가 모두 시연판에 있다 ` + lost); ok(!extra.length, '안 쓰는 떨림을 넣지 않았다 ' + extra); }
// 원문과 독음: 글자 수가 맞고 독음은 한글
{ const H = s => Array.from(s).filter(c => /[\u3400-\u9fff\uf900-\ufaff]/.test(c)).length, R = s => Array.from(s).filter(c => /[가-힣]/.test(c)).length, off = []; for (const e of T.OHENG.concat(T.YUKGI)) for (const [a, b] of [[e.h, e.k], [e.q, e.qk], [e.w || '', e.wk || '']]) if (H(a) !== R(b)) off.push(a); for (const h in T.MAEK) if (H(T.MAEK[h].q) !== R(T.MAEK[h].qk)) off.push(h + ' ' + T.MAEK[h].q); ok(!off.length && Object.keys(T.MAEK).length === 28, '원문과 독음의 글자 수가 같다 ' + off); }
// Noto Serif KR 은 KS X 1001 의 한자만 있다: 거기에 없는 글자는 Noto Serif TC 를 부르는 줄에 들어 있어야 한다
{ const kr = new TextDecoder('euc-kr'), has = new Set(); for (let a = 0xCA; a <= 0xFD; a++) for (let b = 0xA1; b <= 0xFE; b++) has.add(kr.decode(new Uint8Array([a, b])).normalize('NFC'));
  const page = rd(S + '/index.tpl.html'), extra = decodeURIComponent((page.match(/text=([%0-9A-F]+)/) || [])[1] || ''), bare = s => s.replace(/<!--.*?-->/gs, '').replace(/^\s*\/\/[^\n]*/gm, '');
  const all = new Set(Array.from([page, ...['app', 'scores', 'umbrella', 'alike'].map(f => rd(`${S}/${f}.js`)), game('maek/pulses.js')].map(bare).join('')).filter(c => /\p{Script=Han}/u.test(c))), miss = [...all].filter(c => !has.has(c.normalize('NFC')) && !extra.includes(c));
  ok(all.size > 120 && has.has('脈') && !miss.length, '드문 한자의 글꼴을 따로 받는다: 빠진 글자 ' + miss.join('')); }
// 틀린 일에는 「딱」이 없다(묵직하고 둔하다)
{ const wrong = [['kit', 'deny'], ['kit', 'wrong'], ['kit', 'stampBad'], ['kit', 'lose'], ['guri', 'nope'], ['mulgil', 'nope'], ['hwatu', 'wrong'], ['hwatu', 'lose'], ['hwalja', 'dark'], ['jinbeop', 'dark']]; ok(wrong.every(([g, k]) => T.NEW[g][k].every(s => !s.snap) && (m => sum(m.h) > sum(m.w) * 2)(GR.motor(T.NEW[g][k]))), '틀린 일은 딱 없이 묵직한 모터로'); }
// 補 는 서서히 차고, 瀉 는 먼저 치고 천천히 빠진다
{ const c = m => { let a = 0, b = 0; for (let i = 0; i < m.n; i++) { const v = m.w[i] + m.h[i]; a += v * i; b += v; } return a / b / m.n; }; const bu = c(GR.motor(T.NEW.jinbeop.bu)), xi = c(GR.motor(T.NEW.jinbeop.xi)); ok(bu > .6 && xi < .45, `보는 뒤가 무겁고 사는 앞이 무겁다 ${bu.toFixed(2)} ${xi.toFixed(2)}`); }

// 묶어 둔 쪽들이 지금 악보로 묶였나: 게임을 고치고 시연판을 다시 묶지 않으면 여기서 걸린다
{ const old = []; for (const f of ['feel/index.html', 'feel/dist/index.html']) { if (!fs.existsSync(path.resolve(__dirname, '../..', f))) continue; const page = game(f); for (const q of ['kit/grain.js', 'kit/feel.js', 'kit/dual.js', 'kit/weather.js', 'maek/pulses.js', ...[...OWN, 'hwatu', 'mulle', 'mulgil'].map(g => g + '/src/feel.js')]) if (!page.includes(game(q).trim())) old.push(`${f} ← ${q}`); }
  for (const g of T.GAMES) if (!g.pulses) for (const f of [g.id + '/index.html', g.id + '/dist/index.html']) { if (!fs.existsSync(path.resolve(__dirname, '../..', f))) continue; const page = game(f); for (const q of ['kit/grain.js', 'kit/feel.js', 'kit/dual.js', ...(g.id === 'hwatu' ? [] : ['kit/juice.js']), ...(T.NEW[g.id] ? [g.id + '/src/feel.js'] : [])]) if (!page.includes(game(q).trim())) old.push(`${f} ← ${q}`); }
  ok(!old.length, '다시 묶어야 할 쪽 ' + old); }

console.log(`${n - bad.length}/${n} 통과`); process.exit(bad.length ? 1 : 0);
