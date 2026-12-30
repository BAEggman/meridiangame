#!/usr/bin/env python3
"""학설 맞고 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 페이지용 · 저장소에는 안 넣음)
학설 자료와 물건 그림은 ../munjigi(문과 문지기)의 data.json · src/icons.js, 패 치는 녹음과 떨림의 악보는 ../hwatu(약령시 화투)의 src/sounds.js · src/feel.js 를 읽는다.
그래서 그 넷을 고치면 이 놀이도 다시 묶는다. src/index.tpl.html 의 다섯 자리에 그대로 넣는다(줄이지 않음).
style.css 의 px 는 ../kit/fit.py 가 창 크기에 비례하는 길이로 바꿔 넣는다."""
import json, os, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(HERE, '../kit/fit.py'))['fit_css']
BASE = (1180, 760)      # 설계 크기: 가장 꽉 찬 화면이 넘치지 않는 가장 작은 창
LOW = (900, 580)        # 설계 크기보다 작아도 이만큼은 되는 창에서는 통째로 줄인다. 더 좁거나 낮으면(휴대폰) style.css 의 좁은 화면 꼴
SLAPS = ['slap1', 'slap2', 'slap3', 'slap4', 'tap1', 'tap2', 'tap3', 'pick', 'flip1', 'flip2', 'sweep1', 'sweep2', 'shuf']      # 약령시 화투의 녹음 가운데 쓰는 것


def slaps():
    s = rd('../hwatu/src/sounds.js')
    d = json.loads(s[s.index('{'):s.rindex('}') + 1])
    return 'Object.assign(JU_REC.wav, ' + json.dumps({k: d[k] for k in SLAPS}) + ');'


tpl = rd('src/index.tpl.html')
data = json.dumps(json.loads(rd('../munjigi/data.json')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
KIT = ['sounds', 'grain', 'feel', 'juice', 'voice', 'pad', 'dual', 'stats', 'hanja']
kit = '\n'.join(rd('../kit/%s.js' % k) + ('\n' + slaps() if k == 'sounds' else '') for k in KIT) + '\n' + rd('../hwatu/src/feel.js') + '\n' + rd('src/sfx.js')
app = '\n'.join(rd(p) for p in ['../munjigi/src/icons.js', 'src/keys.js', 'src/lib.js', 'src/foes.js', 'src/app.js'])
parts = {'/*{{CSS}}*/': fit_css(rd('src/style.css'), *BASE, low=LOW), '/*{{DATA}}*/': data, '/*{{KIT}}*/': kit, '/*{{CORE}}*/': rd('src/core.js'), '/*{{APP}}*/': app}
for k, v in parts.items():
    if tpl.count(k) != 1:
        sys.exit('자리 표시가 하나가 아님: ' + k)
    if k != '/*{{DATA}}*/' and '</script' in v.lower():
        sys.exit('묶을 수 없는 글자(</script)가 들어 있음: ' + k)
    tpl = tpl.replace(k, v)
if '--site' in sys.argv:      # 사이트용: 미리 보기 페이지에만 있는 것을 바꾼다
    for a, b in [('<meta name="claude:search" ', '<meta name="description" '),
                 ('<div class="row plat"><claude-share></claude-share><claude-comment></claude-comment></div>',
                  '<div class="row plat"><a class="pill" href="../" style="text-decoration:none">다른 게임</a></div>')]:
        if tpl.count(a) != 1:
            sys.exit('사이트용으로 바꿀 자리가 하나가 아님: ' + a[:40])
        tpl = tpl.replace(a, b)
    out = os.path.join(HERE, 'index.html')
else:
    os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
    out = os.path.join(HERE, 'dist', 'index.html')
open(out, 'w', encoding='utf-8').write(tpl)
print(out, len(tpl.encode('utf-8')), 'bytes')
