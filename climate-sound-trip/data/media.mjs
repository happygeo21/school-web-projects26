/* 지역별 현장 자료: SkyView 주소, 사진(출처·라이선스), 유튜브 링크
   - sky: skyview/core/url.mjs에 정의된 주소 규칙만 쓴다(city, r, mode=world와 pin).
   - tube(): 영상을 바로 연다. 영상이 내려가면 그 항목에 { kind: 'search' }를 넣어 유튜브 검색 결과로 돌린다.
     video 12개는 2026-12-29에 공개 상태와 채널 이름(oEmbed 200), 재생 가능 상태(별도 독립 검증)를 확인했다.
     수업 전에는 교사가 한 번 재생해 본다. 세렝게티 현장 영상의 원제목 철자는 Wildebeast다. */
const tube = (label, channel, query, video, extra = {}) => { const kind = extra.kind || 'direct'; return { label, channel, video, ...extra, kind, url: kind === 'direct' ? 'https://www.youtube.com/watch?v=' + video : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query) }; };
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
  }
};
