/* 신호탑 — 자료. 카드(신호 카드 · 보통 카드) · 이어지는 길 · 적 · 층 · 유물.
   신호 카드의 next 가 「이 카드 다음에 올 수 있는 카드」다. 사실 하나 = 화살표 하나(EDGE 의 글이 그 사실).
   내용은 biology2 덱의 「9 세포의 신호 교환」 카드에서만 가져왔다. 물건 이름(hook)은 그 단원 그림(L16a ~ d · L15a · L19e · L19g · L08a · L23b)의 것. */
(function (root) {
  'use strict';
  // n 이름 · kind 갈래 · cost 기력 · fx 효과(d 피해 · da 모두에게 피해 · b 방어: 모두 「× 증폭」 / draw · en · weak · vuln · heal · str · exec 는 그대로) · next 다음 카드
  // all: 다음 카드를 둘 다 이을 수 있다(PIP₂ → IP₃ 와 DAG) · via: 어느 카드 뒤에 왔느냐에 따라 달라지는 효과(stop 이면 거기서 줄이 닫힌다)
  const S = (n, kind, cost, fx, next, o) => Object.assign({ n, kind, cost, fx, next: next || [], sig: true }, o || {});
  const NODES = {
    // ── cAMP 길
    epi: S('에피네프린', 'lig', 0, { draw: 1 }, ['gpcr'], { hook: '뚜껑 터진 드럼통' }),
    gpcr: S('GPCR', 'rec', 1, { b: 3 }, ['gs', 'gi', 'gq'], { hook: '뱀 창구 · 몸 고리 일곱', full: 'G 단백질 결합 수용체' }),
    gs: S('Gs', 'g', 1, { d: 3 }, ['ac'], { hook: '지게꾼 · 칩 뒤집기', full: '촉진성 G 단백질' }),
    gi: S('Gi', 'g', 1, { b: 3 }, ['ac'], { hook: '지게꾼 · 멈춘 압착기', full: '억제성 G 단백질' }),
    ac: S('아데닐산 고리화효소', 'enz', 1, { d: 3 }, ['camp'], { hook: '금화를 고리로 굽히는 압착기', via: { gi: { fx: { weak: 2, b: 3 }, stop: true, note: '막혔다 · cAMP 가 줄어든다' } } }),
    camp: S('cAMP', 'msg', 1, { b: 2, draw: 1 }, ['pka'], { hook: '금 고리(캠프)' }),
    pka: S('PKA', 'kin', 1, { d: 4 }, ['g1p'], { hook: '열쇠 걸린 A자 텐트', full: '단백질 인산화효소 A' }),
    g1p: S('포도당 1-인산', 'res', 1, { da: 3 }, ['g6p'], { hook: '포도송이에서 떨어진 알' }),
    g6p: S('포도당 6-인산', 'res', 1, { d: 4, en: 1 }, [], { hook: '포도알' }),
    // ── PLC · Ca²⁺ 길
    sig: S('1차 전령', 'lig', 0, { draw: 1 }, ['gpcr'], { hook: '창구의 손님' }),
    gq: S('Gq', 'g', 1, { d: 3 }, ['plc'], { hook: '지게꾼 · C자 커터 쪽' }),
    plc: S('PLC', 'enz', 1, { d: 3 }, ['pip2'], { hook: 'C자 피자 커터', full: '인지질가수분해효소 C' }),
    pip2: S('PIP₂', 'sub', 1, { b: 2 }, ['ip3', 'dag'], { hook: '식탁의 피자', all: true }),
    ip3: S('IP₃', 'msg', 1, { da: 2 }, ['er'], { hook: '구멍 셋 난 조각 · 날아간다', full: '이노시톨 3인산' }),
    dag: S('DAG', 'msg', 1, { b: 3 }, ['pkc'], { hook: '조각 위에 앉은 닭', full: '디아실글리세롤' }),
    pkc: S('PKC', 'kin', 1, { d: 4 }, [], { hook: 'C자로 굽은 열쇠', full: '단백질 인산화효소 C' }),
    er: S('소포체 Ca²⁺ 통로', 'chan', 1, { b: 3 }, ['ca'], { hook: '돌기 셋 달린 소포 상자' }),
    ca: S('Ca²⁺', 'msg', 1, { da: 3 }, ['cam'], { hook: '쏟아지는 자갈' }),
    cam: S('칼모듈린', 'mid', 1, { b: 2, draw: 1 }, ['camk'], { hook: '평온한 노인의 쟁반 · 자갈 넷' }),
    camk: S('CaM 인산화효소', 'kin', 1, { d: 4, en: 1 }, [], { hook: '쟁반 곁 조수의 열쇠' }),
    // ── cGMP 두 길
    light: S('빛', 'lig', 0, { draw: 1 }, ['rho'], { hook: '햇살 · 등불' }),
    rho: S('로돕신', 'rec', 1, { b: 3 }, ['gt'], { hook: '로프와 도르래 · 빛 받는 접시', full: '빛을 받는 GPCR' }),
    gt: S('Gt', 'g', 1, { d: 3 }, ['pde'], { hook: '트램펄린 위 지게꾼', full: '트랜스듀신' }),
    pde: S('PDE', 'enz', 1, { d: 3 }, ['cgdn'], { hook: '가위 든 방송국 피디', full: '인산이에스테르 가수분해효소' }),
    cgdn: S('cGMP 감소', 'msg', 1, { b: 2, draw: 1 }, ['nac'], { hook: '잘린 회색 고리' }),
    nac: S('Na⁺ 통로 닫힘', 'chan', 1, { d: 4 }, ['hyp'], { hook: '고리가 잘려 닫히는 문' }),
    hyp: S('과분극', 'res', 1, { da: 3, weak: 2, vuln: 2 }, [], { hook: '어두워진 칸' }),
    arg: S('아르기닌', 'lig', 0, { draw: 1 }, ['nos'], { hook: '', tag: '기질' }),
    nos: S('NOS', 'enz', 1, { d: 3 }, ['no'], { hook: '', full: '산화질소 합성효소' }),
    no: S('NO', 'gas', 1, { b: 3 }, ['gc'], { hook: '노 젓는 사람 · 장막을 그대로 지난다', full: '산화질소' }),
    gc: S('구아닐산 고리화효소', 'enz', 1, { d: 3 }, ['cgmp'], { hook: '회색 고리를 굽히는 틀' }),
    cgmp: S('cGMP', 'msg', 1, { b: 2, draw: 1 }, ['relax'], { hook: '굵은 회색 고리' }),
    relax: S('평활근 이완', 'res', 1, { da: 3, heal: 1 }, [], { hook: '불룩 풀린 빨간 관 · 혈관 확장' }),
    // ── 수용체 넷
    ach: S('아세틸콜린', 'lig', 0, { draw: 1 }, ['nachr', 'machr'], { hook: '' }),
    nachr: S('니코틴성 수용체', 'rec', 0, { d: 2 }, ['nain'], { hook: '담배 넣는 이온 음료 자판기', full: '이온통로 수용체' }),
    nain: S('Na⁺ 유입', 'chan', 1, { d: 3 }, ['contract'], { hook: '쏟아지는 캔' }),
    contract: S('골격근 수축', 'res', 1, { d: 4 }, [], { hook: '' }),
    machr: S('무스카린성 수용체', 'rec', 1, { b: 3 }, ['slow'], { hook: '문 없는 열쇠구멍 · 붉은 버섯', full: 'GPCR 방식 · M2' }),
    slow: S('심장 박동 느려짐', 'res', 1, { b: 3, weak: 2 }, [], { hook: '' }),
    gf: S('생장인자', 'lig', 0, { draw: 1 }, ['rtk'], { hook: '묘목' }),
    rtk: S('RTK', 'rec', 1, { b: 3 }, ['dimer'], { hook: '넓은 창구의 타이 맨', full: '타이로신 인산화효소 수용체' }),
    dimer: S('이합체', 'mid', 1, { b: 2, draw: 1 }, ['py'], { hook: '등을 맞댄 타이 맨 둘' }),
    py: S('타이로신 인산화', 'kin', 1, { d: 3 }, ['relay'], { hook: '서로 등에 찍는 열쇠 도장' }),
    relay: S('중계단백질', 'mid', 1, { d: 3 }, ['ras'], { hook: '중계석 아나운서' }),
    ras: S('Ras', 'g', 1, { d: 3 }, ['mapk'], { hook: '쥐 탈 주자 · 네모 칩', full: '작은 GTP 가수분해효소' }),
    mapk: S('MAP 인산화효소 연쇄', 'kin', 1, { d: 4 }, ['divide'], { hook: '지도 든 주자들 · 차례로 도장' }),
    divide: S('세포 분열', 'res', 1, { da: 4, en: 1 }, [], { hook: '핑 도는 물레' }),
    ster: S('스테로이드 호르몬', 'lig', 0, { draw: 1 }, ['icr'], { hook: '기름 범벅 손님' }),
    icr: S('세포내 수용체', 'rec', 1, { b: 3 }, ['tf'], { hook: '벽을 미끄러져 들어온 손님을 맞는 자리' }),
    tf: S('전사인자', 'mid', 1, { d: 3 }, ['gene'], { hook: '서류 캐비닛을 여는 손' }),
    gene: S('유전자 발현', 'res', 1, { str: 1, draw: 2 }, [], { hook: '캐비닛에서 나온 서류' }),
    // ── 아폽토시스
    fasl: S('FasL', 'lig', 0, { draw: 1 }, ['fas'], { hook: '창밖에서 붙는 것' }),
    fas: S('Fas', 'rec', 1, { b: 3 }, ['c8'], { hook: '민트색 냉파스', full: '사멸수용체' }),
    c8: S('캐스페이즈-8', 'enz', 1, { d: 4 }, ['c3'], { hook: '캐스터네츠 · 한 칸 빈 점판', full: '외인성 개시' }),
    c3: S('캐스페이즈-3', 'enz', 1, { d: 4 }, ['death'], { hook: '활짝 벌어진 캐스터네츠', full: '실행 캐스페이즈' }),
    death: S('세포 조각남', 'res', 1, { exec: 6 }, [], { hook: '소낭으로 나뉘어 식세포에게' }),
    dna: S('DNA 손상', 'lig', 0, { draw: 1 }, ['bax'], { hook: '', tag: '세포 안의 신호' }),
    bax: S('Bax · Bak', 'mid', 1, { d: 3 }, ['cytc'], { hook: '뚜껑 연 박스와 속 파낸 박', full: '미토콘드리아 외막에 구멍' }),
    cytc: S('시토크롬 c', 'msg', 1, { da: 2 }, ['apaf'], { hook: '콩 통에서 흩어진 진홍 씨알', tag: '방출 단백질' }),
    apaf: S('아폽토솜', 'mid', 1, { b: 3 }, ['c9'], { hook: '일곱 팔 받침' }),
    c9: S('캐스페이즈-9', 'enz', 1, { d: 4 }, ['c3'], { hook: '캐스터네츠 · 꽉 찬 점판', full: '내인성 개시' }),
    sgn: S('사멸 신호', 'lig', 0, { draw: 1 }, ['ced9'], { hook: '', tag: '예쁜꼬마선충' }),
    ced9: S('Ced-9', 'mid', 1, { b: 3 }, ['ced4'], { hook: '풀리는 버클 띠', full: '미토콘드리아 외막 · 평소 Ced-4 를 붙든다' }),
    ced4: S('Ced-4', 'mid', 1, { d: 3 }, ['ced3'], { hook: '일어선 점 넷 판' }),
    ced3: S('Ced-3', 'enz', 1, { d: 4 }, ['death'], { hook: '점 셋 판 곁 캐스터네츠', full: '선충의 캐스페이즈' }),
  };
  const starts = ['epi', 'sig', 'light', 'arg', 'ach', 'gf', 'ster', 'fasl', 'dna', 'sgn'];
  starts.forEach(id => { NODES[id].start = true; });
  // 화살표마다의 사실. 맞게 이으면 줄 아래에 뜨고, 틀리면 바른 것을 이 글로 보여 준다
  const EDGE = {
    'epi>gpcr': '에피네프린은 GPCR 에 붙는다', 'sig>gpcr': '1차 전령이 GPCR 에 붙는다',
    'gpcr>gs': 'GPCR 이 G 단백질의 GDP 를 GTP 로 바꿔 켠다', 'gpcr>gi': 'GPCR 이 G 단백질의 GDP 를 GTP 로 바꿔 켠다', 'gpcr>gq': 'GPCR 이 G 단백질의 GDP 를 GTP 로 바꿔 켠다',
    'gs>ac': 'Gs 는 아데닐산 고리화효소를 켠다', 'gi>ac': 'Gi 는 아데닐산 고리화효소를 막는다', 'ac>camp': '아데닐산 고리화효소가 ATP 로 cAMP 를 만든다', 'camp>pka': 'cAMP 는 PKA 를 켠다',
    'pka>g1p': '글리코젠이 분해돼 먼저 나오는 것은 포도당 1-인산', 'g1p>g6p': '포도당 1-인산은 포도당 6-인산으로 바뀐다',
    'gq>plc': 'Gq 는 PLC 를 켠다', 'plc>pip2': 'PLC 는 막의 PIP₂ 를 자른다', 'pip2>ip3': 'PIP₂ 가 잘려 IP₃ 가 나온다', 'pip2>dag': 'PIP₂ 가 잘려 DAG 가 막에 남는다',
    'dag>pkc': 'DAG 는 PKC 를 켠다', 'ip3>er': 'IP₃ 는 소포체의 Ca²⁺ 통로를 연다', 'er>ca': '소포체에서 Ca²⁺ 이 세포질로 나온다', 'ca>cam': 'Ca²⁺ 넷이 칼모듈린에 붙는다', 'cam>camk': '칼모듈린이 CaM 인산화효소를 켠다',
    'light>rho': '빛은 로돕신(GPCR)을 켠다', 'rho>gt': '로돕신은 트랜스듀신(Gt)을 켠다', 'gt>pde': 'Gt 는 PDE 를 켠다', 'pde>cgdn': 'PDE 가 cGMP 를 잘라 cGMP 가 줄어든다', 'cgdn>nac': 'cGMP 가 줄면 Na⁺ 통로가 닫힌다', 'nac>hyp': 'Na⁺ 이 못 들어와 과분극된다',
    'arg>nos': '아르기닌에서 NOS 가 NO 를 만든다', 'nos>no': 'NOS 가 만든 NO 는 막을 그대로 지난다', 'no>gc': 'NO 는 구아닐산 고리화효소를 켠다', 'gc>cgmp': '구아닐산 고리화효소가 cGMP 를 만든다', 'cgmp>relax': 'cGMP 는 혈관 평활근을 이완시킨다',
    'ach>nachr': '니코틴성 수용체는 이온통로다', 'nachr>nain': '통로가 열려 Na⁺ 이 곧바로 들어온다', 'nain>contract': '골격근이 수축한다', 'ach>machr': '무스카린성 수용체는 GPCR 방식이다', 'machr>slow': 'M2 는 심장 박동을 느리게 한다',
    'gf>rtk': '생장인자는 RTK 에 붙는다', 'rtk>dimer': '단량체 둘이 붙어 이합체가 된다', 'dimer>py': '서로의 꼬리 타이로신에 인산을 붙인다', 'py>relay': '인산화된 타이로신에 중계단백질이 붙는다', 'relay>ras': '중계단백질이 Ras 를 켠다', 'ras>mapk': 'Ras 가 MAP 인산화효소 연쇄를 켠다', 'mapk>divide': '세포주기가 앞으로 간다',
    'ster>icr': '지용성이라 막을 지나 세포 안의 수용체에 붙는다', 'icr>tf': '호르몬–수용체 복합체가 핵에서 전사인자가 된다', 'tf>gene': '특정 유전자의 전사를 켠다',
    'fasl>fas': 'FasL 이 사멸수용체 Fas 에 붙는다', 'fas>c8': '외인성 길의 개시 캐스페이즈는 8', 'c8>c3': '개시 캐스페이즈가 실행 캐스페이즈 3 을 켠다', 'c9>c3': '개시 캐스페이즈가 실행 캐스페이즈 3 을 켠다', 'c3>death': '세포가 소낭으로 조각나 식세포에게 먹힌다',
    'dna>bax': 'Bax · Bak 이 미토콘드리아 외막에 구멍을 낸다', 'bax>cytc': '구멍으로 시토크롬 c 가 나온다', 'cytc>apaf': '시토크롬 c 가 아폽토솜을 만든다', 'apaf>c9': '아폽토솜이 캐스페이즈-9 를 켠다',
    'sgn>ced9': '신호가 오면 Ced-9 이 Ced-4 를 놓는다', 'ced9>ced4': '풀려난 Ced-4 가 켜진다', 'ced4>ced3': 'Ced-4 가 Ced-3 을 켠다', 'ced3>death': '세포가 소낭으로 조각나 식세포에게 먹힌다',
  };
  const KIND = { lig: '신호', rec: '수용체', g: 'G 단백질', enz: '효소', msg: '2차 전령', kin: '인산화효소', mid: '중계', chan: '통로', sub: '막 인지질', gas: '기체 신호', res: '반응', atk: '공격', skl: '기술', pow: '지속' };
  // 보통 카드: 줄과 상관없이 언제든 낸다
  const P = (n, kind, cost, fx, text, o) => Object.assign({ n, kind, cost, fx, text }, o || {});
  const PLAIN = {
    hit: P('치기', 'atk', 1, { d: 6 }, '피해 6'),
    guard: P('막기', 'skl', 1, { b: 5 }, '방어 5'),
    hit2: P('세게 치기', 'atk', 1, { d: 10 }, '피해 10'),
    guard2: P('단단히 막기', 'skl', 1, { b: 9 }, '방어 9'),
    atp: P('ATP', 'skl', 0, { en: 1 }, '기력 +1 · 한 전투에 한 번', { once: true, hook: '금화' }),
    scaffold: P('골격단백질', 'skl', 1, { draw: 3 }, '카드 3장 뽑기', { hook: '여럿을 한데 묶는 긴 발판' }),
    amplify: P('연쇄 증폭', 'pow', 1, { amp: 1 }, '이번 전투 동안 증폭 +1', { once: true, hook: '뒤로 갈수록 느는 자국' }),
    bcl2: P('Bcl-2', 'skl', 1, { b: 10 }, '방어 10', { hook: '통 허리를 조인 버클' }),
    cola: P('콜레라 독소', 'pow', 1, { hold: 'g' }, '이번 전투 동안 줄의 G 단백질이 꺼지지 않는다', { once: true, hook: '콜라병을 뒤집어쓴 지게꾼 · 칩이 손에 붙었다' }),
    thresh: P('역치', 'pow', 1, { ward: 4 }, '이번 전투 동안 턴마다 방어 +4', { once: true }),
  };
  // 적. moves 를 차례로 되풀이한다. a 공격 · x 몇 번 · b 방어 · cut 끄는 카드들 · str 힘
  const G_ALL = ['gs', 'gi', 'gq', 'gt', 'ras'], KIN = ['pka', 'pkc', 'camk', 'mapk', 'py'], RING = ['camp', 'cgmp'];
  const ENEMY = {
    snip: { n: '가위꾼', sub: 'PDE', hp: 44, cutSay: 'cAMP 를 AMP 로 자른다', moves: [{ a: 7 }, { a: 4, cut: RING }, { a: 9 }] },
    idle: { n: '주저앉은 지게꾼', sub: 'GTP 가수분해', hp: 48, cutSay: 'GTP 를 GDP 로 되돌려 G 단백질을 끈다', moves: [{ a: 6 }, { b: 6, cut: G_ALL }, { a: 10 }] },
    rub: { n: '지우개 심판', sub: '단백질 탈인산화효소', hp: 46, cutSay: '인산기를 지워 인산화효소를 끈다', moves: [{ a: 4, x: 2 }, { a: 5, cut: KIN }, { b: 8 }] },
    pump: { n: '칼슘 펌프', sub: 'ATP 로 Ca²⁺ 을 퍼낸다', hp: 52, cutSay: 'Ca²⁺ 을 소포체와 세포 밖으로 퍼낸다', moves: [{ a: 8 }, { a: 5, cut: ['ca'] }, { a: 6, b: 6 }] },
    noise: { n: '잡음', sub: '', hp: 36, moves: [{ a: 5 }, { a: 8 }, { str: 2, b: 4 }] },
    drop: { n: '떨어지는 손님', sub: '리간드가 떨어진다', hp: 50, cutSay: '리간드가 떨어져 수용체가 꺼진다', moves: [{ a: 7 }, { a: 9 }, { b: 6, cut: ['gpcr', 'rho', 'rtk', 'nachr', 'machr', 'icr', 'fas'] }] },
    // 우두머리
    bigsnip: { n: '큰 가위', sub: 'PDE 대장', hp: 150, boss: true, cutSay: 'cAMP 를 AMP 로 자른다', moves: [{ a: 10 }, { a: 6, cut: RING }, { a: 6, x: 2 }, { b: 12, str: 2 }] },
    bigpump: { n: '펌프 대장', sub: 'Ca²⁺ 을 낮게 지킨다', hp: 210, boss: true, cutSay: 'Ca²⁺ 을 소포체와 세포 밖으로 퍼낸다', moves: [{ a: 12 }, { a: 7, cut: ['ca'] }, { a: 7, x: 2 }, { b: 14, str: 2 }, { a: 6, cut: KIN }] },
    editor: { n: '편집장', sub: 'PDE · cGMP 도 자른다', hp: 190, boss: true, cutSay: '고리(cAMP · cGMP)를 자른다', moves: [{ a: 11 }, { a: 6, cut: RING }, { a: 7, x: 2 }, { b: 12, str: 2 }, { a: 5, cut: G_ALL }] },
    mutant: { n: '고장 난 RTK', sub: '신호 없이도 켜져 있다 · 암', hp: 200, boss: true, moves: [{ a: 9 }, { a: 6, str: 1 }, { a: 5, x: 2 }, { b: 10, str: 2 }] },
    tumor: { n: '버클 두른 암세포', sub: 'Bcl-2 가 지나치게 많다', hp: 220, boss: true, moves: [{ a: 10, b: 10 }, { a: 7, x: 2 }, { b: 18, str: 2 }, { a: 13 }] },
    trio: { n: '끄개 셋', boss: true, group: ['snip', 'idle', 'rub'], scale: 1.45 },
  };
  // 층. deck 처음 덱 · pool 전투 뒤에 고를 카드 · rows 아래에서 위로 오르는 길(줄마다 하나를 고른다)
  const F = (n, lead, deck, pool, foes, boss, tone, paths) => ({ n, lead, deck, pool, foes, boss, tone, paths });
  const plain = (h, g) => [...Array(h).fill('hit'), ...Array(g).fill('guard')];
  const FLOORS = [
    F('cAMP 길', '에피네프린에서 포도당까지. Gs 와 Gi 가 같은 효소를 반대로 다룹니다.',
      ['epi', 'gpcr', 'gs', 'gi', 'ac', 'camp', 'pka', 'g1p', 'g6p', ...plain(4, 4)], ['hit2', 'guard2', 'atp', 'scaffold', 'amplify', 'cola', 'thresh'],
      [['snip'], ['idle'], ['rub'], ['noise', 'noise']], 'bigsnip', ['#f2b34a', '#7a4a1c'],
      [['epi', 'gpcr', 'gs', 'ac', 'camp', 'pka', 'g1p', 'g6p'], ['epi', 'gpcr', 'gi', 'ac']]),
    F('PLC · Ca²⁺ 길', 'Gq 가 PLC 를 켜고, PIP₂ 가 IP₃ 와 DAG 둘로 갈라집니다.',
      ['sig', 'gpcr', 'gq', 'plc', 'pip2', 'ip3', 'dag', 'pkc', 'er', 'ca', 'cam', 'camk', 'gs', 'ac', 'camp', 'pka', ...plain(3, 3)], ['hit2', 'guard2', 'atp', 'scaffold', 'amplify', 'thresh'],
      [['pump'], ['rub'], ['idle'], ['noise', 'pump']], 'bigpump', ['#e9c46a', '#8a5a2b'],
      [['sig', 'gpcr', 'gq', 'plc', 'pip2', 'ip3', 'er', 'ca', 'cam', 'camk'], ['pip2', 'dag', 'pkc'], ['sig', 'gpcr', 'gs', 'ac', 'camp', 'pka']]),
    F('cGMP 두 길', '빛은 cGMP 를 줄이고, NO 는 cGMP 를 늘립니다. cAMP 길과 섞어 놓았습니다.',
      ['light', 'rho', 'gt', 'pde', 'cgdn', 'nac', 'hyp', 'arg', 'nos', 'no', 'gc', 'cgmp', 'relax', 'epi', 'gpcr', 'gs', 'ac', 'camp', 'pka', ...plain(3, 3)], ['hit2', 'guard2', 'atp', 'scaffold', 'amplify', 'cola', 'thresh'],
      [['snip'], ['idle'], ['drop'], ['snip', 'noise']], 'editor', ['#9fb4c7', '#3d5266'],
      [['light', 'rho', 'gt', 'pde', 'cgdn', 'nac', 'hyp'], ['arg', 'nos', 'no', 'gc', 'cgmp', 'relax'], ['epi', 'gpcr', 'gs', 'ac', 'camp', 'pka']]),
    F('수용체 넷', '이온통로 · GPCR · RTK · 세포내 수용체. 신호마다 붙는 창구가 다릅니다.',
      ['ach', 'nachr', 'nain', 'contract', 'machr', 'slow', 'gf', 'rtk', 'dimer', 'py', 'relay', 'ras', 'mapk', 'divide', 'ster', 'icr', 'tf', 'gene', 'epi', 'gpcr', 'gs', 'ac', 'camp', 'pka', ...plain(2, 3)], ['hit2', 'guard2', 'atp', 'scaffold', 'amplify', 'thresh'],
      [['drop'], ['rub'], ['idle'], ['drop', 'noise']], 'mutant', ['#8fd0a8', '#2d5c46'],
      [['ach', 'nachr', 'nain', 'contract'], ['ach', 'machr', 'slow'], ['gf', 'rtk', 'dimer', 'py', 'relay', 'ras', 'mapk', 'divide'], ['ster', 'icr', 'tf', 'gene'], ['epi', 'gpcr', 'gs', 'ac', 'camp', 'pka']]),
    F('아폽토시스', '밖에서 오는 길은 8, 미토콘드리아 길은 9, 실행은 3. 선충은 Ced-9 · 4 · 3.',
      ['fasl', 'fas', 'c8', 'c3', 'death', 'dna', 'bax', 'cytc', 'apaf', 'c9', 'sgn', 'ced9', 'ced4', 'ced3', 'bcl2', ...plain(4, 3)], ['hit2', 'guard2', 'atp', 'scaffold', 'amplify', 'bcl2', 'thresh'],
      [['noise'], ['drop'], ['rub'], ['noise', 'noise']], 'tumor', ['#c9a0dc', '#4d3566'],
      [['fasl', 'fas', 'c8', 'c3', 'death'], ['dna', 'bax', 'cytc', 'apaf', 'c9', 'c3', 'death'], ['sgn', 'ced9', 'ced4', 'ced3', 'death']]),
    F('꼭대기', 'G 단백질 넷 · 효소 넷 · 2차 전령 다섯을 한 덱에 섞었습니다.',
      ['sig', 'gpcr', 'light', 'rho', 'gs', 'gi', 'gq', 'gt', 'ac', 'plc', 'pde', 'camp', 'pka', 'pip2', 'ip3', 'dag', 'pkc', 'er', 'ca', 'cam', 'camk', 'cgdn', 'nac', 'hyp', 'arg', 'nos', 'no', 'gc', 'cgmp', 'relax', ...plain(1, 1)], ['hit2', 'guard2', 'atp', 'scaffold', 'amplify', 'cola', 'thresh'],
      [['snip'], ['pump'], ['idle', 'noise'], ['rub', 'snip']], 'trio', ['#f08a7b', '#6b2a35'],
      [['sig', 'gpcr', 'gs', 'ac', 'camp', 'pka'], ['sig', 'gpcr', 'gi', 'ac'], ['sig', 'gpcr', 'gq', 'plc', 'pip2', 'ip3', 'er', 'ca', 'cam', 'camk'], ['pip2', 'dag', 'pkc'], ['light', 'rho', 'gt', 'pde', 'cgdn', 'nac', 'hyp'], ['arg', 'nos', 'no', 'gc', 'cgmp', 'relax']]),
  ];
  [1, 1, .92, .68, .92, .68].forEach((k, i) => { FLOORS[i].id = i + 1; FLOORS[i].k = k; });      // k: 그 층 적의 체력 곱(가상 손으로 맞춤 · test/bots.cjs)
  // 오르는 길: 줄마다 하나를 고른다. f 전투(적 묶음 번호) · e 센 적 · r 쉼터 · t 보물 · b 우두머리
  const ROWS = [[['f', 0], ['f', 1]], [['f', 2]], [['e', 3], ['r']], [['f', 1], ['f', 0]], [['r'], ['t']], [['b']]];
  const RELIC = {
    grape: { n: '포도송이', text: '전투가 끝나면 체력 6 회복' },
    coin: { n: '금화 주머니', text: '전투 첫 턴에 기력 +1' },
    plank: { n: '긴 발판', text: '턴마다 카드를 한 장 더 뽑는다' },
    bell: { n: '놋쇠 종', text: '줄을 끝까지 이으면 방어 +8' },
    horn: { n: '확성기', text: '줄이 셋 이상이면 증폭 +1' },
    chip: { n: '네모 칩', text: '전투를 시작할 때 방어 8' },
  };
  root.DATA = { NODES, PLAIN, EDGE, KIND, ENEMY, FLOORS, ROWS, RELIC, HP: 60, card: id => NODES[id] || PLAIN[id] };
  if (typeof module !== 'undefined') module.exports = root.DATA;
})(typeof window !== 'undefined' ? window : globalThis);
