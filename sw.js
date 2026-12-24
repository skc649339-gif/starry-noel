// Scope-separated application cache for self-hosting. Never cache camera frames, blobs, queries or arbitrary responses.
const base=self.registration.scope;
const prefix='starry-noel:'+base+':';
const release='r4-01',bucket=prefix+release;
self.addEventListener('message',event=>{
 if(event.data==='noel-release')event.ports[0]?.postMessage({noel:release});
});
const url=s=>new URL(s,base).href;
const shell=['./','index.html','style.css','assets/star.svg','assets/vibes.woff2',
  ...['cabin','snowman','truck','moon'].map(n=>'assets/'+n+'.svg'),
  ...['boot','greeting','app','camera','detector','recognize','decor','music','scene','sky','sparks','stardust','hand-worker'].map(n=>'src/'+n+'.js'),
  'vendor/three/three.core.min.js','vendor/three/three.module.min.js'
].map(url);
const optional=['vision_bundle.mjs','hand_landmarker.task','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm',
 'wasm/vision_wasm_nosimd_internal.js','wasm/vision_wasm_nosimd_internal.wasm'].map(n=>url('vendor/hands/'+n));
const allowed=new Set([...shell,...optional]);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(bucket);
 await cache.addAll(shell.map(href=>new Request(href,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==bucket)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request.url===url('./?v=r4')&&e.request.mode==='navigate'?new Request(base):e.request;
 if(req.method!=='GET'||!allowed.has(req.url))return;
 e.respondWith((async()=>{
   const cache=await caches.open(bucket),hit=await cache.match(req);
   if(hit)return hit;
   const fresh=await fetch(req);
   if(fresh.ok&&fresh.type==='basic')try{await cache.put(req,fresh.clone())}catch{}
   return fresh;
 })());
});
