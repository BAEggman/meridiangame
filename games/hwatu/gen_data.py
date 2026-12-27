# -*- coding: utf-8 -*-
# 약령시 화투 — 내용 묶기.  python3 -I gen_data.py  →  data.json
# 글자는 모두 한의카드 백초패 덱에서 그대로 가져온다(손으로 다시 치지 않는다).
#   약군 · 약재 · 표 순서 = packs 0~2 의 「분류」
#   띠(포제) = packs 0~2 의 「포제」 + pack 3(갈래 · 특징 · 예시) · 풀이 = bank
#   光(引經) · 十八反 · 十九畏 · 七情 = pack 4 · 經마다의 외우는 말 = bank
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
# 덱은 한의카드(cards/index.html)에서 꺼낸 것: python3 -I ../decks.py 가 ../.decks/ 에 풀어 놓는다
DECK = next((p for p in (os.environ.get('YK_DECK'), os.path.join(HERE, '..', '.decks', 'deck_백초패_본초.json'), os.path.join(HERE, '..', '자료', 'deck_백초패_본초.json')) if p and os.path.exists(p)), None)
if not DECK: sys.exit('덱이 없음. 먼저 python3 -I ../decks.py 를 돌려')
d = json.load(open(DECK, encoding='utf-8'))
bank = d['bank']

rd = {}
groups = []          # {h, k, top, herbs:[이름…]}  (표에 실린 차례 그대로)
gi = {}
for pi in (0, 1, 2):
    p = d['packs'][pi]; C = p['cards']; K = p['kinds']
    for c in C: rd.setdefault(c[0], c[1])
    for a, b, k in p['links']:
        if K[k] == '분류':
            g = C[a][0]
            if g not in gi: gi[g] = len(groups); groups.append({'h': g, 'k': C[a][1], 'top': '', 'herbs': []})
            groups[gi[g]]['herbs'].append(C[b][0])
        elif K[k] == '상위':
            g = C[a][0]
            if g not in gi: gi[g] = len(groups); groups.append({'h': g, 'k': C[a][1], 'top': '', 'herbs': []})
            groups[gi[g]]['top'] = C[b][0]

herbs = []; hi = {}
for g, G in enumerate(groups):
    for o, h in enumerate(G['herbs']):
        if h not in hi:
            hi[h] = len(herbs); herbs.append({'h': h, 'k': rd[h], 'g': [g], 'o': [o]})
        else:                                   # 杏仁 · 白朮 은 표 두 곳에 실려 있다
            herbs[hi[h]]['g'].append(g); herbs[hi[h]]['o'].append(o)
    G['herbs'] = [hi[h] for h in G['herbs']]
    G['topk'] = rd.get(G['top'], '')

# ---------- 띠: 포제 ----------
# 갈래(炒法 · 炙法 · 其他) · 제법 스물여섯 · 특징 · 표의 예시는 pack 3 에서, 약군 표의 약재와 잇는 줄은 packs 0~2 의 「포제」에서.
p3 = d['packs'][3]; C3 = p3['cards']; K3 = p3['kinds']
cats = []; cti = {}; methods = []; mi = {}
for a, b, k in p3['links']:
    if K3[k] == '상위':
        m, c = C3[a], C3[b]
        if c[0] not in cti: cti[c[0]] = len(cats); cats.append({'h': c[0], 'k': c[1]})
        mi[m[0]] = len(methods); methods.append({'h': m[0], 'k': m[1], 'c': cti[c[0]], 'trait': '', 'note': '', 'ex': [], 'herbs': []})
for a, b, k in p3['links']:
    if K3[k] == '특징': methods[mi[C3[a][0]]]['trait'] = C3[b][0]
    elif K3[k] == '예시': methods[mi[C3[a][0]]]['ex'].append(C3[b][0])
for q in bank:                                   # 풀이: 「특징 …」 줄
    if q[1].endswith('포제 예시를 찾으면?'):
        name = q[2].split()[0]
        m = re.search(r'특징\s+(.+)', q[3])
        if name in mi and m and not methods[mi[name]]['note']: methods[mi[name]]['note'] = m.group(1).strip()
