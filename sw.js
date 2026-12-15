const CACHE_NAME = 'chiqui-waffles-v20';
const APP_SHELL = ['./', './index.html', './styles.css', './app.js', './manifest.json', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './assets/productos-webp/logo-chiqui-waffles.webp', './assets/productos-webp/mascot-waffle.webp', './assets/productos-webp/qr-bcp.webp', './assets/productos-webp/waffle-clasico.webp', './assets/productos-webp/waffle-frutal.webp', './assets/productos-webp/waffle-chocolate.webp', './assets/productos-webp/chiqui-waffle-mision.webp', './assets/productos-webp/chiqui-waffle-vision.webp', './assets/productos-webp/chiqui-waffle-valores.webp', './tipografia/Monoround.otf', './tipografia/candelis-demo/Candelis DEMO.ttf'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request))
  );
});
