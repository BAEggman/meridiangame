#!/usr/bin/env python3
"""원님 재판 · 풍뢰패 덱의 패와 연결에서 재판 여덟 날(마당에 꿇어앉은 피고와 그들의 증언)을 만든다.

  python3 -I gen_data.py          data.json 을 쓴다
  python3 -I gen_data.py --show   날마다 피고와 증언을 찍는다

덱에서 쓰는 것은 패([漢字, 한글, 종류])와 연결([패, 패, 관계])뿐이다. 교재 쪽 글(sheets)과 문답 풀이(bank)는 쓰지 않는다.
피고 하나 = 병기(또는 邪氣 · 七情 · 병기십구조의 귀속). 증언 = 그 피고에 이어진 패(단서 · 핵심어 · 성질 · 발현 · 조문 …).
사건 = 피고 하나와 고변 한두 마디(lead). 대질 = 피고가 죄를 떠넘기는 상대(rivals · 덱의 「감별」 연결).
"""
import json, os, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
NAME = 'deck_풍뢰패_병인병기.json'


def find_deck():
    c = [os.environ.get('JAEPAN_DECK'), os.path.join(HERE, '..', '.decks', NAME), os.path.join(HERE, '..', '자료', NAME)]
    for p in c:
        if p and os.path.exists(p):
            return p
    sys.exit('덱을 찾지 못했다: ' + NAME + ' (JAEPAN_DECK · ../.decks/ · ../자료/)')


class Pack:
    def __init__(self, p):
        self.title = p['title']
        self.cards = p['cards']
        self.kind = {c[0]: c[2] for c in p['cards']}
        self.ko = {c[0]: c[1] for c in p['cards']}
        self.links = [(p['cards'][a][0], p['cards'][b][0], p['kinds'][k]) for a, b, k in p['links']]

    def names(self, kind):
        return [c[0] for c in self.cards if c[2] == kind]

    def to(self, a, rel):
        """a 에서 rel 로 나가는 패들(덱에 적힌 차례)."""
        return [y for x, y, k in self.links if x == a and k == rel]

    def frm(self, b, rel):
        """rel 로 b 에 들어오는 패들."""
        return [x for x, y, k in self.links if y == b and k == rel]


# 증언의 갈래: (라벨, 읽기)
LAB = {
    'c1': ('첫 단서', ''), 'c2': ('둘째 단서', ''), 'key': ('핵심어', ''),
    'gye': ('季節', '계절'), 'teuk': ('特徵', '특징'), 'seong': ('性質', '성질'), 'bal': ('發現', '발현'),
    'gi': ('氣의 변화', ''), 'jang': ('五臟', '오장'), 'win': ('이긴다', ''), 'lose': ('진다', ''),
    'jo': ('條文', '조문'), 'dwi': ('뒷구절', ''), 'pul': ('풀이', ''),
}

# 재판 여덟 날: (id, 漢字, 한글, 한 줄, 갈래, 마당 한 줄에 몇 명)
DAYS = [
    ('d1', '六淫', '육음', '風 寒 暑 濕 燥 火의 성질과 발현', 'yuk', 3),
    ('d2', '七情', '칠정', '감정마다 氣가 어떻게 변하고 어느 장에 딸리며 누가 누구를 이기는가', 'jeong', 4),
    ('d3', '邪正盛衰', '사정성쇠', '虛와 實, 眞假, 병의 경과 열두 가지', 'tri', 4),
    ('d4', '陰陽失調', '음양실조', '偏勝과 偏衰, 格拒, 亡陽과 亡陰 열 가지', 'tri', 4),
    ('d5', '氣血失常', '기혈실상', '氣病 · 血病 · 氣血 관계 열여섯 가지', 'tri', 4),
    ('d6', '津液代謝失常', '진액대사실상', '津液의 부족과 정체 여덟 가지', 'tri', 4),
    ('d7', '內生五邪', '내생오사', '內風 다섯 · 內寒 · 內濕 · 內燥 · 火 넷', 'tri', 4),
    ('d8', '病機十九條', '병기십구조', '諸○○○ 皆屬於 무엇인가. 조문 스무 줄과 귀속 열셋', 'jo', 5),
]


def st(t, ko, r, **kw):
    d = {'t': t, 'ko': ko, 'r': r}
    d.update(kw)
    return d


