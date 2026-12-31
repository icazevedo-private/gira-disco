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
 ';window.test={get,base,report:matchStats,current:()=>game,load:g=>{game=g;chosen=null;round()},reset:()=>{game=null;home()}}');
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
function bet(team,slot){click('challenge');if(api.current().lines.length>2)click('challenger:'+team);click('stake:'+team+':'+slot)}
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
for(const turn of [0,1]){
 const rival=1-turn;
 g=fixture({lines:[[early,late],[old,newer]],extra:{turn},tokens:[1,1]});
 click('slot:0');click('challenge');assert(!control('challenger:'+rival));disabled('stake:'+rival+':0');
 assert(control('stake:'+rival+':1'));click('close');assert.equal(g.bets.length,0);
 click('chips');click('challenge');click('stake:'+rival+':1');
 assert.equal(g.tokens[rival],0);assert.equal(g.tokens[turn],1);
 click('challenge');assert(control('withdraw:'+rival));assert(!el('dialog [data-go^="challenger:"]'));
 click('withdraw:'+rival);assert.equal(g.tokens[rival],1);assert.equal(g.bets.length,0);
}
g=fixture({lines:[[early,late],[old]],tokens:[2,0]});click('slot:0');click('challenge');
assert.match(el('dialog').textContent,/Equipe 2 está sem fichas/);assert(!control('stake:1:1'));click('close');
mode('table');bet(1,1);assert.equal(g.tokens[1],0);click('challenge');click('withdraw:1');assert.equal(g.tokens[1],0);mode('app');
console.log('Two-team direct challenge, both turns, both modes, zero balance and withdrawal OK');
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
// Pointer capture mirrors the browser dispatching all movements to the original card.
w.requestAnimationFrame=()=>1;w.cancelAnimationFrame=()=>{};
w.HTMLElement.prototype.setPointerCapture=function(id){this.capture=id};
w.HTMLElement.prototype.hasPointerCapture=function(id){return this.capture===id};
w.HTMLElement.prototype.releasePointerCapture=function(){delete this.capture};
const pointer=(type,x,y,source=el('#roundOutput'))=>source.dispatchEvent(new w.PointerEvent(type,{
 pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,bubbles:true
}));
function place(x,y,end='pointerup'){
 el('#line').getBoundingClientRect=()=>({left:320,right:600,top:100,bottom:400});
 d.querySelectorAll('.slot').forEach((item,i)=>{
  item.getBoundingClientRect=()=>({top:100+i*130,bottom:140+i*130});
 });
 pointer('pointerdown',100,120);
 pointer('pointermove',x,y);
 assert(el('.dragCard'));
 pointer(end,x,y);assert(!el('.dragCard,.dropTarget'));
}
g=fixture();
pointer('pointerdown',100,120,control('qr'));pointer('pointermove',450,240);
assert(!el('.dragCard'));
place(410,250);assert.equal(g.guess,1);assert(!g.reveal);
assert.equal(JSON.parse(w.localStorage.getItem('gira.game')).guess,1);
place(140,270);assert.equal(g.guess,1);
place(410,120,'pointercancel');assert.equal(g.guess,1);
place(410,120);assert.equal(g.guess,0);
bet(1,1);assert(!el('.movable'));assert(el('.dragHint').hidden);
pointer('pointerdown',110,130);pointer('pointermove',400,250);
assert(!el('.dragCard'));assert.equal(g.guess,0);
console.log('Drag selection, cancellation, persistence and bet lock OK');
// Same-year cards stay visible, with just the two outer positions available.
const [a00,b00,c00,d00]=stock.filter(c=>c.year===2000).map(c=>c.id);
for(const slot of [1,4]){
 g=fixture({lines:[[early,a00,b00,c00,newer],[old]],card:d00});
 assert.deepEqual(Array.from(d.querySelectorAll('#line .slot'),b=>b.dataset.go),['slot:0','slot:1','slot:4','slot:5']);
 assert.equal(d.querySelectorAll('#line .tile').length,5);
 assert(!el('#line .miss'));
 click('slot:'+slot);click('challenge');
 assert(!control('stake:1:2')&&!control('stake:1:3'));disabled('stake:1:'+slot);
 click('close');click('reveal');assert(g.hit);assert.equal(g.lines[0][slot],d00);sorted(g);
}
g=fixture({lines:[[a00,b00],[old],[early]],card:c00});
place(410,250);assert.equal(g.guess,2);
bet(1,0);click('challenge');disabled('challenger:2');click('close');
click('reveal');assert(g.hit);assert.equal(copies(g),1);
g=fixture({lines:[[a00,b00],[old]],card:c00,tokens:[2,1],extra:{guess:1,bets:[{team:1,slot:2,paid:true}]}});
assert.equal(g.guess,null);disabled('reveal');assert.equal(g.bets.length,0);assert.equal(g.tokens[1],2);
g=fixture({lines:[[a00,b00],[old]],card:c00,tokens:[2,1],extra:{guess:0,bets:[{team:1,slot:1,paid:true}]}});
assert.equal(g.guess,0);assert.equal(g.bets.length,0);assert.equal(g.tokens[1],2);
console.log('Same-year groups, drag, challenges, scoring and saved bets OK');
// Renaming and recoloring a team should not move its cards, bets or tokens.
api.reset();
const edit=(sel,text)=>{const input=el(sel);input.value=text;input.dispatchEvent(new w.Event('input',{bubbles:true}))};
click('new');click('num:3');edit('#futureTeam0','Samba & Soul');click('palette:0');click('paint:0:1');
click('home');click('new');assert.equal(el('#futureTeam0').value,'');
click('num:3');edit('#futureTeam0','Samba & Soul');edit('#futureTeam1','<b>Disco</b>');edit('#futureTeam2','   ');
click('palette:0');click('paint:0:1');click('num:2');click('num:3');
assert.equal(el('#futureTeam1').value,'<b>Disco</b>');
click('begin');g=api.current();
assert.equal(g.teams[0].color,1);assert.equal(g.teams[1].color,0);
assert.equal(d.querySelectorAll('.rank').length,3);assert.equal(el('.rank.current .teamTag').textContent,'Samba & Soul');
assert.equal(el('.rank:nth-child(2) .teamTag').textContent,'<b>Disco</b>');assert(!el('.teamTag b b'));
assert.equal(el('.rank:nth-child(3) .teamTag').textContent,'Equipe 3');
const firstColor=d.body.style.getPropertyValue('--turn');
assert.equal(firstColor,'#6ecbff');assert.equal(el('.rank.current .counts span').textContent,'1');
click('score');click('tally');click('minus:0');click('minus:0');disabled('minus:0');
click('plus:1');click('plus:1');click('plus:1');disabled('plus:1');click('close');
assert.equal(el('.rank.current .counts span+span').textContent,'0');
click('chips');click('judge');click('assign');click('give:1');
assert.equal(el('.rank:nth-child(2) .counts span').textContent,'2');click('next');
assert.notEqual(d.body.style.getPropertyValue('--turn'),firstColor);
assert.equal(el('.rank.current .counts span+span').textContent,'5');
const snapshot=[g.card,g.seed,JSON.stringify(g.lines)];
click('settings');edit('#currentTeam1','Vinil');click('palette:1');click('paint:1:3');click('close');
assert.equal(el('.rank.current .teamTag').textContent,'Vinil');assert.equal(d.body.style.getPropertyValue('--turn'),'#bc9bff');
assert.deepEqual([g.card,g.seed,JSON.stringify(g.lines)],snapshot);
click('home');assert(!d.body.classList.contains('teamTurn'));click('resume');
assert.equal(el('.rank.current .teamTag').textContent,'Vinil');assert.equal(g.tokens[1],5);
mode('app');g=fixture();click('slot:0');bet(1,1);
assert.equal(el('.rank:nth-child(2) .counts span+span').textContent,'1');
click('challenge');click('withdraw:1');assert.equal(el('.rank:nth-child(2) .counts span+span').textContent,'2');
click('reveal');click('bonus');assert.equal(el('.rank.current .counts span+span').textContent,'3');
console.log('Team colors, names, live scores, manual counts, purchases, bets and bonus updates OK');

