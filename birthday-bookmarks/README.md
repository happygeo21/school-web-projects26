# 너의 날, 한 장의 책갈피 · GPT v1

GPT v1은 2026-12-09에 제작한 초기판과 그 후속 개선을 묶은 운영 계열입니다. 현재 공개판은 PR #89~#92의 기능을 포함합니다.

- [GPT v1 실행](https://happygeo21.github.io/school-web-projects26/birthday-bookmarks/) · `birthday-bookmarks/`
- [피클 v1 실행](https://happygeo21.github.io/school-web-projects26/birthday-bookmark/) · `birthday-bookmark/` · [PR #93](https://github.com/happygeo21/school-web-projects26/pull/93)
- 제작 참고 사례는 [생일 문장 인쇄소](https://birthday-bookmarks.choisdevil.chatgpt.site/)입니다.

## 제작 이력

| 단계 | 구현과 검증 |
| --- | --- |
| 초기 ChatGPT Sites 시제품 | 문학 창작 문장과 지리 이야기 두 모드, 브라우저 Canvas 미리보기, 색상·짧은 문구, 50 × 125 mm PNG와 인쇄를 구현했습니다. |
| [#89](https://github.com/happygeo21/school-web-projects26/pull/89) 학교 허브 편입 | 작가 작품, 366일 역사 사건과 출처, 격려 문구, 54 × 86 mm 규격, 2027 담임 안내 링크를 추가했습니다. |
| [#90](https://github.com/happygeo21/school-web-projects26/pull/90) 주제 확장 | NASA 허블 생일 관측, 블로그 기준 탄생화, 오늘의 한 문장, 실제 지리 사례 12곳, 삽화와 기기 사진을 추가했습니다. |
| [#91](https://github.com/happygeo21/school-web-projects26/pull/91) 인쇄 확장 | 이퀄 어스, 사진 전체 배경, 혼합 규격 A4 1·2·3·6개 배치를 추가했습니다. |
| [#92](https://github.com/happygeo21/school-web-projects26/pull/92) 운영 개선 | 현행 제목, 담임 직접 입력, 사진 소·중·대, 허블 제목·출처 재배치, 지리 진입 시 지도 기본 표시를 적용했습니다. |

## 탄생화 표 기준

**네이버 블로그 「어썸의 탄생화」를 날짜·꽃 이름·꽃말의 기준으로 사용합니다.** [블로그 기준 게시물](https://blog.naver.com/lilylove0310/223063840076) · [노션 날짜별 정리표](https://app.notion.com/p/429abbdcebdc81bcb116d9276ac41f6a) · [GPT 데이터](flowers.js)

노션 정리표와 GPT의 데이터 행을 대조했습니다. 365개 날짜에 366개 항목이 있습니다. 2월 6일은 두 후보, 3월 6일은 미확인, 1월 30일은 원문 영문명이 없습니다. 2월 29일은 아르메리아·배려, 5월 18일은 옥슬립 앵초·첫사랑입니다. 10월 27일은 제목·발행일을 따르되 게시물 본문과 날짜가 다르다는 정리표 메모를 참고합니다.

꽃말 표와 사진의 출처는 따로 확인합니다. GPT는 블로그 원문 링크를 제공하며, 재사용 조건을 확인한 같은 꽃의 외부 사진은 해당 출처를 표시합니다. 기기 사진과 직접 쓴 글은 브라우저 내에서 처리합니다. 출처가 확인되지 않은 꽃이나 영문명은 임의로 채우지 않습니다.

## 피클 v1과 비교

| 항목 | GPT v1 | [피클 v1](../birthday-bookmark/README.md) |
| --- | --- | --- |
| 편집 | 문학·작가·지리·허블·탄생화·오늘의 한 문장, 역사·격려·담임 직접 입력 | 원조·맞춤형, 5종 스타일, 이름·해시태그·문구 편집, 크게 보기 |
| 이미지 | NASA 날짜별 관측 원본과 크레딧, 이퀄 어스, 꽃 사진 및 가져온 사진 | 자체 생성한 삽화·우주 테마 WebP 10종 |
| 출력 | 50 × 125 / 54 × 86 mm, PNG, A4 1·2·3·6개 혼합 인쇄 | 54 × 86 mm, 1080 × 1720 PNG, 투명 스타일과 QR |
| 탄생화 | 지정 블로그를 옮긴 노션 표와 일치 | PR #93 카탈로그는 별도 값. 통합 기준으로 사용하기 전에 교체와 검증 필요 |

통합할 때는 블로그 데이터를 한 곳에서 관리하고, 날짜별 실제 NASA 관측과 생성 우주 삽화를 화면에서 구별합니다. QR은 이름·별칭·해시태그·담임 문구가 없는 공유 주소를 기준으로 검토합니다. 기존 두 주소와 인쇄 규격 검증을 유지한 상태에서 통합 시안을 평가합니다.
