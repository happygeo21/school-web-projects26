/*
  행복해지리 허브의 링크 목록입니다. 첫 화면과 각 앱의 "다른 자료" 메뉴가 모두 이 파일을 읽습니다.
  자료를 더할 때는 아래 자료 목록에 한 묶음({ ... },)만 추가하세요. 자세한 방법: docs/hub/README.md

  탭      "교과" | "담임" | "업무" | "AI"
  묶음    탭 안에서 함께 보일 소제목
  이름    카드 제목
  설명    한두 문장
  주소    이 저장소 안 자료는 "폴더/" 처럼, 바깥 사이트는 "https://..." 로
  원작자  다른 분이 만든 자료에만 씁니다. 이름을 모르면 "확인 중"
  그림    이모지 하나
  제작    (선택) 클로드·듀엣이 새로 만든 자료 표시. 예: "클로드 듀엣 · 12.26 제작". 첫 화면의 모아보기(#claude)에도 나옵니다.
  더보기  (선택) 함께 열 수 있는 하위 링크. 펼침제목을 쓰면 접어서 보여 줍니다.
  메뉴    (선택) true 이면 각 앱의 "다른 자료" 메뉴에도 나옵니다.

  이 파일은 누구나 볼 수 있습니다. 학생 이름, 비공개 노션, 관리자 주소는 넣지 마세요.
*/
window.HAPPYGEO = {
  이름: "행복해지리",
  소개: "지리 수업과 학급, 학교 업무에 쓰는 자료를 한곳에 모았습니다.",

  자료: [
    /* ---------- 교과 ---------- */
    {
      탭: "교과", 묶음: "세계시민과 지리", 그림: "🌏", 메뉴: true,
      이름: "세계시민과 지리 수업 열기",
      설명: "수업을 여는 5~8분 실험 13가지입니다.",
      주소: "wcgeo-intro/"
    },
    {
      탭: "교과", 묶음: "세계시민과 지리", 그림: "👖",
      이름: "세계시민과 지리 수업 슬라이드",
      설명: "1차시 청바지 이야기부터 36차시 탐구 발표까지 차시별로 엽니다.",
      주소: "lesson-packs/wc-01-lesson-slide-v2/slides.html",
      펼침제목: "36차시 모두 보기",
      더보기: [
        { 이름: "01 청바지 하나에 담긴 세계", 주소: "lesson-packs/wc-01-lesson-slide-v2/slides.html" },
        { 이름: "02 세계화 속 지역의 생존 전략", 주소: "lesson-packs/wc-02-07-lesson-slides-v2/wc-02/slides.html" },
        { 이름: "03 내 선택은 세계와 어떻게 연결될까?", 주소: "lesson-packs/wc-02-07-lesson-slides-v2/wc-03/slides.html" },
        { 이름: "04 지역은 누가 나누는가?", 주소: "lesson-packs/wc-02-07-lesson-slides-v2/wc-04/slides.html" },
        { 이름: "05 국가들이 팀을 만드는 이유", 주소: "lesson-packs/wc-02-07-lesson-slides-v2/wc-05/slides.html" },
        { 이름: "06 함께할까, 따로 갈까?", 주소: "lesson-packs/wc-02-07-lesson-slides-v2/wc-06/slides.html" },
        { 이름: "07 좋은 세계지도는 하나일까?", 주소: "lesson-packs/wc-02-07-lesson-slides-v2/wc-07/slides.html" },
        { 이름: "08 위성사진으로 읽는 세계 도시", 주소: "lesson-packs/wc-08-13-lesson-slides-v2/wc-08/slides.html" },
        { 이름: "09 지도로 문제를 해결하는 세계시민", 주소: "lesson-packs/wc-08-13-lesson-slides-v2/wc-09/slides.html" },
        { 이름: "10 기후를 만드는 다섯 가지 요인", 주소: "lesson-packs/wc-08-13-lesson-slides-v2/wc-10/slides.html" },
        { 이름: "11 열대 기후의 다양성", 주소: "lesson-packs/wc-08-13-lesson-slides-v2/wc-11/slides.html" },
        { 이름: "12 온대 기후, 같은 온대 다른 생활", 주소: "lesson-packs/wc-08-13-lesson-slides-v2/wc-12/slides.html" },
        { 이름: "13 건조·냉대·한대·고산의 적응", 주소: "lesson-packs/wc-08-13-lesson-slides-v2/wc-13/slides.html" },
        { 이름: "14 지구의 판이 움직이면", 주소: "lesson-packs/wc-14-19-lesson-slides-v2/wc-14/slides.html" },
        { 이름: "15 관광 지형과 보존의 딜레마", 주소: "lesson-packs/wc-14-19-lesson-slides-v2/wc-15/slides.html" },
        { 이름: "16 세계 종교는 어떻게 퍼졌을까?", 주소: "lesson-packs/wc-14-19-lesson-slides-v2/wc-16/slides.html" },
        { 이름: "17 다른 신앙, 함께 살아가는 공간", 주소: "lesson-packs/wc-14-19-lesson-slides-v2/wc-17/slides.html" },
        { 이름: "18 음식과 축제로 보는 세계", 주소: "lesson-packs/wc-14-19-lesson-slides-v2/wc-18/slides.html" },
        { 이름: "19 사람들은 왜 모여 살까?", 주소: "lesson-packs/wc-14-19-lesson-slides-v2/wc-19/slides.html" },
        { 이름: "20 인구 피라미드가 알려주는 미래", 주소: "lesson-packs/wc-20-25-lesson-slides-v2/wc-20/slides.html" },
        { 이름: "21 사람의 이동이 지역을 바꾼다", 주소: "lesson-packs/wc-20-25-lesson-slides-v2/wc-21/slides.html" },
        { 이름: "22 쌀·밀·옥수수의 세계지도", 주소: "lesson-packs/wc-20-25-lesson-slides-v2/wc-22/slides.html" },
        { 이름: "23 식량이 있어도 굶주리는 이유", 주소: "lesson-packs/wc-20-25-lesson-slides-v2/wc-23/slides.html" },
        { 이름: "24 식량 안보를 위한 선택", 주소: "lesson-packs/wc-20-25-lesson-slides-v2/wc-24/slides.html" },
        { 이름: "25 테니스공의 지구 두 바퀴", 주소: "lesson-packs/wc-20-25-lesson-slides-v2/wc-25/slides.html" },
        { 이름: "26 같은 상품, 다른 몫", 주소: "lesson-packs/wc-26-31-lesson-slides-v2/wc-26/slides.html" },
        { 이름: "27 윤리적 소비와 국제 협력", 주소: "lesson-packs/wc-26-31-lesson-slides-v2/wc-27/slides.html" },
        { 이름: "28 에너지는 왜 국경을 넘을까?", 주소: "lesson-packs/wc-26-31-lesson-slides-v2/wc-28/slides.html" },
        { 이름: "29 에너지 드림팀을 스카우트하라", 주소: "lesson-packs/wc-26-31-lesson-slides-v2/wc-29/slides.html" },
        { 이름: "30 환경 문제는 어디서 생겨 어디로 갈까?", 주소: "lesson-packs/wc-26-31-lesson-slides-v2/wc-30/slides.html" },
        { 이름: "31 같은 강을 두고 왜 이해관계가 다를까?", 주소: "lesson-packs/wc-26-31-lesson-slides-v2/wc-31/slides.html" },
        { 이름: "32 평화를 말하는 데서 보호를 설계하는 데로", 주소: "lesson-packs/wc-32-36-lesson-slides-v2/wc-32/slides.html" },
        { 이름: "33 글로벌 지리 탐구 발표 1/4", 주소: "lesson-packs/wc-32-36-lesson-slides-v2/wc-33/slides.html" },
        { 이름: "34 글로벌 지리 탐구 발표 2/4", 주소: "lesson-packs/wc-32-36-lesson-slides-v2/wc-34/slides.html" },
        { 이름: "35 글로벌 지리 탐구 발표 3/4", 주소: "lesson-packs/wc-32-36-lesson-slides-v2/wc-35/slides.html" },
        { 이름: "36 글로벌 지리 탐구 발표 4/4", 주소: "lesson-packs/wc-32-36-lesson-slides-v2/wc-36/slides.html" }
      ]
    },
    {
      탭: "교과", 묶음: "한국지리 탐구", 그림: "⛰️", 메뉴: true,
      이름: "한국지리 탐구 수업 열기",
      설명: "수업을 여는 짧은 실험 15가지입니다.",
      주소: "hjgeo-intro/"
    },
    {
      탭: "교과", 묶음: "한국지리 탐구", 그림: "🌾",
      이름: "한국지리 탐구 수업 슬라이드",
      설명: "1~9차시와 28~36차시, 이론 수업 18개를 차시별로 엽니다.",
      주소: "lesson-packs/hj-01-06-lesson-slides-v2/hj-01/slides.html",
      펼침제목: "18차시 모두 보기",
      더보기: [
        { 이름: "01 지리적 질문을 던지는 사람 + OT", 주소: "lesson-packs/hj-01-06-lesson-slides-v2/hj-01/slides.html" },
        { 이름: "02 나의 질문을 연구 계획으로 바꾸기", 주소: "lesson-packs/hj-01-06-lesson-slides-v2/hj-02/slides.html" },
        { 이름: "03 숫자는 어디에서 오는가?", 주소: "lesson-packs/hj-01-06-lesson-slides-v2/hj-03/slides.html" },
        { 이름: "04 같은 숫자, 다른 지도", 주소: "lesson-packs/hj-01-06-lesson-slides-v2/hj-04/slides.html" },
        { 이름: "05 급식 한 끼의 지리", 주소: "lesson-packs/hj-01-06-lesson-slides-v2/hj-05/slides.html" },
        { 이름: "06 착한 식탁은 가능할까?", 주소: "lesson-packs/hj-01-06-lesson-slides-v2/hj-06/slides.html" },
        { 이름: "07 SNS가 장소를 바꾸는 순간", 주소: "lesson-packs/hj-07-09-28-30-lesson-slides-v2/hj-07/slides.html" },
        { 이름: "08 시간으로 읽는 우리 국토", 주소: "lesson-packs/hj-07-09-28-30-lesson-slides-v2/hj-08/slides.html" },
        { 이름: "09 공유 모빌리티, 모두의 이동인가?", 주소: "lesson-packs/hj-07-09-28-30-lesson-slides-v2/hj-09/slides.html" },
        { 이름: "28 인구가 줄어도 같은 방식으로 줄지는 않는다", 주소: "lesson-packs/hj-07-09-28-30-lesson-slides-v2/hj-28/slides.html" },
        { 이름: "29 쌀을 덜 먹는 시대의 농촌", 주소: "lesson-packs/hj-07-09-28-30-lesson-slides-v2/hj-29/slides.html" },
        { 이름: "30 공장 하나가 지역을 바꿀까?", 주소: "lesson-packs/hj-07-09-28-30-lesson-slides-v2/hj-30/slides.html" },
        { 이름: "31 왜 수도권으로 모일까?", 주소: "lesson-packs/hj-31-36-lesson-slides-v2/hj-31/slides.html" },
        { 이름: "32 보전할 국토, 개발할 국토", 주소: "lesson-packs/hj-31-36-lesson-slides-v2/hj-32/slides.html" },
        { 이름: "33 비가 많이 오면 반드시 재해일까?", 주소: "lesson-packs/hj-31-36-lesson-slides-v2/hj-33/slides.html" },
        { 이름: "34 전기는 어디에서 오는가?", 주소: "lesson-packs/hj-31-36-lesson-slides-v2/hj-34/slides.html" },
        { 이름: "35 가깝고도 먼 국토의 공간", 주소: "lesson-packs/hj-31-36-lesson-slides-v2/hj-35/slides.html" },
        { 이름: "36 경계는 벽인가, 만남의 장소인가?", 주소: "lesson-packs/hj-31-36-lesson-slides-v2/hj-36/slides.html" }
      ]
    },
    {
      탭: "교과", 묶음: "한국지리 탐구", 그림: "🗺️", 메뉴: true,
      이름: "e-GIS 10차시",
      설명: "통계를 지도로 만들고 보고서와 발표로 마무리하는 수업입니다.",
      주소: "egis-student-guide/10-lessons.html",
      더보기: [
        { 이름: "첫 10분", 주소: "egis-student-guide/beginner.html" },
        { 이름: "탐구 길라잡이", 주소: "egis-student-guide/" },
        { 이름: "결과물·발표 가이드", 주소: "egis-student-guide/result-guide.html" },
        { 이름: "2027 수행평가 안내", 주소: "egis-student-guide/assessment-2027.html" }
      ]
    },
    {
      탭: "교과", 묶음: "한국지리 탐구", 그림: "📊", 메뉴: true,
      이름: "KOSIS → e-GIS 변환 스튜디오",
      설명: "KOSIS 통계표를 e-GIS 지도에 넣을 표로 바꿉니다.",
      주소: "kosis-egis/",
      더보기: [
        { 이름: "간편 변환기", 주소: "kosis-egis/easy.html" },
        { 이름: "고령인구비율 첫 지도", 주소: "kosis-egis/aging-practice.html" }
      ]
    },
    {
      탭: "교과", 묶음: "위성 지도", 그림: "🛰️", 메뉴: true,
      이름: "하늘에서 읽는 지리",
      설명: "세계·한국 지도와 세 과목의 성취기준별 두 도시 비교 탐구 40개입니다.",
      주소: "skyview/",
      더보기: [
        { 이름: "두 도시 탐구", 주소: "skyview/compare.html" },
        { 이름: "세계편", 주소: "world-city-skyview/" },
        { 이름: "한국편", 주소: "korea-city-skyview/" }
      ]
    },
    {
      탭: "교과", 묶음: "위성 지도", 그림: "🦒", 메뉴: true,
      이름: "아프리카 7개국 25일 지도",
      설명: "날짜별 이동 경로와 명소를 위성 지도에서 따라갑니다.",
      주소: "africa-3d-map/"
    },
    {
      탭: "교과", 묶음: "기후와 지형", 그림: "🌬️",
      이름: "대기대순환 시뮬레이터", 원작자: "김용현(양정고) · 비그늘",
      설명: "기압대와 바람, 계절 변화를 도는 지구 위에서 봅니다.",
      주소: "https://gcs.bgnl.kr/"
    },
    {
      탭: "교과", 묶음: "기후와 지형", 그림: "🏜️",
      이름: "쾨펜 기후 구분 지도", 원작자: "김한솔(한백고)",
      설명: "지도에서 누른 곳의 쾨펜 기후와 월별 기온·강수 그래프를 함께 봅니다.",
      주소: "https://koppen-climate-lab.pages.dev/"
    },
    {
      탭: "교과", 묶음: "기후와 지형", 그림: "🌋",
      이름: "지형 형성 실험실", 원작자: "비그늘",
      설명: "하천·해안·산지·카르스트·화산 지형이 만들어지는 과정을 장면별로 봅니다.",
      주소: "https://topolab.bgnl.kr/"
    },
    {
      탭: "교과", 묶음: "기후와 지형", 그림: "🏔️",
      이름: "어나더 지오엑스: 세계의 지형", 원작자: "이왕혁(이솔고)",
      설명: "건조·빙하·하천·해안·화산·카르스트 지형을 정리하고 퀴즈로 확인합니다.",
      주소: "https://wanyeok96-web.github.io/world-landform-study/"
    },
    {
      탭: "교과", 묶음: "기후와 지형", 그림: "🌧️",
      이름: "세계시민과 지리: 기후 완벽 정복", 원작자: "양정여고",
      설명: "도시를 고르면 기후 그래프와 경관, 핵심어, OX 퀴즈가 나옵니다.",
      주소: "https://wclimate.leehouse02.workers.dev/"
    },
    {
      탭: "교과", 묶음: "통계와 국가 지도", 그림: "📈",
      이름: "KOSIS 통계놀이터", 원작자: "국가데이터처",
      설명: "국가통계를 배우는 교육용 누리집입니다.",
      주소: "https://kosis.kr/edu/index/index.do?sso=ok"
    },
    {
      탭: "교과", 묶음: "통계와 국가 지도", 그림: "📖",
      이름: "대한민국 국가지도집", 원작자: "국토지리정보원",
      설명: "우리나라의 자연과 사회를 담은 국가 공식 지도집입니다.",
      주소: "https://nationalatlas.ngii.go.kr/"
    },
    {
      탭: "교과", 묶음: "통계와 국가 지도", 그림: "🗺️",
      이름: "행정구역 지도 추출기", 원작자: "worlyung",
      설명: "시도·시군구·읍면동 지도를 골라 통계로 칠하고 그림이나 PPT로 저장합니다.",
      주소: "https://worlyung.github.io/krmap/"
    },
    {
      탭: "교과", 묶음: "수업 도입과 영상", 그림: "🌊",
      이름: "지리 모션 영상과 지도 범례 탐정",
      설명: "소리 없이 자막으로 보는 40초 안팎 영상 6편과 지도 오류 찾기 게임입니다.",
      제작: "클로드 코드 · 12.25 공개",
      주소: "geo-motion-lab/",
      펼침제목: "영상과 게임 모두 보기",
      더보기: [
        { 이름: "인구 피라미드 변신", 주소: "geo-motion-lab/videos/wc-03-01_population-pyramid.html" },
        { 이름: "탄소 발자국 흐름", 주소: "geo-motion-lab/videos/wc-04-02_carbon-footprint.html" },
        { 이름: "원료에서 매장까지, 국제 분업", 주소: "geo-motion-lab/videos/wc-03-03_trade-division.html" },
        { 이름: "지형 형성 타임랩스", 주소: "geo-motion-lab/videos/hj-04-02_landform-timelapse.html" },
        { 이름: "줄어드는 마을의 시간표", 주소: "geo-motion-lab/videos/hj-03-04_population-decline.html" },
        { 이름: "영해·EEZ·DMZ 겹쳐 보기", 주소: "geo-motion-lab/videos/hj-05-02_maritime-zones.html" },
        { 이름: "게임: 지도 범례 탐정", 주소: "geo-motion-lab/game-legend-detective.html" },
        { 이름: "인쇄용 A4 요약 시트", 주소: "geo-motion-lab/print-sheet.html" }
      ]
    },
    {
      탭: "교과", 묶음: "수업 도입과 영상", 그림: "🏆",
      이름: "지리 미니게임 3종",
      설명: "스피드 O/X, 지도 오류 찾기, 개념 카드입니다. 교사 검토 전 문항이라 연습용으로만 씁니다.",
      제작: "클로드 코드 · 12.25 공개",
      주소: "geo-games/",
      더보기: [
        { 이름: "스피드 O/X", 주소: "geo-games/speed-ox.html" },
        { 이름: "지도 오류 찾기", 주소: "geo-games/map-error-10.html" },
        { 이름: "개념 카드", 주소: "geo-games/cards-12.html" }
      ]
    },
    {
      탭: "교과", 묶음: "수업 도입과 영상", 그림: "🎬", 메뉴: true,
      이름: "수업 영화관",
      설명: "영화·드라마·다큐를 과목과 단원별로 고르고 수업 질문까지 봅니다.",
      주소: "https://claude.ai/artifact/X3sqnwUmm11MxE9Az6R5DW"
    },
    {
      탭: "교과", 묶음: "수업 도입과 영상", 그림: "🎧", 메뉴: true,
      이름: "수업 플레이리스트",
      설명: "차시별로 어울리는 노래와 수업 질문을 모았습니다.",
      주소: "https://claude.ai/artifact/CaHLugdyNhcj8A25QDzKML"
    },
    {
      탭: "교과", 묶음: "수업 도입과 영상", 그림: "👀", 메뉴: true,
      이름: "지리적 시선 테스트",
      설명: "18개 장면에서 끌리는 쪽을 고르면 2분 만에 나의 지리적 시선이 나옵니다.",
      주소: "geo-intro-test/"
    },
    {
      탭: "교과", 묶음: "수업 도입과 영상", 그림: "🎵", 메뉴: true,
      이름: "45분 수업 노래·영상 검색판",
      설명: "차시별 노래 50곡, 영화·드라마 56편, 다큐 137편을 찾아 공식 영상 링크로 엽니다. 유의 항목 25건은 카드에 표시하고, 교사 참고 전용 1편은 따로 뺐습니다.",
      주소: "lesson-media-board/"
    },
    {
      탭: "교과", 묶음: "수업 도입과 영상", 그림: "📝",
      이름: "차시별 3분 마무리 퀴즈 카드",
      설명: "54차시 OX 3문제와 한 줄 출구 질문을 전자칠판에 띄웁니다. 세계시민과 지리 33~36차시는 교사 확인이 필요합니다.",
      제작: "클로드 코드 · 12.26 제작",
      주소: "exit-quiz/"
    },
    {
      탭: "교과", 묶음: "학생 활동지", 그림: "🖨️",
      이름: "한국지리 탐구 31·35·36차시 활동지",
      설명: "도입 5~8분에 쓰는 A4 앞뒤 활동지입니다. 수치는 가상 자료이고 교과서 대조 전이라 연습·참고용으로만 씁니다.",
      제작: "클로드 코드 · 12.26 공개",
      주소: "lesson-packs/hj-print-31-35-36/31-03-04/student.html",
      펼침제목: "차시별 활동지와 정답 보기",
      더보기: [
        { 이름: "31 예산이 절반이면 우리 대안은 가능할까?", 주소: "lesson-packs/hj-print-31-35-36/31-03-04/student.html" },
        { 이름: "31 인쇄용 PDF", 주소: "lesson-packs/hj-print-31-35-36/31-03-04/student-A4.pdf" },
        { 이름: "31 교사용 (정답)", 주소: "lesson-packs/hj-print-31-35-36/31-03-04/teacher.html" },
        { 이름: "35 가장 가까운 곳부터 연결하면 될까?", 주소: "lesson-packs/hj-print-31-35-36/35-05-01/student.html" },
        { 이름: "35 인쇄용 PDF", 주소: "lesson-packs/hj-print-31-35-36/35-05-01/student-A4.pdf" },
        { 이름: "35 교사용 (정답)", 주소: "lesson-packs/hj-print-31-35-36/35-05-01/teacher.html" },
        { 이름: "36 경계는 벽인가, 열린 공간인가?", 주소: "lesson-packs/hj-print-31-35-36/36-05-02/student.html" },
        { 이름: "36 인쇄용 PDF", 주소: "lesson-packs/hj-print-31-35-36/36-05-02/student-A4.pdf" },
        { 이름: "36 교사용 (정답)", 주소: "lesson-packs/hj-print-31-35-36/36-05-02/teacher.html" }
      ]
    },
    {
      탭: "교과", 묶음: "학생 활동지", 그림: "📊",
      이름: "수업용 도식 6장",
      설명: "기후 요인, 인구 피라미드, 상품사슬, 산업 구조, 재해, 전력을 한 장씩 그렸습니다. 수치는 가상 자료이고 교과서 대조 전입니다.",
      제작: "클로드 코드 · 12.26 공개",
      주소: "lesson-packs/svg-core-pilot-6/index.html"
    },
    {
      탭: "교과", 묶음: "학생 활동지", 그림: "📚",
      이름: "54차시 연습 문항 은행",
      설명: "차시마다 객관식과 서술형을 1문항씩 풀고 정답과 채점 기준을 펼쳐 봅니다. 관찰 키워드도 있습니다. 교사 검토 전이라 연습·참고용으로만 씁니다.",
      제작: "클로드 코드 · 12.26 제작",
      주소: "exam-setek-bank/"
    },
    {
      탭: "교과", 묶음: "학생 활동지", 그림: "📝",
      이름: "🤖 ChatGPT 초안 (2026-12-26) · 지리 학생 활동지 50차시",
      설명: "세계시민과 지리 32차시와 한국지리 탐구 18차시를 오늘의 노래·핵심 질문·모둠 토론·한 줄 소감 순서의 A4 활동지로 인쇄합니다. 교사용 정답은 화면에서만 보고 인쇄되지 않습니다.",
      주소: "lesson-worksheets-gpt/"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🧭", 메뉴: true,
      이름: "e-GIS", 원작자: "Yonghyun Kim",
      설명: "웹에서 통계 지도를 만드는 GIS입니다.",
      주소: "https://www.e-gis.kr/"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🎯",
      이름: "지오챌린지", 원작자: "비그늘",
      설명: "지도·국기·OX 문제를 연속으로 맞히는 게임입니다.",
      주소: "https://geochallenge.bgnl.kr/"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🏙️",
      이름: "URBAN TRAIL", 원작자: "이왕혁(이솔고)",
      설명: "세계 48개 도시를 지도에서 살펴보고 주사위 보드게임으로 돌아봅니다.",
      주소: "https://wanyeok96-web.github.io/urban-trail/"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🌱",
      이름: "80억 분의 1", 원작자: "진휘어스",
      설명: "무작위로 태어나 그 나라의 실제 통계 속에서 한 사람의 삶을 살아 봅니다. 12세 이상 교육용 화면이며 가난·전쟁·죽음이 나오니 먼저 해 보세요.",
      주소: "https://1in8b.life/ko/?edu=1"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🧩",
      이름: "지리는.나의", 원작자: "geoismy",
      설명: "지리 웹앱 모음과 지리 소식을 볼 수 있습니다.",
      주소: "https://geois.my/"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🧑‍🏫",
      이름: "지리 수업 웹앱 모음", 원작자: "남성우(한국삼육고)",
      설명: "지리 수업용 웹앱을 골라 설치 없이 바로 엽니다.",
      주소: "https://geo-class.pages.dev/"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "📍",
      이름: "태동쌤 지도핀", 원작자: "태동쌤(서태동)",
      설명: "백지도를 만드는 프로그램입니다. 제작자 블로그의 소개 글로 연결합니다.",
      주소: "https://blog.naver.com/coolstd/224448330020"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🛣️",
      이름: "Korea Road Show", 원작자: "확인 중",
      설명: "전국 도로 CCTV를 지도에서 봅니다.",
      주소: "https://www.k-road.asia/"
    },
    {
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🍚",
      이름: "거지맵", 원작자: "최성수",
      설명: "이용자가 제보한 가성비 식당 지도입니다. 생활 속 지도 사례로 봅니다.",
      주소: "https://xn--v69ak0xskm.com/"
    },

    /* ---------- 담임 ---------- */
    {
      탭: "담임", 묶음: "우리 반 운영", 그림: "🪑",
      이름: "학급경영실 (교사 편집용)",
      설명: "자리표를 뽑고 시간표, 청소구역, 1인 1역을 정해 A4로 인쇄합니다. 입력한 내용은 이 브라우저에만 저장됩니다.",
      제작: "클로드 코드 · 12.25 제작",
      주소: "classroom/"
    },
    {
      탭: "담임", 묶음: "우리 반 운영", 그림: "🗓️",
      이름: "첫 주 담임 스타터 허브",
      설명: "3월 첫 주 체크리스트, 임원선거, 1인 1역, 복붙 안내문을 한 화면에서 봅니다. 교사 확인 22곳이 표시된 초안입니다.",
      제작: "클로드 듀엣 · 12.26 제작",
      주소: "first-week-starter/",
      더보기: [
        { 이름: "학생용 화면 (QR 공유용)", 주소: "first-week-starter/student.html" }
      ]
    },
    {
      탭: "담임", 묶음: "우리 반 운영", 그림: "🗣️",
      이름: "🤖 ChatGPT 초안 (2026-12-26) · 학급 토론 카드 10선",
      설명: "아이스브레이킹 5장과 규칙 토론 5장을 크게 띄워 3·5·6분 타이머로 진행합니다. 규칙 토론의 합의 후보는 발표 뒤에 열어 봅니다.",
      주소: "homeroom-discussion-cards-gpt/"
    },
    {
      탭: "담임", 묶음: "우리 반 운영", 그림: "💬",
      이름: "🤖 ChatGPT 초안 (2026-12-26) · 학부모 소통 템플릿 18종",
      설명: "입학 첫 주 인사부터 시험·상담·출결·행사까지 상황별 학부모 안내 문안을 정중한 버전과 3줄 문자판으로 보여 줍니다. 빈칸은 한 번 입력하면 모두 바뀌고 저장·전송하지 않습니다.",
      주소: "homeroom-comm-templates-gpt/"
    },
    {
      탭: "담임", 묶음: "생일과 학급 마무리", 그림: "🔖", 메뉴: true,
      이름: "너의 날, 생일 책갈피",
      설명: "문학, 지리, 우주, 탄생화로 앞뒤 책갈피를 만들고 반 전체를 A4에 한 번에 인쇄합니다.",
      주소: "birthday-bookmark-studio/"
    },
    {
      탭: "담임", 묶음: "생일과 학급 마무리", 그림: "💌",
      이름: "생일 문장 인쇄소", 원작자: "확인 중",
      설명: "생일을 넣으면 그날의 작가와 작품 문장으로 책갈피를 만듭니다.",
      주소: "https://birthday-bookmarks.choisdevil.chatgpt.site/"
    },
    {
      탭: "담임", 묶음: "학교 안내", 그림: "🏫", 메뉴: true,
      이름: "화순고 3D 안내도",
      설명: "건물과 층, 교실 위치를 3D 모형으로 봅니다.",
      주소: "hwasun-school-3d/"
    },
    {
      탭: "담임", 묶음: "진학과 면접", 그림: "🔎",
      이름: "2028 대입 전형·성적산출 탐색기", 원작자: "고등학교 담임샘들의 시너지",
      설명: "2028학년도 대학별 전형과 학생부 성적 산출 방식을 찾아봅니다. 최종 모집요강과 함께 확인하세요.",
      주소: "https://geoguymin.github.io/University_Admissions_2028/"
    },
    {
      탭: "담임", 묶음: "진학과 면접", 그림: "🧮",
      이름: "수시입결 분석뷰어 2023–2026", 원작자: "김현석(남악고) · 기경민(동덕여고)",
      설명: "대학·전형·학과별 등급, 경쟁률, 추가합격을 네 해에 걸쳐 비교합니다.",
      주소: "https://thecozyforest.github.io/dochis-warehouse/susi-admissions-viewer-2023-2026/"
    },
    {
      탭: "담임", 묶음: "진학과 면접", 그림: "🗣️",
      이름: "면접온", 원작자: "확인 중",
      설명: "학생부로 면접 예상 문제를 만듭니다. 외부 AI로 전송되므로 학교 지침을 확인하고, 학생 이름과 학교는 지우세요.",
      주소: "https://lab.esquire0.workers.dev/"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "🎲",
      이름: "쌤킷", 원작자: "쌤공",
      설명: "롤링페이퍼 같은 학급활동 도구 모음입니다.",
      주소: "https://saemkit.ssemgong.com/"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "🧰",
      이름: "리천 교육 활동 도구함", 원작자: "리천",
      설명: "교육 활동에 쓰는 웹 도구 모음입니다.",
      주소: "https://redutool.richeon.kr/intro"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "🍦",
      이름: "아이스크림 툴킷", 원작자: "아이스크림미디어",
      설명: "교실에서 쓰는 수업 도구 모음입니다.",
      주소: "https://toolkit.i-scream.co.kr/"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "🎮",
      이름: "교실놀이터", 원작자: "교실놀이터",
      설명: "집중·기억·공간·논리를 다루는 짧은 교실 게임입니다. 별명과 점수가 저장될 수 있으니 실명은 쓰지 마세요.",
      주소: "https://noriter9.vercel.app/"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "📷",
      이름: "인생네컷 포토부스", 원작자: "Minty Lab",
      설명: "프레임과 문구를 고르고 네 장을 찍어 저장합니다. QR로 받으면 사진이 서버에 잠시 올라갑니다.",
      주소: "https://warm-peony-8.netlify.app/"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "🎒",
      이름: "수상한 체험학습 가이드북", 원작자: "확인 중",
      설명: "체험학습을 주제로 한 게임형 안내입니다.",
      주소: "https://safetravel2026.vercel.app/"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "🐯",
      이름: "호랭이 글쓰기", 원작자: "Minty Lab",
      설명: "한글 바른글씨 필사책을 만듭니다.",
      주소: "https://horeang.vercel.app/#home"
    },
    {
      탭: "담임", 묶음: "다른 분이 만든 학급 도구", 그림: "🌌",
      이름: "Cosmic Classroom", 원작자: "확인 중",
      설명: "우리 반 관계를 별자리처럼 봅니다. 학생 실명은 넣지 마세요.",
      주소: "https://app-omega-six-30.vercel.app/"
    },

    /* ---------- 업무 ---------- */
    {
      탭: "업무", 묶음: "문서와 행사", 그림: "📄", 메뉴: true,
      이름: "공문 만들기", 원작자: "한성준(이리고) · chrisryugj",
      설명: "초안을 기안문·보고서·회의록 같은 한글 문서로 바꿉니다.",
      주소: "tools/kordoc-simple/"
    },
    {
      탭: "업무", 묶음: "문서와 행사", 그림: "🗂️",
      이름: "덕쌤PDF 도구함", 원작자: "덕쌤",
      설명: "PDF를 합치고 나누고 개인정보를 가립니다. 파일은 내 기기 안에서만 처리됩니다.",
      주소: "https://pdf.deoks.kr/"
    },
    {
      탭: "업무", 묶음: "문서와 행사", 그림: "🖨️",
      이름: "안내서 만들기", 원작자: "기경민(동덕여고)",
      설명: "필요한 칸과 사진, QR을 골라 A4 안내문을 만듭니다. 입력한 내용은 이 브라우저에만 저장됩니다.",
      주소: "https://thecozyforest.github.io/dochis-warehouse/general-guide-maker/"
    },
    {
      탭: "업무", 묶음: "문서와 행사", 그림: "🎤",
      이름: "행사박사", 원작자: "Ahnbagsa",
      설명: "학교 행사의 사회 대본, 진행 순서, 음원을 함께 관리합니다.",
      주소: "https://ahnbagsa.github.io/event/"
    },
    {
      탭: "업무", 묶음: "문서와 행사", 그림: "🔗",
      이름: "숏.한국", 원작자: "박진환",
      설명: "긴 주소를 짧은 한글 주소로 바꿉니다.",
      주소: "https://xn--0p4b.xn--3e0b707e/dashboard"
    },
    {
      탭: "업무", 묶음: "회의와 연수", 그림: "🗓️",
      이름: "리천 업무(기획)협의회 도우미", 원작자: "리천",
      설명: "부서별 안건을 모아 회의 자료와 회의록을 만들고 일정까지 연결합니다.",
      주소: "https://plan.richeon.kr/"
    },
    {
      탭: "업무", 묶음: "회의와 연수", 그림: "📝",
      이름: "교직원 연수 등록부", 원작자: "곤쌤",
      설명: "연수 등록부 서명을 온라인으로 받습니다.",
      주소: "https://teachersign-school.pages.dev/"
    },
    {
      탭: "업무", 묶음: "AI로 자료 만들기", 그림: "🎨", 메뉴: true,
      이름: "AI 이미지 스타일 100",
      설명: "그림 스타일을 고르면 이미지 제작 문장을 만들어 줍니다.",
      주소: "image-style-library/"
    },
    {
      탭: "업무", 묶음: "AI로 자료 만들기", 그림: "🧵",
      이름: "한글 수선소", 원작자: "Minty Lab",
      설명: "AI가 그린 그림에서 틀린 한글만 골라 고칩니다.",
      주소: "https://hangul-repair.vercel.app/"
    },
    {
      탭: "업무", 묶음: "AI로 자료 만들기", 그림: "🔌", 메뉴: true,
      이름: "GitHub → AI 도구 연결 도우미",
      설명: "GitHub에 있는 도구를 AI에 연결하는 방법을 확인합니다.",
      주소: "tools/github-ai-connector/"
    },
    {
      탭: "업무", 묶음: "AI로 자료 만들기", 그림: "🎴",
      이름: "AI 스킬 카드 도감 200", 원작자: "고태열(공학하는 기술쌤)",
      설명: "AI에 붙여 쓰는 스킬 200가지를 카드로 살펴봅니다.",
      주소: "https://kotaeyeol.github.io/Tech-Engineer-AI-Kotaeyeol/Skill-cards200/"
    },
    {
      탭: "업무", 묶음: "수업 나눔", 그림: "🙋",
      이름: "2026 지리쌤테이블",
      설명: "2026년 12월 19일 수업 나눔 행사의 방문 안내입니다.",
      주소: "jirissam-20261219/",
      더보기: [
        { 이름: "수업 사례: 에너지 결정사", 주소: "happygeo/index.html" }
      ]
    },

    /* ---------- AI ---------- */
    { 탭: "AI", 묶음: "AI 바로가기", 그림: "💬", 이름: "ChatGPT", 원작자: "OpenAI", 설명: "대화하며 글과 그림을 만듭니다.", 주소: "https://chatgpt.com/" },
    { 탭: "AI", 묶음: "AI 바로가기", 그림: "✍️", 이름: "클로드", 원작자: "Anthropic", 설명: "글쓰기, 문서 정리, 웹 자료 제작에 씁니다.", 주소: "https://claude.ai/" },
    { 탭: "AI", 묶음: "AI 바로가기", 그림: "✨", 이름: "제미나이", 원작자: "Google", 설명: "구글 문서와 드라이브를 함께 쓸 때 편합니다.", 주소: "https://gemini.google.com/" },
    { 탭: "AI", 묶음: "AI 바로가기", 그림: "📒", 이름: "노트북LM", 원작자: "Google", 설명: "올린 자료 안에서 답을 찾고 요약합니다.", 주소: "https://notebooklm.google.com/" },
    { 탭: "AI", 묶음: "AI 바로가기", 그림: "🧪", 이름: "Google AI Studio", 원작자: "Google", 설명: "제미나이 모델을 시험하고 앱을 만듭니다.", 주소: "https://aistudio.google.com/" },
    { 탭: "AI", 묶음: "AI 바로가기", 그림: "🐙", 이름: "GitHub", 원작자: "GitHub", 설명: "이 페이지와 앱의 원본 파일이 있는 곳입니다.", 주소: "https://github.com/happygeo21" }
  ]
};
