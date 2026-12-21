#!/usr/bin/env python3
"""처방전 검수대 · 방제패 덱의 패와 연결에서 「규정」 여섯 장과 검수할 사실을 만든다.

  python3 -I gen_data.py          data.json 을 쓴다
  python3 -I gen_data.py --show   규정마다 사실과 섞어 넣을 수 있는 틀린 값을 찍는다

덱에서 쓰는 것은 패([漢字, 한글, 종류])와 연결([패, 패, 관계])뿐이다. 교재 쪽 글(sheets)과 문답 풀이(bank)는 쓰지 않는다.
사실 하나 = (대상, 관계, 맞는 값들). 틀린 처방전은 맞는 값 하나를 같은 관계의 다른 값으로 바꿔 만든다.
바꿔 넣을 값은 「표가 그 관계를 빠짐없이 적은 것」에서만 고른다. 실제로는 맞을 수도 있는 값(SAFE 아래의 막는 목록)은 넣지 않는다.
"""
import json, os, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
NAME = 'deck_방제패_방제총론.json'


def find_deck():
    c = [os.environ.get('GEOMSU_DECK'), os.path.join(HERE, '..', '.decks', NAME), os.path.join(HERE, '..', '자료', NAME)]
    for p in c:
        if p and os.path.exists(p):
            return p
    sys.exit('덱을 찾지 못했다: ' + NAME + ' (GEOMSU_DECK · ../.decks/ · ../자료/)')


class Pack:
    def __init__(self, p):
        self.title = p['title']
        self.kinds = p['kinds']
        self.cards = p['cards']
        self.kind = {c[0]: c[2] for c in p['cards']}
        self.ko = {c[0]: c[1] for c in p['cards']}
        self.links = [(self.cards[a][0], self.cards[b][0], self.kinds[k]) for a, b, k in p['links']]

    def of(self, rel, left=None, right=None):
        """관계 이름이 rel 인 연결을 (왼쪽, 오른쪽)으로. left · right 는 패 종류(또는 이름 묶음) 거르개."""
        out = []
        for a, b, k in self.links:
            if k != rel:
                continue
            for x, y in ((a, b), (b, a)):
                if self._ok(x, left) and self._ok(y, right):
                    out.append((x, y))
                    break
        return out

    def _ok(self, name, f):
        if f is None:
            return True
        if isinstance(f, (set, frozenset, list, tuple)):
            return name in f or self.kind.get(name) in f
        return self.kind.get(name) == f

    def names(self, kind):
        return [c[0] for c in self.cards if c[2] == kind]


# 관계 라벨: (漢字, 한글)
LAB = {
    'gu': ('可', '구절'), 'bang': ('代表方', '대표방'), 'sok': ('之屬', '약물'), 'tteut': ('뜻', ''), 'sipje': ('十劑', '십제'),
    'chang': ('創始', '창시'), 'chul': ('出典', '출전'),
    'teuk': ('特徵', '특징'), 'chil': ('七方', '칠방'), 'gineung': ('機能', '기능'), 'gun': ('君', '군약'), 'sin': ('臣', '신약'), 'jwa': ('佐', '좌약'), 'sa': ('使', '사약'),
    'ingyeong': ('引經藥', '인경약'),
    'gam': ('甘草와 짝', ''), 'ma': ('麻黃과 짝', ''), 'juyak': ('主藥', '주약'), 'juchi': ('主治', '주치'), 'ga': ('加', '더함'), 'baeo': ('配伍', '배오'), 'bon': ('本方', '본방'),
    'gallae': ('갈래', ''), 'jeok': ('適應', '적응'), 'sang': ('常用藥', '상용약'), 'chibeop': ('治法', '치법'),
    'seong': ('性質', '성질'), 'yakjae': ('藥材', '약재'), 'byeol': ('別稱', '별칭'), 'ye': ('例', '예'), 'jeonbeop': ('煎法', '전법'), 'jehyeong': ('劑型', '제형'),
    'myeong': ('命名', '이름 붙인 근거'), 'jeoseo': ('著書', '저서'), 'jeoja': ('著者', '저자'), 'changbang': ('創方', '창방'), 'sujae': ('收載方', '실린 처방'),
}

