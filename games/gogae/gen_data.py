#!/usr/bin/env python3
"""진맥 스무고개 자료 만들기: 설한패(상한 · 온병) 덱 → data.json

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
    out = {
        'buckets': [{'id': b[0], 'han': b[1], 'ko': b[2], 'ask': b[3]} for b in BUCKETS],
        'chapters': chapters,
        'signs': signs,
        'ko': {k: ko[k] for k in sorted(used) if k in ko},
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
