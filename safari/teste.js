'use strict';
(()=>{
 const el=id=>document.getElementById(id),go=el('go'),alt=el('alt'),holder=el('holder'),bar=document.querySelector('progress');
 const neutral='jNQXAC9IVRw', seconds=15, video='doN4t5NKW-k';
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
 let sound;
 function signal(){
  if(sound?.state!=='running')return;
  const osc=sound.createOscillator(),gain=sound.createGain(),t=sound.currentTime;
  osc.frequency.value=820;osc.connect(gain);gain.connect(sound.destination);
  gain.gain.setValueAtTime(.09,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.22);
  osc.start(t);osc.stop(t+.22);
 }
 function idle(){
  button(go,'Ativar movimento',()=>setup(true));
  button(alt,'Testar só o vídeo neutro',()=>setup(false));
 }
 function tilt({beta,gamma}){
  const r=current;
  if(!r||document.hidden||!Number.isFinite(beta)||!Number.isFinite(gamma))return;
  const z=Math.cos(beta*Math.PI/180)*Math.cos(gamma*Math.PI/180);
  if(r.exposed&&z>-.55){
   // Never leave a loading, paused or blocked answer on a raised screen.
   close(r,'Trecho interrompido','Você levantou o celular. Ative o movimento e aguarde o sinal antes de levantar a tela.');
   return;
  }
  if(r.phase!=='ready')return;
  if(z>-.82){
   clearTimeout(hold);hold=null;if(z>-.2)up=true;
  }else if(up&&hold==null){
   hold=setTimeout(()=>{if(r===current&&r.phase==='ready'&&up&&!document.hidden)start(r)},380);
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
  const r=current={phase:'setup',motion,exposed:false,from:0};
  if(motion)try{
   sound??=new (window.AudioContext||window.webkitAudioContext)();
   sound.resume().catch(()=>{});
  }catch{}
  go.disabled=alt.disabled=true;
  if(motion){
   try{
    const sensor=window.DeviceOrientationEvent;
    if(!sensor||!window.isSecureContext)throw Error('sensor');
    if(sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error('permission');
   }catch(e){
    close(r,e.message==='permission'?'Movimento bloqueado':'Sensor indisponível','Teste o vídeo neutro ou permita o acesso ao movimento no Safari.');return;
   }
   if(current!==r)return;
   window.addEventListener('deviceorientation',tilt);
  }
  show('Testando o som','O vídeo de ajuste é independente do trecho sorteado.');
  button(go,'',null);cancelButton(r);
  try{
   const YT=await loadAPI();if(r!==current)return;
   const target=document.createElement('div');holder.replaceChildren(target);
   el('art').hidden=true;holder.hidden=false;
   holder.scrollIntoView({block:'center',behavior:'instant'});
   r.timeout=setTimeout(()=>error(r),20000);
   r.player=new YT.Player(target,{
    width:'100%',height:'100%',videoId:neutral,
    playerVars:{origin:location.origin,playsinline:1,controls:1,autoplay:visible()?1:0},
    events:{
     onReady:()=>{
      if(current!==r||r.phase!=='setup')return;
      clearTimeout(r.timeout);r.phase='prime';
      r.timeout=setTimeout(()=>promptPlay(r),3800);
     },
     onAutoplayBlocked:()=>blocked(r),
     onStateChange:e=>state(r,e.data),
     onError:e=>error(r,e.data)
    }
   });
  }catch{error(r)}
 }
 function promptPlay(r){
  if(current!==r||!['setup','prime'].includes(r.phase))return;
  clearTimeout(r.timeout);r.phase='prime';
  show('Toque no play do YouTube','Este vídeo é só para liberar o som. Toque diretamente no play dele.');
 }
 function ready(r,message){
  clear(r);r.phase='ready';r.exposed=false;
  el('range').hidden=true;
  show(message||'Vire a tela para baixo','Comece com a tela voltada para você. Vire o celular e aguarde o sinal para levantá-lo.');
  button(go,'',null);cancelButton(r);
 }
 function blocked(r){
  if(current!==r)return;
  if(!r.exposed){promptPlay(r);return}
  if(r.phase==='starting')restore(r,'O Safari bloqueou o início. Tente de novo.');
 }
 function start(r){
  if(current!==r||r.phase!=='ready'||document.hidden||!r.motion)return;
  resetTilt();
  holder.scrollIntoView({block:'center',behavior:'instant'});
  if(!visible()){show('Deixe o player à vista','Role até o vídeo e vire a tela de novo.');return}
  r.exposed=true;r.phase='starting';r.from=nextPoint(r.from);r.to=r.from+seconds;
  show('Carregando o trecho','Mantenha a tela para baixo.');
  r.timeout=setTimeout(()=>{if(current===r)restore(r,'O vídeo demorou para iniciar.')},15000);
  r.player.loadVideoById({videoId:video,startSeconds:r.from,endSeconds:r.to});
 }
 function restore(r,message){
  if(current!==r||r.phase==='returning')return;
  clear(r);r.phase='returning';r.message=message;
  el('range').hidden=true;
  // Keep guarding the screen until YouTube confirms that the neutral video is cued.
  r.timeout=setTimeout(()=>{
   close(r,'Player fechado','Ative o movimento para tentar novamente.');signal();
  },3500);
  r.player.cueVideoById({videoId:neutral,startSeconds:0});
 }
 function state(r,code){
  if(current!==r)return;
  if(r.phase==='returning'){
   if(code===5){
    try{
     if(new URL(r.player.getVideoUrl()).searchParams.get('v')!==neutral)return;
    }catch{return}
    clearTimeout(r.timeout);
    r.timeout=setTimeout(()=>{
     if(current!==r)return;
     ready(r,r.message);signal();
    },320);
   }
   return;
  }
  if(code===0){
   if(r.exposed)restore(r,'Fim do trecho');
   else close(r,'Fim do vídeo','Comece outro teste quando quiser.');
   return;
  }
  if(code===2){
   if(r.phase==='priming')ready(r);
   else if(r.exposed&&r.phase==='playing')restore(r,'Fim do trecho');
   return;
  }
  if(code!==1||r.phase==='priming'||r.phase==='playing')return;
  if(document.hidden){close(r,'Teste interrompido','Mantenha o Safari aberto.');return}
  clear(r);
  if(!r.exposed&&r.motion){
   r.phase='priming';show('Preparando o som','Aguarde a pausa do vídeo de ajuste.');
   r.pause=setTimeout(()=>{
    if(current!==r||r.phase!=='priming')return;
    r.timeout=setTimeout(()=>error(r),2200);r.player.pauseVideo();
   },320);
   return;
  }
  r.phase='playing';
  if(!r.motion){r.from=r.player.getCurrentTime()||0;r.to=r.from+seconds}
  el('range').hidden=false;el('start').textContent=format(r.from);el('end').textContent=format(r.to);bar.value=0;
  show('Tocando no Safari',r.motion?'Aguarde o sinal antes de virar a tela.':'Teste do vídeo neutro.');
  r.watch=setInterval(()=>{
   if(r!==current||r.phase!=='playing')return;
   const t=r.player.getCurrentTime();
   if(!Number.isFinite(t))return;
   bar.value=Math.max(0,t-r.from);
   if(t>=r.to){
    if(r.motion)restore(r,'Fim do trecho');
    else close(r,'Fim do teste','Ative o movimento para ouvir o trecho sorteado.');
   }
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
