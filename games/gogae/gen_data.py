#!/usr/bin/env python3
"""진단 스무고개 자료 만들기: 설한패(상한 · 온병) 덱 → data.json

덱의 패와 연결만 쓴다(교재 쪽 글 · 문답 풀이는 안 쓴다). 덱에 없는 내용은 더하지 않는다.
환자 = 처방 하나. 환자가 가진 증상 = 그 처방에 이어진 병증 · 단서 · 병기의 증상을 아래 규칙으로 모은 것.

  상한(덱 앞의 다섯 묶음)
    1. 처방에 「처방」으로 이어진 패가 그 처방의 조건이다.
    2. 조건의 증상 = 「징후」로 이어진 패 + (조건이 단서 패면) 그 패 자신 + 「병기」로 이어진 단서 패.
    3. 조건 X 와 그 아래 갈래(「분류」로 이어진 아래 패)가 같이 조건이면, X 에서는 어느 갈래에도 안 적힌 증상만 가져온다
       (蓄血證 의 如狂 · 發狂 처럼 갈래마다 갈리는 증상이 섞이지 않게).
    4. 처방이 하나도 안 걸린 윗갈래(結胸證 · 痞證)의 증상은 아래 갈래로 내려간다.
    5. 처방에 바로 걸린 「징후」도 더한다.
    6. 조건이 윗갈래뿐인데 다른 처방이 「그 윗갈래 + 아래 갈래」로 걸려 있으면(蓄血證 의 抵當丸) 가를 증상이 없으니 뺀다.
       증상이 똑같은 처방들은 서랍 하나로 묶는다.
    7. 자기 처방이 따로 걸린 단서(項背强直 · 久寒 · 腹滿大實痛)는 그 처방만의 증상이다. 윗패의 증상으로 치지 않는다.
  온병(衛氣營血)   단계 하나가 환자: 「징후」 · 「설맥」으로 이어진 패가 증상, 「처방」으로 이어진 대표방이 답.
  온병(병마다)     방제 하나가 환자: 그 방제에 이어진 병기의 「징후」(단서) + 방제에 바로 이어진 단서. 병 이름은 처음부터 알려 준다.

물음(고개) 열두 칸은 증상 이름에 든 글자로 나눈다(한 증상이 두 칸에 들 수 있다). 교재의 분류가 아니라 이 놀이의 칸이다.
"""
import json, os, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
NAME = 'deck_설한패_상한온병.json'
SRC = next((p for p in (os.environ.get('GOGAE_DECK'), os.path.join(HERE, '..', '.decks', NAME), os.path.join(HERE, '..', '자료', NAME)) if p and os.path.exists(p)), None)
if not SRC:
    sys.exit('덱을 못 찾음: ../.decks/ 나 ../자료/ 에 ' + NAME + ' 을 두거나 GOGAE_DECK 으로 알려 줘')

# 물음 열두 칸: (열쇠, 한자, 한글, 물음 말, 이 칸에 드는 글자나 낱말)
BUCKETS = [
    ('hanyeol', '寒熱', '한열', '춥거나 더운가', ['寒', '熱', '凉', '惡風', '潮']),
    ('han', '汗', '땀', '땀은 어떤가', ['汗']),
    ('dusin', '頭身', '머리·몸', '머리와 몸은 어떤가', ['頭', '面', '目', '眩', '巓', '項', '背', '骨', '腰', '手', '足', '肢', '厥', '身疼', '身痛', '身重', '身體', '身瞤', '體', '抽', '搐', '痙', '蠕', '振', '耳', '齒', '脣', '唇']),
    ('pyeon', '二便', '대소변', '대소변은 어떤가', ['便', '下利', '自利', '肛', '溏', '尿', '屎', '泄', '痢', '後重']),
    ('gu', '口渴', '입·갈증', '입과 목마름 · 먹는 것은 어떤가', ['渴', '口', '食', '飮', '饑', '咽', '喉', '嗜', '味']),
    ('hyung', '胸腹', '가슴·배', '가슴과 배는 어떤가', ['胸', '脇', '腹', '臍', '脘', '膈', '痞', '悸', '腸', '按', '心下', '心中', '撞', '結胸', '懊']),
    ('gu2', '嘔咳', '구역·기침', '구역질 · 기침 · 숨은 어떤가', ['嘔', '吐', '噦', '噫', '咳', '喘', '鼻', '痰', '嗽', '息', '咯']),
    ('sin', '神', '정신', '정신은 어떤가', ['煩', '躁', '狂', '譫', '昏', '寐', '臥', '神', '驚', '眠', '語']),
    ('ban', '斑血', '반진·피', '반진 · 피 · 살빛은 어떤가', ['斑', '疹', '痧', '血', '黃', '腫', '衄', '㾦']),
    ('seol', '舌', '혀', '혀는 어떤가', ['舌', '苔']),
    ('maek', '脈', '맥', '맥은 어떤가', ['脈']),
    ('etc', '其他', '그 밖', '그 밖에 다른 것은', []),
]
# 글자만으로 잘못 들어가는 것을 바로잡는다: 증상 → 빼야 할 칸
DROP = {
    '肢節煩疼': ['sin'], '煩渴': ['sin'], '大煩渴': ['sin'], '胸膈煩熱': ['sin'],      # 이 煩 은 정신이 아니라 「몹시」
    '手足厥寒': ['hanyeol'], '肛門灼熱': ['hanyeol'], '心中疼熱': ['hanyeol'],          # 자리가 뚜렷한 것은 그 자리 칸에만
    '小腸熱': ['hyung'], '咽腫': ['ban'], '咽腫腐': ['ban'], '頭面紅腫': ['ban'], '口鼻乾燥': ['gu2'],
    '腑有熱結': ['hanyeol'], '濕熱瀰漫': ['hanyeol'],
}
# 글자로는 안 잡히는 것: 증상 → 넣을 칸
ADD = {
    '濡軟': ['hyung'],            # 눌렀을 때의 느낌(按之濡)
    '動風': ['dusin'],            # 몸이 떨리고 당기는 것
    '腑實': ['pyeon'], '腑有熱結': ['pyeon'],
    '如積粉': ['seol'],           # 苔 가 쌓인 가루 같다
    '氣逆': ['gu2'],
}