def build(deck):
    P = [Pack(p) for p in deck['packs']]
    days = []

    # ───────── 첫째 날 六淫 ─────────
    p = P[0]
    yard = []
    for s in p.names('육음'):
        sts = [st(x, p.ko[x], 'gye') for x in p.to(s, '계절')] + [st(x, p.ko[x], 'teuk') for x in p.to(s, '배속')]
        bal = []
        for q in p.to(s, '성질'):
            sts.append(st(q, p.ko[q], 'seong'))
            for b in p.to(q, '발현'):
                bal.append(st(b, p.ko[b], 'bal', of=q))
        assert sorted(x['t'] for x in bal) == sorted(p.to(s, '발현')), s
        sts += bal
        bi = [i for i, x in enumerate(sts) if x['r'] == 'bal']
        lead = [{'k': s + '|' + sts[a]['t'], 'c': [a, b]} for a in bi for b in bi if a != b]      # 발현 둘(차례는 아무렇게나)
        yard.append({'s': s, 'ko': p.ko[s], 'grp': '', 'st': sts, 'lead': lead})
    days.append((yard, [], 'all'))

    # ───────── 둘째 날 七情 ─────────
    yard = []
    seven = p.names('칠정')
    for s in seven:
        sts = [st(x, p.ko[x], 'gi') for x in p.to(s, '기변')] + [st(x, p.ko[x], 'jang') for x in p.to(s, '배속')]
        sts += [st(x + '를 이긴다' if (ord(p.ko[x][-1]) - 0xAC00) % 28 == 0 else x + '을 이긴다', p.ko[x], 'win') for x in p.to(s, '이김')]
        sts += [st(x + '에게 진다', p.ko[x], 'lose') for x in p.frm(s, '이김')]
        yard.append({'s': s, 'ko': p.ko[s], 'grp': '', 'st': sts, 'lead': []})
    days.append((yard, [], 'all'))

    # ───────── 셋째 ~ 일곱째 날: 병기와 두 단서 · 핵심어 ─────────
    cat = collections.OrderedDict()            # 범주 → [(pack, 병기)]
    for pk in P[1:4]:
        for s in pk.names('병기'):
            c = pk.to(s, '범주')
            assert len(c) == 1, s
            cat.setdefault(c[0], []).append((pk, s))
    order = ['邪正盛衰', '陰陽失調', '氣血失常', '津液代謝失常', '內生五邪']
    assert list(cat) == order, list(cat)
    for c in order:
        yard = []
        names = [s for _, s in cat[c]]
        for pk, s in cat[c]:
            c1, c2, key = pk.to(s, '첫단서'), pk.to(s, '둘째단서'), pk.frm(s, '귀결')
            assert len(c1) == 1 and len(c2) == 1 and len(key) <= 1, (s, c1, c2, key)
            assert pk.to(c1[0], '동반') == c2, s
            sts = [st(c1[0], pk.ko[c1[0]], 'c1'), st(c2[0], pk.ko[c2[0]], 'c2')] + [st(k, pk.ko[k], 'key') for k in key]
            yard.append({'s': s, 'ko': pk.ko[s], 'grp': '', 'st': sts, 'lead': [{'k': s, 'c': [0, 1]}]})
        pairs = []
        for pk in P[1:4]:
            for a, b, k in pk.links:
                if k == '감별' and a in names and b in names:
                    pairs.append([names.index(a), names.index(b)])
        days.append((yard, pairs, 'pair'))

    # ───────── 여덟째 날 病機十九條: 피고는 귀속 열셋, 사건은 조문 스무 줄 ─────────
    p = P[4]
    yard = []
    for s in p.names('귀속'):
        g = p.to(s, '갈래')
        assert len(g) == 1, s
        sts, lead = [], []
        for jo in [x for x in p.names('원문') if p.to(x, '귀속') == [s]]:
            dwi, pul = p.to(jo, '뒷구절'), p.to(jo, '풀이')
            assert len(pul) == 1 and len(dwi) <= 1, jo
            a = len(sts)
            sts.append(st(jo, p.ko[jo], 'jo', g=jo))
            for x in dwi:
                assert s in p.frm(x, '귀속'), (jo, x)
                sts.append(st(x, p.ko[x], 'dwi', g=jo))
            sts.append(st(pul[0].replace('·', ' · ').replace('과', '과 ').replace('와', '와 ').replace('  ', ' ').strip(), '', 'pul', g=jo))
            lead.append({'k': jo, 'c': [a, a + 1]})                                  # 조문 → 뒷구절(없으면 풀이)
        yard.append({'s': s, 'ko': p.ko[s], 'grp': g[0], 'st': sts, 'lead': lead})
    assert sum(len(y['lead']) for y in yard) == 20
    days.append((yard, [], 'grp'))

    out = []
    for (did, han, ko, sub, kind, cols), (yard, pairs, rv) in zip(DAYS, days):
        n = len(yard)
        # 七情의 고변: 氣의 변화를 먼저, 다음에 그 감정에만 있는 증언 하나. 氣의 변화가 없으면 그 감정에만 있는 증언 하나만
        cnt = collections.Counter(x['t'] for y in yard for x in y['st'])
        for y in yard:
            for x in y['st']:
                if cnt[x['t']] > 1:
                    x['sh'] = 1                                                      # 같은 날의 다른 피고에게도 있는 증언
        if kind == 'jeong':
            for y in yard:
                uniq = [i for i, x in enumerate(y['st']) if not x.get('sh')]
                gi = [i for i in uniq if y['st'][i]['r'] == 'gi']
                rest = [i for i in uniq if y['st'][i]['r'] != 'gi']
                if gi and rest:
                    y['lead'] = [{'k': y['s'] + '|' + y['st'][b]['t'], 'c': [gi[0], b]} for b in rest]
                elif gi:
                    y['lead'] = [{'k': y['s'], 'c': [gi[0]]}]
                else:
                    y['lead'] = [{'k': y['s'], 'c': [b]} for b in rest]
        # 떠넘길 상대
        riv = [[] for _ in range(n)]
        deckpair = [[] for _ in range(n)]
        if rv == 'pair':
            for a, b in pairs:
                riv[a].append(b); riv[b].append(a); deckpair[a].append(b); deckpair[b].append(a)
            lone = [i for i in range(n) if not riv[i]]                              # 덱에 감별 연결이 없는 병기끼리 짝짓는다
            assert len(lone) % 2 == 0, [yard[i]['s'] for i in lone]
            for a, b in zip(lone[0::2], lone[1::2]):
                riv[a].append(b); riv[b].append(a)
        elif rv == 'grp':
            for i in range(n):
                g = yard[i]['grp']
                same = lambda j: j != i and (yard[j]['grp'] == g or {yard[j]['grp'], g} == {'六氣', '補入'})
                riv[i] = [j for j in range(n) if same(j)]
                if yard[i]['s'] in ('火', '熱'):                                    # 火와 熱은 서로를 더 자주 가리킨다
                    other = [j for j in range(n) if yard[j]['s'] in ('火', '熱') and j != i]
                    riv[i] += other * 3
        else:
            riv = [[j for j in range(n) if j != i] for i in range(n)]
        for i, y in enumerate(yard):
            y['riv'] = riv[i]
            y['pair'] = deckpair[i]
        out.append({'id': did, 'han': han, 'ko': ko, 'sub': sub, 'kind': kind, 'cols': cols, 'yard': yard})
    return out


