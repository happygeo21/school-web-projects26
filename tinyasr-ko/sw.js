/* 소리노트 서비스 워커: 화면 파일(작은 정적 파일)을 기기에 저장해 두어
 * 인터넷이 끊긴 곳에서도 앱을 다시 열 수 있게 한다.
 * 받아쓰기 모델은 app.js가 Cache API('soorinote-models-v1')에 따로 저장하고,
 * 다른 출처(모델 창고) 요청은 이 워커가 건드리지 않는다.
 */
'use strict';

const SHELL_CACHE = 'soorinote-shell-v1';
const SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './worker.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './tinyasr.wasm',
  './tinyasr-relaxed.wasm',
  './LICENSE-UPSTREAM.txt',
  './sw.js',
];

self.addEventListener('install', ev => {
  ev.waitUntil(
    caches.open(SHELL_CACHE)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('soorinote-shell-') && k !== SHELL_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 다른 출처(모델 창고)와 가상 캐시 주소는 그대로 지나가게 둔다
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/model-cache/')) return;
  const scope = new URL('./', self.location.href).pathname;
  if (!url.pathname.startsWith(scope)) return;

  // 온라인이면 새 파일을 받아 쓰고(최신 유지), 받은 것은 저장. 오프라인이면 저장해 둔 것을 준다.
  ev.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        try { await cache.put(req, res.clone()); } catch (_) {}
      }
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const index = await cache.match('./index.html');
        if (index) return index;
      }
      throw err;
    }
  })());
});