def buckets_of(term):
    if '脈' in term:                                # 맥 · 혀를 말하는 것은 그 칸에만(苔黃 의 黃, 脈沈結 의 結 이 다른 칸으로 새지 않게)
        return ['maek']
    if '舌' in term or '苔' in term:
        return ['seol']
    got = [b[0] for b in BUCKETS[:-1] if any(k in term for k in b[4])]
    got = [g for g in got if g not in DROP.get(term, ())]
    for g in ADD.get(term, ()):
        if g not in got:
            got.append(g)
    return got or ['etc']


def load():
    with open(SRC, encoding='utf-8') as f:
        return json.load(f)


class Pack:
    def __init__(self, p):
        self.title = p['title']
        self.tip = p.get('tip', '')
        self.cards = p['cards']
        self.kinds = p['kinds']
        self.name = [c[0] for c in self.cards]
        self.ko = {c[0]: c[1] for c in self.cards}
        self.kind = {c[0]: c[2] for c in self.cards}
        self.links = [(self.name[a], self.name[b], self.kinds[k]) for a, b, k in p['links']]

    def of(self, x, kind, both=True):
        out = []
        for a, b, k in self.links:
            if k != kind:
                continue
            if a == x:
                out.append(b)
            elif both and b == x:
                out.append(a)
        return out


SIGNK = ('징후', '단서', '설맥')


def cold_cases(P):
    """상한 묶음 하나 → [(처방들, 증상들, 조건들, 치법들)]"""
    child = collections.defaultdict(list)
    parent = collections.defaultdict(list)
    for a, b, k in P.links:
        if k == '분류' and P.kind[a] in ('병증', '육경', '분류') and P.kind[b] in ('병증', '육경', '분류'):
            child[a].append(b)
            parent[b].append(a)

    has_rx = {x for x in P.name if any(P.kind[y] == '처방' for y in P.of(x, '처방'))}
    branch = {x for x in has_rx if P.kind[x] == '단서'}       # 자기 처방이 따로 걸린 단서(項背强直 · 久寒 · 腹滿大實痛): 그 처방만의 갈래다

    def own(x):                                   # x 에 바로 적힌 증상
        s = [y for y in P.of(x, '징후') if P.kind[y] in SIGNK and y not in branch]
        if P.kind[x] == '단서':
            s = [x] + s
        s += [y for y in P.of(x, '병기') if P.kind[y] == '단서' and y not in branch]
        return s

    conds_of = {f: [x for x in P.of(f, '처방') if P.kind[x] != '처방'] for f in [c[0] for c in P.cards if c[2] == '처방']}
    out = []
    for f in [c[0] for c in P.cards if c[2] == '처방']:
        conds = conds_of[f]
        signs = []

        def push(xs):
            for y in xs:
                if y not in signs:
                    signs.append(y)
        for x in conds:
            kids = [c for c in child[x]]
            if any(c in conds for c in kids):       # 규칙 3
                under = {y for c in kids for y in own(c)}
                push([y for y in own(x) if y not in under])
            else:
                push(own(x))
            seen, stack = set(), list(parent[x])    # 규칙 4
            while stack:
                a = stack.pop()
                if a in seen:
                    continue
                seen.add(a)
                if a not in has_rx:
                    push(own(a))
                stack += parent[a]
        push([y for y in P.of(f, '징후') if P.kind[y] in SIGNK])      # 규칙 5
        # 규칙 6: 조건이 윗갈래뿐인데, 다른 처방이 「그 윗갈래 + 아래 갈래」로 걸려 있으면(蓄血證 의 抵當丸) 이 처방만의 증상이 없다
        umbrella = bool(conds) and all(any(g != f and x in cg and any(c in cg for c in child[x]) for g, cg in conds_of.items()) for x in conds)
        direct = [y for y in P.of(f, '징후') if P.kind[y] in SIGNK]
        if umbrella and not direct:
            out.append((f, None, conds, []))        # 규칙 6: 뺀다
            continue
        cure = [y for y in P.of(f, '치법') if P.kind[y] == '치법']
        why = [y for x in conds + [f] for y in P.of(x, '병기') if P.kind[y] == '병기']
        out.append((f, signs, conds, cure, why))
    return out


def stage_cases(P):
    """衛氣營血: 단계 하나가 환자"""
    out = []
    for st in [c[0] for c in P.cards if c[2] == '단계']:
        signs = [y for y in P.of(st, '징후') if P.kind[y] in SIGNK] + [y for y in P.of(st, '설맥') if P.kind[y] in SIGNK]
        rx = [y for y in P.of(st, '처방') if P.kind[y] == '대표방']
        cure = [y for y in P.of(st, '치법') if P.kind[y] == '치법']
        out.append((rx, signs, [st], cure))
    return out


def warm_cases(P):
    """병마다의 온병 묶음: 방제 하나가 환자"""
    out = []
    for f in [c[0] for c in P.cards if c[2] == '방제']:
        pats = [x for x in P.of(f, '방제') if P.kind[x] == '병기']
        signs = []
        for x in pats:
            for y in P.of(x, '징후'):
                if P.kind[y] in SIGNK and y not in signs:
                    signs.append(y)
        for y in P.of(f, '단서→방'):
            if P.kind[y] in SIGNK and y not in signs:
                signs.append(y)
        dis = []
        for x in pats:
            for y in P.of(x, '병형') + P.of(x, '귀속'):
                if P.kind[y] == '온병' and y not in dis:
                    dis.append(y)
        for y in P.of(f, '귀속'):
            if P.kind[y] == '온병' and y not in dis:
                dis.append(y)
        out.append((f, signs, pats, dis))
    return out


