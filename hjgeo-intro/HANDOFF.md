# hjgeo-intro 인수인계

「한국지리 탐구」 수업 도입(5~8분) 앱. 직접 제작하는 11앱(1차 5앱 + 2차 6앱)을 모두 갖췄다. 공통 엔진은 `wcgeo-intro`를 복제했고, 2027.1.2에서 `wcgeo-intro 2027.2.3` 엔진과 다시 같게 맞췄다. 스키마 v1은 동결했다. 앱을 더할 때는 **JSON과 SVG만 추가한다.** 화면 코드는 고치지 않는 것을 원칙으로 한다.

> 공개 저장소다. 문항의 답과 평가 기준, 교사용 설명은 JSON·코드·문서·캡처·PR 본문 어디에도 적지 않는다.

## 11앱

| 코드 | 제목 | 위젯 | 배지 | 그림(`assets/`) |
|---|---|---|---|---|
| 01-01 | 왜 하필 여기에 있을까? | B 지도 중첩 | 가상 | `01-01-map.svg` |
| 01-02 | 같은 숫자, 다른 지도 | C 시간 변화(두 지역 비교에 씀) | 가상 | 없음 |
| 02-01 | 급식 한 끼는 몇 곳을 거쳤을까? | A 사례 공개 | 가상 | `02-01-{hook,market,direct}.svg` |
| 02-02 | 핫플레이스는 누가 만들까? | A 사례 공개 | 가상 | `02-02-{hook,street,craft,new}.svg` |
| 02-03 | 지도에는 8분, 실제로는 몇 분일까? | C 시간 변화 | 가상 | 없음 |
| 03-01 | 인구가 줄면 가구도 줄까? | D 구성 막대(regroup, 시간 전후) | 가상 | 없음 |
| 03-02 | 쌀을 덜 먹으면 농가 소득도 줄까? | C 시간 변화 | 가상 | 없음 |
| 03-03 | 공장 하나가 지역을 바꿀까? | A 사례 공개 | 가상 | `03-03-{hook,ga,na}.svg` |
| 04-02 | 물이 맑아지면 하천도 회복된 걸까? | A 사례 공개 | 가상 | `04-02-{hook,before,after,restored}.svg` |
| 04-03 | 비가 많이 오면 반드시 재해일까? | B 지도 중첩 | 가상 | `04-03-map.svg` |
| 04-04 | 전기는 어디에서 오는가? | A 사례 공개 | 모형(화면은 `단순화 모형`) | `04-04-{hook,coast,city,line}.svg` |

- 2차 6앱(03-01·03-02·03-03·04-02·04-03·04-04)을 완료했다.
- 현재 버전 `2027.1.2`. 공개 파일은 45개(HTML 2 + CSS 1 + JS 11 + JSON 11 + SVG 20)다.
- 04-03의 바탕 지도에는 하천과 도로만 있다. ①과 ②에 같은 지도가 나오므로 빗금·저지대 음영·집을 그려 넣지 않는다.
- 인쇄 전용 탐구 세트 3종(03-04·05-01·05-02)과 04-01(`skyview` 교사 시연)은 웹앱이 아니다. `apps.js`·`data/`·`assets/`에 넣지 않는다.

## wcgeo-intro와 다른 점

| 항목 | `wcgeo-intro` | `hjgeo-intro` |
|---|---|---|
| 저장 | `sessionStorage`, `wcgeo.intro.v1.<code>` (옛 `localStorage`는 정리만) | `sessionStorage`, `hjgeo.intro.v1.<code>` (옛 `localStorage`는 정리만) |
| 반 교체 | `다음 반 초기화`(2탭 확인) + `?reset=1` | `다음 반 초기화`(2탭 확인) + `?reset=1` |
| 상단 바 | 목록·제목·`다음 반 초기화`가 한 줄 | 같음(제목이 긴 앱은 제목만 두 줄) |
| 01-02 | B 지도 중첩 | C. 원안의 D 기준 전환은 쓰지 않음 |
| 단위 표시 | 위젯 C 자료에 `unit` 없음(단위는 `caption`) | C 자료의 `unit`을 아래 요약 숫자 뒤에 붙인다 |
| 교과 표기·버전 | 세계시민과 지리 | 한국지리 탐구, `2027.1.0`부터 |

