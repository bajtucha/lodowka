const prefix='lodowka-'+self.registration.scope+'-',version=prefix+'8'
const files=['./','index.html','app.js?v=7','data.js','backup.js','client.js','cloud.js','style.css?v=6','manifest.webmanifest','paper.svg','retro-180.png','retro-192.png','retro-512.png','retro-mask.png','fridge.webp',...Array.from({length:64},(_,i)=>'dishes/'+i+'.webp'),...['caveat-700','pacifico-400','nunito-500'].flatMap(x=>['latin','latin-ext'].map(y=>x.split('-')[0]+'-'+y+'-'+x.split('-')[1]+'-normal.woff2'))]
const urls=new Set(files.map(x=>new URL(x,self.registration.scope).href))
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!urls.has(e.request.url))return
 e.respondWith((async()=>{
 const c=await caches.open(version)
 const cached=await c.match(e.request)
 if(cached && /\.(webp|woff2|png)$/.test(e.request.url))return cached
 try{const response=await fetch(e.request)
 if(response.ok&&!response.redirected)await c.put(e.request,response.clone())
 return response
 }catch(err){if(cached)return cached;throw err}
 })())
})
