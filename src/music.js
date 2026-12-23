// A short original celesta round. The audio graph is created only on a tap.
export function music(button,quietNotice){
 const score=[76,79,83,0,81,79,78,74,71,0,67,0,72,76,79,0,83,81,79,78,76,0,0,0,74,78,81,0,86,83,81,79,76,0,72,0,71,74,79,83,81,78,79,0,0,0,0,0];
 const chords=[48,55,52,57,50,55,48,55];
 let audio,gain,timer,pos=0,next=0,playing=false;
 function note(key,when,strength){
   const frequency=440*2**((key-69)/12);
   for(const [mult,level,len] of [[1,1,1.91],[2.004,.16,.77],[3.013,.055,.32]]){
     const osc=audio.createOscillator(),amp=audio.createGain();
     osc.frequency.value=frequency*mult;
     amp.gain.setValueAtTime(.00001,when);
     amp.gain.exponentialRampToValueAtTime(level*strength,when+.012);
     amp.gain.exponentialRampToValueAtTime(.00001,when+len);
     osc.connect(amp);amp.connect(gain);osc.start(when);osc.stop(when+len+.04);
   }
 }
 function play(){
   while(next<audio.currentTime+.15){
     if(score[pos])note(score[pos],next,pos%3===0?.13:.086);
     if(pos%6===0)note(chords[pos/6],next,.096);
     if(pos%6===3)note(7+chords[Math.floor(pos/6)],next,.054);
     next+=.34;pos=(pos+1)%score.length;
   }
 }
 function show(value){
   playing=value;button.setAttribute('aria-pressed',value);button.setAttribute('aria-label',value?'暂停音乐':'播放音乐')
 }
 function stop(){
   if(!audio)return;
   clearInterval(timer);gain.gain.setTargetAtTime(.0001,audio.currentTime,.042);
   const old=audio;audio=null;setTimeout(()=>old.close().catch(()=>{}),300);
   show(false)
 }
 button.onclick=async()=>{
   if(audio){stop();return}
   try{
     const current=audio=new (window.AudioContext||window.webkitAudioContext)();
     gain=audio.createGain();gain.gain.value=.47;gain.connect(audio.destination);
     await audio.resume();
     if(audio!==current)return;
     next=audio.currentTime+.07;play();timer=setInterval(play,80);show(true)
   }catch{if(audio&&gain)stop();quietNotice('此浏览器暂时无法播放音乐')}
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()});
 window.addEventListener('pagehide',stop);
}
