const CACHE='english-bloom-6526c2378b',AUDIO='english-bloom-voz-1',FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
// El servidor permite reutilizar los archivos unos minutos; aquí siempre se pregunta por la versión más reciente
// (cache:'reload' / 'no-cache'), para que una actualización se vea en la siguiente apertura.
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==AUDIO).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Los audios no cambian (su nombre depende del texto): se guardan la primera vez y después se sirven sin red.
// Los navegadores piden el audio por trozos (Range); se responde con el trozo pedido a partir de la copia completa.
async function voice(req){const c=await caches.open(AUDIO),url=req.url.split('?')[0];let r=await c.match(url);if(!r){r=await fetch(url);if(r.status!==200)return r;await c.put(url,r.clone());}
 const range=req.headers.get('range');if(!range)return r;const buf=await r.arrayBuffer(),m=/bytes=([0-9]*)-([0-9]*)/.exec(range)||[],start=m[1]?+m[1]:0,end=m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
 return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Content-Length':String(end-start+1)}});}
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 if(new RegExp('/audio/[a-z_]+/[a-z0-9]+[.]mp3$').test(new URL(e.request.url).pathname)){e.respondWith(voice(e.request));return;}
 e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));});
