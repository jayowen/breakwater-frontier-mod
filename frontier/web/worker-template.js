// The build supplies the cache key and the list of core files.
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const store=await caches.open(CACHE)
  await store.addAll(CORE.map(p=>new Request(p,{cache:p==='/'?'reload':'force-cache'})))
  await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k.startsWith('breakwater-')&&k!==CACHE).map(k=>caches.delete(k)))
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/room/'))return
 const home=url.pathname==='/'||url.pathname==='/index.html'
 if(home){
  event.respondWith((async()=>{
   try{
    const fresh=await fetch(req,{cache:'no-cache'})
    if(fresh.ok)return fresh
   }catch{}
   return (await caches.open(CACHE)).match('/')
  })())
  return
 }
 if(!CORE.includes(url.pathname)&&!EXTRA.includes(url.pathname))return
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),cached=await cache.match(url.pathname)
  if(cached)return cached
  const answer=await fetch(req)
  if(answer.ok)try{await cache.put(url.pathname,answer.clone())}catch{}
  return answer
 })())
})