- 저장값은 `pick` `item` `step` `reach` 네 개뿐이다. 탭을 닫으면 사라진다. **탭을 닫지 않고 다음 반이 이어 쓰면 남아 있으므로** `다음 반 초기화`를 두 번 누르거나 `?reset=1` 주소로 연다.
- `다음 반 초기화`는 한 번 누르면 `정말 지우기`로 바뀌고, 한 번 더 누르면 `sessionStorage`와 이전 버전의 `localStorage`에 남은 `hjgeo.intro.v1.*`를 모두 지우고 ①부터 다시 시작한다(인쇄 화면에서는 숨김). 확인 중 다른 곳을 누르거나 Esc를 누르면 취소된다.
- `app.html?id=01-01&reset=1`, `index.html?reset=1` 모두 된다. 화면을 그러기 전에 지우고 주소에서 `reset`만 뺀다. 그래서 새로고침해도 다시 지워지지 않는다.
- 2027.1.2에서 고친 엔진 파일은 `js/store.js`·`js/shell.js`·`css/intro.css`·`js/widgets/c.js`·`js/version.js`·`index.html`·`app.html`이다. `js/store.js`·`js/shell.js`·`css/intro.css`·`js/widgets/c.js`는 wcgeo 쪽과 같고(다른 점은 저장 접두어와 문서 제목뿐), `js/validate.js`·`js/dom.js`·`js/home.js`·`js/widgets/{a,b,d}.js`는 복제본 그대로다.

## 새 앱 추가

1. 위젯이 같은 기존 JSON을 복사해 `data/<code>.json`을 만든다. `code`는 파일명과 같아야 한다.
2. `js/apps.js` 배열에 코드 한 개를 더한다.
3. 그림이 필요하면 `assets/`에 직접 그린 SVG를 넣는다. `id`·`class`를 쓰지 않고, 높이는 지도 296·첫 그림 140·카드 110이다.
4. `scripts/public-files.json`에 새 JSON과 SVG를 같은 PR에서 등록한다. 빠지면 공개 목록 화면에 `자료를 열지 못했습니다`가 나온다. `tests/` `docs/` `HANDOFF.md`는 넣지 않는다.
5. `js/version.js`의 `APP_VERSION`과 두 HTML의 `?v=`를 함께 올린다.
6. `tests/schema.test.cjs`의 앱 구성·SVG 수·공개 파일 수를 늘리고 아래 검사를 모두 돌린다.

## 스키마 v1 (동결)

기준은 `js/validate.js`다. **목록에 없는 키는 이름과 관계없이 거부**한다.

| 위치 | 키 |
|---|---|
| 최상위 | `schema`(1) `code` `title` `hook` `twist` `concept` `transfer` `source` |
| `hook` | `question` `given` `choices[{id,label}]` 2~3개(B는 5개까지) |
| `twist` | `line` `cause` `widget` |
| `concept` | `terms` 1~3개, `text` |
| `transfer` | `today` `item{data,prompt,choices}` 3~4개. `data`의 ` / `는 줄바꿈으로 표시 |
| `source` | `status`(실측·가상·모형) `org` `year` `note`. 실측이면 `org`·`year` 필수 |

| 위젯 | 키 | 다음으로 넘어가는 조건 |
|---|---|---|
| A | `hookFigure{src,alt}` `data[{name,figure,facts[{label,value}]}]` 2~3장 | 카드를 모두 엶 |
| B | `base{src,alt}` `layers[{key,label,unit}]` 2~3개, `data[{id,name,x,y,<층 key>}]` | 두 번째 층을 켬 |
| C | `axisMax` `data[{name,bars[{label,parts[{label,value}]}]}]` 2~4개, 선택 `unit` `hookMode:"sum"` `compare{over,under}` | 모두 엶(마지막 2개만 가려짐) |
| D split | `mode` `unit` `labels{whole,part,rest,result,action}` `data[{name,import,topShare,exposure}]` | 막대를 나눔 |
| D regroup | `mode` `labels{before,after,count}` `groups` `measures[{key,label,formula,unit,over}]` 2개(선택 `under`), `data{unit,before,after}` | 두 번째 지표로 바꿈 |

`caption`은 모든 위젯에서 선택 키다. B의 좌표는 340×296 기준이고 `data.id`는 `hook.choices.id`와 같아야 한다. B의 지점 이름은 위젯이 점 위에 그리므로 지도 SVG에는 넣지 않는다(넣으면 두 번 겹쳐 보인다).

