# 지리 출제실 파일 규격 v1

이 폴더를 정적 서버에서 열어 사용합니다. 빌드가 필요 없습니다. HTTPS 또는 localhost에서 최초 접속 후 서비스 워커 설치가 끝나면 같은 주소를 오프라인에서 다시 열 수 있습니다. file:// 직접 열기는 ES 모듈을 지원하지 않을 수 있습니다. 외부 출처 링크는 온라인 확인용입니다.

## 문항 가져오기

UTF-8 JSON 배열, items 배열이 있는 객체(세트 JSON 포함), 헤더가 있는 CSV 또는 TSV를 사용합니다. 한 번에 전부 검사한 뒤 **가져오기**를 눌러야 저장합니다. JSON 문법 오류는 줄 번호, 각 문항의 오류는 배열 내 순번(1부터), CSV 오류는 레코드 시작 줄 기준입니다. 가져오면 새 ID와 ‘가져온 기출’ 구분을 부여합니다. 세트 JSON을 가져오면 문항만 등록합니다. 파일을 변환할 때는 소유하거나 이용 권한이 있는 자료만 사용하고, 학생 정보는 제외하세요.

```json
[{"subject":"통합사회","topic":"사회 정의","standard":"[확인 필요] 분배 기준을 비교한다","type":"5지선다","level":"중","points":2,"prompt":"동일 금액을 모두에게 지급한 기준은?","choices":["균등","업적","필요","기여","경력"],"answer":"1","explanation":"개인 차이를 고려하지 않고 같은 양을 배분했다.","source":"창작"}]
```

```csv
subject,topic,type,prompt,choices,answer
통합사회,사회 정의,5지선다,동일 금액을 모두에게 지급한 기준은?,"[""균등"",""업적"",""필요"",""기여"",""경력""]",1
한국지리탐구,지역 조사,서술형,축척의 의미를 쓰시오.,[],지도상 거리와 실제 거리의 비
```

| 키 | 형식 |
|---|---|
| subject | 필수. 통합사회 / 한국지리탐구 / 세계시민과 지리 / 도시의 미래탐구 |
| prompt, answer | 필수. 발문은 __밑줄__ 및 **강조** 지원. 정답은 1~5 또는 서술형 모범 답안 |
| type, choices | 5지선다(기본) / 합답형 / 서술형. 객관식은 공백 없는 문자열 선지 5개의 배열. CSV 셀에서는 JSON 문자열로 직렬화 |
| topic, standard | 주제 및 성취기준 문자열. 내장 기준은 수업용 요약이며 전부 [확인 필요]. 공식 코드가 확인되면 원문과 함께 입력 |
| level, points | 하 / 중(기본) / 상, 양수 배점(기본 2) |
| media, material, image | 텍스트(기본) / 그래프 / 지도 / 표 / 사료 / 대화. 자료 문자열, 표는 헤더를 포함한 CSV/TSV. 이미지는 data:image/png;base64, 형식 한 장 |
| view, intent, rubric, trap, explanation | 보기(ㄱ~ㄹ 줄바꿈), 출제 의도, 상·중·하 기준, 오답 포인트, 해설 문자열 |
| year, source, tags | 연도, 출처, 태그 문자열. 통계는 기관·지표·단위·기간·라이선스 기록 |

쉼표·줄바꿈을 포함한 CSV 셀은 큰따옴표로 감싸고 내부 큰따옴표는 두 번 씁니다. 수식 실행 방지를 위해 CSV 내보내기는 =, +, -, @로 시작하는 값 앞에 작은따옴표를 붙입니다. 원문 보존은 JSON을 권장합니다.

## 기기 저장과 복원

문항과 편집 초안, 현재 세트, 테마는 IndexedDB에 저장됩니다. 같은 출처의 다른 앱과 저장 영역을 공유할 수 있으므로 민감한 원문은 전용 로컬 서버에서 사용하세요. 사이트 데이터를 삭제하면 사라집니다. 전체 백업 JSON은 version 1, items(문항 배열), set([{id, points}]), name, subject, purpose, draft, dark를 포함합니다. 복원 시 기존 내용을 교체합니다. 그래프 설정과 주석 레이어는 탭 이동 동안만 유지되므로 PNG를 저장하거나 문항에 삽입하세요. 직접 내보낸 파일과 클립보드는 사용자가 관리합니다.

## 통계와 검증

한국 총인구 예시는 [World Bank WDI SP.POP.TOTL](https://data.worldbank.org/indicator/SP.POP.TOTL?locations=KR) 한국 2019~2021년, 명, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [재배포 CSV](https://github.com/datasets/population/blob/main/data/population.csv) KOR 행에서 발췌했습니다. 나머지 내장 그래프와 수업용 상황은 가상입니다.

이 폴더에서 Node 24로 `node --test tests/unit.mjs`를 실행합니다. 브라우저 검증은 `python -m http.server 8080 --bind 127.0.0.1` 실행 후 별도 터미널에서 Playwright와 Chromium을 준비하고 `CHROME=/usr/bin/chromium node tests/browser.cjs`를 실행합니다. Playwright 기본 브라우저를 쓰면 CHROME은 생략합니다.
