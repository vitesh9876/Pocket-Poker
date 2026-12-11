const cacheName='pocket-poker-shell-v30';
const files=['/','/poker.css','/liquid-glass.js','/manifest.webmanifest','/poker-192.png','/poker-512.png','/poker-room.webp'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(path,{credentials:'same-origin',cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(key=>key.startsWith('pocket-poker-shell-')&&key!==cacheName)
    .map(key=>caches.delete(key)))));
});
self.addEventListener('fetch',event=>{
  const request=event.request, url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!files.includes(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try {
      const response=await fetch(request);
      if(response.ok&&!response.redirected){
        const html=request.mode==='navigate';
        if(!html||(await response.clone().text()).includes('id="workspacePanel"')){
          await cache.put(url.pathname,response.clone());
        }
      }
      return response;
    }catch(error){
      const cached=await cache.match(url.pathname);
      if(cached)return cached;
      throw error;
    }
  })());
});

self.addEventListener('message',event=>{if(event.data==='apply-update')self.skipWaiting();});