## 교과 간 인수인계 (Cross-Subject Handoff Note — 세계시민과 지리 / `wcgeo-intro` 해당)

이번 작업에서 `wcgeo-intro/`는 고치지 않았다.

- **공용 태블릿 저장**: main `771378e`의 `wcgeo-intro`는 `localStorage`(`wcgeo.intro.v1.<code>`)를 쓴다. 코드에는 만료 처리가 없어 **지우기 전까지 계속 남는다.** 다음 반이 같은 태블릿을 쓰면 첫 선택 전에 ②③이 보일 수 있다. 여기서는 `sessionStorage`+`다음 반 초기화`+`?reset=1`로 막았다. 같은 조치가 필요하며, 별도 작업에서 처리 중이면 그 결과와 맞춘다.
- **위젯 D regroup의 용도**: 01-02 원안은 지역 비교에 regroup을 써서 비율이 100% 기준으로 맞춰진 것처럼 보이는 착시가 지적됐다. `wcgeo-intro` 03-01처럼 시간 전후 비교에 쓰는 것은 용도에 맞는다. `d.js`를 읽어 보면 막대 길이는 전·후 중 큰 총량을 기준으로 그려 총량 차이가 길이에 반영된다. 다만 `이전·이후` 구조이므로 지역 비교에 다시 쓰지 않도록 주의한다.
- **위젯 C의 이름**: `c.js`는 목록에 `시간 변화`, 버튼 묶음의 화면 읽기 이름에 `시점 열기`를 고정해 쓴다. 지역 비교에 쓰는 01-02에서도 그대로 나온다. 엔진을 함께 고칠 때 이름을 바꿀지 정한다.
- **태블릿 가로 1024×600**: 공통 CSS가 세로 화면 기준이라 01-01·01-02·02-03·03-02·04-02·04-03·04-04는 ①에서 아래로 밀어야 선택지가 모두 보인다. 가로 넘침은 없다. 두 교과에 공통인 구조다.

## 실행과 검사

저장소 루트에서 실행한다. `file://`로 열면 자료를 읽지 못하므로 서버가 필요하다.

```bash
node --test hjgeo-intro/tests/schema.test.cjs
```

```bash
npm --prefix tests/kosis-egis ci --ignore-scripts
```

```bash
(cd tests/kosis-egis && npx playwright install chromium)
```

```bash
NODE_PATH=tests/kosis-egis/node_modules node hjgeo-intro/tests/browser.test.cjs
```

```bash
node --test scripts/public-boundary.test.mjs
```

```bash
node scripts/build-public-site.mjs && node scripts/verify-public-site.mjs
```

`SHOTS=<폴더>`를 브라우저 검사 앞에 붙이면 화면을 저장한다. `_site`는 커밋하지 않는다.

2026-12-23 최종 검수 반영(버전 `2027.1.2`): 스키마 20건 통과, 브라우저 11앱 1109건 통과, public-boundary 3건 통과, build/verify 공개 파일 222개 일치(이 폴더 45개 포함). 바꾼 것: ① `wcgeo-intro 2027.2.2`의 초기화 엔진을 이식했다 — 상단 버튼을 `다음 반 초기화` 하나로 줄이고 두 번 누르는 확인(`armed`·`aria-label`·5초/Esc/다른 곳 취소), `clear`·`clearAll`·`?reset=1`이 `sessionStorage`와 옛 `localStorage`의 `hjgeo.intro.v1.*`를 모두 지운다. 인쇄에서는 `.reset`을 숨기고 `body.printing` 클래스 폴백을 더했다. ② `tests/schema.test.cjs`의 교사용 메모 검사를 자료 JSON의 모든 문구로 넓혔다. ③ 04-02 새 자료의 모래언덕 하루 방문객을 `60명 → 280명 → 180명`으로 고쳐 ② 하천 카드(`100 → 400 → 500명`)와 수치가 겹치지 않게 했다(선택지 “100명 줄었다”는 그대로 맞는다: 280−180=100). ④ 01-02 막대 이름을 `전체 인구`로 고쳐 요약이 `갑 지역 전체 인구 10만 명(…)`으로 나온다. ⑤ 02-01 글을 그림과 같은 `산지 → 도매 → 소매 → 학교`로 맞췄다. ⑥ 위젯 C가 `unit`을 아래 요약 숫자 뒤에 붙여 03-02가 `36백만 원`처럼 단위를 보여 준다(caption을 더하면 인쇄가 2장이 되어 이 방식을 택했다). `docs/screenshots/`는 2027.1.1 시점 그림이다.

