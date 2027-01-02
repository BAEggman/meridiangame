// 브라우저 없이 도는 화면 검사: node test/smoke.cjs
// 묶은 index.html 의 스크립트 셋(틀 · 규칙 · 화면)을 가짜 문서 위에서 그대로 돌려, 다섯 판을 끝까지 하고 그린 HTML 을 읽어 본다.
// 진짜 배치(겹침 · 넘침 · 컨트롤러로 닿는가)는 못 본다 — 그것은 test/ui.cjs(playwright) 몫이다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const file = process.env.PAGE || path.resolve(__dirname, '../index.html');
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('  ✗ ' + m); } };

// ---------- 가짜 문서 ----------
const reg = {}, handlers = {};
class El {
  constructor(id) { this.id = id || ''; this.innerHTML = ''; this.textContent = ''; this.hidden = false; this.dataset = {}; this.className = ''; this.disabled = false; this.offsetParent = {}; this.scrollTop = 0; this._cls = new Set();
    const self = this; this.classList = { add: (...c) => c.forEach(x => self._cls.add(x)), remove: (...c) => c.forEach(x => self._cls.delete(x)), toggle: (c, on) => { const v = on === undefined ? !self._cls.has(c) : !!on; v ? self._cls.add(c) : self._cls.delete(c); return v; }, contains: c => self._cls.has(c) };
    this.style = { setProperty() {}, cssText: '' }; this.children = []; }
  get firstChild() { return new El(); }
  setAttribute() {} getAttribute() { return null; } appendChild(c) { this.children.push(c); return c; } remove() {} focus() {} click() {} animate() { return null; } scrollIntoView() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 120, height: 40, right: 120, bottom: 40 }; }
  querySelector(s) { return reg['q:' + s] || (reg['q:' + s] = new El()); }
  querySelectorAll() { return []; }
  closest() { return null; } getContext() { return { setTransform() {}, clearRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, fillRect() {} }; }
}
const byId = id => reg[id] || (reg[id] = new El(id));
const document = { hidden: false, body: new El('body'), documentElement: new El('html'), getElementById: byId, createElement: () => new El(), querySelector: s => reg['q:' + s] || (reg['q:' + s] = new El()), querySelectorAll: () => [], addEventListener: (t, f) => { (handlers[t] = handlers[t] || []).push(f); }, activeElement: null };
const store = {};
const win = { document, location: { search: '?fast=1&lv=2&seed=3', href: 'file:///x/index.html' }, navigator: { getGamepads: () => [] }, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  performance: { now: () => Date.now() }, setInterval: (f) => { win.__tick = f; return 1; }, clearInterval() {}, setTimeout: (f) => { f(); return 1; }, clearTimeout() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
  innerWidth: 1024, innerHeight: 700, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {}, CSS: { escape: s => String(s).replace(/["\\]/g, '\\$&') }, console, Promise, Math, JSON, Date, Object, Array, String, Number, Set, Map, Error, URLSearchParams, Uint8Array, Float32Array, Int16Array, ArrayBuffer, DataView, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'), crypto: { randomUUID: () => Math.random().toString(36).slice(2) } };
win.window = win; win.self = win; win.globalThis = win;
const ctx = vm.createContext(win);
const html = fs.readFileSync(file, 'utf8'), scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
ok(scripts.length === 3, '스크립트 셋');
scripts.forEach((s, i) => { try { vm.runInContext(s, ctx, { filename: 'part' + i + '.js' }); } catch (e) { ok(false, `스크립트 ${i} 가 돈다: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); } });
const GB = win.GB, H = id => byId(id).innerHTML, btns = h => [...h.matchAll(/<button\b([^>]*)>/g)].map(m => m[1]);
const attr = (a, k) => { const m = a.match(new RegExp(`data-${k}="([^"]*)"`)); return m ? m[1] : null; };
const click = (act, data) => { const b = { dataset: Object.assign({ act }, data || {}), disabled: false }; handlers.click.forEach(f => f({ target: { closest: () => b } })); };
const key = k => handlers.keydown.forEach(f => f({ key: k, preventDefault() {}, repeat: false }));
const said = () => H('said').replace(/<[^>]+>/g, '');
const tick = ms => { const t0 = win.performance.now; let t = Date.now(); win.performance.now = () => t; win.__tick(); t += ms; win.__tick(); win.performance.now = t0; };
// 지금 화면의 모든 단추에 이름(data-k)이 있는가 · 글에 undefined 같은 것이 새지 않는가
const clean = (where) => { const all = ['mach', 'board', 'cand', 'said', 'ovBody', 'stages', 'askQ'].map(H).join('\n'); const bs = btns(all); ok(bs.every(a => attr(a, 'k')), `${where}: 단추마다 이름 ${bs.filter(a => !attr(a, 'k')).slice(0, 2)}`); ok(!/undefined|NaN|\[object|null 마리/.test(all.replace(/data-[a-z]+="[^"]*"/g, '')), `${where}: 글에 빈 값이 없다 ${(all.match(/.{30}(undefined|NaN|\[object).{20}/) || [''])[0]}`); return bs; };
// 단추가 있는가
const has = (sec, act, data) => btns(H(sec)).some(a => attr(a, 'act') === act && Object.entries(data || {}).every(([k, v]) => attr(a, k) === v) && !/disabled/.test(a));

// ---------- 첫 화면 ----------
ok(GB && GB.G.mode === 'title', '첫 화면');
ok(btns(H('stages')).length === 5 && /stage[^"]* next/.test(H('stages')), '첫 화면: 판 다섯 · 연습판이 빛난다');
clean('첫 화면');
click('how'); ok(GB.G.ovId === 'how' && /놀이법/.test(H('ovBody')), '놀이법 창'); clean('놀이법'); key('Escape'); ok(GB.G.ovId === '', 'Esc 로 닫힘');
click('book'); ok(GB.G.ovId === 'book' && (H('ovBody').match(/kcard lock/g) || []).length === 5, '도감: 카드 다섯이 잠겨 있다'); click('close');

// ---------- 1판: 연습 ----------
click('stage', { id: '1' });
let S = GB.G.T.S;
ok(GB.G.mode === 'play' && S.guide && S.hidden === 'XR' && GB.G.guide === 1, '1판: 연습 · 숨은 답 X 연관 열성');
ok(/연습판/.test(said()) && /환자 어머니/.test(said()), '연습: 화살표 말 ' + said().slice(0, 40));
ok(btns(H('mach')).length === 4 && btns(H('cand')).length === 6, '1판: 기계 넷 · 후보 여섯');
ok(/기계를 누르면/.test(H('board')), '1판: 그림 칸 안내');
click('run', { m: 'fa' }); ok(S.tests === 0 && /화살표/.test(said()), '연습: 화살표 밖은 받지 않는다');
click('ans', { c: 'AD' }); ok(S.wrong === 0 && S.early === 0, '연습: 답도 받지 않는다');
click('run', { m: 'mo' }); ok(S.tests === 1 && GB.G.guide === 2 && /<svg/.test(H('board')) && /아들 모두 환자 · 딸 환자 없음/.test(H('board')), '연습: 환자 어머니 → 가계도 · 아들 모두 · 딸 0');
ok(/X 연관 열성/.test(said()), '연습: 다음 말 ' + said().slice(0, 50));
clean('연습 중');
click('ans', { c: 'XR' }); ok(S.step === 'done' && GB.db().guided === 1, '연습: 풀었다');
ok(/풀이/.test(H('board')) && (H('board').match(/class="no"/g) || []).length === 5 && has('cand', 'next'), '풀이: 나머지 다섯의 까닭 · 다음 단추');
clean('연습 풂');
click('next'); S = GB.G.T.S; ok(GB.G.T.ri === 1 && S.hidden !== 'XR' && GB.G.guide === 0, '1판 둘째 문제: 다른 답 · 연습 끝');
// 둘째 문제: 이른 답 → 귀띔 → 틀린 답 → 바른 답
const other = S.cands.find(c => c !== S.hidden);
ok(/hidden/.test(byId('hud').innerHTML) || document.querySelector('[data-act="hint"]').hidden === true, '귀띔은 처음엔 숨어 있다');
click('ans', { c: other }); ok(S.early === 1 && /아직 정할 수 없습니다/.test(said()), '아무것도 안 누르고 고르면 「아직」');
ok(document.querySelector('[data-act="hint"]').hidden === false, '막힌 뒤에 귀띔이 나온다');
click('hint'); ok(S.hint && /💡/.test(said()) && /기계가 남은/.test(said()), '귀띔: ' + said().slice(0, 50));
// 숨은 답을 가르는 가장 적은 기계를 누른다
const best = S2 => { const ms = S2.mach.map(m => m.id), need = GB.CORE.need(S2); for (let mask = 0; mask < 1 << ms.length; mask++) { const p = ms.filter((m, i) => mask >> i & 1); if (p.length !== need) continue; const r = {}; p.forEach(m => { r[m] = GB.CORE.out(S2, m, S2.hidden); }); if (GB.CORE.left(S2, r).length === 1) return p; } return ms; };
best(S).forEach(m => click('run', { m }));
const wrong = S.cands.find(c => c !== S.hidden && !GB.CORE.fits(S, c));
click('ans', { c: wrong }); ok(S.wrong === 1 && /✗/.test(said()) && /나온 것은/.test(said()), '지워진 후보를 고르면 틀림 · 까닭 한 줄: ' + said().slice(0, 70));
ok(btns(H('cand')).some(a => attr(a, 'c') === wrong && /disabled/.test(a)), '틀린 후보는 흐려진다');
const idx = S.cands.indexOf(S.hidden) + 1; key(String(idx)); ok(S.step === 'done', '숫자 글쇠로 답');
clean('1판 둘째');
tick(5000); ok(GB.G.T.t >= 5000 || GB.G.T.t === 0, '시계가 간다');
click('next'); ok(GB.G.ovId === 'end' && /풀었습니다/.test(H('ovBody')) && /kcard/.test(H('ovBody')) && /새로 얻음/.test(H('ovBody')), '1판 끝: 별 · 핵심직관 카드(새로 얻음)');
ok(/아버지→아들이면 X 연관 ×/.test(H('ovBody')) && (H('ovBody').match(/<tr>/g) || []).length === 5, '카드: 지름길 · 비교표 넷');
ok(GB.db().cards[1] === 1 && GB.db().best[1] && GB.db().best[1].stars < 3, '저장: 카드 · 별(귀띔을 써서 셋은 아님) ' + JSON.stringify(GB.db().best[1]));
ok(JSON.parse(store['gambyeol.v1']).cards[1] === 1, 'localStorage gambyeol.v1');
clean('1판 끝');
key('Escape'); ok(GB.G.ovId === 'end', '끝 창은 Esc 로 안 닫힌다');

// ---------- 2 ~ 5판: 가상 손 ----------
for (const id of [2, 3, 4, 5]) {
  click('stage', { id: String(id) }); ok(GB.G.mode === 'play' && GB.G.T.id === id && GB.G.ovId === '', `${id}판 시작`);
  let guard = 0;
  while (GB.G.ovId !== 'end' && guard++ < 20) {
    S = GB.G.T.S;
    if (S.type === 'tiles') {
      ok((H('mach').match(/tile par/g) || []).length === 2 && btns(H('mach')).length === 6, `${id}판: 부모형 둘 · 열 타일 여섯`);
      ok(/알파벳 차례는 염색체 위 차례가 아닙니다/.test(H('board')), `${id}판: 알파벳 함정 안내`);
    }
    if (S.type === 'interf' && S.broken) ok(/고장/.test(H('mach')), `${id}판: 고장 난 계기`);
    if (S.kind === 'calc') { ok(/<svg/.test(H('board')), `${id}판 ${GB.G.T.ri + 1}: 그림`); const p = S.def.probes[0]; if (p && GB.G.T.ri === 0) { click('run', { m: p.id }); ok(S.tests === 1 && H('board').includes(p.v), `${id}판: 탐침 ${p.id} = ${p.v}`); } }
    else best(S).forEach(m => click('run', { m }));
    clean(`${id}판 ${GB.G.T.ri + 1} 묻는 중`);
    if (GB.G.T.ri === 0) { const w = S.kind === 'calc' ? S.cands.find(c => c !== S.hidden) : S.cands.find(c => c !== S.hidden && !GB.CORE.fits(S, c)); if (w) { click('ans', { c: w }); ok(S.wrong === 1 && /✗/.test(said()), `${id}판: 틀린 답의 까닭 ` + said().slice(0, 60)); } }
    click('ans', { c: S.hidden });
    if (S.step === 'dist') {
      ok(/양 끝 사이 거리/.test(H('cand')) && btns(H('cand')).filter(a => attr(a, 'act') === 'dist').length === 4, `${id}판: 거리 고르기 넷`);
      ok(/가운데는/.test(said()), '가운데를 찾은 말');
      if (GB.G.T.ri === 0) { click('dist', { d: 'direct' }); ok(/단일교차 무리만/.test(said()), '직접 센 거리 → 함정 한 줄'); }
      click('dist', { d: 'ok' }); ok(/cM/.test(H('board')) && /두 번 셈한다/.test(said()), `${id}판: 거리 풀이`);
    }
    ok(S.step === 'done' && has('cand', 'next'), `${id}판 ${GB.G.T.ri + 1}: 풀었다`);
    ok(/풀이/.test(H('board')), `${id}판: 풀이 칸`);
    clean(`${id}판 ${GB.G.T.ri + 1} 풂`);
    click('next');
  }
  ok(GB.G.ovId === 'end' && GB.db().cards[id] === 1, `${id}판 끝 · 카드`);
  clean(`${id}판 끝`);
}
ok(btns(H('ovBody')).some(a => attr(a, 'act') === 'home'), '마지막 판: 판 고르기');
click('book'); ok((H('ovBody').match(/kcard"/g) || []).length + (H('ovBody').match(/kcard" /g) || []).length >= 5 && !/kcard lock/.test(H('ovBody')), '도감: 카드 다섯이 모두 열림');
click('close'); click('home'); ok(GB.G.mode === 'title' && (H('stages').match(/★/g) || []).length >= 5, '첫 화면: 판마다 별');
// 그만두기
click('stage', { id: '3' }); click('run', { m: GB.G.T.S.mach[0].id }); click('quit'); ok(GB.G.ovId === 'quit', '그만: 묻는다'); click('close'); ok(GB.G.mode === 'play', '이어 하기'); click('quit'); click('quitOk'); ok(GB.G.mode === 'title', '그만두기');
// 소리 · 진동
click('sound'); ok(GB.db().sound === false && win.JU.muted === true, '소리 끔'); click('buzz'); ok(GB.db().buzz === false && win.JU.still === true, '진동 끔'); click('sound'); click('buzz');
// 다시 열기: 저장이 남는다
{ const saved = JSON.parse(store['gambyeol.v1']); ok(Object.keys(saved.cards).length === 5 && saved.guided === 1 && Object.keys(saved.miss).length >= 1, '저장: 카드 다섯 · 연습 끝 · 자주 틀린 것 ' + Object.keys(saved.miss).join(',')); }

console.log(bad.length ? `✗ ${bad.length} / ${n}` : `✓ ${n}가지`); process.exit(bad.length ? 1 : 0);
