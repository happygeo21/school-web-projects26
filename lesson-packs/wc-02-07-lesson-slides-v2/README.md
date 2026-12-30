# 세계시민과 지리 02~07차시 수업 슬라이드 v2

전자칠판용 HTML 슬라이드 6개와 입구 메뉴입니다. 파일마다 단독으로 열립니다.

## 구성

| 파일 | 내용 | 장 수 |
|---|---|---|
| `index.html` | 6차시 입구 메뉴 | - |
| `wc-02/slides.html` | 02차시 세계화 속 지역의 생존 전략 [12세지01-01] | 20 |
| `wc-03/slides.html` | 03차시 내 선택은 세계와 어떻게 연결될까? [12세지01-01] | 18 |
| `wc-04/slides.html` | 04차시 지역은 누가 나누는가? [12세지01-02] | 18 |
| `wc-05/slides.html` | 05차시 국가들이 팀을 만드는 이유 [12세지01-02] | 19 |
| `wc-06/slides.html` | 06차시 함께할까, 따로 갈까? [12세지01-02] | 19 |
| `wc-07/slides.html` | 07차시 좋은 세계지도는 하나일까? [12세지01-03] | 21 |

각 차시는 도입 5분, 핵심 20분, 활동 12분, 정리·확인 8분 순서입니다.

## 여는 방법과 조작

파일을 브라우저로 열면 바로 시작합니다. 설치나 로그인은 필요 없습니다.

| 조작 | 동작 |
|---|---|
| `Space` `→` `PageDown` | 다음 단계 또는 다음 장 |
| `←` `PageUp` `Shift+Space` | 이전 |
| `Home` `End` | 처음, 끝 |
| `f` 또는 오른쪽 아래 단추 | 전체 화면 |
| `설명` 단추 | 화면에서 줄인 설명·안내를 옆 창으로 보기(`Esc`로 닫기) |
| 좌우로 밀기 | 이전, 다음 |

- 빈칸·문항 풀이·뒤집는 카드는 화면의 단추를 직접 눌러야 열립니다. 다른 장에 다녀오면 다시 가려집니다.
- 활동 타이머(12분, 3단계)는 다른 장으로 옮겨도 계속 갑니다.
- 세로 화면에서는 그림 아래에 같은 내용이 큰 글자로 나옵니다.

## 02~07차시 공통 기능(2026-12-30)

07차시에서 먼저 시범으로 넣은 기능을 02~06차시에도 넣어, 지금은 02~07차시가 함께 씁니다. 기존 장의 글·통계·사진·라이선스는 바꾸지 않았습니다.

- **위도 왜곡 실험기(`#lab`, 07차시는 21장 가운데 12번째, STEP 6 뒤)**: 위도 슬라이더(0°~75°)나 지역 단추(적도 0°, 한국 37°, 그린란드 72°)를 움직이면 메르카토르 도법의 넓이(1/cos²φ)와 길이(1/cosφ) 배수, 원의 크기가 함께 바뀝니다. 이퀄 어스의 넓이는 어느 위도에서나 1.00×입니다. 다른 장에 다녀오면 0°로 돌아갑니다.
- 이 배수는 지구를 둥근 공으로 보고 그 위도의 아주 작은 땅을 적도와 견준 **수업용 모형**입니다. 그린란드처럼 여러 위도에 걸친 넓은 땅 전체의 배수와는 다릅니다. 이퀄 어스는 넓이 비율만 지키며 모양과 길이는 위치에 따라 달라집니다.
- **간이 판서와 수업 대본**: 필기는 장마다 따로 남고 화면 메모리에만 있습니다. 저장하거나 보내지 않으며 새로 열면 사라집니다. 세로 화면에서는 위쪽 그림에만 그려집니다. 대본은 전자칠판에 띄우면 학생에게도 보이므로 빈칸·문항의 답은 적지 않았습니다.