2026-12-23 결과(버전 `2027.1.1`): 스키마 20건 통과, 브라우저 11앱 1043건 통과, public-boundary 3건 통과, build/verify 공개 파일 222개 일치(이 폴더 45개 포함). 브라우저 검사는 작업 환경에 미리 설치된 Playwright로 돌렸다.

캡처는 `docs/screenshots/`에 있다. `<코드>.jpg`는 왼쪽부터 ①첫 선택 전 ②자료 공개 ③개념 ④전이(고르기 전), `print-1~4.jpg`는 인쇄(코드 순서로 세 앱씩), `tablet.jpg`(1차 세 앱)·`tablet-2.jpg`(2차 6앱)는 1024×600, `index.jpg`는 목록이다.

## 수업 전에 확인할 것

- 공통: ④의 문항과 선택지는 교사 검토 대상이다.
- 01-01: 동네와 수치는 가상이다. 겹쳐 보이는 관계를 인과로 단정하지 않는다.
- 01-02: 위젯을 바꾸며 넣은 새 수치(갑 10만 명 중 2만 명 = 20%, 을 4만 명 중 1만 6천 명 = 40%)를 다시 확인한다. 막대 이름은 `전체 인구`고, ② 아래 요약은 `갑 지역 전체 인구 10만 명(…)`으로 나온다. 위젯 C의 부품(목록 이름 `시간 변화`, 버튼 묶음 이름 `시점 열기`)은 시간 변화 앱에 맞춰 고정돼 있어 지역 비교인 이 앱에서도 그대로 나온다.
- 02-01: 가격은 가상이다. ④ 커피 자료의 계산을 확인한다. 일반 유통 카드의 그림과 글을 모두 `산지 → 도매 → 소매 → 학교`로 맞췄다.
- 02-02: ④ 어시장 자료와 방안을 확인한다.
- 02-03: 대여소 자전거 수(7시 12대·8시 0대·9시 5대)는 그래프에 없고 ③ 설명 문구에만 있다.
- 03-01: 지역과 가구 수는 가상이다. D regroup은 시간 전후 비교용이므로 지역 비교에 다시 쓰지 않는다.
- 03-02: 농가 소득과 노동시간은 가상이다. ④ 포도 농가 자료의 계산을 확인한다. 위젯 C에는 caption을 더하지 않고 `unit`을 요약 숫자 뒤에 붙였다(② 아래가 `36백만 원`처럼 보인다). caption을 더하면 인쇄가 A4 2장이 되어 화면 높이가 늘지 않는 방식을 택했다.
- 03-03: 가상 도시다. 실제 기업이나 지역의 평가가 아니다.
- 04-02: 하천과 모래언덕은 가상 사례다. 회복 속도는 장소와 방식에 따라 다르다. ② 하천 카드의 하루 방문객은 `100 → 400 → 500명`, ④ 해안 모래언덕 자료는 `60 → 280 → 180명`이다(2027.1.2에서 겹치지 않게 고침).
- 04-03: 가상 지역이다. 실제 위험 지도·기상 자료와 구분한다. ④ 새 자료는 인쇄가 A4 한 장을 넘어서 갑·을을 한 줄씩 쓰도록 구분 기호 네 곳만 쉼표로 바꿨다(문구와 숫자는 원안 그대로).
- 04-04: 송전 손실을 뺀 단순화 모형이다. 실제 전력 통계가 아니다.
- 미확인: 실기기(안드로이드 태블릿 세로·가로, 390px 휴대전화), Safari, 교실 흑백 프린터의 A4 한 장, 학교망 30대 동시 접속.

## 미해결

- 2차 6앱은 완료했다. 새 공개 파일 18개(JSON 6 + SVG 12)는 같은 PR에 등록했으므로 병합하면 함께 배포된다.
- 인쇄 세트 3종(03-04·05-01·05-02)은 만들지 않았다.
- 이 폴더의 검사는 CI에서 자동으로 돌지 않는다. 직접 실행해야 한다.
- 01-02·02-03·03-02 인쇄물은 A4 한 장에 거의 꽉 차 글꼴이 다른 기기에서는 넘칠 수 있다. 03-02는 caption을 더하면 2장이 되므로 caption 없이 단위를 요약에만 넣는다.
