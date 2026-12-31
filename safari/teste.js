'use strict';
(()=>{
 const get=id=>document.getElementById(id);
 const go=get('go'),alt=get('alt'),holder=get('holder'),art=get('art'),bar=document.querySelector('progress');
 const video='doN4t5NKW-k',seconds=15;
 const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 let api,active,armed=false,up=false,hold,sensorTimeout,previous=-1;
 function show(title,guide){
  get('heading').textContent=title;get('guide').textContent=guide;
 }
 function button(el,label,action){
  el.hidden=!label;el.disabled=false;el.textContent=label;el.onclick=action;
 }
 function loadAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(!api)api=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   const failed=()=>{clearTimeout(timeout);script.remove();api=null;reject(Error('API'))};
   const timeout=setTimeout(failed,12000);
   window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve(window.YT)};
   script.src='https://www.youtube.com/iframe_api';script.onerror=failed;document.head.append(script);
  });
  return api;
 }
 function resetTilt(){clearTimeout(hold);hold=null;up=false}
 function idleButtons(){
  document.body.classList.toggle('armed',armed);
  if(armed){
   button(go,'Tocar sem virar',()=>start(false));
   button(alt,'Desativar movimento',disable);
  }else{
   button(go,'Ativar movimento',enable);
   button(alt,'Testar sem virar',()=>start(false));
  }
 }
 function disable(){
  armed=false;resetTilt();clearTimeout(sensorTimeout);
  window.removeEventListener('deviceorientation',tilt);
  show('Vire para ouvir','Ative o movimento ou use o botão para testar o player.');idleButtons();
 }
 function tilt({beta,gamma}){
  if(active||!armed||document.hidden||!Number.isFinite(beta)||!Number.isFinite(gamma))return;
  clearTimeout(sensorTimeout);
  const z=Math.cos(beta*Math.PI/180)*Math.cos(gamma*Math.PI/180);
  if(z>-.78){
   clearTimeout(hold);hold=null;
   if(z>-.2)up=true;
  }else if(up&&hold==null){
   hold=setTimeout(()=>{if(armed&&up&&!active&&!document.hidden)start(true)},380);
  }
 }
 async function enable(){
  go.disabled=true;alt.disabled=true;
  try{
   const sensor=window.DeviceOrientationEvent;
   if(!sensor||!window.isSecureContext)throw Error('sensor');
   if(sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error('permission');
   resetTilt();armed=true;
   window.addEventListener('deviceorientation',tilt);
   show('Vire a tela para baixo','Comece com a tela voltada para você. Ao virar, segure o celular nessa posição até ouvir o trecho.');
   sensorTimeout=setTimeout(()=>{
    if(!active&&armed)show('Aguardando movimento','Mova o celular com a tela para cima. Se o sensor não responder, toque em Tocar sem virar.');
   },4500);
   loadAPI().catch(()=>{});
  }catch(e){
   show(e.message==='permission'?'Movimento bloqueado':'Sensor indisponível','Você ainda pode testar o início aleatório e o corte de 15 segundos sem virar o celular.');
  }
  idleButtons();
 }
 function end(r,title,description,finished=false){
  if(active!==r)return;
  active=null;clearTimeout(r.timeout);clearInterval(r.watch);resetTilt();
  try{r.player?.destroy()}catch{}
  holder.replaceChildren();holder.hidden=true;art.hidden=false;
  if(finished)bar.value=seconds;
  show(title,description+(armed?' Vire a tela para cima e depois para baixo para tentar de novo.':''));
  idleButtons();
  if(!armed)button(alt,'Testar de novo sem virar',()=>start(false));
 }
 function finish(r){
  const kind=r.touch?'Com toque':r.flipped?'Ao virar':'Pelo botão';
  end(r,'Fim do trecho',kind+' • '+format(r.from)+' a '+format(r.to)+'.',true);
 }
 function blocked(r){
  if(active!==r||r.playing)return;
  clearTimeout(r.timeout);r.touch=true;
  show('Toque para ouvir','O vídeo não começou sozinho. Toque em Reproduzir ou no play do YouTube.');
  button(go,'Reproduzir',()=>{
   show('Iniciando o vídeo','Aguardando o YouTube.');
   go.disabled=true;
   clearTimeout(r.timeout);
   r.timeout=setTimeout(()=>error(r),15000);
   r.player.playVideo();
  });
 }
 function state(r,code){
  if(active!==r)return;
  if(code===3&&!r.playing){
   show('Carregando o vídeo','Aguardando o YouTube. Os 15 segundos ainda não começaram.');
   clearTimeout(r.timeout);
   r.timeout=setTimeout(()=>error(r),18000);
  }else if(code===1){
   clearTimeout(r.timeout);r.playing=true;
   show('Tocando no Safari','O player será fechado no fim do trecho.');
   button(go,'Parar trecho',()=>end(r,'Teste interrompido','O vídeo foi fechado.'));
   button(alt,'',null);
   if(!r.watch)r.watch=setInterval(()=>{
    if(active!==r)return;
    const t=r.player.getCurrentTime();
    if(!Number.isFinite(t))return;
    bar.value=Math.max(0,t-r.from);
    if(t>=r.to)finish(r);
   },100);
  }else if(code===0&&r.playing)finish(r);
  else if(code===2&&r.playing){
   if(r.player.getCurrentTime()>=r.to-.2){finish(r);return}
   show('Trecho pausado','Toque no play do YouTube para continuar.');
  }
 }
 function error(r,code){
  const reason=[101,150].includes(code)?'O YouTube não liberou este vídeo para reprodução incorporada.':
   code===153?'O YouTube não identificou a página. Abra o link diretamente no Safari.':
   'Confira a conexão e se o Safari permite carregar o YouTube.';
  end(r,'Falha no player',reason+(code?' (Erro '+code+')':''));
 }
 async function start(flipped){
  if(active||document.hidden)return;
  resetTilt();clearTimeout(sensorTimeout);document.body.classList.remove('armed');
  // Choose within the spoken portion of this 25-minute station tour.
  let from=30+Math.floor(Math.random()*1380);
  if(from===previous)from=from===1409?30:from+1;
  previous=from;
  const r=active={from,to:from+seconds,flipped,playing:false,touch:false};
  get('range').hidden=false;get('start').textContent=format(from);get('end').textContent=format(r.to);bar.value=0;
  show('Preparando o trecho','O tempo começa quando o vídeo tocar.');
  button(go,'',null);button(alt,'Cancelar',()=>end(r,'Teste cancelado','Tente outro trecho quando quiser.'));
  try{
   const YT=await loadAPI();
   if(active!==r)return;
   const target=document.createElement('div');holder.replaceChildren(target);
   art.hidden=true;holder.hidden=false;
   holder.scrollIntoView({block:'center',behavior:'instant'});
   const visible=()=>{
    const box=holder.getBoundingClientRect();
    return !document.hidden&&box.height>0&&Math.min(innerHeight,box.bottom)-Math.max(0,box.top)>box.height*.5;
   };
   r.timeout=setTimeout(()=>error(r),18000);
   r.player=new YT.Player(target,{
    width:'100%',height:'100%',videoId:video,
    playerVars:{origin:location.origin,playsinline:1,controls:1,start:from,end:r.to,autoplay:0},
    events:{
     onReady:({target:player})=>{
      if(active!==r)return;
      clearTimeout(r.timeout);
      if(!visible()){blocked(r);return}
      r.timeout=setTimeout(()=>blocked(r),6500);
      // The iframe is already cued with start and end. Keep that playback session.
      player.playVideo();
     },
     onAutoplayBlocked:()=>blocked(r),
     onStateChange:e=>state(r,e.data),
     onError:e=>error(r,e.data)
    }
   });
  }catch{error(r)}
 }
 function interrupt(){
  resetTilt();
  if(active)end(active,'Teste interrompido','Mantenha esta página aberta durante a reprodução.');
 }
 window.addEventListener('pagehide',interrupt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 idleButtons();
})();
