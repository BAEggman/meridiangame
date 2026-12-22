#!/usr/bin/env python3
"""약령시 화투 — 소리 만들기.
  python3 -I gen_sounds.py            →  src/sounds.js  (게임에 묶여 들어가는 소리)
  python3 -I gen_sounds.py --check    →  만들지 않고 잰 값만 보여 준다
sounds/kenney/ 의 녹음(Kenney · CC0)을 자르고 겹쳐 화투 소리로 다듬는다. ffmpeg 와 numpy 가 있어야 돈다.
build.py 는 src/sounds.js 만 읽으므로 소리를 바꾸지 않으면 이 파일을 돌릴 일이 없다.

화투 패를 내려치는 소리는 셋을 겹친 것이다: 딱(칩이 부딪는 소리를 낮춰 두꺼운 플라스틱 패의 소리로) ·
착(카드가 바닥에 붙는 소리) · 쿵(담요 깐 바닥이 받는 소리). 셋의 첫머리를 한 점에 맞춘다."""
import base64, json, os, struct, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'sounds', 'kenney')
SR = 48000          # 다듬는 동안의 표본율
OUT_SR = 32000      # 게임에 넣는 표본율(16비트 · 한 채널)


def ff(args, data=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin'] + args, input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode:
        sys.exit('ffmpeg 실패: ' + r.stderr.decode('utf-8', 'replace')[:300])
    return r.stdout


def load(name):
    """녹음 하나를 한 채널 48 kHz 로 읽는다."""
    raw = ff(['-i', os.path.join(SRC, name + '.ogg'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def fx(x, af, sr_in=SR, sr_out=SR):
    """ffmpeg 소리 거르개를 거친다(빠르기 · 높낮이 · 거름)."""
    raw = ff(['-f', 'f32le', '-ar', str(sr_in), '-ac', '1', '-i', '-', '-af', af, '-ar', str(sr_out), '-ac', '1', '-f', 'f32le', '-'],
             x.astype('<f4').tobytes())
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def speed(x, k):
    """k 배 빠르게(1 보다 작으면 느리고 낮게). 테이프를 느리게 돌리는 것과 같다."""
    return x if k == 1 else fx(x, f'asetrate={SR * k:.0f},aresample={SR}')


def cut(x, a, b):
    return x[int(a * SR):int(b * SR)].copy()


def env(x, win=0.001):
    n = max(1, int(SR * win))
    return np.sqrt(np.convolve(x * x, np.ones(n) / n, mode='same'))


def onset(x, frac=0.15):
    """소리가 터지는 자리(가장 셀 때의 frac 을 처음 넘는 표본)."""
    e = env(x)
    return int(np.argmax(e > e.max() * frac))


def fade(x, a_ms=0.5, b_ms=12):
    x = x.copy()
    a, b = int(SR * a_ms / 1000), int(SR * b_ms / 1000)
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


def gain(x, db):
    return x * 10 ** (db / 20)


def norm(x, peak_db=-3.0):
    return x * (10 ** (peak_db / 20) / (np.abs(x).max() + 1e-12))


def mix(length, layers, at_ms=2.0):
    """layers = [(소리, dB, 밀기 ms)]. 저마다 터지는 자리를 at_ms 에 맞춰 겹친다."""
    out = np.zeros(int(SR * length))
    for x, db, shift in layers:
        x = norm(x, 0)
        start = int(SR * (at_ms + shift) / 1000) - onset(x)
        if start < 0:
            x, start = x[-start:], 0
        n = min(len(x), len(out) - start)
        out[start:start + n] += gain(x[:n], db)
    return out


def soft(x, drive=1.4):
    """센 꼭대기만 둥글게 눌러 소리를 단단하게 한다."""
    return np.tanh(x * drive) / np.tanh(drive)


def measure(x):
    e = env(x, 0.002)
    ip = int(np.argmax(e))
    after = np.flatnonzero(e[ip:] < e.max() * 0.1)
    seg = x[max(0, onset(x) - 48):onset(x) + int(SR * 0.05)]
    X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2
    f = np.fft.rfftfreq(len(seg), 1 / SR)
    tot = X.sum() + 1e-20
    edges = (0, 200, 800, 2500, 6000, SR / 2)
    return dict(dur=len(x) / SR, onset_ms=1000 * onset(x) / SR, peak_ms=1000 * ip / SR,
                decay_ms=(1000 * after[0] / SR if len(after) else 0), rms_db=20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12),
                cen=float((X * f).sum() / tot), bands=[float(X[(f >= a) & (f < b)].sum() / tot) for a, b in zip(edges[:-1], edges[1:])])


# ---------- 소리 하나하나 ----------
def slap(crack, crack_speed, smack, smack_at, body, body_at, body_db=-17.0, crack_db=-3.0, length=0.17):
    """패 내려치기 = 딱 + 착 + 쿵. 딱은 칩 소리를 절반쯤으로 낮춰 4 kHz 언저리의 울림을 2~3 kHz 로 내린다."""
    k = fx(speed(cut(load(crack[0]), crack[1], crack[2]), crack_speed), 'highpass=f=600')
    s = fx(cut(load(smack), smack_at[0], smack_at[1]), 'highpass=f=200')
    b = fx(cut(load(body), body_at[0], body_at[1]), 'highpass=f=70,lowpass=f=900')
    x = mix(length, [(k, crack_db, 0.0), (s, 0.0, 0.4), (b, body_db, 0.0)])
    return norm(soft(fade(norm(x, 0), 0.3, 30), 2.5), -3.0)


def tap(name, a, b, length=0.1):
    """가볍게 놓는 소리(패 돌리기)."""
    x = fx(cut(load(name), a, b), 'highpass=f=350')
    return norm(fade(mix(length, [(x, 0.0, 0.0)]), 0.3, 25), -3.0)


def pick():
    """손패를 집는 소리: 살짝 끌리다가 톡."""
    x = fx(cut(load('card-slide-4'), 0.03, 0.2), 'highpass=f=350')
    return norm(fade(x, 12, 30), -3.0)


def flip1():
    """뒤집기: 패가 넘어가는 소리 끝에 가볍게 놓인다."""
    turn = fx(speed(cut(load('bookFlip3'), 0.03, 0.2), 0.8), 'highpass=f=500,lowpass=f=9000')
    land = fx(cut(load('card-place-2'), 0.186, 0.26), 'highpass=f=200')
    x = mix(0.26, [(turn, -8.0, 0.0), (land, 0.0, 120.0)])
    return norm(fade(x, 0.5, 30), -3.0)


def flip2():
    """뒤집기 둘째: 카드 한 장이 살짝 밀렸다가 놓이는 녹음 그대로."""
    x = fx(cut(load('card-place-3'), 0.375, 0.53), 'highpass=f=200')
    return norm(fade(x, 3, 30), -3.0)


def sweep(name, a, b):
    """먹은 패를 쓸어 가는 소리."""
    x = fx(cut(load(name), a, b), 'highpass=f=300')
    return norm(fade(x, 4, 110), -3.0)


def shuffle():
    """패 섞기: 섞는 녹음에서 묶음 넷을 골라 간격을 줄여 잇는다(착 착 착 착)."""
    src = load('card-shuffle')
    parts = [(0.505, 0.72), (1.36, 1.56), (1.825, 2.03), (2.73, 2.945)]
    gap = 0.21                                   # 묶음과 묶음 사이
    out = np.zeros(int(SR * (gap * (len(parts) - 1) + 0.24)))
    for i, (a, b) in enumerate(parts):
        p = fade(norm(cut(src, a, b), -2 if i in (0, 3) else -5), 3, 45)
        s = int(SR * gap * i)
        out[s:s + len(p)] += p[:len(out) - s]
    return norm(fade(fx(out, 'highpass=f=250'), 2, 40), -3.0)


def coins(name, a, b):
    x = fx(cut(load(name), a, b), 'highpass=f=900')
    return norm(fade(x, 1, 60), -3.0)


def thud():
    """헛손질: 패가 힘없이 떨어지는 둔한 소리. 작은 스피커에서도 들리게 가운데 소리를 얹는다."""
    low = fx(cut(load('dropLeather'), 0.0, 0.27), 'highpass=f=80,lowpass=f=1500')
    top = fx(cut(load('card-place-4'), 0.306, 0.42), 'highpass=f=300,lowpass=f=4000')
    x = mix(0.3, [(low, 0.0, 0.0), (top, -4.0, 26.0)], at_ms=4)
    return norm(fade(x, 1, 70), -3.0)


def build():
    return {
        'slap1': slap(('chips-collide-1', 0.078, 0.15), 0.55, 'card-place-3', (0.446, 0.52), 'card-place-1', (0.12, 0.26)),
        'slap2': slap(('chips-collide-3', 0.121, 0.19), 0.52, 'card-place-2', (0.186, 0.26), 'card-slide-2', (0.03, 0.16), body_db=-23),
        'slap3': slap(('chip-lay-1', 0.043, 0.12), 0.58, 'card-place-4', (0.306, 0.40), 'card-place-1', (0.12, 0.26)),
        'slap4': slap(('chips-stack-4', 0.039, 0.12), 0.60, 'card-place-3', (0.446, 0.52), 'card-slide-2', (0.03, 0.16), body_db=-21, crack_db=-5),
        'tap1': tap('card-slide-4', 0.095, 0.2),
        'tap2': tap('card-slide-5', 0.11, 0.2),
        'tap3': tap('card-slide-6', 0.15, 0.26),
        'pick': pick(),
        'flip1': flip1(),
        'flip2': flip2(),
        'sweep1': sweep('card-shove-1', 0.108, 0.5),
        'sweep2': sweep('card-shove-3', 0.11, 0.42),
        'shuf': shuffle(),
        'coin1': coins('handleCoins', 0.12, 0.74),
        'coin2': coins('handleCoins2', 0.044, 0.31),
        'thud': thud(),
    }


def to_pcm(x):
    y = fx(x, 'anull', SR, OUT_SR)
    y = np.clip(y, -1, 1)
    y[-1] = 0.0
    return (np.round(y * 32767)).astype('<i2').tobytes()


def wav(pcm):
    return (b'RIFF' + struct.pack('<I', 36 + len(pcm)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, OUT_SR, OUT_SR * 2, 2, 16)
            + b'data' + struct.pack('<I', len(pcm)) + pcm)


def main():
    sounds = build()
    print('이름      길이   터짐  꼭대기 사그라듦  세기   가운데 | <200 <800 <2.5k <6k 그 위')
    for k, x in sounds.items():
        m = measure(x)
        print(f"{k:8s} {m['dur']:5.2f}s {m['onset_ms']:5.1f} {m['peak_ms']:6.1f} {m['decay_ms']:7.0f}ms {m['rms_db']:6.1f} {m['cen']:6.0f} | "
              + ' '.join(f'{b * 100:4.0f}' for b in m['bands']))
    if '--check' in sys.argv:
        return
    packed = {k: base64.b64encode(wav(to_pcm(x))).decode('ascii') for k, x in sounds.items()}
    js = ('// gen_sounds.py 가 만든다. 손으로 고치지 않는다. 녹음: Kenney (kenney.nl) Casino Audio · RPG Audio · CC0\n'
          'const SND = ' + json.dumps(packed, separators=(',', ':')) + ';\n')
    out = os.path.join(HERE, 'src', 'sounds.js')
    open(out, 'w', encoding='utf-8').write(js)
    print(out, len(js), 'bytes ·', len(packed), '개 ·', f"{sum(len(x) for x in sounds.values()) / SR:.2f}초")


if __name__ == '__main__':
    main()