# ---------- 六經 한 판(상한 다섯 묶음을 하나로) ----------
# 시렁(약장의 칸막이) 일곱: 六經 여섯 + 太陽篇의 變證(痞 · 結胸). 서랍은 위 다섯 장의 것을 그대로 옮겨 온다(증상은 손대지 않는다).
# 陰陽 · 자리(表裏) · 病性 은 개론 178쪽(六經病證의 特點)과 총강 654~666쪽의 말, 提綱 은 덱 여섯째 묶음의 「제강」 연결에서 가져온다.
SHELVES = [
    # (열쇠, 한자, 한글, 덱의 육경 패, 陰陽, 자리, 病性, 서랍: (장, 처방들))
    ('ty', '太陽', '태양', '太陽病', '陽', '表', '表寒', [('c0', None), ('c1', ['桃核承氣湯', '抵當湯', '五苓散'])]),
    ('bz', '變證', '변증', None, '陽', '邪陷', '痞 · 結胸', [('c1', ['大黃黃連瀉心湯', '半夏瀉心湯', '生薑瀉心湯', '甘草瀉心湯', '附子瀉心湯', '旋覆代赭石湯', '大陷胸湯', '小陷胸湯', '三物白散'])]),
    ('sy', '少陽', '소양', '少陽病', '陽', '半表半裏', '半表半裏', [('c2', ['小柴胡湯', '柴胡桂枝湯', '大柴胡湯'])]),
    ('ym', '陽明', '양명', '陽明病', '陽', '裏', '裏熱裏實', [('c2', ['白虎湯', '大承氣湯', '小承氣湯', '調胃承氣湯', '吳茱萸湯'])]),
    ('ti', '太陰', '태음', '太陰病', '陰', '裏', '裏虛寒', [('c3', ['理中湯', '桂枝加大黃湯'])]),
    ('si', '少陰', '소음', '少陰病', '陰', '裏', '心腎虛衰', [('c3', ['四逆湯', '通脈四逆湯', '白通湯', '眞武湯', '麻黃附子甘草湯', '黃連阿膠湯'])]),
    ('gy', '厥陰', '궐음', '厥陰病', '陰', '裏', '寒熱錯雜', [('c4', None)]),
]
# 옮아가는 길의 이름. 傳經 가운데 어느 經에서 어느 經으로 갔는지로 이름이 정해지는 것(六經 차례 = 太陽 陽明 少陽 太陰 少陰 厥陰).
WAY_OF = {('ty', 'ym'): '循經傳', ('ym', 'sy'): '循經傳', ('sy', 'ti'): '循經傳', ('ti', 'si'): '循經傳', ('si', 'gy'): '循經傳',
          ('ty', 'sy'): '越經傳', ('ty', 'ti'): '越經傳',
          ('ty', 'si'): '表裏傳', ('ym', 'ti'): '表裏傳', ('sy', 'gy'): '表裏傳',
          ('sy', 'ym'): '傳經'}
