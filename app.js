'use strict';
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog');
const icons={
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 play:'<path d="M6 4v16l13-8Z" fill="currentColor"/>',
 cards:'<rect x="8" y="4" width="12" height="16" rx="2" transform="rotate(12 14 12)"/><path d="M7 5 3 6l2 14 7-1"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 book:'<path d="M4 4v16M9 4v16M14 5l5-1 3 15-5 1z"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .3-1 1.7M12 17h.01"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 back:'<path d="m11 5-7 7 7 7M4 12h16"/>',
 next:'<path d="m13 5 7 7-7 7M4 12h16"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4v4M14 20v1M21 14h.01"/>',
 flip:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 19h2M3 8Q-1 12 3 16M21 8q4 4 0 8"/>',
 out:'<path d="M9 5H4v15h15v-5M11 13 21 3M13 3h8v8"/>',
 music:'<path d="M9 18V5l12-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2.6"/><ellipse cx="18" cy="16" rx="3" ry="2.6"/>',
 skip:'<path d="M5 5v14l11-7zM19 5v14"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>'
};
function icon(name){return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+icons[name]+'</svg>'}
function btn(action,label,style='',extra=''){return '<button type="button" class="'+style+'" data-go="'+action+'" '+extra+'>'+label+'</button>'}
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(k,f){try{return JSON.parse(localStorage.getItem('gira.'+k))??f}catch{return f}}
function save(k,v){try{localStorage.setItem('gira.'+k,JSON.stringify(v));return true}catch{notice('O navegador não conseguiu salvar os dados.');return false}}
let timer;
const statusBox=$('#toast');
function notice(msg){clearTimeout(timer);const toast=$('#toast');if(!toast)(modal.open?modal:document.body).append(statusBox);else if(modal.open!==modal.contains(toast))(modal.open?modal:document.body).append(toast);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',4500)}
function dialog(title,content){
 cancelHold();
 if(modal.contains(statusBox))document.body.append(statusBox);
 modal.innerHTML='<div class="row"><h2 id="dialogTitle">'+title+'</h2>'+btn('close',icon('close'),'circle','aria-label="Fechar"')+'</div>'+content;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
const catalog=SONGS.map(([year,title,artist,dz,album,sp,am,isrc,yt,seconds,ytAlbum],i)=>
 ({id:'b'+i,year,title,artist,dz,album,sp,am,isrc,yt,seconds,ytAlbum}));
// Preserve card IDs across saves and audio associations from the first edition.
const isDVD=s=>s.dz===1243010562;
const base=catalog.filter(s=>!isDVD(s)), original=catalog.slice(0,323);
let custom=read('personal',[]), game=read('game',null), screen, mode, num, target, source, chosen, period, query='', tab='all', files=new Set();
const all=()=>catalog.concat(custom), get=id=>all().find(s=>s.id===id);
const CLIP=15, SHORTCUT_SECONDS=30;
function startPoint(seconds,seed,duration=SHORTCUT_SECONDS){
 if(!Number.isFinite(seconds)||seconds<=duration||!seed)return 0;
 const pad=Math.min(15,Math.floor((seconds-duration)/4));
 const last=Math.max(pad,Math.floor(seconds-duration-pad));
 return pad+Math.floor(seed*(last-pad+1));
}
function roll(){return Math.random()||0.5}
function urls(s,seed=0){
 if(s.url)return [[s.url.startsWith('https://music.youtube.com/')?'YouTube Music':'Abrir faixa',s.url]];
 const links=[],offset=startPoint(s.seconds,seed);
 if(s.yt)links.push(['YouTube Music','https://music.youtube.com/watch?v='+s.yt+(offset?'&t='+offset:'')]);
 if(s.dz)links.push(['Deezer','https://www.deezer.com/track/'+s.dz]);
 if(s.yt)links.push(['YouTube','https://www.youtube.com/watch?v='+s.yt+(offset?'&t='+offset+'s':'')]);
 if(s.sp)links.push(['Spotify','https://open.spotify.com/track/'+s.sp]);
 if(s.am)links.push(['Apple Music','https://music.apple.com/br/song/'+s.am]);
 return links;
}
const iPhone=/iPhone/i.test(navigator.userAgent);
const installed=navigator.standalone===true||window.matchMedia?.('(display-mode: standalone)').matches===true;
const shortcutName='Gira Disco '+SHORTCUT_SECONDS+'s';
const shortcutFile=shortcutName+'.shortcut';
const runShortcut='shortcuts://run-shortcut?name='+encodeURIComponent(shortcutName);
const shortcutOn=()=>iPhone&&installed&&read('configured',null)===shortcutName;
const allowed=()=>!iPhone||shortcutOn();
function shortcutUrl(url){
 return runShortcut+'&input=text&text='+encodeURIComponent(url)
}
function jump(url,label,cls='primary full'){
 return '<a class="btn '+cls+'" href="'+h(url)+'" rel="noreferrer">'+icon('play')+label+'</a>'
}
const playLink=url=>shortcutOn()?shortcutUrl(url):url;
const downloadShortcut='<a class="btn full install" href="'+encodeURIComponent(shortcutFile)+'" download="'+shortcutFile+'">'+icon('download')+'Baixar atalho para iPhone</a>'+
 '<details><summary>O arquivo veio com .html?</summary><p>Baixe o ZIP e toque nele em <b>Arquivos → Downloads</b>. Abra <b>'+shortcutFile+'</b> e toque em <b>Adicionar Atalho</b>.</p>'+
 '<a class="btn outline full" href="Gira-Disco-30s.zip" download="Gira-Disco-30s.zip">'+icon('download')+'Baixar em ZIP</a></details>';
const pauseInfo='O atalho abre a faixa, aguarda '+SHORTCUT_SECONDS+' segundos e pausa a mídia ativa. Em seguida, tenta voltar ao Gira Disco. O carregamento pode reduzir o tempo ouvido.';
try{localStorage.removeItem('gira.probe');localStorage.removeItem('gira.shortcut')}catch{}
function timingCard(inSetup=false){
 if(inSetup&&source==='local')return '<small class="localNote">O jogo toca até 15 s de cada arquivo.</small>';
 const title=shortcutOn()?'Pausa automática ativada':'Pausa manual'+(/Android/i.test(navigator.userAgent)?' no Android':'');
 const detail=shortcutOn()?'O atalho pausa a faixa e tenta voltar ao jogo.':'Com um player externo, o DJ pausa a música.';
 return btn(inSetup?'shortcut:setup':'shortcut','<span class="duration">'+(shortcutOn()?SHORTCUT_SECONDS:CLIP)+' s</span><span><b>'+title+'</b><small>'+detail+'</small></span>'+icon('next'),'timing'+(shortcutOn()?' enabled':''));
}
let returnToSetup=false;
function shortcutHelp(setup=false){
 returnToSetup=setup;
 const iphone='<p>'+pauseInfo+'</p><p>Se o iPhone pedir, permita que o atalho abra o player e o Gira Disco. Se o jogo não voltar, toque no ícone da Tela de Início.</p>'+downloadShortcut;
 const manual='<p>Ao abrir o YouTube Music ou outro app, o DJ precisa pausar a música. Com dois celulares, toque em <b>Marcar 15 s</b> na tela do QR quando o som começar. O aviso indica quando pausar.</p><p>Para o jogo parar sozinho, vincule seus arquivos em <b>Acervo → Vincular áudios</b> e escolha o baralho <b>Meus áudios</b>.</p>';
 dialog('Pausa de '+(iPhone?SHORTCUT_SECONDS:CLIP)+' segundos',(iPhone?iphone:manual)+btn('close',setup?'Voltar à partida':'Voltar','text full'));
}
function onboarding(){
 screen='onboarding';
 $('header').innerHTML='<div class="brand"><img src="disco.svg" width="34" height="34" alt=""> Gira Disco</div><span class="progress">'+(installed?'2':'1')+' de 2</span>';
 main.className='onboarding';
 const share='<svg aria-hidden="true" class="icon share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M8 9H4v13h16V9h-4M12 15V2m-4 4 4-4 4 4"/></svg>';
 if(!installed){
  main.innerHTML=art+'<div class="tag"><i></i> NO IPHONE</div><h1>Adicione à<br><em>Tela de Início</em></h1>'+
  '<p>Abra o jogo pelo ícone para voltar à mesma carta depois de ouvir a música.</p>'+
  '<ol><li>Abra esta página no <b>Safari</b> e toque em '+share+' <b>Compartilhar</b>. Se precisar, toque em <b>•••</b> primeiro.</li>'+
  '<li>Escolha <b>Adicionar à Tela de Início</b>. Mantenha <b>Abrir como App da Web</b> ativado e toque em <b>Adicionar</b>.</li>'+
  '<li>Saia do Safari e toque no ícone <b>Gira Disco</b> na Tela de Início para configurar a pausa.</li></ol>'+
  downloadShortcut;
  return;
 }
 main.innerHTML='<div class="tag"><i></i> PAUSA AUTOMÁTICA</div><h1>Ouça por <em>'+SHORTCUT_SECONDS+' s</em></h1>'+
  '<p>Configure o atalho uma vez. Se o jogo não voltar após a pausa, toque no ícone da Tela de Início.</p>'+
  '<ol><li>Baixe o arquivo e abra em <b>Arquivos → Downloads</b>. Toque em <b>Adicionar Atalho</b> e mantenha o nome <b>'+shortcutName+'</b>.'+downloadShortcut+'</li>'+
  '<li>Execute o atalho e anote o código de quatro dígitos. Permita abrir o Gira Disco.'+
  '<a class="btn outline full" href="'+runShortcut+'">'+icon('play')+'Ver código no Atalhos</a></li></ol>'+
  '<form id="activation"><label for="pin">Código do atalho</label><div><input id="pin" type="text" inputmode="numeric" autocomplete="off" maxlength="4" required placeholder="••••" aria-describedby="activationError"><button class="primary" type="submit">Ativar e jogar</button></div><small id="activationError" role="alert"></small></form>'+
  '<details><summary>Precisa de ajuda?</summary><p>Se o download não aparecer, abra o site no Safari e toque em “Baixar atalho para iPhone”. Você também pode executar <b>'+shortcutName+'</b> diretamente no app Atalhos. Se a volta não for automática, use o ícone do Gira Disco.</p></details>';
 $('#activation').addEventListener('submit',e=>{
  e.preventDefault();
  if($('#pin').value.trim()!=='4275'){
   $('#activationError').textContent='Código incorreto. Confira os quatro dígitos no Atalhos.';
   $('#pin').select();return;
  }
  if(save('configured',shortcutName))enterGame();
 });
}
// Match the scanned link against the deck. Only catalog destinations can auto-open.
const djIndex=new Map();
for(const song of catalog)for(const [,url] of urls(song))djIndex.set(url,song);
const services=['YouTube Music','Deezer','YouTube','Spotify','Apple Music'];
function decodeCard(raw){
 if(typeof raw!=='string'||raw.length>400)return null;
 try{
  const key=cleanUrl(raw),song=djIndex.get(key);
  const u=new URL(raw),time=u.searchParams.get('t');
  if(!song){
   const service=services.find((_,i)=>['music.youtube.com','deezer.com','youtube.com','open.spotify.com','music.apple.com'][i]===new URL(key).hostname.replace(/^www\./,''));
   if(!service||key!==raw)return null;
   return {links:[[service,key]],known:false};
  }
  const sec=time&&/^\d{1,4}s?$/.test(time)?parseInt(time,10):0;
  const offset=sec>0&&sec<=song.seconds-SHORTCUT_SECONDS&&song.yt&&key.includes('/watch?v=')?sec:0;
  const links=urls(song).map(([name,url])=>[name,url+(offset&&name.startsWith('YouTube')?'&t='+offset+(name==='YouTube'?'s':''):'')]);
  return {links,known:true};
 }catch{return null}
}
let scanToken=0,stream,scanTimer,djCard;
function stopCamera(){
 scanToken++;clearTimeout(scanTimer);
 stream?.getTracks().forEach(t=>t.stop());stream=null;
 const v=$('#lens');if(v)v.srcObject=null;
}
function djHome(message=''){
 stopCamera();djCard=null;
 const pref=read('djService',services[0]);
 page('dj','<div class="tag"><i></i> SEGUNDO CELULAR</div><h2>Modo DJ</h2>'+timingCard()+
 '<p>No celular da partida, toque em <b>QR do DJ</b>. Aqui, escolha onde ouvir e aponte a câmera para o código.</p>'+
 '<div id="djStage"><div class="viewfinder">'+icon('qr')+'</div></div>'+
 '<p id="scanStatus" role="status"></p>'+
 '<label for="djService">Tocar com</label><select id="djService">'+services.map(s=>'<option '+(s===pref?'selected':'')+'>'+s+'</option>').join('')+'</select>'+
 '<label class="verify"><input type="checkbox" id="djAuto" '+(read('djAuto',true)?'checked':'')+'>Abrir ao reconhecer a carta</label>'+
 '<div id="djButtons">'+btn('scan',icon('qr')+' Abrir câmera','primary full')+
 '<label class="btn text full filepick">Ler QR de uma foto<input type="file" id="photo" accept="image/*"></label></div>');
 $('#scanStatus').textContent=message;
}
function pixels(image,w,h,centered){
 const cw=centered?Math.min(w,h):w,ch=centered?cw:h,ratio=Math.min(1,900/Math.max(cw,ch));
 const canvas=document.createElement('canvas');
 const x=canvas.width=Math.max(1,Math.round(cw*ratio)),y=canvas.height=Math.max(1,Math.round(ch*ratio));
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.drawImage(image,(w-cw)/2,(h-ch)/2,cw,ch,0,0,x,y);
 return jsQR(c.getImageData(0,0,x,y).data,x,y,{inversionAttempts:'dontInvert'})?.data;
}
function djResult(card,auto=false){
 stopCamera();djCard=card;
 const pref=$('#djService').value,match=card.links.find(([name])=>name===pref);
 const [service,url]=match||card.links[0],short=shortcutOn()&&card.known;
 const href=short?shortcutUrl(url):url;
 $('#djStage').innerHTML='<div class="viewfinder success">'+icon('check')+'<b>'+(card.known?'Carta reconhecida':'Link fora do baralho')+'</b></div>';
 $('#scanStatus').textContent=!card.known?'Confira o link antes de abrir. '+url:!match?'Sem link para '+pref+'. Você pode usar '+service+'.':'Se o app não abrir, toque no botão abaixo.';
 $('#djButtons').innerHTML=jump(href,short?'Atalho • '+service:'Abrir '+service)+btn('scan',icon('qr')+' Ler próxima carta','outline full');
 if(auto&&card.known&&match&&$('#djAuto').checked){
  // A separate target keeps the scanner available if the OS opens a web player.
  const a=$('#djButtons a');
  if(!short)a.target='_blank';a.rel='noopener noreferrer';a.click();a.removeAttribute('target');
 }
}
async function scan(){
 stopCamera();djCard=null;
 const token=scanToken;
 if(!navigator.mediaDevices?.getUserMedia)return djHome('Sem câmera neste navegador. Use o navegador do aparelho ou escolha uma foto.');
 $('#djStage').innerHTML='<div class="viewfinder scanning"><video id="lens" autoplay muted playsinline></video></div>';
 $('#djButtons').innerHTML=btn('scanExit','Fechar câmera','outline full');
 const v=$('#lens'),msg=$('#scanStatus');
 msg.textContent='Aguardando permissão para usar a câmera…';
 try{
  const result=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});
  if(token!==scanToken){result.getTracks().forEach(t=>t.stop());return}
  stream=result;v.muted=true;v.srcObject=result;
  result.getVideoTracks()[0]?.addEventListener('ended',()=>{if(token===scanToken)djHome('A câmera foi interrompida. Tente novamente.')});
  await v.play();
  if(token!==scanToken)return;
  msg.textContent='Centralize o QR do DJ na moldura.';
  function frame(){
   if(token!==scanToken)return;
   try{
    if(v.readyState>=2&&v.videoWidth&&v.videoHeight&&!modal.open){
     const raw=pixels(v,v.videoWidth,v.videoHeight,true);
     if(raw){
      const card=decodeCard(raw);
      if(card)return djResult(card,true);
      msg.textContent='QR desconhecido. Use o QR do DJ do Gira Disco.';
     }
    }
   }catch{return djHome('Erro de leitura. Tente usar uma foto do QR.')}
   scanTimer=setTimeout(frame,160);
  }
  frame();
 }catch(err){
  if(token===scanToken)djHome(err.name==='NotAllowedError'?'Permita o uso da câmera nos ajustes do site ou escolha uma foto.':'Câmera indisponível. Feche outros apps que usam a câmera ou escolha uma foto.');
 }
}
async function readPhoto(file){
 if(!file)return;
 const token=scanToken,src=URL.createObjectURL(file);
 $('#scanStatus').textContent='Lendo foto…';
 try{
  const img=new Image();img.src=src;await img.decode();
  if(token!==scanToken)return;
  const card=decodeCard(pixels(img,img.naturalWidth,img.naturalHeight,false));
  if(!card)throw Error();
  djResult(card,true);
 }catch{if(token===scanToken)djHome('Não reconheci a carta. Recorte a foto ao redor do QR e tente de novo.')}
 finally{URL.revokeObjectURL(src)}
}
function hideScanner(){
 if(screen==='dj'&&($('#lens')||$('#scanStatus')?.textContent==='Lendo foto…'))djHome('Leitura interrompida. Abra a câmera para continuar.');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideScanner()});
