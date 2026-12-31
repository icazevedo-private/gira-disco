'use strict';
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog');
const icons={
 coin:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.4"/><path d="M12 3v3M3 12h3m12 0h3M12 18v3"/>',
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
 gear:'<path d="M10 2h4l.6 2.4 2.1 1.2 2.4-.7 2 3.5-1.8 1.8v3.6l1.8 1.8-2 3.5-2.4-.7-2.1 1.2L14 22h-4l-.6-2.4-2.1-1.2-2.4.7-2-3.5 1.8-1.8v-3.6L2.9 8.4l2-3.5 2.4.7 2.1-1.2z"/><circle cx="12" cy="12" r="3.3"/>',
 out:'<path d="M9 5H4v15h15v-5M11 13 21 3M13 3h8v8"/>',
 music:'<path d="M9 18V5l12-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2.6"/><ellipse cx="18" cy="16" rx="3" ry="2.6"/>',
 skip:'<path d="M5 5v14l11-7zM19 5v14"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>'
};
function icon(name){return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+icons[name]+'</svg>'}
function btn(action,label,style='',extra=''){return '<button type="button" class="'+style+'" data-go="'+action+'" '+extra+'>'+label+'</button>'}
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let draft=null;
const draftKeys=new Set(['rules','chipMode','tableDJ','autoFlip','flipService','djTrigger','djService','djAndroid']);
function read(k,f){if(draft&&Object.hasOwn(draft.changes,k))return draft.changes[k];try{return JSON.parse(localStorage.getItem('gira.'+k))??f}catch{return f}}
function save(k,v){if(draft&&draftKeys.has(k)){draft.changes[k]=v;return true}try{localStorage.setItem('gira.'+k,JSON.stringify(v));return true}catch{notice('O navegador não conseguiu salvar os dados.');return false}}
let timer;
const statusBox=$('#toast');
function notice(msg){clearTimeout(timer);const toast=$('#toast');if(!toast)(modal.open?modal:document.body).append(statusBox);else if(modal.open!==modal.contains(toast))(modal.open?modal:document.body).append(toast);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',4500)}
function dialog(title,content){
 finishDrag();
 cancelHold();
 if(modal.contains(statusBox))document.body.append(statusBox);
 modal.innerHTML='<div class="row"><h2 id="dialogTitle">'+title+'</h2>'+btn('close',icon('close'),'circle','aria-label="Fechar"')+'</div>'+content;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
const catalog=SONGS.concat(WORLD).map(([year,title,artist,dz,album,sp,am,isrc,yt,seconds,ytAlbum,chart],i)=>
 ({id:i<SONGS.length?'b'+i:'w'+(i-SONGS.length),chart,year,title,artist,dz,album,sp,am,isrc,yt,seconds,ytAlbum}));
// Preserve card IDs across saves and audio associations from the first edition.
const isDVD=s=>s.dz===1243010562;
const brazil=catalog.slice(0,SONGS.length),world=catalog.slice(SONGS.length);
const base=brazil.filter(s=>!isDVD(s)), original=catalog.slice(0,323);
let custom=read('personal',[]), game=read('game',null), screen, chosen, query='', tab='all', files=new Set();
const chipModes={table:'Na mesa',app:'No app'};
let chipMode=read('chipMode','table'),refreshMode=false;
if(!Object.hasOwn(chipModes,chipMode)){chipMode='table';save('chipMode',chipMode)}
let {num=game?.lines.length||2,target=game?.target||10,source=game?.source||'all',period=game?.period||'',counts={}}=read('rules',{});
const all=()=>catalog.concat(custom), get=id=>all().find(s=>s.id===id);
const CLIP=15, SHORTCUT_SECONDS=30;
// Use the shortest known edition. Keep room for the full clip and for the player to pause.
function startWindow(seconds,duration=SHORTCUT_SECONDS){
 const limit=Number.isFinite(seconds)&&seconds>duration?Math.floor(seconds-duration):0;
 const margin=Math.min(15,Math.floor(limit/4));
 // On external players leave a second 30 s in reserve, even if the player switches editions.
 const tail=duration===SHORTCUT_SECONDS?Math.min(SHORTCUT_SECONDS,limit):margin;
 const last=limit-tail;
 return {first:Math.min(margin,last),last};
}
function startPoint(seconds,seed,duration=SHORTCUT_SECONDS){
 if(!Number.isFinite(seed)||seed<=0)return 0;
 const {first,last}=startWindow(seconds,duration);
 return Math.min(last,first+Math.floor(seed*(last-first+1)));
}
function roll(){return Math.random()||0.5}
function urls(s,seed=0){
 if(s.url)return [[s.url.startsWith('https://music.youtube.com/')?'YouTube Music':s.url.startsWith('https://open.spotify.com/')?'Spotify':'Abrir faixa',s.url]];
 const links=[],offset=startPoint(s.seconds,seed);
 if(s.yt)links.push(['YouTube Music','https://music.youtube.com/watch?v='+s.yt+(offset?'&t='+offset:'')]);
 if(s.dz)links.push(['Deezer','https://www.deezer.com/track/'+s.dz]);
 if(s.yt)links.push(['YouTube','https://www.youtube.com/watch?v='+s.yt+(offset?'&t='+offset+'s':'')]);
 if(s.sp)links.push(['Spotify','https://open.spotify.com/track/'+s.sp]);
 if(s.am)links.push(['Apple Music','https://music.apple.com/br/song/'+s.am]);
 return links;
}
const nativeDJ=location.origin==='https://appassets.androidplatform.net';
const androidWeb=!nativeDJ&&/Android/i.test(navigator.userAgent);
if(androidWeb)document.documentElement.classList.add('androidWeb');
const tableDJ=()=>qrOnly||read('tableDJ',false);
const djTrigger=()=>read('djTrigger',read('djAuto',true)?'flip':'tap');
const iPhone=/iPhone/i.test(navigator.userAgent);
const installed=navigator.standalone===true||window.matchMedia?.('(display-mode: standalone)').matches===true;
const qrOnly=iPhone&&!installed;
const shortcutName='Gira Disco '+SHORTCUT_SECONDS+'s';
const shortcutFile=shortcutName+'.shortcut';
const runShortcut='shortcuts://run-shortcut?name='+encodeURIComponent(shortcutName);
const shortcutOn=()=>iPhone&&installed&&read('configured',null)===shortcutName;
const allowed=()=>!iPhone||qrOnly||shortcutOn();
function shortcutUrl(url){
 return runShortcut+'&input=text&text='+encodeURIComponent(url)
}
function jump(url,label,cls='primary full'){
 return '<a class="btn '+cls+'" href="'+h(url)+'" rel="noreferrer">'+icon('play')+label+'</a>'
}
const playLink=url=>shortcutOn()?shortcutUrl(url):url;
const downloadShortcut='<a class="btn full install" href="'+encodeURIComponent(shortcutFile)+'?v=19" download="'+shortcutFile+'">'+icon('download')+'Baixar atalho para iPhone</a>'+
 '<details><summary>O arquivo veio com .html?</summary><p>Baixe o ZIP e toque nele em <b>Arquivos → Downloads</b>. Abra <b>'+shortcutFile+'</b> e toque em <b>Adicionar Atalho</b>.</p>'+
 '<a class="btn outline full" href="Gira-Disco-30s.zip?v=19" download="Gira-Disco-30s.zip">'+icon('download')+'Baixar em ZIP</a></details>';
const pauseInfo='O atalho abre a faixa, aguarda '+SHORTCUT_SECONDS+' segundos e envia três comandos de pausa à mídia ativa, com meio segundo entre eles. Depois, tenta voltar ao Gira Disco. O carregamento pode reduzir o tempo ouvido.';
try{localStorage.removeItem('gira.probe');localStorage.removeItem('gira.shortcut')}catch{}
function shortcutHelp(){
 dialog('Atalho do iPhone','<p>'+pauseInfo+'</p>'+downloadShortcut);
}
function onboarding(){
 leaveSetup(false);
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
  downloadShortcut+btn('home','Jogar só com QR','outline full');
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
for(const [oldId,id] of Object.entries(oldSpotifyIds)){
 const prefix='https://open.spotify.com/track/';
 const song=djIndex.get(prefix+id);
 if(song&&!djIndex.has(prefix+oldId))djIndex.set(prefix+oldId,song);
}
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
  // Older QR codes may have been generated with a longer album duration.
  const offset=song.yt&&key.includes('/watch?v=')?Math.min(sec,startWindow(song.seconds).last):0;
  const links=urls(song).map(([name,url])=>[name,url+(offset&&name.startsWith('YouTube')?'&t='+offset+(name==='YouTube'?'s':''):'')]);
  return {links,known:true};
 }catch{return null}
}
let scanToken=0,stream,scanTimer,djCard,djUsed=false;
const packages={'YouTube Music':'com.google.android.apps.youtube.music',YouTube:'com.google.android.youtube',Deezer:'deezer.android.app',Spotify:'com.spotify.music','Apple Music':'com.apple.android.music'};
function djHref(service,url,known){
 if(!known)return url;
 if(androidWeb&&read('djAndroid','intent')==='intent'&&packages[service]){
  // No browser fallback URL on a blocked tilt. Keep the DJ screen and offer a tap.
  return 'intent://'+url.slice(8)+'#Intent;scheme=https;package='+packages[service]+';end';
 }
 return playLink(url);
}
function djHint(){
 const verbs={flip:'Depois, vire este celular para baixo.',scan:'A faixa abre ao reconhecer o QR.',tap:'Depois, toque para ouvir.'};
 return 'Leia o QR do DJ na tela da partida. '+verbs[djTrigger()];
}

function stopCamera(){
 scanToken++;clearTimeout(scanTimer);
 stream?.getTracks().forEach(t=>t.stop());stream=null;
 const v=$('#lens');if(v)v.srcObject=null;
}
const apkDownload=androidWeb?
 '<a class="btn apkDownload" href="android/Gira-Disco-DJ.apk?v=22" download>'+
 icon('download')+'<span>Baixar APK do DJ<small>Pausa automática após 30 s</small></span><b>v1.4</b></a>':'';
function djHome(message=''){
 stopCamera();djCard=null;djUsed=false;
 page('dj','<div class="tag"><i></i> SEGUNDO CELULAR</div><h2>Modo DJ</h2>'+apkDownload+
 '<p id="djHint">'+djHint()+'</p>'+
 '<div id="djStage"><div class="viewfinder">'+icon('qr')+'</div></div>'+
 '<p id="scanStatus" role="status"></p>'+
 '<div id="djButtons">'+btn('scan',icon('qr')+' Abrir câmera','primary full')+
 (nativeDJ?'':'<label class="btn text full filepick">Ler QR de uma foto<input type="file" id="photo" accept="image/*"></label>')+'</div>'+
 '<div class="output">'+icon('music')+'<span id="djPlayer">'+h(read('djService',services[0]))+'</span>'+(nativeDJ||shortcutOn()?' · 30 s':'')+'</div>'+
 (androidWeb?'<details class="beta"><summary>Como instalar e usar o APK</summary><p>Abra o arquivo baixado no celular do DJ e permita o acesso à câmera e às notificações. Se já usa a versão 1.2, basta atualizar. Para a 1.0 ou 1.1, desinstale a versão antiga antes de instalar. Isso apaga as preferências do DJ.</p><p>No navegador, pause manualmente. A pausa automática do APK é experimental e controla a mídia ativa. Evite trocar de app durante o trecho.</p></details>':'')+
 (nativeDJ?'<small class="center">A pausa vale para a mídia ativa. Volte ao DJ para ler a próxima carta.</small>':''));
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
function djResult(card,fresh=false){
 stopCamera();detachFlip();djCard=card;
 if(fresh)djUsed=false;
 const pref=read('djService',services[0]),match=card.links.find(([name])=>name===pref);
 const [service,url]=match||card.links[0],href=djHref(service,url,card.known);
 const auto=card.known&&match&&!djUsed;
 const status=$('#scanStatus');
 $('#djHint').hidden=true;
 $('#djStage').innerHTML='<div class="viewfinder success">'+icon('check')+'<b id="djTitle">'+(card.known?'Carta reconhecida':'Link fora do baralho')+'</b></div>';
 $('#djPlayer').textContent=service;
 $('#djButtons').innerHTML=jump(href,'Abrir '+service)+btn('scan',icon('qr')+' Ler próxima carta','outline full')+
 (href.startsWith('intent:')?'<a rel="noreferrer" class="btn text full" href="'+h(url)+'">Usar link do player</a>':'');
 status.textContent=!card.known?'Confira o link antes de abrir. '+url:!match?'Sem link para '+pref+'. Você pode usar '+service+'.':djUsed?'Se o player não abriu, toque abaixo.':'Toque para abrir a faixa.';
 const play=()=>$('#djButtons a.primary')?.click();
 if(auto&&djTrigger()==='flip'){
  watchFlip(()=>screen==='dj'&&djCard===card&&!djUsed,()=>{
   $('#djTitle').textContent='Vire a tela para baixo';
   status.textContent='Mantenha a tela ligada até a música abrir.';
  },()=>{
   $('#djTitle').textContent='Carta reconhecida';
   status.textContent='Sensor indisponível. Toque para abrir a faixa.';
  },play);
 }else if(auto&&fresh&&djTrigger()==='scan'&&!modal.open&&!document.hidden)play();
}
function prepareDJ(){
 if(djTrigger()==='flip')requestMotion();
}
async function scan(){
 detachFlip();prepareDJ();stopCamera();djCard=null;djUsed=false;
 $('#djHint').hidden=false;
 $('#djPlayer').textContent=read('djService',services[0]);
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
const motionAvailable=()=>nativeDJ||!!(window.isSecureContext&&window.DeviceOrientationEvent);
const flipEnabled=()=>read('autoFlip',true)&&motionAvailable();
const preferredLink=s=>{
 const list=urls(s,game.seed);
 return list.find(([name])=>name===read('flipService',services[0]))||list[0];
};
let grant,watch;
function requestMotion(){
 if(nativeDJ)return Promise.resolve(true);
 if(!motionAvailable())return Promise.resolve(false);
 if(!grant){
  try{
   const sensor=window.DeviceOrientationEvent;
   grant=sensor.requestPermission?Promise.resolve(sensor.requestPermission()).then(v=>v==='granted',()=>false):Promise.resolve(true);
  }catch{grant=Promise.resolve(false)}
 }
 return grant;
}
function serviceSelect(key,title){
 const value=read(key,services[0]);
 return '<label>'+title+'<select id="'+key+'">'+services.map(n=>'<option '+(n===value?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
}
const qrNote='No Safari, este iPhone só mostra o QR. Outro aparelho toca no Modo DJ, pois o Safari não garante a pausa e a volta ao jogo.';
function playbackSettings(){
 if(qrOnly)return '<div class="motionSetup"><b>Mesa por QR</b><p>'+qrNote+'</p>'+btn('installation','Como tocar neste iPhone','outline full')+'</div>';
 return '<div class="motionSetup"><label class="verify"><input type="checkbox" id="tableDJ" '+(tableDJ()?'checked':'')+'><span>Mostrar QR em todas as cartas<small>O segundo celular toca a música.</small></span></label>'+
 '<div id="ownPlayer" '+(tableDJ()?'hidden':'')+'>'+serviceSelect('flipService','Player preferido')+
 '<label class="verify"><input type="checkbox" id="autoFlip" '+(read('autoFlip',true)?'checked':'')+'><span>Virar para abrir<small>Vire a tela para baixo para ouvir a carta.</small></span></label></div></div>';
}
function djSettings(){
 const selector=(id,label,value,entries)=>'<label>'+label+'<select id="'+id+'">'+entries.map(([key,name])=>'<option value="'+key+'" '+(key===value?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
 return '<div class="motionSetup">'+serviceSelect('djService','Player do DJ')+
 selector('djTrigger','Abrir música',djTrigger(),[['flip','Ao virar a tela para baixo'],['scan','Ao ler o QR'],['tap','Ao tocar no botão']])+
 (androidWeb?selector('djAndroid','Abertura no Android',read('djAndroid','intent'),[['intent','Abrir app pelo Android'],['link','Usar link do player']]):'')+'</div>';
}
// Linked files are used only in the personal audio deck or an existing legacy round.
const localCard=()=>files.has(game.card)&&(!game.source||game.source==='local');
function flipStatus(label,description,active=false){
 const title=$('#flipTitle'),guide=$('#guide');if(!title||!guide)return;
 title.textContent=label;guide.textContent=description;
 $('.player').classList.toggle('listening',active);
}
function cancelHold(){
 if(!watch)return;
 clearTimeout(watch.hold);watch.hold=null;watch.raised=false;
}
const tiltEvent=nativeDJ?'giraface':'deviceorientation';
function detachFlip(){
 if(!watch)return;
 cancelHold();clearTimeout(watch.timeout);
 if(watch.onTilt)window.removeEventListener(tiltEvent,watch.onTilt);
 watch=null;
}
function consumed(){
 if(screen!=='round'||!game||game.reveal)return;
 detachFlip();game.flipDone=true;save('game',game);
 flipStatus('Que ano é esse?',localCard()?'Ouça o trecho e escolha o ano.':'Se o player não abrir, toque no botão abaixo.');
}
function autoListen(){
 detachFlip();
 if(screen!=='round'||!game||game.reveal||game.flipDone||tableDJ()||!flipEnabled())return;
 const id=game.card,local=localCard();
 if(local){
  try{prepared=prepare(id)}catch{detachFlip();flipStatus('Que ano é esse?','Toque em Ouvir agora para tocar a música.');return}
 }
 const unavailable=()=>flipStatus('Que ano é esse?','Sensor indisponível. Toque no player ou use o QR do DJ.');
 const ready=()=>flipStatus('Vire a tela para baixo',local?'O trecho começa ao virar o celular.':'A música abre ao virar. Mantenha a tela ligada.',true);
 watchFlip(()=>screen==='round'&&game?.card===id&&!game.reveal&&!game.flipDone&&!tableDJ(),ready,unavailable,()=>{
  if(local){consumed();trigger()}
  else $('.media a.primary')?.click();
 });
}
function watchFlip(valid,ready,unavailable,play){
 detachFlip();
 const w=watch={raised:false,hold:null};
 const permission=requestMotion();
 const canPlay=()=>!drag&&watch===w&&valid()&&!modal.open&&!document.hidden;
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
    detachFlip();play();
   },420);
  };
  window.addEventListener(tiltEvent,w.onTilt);
 });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHold()});
window.addEventListener('pagehide',cancelHold);
document.addEventListener('click',e=>{
 if(screen==='round'&&e.target.closest('.media a.primary'))consumed();
 if(screen==='dj'&&djCard&&e.target.closest('#djButtons a')){
  detachFlip();djUsed=true;
  $('#djTitle').textContent='Carta lida';
  $('#scanStatus').textContent='Se o player não abriu, toque abaixo.';
 }
},true);
function playerButton(s){
 const [name,url]=preferredLink(s);
 return jump(playLink(url),name+(shortcutOn()?' • '+SHORTCUT_SECONDS+' s':''));
}
function guideText(){
 return localCard()?'Trecho de até 15 s do seu arquivo.':shortcutOn()?'Toque para ouvir ou mostre o QR ao DJ.':'Só o DJ deve olhar a tela do player.';
}
function qrImage(url){
 const code=qrcode(0,'M');code.addData(url);code.make();
 return code.createSvgTag({cellSize:6,margin:24,scalable:true});
}
function controls(s){
 const grip=game.mode==='play'?'<div class="dragHint">Arraste a carta</div>':'';
 if(tableDJ())return (grip||'<div class="tag"><i></i> QR DO DJ</div>')+'<div class="qrbox">'+qrImage(urls(s,game.seed)[0][1])+'</div><p>Leia com o segundo celular.</p>';
 const go=localCard()?btn('play',icon('play')+' Ouvir agora','primary full'):playerButton(s);
 return grip+'<div class="mystery">'+record+'</div><h2 id="flipTitle">Que ano é esse?</h2><p id="guide">'+guideText()+'</p>'+
 '<div class="media">'+go+btn('qr',icon('qr')+' QR do DJ','small')+'</div>';
}
const link=(label,url)=>'<a class="btn small" target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+label+icon('out')+'</a>';
const star='<svg class="star" viewBox="0 0 50 60" aria-hidden="true"><path fill="currentColor" d="M25 0Q28 27 50 30Q28 33 25 60Q22 33 0 30Q22 27 25 0"/></svg>';
const record='<div class="record"><div class="label"></div></div>';
const art='<div class="art" aria-hidden="true"><div class="album">'+record+'<img src="cover.svg" alt=""></div>'+star+star+star+'</div>';
function header(){
 if(nativeDJ){
  $('header').innerHTML=btn('dj','<img src="disco.svg" width="39" height="39" alt=""> Gira Disco','brand')+
   '<nav>'+btn('settings',icon('gear'),'plain gear','aria-label="Configurações" aria-haspopup="dialog"')+'</nav>';
  return;
 }
 $('header').innerHTML=btn('home','<img src="disco.svg" width="39" height="39" alt=""> Gira Disco','brand')+
 '<nav>'+(screen==='home'?btn('library',icon('book')+'<span>Acervo</span>','plain','aria-label="Acervo"'):btn('home',icon('back')+'<span>Início</span>','plain','aria-label="Início"'))+
 btn('help',icon('help')+'<span>Como jogar</span>','plain help','aria-label="Como jogar"')+
 btn('settings',icon('gear'),'plain gear','aria-label="Configurações" title="Configurações" '+(screen==='setup'?'aria-controls="advanced"':'aria-haspopup="dialog"'))+'</nav>';
}
function page(name,html){
 finishDrag();
 if(shortcutOn()&&read('return',null))save('return',null);
 stopCamera();stop();if(modal.open)modal.close();screen=name;setTurnTheme(name==='round'&&game.lines.length>1?game.turn:null);header();main.className=name;main.innerHTML=html;
 window.scrollTo(0,0);
}
function home(){
 leaveSetup(false);
 if(game?.done)game=null;chosen=null;
 page('home','<section class="hero"><div class="copy"><div class="tag"><i></i> JOGO MUSICAL</div><h1>Que ano<br>é <em>esse?</em></h1><p>'+(qrOnly?qrNote:'Ouça a música e descubra onde ela entra na linha do tempo.')+'</p>'+
 btn('decks',icon('cards')+'<span id="deckLabel">'+deckLabel()+'</span>'+icon('next'),'deckLink','aria-haspopup="dialog"')+'<div class="actions">'+
 btn(game?'resume':'new',icon('play')+(game?'Continuar':'Nova partida'),'primary')+
 btn('cards',icon('cards')+'Só cartas','outline')+'</div>'+apkDownload+'<div class="secondary">'+(qrOnly?btn('installation','Como tocar neste iPhone','text'):btn('dj',icon('qr')+'Modo DJ','text'))+(game?btn('new','Começar nova partida','text'):read('lastResult',null)?btn('lastResult',icon('cards')+'Última partida','text'):'')+'</div></div>'+art+
 '</section><footer><b>'+(base.length+world.length)+' cartas</b><i></i>1917 – 2026<span class="rule"></span><div class="bars" aria-hidden="true">'+Array.from({length:24},(_,i)=>'<i style="height:'+([8,14,19,12,26,16,9,19,11,6][i%10])+'px"></i>').join('')+'</div></footer>');
}
function help(){
 const qrHelp='<p>'+qrNote+' Para reproduzir aqui, adicione o Gira Disco à Tela de Início e configure o atalho de 30 s.</p>';
 dialog('Como jogar','<h3>1. Puxe uma carta</h3><p>Escolha Partida para jogar sozinho ou revezar o aparelho entre equipes. Em Só cartas, use sua mesa e revele a resposta quando quiser.</p><h3>2. Escute sem olhar</h3>'+(qrOnly?qrHelp:'<p>Vire a tela para baixo para abrir a faixa. Permita o acesso ao movimento ao começar. A abertura ocorre uma vez por carta. Você também pode tocar no player ou usar QR do DJ. No outro celular, abra Modo DJ, leia o QR e vire a tela para baixo. Para exibir o QR em cada carta, marque Mostrar QR em todas as cartas na engrenagem. Se o app não abrir sozinho, toque no botão da faixa. As cartas do jogo começam em um ponto aleatório. Para repetir o trecho, toque de novo. Toque na engrenagem para mudar o player, o gesto, as equipes, a meta ou o baralho. O serviço pode exibir a resposta e pedir um toque em Play. O leitor do Hitster não é necessário.</p><p>No iPhone, o atalho pausa a música após '+SHORTCUT_SECONDS+' segundos e tenta voltar ao jogo. Nos demais aparelhos, o DJ pausa o player externo. Para ouvir 15 segundos aqui, vincule seus arquivos de áudio no Acervo. Escolha “Meus áudios”. Com a tela ligada, vire o aparelho para baixo ou toque em Ouvir agora.</p>')+'<h3>3. Escolha o intervalo</h3><p>Arraste a carta para um intervalo ou toque no espaço desejado. Solte para selecionar e confirme para revelar. Segure na borda da linha do tempo para rolar. Anos iguais valem nos dois lados. Cada acerto acrescenta uma carta à sua linha. A primeira equipe a atingir a meta vence.</p><h3>4. Use as fichas</h3><p>Em <b>Configurações → Fichas</b>, escolha quem controla os saldos. Na mesa, use as fichas físicas. No app, cada equipe começa com 2 e pode ter até 5.</p><p>Gaste 1 ficha para pular. Depois de escolher uma posição e antes de revelar, outra equipe pode apostar 1 ficha em um intervalo livre. Se a equipe da vez errar, a primeira aposta válida leva a carta. Acertar música e artista vale 1 ficha na própria vez, mesmo errando o ano.</p><p>Em <b>Fichas</b>, qualquer equipe pode comprar uma carta extra por 3 fichas. Para decidir tudo na mesa, escolha <b>Revelar sem palpite</b> e depois <b>Dar carta a uma equipe</b>.</p><p>Contamos o primeiro lançamento da gravação indicada, mesmo quando o link leva a uma coletânea ou remasterização. A seleção prioriza gravações de estúdio.</p>'+btn('close','Entendi','primary full'));
}
window.addEventListener('pageshow',ev=>{if(ev.persisted&&screen==='round'&&game&&!game.done){if(modal.open)modal.close()}});
// Keep limits separate by period, including a dynamic half/all preset.
function decks(){
 const choices={br:['Brasil',base],world:['Internacionais',world],mine:['Minhas cartas',custom],
  original:['Seleção inicial',original],local:['Meus áudios',all().filter(s=>files.has(s.id))]};
 const keys=source==='all'?['br','world',...(custom.length?['mine']:[])]:[source==='base'?'br':source];
 return keys.map(id=>{
  const [label,tracks]=choices[id], key=id+'-'+period;
  const songs=period?tracks.filter(s=>Math.floor(s.year/10)*10===+period):tracks;
  const max=songs.length, preset=counts[key]??(id==='world'?0:'all');
  const n=preset==='all'?max:preset==='half'?Math.round(max/2):Math.max(0,Math.min(max,Math.trunc(preset)||0));
  return {id,key,label,songs,max,n,preset};
 });
}
function countCards(){return decks().reduce((n,d)=>n+d.n,0)}
function deckLabel(){
 const picks=decks().filter(d=>d.n);
 return picks.length?picks.map(d=>d.label+' · '+d.n).join(' + '):'Escolher baralhos';
}
// Random phase gives each era its proportional chance even for a single draw.
// Each group contributes floor or ceil of its share and the total is exact.
function sampleDeck({songs,n}){
 if(n===songs.length)return songs.slice();
 if(!n)return [];
 const groups=new Map(),picked=[];
 for(const s of songs){
  const era=Math.max(1940,Math.floor(s.year/10)*10);
  if(!groups.has(era))groups.set(era,[]);
  groups.get(era).push(s);
 }
 let cumulative=Math.floor(Math.random()*songs.length);
 for(const group of groups.values()){
  cumulative+=n*group.length;
  const take=Math.floor(cumulative/songs.length);
  cumulative%=songs.length;
  picked.push(...shuffle(group).slice(0,take));
 }
 return picked;
}
function pool(){return decks().flatMap(sampleDeck)}
function quantities(){
 return decks().map(({id,label,n,max,preset})=>'<div class="quantity"><label for="qty-'+id+'">'+label+'</label>'+
  '<div><input id="qty-'+id+'" data-qty="'+id+'" type="number" inputmode="numeric" min="0" max="'+max+'" value="'+n+'" '+(max?'':'disabled')+'><span> / '+max+'</span></div>'+
  '<div class="presets">'+[['0','Nenhuma'],['half','Metade'],['all','Todas']].map(([v,t])=>btn('qty:'+id+':'+v,t,'','aria-pressed="'+(String(preset)===v)+'" '+(max?'':'disabled'))).join('')+'</div></div>').join('');
}
function changeCount(id,value){
 const d=decks().find(d=>d.id===id);if(!d)return;
 counts[d.key]=value==='all'||value==='half'?value:Math.max(0,Math.min(d.max,Math.trunc(Number(value))||0));
 saveRules();
 const field=$('#qty-'+id);
 if(field.value===''||field!==document.activeElement||Number(field.value)!==counts[d.key])field.value=decks().find(d=>d.id===id).n;
 for(const b of field.closest('.quantity').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.go.split(':')[2]===String(counts[d.key])));
}
function deckFields(){
 const periods=[...new Set(all().map(s=>Math.floor(s.year/10)*10))].sort().reverse();
 const options=[['all','Combinar baralhos'],['base','Brasil'],['original','Seleção inicial • 1 ao vivo'],['mine','Minhas cartas'],['local','Meus áudios']];
 return '<div class="deckFields"><label>Baralho<select id="source">'+options.map(([v,t])=>'<option value="'+v+'" '+(v===source?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
 '<label>Década<select id="period"><option value="">Todas as épocas</option>'+periods.map(d=>'<option '+(+period===d?'selected':'')+' value="'+d+'">Anos '+d+'</option>').join('')+'</select></label></div>'+
 '<div id="quantities">'+quantities()+'</div><small id="available" role="status"></small>';
}
function deckDialog(){
 dialog('Baralhos','<div class="settings"><p>Escolha quantas cartas de cada baralho entram na próxima partida. O sorteio mantém a proporção de cada época.</p>'+deckFields()+btn('close','Concluir','primary full')+'</div>');
 available();
}
const group=(label,content)=>'<details><summary>'+label+'</summary>'+content+'</details>';
const colors=[
 ['Coral','#ff855f'],['Azul','#6ecbff'],['Verde','#8ee595'],['Lilás','#bc9bff'],
 ['Amarelo','#ffdb69'],['Rosa','#ff93c8'],['Turquesa','#4ee0d4'],['Laranja','#ffad53']
];
function roster(saved){
 const taken=new Set();
 return Array.from({length:6},(_,i)=>{
  const t=saved?.[i];
  const color=Number.isInteger(t?.color)&&colors[t.color]&&!taken.has(t.color)?t.color:colors.findIndex((_,c)=>!taken.has(c));
  taken.add(color);
  return {label:typeof t?.label==='string'?t.label.slice(0,24):'',color};
 });
}
let teams=roster(read('rules',{}).teams);
const teamColor=i=>colors[game.teams[i].color][1];
const teamDot=i=>'<i class="teamDot" style="--dot:'+teamColor(i)+'" aria-hidden="true"></i>';
const teamLabel=i=>game.teams[i].label.trim()||'Equipe '+(i+1);
const name=i=>game.lines.length===1?'Você':h(teamLabel(i));
function teamInputs(list,n,active=false,open=-1){
 return Array.from({length:n},(_,i)=>{
  const t=list[i],id=(active?'current':'future')+'Team'+i;
  return '<div class="teamEdit" style="--dot:'+colors[t.color][1]+'">'+
   btn('palette:'+i,'<b>'+(i+1)+'</b>'+icon('next'),'paletteToggle','aria-label="Cor da equipe '+(i+1)+', '+colors[t.color][0]+'" aria-expanded="'+(i===open)+'"')+
   '<input id="'+id+'" type="text" autocomplete="off" maxlength="24" data-team="'+i+'" aria-label="Nome da equipe '+(i+1)+'" placeholder="Equipe '+(i+1)+'" value="'+h(t.label)+'">'+
   (i===open?'<div class="swatches">'+colors.map(([label,hex],c)=>btn('paint:'+i+':'+c,c===t.color?icon('check'):'','paint','aria-pressed="'+(t.color===c)+'" style="--paint:'+hex+'" aria-label="'+label+'" title="'+label+'"')).join('')+'</div>':'')+'</div>';
 }).join('');
}
function teamEditor(active=false){
 const list=active?game.teams:teams,n=active?game.lines.length:num;
 return '<details class="teamEditor" data-current="'+active+'" '+(n<2?'hidden':'')+'><summary>'+(active?'Equipes desta partida':'Nomes e cores')+
  '<span class="teamDots" aria-hidden="true">'+list.slice(0,n).map(t=>'<i class="teamDot" style="--dot:'+colors[t.color][1]+'"></i>').join('')+'</span></summary>'+
  '<div class="teamInputs">'+teamInputs(list,n,active)+'</div><small>Toque no número para trocar a cor.</small></details>';
}
function editTeam(el,i,change){
 const box=el.closest('.teamEditor'),active=box.dataset.current==='true';
 const list=active?game.teams:teams,n=active?game.lines.length:num;
 if(change==='toggle'){
  const open=el.getAttribute('aria-expanded')==='true'?-1:i;
  box.querySelector('.teamInputs').innerHTML=teamInputs(list,n,active,open);
  box.querySelector('[data-go="palette:'+i+'"]').focus({preventScroll:true});
  return;
 }
 if(typeof change==='string')list[i].label=change;
 else{
  const other=list.find(t=>t.color===change);
  if(other)other.color=list[i].color;
  list[i].color=change;
  box.querySelector('.teamInputs').innerHTML=teamInputs(list,n,active);
  box.querySelectorAll('.teamDot').forEach((dot,j)=>dot.style.setProperty('--dot',colors[list[j].color][1]));
  box.querySelector('[data-go="palette:'+i+'"]').focus({preventScroll:true});
 }
 if(active){
  save('game',game);
  refreshMode=screen==='round';
 }else saveRules();
}
function setTurnTheme(i){
 const color=i==null?'':teamColor(i);
 document.body.style.setProperty('--turn',color);
 document.body.classList.toggle('teamTurn',!!color);
 $('meta[name="theme-color"]').content=color||'#191528';
}
function liveScores(){
 const g=game;
 return '<div class="scoreHead"><b>Placar</b><span>Meta · '+g.target+'</span></div><div class="standings">'+g.lines.map((line,i)=>{
  const current=i===g.turn;
  const label=teamLabel(i)+', '+line.length+' cartas, '+g.tokens[i]+' fichas';
  return btn('score','<span class="teamTag">'+teamDot(i)+'<b>'+name(i)+'</b></span>'+
   '<span class="counts"><span>'+icon('cards')+line.length+'</span><span>'+icon('coin')+g.tokens[i]+'</span></span>'+
   '<span class="meter"><i style="width:'+Math.min(100,100*line.length/g.target)+'%"></i></span>',
   'rank'+(current?' current':''),'style="--side:'+teamColor(i)+'" aria-label="'+h(label)+'" '+(current?'aria-current="true"':''));
 }).join('')+'</div>'+(!tracked()?btn('tally',icon('coin')+' Ajustar fichas','text tallyLink'):'');
}
function refreshScores(){
 const board=$('.liveScores');
 if(board)board.innerHTML=liveScores();
}
function tally(){
 if(!game||!usesChips()||tracked())return;
 dialog('Fichas na mesa','<p>Use os botões para registrar o saldo de fichas físicas de cada equipe.</p>'+
 game.lines.map((_,i)=>'<div class="tallyRow">'+teamDot(i)+'<b>'+name(i)+'</b>'+
 btn('minus:'+i,'−','circle','aria-label="Tirar ficha de '+name(i)+'" '+(!game.tokens[i]?'disabled':''))+
 '<output>'+game.tokens[i]+'</output>'+btn('plus:'+i,'+','circle','aria-label="Dar ficha a '+name(i)+'" '+(game.tokens[i]>=5?'disabled':''))+'</div>').join('')+
 btn('close','Concluir','primary full'));
}
function adjustTokens(i,delta,el){
 if(!usesChips()||tracked()||!game.lines[i])return;
 const n=game.tokens[i]=Math.min(5,Math.max(0,game.tokens[i]+delta));
 const row=el.closest('.tallyRow');
 row.querySelector('output').textContent=n;
 row.querySelector('[data-go^="minus"]').disabled=!n;
 row.querySelector('[data-go^="plus"]').disabled=n>=5;
 save('game',game);refreshScores();
}

function teamFields(){
 const choices=(action,value,list)=>'<div class="segments">'+list.map(i=>btn(action+':'+i,i,i===value?'selected':'','aria-pressed="'+(value===i)+'"')).join('')+'</div>';
 return '<h3>Jogadores ou equipes</h3>'+choices('num',num,[1,2,3,4,5,6])+teamEditor()+
 '<h3>Cartas para vencer</h3>'+choices('target',target,[3,5,7,10]);
}
function extraFields(dj=false){
 return chipSettings()+(qrOnly?'':group(dj?'Player da partida':'Modo DJ',dj?playbackSettings():djSettings()))+
 (iPhone&&!qrOnly?group('Atalho do iPhone','<p>'+pauseInfo+'</p>'+downloadShortcut):'');
}
function settings(){
 if(screen==='setup'){
  const panel=$('#advanced');
  panel.open=true;panel.scrollIntoView({block:'start'});return;
 }
 if(nativeDJ){
  dialog('Configurações','<div class="settings">'+djSettings()+btn('close','Concluir','primary full')+'</div>');
  return;
 }
 const rules='<div class="rules">'+(game&&!game.done?'<small>Estas regras valem para a próxima partida.</small>':'')+teamFields()+deckFields()+'</div>';
 const dj=screen==='dj';
 dialog('Configurações','<div class="settings">'+(dj?djSettings():playbackSettings())+
 (screen==='round'&&game.lines.length>1?teamEditor(true):'')+group('Partida e baralho',rules)+extraFields(dj)+btn('close','Concluir','primary full')+'</div>');
 available();
}
function leaveSetup(commit){
 if(!draft)return;
 const {previous,changes}=draft;
 draft=null;
 if(commit){
  for(const [key,value] of Object.entries(changes))save(key,value);
 }else{
  ({num,target,source,period,counts,teams,chipMode}=previous);
 }
}
function setup(){
 // Opening the screen must never spend a card, replace the saved game or request motion.
 if(modal.contains(statusBox))document.body.append(statusBox);
 modal.replaceChildren();
 draft={previous:{num,target,source,period,counts,teams,chipMode},changes:{}};
 counts={...counts};teams=roster(teams);
 const panel=(id,symbol,label,body)=>'<details class="setupPanel" id="'+id+'"><summary>'+icon(symbol)+
  '<span>'+label+'<small id="'+id+'Summary"></small></span>'+icon('next')+'</summary><div class="settings">'+body+'</div></details>';
 page('setup','<div class="setupHeading"><h2>Nova partida</h2>'+record+'</div>'+
  '<div class="setupGrid"><section class="rules">'+teamFields()+'</section>'+
  '<div class="setupExtras">'+panel('decks','cards','Baralhos',deckFields())+
  panel('advanced','gear','Configurações avançadas',playbackSettings()+extraFields())+'</div></div>'+
  '<div class="setupStart"><p id="matchSummary" aria-live="polite"></p>'+
  btn('begin',icon('play')+'Começar partida','primary full','aria-describedby="matchSummary"')+
  (game&&!game.done?'<small>Você ainda pode voltar ao início e continuar a partida salva.</small>':'')+'</div>');
 available();
}
function setupSummary(){
 if(screen!=='setup')return;
 const count=countCards(),min=num+target-1;
 const playback=tableDJ()?'QR do DJ':source==='local'?'Meus áudios':read('flipService',services[0]);
 const gesture=tableDJ()?'':read('autoFlip',true)?' ao virar':' ao tocar';
 $('#advancedSummary').textContent=playback+gesture+' · Fichas '+chipModes[chipMode].toLowerCase();
 $('#decksSummary').textContent=deckLabel()+' · '+(period?'Anos '+period:'Todas as épocas');
 const hint=$('#matchSummary');
 hint.textContent=count<min?'Escolha pelo menos '+min+' cartas nos baralhos.':(num===1?'Solo':num+' equipes')+' · '+count+' cartas no baralho';
 hint.classList.toggle('warning',count<min);
 $('[data-go="begin"]').disabled=count<min;
 if(count<min)$('#decks').open=true;
}
function available(){
 const count=countCards(),min=num+target-1;
 if($('#deckLabel'))$('#deckLabel').textContent=deckLabel();
 const hint=$('#available');
 hint.textContent=count+' carta'+(count===1?' disponível.':'s disponíveis.')+(count<min?' Para a partida, selecione pelo menos '+min+'.':'');
 hint.classList.toggle('warning',count<min);
 setupSummary();
}
function saveRules(){
 save('rules',{num,target,source,period,counts,teams});
 available();
}
function begin(mode){
 if(countCards()<(mode==='cards'?1:num+target-1)){
  if(screen==='setup'){available();return}
  settings();
  $('.rules').parentElement.open=true;
  $('#available').scrollIntoView({block:'nearest'});
  return;
 }
 if(game&&!game.done){
  dialog('Substituir partida?','<p>Você perderá o progresso da partida salva.</p>'+
   btn('start:'+mode,mode==='play'?'Começar nova partida':'Abrir Só cartas','primary full')+btn('close','Cancelar','text full'));
  return;
 }
 start(mode);
}
function shuffle(arr){
 for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[j],arr[i]]=[arr[i],arr[j]]}return arr;
}
function start(mode){
 const deck=shuffle(pool().map(s=>s.id));
 if(deck.length<(mode==='cards'?1:num+target-1))return;
 leaveSetup(true);
 game={mode,deck,target,source,period,startedAt:Date.now(),events:[],teams:roster(teams),turn:0,lines:mode==='play'?Array.from({length:num},()=>[deck.pop()]):[],total:deck.length};
 draw();
}

