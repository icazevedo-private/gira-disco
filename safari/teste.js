'use strict';
(()=>{
 const el=id=>document.getElementById(id),go=el('go'),alt=el('alt'),holder=el('holder'),bar=document.querySelector('progress');
 const seconds=15, video='doN4t5NKW-k';
 const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 let api,current,up=false,hold;
 function show(title,guide){el('heading').textContent=title;el('guide').textContent=guide}
 function button(node,label,action){
  node.hidden=!label;node.disabled=false;node.textContent=label;node.onclick=action;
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
 function clear(r){
  resetTilt();clearInterval(r.watch);clearTimeout(r.timeout);clearTimeout(r.pause);
 }
 function close(r,title,guide){
  if(current!==r)return;
  current=null;clear(r);window.removeEventListener('deviceorientation',tilt);
  try{r.player?.destroy()}catch{}
  holder.replaceChildren();holder.hidden=true;el('art').hidden=false;el('range').hidden=true;
  show(title,guide);idle();
 }
 function error(r,code){
  const msg=[101,150].includes(code)?'Este vídeo não permite reprodução incorporada.':
   code===153?'Abra o link diretamente no Safari.':'Confira sua conexão e tente novamente.';
  close(r,'Falha no player',msg+(code?' (Erro '+code+')':''));
 }
 function idle(){
  button(go,'Ativar movimento',()=>setup(true));
  button(alt,'Testar sem virar',()=>setup(false));
 }
 function tilt({beta,gamma}){
  const r=current;
  if(!r||r.phase!=='ready'||document.hidden||!Number.isFinite(beta)||!Number.isFinite(gamma))return;
  const z=Math.cos(beta*Math.PI/180)*Math.cos(gamma*Math.PI/180);
  if(z>-.78){
   clearTimeout(hold);hold=null;if(z>-.2)up=true;
  }else if(up&&hold==null){
   hold=setTimeout(()=>{if(r===current&&r.phase==='ready'&&up&&!document.hidden)start(r,true)},380);
  }
 }
 function nextPoint(last){
  // Use the narrated section of this 25-minute NASA tour.
  const p=30+Math.floor(Math.random()*1380);
  return p===last?p+1:p;
 }
 function visible(){
  const b=holder.getBoundingClientRect();
  return !document.hidden&&b.height>0&&Math.min(innerHeight,b.bottom)-Math.max(0,b.top)>b.height*.5;
 }
 function cancelButton(r){
  button(alt,'Encerrar teste',()=>close(r,'Teste encerrado','O vídeo foi fechado.'));
 }
 async function setup(motion){
  if(current)return;
  const r=current={phase:'setup',motion,from:nextPoint(),round:0};
  go.disabled=alt.disabled=true;
  if(motion){
   try{
    const sensor=window.DeviceOrientationEvent;
    if(!sensor||!window.isSecureContext)throw Error('sensor');
    if(sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error('permission');
   }catch(e){
    close(r,e.message==='permission'?'Movimento bloqueado':'Sensor indisponível','Você pode testar o player sem virar o celular.');return;
   }
   if(current!==r)return;
   window.addEventListener('deviceorientation',tilt);
  }
  show('Abrindo o YouTube','Aguarde o botão de play aparecer no vídeo.');
  button(go,'',null);cancelButton(r);
  try{
   const YT=await loadAPI();if(r!==current)return;
   const target=document.createElement('div');holder.replaceChildren(target);
   el('art').hidden=true;holder.hidden=false;
   holder.scrollIntoView({block:'center',behavior:'instant'});
   r.timeout=setTimeout(()=>error(r),20000);
   r.player=new YT.Player(target,{
    width:'100%',height:'100%',videoId:video,
    playerVars:{origin:location.origin,playsinline:1,controls:1,start:r.from,autoplay:0},
    events:{
     onReady:()=>{
      if(current!==r||r.phase!=='setup')return;
      clearTimeout(r.timeout);r.phase='prime';
      if(r.motion)show('Toque no play do YouTube','Toque diretamente no vídeo, com o som ligado. Ele vai tocar por um instante e pausar sozinho. Depois, vire o celular.');
      else show('Toque no play do YouTube','O vídeo vai tocar por 15 segundos a partir de um ponto aleatório.');
     },
     onAutoplayBlocked:()=>blocked(r),
     onStateChange:e=>state(r,e.data),
     onError:e=>error(r,e.data)
    }
   });
  }catch{error(r)}
 }
 function ready(r,completed){
  clear(r);r.phase='ready';
  const summary=completed?(r.flipped?'Ao virar':'Com toque')+' • '+format(r.from)+' a '+format(r.to)+'. ':'';
  if(completed){bar.value=seconds;r.round++}
  show(completed?'Fim do trecho':'Som liberado',summary+(r.motion?'Com a tela voltada para você, vire o celular para baixo.':'Escolha outro trecho para testar.'));
  button(go,r.motion?'Tocar sem virar':'Tocar outro trecho',()=>start(r,false));cancelButton(r);
 }
 function blocked(r){
  if(current!==r||r.phase!=='starting')return;
  clearTimeout(r.timeout);r.flipped=false;r.phase='blocked';
  show('O vídeo não iniciou','Toque diretamente no play do YouTube. O trecho termina sozinho.');
  button(go,'',null);cancelButton(r);
 }
 function range(r){
  el('range').hidden=false;el('start').textContent=format(r.from);el('end').textContent=format(r.to);bar.value=0;
 }
 function start(r,flipped){
  if(current!==r||r.phase!=='ready'||document.hidden)return;
  resetTilt();
  holder.scrollIntoView({block:'center',behavior:'instant'});
  if(flipped&&!visible()){show('Deixe o player à vista','Role até o vídeo e vire a tela de novo.');return}
  r.flipped=flipped;r.phase='starting';
  if(r.round){
   r.from=nextPoint(r.from);
   r.player.seekTo(r.from,true);
  }else r.from=r.player.getCurrentTime()||r.from;
  r.to=r.from+seconds;range(r);
  show('Iniciando o trecho','Mantenha o Safari aberto.');button(go,'',null);
  r.timeout=setTimeout(()=>blocked(r),7000);
  r.player.playVideo();
 }
 function stop(r,finished){
  if(r!==current||r.phase==='stopping')return;
  clear(r);r.phase='stopping';r.completed=finished;
  r.timeout=setTimeout(()=>close(r,'Vídeo fechado','Não foi possível confirmar a pausa.'),2200);
  r.player.pauseVideo();
 }
 function state(r,code){
  if(current!==r)return;
  if(code===2&&r.phase==='stopping'){ready(r,r.completed);return}
  if(code===0){close(r,'Fim do vídeo','Ative o movimento para testar novamente.');return}
  if(code===2&&r.phase==='playing'){
   clearInterval(r.watch);r.phase='paused';show('Trecho pausado','Toque no play do YouTube para continuar.');return;
  }
  if(code!==1||r.phase==='stopping')return;
  if(document.hidden){close(r,'Teste interrompido','Mantenha o Safari aberto.');return}
  if(r.phase==='setup'||r.phase==='prime'){
   clearTimeout(r.timeout);
   if(r.motion){
    r.phase='priming';show('Preparando o som','Aguarde a pausa automática.');
    r.pause=setTimeout(()=>{if(current===r&&r.phase==='priming')stop(r,false)},320);
    return;
   }
  }
  if(r.phase==='playing'||r.phase==='priming')return;
  clear(r);
  if(r.phase!=='paused'){
   if(r.phase!=='starting')r.flipped=false;
   const position=r.player.getCurrentTime();
   if(position>0)r.from=position;
   r.to=r.from+seconds;range(r);
  }
  r.phase='playing';
  show('Tocando no Safari','O vídeo vai pausar sozinho após 15 segundos.');
  button(go,'Parar trecho',()=>stop(r,false));cancelButton(r);
  r.watch=setInterval(()=>{
   if(r!==current||r.phase!=='playing')return;
   const t=r.player.getCurrentTime();
   if(!Number.isFinite(t))return;
   bar.value=Math.max(0,t-r.from);
   if(t>=r.to)stop(r,true);
  },80);
 }
 function interrupt(){
  resetTilt();
  if(current&&current.phase!=='setup')close(current,'Teste interrompido','Mantenha o Safari aberto durante a reprodução.');
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 window.addEventListener('pagehide',interrupt);
 idle();
})();