def check(days):
    """고변만으로 피고가 하나로 정해지는가 · 첫 마디만으로도 정해지는가 · 대질할 증언이 양쪽에 다 있는가."""
    notes = []
    for d in days:
        yard = d['yard']
        for i, y in enumerate(yard):
            assert y['riv'], (d['han'], y['s'])
            for L in y['lead']:
                texts = [y['st'][c]['t'] for c in L['c']]
                first = [z['s'] for z in yard if texts[0] in [x['t'] for x in z['st']]]
                allm = [z['s'] for z in yard if all(t in [x['t'] for x in z['st']] for t in texts)]
                assert allm == [y['s']], (d['han'], y['s'], texts, allm)
                assert first == [y['s']], ('첫 마디가 여럿을 가리킨다', d['han'], y['s'], texts[0], first)
            for j in set(y['riv']):
                z = yard[j]
                tx, tz = {x['t'] for x in y['st']}, {x['t'] for x in z['st']}
                ox, oz = tx - tz, tz - tx
                assert ox and oz, ('대질할 증언이 한쪽에 없다', d['han'], y['s'], z['s'])
                if len(ox) + len(oz) < 3:
                    notes.append(f"{d['han']} {y['s']}↔{z['s']} 대질 증언 {len(ox) + len(oz)}개")
        if not all(y['lead'] for y in yard):
            notes.append(d['han'] + ' 고변이 없는 피고: ' + ' '.join(y['s'] for y in yard if not y['lead']))
    return notes


def main():
    deck = json.load(open(find_deck(), encoding='utf-8'))
    days = build(deck)
    notes = check(days)
    if '--show' in sys.argv:
        for d in days:
            print(f"\n== {d['han']} {d['ko']} · {d['kind']} · 피고 {len(d['yard'])} · 사건 {sum(len(y['lead']) for y in d['yard'])}")
            for i, y in enumerate(d['yard']):
                print(f"  {y['s']}({y['ko']}) {y['grp']} | " + ' · '.join(f"{LAB[x['r']][0]}:{x['t']}{'*' if x.get('sh') else ''}" for x in y['st']) + ' | 상대 ' + ' '.join(d['yard'][j]['s'] for j in dict.fromkeys(y['riv'])) + (' (덱 감별)' if y['pair'] else ''))
    data = {'lab': LAB, 'days': days}
    json.dump(data, open(os.path.join(HERE, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    ns = sum(len(d['yard']) for d in days)
    print(f"data.json · 날 {len(days)} · 피고 {ns} · 증언 {sum(len(y['st']) for d in days for y in d['yard'])} · 사건 {sum(len(y['lead']) for d in days for y in d['yard'])} · 알림 {notes}")


if __name__ == '__main__':
    main()
