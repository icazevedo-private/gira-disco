const {JSDOM}=require('jsdom'),{indexedDB}=require('fake-indexeddb'),assert=require('node:assert/strict'),fs=require('fs'),jsQR=require('jsqr');
const read=f=>fs.readFileSync(f,'utf8')
const {window:w}=new JSDOM(read('index.html'),{url:'https://icazevedo-private.github.io/gira-disco/',runScripts:'outside-only'});
w.indexedDB=indexedDB;w.scrollTo=()=>{};w.matchMedia=()=>({matches:true});w.HTMLElement.prototype.scrollIntoView=()=>{};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
let started=0;w.AudioContext=class {state='running';async resume(){}async decodeAudioData(){return {}}createBufferSource(){return {start:()=>started++,connect(){},stop(){}}}};
w.DeviceOrientationEvent=class{static async requestPermission(){return 'granted'}};w.isSecureContext=true;
w.addEventListener('error',e=>{throw e.error})
const run=s=>w.eval(s);run(['songs.js','qr.js','app.js'].map(read).join('\n;\n')+';window.api={base,urls,valid,down,cleanUrl,get,attach,game:()=>game,chosen:()=>chosen,ready:()=>files.size,check:(id)=>files.add(id),mock:()=>{storeFiles=async()=>new Blob(["test"])}}');
const {$}=w,api=w.api,click=s=>{const el=w.document.querySelector('[data-go="'+s+'"]');assert.ok(el&&!el.disabled,s);el.click()},wait=ms=>new Promise(r=>setTimeout(r,ms));
const b=api.base,ids=b.map(s=>s.id);
assert.equal(b.length,323);
for(const p of ['dz','isrc'])assert.equal(new Set(b.map(x=>x[p])).size,323);
assert.equal(new Set(b.map(x=>x.artist+x.title)).size,323);
const counts={};for(const s of b){let k=s.year<1950?1940:Math.floor(s.year/10)*10;counts[k]=(counts[k]||0)+1;assert(!/\b(ao vivo|en vivo|live|concerto|acústico|remix|unplugged)\b/i.test(s.title+' '+s.album))}
assert.deepEqual(Object.values(counts),[4,16,41,46,52,50,42,47,25]);
assert(!api.down({beta:0,gamma:0}));assert(!api.down({beta:null,gamma:0}));assert(api.down({beta:178,gamma:-5}));assert(api.down({beta:-172,gamma:11}));
assert.throws(()=>api.cleanUrl('https://youtube.com.evil.example/watch?v=12345678901'));
assert.throws(()=>api.cleanUrl('javascript:alert(1)'));assert.equal(api.cleanUrl('https://youtu.be/12345678901'),'https://www.youtube.com/watch?v=12345678901');
for(let i=0;i<b.length;i++)for(let n=0;n<24;n++){const line=ids.slice(0,23);assert.equal(api.valid(line,n,b[i].year),line.slice(0,n).every(id=>api.get(id).year<=b[i].year)&&line.slice(n).every(id=>api.get(id).year>=b[i].year))}
console.log('catalog OK, 7752 interval tests OK')
async function main(){
 await wait(50);click('new');click('num:2');click('target:3');click('start');let g=api.game();
 assert.equal(new Set(g.deck.concat(g.card,g.lines.flat())).size,323);
 click('qr');assert(w.document.querySelector('#code svg'));click('close');click('open');assert(w.document.querySelector('dialog a'));click('close');click('skip');assert.equal(g.deck.length,319);
 click('home');click('resume');assert(!w.document.querySelector('.answer'));
 let loops=0;
 while(!g.done&&loops++<10){
 const line=g.lines[g.turn];let n=0;
 while(!api.valid(line,n,api.get(g.card).year))n++;
 if(loops===1&&api.get(g.card).year!==api.get(line[0]).year)n=1-n;
 const hit=api.valid(line,n,api.get(g.card).year);
 click('slot:'+n);click('reveal');assert(g.reveal);assert.equal(g.hit,hit);assert(w.document.querySelector('.answer'));click('next')
 }
 assert(g.done);assert(w.document.querySelector('.finish'));click('home');click('library');assert.equal(w.document.querySelectorAll('#list button').length,323);
 click('add');const form=w.document.querySelector('form');
 for(const [name,value] of Object.entries({year:2021,artist:'Exemplo',title:'<teste>',url:'https://music.youtube.com/watch?v=12345678901'}))form.elements[name].value=value;
 form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.equal(w.document.querySelectorAll('#list button').length,1);assert(w.document.querySelector('#list').textContent.includes('<teste>'));
 click('home');click('cards');click('start');g=api.game();
 api.check(g.card);api.mock();click('home');click('resume');click('flip');await wait(10);
 const tilt=(beta)=>w.dispatchEvent(Object.assign(new w.Event('deviceorientation'),{beta,gamma:0}));
 tilt(175);tilt(30);await wait(470);assert.equal(started,0);tilt(175);await wait(500);assert.equal(started,1);click('pause');click('flip');click('count');await wait(3200);assert.equal(started,2);
 click('reveal');click('next');assert.equal(g.deck.length,322);click('home');click('resume');console.log('UI, persistence, multiplayer, cards, file sensor & countdown mocks OK');
 let checks=0;
 for(const s of b)for(const [,url] of api.urls(s)){
 const q=w.qrcode(0,'M');q.addData(url);q.make();let size=(q.getModuleCount()+8)*4;
 const image=new Uint8ClampedArray(size*size*4).fill(255);
 for(let y=16;y<size-16;y++)for(let x=16;x<size-16;x++){if(q.isDark((y>>2)-4,(x>>2)-4))image.fill(0,(y*size+x)*4,(y*size+x)*4+3)}
 assert.equal(jsQR(image,size,size)?.data,url);checks++;
 }
 console.log(checks,'QR roundtrips OK');w.close()
}
main().catch(e=>{console.error(e);process.exit(1)})
