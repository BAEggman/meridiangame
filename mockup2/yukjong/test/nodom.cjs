// 브라우저 없이 하는 화면 검사: node test/nodom.cjs
// 묶은 index.html 의 스크립트를 node 안의 작은 가짜 DOM(배치 · 그리기 없음) 위에서 그대로 돌려, 다섯 판을 화면의 단추 · 글쇠로 끝까지 한다.
// 자리 · 크기 · 컨트롤러로 닿는가는 볼 수 없다(그것은 test/ui.cjs). playwright 의 크롬이 없는 기계에서 쓴다.
const fs = require('fs'), vm = require('vm');
// ---------- 작은 가짜 DOM: 글 → 나무, 단순한 고르개(태그 · #id · .class · [속성="값"] · :not() · :disabled · 자손), 누르기 · 글쇠 이벤트 ----------
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr', 'area', 'base', 'col', 'embed', 'param', 'track']);
let doc;
class Node {
  constructor(tag, attrs) { this.tagName = tag ? tag.toUpperCase() : '#text'; this.localName = tag || '#text'; this.attrs = attrs || {}; this.childNodes = []; this.parentNode = null; this.text = ''; this._style = {}; this.listeners = {}; }
  get nodeType() { return this.localName === '#text' ? 3 : 1; }
  get children() { return this.childNodes.filter(c => c.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = v; }
  get classList() { const el = this, get = () => (el.attrs.class || '').split(/\s+/).filter(Boolean), set = a => { el.attrs.class = a.join(' '); };
    return { add: (...c) => set([...new Set(get().concat(c))]), remove: (...c) => set(get().filter(x => !c.includes(x))), contains: c => get().includes(c), toggle: (c, f) => { const has = get().includes(c), on = f === undefined ? !has : !!f; if (on && !has) set(get().concat(c)); if (!on && has) set(get().filter(x => x !== c)); return on; } }; }
  get dataset() { const el = this; return new Proxy({}, { get: (_, k) => el.attrs['data-' + String(k).replace(/[A-Z]/g, m => '-' + m.toLowerCase())], set: (_, k, v) => { el.attrs['data-' + String(k).replace(/[A-Z]/g, m => '-' + m.toLowerCase())] = String(v); return true; } }); }
  get hidden() { return 'hidden' in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get disabled() { return 'disabled' in this.attrs; } set disabled(v) { if (v) this.attrs.disabled = ''; else delete this.attrs.disabled; }
  get style() { const s = this._style; return new Proxy(s, { get: (o, k) => k === 'setProperty' ? (a, b) => { o[a] = b; } : k === 'removeProperty' ? a => { delete o[a]; } : o[k] || '', set: (o, k, v) => { o[k] = v; return true; } }); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.remove(); c.parentNode = this; const i = this.childNodes.indexOf(ref); if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  remove() { if (this.parentNode) { const a = this.parentNode.childNodes, i = a.indexOf(this); if (i >= 0) a.splice(i, 1); this.parentNode = null; } }
  get isConnected() { let n = this; while (n) { if (n === doc.documentElement) return true; n = n.parentNode; } return false; }
  get offsetParent() { if (!this.isConnected) return null; let n = this; while (n && n !== doc.documentElement) { if (n.hidden) return null; n = n.parentNode; } return this.parentNode; }
  get textContent() { return this.nodeType === 3 ? this.text : this.childNodes.map(c => c.textContent).join(''); }
  set textContent(v) { this.childNodes.forEach(c => { c.parentNode = null; }); this.childNodes = []; if (v !== '') { const t = new Node(); t.text = String(v); this.appendChild(t); } }
  get innerHTML() { return this.childNodes.map(ser).join(''); }
  set innerHTML(h) { this.childNodes.forEach(c => { c.parentNode = null; }); this.childNodes = []; parse(String(h)).forEach(c => this.appendChild(c)); }
  get outerHTML() { return ser(this); }
  querySelectorAll(sel) { const out = [], groups = splitTop(sel, ','), walk = n => { for (const c of n.children) { if (groups.some(g => matchChain(c, g, this))) out.push(c); walk(c); } }; walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  matches(sel) { return splitTop(sel, ',').some(g => matchChain(this, g, null)); }
  closest(sel) { let n = this; while (n && n.nodeType === 1) { if (n.matches(sel)) return n; n = n.parentNode; } return null; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }; }
  scrollIntoView() {} focus() { doc.activeElement = this; } blur() {} animate() { return null; }
  addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); } removeEventListener() {}
  click() { if (this.disabled) return; dispatch('click', this); }
  get scrollTop() { return 0; } set scrollTop(v) {}
}
const ser = n => n.nodeType === 3 ? n.text : `<${n.localName}${Object.entries(n.attrs).map(([k, v]) => v === '' ? ' ' + k : ` ${k}="${String(v).replace(/"/g, '&quot;')}"`).join('')}>${VOID.has(n.localName) ? '' : n.childNodes.map(ser).join('') + `</${n.localName}>`}`;
function parse(h) {
  const root = new Node('root'); let cur = root, i = 0;
  while (i < h.length) {
    if (h.startsWith('<!--', i)) { const j = h.indexOf('-->', i); i = j < 0 ? h.length : j + 3; continue; }
    if (h[i] === '<' && h[i + 1] === '/') { const j = h.indexOf('>', i), tag = h.slice(i + 2, j).trim().toLowerCase(); let n = cur; while (n && n !== root && n.localName !== tag) n = n.parentNode; if (n && n !== root) cur = n.parentNode; i = j + 1; continue; }
    if (h[i] === '<' && /[a-zA-Z]/.test(h[i + 1] || '')) {
      let j = i + 1; while (j < h.length && /[^\s/>]/.test(h[j])) j++; const tag = h.slice(i + 1, j).toLowerCase(), attrs = {};
      while (j < h.length) { while (/\s/.test(h[j])) j++; if (h[j] === '>' || (h[j] === '/' && h[j + 1] === '>')) break; let k = j; while (k < h.length && /[^\s=/>]/.test(h[k])) k++; const name = h.slice(j, k); j = k; while (/\s/.test(h[j])) j++;
        if (h[j] === '=') { j++; while (/\s/.test(h[j])) j++; let v; if (h[j] === '"' || h[j] === "'") { const q = h[j], e = h.indexOf(q, j + 1); v = h.slice(j + 1, e); j = e + 1; } else { let e = j; while (e < h.length && /[^\s>]/.test(h[e])) e++; v = h.slice(j, e); j = e; } attrs[name] = v.replace(/&quot;/g, '"').replace(/&amp;/g, '&'); } else if (name) attrs[name] = ''; else j++; }
      const self = h[j] === '/'; i = h.indexOf('>', j) + 1; const el = new Node(tag, attrs); cur.appendChild(el);
      if (!self && !VOID.has(tag)) { if (tag === 'script' || tag === 'style') { const e = h.indexOf('</' + tag, i); const t = new Node(); t.text = h.slice(i, e); el.appendChild(t); i = h.indexOf('>', e) + 1; } else cur = el; }
      continue;
    }
    let j = h.indexOf('<', i + 1); if (j < 0) j = h.length; const t = new Node(); t.text = h.slice(i, j).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); cur.appendChild(t); i = j;
  }
  const out = root.childNodes.slice(); out.forEach(c => { c.parentNode = null; }); return out;
}
// selectors: groups split by ',', chains split by spaces (descendant only), compound: tag#id.class[attr="v"]:not(:disabled):disabled
function splitTop(s, ch) { const out = []; let d = 0, q = null, cur = ''; for (const c of s) { if (q) { if (c === q) q = null; cur += c; continue; } if (c === '"' || c === "'") { q = c; cur += c; continue; } if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ch && d === 0) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; }
function compound(el, s) {
  let i = 0; const m = s.match(/^[a-zA-Z*][\w-]*/); if (m) { if (m[0] !== '*' && el.localName !== m[0].toLowerCase()) return false; i = m[0].length; }
  while (i < s.length) {
    const c = s[i];
    if (c === '#') { const m2 = s.slice(i + 1).match(/^[\w-]+/); if (el.id !== m2[0]) return false; i += 1 + m2[0].length; }
    else if (c === '.') { const m2 = s.slice(i + 1).match(/^[\w-]+/); if (!el.classList.contains(m2[0])) return false; i += 1 + m2[0].length; }
    else if (c === '[') { const e = s.indexOf(']', i), body = s.slice(i + 1, e), mm = body.match(/^([\w-]+)(?:([~^$*]?=)["']?(.*?)["']?)?$/); const v = el.getAttribute(mm[1]); if (v === null) return false; if (mm[2] === '=' && v !== mm[3]) return false; i = e + 1; }
    else if (s.startsWith(':not(', i)) { let d = 0, e = i + 4; for (; e < s.length; e++) { if (s[e] === '(') d++; if (s[e] === ')') { d--; if (!d) break; } } if (compound(el, s.slice(i + 5, e))) return false; i = e + 1; }
    else if (s.startsWith(':disabled', i)) { if (!el.disabled) return false; i += 9; }
    else if (s.startsWith(':focus-visible', i)) { return false; }
    else throw new Error('selector? ' + s);
  }
  return true;
}
function matchChain(el, sel, scope) { const parts = splitTop(sel, ' ').filter(Boolean); if (!compound(el, parts[parts.length - 1])) return false; let n = el.parentNode; for (let k = parts.length - 2; k >= 0; k--) { while (n && n.nodeType === 1 && !compound(n, parts[k])) n = n.parentNode; if (!n || n.nodeType !== 1) return false; n = n.parentNode; } return true; }
const winL = {}, docL = {};
function dispatch(type, target, extra) {
  const e = Object.assign({ type, target, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} }, extra || {});
  let n = target; while (n && n.listeners) { (n.listeners[type] || []).forEach(f => f(e)); n = n.parentNode; }
  (docL[type] || []).forEach(f => f(e)); (winL[type] || []).forEach(f => f(e)); return e;
}
function makeWindow(html, search) {
  doc = { activeElement: null, hidden: false };
  const htmlEl = new Node('html'), body = new Node('body'), head = new Node('head'); htmlEl.appendChild(head); htmlEl.appendChild(body);
  doc.documentElement = htmlEl; doc.body = body; doc.head = head;
  doc.createElement = t => new Node(t.toLowerCase()); doc.getElementById = id => htmlEl.querySelector('#' + id); doc.querySelector = s => htmlEl.querySelector(s); doc.querySelectorAll = s => htmlEl.querySelectorAll(s);
  doc.addEventListener = (t, f) => { (docL[t] = docL[t] || []).push(f); }; doc.removeEventListener = () => {};
  const store = {}, ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const win = { document: doc, localStorage: ls, location: { search: search || '', protocol: 'file:', href: 'file:///x' + (search || '') }, innerWidth: 1024, innerHeight: 700, devicePixelRatio: 1,
    navigator: { getGamepads: () => win.__pads || [], userAgent: 'node' }, matchMedia: () => ({ matches: false, addEventListener() {} }), performance: { now: () => Date.now() },
    requestAnimationFrame: f => setTimeout(() => f(Date.now()), 16), cancelAnimationFrame: () => {}, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    getComputedStyle: () => ({ getPropertyValue: () => '' }), addEventListener: (t, f) => { (winL[t] = winL[t] || []).push(f); }, removeEventListener: () => {}, console, URLSearchParams, Promise, Math, JSON, Date, Object, Array, String, Number, Proxy, Map, Set, Error, Symbol, Intl, crypto: { randomUUID: () => Math.random().toString(36).slice(2) } };
  win.window = win; win.self = win; win.globalThis = win; win.frameElement = null;
  return { win, doc, dispatch, store };
}
// ---------- 놀이 ----------
const html = fs.readFileSync(process.env.PAGE || require('path').resolve(__dirname, '../index.html'), 'utf8');
const bodyHtml = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script>'));
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const errs = [];
const run = async (search) => {
  const { win, doc, dispatch } = makeWindow(html, search);
  doc.body.innerHTML = bodyHtml;
  const ctx = vm.createContext(win);
  try { vm.runInContext(scripts.join('\n;\n'), ctx, { filename: 'page.js' }); } catch (e) { errs.push(e.stack); throw e; }
  const $ = s => doc.querySelector(s), $$ = s => doc.querySelectorAll(s), tap = s => { const e = $(s); if (!e) throw new Error('없음 ' + s); e.click(); };
  const key = k => dispatch('keydown', doc.body, { key: k, repeat: false, metaKey: false, ctrlKey: false, altKey: false });
  const tick = () => new Promise(r => setTimeout(r, 5));
  return { win, doc, $, $$, tap, key, tick, YJ: win.YJ };
};
(async () => {
  process.on('unhandledRejection', e => { errs.push(String(e && e.stack || e)); });
  // 1) 연습판을 화살표만 따라 끝까지
  { const t = await run('?fast=1&lv=2'), { $, $$, tap, YJ, tick } = t;
    ok($$('#stages .stage').length === 5 && $$('#stages .stage:not(:disabled)').length === 1, '첫 화면: 판 다섯 · 첫 판만 열림');
    tap('[data-id="1"]'); ok(YJ.G.ovId === 'how', '처음에는 놀이법'); tap('[data-act="close"]'); ok(YJ.G.mode === 'game' && YJ.G.S.id === 1 && YJ.G.guide, '연습판이 열린다');
    ok($$('#crosses .cross').length === 2 && $('#opts .wait'), '교배 둘 · 교배 전에는 못 고른다');
    let guard = 0;
    while (YJ.G.S && !YJ.G.S.over && guard++ < 30) {
      if (YJ.G.ovId === 'solve') { ok($$('#ovBody svg').length >= 1, '풀이 그림'); tap('[data-act="next"]'); continue; }
      const pt = $('.point'); ok(!!pt, '연습판: 화살표가 가리키는 곳이 있다 ' + YJ.G.S.i); if (!pt) break;
      ok($('#said p.guide'), '연습판: 말'); pt.click(); await tick(); await tick();
    }
    ok(YJ.G.ovId === 'clear' && $('#ovBody .card .short') && /aa 자손 하나면 Aa/.test($('#ovBody .card .short').textContent), '연습판을 끝내면 핵심직관 카드');
    ok($$('#ovBody .stars3 .on').length === 3, '화살표만 따라가면 별 셋 ' + $$('#ovBody .stars3 .on').length);
    const db = YJ.db(); ok(db.done[1] && db.cards[1] && db.guided[1], '저장: 푼 판 · 카드 · 연습');
    tap('[data-act="home"]'); ok($$('#stages .stage:not(:disabled)').length === 2 && /★★★/.test($('[data-id="1"] .rec').textContent), '첫 화면: 둘째 판이 열리고 별이 보인다');
    // 다시 하면 화살표 없이
    tap('[data-id="1"]'); ok(!YJ.G.guide && !$('.point') && YJ.G.S.run === 1, '다시 하면 연습 화살표 없음 · 회차 1');
    tap('[data-act="quit"]'); ok(YJ.G.mode === 'title', '아무것도 안 했으면 그만은 바로 첫 화면');
  }
  // 2) 판 2 ~ 5: 틀린 답 하나 · 귀띔 · 도감 · 더 키우기 · 덤 문제
  for (const id of [2, 3, 4, 5]) {
    const t = await run('?fast=1&lv=2&all'), { $, $$, tap, key, YJ, tick } = t; YJ.db().how = true;
    tap(`[data-id="${id}"]`); ok(YJ.G.S && YJ.G.S.id === id && !YJ.G.guide, `${id}판이 열린다`);
    let first = true;
    while (!YJ.G.S.over) {
      if (YJ.G.ovId === 'solve') { ok($$('#ovBody figure').length >= 1 && !/NaN|undefined/.test($('#ovBody').innerHTML), `${id}판: 풀이 창`); tap('[data-act="next"]'); continue; }
      const P = YJ.CORE.cur(YJ.G.S), d = P.def;
      if (P.phase === 'main' && !P.order.length) {
        const need = d.kind === 'sex' ? (d.par === 1 ? ['ma'] : ['ma', 'fe']) : d.par ? [d.crosses[0]] : [];
        for (const c of need) { tap(`[data-act="cross"][data-c="${c}"]`); ok($(`.res[data-c="${c}"]`) && !$(`[data-act="cross"][data-c="${c}"]`) && $(`[data-act="more"][data-c="${c}"]`), `${id}판: ${c} 의 자손이 보이고 그 단추가 「더 키우기」가 된다`); }
        if (first && need.length) { const c = need[0], N0 = P.res[c].N; key('x'); ok(P.res[c].N > N0 && /\+/.test($('#toast').textContent), `${id}판: X 로 더 키운다`); tap(`[data-act="more"][data-c="${c}"]`); ok(P.res[c].k === 2 && $(`[data-act="more"][data-c="${c}"]`).disabled, `${id}판: 다 키우면 더 키우기가 잠긴다`); }
        if (d.kind === 'sex') ok($$('.res .sexed h4').length >= 2 && /아들/.test($('.res .sexed').textContent), `${id}판: 아들 · 딸을 따로 센다`);
      }
      const a = YJ.CORE.ask(P); ok(a.ready && $$('#opts .opt').length === a.list.length, `${id}판: 고를 것 ${a.list.length}`);
      if (first) { const w = a.list.find(x => x[0] !== a.ans)[0]; tap(`[data-act="ans"][data-id="${w}"]`); await tick(); ok($('#said p.bad') && $(`[data-act="ans"][data-id="${w}"]`).disabled && /no/.test($(`[data-act="ans"][data-id="${w}"]`).className), `${id}판: 틀리면 붉은 줄 · 그 답은 잠긴다`); ok($('[data-act="hint"]').classList.contains('lit'), '틀린 뒤 귀띔 단추가 빛난다');
        key('h'); ok(YJ.G.S.help && /귀띔/.test($('#said').textContent), `${id}판: H 로 귀띔`); tap('[data-act="book"]'); ok(YJ.G.ovId === 'book' && $$('#ovBody .card').length === 5, `${id}판: 도감`); key('Escape'); ok(YJ.G.ovId === '', 'Esc 로 닫는다'); first = false; }
      const i = a.list.findIndex(x => x[0] === a.ans); key(String(i + 1)); await tick(); await tick();
      if (P.phase === 'follow') { ok(/덤/.test($('#q').textContent) && $('#said p.good'), `${id}판: 덤 문제`); continue; }
      ok(YJ.G.ovId === 'solve', `${id}판: 맞히면 풀이 창`);
    }
    ok(YJ.G.ovId === 'clear' && $('#ovBody .card table tr') && !/NaN|undefined/.test($('#ovBody').innerHTML), `${id}판: 끝 창과 카드`);
    const on = $$('#ovBody .stars3 .on').length; ok(on === 1, `${id}판: 틀리고 귀띔을 썼으니 별 하나(계절) ${on}`);
    if (id < 5) ok($('[data-act="stage"][data-k="nexts"]'), '다음 판 단추');
  }
  // 3) 그만두기 · 덤 없이 셈하는 판(3판 둘째) · 도감 잠금
  { const t = await run('?fast=1&lv=2'), { $, $$, tap, key, YJ } = t; YJ.db().how = true;
    tap('[data-act="bookAll"]'); ok($$('#ovBody .card.locked').length === 5, '처음 도감: 다섯 장 모두 잠김'); key('Escape');
    YJ.start(3); YJ.cross('test2'); tap('[data-act="quit"]'); ok(YJ.G.ovId === 'quit', '교배한 뒤 그만은 묻는다'); tap('[data-act="quitOk"]'); ok(YJ.G.mode === 'title', '그만두기');
    YJ.start(3); const S = YJ.G.S; YJ.cross('test2'); const a = YJ.CORE.ask(S.P[0]); await YJ.ans(a.ans); tap('[data-act="next"]'); ok(S.i === 1 && !$('#opts .wait') && $$('#opts .opt').length === 5, '3판 둘째: 교배 전에 셈해서 고른다(다섯)');
    ok(/셈해서/.test($('#field').textContent), '빈 밭의 말'); }
  console.log(errs.length ? '오류:\n' + errs.join('\n') : '오류 없음');
  console.log(bad ? `✗ ${bad} / ${n}` : `✓ ${n}가지`); process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.log('멈춤: ' + (e.stack || e)); console.log(errs.join('\n')); process.exit(1); });
