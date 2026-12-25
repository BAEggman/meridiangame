// 가짜 듀얼센스(dual.cjs · ../../maek/test/fine.cjs 가 함께 쓴다). 진짜 크롬에서 확인한 것을 흉내 낸다.
//   room(브라우저)  https://games.test/<게임>/ 에 게임들을 한 사이트처럼 올린 창. FAKE 가 미리 들어 있다      창 안의 기록: __sent 두 모터로 보낸 것 · __started 떨림판으로 보낸 것 [장치, 왼손의 힘, 오른손의 힘, 앞 셋째 왼 · 오른, 뒤 셋째 왼 · 오른] · __asked 마이크를 물은 수
const path = require('path'), fs = require('fs');
const ALL = ['danro', 'mulle', 'gogae', 'geomsu', 'jaepan', 'munjigi', 'jinbeop', 'guri', 'mulgil', 'hwalja', 'hwatu', 'maek'];
const file = id => ['dist/index.html', 'index.html'].map(p => path.join(__dirname, '../..', id, p)).find(p => fs.existsSync(p));
// 가짜: 소리 장치 목록 · 네 채널 소리 틀 · 듀얼센스 패드. localStorage 의 fake.* 로 바꾼다(게임을 옮겨 가도 남는다)
const FAKE = () => {
  const F = k => localStorage.getItem('fake.' + k); window.__sent = []; window.__started = []; window.__asked = 0;
  const list = () => [['default', 'Default - MacBook Pro Speakers'], ['a', 'MacBook Pro Speakers']].concat(F('out') ? [] : [['d5', 'DualSense Wireless Controller']]);
  const dev = new EventTarget(); dev.enumerateDevices = async () => list().map(([deviceId, label]) => ({ kind: 'audiooutput', deviceId: F('heard') ? deviceId : '', label: F('heard') ? label : '' }));
  dev.getUserMedia = async () => { window.__asked++; if (F('deny')) { const e = new Error('no'); e.name = 'NotAllowedError'; throw e; } localStorage.setItem('fake.heard', 1); return { getTracks: () => [{ stop() {} }] }; };
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: dev });
  const O = OfflineAudioContext; class A extends O {
    constructor(o) { super(4, 8000 * 3, 8000); const me = this; this.__fine = !!(o && o.latencyHint === 'interactive'); Object.defineProperty(this.destination, 'maxChannelCount', { get: () => me.__id === 'd5' && !F('two') ? 4 : 2 }); }
    get state() { return F('cold') && !window.__touched ? 'suspended' : 'running'; } async setSinkId(id) { this.__id = id; if (!this.__fine) window.__moved = id; } resume() { return this.state === 'running' ? Promise.resolve() : new Promise(() => {}); } async close() { this.__shut = 1; }
    createBufferSource() { const s = super.createBufferSource(), me = this, go = s.start.bind(s); s.start = (...a) => { if (me.__fine && !me.__shut) { const b = s.buffer, e = c => { const d = b.getChannelData(c); let q = 0; for (let i = 0; i < d.length; i++) q += d[i] * d[i]; return q; }; const n = b.length, k = Math.floor(n / 3), z = (c, a, y) => { const d = b.getChannelData(c); let q = 0; for (let i = a; i < y; i++) q += d[i] * d[i]; return +q.toFixed(2); }; window.__started.push([me.__id, +e(0).toFixed(2), +e(1).toFixed(2), z(0, 0, k), z(1, 0, k), z(0, n - k, n), z(1, n - k, n)]); } return go(...a); }; return s; }
  }
  window.AudioContext = A; addEventListener('pointerdown', e => { if (e.isTrusted) window.__touched = true; }, true);
  const pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: async (t, o) => { window.__sent.push([o.weakMagnitude, o.strongMagnitude]); } } };
  if (F('other')) pad.id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)'; window.__pad = pad; Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => F('nopad') ? [] : [pad] });
};
const room = async browser => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } }); await ctx.addInitScript(FAKE); await ctx.route('https://games.test/**', r => { const [, id, rest] = new URL(r.request().url()).pathname.split('/'); if (id === 'kit') return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '..', rest), 'utf8') }); const f = ALL.includes(id) && (!rest || rest === 'index.html') ? file(id) : null, g = ALL.includes(id) && rest && path.join(__dirname, '../..', id, rest); return f ? r.fulfill({ contentType: 'text/html', body: fs.readFileSync(f, 'utf8') }) : g && fs.existsSync(g) ? r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(g, 'utf8') }) : r.fulfill({ contentType: 'text/html', body: '<p>빈 쪽</p>' }); }); await ctx.route(/fonts\.g/, r => r.abort()); return ctx; };
module.exports = { ALL, FAKE, room };
