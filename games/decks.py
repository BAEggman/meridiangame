#!/usr/bin/env python3
"""한의카드(cards/index.html) 안에 든 게임에서 덱을 꺼낸다.  python3 -I games/decks.py [나갈 폴더]

games/ 의 게임은 글자를 손으로 다시 치지 않고 한의카드의 덱(패 · 연결 · 문답)에서 가져온다.
이 스크립트가 그 덱을 json 으로 풀어 놓으면 게임마다의 gen_data.py 가 읽어서 data.json 을 만든다.
나갈 폴더를 안 적으면 games/.decks/ 에 쓴다(.gitignore 에 있음: 덱에는 교재 쪽 글이 들어 있어 따로 올리지 않는다)."""
import base64, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
HUB = os.path.join(HERE, '..', 'cards', 'index.html')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '.decks')

hub = open(HUB, encoding='utf-8').read()
dec = json.JSONDecoder()


def source(sid):
    m = re.search(r'<script type="application/octet-stream" id="%s">' % re.escape(sid), hub)
    if not m:
        sys.exit('cards/index.html 에서 못 찾음: ' + sid)
    return base64.b64decode(hub[m.end():hub.index('</script>', m.end())]).decode('utf-8')


def title(html):
    return re.search(r'<title>([^<]*)</title>', html).group(1)


def literal(html, head, what):
    """`head` 바로 뒤에 적힌 json 값 하나"""
    at = html.find(head)
    if at < 0:
        sys.exit('덱 자리를 못 찾음: ' + what)
    return dec.raw_decode(html, at + len(head))[0]


def write(name, text):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(text)
    print(name, len(text.encode('utf-8')), 'bytes')


os.makedirs(OUT, exist_ok=True)
found = {}
for n in range(8):
    html = source('source%d' % n)
    found[title(html).split(' ')[0]] = html
found['사암야행'] = source('sourceNight')

# 패 묶음이 한 덩어리로 적힌 게임
for game, name, keys in [('풍뢰패', '병인병기', 'packs,sections,topics,sets,bank'), ('백초패', '본초', 'packs,sections,topics,sets,bank'),
                         ('영천패', '정신기혈진액', 'packs,sections,topics,sets,bank,sheets'), ('방제패', '방제총론', 'packs,sections,topics,sets,bank,sheets')]:
    if game not in found:
        sys.exit('게임을 못 찾음: ' + game)
    deck = literal(found[game], '{%s}=' % keys, game)
    if game == '방제패':
        deck['scenarios'] = literal(found[game], 'scenarios=', game + ' scenarios')
    write('deck_%s_%s.json' % (game, name), json.dumps(deck, ensure_ascii=False))

# 설한패: 상한 과정이 바탕, 온병 과정 · 겹치는 묶음은 따로 적혀 있다
cold = literal(found['설한패'], 'coldCourse=', '설한패 상한')
cold['warmCourse'] = literal(found['설한패'], 'warmCourse=', '설한패 온병')
cold['groups'] = literal(found['설한패'], 'groups=', '설한패 겹치는 묶음')
cold['coldScenarios'] = literal(found['설한패'], 'coldScenarios=', '설한패 scenarios')
write('deck_설한패_상한온병.json', json.dumps(cold, ensure_ascii=False))

# 표가 코드에 적힌 게임은 페이지째로
write('천기패_운기.html', found['천기패'])
write('사암패.html', found['사암패'])
write('사암야행.html', found['사암야행'])
