/* Rizer Fit · notificações do painel e lembretes do aluno. Não guarda nada em cache: o painel sempre abre a versão mais nova. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener('push', (ev) => {
  let d = {};
  try { d = ev.data ? ev.data.json() : {}; } catch { d = { body: ev.data ? ev.data.text() : '' }; }
  ev.waitUntil(self.registration.showNotification(d.title || 'Novo aviso de aluno', {
    body: d.body || 'Abra o painel para ver.',
    icon: 'img/icone-192.png',
    badge: 'img/icone-badge.png',
    tag: d.tag || 'rizer-fit',
    renotify: true,
    data: { url: d.url || 'painel.html' }
  }));
});

self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const url = new URL(ev.notification.data?.url || 'painel.html', self.registration.scope).href;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
    const alvo = url.split('#')[0], pagina = alvo.includes('aluno.html') ? 'aluno.html' : 'painel.html';
    const aberta = lista.find((w) => w.url.split('#')[0] === alvo) || lista.find((w) => w.url.includes(pagina));
    return aberta ? aberta.focus() : self.clients.openWindow(url);
  }));
});
