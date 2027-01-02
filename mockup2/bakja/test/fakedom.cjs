// 아주 작은 가짜 DOM(test/nodom.cjs 가 쓴다): 브라우저가 없는 기계에서 app.js 의 길을 돌려 실행 중 오류만 잡는다.
// 배치 · 그림은 보지 못한다(getBoundingClientRect 는 0). 묶은 index.html 의 script 를 그대로 vm 에서 돌린다.
const fs = require('fs'), vm = require('vm');
const VOID = new Set(['br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr']);
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
let doc;
class Node_ { constructor() { this.children = []; this.parentNode = null; } }
class Text_ extends Node_ { constructor(t) { super(); this.nodeType = 3; this.data = t; } get textContent() { return this.data; } }
class El extends Node_ {
  constructor(tag) { super(); this.nodeType = 1; this.tagName = tag.toUpperCase(); this.attrs = {}; this.style = { setProperty: (k, v) => { this.style[k] = v; } }; this._ls = {}; this.scrollTop = 0; }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = String(v); }
  getContext() { return new Proxy({}, { get: (t, k) => k === 'canvas' ? this : typeof k === 'string' && /^(fillStyle|strokeStyle|globalAlpha|lineWidth|font|globalCompositeOperation)$/.test(k) ? t[k] : (t[k] !== undefined ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } }); }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = v; }
  get classList() { const el = this, get = () => (el.attrs.class || '').split(/\s+/).filter(Boolean), set = a => { el.attrs.class = a.join(' '); };
    return { contains: c => get().includes(c), add: (...cs) => set([...new Set(get().concat(cs))]), remove: (...cs) => set(get().filter(x => !cs.includes(x))), toggle: (c, on) => { const has = get().includes(c); on = on === undefined ? !has : !!on; if (on && !has) set(get().concat(c)); if (!on && has) set(get().filter(x => x !== c)); return on; } }; }
  get dataset() { const el = this; return new Proxy({}, { get: (t, k) => el.attrs['data-' + String(k).replace(/[A-Z]/g, m => '-' + m.toLowerCase())], set: (t, k, v) => { el.attrs['data-' + String(k).replace(/[A-Z]/g, m => '-' + m.toLowerCase())] = String(v); return true; } }); }
  get hidden() { return 'hidden' in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get disabled() { return 'disabled' in this.attrs; } set disabled(v) { if (v) this.attrs.disabled = ''; else delete this.attrs.disabled; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  get textContent() { return this.children.map(c => c.textContent).join(''); } set textContent(v) { this.children = []; if (v !== '') this.append(new Text_(String(v))); }
  get innerHTML() { return this._html || ''; } set innerHTML(h) { this.children = []; this._html = h; parse(String(h), this); }
  get firstChild() { return this.children[0] || null; } get lastChild() { return this.children[this.children.length - 1] || null; }
  get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return e === doc; }
  append(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; } appendChild(c) { return this.append(c); }
  remove() { const p = this.parentNode; if (p) { p.children = p.children.filter(x => x !== this); this.parentNode = null; } }
  get offsetParent() { let e = this; while (e) { if (e.hidden || (e.style && e.style.display === 'none')) return null; e = e.parentNode; } return this.isConnected ? doc.body : null; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); } removeEventListener() {}
  focus() { doc.activeElement = this; } blur() {}
  click() { if (this.disabled) return; dispatch('click', this); }
  scrollIntoView() {} animate() { return { finished: Promise.resolve(), cancel() {}, onfinish: null }; } getAnimations() { return []; }
  matches(sel) { return sel.split(',').some(s => matchChain(this, s.trim())); }
  closest(sel) { let e = this; while (e && e.nodeType === 1) { if (e.matches(sel)) return e; e = e.parentNode; } return null; }
  querySelectorAll(sel) { const out = []; const walk = e => { for (const c of e.children) if (c.nodeType === 1) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function parse(h, root) {
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  let m, cur = root; const stack = [root];
  while ((m = re.exec(h))) {
    if (m[1]) { const t = m[1].toUpperCase(); for (let i = stack.length - 1; i > 0; i--) if (stack[i].tagName === t) { stack.length = i; break; } cur = stack[stack.length - 1]; }
    else if (m[2]) { const el = new El(m[2]); const ar = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g; let a; while ((a = ar.exec(m[3] || ''))) el.attrs[a[1]] = decode(a[2] ?? a[3] ?? a[4] ?? ''); cur.append(el); if (!m[4] && !VOID.has(m[2].toLowerCase()) && m[2].toLowerCase() !== 'style') { stack.push(el); cur = el; } else if (m[2].toLowerCase() === 'style' && !m[4]) { const end = h.indexOf('</style>', re.lastIndex); re.lastIndex = end < 0 ? h.length : end + 8; } }
    else if (m[5]) cur.append(new Text_(decode(m[5])));
  }
}
// 고르는 말: 태그 · #id · .class · [k] · [k="v"] · :not(...) · 띄어 쓴 자손
function matchOne(e, s) {
  const re = /^([a-zA-Z0-9*-]+)?((?:#[\w-]+|\.[\w-]+|\[[^\]]+\]|:not\([^)]*\))*)$/, m = re.exec(s); if (!m) throw new Error('고르는 말을 모름: ' + s);
  if (m[1] && m[1] !== '*' && e.tagName !== m[1].toUpperCase()) return false;
  const parts = m[2].match(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:not\([^)]*\)/g) || [];
  return parts.every(p => p[0] === '#' ? e.id === p.slice(1) : p[0] === '.' ? e.classList.contains(p.slice(1)) : p[0] === ':' ? !matchOne(e, p.slice(5, -1)) : (() => { const [, k, v] = /^\[([^=\]]+)(?:="?([^"\]]*)"?)?\]$/.exec(p); return v === undefined ? e.hasAttribute(k) : e.getAttribute(k) === v; })());
}
function matchChain(e, sel) { const ps = sel.split(/\s+/); if (!matchOne(e, ps[ps.length - 1])) return false; let a = e.parentNode; for (let i = ps.length - 2; i >= 0; i--) { while (a && a.nodeType === 1 && !matchOne(a, ps[i])) a = a.parentNode; if (!a || a.nodeType !== 1) return false; a = a.parentNode; } return true; }
const DL = {}; function dispatch(type, target, extra) { const ev = Object.assign({ type, target, key: '', preventDefault() {}, stopPropagation() {}, repeat: false }, extra || {}); for (const f of (DL[type] || []).slice()) f(ev); return ev; }

module.exports = function boot(file, search) {
  const html = fs.readFileSync(file, 'utf8'), body = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script>'));
  doc = new El('#document'); const htmlEl = doc.append(new El('html')), bodyEl = htmlEl.append(new El('body')); doc.body = bodyEl; doc.documentElement = htmlEl; doc.head = htmlEl;
  parse(body, bodyEl);
  Object.assign(doc, { hidden: false, activeElement: null, getElementById: id => doc.querySelector('#' + id), createElement: t => new El(t), addEventListener: (t, f) => { (DL[t] = DL[t] || []).push(f); }, removeEventListener() {}, getAnimations: () => [] });
  const errors = [], store = {}, raf = [];
  const win = { document: doc, location: { search: search === undefined ? '?fast=1&lv=2' : search, href: 'file:///x/index.html' + (search === undefined ? '?fast=1&lv=2' : search), protocol: 'file:' }, navigator: { getGamepads: () => win.__pads || [], userAgent: 'node', vibrate: () => true },
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    requestAnimationFrame: f => { raf.push(f); return raf.length; }, cancelAnimationFrame() {}, performance: { now: () => Date.now() }, matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, innerWidth: 1024, innerHeight: 640, devicePixelRatio: 1, addEventListener: (t, f) => { (DL['w' + t] = DL['w' + t] || []).push(f); }, removeEventListener() {},
    getComputedStyle: () => ({ getPropertyValue: () => '' }), console, Math, JSON, Date, Promise, URLSearchParams, Proxy, Object, Array, Set, Map, Number, String, Error, RegExp, parseInt, parseFloat, isFinite, Uint8Array, Float32Array, Int16Array, DataView, ArrayBuffer, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64') };
  win.window = win; win.self = win; win.globalThis = win; win.frameElement = null;
  const ctx = vm.createContext(win);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  scripts.forEach((s, i) => { try { vm.runInContext(s, ctx, { filename: 'script' + i + '.js' }); } catch (e) { errors.push('스크립트 ' + i + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); } });
  return { win, doc, errors, raf, dispatch, store, key: (k, o) => dispatch('keydown', doc.activeElement || bodyEl, Object.assign({ key: k }, o || {})), q: s => doc.querySelector(s), qa: s => doc.querySelectorAll(s) };
};
