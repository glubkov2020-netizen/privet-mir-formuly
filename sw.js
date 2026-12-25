/* Service worker: офлайн-кэш приложения «Привет, мир — Справочник формул» */
var CACHE = 'privet-mir-shell-v1';
var SHELL = [
  './', './index.html', './chat.html',
  './physics.js', './algebra.js', './geometry.js', './informatics.js',
  './trigonometry.js', './constants.js', './calculus.js', './formulas-tex.js',
  './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'
];

self.addEventListener('install', function(ev){
  ev.waitUntil(
    caches.open(CACHE).then(function(cache){
      return Promise.all(SHELL.map(function(url){
        return cache.add(url).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(ev){
  ev.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(ev){
  var req = ev.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;   /* CDN и HF-модели — мимо кэша SW */

  if (req.mode === 'navigate'){
    /* страницы: сеть в приоритете, офлайн — из кэша */
    ev.respondWith(
      fetch(req).then(function(res){
        if (res && res.ok){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){
        return caches.match(req).then(function(hit){
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* статика: из кэша сразу, в фоне — обновление */
  ev.respondWith(
    caches.match(req).then(function(hit){
      var network = fetch(req).then(function(res){
        if (res && res.ok){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){ return hit; });
      return hit || network;
    })
  );
});