// The leaderboard is based on final ownership. Accuracy uses guesses, not ownership.
const recap=()=>api.report();
const resultFor=i=>recap().rows.find(row=>row.i===i);
g=fixture({extra:{events:[],startedAt:Date.now()-90000},tokens:[2,2,3]});
click('slot:0');bet(1,1);click('reveal');
assert.equal(resultFor(0).attempts,1);assert.equal(resultFor(0).hits,0);
assert.equal(resultFor(1).steals,1);assert.equal(resultFor(1).bets,1);
click('bonus');click('bonus');assert.equal(resultFor(0).bonuses,0);
click('chips');click('buy');click('purchase:2');click('close');
assert.equal(resultFor(2).buys,1);assert.equal(resultFor(2).attempts,0);
click('assign');click('give:2');click('assign');click('give:0');
assert.equal(resultFor(1).steals,0);assert.equal(resultFor(0).assigned,1);
assert.equal(resultFor(0).hits,0);assert.equal(g.events.length,2);
click('next');click('skip');assert.equal(resultFor(1).skips,1);
const snapshot23=JSON.parse(w.localStorage.getItem('gira.game'));
api.load(snapshot23);click('score');click('end');
assert.equal(el('.rankName>span').textContent,'Equipe 1');
assert.equal(el('.recapMetrics>div:last-child b').textContent,'1 min');
assert.equal(d.querySelectorAll('#recapTracks .recapSong').length,3);
assert(!el('.recap>p.recapNote'));
const filter=el('#recapFilter');filter.value='miss';filter.dispatchEvent(new w.Event('change',{bubbles:true}));
assert.equal(d.querySelectorAll('#recapTracks .recapSong').length,1);
assert.equal(JSON.parse(w.localStorage.getItem('gira.game')),null);
click('home');click('lastResult');assert.equal(recap().reveals,1);assert.equal(recap().attempts,1);
click('again');assert(el('.setup'));click('home');
g=fixture({lines:[[early],[old]],extra:{events:[]}});click('score');click('end');
assert.equal(el('.finish h2').textContent,'Empate!');
assert.deepEqual(Array.from(d.querySelectorAll('.rankName>b'),b=>b.textContent),['1º','1º']);
assert(!el('#recapTracks'));assert(!el('.eras'));
g=fixture({lines:[[early,late],[old,newer]],target:3,tokens:[1,3],extra:{events:[]}});
click('chips');click('buy');click('purchase:1');click('close');
assert.equal(resultFor(1).buys,1);assert.equal(resultFor(1).cards,3);assert.equal(recap().attempts,0);
assert.equal(el('.rankName>span').textContent,'Equipe 2');
g=fixture({lines:[[early]],extra:{events:[],deck:[late,newer]}});click('slot:1');click('reveal');click('next');
click('slot:2');click('reveal');click('next');click('slot:0');click('reveal');click('next');
assert.equal(resultFor(0).streak,2);assert.equal(recap().attempts,3);assert.equal(recap().hits,2);
assert.equal(el('.accuracy').firstChild.textContent,'67%');
g=fixture();mode('table');click('chips');click('judge');click('assign');click('give:2');click('score');click('end');
assert.equal(resultFor(2).assigned,1);assert.equal(recap().attempts,0);assert(el('.recap>p.recapNote'));
api.reset();click('cards');click('skip');click('reveal');click('score');click('end');
assert(!el('.finalTeam'));assert.equal(recap().reveals,1);assert.equal(recap().skips,1);
assert.equal(el('#recapTracks .skip').textContent,'Pulou');
console.log('Final ranking, early exit, ties, transfers, streaks, purchases, bonus undo, history, saved result and cards OK');

w.close();
