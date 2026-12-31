const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root='https://icazevedo-private.github.io/gira-disco/';
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest'));
assert.equal(manifest.display,'standalone');
for(const field of ['id','start_url','scope'])assert.equal(new URL(manifest[field],root).href,root);
for(const {src,sizes} of [...manifest.icons,{src:'apple-touch-icon.png',sizes:'180x180'}]){
 const icon=fs.readFileSync(src);
 assert.equal(icon.readUInt32BE(16)+'x'+icon.readUInt32BE(20),sizes);
}
const html=fs.readFileSync('index.html','utf8');
assert(html.includes('property="og:image" content="'+root+'og.jpg"'));
assert(html.includes('rel="manifest" href="manifest.webmanifest"'));
const stored=new Set(),deleted=[],listeners={};
const self={registration:{scope:root},clients:{claim(){}},addEventListener:(k,v)=>listeners[k]=v};
const cache={
 addAll:async items=>items.forEach(({url})=>{
  assert(url.startsWith(root));
  assert(fs.existsSync(decodeURIComponent(new URL(url).pathname.slice('/gira-disco/'.length))||'index.html'),url);
  stored.add(url);
 }),
 match:async r=>stored.has(r.url||r)?'cached':null
};
const caches={open:async()=>cache,keys:async()=>['unrelated','gira-disco-shell-1'],delete:async k=>deleted.push(k)};
let online=false;
async function fetch(){if(online)return {ok:true};throw Error('offline')}
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,URL,Request,Response,caches,fetch});
function fire(kind,request){
 let result;listeners[kind]({request,waitUntil:p=>result=p,respondWith:p=>result=p});return result;
}
(async()=>{
 await fire('install');await fire('activate');assert.deepEqual(deleted,['gira-disco-shell-1']);
 for(const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(!url.startsWith('https:'))assert(stored.has(root+url),url);
 }
 const req=(url,mode='navigate')=>fire('fetch',{method:'GET',mode,url});
 assert.equal(await req(root),'cached');assert.equal(await req(root+'?v=7#dj'),'cached');
 assert.equal(await req(root+'app.js?v=19','cors'),'cached');
 for(const file of ['android/Gira-Disco-DJ.apk?v=17','Gira%20Disco%2030s.shortcut?v=19','Gira-Disco-30s.zip?v=19','Gira%20Disco%2030s.shortcut','Gira-Disco-30s.zip','Gira%20Disco%2015s.shortcut','Gira%20Disco%2015s.shortcut?v=7','Gira-Disco-15s.zip']){
  assert(!stored.has(root+file));
  for(const mode of ['navigate','no-cors'])assert.equal(req(root+file,mode),undefined);
 }
 assert.equal(req('https://music.youtube.com/'),undefined);
 assert.equal(req(root+'other-page.html'),undefined);
 online=true;assert((await req(root)).ok);
 console.log('PWA scope, artwork, cache coverage, offline start and network refresh OK');
})().catch(e=>{console.error(e);process.exitCode=1});
