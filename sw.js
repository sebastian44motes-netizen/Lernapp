// Lernapp Service Worker: offline verfügbar, Updates automatisch, tägliche Erinnerung
const CACHE='lernapp-v97';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=='lernapp-meta').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')){e.respondWith(caches.open(CACHE).then(async c=>(await c.match(r))||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res})));return}
  if(u.origin!==location.origin||u.pathname.endsWith('/__rem'))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));
});
// Tägliche Erinnerung (Periodic Background Sync – Android entscheidet über den genauen Zeitpunkt)
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
async function remind(){try{const c=await caches.open('lernapp-meta'),m=await c.match('/__rem');if(!m)return;const s=await m.json(),now=new Date(),t=dk(now);
  if(!s.on||now.getHours()<s.h||s.last===t||s.sent===t)return;
  await self.registration.showNotification('Zeit zum Lernen! 🔥',{body:s.streak>0?`Deine Serie: ${s.streak} Tage – halte sie am Leben!`:'Ein paar Minuten reichen schon.',icon:'icon-192.png',badge:'icon-192.png',tag:'lern-erinnerung'});
  s.sent=t;await c.put('/__rem',new Response(JSON.stringify(s)))}catch(e){}}
self.addEventListener('periodicsync',e=>{if(e.tag==='lern-erinnerung')e.waitUntil(remind())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
