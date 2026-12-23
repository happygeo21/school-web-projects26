# 수업 열기 실험 28개 인수인계

「한국지리 탐구」 15개(`hjgeo-intro`)와 「세계시민과 지리」 13개(`wcgeo-intro`)가 이 폴더의 화면 틀을 같이 쓴다. 성취기준마다 하나씩, 5~8분이다.

## 학생이 하는 일

| 단계 | 하는 일 | 넘어가는 조건 |
|---|---|---|
| 예상 | 의문이 드는 장면을 보고 하나 고른다 | 고르면 바로 맞았는지와 까닭이 나온다 |
| 실험 | 조건을 바꿔 목표를 이룬다 | 목표를 모두 이룬다(막히면 힌트) |
| 이름 | 방금 한 일에 지리 용어를 붙인다 | 모두 알맞게 고른다 |
| 확인 | 새로운 상황에서 다시 판단한다 | 알맞은 답을 고르면 캐릭터가 도감에 오르고 다음 수업 질문이 나온다 |

## 정한 것

- **캐릭터**: 28종 모두 이 수업용으로 새로 그린 SVG다(`*/js/monsters.js`). 다른 작품의 캐릭터·이름·가사·장면은 넣지 않는다.
- **해설**: 고른 뒤에만 답과 까닭을 보여 준다. 성적과 관계없는 도입 활동이라 코드에 답이 들어 있다. 평가 기준, 교사용 메모, 수행평가 문항은 여기에 적지 않는다.
- **자료**: 따로 밝힌 것 말고는 모두 가상이다. 실제 기준을 쓴 앱은 `source`에 근거를 적는다(04-01 세계유산 등재 기준, 05-02 영해·경제 수역 거리, wc 02-03 도시 위치와 방향).
- **저장**: 진행은 `sessionStorage`(`<hjgeo|wcgeo>.intro.v2.<코드>`), 도감 번호만 `localStorage`(`….v2.dex`). 이름·반은 받지 않는다. `다음 반 초기화`(두 번 누름)나 주소의 `?reset=1`이 모두 지운다.
- **주소**: `app.html?id=01-01`, `index.html`은 노션 차시에서 연결하므로 바꾸지 않는다.

## 파일

- `kit.js` 그림 조각·저장·화면 갱신, `shell.js` 네 단계와 인쇄 활동지, `home.js` 도감, `lab.css` 모양
- `jua-*.woff2` 배달의민족 주아(SIL OFL 1.1, `jua-OFL.txt`), 원본 그대로 사용
- `<과목>/js/apps.js` 목록, `<과목>/js/monsters.js` 캐릭터, `<과목>/labs/<코드>.js` 실험 하나

## 고치거나 더할 때

1. `labs/<코드>.js`를 고친다. 규칙(`goals`)과 그림(`scene`)은 상태값만 보고 정해지게 쓴다.
2. 새 앱이면 `apps.js`, `monsters.js`, `scripts/public-files.json`에도 넣는다.
3. `js/version.js`와 두 HTML의 `?v=`를 함께 올린다.
4. 아래 검사를 돌린다. 화면 검사는 과목을 나눠 동시에 돌리면 약 1분이다.

```bash
node --test intro-common/tests/rules.test.cjs
```

```bash
node intro-common/tests/browser.test.cjs hjgeo-intro
```

```bash
node intro-common/tests/browser.test.cjs wcgeo-intro
```

```bash
node scripts/build-public-site.mjs && node scripts/verify-public-site.mjs
```

규칙 검사는 모든 조작 조합에서 목표에 닿을 수 있는지, 처음부터 이뤄진 목표가 없는지 센다. 화면 검사는 390·320px에서 실제로 눌러 끝까지 풀고, 태블릿 가로·인쇄 한 쪽·키보드·초기화·고장 난 저장값을 확인한다. Playwright가 필요하고 CI에서는 자동으로 돌지 않는다.

## 아직 확인하지 못한 것

실제 휴대전화와 Safari, 교실 프린터, 교과서 원문과의 대조, 학생 반응.