# 규정 여섯 장(덱의 묶음 차례 = 교재 차례)
REGS = [
    ('r1', '十劑', '십제', '宣可去壅부터 濕可去枯까지. 구절 · 뜻 · 약물 · 대표방'),
    ('r2', '七方 · 君臣佐使', '칠방 · 군신좌사', '칠방의 기준과 대표방, 君臣佐使가 하는 일, 麻黃湯의 배역'),
    ('r3', '配伍 · 加減', '배오 · 가감', '甘草 · 麻黃의 짝과 기본방, 주약이 바뀌면 달라지는 주치'),
    ('r4', '八法', '팔법', '汗 吐 下 和 溫 淸 消 補의 갈래 · 적응증 · 대표방'),
    ('r5', '劑型 · 煎法', '제형 · 전법', '先煎 後下 包煎 別煎 沖服 溶化服과 제형마다의 성질 · 예'),
    ('r6', '命名 · 方劑史', '명명 · 방제사', '처방 이름을 붙인 근거, 의가와 의서'),
]


class Book:
    """사실 모음. add(규정, 대상, 대상 종류, 관계, 값들, 바꿔 넣을 수 있는 값들)."""

    def __init__(self):
        self.subs = collections.OrderedDict()      # 대상 → {kind, rows:[{reg, rel, v, x}]}
        self.notes = []

    def add(self, reg, subj, kind, rel, vals, pool, block=()):
        vals = list(dict.fromkeys(vals))
        if not vals:
            return
        x = [p for p in dict.fromkeys(pool) if p not in vals and p != subj and p not in block]
        s = self.subs.setdefault(subj, {'s': subj, 'kind': kind, 'rows': []})
        for r in s['rows']:
            if r['reg'] == reg and r['rel'] == rel:
                sys.exit(f'같은 사실이 두 번: {subj} {rel}')
        s['rows'].append({'reg': reg, 'rel': rel, 'v': vals, 'x': x})


def group(pairs):
    d = collections.OrderedDict()
    for a, b in pairs:
        d.setdefault(a, []).append(b)
    return d