# 이름 풀이. 傳經 · 合病 · 兩感 · 本經自發 · 直中 은 개론 179쪽의 말 그대로. 循經傳 · 越經傳 · 表裏傳 은 개론 문제집 5편 15번의 선택지에 나오는 이름이고 풀이는 통설, 倂病 은 傷寒論 48 · 220조의 말.
WAYS = [
    ('初起', '초기', '風寒이 表로 들어와 太陽이 먼저 병을 받은 첫 단계'),
    ('循經傳', '순경전', '六經의 차례대로 옮아감 (太陽 → 陽明 → 少陽 → 太陰 → 少陰 → 厥陰)'),
    ('越經傳', '월경전', '차례의 한 經을 건너뛰어 옮아감 (太陽 → 少陽 · 太陽 → 太陰)'),
    ('表裏傳', '표리전', '表裏가 되는 經으로 옮아감 (太陽 → 少陰 · 陽明 → 太陰 · 少陽 → 厥陰)'),
    ('傳經', '전경', '太陽病이 생긴 뒤 다른 經으로 전해짐'),
    ('合病', '합병', '두 經(또는 세 經)의 병이 처음부터 동시에 나타남'),
    ('倂病', '병병', '한 經의 병이 다 낫기 전에 다른 經의 병이 이어서 나타남'),
    ('兩感', '양감', '陽經과 陰經이 동시에 병듦'),
    ('本經自發', '본경자발', '太陽病 없이 바로 陽明證 · 少陽證으로 발병'),
    ('直中', '직중', '三陽을 거치지 않고 바로 三陰證이 나타남'),
    ('兼證', '겸증', '그 經의 본디 병에 다른 증이 겹침'),
    ('變證', '변증', '失治 · 誤治로 병의 꼴이 바뀜'),
    ('寒化 深化', '한화 심화', '少陰寒化證이 더 깊어져 陰寒이 陽氣를 밀어냄 (格陽 · 戴陽)'),
    ('熱化', '열화', '少陰에서 陽을 따라 熱로 바뀜'),
]
# 까닭(病歷 쪽지에 적히는 말). 같은 까닭이라도 갈 곳이 여럿이다: 그래서 寒熱 한 칸을 물어 陰陽으로 가른다.
CAUSE = {
    'new': '風寒을 맞은 지 하루 이틀이다. 아직 아무 약도 쓰지 않았다.',
    'weak': '평소 몸이 虛한 사람이 風寒을 맞았다.',
    'sweat': '太陽病에 땀을 지나치게 냈다 (發汗太過).',
    'purge': '太陽病인데 表가 풀리기 전에 下法을 썼다 (誤下).',
    'late': '太陽病이 제때 풀리지 않고 여러 날 끌었다 (失治).',
    'self': '앞선 병 없이 처음부터 이 꼴이다.',
    'both': '여러 經의 증상이 처음부터 함께 나타났다.',
    'chain': '앞의 병이 다 낫기 전에 다음 經의 증상이 이어 나타났다.',
    'sybad': '少陽病을 잘못 다스렸거나 때를 놓쳤다 (誤治 · 失治).',
    'sypurge': '少陽病(柴胡證)에 다른 약으로 下法을 썼다 (誤下).',
    'ymbad': '陽明病에 찬 약과 下法을 지나치게 썼다.',
    'tibad': '太陰病을 잘못 다스렸다 (誤治).',
    'sibad': '少陰病을 잘못 다스렸거나 때를 놓쳤다 (誤治 · 失治).',
    'sideep': '少陰寒化證이 낫지 않고 더 깊어졌다.',
    'long': '太陽病이 열흘 넘게 끌었고 그 사이 下法을 두세 번 썼다.',
    'again2': '下法을 썼더니 명치가 막혔다. 병이 덜 빠졌다고 여겨 下法을 또 썼다.',
    'after': '땀을 내어 表는 풀렸다. 그런데 胃가 고르지 못하다.',
    'vomit': '본디 寒으로 설사하던 사람에게 의원이 吐法과 下法을 또 썼다.',
}
# 길: (열쇠, 앞 經들, 지금 시렁, 길 이름(None 이면 WAY_OF 에서), 까닭, 속내(맞힌 뒤에 보여 줌), 근거, 이 길로 오는 서랍들)
ROUTES = [
    ('ty0', [], 'ty', '初起', 'new', '風寒이 肌表를 막 덮쳤다. 太陽이 먼저 병을 받는다.', '총강 654', ['桂枝湯', '麻黃湯', '桂枝加葛根湯', '葛根湯', '小靑龍湯', '大靑龍湯', '桂枝加厚朴杏子湯']),
    ('ty1', [], 'ty', '兼證', 'weak', '脾胃가 약하고 氣血이 모자란 데에 邪氣가 들어왔다. 裏虛가 있으면 먼저 裏를 다스린다.', '총강 656~657', ['小建中湯', '炙甘草湯']),
    ('ty2', ['ty'], 'ty', '變證', 'purge', '下法을 잘못 쓴 뒤 肺氣가 위로 거슬렀다. 表는 아직 안 풀렸다.', '총강 656 · 傷寒論 43', ['桂枝加厚朴杏子湯']),
    ('ty3', ['ty', 'ym'], 'ty', '合病', 'both', '太陽과 陽明의 合病. 병의 무게가 아직 表에 있어 表를 푼다.', '傷寒論 32 · 36', ['葛根湯', '麻黃湯']),
    ('ty4', ['ty'], 'ty', '兼證', 'late', '太陽病이 밖으로 풀리지 않고 下焦로 들어갔다. 熱이 血과 맺히면 蓄血, 膀胱의 氣化가 막히면 蓄水.', '총강 657~658', ['桃核承氣湯', '抵當湯', '五苓散']),
    ('ty5', ['ty'], 'ty', '變證', 'sweat', '땀이 크게 난 뒤 膀胱의 氣化가 막혀 물이 고였다.', '傷寒論 71', ['五苓散']),
    ('bz1', ['ty'], 'bz', '變證', 'purge', '表가 풀리기 전에 下法을 써서 邪氣가 안으로 꺼져 들어갔다(內陷). 有形의 痰水와 맺히면 結胸, 無形의 氣만 막히면 痞.', '총강 660 · 傷寒論 131 · 134', ['大陷胸湯', '小陷胸湯', '三物白散', '大黃黃連瀉心湯', '半夏瀉心湯', '附子瀉心湯']),
    ('bz2', ['sy'], 'bz', '變證', 'sypurge', '柴胡證에 下法을 쓰면, 명치가 그득하고 단단하며 아프면 結胸, 그득하기만 하고 아프지 않으면 痞.', '傷寒論 149', ['大陷胸湯', '半夏瀉心湯']),
    ('bz3', ['ty', 'sy'], 'bz', '倂病', 'chain', '太陽과 少陽의 倂病에 도리어 下法을 써서 結胸이 됐다.', '傷寒論 150', ['大陷胸湯']),
    ('bz4', ['ty'], 'bz', '變證', 'after', '땀으로 表는 풀렸으나 胃氣가 고르지 못해 명치가 막혔다.', '傷寒論 157 · 161', ['生薑瀉心湯', '旋覆代赭石湯']),
    ('bz5', ['ty'], 'bz', '變證', 'again2', '下法을 거듭 써서 胃가 더 虛해지고 痞가 더 심해졌다.', '傷寒論 158', ['甘草瀉心湯']),
    ('sy1', ['ty'], 'sy', None, 'late', '太陽의 表邪가 밖으로 풀리지 않고 表에서 안으로 한 걸음 들어가, 寒이 熱로 바뀌어 半表半裏에 걸렸다.', '총강 661 · 傷寒論 266', ['小柴胡湯']),
    ('sy2', [], 'sy', '本經自發', 'self', '太陽病을 거치지 않고 바로 少陽證으로 발병했다.', '개론 179', ['小柴胡湯']),
    ('sy3', ['ty', 'sy'], 'sy', '合病', 'both', '邪氣가 少陽에 있는데 太陽의 表證도 함께 있다. 두 經의 邪氣를 같이 푼다.', '총강 661', ['柴胡桂枝湯']),
    ('sy4', ['ty'], 'sy', None, 'long', '柴胡證이 아직 남아 있는데 裏實이 겹쳤다 (少陽 兼 裏實).', '총강 661 · 傷寒論 103 · 104', ['大柴胡湯']),
    ('ym1', ['ty'], 'ym', None, 'late', '太陽의 邪氣가 제때 밖으로 풀리지 않아 陽明으로 전해졌다.', '총강 662', ['白虎湯', '大承氣湯', '小承氣湯', '調胃承氣湯']),
    ('ym2', ['sy'], 'ym', None, 'sybad', '少陽의 邪氣가 제때 풀리지 않아 陽明으로 전해졌다.', '총강 662', ['白虎湯', '大承氣湯', '小承氣湯', '調胃承氣湯']),
    ('ym3', [], 'ym', '本經自發', 'self', '본디 津液이 모자라거나 胃陽이 지나친 체질이라, 外邪를 받자 바로 燥로 바뀌어 陽明病이 됐다 (陽明自病).', '총강 662 · 개론 179', ['白虎湯', '大承氣湯', '小承氣湯', '調胃承氣湯']),
    ('ym4', ['ty'], 'ym', None, 'sweat', '땀을 지나치게 내어 津液이 마르고 胃 속이 말랐다. 그래서 陽明으로 옮아갔다.', '傷寒論 26 · 70 · 181', ['白虎湯', '調胃承氣湯']),
    ('ym5', ['ty', 'ym'], 'ym', '倂病', 'chain', '二陽倂病. 太陽의 땀이 시원하게 나지 않은 채 陽明으로 옮아갔고, 이제 太陽證은 그쳤다.', '傷寒論 48 · 220', ['大承氣湯']),
    ('ym6', ['ty', 'sy', 'ym'], 'ym', '合病', 'both', '三陽合病. 熱이 陽明에 치우쳐 있다.', '傷寒論 219', ['白虎湯']),
    ('ym7', [], 'ym', '變證', 'self', '陽明病은 實熱이 위주이지만, 본디 胃陽이 모자란 체질이면 虛寒의 變證이 나타난다.', '총강 663', ['吳茱萸湯']),
    ('ti1', [], 'ti', '直中', 'self', '본디 脾陽이 떨치지 못하는 사람에게 寒邪가 바로 들어왔다.', '총강 664 · 개론 179', ['理中湯', '桂枝加大黃湯']),
    ('ti2', ['ym'], 'ti', None, 'ymbad', '三陽病의 치료가 알맞지 않아 脾陽이 상했다.', '총강 664', ['理中湯']),
    ('ti3', ['sy'], 'ti', None, 'sybad', '三陽病의 치료가 알맞지 않아 脾陽이 상했다.', '총강 664', ['理中湯']),
    ('ti4', ['ty'], 'ti', None, 'purge', '本太陽病인데 의원이 도리어 下法을 써서 배가 그득하고 아프다. 太陰에 속한다.', '傷寒論 279', ['桂枝加大黃湯']),
    ('si1', [], 'si', '直中', 'self', '본디 腎陽이 虛한 사람에게 寒邪가 바로 들어왔다.', '총강 664 · 개론 179', ['四逆湯', '眞武湯']),
    ('si2', ['ty'], 'si', None, 'sweat', '땀을 지나치게 내어 陽氣가 땀을 따라 빠져나갔다 (過汗 亡陽).', '총강 656 · 傷寒論 29 · 82', ['四逆湯', '眞武湯']),
    ('si3', ['ti'], 'si', None, 'tibad', '太陰病의 치료를 잘못하면 병이 더 나아가 心腎陽虛의 少陰病이 된다.', '총강 664', ['四逆湯']),
    ('si4', ['si'], 'si', '寒化 深化', 'sideep', '陰寒이 지나치게 盛해 陽氣를 밀어냈다. 밖으로 밀리면 格陽, 위로 밀리면 戴陽.', '총강 665', ['通脈四逆湯', '白通湯']),
    ('si5', ['ty', 'si'], 'si', '兩感', 'weak', '본디 少陰이 虛한 사람이 寒邪를 맞아 太陽과 少陰이 동시에 병들었다 (太少兩感).', '총강 665 · 개론 179', ['麻黃附子甘草湯']),
    ('si6', [], 'si', '熱化', 'self', '少陰은 水火 두 기운을 겸한다. 腎陰이 모자라고 心陽이 亢盛하면 陽을 따라 熱로 바뀐다.', '총강 664 · 666', ['黃連阿膠湯']),
    ('gy1', ['sy'], 'gy', None, 'sybad', '他經의 병을 誤治 · 失治해 厥陰으로 전변했다. 少陽과 厥陰은 表裏다.', '총강 666 · 개론 문제집 5편 15', ['烏梅丸', '白頭翁湯', '乾薑黃芩黃連人蔘湯']),
    ('gy2', ['si'], 'gy', None, 'sibad', '他經의 병을 誤治 · 失治해 厥陰으로 전변했다. 厥陰은 三陰의 마지막 經이다.', '총강 666', ['烏梅丸', '吳茱萸湯', '當歸四逆湯']),
    ('gy3', [], 'gy', '直中', 'self', '厥陰 本經이 바로 外邪를 받아 발병했다.', '총강 666', ['烏梅丸', '吳茱萸湯', '白頭翁湯', '當歸四逆湯', '當歸四逆加吳茱萸生薑湯']),
    ('gy4', ['gy'], 'gy', '變證', 'vomit', '吐法과 下法을 거듭해 위의 熱과 아래의 寒이 서로 막혔다 (寒格).', '傷寒論 359', ['乾薑黃芩黃連人蔘湯']),
]
# 내가 잘못 다스렸을 때(틀린 서랍을 열었을 때) 병이 옮아가는 길. 같은 시렁 안에서만 틀릴 수 있다(시렁을 먼저 맞혀야 서랍이 나온다).
# (열쇠, 시렁, 본디 환자의 처방들(None = 그 시렁의 아무나), 내가 연 서랍들, 무슨 잘못인지, 속내, 근거, 옮아갈 곳: (시렁, 처방))
HARD_SWEAT = ['麻黃湯', '葛根湯', '大靑龍湯', '小靑龍湯']
MIS = [
    ('m1', 'ty', ['桂枝湯', '桂枝加葛根湯', '桂枝加厚朴杏子湯', '小建中湯', '炙甘草湯'], HARD_SWEAT, '땀이 나는 表虛 · 裏虛한 사람에게 센 發汗劑를 썼다 (發汗太過).',
     '表虛나 裏虛에 發汗劑를 잘못 쓰면 正氣가 더 虛해져 變證이 생긴다. 津液이 마르면 陽明으로, 陽氣가 빠지면 少陰으로 간다.', '총강 655~657 · 傷寒論 26 · 82', [('ym', '白虎湯'), ('si', '眞武湯'), ('si', '四逆湯')]),
    ('m2', 'ty', ['桂枝湯', '麻黃湯', '桂枝加葛根湯', '葛根湯', '小靑龍湯', '大靑龍湯', '桂枝加厚朴杏子湯', '炙甘草湯', '小建中湯', '五苓散'], ['桃核承氣湯', '抵當湯'], '表가 풀리지 않았는데 下法을 썼다 (誤下).',
     '表邪가 풀리기 전에 攻下하면 外邪가 안으로 꺼져 들어간다. 結胸이나 痞가 되고, 脾가 상하면 太陰으로 간다.', '총강 660 · 663 · 傷寒論 131 · 279', [('bz', '大陷胸湯'), ('bz', '小陷胸湯'), ('bz', '半夏瀉心湯'), ('bz', '大黃黃連瀉心湯'), ('ti', '桂枝加大黃湯')]),
    ('m3', 'ty', HARD_SWEAT, ['桂枝湯', '桂枝加葛根湯', '桂枝加厚朴杏子湯', '小建中湯', '炙甘草湯'], '땀이 막힌 表實에 약한 약을 써서 땀이 시원하게 나지 않았다 (失治).',
     '太陽의 邪氣가 제때 풀리지 않으면 少陽이나 陽明으로 전해진다.', '총강 661~662 · 傷寒論 48', [('sy', '小柴胡湯'), ('ym', '調胃承氣湯'), ('ym', '大承氣湯')]),
    ('m4', 'bz', ['大黃黃連瀉心湯', '半夏瀉心湯', '生薑瀉心湯', '附子瀉心湯', '旋覆代赭石湯'], ['大陷胸湯', '三物白散'], '맺힌 것이 없는 痞에 센 下法을 썼다 (誤下).',
     '痞에 다시 下法을 쓰면 胃가 더 虛해지고 痞가 더 심해진다.', '傷寒論 158', [('bz', '甘草瀉心湯')]),
    ('m5', 'bz', ['甘草瀉心湯'], ['大陷胸湯', '三物白散'], '胃가 虛한 痞에 센 下法을 또 썼다 (誤下).',
     '三陽病의 치료가 알맞지 않으면 脾陽이 상해 太陰病이 된다.', '총강 664', [('ti', '理中湯')]),
    ('m6', 'sy', ['小柴胡湯', '柴胡桂枝湯'], ['大柴胡湯'], '裏實이 없는 少陽病에 下法을 썼다 (誤下).',
     '少陽病은 汗 · 吐 · 下를 모두 금한다. 柴胡證에 下法을 쓰면 結胸이나 痞가 된다.', '총강 661 · 傷寒論 149', [('bz', '大陷胸湯'), ('bz', '半夏瀉心湯')]),
    ('m7', 'ym', ['白虎湯', '吳茱萸湯', '小承氣湯', '調胃承氣湯'], ['大承氣湯'], '燥屎가 다 맺히지 않았는데 峻下했다 (誤下).',
     '腑實이 되지 않은 無形의 熱, 胃氣가 虛寒한 경우에는 攻下를 금한다. 三陽病의 치료가 알맞지 않으면 脾陽이 상해 太陰病이 된다.', '총강 663~664', [('ti', '理中湯')]),
    ('m8', 'ti', ['理中湯'], ['桂枝加大黃湯'], '脾가 虛寒한 사람에게 大黃을 썼다 (誤下).',
     '太陰病의 치료를 잘못하면 병이 더 나아가 心腎陽虛의 少陰病이 된다.', '총강 664 · 傷寒論 280', [('si', '四逆湯')]),
    ('m9', 'si', ['四逆湯', '眞武湯', '白通湯'], ['麻黃附子甘草湯', '黃連阿膠湯'], '陽氣가 虛한 少陰寒化證에 땀을 내거나 찬 약을 썼다 (誤治).',
     '少陰病은 發汗과 攻下를 절대 금한다. 陰寒이 더 盛해지면 陽氣가 밖으로 밀려 格陽證이 된다.', '총강 665~666', [('si', '通脈四逆湯')]),
    ('m10', 'si', ['通脈四逆湯'], ['麻黃附子甘草湯', '黃連阿膠湯'], '陽氣가 虛한 少陰寒化證에 땀을 내거나 찬 약을 썼다 (誤治).',
     '少陰病은 發汗과 攻下를 절대 금한다. 陰寒이 아래에서 盛하면 陽氣가 위로 밀려 戴陽證이 된다.', '총강 665~666', [('si', '白通湯')]),
]


