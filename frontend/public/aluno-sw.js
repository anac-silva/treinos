// Service worker do app do aluno: guarda a "casca" do app para abrir mesmo sem internet.
// A ficha em si fica salva no aparelho pelo próprio app (localStorage); a API nunca é cacheada aqui.
const CACHE = 'aluno-v1';
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/aluno', '/aluno/manifest.webmanifest', '/aluno/icon-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;
  // Rede primeiro (sempre a versão mais nova); cache só quando estiver sem conexão.
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok && (event.request.mode === 'navigate' || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/aluno/'))) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request.mode === 'navigate' ? '/aluno' : event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request.mode === 'navigate' ? '/aluno' : event.request).then((hit) => hit || Response.error())));
});