# 표의 예시 이름이 약군 표의 이름과 글자만 다른 것(덱이 잇지 않은 것)을 손으로 잇는다. 「類」는 그 이름의 약재 하나만.
P_ALIAS = {'山楂': '山査', '三稜': '三棱', '川烏': '川烏頭', '扁豆': '白扁豆', '神麯類': '神麯', '阿膠類': '阿膠'}
plinks = set()
for pi in (0, 1, 2):
    p = d['packs'][pi]; C = p['cards']; K = p['kinds']
    for a, b, k in p['links']:
        if K[k] == '포제':
            m, h = (C[a], C[b]) if C[a][2] == '포제법' else (C[b], C[a])
            plinks.add((hi[h[0]], mi[m[0]]))
by_hand = []
for m in methods:
    for name in m['ex']:
        t = P_ALIAS.get(name)
        if t and t in hi and (hi[t], mi[m['h']]) not in plinks: plinks.add((hi[t], mi[m['h']])); by_hand.append((name, t, m['h']))
for x, m in sorted(plinks, key=lambda t: (t[1], herbs[t[0]]['g'][0], herbs[t[0]]['o'][0])):
    herbs[x].setdefault('p', []).append(m); methods[m]['herbs'].append(x)
for h in herbs:
    if 'p' in h: h['p'].sort()
for m in methods:                                # 표의 예시 가운데 패가 없는 이름(족보 표에만 적는다)
    m['rest'] = [n for n in m['ex'] if not (P_ALIAS.get(n, n) in hi and (hi[P_ALIAS.get(n, n)], mi[m['h']]) in plinks)]

# ---------- 光: 引經 · 짝: 十八反 · 十九畏 · 七情 ----------
# 十八反 · 十九畏 · 七情 의 이름을 약군 표의 이름에 잇는다. 글자가 다른 것만 아래에 적는다(표에 없는 약재는 뺀다).
ALIAS = {'人參': ['人蔘'], '芍藥': ['白芍藥', '赤芍藥'], '貝母': ['川貝母', '浙貝母'], '烏頭': ['川烏頭', '草烏'],
         '川烏·草烏': ['川烏頭', '草烏'], '官桂': ['肉桂']}
def cards_of(name): return [hi[x] for x in ALIAS.get(name, [name]) if x in hi]

p4 = d['packs'][4]; C = p4['cards']; K = p4['kinds']
chans = []; chi = {}; bad = []; skipped = []; seven = []; svi = {}
ban = []                                         # 족보 표에 적을 十八反 · 十九畏 온 목록(덱의 차례 · 패가 없는 짝도 적되 표시해 둔다)
for a, b, k in p4['links']:
    kind = K[k]
    if kind in ('십팔반', '십구외'):
        row = next((x for x in ban if x['a'] == C[a][0] and x['kind'] == kind), None)
        if not row: row = {'kind': kind, 'a': C[a][0], 'ak': C[a][1], 'bs': []}; ban.append(row)
        row['bs'].append([C[b][0], C[b][1], 1 if cards_of(C[a][0]) and cards_of(C[b][0]) else 0])
    if kind == '인경':
        ch = C[a]
        if ch[0] not in chi: chi[ch[0]] = len(chans); chans.append({'h': ch[0], 'k': ch[1], 'herbs': [], 'say': ''})
        xs = cards_of(C[b][0])
        if len(xs) != 1: sys.exit('引經藥을 약군 표에서 못 찾음: ' + C[b][0])
        chans[chi[ch[0]]]['herbs'].append(xs[0]); herbs[xs[0]].setdefault('j', []).append(chi[ch[0]])
    elif kind in ('십팔반', '십구외'):
        A, B = cards_of(C[a][0]), cards_of(C[b][0])
        if not A or not B: skipped.append((kind, C[a][0], C[b][0])); continue
        for x in A:
            for y in B: bad.append({'a': x, 'b': y, 'kind': '十八反' if kind == '십팔반' else '十九畏', 'say': C[a][0] + (' 反 ' if kind == '십팔반' else ' 畏 ') + C[b][0]})
    elif kind == '관계':                          # 七情: 이름 → 한 낱말 풀이 · 예
        s7 = C[a]
        if s7[0] not in svi: svi[s7[0]] = len(seven); seven.append({'h': s7[0], 'k': s7[1], 'label': '', 'mean': '', 'ex': []})
        if C[b][2] == '관계': seven[svi[s7[0]]]['label'] = C[b][0]
        else: seven[svi[s7[0]]]['ex'].append(C[b][0])
