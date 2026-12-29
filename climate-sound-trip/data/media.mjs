/* 지역별 현장 자료: SkyView 주소, 사진(출처·라이선스), 유튜브 링크
   - sky: skyview/core/url.mjs에 정의된 주소 규칙만 쓴다(city, r, mode=world와 pin).
   - tube(): 영상을 바로 연다. 영상이 내려가면 그 항목에 { kind: 'search' }를 넣어 유튜브 검색 결과로 돌린다.
     video 12개는 2026-12-29에 공개 상태와 채널 이름(oEmbed 200), 재생 가능 상태(별도 독립 검증)를 확인했다.
     수업 전에는 교사가 한 번 재생해 본다. 세렝게티 현장 영상의 원제목 철자는 Wildebeast다.
   - look(): 2026-12-29에 더한 6곳. 공개 상태와 채널 이름(oEmbed 200)까지만 확인했고 재생은 확인하지 못해 검색 결과로 연다.
     재생을 확인한 항목은 look을 tube로 바꾸면 그 영상(video)이 바로 열린다. */
const tube = (label, channel, query, video, extra = {}) => { const kind = extra.kind || 'direct'; return { label, channel, video, ...extra, kind, url: kind === 'direct' ? 'https://www.youtube.com/watch?v=' + video : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query) }; };
const look = (label, channel, query, video, extra = {}) => tube(label, channel, query, video, { ...extra, kind: 'search' });
const cc = (kind, ver) => ({ license: `CC ${kind.toUpperCase()} ${ver}`, licenseUrl: `https://creativecommons.org/licenses/${kind}/${ver}/` });
const photo = (file, w, h, caption, alt, author, license, page) => ({ src: `assets/photos/${file}.jpg`, w, h, caption, alt, author, ...license, source: 'https://commons.wikimedia.org/wiki/File:' + page });