def build(deck):
    P = [Pack(p) for p in deck['packs']]
    B = Book()
    ko = {}
    for p in P:
        for k, v in p.ko.items():
            if ko.setdefault(k, v) != v:
                B.notes.append(f'읽기가 둘: {k} {ko[k]} / {v}')

    # ───────── 규정 1 十劑 ─────────
    p = P[0]
    je = p.names('십제')
    gu = group(p.of('구절', '십제', '구절'))
    bang = group(p.of('대표방', '십제', '대표방'))
    sok = group(p.of('약물', '십제', '약물'))
    tteut = group(p.of('의미', '십제', '의미'))
    allv = lambda g: [v for vs in g.values() for v in vs]
    for j in je:
        B.add(0, j, '十劑', 'gu', gu[j], allv(gu))
        B.add(0, j, '十劑', 'tteut', tteut[j], allv(tteut))
        B.add(0, j, '十劑', 'sok', sok[j], allv(sok))
        B.add(0, j, '十劑', 'bang', bang[j], allv(bang))
    for j in je:
        for f in bang[j]:
            B.add(0, f, '方劑', 'sipje', [j], je)
        for h in sok[j]:
            B.add(0, h, '藥材', 'sipje', [j], je)
    people = P[5].names('의가') + ['陳藏器']
    books = P[5].names('의서') + ['本草拾遺', '素問至眞要大論']
    B.add(0, '十劑', '分類', 'chang', ['陳藏器'], people)
    B.add(0, '十劑', '分類', 'chul', ['本草拾遺'], books, block=['內經'])

    # ───────── 규정 2 七方 · 君臣佐使 ─────────
    p = P[1]
    seven = ['大方', '小方', '緩方', '急方', '奇方', '偶方', '複方']
    teuk = group(p.of('특징', set(seven), '특징'))
    bang = group(p.of('대표방', set(seven), '처방'))
    # 표에는 있지만 패로는 다른 방에만 걸린 말(실제로는 맞을 수 있는 값)은 바꿔 넣지 않는다
    SAFE2 = {'大方': ['藥性强厚', '急性疾病'], '複方': ['慢性虛弱', '多種多量'], '急方': ['邪氣强盛'], '緩方': ['邪氣輕淺'], '小方': ['홀수약물'], '奇方': ['邪氣輕淺'], '偶方': ['多種多量', '君二臣三佐九']}
    NEAR2 = {'奇方': ['小承氣湯', '四逆湯', '大靑龍湯', '柴胡桂枝湯'], '偶方': ['大承氣湯', '四君子湯', '葱豉湯'], '大方': ['柴胡桂枝湯', '大靑龍湯', '金匱腎氣丸'],
             '小方': ['獨蔘湯', '四逆湯', '四君子湯'], '急方': ['大承氣湯', '獨蔘湯', '大靑龍湯'], '緩方': ['金匱腎氣丸'], '複方': []}
    for s in seven:
        B.add(1, s, '七方', 'teuk', teuk.get(s, []), allv(teuk), block=SAFE2.get(s, ()))
        B.add(1, s, '七方', 'bang', bang.get(s, []), allv(bang), block=NEAR2[s])
        for f in bang.get(s, []):
            B.add(1, f, '方劑', 'chil', [s], seven, block=[k for k, v in NEAR2.items() if f in v])
    B.add(1, '七方', '分類', 'chul', ['素問至眞要大論'], books, block=['內經'])
    roles = ['君藥', '臣藥', '佐藥', '使藥']
    gi = group(p.of('기능', set(roles), '기능'))
    for r in roles:
        B.add(1, r, '君臣佐使', 'gineung', gi[r], allv(gi))
    sub3 = group(p.of('기능', {'佐助', '佐制', '反佐'}, '기능'))
    for r, v in sub3.items():
        B.add(1, r, '佐藥', 'gineung', v, allv(sub3))
    cast = dict((b, a) for a, b in p.of('배역', set(roles), '약물'))          # 약 → 배역
    herbs = p.names('약물')
    order = [('君藥', 'gun'), ('臣藥', 'sin'), ('佐藥', 'jwa'), ('使藥', 'sa')]
    for r, rel in order:
        B.add(1, '麻黃湯', '方劑', rel, [h for h, rr in cast.items() if rr == r], herbs)
    ing = group(p.of('기능', {'少陽經', '陽明經'}, '약물'))
    three = allv(ing)
    for k, v in ing.items():
        B.add(1, k, '引經', 'ingyeong', v, three)
    B.add(1, '蔘苓白朮散', '方劑', 'ingyeong', ['桔梗'], three)

    # ───────── 규정 3 配伍 · 加減 ─────────
    p = P[2]
    comp = group(p.of('구성', '처방', None))
    comp = {f: [h for h in hs] for f, hs in comp.items()}
    gam = {f: [h for h in hs if h != '甘草'][0] for f, hs in comp.items() if len(hs) == 2 and '甘草' in hs}
    for f, h in gam.items():
        B.add(2, f, '方劑', 'gam', [h], list(gam.values()))
    ma = {f: [h for h in hs if h != '麻黃'][0] for f, hs in comp.items() if len(hs) == 2 and '麻黃' in hs}
    for f, h in ma.items():
        B.add(2, f, '方劑', 'ma', [h], list(ma.values()))
    ju = dict(p.of('주약', '처방', '약물'))
    for f, h in ju.items():
        B.add(2, f, '方劑', 'juyak', [h], list(ju.values()))
    chi = dict(p.of('특징', '처방', '특징'))
    SAFE3 = {'補中益氣湯': ['表虛自汗'], '桂枝去芍藥湯': ['腹痛'], '芍藥甘草湯': ['腹滿'], '玉屛風散': ['中氣下陷'], '平胃散': ['腹滿', '腹痛'], '對金飮子': ['腹滿', '腹痛']}
    for f, c in chi.items():
        B.add(2, f, '方劑', 'juchi', [c], list(chi.values()), block=SAFE3.get(f, ()))
    add = group(p.of('구성', {'加味平胃散'}, '약물'))
    B.add(2, '加味平胃散', '方劑', 'ga', add['加味平胃散'], ['人蔘', '杏仁', '石膏', '黑豆', '桔梗'])
    bo = group((k, v) for k, v in p.of('배오', {'相須', '相使'}, '배오') if v != '相互協助')
    for k, v in bo.items():
        B.add(2, k, '配伍', 'tteut', v, allv(bo))

    # ───────── 규정 4 八法 ─────────
    p = P[3]
    eight = ['汗法', '吐法', '下法', '和法', '溫法', '淸法', '消法', '補法']
    tree = group((m, c) for m, c in p.of('갈래', set(eight), '갈래') if c not in eight and c != '八法')
    leaves = []
    for m in eight:
        leaves += tree.get(m, [m])
    for m, v in tree.items():
        B.add(3, m, '八法', 'gallae', v, [x for x in leaves if x not in eight])
    bang = group(p.of('대표방', set(leaves), '처방'))
    jeok = group(p.of('단서', set(leaves), None))
    sang = group(p.of('약물', set(leaves), '약물'))
    allj = allv(jeok) + ['少陽病']
    parent = {c: m for m, v in tree.items() for c in v}
    NEAR4 = {'寒下': ['黃龍湯', '麻子仁丸'], '補血': ['當歸四逆湯', '逍遙散', '黃連阿膠湯'], '補氣': ['人蔘養營湯', '當歸補血湯', '枳朮湯'], '補陰': ['金匱腎氣丸', '右歸丸', '黃連阿膠湯'], '補陽': ['左歸丸', '四逆湯'],
             '淸法': ['銀翹散', '桑菊飮', '大承氣湯', '小承氣湯', '調胃承氣湯'], '和法': [], '回陽救逆': ['理中湯'], '溫中祛寒': ['四逆湯'], '消法': ['三物備急丸']}
    for lf in leaves:
        kind = '八法' if lf in eight else parent[lf]
        B.add(3, lf, kind, 'jeok', jeok.get(lf, []), allj, block={'攻補兼施': ['裏實熱證'], '寒下': ['邪實正虛']}.get(lf, ()))
        B.add(3, lf, kind, 'sang', sang.get(lf, []), allv(sang))
        B.add(3, lf, kind, 'bang', bang.get(lf, []), allv(bang), block=NEAR4.get(lf, ()))
        for f in bang.get(lf, []):
            B.add(3, f, '方劑', 'chibeop', [lf], leaves, block=[k for k, v in NEAR4.items() if f in v])
    B.add(3, '小柴胡湯', '方劑', 'jeok', ['少陽病'], allj)

    # ───────── 규정 5 劑型 · 煎法 ─────────
    p = P[4]
    jeon = p.names('전법')
    seong = group(p.of('성질', '전법', '성질'))
    yak = group(p.of('약재', '전법', None))
    byeol = group((x, y) for x, y, k in p.links if k == '별칭')        # 湯劑—煎劑 · 沖服—調服 · 溶化服—烊化服 · 酒醴—藥酒
    hs = group(p.of('약재', '성질', None))                   # 성질 → 약재
    seong_of = {h: s for s, v in hs.items() for h in v}
    for j in jeon:
        B.add(4, j, '煎法', 'seong', seong.get(j, []), allv(seong))
        B.add(4, j, '煎法', 'yakjae', yak.get(j, []), allv(yak))
        if j in byeol:
            B.add(4, j, '煎法', 'byeol', byeol[j], allv(byeol))
        for h in yak.get(j, []):
            B.add(4, h, '藥材', 'jeonbeop', [j], jeon)
            if h in seong_of:
                B.add(4, h, '藥材', 'seong', [seong_of[h]], allv(seong))
    forms = p.names('제형')
    fs = group(p.of('성질', '제형', '성질'))
    fe = group(p.of('예시', '제형', None))
    fu = group(p.of('유형', {'膏劑', '熏劑'}, '유형'))
    SAFE5 = {'膏劑': ['慢性病'], '散劑': ['흡수완만', '慢性病'], '丸劑': ['귀중품'], '丹劑': ['慢性病', '흡수완만', '急性病'], '湯劑': [], '錠劑': ['細末'], '餠劑': ['細末'], '條劑': ['固體製劑'], '線劑': ['細棒']}
    allfs = allv(fs)
    for f in forms:
        if f in fs:
            B.add(4, f, '劑型', 'seong', fs[f], allfs, block=SAFE5.get(f, ()))
        if f in fu:
            B.add(4, f, '劑型', 'gallae', fu[f], allv(fu))
        if f in byeol:
            B.add(4, f, '劑型', 'byeol', byeol[f], allv(byeol))
        if f in fe:
            B.add(4, f, '劑型', 'ye', fe[f], allv(fe), block={'膏劑': ['膏藥'], '丹劑': ['至寶丹']}.get(f, ()))
            for e in fe[f]:
                B.add(4, e, '方劑', 'jehyeong', [f], [x for x in forms if x in fe], block={'至寶丹': ['丹劑'], '瓊玉膏': []}.get(e, ()))

    # ───────── 규정 6 命名 · 方劑史 ─────────
    p = P[5]
    name_of = group(p.of('명명', '명명', '처방'))            # 근거 → 처방들
    TAG = {'主藥': 'm', '全體藥物': 'ma', '藥物數': 'n', '主藥과數': 'mn', '修治': 's', '用量比': 'r', '特殊藥物': 'p', '主效能': 'e', '主藥과效能': 'me', '效能比喩': 'eb',
           '效能과數': 'en', '主治病證': 'd', '用法': 'u', '出典': 'o', '創方者': 'c', '合方': 'h', '加味': 'g'}
    # 이름이 다른 근거로도 읽히는 처방(그 근거 쪽에는 바꿔 넣지 않는다)
    MORE = {'金匱腎氣丸': 'e', '錢氏白朮散': 'm', '陶氏平胃散': 'e', '加味大補湯': 'e', '加味歸脾湯': 'e', '加味平胃散': 'e', '冷附湯': 'm', '連附六一湯': 'mn', '四製香附丸': 'mn', '七製香附丸': 'mn',
            '柴胡四物湯': 'mn', '蔘苓白朮散': 'a', '六一散': 'n', '四磨散': 'n', '酒製通聖散': 'e', '二陳湯': 'n', '建理湯': 'e', '平陳湯': 'e', '柴平湯': 'me', '胃苓湯': 'e', '君苓湯': 'e',
            '地黃飮子': 'u', '香薷散': '', '夏枯草散': 'a', '甘桔湯': 'm', '獨蔘湯': 'mn', '芍甘湯': 'm', '枳朮丸': 'm', '鷄鳴散': '', '吹喉散': 'd', '內消散': 'e', '失笑散': '', '起枕散': '', '佛手散': '',
            '五苓散': 'm', '八珍湯': 'h', '十全大補湯': 'hg', '附子理中湯': 'g', '鹿茸大補湯': 'g', '九味羌活湯': '', '六味地黃元': ''}
    cls = {f: c for c, fs_ in name_of.items() for f in fs_}
    tag = lambda f: set(TAG[cls[f]]) | set(MORE.get(f, ''))
    for c, fs_ in name_of.items():
        if c not in TAG:
            sys.exit('명명 근거 표에 없는 것: ' + c)
        pool = [f for f in cls if not (tag(f) & set(TAG[c]))]
        B.add(5, c, '命名', 'ye', fs_, pool)
        for f in fs_:
            B.add(5, f, '方劑', 'myeong', [c], [k for k in TAG if not (set(TAG[k]) & tag(f))])
    wrote = group(p.of('저술', '의가', '의서'))
    for a, bs in wrote.items():
        B.add(5, a, '醫家', 'jeoseo', bs, allv(wrote) + ['內經', '太平惠民和劑局方'])
        for b in bs:
            B.add(5, b, '醫書', 'jeoja', [a], list(wrote))
    made = group(p.of('인물', '의가', '처방'))
    carry = group(p.of('저술', '의서', '처방'))
    origin = allv(made) + ['金匱腎氣丸', '錢氏白朮散', '陶氏平胃散']
    for a, fs_ in made.items():
        B.add(5, a, '醫家', 'changbang', fs_, allv(made) + allv(carry))
    for b, fs_ in carry.items():
        B.add(5, b, '醫書', 'sujae', fs_, origin)
    feat = group(p.of('특징', None, '특징'))
    for s, v in feat.items():
        B.add(5, s, '醫家' if p.kind[s] == '의가' else '醫書', 'teuk', v, allv(feat))
    return B, ko


