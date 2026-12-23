import {GestureFilter} from './recognize.js';
import {detector} from './detector.js';

export function camera({onState,onGesture,notify,low}){
 const pane=document.querySelector('#preview'),video=pane.querySelector('video'),status=pane.querySelector('span');
 const filter=new GestureFilter();
 let session=null;
 function stop(message=''){
   const s=session;session=null;
   if(s){
     clearTimeout(s.timer);clearTimeout(s.watch);cancelAnimationFrame(s.raf);
     s.worker?.terminate();s.model?.close();
     if(s.stream)for(const track of s.stream.getTracks())track.stop();
   }
   video.pause();video.srcObject=null;pane.hidden=true;
   pane.removeAttribute('data-engine');pane.removeAttribute('data-inference');
   filter.reset();onState('touch');
   if(message)notify(message);
 }
 function result(s,points,time){
   if(session!==s)return;
   s.waiting=false;
   clearTimeout(s.watch);
   if(!pane.dataset.inference)pane.dataset.inference='active';
   const event=filter.update(points,time,video.videoWidth/video.videoHeight);
   if(event){
     onGesture(event);
     status.textContent=({open:'张手 · 银河',fist:'握拳 · 成树',pinch:'捏合 · 照片',swipe:'挥手 · 旋转'})[event.name];
     s.flash=time+1050;
   }else if(time>s.flash)status.textContent=points?'已识别手掌':'寻找手掌';
 }
 function error(s,code){
   if(session!==s)return;
   const messages={NotAllowedError:'未获得摄像头权限，已切回触摸',NotFoundError:'找不到摄像头，已切回触摸',
     NotReadableError:'摄像头正忙，已切回触摸',OverconstrainedError:'摄像头不支持当前设置，已切回触摸',
     SecurityError:'浏览器限制摄像头，已切回触摸',model:'手势模型未就绪，已切回触摸',timeout:'开启超时，已切回触摸'};
   stop(messages[code]||'摄像头不可用，已切回触摸');
 }
 function loop(s,stamp){
   if(session!==s)return;
   s.raf=requestAnimationFrame(t=>loop(s,t));
   if(s.waiting||s.switching||video.readyState<2||video.currentTime===s.videoTime||stamp-s.stamp<(low()?93:s.model?80:56))return;
   s.stamp=stamp;s.videoTime=video.currentTime;s.waiting=true;
   s.watch=setTimeout(()=>error(s,'model'),5500);
   if(s.model){
     try{result(s,s.model.detectForVideo(video,stamp).landmarks[0],stamp)}
     catch{error(s,'model')}
   }else{
     createImageBitmap(video).then(image=>{
       if(session!==s||!s.worker){image.close();return}
       s.worker.postMessage({image,time:stamp},[image]);
     }).catch(()=>fallback(s));
   }
 }
 function ready(s,engine){
   if(session!==s)return;
   clearTimeout(s.timer);s.switching=false;s.waiting=false;pane.dataset.engine=engine;
   status.textContent='寻找手掌';onState('hands');loop(s,performance.now());
 }
 async function fallback(s){
   if(session!==s||s.switching)return;
   s.switching=true;
   clearTimeout(s.watch);cancelAnimationFrame(s.raf);
   s.worker?.terminate();s.worker=null;
   try{
     const model=await detector();
     if(session!==s){model.close();return}
     s.model=model;
     ready(s,'main');
   }catch{error(s,'model')}
 }
 async function start(){
   if(session)return;
   if(!window.isSecureContext){stop('手势需要 HTTPS 或本机访问，触摸仍可使用');return}
   if(!navigator.mediaDevices?.getUserMedia){stop('无法使用摄像头，已切回触摸');return}
   const s=session={flash:0,stamp:0,videoTime:-1};
   onState('pending');
   s.timer=setTimeout(()=>error(s,'timeout'),30000);
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});
     if(session!==s){stream.getTracks().forEach(track=>track.stop());return}
     s.stream=stream;
     stream.getVideoTracks()[0].addEventListener('ended',()=>{if(session===s)stop('摄像头已断开，已切回触摸')});
     video.srcObject=stream;pane.hidden=false;status.textContent='正在准备';
     await video.play();
     if(session!==s)return;
     if(typeof Worker==='function'&&typeof createImageBitmap==='function'&&typeof OffscreenCanvas==='function'){
       try{
         s.worker=new Worker(new URL('./hand-worker.js',import.meta.url));
         s.worker.onmessage=({data})=>{
           if(session!==s||s.switching)return;
           if(data.failed)fallback(s);
           else if(data.ready)ready(s,'worker');
           else result(s,data.points,data.time);
         };
         s.worker.onerror=e=>{e.preventDefault();fallback(s)};
         s.worker.postMessage({init:true});
       }catch{fallback(s)}
     }else fallback(s);
   }catch(e){error(s,e.name)}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)stop()});
 addEventListener('pagehide',()=>stop());
 return {start,stop,get active(){return !!session}};
}
