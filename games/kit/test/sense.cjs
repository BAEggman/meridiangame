// 가짜 듀얼센스(dual.cjs · ../../maek/test/fine.cjs 가 함께 쓴다). 진짜 크롬에서 확인한 것을 흉내 낸다.
//   room(브라우저)  https://games.test/<게임>/ 에 게임들을 한 사이트처럼 올린 창. FAKE 가 미리 들어 있다      창 안의 기록: __sent 두 모터로 보낸 것 · __started 떨림판으로 보낸 것 [장치, 왼손의 힘, 오른손의 힘, 앞 셋째 왼 · 오른, 뒤 셋째 왼 · 오른, 떨림판이 쉬고 있었나] · __asked 마이크를 물은 수 · __hidAsked 컨트롤러를 고르라고 물은 수 · __woke 깨우는 보고
//   듀얼센스는 모터 떨림을 받으면 떨림판이 쉰다(fake.flipped). 깨우는 보고를 받거나 케이블을 뺐다 꽂으면 돌아온다. 소리 틀은 이 창이나 이 창을 품은 창을 마우스로 누른 뒤에만 열린다(진짜 크롬에서 확인 · 2026-12-26)
const path = require('path'), fs = require('fs');
const ALL = ['danro', 'mulle', 'gogae', 'geomsu', 'jaepan', 'munjigi', 'jinbeop', 'guri', 'mulgil', 'hwalja', 'kongpat', 'calvin', 'mulkko', 'sinho', 'simsa', 'gongbang', 'matgo', 'hwanyak', 'hwatu', 'maek'];
const file = id => ['dist/index.html', 'index.html'].map(p => path.join(__dirname, '../..', id, p)).find(p => fs.existsSync(p));
// 가짜: 소리 장치 목록 · 네 채널 소리 틀 · 듀얼센스 패드. localStorage 의 fake.* 로 바꾼다(게임을 옮겨 가도 남는다)
const FAKE = () => {
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (window.WebGL2RenderingContext) WebGL2RenderingContext.prototype[k] = () => {};      // 입체 게임의 붓질은 뺀다(그림 장치가 없는 기계에서 몇 초씩 걸린다)
  const F = k => localStorage.getItem('fake.' + k); window.__sent = []; window.__started = []; window.__asked = 0; window.__hidAsked = 0; window.__woke = [];
  const list = () => { if (F('out')) localStorage.removeItem('fake.flipped'); return [['default', 'Default - MacBook Pro Speakers'], ['a', 'MacBook Pro Speakers']].concat(F('out') ? [] : [['d5', 'DualSense Wireless Controller']]); };
  const touched = () => { try { for (let w = window; ; w = w.parent) { if (w.__touched) return true; if (w === w.parent) return false; } } catch (e) { return false; } };
  const dev = new EventTarget(); dev.enumerateDevices = async () => { while (F('gate') && !F('go')) await new Promise(r => setTimeout(r, 20)); return list().map(([deviceId, label]) => ({ kind: 'audiooutput', deviceId: F('heard') ? deviceId : '', label: F('heard') ? label : '' })); };      // fake.gate: 장치 목록이 늦게 온다(fake.go 를 적을 때까지)
  dev.getUserMedia = async () => { window.__asked++; if (F('deny')) { const e = new Error('no'); e.name = 'NotAllowedError'; throw e; } localStorage.setItem('fake.heard', 1); return { getTracks: () => [{ stop() {} }] }; };
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: dev });
  const O = OfflineAudioContext; class A extends O {
    constructor(o) { super(4, 8000 * 3, 8000); const me = this; this.__fine = !!(o && o.latencyHint === 'interactive'); Object.defineProperty(this.destination, 'maxChannelCount', { get: () => me.__id === 'd5' && !F('two') ? 4 : 2 }); }
    get state() { return F('cold') && !touched() ? 'suspended' : 'running'; } async setSinkId(id) { this.__id = id; if (!this.__fine) window.__moved = id; } resume() { return this.state === 'running' ? Promise.resolve() : new Promise(() => {}); } async close() { this.__shut = 1; }
    createBufferSource() { const s = super.createBufferSource(), me = this, go = s.start.bind(s); s.start = (...a) => { if (me.__fine && !me.__shut) { const b = s.buffer, e = c => { const d = b.getChannelData(c); let q = 0; for (let i = 0; i < d.length; i++) q += d[i] * d[i]; return q; }; const n = b.length, k = Math.floor(n / 3), z = (c, a, y) => { const d = b.getChannelData(c); let q = 0; for (let i = a; i < y; i++) q += d[i] * d[i]; return +q.toFixed(2); }; window.__started.push([me.__id, +e(0).toFixed(2), +e(1).toFixed(2), z(0, 0, k), z(1, 0, k), z(0, n - k, n), z(1, n - k, n), !!F('flipped')]); } return go(...a); }; return s; }
  }
  window.AudioContext = A; addEventListener('pointerdown', e => { if (e.isTrusted) window.__touched = true; }, true);
  // 모터 떨림은 진짜와 같은 자리(GamepadHapticActuator.prototype)를 지나간다: 한의카드 첫 화면이 그 자리를 지켜본다
  const proto = window.GamepadHapticActuator && GamepadHapticActuator.prototype, act = proto ? Object.create(proto) : {};
  const play = async (t, o) => { window.__sent.push([o.weakMagnitude, o.strongMagnitude]); if (!F('other') && !F('out')) localStorage.setItem('fake.flipped', 1); };
  if (proto) proto.playEffect = function (t, o) { return play(t, o); }; else act.playEffect = play;
  for (const [k, v] of [['effects', ['dual-rumble']], ['reset', undefined], ['pulse', undefined]]) Object.defineProperty(act, k, { value: v });      // 진짜 것의 나머지 자리는 가짜가 부르면 멈춘다. 예전 가짜와 같은 꼴로 둔다
  const pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: act };
  // 깨우기(WebHID): fake.hid 전에 고른 적이 있다 · fake.hidno 목록에서 고르지 않고 닫는다
  const hidDev = { vendorId: 0x054C, productId: 0x0CE6, productName: 'DualSense Wireless Controller', opened: false, async open() { this.opened = true; }, collections: [{ outputReports: [{ reportId: 2, items: [{ reportSize: 8, reportCount: 47 }] }] }], async sendReport(id, data) { window.__woke.push([id, data.length]); if (id === 2) localStorage.removeItem('fake.flipped'); } };
  Object.defineProperty(navigator, 'hid', { configurable: true, value: { getDevices: async () => F('hid') ? [hidDev] : [], requestDevice: async () => { window.__hidAsked++; if (F('hidno')) return []; localStorage.setItem('fake.hid', 1); return [hidDev]; } } });
  if (F('other')) pad.id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)'; window.__pad = pad; Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => F('nopad') ? [] : [pad] });
};
const room = async browser => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } }); await ctx.addInitScript(FAKE); await ctx.route('https://games.test/**', r => { const [, id, rest] = new URL(r.request().url()).pathname.split('/'); if (id === 'kit') return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '..', rest), 'utf8') }); const f = ALL.includes(id) && (!rest || rest === 'index.html') ? file(id) : null, g = ALL.includes(id) && rest && path.join(__dirname, '../..', id, rest); return f ? r.fulfill({ contentType: 'text/html', body: fs.readFileSync(f, 'utf8') }) : g && fs.existsSync(g) ? r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(g, 'utf8') }) : r.fulfill({ contentType: 'text/html', body: '<p>빈 쪽</p>' }); }); await ctx.route(/fonts\.g/, r => r.abort()); return ctx; };
// 처음 들어오면 첫 화면 대신 연습 판을 바로 여는 게임: 「연습을 이미 했다」는 저장(게임의 저장 열쇠 · 값). 첫 화면의 단추를 보는 검사가 미리 넣는다
const SEEN = { jinbeop: ['jinbeop.v1', { prac: true, pdone: 2 }], guri: ['guri.v1', { prac: true, pdone: true }], mulgil: ['mulgil.v1', { prac: true, pdone: 2 }] };
module.exports = { ALL, FAKE, room, SEEN };
