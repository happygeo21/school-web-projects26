/* =====================================================================
   아프리카 7개국 25일 세미프리 — 일정 데이터
   ---------------------------------------------------------------------
   출처: 여행사 아프리카 세미프리 25일 예상 일정표 (1~12페이지 전수 정리)
   개인정보(이름·예약 메모)는 담지 않고, 여행 일정·지리·경로 정보만 기록한다.
   좌표는 지도 시각화용 근사치이며(공항·호텔·게이트 기준), 실제 이동 경로와
   약간 다를 수 있다. 환승 지점(@hub*)은 발권 때 항공사가 정해지므로
   실제 후보 공항(hubAirports)을 모두 '후보'로 표시한다. 확정되면 virtual 의
   at 에 공항 id(예: 'doh')를 적으면 그 공항 하나만 경유지로 표시된다.
   ===================================================================== */
window.AFRICA_TRIP = {
  meta: {
    title: '아프리카 세미프리 25일',
    subtitle: '와일드 아프리카 7개국 · 24박 25일',
    route: '인천 → 케냐 → 탄자니아 → 잔지바르 → 짐바브웨 → 보츠와나 → 나미비아 → 남아공 → 인천',
    days: 25,
    nights: 24,
    source: '여행사 아프리카 세미프리 25일 예상 일정표',
    credit: '지도: Esri World Imagery · 지형: AWS Terrarium DEM · 엔진: MapLibre GL JS 5.24.2'
  },

  /* 국가 필터 — 순서가 칩 순서가 된다 */
  countries: [
    { id:'kr', name:'인천·경유',   short:'인천',   flag:'🇰🇷', color:'#8ea6b8' },
    { id:'ke', name:'케냐',        short:'케냐',   flag:'🇰🇪', color:'#ff8a5c' },
    { id:'tz', name:'탄자니아',    short:'탄자니아', flag:'🇹🇿', color:'#43d6a4' },
    { id:'zn', name:'잔지바르',    short:'잔지바르', flag:'🏝️', color:'#5ad1c9' },
    { id:'zw', name:'짐바브웨',    short:'짐바브웨', flag:'🇿🇼', color:'#ffc247' },
    { id:'bw', name:'보츠와나',    short:'보츠와나', flag:'🇧🇼', color:'#b98cff' },
    { id:'na', name:'나미비아',    short:'나미비아', flag:'🇳🇦', color:'#ff6f9c' },
    { id:'za', name:'남아프리카공화국', short:'남아공', flag:'🇿🇦', color:'#5aa9ff' }
  ],

  /* 이동 수단 — 지도 선 스타일과 재생 아이콘 */
  modes: {
    flight:  { label:'항공',        icon:'✈️', color:'#5aa9ff', dash:[2.2, 2.0], width:3.0 },
    vehicle: { label:'전용차량',    icon:'🚐', color:'#43d6a4', dash:null,        width:3.8 },
    safari:  { label:'사파리 4WD',  icon:'🚙', color:'#ffc247', dash:null,        width:3.8 },
    boat:    { label:'보트·페리',   icon:'⛵', color:'#b98cff', dash:[1.6, 1.5], width:3.4 }
  },

  /* 지점 — 좌표는 근사치(약 0.01° 수준) */
  places: {
    /* ── 인천 / 환승 ── */
    icn:            { name:'인천국제공항',              sub:'ICN · 출발/도착',        lng:126.4407, lat:37.4602, kind:'airport', country:'kr', zoom:10.5 },

    /* ── 케냐 ── */
    nbo:            { name:'나이로비 조모 케냐타 국제공항', sub:'NBO',                 lng:36.9278, lat:-1.3192, kind:'airport', country:'ke', zoom:11 },
    rift:           { name:'리프트 밸리 전망대',          sub:'Limuru · 해발 약 2,200m', lng:36.6356, lat:-1.1065, kind:'viewpoint', country:'ke', zoom:12 },
    naivasha:       { name:'나이바샤 호수',              sub:'해발 1,884m · 담수호 · 람사르 습지',    lng:36.3500, lat:-0.7667, kind:'lake',   country:'ke', zoom:11 },
    crescent:       { name:'크레센트 섬',                sub:'워킹 사파리 (선택)',      lng:36.3967, lat:-0.7706, kind:'island',  country:'ke', zoom:13 },
    naivasha_lodge: { name:'NAIVASHA LODGE',            sub:'2일차 숙소',              lng:36.3560, lat:-0.7170, kind:'hotel',   country:'ke', zoom:13 },
    meridian:       { name:'BEST WESTERN PLUS MERIDIAN', sub:'나이로비 · 3일차 숙소',   lng:36.8180, lat:-1.2930, kind:'hotel',   country:'ke', zoom:13 },
    nmuseum:        { name:'케냐 국립박물관',             sub:'동물의 왕국 아프리카',     lng:36.8146, lat:-1.2737, kind:'site',   country:'ke', zoom:14 },
    kicc:           { name:'KICC 타워 전망대',           sub:'나이로비 도심 조망',      lng:36.8233, lat:-1.2872, kind:'viewpoint', country:'ke', zoom:14.5 },
    giraffe:        { name:'기린 센터',                  sub:'기린 보호 · 먹이 체험',    lng:36.7440, lat:-1.3760, kind:'park',   country:'ke', zoom:14 },
    karen:          { name:'카렌 블릭센 기념관',          sub:'«아웃 오브 아프리카»',     lng:36.7083, lat:-1.3506, kind:'site',   country:'ke', zoom:14 },

    /* ── 탄자니아 ── */
    jro:            { name:'킬리만자로 국제공항',         sub:'JRO · 모시',             lng:37.0745, lat:-3.4294, kind:'airport', country:'tz', zoom:11 },
    moshi:          { name:'모시',                       sub:'MARIDADI HOTEL · 4일차 숙소', lng:37.3400, lat:-3.3600, kind:'hotel', country:'tz', zoom:13 },
    marangu:        { name:'마랑구 게이트',              sub:'킬리만자로 미니 트레킹',   lng:37.5225, lat:-3.2344, kind:'mountain', country:'tz', zoom:12 },
    mandara:        { name:'만다라 산장',                sub:'미니 트레킹 종점',         lng:37.5050, lat:-3.1860, kind:'mountain', country:'tz', zoom:12.5 },
    materuni:       { name:'마테루니 폭포',              sub:'커피농장 · 폭포 트레킹',   lng:37.4450, lat:-3.2700, kind:'waterfall', country:'tz', zoom:13 },
    chemka:         { name:'켐카온천',                   sub:'지구마불 세계여행 성지',   lng:37.2517, lat:-3.4472, kind:'lake',   country:'tz', zoom:13 },
    arusha:         { name:'아루샤',                     sub:'PARROT HOTEL · 5·8일차 숙소', lng:36.6800, lat:-3.3700, kind:'hotel', country:'tz', zoom:13 },
    arusha_airport: { name:'아루샤 공항',                sub:'ARK · 잔지바르행',        lng:36.6333, lat:-3.3678, kind:'airport', country:'tz', zoom:12 },
    masaivillage:   { name:'마사이 부족 마을',           sub:'전통 춤·문화 체험',        lng:35.7400, lat:-3.2400, kind:'village', country:'tz', zoom:12 },
    lodoare:        { name:'응고롱고로 입구',            sub:'Lodoare Gate',           lng:35.6500, lat:-3.1700, kind:'park',   country:'tz', zoom:12 },
    serengeti:      { name:'세렝게티 국립공원',          sub:'세로네라 지구 · 사파리',   lng:34.8300, lat:-2.4300, kind:'park',   country:'tz', zoom:10.5 },
    serengeti_lodge:{ name:'SERENGETI CENTRAL LODGE',   sub:'6일차 숙소 (공원 내)',    lng:34.8400, lat:-2.4350, kind:'hotel',  country:'tz', zoom:12.5 },
    ngorongoro:     { name:'응고롱고로 분화구',          sub:'칼데라 · 깊이 약 610m',   lng:35.5800, lat:-3.1700, kind:'park',  country:'tz', zoom:11 },
    ngorongoro_camp:{ name:'NGORONGORO WILD CAMP',      sub:'7일차 숙소',              lng:35.6300, lat:-3.1500, kind:'hotel',  country:'tz', zoom:12.5 },

    /* ── 잔지바르 ── */
    znz:            { name:'잔지바르 국제공항',          sub:'ZNZ · 아베이드 카루메',   lng:39.2249, lat:-6.2220, kind:'airport', country:'zn', zoom:11 },
    stonetown:      { name:'스톤타운',                   sub:'유네스코 문화유산',        lng:39.1922, lat:-6.1622, kind:'site',   country:'zn', zoom:13.5 },
    nungwi:         { name:'능귀',                       sub:'섬 북단 해변',            lng:39.2970, lat:-5.7236, kind:'coast',  country:'zn', zoom:12.5 },
    amaan:          { name:'AMAAN BEACH BUNGALOWS',     sub:'9·10일차 숙소',           lng:39.2950, lat:-5.7250, kind:'hotel',  country:'zn', zoom:13.5 },
    golden_tulip:   { name:'Golden Tulip Stonetown',    sub:'11일차 숙소',             lng:39.1900, lat:-6.1590, kind:'hotel',  country:'zn', zoom:14 },
    changgu:        { name:'창구섬(프리즌 아일랜드)',     sub:'보트 30분 · 거북이',      lng:39.1660, lat:-6.1170, kind:'island', country:'zn', zoom:13 },
    paje:           { name:'파제 해변',                  sub:'카이트서핑 · 더락 레스토랑', lng:39.5350, lat:-6.2650, kind:'coast', country:'zn', zoom:12.5 },

    /* ── 탄자니아 본토(다르에스살람) ── */
    dar:            { name:'다르에스살람',               sub:'페리터미널 · 국제공항',    lng:39.2700, lat:-6.8100, kind:'city',   country:'tz', zoom:12 },
    kingjada:       { name:'KINGJADA HOTEL',            sub:'12일차 숙소',             lng:39.2750, lat:-6.7900, kind:'hotel',  country:'tz', zoom:13.5 },

    /* ── 짐바브웨 ── */
    vfa:            { name:'빅토리아 폴스 공항',         sub:'VFA',                    lng:25.8390, lat:-18.0959, kind:'airport', country:'zw', zoom:11 },
    vicfalls:       { name:'빅토리아 폭포',              sub:'폭 약 1.7km · 낙차 108m',   lng:25.8572, lat:-17.9243, kind:'waterfall', country:'zw', zoom:13.5 },
    rainbow:        { name:'VICTORIA FALLS RAINBOW',    sub:'13·14일차 숙소',           lng:25.8300, lat:-17.9330, kind:'hotel',  country:'zw', zoom:14 },
    boma:           { name:'보마 디너쇼',                sub:'나이트 게임드라이브',      lng:25.8400, lat:-17.9250, kind:'site',   country:'zw', zoom:14.5 },

    /* ── 보츠와나 ── */
    kasane:         { name:'카사네',                     sub:'TRAVELODGE · 15·16일차',  lng:25.1533, lat:-17.8136, kind:'hotel',  country:'bw', zoom:12.5 },
    chobe:          { name:'초베 국립공원',              sub:'코끼리 8만+ 마리',         lng:24.9500, lat:-17.8300, kind:'park',   country:'bw', zoom:11.5 },

    /* ── 나미비아 ── */
    wvb:            { name:'빈트후크 국제공항',              sub:'WDH · 호세아 쿠타코',     lng:17.4709, lat:-22.4799, kind:'airport', country:'na', zoom:11 },
    windhoek:       { name:'빈트후크',                   sub:'TOWN LODGE · 17일차 숙소', lng:17.0658, lat:-22.5609, kind:'hotel',  country:'na', zoom:12.5 },
    rehoboth:       { name:'레호보스',                   sub:'식수·간식 구매',           lng:17.0833, lat:-23.3167, kind:'city',   country:'na', zoom:12 },
    solitaire:      { name:'솔리테어',                   sub:'사막 오아시스 마을',       lng:16.0000, lat:-23.8900, kind:'city',   country:'na', zoom:12.5 },
    sesriem:        { name:'세스림 캐년',                sub:'트소우찹 강 · 약 1km',     lng:15.7900, lat:-24.4800, kind:'viewpoint', country:'na', zoom:13 },
    elim_dune:      { name:'엘림 듄',                    sub:'붉은 모래사구 전망',       lng:15.8300, lat:-24.4700, kind:'desert', country:'na', zoom:14 },
    desertcamp:     { name:'DESERT CAMP',               sub:'18일차 숙소 (나미브 사막)', lng:15.8200, lat:-24.4900, kind:'hotel',  country:'na', zoom:13.5 },
    dune45:         { name:'듄 45',                      sub:'나미브 대표 붉은 사구',    lng:15.4670, lat:-24.7170, kind:'desert', country:'na', zoom:13.5 },
    deadvlei:       { name:'데드블레이 · 소수스블레이',   sub:'4륜 셔틀 · 고목 보호',     lng:15.2900, lat:-24.7620, kind:'desert', country:'na', zoom:13 },
    swakopmund:     { name:'스와콥문트',                 sub:'PLAZA HOTEL · 19·20일차', lng:14.5272, lat:-22.6792, kind:'coast',  country:'na', zoom:12.5 },
    walvisbay:      { name:'왈비스베이 공항',            sub:'WVB · 케이프타운행',      lng:14.6453, lat:-22.9799, kind:'airport', country:'na', zoom:11.5 },

    /* ── 남아프리카공화국 ── */
    cpt:            { name:'케이프타운 국제공항',        sub:'CPT',                    lng:18.6021, lat:-33.9715, kind:'airport', country:'za', zoom:11.5 },
    hollow:         { name:'HOLLOW ON THE SQUARE',      sub:'케이프타운 CBD · 21~23일차', lng:18.4180, lat:-33.9170, kind:'hotel', country:'za', zoom:14 },
    campsbay:       { name:'캠스베이 전망대',            sub:'푸른 대서양·백사장',       lng:18.3830, lat:-33.9500, kind:'coast',  country:'za', zoom:13.5 },
    houtbay:        { name:'헛베이 물개섬',              sub:'보트 20분 · 물개 서식지',  lng:18.3500, lat:-34.0333, kind:'island', country:'za', zoom:12.5 },
    chapmans:       { name:'채프먼스 피크',              sub:'해안 절벽 드라이브',       lng:18.3800, lat:-34.0700, kind:'viewpoint', country:'za', zoom:13 },
    boulders:       { name:'볼더스 비치',                sub:'아프리카 펭귄 해변',       lng:18.4510, lat:-34.1970, kind:'coast',  country:'za', zoom:14 },
    capepoint:      { name:'희망봉',                     sub:'아프리카 남서단 곶', lng:18.4740, lat:-34.3568, kind:'viewpoint', country:'za', zoom:12.5 },
    tablemountain:  { name:'테이블 마운틴',              sub:'케이블카 · 남아공 랜드마크', lng:18.4030, lat:-33.9560, kind:'mountain', country:'za', zoom:13 },
    stellenbosch:   { name:'스텔렌보쉬',                 sub:'케이프 와이너리 산지',     lng:18.8602, lat:-33.9321, kind:'site',   country:'za', zoom:12 },
    kirstenbosch:   { name:'커스텐보쉬 식물원',          sub:'세계 7대 식물원',          lng:18.4330, lat:-33.9874, kind:'park',   country:'za', zoom:14 }
  },

  /* 환승 후보 공항 — 실제 공항 좌표(활주로 중심 근사).
     국제선 후보는 여행사 안내의 주요 항공사(에미레이트·카타르·에티오피아) 허브,
     13일차 후보는 다르에스살람→빅토리아 폴스 연결 항공편이 주로 거치는 공항이다. */
  hubAirports: {
    dxb: { name:'두바이 국제공항',              sub:'DXB · 아랍에미리트 · 에미레이트항공 허브', lng:55.3644, lat:25.2528, kind:'airport' },
    doh: { name:'하마드 국제공항 (도하)',        sub:'DOH · 카타르 · 카타르항공 허브',          lng:51.6081, lat:25.2731, kind:'airport' },
    add: { name:'볼레 국제공항 (아디스아바바)',   sub:'ADD · 에티오피아 · 에티오피아항공 허브',   lng:38.7993, lat:8.9779,  kind:'airport' },
    jnb: { name:'O.R. 탐보 국제공항 (요하네스버그)', sub:'JNB · 남아공 · 남부 아프리카 환승 거점', lng:28.2460, lat:-26.1392, kind:'airport' }
  },

  /* 환승 지점 — at: 확정 공항 id (null 이면 미정 → candidates 를 모두 후보로 표시)
     candidates 의 첫 공항은 '이동 재생'이 따라가는 예시 경로일 뿐 확정이 아니다. */
  virtual: {
    '@hub1':  { name:'경유 공항', at:null, candidates:['dxb','doh','add'], kind:'hub' },
    '@hub13': { name:'경유 공항', at:null, candidates:['jnb','nbo'],       kind:'hub' },
    '@hub24': { name:'경유 공항', at:null, candidates:['dxb','doh','add'], kind:'hub' }
  },

  days: [
    /* ───────────────────────── 1일차 ───────────────────────── */
    {
      n:1, countries:['kr'],
      title:'인천 출발 · 기내박',
      area:'인천국제공항',
      route:'인천국제공항 → 경유지 (항공)',
      segments:[
        { mode:'flight', from:'icn', to:'@hub1', label:'인천 → 경유지', note:'경유지행 항공 탑승 · 기내박' }
      ],
      stay:'기내박', stayPlace:null,
      meals:{ b:'—', l:'—', d:'기내식' },
      included:['출발 OT · 수하물 부치기','경유지행 항공 탑승'],
      optional:[],
      tips:['체크인 시 케냐 ETA 인쇄본 필수','항공사 좌석·기내식 사전 요청 가능','라운지 이용 안내는 출발 OT에서 확인']
    },

    /* ───────────────────────── 2일차 ───────────────────────── */
    {
      n:2, countries:['kr','ke'],
      title:'경유지 → 나이로비 → 나이바샤',
      area:'나이로비 · 나이바샤',
      route:'경유지 → 나이로비 → 리프트 밸리 → 나이바샤 호수 (항공+차량)',
      segments:[
        { mode:'flight',  from:'@hub1', to:'nbo',      label:'경유지 → 나이로비 국제공항', note:'경유 공항 라운지 · 일일 투어 · 입국신고 후 짐 찾기' },
        { mode:'vehicle', from:'nbo',   to:'rift',     label:'나이로비 → 리프트 밸리 전망대', note:'지구가 갈라진 대협곡 조망' },
        { mode:'vehicle', from:'rift',  to:'naivasha', label:'나이바샤 호수 보호구역', note:'해발 1,884m · 배 사파리와 트레킹' }
      ],
      stay:'NAIVASHA LODGE 또는 동급', stayPlace:'naivasha_lodge',
      meals:{ b:'기내식', l:'투어식', d:'투어식' },
      included:['리프트 밸리 전망대 조망','나이바샤 호수 (배 사파리·트레킹)'],
      optional:[],
      tips:['비자·황열카드 개별 준비 필수','국제선 도착 시간에 따라 일정이 바뀔 수 있음','모자·선글라스·망원경·카메라 준비','해발 1,884m — 아침저녁 쌀쌀함']
    },

    /* ───────────────────────── 3일차 ───────────────────────── */
    {
      n:3, countries:['ke'],
      title:'나이바샤 보트 · 크레센트 섬 → 나이로비',
      area:'나이바샤 · 나이로비',
      route:'나이바샤 호수 → 크레센트 섬(보트) → 나이로비 (보트+차량)',
      segments:[
        { mode:'boat',    from:'naivasha', to:'crescent', label:'나이바샤 호수 보트 이동', note:'수생동물·물새 조망 · 크레센트 섬 워킹 사파리(선택)' },
        { mode:'vehicle', from:'crescent', to:'meridian', label:'나이로비로 이동 · 호텔 체크인', note:'나마초마 바비큐 & 사파리 캣츠쇼' }
      ],
      stay:'BEST WESTERN PLUS MERIDIAN HOTEL 또는 동급', stayPlace:'meridian',
      meals:{ b:'기내식', l:'투어식', d:'투어식' },
      included:['나이바샤 호수 보호구역 투어','나마초마 바비큐 & 사파리 캣츠쇼'],
      optional:['크레센트 섬 워킹 사파리 — 선택 옵션 신청(차량 아닌 도보 이동)'],
      tips:['크레센트 섬은 신청자만 참여하는 선택 일정','물가의 진흙·풀숲 — 편한 신발']
    },

    /* ───────────────────────── 4일차 ───────────────────────── */
    {
      n:4, countries:['ke','tz'],
      title:'나이로비 시티투어 → 모시',
      area:'나이로비 · 모시',
      route:'나이로비 시티투어 → 나이로비 공항 → 킬리만자로(모시) (차량+항공)',
      segments:[
        { mode:'vehicle', from:'meridian', to:'nmuseum', label:'케냐 국립박물관', note:'아프리카 동물·인류의 보고' },
        { mode:'vehicle', from:'nmuseum',  to:'kicc',    label:'KICC 타워 전망대', note:'나이로비 도심 조망' },
        { mode:'vehicle', from:'kicc',     to:'giraffe', label:'기린 센터', note:'기린과 눈을 맞추고 먹이 체험' },
        { mode:'vehicle', from:'giraffe',  to:'karen',   label:'카렌 블릭센 기념관', note:'영화 «아웃 오브 아프리카»의 집' },
        { mode:'vehicle', from:'karen',    to:'nbo',     label:'나이로비 공항으로 이동', note:'출국 수속' },
        { mode:'flight',  from:'nbo',      to:'jro',     label:'나이로비 → 킬리만자로 국제공항', note:'탄자니아 모시 도착' },
        { mode:'vehicle', from:'jro',      to:'moshi',   label:'모시 호텔로 이동', note:'도착비자 발급 후 숙소 휴식' }
      ],
      stay:'MARIDADI HOTEL 또는 동급', stayPlace:'moshi',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'불포함(현지식)' },
      included:['나이로비 시티투어 (국립박물관·KICC·기린센터·카렌 블릭센)'],
      optional:[],
      tips:['탄자니아 도착비자 $50 — 개별 준비(USD 현금)','입국 수속 후 환전·현지 유심 안내','항공 사정에 따라 일정 변동 가능']
    },

    /* ───────────────────────── 5일차 ───────────────────────── */
    {
      n:5, countries:['tz'],
      title:'모시 자율 투어(3택1) → 아루샤',
      area:'모시 · 아루샤',
      route:'모시 자율 투어 → 아루샤 (차량 약 2시간)',
      segments:[
        { mode:'vehicle', from:'moshi',   to:'marangu',  label:'옵션① 킬리만자로 마랑구 게이트', note:'만다라 산장까지 미니 트레킹(왕복 약 6시간)' },
        { mode:'vehicle', from:'marangu', to:'arusha',   label:'투어 종료 후 아루샤로 이동', note:'약 2시간 소요 · 호텔 체크인 및 휴식' },
        { mode:'vehicle', from:'moshi',   to:'materuni', label:'옵션② 마테루니 폭포 + 커피농장', alt:true, note:'이후 켐카온천으로 이동' },
        { mode:'vehicle', from:'materuni', to:'chemka',  label:'옵션② 켐카온천', alt:true, note:'예메랄드빛 빛·물 색이 아름다운 온천' },
        { mode:'vehicle', from:'materuni', to:'moshi',   label:'옵션③ 마테루니 폭포 + 커피농장 + 서벌와일드', alt:true, note:'동물 보호시설에서 먹이주기·사진활동' }
      ],
      stay:'PARROT HOTEL 또는 동급', stayPlace:'arusha',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'불포함(현지식)' },
      included:['모시 자율 참여일정 (세 가지 투어 중 하나 선택)'],
      optional:['① 킬리만자로 미니 트레킹 (중식 포함)','② 마테루니 폭포 + 커피농장 + 켐카온천 (중식 포함)','③ 마테루니 폭포 + 커피농장 + 서벌와일드 (중식 포함)'],
      tips:['미니 트레킹은 왕복 약 6시간 — 체력·장비 준비','켐카온천은 수영복·수건 지참, 샤워시설 없음','현지 가이드 팁 5,000~10,000 탄자니아실링','미니 트레킹 중에는 만년설을 보기 어려움']
    },

    /* ───────────────────────── 6일차 ───────────────────────── */
    {
      n:6, countries:['tz'],
      title:'세렝게티 사파리 1일차',
      area:'아루샤 · 응고롱고로 · 세렝게티',
      route:'아루샤 → 마사이 마을 → 응고롱고로 입구 → 세렝게티 (차량+사파리)',
      segments:[
        { mode:'vehicle', from:'arusha',   to:'masaivillage', label:'마사이 부족 마을', note:'전통 춤·문화 체험 · 이동 중 사바나의 기린·마사이족' },
        { mode:'vehicle', from:'masaivillage', to:'lodoare',  label:'응고롱고로 입구', note:'분화구 보전지구 통과' },
        { mode:'safari',  from:'lodoare',  to:'serengeti',    label:'세렝게티 국립공원 진입', note:'4륜 랜드크루즈 사파리 1일차 · 게이트에서 숙소까지 이동' }
      ],
      stay:'SERENGETI CENTRAL LODGE 또는 동급', stayPlace:'serengeti_lodge',
      meals:{ b:'호텔식', l:'투어식(도시락)', d:'투어식(와인)' },
      included:['세렝게티 국립공원 2박3일 사파리 투어 1일차','마사이 부족 마을 방문'],
      optional:[],
      tips:['2박3일용 개인 가방 분리 — 큰 캐리어는 호텔 보관','카메라·보조배터리·모자·망원경·랜턴·간식·음료','동물을 더 보기 위해 조식 후 이른 출발','숙소 밖은 야생동물 구역 — 밤에 나가지 않기']
    },

    /* ───────────────────────── 7일차 ───────────────────────── */
    {
      n:7, countries:['tz'],
      title:'세렝게티 종일 사파리 → 응고롱고로',
      area:'세렝게티 · 응고롱고로',
      route:'세렝게티 종일 게임드라이브 → 응고롱고로 롯지 (사파리+차량)',
      segments:[
        { mode:'safari',  from:'serengeti', to:'serengeti', loop:true, label:'세렝게티 종일 사파리 드라이브', note:'사바나 평원에서 하루 종일 야생동물 탐사' },
        { mode:'vehicle', from:'serengeti', to:'ngorongoro_camp', label:'응고롱고로 롯지로 이동', note:'사파리 드라이브 종료 후 숙소 체크인' }
      ],
      stay:'NGORONGORO WILD CAMP 또는 동급', stayPlace:'ngorongoro_camp',
      meals:{ b:'투어식', l:'투어식(도시락)', d:'투어식(소주·안주)' },
      included:['세렝게티 국립공원 2박3일 사파리 투어 2일차'],
      optional:[],
      tips:['일출 사파리 — 이른 아침 출발','숙소 밖 야간 이동 절대 금지','먼지가 많아 마스크·물티슈 유용']
    },

    /* ───────────────────────── 8일차 ───────────────────────── */
    {
      n:8, countries:['tz'],
      title:'응고롱고로 분화구 → 아루샤',
      area:'응고롱고로 · 아루샤',
      route:'응고롱고로 분화구 게임드라이브 → 아루샤 (사파리+차량)',
      segments:[
        { mode:'safari',  from:'ngorongoro_camp', to:'ngorongoro', label:'응고롱고로 분화구 게임드라이브', note:'칼데라·깊이 약 610m · 빅5 사냥꾼의 낙원' },
        { mode:'vehicle', from:'ngorongoro', to:'arusha', label:'아루샤로 이동', note:'약 3~4시간 · 호텔 체크인 후 자유시간' }
      ],
      stay:'PARROT HOTEL 또는 동급', stayPlace:'arusha',
      meals:{ b:'투어식', l:'투어식(도시락)', d:'불포함(현지식)' },
      included:['응고롱고로 분화구 사파리 (세계에서 가장 큰 분화구)'],
      optional:[],
      tips:['분화구 안은 먼지·일교차 큼 — 겉옷 준비','사자·코뿔소 등 빅5 관찰 기회','분화구 하산·등산 시간 포함해 이동']
    },

    /* ───────────────────────── 9일차 ───────────────────────── */
    {
      n:9, countries:['tz','zn'],
      title:'아루샤 → 잔지바르 스톤타운 → 능귀',
      area:'아루샤 · 스톤타운 · 능귀',
      route:'아루샤 공항 → 잔지바르 → 스톤타운 스파이스 투어 → 능귀 (항공+차량)',
      segments:[
        { mode:'vehicle', from:'arusha',        to:'arusha_airport', label:'아루샤 공항으로 이동', note:'국내선 탑승 수속' },
        { mode:'flight',  from:'arusha_airport', to:'znz',            label:'아루샤 → 잔지바르', note:'인도양의 향신료 섬으로' },
        { mode:'vehicle', from:'znz',           to:'stonetown',       label:'스톤타운 스파이스 투어', note:'정향·계피·바닐라 등 향신료 농장 방문' },
        { mode:'vehicle', from:'stonetown',     to:'nungwi',          label:'능귀로 이동', note:'호텔 체크인 · 추천: 선셋 크루즈' }
      ],
      stay:'AMAAN BEACH BUNGALOWS 또는 동급', stayPlace:'amaan',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'불포함(현지식)' },
      included:['스톤타운 스파이스 투어'],
      optional:['선셋 크루즈 — 전통 범선형 배를 타고 일몰 감상 (추천)'],
      tips:['잔지바르는 이슬람 문화권 — 복장 예의','스파이스 투어 중 향신료 시식 가능']
    },

    /* ───────────────────────── 10일차 ───────────────────────── */
    {
      n:10, countries:['zn'],
      title:'능귀 전일 자유일정',
      area:'능귀',
      route:'이동 없음 · 능귀 해변 자유일정',
      segments:[],
      stay:'AMAAN BEACH BUNGALOWS 또는 동급', stayPlace:'amaan',
      meals:{ b:'호텔식', l:'불포함', d:'불포함' },
      included:[],
      optional:['스노클링·스쿠버다이빙 — 산호초 열대어 감상 (스쿠버는 자격증·최근 이력 확인)','바다거북 보호센터 — 바다거북과 교감'],
      tips:['스쿠버다이빙은 자격증과 최근 다이빙 이력 확인','자외선 강함 — 선크림·래시가드']
    },

    /* ───────────────────────── 11일차 ───────────────────────── */
    {
      n:11, countries:['zn'],
      title:'능귀 → 스톤타운 (자유일정)',
      area:'능귀 · 스톤타운',
      route:'능귀 → 스톤타운 (차량) · 파제 해변·창구섬 선택',
      segments:[
        { mode:'vehicle', from:'nungwi', to:'stonetown', label:'스톤타운으로 이동', note:'호텔 체크인 후 자유일정' },
        { mode:'vehicle', from:'nungwi', to:'paje',      alt:true, label:'추천 오전 · 파제 해변 + 더락 레스토랑', note:'동화 속에 나올 법한 해변과 해산물' },
        { mode:'boat',    from:'stonetown', to:'changgu', alt:true, label:'추천 오후 · 창구섬(프리즌 아일랜드)', note:'보트 약 30분 · 거대 육지거북' }
      ],
      stay:'Golden Tulip Stonetown Boutique Hotel 또는 동급', stayPlace:'golden_tulip',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'불포함(현지식)' },
      included:['스톤타운 자유일정'],
      optional:['오전 파제 해변 + 더락 레스토랑','오후 스톤타운 유네스코 문화유산 산책','창구섬 보트 (약 30분)'],
      tips:['스톤타운은 도보 관광 — 편한 신발','해산물 요리 인기 — 위생 좋은 곳 선택']
    },

    /* ───────────────────────── 12일차 ───────────────────────── */
    {
      n:12, countries:['zn','tz'],
      title:'스톤타운 → 페리 → 다르에스살람',
      area:'스톤타운 · 다르에스살람',
      route:'스톤타운 페리터미널 → 다르에스살람 (페리 약 2시간)',
      segments:[
        { mode:'boat', from:'stonetown', to:'dar', label:'스톤타운 → 다르에스살람 페리', note:'약 2시간 · 파도가 세면 멀미약 복용' }
      ],
      stay:'KINGJADA HOTEL 또는 동급', stayPlace:'kingjada',
      meals:{ b:'호텔식', l:'불포함(현지식·해산물)', d:'불포함(현지식)' },
      included:['스톤타운 → 다르에스살람 페리'],
      optional:[],
      tips:['페리터미널에서 란식(기내식) 스낵·음료 준비(선내)','여권·짐 확인 후 탑승 수속','파도 심한 날 많음 — 멀미약 미리 복용']
    },

    /* ───────────────────────── 13일차 ───────────────────────── */
    {
      n:13, countries:['tz','zw'],
      title:'다르에스살람 → 빅토리아 폴스',
      area:'다르에스살람 · 빅토리아 폴스',
      route:'다르에스살람 공항 → 경유지 → 빅토리아 폴스 (항공+차량)',
      segments:[
        { mode:'flight',  from:'dar',     to:'@hub13', label:'다르에스살람 새벽 출발 → 경유지', note:'짐바브웨 IN/OUT 종이 항공권 준비' },
        { mode:'flight',  from:'@hub13',  to:'vfa',    label:'경유지 → 빅토리아 폴스', note:'카자비자 $50 · 황열병 카드 확인' },
        { mode:'vehicle', from:'vfa',     to:'rainbow', label:'호텔로 이동 · 자유 관광', note:'추천: 라이언 워킹 · 잠베지 강 디너 크루즈' }
      ],
      stay:'VICTORIA FALLS RAINBOW HOTEL 또는 동급', stayPlace:'rainbow',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'불포함(디너 크루즈 대체)' },
      included:['빅토리아 폴스 자유 관광'],
      optional:['라이언 워킹 — 보호 중인 아기 사자와 산책 (추천)','잠베지 강 디너 크루즈 — 일몰과 코스만찬 (추천)'],
      tips:['짐바브웨 IN/OUT 종이 항공권 반드시 준비','황열병 카드 확인 필수','카자비자 발급비 $50 개별 준비']
    },

    /* ───────────────────────── 14일차 ───────────────────────── */
    {
      n:14, countries:['zw'],
      title:'빅토리아 폭포',
      area:'빅토리아 폴스',
      route:'빅토리아 폭포 관광 → 보마 디너쇼 (차량)',
      segments:[
        { mode:'vehicle', from:'rainbow',  to:'vicfalls', label:'빅토리아 폭포 관광', note:'폭 약 1.7km·낙차 108m · 짐바브웨·잠비아 국경' },
        { mode:'vehicle', from:'vicfalls', to:'boma',     label:'보마 디너쇼 · 나이트 게임드라이브', note:'현지 음악·춤과 아프리카 바비큐' }
      ],
      stay:'VICTORIA FALLS RAINBOW HOTEL 또는 동급', stayPlace:'rainbow',
      meals:{ b:'호텔식', l:'불포함(현지식·호텔식)', d:'불포함(디너쇼 대체)' },
      included:['빅토리아 폭포 관광 (자율 참여 투어)'],
      optional:['헬기투어 — 폭포를 하늘에서 한눈에','마이크로라이트 — 15분 경비행기','번지점프·짚라인·래프팅 — 잠베지 강 협곡','보마 디너쇼 · 나이트 게임드라이브'],
      tips:['폭포 입장료 짐바브웨 $58 / 잠비아 $20 별도','물보라 대비 우비·방수팩','액티비티는 현지 안전서약 후 진행']
    },

    /* ───────────────────────── 15일차 ───────────────────────── */
    {
      n:15, countries:['zw','bw'],
      title:'폭포 자유관광 → 보츠와나 카사네',
      area:'빅토리아 폴스 · 카사네',
      route:'빅토리아 폭포 → 짐바브웨–보츠와나 국경 → 카사네 (15:00 차량)',
      segments:[
        { mode:'vehicle', from:'vicfalls', to:'kasane', label:'15:00 전용차량 출발 → 짐바브웨-보츠와나 국경', note:'국경 통과 후 카사네 도착 · 신발 소독·방역신고서 작성' }
      ],
      stay:'TRAVELODGE 또는 동급', stayPlace:'kasane',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'롯지식' },
      included:['빅토리아 폭포 일대 자유 관광'],
      optional:['데빌스 풀 — 폭포 바로 위 천연 웅덩이 (8~12월 건기에만)','코뿔소 투어 — 차량 사파리'],
      tips:['15:00 정시 출발 — 짐 정리 미리','보츠와나 입국 시 신발 소독·방역신고서 작성','데빌스 풀은 건기(8~12월)에만 가능']
    },

    /* ───────────────────────── 16일차 ───────────────────────── */
    {
      n:16, countries:['bw'],
      title:'초베 국립공원 사파리',
      area:'초베 국립공원',
      route:'카사네 → 초베 국립공원 사파리 → 보트 사파리 (사파리+보트)',
      segments:[
        { mode:'safari', from:'kasane', to:'chobe', label:'초베 국립공원 사파리', note:'코끼리 8만+ 마리 · 롯지에서 즐기는 사파리 뷔페' },
        { mode:'boat',   from:'chobe',  to:'kasane', label:'초베 강 보트 사파리', note:'물가의 코끼리·하마·악어를 가까이' }
      ],
      stay:'TRAVELODGE 또는 동급', stayPlace:'kasane',
      meals:{ b:'롯지식', l:'투어식', d:'롯지식' },
      included:['초베 국립공원 사파리 + 보트 사파리'],
      optional:[],
      tips:['보트 사파리 중 강바람 — 겉옷·방풍·모자·선크림·팔토시','탑승 전 안전 안내 확인','물가에서는 하차 금지']
    },

    /* ───────────────────────── 17일차 ───────────────────────── */
    {
      n:17, countries:['bw','zw','na'],
      title:'카사네 → 빅토리아 폴스 → 나미비아 빈트후크',
      area:'카사네 · 빅토리아 폴스 · 빈트후크',
      route:'카사네 → 국경 → 빅토리아 폴스 공항 → 빈트후크 (차량+항공)',
      segments:[
        { mode:'vehicle', from:'kasane', to:'vfa',      label:'카사네 → 국경 → 빅토리아 폴스 공항', note:'짐바브웨 싱글비자 $30 발급' },
        { mode:'flight',  from:'vfa',    to:'wvb',      label:'빅토리아 폴스 → 빈트후크', note:'나미비아 도착비자 발급 · 입국신고' },
        { mode:'vehicle', from:'wvb',    to:'windhoek', label:'빈트후크 호텔로 이동', note:'호텔 체크인 후 휴식' }
      ],
      stay:'TOWN LODGE WINDHOEK HOTEL 또는 동급', stayPlace:'windhoek',
      meals:{ b:'롯지식', l:'불포함(현지식)', d:'불포함(현지식)' },
      included:[],
      optional:[],
      tips:['보츠와나 출국 심사 후 짐바브웨 국경에서 싱글비자 $30 발급','카자비자는 짐바브웨·잠비아에서만 유효 (타국 1박 이상 체류 시 소멸)','빈트후크 공항에서 도착비자 발급']
    },

    /* ───────────────────────── 18일차 ───────────────────────── */
    {
      n:18, countries:['na'],
      title:'나미브 사막으로 (세스림·엘림 듄)',
      area:'빈트후크 · 세스림 · 나미브 사막',
      route:'빈트후크 → 레호보스 → 솔리테어 → 세스림 캐년 · 엘림 듄 (차량)',
      segments:[
        { mode:'vehicle', from:'windhoek',  to:'rehoboth',   label:'레호보스 — 식수·간식 구매', note:'투어 간 마실 식수 구매 (사막 숙소 식수 없음)' },
        { mode:'vehicle', from:'rehoboth',  to:'solitaire',  label:'솔리테어', note:'사막 오아시스 마을에서 중식' },
        { mode:'vehicle', from:'solitaire', to:'sesriem',    label:'세스림 캐년', note:'트소우찹 강이 만든 약 1km 협곡' },
        { mode:'vehicle', from:'sesriem',   to:'elim_dune',  label:'엘림 듄', note:'붉은 모래사구 전망' },
        { mode:'vehicle', from:'elim_dune', to:'desertcamp', label:'나미브 사막 롯지', note:'별이 쏟아지는 사막의 밤' }
      ],
      stay:'DESERT CAMP 또는 동급', stayPlace:'desertcamp',
      meals:{ b:'호텔식', l:'투어식', d:'투어식(음료·간식·야식)' },
      included:['나미브 사막 2박3일 투어 1일차','세스림 캐년 · 엘림 듄'],
      optional:[],
      tips:['레호보스에서 식수·간식 구매 (사막 숙소 식수 없음)','사막의 밤은 추움 — 따뜻한 옷','숙소 화장실·샤워실·바·레스토랑 완비']
    },

    /* ───────────────────────── 19일차 ───────────────────────── */
    {
      n:19, countries:['na'],
      title:'듄 45 · 데드블레이 → 스와콥문트',
      area:'소수스블레이 · 스와콥문트',
      route:'듄 45 → 소수스블레이·데드블레이 → 스와콥문트 (차량+4륜)',
      segments:[
        { mode:'safari',  from:'desertcamp', to:'dune45',     label:'듄 45 트레킹', note:'이른 아침 붉은 모래사구 등정 · 커피와 간단 조식' },
        { mode:'safari',  from:'dune45',     to:'deadvlei',   label:'소수스블레이 · 데드블레이', note:'4륜 셔틀로 이동 · 하얀 소금판 위 고목' },
        { mode:'vehicle', from:'deadvlei',   to:'swakopmund', label:'스와콥문트로 이동', note:'점심 식사 후 장거리 이동 · 도로 사진 좋지 않음' }
      ],
      stay:'PLAZA HOTEL 또는 동급', stayPlace:'swakopmund',
      meals:{ b:'투어식(도시락)', l:'투어식', d:'불포함(현지식)' },
      included:['나미브 사막 2박3일 투어 2일차','듄 45 · 소수스블레이 · 데드블레이'],
      optional:[],
      tips:['이른 아침 출발 — 사구 그림자와 색이 가장 좋은 시간','데드블레이 고목은 보호 — 만지거나 기대지 않기','멀미가 걱정되면 멀미약 복용']
    },

    /* ───────────────────────── 20일차 ───────────────────────── */
    {
      n:20, countries:['na'],
      title:'스와콥문트 자유일정',
      area:'스와콥문트',
      route:'이동 없음 · 스와콥문트 자유일정',
      segments:[],
      stay:'PLAZA HOTEL 또는 동급', stayPlace:'swakopmund',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'불포함(호텔식·현지식)' },
      included:[],
      optional:['샌드위치 하버 4WD 투어 — 사막과 대서양이 만나는 지점','마린 투어 — 펠리컨·물개·돌고래','싸이닉 플라이트 — 경비행기로 사막·해안 조망','스카이다이빙 — 10,000피트 상공 (안전서약 필수)'],
      tips:['모든 액티비티는 현지 투어사와 안전서약서 작성','사막 투어는 모래·햇빛 대비 필요','스카이다이빙은 고소공포·건강 상태 확인']
    },

    /* ───────────────────────── 21일차 ───────────────────────── */
    {
      n:21, countries:['na','za'],
      title:'스와콥문트 → 케이프타운',
      area:'스와콥문트 · 케이프타운',
      route:'스와콥문트 → 왈비스베이 공항 → 케이프타운 (차량+항공)',
      segments:[
        { mode:'vehicle', from:'swakopmund', to:'walvisbay', label:'왈비스베이 공항으로 이동', note:'오전 시내·워터프론트 산책 후 출발' },
        { mode:'flight',  from:'walvisbay',  to:'cpt',       label:'왈비스베이 → 케이프타운', note:'남아공 무비자 입국 (최대 30일)' },
        { mode:'vehicle', from:'cpt',        to:'hollow',    label:'케이프타운 호텔로 이동', note:'일몰 후 도보 자제 · 우버 권장' }
      ],
      stay:'HOLLOW ON THE SQUARE 또는 동급', stayPlace:'hollow',
      meals:{ b:'호텔식', l:'불포함', d:'불포함' },
      included:[],
      optional:[],
      tips:['남아공은 무비자 입국 가능 (최대 30일)','일몰 후 치안 주의 — 워터프론트 외 호텔 조기 복귀, 도보 대신 우버','짐 무게·면세 한도 확인']
    },

    /* ───────────────────────── 22일차 ───────────────────────── */
    {
      n:22, countries:['za'],
      title:'희망봉 투어',
      area:'케이프반도',
      route:'케이프타운 → 캠스베이 → 헛베이 → 채프먼스 피크 → 볼더스 → 희망봉 (차량)',
      segments:[
        { mode:'vehicle', from:'hollow',    to:'campsbay',  label:'캠스베이 전망대', note:'푸른 대서양과 백사장이 어우러진 해변' },
        { mode:'vehicle', from:'campsbay',  to:'houtbay',   label:'헛베이 물개섬', note:'보트 약 20분 · 물개 서식지' },
        { mode:'vehicle', from:'houtbay',   to:'chapmans',  label:'채프먼스 피크 드라이브', note:'세계적으로 손꼽히는 해안 드라이브' },
        { mode:'vehicle', from:'chapmans',  to:'boulders',  label:'볼더스 비치 펭귄 해변', note:'아프리카 펭귄 서식지' },
        { mode:'vehicle', from:'boulders',  to:'capepoint', label:'희망봉', note:'아프리카 남서단 곶 · 두 대양의 공식 경계는 동쪽 아굴라스곶' }
      ],
      stay:'HOLLOW ON THE SQUARE 또는 동급', stayPlace:'hollow',
      meals:{ b:'호텔식', l:'투어식', d:'불포함(현지식)' },
      included:['희망봉 투어 (전용차량) · 점심 해산물 식사'],
      optional:[],
      tips:['케이프포인트 입장료 포함 여부 확인','바람이 강함 — 바람막이','펭귄·물개 접근 거리 준수']
    },

    /* ───────────────────────── 23일차 ───────────────────────── */
    {
      n:23, countries:['za'],
      title:'케이프타운 자유일정',
      area:'케이프타운',
      route:'이동 없음 · 케이프타운 자유일정',
      segments:[],
      stay:'HOLLOW ON THE SQUARE 또는 동급', stayPlace:'hollow',
      meals:{ b:'호텔식', l:'불포함(현지식)', d:'불포함(호텔식·현지식)' },
      included:[],
      optional:['테이블 마운틴 케이블카 — 케이프타운을 내려다보는 전망','콘스탄시아·스텔렌보쉬 와이너리 투어','커스텐보쉬 식물원 — 세계 7대 식물원'],
      tips:['테이블 마운틴은 날씨에 따라 운행 중단 — 당일 확인','와이너리 투어는 차량 이용 권장','테이블 마운틴 케이블카·입장료 별도']
    },

    /* ───────────────────────── 24일차 ───────────────────────── */
    {
      n:24, countries:['za','kr'],
      title:'케이프타운 → 경유지 → 인천',
      area:'케이프타운 · 경유지',
      route:'케이프타운 오전 자유 → 케이프타운 공항 → 경유지 → 인천 (항공)',
      segments:[
        { mode:'vehicle', from:'hollow', to:'cpt',     label:'케이프타운 공항으로 이동', note:'오전 자유일정 후 출국 수속' },
        { mode:'flight',  from:'cpt',    to:'@hub24',  label:'케이프타운 → 경유지', note:'기내박' },
        { mode:'flight',  from:'@hub24', to:'icn',     label:'경유지 → 인천', note:'장거리 항공 · 기내박' }
      ],
      stay:'기내박', stayPlace:null,
      meals:{ b:'호텔식', l:'기내식', d:'기내식' },
      included:['케이프타운 오전 자유일정'],
      optional:[],
      tips:['오전 자유시간 후 공항 이동 — 여유 있게','면세품 구매 한도 확인','기내 건조 — 마스크·립밤']
    },

    /* ───────────────────────── 25일차 ───────────────────────── */
    {
      n:25, countries:['kr'],
      title:'인천 도착 · 해산',
      area:'인천국제공항',
      route:'인천국제공항 도착',
      segments:[],
      stay:'—', stayPlace:null, focus:'icn',
      meals:{ b:'기내식', l:'기내식', d:'불포함' },
      included:['짐 찾기 · 가이드 인사'],
      optional:[],
      tips:['입국 수속 후 짐 찾기','투어 종료 후 해산']
    }
  ]
};
