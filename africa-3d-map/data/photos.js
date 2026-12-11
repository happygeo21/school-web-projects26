/* =====================================================================
   명소 사진 · 구글 지도 검색어
   ---------------------------------------------------------------------
   사진은 모두 위키미디어 공용(Wikimedia Commons)의 재사용 허용 파일
   (CC BY · CC BY-SA · CC0 · 퍼블릭 도메인)이다. 화면에는 작가·라이선스·
   촬영일과 원본 파일 페이지 링크를 함께 표시한다(라이선스 표시 의무).
   - 영어 위키백과 문서 대표 사진이나 공용 검색에서 장소 이름이 분명한
     파일만 골랐다. 사람 얼굴이 크게 나오는 마을·공연 장소는 사진을 넣지 않았다.
   - date: 파일 정보의 촬영일. '업로드'로 시작하면 촬영일이 없어 업로드일을 적었다.
     null 이면 날짜 정보가 없는 파일이다.
   - q: 구글 지도에서 장소를 찾을 검색어(API 키 없는 공개 검색 링크에 쓴다).
     q가 없는 지점은 앱 좌표로 구글 지도를 연다.
   이미지는 위키미디어 서버에서 바로 불러오며(지연 로딩), 저장소에 파일을 넣지 않는다.
   ===================================================================== */