def tables(B, ko):
    """규정집 표: 규정마다 [제목, 칸 이름들, 줄들]. 줄 = [대상, [값들], …]. 대상에서 값으로 가는 쪽만 싣는다."""
    T = []
    spec = [
        (0, '十劑', ['十劑'], ['gu', 'tteut', 'sok', 'bang']),
        (0, '十劑의 유래', ['分類'], ['chang', 'chul']),
        (1, '七方', ['七方'], ['teuk', 'bang']),
        (1, '七方의 출전', ['分類'], ['chul']),
        (1, '君臣佐使', ['君臣佐使', '佐藥'], ['gineung']),
        (1, '麻黃湯의 배역', ['方劑'], ['gun', 'sin', 'jwa', 'sa']),
        (1, '引經藥', ['引經', '方劑'], ['ingyeong']),
        (2, '甘草 · 麻黃의 짝', ['方劑'], ['gam', 'ma']),
        (2, '주약과 주치', ['方劑'], ['juyak', 'juchi', 'bon', 'ga']),
        (2, '配伍', ['配伍'], ['tteut']),
        (3, '八法의 갈래', ['八法'], ['gallae']),
        (3, '갈래마다', None, ['jeok', 'sang', 'bang']),
        (4, '煎法', ['煎法'], ['seong', 'yakjae', 'byeol']),
        (4, '劑型', ['劑型'], ['seong', 'gallae', 'ye', 'byeol']),
        (5, '이름을 붙인 근거', ['命名'], ['ye']),
        (5, '醫家와 醫書', ['醫家', '醫書'], ['jeoseo', 'changbang', 'sujae', 'teuk']),
    ]
    for reg, title, kinds, rels in spec:
        rows = []
        for s in B.subs.values():
            if kinds is not None and s['kind'] not in kinds:
                continue
            if kinds is None and s['kind'] == '方劑':
                continue
            cells = []
            hit = False
            for rel in rels:
                r = [x for x in s['rows'] if x['reg'] == reg and x['rel'] == rel]
                cells.append(r[0]['v'] if r else [])
                hit = hit or bool(r)
            if hit:
                rows.append([s['s']] + cells)
        used = [i for i in range(len(rels)) if any(r[i + 1] for r in rows)]
        T.append({'reg': reg, 'title': title, 'cols': [rels[i] for i in used], 'rows': [[r[0]] + [r[i + 1] for i in used] for r in rows]})
    return T