| 조작 | 동작 |
|---|---|
| `펜` 단추 또는 `P` | 펜 켜기, 끄기 |
| `H` `L` | 형광펜, 레이저 켜기, 끄기 |
| `E` | 지금 장의 필기 모두 지우기 |
| `대본` 단추 또는 `N` | 대본 열기, 닫기(장을 넘기면 그 장 대본으로 바뀜) |
| `Esc` | 대본, 설명, 판서 순서로 하나씩 닫기 |

펜을 켠 채로도 이전·다음, 슬라이더, 화면 단추를 그대로 누를 수 있습니다.

## 02~06차시 확장(2026-12-30): 실험기 · 간이 판서 · 수업 대본

07차시에서 먼저 만든 기능을 02~06차시에도 넣어 02~07차시 공통 기능이 되었습니다. 차시마다 실험 장(`#lab`)을 한 장씩 더했고, 기존 장의 글·통계·사진·라이선스는 그대로입니다.

모든 실험기는 `(모형 · 실제 관측값 아님)`입니다. 아래 값은 수업용으로 정한 것이며 통계가 아닙니다.

| 차시 | 실험기(위치) | 움직이는 값 | 정한 값 `[교사 대조 필요]` |
|---|---|---|---|
| 02 | 똑같이 다르게(9번째 장) | 지역에 맞춰 바꾸는 정도, 지역마다 입맛이 다른 정도 | 손님 100명, 판매가 10코인, 만드는 값 5~8코인, 입맛에 맞지 않아 줄어드는 비율 0.7 |
| 03 | 마음과 버스(10번째 장) | 버스를 타 볼 마음이 있는 사람, 하루에 오는 버스 | 마을 100명, 버스 한 번에 3명씩 더 탈 수 있음, 버스를 탄 사람의 이산화탄소는 차의 4분의 1 |
| 04 | 지역 나누기(11번째 장) | 나누는 방법(위치·말·모임), 흐른 햇수, 살펴볼 나라 | 가상의 아홉 나라와 말·모임, 바뀌는 해(5·10·20·25년째) |
| 05 | 관세 벽(11번째 장) | 팀 안 B국 관세, 팀 밖 C국 관세 | 본래 값 B국 100코인·C국 80코인, 처음 관세 30%. 팀 안 관세는 팀 밖보다 높아지지 않음 |
| 06 | 함께 내는 몫(9번째 장) | 함께 내는 몫, 우리 동아리가 번 돈 | 다른 동아리 80·60·40코인, 강당 대관료 60코인. 돈만 셈하며 역사·문화·정치는 넣지 않음 |

- 셈하는 방법은 실험 장의 `설명` 단추에 적었습니다. 다른 장에 다녀오면 처음 값으로 돌아갑니다.
- 판서와 대본의 조작은 07차시와 같습니다. 단축키는 자판 자리로 읽으므로 한글 입력 상태에서도 됩니다. 펜을 켜면 그림 위의 손짓은 장을 넘기지 않습니다.
- 필기와 실험 값은 화면 메모리에만 있고 저장하거나 보내지 않습니다. 대본에는 빈칸·확인 문항의 답을 적지 않았습니다.
- 인쇄하면 지금 장이 A4 가로 한 쪽에 맞춰지고 필기도 함께 나옵니다. 판서 도구와 대본은 나오지 않습니다.

## 오프라인 원칙

그림·스크립트는 밖에서 불러오지 않습니다. 글꼴(Do Hyeon, IBM Plex Sans KR)만 인터넷이 될 때 Google Fonts에서 불러오며, 안 되면 기기의 기본 글꼴로 바뀌고 수업은 그대로 됩니다. 그림과 지도는 파일 안의 SVG이고, 실제 사진도 파일 안에 넣어 인터넷 없이 보입니다. 04·05·07차시 지도의 해안선과 경계는 Natural Earth(퍼블릭 도메인)를 단순화했습니다. 문화권·경제 블록 지도는 나라 단위로 단순하게 칠한 수업용 도식입니다.

05차시 경제 블록 지도에 넣은 동티모르(ASEAN)·볼리비아(MERCOSUR) 표기는 교과서 지도와 대조가 필요한 참고 사항입니다.

## 외부 링크(선택 자료)

눌렀을 때만 새 창으로 열리며, 열지 않아도 수업이 됩니다.