const usesChips=()=>game.mode==='play';
const tracked=()=>usesChips()&&chipMode==='app';
const won=()=>game.lines.some(line=>line.length>=game.target);
const owner=()=>game.lines.findIndex(line=>line.includes(game.card));
const canPay=(team,n)=>!tracked()||game.tokens[team]>=n;
const balance=i=>usesChips()?'<span class="balance">'+icon('coin')+game.tokens[i]+'<span class="srOnly"> fichas</span></span>':'';
const chipNotes={
 table:'Registrem as fichas físicas em Ajustar fichas. Os gastos ficam por conta da mesa, que também pode decidir quem recebe a carta.',
 app:'Cada equipe começa com 2 fichas e pode guardar até 5. O jogo desconta os gastos. Confirme os acertos de música e artista.'
};
function chipSettings(){
 const locked=!draft&&game&&!game.done&&!game.reveal&&game.bets?.length;
 return '<details><summary>Fichas <span id="chipLabel">'+chipModes[chipMode]+'</span></summary>'+
 '<label for="chipMode">Controle das fichas</label><select id="chipMode" '+(locked?'disabled':'')+'>'+
 Object.entries(chipModes).map(([id,t])=>'<option value="'+id+'" '+(chipMode===id?'selected':'')+'>'+t+'</option>').join('')+
 '</select><p id="chipNote">'+chipNotes[chipMode]+'</p>'+(locked?'<small>Resolva ou retire as apostas para mudar o controle.</small>':'')+'</details>';
}
function draw(){
 if(!game.deck.length){finish();return}
 Object.assign(game,{card:game.deck.pop(),seed:roll(),flipDone:false,reveal:false,hit:false,guess:null,bets:[],bonus:false,spentBonus:false,manual:false,override:false,nextTeam:null});
 chosen=null;round();
}
function valid(line,i,year){return i>=0&&i<=line.length&&(!i||get(line[i-1]).year<=year)&&(i===line.length||get(line[i]).year>=year)}
function insertCard(team,id){
 const line=game.lines[team],year=get(id).year;
 const at=line.findIndex(k=>get(k).year>year);
 line.splice(at<0?line.length:at,0,id);
}
// Keep the actual insertion index even when a run of equal years hides gaps.
function isSlot(line,i){
 return Number.isInteger(i)&&i>=0&&i<=line.length&&
  (i===0||i===line.length||get(line[i-1]).year!==get(line[i]).year);
}
function slotsFor(line){
 return Array.from({length:line.length+1},(_,i)=>i).filter(i=>isSlot(line,i));
}
function slotLabel(line,i){
 return i===0?'Antes de '+get(line[0]).year:i===line.length?'Depois de '+get(line[i-1]).year:'Entre '+get(line[i-1]).year+' e '+get(line[i]).year;
}
// Keep the real QR and media links still. The floating card carries no answer.
let drag=null;
function movable(){
 return screen==='round'&&game?.mode==='play'&&!game.reveal&&!game.bets.length&&!modal.open;
}
function finishDrag(commit=false){
 if(!drag)return;
 const {source,id,frame,ghost,over,card}=drag;
 drag=null;
 if(frame)cancelAnimationFrame(frame);
 if(source.hasPointerCapture(id))source.releasePointerCapture(id);
 if(!ghost)return;
 ghost.remove();over?.classList.remove('dropTarget');
 document.body.classList.remove('dragging');
 if(commit&&over&&movable()&&game.card===card)selectSlot(+over.dataset.go.split(':')[1]);
}
function dragTarget(d){
 const r=d.box.getBoundingClientRect();
 let best=null,dist=Infinity;
 if(d.x>=r.left-10&&d.x<=r.right+10&&d.y>=r.top-8&&d.y<=r.bottom+8){
  for(const slot of d.slots){
   const rect=slot.getBoundingClientRect();
   if(rect.bottom<=r.top+4||rect.top>=r.bottom-4)continue;
   const delta=Math.abs(d.y-(rect.top+rect.bottom)/2);
   if(delta<dist){best=slot;dist=delta}
  }
 }
 if(d.over!==best){
  d.over?.classList.remove('dropTarget');best?.classList.add('dropTarget');
  d.over=best;
  d.ghost.lastElementChild.textContent=best?best.textContent:'Leve à linha do tempo';
  d.ghost.classList.toggle('ready',!!best);
 }
 const left=Math.max(8,Math.min(innerWidth-210,d.x-101));
 d.ghost.style.transform='translate3d('+left+'px,'+(d.y<86?d.y+25:d.y-78)+'px,0)';
}
function dragFrame(now){
 const d=drag;
 if(!d||!d.ghost)return;
 if(!movable()||d.card!==game.card||!d.source.isConnected){finishDrag();return}
 const dt=Math.min(32,now-d.time);
 d.time=now;
 const r=d.box.getBoundingClientRect(),nested=d.box.scrollHeight>d.box.clientHeight+1;
 // Separate timeline scrolling on tablets, whole-page scrolling on phones.
 if(!nested||d.x>=r.left-16&&d.x<=r.right+16){
  const top=nested?r.top:0,bottom=nested?r.bottom:innerHeight;
  const edge=Math.min(92,(bottom-top)*.23);
  const speed=Math.max(-1,Math.min(1,Math.min(0,(d.y-top)/edge-1)+Math.max(0,1-(bottom-d.y)/edge)));
  if(speed){
   if(nested)d.box.scrollTop+=speed*dt*.78;
   else window.scrollBy(0,speed*dt*.85);
  }
 }
 dragTarget(d);
 d.frame=requestAnimationFrame(dragFrame);
}
main.addEventListener('pointerdown',e=>{
 const source=e.target.closest('#roundOutput');
 if(!source||drag||!movable()||!e.isPrimary||e.button!==0||e.target.closest('button,a,input,select'))return;
 cancelHold();
 source.setPointerCapture(e.pointerId);
 drag={source,id:e.pointerId,x:e.clientX,y:e.clientY,card:game.card,box:$('#line'),slots:document.querySelectorAll('#line .slot')};
});
main.addEventListener('pointermove',e=>{
 const d=drag;
 if(!d||e.pointerId!==d.id)return;
 if(!d.ghost){
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;
  d.ghost=document.createElement('div');
  d.ghost.className='dragCard';d.ghost.setAttribute('aria-hidden','true');
  d.ghost.innerHTML=record+'<span>Leve à linha do tempo</span>';
  document.body.append(d.ghost);document.body.classList.add('dragging');
  d.time=performance.now();d.frame=requestAnimationFrame(dragFrame);
 }
 d.x=e.clientX;d.y=e.clientY;dragTarget(d);
});
main.addEventListener('pointerup',e=>{
 if(e.pointerId!==drag?.id)return;
 if(drag.ghost){drag.x=e.clientX;drag.y=e.clientY;dragTarget(drag)}
 finishDrag(true);
});
for(const type of ['pointercancel','lostpointercapture'])main.addEventListener(type,e=>{
 if(e.pointerId===drag?.id&&e.target===drag.source)finishDrag();
});
window.addEventListener('blur',()=>finishDrag());
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishDrag()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')finishDrag()});
function selectSlot(slot){
 if(game.reveal||game.bets.length||!game.lines[game.turn]||!isSlot(game.lines[game.turn],slot))return;
 chosen=game.guess=slot;
 save('game',game);timeline();
 $('#confirm .primary').scrollIntoView({block:'nearest'});
}
function reveal(manual=false){
 const g=game;
 if(g.reveal||g.done)return;
 if(g.mode==='play'){
  if(manual){
   if(chipMode!=='table'||g.bets.length)return;
   g.manual=true;
  }else{
   if(chosen==null)return;
   const line=g.lines[g.turn],year=get(g.card).year;
   g.hit=valid(line,chosen,year);
   // A valid original guess always takes precedence, including equal years.
   if(g.hit)line.splice(chosen,0,g.card);
   else{
    const winning=g.bets.find(b=>valid(line,b.slot,year));
    if(winning)insertCard(winning.team,g.card);
   }
  }
 }
 g.reveal=true;recordReveal();round();
 if(owner()>=0)celebrate();
}
function chooseOwner(){
 if(!game.reveal||!usesChips())return;
 const current=owner();
 const rows=game.lines.map((line,i)=>btn('give:'+i,'<b>'+name(i)+'</b>'+ (i===current?icon('check'):'<span>'+line.length+' / '+game.target+'</span>'),'teamChoice full')).join('');
 dialog('Quem fica com a carta?','<p>O jogo encaixa a carta no ano certo e atualiza o placar. Você pode mudar a decisão até avançar.</p>'+
 rows+btn('give:-1',current<0?'Deixar sem equipe':'Descartar carta','text full'));
}
function give(team){
 if(!game.reveal||!usesChips()||game.done||(team!==-1&&!game.lines[team]))return;
 const old=owner();
 if(team!==old){
  if(old>=0)game.lines[old].splice(game.lines[old].indexOf(game.card),1);
  if(team>=0)insertCard(team,game.card);
 }
 game.override=true;reviseReveal();
 round();
}
function awardBonus(){
 const g=game;
 if(!tracked()||!g.reveal||g.spentBonus||(!g.bonus&&g.tokens[g.turn]>=5))return;
 g.tokens[g.turn]+=g.bonus?-1:1;
 g.bonus=!g.bonus;reviseReveal();
 save('game',g);
 refreshScores();
 $('#bonus').innerHTML=bonusButton();
 $('.player .chipLink').innerHTML=chipButtonText();
 $('#bonus button').focus();
}
function bonusButton(){
 const n=game.tokens[game.turn];
 const text=game.spentBonus?'Ficha recebida':game.bonus?'Ficha recebida · Desfazer':n===5?'Limite de 5 fichas':'Acertou música e artista? +1';
 return btn('bonus',balance(game.turn)+text,'small full',game.spentBonus||(!game.bonus&&n===5)?'disabled':'');
}
function chipMenu(){
 if(!usesChips())return;
 const g=game,open=!g.reveal;
 const contest=open&&g.lines.length>1;
 const buyDisabled=!g.deck.length||won();
 const cost=tracked()?'O app desconta as fichas.':'Paguem com as fichas da mesa.';
 dialog('Fichas','<div class="chipMenu"><p>'+cost+' Quem acertou música e artista na própria vez ganha 1 ficha, até o limite de 5.</p>'+
 (contest?btn('challenge',icon('coin')+' Contestar · 1 ficha','outline full',chosen==null?'disabled':''):'')+
 (contest&&chosen==null?'<small>Escolha uma posição na linha do tempo antes de contestar.</small>':'')+
 btn('buy',icon('cards')+' Comprar carta · 3 fichas','outline full',buyDisabled?'disabled':'')+
 '<small>'+(!g.deck.length?'O baralho acabou.':g.bets.length&&open?'A equipe da vez pode comprar depois de resolver as apostas.':'Qualquer equipe pode comprar uma carta extra sem ouvi-la.')+'</small>'+
 (open&&chipMode==='table'&&!g.bets.length?btn('judge','Revelar sem palpite','primary full')+'<small>A mesa escolhe quem fica com a carta.</small>':'')+
 (g.reveal?btn('assign','Dar carta a uma equipe','primary full'):'')+
 (!tracked()?btn('tally',icon('coin')+' Ajustar fichas','outline full'):'')+
 btn('score','Ver placar','text full')+'</div>');
}
function canBuy(team){return canPay(team,3)&&(team!==game.turn||game.reveal||!game.bets.length)}
function buyTeams(){
 if(!usesChips()||!game.deck.length||won())return;
 dialog('Comprar carta','<p>Escolha quem paga 3 fichas. A equipe recebe outra carta do baralho e a vez continua com '+name(game.turn)+'.</p>'+
 game.lines.map((line,i)=>btn('purchase:'+i,'<b>'+name(i)+'</b>'+balance(i)+icon('plus'),'teamChoice full',canBuy(i)?'':'disabled')).join('')+
 (tracked()&&!game.tokens.some(n=>n>=3)?'<p>Nenhuma equipe tem 3 fichas.</p>':'')+
 (!game.reveal&&chosen!=null&&!game.bets.length?'<p>Se a equipe da vez comprar, ela precisará escolher a posição de novo.</p>':''));
}
function purchase(team){
 const g=game;
 if(!usesChips()||!g.lines[team]||!canBuy(team)||!g.deck.length||won())return;
 const id=g.deck.pop(),song=get(id);
 if(tracked()){
  g.tokens[team]-=3;
  if(g.bonus&&team===g.turn)g.spentBonus=true;
 }
 g.events.push({kind:'buy',turn:team,id});
 insertCard(team,id);
 if(!g.reveal&&team===g.turn)chosen=g.guess=null;
 const victory=won();
 if(victory)finish();else round();
 dialog('Carta comprada','<p>'+name(team)+' recebeu uma carta '+(victory?'e atingiu a meta!':'na posição correta.')+'</p>'+
 tile(song,'win')+btn('close',victory?'Ver resultado':'Continuar','primary full'));
}
function canBet(team){
 return usesChips()&&!game.reveal&&chosen!=null&&team!==game.turn&&game.lines[team]&&canPay(team,1)&&
  !game.bets.some(b=>b.team===team)&&game.bets.length+1<slotsFor(game.lines[game.turn]).length;
}
function challenge(){
 const g=game;
 if(!usesChips()||g.reveal||chosen==null)return;
 if(g.lines.length===2){
  const opponent=1-g.turn,bet=g.bets.find(b=>b.team===opponent);
  if(bet)return dialog('Aposta · '+name(opponent),
   '<p>'+slotLabel(g.lines[g.turn],bet.slot)+'</p>'+
   btn('withdraw:'+opponent,'Retirar aposta','outline full')+btn('close','Manter aposta','text full'));
  if(!canBet(opponent))return dialog('Contestar posição','<p>'+name(opponent)+' está sem fichas para contestar.</p>'+btn('close','Voltar','text full'));
  return challengeSlots(opponent);
 }
 dialog('Contestar posição','<p>'+name(g.turn)+' escolheu <b>'+slotLabel(g.lines[g.turn],chosen).toLowerCase()+'</b>. Quem aposta 1 ficha em outro intervalo?</p>'+
 g.lines.map((line,i)=>{
  if(i===g.turn)return '';
  const bet=g.bets.find(b=>b.team===i);
  if(bet)return btn('withdraw:'+i,'<span>'+name(i)+'<small>'+slotLabel(g.lines[g.turn],bet.slot)+'</small></span><span>Retirar</span>','teamChoice full');
  return btn('challenger:'+i,'<b>'+name(i)+'</b>'+balance(i)+icon('next'),'teamChoice full',canBet(i)?'':'disabled');
 }).join('')+
 '<p>Se a equipe da vez acertar, a carta é dela. Caso contrário, ganha quem apostou primeiro em um intervalo válido.</p>'+btn('close','Voltar','text full'));
}
function challengeSlots(team){
 if(!canBet(team))return;
 const line=game.lines[game.turn];
 dialog('Aposta · '+name(team),'<p>Escolha um intervalo livre na linha de '+name(game.turn)+'. A aposta custa 1 ficha.</p>'+
 slotsFor(line).map(i=>{
  const bet=game.bets.find(b=>b.slot===i);
  const taken=i===chosen?game.turn:bet?.team;
  return btn('stake:'+team+':'+i,slotLabel(line,i)+(taken!=null?'<small>'+name(taken)+'</small>':''),'slot pickSlot',taken!=null?'disabled':'');
 }).join('')+btn(game.lines.length===2?'close':'challenge','Voltar','text full'));
}
function stake(team,slot){
 if(!canBet(team)||!isSlot(game.lines[game.turn],slot)||slot===chosen||game.bets.some(b=>b.slot===slot))return;
 if(tracked())game.tokens[team]--;
 game.bets.push({team,slot,paid:tracked()});
 refreshBets();
}
function withdraw(team){
 const i=game.bets.findIndex(b=>b.team===team);
 if(i<0||game.reveal)return;
 if(game.bets[i].paid)game.tokens[team]++;
 game.bets.splice(i,1);
 refreshBets();
}
function refreshBets(){
 save('game',game);modal.close();timeline();refreshSkip();refreshScores();
 $('#confirm').scrollIntoView({block:'nearest'});
}
function canSkip(){
 return game.deck.length&&!game.reveal&&!game.bets.length&&canPay(game.turn,1);
}
function refreshSkip(){
 const button=$('.player [data-go="skip"]');
 if(button)button.disabled=!canSkip();
}
function skip(){
 if(!canSkip())return;
 game.events.push({kind:'skip',turn:game.turn,id:game.card});
 if(tracked())game.tokens[game.turn]--;
 draw();
}
function chipButtonText(){return icon('coin')+' Fichas'+(tracked()?' · '+game.tokens[game.turn]:'')}
function roundActions(){
 const g=game;
 const tools=usesChips()?btn('chips',chipButtonText(),'text chipLink'):'';
 if(!g.reveal)return (g.mode==='cards'?btn('reveal','Revelar resposta','outline full'):'')+
  '<div class="turnActions">'+tools+btn('skip',icon('skip')+(usesChips()?' Pular · 1 ficha':' Pular carta'),'text',canSkip()?'':'disabled')+'</div>';
 const nextText=won()||!g.deck.length?'Ver resultado':g.mode==='cards'?'Próxima carta':'Próxima vez';
 return (usesChips()?btn('assign',icon('cards')+(owner()>=0?' Mudar quem recebe':' Dar carta a uma equipe'),'outline full assign'):'')+
  (tracked()?'<div id="bonus">'+bonusButton()+'</div>':'')+
  btn('next',nextText+icon('next'),'primary full')+
  '<div class="turnActions">'+tools+btn('detail:'+g.card,'Ver gravação','text')+'</div>';
}
function resultText(){
 if(game.mode==='cards')return 'Resposta';
 const team=owner();
 if(game.manual&&!game.override)return 'Decisão da mesa';
 if(game.override)return team<0?'Carta descartada':name(team)+' ficou com a carta';
 if(game.hit)return 'Acertou!';
 return team<0?'Não foi dessa vez':name(team)+' roubou a carta!';
}
function round(){
 const g=game,s=get(g.card),cards=g.mode==='cards',line=g.lines[g.turn];
 if(g.seed==null)g.seed=roll();
 g.bets??=[];g.tokens??=g.lines.map(()=>2);g.teams??=roster();
 if(!g.events){
  g.events=[];g.partial=true;
  if(g.reveal)recordReveal();
 }
 if(g.guess===undefined)g.guess=chosen??null;
 // A saved round may have a guess or paid bet between two matching years.
 if(!cards&&!g.reveal&&g.guess!=null){
  if(!isSlot(line,g.guess))g.guess=null;
  g.bets=g.bets.filter(b=>{
   if(g.guess!=null&&isSlot(line,b.slot))return true;
   if(b.paid)g.tokens[b.team]++;
   return false;
  });
 }
 chosen=g.guess;
 save('game',g);
 const title=cards?'Só cartas':g.lines.length===1?'Sua vez':'<small>Agora joga</small>'+name(g.turn);
 const info=cards?'Carta '+(g.total-g.deck.length)+' de '+g.total:line.length+' / '+g.target+' cartas';
 const player=g.reveal?'':'<div id="roundOutput">'+controls(s)+'</div>';
 const answer='<div class="answer"><div class="tag">'+resultText()+'</div><strong>'+s.year+'</strong><h2>'+h(s.title)+'</h2><p>'+h(s.artist)+'</p></div>';
 const hint=!g.reveal?(g.bets.length?'Posição definida. Confira as apostas.':'Arraste a carta ou toque no intervalo.'):owner()===g.turn?'A carta entrou na sua coleção.':owner()<0?'A posição correta aparece em destaque.':name(owner())+' ficou com a carta. Veja a coleção no placar.';
 page('round','<div class="row top"><h2>'+title+'</h2>'+btn('score',info,'small')+'</div><div class="table '+(cards?'single':g.lines.length>1?'multi':'')+'">'+
 (g.lines.length>1?'<aside class="liveScores" aria-label="Placar das equipes" aria-live="polite">'+liveScores()+'</aside>':'')+'<section class="player">'+(g.reveal?answer:player)+roundActions()+'</section>'+
 (cards?'':'<section class="timeline"><div class="row"><h2>Linha do tempo</h2>'+btn('score','Placar','small')+'</div><p>'+hint+'</p><div id="line"></div><div id="confirm"></div></section>')+'</div>');
 if(!cards)timeline();
 if(!g.reveal)autoListen();
}
function tile(a,c=''){
 return '<div class="tile '+c+'"><strong>'+a.year+'</strong><div><b>'+h(a.title)+'</b><small>'+h(a.artist)+'</small></div></div>';
}
function timeline(){
 const g=game,line=g.lines[g.turn],s=get(g.card),html=[];
 let shown=false;
 for(let i=0;i<=line.length;i++){
  if(!g.reveal&&isSlot(line,i)){
   const bet=g.bets.find(b=>b.slot===i);
   const label=bet?icon('coin')+name(bet.team)+' · ':icon(chosen===i?'check':'plus');
   html.push(btn('slot:'+i,label+slotLabel(line,i),'slot '+(bet?'bet':chosen===i?'active':''),'aria-pressed="'+(chosen===i)+'"'+(g.bets.length?' disabled':'')));
  }else if(g.reveal&&!shown&&!line.includes(s.id)&&valid(line,i,s.year)){
   html.push(tile(s,'miss'));shown=true;
  }
  if(i<line.length)html.push(tile(get(line[i]),line[i]===s.id?'win':''));
 }
 const lineBox=$('#line'),offset=lineBox.scrollTop;
 lineBox.innerHTML=html.join('');
 lineBox.scrollTop=offset;
 if(!g.reveal){
  $('#roundOutput').classList.toggle('movable',!g.bets.length);
  $('.dragHint').hidden=!!g.bets.length;
  $('.timeline>p').textContent=g.bets.length?'Posição definida. Confira as apostas.':'Arraste a carta ou toque no intervalo.';
  const challengeButton=usesChips()&&g.lines.length>1&&chosen!=null?
   btn('challenge',icon('coin')+(g.bets.length?' Apostas · '+g.bets.length:' Contestar · 1 ficha'),'outline full'):'';
  $('#confirm').innerHTML=challengeButton+btn('reveal',(g.bets.length?'Revelar resultado':'Confirmar posição')+icon('check'),'primary full',chosen==null?'disabled':'');
 }
 keepPositionVisible();
}
function keepPositionVisible(){
 const box=$('#line'),marked=box?.querySelector('.active,.miss,.win');
 if(!marked||box.scrollHeight<=box.clientHeight)return;
 const outer=box.getBoundingClientRect(),item=marked.getBoundingClientRect();
 if(item.top<outer.top||item.bottom>outer.bottom)
  box.scrollTop+=item.top-outer.top-(box.clientHeight-item.height)/2;
}
window.addEventListener('resize',()=>{
 if(screen==='round')requestAnimationFrame(keepPositionVisible);
});
function next(){
 if(!game.reveal)return;
 if(won()||!game.deck.length){finish();return}
 if(game.lines.length)game.turn=nextTurn();
 draw();
}
function nextTurn(){
 return chipMode==='table'&&game.lines[game.nextTeam]?game.nextTeam:(game.turn+1)%game.lines.length;
}
function score(){
 const rows=game.lines.map((line,i)=>'<details class="teamLine"><summary><span>'+teamDot(i)+name(i)+'</span>'+balance(i)+'<b>'+line.length+' / '+game.target+'</b></summary>'+
 line.map(id=>tile(get(id),game.reveal&&id===game.card?'win':'')).join('')+'</details>').join('');
 const turnPicker=chipMode==='table'&&game.lines.length>1&&!won()&&game.deck.length?
  '<label>Próxima vez<select id="nextTeam">'+game.lines.map((line,i)=>'<option value="'+i+'" '+(nextTurn()===i?'selected':'')+'>'+name(i)+'</option>').join('')+'</select></label>':'';
 dialog('Placar',rows+(!tracked()&&usesChips()?btn('tally',icon('coin')+' Ajustar fichas','text full'):'')+turnPicker+'<p>Restam '+game.deck.length+' cartas para sortear.</p>'+btn('home','Salvar e voltar ao início','outline full')+btn('end','Encerrar agora','text full'));
}
// A revealed card stays editable until the next draw, even if a team buys another card.
function recordReveal(){
 const g=game;
 g.events.push({id:g.card,turn:g.turn,kind:g.mode==='cards'?'shown':g.manual?'manual':g.hit?'hit':'miss',
  bets:g.bets.map(b=>b.team),recipient:owner(),override:!!g.override,bonus:!!g.bonus});
}
function reviseReveal(){
 const e=game.events.find(item=>item.id===game.card);
 if(e){e.recipient=owner();e.override=game.override;e.bonus=game.bonus}
}
const isGuess=e=>e.kind==='hit'||e.kind==='miss';
const isSteal=e=>e.kind==='miss'&&!e.override&&e.recipient>=0&&e.bets.includes(e.recipient);
const recapSong=id=>get(id)||game.archived?.[id];
const rate=(n,total)=>total?Math.round(n*100/total)+'%':'—';
function matchStats(){
 const rows=game.lines.map((line,i)=>({i,cards:line.length,hits:0,attempts:0,run:0,streak:0,bets:0,steals:0,buys:0,skips:0,bonuses:0,assigned:0}));
 const eras=new Map();
 let hits=0,attempts=0,skips=0,buys=0,reveals=0;
 for(const e of game.events){
  const row=rows[e.turn];
  if(e.kind==='skip'){skips++;if(row)row.skips++;continue}
  if(e.kind==='buy'){buys++;row.buys++;continue}
  reveals++;
  const song=recapSong(e.id);
  const decade=song&&Math.floor(song.year/10)*10;
  const era=eras.get(decade)||{count:0,hits:0,attempts:0};
  if(decade)eras.set(decade,era);
  era.count++;
  if(!row)continue;
  if(isGuess(e)){
   attempts++;row.attempts++;era.attempts++;
   if(e.kind==='hit'){
    hits++;era.hits++;row.hits++;row.run++;
    row.streak=Math.max(row.streak,row.run);
   }else row.run=0;
  }
  for(const team of e.bets)rows[team].bets++;
  if(isSteal(e))rows[e.recipient].steals++;
  if(e.override&&e.recipient>=0)rows[e.recipient].assigned++;
  if(e.bonus)row.bonuses++;
 }
 rows.sort((a,b)=>b.cards-a.cards);
 const leaders=rows.filter(r=>r.cards===rows[0].cards);
 return {rows,leaders,eras,hits,attempts,skips,buys,reveals};
}
function elapsedLabel(){
 if(!game.startedAt)return '';
 const s=Math.max(0,Math.floor((game.finishedAt-game.startedAt)/1000));
 return s<60?s+' s':s<3600?Math.floor(s/60)+' min':Math.floor(s/3600)+' h '+Math.floor(s/60)%60+' min';
}
function recapMetrics(items){
 return items.map(([n,label])=>'<div><b>'+n+'</b><span>'+label+'</span></div>').join('');
}
function recapTrack(id,caption=''){
 const song=recapSong(id);
 if(!song)return '';
 const info='<strong>'+h(song.year)+'</strong><span><b>'+h(song.title)+'</b><small>'+h(song.artist)+'</small></span>'+caption;
 return get(id)?btn('detail:'+h(id),info+icon('next'),'recapSong'):'<div class="recapSong">'+info+'</div>';
}
function finalStandings(rows){
 const teams=rows.length>1;
 return '<section class="recapBox results"><div class="recapTitle"><h3>Placar final</h3><small>Meta · '+game.target+' cartas</small></div>'+
 '<div class="rankGrid rankHead"><span>'+(teams?'Equipe':'Jogador')+'</span><span>Cartas</span><span>Fichas</span><span>Acertos</span></div>'+
 rows.map(r=>{
  const i=r.i,rank=rows.findIndex(x=>x.cards===r.cards)+1;
  const metrics=[[r.hits,'Acertos'],[r.attempts-r.hits,'Erros'],[r.streak,'Melhor sequência'],[r.skips,'Pulos'],[r.buys,'Compras'],[r.bonuses,'Bônus registrados']];
  if(teams)metrics.push([r.bets,'Contestações'],[r.steals,'Roubos'],[r.assigned,'Recebidas da mesa']);
  return '<details class="finalTeam" style="--team:'+teamColor(i)+'"><summary class="rankGrid">'+
   '<span class="rankName"><b>'+(teams?rank+'º':'')+'</b><span>'+name(i)+'<i><i style="width:'+Math.min(100,r.cards*100/game.target)+'%"></i></i></span></span>'+
   '<b>'+r.cards+'</b><b>'+game.tokens[i]+'</b><span class="accuracy">'+rate(r.hits,r.attempts)+'<small>'+(r.attempts?r.hits+' de '+r.attempts:'')+'</small></span>'+icon('next')+'</summary>'+
   '<div class="teamBreakdown">'+recapMetrics(metrics)+'</div><h4>Linha do tempo</h4>'+
   game.lines[i].map(id=>recapTrack(id)).join('')+'</details>';
 }).join('')+'<small class="recapNote">Toque '+(teams?'na equipe':'no placar')+' para ver os detalhes. A taxa de acertos considera só os palpites de posição.</small></section>';
}
function recapDecades(report){
 const guesses=report.attempts>0;
 const list=[...report.eras].sort((a,b)=>a[0]-b[0]).filter(([,v])=>!guesses||v.attempts);
 if(!list.length)return '';
 const max=Math.max(...list.map(([,v])=>guesses?v.attempts:v.count));
 return '<section class="recapBox eras"><div class="recapTitle"><h3>'+(guesses?'Acertos':'Músicas')+' por década</h3></div>'+
 (guesses?'<div class="eraKey"><span>Acertos</span><span>Erros</span></div>':'')+
 list.map(([decade,v])=>{
  const n=guesses?v.attempts:v.count;
  return '<div class="eraRow"><b>'+decade+'</b><div class="eraTrack"><i style="width:'+100*n/max+'%"><i style="width:'+(guesses?100*v.hits/n:100)+'%"></i></i></div><span>'+(guesses?v.hits+' de ':'')+n+'</span></div>';
 }).join('')+'</section>';
}
function recapHistory(filter='all'){
 const events=game.events.filter(e=>filter==='all'||e.kind===filter||(filter==='steal'&&isSteal(e)));
 const labels={skip:'Pulou',buy:'Comprou',shown:'Revelada',manual:'Decisão da mesa',hit:'Acertou',miss:'Errou'};
 $('#recapTracks').innerHTML=events.map(e=>{
  let caption=(game.lines.length?name(e.turn)+' · ':'')+labels[e.kind];
  if(e.override)caption+=e.recipient<0?' · Descartada':' · Carta para '+name(e.recipient);
  else if(isSteal(e))caption+=' · '+name(e.recipient)+' levou a carta';
  if(e.bets?.length)caption+=' · '+e.bets.length+(e.bets.length===1?' contestação':' contestações');
  if(e.bonus)caption+=' · Bônus +1';
  return recapTrack(e.id,'<span class="eventLabel '+e.kind+'">'+caption+'</span>');
 }).join('');
}
function showOverview(){
 const g=game,r=matchStats(),{rows,leaders}=r;
 const solo=rows.length===1,cards=!rows.length,tie=leaders.length>1;
 const namedWinner=!solo&&!cards&&!tie&&g.teams[leaders[0].i].label.trim();
 const title=cards?(g.endedEarly?'Fim da sessão':'Fim do baralho'):tie?'Empate!':solo?(won()?'Você venceu!':'Fim de partida'):name(leaders[0].i)+(namedWinner?'':' venceu!');
 const accent=leaders.length===1?teamColor(leaders[0].i):'#ffdb69';
 const subtitle=cards?'Só cartas':won()?'Meta atingida':g.endedEarly?'Encerrada pela mesa':'Fim do baralho';
 const facts=[[r.reveals,'Reveladas'],...(cards?[]:[[rate(r.hits,r.attempts),'Acertos']]),[r.skips,'Puladas']];
 if(g.startedAt)facts.push([elapsedLabel(),'Duração']);
 const kinds=[['all','Todas'],['hit','Acertos'],['miss','Erros'],['steal','Roubos'],['manual','Mesa'],['buy','Compras'],['skip','Pulos'],['shown','Reveladas']];
 const filters=kinds.filter(([key])=>key==='all'||g.events.some(e=>e.kind===key||(key==='steal'&&isSteal(e))));
 page('finish','<div class="recap" style="--winner:'+accent+'">'+
  '<section class="resultHero"><div><div class="tag"><i></i>Resumo da partida</div><h2>'+title+'</h2><p>'+
  (namedWinner?'1º lugar · '+leaders[0].cards+(leaders[0].cards===1?' carta':' cartas')+' · ':'')+subtitle+
  (tie?' · '+leaders.map(t=>name(t.i)).join(' e '):'')+'</p></div>'+art+'</section>'+
  (g.partial?'<p class="recapNote">Esta partida começou antes da atualização. O placar é completo. As estatísticas e o histórico incluem apenas as jogadas registradas a partir da atualização.</p>':'')+
  '<div class="recapMetrics">'+recapMetrics(facts)+'</div>'+
  '<div class="recapGrid '+(cards?'cardsOnly':'')+'">'+(cards?'':finalStandings(rows))+recapDecades(r)+'</div>'+
  '<div class="replayActions">'+btn('again',icon('play')+' Jogar de novo','primary')+btn('home','Início','outline')+'</div>'+
  (g.events.length?'<section class="recapBox trackLog"><div class="recapTitle"><h3>Histórico da partida</h3>'+
   (filters.length>2?'<select id="recapFilter" aria-label="Filtrar histórico">'+filters.map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select>':'')+
   '</div><div id="recapTracks"></div></section>':'')+'</div>');
 if(g.events.length)recapHistory();
}
function finish(early=false){
 if(game.done)return;
 game.done=true;game.endedEarly=early;game.finishedAt=Date.now();
 // Keep personal song titles in the result even if their cards are later deleted.
 const ids=new Set([...game.lines.flat(),...game.events.map(e=>e.id)]);
 const archived=Object.fromEntries(custom.filter(s=>ids.has(s.id)).map(({id,title,artist,year})=>[id,{title,artist,year}]));
 const {lines,teams,tokens,target,events,mode,startedAt,finishedAt,partial,endedEarly}=game;
 save('lastResult',{lines,teams,tokens,target,events,mode,startedAt,finishedAt,partial,endedEarly,archived,done:true});
 save('game',null);
 showOverview();celebrate();
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<36;i++){
 const c=document.createElement('i');c.className='confetti';c.style.cssText='left:'+Math.random()*100+'%;background:'+['#f9da63','#ff6845','#b19cfc','#60dfb3'][i%4]+';animation-delay:'+Math.random()*.4+'s';document.body.append(c);setTimeout(()=>c.remove(),2400)
 }
}
function openQR(index=0){
 const links=urls(get(game.card),game.seed),[label,url]=links[index];
 dialog('QR do DJ','<div class="qrbox" id="code">'+qrImage(url)+'</div><p class="center">No outro celular, abra Modo DJ, leia o código e vire a tela para baixo.</p>'+
 btn('pinQR','Mostrar QR em todas as cartas','primary full')+
 '<details '+(index?'open':'')+'><summary>Usar a câmera comum</summary>'+
 (links.length>1?'<div class="segments services">'+links.map(([t],i)=>btn('service:'+i,t,i===index?'selected':'')).join('')+'</div>':'')+
 '<div class="links">'+link(label,url)+'</div></details>');
}
function setTableDJ(on){
 save('tableDJ',on);
 if(screen==='round'&&!game.reveal){
  stop();const playerSection=$('.player');
  playerSection.classList.remove('listening','spinning');
  $('#roundOutput').innerHTML=controls(get(game.card));
  if($('.dragHint'))$('.dragHint').hidden=!!game.bets.length;
  if(!on)autoListen();
 }
}
let db,ctx,player,job=0,prepared;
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
function stop(){
 job++;detachFlip();prepared=null;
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
 const id=game.card,token=job,local=prepared;
 if(!local)return;
 const buffer=await local;if(job!==token||id!==game.card||game.reveal||document.hidden||modal.open)return;
 if(!buffer||ctx.state!=='running'){notice('Não consegui tocar o arquivo. Tente Ouvir agora ou use outro formato.');return}
 player=ctx.createBufferSource();player.buffer=buffer;player.connect(ctx.destination);
 player.onended=()=>{player=null;resetPlay()};player.start(0,startPoint(buffer.duration,game.seed,CLIP),Math.min(CLIP,buffer.duration));
 $('.player')?.classList.add('spinning');
 const el=$('[data-go="play"]');if(el){el.innerHTML=icon('stop')+' Parar';el.dataset.go='pause'}
}
function down(e){
 return Number.isFinite(e.beta)&&Number.isFinite(e.gamma)&&Math.cos(e.beta*Math.PI/180)*Math.cos(e.gamma*Math.PI/180)<-.78;
}
function playLocal(){
 stop();resetPlay();
 try{prepared=prepare(game.card)}catch{notice('O navegador não aceita este áudio.');return}
 if(prepared){consumed();trigger()}
}
modal.addEventListener('close',()=>{
 if(modal.open)return;
 if(modal.contains(statusBox)){statusBox.textContent='';document.body.append(statusBox)}
 if(refreshMode){
  refreshMode=false;
  if(screen==='round')round();
 }
});
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function stats(){
 const decades={};
 for(const s of base){const k=s.year<1950?'Até 1949':Math.floor(s.year/10)*10+'–'+(Math.floor(s.year/10)*10+9);decades[k]=(decades[k]||0)+1}
 return Object.entries(decades).map(([d,n])=>'<div class="stat"><span>'+d+'</span><div><i style="width:'+n/52*100+'%"></i></div><b>'+n+'</b></div>').join('');
}
function library(){
 page('library','<div class="row"><h2>Acervo</h2>'+btn('add',icon('plus')+' Nova carta','primary small')+'</div><p>323 brasileiras, 323 internacionais e uma gravação extra de DVD. Suas cartas e seus áudios ficam só neste navegador.</p><details><summary>Cartas por época em cada baralho</summary><div id="stats">'+stats()+'</div></details>'+
 '<div class="segments tabs">'+[['all','Todas'],['br','Brasil'],['world','Internacionais'],['mine','Minhas cartas'],['local','Meus áudios']].map(([v,l])=>btn('tab:'+v,l,tab===v?'selected':'')).join('')+'</div>'+
 '<input type="search" id="search" placeholder="Buscar por música, artista ou ano" aria-label="Buscar no acervo" value="'+h(query)+'">'+
 '<div class="row"><span id="total"></span>'+btn('batch',icon('music')+' Vincular áudios','text')+'</div><div id="list"></div>'+
 '<p>Referência externa • '+link('Playlist HITSTER Brasil','https://open.spotify.com/playlist/4gW0C5yxuyq5ZbFqjpIg8S')+'</p><p>Seleção independente. Pode haver músicas em comum com o baralho físico.</p>');
 results();
}
function results(){
 const items=all().filter(s=>(tab==='all'||(tab==='br'?base.includes(s):tab==='world'?world.includes(s):tab==='mine'?custom.includes(s):files.has(s.id)))&&norm(s.title+' '+s.artist+' '+s.year).includes(norm(query))).sort((a,b)=>b.year-a.year);
 $('#total').textContent=items.length+' carta'+(items.length===1?'':'s');
 $('#list').innerHTML=items.map(s=>btn('detail:'+s.id,'<strong>'+s.year+'</strong><div><b>'+h(s.title)+'</b><small>'+h(s.artist)+'</small></div>'+(files.has(s.id)?icon('music'):icon('next')),'tile')).join('')||'<p>Nenhuma carta aqui. Busque outro termo ou adicione uma carta.</p>';
}
function chartLink(chart){
 if(!chart)return '';
 if(chart==='sp')return link('Spotify Brasil · histórico','https://kworb.net/spotify/country/br_daily_totals.html');
 return link('Mais Tocadas · '+(chart==='flashback'?'Flashback':chart),'https://maistocadas.mus.br/'+chart+'/');
}
function detail(id){
 const s=get(id);if(!s)return;
 dialog('Gravação',(isDVD(s)?'<p class="warning">Gravação de DVD. Disponível na seleção inicial.</p>':'')+'<h3>'+s.year+' • '+h(s.title)+'</h3><p>'+h(s.artist)+'</p>'+(s.album?'<p>Disco no YouTube Music<br><b>'+h(s.ytAlbum||s.album)+'</b><br>Disco na Deezer<br><b>'+h(s.album)+'</b><br>ISRC '+h(s.isrc)+'</p>':'')+
 '<div class="links">'+chartLink(s.chart)+(qrOnly?'':urls(s).map(v=>link(...v)).join(''))+'</div>'+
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
 if(host==='open.spotify.com'&&/^\/(intl-[a-z]+\/)?track\/[A-Za-z0-9]{22}\/?$/.test(path))return 'https://open.spotify.com/track/'+path.split('/track/')[1].slice(0,22);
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
 if(el.id==='recapFilter'&&screen==='finish')recapHistory(el.value);
 if(el.id==='nextTeam'&&chipMode==='table'&&game?.lines[+el.value]){
  game.nextTeam=+el.value;save('game',game);
 }
 if(el.id==='chipMode'&&Object.hasOwn(chipModes,el.value)){
  chipMode=el.value;save('chipMode',chipMode);
  if(!draft&&game&&!game.done){game.nextTeam=null;save('game',game)}
  $('#chipLabel').textContent=chipModes[chipMode];
  $('#chipNote').textContent=chipNotes[chipMode];
  refreshMode=screen==='round'&&game.mode==='play';
 }
 if(el.id==='tableDJ'){
  $('#ownPlayer').hidden=el.checked;
  setTableDJ(el.checked);
 }
 if(el.id==='autoFlip'){
  save('autoFlip',el.checked);
  if(el.checked&&!draft){grant=null;requestMotion()}
  if(screen==='round'&&!game.reveal&&!game.flipDone){
   flipStatus('Que ano é esse?',guideText());
   autoListen();
  }
 }
 if(el.id==='flipService'){
  save('flipService',el.value);
  const button=$('.media a.primary');
  if(button)button.outerHTML=playerButton(get(game.card));
 }
 if(['djService','djTrigger','djAndroid'].includes(el.id)){
  save(el.id,el.value);
  if(!draft&&el.id==='djTrigger'&&el.value==='flip'){grant=null;requestMotion()}
  if(screen==='dj'){
   $('#djPlayer').textContent=read('djService',services[0]);
   $('#djHint').textContent=djHint();
   if(djCard)djResult(djCard);
  }
 }
 if(draft&&draftKeys.has(el.id))setupSummary();
 if(el.id==='photo')readPhoto(el.files[0]);
 if(el.id==='period'||el.id==='source'){
  if(el.id==='period')period=el.value;else source=el.value;
  $('#quantities').innerHTML=quantities();saveRules();
 }
 if(el.dataset.qty)changeCount(el.dataset.qty,el.value);
 if(el.id==='attach'&&el.files.length){
 if(/\b(ao vivo|live|en vivo|remix|acustico|unplugged)\b/.test(norm(el.files[0].name))){notice('Escolha a gravação original de estúdio.');el.value='';return}
 try{await attach(el.dataset.id,el.files[0]);results();detail(el.dataset.id);notice('Áudio vinculado.')}catch{notice('Não foi possível salvar. Confira o espaço disponível.')}
 }
 if(el.id==='bulk'&&el.files.length)bulk(el.files);
});
document.addEventListener('input',e=>{
 if(e.target.hasAttribute('data-team'))editTeam(e.target,+e.target.dataset.team,e.target.value);
 if(e.target.dataset.qty&&e.target.value!=='')changeCount(e.target.dataset.qty,e.target.value);
 if(e.target.id==='search'){query=e.target.value;results()}});