def six_chapter(chapters, cold):
    """상한 다섯 장의 서랍을 시렁 일곱에 나눠 담은 장 하나 + 시렁 · 길 · 잘못 다스림의 표"""
    by = {ch['id']: ch for ch in chapters}
    P5 = cold[5]
    cases, shelves, where = [], [], {}
    for sid, han, kor, card, yy, pos, nat, src in SHELVES:
        gang = [y for y in P5.of(card, '제강')] if card else []
        if card and not gang:
            sys.exit('提綱 을 못 찾음: ' + card)
        nat_deck = [y for y in P5.of(card, '병성')] if card else []
        shelves.append({'id': sid, 'han': han, 'ko': kor, 'yy': yy, 'pos': pos, 'nat': nat, 'deck': nat_deck, 'gang': gang})
        for cid, names in src:
            for c in by[cid]['cases']:
                if names is None or c['rx'][0] in names:
                    where[(sid, c['rx'][0])] = len(cases)
                    cases.append(dict(c, shelf=sid))
            for nm in names or []:
                if (sid, nm) not in where:
                    sys.exit('서랍을 못 찾음: %s %s' % (cid, nm))
    if len(cases) != sum(len(by['c%d' % i]['cases']) for i in range(5)):
        sys.exit('六經: 서랍 수가 다섯 장의 합과 다름')
    seen = collections.Counter(c['rx'][0] for c in cases)
    for c in cases:                                   # 吳茱萸湯 은 陽明과 厥陰에 하나씩 있다: 기록의 열쇠를 따로 둔다
        if seen[c['rx'][0]] > 1:
            c['key'] = c['rx'][0] + '@' + c['shelf']
    ids = {s[0] for s in SHELVES}
    routes = []
    for rid, frm, to, way, cause, more, ref, names in ROUTES:
        if way is None:
            way = WAY_OF[(frm[0], to)]
        if to not in ids or any(f not in ids for f in frm) or cause not in CAUSE or way not in [w[0] for w in WAYS]:
            sys.exit('길이 잘못됨: ' + rid)
        routes.append({'id': rid, 'from': frm, 'to': to, 'way': way, 'cause': cause, 'more': more, 'src': ref, 'c': [where[(to, n)] for n in names]})
    lone = [c['rx'][0] for i, c in enumerate(cases) if not any(i in r['c'] for r in routes)]
    if lone:
        sys.exit('길이 없는 서랍: ' + ' '.join(lone))
    mis = []
    for mid, sid, truth, picked, cause, more, ref, to in MIS:
        mis.append({'id': mid, 'shelf': sid, 'truth': [where[(sid, n)] for n in truth], 'picked': [where[(sid, n)] for n in picked], 'cause': cause, 'more': more, 'src': ref,
                    'to': [where[t] for t in to], 'way': [WAY_OF.get(('ty' if sid == 'bz' else sid, t[0]), '變證') for t in to]})      # 變證 시렁은 太陽篇의 것이라 길 이름은 太陽에서 간 것으로 친다
    ch = {'id': 'six', 'title': '六經 한 판', 'sub': '傷寒 통합', 'six': True, 'free': None, 'cases': cases,
          'tip': '病歷을 읽고 陰陽과 六經부터 짚어. 같은 까닭이라도 갈 곳은 여럿이야. 寒熱 한 칸이 陰陽을 갈라 줘.'}
    six = {'shelves': shelves, 'routes': routes, 'mis': mis, 'cause': CAUSE, 'ways': [{'han': w[0], 'ko': w[1], 'say': w[2]} for w in WAYS]}
    return ch, six


