/* 위성 과거·현재 비교(Esri World Imagery Wayback) — 시범 3곳 (두 지도가 함께 읽음)
   - 근거: docs/skyview/2026-12-review.md 3-4, 기록: docs/skyview/2026-12-wayback-log.md
   - 과거 영상은 Wayback 릴리스 10번(2014-02-20 판)입니다. 보관본은 2014년 2월 판이 가장 오래된 것입니다.
     '판(릴리스) 날짜'는 Esri가 그 모자이크를 공개한 날이고, 실제 촬영일은 이보다 이를 수 있습니다.
     (촬영일 메타데이터 서버 metadata.maptiles.arcgis.com 은 작업 환경에서 확인하지 못함 → 화면에도 그렇게 씀)
   - 2014년 판은 확대 14 이상에서만 고해상도이고, 그보다 멀리서는 더 오래된 저해상도 영상이 섞입니다.
   - 현재 영상은 페이지의 기본 위성 지도(Esri World Imagery)를 그대로 씁니다.
   - 대상 좌표는 OpenStreetMap(ODbL) 객체 번호를 src로 적었습니다(Nominatim, 2026-12-16 확인).
   - 두바이 팜 주메이라(2001~2006 조성)·선전(1980~90년대 성장)은 2014년 이전에 이미 바뀌어 대상에서 뺐습니다. */
const SKYVIEW_WAYBACK = {
  past: { release: 10, date: '2014-02-20', label: '2014년' },
  tiles: 'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{z}/{y}/{x}',
  /* 판별 원본 출처 문구는 확인하지 못해(공식 메타데이터 서버 접속 불가) 서비스 이름과 Esri 표기만 적는다 */
  credit: 'Powered by Esri · World Imagery Wayback(2014-02-20 판) · Source: Esri and its imagery providers',
  sites: [
    { page: 'world', key: 'singapore', alias: ['tuas'], name: '투아스 항만 매립지', lat: 1.2415568, lng: 103.6161910, zoom: 14.2,
      src: 'OSM way/1004233257 · Tuas Mega Port, Singapore',
      note: '바다를 메워 새 컨테이너 항만(투아스 항)을 만들고 있습니다. 2014년 판에서는 바다였던 곳이 지금은 부두와 야적장입니다.',
      q: '좁은 국토의 싱가포르는 왜 바다를 메워 항만을 서쪽 끝 투아스로 모으고 있을까?' },
    { page: 'korea', key: '36110', alias: ['36'], name: '세종 행정중심복합도시', lat: 36.5039066, lng: 127.2644961, zoom: 14.0,
      src: 'OSM node/3817526666 · 정부세종청사, 세종특별자치시 어진동',
      note: '정부세종청사 주변입니다. 2014년 판에서는 공사 중인 땅과 논밭이 많았고, 지금은 아파트 단지와 도로망이 들어섰습니다. 2014년 판 일부에는 흑백·저해상도 영상이 섞여 있습니다.',
      q: '행정 기능을 옮겨 만든 신도시는 10여 년 동안 토지 이용이 어떻게 바뀌었을까?' },
    { page: 'korea', key: '28185', name: '송도국제도시 매립지', lat: 37.3932746, lng: 126.6395623, zoom: 14.0,
      src: 'OSM relation/8520267 · 송도 센트럴파크, 인천광역시 연수구',
      note: '갯벌을 메워 만든 송도국제도시의 센트럴파크 주변입니다. 2014년 판의 빈 매립지에 지금은 고층 건물이 늘어섰습니다.',
      q: '갯벌을 메워 만든 신도시는 어떤 이익과 환경 문제를 함께 낳았을까?' }
  ]
};

