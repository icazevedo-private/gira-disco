const {JSDOM}=require('jsdom'),{indexedDB}=require('fake-indexeddb'),assert=require('node:assert/strict'),fs=require('fs'),jsQR=require('jsqr');
const read=f=>fs.readFileSync(f,'utf8')
const {window:w}=new JSDOM(read('index.html'),{url:'https://icazevedo-private.github.io/gira-disco/',runScripts:'outside-only'});
Object.defineProperty(w.navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) Mobile Safari'});
w.localStorage.setItem('gira.probe','"silent"');w.localStorage.setItem('gira.shortcut','true');
w.indexedDB=indexedDB;w.scrollTo=()=>{};w.matchMedia=()=>({matches:true});w.HTMLElement.prototype.scrollIntoView=()=>{};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
let started=0, lastStart;w.AudioContext=class {state='running';async resume(){}async decodeAudioData(){return {duration:142.5}}createBufferSource(){return {start:(...args)=>{started++;lastStart=args},connect(){},stop(){}}}};
let requests=0;
w.DeviceOrientationEvent=class{static async requestPermission(){requests++;return 'granted'}};
Object.defineProperty(w.document,'hidden',{configurable:true,value:false});w.isSecureContext=true;
w.addEventListener('error',e=>{throw e.error})
const run=s=>w.eval(s);run(['songs.js','qr.js','jsQR.js','app.js'].map(read).join('\n;\n')+';window.api={decodeCard,djResult,base,world,sampleDeck,catalog,original,startPoint,roll,shortcutUrl,urls,valid,down,cleanUrl,get,attach,game:()=>game,chosen:()=>chosen,ready:()=>files.size,check:(id)=>files.add(id),mock:()=>{storeFiles=async()=>new Blob(["test"])}}');
const {$}=w,api=w.api,click=s=>{const el=w.document.querySelector('[data-go="'+s+'"]');assert.ok(el&&!el.disabled,s);el.click()},wait=ms=>new Promise(r=>setTimeout(r,ms));
const b=api.base,ids=b.map(s=>s.id);
assert(!w.document.querySelector('.apkDownload'));
assert.equal(b.length,323);
function eras(cards){
 const result=Array(9).fill(0);
 for(const {year} of cards)result[Math.max(0,Math.floor(year/10)-194)]++;
 return result;
}
for(const songs of [api.world,b]){
 const counts=eras(songs),order=songs.map(s=>s.id).join();
 assert.deepEqual(counts,[4,16,41,46,52,50,42,47,25]);
 for(let n=0;n<=323;n++){
  const picked=api.sampleDeck({songs,n});
  assert.equal(picked.length,n);assert.equal(new Set(picked).size,n);
  eras(picked).forEach((v,i)=>assert(Math.abs(v-counts[i]*n/323)<1));
 }
 assert.equal(songs.map(s=>s.id).join(),order);
}
for(const prop of ['isrc','dz','yt'])assert.equal(new Set(api.world.map(s=>s[prop])).size,323);
assert(api.world.every(s=>/^(19[0-9]{2}|20[0-9]{2}|sp|flashback)$/.test(s.chart)));
console.log('Both decks, all 324 sizes, era quotas and IDs OK');
assert.equal(api.original.length,323);assert.equal(api.catalog.length,647);
assert.equal(new Set(api.catalog.map(x=>x.yt)).size,647);
assert.equal(new Set(api.catalog.map(x=>x.sp)).size,647);
for(const s of api.catalog){
 assert.match(s.sp,/^[A-Za-z0-9]{22}$/);
 const url='https://open.spotify.com/track/'+s.sp;
 assert.equal(api.urls(s)[3][1],url);
 assert.equal(api.decodeCard(api.urls(s,.43)[0][1]).links[3][1],url);
 assert.equal(api.decodeCard('https://open.spotify.com/intl-pt/track/'+s.sp+'?si=example').links[0][1],api.urls(s)[0][1]);
}
assert.equal(api.original[301].title,'Baby Me Atende');
assert(!b.includes(api.original[301]));assert(b.some(x=>x.title==='A Queda'));
for(const x of api.catalog){
 assert.match(x.yt,/^[0-9A-Za-z_-]{11}$/);assert(x.seconds>30&&x.ytAlbum);
 if(b.includes(x)||api.world.includes(x))assert(!/\b(ao vivo|en vivo|live|acústico|acustico|remix|unplugged)\b/i.test(x.ytAlbum));
 const last=x.seconds-60;
 assert.equal(api.startPoint(x.seconds,1),last);
 for(const t of [last-1,last,x.seconds-30,x.seconds-1,9999]){
  for(const index of [0,2]){
   const raw=api.urls(x)[index][1]+'&t='+t+(index===2?'s':'');
   const card=api.decodeCard(raw);
   assert(card.known);
   for(const service of [0,2]){
    const actual=parseInt(new URL(card.links[service][1]).searchParams.get('t'),10);
    assert.equal(actual,Math.min(t,last));
    assert(actual+60<=x.seconds);
   }
  }
 }
 for(const seed of [0,.00001,.3,.77,.999999,1,1.5]){
  const links=api.urls(x,seed),point=api.startPoint(x.seconds,seed);
  const music=new URL(links[0][1]);assert.equal(music.hostname,'music.youtube.com');
  assert.equal(music.searchParams.get('v'),x.yt);
  assert.equal(Number(music.searchParams.get('t')),point);
  assert(!music.searchParams.has('end'));
  assert.equal(links[1][1],'https://www.deezer.com/track/'+x.dz);
  assert.equal(links[2][1],'https://www.youtube.com/watch?v='+x.yt+(point?'&t='+point+'s':''));
  assert(point>=0&&point+60<=x.seconds);
  if(seed)assert(point>=Math.min(15,Math.floor((x.seconds-30)/4))&&point<=x.seconds-30);
  const shortcut=new URL(api.shortcutUrl(music.href));
  assert.equal(shortcut.searchParams.get('name'),'Gira Disco 30s');assert.equal(shortcut.searchParams.get('text'),music.href);
 }
}
for(const duration of [8,30,30.95,NaN,Infinity,undefined])assert.equal(api.startPoint(duration,.7),0);
for(const seed of [-2,NaN,null,Infinity])assert.equal(api.startPoint(200,seed),0);
const sinatra=api.catalog.find(x=>x.yt==='LWXUdqvVO8Y');
assert.equal(sinatra.seconds,163);
assert.equal(api.startPoint(sinatra.seconds,.999999),103);
assert.equal(api.decodeCard('https://music.youtube.com/watch?v=LWXUdqvVO8Y&t=118').links[0][1],'https://music.youtube.com/watch?v=LWXUdqvVO8Y&t=103');
const guns=api.catalog.find(x=>x.yt==='1w7OgIMMRc4');
assert.equal(guns.seconds,303);
assert.equal(api.startPoint(guns.seconds,.999999),243);
assert.equal(api.decodeCard('https://music.youtube.com/watch?v=1w7OgIMMRc4&t=312').links[0][1],'https://music.youtube.com/watch?v=1w7OgIMMRc4&t=243');
console.log('All 647 tracks leave at least 30 seconds on YouTube and YouTube Music, including older DJ QR codes');
console.log('Studio and original editions, timestamps and iOS links OK');
for(const p of ['dz','isrc'])assert.equal(new Set(b.map(x=>x[p])).size,323);
assert.equal(new Set(b.map(x=>x.artist+x.title)).size,323);
const counts={};for(const s of b){let k=s.year<1950?1940:Math.floor(s.year/10)*10;counts[k]=(counts[k]||0)+1;assert(!/\b(ao vivo|en vivo|live|concerto|acústico|remix|unplugged)\b/i.test(s.title+' '+s.album))}
assert.deepEqual(Object.values(counts),[4,16,41,46,52,50,42,47,25]);
assert(!api.down({beta:0,gamma:0}));assert(!api.down({beta:null,gamma:0}));assert(api.down({beta:178,gamma:-5}));assert(api.down({beta:-172,gamma:11}));
assert.throws(()=>api.cleanUrl('https://youtube.com.evil.example/watch?v=12345678901'));
assert.throws(()=>api.cleanUrl('javascript:alert(1)'));assert.equal(api.cleanUrl('https://youtu.be/12345678901'),'https://www.youtube.com/watch?v=12345678901');
for(let i=0;i<b.length;i++)for(let n=0;n<24;n++){const line=ids.slice(0,23);assert.equal(api.valid(line,n,b[i].year),line.slice(0,n).every(id=>api.get(id).year<=b[i].year)&&line.slice(n).every(id=>api.get(id).year>=b[i].year))}
console.log('catalog OK, 7752 interval tests OK')
async function checkDJ(){
 const d=w.document,find=s=>d.querySelector(s),change=(el)=>el.dispatchEvent(new w.Event('change',{bubbles:true}));
 const tilt=beta=>w.dispatchEvent(Object.assign(new w.Event('deviceorientation'),{beta,gamma:0}));
 const sample=api.urls(b[80],.42),url=sample[0][1],opened=[];
 const record=e=>{const a=e.target.closest('a');if(a){e.preventDefault();opened.push(a.href)}};
 d.addEventListener('click',record);
 assert(!api.decodeCard('javascript:alert(1)'));assert(!api.decodeCard('https://evil.com/track/123'));
 assert(!api.decodeCard('https://music.youtube.com.evil.com/watch?v=12345678901'));
 assert.equal(api.decodeCard('https://music.youtube.com/watch?v=12345678901').known,false);
 assert.equal(api.decodeCard(url+'&extra=123').links[0][1],url);
 const q=w.qrcode(0,'M');q.addData(url);q.make();let size=(q.getModuleCount()+8)*5;
 const image=new Uint8ClampedArray(size*size*4).fill(255);
 for(let y=20;y<size-20;y++)for(let x=20;x<size-20;x++)if(q.isDark(Math.floor(y/5)-4,Math.floor(x/5)-4))image.fill(0,(y*size+x)*4,(y*size+x)*4+3);
 w.HTMLCanvasElement.prototype.getContext=()=>({drawImage(){},getImageData(){return {data:image}}});
 const video=w.HTMLVideoElement.prototype;
 for(const [key,value] of Object.entries({videoWidth:size,videoHeight:size,readyState:3}))Object.defineProperty(video,key,{value});
 video.play=async()=>{};
 let stopped=0;const track={stop(){stopped++},addEventListener(){}};
 const media={getTracks:()=>[track],getVideoTracks:()=>[track]};
 w.navigator.mediaDevices={getUserMedia:async opts=>{assert.equal(opts.audio,false);return media}};
 click('dj');click('settings');assert.equal(find('#djService').value,'YouTube Music');
 find('#djService').value='Deezer';change(find('#djService'));click('close');click('scan');await wait(40);
 assert.equal(stopped,1);assert(!find('#lens'));assert.equal(opened.length,0);
 assert.match(find('#djTitle').textContent,/Vire a tela/);
 tilt(170);await wait(450);assert.equal(opened.length,0);
 tilt(10);tilt(170);click('settings');await wait(450);assert.equal(opened.length,0);click('close');
 tilt(10);tilt(170);await wait(450);assert.equal(opened.length,1);assert.equal(new URL(opened[0]).searchParams.get('text'),sample[1][1]);assert.equal(new URL(opened[0]).searchParams.get('name'),'Gira Disco 30s');
 await checkReturn('dj');assert(!find('#clipTime'));assert(!find('.manualPause'));
 assert.equal(new URL(find('#djButtons a').href).searchParams.get('text'),sample[1][1]);
 tilt(20);tilt(170);await wait(450);assert.equal(opened.length,1);
 click('scan');await wait(40);assert.equal(opened.length,1);
 tilt(10);tilt(170);tilt(0);await wait(450);assert.equal(opened.length,1);
 find('#djButtons a').click();tilt(0);tilt(175);await wait(460);assert.equal(opened.length,2);
 assert.equal(new URL(opened[1]).searchParams.get('text'),sample[1][1]);
 click('home');click('dj');click('settings');assert.equal(find('#djService').value,'Deezer');
 find('#djService').value='YouTube';change(find('#djService'));find('#djTrigger').value='tap';change(find('#djTrigger'));click('close');
 click('scan');await wait(40);assert.equal(opened.length,2);assert.equal(new URL(find('#djButtons a').href).searchParams.get('text'),sample[2][1]);
 click('settings');find('#djTrigger').value='scan';change(find('#djTrigger'));click('close');
 click('scan');await wait(40);assert.equal(opened.length,3);opened.pop();
 click('settings');find('#djService').value='Spotify';change(find('#djService'));click('close');
 const onSpotify=b.find(s=>s.sp);
 api.djResult(api.decodeCard(api.urls(onSpotify)[0][1]),true);await wait(10);
 assert.equal(opened.length,3);assert.equal(new URL(opened.pop()).searchParams.get('text'),'https://open.spotify.com/track/'+onSpotify.sp);
 api.djResult({known:true,links:[sample[0]]},true);assert.equal(opened.length,2);
 assert.equal(new URL(find('#djButtons a').href).searchParams.get('text'),sample[0][1]);
 api.djResult(api.decodeCard('https://music.youtube.com/watch?v=12345678901'),true);assert.equal(opened.length,2);
 w.navigator.mediaDevices.getUserMedia=async()=>{throw new w.DOMException('denied','NotAllowedError')};
 click('scan');await wait(15);assert.match(find('#scanStatus').textContent,/Permita/);
 let release;const prev=stopped;w.navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>release=resolve);
 click('scan');click('home');release(media);await wait(15);assert.equal(stopped,prev+1);assert(!find('#lens'));
 d.removeEventListener('click',record);
 click('dj');click('settings');find('#djTrigger').value='flip';change(find('#djTrigger'));find('#djService').value='YouTube Music';change(find('#djService'));click('close');
 api.djResult(api.decodeCard(url),true);await wait(10);
 tilt(10);tilt(170);click('home');await wait(460);assert.equal(opened.length,2);
 console.log('DJ camera simulation and real QR image decoding, preferred service, fallback, flip/scan/tap, shortcuts, denied permission and cleanup OK')
}

