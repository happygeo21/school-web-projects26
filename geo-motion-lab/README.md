# 지리 모션 랩 (geo-motion-lab)

성취기준별 무음·자막 모션 영상 6편, 「지도 범례 탐정」 게임, A4 한 장 요약 시트다. 외부 라이브러리·폰트·이미지·API가 없고, 서버 없이 `index.html`을 바로 열어도 동작한다.

## 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 허브. 카드 7장, 요약 시트 인쇄 버튼 |
| `videos/wc-03-01_population-pyramid.html` | 인구 피라미드 변신 [12세지03-01] · 부양비 |
| `videos/wc-04-02_carbon-footprint.html` | 탄소 발자국 흐름 [12세지04-02] · 탄소 발자국 |
| `videos/wc-03-03_trade-division.html` | 원료에서 매장까지, 국제 분업 [12세지03-03] · 공간적 분업 |
| `videos/hj-04-02_landform-timelapse.html` | 지형 형성 타임랩스 [12한탐04-02] · 침식과 퇴적 |
| `videos/hj-03-04_population-decline.html` | 줄어드는 마을의 시간표 [12한탐03-04] · 고령화율 |
| `videos/hj-05-02_maritime-zones.html` | 영해·EEZ·DMZ 겹쳐 보기 [12한탐05-02] · 배타적 경제 수역 |
| `game-legend-detective.html` | 게임 화면과 판정 |
| `game-legend-detective.problems.js` | 게임 문제(JSON). 문제는 여기에만 추가한다 |
| `print-sheet.html` | 요약 시트 미리보기. 허브 인쇄와 같은 시트다 |
| `assets/catalog.js` | 영상별 개념·용어·선지·마무리 문장, 5점 체크리스트 |
| `assets/player.js`, `player.css` | 영상 재생기(재생·일시정지·다시보기·단계 점프·자막·결과 카드) |
| `assets/sheet.js`, `sheet.css`, `base.css` | 요약 시트와 공통 모양 |
| `tests/` | 자료 형식 검사, 브라우저 검사 |

## 수치의 성격

- 인구·탄소·부가가치·게임 지도의 숫자는 모두 **가상 수치(단순화 모형)** 이며 화면에도 그렇게 적었다.
- 실제 기준을 쓴 것은 `hj-05-02` 하나다: 영해 12해리(대한 해협 3해리), EEZ 200해리(영해 제외), DMZ는 군사 분계선에서 남북 2km씩. 1해리 = 1.852km로 환산했다.
- 지형 그림은 과정을 보여 주는 모식도이며 실제 비율이 아니다.

## 새 영상 추가

1. `assets/catalog.js`의 `videos`에 항목을 더한다(`id`, `file`, `subject`, `code`, `title`, `badge`, `concept`, `term`, `termText`, `trap`, `closing`). 허브·요약 시트·결과 카드에 자동으로 들어간다.
2. 기존 영상 HTML을 복사해 `MotionLab.start({ id, alt, steps, setup })`만 바꾼다. `steps`는 `{ label, dur(초), caps[] }`이고 합계는 30~45초다.
3. `setup`은 SVG(`viewBox 0 0 360 350`) 안에 도형을 만들고 그리는 함수를 돌려준다. 그림은 **시각만으로 결정**되어야 한다. 이전 장면의 상태를 기억하면 점프할 때 어긋난다.
   - `s.at(i)`: i번째 단계의 진행률 0~1, `s.step`: 현재 단계, `s.t`: 물결·연기 같은 흐름용 초
   - 동작 줄이기 설정에서는 `at`이 0 또는 1만 되고 `t`는 0이다.
4. `tests/schema.test.cjs`의 성취기준 코드 목록을 고치고 검사를 돌린다. 영상이 늘면 요약 시트가 A4 한 쪽을 넘지 않는지 확인한다.

## 문제 슬롯

`game-legend-detective.problems.js`의 대괄호 안은 순수 JSON이다. 항목을 더하면 문제 번호가 늘어나며 화면 코드는 고치지 않는다. 아래 키만 허용하고 모두 필수다.

| 키 | 내용 |
|---|---|
| `id` | 영문 소문자·숫자·`-`. 점수 저장에 쓰므로 바꾸지 않는다 |
| `standard` | 성취기준 코드(괄호 없이) |
| `title` `concept` `term` | 문제 이름, 핵심 개념 1줄, 교과서 용어 1개 |
| `mapTitle` `time` | 지도 제목, 기준 시점. `time`이 빈 문자열이면 「적혀 있지 않음」으로 보인다 |
| `map` | 인라인 SVG 문자열. 누를 수 있는 곳은 `<g data-part="region-ga" data-label="가 지역 …">`로 묶는다(가로·세로 44px 이상). 스크립트·링크·외부 참조는 쓸 수 없다 |
| `facts[]` | `{id, label, text}` 지도 아래의 계산식·자료 줄 |
| `legend` | `{title, unit, classes[{label, color}]}`. `unit`이 비면 「적혀 있지 않음」 |
| `errors[]` | 정확히 3개. `{id, type, hotspot[], label, why, wrong[2]}` |
| `trap` | `{statement, answer(true/false), why}` 시험 단골 선지 |
| `standardNote` | (선택) 성취기준이 임시 매핑일 때 화면의 성취기준 옆에 함께 적는 안내 문구 |

`hotspot`에는 좌표 대신 부분 이름을 쓴다. 화면 크기가 달라져도 어긋나지 않고 키보드로도 누를 수 있다.

- 고정 이름: `map-title`, `time`, `legend-title`, `legend-unit`, `class-0`·`class-1`…(범례 순서), `fact-<facts의 id>`
- 지도 안: SVG의 `data-part` 값

`type`은 힌트로, `why`는 정답 선택지와 해설로, `wrong`은 나머지 선택지로 쓴다. 자료 어딘가에 「가상」 표시가 있어야 한다. 실제 통계를 쓸 때는 검사 규칙과 출처 표시를 함께 고친다.

점수는 오류마다 2점(이유를 다시 고르면 1점)이고 문제별 최고점을 이 기기의 `localStorage` `geoMotionLab.legendDetective.v1`에만 저장한다. 이름·학번은 받지 않는다. 「다음 반 초기화」를 두 번 누르면 이 키만 지운다.

## 검사

저장소 루트에서 실행한다.

```bash
node --test geo-motion-lab/tests/schema.test.cjs
```

```bash
node geo-motion-lab/tests/browser.test.cjs
```

브라우저 검사에는 Playwright가 필요하다. 없으면 `npm ci --prefix tests/kosis-egis` 뒤에 `NODE_PATH=tests/kosis-egis/node_modules`를 앞에 붙인다.

2026-12-25 결과(Chromium, 모의 화면 390×844·1280×720):

- 형식 검사 9건 통과: 문제 3건, 값 재계산, 지도 색과 범례 대조, 영상 길이, 외부 주소·비밀값 문자열 없음
- 브라우저 검사 1,464건 통과: 콘솔 오류 0, 가로 넘침 0, 외부 요청 0, 재생·일시정지·다시보기·단계 점프, 게임 3문제 풀이와 판정, 저장·초기화, 동작 줄이기
- 인쇄: 허브와 미리보기 모두 A4 1쪽(높이 959·933px / 가용 1,047px)

실제 휴대폰·전자칠판·프린터에서는 확인하지 않았다.

## 공개 상태

교사 승인으로 2026-12-25에 `scripts/public-files.json`에 등록했다. 이 문서, `HANDOFF.md`, `tests/`는 올리지 않는다. 새 영상이나 파일을 추가하면 공개 목록에도 넣어야 사이트에 나온다.
