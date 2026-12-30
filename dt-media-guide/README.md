# 도시의 미래 탐구 학습실

`index.html` 한 파일로 된 학습실입니다. 탭은 도시 도감(`#atlas`), 노래·영상(`#music`), 수업 영화관(`#cinema`)입니다.
차시 카드는 `#dt-01`~`#dt-12`, 노래는 `#song-01`~`#song-12`로 바로 엽니다.
외부 글꼴, CDN, 영상 삽입, 입력·저장 기능이 없습니다. 유튜브는 링크로만 엽니다.

## 슬라이드 PR을 병합할 때 할 일

이 폴더를 추가한 PR은 `scripts/public-files.json`에 `dt-media-guide/index.html`만 등록했습니다.
슬라이드 파일은 **각 슬라이드 PR에서 함께 등록**합니다. 등록하지 않으면 병합해도 공개되지 않습니다.

| 차시 | 슬라이드 PR에서 등록할 파일 |
|---|---|
| 1~6 | `lesson-packs/dt-01-06-lesson-slides-v2/dt-01/slides.html` ~ `dt-06/slides.html`, 그 슬라이드가 쓰는 이미지·CSS·JS |
| 7~12 | `lesson-packs/dt-07-12-lesson-slides-v2/dt-07/slides.html` ~ `dt-12/slides.html`, 그 슬라이드가 쓰는 이미지·CSS·JS |

슬라이드가 `main`에 들어가고 공개 목록에 등록된 다음, 출발판에서 스위치를 켭니다.

1. `lesson-roadmap/data/tools.js`의 `dtSlidePacks`에서 해당 묶음을 `true`로 바꿉니다.
2. `node --test lesson-roadmap/tests/roadmap.test.mjs`를 돌립니다. 파일이 없거나 공개 목록에 없으면 실패합니다.
3. 통과하면 카드의 `슬라이드 준비 중` 표시가 사라지고 `수업 슬라이드` 버튼이 생깁니다.

폴더 이름이 위 표와 다르면 `dtSlidePacks`의 이름도 실제 폴더에 맞게 고칩니다.

## 내용을 고칠 때

- 노래 링크를 바꾸면 유튜브 주소, 제목, 채널을 확인하고 `<span class="badge ok">링크 확인함</span>`을 붙입니다.
  확인하지 못했으면 링크 대신 `<span class="badge wait">교사 링크 확인 대기</span>`만 둡니다.
- 노래와 질문은 `lesson-roadmap/data/tools.js`의 `dtLessons`에도 있습니다. 두 곳을 같이 고칩니다.
- 1~6차시 제목·노래·영화/다큐 배정은 `lesson-packs/dt-01-06-lesson-slides-v2`(PR #337) 기준과 일치합니다.
- 7~12차시 제목·노래·영화/다큐 배정은 `lesson-packs/dt-07-12-lesson-slides-v2`(PR #338) 기준과 일치합니다.
- 관람 등급은 `lesson-media-board/`의 값을 옮겼으며, 미확인 작품은 `등급 교사 확인 대기`로 둡니다. 상영 전에 영상물등급위원회에서 확인합니다.
- 도시 비교 링크는 `world-city-skyview/#city=도시id`, `korea-city-skyview/#r=시군구코드` 형식입니다.
