/* 운기 공방 — 규칙(화면 없이 node 로도 돈다). 五運六氣의 글자와 셈은 QI, 판 위의 자리는 HX, 기계가 도는 것은 Sim.
   자리는 육각 칸 (q, r). 방향 0 은 위(司天)이고 시계 방향으로 60°씩: 0 위 · 1 오른쪽 위 · 2 오른쪽 아래 · 3 아래(在泉) · 4 왼쪽 아래 · 5 왼쪽 위.
   구슬은 글 하나로 적는다: s0~s9 天干 · b0~b11 地支 · u 오행(0木 1火 2土 3金 4水) + t 太過 | s 不及 | p 平氣 · q0~q5 六氣(객기의 차례). */
(function (root) {
  'use strict';
  const mod = (a, n) => ((a % n) + n) % n;

  // ---------- 五運六氣 ----------
  const STEM = [...'甲乙丙丁戊己庚辛壬癸'], STEMK = [...'갑을병정무기경신임계'], BR = [...'子丑寅卯辰巳午未申酉戌亥'], BRK = [...'자축인묘진사오미신유술해'];
  const EL = [...'木火土金水'], ELK = [...'목화토금수'], YIN = [...'角徵宮商羽'], YINK = [...'각치궁상우'];
  const LIU = [['厥陰', '風木', '궐음', '풍목', 0], ['少陰', '君火', '소음', '군화', 1], ['太陰', '濕土', '태음', '습토', 2], ['少陽', '相火', '소양', '상화', 1], ['陽明', '燥金', '양명', '조금', 3], ['太陽', '寒水', '태양', '한수', 4]];
  const HOST = [0, 1, 3, 2, 4, 5];                                      // 主氣의 차례: 厥陰 少陰 少陽 太陰 陽明 太陽
  const BREL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];                    // 地支의 오행
  const ST6 = [['初之氣', '초지기'], ['二之氣', '이지기'], ['三之氣', '삼지기'], ['四之氣', '사지기'], ['五之氣', '오지기'], ['終之氣', '종지기']];
  const QI = {
    STEM, STEMK, BR, BRK, EL, ELK, YIN, YINK, LIU, HOST, BREL, ST6,
    run: s => (s % 5 + 2) % 5,                                         // 天干 → 大運의 오행(甲己土 乙庚金 丙辛水 丁壬木 戊癸火)
    da: s => 'u' + QI.run(s) + (s % 2 ? 's' : 't'),                     // 天干 → 大運 구슬. 陽干은 太過 · 陰干은 不及
    si: b => mod(b % 6 + 1, 6),                                         // 地支 → 司天(巳亥 0 · 子午 1 · 丑未 2 · 寅申 3 · 卯酉 4 · 辰戌 5)
    zai: b => mod(QI.si(b) + 3, 6),                                     // 在泉 = 司天에서 셋 건너
    ke: (b, n) => mod(QI.si(b) - 2 + n, 6),                             // n 번째(0 = 初) 客氣. 三之氣가 司天
    yun: (s, n) => { const e = QI.run(s), t = (s % 2 === 0) !== (n % 2 === 1); return e + n < 5 ? 'u' + (e + n) + (t ? 't' : 's') : null; },      // n 번째(0 = 初) 客運. 羽에서 角으로 넘어간 뒤의 太少는 교재에 두 가지로 적혀 있어 쓰지 않는다
    child: k => 'u' + (+k[1] + 1) % 5 + (k[2] === 't' ? 's' : k[2] === 's' ? 't' : 'p'),      // 太少相生
    kills: (a, b) => (a + 2) % 5 === b,                                 // a 克 b
    // 平氣: 太過인데 司天이 運을 克하면(被抑) · 不及인데 司天이나 歲支가 運과 같은 오행이면(得助)
    level: (u, k) => { const e = +u[1]; if (u[2] === 't') return k[0] === 'q' && QI.kills(LIU[+k[1]][4], e); if (u[2] === 's') return (k[0] === 'q' ? LIU[+k[1]][4] : k[0] === 'b' ? BREL[+k.slice(1)] : -1) === e; return false; },
    year: (s, b) => STEM[s] + BR[b], yeark: (s, b) => STEMK[s] + BRK[b],
    mid: (s, b) => { const u = QI.da(s); return QI.level(u, 'q' + QI.si(b)) || QI.level(u, 'b' + b) ? u.slice(0, 2) + 'p' : u; },
    // 구슬의 이름: h 한자 · k 독음
    name: k => { const n = +k.slice(1).replace(/\D/g, ''); return k[0] === 's' ? { h: STEM[n], k: STEMK[n] } : k[0] === 'b' ? { h: BR[n], k: BRK[n] } : k[0] === 'q' ? { h: LIU[n][0] + LIU[n][1], k: LIU[n][2] + LIU[n][3] } : { h: EL[n] + { t: '太過', s: '不及', p: '平氣' }[k[2]], k: ELK[n] + { t: '태과', s: '불급', p: '평기' }[k[2]] }; },
    el: k => k[0] === 'u' ? +k[1] : k[0] === 'q' ? LIU[+k[1]][4] : k[0] === 'b' ? BREL[+k.slice(1)] : [0, 0, 1, 1, 2, 2, 3, 3, 4, 4][+k.slice(1)],
  };

  // ---------- 육각 칸 ----------
  const DIR = [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]];
  const rot = (q, r, n) => { for (n = mod(n, 6); n > 0; n--) [q, r] = [-r, q + r]; return [q, r]; };
  const HX = { DIR, rot, key: (q, r) => q + ',' + r, W: 7, H: 4, xy: (q, r) => [q * Math.sqrt(3) / 2, r + q / 2] };      // xy: 이웃 칸 사이를 1 로 친 자리
  HX.top = q => -HX.H - Math.floor(q / 2);                              // 세로줄 q 의 맨 윗칸 r. 줄마다 아홉 칸
  HX.on = (q, r) => Math.abs(q) <= HX.W && r >= HX.top(q) && r <= HX.top(q) + HX.H * 2;
  HX.all = []; for (let q = -HX.W; q <= HX.W; q++) for (let i = 0; i <= HX.H * 2; i++) HX.all.push([q, HX.top(q) + i]);

  // ---------- 부품 ----------
  // cells: 돌리지 않았을 때 차지하는 칸. 첫 칸이 놓는 자리다
  const PART = {
    well: { n: '재료', cost: 0, cells: [[0, 0]] },
    goal: { n: '제단', cost: 0 },
    bond: { n: '잇는 틀', h: '結', cost: 10, cells: [[0, 0], [0, 1]], say: '두 칸에 놓인 구슬을 막대로 잇는다.' },
    bond3: { n: '셋 잇는 틀', h: '結', cost: 20, cells: [[0, 0], [0, 1], [0, 2]], say: '한 줄로 놓인 구슬 셋을 이웃끼리 잇는다.' },
    sheng: { n: '낳는 틀', h: '生', cost: 15, cells: [[0, 0]], say: '五運 구슬이 들어올 때마다 相生으로 한 걸음 가고, 太過와 不及이 바뀐다(太少相生).' },
    zhuan: { n: '넘기는 틀', h: '轉', cost: 15, cells: [[0, 0]], say: '六氣 구슬이 들어올 때마다 客氣의 차례로 한 걸음 간다.' },
    he: { n: '합 틀', h: '合', cost: 20, cells: [[0, 0], [0, 1], [1, 0]], role: ['年', '짝', '運'], say: '年 칸에 그해의 天干, 짝 칸에 合하는 天干을 놓으면 大運이 나온다.' },
    dui: { n: '마주 틀', h: '對', cost: 20, cells: [[0, 0], [0, -1], [0, 1]], role: ['氣', '支', '支'], say: '위아래에 마주 보는(相沖) 地支 둘을 놓으면 가운데에 그 司天의 氣가 나온다.' },
    ping: { n: '고르는 틀', h: '平', cost: 20, cells: [[0, 0], [0, -1]], role: ['運', '氣'], say: '太過인 運은 그것을 克하는 司天 옆에서, 不及인 運은 같은 오행의 司天이나 歲支 옆에서 平氣가 된다. 옆에 놓은 구슬은 쓰이고 없어진다.' },
    arm: { n: '한손 팔', cost: 20, cells: [[0, 0]], grip: [0], say: '구슬을 집어 돌린다. 길이는 한 칸에서 세 칸.' },
    arm2: { n: '두손 팔', cost: 30, cells: [[0, 0]], grip: [0, 3], say: '맞은편에도 손이 있다.' },
    arm3: { n: '세손 팔', cost: 35, cells: [[0, 0]], grip: [0, 2, 4], say: '손 셋이 120°씩 벌어져 있다.' },
    arm6: { n: '여섯손 팔', cost: 45, cells: [[0, 0]], grip: [0, 1, 2, 3, 4, 5], say: '여섯 방향에 모두 손이 있다.' },
    long: { n: '늘임 팔', cost: 40, cells: [[0, 0]], grip: [0], ext: true, say: '돌면서 늘이고 줄일 수 있다.' },
  };
  const isArm = t => !!PART[t].grip;
  const CMD = {
    g: { n: '집기', key: 'W' }, d: { n: '놓기', key: 'S' }, '<': { n: '왼쪽 돌기', key: 'Q' }, '>': { n: '오른쪽 돌기', key: 'E' },
    '(': { n: '구슬 왼쪽 돌리기', key: 'A' }, ')': { n: '구슬 오른쪽 돌리기', key: 'D' }, '+': { n: '늘이기', key: 'R', ext: true }, '-': { n: '줄이기', key: 'F', ext: true }, '.': { n: '쉬기', key: 'X' },
  };
  const local = (p, L) => p.t === 'goal' ? L.goal.cells : PART[p.t].cells;
  const cellsOf = (p, L) => local(p, L).map(([a, b]) => { const [q, r] = rot(a, b, p.rot || 0); return [q + p.q, r + p.r]; });
  // 놓을 수 있는가: 판 안이고 다른 부품과 안 겹친다
  function fits(p, parts, L) {
    const used = new Set(); for (const o of parts) if (o !== p && o.id !== p.id) for (const c of cellsOf(o, L)) used.add(HX.key(...c));
    return cellsOf(p, L).every(c => HX.on(...c) && !used.has(HX.key(...c)));
  }
  const costOf = parts => parts.reduce((a, p) => a + PART[p.t].cost, 0);
  const prog = p => (p.prog || '').replace(/\.+$/, '');
  const period = parts => Math.max(0, ...parts.filter(p => isArm(p.t)).map(p => prog(p).length));
  // 한 바퀴가 끝났을 때 팔이 처음 자리에서 얼마나 어긋났나
  const drift = p => { let a = 0, l = 0, h = false; for (const c of prog(p)) { if (c === '>') a++; if (c === '<') a--; if (c === '+') l = Math.min(3 - (p.len || 1), l + 1); if (c === '-') l = Math.max(1 - (p.len || 1), l - 1); if (c === 'g') h = true; if (c === 'd') h = false; } return { a: mod(a + 3, 6) - 3, l, h }; };
  // 처음 자리로 돌아오는 명령
  const homeward = p => { const d = drift(p); return (d.h ? 'd' : '') + (d.a > 0 ? '<' : '>').repeat(Math.abs(d.a)) + (d.l > 0 ? '-' : '+').repeat(Math.abs(d.l)); };

  // ---------- 기계 ----------
  // step() 한 번이 한 박이다. 한 박 안의 차례: 놓기 → 집기 → 팔이 움직임(부딪침을 여덟 번 잰다) → 틀이 일함 → 제단이 받음 → 재료가 다시 참.
  const NEAR = .56;                                                     // 두 구슬의 한가운데가 이보다 가까우면 부딪친다
  class Sim {
    constructor(L, parts) {
      this.L = L; this.parts = parts.map(p => Object.assign({}, p, { cs: cellsOf(p, L) })); this.t = 0; this.n = 0; this.id = 0; this.fail = null; this.won = false; this.did = []; this.move = null;
      this.beads = new Map(); this.links = new Set(); this.P = Math.max(1, period(parts)); this.area = new Set();
      this.arms = this.parts.filter(p => isArm(p.t)).map(p => ({ p, at: HX.xy(p.q, p.r), a: p.rot || 0, len: p.len || 1, prog: prog(p), hold: {} }));
      for (const p of this.parts) for (const c of p.cs) this.area.add(HX.key(...c));
      this.need = L.goal.seq ? L.goal.seq.length * (L.goal.times || 1) : L.goal.times || 6; this.fill();
    }
    want() { const g = this.L.goal; return g.seq ? [g.seq[this.n % g.seq.length]] : g.beads; }
    at(q, r) { for (const b of this.beads.values()) if (b.q === q && b.r === r) return b; return null; }
    held(id) { return this.arms.some(m => Object.values(m.hold).includes(id)); }
    kin(id) { const out = new Set([id]); for (const x of out) for (const l of this.links) { const [a, b] = l.split('-').map(Number); if (a === x) out.add(b); if (b === x) out.add(a); } return [...out]; }
    linked(a, b) { return this.links.has(Math.min(a, b) + '-' + Math.max(a, b)); }
    lone(b) { return b && !this.held(b.id) && this.kin(b.id).length === 1; }
    add(k, q, r) { const b = { id: ++this.id, k, q, r }; this.beads.set(b.id, b); this.area.add(HX.key(q, r)); return b; }
    fill() { for (const p of this.parts) if (p.t === 'well' && !this.at(p.q, p.r)) this.add(p.w, p.q, p.r); }
    stop(why, o) { this.fail = Object.assign({ why, t: this.t }, o); return this.fail; }
    grips(m) { return PART[m.p.t].grip.map(g => { const [q, r] = rot(0, -m.len, m.a + g); return [g, m.p.q + q, m.p.r + r]; }); }

    step() {
      if (this.fail || this.won) return [];
      const ev = this.did = [], cmd = m => m.prog[this.t % this.P] || '.';
      for (const m of this.arms) if (cmd(m) === 'd') { for (const g in m.hold) ev.push({ t: 'drop', id: m.hold[g] }); m.hold = {}; }
      for (const m of this.arms) if (cmd(m) === 'g') for (const [g, q, r] of this.grips(m)) { const b = this.at(q, r); if (b && !m.hold[g]) { m.hold[g] = b.id; ev.push({ t: 'grab', id: b.id }); } }
      // 움직임
      const mv = new Map(), arms = []; let bad = null;
      for (const m of this.arms) {
        const c = cmd(m), was = { a: m.a, len: m.len }; let f = null;
        if (c === '>' || c === '<') { const s = c === '>' ? 1 : -1; m.a += s; f = () => ({ c: [m.p.q, m.p.r], s }); ev.push({ t: 'turn' }); }
        else if (c === ')' || c === '(') { const s = c === ')' ? 1 : -1; f = b => ({ c: [b.q, b.r], s }); if (Object.keys(m.hold).length) ev.push({ t: 'spin' }); }
        else if (c === '+' && PART[m.p.t].ext && m.len < 3) { m.len++; f = () => ({ d: rot(0, -1, m.a) }); ev.push({ t: 'turn' }); }
        else if (c === '-' && PART[m.p.t].ext && m.len > 1) { m.len--; f = () => ({ d: rot(0, 1, m.a) }); ev.push({ t: 'turn' }); }
        arms.push({ m, was, to: { a: m.a, len: m.len }, c });
        for (const g in m.hold) {
          const b = this.beads.get(m.hold[g]), T = f ? f(b) : { d: [0, 0] }, tag = JSON.stringify(T);
          for (const id of this.kin(b.id)) { const o = mv.get(id); if (o && o.tag !== tag) bad = bad || { ids: [id] }; mv.set(id, { T, tag, by: b.id }); }
        }
      }
      this.move = { arms, mv, from: new Map([...this.beads.values()].map(b => [b.id, [b.q, b.r]])) };
      if (bad) { this.t++; return this.stop('두 팔이 이어진 구슬을 서로 다른 쪽으로 당겼습니다.', { ids: bad.ids, tug: true }), ev; }
      const all = [...this.beads.values()], going = all.filter(b => mv.has(b.id) && mv.get(b.id).tag !== '{"d":[0,0]}'), root1 = new Map(); for (const b of all) if (!root1.has(b.id)) { const k = this.kin(b.id); for (const i of k) root1.set(i, k[0]); }
      for (let s = 1; s <= 8 && going.length; s++) {
        const pos = new Map(all.map(b => [b.id, this.where(b.id, s / 8)]));
        for (const a of going) {
          const [x, y] = pos.get(a.id);
          for (const b of all) if (root1.get(a.id) !== root1.get(b.id)) { const [u, v] = pos.get(b.id); if (Math.hypot(x - u, y - v) < NEAR) { this.t++; return this.stop('구슬끼리 부딪쳤습니다.', { ids: [a.id, b.id], f: s / 8 }), ev; } }
          for (const m of this.arms) if (Math.hypot(x - m.at[0], y - m.at[1]) < NEAR) { this.t++; return this.stop('구슬이 팔의 기둥에 부딪쳤습니다.', { ids: [a.id], f: s / 8 }), ev; }
        }
      }
      const came = new Set();
      for (const b of going) { const T = mv.get(b.id).T; let q, r; if (T.d) [q, r] = [b.q + T.d[0], b.r + T.d[1]]; else { const [a, c] = rot(b.q - T.c[0], b.r - T.c[1], T.s); [q, r] = [a + T.c[0], c + T.c[1]]; } if (q !== b.q || r !== b.r) came.add(b.id); mv.get(b.id).to = [q, r]; }
      for (const b of going) { [b.q, b.r] = mv.get(b.id).to; this.area.add(HX.key(b.q, b.r)); if (!HX.on(b.q, b.r)) { this.t++; return this.stop('구슬이 판 밖으로 나갔습니다.', { ids: [b.id], f: 1 }), ev; } }
      this.t++;
      this.work(came, ev); if (!this.fail) this.give(ev); if (!this.fail) this.fill();
      return ev;
    }
    // 이번 박의 f(0 ~ 1) 때 구슬이 있는 자리
    where(id, f) {
      const o = this.move && this.move.from.get(id), b = this.beads.get(id); if (!o) return HX.xy(b.q, b.r);
      const [x, y] = HX.xy(...o), g = this.move.mv.get(id); if (!g) return [x, y];
      if (g.T.d) { const [dx, dy] = HX.xy(...g.T.d); return [x + dx * f, y + dy * f]; }
      const [cx, cy] = HX.xy(...g.T.c), w = g.T.s * f * Math.PI / 3, c = Math.cos(w), s = Math.sin(w); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
    }
    work(came, ev) {
      const turn = (b, k, p) => { ev.push({ t: p.t, id: b.id, was: b.k, k, q: b.q, r: b.r }); b.k = k; };
      for (const p of this.parts) {
        const [A, B, C] = p.cs.map(c => this.at(...c));
        if (p.t === 'sheng' && A && came.has(A.id) && A.k[0] === 'u') turn(A, QI.child(A.k), p);
        else if (p.t === 'zhuan' && A && came.has(A.id) && A.k[0] === 'q') turn(A, 'q' + (+A.k[1] + 1) % 6, p);
        else if (p.t === 'ping' && A && A.k[0] === 'u' && this.lone(B) && QI.level(A.k, B.k)) { this.beads.delete(B.id); turn(A, A.k.slice(0, 2) + 'p', p); }
        else if (p.t === 'he' && this.lone(A) && this.lone(B) && A.k[0] === 's' && B.k[0] === 's' && !C) {
          const a = +A.k[1], b = +B.k[1];
          if (Math.abs(a - b) !== 5) return this.stop(`${STEM[a]}(${STEMK[a]})과 ${STEM[b]}(${STEMK[b]})은 合하는 짝이 아닙니다.`, { ids: [A.id, B.id], wrong: 'he' });
          this.beads.delete(A.id); this.beads.delete(B.id); const n = this.add(QI.da(a), ...p.cs[2]); ev.push({ t: 'he', id: n.id, was: A.k, k: n.k, q: n.q, r: n.r });
        } else if (p.t === 'dui' && !A && this.lone(B) && this.lone(C) && B.k[0] === 'b' && C.k[0] === 'b') {
          const a = +B.k.slice(1), b = +C.k.slice(1);
          if (Math.abs(a - b) !== 6) return this.stop(`${BR[a]}(${BRK[a]})와 ${BR[b]}(${BRK[b]})는 마주 보는 짝이 아닙니다.`, { ids: [B.id, C.id], wrong: 'dui' });
          this.beads.delete(B.id); this.beads.delete(C.id); const n = this.add('q' + QI.si(a), ...p.cs[0]); ev.push({ t: 'dui', id: n.id, was: B.k, k: n.k, q: n.q, r: n.r });
        }
      }
      for (const p of this.parts) if (p.t === 'bond' || p.t === 'bond3') for (let i = 1; i < p.cs.length; i++) {
        const [A, B] = [p.cs[i - 1], p.cs[i]].map(c => this.at(...c)); if (!A || !B) continue; const k = Math.min(A.id, B.id) + '-' + Math.max(A.id, B.id);
        if (!this.links.has(k)) { this.links.add(k); ev.push({ t: 'bond', id: A.id, q: A.q, r: A.r }); }
      }
    }
    // 제단: 꼴이 맞는 덩이가 놓이면 받는다. 꼴은 맞는데 구슬이 다르면 멈춘다
    give(ev) {
      const p = this.parts.find(p => p.t === 'goal'); if (!p) return;
      const bs = p.cs.map(c => this.at(...c)); if (bs.some(b => !b)) return;
      const ids = bs.map(b => b.id), k = this.kin(ids[0]); if (k.length !== ids.length || !ids.every(i => k.includes(i)) || ids.some(i => this.held(i))) return;
      const links = this.L.goal.links || [], have = [...this.links].filter(l => l.split('-').some(i => ids.includes(+i))).length;
      if (have !== links.length || !links.every(([a, b]) => this.linked(ids[a], ids[b]))) return;
      const want = this.want(), off = want.map((w, i) => w === bs[i].k ? -1 : i).filter(i => i >= 0);
      if (off.length) return this.stop('제단이 받지 않았습니다.', { ids: off.map(i => ids[i]), wrong: 'goal', off, got: bs.map(b => b.k), nth: this.n });
      for (const i of ids) this.beads.delete(i); for (const l of [...this.links]) if (l.split('-').some(i => ids.includes(+i))) this.links.delete(l);
      this.n++; ev.push({ t: 'give', q: p.cs[0][0], r: p.cs[0][1], n: this.n, ks: want }); if (this.n >= this.need) this.won = true;
    }
    score() { return { cost: costOf(this.parts), beat: this.t, area: this.area.size }; }
  }
  // 끝까지 돌려 본다(검사 · 본보기 셈)
  function run(L, parts, max = 3000) { const s = new Sim(L, parts); while (!s.won && !s.fail && s.t < max) s.step(); return s; }

  root.QI = QI; root.HX = HX; root.GB = { PART, CMD, Sim, run, isArm, cellsOf, fits, costOf, prog, period, drift, homeward, mod };
})(typeof window !== 'undefined' ? window : globalThis);
