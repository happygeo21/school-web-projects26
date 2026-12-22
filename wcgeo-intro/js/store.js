/* 이 기기에만 남기는 진행 기록. 선택과 단계 외에는 저장하지 않는다. */
(function (WG) {
  const key = code => 'wcgeo.intro.v1.' + code;
  WG.store = {
    load(code) {
      try { return JSON.parse(localStorage.getItem(key(code))) || {}; } catch (e) { return {}; }
    },
    // pick: 첫 선택, item: 마지막 문항 선택, step: 보고 있는 단계, reach: 열린 단계
    save(code, s) {
      try { localStorage.setItem(key(code), JSON.stringify({ pick: s.pick, item: s.item, step: s.step, reach: s.reach })); } catch (e) { /* 저장이 막힌 기기에서도 수업은 계속 */ }
    },
    clear(code) {
      try { localStorage.removeItem(key(code)); } catch (e) { /* 위와 같음 */ }
    }
  };
})(window.WG = window.WG || {});