document.addEventListener('click',async e=>{
 if(e.target.id==='photo')prepareDJ();
 const el=e.target.closest('[data-go]');if(!el||el.disabled||!allowed())return;
 const [action,arg,slot]=el.dataset.go.split(':');
 switch(action){
 case 'close':modal.close();break;
 case 'settings':settings();break;
 case 'decks':deckDialog();break;
 case 'qty':changeCount(arg,slot==='0'?0:slot);break;
 case 'installation':
  if(modal.open)modal.close();
  stopCamera();stop();window.scrollTo(0,0);onboarding();break;
 case 'home':home();break;
 case 'library':query='';tab='all';library();break;
 case 'tab':tab=arg;query='';library();break;
 case 'help':if($('#lens'))djHome();help();break;
 case 'new':setup();break;
 case 'begin':if(screen==='setup')begin('play');break;
 case 'cards':begin('cards');break;
 case 'again':if(game.mode==='play')setup();else begin('cards');break;
 case 'resume':chosen=null;round();break;
 case 'num':
 case 'target':
  if(action==='num'){
   num=+arg;
   const box=el.closest('.rules').querySelector('.teamEditor');
   const expanded=box.open;
   box.outerHTML=teamEditor();
   el.closest('.rules').querySelector('.teamEditor').open=expanded;
  }else target=+arg;
  for(const b of el.parentElement.children){
   b.classList.toggle('selected',b===el);
   b.setAttribute('aria-pressed',String(b===el));
  }
  saveRules();break;
 case 'start':start(arg);break;
 case 'palette':editTeam(el,+arg,'toggle');break;
 case 'paint':editTeam(el,+arg,+slot);break;
 case 'tally':tally();break;
 case 'minus':case 'plus':adjustTokens(+arg,action==='plus'?1:-1,el);break;
 case 'score':score();break;
 case 'end':finish(true);break;
 case 'lastResult':{
  const last=read('lastResult',null);
  if(!game&&last?.done){game=last;showOverview()}
  break;
 }
 case 'slot':selectSlot(+arg);break;
 case 'skip':skip();break;
 case 'chips':chipMenu();break;
 case 'assign':chooseOwner();break;
 case 'give':give(+arg);break;
 case 'judge':reveal(true);break;
 case 'bonus':awardBonus();break;
 case 'challenge':challenge();break;
 case 'challenger':challengeSlots(+arg);break;
 case 'stake':stake(+arg,+slot);break;
 case 'withdraw':withdraw(+arg);break;
 case 'buy':buyTeams();break;
 case 'purchase':purchase(+arg);break;
 case 'next':next();break;
 case 'reveal':reveal();break;
 case 'qr':openQR();break;
 case 'pinQR':modal.close();setTableDJ(true);break;


 case 'dj':djHome();break;
 case 'scan':scan();break;
 case 'scanExit':djHome();break;
 case 'service':openQR(+arg);break;
 case 'play':playLocal();break;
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
  djHome();djUsed=true;djResult(card);return true;
 }
 if(pending.screen!=='round'||!game||game.done||game.reveal||game.card!==pending.id||game.seed!==pending.seed||!get(game.card))return false;
 chosen=pending.slot;round();return true;
}
function enterGame(){
 if(!allowed()||(qrOnly&&['#dj','#atalho'].includes(location.hash))){onboarding();return}
 if(shortcutOn()&&restoreReturn())return;
 if(nativeDJ||location.hash==='#dj')djHome();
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
if(!nativeDJ&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>notice('Sem acesso offline. Tente abrir de novo com internet.'));
enterGame();

if(!nativeDJ)connect().then(()=>storeFiles('getAllKeys')).then(ids=>{files=new Set(ids);if(screen==='library')results();if(screen==='setup'&&source==='local'){$('#quantities').innerHTML=quantities();available()}}).catch(()=>notice('Armazenamento local de áudio indisponível.'));
