# 명문 · 심포 · 삼초 시제품 셋

https://baeggman.github.io/meridiangame/mockup/

해 보고 키울 것을 고르려고 따로 둔 쪽이다. 첫 화면(`cards/`)의 게임 목록과 플레이 통계에는 넣지 않았다. 이 폴더를 지워도 다른 게임은 그대로다.

| 놀이 | 본뜬 놀이 | 파일 |
| --- | --- | --- |
| 학설 맞고 | 맞고. 학설 하나가 한 달이고 물건 · 이름 · 원문 · 책 넉 장이 한 벌이다 | `src/a_*` |
| 글도깨비의 밤 | 오브라 딘 호의 귀환. 말 · 뛰어간 곳 · 차림을 보고 명패가 탄 도깨비의 이름을 찾는다 | `src/b_*` |
| 환약 단지 | 수박게임. 같은 학설의 조각이 닿으면 붙고 넷이 모이면 완성된다 | `src/c_*` |

- 함께 쓰는 것: `src/common.*` · `src/keys.js`(원문에서 뽑은 짧은 구절) · `src/home.js`(처음 화면). 자료와 물건 그림은 `../games/munjigi`, 소리 · 떨림 · 독음 · 컨트롤러 틀은 `../games/kit` 의 것을 묶을 때 가져온다.
- 다시 묶기: `python3 -I build.py --site` → `index.html` 한 장. `index.html` 은 손으로 고치지 않는다.
- 난이도 숫자: `a_core.js` 의 `MG.RULE` · `b_core.js` 의 `GB.TIER` 와 `GB.LINES` · `c_core.js` 의 `CP.TIER`.
- 저장: `mss3.v1` 하나. 학설마다 맞고 틀린 기록을 세 놀이가 나눠 쓴다.
- 도깨비의 시대와 차림(금 · 명 · 청 · 조선)은 자료에 없는 일반 상식이다. 이야기도 지어낸 것이다.

검사(`test/`): `data.cjs` 원문 대조 · `b_solve.cjs` 단서만으로 답이 하나인가 · `a_sim.cjs` · `c_sim.cjs [단]` 가상 손님 · `check.cjs [home|a|b|c] [desktop|phone|small|big]` 화면 · `pad.cjs` 컨트롤러 · `dual.cjs` 듀얼센스를 다른 게임과 나눠 쓰나 · `real.cjs [a|b|c]` 실제 빠르기.