window.addEventListener('pagehide',hideScanner);
// Ask for permission inside the tap that starts/resumes a game. A browser
// session can reuse a grant, but persisted preferences are not permission.
const motionAvailable=()=>!!(window.isSecureContext&&window.DeviceOrientationEvent);
const flipEnabled=()=>read('autoFlip',true)&&motionAvailable();
const preferredLink=s=>{
 const list=urls(s,game.seed);
 return list.find(([name])=>name===read('flipService',services[0]))||list[0];
};
let grant,watch;
function requestMotion(){
 if(!motionAvailable())return Promise.resolve(false);
 if(!grant){
  try{
   const sensor=window.DeviceOrientationEvent;
   grant=sensor.requestPermission?Promise.resolve(sensor.requestPermission()).then(v=>v==='granted',()=>false):Promise.resolve(true);
  }catch{grant=Promise.resolve(false)}
 }
 return grant;
}
function flipOptions(local){
 const selected=read('flipService',services[0]);
 return '<div class="motionSetup">'+
 '<label class="verify"><input type="checkbox" id="autoFlip" '+(read('autoFlip',true)?'checked':'')+'><span>Virar para '+(local?'tocar':'abrir')+'<small>Vire a tela para baixo em cada carta. Se solicitado, permita o acesso ao movimento.</small></span></label>'+
 (local?'':'<label for="flipService">Player preferido</label><select id="flipService">'+services.map(n=>'<option '+(n===selected?'selected':'')+'>'+n+'</option>').join('')+'</select>')+'</div>';
}
function flipStatus(label,description,active=false){
 const title=$('#flipTitle'),guide=$('#guide');if(!title||!guide)return;
 title.textContent=label;guide.textContent=description;
 $('.player').classList.toggle('listening',active);
}
function cancelHold(){
 if(!watch)return;
 clearTimeout(watch.hold);watch.hold=null;watch.raised=false;
}
function detachFlip(){
 if(!watch)return;
 cancelHold();clearTimeout(watch.timeout);
 if(watch.onTilt)window.removeEventListener('deviceorientation',watch.onTilt);
 watch=null;
}
function consumed(){
 if(screen!=='round'||!game||game.reveal)return;
 detachFlip();game.flipDone=true;save('game',game);
 flipStatus('Que ano é esse?',files.has(game.card)?'Ouça o trecho e escolha o ano.':'Se o player não abrir, toque no botão abaixo.');
}
function autoListen(){
 detachFlip();
 if(screen!=='round'||!game||game.reveal||game.flipDone||!flipEnabled())return;
 const id=game.card,local=files.has(id),w=watch={raised:false,hold:null};
 const permission=requestMotion();
 if(local){
  try{prepared=prepare(id)}catch{detachFlip();flipStatus('Que ano é esse?','Toque em Ouvir agora para tocar a música.');return}
 }
 const unavailable=()=>flipStatus('Que ano é esse?','Sensor indisponível. Use o botão abaixo ou a contagem em Opções.');
 const ready=()=>flipStatus('Vire a tela para baixo',local?'O trecho começa ao virar o celular.':'A música abre ao virar. Mantenha a tela ligada.',true);
 const canPlay=()=>watch===w&&screen==='round'&&game?.card===id&&!game.reveal&&!game.flipDone&&!modal.open&&!document.hidden;
 permission.then(allowed=>{
  if(watch!==w)return;
  if(!allowed){detachFlip();unavailable();return}
  ready();
  w.timeout=setTimeout(()=>{if(watch===w&&!w.observed)unavailable()},2700);
  w.onTilt=e=>{
   if(!canPlay()){cancelHold();return}
   if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
   if(!w.observed){w.observed=true;clearTimeout(w.timeout);ready()}
   if(!down(e)){w.raised=true;clearTimeout(w.hold);w.hold=null;return}
   if(!w.raised||w.hold!=null)return;
   w.hold=setTimeout(()=>{
    if(!canPlay()){cancelHold();return}
    if(local){consumed();trigger()}
    else $('.media a.primary')?.click();
   },420);
  };
  window.addEventListener('deviceorientation',w.onTilt);
 });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHold()});
