const CACHE = 'lovvey-scout-v1.5-github-pages';  
const ASSET_PATHS = [  
  './', './index.html', './app-config.js', './styles.css', './core.js', './app.js',  
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png',  
  './icons/icon-512.png', './vendor/xlsx.full.min.js'  
];  
// Resolve every cached file against the service worker scope. On a GitHub  
// project page this scope is /Lovvey-scout/, never the origin root.  
const scopedUrl = (path) => new URL(path, self.registration.scope).toString();  
self.addEventListener('install', (event) => {  
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSET_PATHS.map(scopedUrl))).then(() => self.skipWaiting()));  
});  
self.addEventListener('activate', (event) => {  
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('lovvey-scout-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));  
});  
self.addEventListener('fetch', (event) => {  
  if (event.request.method !== 'GET') return;  
  const requestUrl = new URL(event.request.url);  
  const scopeUrl = new URL(self.registration.scope);  
  if (requestUrl.origin !== scopeUrl.origin || !requestUrl.pathname.startsWith(scopeUrl.pathname)) return;  
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {  
    if (response && response.ok) {  
      const copy = response.clone();  
      caches.open(CACHE).then((cache) => cache.put(event.request, copy));  
    }  
    return response;  
  }).catch(() => event.request.mode === 'navigate' ? caches.match(scopedUrl('./index.html')) : Response.error())));  
});