const subtest=async (ua,standalone,hash,keys=[])=>{
 const win=new JSDOM(read('index.html'),{url:'https://icazevedo-private.github.io/gira-disco/'+hash,runScripts:'outside-only'}).window;
 Object.defineProperty(win.navigator,'userAgent',{value:ua});
 Object.defineProperty(win.navigator,'standalone',{value:standalone});
 win.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 win.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new win.Event('close'))};
 win.HTMLElement.prototype.scrollIntoView=()=>{};
 win.indexedDB=indexedDB;win.scrollTo=()=>{};
 for(const key of keys)win.localStorage.setItem('gira.'+key,w.localStorage.getItem('gira.'+key));
 win.eval(['songs.js','qr.js','jsQR.js','app.js'].map(read).join('\n;\n'));
 await wait(20);
 return win;
};
async function checkReturn(type){
 const copy=await subtest('iPhone',true,'',['configured','game','return','djService','flipService']);
 assert(copy.document.querySelector('main.'+type));
 const sel=type==='round'?'.media a':'#djButtons a';
 assert.equal(copy.document.querySelector(sel).href,w.document.querySelector(sel).href);
 assert.equal(JSON.parse(copy.localStorage.getItem('gira.return')),null);
 assert(!copy.document.querySelector('.listening'));
 copy.close();
 w.document.dispatchEvent(new w.Event('visibilitychange'));
 assert.equal(JSON.parse(w.localStorage.getItem('gira.return')),null);
}
function checkDownloads(doc){
 const direct=doc.querySelector('a.install');
 assert.equal(direct.getAttribute('href'),encodeURIComponent('Gira Disco 30s.shortcut')+'?v=19');
 const backup=doc.querySelector('a[download$=".zip"]');
 assert.equal(backup.download,'Gira-Disco-30s.zip');
 assert.equal(backup.getAttribute('href'),backup.download+'?v=19');
 assert(!doc.querySelector('a[href^="webapp:"]'));
}
async function checkSetup(){
 for(const hash of ['','#qr']){
  const win=await subtest('iPhone',false,hash);
  const doc=win.document,find=q=>doc.querySelector(q);
  const click=action=>find('[data-go="'+action+'"]').click();
  assert.match(find('.copy').textContent,/só mostra o QR/);
  assert(!find('[data-go=dj]'));
  click('decks');click('qty:world:half');
  assert.equal(find('#qty-world').value,'162');
  assert.match(find('#available').textContent,/485 cartas/);
  click('qty:br:0');click('close');click('new');assert.match(find('#advancedSummary').textContent,/QR do DJ/);assert(!find('#tableDJ'));click('begin');
  const game=JSON.parse(win.localStorage.getItem('gira.game'));
  const chosen=[...game.deck,game.card,...game.lines.flat()];
  assert.equal(new Set(chosen).size,162);assert(chosen.every(id=>id.startsWith('w')));
  assert(find('.qrbox svg'));assert(!find('main a,[data-go=play]'));
  click('settings');assert(!find('#tableDJ,#autoFlip,#djTrigger'));click('close');
  click('slot:0');click('reveal');click('detail:'+game.card);
  assert(find('.links a'));assert(!find('a[href*="youtube.com"]'));
  click('close');click('home');click('installation');checkDownloads(doc);
  click('home');click('decks');assert.equal(find('#qty-world').value,'162');
  const period=find('#period');period.value='2020';period.dispatchEvent(new win.Event('change',{bubbles:true}));
  click('qty:world:half');assert.equal(find('#qty-world').value,'13');
  const field=find('#qty-br');field.value='4';field.dispatchEvent(new win.Event('input',{bubbles:true}));
  assert.match(find('#available').textContent,/17 cartas/);
  period.value='';period.dispatchEvent(new win.Event('change',{bubbles:true}));
  assert.equal(find('#qty-world').value,'162');assert.equal(find('#qty-br').value,'0');
  click('qty:world:0');click('close');click('cards');assert(find('#available.warning'));
  win.close();
 }
 for(const hash of ['#dj','#atalho']){
  const win=await subtest('iPhone',false,hash);
  assert(win.document.querySelector('[data-go=home]'));assert(!win.document.querySelector('#activation,[data-go=scan]'));
  assert(!win.document.querySelector('a[href^="webapp:"]'));
  assert.match(win.document.querySelector('main').textContent,/Saia do Safari e toque no ícone/);
  checkDownloads(win.document);
  win.close();
 }
 const locked=await subtest('iPhone',true,'#dj');assert(locked.document.querySelector('#activation'));assert(!locked.document.querySelector('#djService'));locked.close();
 for(const ua of ['iPad','Macintosh','Linux']){
  const win=await subtest(ua,false,'#dj');
  assert(win.document.querySelector('#djPlayer'));win.close();
 }

 const d=w.document,find=s=>d.querySelector(s);
 assert(!w.localStorage.getItem('gira.probe'));assert(!w.localStorage.getItem('gira.shortcut'));
 checkDownloads(d);
 assert(!find('.home'));assert(find('#activation'));assert(!find('[data-go]'));
 assert.equal(find('a[href^="shortcuts:"]').href,'shortcuts://run-shortcut?name=Gira%20Disco%2030s');
 find('#pin').value='9999';find('form').requestSubmit();assert(find('#activationError').textContent);
 assert(!find('[data-go]'));
 find('#pin').value='4275';find('form').requestSubmit();assert(find('.home'));assert(!find('.timing'));assert(find('header [aria-label="Configurações"]'));click('settings');
 checkDownloads(d.querySelector('dialog'));
 const a=find('a.install');assert.equal(a.download,'Gira Disco 30s.shortcut');
 assert(fs.readFileSync(a.download).subarray(0,4).equals(Buffer.from('AEA1')));
 assert.equal(decodeURIComponent(new URL(a.href).pathname.split('/').pop()),a.download);
 assert.match(d.querySelector('dialog').textContent,/aguarda 30 segundos e envia três comandos de pausa/);
 assert.doesNotMatch(d.querySelector('dialog').textContent,/Relógio|Parar Reprodução|timer/i);
 assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(a.download)).digest('hex'),'42484e78b891da3d44ecc2c67d8502dcdb4e7ec7213a0aec54e777bbee555374');
 click('target:5');click('close');click('settings');
 assert.equal(find('[data-go="target:5"]').getAttribute('aria-pressed'),'true');
 assert.doesNotMatch(d.body.textContent,/Pausa automática ativada|contagem de 3|Opções/i);
 click('close');click('new');
 assert(find('.setup'));assert(!find('dialog').open);assert(!api.game());
 assert.equal(find('.setup [data-go="target:5"]').getAttribute('aria-pressed'),'true');
 assert.match(find('#decksSummary').textContent,/Brasil/);assert.match(find('#advancedSummary').textContent,/YouTube Music/);
 click('settings');assert(find('#advanced').open);assert(!find('dialog').open);
 click('num:6');click('qty:world:half');assert.match(find('#matchSummary').textContent,/6 equipes · 485/);
 find('#flipService').value='Spotify';find('#flipService').dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.match(find('#advancedSummary').textContent,/Spotify/);click('home');
 click('new');assert.match(find('#matchSummary').textContent,/2 equipes · 323/);assert.equal(find('#flipService').value,'YouTube Music');
 click('begin');assert.equal(api.game().target,5);assert(!find('dialog').open);
 assert(!find('[data-go="open"],[data-go="flip"],#counting'));
 assert.match(find('.media a').href,/^shortcuts:/);assert.match(find('.media a').textContent,/30 s/);assert.equal(new URL(find('.media a').href).searchParams.get('name'),'Gira Disco 30s');
 const g=api.game(),seed=g.seed,card=g.card;
 click('slot:0');click('settings');click('num:3');
 find('#flipService').value='Deezer';find('#flipService').dispatchEvent(new w.Event('change',{bubbles:true}));
 click('close');assert.equal(g.seed,seed);assert.equal(g.card,card);assert.equal(api.chosen(),0);assert(find('.slot.active'));assert.equal(g.lines.length,2);
 assert(find('.media a').href.includes('deezer.com'));
 const copy=await subtest('iPhone',true,'',['configured','rules','flipService']);
 copy.document.querySelector('[data-go="new"]').click();
 assert(!copy.localStorage.getItem('gira.game'));assert(copy.document.querySelector('.setup'));
 copy.document.querySelector('[data-go="begin"]').click();
 assert.equal(JSON.parse(copy.localStorage.getItem('gira.game')).lines.length,3);
 assert(copy.document.querySelector('.media a').href.includes('deezer.com'));copy.close();
 click('home');click('new');click('num:4');click('begin');assert(find('dialog').open);click('close');
 assert(find('.setup'));assert.equal(api.game().card,card);click('home');assert.equal(JSON.parse(w.localStorage.getItem('gira.rules')).num,3);
 click('cards');assert(find('dialog').open);click('close');click('resume');assert.equal(api.game().card,card);
 click('qr');assert(find('dialog a').href.startsWith('https://'));click('close');
 click('score');click('end');click('home');
 const aw=new JSDOM(read('index.html'),{url:'https://icazevedo-private.github.io/gira-disco/',runScripts:'outside-only'}).window;
 Object.defineProperty(aw.navigator,'userAgent',{value:'Mozilla/5.0 (Linux; Android 15) Chrome Mobile'});
 aw.indexedDB=indexedDB;aw.scrollTo=()=>{};aw.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 aw.HTMLDialogElement.prototype.close=function(){this.open=false};aw.localStorage.setItem('gira.clockShortcut','true');
 aw.eval(['songs.js','qr.js','jsQR.js','app.js'].map(read).join('\n;\n')+';window.androidOn=shortcutOn()');
 assert.equal(aw.androidOn,false);assert(!aw.document.querySelector('.timing'));
 aw.document.querySelector('[data-go="cards"]').click();assert(!aw.document.querySelector('dialog').open);
 assert.match(aw.document.querySelector('.media a').href,/^https:/);await wait(30);aw.close();
 console.log('iOS and Android setup, persisted configuration, shortcut download, media pause links and raw QR links OK')
}
async function autoChecks(){
 const d=w.document,el=s=>d.querySelector(s),opened=[];
 const capture=e=>{const a=e.target.closest('a');if(a){e.preventDefault();opened.push(a.href)}};
 const tilt=beta=>w.dispatchEvent(Object.assign(new w.Event('deviceorientation'),{beta,gamma:0}));
 d.addEventListener('click',capture);
 click('settings');assert(el('#autoFlip').checked);
 el('#flipService').value='Deezer';el('#flipService').dispatchEvent(new w.Event('change',{bubbles:true}));
 click('close');click('cards');assert(!el('dialog').open);assert(!el('[data-go=open],[data-go=flip]'));await wait(15);assert(requests===1);assert(el('.listening'));assert(el('.media a').href.includes('deezer.com'));
 tilt(175);await wait(470);assert.equal(opened.length,0);
 tilt(15);tilt(175);click('qr');await wait(455);assert.equal(opened.length,0);click('close');
 tilt(10);tilt(170);await wait(460);assert.equal(opened.length,1);assert.equal(opened[0],el('.media a').href);await checkReturn('round');
 tilt(10);tilt(175);click('home');click('resume');await wait(5);tilt(10);tilt(170);await wait(460);assert.equal(opened.length,1);
 click('skip');await wait(5);tilt(10);tilt(170);await wait(460);assert.equal(opened.length,2);
 click('settings');el('#flipService').value='YouTube Music';el('#flipService').dispatchEvent(new w.Event('change',{bubbles:true}));click('close');
 assert(api.game().flipDone);tilt(15);tilt(170);await wait(470);assert.equal(opened.length,2);
 click('skip');await wait(5);
 tilt(15);tilt(170);await wait(460);assert.equal(opened.length,3);assert.match(opened[2],/^shortcuts:/);assert(new URL(opened[2]).searchParams.get('text').includes('&t='));
 
 click('skip');await wait(5);tilt(15);tilt(175);click('reveal');await wait(450);assert.equal(opened.length,3);
 click('next');await wait(5);tilt(15);tilt(170);Object.defineProperty(d,'hidden',{value:true});d.dispatchEvent(new w.Event('visibilitychange'));await wait(480);assert.equal(opened.length,3);
 Object.defineProperty(d,'hidden',{value:false});click('settings');el('#autoFlip').click();click('close');click('skip');await wait(5);
 assert(!el('.listening'));assert.equal(requests,1);
 click('settings');w.DeviceOrientationEvent.requestPermission=async()=>{requests++;return 'denied'};el('#autoFlip').click();click('close');await wait(5);
 assert(el('#guide').textContent.includes('indisponível'));click('skip');await wait(5);assert.equal(requests,2);
 click('settings');el('#autoFlip').click();w.DeviceOrientationEvent.requestPermission=async()=>{requests++;return 'granted'};el('#autoFlip').click();click('close');
 await wait(5);assert(el('.listening'));assert.equal(requests,3);
 click('score');click('end');click('home');d.removeEventListener('click',capture);
 console.log('Auto flip OK: service, single prompt, default on, gesture once per card, QR, shortcut, resume, background, denial and retry')
}
async function androidChecks(){
 for(const native of [false,true]){
  const win=new JSDOM(read('index.html'),{url:(native?'https://appassets.androidplatform.net/':'https://icazevedo-private.github.io/gira-disco/')+'#dj',runScripts:'outside-only'}).window;
  Object.defineProperty(win.navigator,'userAgent',{value:'Android'});win.isSecureContext=true;
  Object.defineProperty(win.document,'hidden',{configurable:true,value:false});
  win.DeviceOrientationEvent=class{};win.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 win.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new win.Event('close'))};
 win.HTMLElement.prototype.scrollIntoView=()=>{};
 win.indexedDB=indexedDB;win.scrollTo=()=>{};
  const d=win.document, opened=[];
  d.addEventListener('click',e=>{if(e.target.closest('a')){e.preventDefault();opened.push(e.target.closest('a').href)}});
  win.eval(['songs.js','qr.js','jsQR.js','app.js'].map(read).join('\n;\n')+';window.card=url=>djResult(decodeCard(url),true);');
  const download=()=>d.querySelector('a[download][href*=".apk"]');
  assert.equal(!!download(),!native);
  if(!native){
   assert(!download().closest('details'));
   assert(download().href.endsWith('/android/Gira-Disco-DJ.apk?v=17'));
   d.querySelector('[data-go="home"]').click();
   assert(d.querySelector('.home .apkDownload'));assert(!download().closest('details'));
   d.querySelector('[data-go="dj"]').click();assert(d.querySelector('.dj .apkDownload'));
  }
  const u=api.urls(b[80],.42)[0][1];
  const tilt=beta=>win.dispatchEvent(Object.assign(new win.Event(native?'giraface':'deviceorientation'),{beta,gamma:0}));
  win.card(u);await wait(5);tilt(10);tilt(174);await wait(455);
  assert.equal(opened.length,1);
  assert.equal(opened[0],native?u:u.replace('https:', 'intent:')+'#Intent;scheme=https;package=com.google.android.apps.youtube.music;end');
  win.localStorage.setItem('gira.djAndroid','"link"');
  win.card(u);await wait(5);tilt(10);tilt(174);await wait(455);assert.equal(opened[1],u);
  win.card(u);await wait(5);tilt(10);tilt(174);Object.defineProperty(d,'hidden',{value:true});d.dispatchEvent(new win.Event('visibilitychange'));await wait(455);
  assert.equal(opened.length,2);win.close();
 }
 console.log('DJ Android web intent, HTTPS and native handoff, original timestamp and background cancellation OK');
}
async function main(){
 await wait(50);await checkSetup();await autoChecks();await checkDJ();await androidChecks();click('settings');click('num:2');click('target:3');click('close');click('new');click('begin');let g=api.game();
 assert.equal(new Set(g.deck.concat(g.card,g.lines.flat())).size,323);
 const primary=()=>w.document.querySelector('.media a.primary').href;
 const first=primary();assert(new URL(first).searchParams.get('text').includes('music.youtube.com/watch?v='));assert(new URL(first).searchParams.get('text').includes('&t='));
 click('home');click('resume');assert.equal(primary(),first);
 assert(!w.document.querySelector('.player [data-go="shortcut"]'));
 assert(!w.document.querySelector('.player .clipbar'));
 const before=new URL(primary()).searchParams.get('text');
 assert.equal(new URL(primary()).searchParams.get('text'),before);
 assert.equal(primary(),first);
 click('qr');assert(w.document.querySelector('#code svg'));assert.equal(w.document.querySelector('dialog a').href,before);
 click('service:1');assert(w.document.querySelector('dialog a').href.includes('deezer.com/track/'));click('pinQR');
 const firstQR=w.document.querySelector('#roundOutput svg').outerHTML;
 assert(!w.document.querySelector('.media a'));assert(!w.document.querySelector('.listening'));
 click('skip');assert.equal(g.deck.length,319);assert.notEqual(w.document.querySelector('#roundOutput svg').outerHTML,firstQR);
 click('slot:0');click('settings');assert(w.document.querySelector('#tableDJ').checked);w.document.querySelector('#tableDJ').click();click('close');
 assert.equal(api.chosen(),0);assert(primary().startsWith('shortcuts:'));
 click('home');click('resume');assert(!w.document.querySelector('.answer'));
 let loops=0;
 while(!g.done&&loops++<10){
 const line=g.lines[g.turn];let n=0;
 while(!api.valid(line,n,api.get(g.card).year))n++;
 if(loops===1&&api.get(g.card).year!==api.get(line[0]).year)n=1-n;
 const hit=api.valid(line,n,api.get(g.card).year);
 click('slot:'+n);click('reveal');assert(g.reveal);assert.equal(g.hit,hit);assert(w.document.querySelector('.answer'));click('next')
 }
 assert(g.done);assert(w.document.querySelector('.finish'));click('home');click('library');assert.equal(w.document.querySelectorAll('#list button').length,647);
 click('add');const form=w.document.querySelector('form');
 for(const [name,value] of Object.entries({year:2021,artist:'Exemplo',title:'<teste>',url:'https://music.youtube.com/watch?v=12345678901'}))form.elements[name].value=value;
 form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.equal(w.document.querySelectorAll('#list button').length,1);assert(w.document.querySelector('#list').textContent.includes('<teste>'));
 click('home');click('cards');g=api.game();
 api.check(g.card);api.mock();click('home');click('resume');await wait(10);
 assert(primary().startsWith('shortcuts:'));
 click('home');click('settings');
 const source=w.document.querySelector('#source');source.value='local';source.dispatchEvent(new w.Event('change',{bubbles:true}));
 click('close');click('cards');click('start:cards');g=api.game();await wait(10);
 assert.equal(g.source,'local');
 const tilt=(beta)=>w.dispatchEvent(Object.assign(new w.Event('deviceorientation'),{beta,gamma:0}));
 tilt(175);tilt(30);await wait(470);assert.equal(started,0);tilt(175);await wait(500);assert.equal(started,1);assert.equal(lastStart[2],15);assert(lastStart[1]>0);click('pause');click('play');await wait(15);assert.equal(started,2);
 click('reveal');click('next');assert(g.done);click('home');click('new');assert(w.document.querySelector('#decks').open);assert(w.document.querySelector('[data-go=begin]').disabled);assert(w.document.querySelector('#available.warning'));
 click('home');console.log('UI, persistence, multiplayer, cards, file sensor, immediate playback and deck validation OK');
 let checks=0;
 for(const s of api.catalog)for(const [,url] of api.urls(s,.43)){
 const q=w.qrcode(0,'M');q.addData(url);q.make();let size=(q.getModuleCount()+8)*4;
 const image=new Uint8ClampedArray(size*size*4).fill(255);
 for(let y=16;y<size-16;y++)for(let x=16;x<size-16;x++){if(q.isDark((y>>2)-4,(x>>2)-4))image.fill(0,(y*size+x)*4,(y*size+x)*4+3)}
 const decoded=jsQR(image,size,size)?.data;
 assert.equal(decoded,url);
 const dj=api.decodeCard(decoded);assert(dj?.known,url);
 assert.equal(dj.links[0][1],api.urls(s,url.includes('/watch?')?.43:0)[0][1]);
 assert.equal(dj.links[1][1],api.urls(s)[1][1]);checks++;
 }
 console.log(checks,'QR roundtrips OK');w.close()
}
main().catch(e=>{console.error(e);process.exit(1)})