# ---------- 總臨床 한 판(傷寒 六經 + 溫病 여덟 병을 한 진료소에) ----------
# 傷寒 쪽은 六經 한 판의 시렁 · 서랍 · 길을 그대로 쓴다(서랍 번호도 같다). 溫病 쪽은 병 하나가 시렁 하나다.
# 병마다의 철 · 유형(新感 · 伏邪) · 성질(溫熱 · 濕熱) · 特徵 · 관련 이름은 덱 온병 둘째 묶음(온병 8종)의 연결에서, 서랍은 풍온·춘온 / 서온·습온 / 복서·추조 등 세 장에서,
# 衛氣營血 가리기의 단계마다의 증상 · 대표방은 첫째 묶음(위기영혈)에서 가져온다. 손으로 적은 것은 열쇠와 新感 · 伏邪의 풀이뿐이다.
WARM_SHELVES = [('wf', '風溫'), ('wc', '春溫'), ('ws', '暑溫'), ('wd', '濕溫'), ('wb', '伏暑'), ('wj', '秋燥'), ('wt', '大頭溫'), ('wh', '爛喉痧')]
WARM_WAYS = [
    ('新感', '신감', '邪氣를 받자 바로 앓음. 처음에 表熱證이 주로 나타나는 꼴 (병이 表에서 생김)'),
    ('伏邪', '복사', '邪氣가 숨어 있다가 뒤에 드러남. 처음부터 裏熱證이 주로 나타나는 꼴 (병이 裏에서 생김 · 春溫과 伏暑)'),
]
WARM_CAUSE = {'溫熱': '溫熱의 병이다 (濕이 끼지 않았다).', '濕熱': '濕熱의 병이다 (濕이 끼었다).'}


