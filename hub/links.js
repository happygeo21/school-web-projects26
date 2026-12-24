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
      설명: "세계 도시와 우리나라 시·군·구를 위성 지도로 살펴봅니다.",
      주소: "skyview/",
      더보기: [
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
      탭: "교과", 묶음: "다른 분이 만든 지도와 게임", 그림: "🧩",
      이름: "지리는.나의", 원작자: "geoismy",
      설명: "지리 웹앱 모음과 지리 소식을 볼 수 있습니다.",
      주소: "https://geois.my/"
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
      탭: "담임", 묶음: "생일과 학급 마무리", 그림: "🔖", 메뉴: true,
      이름: "너의 날, 한 장의 책갈피",
      설명: "작가의 문장, 지리, 우주 사진, 탄생화로 생일 책갈피를 만듭니다.",
      주소: "birthday-bookmarks/?m=lit"
    },
    {
      탭: "담임", 묶음: "생일과 학급 마무리", 그림: "🌼", 메뉴: true,
      이름: "생일 책갈피",
      설명: "내 생일에 태어난 문장과 탄생화를 한 장에 담습니다.",
      주소: "birthday-bookmark/?v=o&q=0&s=color&a=auto"
    },
    {
      탭: "담임", 묶음: "생일과 학급 마무리", 그림: "🎓", 메뉴: true,
      이름: "너만의 지도를 그려가렴",
      설명: "학년을 마치며 나눠 주는 책갈피와 편지를 인쇄합니다.",
      주소: "birthday-bookmarks/farewell.html"
    },
    {
      탭: "담임", 묶음: "학교 안내", 그림: "🏫", 메뉴: true,
      이름: "화순고 3D 안내도",
      설명: "건물과 층, 교실 위치를 3D 모형으로 봅니다.",
      주소: "hwasun-school-3d/"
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
      탭: "업무", 묶음: "AI로 자료 만들기", 그림: "🎨", 메뉴: true,
      이름: "AI 이미지 스타일 100",
      설명: "그림 스타일을 고르면 이미지 제작 문장을 만들어 줍니다.",
      주소: "image-style-library/"
    },
    {
      탭: "업무", 묶음: "AI로 자료 만들기", 그림: "🔌", 메뉴: true,
      이름: "GitHub → AI 도구 연결 도우미",
      설명: "GitHub에 있는 도구를 AI에 연결하는 방법을 확인합니다.",
      주소: "tools/github-ai-connector/"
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
