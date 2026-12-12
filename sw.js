const V='sahar-v11';
const SHELL=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('sahar-v')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function ranged(req,resp){
  const buf=await resp.arrayBuffer(),len=buf.byteLength,r=req.headers.get('range');
  const h={'Content-Type':'video/mp4','Accept-Ranges':'bytes'};
  if(!r)return new Response(buf,{status:200,headers:{...h,'Content-Length':String(len)}});
  const m=/bytes=(\d*)-(\d*)/.exec(r);let s=m&&m[1]?+m[1]:0,en=m&&m[2]?+m[2]:len-1;
  if(m&&!m[1]&&m[2]){s=len-(+m[2]);en=len-1}
  en=Math.min(en,len-1);
  return new Response(buf.slice(s,en+1),{status:206,headers:{...h,'Content-Range':`bytes ${s}-${en}/${len}`,'Content-Length':String(en-s+1)}});
}
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET')return;
  if(url.pathname.endsWith('.mp4')){
    e.respondWith((async()=>{
      const c=await caches.open('sahar-video');const key=url.origin+url.pathname;
      let hit=await c.match(key);
      if(!hit){try{const full=await fetch(key);if(full.ok){await c.put(key,full.clone());hit=full}else return full}catch(err){return new Response('',{status:504})}}
      return ranged(req,hit);
    })());return;
  }
  if(url.hostname.includes('fonts.googleapis.com')||url.hostname.includes('fonts.gstatic.com')){
    e.respondWith(caches.open('sahar-fonts').then(async c=>{const hit=await c.match(req);if(hit)return hit;try{const r=await fetch(req);c.put(req,r.clone());return r}catch(err){return hit||Response.error()}}));return;
  }
  if(url.origin===location.origin){
    e.respondWith(fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(req,cp))}return r}).catch(()=>caches.match(req).then(h=>h||caches.match('./index.html'))));
  }
});
