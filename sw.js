/* OrganizaAí · service worker.
   Só guarda os arquivos do próprio site (HTML, CSS, JS, ícones) para abrir mesmo sem internet.
   Nunca guarda chamadas ao Supabase nem dados/arquivos do usuário: isso fica só no servidor. */
const CACHE = 'organizaai-shell-v1';
const SHELL = ['./', 'index.html', 'css/styles.css', 'js/theme.js', 'js/config.js', 'js/app.js',
  'vendor/supabase/supabase.js', 'favicon.svg', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // Supabase, fontes etc. passam direto
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
