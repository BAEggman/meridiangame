#!/usr/bin/env python3
"""단로 — 자료 뽑기.  python3 -I gen_data.py  →  data.json
영천패(精神氣血津液) 덱의 패 · 연결에서 「무엇이 무엇과 어디서 합쳐져 무엇이 되는가」를 뽑는다.
조합식마다 근거가 되는 덱의 연결을 적어 두고, 덱에 그 연결이 없으면 멈춘다(자료에 없는 것은 만들지 않는다)."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
# 덱은 한의카드(cards/index.html)에서 꺼낸 것: python3 -I ../decks.py 가 ../.decks/ 에 풀어 놓는다
DECK = next((p for p in (os.environ.get('DR_DECK'), os.path.join(HERE, '..', '.decks', 'deck_영천패_정신기혈진액.json'), os.path.join(HERE, '..', '자료', 'deck_영천패_정신기혈진액.json')) if p and os.path.exists(p)), None)
if not DECK: sys.exit('덱이 없음. 먼저 python3 -I ../decks.py 를 돌려')
D = json.load(open(DECK, encoding='utf-8'))
P = D['packs']
TITLE = [p['title'] for p in P]
pk = lambda t: TITLE.index(t)
JS, SN, GI, WJ, HY, JN = pk('정·생장'), pk('신·오지'), pk('기·기기'), pk('원·종·영·위'), pk('혈·기혈'), pk('진액·상호')

def card(p, h):
    for c in P[p]['cards']:
        if c[0] == h: return c
    sys.exit(f'덱에 없는 패: {TITLE[p]} {h}')
def has(p, a, b, kind=None):
    ia = [i for i, c in enumerate(P[p]['cards']) if c[0] == a]; ib = [i for i, c in enumerate(P[p]['cards']) if c[0] == b]
    for l in P[p]['links']:
        if ((l[0] in ia and l[1] in ib) or (l[0] in ib and l[1] in ia)) and (kind is None or P[p]['kinds'][l[2]] == kind): return True
    return False
def need(p, a, b, kind=None):
    if not has(p, a, b, kind): sys.exit(f'덱에 없는 연결: {TITLE[p]} {a} ↔ {b} ({kind})')
    return f'{TITLE[p]}: {a} ↔ {b}'
def need_bank(*words):
    for b in D['bank']:
        if all(w in b[2] or w in b[3] for w in words): return '문답: ' + ' · '.join(words)
    sys.exit('문답에 없는 말: ' + ' / '.join(words))
def mates(p, h, kind):
    """h 와 kind 로 이어진 패들(덱에 적힌 차례대로)"""
    C = P[p]['cards']; out = []
    for l in P[p]['links']:
        if P[p]['kinds'][l[2]] != kind: continue
        a, b = C[l[0]], C[l[1]]
        if a[0] == h and b[0] not in out: out.append(b[0])
        elif b[0] == h and a[0] not in out: out.append(a[0])
    return out

# 같은 것을 단원마다 달리 적은 이름(덱의 패 이름 그대로) → 게임에서 쓰는 이름
SAME = {'水穀之氣': '水穀精氣', '水穀精微': '水穀精氣', '先天精氣': '先天之精'}

# 화로(자리): 이름, 읽기를 가져올 묶음, 몸의 어느 층
FUR = [('肺', GI, '上'), ('胸中', WJ, '上'), ('脾胃', GI, '中'), ('中焦', WJ, '中'), ('腎', WJ, '下'), ('命門', WJ, '下'), ('下焦', WJ, '下'), ('脈中', WJ, '脈')]
# 재료 · 산물: 이름, 읽기를 가져올 묶음과 그 묶음에서의 이름, 갈래(raw 날것 · base 밑재료 · made 지은 것)
ITEM = [('父母', JS, '父母', 'raw'), ('飮食物', GI, '飮食物', 'raw'), ('天陽之氣', GI, '天陽之氣', 'raw'),
        ('先天之精', JS, '先天之精', 'base'), ('水穀精氣', WJ, '水穀精氣', 'base'), ('淸氣', GI, '淸氣', 'base'),
        ('後天之精', JS, '後天之精', 'made'), ('腎中精氣', WJ, '腎中精氣', 'made'), ('天癸', JS, '天癸', 'made'), ('元氣', WJ, '元氣', 'made'),
        ('宗氣', WJ, '宗氣', 'made'), ('營氣', WJ, '營氣', 'made'), ('衛氣', WJ, '衛氣', 'made'), ('津液', JN, '津液', 'made'), ('血', HY, '血', 'made')]
# 조합식: 산물, 재료들, 화로, 근거
REC = [
    ('先天之精', ['父母'], '腎', [need(JS, '先天之精', '父母'), need(JS, '先天之精', '腎')]),
    ('水穀精氣', ['飮食物'], '脾胃', [need(GI, '水穀之氣', '飮食物'), need(GI, '水穀之氣', '脾胃')]),
    ('淸氣', ['天陽之氣'], '肺', [need(GI, '淸氣', '天陽之氣'), need(GI, '淸氣', '肺')]),
    ('後天之精', ['水穀精氣'], '腎', [need(JS, '後天之精', '水穀精微'), need(JS, '後天之精', '腎')]),
    ('腎中精氣', ['先天之精', '後天之精'], '腎', [need(WJ, '腎中精氣', '先天之精'), need(WJ, '腎中精氣', '後天之精')]),
    ('天癸', ['腎中精氣'], '腎', [need(JS, '天癸', '腎中精氣')]),
    ('元氣', ['腎中精氣', '水穀精氣'], '命門', [need(WJ, '元氣', '腎中精氣'), need(WJ, '元氣', '水穀精氣'), need(WJ, '元氣', '命門', '생성')]),
    ('宗氣', ['淸氣', '水穀精氣'], '胸中', [need(WJ, '宗氣', '淸氣'), need(WJ, '宗氣', '水穀精氣'), need(WJ, '宗氣', '胸中')]),
    ('營氣', ['水穀精氣'], '中焦', [need(WJ, '營氣', '水穀精氣'), need(WJ, '營氣', '中焦')]),
    ('衛氣', ['水穀精氣'], '下焦', [need(WJ, '衛氣', '下焦', '생성'), need_bank('水穀精氣', '營氣와 衛氣를 生成')]),
    ('津液', ['水穀精氣'], '脾胃', [need(HY, '水穀精氣', '津液'), need(JN, '津液', '脾胃運化')]),
    ('血', ['營氣', '津液'], '脈中', [need(HY, '血', '營氣'), need(HY, '血', '津液'), need(HY, '血', '脈中')]),
]

hk = lambda p, h: {'h': h, 'k': card(p, h)[1]}
items = []
for h, p, src, kind in ITEM:
    it = {'h': h, 'k': card(p, src)[1], 'kind': kind, 'funcs': [], 'alias': [], 'attrs': [], 'where': [], 'also': []}
    items.append(it)
ix = {it['h']: i for i, it in enumerate(items)}
def add(name, field, p, kind, skip=()):
    for m in mates(p, name, kind):
        if m in skip or m in ix or SAME.get(m) in ix: continue
        if m not in [x['h'] for x in items[ix[name]][field]]: items[ix[name]][field].append(hk(p, m))
FURN = [f[0] for f in FUR]
for g in ['元氣', '宗氣', '營氣', '衛氣']:
    own = [f for o, ins, f, pr in REC if o == g]                                    # 제 화로는 조합식에 이미 있으니 「도는 곳」에서는 뺀다
    add(g, 'funcs', WJ, '기능'); add(g, 'alias', WJ, '별칭'); add(g, 'attrs', WJ, '속성', skip=('正氣',)); add(g, 'where', WJ, '위치', skip=tuple(own))
add('血', 'funcs', HY, '기능', skip=('氣',)); add('津液', 'funcs', JN, '기능', skip=('三焦氣化',)); add('天癸', 'funcs', JS, '기능')
add('津液', 'also', JN, '진액', skip=('津', '液', '飮食物', '脾胃運化'))
# 같은 것의 다른 이름(단원마다 달리 적힌 것)
for a, b in SAME.items():
    for p in range(len(P)):
        c = [c for c in P[p]['cards'] if c[0] == a]
        if c and a not in [x['h'] for x in items[ix[b]]['alias']]: items[ix[b]]['alias'].append({'h': a, 'k': c[0][1]})

# 주문서 단서: 그 산물에만 이어진 말이 하나는 들어가야 한다(둘 이상에 이어진 말만으로는 가려낼 수 없다)
goal = [it for it in items if it['kind'] == 'made']
for field in ['funcs', 'alias', 'attrs', 'where', 'also']:
    cnt = {}
    for it in goal:
        for x in it[field]: cnt[x['h']] = cnt.get(x['h'], 0) + 1
    for it in goal:
        for x in it[field]: x['u'] = 1 if cnt[x['h']] == 1 and x['h'] not in FURN else 0     # 화로 이름(脈中 · 腎)은 다른 산물도 거치므로 단서로 쓰지 않는다

fur = [{'h': h, 'k': card(p, h)[1], 'zone': z} for h, p, z in FUR]
fx = {f['h']: i for i, f in enumerate(fur)}
rec = [{'out': ix[o], 'ins': [ix[i] for i in ins], 'at': fx[at], 'proof': proof} for o, ins, at, proof in REC]
# 산물마다 조합식은 하나 · 같은 재료와 같은 화로가 두 산물을 내지 않는다
assert len({r['out'] for r in rec}) == len(rec)
assert len({(tuple(sorted(r['ins'])), r['at']) for r in rec}) == len(rec)
assert all(any(r['out'] == i for r in rec) for i, it in enumerate(items) if it['kind'] != 'raw')

out = {'items': items, 'fur': fur, 'rec': rec}
json.dump(out, open(os.path.join(HERE, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('재료 · 산물', len(items), '· 화로', len(fur), '· 조합식', len(rec))
for r in rec:
    print(' ', items[r['out']]['h'], '=', ' + '.join(items[i]['h'] for i in r['ins']), '@', fur[r['at']]['h'], '|', ' ; '.join(r['proof']))
for it in goal:
    f = lambda xs: ' '.join(x['h'] + ('*' if x.get('u') else '') for x in xs)
    print(' ', it['h'], it['k'], '| 기능', f(it['funcs']), '| 별칭', f(it['alias']), '| 속성', f(it['attrs']), '| 자리', f(it['where']), '| 또', f(it['also']))
