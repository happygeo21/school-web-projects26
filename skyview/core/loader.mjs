/* 지연 로딩: 같은 파일은 한 번만, 실패하면 다시 시도 가능, 늦은 응답은 화면에 적용하지 않음 */

export function createLoader ({ fetchImpl = (...a) => globalThis.fetch(...a), onStatus = () => {} } = {}) {
  const cache = new Map();
  function once (key, work) {
    if (cache.has(key)) return cache.get(key);
    onStatus(key, 'loading');
    const job = Promise.resolve().then(work).then(
      v => { onStatus(key, 'ready'); return v; },
      e => { cache.delete(key); onStatus(key, 'error'); throw e; });
    cache.set(key, job);
    return job;
  }
  return {
    json: url => once(url, async () => {
      const r = await fetchImpl(url);
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return r.json();
    }),
    /* 기존 데이터 파일(world-data.js 등)은 고치지 않고 일반 스크립트로 읽는다.
       6초 안에 응답이 없으면 실패로 보고 다음 폴백(jsdelivr 등)으로 넘어갈 수 있게 한다 */
    script: (url, doc = globalThis.document, timeoutMs = 6000) => once(url, () => new Promise((ok, no) => {
      const s = doc.createElement('script');
      let done = false;
      const finish = (fn) => { if (done) return; done = true; clearTimeout(timer); fn(); };
      const timer = setTimeout(() => finish(() => { s.onload = s.onerror = null; s.remove(); no(new Error('timeout ' + url)); }), timeoutMs);
      s.src = url; s.async = false;
      s.onload = () => finish(() => ok(url));
      s.onerror = () => finish(() => { s.remove(); no(new Error('script ' + url)); });
      doc.head.appendChild(s);
    }))
  };
}

/* 모드 전환 번호표: 받는 동안 다른 모드로 옮겼으면 결과를 적용하지 않는다(받은 파일은 저장됨) */
export function createModeGate () {
  let turn = 0;
  return async function enter (load, apply, fail = () => {}) {
    const mine = ++turn;
    try {
      const data = await load();
      if (mine !== turn) return 'stale';
      await apply(data);
      return 'applied';
    } catch (e) {
      if (mine !== turn) return 'stale';
      fail(e);
      return 'failed';
    }
  };
}
