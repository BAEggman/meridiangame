#!/usr/bin/env python3
"""천기 물레 — 자료 뽑기.  python3 -I gen_data.py  →  data.json
천기패(운기) 게임 안에 적힌 글자 줄(天干 · 地支 · 五行 · 六氣 · 대운 · 사천의 오행 · 세지의 오행 · 정위)을 그대로 읽어 와서
60갑자 표를 셈한다. 게임에 적힌 해 수(天符 12 · 歲會 8 · 太乙天符 4 · 同天符 6 · 同歲會 6)와 맞지 않으면 멈춘다."""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
# 덱은 한의카드(cards/index.html)에서 꺼낸 것: python3 -I ../decks.py 가 ../.decks/ 에 풀어 놓는다
SRC = next((p for p in (os.environ.get('ML_SRC'), os.path.join(HERE, '..', '.decks', '천기패_운기.html'), os.path.join(HERE, '..', '자료', '천기패_운기.html')) if p and os.path.exists(p)), None)
if not SRC: sys.exit('덱이 없음. 먼저 python3 -I ../decks.py 를 돌려')
t = open(SRC, encoding='utf-8').read()

def grab(pat, what):
    m = re.search(pat, t)
    if not m: sys.exit('천기패에서 못 찾음: ' + what)
    return m.group(1)
stems = grab(r"stems='([^']{10})'", '天干')
branches = grab(r"branches='([^']{12})'", '地支')
els = grab(r"els='([^']{5})'", '五行')
sounds = grab(r"sounds='([^']{5})'", '五音')
pairs = grab(r"pairs=split\('([^']+)'\)", '연지 짝').split(' ')
names = grab(r"names=split\('([^']+)'\)", '三陰三陽').split(' ')
roots = grab(r"roots=split\('([^']+)'\)", '本氣').split(' ')
skyEl = grab(r"skyEl='([^']{6})'", '사천의 오행')
runEl = grab(r"d='([^']{5})'\[i%5\]", '대운')
brEl = grab(r"e='([^']{12})'\[i%12\]", '세지의 오행')
regs = grab(r"reg='([^']{8})'\.includes\(b\)", '정위')
order = [x.strip() for x in grab(r"객기는 ([^<]+?) 순으로 반복", '객기 순서').split('→')]
rare = grab(r"네 해는 ([^.']+)\.", '태을천부 네 해').split('·')
counts = {k: int(grab(r"\['" + k + r"','[^']*','(\d+)'\]", k + ' 해 수')) for k in ['天符', '歲會', '太乙天符', '同天符', '同歲會']}
glyph = dict(re.findall(r"'(.)':'([가-힣]+)'", grab(r"glyphs=\{([^}]+)\}", '읽기')))
ordn = grab(r"ord='([^']{5})'", '運 자리 이름')
rules = re.findall(r"\['(天符|歲會|太乙天符|同天符|同歲會)','([^']+)','(\d+)'\]", t)
if [r[0] for r in rules] != ['天符', '歲會', '太乙天符', '同天符', '同歲會']: sys.exit('판정 기준 표를 못 찾음')
for w, why in [("y.yang?'太過':'不及'", '陽干 太過 · 陰干 不及'), ('객운은 그해 대운에서 시작해 같은 순서로 돌아', '객운 차례'), ('주운은 木火土金水 순서로 고정돼', '주운 차례'),
               ('사천은 3기, 재천은 6기야. 사천의 왼쪽은 4기, 오른쪽은 2기. 재천의 왼쪽은 1기, 오른쪽은 5기야', '여섯 자리')]:
    if w not in t: sys.exit('천기패에서 못 찾음: ' + why)
rd = lambda s: ''.join(glyph[c] for c in s)
assert len(pairs) == 6 and len(names) == 6 and len(roots) == 6 and len(order) == 6 and sorted(order) == sorted(names), (pairs, names, order)

