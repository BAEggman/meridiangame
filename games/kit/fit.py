"""창 크기에 맞춰 화면을 통째로 키우기 — build.py 가 style.css 를 묶을 때 부른다.

style.css 는 「설계 크기」(가로 bw × 세로 bh 인 창)에 맞춰 px 로 쓴다. fit_css 는 그 px 를 모두
calc(N * var(--u)) 로 바꾸고, --u 를 「설계 1px 의 실제 길이」로 정한다:

    --u: max(1px, min(100vw / bw, 100vh / bh))

창이 설계 크기보다 크면 글자 · 칸 · 여백 · 테두리가 같은 비율로 커지고, 작으면(휴대폰 포함) 1px 그대로다.
low = (가로, 세로) 를 주면, 그보다 넓고 높은 창에서는 설계 크기보다 작아도 같은 비율로 줄어든다(--u 가 1px 아래로). 그보다 작은 창은 1px 그대로다.
@media 의 조건과 주석 안의 px 는 건드리지 않는다(조건은 진짜 창 크기를 봐야 한다). vw · vh · % · em 도 그대로다.
"""
import re

_PX = re.compile(r'(?<![\w#.])(-?(?:\d+\.?\d*|\.\d+))px\b')
_KEEP = re.compile(r'/\*.*?\*/|@media[^{]*\{', re.S)      # 주석 · @media 조건은 그대로 둔다


def fit_css(css, bw, bh, low=None):
    def conv(text):
        return _PX.sub(lambda m: m.group(0) if float(m.group(1)) == 0 else 'calc(%s * var(--u))' % m.group(1), text)
    out, at = [], 0
    for m in _KEEP.finditer(css):
        out.append(conv(css[at:m.start()]))
        out.append(m.group(0))
        at = m.end()
    out.append(conv(css[at:]))
    head = ('/* 설계 크기 %d × %d. 창이 이보다 크면 --u 가 1px 보다 커져 화면이 통째로 커진다(kit/fit.py 가 px 를 바꿔 넣었다). */\n'
            ':root { --u: max(1px, min(100vw / %d, 100vh / %d)); }\n' % (bw, bh, bw, bh))
    if low:
        head += '@media (min-width: %dpx) and (min-height: %dpx) { :root { --u: min(100vw / %d, 100vh / %d); } }\n' % (low[0], low[1], bw, bh)
    return head + ''.join(out)