for q in bank:
    m = re.match(r'^(\S+)\s+·\s+표의 1번째 인경약은\?$', q[1])
    if m and m.group(1) in chi: chans[chi[m.group(1)]]['say'] = q[3].strip()
    m = re.match(r'^(\S+)\s+·\s+(上焦|中焦|下焦) 인경약은\?$', q[1])            # 三焦 의 세 자리
    if m and m.group(1) in chi: chans[chi[m.group(1)]].setdefault('parts', []).append([m.group(2), q[2].split()[0]])
    if q[4].endswith('七情') and q[2].strip() in svi and not seven[svi[q[2].strip()]]['mean']:
        lines = [x.strip() for x in re.split(r'\n|\s+/\s+', q[3]) if x.strip()]
        seven[svi[q[2].strip()]]['mean'] = lines[0]; seven[svi[q[2].strip()]]['say'] = lines[1] if len(lines) > 1 else ''
# 六經: 손발 같은 이름의 經 둘을 한 묶음으로(덱의 주제 「태음 인경약」 … 과 같은 묶음)
six = []; sxi = {}
for i, c in enumerate(chans):
    key = c['h'][1:3]
    if key not in sxi: sxi[key] = len(six); six.append({'h': key, 'k': c['k'][1:3], 'ch': []})
    six[sxi[key]]['ch'].append(i)

# 七情 가운데 약재 짝이 있는 것. 좋은 짝 = 相須 · 相使 · 相畏 · 相殺 / 나쁜 짝 = 相惡 · 相反(= 十八反 의 甘草 反 甘遂 로 이미 있음)
good = []
def pair_of(s7):
    ex = s7['ex']
    if len(ex) == 2 and all(cards_of(x) for x in ex): return cards_of(ex[0])[0], cards_of(ex[1])[0], ex[0] + ' · ' + ex[1]
    for x in ex:                                 # 「半夏畏生薑」 · 「生薑殺半夏」 꼴
        m = re.match(r'^(.+?)[畏殺](.+)$', x)
        if m and cards_of(m.group(1)) and cards_of(m.group(2)): return cards_of(m.group(1))[0], cards_of(m.group(2))[0], x
    return None
for s7 in seven:
    pr = pair_of(s7)
    if not pr: continue
    a, b, say = pr
    if s7['h'] in ('相須', '相使', '相畏', '相殺'):
        old = next((g for g in good if {g['a'], g['b']} == {a, b}), None)
        if old: old['kind'] += ' · ' + s7['h']; old['say'] += ' · ' + say; old['mean'] += ' / ' + s7['mean']
        else: good.append({'a': a, 'b': b, 'kind': s7['h'], 'say': say, 'mean': s7['mean']})
    elif s7['h'] == '相惡':
        bad.append({'a': a, 'b': b, 'kind': '相惡', 'say': say, 'mean': s7['mean']})
    elif s7['h'] == '相反':
        for x in bad:
            if {x['a'], x['b']} == {a, b}: x['seven'] = '相反'; x['mean'] = s7['mean']

for x in ban: x['kind'] = '十八反' if x['kind'] == '십팔반' else '十九畏'
out = {'groups': groups, 'herbs': herbs, 'bad': bad, 'good': good, 'cats': cats, 'methods': methods, 'chans': chans, 'six': six, 'seven': seven, 'ban': ban}
# ---------- 본초사 · 氣味 총론(pack 5 · bank) — 선 정하기와 미션 문답(2026-12-27) ----------
# 책: pack 5 의 「본초서」를 실린 차례(= 시대순)로. 시대 · 저자는 links, 풀이는 bank 의 풀이 줄.
P5 = d['packs'][5]; C5 = P5['cards']; K5 = P5['kinds']
eras = [c[0] for c in C5 if c[2] == '시대']                     # 秦漢 → 魏晉南北朝 → 隋唐 → 宋 → 金元 → 明 → 淸
books = []; bi = {}
for c in C5:
    if c[2] == '본초서': bi[c[0]] = len(books); books.append({'h': c[0], 'k': c[1]})
for a, b, k in P5['links']:
    x, y = C5[a], C5[b]
    if x[2] == '본초서' and K5[k] == '시대': books[bi[x[0]]]['era'] = eras.index(y[0])
    if x[2] == '본초서' and K5[k] == '저자': books[bi[x[0]]]['by'] = y[0]
chain = []                                                       # 대표 일곱 저술의 차례(계보)
for a, b, k in P5['links']:
    if K5[k] == '계보':
        if not chain: chain.append(bi[C5[a][0]])
        chain.append(bi[C5[b][0]])
