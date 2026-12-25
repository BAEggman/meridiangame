#!/usr/bin/env python3
"""진동 시연판 — 한 파일로 묶기.
  python3 -I build.py --site  →  index.html       (사이트에 올라가는 것)
  python3 -I build.py         →  dist/index.html  (claude.ai 미리 보기 · 크롬으로 바로 여는 파일. 저장소에는 안 넣음)
「새것」은 손으로 옮겨 적지 않는다. ../kit/feel.js 와 게임마다의 src/feel.js(떨림) · app.js(소리)를 묶을 때 그대로 가져오므로, 게임을 고치고 다시 묶으면 여기도 바뀐다.
「예전 것」은 src/old.js 에 얼려 두었다."""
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


# 새것: 게임들이 정말 쓰는 악보를 파일째 가져온다. 게임의 feel.js 는 JU.FEEL 에 더하므로, 게임마다 빈 JU 를 하나씩 주고 받는다
own = lambda g, back='JU.FEEL': "(JU => {\n%s\nreturn %s; })({ FEEL: {} })" % (rd('../%s/src/feel.js' % g), back)
new = ['const NEW = { kit: GR.FEEL };'] + ['NEW.%s = %s;' % (g, own(g)) for g in ('munjigi', 'jinbeop', 'guri', 'hwalja')]
new += ["NEW.hwatu = %s;" % own('hwatu', 'FEEL'), "const [SKY, ROLL] = %s;" % own('mulle', '(NEW.mulle = JU.FEEL, [SKY, ROLL])'), "const [SHU, PHASE] = %s;" % own('mulgil', '(NEW.mulgil = JU.FEEL, [SHU, PHASE])')]
# 예전 것: old.js 에 얼려 둔 표. 맥은 二十八脈 게임이 보통 컨트롤러에 지금도 보내는 값이다
old = [rd('src/old.js'), 'const PULSE = (() => { %s %s const shapes = %s; return { data, repeat, shapes }; })();' % (
    grab('../maek/index.html', r'^(const data=\[\[.*?\]\];)$'), grab('../maek/index.html', r'^(const repeat=\[.*?\];)$'), grab('../maek/index.html', r'^const shapes=(\{.*?^\});'))]
sfx = [grab('../%s/src/app.js' % g, r'^(Object\.assign\(JU\.SFX, \{.*?^\}\);)') for g in ('guri', 'mulgil', 'hwalja')]
sfx.append(grab('../munjigi/src/app.js', r'^(\{\n  const F = JU\.SFX, rec = JU\.rec.*?^\})$'))
snd = json.loads(grab('../hwatu/src/sounds.js', r'^const SND = (\{.*\});?\s*$'))
hw = 'Object.assign(JU_REC.wav, %s);' % json.dumps({'hw_' + k: v for k, v in snd.items()})

kit = '\n'.join([rd('../kit/sounds.js'), rd('../munjigi/src/sounds.js'), hw] + [rd('../kit/%s.js' % k) for k in ('grain', 'feel', 'juice', 'pad', 'dual', 'hanja', 'water', 'weather')] + [rd('../maek/pulses.js')])
parts = {'/*{{CSS}}*/': fit_css(rd('src/style.css'), *BASE, low=LOW), '/*{{KIT}}*/': kit, '/*{{OLD}}*/': '\n'.join(new + old + sfx), '/*{{APP}}*/': '\n'.join(rd('src/%s.js' % k) for k in ('sounds', 'scores', 'alike', 'umbrella', 'app'))}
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