def all_chapter(chapters, six_ch, six, warm):
    by = {ch['id']: ch for ch in chapters}
    P1 = warm[1]
    cases = [dict(c) for c in six_ch['cases']]        # 앞 마흔세 서랍은 六經 한 판과 같은 차례 → 길 · 잘못 다스림의 번호를 그대로 쓴다
    shelves, routes = [], []
    for sid, han in WARM_SHELVES:
        one = lambda kind: P1.of(han, kind)
        typ, nat, season = one('유형'), one('성질'), one('계절')
        feat = [y for y in one('특징') if P1.kind[y] == '특징']
        say = [y for y in one('특징') if P1.kind[y] != '특징']
        alias = one('별칭')
        if len(typ) != 1 or len(nat) != 1 or len(season) != 1 or not feat or typ[0] not in [w[0] for w in WARM_WAYS] or nat[0] not in WARM_CAUSE:
            sys.exit('溫病 시렁의 철 · 유형 · 성질 · 特徵 을 못 찾음: ' + han)
        mine = []
        for cid in ('w2', 'w3', 'w4'):
            for c in by[cid]['cases']:
                if c.get('dis') == [han]:
                    mine.append(len(cases))
                    cases.append(dict(c, shelf=sid))
                elif han in c.get('dis', []):
                    sys.exit('두 병에 걸친 서랍: ' + c['rx'][0])
        if not mine:
            sys.exit('서랍이 없는 병: ' + han)
        shelves.append({'id': sid, 'han': han, 'ko': P1.ko[han], 'side': 'w', 'yy': nat[0], 'pos': season[0], 'nat': ' · '.join(feat), 'type': typ[0], 'season': P1.ko[season[0]], 'feat': feat, 'alias': alias, 'gang': []})
        more = '特徵은 ' + ' · '.join(feat) + '.' + (' ' + ' '.join(say) + '.' if say else '') + (' 관련 이름 ' + ' · '.join(alias) + '.' if alias else '')
        routes.append({'id': sid, 'from': [], 'to': sid, 'way': typ[0], 'cause': nat[0], 'season': P1.ko[season[0]], 'warm': True, 'more': more, 'src': '덱 온병 8종', 'c': mine})
    n_warm = sum(len(by[c]['cases']) for c in ('w2', 'w3', 'w4'))
    if len(cases) != len(six_ch['cases']) + n_warm:
        sys.exit('總臨床: 溫病 서랍 수가 세 장의 합과 다름')
    seen = collections.Counter(c['rx'][0] for c in cases)
    for c in cases:                                   # 白虎湯 은 陽明 · 風溫 · 暑溫 에 하나씩 있다: 기록의 열쇠를 따로 둔다
        if seen[c['rx'][0]] > 1:
            c['key'] = c['rx'][0] + '@' + c['shelf']
    stages = []
    for i, (rx, signs, st, cure) in enumerate(stage_cases(warm[0])):
        if rx and signs:
            stages.append({'id': 'st%d' % i, 'han': st[0], 'ko': warm[0].ko[st[0]], 'rx': rx, 'gang': signs, 'cure': cure})
    if len(stages) != 4:
        sys.exit('衛氣營血 네 단계를 못 찾음')
    ch = {'id': 'all', 'title': '總臨床 한 판', 'sub': '寒溫 총괄', 'six': True, 'all': True, 'free': None, 'cases': cases,
          'tip': '病歷부터 읽어. 앞선 經과 까닭이 적혔으면 傷寒, 철과 新感 · 伏邪가 적혔으면 溫病이야. 같은 봄이라도 風溫은 新感, 春溫은 伏邪.'}
    allb = {'shelves': shelves, 'routes': routes, 'cause': WARM_CAUSE, 'ways': [{'han': w[0], 'ko': w[1], 'say': w[2]} for w in WARM_WAYS], 'stages': stages}
    return ch, allb


