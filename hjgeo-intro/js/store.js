/* 이 탭에서만 남기는 진행 기록. 창을 닫으면 사라지므로 공용 태블릿에서도 다음 반이 이어 보지 않는다. */
(function (WG) {
  const PREFIX = 'hjgeo.intro.v1.';
  const key = code => PREFIX + code;
  const box = name => { try { return window[name]; } catch (e) { return null; } };
  // hjgeo.intro.v1.* 키만 골라 지운다. 같은 주소의 다른 기록은 건드리지 않는다.
  function wipe(storage) {
    if (!storage) return;
    try {
      const keys = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && k.startsWith(PREFIX)) keys.push(k);
      }
      keys.forEach(k => storage.removeItem(k));
    } catch (e) { /* 저장이 막힌 기기에서도 수업은 계속 */ }
  }
  WG.store = {
    load(code) {
      try { return JSON.parse(sessionStorage.getItem(key(code))) || {}; } catch (e) { return {}; }
    },
    // pick: 첫 선택, item: 마지막 문항 선택, step: 보고 있는 단계, reach: 열린 단계
    save(code, s) {
      try { sessionStorage.setItem(key(code), JSON.stringify({ pick: s.pick, item: s.item, step: s.step, reach: s.reach })); } catch (e) { /* 저장이 막힌 기기에서도 수업은 계속 */ }
    },
    clear(code) {
      for (const name of ['sessionStorage', 'localStorage']) {
        try { const s = box(name); if (s) s.removeItem(key(code)); } catch (e) { /* 위와 같음 */ }
      }
    },
    // 다음 반을 위해 이 태블릿에 남은 hjgeo.intro.v1.* 기록을 두 저장소에서 모두 지운다.
    // 이전 버전은 localStorage에 저장했으므로 그 기록도 함께 정리한다.
    clearAll() {
      wipe(box('sessionStorage'));
      wipe(box('localStorage'));
    }
  };
  // 수업 주소에 ?reset=1을 붙이면 지난 반의 기록을 모두 지우고 새 상태로 시작한다.
  // 주소에서는 reset만 빼서 새로고침할 때 지금 수업 기록이 지워지지 않게 한다.
  try {
    const url = new URL(location.href);
    if (url.searchParams.get('reset') === '1') {
      WG.store.clearAll();
      url.searchParams.delete('reset');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  } catch (e) { /* 주소를 읽지 못하는 환경에서도 수업은 계속 */ }
})(window.WG = window.WG || {});
