// Service worker för Långnäs Herrgårds kassasystem.
// Strategi: nätet först (så uppdateringar syns direkt), med sparad kopia
// som reserv om nätet saknas eller är för långsamt. Fungerar därmed offline
// efter att appen öppnats minst en gång med uppkoppling.

const CACHE_NAME = "langnas-kassa-v3";
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener("install", function(event){
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){
      // cache: "reload" kringgår webbläsarens HTTP-cache så vi får senaste filen
      return Promise.all(["./", "./index.html"].map(function(url){
        return fetch(new Request(url, { cache: "reload" })).then(function(res){
          return cache.put(url, res);
        });
      }));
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
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(event){
  if(event.request.method !== "GET") return;
  event.respondWith(
    caches.open(CACHE_NAME).then(function(cache){
      var network = fetch(event.request, { cache: "no-cache" }).then(function(response){
        if(response && response.ok){ cache.put(event.request, response.clone()); }
        return response;
      });
      var timeout = new Promise(function(_, reject){
        setTimeout(function(){ reject(new Error("timeout")); }, NETWORK_TIMEOUT_MS);
      });
      return Promise.race([network, timeout]).catch(function(){
        return cache.match(event.request).then(function(cached){
          return cached || network;
        });
      });
    })
  );
});
