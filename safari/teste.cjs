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
 let asks=0,granted=true,automatic=0,players=[],now=0,destroyed=0,paused=0,blocked=false;
 w.DeviceOrientationEvent={requestPermission:async()=>{asks++;return granted?'granted':'denied'}};
 w.YT={Player:class{
  constructor(el,options){
   players.push(this);this.events=options.events;
   assert(!node('holder').hidden);assert(node('art').hidden);
   assert.equal(options.playerVars.playsinline,1);assert.equal(options.playerVars.autoplay,0);
   now=options.playerVars.start;assert(now>=30&&now<=1410);
   Promise.resolve().then(()=>this.events.onReady({target:this}));
  }
  getCurrentTime(){return now}
  seekTo(t){now=t}
  playVideo(){automatic++;if(blocked)this.events.onAutoplayBlocked();else this.events.onStateChange({data:1})}
  pauseVideo(){paused++;this.events.onStateChange({data:2})}
  destroy(){destroyed++}
 }};
 w.eval(fs.readFileSync(__dirname+'/teste.js','utf8'));
 click('go');await wait(5);assert.equal(asks,1);assert.equal(players.length,1);
 const first=players[0].events;
 tilt(0);tilt(179);await wait(410);assert.equal(automatic,0);
 first.onStateChange({data:1});now+=.3;await wait(355);
 assert.equal(paused,1);assert.match(node('heading').textContent,/Som liberado/);
 tilt(179);await wait(400);assert.equal(automatic,0);
 tilt(15);tilt(174);tilt(60);await wait(400);assert.equal(automatic,0);
 tilt(174);tilt(180);await wait(410);
 assert.equal(automatic,1);const s=now;now+=10;await wait(100);
 assert.equal(d.querySelector('progress').value,10);
 first.onStateChange({data:3});tilt(1);tilt(170);await wait(410);
 assert.equal(players.length,1);assert.equal(destroyed,0);assert.equal(paused,1);
 now=s+15;await wait(120);
 assert.equal(paused,2);assert(!node('holder').hidden);assert.equal(destroyed,0);assert.match(node('guide').textContent,/Ao virar/);
 tilt(175);await wait(400);assert.equal(automatic,1);
 tilt(0);tilt(178);await wait(410);assert.equal(asks,1);assert.equal(players.length,1);assert.equal(automatic,2);assert.notEqual(now,s);
 now+=15;await wait(130);assert.equal(paused,3);
 blocked=true;tilt(0);tilt(180);await wait(410);assert.match(node('guide').textContent,/play do YouTube/);
 first.onStateChange({data:1});now+=15;await wait(130);assert.match(node('guide').textContent,/Com toque/);
 hide(true);assert.equal(destroyed,1);first.onStateChange({data:1});assert(node('holder').hidden);
 hide(false);granted=false;click('go');await wait(4);assert.match(node('heading').textContent,/bloqueado/);
 click('alt');await wait(4);players[1].events.onError({data:150});assert.match(node('guide').textContent,/150/);
 click('alt');await wait(4);players[2].events.onStateChange({data:1});now+=15;await wait(120);assert.match(node('heading').textContent,/Fim do trecho/);click('alt');assert.equal(destroyed,3);
 assert(!d.querySelector('a[href^="shortcuts"]'));w.close();
 console.log('Safari embed: direct first play, automatic pause, gesture resume, same player across 3 clips, manual fallback, 15 s cutoff and cleanup OK');
}
test().catch(e=>{console.error(e);process.exit(1)});
