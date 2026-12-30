// 아주 작은 가짜 DOM. 브라우저(playwright 의 chromium)가 없는 곳에서 묶은 페이지의 스크립트를 node 로 그대로 돌려,
// 누르고 · 글쇠를 치고 · 가짜 컨트롤러를 눌러 판을 끝까지 해 본다. 자리 · 크기 · 그림은 모른다(그것은 test/ui.cjs 가 본다).
const fs = require('fs'), vm = require('vm');
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'wbr', 'source']);
const dec = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const enc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
class Text0 { constructor(t) { this.nodeType = 3; this.data = t; this.parentNode = null; } get textContent() { return dec(this.data); } set textContent(v) { this.data = enc(v); } }
class El {
  constructor(tag, doc) { this.nodeType = 1; this.localName = tag.toLowerCase(); this.tagName = tag.toUpperCase(); this.attrs = {}; this.childNodes = []; this.parentNode = null; this.doc = doc; this.ls = {}; this.scrollTop = 0; const st = {}; st.setProperty = (k, v) => { st[k] = v; }; this.style = st; }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = String(v); }
  get classList() { const e = this, get = () => (e.attrs.class || '').split(/\s+/).filter(Boolean), put = a => { e.attrs.class = a.join(' '); };
    return { add: (...c) => put([...new Set(get().concat(c))]), remove: (...c) => put(get().filter(x => !c.includes(x))), contains: c => get().includes(c), toggle: (c, f) => { const has = get().includes(c), on = f === undefined ? !has : !!f; if (on && !has) put(get().concat(c)); if (!on && has) put(get().filter(x => x !== c)); return on; } }; }
  get dataset() { const e = this, key = p => 'data-' + String(p).replace(/[A-Z]/g, m => '-' + m.toLowerCase()); return new Proxy({}, { get: (t, p) => typeof p === 'string' && key(p) in e.attrs ? dec(e.attrs[key(p)]) : undefined, set: (t, p, v) => { e.attrs[key(p)] = String(v); return true; }, has: (t, p) => key(p) in e.attrs, deleteProperty: (t, p) => { delete e.attrs[key(p)]; return true; } }); }
  get hidden() { return 'hidden' in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get disabled() { return 'disabled' in this.attrs; } set disabled(v) { if (v) this.attrs.disabled = ''; else delete this.attrs.disabled; }
  getAttribute(n) { return n in this.attrs ? dec(this.attrs[n]) : null; } setAttribute(n, v) { this.attrs[n] = enc(v).replace(/"/g, '&quot;'); } removeAttribute(n) { delete this.attrs[n]; } hasAttribute(n) { return n in this.attrs; }
  get children() { return this.childNodes.filter(n => n.nodeType === 1); } get firstChild() { return this.childNodes[0] || null; } get firstElementChild() { return this.children[0] || null; } get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get innerHTML() { return this.childNodes.map(ser).join(''); } set innerHTML(h) { this.childNodes.forEach(n => { n.parentNode = null; }); this.childNodes = []; parse(String(h), this, this.doc); }
  get textContent() { return this.childNodes.map(n => n.textContent).join(''); } set textContent(v) { this.childNodes = []; this.appendChild(new Text0(enc(v))); }
  get outerHTML() { return ser(this); }
  appendChild(n) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.push(n); return n; }
  insertBefore(n, ref) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; const i = this.childNodes.indexOf(ref); this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, n); return n; }
  removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return e === this.doc.documentElement; }
  get offsetParent() { if (!this.isConnected) return null; for (let e = this; e && e.nodeType === 1; e = e.parentNode) if (e.hidden || e.style.display === 'none' || this.doc.hide(e)) return null; return this.doc.body; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }; }
  querySelectorAll(s) { const out = []; walk(this, e => { if (e !== this && matches(e, s, this)) out.push(e); }); return out; }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  matches(s) { return matches(this, s); }
  closest(s) { for (let e = this; e && e.nodeType === 1; e = e.parentNode) if (matches(e, s)) return e; return null; }
  focus() { this.doc.activeElement = this; } blur() { if (this.doc.activeElement === this) this.doc.activeElement = this.doc.body; }
  click() { if (this.disabled) return; this.dispatchEvent({ type: 'click', isTrusted: false }); }
  addEventListener(t, f) { (this.ls[t] = this.ls[t] || []).push(f); } removeEventListener(t, f) { this.ls[t] = (this.ls[t] || []).filter(x => x !== f); }
  dispatchEvent(ev) { return fire(this, ev); }
  animate() { return { finished: Promise.resolve(), cancel() {}, finish() {}, onfinish: null, addEventListener() {} }; }
  scrollIntoView() {} getContext() { return null; }
}
const ser = n => n.nodeType === 3 ? n.data : `<${n.localName}${Object.entries(n.attrs).map(([k, v]) => v === '' ? ' ' + k : ` ${k}="${v}"`).join('')}>${VOID.has(n.localName) ? '' : n.childNodes.map(ser).join('') + `</${n.localName}>`}`;
const walk = (e, f) => { for (const c of e.childNodes) if (c.nodeType === 1) { f(c); walk(c, f); } };
function parse(h, into, doc) {
  const re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+|<)/g;
  const stack = [into]; let m;
  while ((m = re.exec(h))) {
    const top = stack[stack.length - 1];
    if (m[1]) { const t = m[1].toLowerCase(); for (let i = stack.length - 1; i > 0; i--) if (stack[i].localName === t) { stack.length = i; break; } }
    else if (m[2]) { const e = new El(m[2], doc), ar = /([^\s=>/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g; let a; while ((a = ar.exec(m[3] || ''))) e.attrs[a[1].toLowerCase()] = a[2] === undefined ? '' : a[2].replace(/^["']|["']$/g, ''); top.appendChild(e); if (!m[4] && !VOID.has(e.localName)) stack.push(e); }
    else if (m[5] !== undefined) top.appendChild(new Text0(m[5]));
  }
}
// 고르개: 쉼표 · 자손(빈칸) · 자식(>) · 태그 · #id · .class · [이름] · [이름="값"] · :disabled · :not(…)
function one(e, c) {
  const re = /^([a-zA-Z][\w-]*|\*)?((?:#[\w-]+|\.[\w-]+|\[[^\]]+\]|:not\([^)]*\)|:disabled|:first-child|:last-child)*)$/, m = c.match(re); if (!m) throw new Error('고르개를 모름: ' + c);
  if (m[1] && m[1] !== '*' && e.localName !== m[1].toLowerCase()) return false;
  const parts = m[2].match(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:not\([^)]*\)|:disabled|:first-child|:last-child/g) || [];
  for (const p of parts) {
    if (p[0] === '#') { if (e.id !== p.slice(1)) return false; }
    else if (p[0] === '.') { if (!e.classList.contains(p.slice(1))) return false; }
    else if (p[0] === '[') { const a = p.slice(1, -1).match(/^([\w-]+)(?:([\^$*]?=)"?([^"]*)"?)?$/); const v = e.getAttribute(a[1]); if (v === null) return false; if (a[2] === '=' && v !== a[3]) return false; if (a[2] === '^=' && !v.startsWith(a[3])) return false; }
    else if (p === ':disabled') { if (!e.disabled) return false; }
    else if (p.startsWith(':not(')) { if (one(e, p.slice(5, -1))) return false; }
    else if (p === ':first-child') { if (!e.parentNode || e.parentNode.children[0] !== e) return false; }
  }
  return true;
}
function matches(e, sel, scope) {
  return sel.split(',').some(s => { const toks = s.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/); let i = toks.length - 1; if (!one(e, toks[i])) return false; let cur = e; i--;
    while (i >= 0) { if (toks[i] === '>') { i--; cur = cur.parentElement; if (!cur || !one(cur, toks[i])) return false; i--; continue; } let p = cur.parentElement, hit = null; while (p) { if (one(p, toks[i])) { hit = p; break; } p = p.parentElement; } if (!hit) return false; cur = hit; i--; }
    return true; });
}
function fire(target, ev) {
  const path = []; for (let n = target; n; n = n.parentNode) path.push(n); path.push(target.doc.win);
  ev.target = target; ev.defaultPrevented = false; ev.preventDefault = () => { ev.defaultPrevented = true; }; ev.stopPropagation = () => { ev.stop = true; };
  for (const n of path) { ev.currentTarget = n; for (const f of (n.ls && n.ls[ev.type]) || []) f.call(n, ev); if (ev.stop) break; }
  return !ev.defaultPrevented;
}
// 묶은 페이지 하나를 연다: { win, doc, run(js), errors, key(이름), click(고르개), $ }
function open(file, search) {
  const html = fs.readFileSync(file, 'utf8'), errors = [];
  const doc = { activeElement: null, ls: {}, hide: () => false };
  doc.documentElement = new El('html', doc); doc.body = new El('body', doc); doc.documentElement.appendChild(new El('head', doc)); doc.documentElement.appendChild(doc.body);
  const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
  // CSS 가운데 화면에서 숨기는 규칙 둘만 따른다: 컨트롤러가 없으면 .padonly, 자판을 안 쓰면 .keyonly
  doc.hide = e => (e.classList.contains('padonly') && !doc.body.classList.contains('padon')) || (e.classList.contains('keyonly') && !doc.body.classList.contains('keys'));
  const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script>'));
  parse(body, doc.body, doc);
  Object.assign(doc, { getElementById: id => doc.documentElement.querySelector('#' + id), querySelector: s => doc.documentElement.querySelector(s), querySelectorAll: s => doc.documentElement.querySelectorAll(s), createElement: t => new El(t, doc), createElementNS: (ns, t) => new El(t, doc), createTextNode: t => new Text0(enc(t)), addEventListener: (t, f) => { (doc.ls[t] = doc.ls[t] || []).push(f); }, removeEventListener() {}, hidden: false, visibilityState: 'visible', head: doc.documentElement.firstChild, nodeType: 9 });
  doc.documentElement.parentNode = null; doc.body.parentNode = doc.documentElement;
  const store = {}, timers = new Set();
  const win = { document: doc, console, URLSearchParams, Promise, Math, Date, JSON, Object, Array, Set, Map, Proxy, Error, Number, String, RegExp, Symbol, parseInt, parseFloat, isFinite, isNaN, Uint8Array, Int16Array, Float32Array, ArrayBuffer, DataView, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'), TextDecoder, TextEncoder,
    location: { search: search || '', href: 'file://' + file + (search || ''), protocol: 'file:', hash: '' }, navigator: { getGamepads: () => win.__pads || [], userAgent: 'node', vibrate: () => true }, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    performance: { now: () => Number(process.hrtime.bigint() / 1000n) / 1000 }, setTimeout: (f, ms) => { const t = setTimeout(() => { timers.delete(t); try { f(); } catch (e) { errors.push(e.stack || String(e)); } }, ms); timers.add(t); return t; }, clearTimeout: t => { clearTimeout(t); timers.delete(t); },
    setInterval: (f, ms) => { const t = setInterval(() => { try { f(); } catch (e) { errors.push(e.stack || String(e)); } }, ms); timers.add(t); return t; }, clearInterval: t => { clearInterval(t); timers.delete(t); },
    requestAnimationFrame: f => win.setTimeout(() => f(win.performance.now()), 16), cancelAnimationFrame: t => win.clearTimeout(t), matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), getComputedStyle: () => ({ getPropertyValue: () => '' }),
    innerWidth: 1024, innerHeight: 640, devicePixelRatio: 1, frameElement: null, ls: {}, addEventListener(t, f) { (win.ls[t] = win.ls[t] || []).push(f); }, removeEventListener() {}, scrollTo() {} };
  win.window = win; win.self = win; win.globalThis = win; doc.win = win; doc.defaultView = win;
  doc.ls = doc.ls; const docNode = { nodeType: 9, ls: doc.ls, parentNode: null };
  doc.documentElement.parentNode = docNode; Object.defineProperty(doc.documentElement, 'isConnected', { get: () => true });
  El.prototype.__root = doc.documentElement;
  // 붙은 것인지는 html 까지 올라가 본다
  Object.defineProperty(El.prototype, 'isConnected', { configurable: true, get() { let e = this; while (e.parentNode && e.parentNode.nodeType === 1) e = e.parentNode; return e === this.doc.documentElement; } });
  docNode.ls = doc.ls; doc.activeElement = doc.body;
  const ctx = vm.createContext(win);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  scripts.forEach((s, i) => { try { vm.runInContext(s, ctx, { filename: 'script' + i + '.js' }); } catch (e) { errors.push(e.stack || String(e)); } });
  const guard = f => { try { return f(); } catch (e) { errors.push(e.stack || String(e)); } };
  const $ = s => doc.querySelector(s), $$ = s => doc.querySelectorAll(s);
  return { win, doc, ctx, css, errors, $, $$, store, run: js => guard(() => vm.runInContext(js, ctx)), click: s => guard(() => { const e = typeof s === 'string' ? $(s) : s; if (!e) throw new Error('없음 ' + s); e.click(); return true; }),
    key: (k, o) => guard(() => { const ev = Object.assign({ type: 'keydown', key: k, isTrusted: true }, o || {}); fire(doc.activeElement && doc.activeElement.isConnected ? doc.activeElement : doc.body, ev); }), close: () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); } };
}
module.exports = { open };