export const MEDIA = {
  manaus: {
    sky: '../skyview/#mode=world&base=satlabel&pin=-3.11900,-60.02170,10.50&memo=' + encodeURIComponent('마나우스와 아마존 열대 우림'),
    skyNote: '핀 위치로 열립니다.',
    photos: [
      photo('manaus-1', 960, 613, '마나우스 근처의 아마존 열대 우림과 강.', '빽빽한 숲 사이로 넓은 강이 흐르는 모습을 하늘에서 찍은 사진', 'Neil Palmer/CIAT', cc('by-sa', '2.0'), 'Amazon_CIAT_(2).jpg'),
      photo('manaus-2', 960, 638, '위에서 내려다본 숲. 나무갓이 땅을 거의 다 덮습니다.', '초록 나무갓이 빈틈없이 이어지고 그 사이로 검은 물길이 지나는 항공 사진', 'Neil Palmer/CIAT', cc('by-sa', '2.0'), 'Amazon5.jpg')
    ],
    field: tube('아마존의 뇌우 소리', 'George Vlad', 'George Vlad Massive thunderstorm in the Amazon rainforest', 'R8lLynze4Oo'),
    song: tube('최유리, 숲', '쇼파르엔터테인먼트', '최유리 숲 Lyric Video 쇼파르엔터테인먼트', '7ihLv8_Vd-4',
      { why: '숲이 되어 주겠다는 노래입니다. 숲을 내어주는 쪽의 마음을 떠올려 봅니다.' })
  },
  serengeti: {
    sky: '../skyview/#mode=world&base=satlabel&pin=-2.43000,34.82000,9.50&memo=' + encodeURIComponent('세렝게티 사바나 초원'),
    skyNote: '핀 위치로 열립니다.',
    photos: [
      photo('serengeti-1', 960, 553, '건기인 8월의 세렝게티. 마른 풀밭에 나무가 드문드문 서 있습니다.', '누런 풀밭 한가운데 우산 모양 나무 한 그루가 서 있는 초원 사진', 'Bjørn Christian Tørrissen', cc('by-sa', '3.0'), 'Serengeti-Landscape-2012.JPG')
    ],
    field: tube('초원으로 돌아오는 누 떼', 'BBC', 'BBC Wildebeest return to grassland plains Nature\'s Great Events The Great Migration', 'AU2cgVStyQ0'),
    song: tube('CCR, Have You Ever Seen the Rain', 'CCRVEVO', 'Creedence Clearwater Revival Have You Ever Seen The Rain Official Lyric Video', 'g4flAZEgtjs',
      { why: '맑은 날의 비를 묻는 노래입니다. 비가 계절을 나누는 초원과 이어 봅니다.' })
  },
  sahara: {
    sky: '../skyview/#city=douz', skyNote: '사하라 북쪽 관문 두즈로 열립니다.',
    photos: [
      photo('sahara-1', 960, 721, '3월의 두즈 부근 사막. 식물이 아주 드뭅니다.', '물결무늬가 있는 모래언덕에 작은 덤불이 몇 개 보이는 사막 사진', 'Pa681998', cc('by-sa', '4.0'), 'Sand_desert_near_Douz.jpg')
    ],
    field: tube('사하라 모래언덕의 바람 소리', 'George Vlad', 'George Vlad True sound of the Sahara desert Soft wind in the sand dunes', 'myKHHlX2NAY'),
    song: tube('QWER, 내 이름 맑음', 'QWER', 'QWER 내 이름 맑음 Official MV', 'AlirzLFEHUI',
      { why: '이름은 맑음인데 속은 흐린 노래입니다. 늘 맑은 하늘이 왜 큰 일교차를 만드는지 이어 봅니다.' })
  },
  santorini: {
    sky: '../skyview/#city=santorini', skyNote: '칼데라와 이아 마을이 보입니다.',
    photos: [
      photo('santorini-1', 960, 579, '7월의 이아 마을. 마른 언덕 위에 흰 집이 모여 있습니다.', '누렇게 마른 비탈 위로 흰 벽의 집과 풍차가 층층이 늘어선 마을 사진', 'Norbert Nagel', cc('by-sa', '3.0'), 'Oia_-_Santorini_-_Greece_-_16.jpg')
    ],
    field: tube('이아 마을 둘러보기', 'Rick Steves\' Europe', 'Rick Steves Santorini Greece Idyllic Oia', 'lTESJKYKA3Y'),
    song: tube('한로로, 입춘', '한로로 HANRORO', '한로로 입춘 MV', 'pNi9PjmbUrI',
      { why: '겨울 끝에 봄을 기다리는 노래입니다. 겨울비에 푸르러지는 지중해의 언덕과 견주어 봅니다.' })
  },
  svalbard: {
    sky: '../skyview/#city=longyearbyen', skyNote: '북위 78° 롱위에아르뷔엔으로 열립니다.',
    photos: [
      photo('svalbard-1', 960, 540, '7월의 툰드라. 나무가 없고 골짜기에 눈이 남아 있습니다.', '나무 없는 갈색과 초록 비탈에 흰 눈이 줄무늬로 남은 산 사진', 'AWeith', cc('by-sa', '4.0'), 'Tundra_at_Adventfjord,_Svalbard.jpg'),
      photo('svalbard-2', 960, 537, '4월의 설원. 강한 바람이 눈을 깎아 만든 무늬입니다.', '바람에 깎여 물결처럼 솟은 눈이 넓게 펼쳐진 설원 사진', 'Bjørn Christian Tørrissen', cc('by-sa', '4.0'), 'Svalbard-Sastrugi-Snow.jpg')
    ],
    field: tube('스발바르의 밤과 오로라', 'Cecilia Blomdahl', 'Cecilia Blomdahl 9 PM Under the Northern Lights on Svalbard', '_POW8-jCpPk'),
    song: tube('백예린, Antifreeze', 'Yerin Baek', 'Yerin Baek 백예린 Antifreeze Lyric Video official', '74_yqNBhQbA',
      { why: '눈보라에도 얼어붙지 않겠다는 노래입니다. 추위 속에서 집과 옷을 바꾼 사람들을 떠올려 봅니다.' })
  },
  hwasun: {
    sky: '../skyview/#r=12760', skyNote: '화순군 경계와 함께 열립니다.',
    photos: [
      photo('hwasun-1', 960, 720, '운주사 골짜기 너머로 겹겹이 이어지는 화순의 산줄기.', '짙은 숲이 덮은 골짜기에 절과 석탑이 있고 멀리 산 능선이 겹친 사진', 'Fred Ojardias', cc('by', '2.0'), 'Korea-Unjusa-01.jpg'),
      photo('hwasun-2', 960, 540, '화순 고인돌 유적의 핑매바위.', '풀밭 위에 놓인 집채만 한 덮개돌 고인돌 사진', 'G41rn8', cc('by-sa', '4.0'), 'Hwasun_Dolmen_IMG_20161001_140032.jpg')
    ],
    field: tube('화순 11경', '화순군청', '화순군청 화순군 대표 관광지 화순11경', '9M_yaeedIGo'),
    song: tube('거북이, 사계', 'MBCkpop', '거북이 사계 음악캠프 20020810 MBCkpop', 'BN7AcBRiOHc',
      { why: '봄부터 겨울까지 한 해를 노래합니다. 사계절이 뚜렷한 우리 기후와, 쉬지 못한 노동자의 마음을 함께 듣습니다.' })
  },
  london: {
    sky: '../skyview/#city=london', skyNote: '템스강과 시내 공원이 보입니다.',
    photos: [
      photo('london-1', 960, 540, '11월 초의 하이드 파크. 길은 젖어 있고 잔디는 푸릅니다.', '비에 젖은 산책로 양쪽으로 푸른 잔디와 노랗게 물든 큰 나무가 늘어선 공원 사진', 'WFan', cc('by-sa', '4.0'), '20191102_Hyde_Park_2.jpg')
    ],
    field: look('템스강 남쪽 강변 걷기', "Rick Steves' Europe", "Rick Steves' Europe London England South Bank", 'HrutYNbElOk'),
    song: look('폴킴, 비', '뉴런뮤직', '폴킴 비 뉴런뮤직 MV', 'Q0sGc0WUago',
      { why: '빗소리에 그리운 사람을 떠올리는 노래입니다. 비가 잦은 도시의 하루와 이어 봅니다.' })
  },
  ulaanbaatar: {
    sky: '../skyview/#city=ulaanbaatar', skyNote: '도시와 둘레의 초원이 보입니다.',
    photos: [
      photo('ulaanbaatar-1', 960, 720, '울란바토르 북쪽 셀렝게 지방의 7월 초원. 나무가 거의 없습니다.', '낮은 언덕이 겹겹이 이어지는 초록 풀밭 위로 뭉게구름이 뜬 사진', 'Arabsalam', cc('by-sa', '4.0'), 'AimagSelenge4.JPG')
    ],
    field: look('몽골의 유목 생활', 'National Geographic', 'National Geographic Mongolia nomads', 'Q_ME77BeKGE'),
    song: look('김동률, 출발', '뮤직팜', '김동률 출발 뮤직팜 Music Farm', '6TZ_GLJlD84',
      { why: '낯선 길을 걸어 떠나는 노래입니다. 풀을 따라 옮겨 다니는 유목민의 길을 떠올려 봅니다.' })
  },
  sapporo: {
    sky: '../skyview/#city=sapporo', skyNote: '시내와 서쪽 산지가 보입니다.',
    photos: [
      photo('sapporo-1', 960, 720, '2월의 홋카이도 대학. 눈이 두껍게 쌓여 있습니다.', '잎이 진 큰 나무들 사이로 하얀 눈이 두껍게 덮인 교정 사진', 'ノボホショコロトソ', cc('by', '4.0'), 'Main_Street_of_Hokkaido_University_in_winter.jpg')
    ],
    field: look('삿포로 눈 축제', '札幌市公式チャンネル', '札幌市公式チャンネル さっぽろ雪まつり', '7N3hvxT7HGo'),
    song: look('정승환, 눈사람', '안테나', '정승환 눈사람 안테나 MV', '5U_rbLPhY9U',
      { why: '봄이 오면 녹을 눈사람의 마음을 담은 노래입니다. 눈이 오래 남는 도시의 겨울과 이어 봅니다.' })
  },
  sejong: {
    sky: '../skyview/#city=kingsejong', skyNote: '킹조지섬의 기지 위치로 열립니다.',
    photos: [
      photo('sejong-1', 960, 640, '세종과학기지가 있는 킹조지섬의 11월 바닷가. 이곳은 봄인데도 눈이 덮여 있습니다.', '눈 덮인 비탈과 검은 바위 너머로 안개 낀 바다가 보이는 남극 섬 사진', 'Stefan Brending', { license: 'CC BY-SA 3.0 DE', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/de/' }, '2024_King_George_Island_-_by_2eight_-_7DS8692.jpg')
    ],
    field: look('세종과학기지의 하루', '극지연구소', '극지연구소 남극 세종과학기지 브이로그', 'IAGi0C_dFPQ'),
    song: look('윤하, 오르트구름', 'YOUNHA OFFICIAL', '윤하 오르트구름 YOUNHA OFFICIAL', 'TqFLIZG_aXA',
      { why: '끝을 알 수 없는 곳으로 나아가는 탐사의 노래입니다. 남극에서 한 해를 보내는 대원들을 떠올려 봅니다.' })
  },
  sydney: {
    sky: '../skyview/#city=sydney', skyNote: '시드니항과 태평양 해안이 보입니다.',
    photos: [
      photo('sydney-1', 960, 641, '하늘에서 본 시드니항. 바닷가 숲이 일 년 내내 푸릅니다.', '큰 아치 다리와 흰 지붕의 오페라 하우스가 있는 항구를 하늘에서 찍은 사진', 'Jorge Láscar', cc('by', '2.0'), 'Sydney_Harbour_Bridge_and_Opera_House_as_seen_from_an_airplane_(29102154375).jpg')
    ],
    field: look('하늘과 바다에서 본 시드니', 'Australia', 'Australia Tourism Australia Sydney', 'Mm1tqnY-bn4'),
    song: look('볼빨간사춘기, 여행', '1theK', '볼빨간사춘기 여행 1theK MV', 'xRbPAVnqtcs',
      { why: '훌쩍 떠나는 마음을 노래합니다. 1월에 떠나면 여름을 만나는 까닭을 물어봅니다.' })
  },
  quito: {
    sky: '../skyview/#city=quito', skyNote: '안데스 산지 사이의 고원 도시가 보입니다.',
    photos: [
      photo('quito-1', 960, 720, '6월의 키토. 고원의 비탈까지 집이 빼곡합니다.', '구름 낀 하늘 아래 산비탈을 따라 집들이 층층이 들어선 도시 사진', 'Arabsalam', cc('by-sa', '4.0'), 'Altstadt_Quito_Ecuador_871.jpg')
    ],
    field: look('하늘에서 본 키토', 'Quito Turismo', 'Quito Turismo Quito Ecuador', 'sJWpCPughvs'),
    song: look('버스커 버스커, 벚꽃 엔딩', 'STONE MUSIC', '버스커 버스커 벚꽃 엔딩 Stone Music', 'tXV7dfvSefo',
      { why: '짧은 봄을 노래합니다. 일 년 내내 봄 같은 도시에도 봄노래가 있을지 물어봅니다.' })
  }
};
