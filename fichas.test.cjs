const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom'),{indexedDB}=require('fake-indexeddb');
const file=f=>fs.readFileSync(f,'utf8');
const dom=new JSDOM(file('index.html'),{url:'https://example.com/',runScripts:'outside-only'});
const w=dom.window,d=w.document,el=s=>d.querySelector(s);
w.indexedDB=indexedDB;w.matchMedia=()=>({matches:true});w.scrollTo=()=>{};
w.HTMLElement.prototype.scrollIntoView=()=>{};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
w.localStorage.setItem('gira.chipMode',JSON.stringify('off'));
const saved={mode:'play',deck:['b3','b4'],card:'b2',lines:[['b0'],['b1']],seed:.42,turn:1,target:10,guess:0};
w.localStorage.setItem('gira.game',JSON.stringify(saved));
w.eval(['songs.js','qr.js','app.js'].map(file).join('\n;\n')+
 ';window.test={get,base,current:()=>game,load:g=>{game=g;chosen=null;round()},reset:()=>{game=null;home()}}');
const api=w.test,selector=a=>'[data-go="'+a+'"]',control=a=>(el('dialog[open]')||d).querySelector(selector(a));
function click(a){const b=control(a);assert(b&&!b.disabled,'cannot click '+a);b.click()}
function disabled(a){assert(control(a)?.disabled,a+' must be disabled')}
const stock=api.base.slice().sort((a,b)=>a.year-b.year);
const [old,early,mid,late,newer]=[0,25,120,240,300].map(i=>stock[i].id);
const same=stock.find(c=>c.id!==mid&&c.year===api.get(mid).year).id;
const cardIds=[old,early,mid,late,newer,same];
function fixture({lines=[[early,late],[old],[newer]],card=mid,target=10,tokens,extra={}}={}){
 const deck=stock.map(c=>c.id).filter(id=>!cardIds.includes(id));
 const g={mode:'play',card,deck,seed:.23,lines,target,turn:0,reveal:false,hit:false,tokens,...extra};
 api.load(g);return g;
}
function mode(value){
 click('settings');el('#chipMode').value=value;el('#chipMode').dispatchEvent(new w.Event('change',{bubbles:true}));click('close');
}
function copies(g){return g.lines.flat().filter(id=>id===g.card).length}
function sorted(g){for(const line of g.lines)for(let i=1;i<line.length;i++)assert(api.get(line[i-1]).year<=api.get(line[i]).year)}
function bet(team,slot){click('challenge');click('challenger:'+team);click('stake:'+team+':'+slot)}
click('resume');click('settings');
assert.deepEqual(Array.from(el('#chipMode').options,o=>o.textContent),['Na mesa','No app']);
assert.equal(el('#chipMode').value,'table');assert.equal(el('#chipLabel').textContent,'Na mesa');
assert.equal(JSON.parse(w.localStorage.getItem('gira.chipMode')),'table');
const resumed=JSON.parse(w.localStorage.getItem('gira.game'));
for(const key in saved)assert.deepEqual(resumed[key],saved[key]);
click('close');assert(control('chips'));assert(control('challenge'));
let g=fixture();
click('chips');click('judge');assert(g.reveal);assert.equal(copies(g),0);
for(const team of [1,0,2,2,-1,1]){
 click('assign');click('give:'+team);assert.equal(copies(g),team===-1?0:1);sorted(g);
 if(team>=0)assert(g.lines[team].includes(g.card));
}
click('score');el('#nextTeam').value='2';el('#nextTeam').dispatchEvent(new w.Event('change',{bubbles:true}));click('close');
click('home');click('resume');assert(g.lines[1].includes(g.card));click('next');assert.equal(g.turn,2);assert.equal(g.nextTeam,null);
g=fixture();click('slot:1');click('reveal');assert(g.hit);
click('assign');click('give:2');assert.equal(g.lines[0].length,2);assert.equal(g.lines[2].length,2);
assert.equal(el('#line .miss strong').textContent,String(api.get(mid).year));
click('score');assert.equal(d.querySelectorAll('.teamLine .win').length,1);click('close');
g=fixture();const first=g.card,extra=g.deck.at(-1);
click('slot:1');click('chips');click('buy');click('purchase:1');click('close');
assert.equal(g.card,first);assert.equal(g.seed,.23);assert.equal(g.guess,1);assert.equal(g.turn,0);
assert(g.lines[1].includes(extra));assert(!g.deck.includes(extra));sorted(g);
click('chips');click('buy');click('purchase:0');click('close');assert.equal(g.guess,null);disabled('reveal');
g=fixture();click('slot:0');bet(1,1);click('chips');click('buy');disabled('purchase:0');click('purchase:2');click('close');
assert.equal(g.bets.length,1);click('reveal');assert(g.lines[1].includes(mid));sorted(g);
g=fixture();mode('app');assert.equal(el('#chipMode').value,'app');assert.equal(g.tokens.join(','),'2,2,2');
click('chips');assert(!control('judge'));click('buy');disabled('purchase:0');click('close');
click('skip');assert.equal(g.tokens[0],1);click('skip');assert.equal(g.tokens[0],0);disabled('skip');
g=fixture();click('slot:0');click('challenge');click('challenger:1');disabled('stake:1:0');click('stake:1:2');
assert.equal(g.tokens[1],1);disabled('slot:1');disabled('skip');
click('challenge');click('challenger:2');disabled('stake:2:2');click('stake:2:1');
assert.equal(g.tokens[2],1);click('challenge');click('withdraw:1');assert.equal(g.tokens[1],2);
click('settings');assert(el('#chipMode').disabled);click('close');
g=JSON.parse(w.localStorage.getItem('gira.game'));api.load(g);assert.equal(g.guess,0);assert.equal(g.bets.length,1);
click('reveal');assert(!g.hit);assert(g.lines[2].includes(mid));assert.equal(copies(g),1);
assert.equal(g.tokens[2],1);click('bonus');assert.equal(g.tokens[0],3);assert.match(control('chips').textContent,/3$/);
click('bonus');assert.equal(g.tokens[0],2);click('bonus');click('chips');click('buy');click('purchase:0');click('close');
assert.equal(g.tokens[0],0);disabled('bonus');sorted(g);
g=fixture({lines:[[same],[old],[newer]]});click('slot:0');bet(1,1);click('reveal');
assert(g.lines[0].includes(mid));assert.equal(g.tokens[1],1);assert.equal(copies(g),1);
g=fixture({lines:[[early,same,late],[old],[newer]]});click('slot:0');bet(2,2);bet(1,1);click('reveal');
assert(g.lines[2].includes(mid));assert.equal(copies(g),1);assert.equal(g.tokens.join(','),'2,1,1');
g=fixture({tokens:[5,0,1]});click('slot:0');click('challenge');disabled('challenger:1');click('close');
bet(2,2);click('reveal');assert.equal(copies(g),0);disabled('bonus');assert.equal(g.tokens[2],0);
g=fixture({target:3,lines:[[early,late],[old,newer]]});click('slot:0');bet(1,1);click('reveal');assert.match(control('next').textContent,/resultado/i);
click('next');assert.match(el('.finish h2').textContent,/Equipe 2 venceu/);
g=fixture({target:3,lines:[[early,late],[old,newer]]});click('slot:1');click('reveal');click('assign');click('give:-1');
assert.doesNotMatch(control('next').textContent,/resultado/i);click('next');assert.equal(g.turn,1);
g=fixture({target:3,lines:[[early,late],[old,newer]],tokens:[0,3]});click('chips');click('buy');click('purchase:1');
assert.equal(g.tokens[1],0);assert(g.done);click('close');assert.match(el('.finish h2').textContent,/Equipe 2 venceu/);
g=fixture({extra:{deck:[]}});disabled('skip');click('chips');disabled('buy');click('close');
mode('table');g=fixture({lines:[[early]]});click('slot:1');assert(!control('challenge'));click('reveal');click('assign');click('give:-1');assert.equal(copies(g),0);
api.reset();click('cards');assert(!control('chips'));click('reveal');assert(!control('assign'));
console.log('Fichas: manual rulings, purchases, steals, ties, persistence, bonus, limits, victory, solo and cards OK');
w.close();
