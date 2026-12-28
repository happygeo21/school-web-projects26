/* 지역별 현장 자료: SkyView 주소, 사진(출처·라이선스), 유튜브 링크
   - sky: skyview/core/url.mjs에 정의된 주소 규칙만 쓴다(city, r, mode=world와 pin).
   - kind가 'direct'면 직접 열어 확인한 영상, 'search'면 유튜브 검색 결과로 연결한다. */
const search = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

export const MEDIA = {
  manaus: {
    sky: '../skyview/#mode=world&base=satlabel&pin=-3.11900,-60.02170,10.50&memo=' + encodeURIComponent('마나우스와 아마존 열대 우림'),
    skyNote: '핀 위치로 열립니다.', photos: [],
    field: { label: '열대 우림 빗소리', kind: 'search', url: search('Amazon rainforest rain sounds') },
    song: { label: '최유리, 숲', why: '숲이 되어 주겠다는 노래입니다. 숲을 내어주는 쪽의 마음을 떠올려 봅니다.', kind: 'search', url: search('최유리 숲 공식') }
  },
  serengeti: {
    sky: '../skyview/#mode=world&base=satlabel&pin=-2.43000,34.82000,9.50&memo=' + encodeURIComponent('세렝게티 사바나 초원'),
    skyNote: '핀 위치로 열립니다.', photos: [],
    field: { label: '세렝게티 초원의 동물', kind: 'search', url: search('Serengeti great migration documentary') },
    song: { label: 'CCR, Have You Ever Seen the Rain', why: '맑은 날의 비를 묻는 노래입니다. 비가 계절을 나누는 초원과 이어 봅니다.', kind: 'search', url: search('Creedence Clearwater Revival Have You Ever Seen The Rain official') }
  },
  sahara: {
    sky: '../skyview/#city=douz', skyNote: '사하라 북쪽 관문 두즈로 열립니다.', photos: [],
    field: { label: '사하라 모래언덕과 바람', kind: 'search', url: search('Sahara desert dunes wind 4K') },
    song: { label: 'QWER, 내 이름 맑음', why: '이름은 맑음인데 속은 흐린 노래입니다. 늘 맑은 하늘이 왜 큰 일교차를 만드는지 이어 봅니다.', kind: 'search', url: search('QWER 내 이름 맑음 MV') }
  },
  santorini: {
    sky: '../skyview/#city=santorini', skyNote: '칼데라와 이아 마을이 보입니다.', photos: [],
    field: { label: '산토리니 해안과 마을', kind: 'search', url: search('Santorini Greece drone 4K') },
    song: { label: '한로로, 입춘', why: '겨울 끝에 봄을 기다리는 노래입니다. 겨울비에 푸르러지는 지중해의 언덕과 견주어 봅니다.', kind: 'search', url: search('한로로 입춘 MV') }
  },
  svalbard: {
    sky: '../skyview/#city=longyearbyen', skyNote: '북위 78° 롱위에아르뷔엔으로 열립니다.', photos: [],
    field: { label: '스발바르의 극야와 오로라', kind: 'search', url: search('Svalbard polar night aurora') },
    song: { label: '백예린, Antifreeze', why: '눈보라에도 얼어붙지 않겠다는 노래입니다. 추위 속에서 집과 옷을 바꾼 사람들을 떠올려 봅니다.', kind: 'search', url: search('백예린 Antifreeze') }
  },
  hwasun: {
    sky: '../skyview/#r=12760', skyNote: '화순군 경계와 함께 열립니다.', photos: [],
    field: { label: '화순의 자연과 유적', kind: 'search', url: search('화순 고인돌 운주사 적벽 풍경') },
    song: { label: '거북이, 사계', why: '봄부터 겨울까지 한 해를 노래합니다. 사계절이 뚜렷한 우리 기후와, 쉬지 못한 노동자의 마음을 함께 듣습니다.', kind: 'search', url: search('거북이 사계') }
  }
};
