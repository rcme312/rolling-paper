/* 마음 한 장 서비스 워커
   - 화면(HTML)과 사이트 파일: 인터넷이 되면 항상 새로 받고, 끊기면 저장해 둔 것으로 열어요.
   - 글꼴·이모지·도구 파일: 저장해 둔 것을 먼저 쓰고 뒤에서 새로 받아 둬요.
   - 롤링페이퍼 데이터(Supabase)는 저장하지 않아요. */
const CACHE = "maeum-v6-1";
const SHELL = ["./", "manifest.webmanifest", "icon.svg", "icon-192.png", "apple-touch-icon.png"];
const CDN = /(^|\.)(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const keep = (req, res) => { if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate" && url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => keep("./", res)).catch(() => caches.match("./")));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => keep(req, res)).catch(() => caches.match(req)));
    return;
  }
  if (CDN.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => keep(req, res)).catch(() => hit);
      return hit || net;
    }));
  }
});
