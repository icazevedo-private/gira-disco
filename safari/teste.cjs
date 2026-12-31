const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function test(){
 const {window:w}=new JSDOM(fs.readFileSync(__dirname+'/index.html','utf8'),{url:'https://icazevedo-private.github.io/gira-disco/safari/',runScripts:'outside-only'});
 const d=w.document,node=id=>d.getElementById(id),click=id=>node(id).click();
 const tilt=(beta,gamma=0)=>w.dispatchEvent(Object.assign(new w.Event('deviceorientation'),{beta,gamma}));
 const hide=hidden=>{Object.defineProperty(d,'hidden',{value:hidden,configurable:true});d.dispatchEvent(new w.Event('visibilitychange'))};
 w.isSecureContext=true;hide(false);
 node('holder').getBoundingClientRect=()=>({height:200,bottom:300,top:100});
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 let asks=0,granted=true,manual=0,players=[],loads=[],now=0,destroyed=0;
 w.DeviceOrientationEvent={requestPermission:async()=>{asks++;return granted?'granted':'denied'}};
 w.YT={Player:class{
  constructor(el,options){
   players.push(this);this.events=options.events;this.params=options.playerVars;
   assert(!node('holder').hidden);assert(node('art').hidden);
   assert.equal(options.playerVars.playsinline,1);
   assert.equal(options.playerVars.end-options.playerVars.start,15);
   Promise.resolve().then(()=>this.events.onReady({target:this}));
  }

  getCurrentTime(){return now}
  playVideo(){if(!this.started){this.started=true;loads.push({startSeconds:this.params.start,endSeconds:this.params.end});return}manual++;this.events.onStateChange({data:1})}
  destroy(){destroyed++}
 }};
 w.eval(fs.readFileSync(__dirname+'/teste.js','utf8'));
 click('go');await wait(2);
 tilt(179);await wait(400);assert.equal(players.length,0);
 tilt(15);tilt(174);tilt(60);await wait(400);assert.equal(players.length,0);
 tilt(174);tilt(180);await wait(410);
 assert.equal(asks,1);assert.equal(players.length,1);assert.equal(loads.length,1);
 const {startSeconds:s,endSeconds:e}=loads[0];assert(s>=30&&e<=1424);assert.equal(e,s+15);
 const first=players[0].events;
 first.onStateChange({data:1});now=s+10;await wait(150);
 assert.equal(d.querySelector('progress').value,10);
 first.onStateChange({data:3});tilt(1);tilt(170);await wait(410);
 assert.equal(players.length,1);assert.equal(destroyed,0);now=e;await wait(150);
 assert(node('holder').hidden);assert.equal(destroyed,1);assert.match(node('guide').textContent,/Ao virar/);
 tilt(175);await wait(400);assert.equal(players.length,1);
 tilt(0);tilt(178);await wait(410);assert.equal(asks,1);assert.equal(players.length,2);assert.notEqual(loads[1].startSeconds,s);
 players[1].events.onAutoplayBlocked();assert.match(node('heading').textContent,/Toque/);
 click('go');assert.equal(manual,1);players[1].events.onStateChange({data:0});assert.equal(destroyed,2);
 assert.match(node('guide').textContent,/Com toque/);
 click('go');await wait(4);hide(true);assert.equal(destroyed,3);
 players[2].events.onStateChange({data:1});assert(node('holder').hidden);
 hide(false);click('alt');granted=false;click('go');await wait(4);assert.match(node('heading').textContent,/bloqueado/);
 click('alt');await wait(4);players[3].events.onError({data:150});assert.match(node('guide').textContent,/150/);
 click('alt');await wait(4);click('alt');assert.equal(destroyed,5);
 assert(!d.querySelector('a[href^="shortcuts"]'));w.close();
 console.log('Safari embed simulations OK: permission, single trigger, visibility, 15 seconds of media, resampling, manual retry, error, cancellation.');
}
test().catch(e=>{console.error(e);process.exit(1)});
