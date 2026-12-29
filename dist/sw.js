const scope=self.registration.scope,version='tw-v2-'+scope;
const assets=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./castle.webp','./kingdom.webp','./ui.css','./engine.js','./app.js','./art.js','./sea.mp3','./bold.woff'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(version);
 await store.addAll(assets.map(a=>new Request(a,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('tw-')&&key.endsWith('-'+scope)&&key!==version)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(scope))return;
 event.respondWith((async()=>{
   const stored=await (await caches.open(version)).match(req,{ignoreSearch:true});
   if(!stored)return fetch(req);
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range')||'');
   if(!range)return stored;
   const data=await stored.arrayBuffer(),a=Number(range[1]),b=Math.min(data.byteLength-1,Number(range[2]||Infinity));
   if(a>b)return new Response(null,{status:416});
   return new Response(data.slice(a,b+1),{status:206,headers:{'Content-Range':'bytes '+a+'-'+b+'/'+data.byteLength,'Content-Length':String(b-a+1),'Content-Type':stored.headers.get('Content-Type'),'Accept-Ranges':'bytes'}});
 })());
});