def main():
    deck = json.load(open(find_deck(), encoding='utf-8'))
    B, ko = build(deck)
    subs = list(B.subs.values())
    # 검사: 바꿔 넣을 값은 그 대상의 어느 줄에서도 맞는 값이 아니어야 한다(같은 관계 안에서)
    truth = collections.defaultdict(set)
    for s in subs:
        for r in s['rows']:
            truth[(s['s'], r['rel'])] |= set(r['v'])
    for s in subs:
        for r in s['rows']:
            bad = [x for x in r['x'] if x in truth[(s['s'], r['rel'])]]
            if bad:
                sys.exit(f"맞는 값이 틀린 값 묶음에 들어감: {s['s']} {r['rel']} {bad}")
            # 거꾸로 걸린 사실로도 맞으면 안 된다(예: 대표방 줄의 값 f 에 대해 f 의 十劑 가 이 대상)
    used = set()
    for s in subs:
        used.add(s['s'])
        for r in s['rows']:
            used |= set(r['v']) | set(r['x'])
    miss = sorted(u for u in used if u not in ko and any('\u4e00' <= ch <= '\u9fff' for ch in u))
    for m in miss:
        B.notes.append('읽기 없음: ' + m)
    data = {
        'regs': [{'id': i, 'han': h, 'ko': k, 'sub': s} for i, h, k, s in REGS],
        'lab': LAB,
        'subs': subs,
        'tables': tables(B, ko),
        'ko': {u: ko[u] for u in sorted(used) if u in ko and ko[u] != u},
    }
    if '--show' in sys.argv:
        for i, (rid, han, k, sub) in enumerate(REGS):
            print(f'\n══ 규정 {i + 1} {han} ({k})')
            for s in subs:
                rows = [r for r in s['rows'] if r['reg'] == i]
                if not rows:
                    continue
                print(f"  {s['s']} <{s['kind']}>")
                for r in rows:
                    print(f"      {LAB[r['rel']][0]:<8} {' '.join(r['v'])}    ✗ {len(r['x'])}: {' '.join(r['x'][:14])}{' …' if len(r['x']) > 14 else ''}")
        print('\n-- 적어 둘 것')
        for n in B.notes:
            print('  ' + n)
    nrow = sum(len(s['rows']) for s in subs)
    nfact = sum(len(r['v']) for s in subs for r in s['rows'])
    norow = [(s['s'], r['rel']) for s in subs for r in s['rows'] if not r['x']]
    json.dump(data, open(os.path.join(HERE, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f"data.json · 규정 {len(REGS)} · 대상 {len(subs)} · 줄 {nrow} · 사실 {nfact} · 바꿔 넣을 값이 없는 줄 {len(norow)} {norow[:8]}")


if __name__ == '__main__':
    main()