def main(show=False):
    D = load()
    cold = [Pack(p) for p in D['packs']]
    warm = [Pack(p) for p in D['warmCourse']['packs']]
    ko = {}
    for P in cold + warm:
        ko.update(P.ko)
    chapters = []
    notes = []

    def add_chapter(cid, title, sub, tip, rows, free=None):
        # rows: [{'rx': [...], 'signs': [...], 'why': [...], 'cure': [...], 'dis': [...]}]
        merged = []
        for r in rows:
            key = tuple(sorted(r['signs'])) + tuple(sorted(r.get('dis', [])))
            m = next((x for x in merged if x['_k'] == key), None)
            if m:
                m['rx'] += [x for x in r['rx'] if x not in m['rx']]
                for fld in ('why', 'cure'):
                    for y in r.get(fld, []):
                        if y not in m.setdefault(fld, []):
                            m[fld].append(y)
                notes.append('%s: 증상이 같아 한 서랍으로 묶음 → %s' % (title, ' · '.join(m['rx'])))
            else:
                r['_k'] = key
                merged.append(r)
        for r in merged:
            del r['_k']
        chapters.append({'id': cid, 'title': title, 'sub': sub, 'tip': tip, 'cases': merged, 'free': free})

    for i, P in enumerate(cold[:5]):
        rows = []
        for row in cold_cases(P):
            f, signs = row[0], row[1]
            if signs is None:
                notes.append('%s: %s 는 윗갈래(%s)에만 걸려 가를 증상이 없어 뺌' % (P.title, f, ' · '.join(row[2])))
                continue
            if not signs:
                notes.append('%s: %s 는 증상이 없어 뺌' % (P.title, f))
                continue
            why = []
            for y in row[2] + row[4]:
                if y not in why:
                    why.append(y)
            rows.append({'rx': [f], 'signs': signs, 'why': why, 'cure': row[3]})
        add_chapter('c%d' % i, P.title, '傷寒', P.tip, rows)

    P = warm[0]
    rows = []
    for rx, signs, st, cure in stage_cases(P):
        if rx and signs:
            rows.append({'rx': rx[:1], 'alt': rx[1:], 'signs': signs, 'why': st, 'cure': cure})
        else:
            notes.append('%s: %s 는 대표방이나 증상이 없어 뺌' % (P.title, st[0]))
    add_chapter('w0', P.title, '溫病', P.tip, rows)

    for i in (2, 3, 4):
        P = warm[i]
        rows = []
        for f, signs, pats, dis in warm_cases(P):
            if not signs:
                notes.append('%s: %s 는 단서가 없어 뺌' % (P.title, f))
                continue
            rows.append({'rx': [f], 'signs': signs, 'why': pats, 'cure': [], 'dis': dis})
        add_chapter('w%d' % i, P.title, '溫病', P.tip, rows, free='dis')

    six_ch, six = six_chapter(chapters, cold)
    chapters.append(six_ch)                           # 맨 뒤에 붙인다(앞 아홉 장의 번호가 안 바뀌게). 화면에서는 맨 앞에 보인다
    all_ch, allb = all_chapter(chapters, six_ch, six, warm)
    chapters.append(all_ch)                           # 그 뒤에 總臨床 한 판(열한째)

    signs = {}
    for ch in chapters:
        for c in ch['cases']:
            for s in c['signs']:
                signs.setdefault(s, buckets_of(s))
    used = set(signs)
    for ch in chapters:
        for c in ch['cases']:
            used.update(c['rx'])
            used.update(c.get('alt', []))
            used.update(c['why'])
            used.update(c['cure'])
            used.update(c.get('dis', []))
    for sh in six['shelves']:
        used.update(sh['gang'])
    for sh in allb['shelves']:
        used.update([sh['han'], sh['yy'], sh['pos'], sh['type']] + sh['feat'] + sh['alias'])
    for st in allb['stages']:
        used.update([st['han']] + st['rx'] + st['gang'] + st['cure'])
    out = {
        'buckets': [{'id': b[0], 'han': b[1], 'ko': b[2], 'ask': b[3]} for b in BUCKETS],
        'chapters': chapters,
        'signs': signs,
        'ko': {k: ko[k] for k in sorted(used) if k in ko},
        'six': six,
        'all': allb,
    }
    if show:
        for ch in chapters:
            print('\n## %s (%s) 서랍 %d' % (ch['title'], ch['id'], len(ch['cases'])))
            for c in ch['cases']:
                print('  %-28s %s' % (' · '.join(c['rx'] + c.get('alt', [])) + (' <' + ' '.join(c['dis']) + '>' if c.get('dis') else ''), ' '.join('%s[%s]' % (s, ','.join(x[:3] for x in signs[s])) for s in c['signs'])))
                if c['cure'] or c['why']:
                    print('  %28s 까닭 %s | 치법 %s' % ('', ' '.join(c['why']), ' '.join(c['cure'])))
        print('\n-- 적어 둘 것')
        for n in notes:
            print('  ' + n)
        cnt = collections.Counter(b for s in signs.values() for b in s)
        print('\n-- 칸마다 증상 수', dict(cnt), '· 증상', len(signs))
        print('-- 그 밖:', ' '.join(s for s, b in signs.items() if b == ['etc']))
        print('-- 두 칸 이상:', ' '.join('%s[%s]' % (s, ','.join(b)) for s, b in signs.items() if len(b) > 1))
    return out, notes


if __name__ == '__main__':
    data, notes = main(show='--show' in sys.argv)
    with open(os.path.join(HERE, 'data.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('data.json · 장 %d · 서랍 %d · 증상 %d' % (len(data['chapters']), sum(len(c['cases']) for c in data['chapters']), len(data['signs'])))