| 차시 | 노래 | 그 밖의 링크 |
|---|---|---|
| 02 | [이날치 「범 내려온다」](https://www.youtube.com/watch?v=3P1CnWI62Ik) (한국관광공사 영상) | [같은 주문, 두 마을](https://happygeo21.github.io/school-web-projects26/wcgeo-intro/app.html?id=01-01) |
| 03 | [윤하 「별의 조각」](https://www.youtube.com/watch?v=CWTwiE15pdY) | - |
| 04 | [윤하 「사건의 지평선」](https://www.youtube.com/watch?v=BBdC1rl5sKY) | - |
| 05 | [이적 「같이 걸을까」](https://www.youtube.com/watch?v=VLSNNBJK1qY) (KBS 방송 무대) | [어느 쪽이 더 복잡할까](https://happygeo21.github.io/school-web-projects26/wcgeo-intro/app.html?id=01-02) |
| 06 | [AKMU 「어떻게 이별까지 사랑하겠어, 널 사랑하는 거지」](https://www.youtube.com/watch?v=m3DZsBw5bnE) | - |
| 07 | [장기하와 얼굴들 「그건 니 생각이고」](https://www.youtube.com/watch?v=bCMTgsFnc30) | [쉼터를 어디에 지을까](https://happygeo21.github.io/school-web-projects26/wcgeo-intro/app.html?id=01-03), [USGS The National Map](https://apps.nationalmap.gov/viewer/), [OSM Map Compare](https://tools.geofabrik.de/mc/) |

USGS와 OSM 지도는 링크·시연 전용이며 슬라이드가 자동으로 불러오지 않습니다. USGS The National Map은 Public Domain, OSM은 데이터 ODbL·타일 CC BY-SA입니다.

## 실제 사진과 최신 자료(2026-12-29 추가)

각 차시 핵심 부분에 `실제 사진` 한 장과 `최신 자료·영상` 한 장을 더했습니다. 사진은 위키미디어 공용에서 받아 크기를 줄여 파일 안에 넣었고, 작가·라이선스는 사진 아래에도 적었습니다.

| 차시 | 사진 | 작가·연도 | 라이선스 |
|---|---|---|---|
| 02 | [전라남도 보성. 산비탈을 따라 차나무가 줄지어 있어요](https://commons.wikimedia.org/wiki/File:Boseong_-_Boseong3018.jpg) | lumoplank, 2025년 이전 | CC0 |
| 02 | [인도 다르질링. 안개 낀 가파른 비탈의 차밭이에요](https://commons.wikimedia.org/wiki/File:Darjeeling_Tea_Plantation,_India.jpg) | Marc Shandro, 2004 | CC BY 2.0 |
| 03 | [지역. 서울시가 만든 공공자전거 대여소예요](https://commons.wikimedia.org/wiki/File:Bicycle-sharing_station_in_Seoul_1.jpg) | Sarang, 2018 | 퍼블릭 도메인 |
| 03 | [세계. 브라질 벨렝에 모인 각 나라 대표들이에요](https://commons.wikimedia.org/wiki/File:07.11.2025_%E2%80%93_Fotografia_oficial_da_C%C3%BApula_do_Clima_%28COP30%29_%2854907903518%29.jpg) | Lula Oficial(Ricardo Stuckert), 2025 | CC BY-SA 4.0 |
| 04 | [1984년 베를린. 장벽과 빈 땅이 동과 서를 갈랐어요](https://commons.wikimedia.org/wiki/File:East_Berlin_Death_Strip_seen_from_Axel_Springer_Building_1984.jpg) | George Garrigues, 1984 | CC BY-SA 3.0 |
| 04 | [2020년 브뤼셀. 유럽 연합(EU) 집행위원회 건물이에요](https://commons.wikimedia.org/wiki/File:Berlaymont_building_%28DSCF7542-DSCF7548%29.jpg) | Benoit Brummer, 2020 | CC BY 4.0 |
| 05 | [미국과 멕시코의 국경. 차들이 길게 줄을 섰어요](https://commons.wikimedia.org/wiki/File:SanYsidroBorderCrossingByPhilKonstantin.jpg) | Phil Konstantin, 2011 | CC BY-SA 3.0 |
| 05 | [스페인 공항. 유럽 밖 여행객의 등록 기계예요](https://commons.wikimedia.org/wiki/File:At_Valencia_2025_394_-_EES_kiosks.jpg) | Mike Peel (www.mikepeel.net), 2025 | CC BY-SA 4.0 |
| 06 | [영국 스코틀랜드. 독립을 바라는 행진이에요](https://commons.wikimedia.org/wiki/File:Scotland_Independence_March,_28_March_2026_%2823%29.jpg) | Lucas Kendall, 2026.3.28. | CC BY-SA 4.0 |
| 06 | [에스파냐 카탈루냐. 현수막은 ‘자유’란 뜻](https://commons.wikimedia.org/wiki/File:Catalan_Nationalist_Symbols_on_display_in_Girona.jpg) | Sgroey, 2023 | CC BY-SA 4.0 |
| 07 | [1861년 대동여지도. 산과 물길을 골라 담았어요](https://commons.wikimedia.org/wiki/File:Daedongyeojido_%28Gyujanggak%29_18-05.jpg) | 김정호, 규장각 소장본 | 퍼블릭 도메인 |
| 07 | [오늘날 지도 앱. 카메라를 메고 거리를 찍어요](https://commons.wikimedia.org/wiki/File:Google_Street_View_at_ALMA_AOS.jpg) | ALMA (ESO/NAOJ/NRAO), 2014 | CC BY 4.0 |

| 차시 | 최신 자료(기준 시점·출처) | 영상 |
|---|---|---|
| 02 | [국립농산물품질관리원 보도자료(2026.3.2.), 2026.2.27. 기준](https://www.korea.kr/briefing/pressReleaseView.do?newsId=156746770) | [곡우 앞두고 첫 녹차 수확](https://www.youtube.com/watch?v=DRK00-lC3oc) (KBS 뉴스 · 2025.4.17.) |
| 03 | [기후에너지환경부 등 합동 보도자료(2025.11.11.)](https://www.korea.kr/briefing/pressReleaseView.do?newsId=156727601) | [‘기후소송’ 헌재 결정 의미는?](https://www.youtube.com/watch?v=RLqNo3-sZvY) (KBS 한눈에 이슈 · 2024.8.30.) |
| 04 | [유럽연합 통계청(Eurostat), 2026.7.10. 발표](https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20260710-3) | [‘브렉시트’ 선택 10년](https://www.youtube.com/watch?v=XMhw0TSJ68I) (SBS Biz 뉴스) |
| 05 | [산업통상부 보도자료(2026.3.5.)](https://www.korea.kr/briefing/pressReleaseView.do?newsId=156747404) | [EU–남미공동시장 FTA에 성난 유럽 농심](https://www.youtube.com/watch?v=fqif04yz5f4) (KBS 세계는지금 · 2026.5.23. 방송) |
| 06 | [앨버타주 선거관리위원회(Elections Alberta), 2026.10.19. 주민투표 공식 결과](https://www.elections.ab.ca/elections/referendum/referendum-results/) | [앨버타, 캐나다에 남기로](https://www.youtube.com/watch?v=58hHeBv2Xb0) (KBS 뉴스 · 2026.10.20.) |
| 07 | [국토교통부(2026.2.27.)·산업통상부(2026.11.13.) 보도자료](https://www.korea.kr/briefing/pressReleaseView.do?newsId=156789175) | [구글, 국내 ‘길 안내’ 길 열렸다](https://www.youtube.com/watch?v=ir0DJObffw0) (KBS 한눈에 이슈 · 2026.2.28.) |

영상은 유튜브 공식 조회(oEmbed)로 공개 상태와 채널까지 확인했습니다. 실제 재생은 확인하지 못했으므로 수업 전에 한 번 눌러 보세요.

## 출처와 계승

- 내용: 2027학년도 「세계시민과 지리」 45분 지도안 02~07차시
- 화면 구조와 조작 방식: 01차시 슬라이드 v2(PR #174)
