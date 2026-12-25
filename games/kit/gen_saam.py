#!/usr/bin/env python3
"""오수혈 예순 혈과 사암 정격 · 승격 스물네 처방 — 사암진법 · 구리 사람 · 열두 물길이 함께 쓰는 자료.
  python3 -I gen_saam.py                    →  saam.json
  python3 -I gen_saam.py --check table.json  →  만들지 않고, 한의학 덱의 사암 표(sketchy src/saam/table.json)와 칸마다 맞대 본다

  · 혈 이름 · 자리 · 오행 · 처방 · 외우는 문장은 사용자의 사암 표 그대로다. 문장은 한 글자도 새로 짓거나 고치지 않았다.
  · 문장에서 혈 이름이 걸린 낱말은 {낱말|혈} 로 적었다. 화면에서 그 낱말과 혈에 같은 색을 넣는다.
  · 처방의 네 혈은 표에서 뽑는다(그래서 표와 어긋날 수 없다): 정격 = 補 母 · 瀉 官, 승격 = 補 官 · 瀉 子. 저마다 남의 本穴 하나와 제 혈 하나.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EL, EL_KO = '木火土金水', '목화토금수'
POS, POS_KO = '井滎兪經合', '정형수경합'
YIN, YANG = [0, 1, 2, 3, 4], [3, 4, 0, 1, 2]      # 井滎兪經合 의 오행: 陰井木 · 陽井金 에서 相生 차례로

# id, 한자, 읽기, 음양(0 음 1 양), 손발, 오행, 온 이름, 온 이름 읽기, 다섯 혈(井 → 合), 읽기, 코드
MER = [
    ('LU', '肺', '폐', 0, '手', 3, '手太陰肺經', '수태음폐경', '少商 魚際 太淵 經渠 尺澤', '소상 어제 태연 경거 척택', 'LU 11 10 9 8 5'),
    ('LI', '大腸', '대장', 1, '手', 3, '手陽明大腸經', '수양명대장경', '商陽 二間 三間 陽谿 曲池', '상양 이간 삼간 양계 곡지', 'LI 1 2 3 5 11'),
    ('ST', '胃', '위', 1, '足', 2, '足陽明胃經', '족양명위경', '厲兌 內庭 陷谷 解谿 足三里', '여태 내정 함곡 해계 족삼리', 'ST 45 44 43 41 36'),
    ('SP', '脾', '비', 0, '足', 2, '足太陰脾經', '족태음비경', '隱白 大都 太白 商丘 陰陵泉', '은백 대도 태백 상구 음릉천', 'SP 1 2 3 5 9'),
    ('HT', '心', '심', 0, '手', 1, '手少陰心經', '수소음심경', '少衝 少府 神門 靈道 少海', '소충 소부 신문 영도 소해', 'HT 9 8 7 4 3'),
    ('SI', '小腸', '소장', 1, '手', 1, '手太陽小腸經', '수태양소장경', '少澤 前谷 後谿 陽谷 小海', '소택 전곡 후계 양곡 소해', 'SI 1 2 3 5 8'),
    ('BL', '膀胱', '방광', 1, '足', 4, '足太陽膀胱經', '족태양방광경', '至陰 足通谷 束骨 崑崙 委中', '지음 족통곡 속골 곤륜 위중', 'BL 67 66 65 60 40'),
    ('KI', '腎', '신', 0, '足', 4, '足少陰腎經', '족소음신경', '湧泉 然谷 太谿 復溜 陰谷', '용천 연곡 태계 복류 음곡', 'KI 1 2 3 7 10'),
    ('PC', '心包', '심포', 0, '手', 1, '手厥陰心包經', '수궐음심포경', '中衝 勞宮 大陵 間使 曲澤', '중충 노궁 대릉 간사 곡택', 'PC 9 8 7 5 3'),
    ('TE', '三焦', '삼초', 1, '手', 1, '手少陽三焦經', '수소양삼초경', '關衝 液門 中渚 支溝 天井', '관충 액문 중저 지구 천정', 'TE 1 2 3 6 10'),
    ('GB', '膽', '담', 1, '足', 0, '足少陽膽經', '족소양담경', '足竅陰 俠谿 足臨泣 陽輔 陽陵泉', '족규음 협계 족임읍 양보 양릉천', 'GB 44 43 41 38 34'),
    ('LR', '肝', '간', 0, '足', 0, '足厥陰肝經', '족궐음간경', '大敦 行間 太衝 中封 曲泉', '대돈 행간 태충 중봉 곡천', 'LR 1 2 3 4 8'),
]
NOLEND = ('PC', 'TE')      # 心包 · 三焦 는 相火라 남에게 本穴을 빌려 주지 않는다(少府 · 陽谷 이 맡는다)

SAY = {
    'LU+': '{태백|太白}산의 {태연|太淵}이가 {어제|魚際} {소부|少府}산으로 갔다.',
    'LI+': '{삼리|足三里}나 걸어 {꼭지|曲池}가 돌았는데 {양계|陽谿}장의 {양곡|陽谷}도 바닥났다.',
    'ST+': '{양곡|陽谷}가의 {해계|解谿}모니를 비판했더니 {함곡|陷谷}령이 떨어져 {임읍|足臨泣}막음을 당했다.',
    'SP+': '{소부|少府}에서 {대도|大都}로 가서 {대돈|大敦}을 주고 {은백|隱白}색 말을 샀다.',
    'HT+': '피엑스에서 {대돈|大敦} 주고 {소충|少衝}을 샀더니 {음곡|陰谷}에서 {소해|少海}되었다.',
    'SI+': '{후계|後谿}자에 대한 정보 {임읍|足臨泣}막음 했더니 {전곡|前谷} 사람들이 {통곡|足通谷}했다.',
    'BL+': '{지음|至陰} {상양|商陽}히 {위중|委中}한 {삼리|足三里}를 걷고 있다.',
    'KI+': '신발 신고 {경거|經渠}망동하게 {복류|復溜}이크댄스를 췄더니 {태백|太白}산의 {태계|太谿}이황 선생님한테 꾸중들었다.',
    'PC+': '심뽀부려 {대돈|大敦} 주고 {중고 충|中衝}전기 샀더니 {음곡|陰谷}에서 {곡택|曲澤} 소리 나게 맞았다.',
    'TE+': '삼초 만에 {임읍|足臨泣}막음당한 다음 {중저|中渚}가 폰 뺏기고 {액문|液門} 앞에서 {통곡|足通谷}했다.',
    'GB+': '담이 작아 {통곡|足通谷}하는 {협계|俠谿}를 비웃다가 {상양|商陽}한 척 {규음|足竅陰}음척 했다.',
    'LR+': '{음곡|陰谷}에서 {곡천|曲泉} 번다고 하는 소리를 {중봉|中封} 군은 {경거|經渠}해야 해.',
    'LU-': '{어제|魚際} {소부|少府}친 걸 보니 {음곡|陰谷}에서 {척택|尺澤}을 사라지게 해야겠다.',
    'LI-': '{양계|陽谿}장과 {양곡|陽谷}창고를 잘 보살피고 {통곡|足通谷}하고 {이간|二間}질하는 놈들은 사퇴해.',
    'ST-': '{임읍|足臨泣}막음 {함곡|陷谷}령이 풀리나 보네, {여태|厲兌} 안 떠벌린 {상양|商陽}씨는 사퇴시키지 마.',
    'SP-': '{대돈|大敦} 주고 산 {은백|隱白}색 말을 잘 보관해, {경거|經渠}망동하는 {상구|商丘}씨는 사퇴시키고.',
    'HT-': '{음곡|陰谷}에서 {소해|少海}되고 나서 {태백|太白}산에서 {신문|神門} 돌린다.',
    'SI-': '{통곡|足通谷}하는 {전곡|前谷} 사람들을 잘 보듬고, {삼리|足三里} 걷던 {소해|小海}는 사뿐히 무시해.',
    'BL-': '{삼리|足三里} 걷는 {위중|委中}한 길을 잘 보호하고 {임읍|足臨泣}에서 {속골|束骨} 썩이는 놈은 사라져라.',
    'KI-': '{태백|太白}산 {태계|太谿}이황 선생님을 잘 보필하는 과정에서 {대돈|大敦} 주고 산 {용천|湧泉}수를 드렸다.',
    'PC-': '{음곡|陰谷}에서 {곡택|曲澤} 마련의 꿈을 꾸었지만 현실은 {태백|太白}산에서 {대릉|大陵}만족해야 된다.',
    'TE-': '{통곡|足通谷}하는 {액문|液門}을 잘 보호하고 {천정|天井}에서 {삼리|足三里}를 걸으면 사라진다.',
    'GB-': '{상양|商陽}한 척 {규음|足竅陰}은 척 보살피고 {양곡|陽谷} {양보|陽輔} 안 하는 형님은 사라져.',
    'LR-': '{경거|經渠}망동하지 말고 {중봉|中封} 군을 잘 보살피고 {소부|少府}에서 {행간|行間} 띄우는 놈은 사라져.',
}


def build():
    mer, pts = [], []
    for mid, han, ko, yy, limb, el, full, fko, names, kos, codes in MER:
        hs, ks, cs = names.split(), kos.split(), codes.split()
        assert len(hs) == len(ks) == 5 and len(cs) == 6, mid
        assert len(full) == len(fko), mid
        order = YANG if yy else YIN
        ids = []
        for p in range(5):
            assert len(hs[p]) == len(ks[p]), hs[p]
            ids.append(len(pts))
            pts.append(dict(han=hs[p], ko=ks[p], m=mid, pos=p, el=order[p], code=cs[0] + cs[p + 1]))
        mer.append(dict(id=mid, han=han, ko=ko, yy=yy, limb=limb, el=el, full=full, fko=fko, lend=mid not in NOLEND, pts=ids))
    by = {m['id']: m for m in mer}
    own = lambda m, e: next(i for i in by[m]['pts'] if pts[i]['el'] == e)                                   # 그 경의 e 오행 혈
    ben = lambda yy, e: next(own(m['id'], e) for m in mer if m['yy'] == yy and m['el'] == e and m['lend'])  # e 오행 경의 本穴
    rx = []
    for m in mer:
        for g in (1, -1):
            e, y = m['el'], m['yy']
            bu, xi = ((e - 1) % 5, (e - 2) % 5) if g > 0 else ((e - 2) % 5, (e + 1) % 5)
            four = [ben(y, bu), own(m['id'], bu), ben(y, xi), own(m['id'], xi)]
            raw, seg, seen = SAY[m['id'] + '+-'[g < 0]], [], []
            for part in re.split(r'(\{[^}]+\})', raw):
                if part.startswith('{'):
                    word, han = part[1:-1].split('|')
                    k = [pts[i]['han'] for i in four].index(han)      # 처방에 없는 혈이면 여기서 멈춘다
                    seg.append([word, k]); seen.append(k)
                elif part:
                    seg.append([part])
            assert sorted(seen) == [0, 1, 2, 3], raw
            rx.append(dict(m=m['id'], g=g, bu=bu, xi=xi, p=four, say=seg))
    return dict(el=list(EL), elko=list(EL_KO), pos=list(POS), posko=list(POS_KO), mer=mer, pts=pts, rx=rx)


def check(path):
    t, d = json.load(open(path, encoding='utf-8')), build()
    P = d['pts']; bad = 0; n = 0

    def eq(a, b, what):
        nonlocal bad, n
        n += 1
        if a != b:
            bad += 1; print('  다름:', what, a, b)
    M = {m['id']: m for m in t['meridians']}
    for m in d['mer']:
        o = M[m['id']]
        eq((m['han'], m['ko'], m['yy'], EL[m['el']], m['fko'], m['lend']), (o['hanja'], o['ko'], int(o['yy'] == '陽'), o['el'], o['full'], o['lends']), m['id'])
        for i, s in zip(m['pts'], o['shu']):
            p = P[i]; eq((p['han'], p['ko'], POS[p['pos']], EL[p['el']], p['code']), (s['hanja'], s['ko'], s['pos'], s['el'], s['code']), s['hanja'])
    C = {c['key']: c for c in t['cells']}
    for r in d['rx']:
        c = C[r['m'] + ('.正格' if r['g'] > 0 else '.勝格')]
        eq([P[i]['han'] for i in r['p']], [c['bu']['other'], c['bu']['own'], c['xie']['other'], c['xie']['own']], c['key'])
        eq(''.join(s[0] for s in r['say']), c['sentence']['text'], c['key'] + ' 문장')
        eq({P[r['p'][s[1]]]['han']: s[0] for s in r['say'] if len(s) > 1}, c['sentence']['hits'], c['key'] + ' 걸린 낱말')
    print('맞대 본 것 %d · 다른 것 %d' % (n, bad))
    return bad


if __name__ == '__main__':
    if '--check' in sys.argv:
        sys.exit(1 if check(sys.argv[sys.argv.index('--check') + 1]) else 0)
    out = os.path.join(HERE, 'saam.json')
    json.dump(build(), open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(out, os.path.getsize(out), 'bytes')
