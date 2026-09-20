const CACHE='elis-v5-20260920';
const CORE=['./','index.html','app-v5-20260920.css','app-v5-20260920.js','config-v5-20260920.js','manifest.webmanifest','assets/img/logo.png','assets/img/banner.webp','assets/img/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const url=new URL(req.url);
  if(/\/assets\/audio\//.test(url.pathname))return;
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('./',cp));return res;}).catch(()=>caches.match('./').then(r=>r||caches.match('index.html'))));return;
  }
  e.respondWith(caches.match(req).then(cached=>{const net=fetch(req).then(res=>{if(res&&res.ok)caches.open(CACHE).then(c=>c.put(req,res.clone()));return res;}).catch(()=>cached);return cached||net;}));
});
