'use strict';
const prefix='gira-disco-shell-', current=prefix+'18';
const path=name=>new URL(name,self.registration.scope).href;
const shell=['./?v=18','style.css?v=18','app.js?v=18','songs.js?v=17','qr.js','jsQR.js',
 'cover.svg','disco.svg','display.woff2','text.woff2','manifest.webmanifest',
 'icon-192.png','icon-512.png','maskable-512.png','apple-touch-icon.png','favicon-32.png','favicon.ico'].map(path);
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(current).then(cache=>cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==current).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(!u.href.startsWith(self.registration.scope))return;
 // Let Safari download these files directly. Cached responses can acquire an .html suffix on iOS.
 if(/\.(shortcut|zip)$/i.test(u.pathname))return;
 const entry=req.mode==='navigate'&&[path('./'),path('index.html')].includes(u.origin+u.pathname);
 if(!entry&&!shell.includes(u.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(current);
  if(entry){
   try{
    const response=await fetch(req,{cache:'no-cache'});
    if(response.ok)return response;
   }catch{}
   return (await cache.match(shell[0]))||Response.error();
  }
  return (await cache.match(req))||fetch(req);
 })());
});
