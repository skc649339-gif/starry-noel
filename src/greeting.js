const $=s=>document.querySelector(s);
const standard='Merry Christmas',key='starry-noel:greeting:v1',max=24;
const serif='"Songti SC","STSong",SimSun,Georgia,"Apple Color Emoji","Segoe UI Emoji",serif';
const units=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
function letters(s){return units?Array.from(units.segment(s),x=>x.segment):Array.from(s)}
const clean=s=>s.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();
function valid(s){return s.length<=256&&letters(s).length<=max}

// Prefer a pause or word boundary while keeping both lines optically balanced.
function splitText(text){
 const chars=letters(text);
 let best=Infinity,lines=[text];
 const measure=document.createElement('canvas').getContext('2d');
 measure.font='100px '+serif;
 const pause=/[，。！、；：！？,.!?:;\s]/;
 for(let i=1;i<chars.length;i++){
   const a=chars.slice(0,i).join(''),b=chars.slice(i).join('');
   let score=Math.abs(measure.measureText(a.trim()).width-measure.measureText(b.trim()).width);
   if(pause.test(chars[i]))score+=820;
   if(pause.test(chars[i-1]))score-=235;
   if(/[a-zA-Z0-9]$/.test(a)&&/^[a-zA-Z0-9]/.test(b))score+=290;
   if(score<best){best=score;lines=[a,b]}
 }
 return lines;
}
export function greetings({scene,openPanel,dismiss,toast}){
 const input=$('#wishInput'),title=$('#salutation'),card=$('#postcard'),share=$('#shareCard'),note=$('#cardNote');
 let current=standard,url='',job=0,file;
 try{const saved=clean(localStorage.getItem(key)||'');if(saved&&valid(saved))current=saved}catch{}
 function fit(){
   if($('#wish').hidden)return;
   const box=$('#wish');
   const width=Math.max(140,box.clientWidth*.92),limit=box.clientHeight*.34;
   let step=Math.floor(Math.min(112,width/(current===standard?6.25:4.4),limit/1.45));
   title.style.fontSize=step+'px';
   title.textContent=current;
   if(current!==standard&&title.scrollWidth>width){
     title.replaceChildren(...splitText(current).map(part=>{
       const line=document.createElement('span');line.textContent=part;return line;
     }));
   }
   while(step>14&&(title.scrollHeight>limit||title.scrollWidth>width+1)){step--;title.style.fontSize=step+'px'}
 }
 function paint(){
   title.textContent=current;
   title.classList.toggle('script',current===standard);
   fit();
 }
 const observer=new ResizeObserver(fit);observer.observe($('#wish'));
 document.fonts.ready.then(fit);
 paint();
 function count(){
   const s=clean(input.value),n=letters(s).length;
   $('#wishCount').textContent=n+' / '+max+' 字'+(!valid(s)?'　请缩短祝福':'');
   $('#saveWish').disabled=!valid(s);
 }
 input.oninput=count;
 $('#editWish').onclick=()=>{
   input.value=current;count();openPanel('write');input.focus();input.select();
 };
 $('#defaultWish').onclick=()=>{input.value=standard;count();input.focus();input.select()};
 $('#saveWish').onclick=()=>{
   const next=clean(input.value)||standard;
   if(!valid(next))return;
   current=next;
   let stored=true;
   try{
     if(current===standard)localStorage.removeItem(key);
     else localStorage.setItem(key,current);
   }catch{stored=false}
   $('#app').dataset.personal=String(!stored);
   paint();dismiss();toast(stored?'祝福已保存在此浏览器':'浏览器禁止存储，这次祝福仅本页有效');
 };
 function clear(){
   job++;file=null;
   if(url)URL.revokeObjectURL(url);
   url='';card.removeAttribute('src');card.hidden=true;
   $('#downloadCard').removeAttribute('href');$('#exports').hidden=true;
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted)clear()});
 const hint='图片已在本机生成。长按图片或在系统分享中选择「存储图像」，按系统提示完成保存。';
 $('#makeCard').onclick=async()=>{
   clear();const token=job;
   note.textContent='正在本机绘制贺卡…';openPanel('card');
   try{
     await document.fonts.ready;
     if(token!==job)return;
     const blob=await artwork(scene.cardFrame(),current,$('#verse').textContent);
     if(token!==job)return;
     if(!blob?.size)throw Error();
     url=URL.createObjectURL(blob);
     card.src=url;await card.decode();
     if(token!==job)return;
     card.hidden=false;
     let supported=false;
     try{
       file=new File([blob],'Starry-Noel.png',{type:'image/png'});
       supported=!!(navigator.share&&navigator.canShare?.({files:[file]}));
     }catch{}
     share.hidden=!supported;share.disabled=false;
     $('#downloadCard').href=url;$('#exports').hidden=false;
     note.textContent=supported?hint:'图片已在本机生成。长按图片或下载后，按系统提示保存到相册。';
   }catch{
     if(token===job){clear();note.textContent='未能生成贺卡。请关闭后重试。'}
   }
 };
 share.onclick=async()=>{
   if(!file)return;
   const token=job;
   share.disabled=true;
   try{
     // The native sheet must be invoked directly by this tap with a prepared local file.
     await navigator.share({files:[file]});
     if(token===job)note.textContent='系统分享已结束。是否保存到相册，请在系统中确认。';
   }catch(e){
     if(token===job)note.textContent=e.name==='AbortError'?'已取消分享，仍可长按图片保存。':'系统分享不可用，请长按图片或下载后保存。';
   }finally{if(token===job)share.disabled=false}
 };
 return {fit,clear};
}

