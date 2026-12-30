// Service worker do app do aluno: guarda a "casca" do app para abrir mesmo sem internet.
// A ficha em si fica salva no aparelho pelo próprio app (localStorage); a API nunca é cacheada aqui.
const CACHE = 'aluno-v2';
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

// Aviso de fim do descanso. O app manda o horário em que o descanso acaba; se nessa hora o app
// não estiver na tela, mostra uma notificação. Uma nova série ou "pular" cancela o aviso anterior.
let restAlert = 0;
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'rest-cancel') {
    restAlert += 1;
    event.waitUntil(self.registration.getNotifications({ tag: 'descanso' }).then((list) => list.forEach((item) => item.close())));
    return;
  }
  if (data.type !== 'rest-alert') return;
  const id = ++restAlert;
  const wait = Math.min(Math.max(0, data.endsAt - Date.now()), 10 * 60 * 1000);
  event.waitUntil(new Promise((resolve) => setTimeout(resolve, wait)).then(async () => {
    if (id !== restAlert) return;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (windows.some((client) => client.visibilityState === 'visible')) return;
    await self.registration.showNotification(data.title || 'Descanso encerrado', {
      body: data.body || 'Hora da próxima série!', tag: 'descanso', renotify: true, requireInteraction: true,
      icon: '/aluno/icon-192.png', badge: '/aluno/icon-192.png', vibrate: [300, 120, 300],
    });
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const open = windows.find((client) => new URL(client.url).pathname.startsWith('/aluno'));
    return open ? open.focus() : self.clients.openWindow('/aluno');
  }));
});
