/* Track Pro · service worker: la app funciona sin señal */
const V='tp-v45', APP='tp-app-'+V, CDN='tp-cdn-'+V, TILES='tp-tiles-sat';
const CORE=['./','./index.html','./motos.js','./camaras.js','./manifest.json','./icon-192.png','./icon-512.png','./nosleep.mp4','./privacidad.html'];
const LIBS=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const a=await caches.open(APP);await a.addAll(CORE);
  const c=await caches.open(CDN);await Promise.all(LIBS.map(u=>c.add(new Request(u,{mode:'cors'})).catch(()=>{})));
  self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==APP&&k!==CDN&&k!==TILES&&k!=='tp-papeles')await caches.delete(k);
  await self.clients.claim()})())});
const cacheFirst=async(req,name)=>{const c=await caches.open(name);const hit=await c.match(req);if(hit)return hit;
  const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r};
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
  if(u.hostname.endsWith('supabase.co'))return;                       // datos en vivo: siempre red
  if(u.pathname.includes('/tut/'))return;
  if(u.pathname.includes('/conoce/'))return;                           // página de presentación: no se mezcla con la app sin señal
  if(u.pathname.includes('/descargas/'))return;                        // APK de la app Android: directo de la red                              // videos tutoriales: directo de la red (rangos de video)
  if(u.hostname==='server.arcgisonline.com'){e.respondWith(cacheFirst(req,TILES));return}
  if(u.origin!==location.origin){e.respondWith(cacheFirst(req,CDN));return}   // librerías y fuentes
  // archivos de la app: red primero (para recibir actualizaciones) y caché si no hay señal
  e.respondWith((async()=>{const c=await caches.open(APP);
    try{const r=await fetch(req.url,{cache:'no-cache',credentials:'same-origin'});if(r.ok)c.put(req.mode==='navigate'?'./index.html':req,r.clone());return r}
    catch(err){return (await c.match(req.mode==='navigate'?'./index.html':req,{ignoreSearch:true}))||(await c.match('./index.html'))||Response.error()}})());
});
