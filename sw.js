// App en bekeken kaarttegels offline houden (max 3000 tegels)
const A='omweg-app-19',T='omweg-tegels-2';
self.addEventListener('install',e=>{e.waitUntil(caches.open(A).then(c=>c.addAll(['./','manifest.json','icon.png','qr.js','routes/index.json','routes/paardenstraat.json'].map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('omweg-')&&x!=A&&x!=T).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!='GET')return;
 if(/tile\.openstreetmap|opentopomap|geo\.api\.vlaanderen/.test(u))e.respondWith(caches.open(T).then(async c=>{const h=await c.match(u);if(h)return h;const r=await fetch(e.request);
  // ondoorzichtige antwoorden tellen in Chrome voor ~10 MB per tegel mee: niet bewaren
  if(r.ok&&r.type!='opaque')c.put(u,r.clone()).then(async()=>{if(Math.random()<.02){const k=await c.keys();for(const x of k.slice(0,Math.max(0,k.length-3000)))c.delete(x)}}).catch(()=>{});return r}));
 else if(u.startsWith(self.registration.scope))e.respondWith(fetch(u,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(A).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
