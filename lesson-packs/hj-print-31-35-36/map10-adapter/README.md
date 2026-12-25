# map10.json → geo-motion-lab 문제 슬롯 어댑터

`map10.json`(지도 범례 탐정, 10문항)을 PR #168 `geo-motion-lab/game-legend-detective.problems.js`의 문제 슬롯 형식으로 바꾸는 순수 함수다. 의존성이 없고 DOM을 쓰지 않는다.

PR #172 `geo-games/` 렌더러와는 다른 게임 형식이며 #172 파일 무수정. 그 형식으로의 변환은 하지 않는다.

## 쓰는 법

```js
const { toLegendProblems } = require('./adapter.js'); // 브라우저: Map10Adapter.toLegendProblems
const { problems, audit } = toLegendProblems(map10, {
  time: '2026년(가상)',                          // 생략하면 이 값
  wrong: { M01: { field: ['오답 1', '오답 2'] } } // 교사가 쓴 오답 보기
});
```

```bash
node --test lesson-packs/hj-print-31-35-36/map10-adapter/adapter.test.cjs
```

## 입력 → 출력

| map10.json | 문제 슬롯 | 규칙 |
|---|---|---|
| `id` | `id` | 소문자로 (`M01` → `m01`) |
| `code` | `standard` | 대괄호 제거 |
| `title` | `title`, `mapTitle`, `term` | 그대로 |
| `title`, `columns` | `concept` | `제목 = 분자 ÷ 분모 × 100` |
| 없음 | `time` | 옵션, 기본 `2026년(가상)` |
| `shown.field`, `shown.unit` | `legend.title`, `legend.unit` | 틀린 값도 고치지 않고 그대로 |
| `shown.bands`, `palette` | `legend.classes[{label,color}]` | 4단계 |
| `shown.A`~`D` | `map` 안 `region-a`~`region-d` | 왼쪽 위 A, 오른쪽 위 B, 왼쪽 아래 C, 오른쪽 아래 D. `data-label="A 지역 1단계"`처럼 지역·단계를 붙인다 |
| `shown.denominator` | `facts`의 `denominator` | 틀린 값도 그대로 |
| `source` | `facts`의 `data-a`~`data-d` | 분자·분모 원자료 |
| 없음 | `facts`의 `source` | `가상 수치(단순화 모형)` |
| `errors[].where`, `fix` | `errors[].label` | `위치 → 바르게 고치면: 값` |
| `errors[].why` | `errors[].why` | 그대로 |
| `trap.question`, `why` | `trap.statement`, `why` | 그대로 |
| `trap.answer` | `trap.answer` | `"O"` → `true`, `"X"` → `false` |

| `errors[].key` | `type` | `hotspot` |
|---|---|---|
| `field` | `field` | `map-title`, `legend-title` |
| `unit` | `unit` | `legend-unit` |
| `denominator` | `denominator` | `fact-denominator` |
| `bands` | `bands` | `class-0`, `class-1` |
| `A`~`D` | `region` | `region-a`~`region-d` |

지도 SVG에는 누를 수 있는 구역(`region-a`~`region-d`)만 `<g data-part="region-a" data-label="A 지역 1단계" id="문항id-region-a">`처럼 `data-part`·`data-label` 쌍으로 넣는다. `data-label`은 PR #168 플레이어가 `aria-label`로 쓰므로 비울 수 없다. 문항 id를 앞에 붙여 한 화면에 여러 지도를 놓아도 `id`가 겹치지 않는다.

`map-title`·`time`·`legend-title`·`legend-unit`·`class-0`~`3`·`fact-*` 부분은 지도 SVG에 넣지 않는다. PR #168 플레이어가 `mapTitle`·`time`·`legend`·`facts` 값으로 지도 밖에 버튼을 그리므로, 지도 안에 같은 `data-part`를 또 두면 이중 DOM이 된다. 오류의 `hotspot`은 이 이름들을 그대로 가리킨다.

## audit 읽기

- `needsTeacher`: 오답 보기 원고가 필요한 문항과 오류. `map10.json`에 없는 정보라 지어내지 않고 `[교사 원고 필요] 오답 보기 1·2`로 채운다. **이 목록이 빌 때까지 학생에게 쓰지 않는다.**
- `warnings`: `분자 ÷ 분모 × 100`으로 다시 계산한 단계가 자료와 다른데 오류 목록에 없는 구역.
- `rejected`: 형식이 어긋나 뺀 문항과 까닭. 오류가 3개가 아니거나 O/X가 아닌 경우 등.

## 한계

- 10문항 전체 파일은 저장소에 없다. 표본 2문항(M01·M04)으로만 테스트했다. 원본을 확보하면 `rejected`와 `warnings`부터 확인한다.
- 비율(분자 ÷ 분모 × 100) 문항만 가정한다. 인구 밀도처럼 100을 곱하지 않는 문항은 `concept`와 `warnings`가 맞지 않는다.
- `bands` 오류는 1·2단계 경계 문제로만 연결한다. 다른 경계의 오류라면 `hotspot`을 고쳐야 한다.
- **PR #168 스키마 교차 검증(2026-12-23)**: PR #168 `geo-motion-lab/tests/schema.test.cjs`(head `d9ed1e4`)의 `check()`를 원문 그대로 꺼내 표본 M01·M04 출력에 적용해 **2/2 통과**했다(`data-label` 누락 0, 부분 이름 중복 0, hotspot 누락 0). 빈 `legend.unit`(M01)은 문자열이면 되고 `type`은 자유 문자열이라 막지 않는다. 같은 사본을 PR #168 플레이어(`game-legend-detective.html`)에 넣어 구역 클릭·`aria-label`·이중 `data-part` 없음(18개 모두 이름이 한 번씩)도 확인했다.