// The WebGL target is bottom-up. Flip once in memory. Never read the screen, camera, DOM photos or clipboard.
async function artwork({width,height,pixels},text,verse){
 const surface=document.createElement('canvas');
 surface.width=width;surface.height=height;
 try{
   const c=surface.getContext('2d',{alpha:false});
   const image=c.createImageData(width,height),row=4*width;
   let bright=0;
   for(let y=0;y<height;y++){
     image.data.set(pixels.subarray(y*row,(y+1)*row),(height-1-y)*row);
     if(y>400&&y<1200)for(let x=280;x<800;x+=9)if(pixels[y*row+x*4]>165)bright++;
   }
   if(bright<100)throw Error('Render unavailable');
   c.putImageData(image,0,0);
   const fade=c.createLinearGradient(0,0,0,height);
   for(const [y,color] of [[0,'#031411de'],[.23,'#051b1e50'],[.35,'#04151500'],[.72,'#03191400'],[.91,'#031913bc'],[1,'#03150ff2']])fade.addColorStop(y,color);
   c.fillStyle=fade;c.fillRect(0,0,width,height);
   // Fine gold inlay and four compass points.
   const gold=c.createLinearGradient(0,45,0,1875);
   for(const [y,tone] of [[0,'#ffe3a2'],[.35,'#db9f50'],[.76,'#af7d43'],[1,'#ffe3a2']])gold.addColorStop(y,tone);
   c.strokeStyle=gold;c.lineWidth=2;c.globalAlpha=.77;
   c.beginPath();c.roundRect(38,38,1004,1844,64);c.stroke();
   c.globalAlpha=.38;c.beginPath();c.roundRect(51,51,978,1818,51);c.stroke();c.globalAlpha=1;
   function star(x,y,r){
     c.fillStyle='#ffe3a0';c.beginPath();
     for(let i=0;i<8;i++){
       let a=i*Math.PI/4,rad=i%2?r*.22:r;
       c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad*1.31);
     }
     c.closePath();c.fill();
   }
   function rule(y,reach){
     c.strokeStyle=gold;c.lineWidth=1.6;
     for(const dir of [-1,1]){
       c.beginPath();c.moveTo(540+dir*64,y);c.lineTo(540+dir*reach,y);c.stroke();
       star(540+dir*38,y,6);
     }
     star(540,y,17);
   }
   rule(135,215);
   c.textAlign='center';c.textBaseline='middle';
   c.shadowColor='#001513';c.shadowBlur=13;
   const heading=c.createLinearGradient(0,175,0,442);
   heading.addColorStop(0,'#ffd88b');heading.addColorStop(.46,'#fff4cc');heading.addColorStop(1,'#edb65b');
   c.fillStyle=heading;
   if(text===standard){
     c.font='140px Vibes,Georgia,serif';c.fillText(standard,532,306,889);
   }else{
     let size=113,lines=[text];
     c.font='500 '+size+'px '+serif;
     if(c.measureText(text).width>851)lines=splitText(text).map(line=>line.trim());
     while(size>38&&lines.some(line=>c.measureText(line).width>851)){
       size-=1;c.font='500 '+size+'px '+serif;
     }
     lines.forEach((line,i)=>c.fillText(line,540,303+(i-(lines.length-1)/2)*size*1.31,872));
   }
   c.fillStyle='#ffe6b2';c.font='40px '+serif;
   verse.split('\n').forEach((line,i)=>c.fillText(line,540,1652+78*i,872));
   rule(1801,140);
   return await new Promise(resolve=>surface.toBlob(resolve,'image/png'));
 }finally{surface.width=surface.height=1}
}
