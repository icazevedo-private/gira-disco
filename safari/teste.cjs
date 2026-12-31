const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function test(){
 const {window:w}=new JSDOM(fs.readFileSync(__dirname+'/index.html','utf8'),{url:'https://icazevedo-private.github.io/gira-disco/safari/',runScripts:'outside-only'});
 const d=w.document,node=id=>d.getElementById(id),click=id=>node(id).click();
 const tilt=beta=>w.dispatchEvent(Object.assign(new w.Event('deviceorientation'),{beta,gamma:0}));
 const hide=hidden=>{Object.defineProperty(d,'hidden',{value:hidden,configurable:true});d.dispatchEvent(new w.Event('visibilitychange'))};
 w.isSecureContext=true;hide(false);
 node('holder').getBoundingClientRect=()=>({height:200,bottom:300,top:100});
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 let asks=0,granted=true,players=[],now=0,destroyed=0,blocked=false;
 const neutral='jNQXAC9IVRw',calls=[],flip=async()=>{tilt(0);tilt(177);await wait(410)};
 w.DeviceOrientationEvent={requestPermission:async()=>{asks++;return granted?'granted':'denied'}};
 w.YT={Player:class{
  constructor(el,options){
   players.push(this);this.events=options.events;this.id=options.videoId;
   assert(!node('holder').hidden);assert(node('art').hidden);
   assert.equal(options.playerVars.playsinline,1);assert.equal(options.playerVars.autoplay,1);
   assert.equal(this.id,neutral);now=0;
   Promise.resolve().then(()=>this.events.onReady({target:this}));
  }
  getCurrentTime(){return now}
  getVideoUrl(){return 'https://www.youtube.com/watch?v='+this.id}
  loadVideoById(opts){
   assert.notEqual(opts.videoId,neutral);assert.equal(opts.endSeconds-opts.startSeconds,15);
   assert(opts.startSeconds>=30&&opts.endSeconds<=1425);
   calls.push(opts);this.id=opts.videoId;now=opts.startSeconds;
   if(blocked)this.events.onAutoplayBlocked();else this.events.onStateChange({data:1});
  }
  cueVideoById(opts){assert.equal(opts.videoId,neutral);this.id=neutral;now=0;this.events.onStateChange({data:5})}
  pauseVideo(){this.events.onStateChange({data:2})}
  destroy(){destroyed++}
 }};
 w.eval(fs.readFileSync(__dirname+'/teste.js','utf8'));
 click('go');await wait(5);assert.equal(asks,1);assert.equal(players.length,1);
 const first=players[0].events;
 first.onAutoplayBlocked();assert.match(node('heading').textContent,/Toque/);
 await flip();assert.equal(calls.length,0);
 first.onStateChange({data:1});await wait(355);
 assert.match(node('heading').textContent,/Vire/);assert(node('go').hidden);
 tilt(179);await wait(410);assert.equal(calls.length,0);
 tilt(15);tilt(174);tilt(60);await wait(410);assert.equal(calls.length,0);
 tilt(174);tilt(180);await wait(410);
 assert.equal(calls.length,1);const s=now;now+=10;await wait(105);
 assert.equal(d.querySelector('progress').value,10);
 first.onStateChange({data:3});tilt(170);assert.equal(destroyed,0);
 now=s+15;await wait(440);assert.equal(players[0].id,neutral);
 assert.equal(destroyed,0);assert.match(node('heading').textContent,/Fim/);assert(node('range').hidden);
 await flip();assert.equal(asks,1);assert.equal(players.length,1);assert.equal(calls.length,2);assert.notEqual(now,s);
 first.onStateChange({data:0});await wait(350);assert.equal(players[0].id,neutral);
 blocked=true;await flip();await wait(350);assert.match(node('heading').textContent,/bloqueou/);
 assert.equal(players[0].id,neutral);blocked=false;
 await flip();tilt(111);assert.equal(destroyed,1);assert(node('holder').hidden);assert.match(node('heading').textContent,/interrompido/);
 first.onStateChange({data:1});assert(node('holder').hidden);
 granted=false;click('go');await wait(4);assert.match(node('heading').textContent,/bloqueado/);
 click('alt');await wait(4);players[1].events.onError({data:150});assert.match(node('guide').textContent,/150/);
 click('alt');await wait(4);players[2].events.onStateChange({data:1});now+=15;await wait(120);assert.match(node('heading').textContent,/Fim do teste/);assert.equal(destroyed,3);
 assert.equal(calls.length,4);assert(!d.querySelector('a[href^="shortcuts"]'));w.close();
 console.log('Neutral autoplay, blocked fallback, no exposed preview, 15 seconds, repeated rounds, premature lift, permission denial and neutral-only manual OK');
}
test().catch(e=>{console.error(e);process.exit(1)});
