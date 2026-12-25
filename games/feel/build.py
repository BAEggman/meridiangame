#!/usr/bin/env python3
"""진동 시연판 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 · 크롬으로 바로 여는 파일. 저장소에는 안 넣음)
「지금 것」은 손으로 옮겨 적지 않는다. 게임마다의 app.js 에서 떨림 표(FEEL)와 소리(SFX)를 묶을 때 그대로 가져오므로, 게임을 고치고 다시 묶으면 여기도 바뀐다."""
import json, os, re, runpy, sys

HERE = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(HERE, p), encoding='utf-8').read()
fit_css = runpy.run_path(os.path.join(HERE, '../kit/fit.py'))['fit_css']
BASE = (1160, 690)      # 설계 크기
LOW = (861, 540)


def grab(path, pat):
    """path 에서 pat 에 맞는 토막 하나. 없거나 둘 이상이면 멈춘다(게임 쪽 글이 바뀐 것이다)."""
    m = re.findall(pat, rd(path), re.S | re.M)
    if len(m) != 1:
        sys.exit('%s 에서 토막을 하나로 못 찾음(%d): %s' % (path, len(m), pat[:60]))
    return m[0]


OWN = ['munjigi', 'jinbeop', 'guri', 'mulgil', 'hwalja']
old = ['const OLD = { kit: JU.FEEL };']
for g in OWN:      # Object.assign(JU.FEEL, { … }); 의 { … }
    lit = grab('../%s/src/app.js' % g, r'^Object\.assign\(JU\.FEEL, (\{.*?^\})\);')
    pre = grab('../munjigi/src/app.js', r'^(const CALM = .*?;)') if g == 'munjigi' else ''
    old.append('OLD.%s = (() => { %s return %s; })();' % (g, pre, lit))
old.append('OLD.hwatu = %s;' % grab('../hwatu/src/app.js', r'^const FEEL = (\{.*?^\});'))
maek = rd('../maek/index.html')
old.append('const PULSE = (() => { %s %s const shapes = %s; return { data, repeat, shapes }; })();' % (
    grab('../maek/index.html', r'^(const data=\[\[.*?\]\];)$'), grab('../maek/index.html', r'^(const repeat=\[.*?\];)$'), grab('../maek/index.html', r'^const shapes=(\{.*?^\});')))
sfx = [grab('../%s/src/app.js' % g, r'^(Object\.assign\(JU\.SFX, \{.*?^\}\);)') for g in ('guri', 'mulgil', 'hwalja')]
sfx.append(grab('../munjigi/src/app.js', r'^(\{\n  const F = JU\.SFX, rec = JU\.rec.*?^\})$'))
snd = json.loads(grab('../hwatu/src/sounds.js', r'^const SND = (\{.*\});?\s*$'))
hw = 'Object.assign(JU_REC.wav, %s);' % json.dumps({'hw_' + k: v for k, v in snd.items()})

kit = '\n'.join([rd('../kit/sounds.js'), rd('../munjigi/src/sounds.js'), hw] + [rd('../kit/%s.js' % k) for k in ('juice', 'pad', 'hanja', 'water', 'grain')])
parts = {'/*{{CSS}}*/': fit_css(rd('src/style.css'), *BASE, low=LOW), '/*{{KIT}}*/': kit, '/*{{OLD}}*/': '\n'.join(old + sfx), '/*{{APP}}*/': '\n'.join(rd('src/%s.js' % k) for k in ('sounds', 'scores', 'alike', 'umbrella', 'app'))}
tpl = rd('src/index.tpl.html')
for k, v in parts.items():
    if tpl.count(k) != 1:
        sys.exit('자리 표시가 하나가 아님: ' + k)
    if '</script' in v.lower():
        sys.exit('묶을 수 없는 글자(</script)가 들어 있음: ' + k)
    tpl = tpl.replace(k, v)
if '--site' in sys.argv:
    a = '<meta name="claude:search" '
    if tpl.count(a) != 1:
        sys.exit('사이트용으로 바꿀 자리가 하나가 아님')
    tpl = tpl.replace(a, '<meta name="description" ')
    out = os.path.join(HERE, 'index.html')
else:
    os.makedirs(os.path.join(HERE, 'dist'), exist_ok=True)
    out = os.path.join(HERE, 'dist', 'index.html')
open(out, 'w', encoding='utf-8').write(tpl)
print(out, len(tpl.encode('utf-8')), 'bytes')