for b in bank:
    if d['topics'][b[0]][1] == 3 and ' · ' in b[3]:
        nm0 = b[3].split(' · ')[0].split('(')[0]                 # 「新修本草(唐本草) · …」
        if nm0 in bi and 'note' not in books[bi[nm0]]: books[bi[nm0]]['note'] = b[3]
assert all('era' in b and 'by' in b and 'note' in b for b in books), [b for b in books if not ('era' in b and 'by' in b and 'note' in b)]
assert [b['era'] for b in books] == sorted(b['era'] for b in books), '책이 시대순이 아님'
# 문답: 개론 10장(기미 · 총론)의 문답 80. [물음, 답, 틀린 보기 …] 은 bank 의 보기 그대로
quiz = []
for b in bank:
    if d['topics'][b[0]][1] == 4 and b[4].startswith('개론 10장'):
        quiz.append({'q': b[7][0].replace('  ·  ', ' · '), 'a': b[7][1], 'x': b[7][2:], 'note': b[3], 'src': b[4].split(' · ', 1)[1]})
# 六陳: 묵을수록 좋은 여섯. 이름은 문답의 풀이 줄에서, 패가 있는 것만 번호로
chen_say = next(b[3] for b in bank if b[1].startswith('六陳에 속하는') and '·' in b[3])
chen = [hi[x] for x in chen_say.split('·') if x in hi]
out['eras'] = eras; out['books'] = books; out['chain'] = chain; out['quiz'] = quiz; out['chen'] = chen; out['chenSay'] = chen_say

json.dump(out, open(os.path.join(HERE, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False)

nm = lambda x: herbs[x]['h']
print('약군', len(groups), '약재', len(herbs), '· 띠 약재', sum(1 for h in herbs if 'p' in h), '· 引經藥', sum(1 for h in herbs if 'j' in h), '· 나쁜 짝', len(bad), '· 좋은 짝', len(good))
print('표에 없어 뺀 짝:', skipped)
print('손으로 이은 띠:', by_hand)
for c, ct in enumerate(cats):
    hs = sorted({x for m in methods if m['c'] == c for x in m['herbs']})
    print(' ', ct['h'], '약재', len(hs), '· 제법', sum(1 for m in methods if m['c'] == c))
for m in methods: print('   ', cats[m['c']]['h'], m['h'], m['k'], '|', m['trait'], '|', m['note'], '|', ' '.join(nm(x) for x in m['herbs']), '| 표:', ' '.join(m['ex']))
print('두 빛깔 띠:', [(h['h'], [methods[m]['h'] for m in h['p']]) for h in herbs if 'p' in h and len({methods[m]['c'] for m in h['p']}) > 1])
for s in six:
    print(' ', s['h'], s['k'])
    for i in s['ch']: c = chans[i]; print('     ', c['h'], c['k'], '|', ' '.join(nm(x) for x in c['herbs']), '|', c['say'], '|', c.get('parts', ''), '| 약군:', sorted({groups[herbs[x]['g'][0]]['h'] for x in c['herbs']}))
for s7 in seven: print('  七情', s7['h'], s7['k'], '|', s7['label'], '|', s7['mean'], '|', s7.get('say', ''), '|', s7['ex'])
for g in good: print('  좋은 짝', g['kind'], nm(g['a']), '+', nm(g['b']), '|', g['say'], '|', g['mean'], '|', groups[herbs[g['a']]['g'][0]]['h'], '/', groups[herbs[g['b']]['g'][0]]['h'])
for b in bad: print('  나쁜 짝', b['kind'], nm(b['a']), '×', nm(b['b']), '(', b['say'], ')', b.get('seven', ''), groups[herbs[b['a']]['g'][0]]['h'], '/', groups[herbs[b['b']]['g'][0]]['h'])
for x in ban: print('  표', x['kind'], x['a'], x['ak'], '|', ' '.join(b[0] + ('' if b[2] else '(패 없음)') for b in x['bs']))
for m in methods:
    if m['rest']: print('  패 없는 예시', m['h'], m['rest'])
print('넉 장이 안 되는 약군:', [(g['h'], len(g['herbs'])) for g in groups if len(g['herbs']) < 4])
print('책', len(books), '· 시대', eras, '· 일곱 저술', [books[i]['h'] for i in chain])
print('문답', len(quiz), sorted({q['src'] for q in quiz}))
print('六陳', chen_say, '→ 패가 있는 것', [nm(x) for x in chen])
print('data.json', os.path.getsize(os.path.join(HERE, 'data.json')), 'bytes')