full = [names[i] + roots[i] for i in range(6)]                     # 천기패의 차례(子午부터): 少陰君火 太陰濕土 少陽相火 陽明燥金 太陽寒水 厥陰風木
qi = [{'h': n + roots[names.index(n)], 'k': rd(n + roots[names.index(n)]), 'name': n, 'root': roots[names.index(n)], 'el': skyEl[names.index(n)]} for n in order]   # 객기 차례로
qix = {q['h']: i for i, q in enumerate(qi)}
years = []
for i in range(60):
    a, b = stems[i % 10], branches[i % 12]
    d, q = runEl[i % 5], i % 6
    u, v, e = skyEl[q], skyEl[(q + 3) % 6], brEl[i % 12]
    reg, yang = b in regs, i % 2 == 0
    tf, sh = d == u, (b in regs) and d == e
    co = ('同天符' if yang else '同歲會') if d == v else ''
    years.append({'id': a + b, 'k': rd(a + b), 's': i % 10, 'b': i % 12, 'd': els.index(d), 'yang': 1 if yang else 0, 'u': qix[full[q]], 'v': qix[full[(q + 3) % 6]],
                  'tf': 1 if tf else 0, 'sh': 1 if sh else 0, 'co': co})
got = {'天符': sum(y['tf'] for y in years), '歲會': sum(y['sh'] for y in years), '太乙天符': sum(1 for y in years if y['tf'] and y['sh']),
       '同天符': sum(1 for y in years if y['co'] == '同天符'), '同歲會': sum(1 for y in years if y['co'] == '同歲會')}
if got != counts: sys.exit(f'해 수가 천기패와 다름: {got} ≠ {counts}')
if sorted(y['id'] for y in years if y['tf'] and y['sh']) != sorted(rare): sys.exit('태을천부 네 해가 다름')
for y in years: assert (y['u'] + 3) % 6 == y['v'], y                    # 사천과 재천은 물레에서 늘 마주 본다
for i in range(60):                                                      # 해가 한 번 바뀌면 두 물레가 한 칸씩 같은 쪽으로 돈다
    a, b = years[i], years[(i + 1) % 60]
    assert b['d'] == (a['d'] + 1) % 5 and b['u'] == (a['u'] + 1) % 6, (a, b)

out = {
    'stems': [{'h': c, 'k': glyph[c], 'd': els.index(runEl[i % 5]), 'yang': 1 if i % 2 == 0 else 0} for i, c in enumerate(stems)],
    'branches': [{'h': c, 'k': glyph[c], 'el': els.index(brEl[i]), 'reg': 1 if c in regs else 0, 'u': qix[full[i % 6]]} for i, c in enumerate(branches)],
    'els': [{'h': c, 'k': glyph[c], 'sound': sounds[i], 'soundk': glyph[sounds[i]]} for i, c in enumerate(els)],
    'qi': [dict(q, el=els.index(q['el']), namek=rd(q['name']), rootk=rd(q['root'])) for q in qi],
    'pairs': pairs, 'years': years, 'counts': counts,
    'ord': list(ordn), 'rules': [{'h': h, 'k': rd(h), 'rule': r, 'n': int(n)} for h, r, n in rules],
}
json.dump(out, open(os.path.join(HERE, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('60갑자', len(years), '· 해 수', got)
print('객기 차례:', ' → '.join(q['h'] for q in qi))
print('대운:', ' '.join(stems[i] + stems[i + 5] + runEl[i] for i in range(5)))
print('사천:', ' '.join(pairs[i] + ' ' + full[i] for i in range(6)))
print('세지 오행:', ' '.join(branches[i] + brEl[i] + ('*' if branches[i] in regs else '') for i in range(12)))
print('태을천부:', [y['id'] for y in years if y['tf'] and y['sh']], '동천부:', [y['id'] for y in years if y['co'] == '同天符'], '동세회:', [y['id'] for y in years if y['co'] == '同歲會'])
