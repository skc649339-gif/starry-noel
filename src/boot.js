// Keep old documents in their own tabs. Only this page can decide whether it is safe to reload.
const app=document.querySelector('#app'),notice=document.querySelector('#update');
const prompt=document.querySelector('#upgradeText'),reload=document.querySelector('#acceptUpdate'),stay=document.querySelector('#keepPage');
const sw=navigator.serviceWorker,release='r4-01',scope=new URL('./',location.href).pathname;
const flag='starry-noel:'+scope+':reloaded:';
let starting=true,scheduled=false,postponed=false,live=false;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function show(message,manual=false,allowStay=false){
  prompt.textContent=message;notice.hidden=false;reload.hidden=!manual;stay.hidden=!allowStay;
}
function touched(){
  return app.dataset.personal==='true'||app.dataset.input!=='touch'||!!document.querySelector('dialog[open],.print img[src^="blob:"]');
}
function ask(){
  show('新版本已就绪。刷新会清除临时照片和未保存的文字，并关闭摄像头。请先处理当前内容。',true,true);
}
stay.onclick=()=>{postponed=true;notice.hidden=true};
function refresh(version,manual=false){
  if(!manual&&touched()){ask();return}
  if(!manual){
    let seen=history.state?.noelRefresh===version;
    try{seen||=sessionStorage.getItem(flag+version)==='1'}catch{}
    if(seen){show('版本已更新，请确认后刷新。',true,live);return}
  }
  try{sessionStorage.setItem(flag+version,'1')}catch{}
  try{history.replaceState({noelRefresh:version},'',scope)}catch{
    if(!manual){show('新版已就绪，请手动刷新。',true,live);return}
  }
  location.reload();
}
reload.onclick=()=>refresh(release,true);
async function offer(version){
  if(postponed||scheduled)return;
  scheduled=true;
  if(touched()){ask();return}
  show('发现旧缓存，新版已就绪，正在刷新一次…');
  await wait(920);
  if(!postponed)refresh(version);
}
function identify(worker){
 if(!worker)return Promise.resolve('');
 return new Promise(resolve=>{
   const channel=new MessageChannel();
   const done=v=>{clearTimeout(timeout);channel.port1.close();resolve(v)};
   const timeout=setTimeout(()=>done(''),680);
   channel.port1.onmessage=e=>done(e.data?.noel||'');
   try{worker.postMessage('noel-release',[channel.port2])}catch{done('')}
 });
}
async function boot(){
 if(sw&&isSecureContext){
   const prior=sw.controller;
   const version=identify(prior);
   sw.addEventListener('controllerchange',async()=>{
     if(starting)return;
     const v=await identify(sw.controller);
     if(v&&v!==release)offer(v);
   });
   let reg;
   try{reg=await Promise.race([sw.register('./sw.js',{scope:'./',updateViaCache:'none'}),wait(4000)])}
   catch{app.dataset.offline='unavailable'}
   if(prior&&(await version)!==release){
     show('正在更新旧版缓存，原标签页的照片不会被清除。');
     const until=Date.now()+28000;
     while(Date.now()<until){
       const w=sw.controller;
       if(w&&w!==prior&&w.state==='activated'){
         const v=await identify(w);
         if(v){await offer(v);return}
       }
       if(w===prior&&await identify(w)===release){await offer(release);return}
       await wait(180);
     }
     show('更新未完成，请联网后刷新。原标签页可继续使用。',true);
     return;
   }
   if(reg&&prior&&reg.installing){
     const current=reg.installing;
     await Promise.race([new Promise(resolve=>current.addEventListener('statechange',()=>{
       if(['activated','redundant'].includes(current.state))resolve();
     })),wait(8500)]);
   }
   if(sw.controller&&sw.controller!==prior){
     const v=await identify(sw.controller);
     if(v&&v!==release){await offer(v);return}
   }
 }
 if(location.search==='?v=r4')try{history.replaceState(history.state,'',scope)}catch{}
 starting=false;
 await import('./app.js');
 live=true;app.inert=false;
 document.documentElement.classList.remove('boot');
}
boot().catch(e=>{
 console.error(e);
 document.documentElement.classList.remove('boot');
 app.inert=false;
 if(document.querySelector('#fallback').hidden)show('页面未加载完整，请联网后刷新。',true);
});