/* 화면 부품: 지도 위에 2014년 판을 겹치고, 밀대로 불투명도를 바꿔 현재와 견준다 */
const SkyviewWayback = (function () {
  let ctx = null;          // { map, page, setBasemap, flyTo }
  let active = null;       // 지금 비교 중인 대상
  let panel = null;
  const LAYER = 'wayback-past', SRC = 'wayback-past';

  /* key: 대상의 데이터 코드, alias: 같은 대상을 가리키는 다른 코드(투아스 도시 → 싱가포르 비교, 세종특별자치시 시·도 → 세종시) */
  function siteFor (page, key) { return SKYVIEW_WAYBACK.sites.find(s => s.page === page && (s.key === key || (s.alias || []).includes(key))) || null; }
  function esc (s) { return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); }

  function css () {
    if (document.getElementById('wb-style')) return;
    const st = document.createElement('style');
    st.id = 'wb-style';
    st.textContent = [
      '#wbPanel{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:60;width:min(440px,calc(100vw - 20px));box-sizing:border-box;',
      'background:rgba(10,18,26,.92);color:#eef4f8;border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:10px 12px 9px;',
      'box-shadow:0 8px 28px rgba(0,0,0,.45);font-size:13px;line-height:1.45;backdrop-filter:blur(6px)}',
      '#wbPanel[hidden]{display:none}',
      '#wbPanel .wb-h{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px}',
      '#wbPanel .wb-h span{flex:1;min-width:0}',
      '#wbPanel button{font:inherit;color:inherit;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);border-radius:8px;min-height:32px;padding:0 10px;cursor:pointer}',
      '#wbPanel button:hover,#wbPanel button:focus-visible{border-color:#7fd1ff;background:rgba(255,255,255,.16)}',
      '#wbPanel .wb-row{display:flex;align-items:center;gap:8px;margin-top:8px}',
      '#wbPanel input[type=range]{flex:1;min-width:0;accent-color:#7fd1ff;height:28px}',
      '#wbPanel .wb-end{font-size:12px;white-space:nowrap;opacity:.9}',
      '#wbPanel .wb-note{margin:6px 0 0;font-size:12px;color:#c9d6df}',
      '#wbPanel .wb-q{margin:4px 0 0;font-size:12px;color:#ffe08a}',
      '#wbPanel .wb-warn{margin:4px 0 0;font-size:11.5px;color:#ffb38a}',
      '#wbPanel .wb-warn:empty{display:none}',
      '#wbPanel .wb-cr{margin:6px 0 0;font-size:10.5px;color:#9fb0bc}',
      /* PC는 설명이 늘 보이므로 「설명」 단추는 휴대폰·태블릿에서만 쓴다(화면 분기점을 app.css와 같은 900px로 맞춤) */
      '#wbPanel #wbMore{display:none}',
      '@media (max-width:900px),(max-width:1400px) and (pointer:coarse){body.wb-on #cityCard{display:none !important}#wbPanel{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);max-height:60dvh;overflow:auto}#wbPanel .wb-row{flex-wrap:wrap}#wbPanel button{min-height:44px}#wbPanel .wb-note,#wbPanel .wb-q{display:none}#wbPanel.more .wb-note,#wbPanel.more .wb-q{display:block}}',
      '@media (max-width:900px),(max-width:1400px) and (pointer:coarse){#wbPanel #wbMore{display:inline-block}}'
    ].join('');
    document.head.appendChild(st);
  }

  function buildPanel () {
    if (panel) return panel;
    css();
    panel = document.createElement('section');
    panel.id = 'wbPanel';
    panel.hidden = true;
    panel.setAttribute('aria-label', '위성 과거·현재 비교');
    panel.innerHTML =
      '<div class="wb-h">🛰️ <span id="wbTitle"></span><button type="button" id="wbMore" aria-expanded="false" title="설명 보기">설명</button><button type="button" id="wbClose" aria-label="비교 닫기">닫기</button></div>' +
      '<div class="wb-row"><span class="wb-end">' + SKYVIEW_WAYBACK.past.label + '</span>' +
      '<input type="range" id="wbRange" min="0" max="100" step="1" value="100" aria-label="2014년 영상 불투명도(오른쪽으로 갈수록 현재)">' +
      '<span class="wb-end">현재</span></div>' +
      '<div class="wb-row"><button type="button" id="wbPast">' + SKYVIEW_WAYBACK.past.label + ' 보기</button><button type="button" id="wbNow">현재 보기</button><button type="button" id="wbBlink">번갈아 보기</button></div>' +
      '<p class="wb-note" id="wbNote"></p><p class="wb-q" id="wbQ"></p><p class="wb-warn" id="wbWarn"></p>' +
      '<p class="wb-cr">과거: ' + esc(SKYVIEW_WAYBACK.credit) + '. 판 날짜는 공개일이며 실제 촬영일은 더 이를 수 있습니다. 위치: OpenStreetMap(ODbL).</p>';
    document.body.appendChild(panel);
    const range = panel.querySelector('#wbRange');
    range.addEventListener('input', () => { stopBlink(); applyMix(); });
    range.addEventListener('change', notify);
    panel.querySelector('#wbPast').addEventListener('click', () => { stopBlink(); range.value = 0; applyMix(); notify(); });
    panel.querySelector('#wbNow').addEventListener('click', () => { stopBlink(); range.value = 100; applyMix(); notify(); });
    panel.querySelector('#wbBlink').addEventListener('click', toggleBlink);
    panel.querySelector('#wbClose').addEventListener('click', () => close());
    panel.querySelector('#wbMore').addEventListener('click', e => {
      const on = panel.classList.toggle('more');
      e.currentTarget.setAttribute('aria-expanded', String(on));
      e.currentTarget.textContent = on ? '접기' : '설명';
    });
    return panel;
  }

  let blinkT = null;
  function toggleBlink () {
    if (blinkT) { stopBlink(); return; }
    const range = panel.querySelector('#wbRange');
    range.value = 0; applyMix();
    blinkT = setInterval(() => { range.value = Number(range.value) < 50 ? 100 : 0; applyMix(); }, 1200);
    panel.querySelector('#wbBlink').setAttribute('aria-pressed', 'true');
  }
  function stopBlink () {
    if (blinkT) { clearInterval(blinkT); blinkT = null; }
    if (panel) panel.querySelector('#wbBlink').setAttribute('aria-pressed', 'false');
  }

  /* 공유 링크용: 비교 상태가 바뀌면 페이지에 알린다(주소 #...&wb=밀대값) */
  function notify () { if (ctx && typeof ctx.onChange === 'function') { try { ctx.onChange(); } catch (e) {} } }

  /* 밀대 0 = 2014년만, 100 = 현재만 */
  function applyMix () {
    if (!ctx || !panel) return;
    const v = Number(panel.querySelector('#wbRange').value);
    try { ctx.map.setPaintProperty(LAYER, 'raster-opacity', 1 - v / 100); } catch (e) {}
    if (typeof window !== 'undefined' && window.__mapState) window.__mapState.wayback = active ? { key: active.key, mix: v } : null;
  }

  function checkZoom () {
    if (!active || !panel) return;
    let z = 0;
    try { z = ctx.map.getZoom(); } catch (e) {}
    panel.querySelector('#wbWarn').textContent = z < 13.5
      ? '지금은 멀리서 보고 있어 2014년 판에 더 오래된 저해상도 영상이 섞입니다. 확대 14 이상에서 비교하세요.' : '';
  }

  function addLayer () {
    const m = ctx.map;
    try {
      if (!m.getSource(SRC)) m.addSource(SRC, { type: 'raster', tiles: [SKYVIEW_WAYBACK.tiles], tileSize: 256, minzoom: 0, maxzoom: 19,
        attribution: SKYVIEW_WAYBACK.credit });
      if (!m.getLayer(LAYER)) m.addLayer({ id: LAYER, type: 'raster', source: SRC, paint: { 'raster-opacity': 0, 'raster-fade-duration': 0 } },
        m.getLayer('labels') ? 'labels' : undefined);
    } catch (e) { /* 지도가 없는 기기 */ }
  }
  function removeLayer () {
    const m = ctx && ctx.map; if (!m) return;
    try { if (m.getLayer(LAYER)) m.removeLayer(LAYER); } catch (e) {}
    try { if (m.getSource(SRC)) m.removeSource(SRC); } catch (e) {}
  }

  function open (site, mix) {
    if (!ctx || !site) return;
    buildPanel();
    active = site;
    /* 라벨 없는 위성으로 바꿔 두 영상을 같은 조건에서 견준다 */
    if (ctx.setBasemap) ctx.setBasemap('sat');
    addLayer();
    panel.querySelector('#wbTitle').textContent = site.name + ' · ' + SKYVIEW_WAYBACK.past.label + ' ↔ 현재';
    panel.querySelector('#wbNote').textContent = site.note;
    panel.querySelector('#wbQ').textContent = '탐구 질문 · ' + site.q;
    const m0 = Number(mix);
    /* 공유 링크로 열면 그 밀대값, 아니면 먼저 2014년 모습을 보여 준다 */
    panel.querySelector('#wbRange').value = (mix != null && mix !== '' && isFinite(m0)) ? Math.max(0, Math.min(100, Math.round(m0))) : 0;
    panel.hidden = false;
    document.body.classList.add('wb-on');   // 휴대폰: 비교하는 동안 도시 카드를 숨겨 지도를 넓게 본다
    applyMix();
    if (ctx.flyTo) ctx.flyTo(site);
    try { ctx.map.on('zoomend', checkZoom); ctx.map.on('moveend', checkZoom); } catch (e) {}
    setTimeout(checkZoom, 50);
    notify();
  }

  function close () {
    const was = !!active;
    stopBlink();
    removeLayer();
    active = null;
    if (panel) panel.hidden = true;
    document.body.classList.remove('wb-on');
    try { ctx.map.off('zoomend', checkZoom); ctx.map.off('moveend', checkZoom); } catch (e) {}
    if (typeof window !== 'undefined' && window.__mapState) window.__mapState.wayback = null;
    if (was) notify();
  }

  let keyBound = false;
  function onKey (e) { if (e.key === 'Escape' && active) { e.preventDefault(); close(); } }
  return {
    mount (o) { ctx = o; if (typeof document !== 'undefined' && !keyBound) { keyBound = true; document.addEventListener('keydown', onKey); } },
    site (key) { return ctx ? siteFor(ctx.page, key) : null; },
    /* 카드의 연결 줄에 넣을 버튼 HTML(대상이 아니면 빈 문자열) */
    linkHTML (key) {
      const s = ctx ? siteFor(ctx.page, key) : null;
      return s ? '<a href="#" class="wb-open" data-wb="' + esc(s.key) + '" role="button">🛰️ ' + SKYVIEW_WAYBACK.past.label + ' 위성과 비교: ' + esc(s.name) + '</a>' : '';
    },
    bind (root) {
      if (!root) return;
      root.querySelectorAll('.wb-open').forEach(a => a.addEventListener('click', e => { e.preventDefault(); open(siteFor(ctx.page, a.dataset.wb)); }));
    },
    /* 다른 곳을 고르면 비교를 닫는다(alias로 열린 같은 대상은 그대로 둔다) */
    sync (key) { const s = ctx && key ? siteFor(ctx.page, key) : null; if (active && (!s || s.key !== active.key)) close(); },
    open (key, mix) { open(ctx ? siteFor(ctx.page, key) : null, mix); },
    /* 공유 링크에 담을 현재 상태(열려 있지 않으면 null) */
    state () { return active && panel ? { key: active.key, mix: Number(panel.querySelector('#wbRange').value) } : null; },
    close,
    isOpen () { return !!active; }
  };
})();
if (typeof window !== 'undefined') { window.SKYVIEW_WAYBACK = SKYVIEW_WAYBACK; window.SkyviewWayback = SkyviewWayback; }
