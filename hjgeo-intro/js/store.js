/* 이 탭에만 남기는 진행 기록. 선택과 단계 외에는 저장하지 않는다.
   여러 반이 같은 태블릿을 쓰므로 탭을 닫으면 사라지는 sessionStorage를 쓴다. */
(function (WG) {
  const PREFIX = 'hjgeo.intro.v1.', key = code => PREFIX + code;
  WG.store = {
    load(code) {
      try { return JSON.parse(sessionStorage.getItem(key(code))) || {}; } catch (e) { return {}; }
    },
    // pick: 첫 선택, item: 마지막 문항 선택, step: 보고 있는 단계, reach: 열린 단계
    save(code, s) {
      try { sessionStorage.setItem(key(code), JSON.stringify({ pick: s.pick, item: s.item, step: s.step, reach: s.reach })); } catch (e) { /* 저장이 막힌 기기에서도 수업은 계속 */ }
    },
    clear(code) {
      try { sessionStorage.removeItem(key(code)); } catch (e) { /* 위와 같음 */ }
    },
    // 다음 반 초기화: 모든 앱의 기록을 지운다
    clearAll() {
      try { Object.keys(sessionStorage).filter(k => k.startsWith(PREFIX)).forEach(k => sessionStorage.removeItem(k)); } catch (e) { /* 위와 같음 */ }
    }
  };
  // 주소에 reset=1이 있으면 화면을 그리기 전에 지우고, 새로고침 때 또 지우지 않도록 주소에서 뺀다
  const query = new URLSearchParams(location.search);
  if (query.get('reset') === '1') {
    WG.store.clearAll();
    query.delete('reset');
    const rest = query.toString();
    history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
  }
})(window.WG = window.WG || {});
