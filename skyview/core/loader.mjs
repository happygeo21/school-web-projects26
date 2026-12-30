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

  /* 스크립트 파일은 주소마다 <script> 하나만 붙인다.
     타임아웃 때 문서에서 떼어 낸 <script>도 이미 시작한 요청은 브라우저가 취소하지 않아, 늦게 응답이 오면 그대로 실행된다.
     그래서 그 <script>가 load/error로 끝날 때까지 같은 주소로 새 <script>를 붙이지 않고 결과를 기다린다.
     두 번 실행되면 기존 데이터 파일의 const 전역 선언이 겹쳐 SyntaxError(Identifier has already been declared)가 난다.
     떼어 낸 스크립트가 실패로 끝나면 남은 시간 안에서 새 <script>로 다시 시도한다 */
  const scripts = new Map();   // url -> { url, phase, el, onLoad, onError, waiters, stale, detached }
  function settle (rec, ok) {
    if (rec.phase !== 'loading') return;
    rec.phase = ok ? 'loaded' : 'error';
    if (rec.el) {
      rec.el.removeEventListener('load', rec.onLoad); rec.el.removeEventListener('error', rec.onError);
      rec.el.remove(); rec.el = null;
    }
    if (!ok) scripts.delete(rec.url);
    onStatus(rec.url, ok ? 'ready' : 'error');
    const waiters = [...rec.waiters]; rec.waiters.clear();
    for (const w of waiters) w(ok ? 'loaded' : 'error');
  }
  function startScript (url, doc) {
    const rec = { url, phase: 'loading', el: null, onLoad: null, onError: null, waiters: new Set(), stale: false, detached: false };
    const s = doc.createElement('script');
    rec.el = s;
    rec.onLoad = () => settle(rec, true);
    rec.onError = () => settle(rec, false);
    s.src = url; s.async = false;
    s.addEventListener('load', rec.onLoad, { once: true });
    s.addEventListener('error', rec.onError, { once: true });
    scripts.set(url, rec);
    doc.head.appendChild(s);
    return rec;
  }
  function waitSettle (rec, deadline) {
    if (rec.phase === 'loaded') return Promise.resolve('loaded');
    if (rec.phase !== 'loading') return Promise.resolve('error');
    return new Promise(resolve => {
      let done = false;
      const waiter = result => { if (done) return; done = true; clearTimeout(timer); rec.waiters.delete(waiter); resolve(result); };
      const timer = setTimeout(() => {
        if (done) return; done = true; rec.waiters.delete(waiter);
        rec.stale = true;
        /* 문서에서 떼어 내되(늦게 실행될 수 있으니 기록은 남긴다), 다음 요청은 이 스크립트가 끝나기를 기다린다 */
        if (rec.el && !rec.detached) { rec.detached = true; rec.el.onload = rec.el.onerror = null; rec.el.remove(); }
        onStatus(rec.url, 'error');
        resolve('timeout');
      }, Math.max(0, deadline - Date.now()));
      rec.waiters.add(waiter);
    });
  }
  function script (url, doc, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    const attempt = async () => {
      let rec = scripts.get(url);
      if (rec?.phase === 'loaded') return url;
      const retryable = !!rec?.stale;   /* 앞선 요청이 타임아웃된 뒤의 재시도 */
      let fresh = false;
      if (!rec) { rec = startScript(url, doc); fresh = true; }
      if (fresh || retryable) onStatus(url, 'loading');
      const result = await waitSettle(rec, deadline);
      if (result === 'loaded') return url;
      if (result === 'error' && retryable && Date.now() < deadline) return attempt();
      throw new Error((result === 'timeout' ? 'timeout ' : 'script ') + url);
    };
    return attempt();
  }
  return {
    json: url => once(url, async () => {
      const r = await fetchImpl(url);
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return r.json();
    }),
    /* 기존 데이터 파일(world-data.js 등)은 고치지 않고 일반 스크립트로 읽는다.
       6초 안에 응답이 없으면 실패로 보고 다음 폴백(jsdelivr 등)으로 넘어갈 수 있게 한다 */
    script: (url, doc = globalThis.document, timeoutMs = 6000) => script(url, doc, timeoutMs)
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
