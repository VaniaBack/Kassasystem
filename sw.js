// Enkel service worker för Långnäs Herrgårds kassasystem.
// Cachar appen (en enda självständig fil) så att den fungerar offline
// efter att den öppnats minst en gång med internetuppkoppling.

const CACHE_NAME = "langnas-kassa-v2";

self.addEventListener("install", function(event){
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.addAll(["./", "./index.html"]);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(
        keys.filter(function(key){ return key !== CACHE_NAME; })
            .map(function(key){ return caches.delete(key); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function(event){
  event.respondWith(
    caches.match(event.request).then(function(cached){
      var networkFetch = fetch(event.request).then(function(response){
        caches.open(CACHE_NAME).then(function(cache){
          cache.put(event.request, response.clone());
        });
        return response;
      }).catch(function(){ return cached; });
      // Visa cachad version direkt om den finns (snabbt + funkar offline),
      // men uppdatera cachen i bakgrunden när nätet finns.
      return cached || networkFetch;
    })
  );
});