window.AFRICA_PHOTOS = {
  /* ── 케냐 ── */
  rift:        { q:'Great Rift Valley viewpoint Limuru Kenya' },
  naivasha:    { q:'Lake Naivasha, Kenya',
                 file:'Boat on Lake Naivasha.jpg', by:'Sabina Müller', lic:'CC BY-SA 4.0', date:'2020-01' },
  crescent:    { q:'Crescent Island Game Sanctuary, Naivasha',
                 file:'Morning visit to Crescent Island (13855175483).jpg', by:'Peter Dowley', lic:'CC BY 2.0', date:'2014-04' },
  nmuseum:     { q:'Nairobi National Museum',
                 file:'The National Museums of Kenya - Nairobi 02.jpg', by:'KeMang??', lic:'CC BY 4.0', date:'2025-08' },
  kicc:        { q:'Kenyatta International Convention Centre, Nairobi',
                 file:'Kenyatta International Convention Centre (KICC), Nairobi.jpg', by:'Spartan photographers', lic:'CC BY 4.0', date:'2026-11' },
  giraffe:     { q:'Giraffe Centre, Nairobi',
                 file:'Giraffe Centre August 2025 04.jpg', by:'Samwalton9', lic:'CC BY 4.0', date:'2025-08' },
  karen:       { q:'Karen Blixen Museum, Nairobi',
                 file:'Karen Blixen Museum 05.JPG', by:'Ruslik0', lic:'CC BY-SA 4.0', date:'2015-05' },

  /* ── 탄자니아 ── */
  marangu:     { q:'Marangu Gate, Kilimanjaro National Park',
                 file:'Marangu Gate in Kilimanjaro Park 001.JPG', by:null, lic:'CC BY-SA 3.0', date:null },
  mandara:     { q:'Mandara Hut, Kilimanjaro',
                 file:'Mandara hut 2012 Mt-Krimanjaro.jpg', by:'Uziuzi', lic:'CC BY-SA 4.0', date:'2012-01' },
  materuni:    { q:'Materuni Waterfalls, Moshi',
                 file:'Materuni1.jpg', by:'Czeus25 Masele', lic:'CC BY-SA 4.0', date:'2020-01' },
  chemka:      { q:'Chemka Hot Springs, Tanzania',
                 file:'Chemka Hotsrings 4.jpg', by:'Daniel Msirikale', lic:'CC BY-SA 4.0', date:'2018-04' },
  masaivillage:{ q:'Maasai village Ngorongoro Conservation Area' },
  lodoare:     { q:'Lodoare Gate, Ngorongoro' },
  serengeti:   { q:'Serengeti National Park',
                 file:'Serengeti-Landscape-2012.JPG', by:'Bjørn Christian Tørrissen', lic:'CC BY-SA 3.0', date:'2012-08' },
  ngorongoro:  { q:'Ngorongoro Crater',
                 file:'Ngorongoro-1001-2.jpg', by:'Grahampurse', lic:'CC BY-SA 4.0', date:'업로드 2017-01' },

  /* ── 잔지바르 ── */
  stonetown:   { q:'Stone Town, Zanzibar',
                 file:'Zanzibar sultan palace.jpg', by:'Mbz1', lic:'CC BY-SA 3.0', date:'업로드 2007-04' },
  nungwi:      { q:'Nungwi Beach, Zanzibar',
                 file:'Original 4b713299-08fb-4d32-9299-6844e8a97a78 IMG 20211201 154556.jpg', by:'Sansibar-freundeskreis.de', lic:'CC BY-SA 4.0', date:'2023-11' },
  changgu:     { q:'Prison Island (Changuu), Zanzibar',
                 file:'Prisión, isla Changuu, Tanzania, 2024-05-31, DD 16.jpg', by:'Diego Delso', lic:'CC BY-SA 4.0', date:'2024-05' },
  paje:        { q:'Paje Beach, Zanzibar',
                 file:'Paje beach view.jpg', by:'Asmakilimali', lic:'CC BY-SA 4.0', date:'2018-08' },
  dar:         { q:'Dar es Salaam',
                 file:"St Joseph's Catholic Cathedral (34895613805).jpg", by:'David Stanley', lic:'CC BY 2.0', date:'2017-01' },

  /* ── 짐바브웨 · 보츠와나 ── */
  vicfalls:    { q:'Victoria Falls',
                 file:'Cataratas Victoria, Zambia-Zimbabue, 2018-07-27, DD 04.jpg', by:'Diego Delso', lic:'CC BY-SA 4.0', date:'2018-07' },
  boma:        { q:'The Boma Dinner and Drum Show, Victoria Falls' },
  kasane:      { q:'Kasane, Botswana',
                 file:'Kasane aerial view (2019).jpg', by:'Christine Scholer & Hp.Baumeler', lic:'CC BY-SA 4.0', date:'2019-07' },
  chobe:       { q:'Chobe National Park',
                 file:'Gnus zebras chobe national park.jpg', by:'Gorgo', lic:'퍼블릭 도메인', date:'2010-04' },

  /* ── 나미비아 ── */
  windhoek:    { q:'Christuskirche, Windhoek',
                 file:'Christ Church in Windhoek, Namibia.jpg', by:'Christoph Strässler', lic:'CC BY-SA 2.0', date:'2021-09' },
  rehoboth:    { q:'Rehoboth, Namibia',
                 file:'Rehoboth Bird´s-eye view.jpg', by:'Olga Ernst & Hp.Baumeler', lic:'CC BY-SA 4.0', date:'2017-05' },
  solitaire:   { q:'Solitaire, Namibia',
                 file:'Solitaire (2019).jpg', by:'Hp.Baumeler', lic:'CC BY-SA 4.0', date:'2018-11' },
  sesriem:     { q:'Sesriem Canyon, Namibia',
                 file:'Cañón Sesriem, Sossusvlei, Namibia, 2018-08-06, DD 211-218 PAN.jpg', by:'Diego Delso', lic:'CC BY-SA 4.0', date:'2018-08' },
  elim_dune:   { q:'Elim Dune, Sesriem, Namibia' },
  dune45:      { q:'Dune 45, Namibia',
                 file:'006 Dune 45 in Sossusvlei at sunrise Photo by Giles Laurent.jpg', by:'Giles Laurent', lic:'CC BY-SA 4.0', date:'2025-07' },
  deadvlei:    { q:'Deadvlei, Namibia',
                 file:'Dead Vlei, Sossusvlei, Namibia, 2018-08-06, DD 041-049 PAN.jpg', by:'Diego Delso', lic:'CC BY-SA 4.0', date:'2018-08' },
  swakopmund:  { q:'Swakopmund Jetty, Namibia',
                 file:'Mole, Jetty and Lighthouse Swakopmund, Namibia.jpg', by:'Olga Ernst', lic:'CC BY-SA 4.0', date:'2017-05' },

  /* ── 남아공 ── */
  campsbay:    { q:'Camps Bay, Cape Town',
                 file:'View of Camps Bay.jpg', by:'Andrew Massyn', lic:'퍼블릭 도메인', date:'2007-01' },
  houtbay:     { q:'Duiker Island, Hout Bay',
                 file:'Fur Seals on Duiker Island.JPG', by:'Brian Dell', lic:'퍼블릭 도메인', date:'2008-10' },
  chapmans:    { q:"Chapman's Peak Drive",
                 file:'Chapmans Peak Drive 2.jpg', by:'kallerna', lic:'CC BY-SA 4.0', date:'2019-02' },
  boulders:    { q:'Boulders Beach, Simon\'s Town',
                 file:'Boulders Beach Suedafrika.jpg', by:'Olga Ernst', lic:'CC BY-SA 4.0', date:'2017-01' },
  capepoint:   { q:'Cape of Good Hope',
                 file:'Rt dobre nade, najjugozapadnija točka afričkog kontinenta.jpg', by:'August Dominus', lic:'CC0', date:'2026-11' },
  tablemountain:{ q:'Table Mountain, Cape Town',
                 file:'Table Mountain DanieVDM.jpg', by:'Danie van der Merwe', lic:'CC BY 2.0', date:'2007-02' },
  stellenbosch:{ q:'Stellenbosch, South Africa',
                 file:'Stellenbosch aerial photo from north-west 2024-01.jpg', by:'CJJ2501', lic:'CC0', date:'2024-01' },
  kirstenbosch:{ q:'Kirstenbosch National Botanical Garden',
                 file:'Kirstenbosch National Botanical Garden 2024 7th batch 09.jpg', by:'Discott', lic:'CC BY-SA 4.0', date:'2024-10' }
};