window.addEventListener('pagehide',cancelHold);
document.addEventListener('click',e=>{
 if(screen==='round'&&(e.target.closest('.media a.primary')||(e.target.closest('dialog .links a')&&!$('#code'))))consumed();
},true);
function controls(s){
 const local=files.has(s.id),[name,url]=preferredLink(s);
 const go=local?btn('play',icon('play')+' Ouvir agora','primary full'):
  jump(playLink(url),name+(shortcutOn()?' • '+SHORTCUT_SECONDS+' s':''));
 const guide=local?'Trecho de até 15 s do seu arquivo.':shortcutOn()?'O atalho aguarda '+SHORTCUT_SECONDS+' s antes de pausar.':'Só o DJ deve olhar a tela do player.';
 return '<div class="mystery">'+record+'</div><h2 id="flipTitle">Que ano é esse?</h2><p id="guide">'+guide+'</p>'+
 '<div class="media">'+go+btn('qr',icon('qr')+' QR do DJ','small')+btn('open',icon('out')+' Opções','small')+'</div>';
}
const link=(label,url)=>'<a class="btn small" target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+label+icon('out')+'</a>';
const star='<svg class="star" viewBox="0 0 50 60" aria-hidden="true"><path fill="currentColor" d="M25 0Q28 27 50 30Q28 33 25 60Q22 33 0 30Q22 27 25 0"/></svg>';
const record='<div class="record"><div class="label"></div></div>';
const art='<div class="art" aria-hidden="true"><div class="album">'+record+'<img src="cover.svg" alt=""></div>'+star+star+star+'</div>';
function header(){
 $('header').innerHTML=btn('home','<img src="disco.svg" width="39" height="39" alt=""> Gira Disco','brand')+
 '<nav>'+(screen==='home'?btn('library',icon('book')+'Acervo','plain'):btn('home',icon('back')+' Início','plain'))+btn('help',icon('help')+'<span>Como jogar</span>','plain help','aria-label="Como jogar"')+'</nav>';
}
function page(name,html){
 if(shortcutOn()&&read('return',null))save('return',null);
 stopCamera();stop();if(modal.open)modal.close();screen=name;header();main.className=name;main.innerHTML=html;
 window.scrollTo(0,0);
}
function home(){
 if(game?.done)game=null;chosen=null;
 page('home','<section class="hero"><div class="copy"><div class="tag"><i></i> JOGO MUSICAL BRASILEIRO</div><h1>Que ano<br>é <em>esse?</em></h1><p>Ouça a música e descubra onde ela entra na linha do tempo.</p>'+timingCard()+'<div class="actions">'+
 btn(game?'resume':'new',icon('play')+(game?'Continuar':'Nova partida'),'primary')+
 btn('cards',icon('cards')+'Só cartas','outline')+'</div><div class="secondary">'+btn('dj',icon('qr')+'Modo DJ','text')+(game?btn('new','Começar nova partida','text'):'')+'</div></div>'+art+
 '</section><footer><b>'+base.length+' cartas</b><i></i>1917 – 2026<span class="rule"></span><div class="bars" aria-hidden="true">'+Array.from({length:24},(_,i)=>'<i style="height:'+([8,14,19,12,26,16,9,19,11,6][i%10])+'px"></i>').join('')+'</div></footer>');
}
function help(){
 dialog('Como jogar','<h3>1. Puxe uma carta</h3><p>Escolha Partida para jogar sozinho ou revezar o aparelho entre equipes. Em Só cartas, use sua mesa e revele a resposta quando quiser.</p><h3>2. Escute sem olhar</h3><p>Vire a tela para baixo para abrir a faixa. Permita o acesso ao movimento ao começar. A abertura ocorre uma vez por carta. Você também pode tocar no player ou usar QR do DJ. No outro celular, abra Modo DJ, escolha o serviço e toque em Abrir câmera. Se o app não abrir sozinho, toque no botão da faixa. As cartas do jogo começam em um ponto aleatório. Para repetir o trecho, toque de novo. Em Opções, escolha Deezer ou YouTube. O serviço pode exibir a resposta e pedir um toque em Play. O leitor do Hitster não é necessário.</p><p>No iPhone, o atalho pausa a música após '+SHORTCUT_SECONDS+' segundos e tenta voltar ao jogo. Nos demais aparelhos, o DJ pausa o player externo. Para ouvir 15 segundos aqui, vincule seus arquivos de áudio no Acervo. Escolha “Meus áudios”. Com a tela ligada, vire o aparelho para baixo ou use a contagem.</p><h3>3. Escolha o intervalo</h3><p>Toque no espaço antes, entre ou depois das cartas e confirme. Anos iguais valem nos dois lados. Cada acerto acrescenta uma carta à sua linha. A primeira equipe a atingir a meta vence.</p><p>Contamos o primeiro lançamento da gravação indicada, mesmo quando o link leva a uma coletânea ou remasterização. A seleção prioriza gravações de estúdio.</p>'+btn('close','Entendi','primary full'));
}
window.addEventListener('pageshow',ev=>{if(ev.persisted&&screen==='round'&&game&&!game.done){disarm();if(modal.open)modal.close()}});
function setup(m){
 mode=m;num=2;target=10;period='';source='all';options();
}
function pool(){
 const songs=source==='base'?base:source==='original'?original:source==='local'?all().filter(x=>files.has(x.id)):source==='mine'?custom:base.concat(custom);
 return songs.filter(s=>!period||Math.floor(s.year/10)*10===+period);
}
function options(){
 const choices=(a,v,list)=>'<div class="segments">'+list.map(i=>btn(a+':'+i,i,i===v?'selected':'','aria-pressed="'+(v===i)+'"')).join('')+'</div>';
 const count=pool().length, min=mode==='cards'?1:num+target-1;
 const periods=[...new Set(all().map(s=>Math.floor(s.year/10)*10))].sort().reverse();
 dialog(mode==='cards'?'Só cartas':'Nova partida',timingCard(true)+flipOptions(source==='local')+(mode==='play'?'<h3>Jogadores ou equipes</h3>'+choices('num',num,[1,2,3,4,5,6])+'<h3>Meta de cartas por pessoa</h3>'+choices('target',target,[3,5,7,10]):'')+
 '<label>Baralho<select id="source">'+[['all','Estúdio + minhas cartas'],['base','Brasil • 323 de estúdio'],['original','Seleção inicial • 323 com 1 ao vivo'],['mine','Minhas cartas • '+custom.length],['local','Meus áudios • '+files.size]].map(([v,t])=>'<option value="'+v+'" '+(v===source?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
 '<label>Década<select id="period"><option value="">Todas as épocas</option>'+periods.map(d=>'<option '+(+period===d?'selected':'')+' value="'+d+'">Anos '+d+'</option>').join('')+'</select></label>'+
 '<p>'+count+' cartas disponíveis.'+(count<min?' Selecione pelo menos '+min+' para este modo.':'')+'</p>'+
 (game&&!game.done?'<p class="warning">Começar substitui a partida salva.</p>':'')+btn('start',icon('play')+' Começar','primary full',count<min?'disabled':'')+
 (source==='local'||source==='mine'?btn('library','Abrir acervo','text full'):''));
}
function shuffle(arr){
 for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[j],arr[i]]=[arr[i],arr[j]]}return arr;
}
function start(){
 const deck=shuffle(pool().map(s=>s.id));
 if(deck.length<(mode==='cards'?1:num+target-1))return;
 game={mode,deck,target,turn:0,lines:mode==='play'?Array.from({length:num},()=>[deck.pop()]):[],total:deck.length};
 draw();
}
function draw(){
 if(!game.deck.length){finish();return}
 game.card=game.deck.pop();game.seed=roll();game.flipDone=false;game.reveal=false;game.hit=false;chosen=null;round();
}
function valid(line,i,year){return i>=0&&i<=line.length&&(!i||get(line[i-1]).year<=year)&&(i===line.length||get(line[i]).year>=year)}
function reveal(){
 const g=game;if(g.reveal)return;
 if(g.mode==='play'){
 const line=g.lines[g.turn];
 if(chosen==null)return;
 g.hit=valid(line,chosen,get(g.card).year);
 if(g.hit)line.splice(chosen,0,g.card);
 }
 g.reveal=true;round();if(g.hit)celebrate();
}
const name=i=>game.lines.length===1?'Você':'Equipe '+(i+1);
function round(){
 const g=game,s=get(g.card),cards=g.mode==='cards',line=g.lines[g.turn],won=line&&line.length>=g.target;
 if(g.seed==null)g.seed=roll();
 save('game',g);
 const title=cards?'Só cartas':g.lines.length===1?'Sua vez':'Vez da equipe '+(g.turn+1);
 const info=cards?'Carta '+(g.total-g.deck.length)+' de '+g.total:line.length+' / '+g.target+' cartas';
 const player=g.reveal?'':controls(s);
 const answer='<div class="answer"><div class="tag">'+(cards?'Resposta':g.hit?'Acertou!':'Não foi dessa vez')+'</div><strong>'+s.year+'</strong><h2>'+h(s.title)+'</h2><p>'+h(s.artist)+'</p></div>';
 page('round','<div class="row top"><h2>'+title+'</h2>'+btn('score',info,'small')+'</div><div class="table '+(cards?'single':'')+'"><section class="player">'+(g.reveal?answer:player)+
 (g.reveal?btn('next',(won||!g.deck.length?'Ver resultado':cards?'Próxima carta':'Próxima vez')+icon('next'),'primary full')+btn('detail:'+s.id,'Ver gravação','text'): (cards?btn('reveal','Revelar resposta','outline full'):'')+btn('skip',icon('skip')+' Pular carta','text',!g.deck.length?'disabled':''))+'</section>'+
 (cards?'':'<section class="timeline"><div class="row"><h2>Linha do tempo</h2>'+btn('score','Placar','small')+'</div><p>'+(g.reveal?g.hit?'A carta entrou na sua coleção.':'A posição correta aparece em destaque.':'Escolha onde encaixar a música.')+'</p><div id="line"></div><div id="confirm"></div></section>')+'</div>');
 if(!cards)timeline();
 if(!g.reveal)autoListen();
}
function timeline(){
 const g=game, line=g.lines[g.turn],s=get(g.card),html=[];
 const tile=(a,c='')=>'<div class="tile '+c+'"><strong>'+a.year+'</strong><div><b>'+h(a.title)+'</b><small>'+h(a.artist)+'</small></div></div>';
 let shown=false;
 for(let i=0;i<=line.length;i++){
 const t=i===0?'Antes de '+get(line[0]).year:i===line.length?'Depois de '+get(line[i-1]).year:'Entre '+get(line[i-1]).year+' e '+get(line[i]).year;
 if(!g.reveal)html.push(btn('slot:'+i,icon(chosen===i?'check':'plus')+t,'slot '+(chosen===i?'active':''),'aria-pressed="'+(chosen===i)+'"'));
 else if(!g.hit&&!shown&&valid(line,i,s.year)){html.push(tile(s,'miss'));shown=true}
 if(i<line.length)html.push(tile(get(line[i]),line[i]===s.id?'win':''));
 }
 $('#line').innerHTML=html.join('');
 if(!g.reveal)$('#confirm').innerHTML=btn('reveal','Confirmar posição '+icon('check'),'primary full',chosen==null?'disabled':'');
}
function next(){
 if(game.lines.some(l=>l.length>=game.target)||!game.deck.length){finish();return}
 if(game.lines.length)game.turn=(game.turn+1)%game.lines.length;
 draw();
}
function score(){
 dialog('Placar',game.lines.map((l,i)=>'<p class="row"><b>'+name(i)+'</b>'+l.length+' de '+game.target+'</p>').join('')+'<p>Restam '+game.deck.length+' cartas para sortear.</p>'+btn('home','Salvar e voltar ao início','outline full')+btn('end','Encerrar agora','text full'));
}
function finish(){
 game.done=true;save('game',null);
 const high=Math.max(...game.lines.map(l=>l.length));
 const best=game.lines.map((l,i)=>l.length===high?name(i):'').filter(Boolean);
 page('finish','<section>'+art+'<h2>'+(!best.length?'Fim do baralho':best.length>1?'Empate!':best.length===1&&game.lines.length===1&&high<game.target?'Fim de partida':best[0]+' venceu!')+'</h2><p>'+game.lines.map((l,i)=>name(i)+' • '+l.length).join(' &nbsp; / &nbsp; ')+'</p>'+btn('again','Jogar de novo','primary')+' '+btn('home','Início','outline')+'</section>');celebrate();
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<36;i++){
 const c=document.createElement('i');c.className='confetti';c.style.cssText='left:'+Math.random()*100+'%;background:'+['#f9da63','#ff6845','#b19cfc','#60dfb3'][i%4]+';animation-delay:'+Math.random()*.4+'s';document.body.append(c);setTimeout(()=>c.remove(),2400)
 }
}
function openMedia(qr=false,index=0){
 const links=urls(get(game.card),game.seed),[label,url]=links[index];
 dialog(qr?'QR do DJ':'Abrir faixa',(qr?'<div class="qrbox" id="code"></div><p class="center">No outro celular, abra Modo DJ e toque em Abrir câmera. A câmera comum também funciona.</p>':'<p>O serviço pode exibir título e ano. Só o DJ deve olhar a tela do player.</p>')+
 (qr&&links.length>1?'<div class="segments services">'+links.map(([t],i)=>btn('service:'+i,t,i===index?'selected':'')).join('')+'</div>':'')+
 '<div class="links">'+(qr?link(label,url):links.map(([name,u])=>shortcutOn()?jump(playLink(u),name+' • '+SHORTCUT_SECONDS+' s','small'):link(name,u)).join(''))+'</div>'+
 (!qr?flipOptions(files.has(game.card))+
 btn('flip',icon('flip')+' Usar contagem de 3 s','outline full')+
 (files.has(game.card)?'':timingCard()):'')+
 (qr?btn('clock','Marcar 15 s','outline full')+'<small class="center">Inicie junto com o DJ. O aviso não pausa o outro aparelho.</small>':''));
 if(qr){
 const code=qrcode(0,'M');code.addData(url);code.make();
 $('#code').innerHTML=code.createSvgTag({cellSize:6,margin:24,scalable:true});
 }
}
let db,ctx,player,interval,job=0,prepared;
function markClip(el){
 disarm();
 const end=performance.now()+CLIP*1000;
 el.disabled=true;el.textContent='15 s';
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)();
  ctx.resume().catch(()=>{});
 }catch{}
 interval=setInterval(()=>{
  const left=Math.ceil((end-performance.now())/1000);
  if(!el.isConnected||!modal.open){disarm();return}
  if(left>0){el.textContent=left+' s';return}
  disarm();el.textContent='Tempo! Marcar mais 15 s';el.disabled=false;
  if(ctx?.state==='running'){
   const beep=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
   beep.frequency.value=880;gain.gain.setValueAtTime(.11,now);gain.gain.exponentialRampToValueAtTime(.001,now+.26);
   beep.connect(gain);gain.connect(ctx.destination);beep.start(now);beep.stop(now+.28);
  }
 },100);
}
function connect(){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('gira-audio',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('files');
 req.onsuccess=()=>{db=req.result;resolve()};
 req.onerror=()=>reject(req.error);
 });
}
function storeFiles(method,...args){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('files',method.startsWith('get')?'readonly':'readwrite');
 const req=tx.objectStore('files')[method](...args);
 tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
 });
}
function disarm(){
 clearInterval(interval);
}
function stop(){
 job++;detachFlip();disarm();prepared=null;
 if(player){player.onended=null;player.stop();player=null}
}
function resetPlay(){
 const el=$('[data-go="pause"]');if(el){el.innerHTML=icon('play')+' Ouvir agora';el.dataset.go='play'}
 $('.player')?.classList.remove('spinning');
}
function prepare(id){
 if(!files.has(id))return null;
 ctx??=new (window.AudioContext||window.webkitAudioContext)();
 const ready=ctx.resume();
 return Promise.all([ready,storeFiles('get',id).then(b=>b.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf))]).then(([,buffer])=>buffer).catch(()=>null);
}
async function trigger(){
 disarm();
 const id=game.card,token=job,local=prepared;
 if(!local){
 const url=preferredLink(get(id))[1];
 if(!urls(get(id),game.seed).some(l=>l[1]===url))return;
 modal.close();$('.media a.primary')?.click();return;
 }
 const buffer=await local;if(job!==token||id!==game.card||game.reveal||document.hidden)return;
 modal.close();
 if(!buffer||ctx.state!=='running'){notice('Não consegui tocar o arquivo. Tente Ouvir agora ou use outro formato.');return}
 player=ctx.createBufferSource();player.buffer=buffer;player.connect(ctx.destination);
 player.onended=()=>{player=null;resetPlay()};player.start(0,startPoint(buffer.duration,game.seed,CLIP),Math.min(CLIP,buffer.duration));
 $('.player')?.classList.add('spinning');
 const el=$('[data-go="play"]');if(el){el.innerHTML=icon('stop')+' Parar';el.dataset.go='pause'}
}
function down(e){
 return Number.isFinite(e.beta)&&Number.isFinite(e.gamma)&&Math.cos(e.beta*Math.PI/180)*Math.cos(e.gamma*Math.PI/180)<-.78;
}
function arm(direct=false){
 stop();resetPlay();
 try{prepared=prepare(game.card)}catch{notice('O navegador não aceita este áudio.');return}
 if(direct){if(prepared){consumed();trigger()}return}
 dialog('Prepare-se','<div class="phone">'+icon('flip')+'</div><p class="center" id="hint">A música abre em <b id="counting">3</b> segundos.</p>'+btn('close','Cancelar','outline full'));
 let left=3;
 interval=setInterval(()=>{
  if(!modal.open||!$('#counting')||document.hidden){disarm();if($('#counting')){modal.close();autoListen()}return}
  if(--left>0){$('#counting').textContent=left;return}
  if(prepared)consumed();
  trigger();
 },1000);
}
modal.addEventListener('close',()=>{if(!modal.open){disarm();if(modal.contains(statusBox)){statusBox.textContent='';document.body.append(statusBox)}}});
modal.addEventListener('cancel',e=>{if(returnToSetup){e.preventDefault();returnToSetup=false;options();return}if($('#hint')){stop();autoListen()}});
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function stats(){
 const decades={};
 for(const s of base){const k=s.year<1950?'Até 1949':Math.floor(s.year/10)*10+'–'+(Math.floor(s.year/10)*10+9);decades[k]=(decades[k]||0)+1}
 return Object.entries(decades).map(([d,n])=>'<div class="stat"><span>'+d+'</span><div><i style="width:'+n/52*100+'%"></i></div><b>'+n+'</b></div>').join('');
}
function library(){
 page('library','<div class="row"><h2>Acervo</h2>'+btn('add',icon('plus')+' Nova carta','primary small')+'</div><p>323 cartas de estúdio e uma gravação extra de DVD. Suas cartas e seus áudios ficam só neste navegador.</p><details><summary>Cartas por época</summary><div id="stats">'+stats()+'</div></details>'+
 '<div class="segments">'+[['all','Todas'],['mine','Minhas cartas'],['local','Meus áudios']].map(([v,l])=>btn('tab:'+v,l,tab===v?'selected':'')).join('')+'</div>'+
 '<input type="search" id="search" placeholder="Buscar por música, artista ou ano" aria-label="Buscar no acervo" value="'+h(query)+'">'+
 '<div class="row"><span id="total"></span>'+btn('batch',icon('music')+' Vincular áudios','text')+'</div><div id="list"></div>'+
 '<p>Referência externa • '+link('Playlist HITSTER Brasil','https://open.spotify.com/playlist/4gW0C5yxuyq5ZbFqjpIg8S')+'</p><p>Seleção independente. Pode haver músicas em comum com o baralho físico.</p>');
 results();
}
function results(){
 const items=all().filter(s=>(tab==='all'||(tab==='mine'?custom.includes(s):files.has(s.id)))&&norm(s.title+' '+s.artist+' '+s.year).includes(norm(query))).sort((a,b)=>b.year-a.year);
 $('#total').textContent=items.length+' carta'+(items.length===1?'':'s');
 $('#list').innerHTML=items.map(s=>btn('detail:'+s.id,'<strong>'+s.year+'</strong><div><b>'+h(s.title)+'</b><small>'+h(s.artist)+'</small></div>'+(files.has(s.id)?icon('music'):icon('next')),'tile')).join('')||'<p>Nenhuma carta aqui. Busque outro termo ou adicione uma carta.</p>';
}
function detail(id){
 const s=get(id);if(!s)return;
 dialog('Gravação',(isDVD(s)?'<p class="warning">Gravação de DVD. Disponível na seleção inicial.</p>':'')+'<h3>'+s.year+' • '+h(s.title)+'</h3><p>'+h(s.artist)+'</p>'+(s.album?'<p>Disco no YouTube Music<br><b>'+h(s.ytAlbum||s.album)+'</b><br>Disco na Deezer<br><b>'+h(s.album)+'</b><br>ISRC '+h(s.isrc)+'</p>':'')+
 '<div class="links">'+urls(s).map(v=>link(...v)).join('')+'</div>'+
 (screen==='library'?'<label>'+(files.has(id)?'Trocar':'Vincular')+' arquivo de áudio<input type="file" accept="audio/*" id="attach" data-id="'+id+'"></label>'+
 (files.has(id)?btn('unlink:'+id,'Desvincular áudio','text full'):'')+(custom.includes(s)?btn('delete:'+id,'Excluir carta','text full'):''):''));
}
function newCard(){
 dialog('Nova carta','<form><label>Música<input name="title" required maxlength="100"></label><label>Artista<input name="artist" required maxlength="100"></label><label>Ano da gravação<input name="year" type="number" min="1877" max="'+new Date().getFullYear()+'" inputmode="numeric" required></label><label>Link da música<input name="url" placeholder="https://…" type="url" maxlength="350" required></label><p>Use um link direto do Spotify, Deezer, Apple Music, YouTube ou YouTube Music. Depois você pode vincular um arquivo local.</p><button class="primary full">Salvar carta</button></form>');
}
function cleanUrl(input){
 const u=new URL(input);
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error();
 const host=u.hostname.replace(/^www\./,''),path=u.pathname;
 if(host==='open.spotify.com'&&/^\/(intl-[a-z]+\/)?track\/[\w]{22}\/?$/.test(path))return u.origin+path;
 if(host==='deezer.com'&&/^\/([a-z]+\/)?track\/\d+\/?$/.test(path))return u.origin+path;
 if(host==='music.apple.com'&&(/\/song\/(?:[^/]+\/)?\d+$/.test(path)||(/\/album\//.test(path)&&/^\d+$/.test(u.searchParams.get('i')))))return u.href;
 const v=host==='youtu.be'?path.slice(1):['youtube.com','music.youtube.com','m.youtube.com'].includes(host)&&path==='/watch'?u.searchParams.get('v'):'';
 if(/^[\w-]{11}$/.test(v))return 'https://'+(host==='music.youtube.com'?host:'www.youtube.com')+'/watch?v='+v;
 throw Error();
}
modal.addEventListener('submit',e=>{
 e.preventDefault();const f=new FormData(e.target);
 const title=f.get('title').trim(),artist=f.get('artist').trim(),year=Number(f.get('year'));
 let url;try{url=cleanUrl(f.get('url'))}catch{notice('Confira o link direto da faixa ou vídeo.');return}
 if(/\b(ao vivo|live|en vivo|remix|acustico|unplugged)\b/.test(norm(title))){notice('Dê preferência à versão original de estúdio.');return}
 if(!title||!artist){notice('Preencha o título e o artista.');return}
 if(all().some(s=>s.year===year&&norm(s.title)===norm(title)&&norm(s.artist)===norm(artist))){notice('Esta carta já está no acervo.');return}
 const item={id:'p'+Date.now(),title,artist,year,url};
 if(save('personal',[item,...custom])){custom.unshift(item);query='';tab='mine';library();notice('Carta salva no aparelho.')}
});
async function attach(id,file){
 if(!db)throw Error();
 if(file){await storeFiles('put',file,id);files.add(id)}
 else{await storeFiles('delete',id);files.delete(id)}
}
let batch=[];
function bulk(input){
 const used=new Set();batch=[];
 for(const f of input){
 if(/\b(ao vivo|live|en vivo|remix|acustico|unplugged)\b/.test(norm(f.name)))continue;
 const fn=' '+norm(f.name.replace(/\.[^.]+$/,''))+' ';
 const found=all().filter(s=>fn.includes(' '+norm(s.title)+' ')&&fn.includes(' '+norm(s.artist)+' ')&&!used.has(s.id)&&!files.has(s.id));
 if(found.length===1){batch.push([found[0],f]);used.add(found[0].id)}
 }
 dialog('Conferir áudios','<p>'+batch.length+' de '+input.length+' arquivos novos identificados. Confira se são as gravações certas. Versões marcadas como ao vivo, acústicas ou remix ficam fora da associação automática.</p>'+batch.map(([s,f],i)=>'<label class="verify"><input type="checkbox" checked value="'+i+'"><span>'+h(s.title)+' • '+s.year+'<small>'+h(f.name)+'</small></span></label>').join('')+btn('keep','Salvar selecionados','primary full',!batch.length?'disabled':''));
}
document.addEventListener('change',async e=>{
 const el=e.target;
 if(el.id==='autoFlip'||el.id==='flipService'){
  if(el.id==='autoFlip'){
   save('autoFlip',el.checked);
   if(el.checked){grant=null;requestMotion()}
  }else save('flipService',el.value);
  if(screen==='round'){
   game.flipDone=false;
   round();
  }
  return;
 }
 if(el.id==='djService'){save('djService',el.value);if(djCard)djResult(djCard)}
 if(el.id==='djAuto')save('djAuto',el.checked);
 if(el.id==='photo')readPhoto(el.files[0]);
 if(el.id==='period'){period=el.value;options()}
 if(el.id==='source'){source=el.value;options()}
 if(el.id==='attach'&&el.files.length){
 if(/\b(ao vivo|live|en vivo|remix|acustico|unplugged)\b/.test(norm(el.files[0].name))){notice('Escolha a gravação original de estúdio.');el.value='';return}
 try{await attach(el.dataset.id,el.files[0]);results();detail(el.dataset.id);notice('Áudio vinculado.')}catch{notice('Não foi possível salvar. Confira o espaço disponível.')}
 }
 if(el.id==='bulk'&&el.files.length)bulk(el.files);
});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;results()}});
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-go]');if(!el||el.disabled||!allowed())return;
 const [action,arg]=el.dataset.go.split(':');
 switch(action){
 case 'close':if(returnToSetup){returnToSetup=false;options();break}if($('#hint')){stop();modal.close();autoListen()}else modal.close();break;
 case 'home':home();break;
 case 'library':query='';tab='all';library();break;
 case 'tab':tab=arg;query='';library();break;
 case 'help':if($('#lens'))djHome();help();break;
 case 'new':setup('play');break;
 case 'cards':setup('cards');break;
 case 'again':setup(game.mode);break;
 case 'resume':chosen=null;round();break;
 case 'num':num=+arg;options();break;
 case 'target':target=+arg;options();break;
 case 'start':start();break;
 case 'score':score();break;
 case 'end':finish();break;
 case 'slot':chosen=+arg;timeline();$('#confirm button').scrollIntoView({block:'nearest'});break;
 case 'skip':if(game.deck.length){draw()}break;
 case 'next':next();break;
 case 'reveal':reveal();break;
 case 'qr':openMedia(true);break;
 case 'clock':markClip(el);break;
 case 'shortcut':if($('#lens'))djHome();shortcutHelp(arg==='setup');break;

 case 'dj':djHome();break;
 case 'scan':scan();break;
 case 'scanExit':djHome();break;
 case 'service':disarm();openMedia(true,+arg);break;
 case 'open':openMedia();break;
 case 'flip':arm();break;
 case 'play':arm(true);break;
 case 'pause':stop();resetPlay();break;

 case 'add':newCard();break;
 case 'detail':detail(arg);break;
 case 'delete':
 if(game&&!game.done&&[...game.lines.flat(),game.card,...game.deck].includes(arg)){notice('Encerre a partida que usa esta carta antes de excluir.');break}
 dialog('Excluir carta?','<p>'+h(get(arg).title)+' e o áudio vinculado serão removidos deste navegador.</p>'+btn('remove:'+arg,'Excluir','primary full'));break;
 case 'remove':
 case 'unlink':
 try{if(files.has(arg))await attach(arg,null);
 if(action==='remove'){const next=custom.filter(s=>s.id!==arg);if(save('personal',next))custom=next}
 modal.close();results()}catch{notice('Não foi possível remover o áudio.')}break;
 case 'batch':dialog('Vincular áudios','<p>Selecione arquivos com artista e título no nome, como <b>Luiz Gonzaga - Asa Branca.mp3</b>. Você pode revisar a lista antes de salvar. Os arquivos ficam neste dispositivo.</p><label>Arquivos de áudio<input type="file" id="bulk" accept="audio/*" multiple></label>');break;
 case 'keep':
 el.disabled=true;
 try{for(const c of document.querySelectorAll('.verify input:checked')){const [s,f]=batch[c.value];await attach(s.id,f)}
 notice('Áudios salvos.')}catch{notice('Não consegui salvar todos os áudios. Confira o armazenamento.')}
 batch=[];tab='local';query='';library();break;
 }
});
// webapp:// reopens the installation's start URL. Recover the current turn
// even when iOS discarded the process while the streaming app was active.
function restoreReturn(){
 const pending=read('return',null);
 if(!pending)return false;
 save('return',null);
 if(Date.now()-pending.at>5*60*1000)return false;
 if(pending.screen==='dj'){
  const card=decodeCard(pending.url);
  if(!card?.known)return false;
  djHome();djResult(card);return true;
 }
 if(pending.screen!=='round'||!game||game.done||game.reveal||game.card!==pending.id||game.seed!==pending.seed||!get(game.card))return false;
 chosen=pending.slot;round();return true;
}
function enterGame(){
 if(!allowed()){onboarding();return}
 if(shortcutOn()&&restoreReturn())return;
 if(location.hash==='#dj')djHome();
 else{home();if(location.hash==='#atalho')shortcutHelp()}
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="shortcuts:"]');
 if(!a||!shortcutOn())return;
 const at=Date.now();
 if(screen==='round')save('return',{at,screen,id:game.card,seed:game.seed,slot:chosen});
 if(screen==='dj'&&djCard?.known)save('return',{at,screen,url:djCard.links[0][1]});
},true);
function foreground(){
 if(document.hidden||!shortcutOn()||!read('return',null))return;
 save('return',null);
 if(screen==='round'&&modal.open)modal.close();
}
document.addEventListener('visibilitychange',foreground);
window.addEventListener('pageshow',foreground);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>notice('Sem acesso offline. Tente abrir de novo com internet.'));
enterGame();

connect().then(()=>storeFiles('getAllKeys')).then(ids=>{files=new Set(ids);if(screen==='library')results()}).catch(()=>notice('Armazenamento local de áudio indisponível.'));
