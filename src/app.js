import {createScene} from './scene.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const app=$('#app'),world=$('#world'),panel=$('#panel'),photoPage=$('#photoPage'),instructions=$('#instructions'),album=$('#cards');
let toastTimer;
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2900)}
const art=['cabin','snowman','truck','moon'].map(s=>'./assets/'+s+'.svg');
const titles=['雪夜归家','雪人来信','满载冬天','月下相遇'];
const local=Array(4).fill('');
const cards=art.map((url,i)=>{
 const el=document.createElement('button');el.className='print';el.dataset.id=i;
 el.setAttribute('aria-label','放大照片 '+(i+1)+'，'+titles[i]);
 const img=new Image();img.alt='';img.draggable=false;img.src=url;el.append(img);album.append(el);return el;
});
const pref=matchMedia('(prefers-reduced-motion:reduce)');
let quiet=pref.matches,scene;
try{scene=createScene($('#webgl'),cards,quiet,toast)}
catch(e){console.error(e);$('#fallback').hidden=false;$('#reload').onclick=()=>location.reload();throw e}
$('#hint').textContent='拖动旋转　·　双指缩放　·　轻点照片';

import {camera} from './camera.js';
import {greetings} from './greeting.js';
import {music} from './music.js';
music($('#music'),toast);
let mode='tree',selected=0,view='',wishIndex=0,importJob=0;
const wishes=[
 '愿灯火等你归家\n也愿远方，常有好消息',
 '愿雪落时有人陪你慢走\n愿风起时有人替你留灯',
 '把一颗星藏进口袋\n留给明天早起的你',
 '愿每个寻常的夜晚\n都有人听你说今天'
];
function updateHint(){
 const h=app.dataset.input;
 $('#hint').textContent=h==='touch'?'拖动旋转　·　双指缩放　·　轻点照片':
   h==='pending'?'正在开启摄像头，点「触摸」取消':'张手散开 · 握拳聚拢 · 捏合看图 · 挥手旋转';
}
function showMode(next){
 mode=next;app.dataset.scene=next;
 const buttons=$$('[data-mode]');
 buttons.forEach((el,i)=>{
   const yes=el.dataset.mode===mode;
   el.setAttribute('aria-pressed',yes);
   if(yes)$('#modes').style.setProperty('--x',i*100+'%');
 });
 scene.mode(next);
 $('#wish').hidden=next!=='greeting';
 $('#verse').textContent=wishes[wishIndex];
 if(next==='greeting')greeting.fit();
}
$$('[data-mode]').forEach(el=>el.onclick=()=>showMode(el.dataset.mode));
$('#nextWish').onclick=()=>{
  wishIndex=(wishIndex+1)%wishes.length;$('#verse').textContent=wishes[wishIndex];
  if(!quiet)$('#verse').animate([{opacity:.26,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:400,easing:'ease-out'});
};
function openPanel(name){
 view=name;photoPage.hidden=name!=='photo';instructions.hidden=!['help','camera'].includes(name);
 $('#writePage').hidden=name!=='write';$('#cardPage').hidden=name!=='card';$('#extraHelp').hidden=name!=='help';
 $('#dialogTitle').textContent=name==='write'?'写下祝福':name==='card'?'星光贺卡':name==='photo'?'星光相册':name==='camera'?'用手势点亮':'星夜玩法';
 $('#look').hidden=$('#settings').hidden=name!=='help';$('#cameraConsent').hidden=name!=='camera';
 $('#touchHelp').hidden=name!=='help';
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
function dismiss(){
 if(view==='card')greeting.clear();
 if(view==='write')$('#wishInput').value='';
 panel.close();view='';importJob++;
}
const greeting=greetings({scene,openPanel,dismiss,toast});
$('#skipIntro').onclick=()=>scene.skip();
app.addEventListener('pointerdown',e=>{
 if(scene.skip()){e.preventDefault();e.stopPropagation()}
},true);
panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
panel.addEventListener('click',e=>{if(e.target===panel)dismiss()});
$('#dismiss').onclick=dismiss;
$('#guide').onclick=()=>openPanel('help');
let gold=true;
$('#theme').onclick=()=>{
 gold=!gold;scene.theme(gold);showMode('tree');dismiss();
 $('#theme').textContent=gold?'切换翠绿树':'切换金红树';
 $('#theme').setAttribute('aria-pressed',gold);
};
$('#replay').onclick=()=>{dismiss();scene.reset();showMode('tree');scene.replay()};
$('#center').onclick=()=>{scene.reset();dismiss();toast('视角已恢复')};
function reduce(on){
 quiet=on;scene.still(on);document.documentElement.classList.toggle('quiet',on);
 $('#replay').disabled=on;$('#motion').setAttribute('aria-pressed',on);$('#motion').textContent=on?'恢复动效':'减少动效';
}
reduce(quiet);pref.addEventListener?.('change',e=>reduce(e.matches));
$('#motion').onclick=()=>{reduce(!quiet);dismiss();toast(quiet?'已减少动效':'已恢复动效')};
const thumbs=art.map((url,i)=>{
 const btn=document.createElement('button');btn.setAttribute('aria-label','选择照片 '+(i+1));
 const img=new Image();img.alt='';img.src=url;btn.append(img);
 btn.onclick=()=>photo(i);$('#thumbs').append(btn);return btn;
});
function photo(id){
 importJob++;
 selected=(id+4)%4;
 const src=local[selected]||art[selected],img=$('#large img');
 img.src=src;img.alt=local[selected]?'本机照片 '+(selected+1):titles[selected];
 $('#resetImage').disabled=!local[selected];
 $('#fileNote').hidden=true;
 thumbs.forEach((t,i)=>t.setAttribute('aria-pressed',selected===i));
 openPanel('photo');
}
function changeImage(url){
 const previous=local[selected];
 local[selected]=url;
 const src=url||art[selected];
 cards[selected].firstChild.src=src;thumbs[selected].firstChild.src=src;
 cards[selected].setAttribute('aria-label','放大照片 '+(selected+1)+(url?'':'，'+titles[selected]));
 photo(selected);
 if(previous)URL.revokeObjectURL(previous);
}
$('#prev').onclick=()=>photo(selected-1);
$('#next').onclick=()=>photo(selected+1);
$('#photos').onclick=()=>photo(selected);
$('#resetImage').onclick=()=>changeImage('');
$('#replace').onclick=()=>$('#localFile').click();
$('#localFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const job=++importJob;
 const note=$('#fileNote');note.textContent='在本机读取中…';note.hidden=false;
 let tmp;
 try{
   if(!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type)||file.size>30*1024*1024)throw Error();
   tmp=URL.createObjectURL(file);
   const img=new Image();img.src=tmp;await img.decode();
   if(job!==importJob)return;
   const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
   const c=document.createElement('canvas');
   c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));
   const ctx=c.getContext('2d',{alpha:false});ctx.fillStyle='#09211b';ctx.fillRect(0,0,c.width,c.height);
   ctx.drawImage(img,0,0,c.width,c.height);
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.92));
   c.width=c.height=1;
   if(!blob)throw Error();
   if(job===importJob)changeImage(URL.createObjectURL(blob));
 }catch{if(job===importJob)note.textContent='这张图无法读取，请改选 30 MB 以内的 JPEG、PNG 或 WebP。'}
 finally{if(tmp)URL.revokeObjectURL(tmp)}
};
function cleanup(){
 for(let i=0;i<local.length;i++)if(local[i]){
   URL.revokeObjectURL(local[i]);local[i]='';cards[i].firstChild.src=thumbs[i].firstChild.src=art[i];
 }
}
window.addEventListener('pagehide',e=>{if(!e.persisted)cleanup()});

const coach=$('#coach'),coachKey='starry-noel:shown-hands';
let coached=false,coachTimer;
try{coached=localStorage.getItem(coachKey)==='1'}catch{}
function endCoach(){clearTimeout(coachTimer);coach.hidden=true}
function showCoach(){
 if(coached)return;
 coached=true;try{localStorage.setItem(coachKey,'1')}catch{}
 coach.hidden=false;coachTimer=setTimeout(endCoach,3000);
}
$('#skipCoach').onclick=endCoach;
const device=camera({notify:toast,low:()=>scene.low,
  onState(next){
    app.dataset.input=next;
    if(next==='hands')showCoach();else endCoach();
    $('#touchMode').setAttribute('aria-pressed',next==='touch');
    $('#handMode').setAttribute('aria-pressed',next!=='touch');updateHint()
  },
  onGesture(event){
    if(scene.skip())return;
    if(panel.open){
      if(view==='photo'&&event.name==='pinch')dismiss();
      return;
    }
    if(event.name==='pinch'){
      const pick=scene.nearest(event.x,event.y);photo(pick===-1?selected:pick);
    }else if(event.name==='open')showMode('galaxy');
    else if(event.name==='fist')showMode('tree');
    else if(event.name==='swipe')scene.gesture(event.direction)
  }
});
$('#stop').onclick=()=>device.stop('已关闭摄像头');
$('#touchMode').onclick=()=>device.stop(device.active?'摄像头已关闭，使用触摸':'触摸模式 · 拖动旋转，双指缩放');
$('#handMode').onclick=()=>{if(!device.active)openPanel('camera');else device.stop('已切回触摸')};
$('#allow').onclick=()=>{dismiss();device.start()};
$('#stay').onclick=()=>{dismiss();device.stop()};
const pointers=new Map();
let tap=null,pinchBase=0,startScale=1,velocity=0;
function distance(){
 const [a,b]=pointers.values();
 return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
}
world.addEventListener('pointerdown',e=>{
 if(e.button!==0||pointers.size>=2)return;
 const pos={x:e.clientX,y:e.clientY,t:e.timeStamp};
 pointers.set(e.pointerId,pos);
 const button=e.target.closest('.print');
 (button||world).setPointerCapture(e.pointerId);
 velocity=0;scene.drag(true);
 if(pointers.size===1)tap={...pos,button};
 else{tap=null;pinchBase=distance();startScale=scene.zoom}
});
world.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId);if(!old)return;
 const {clientX:x,clientY:y,timeStamp:t}=e;
 if(tap&&Math.hypot(tap.x-x,tap.y-y)>7)tap=null;
 pointers.set(e.pointerId,{x,y,t});
 if(pointers.size===2){scene.scaleTo(startScale*distance()/pinchBase);return}
 const turn=(x-old.x)*4.6/Math.min(680,innerWidth);
 scene.rotate(turn,(y-old.y)*.0018);
 velocity=.6*velocity+.4*turn*1000/Math.max(8,t-old.t);
});
function up(e){
 const old=pointers.get(e.pointerId);if(!old)return;
 pointers.delete(e.pointerId);
 if(!pointers.size){
   scene.drag(false,tap||e.timeStamp-old.t>85?0:velocity);
   if(tap?.button&&e.type==='pointerup'&&e.timeStamp-tap.t<650)photo(+tap.button.dataset.id);
 }
 tap=null;
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(name,up);
cards.forEach((card,i)=>card.addEventListener('click',e=>{if(!e.detail&&!panel.open)photo(i)}));
world.addEventListener('wheel',e=>{e.preventDefault();scene.scaleTo(scene.zoom*Math.exp(-e.deltaY*.001))},{passive:false});
window.addEventListener('keydown',e=>{
 if(!panel.open&&(e.key===' '||e.key==='Escape'||e.key==='Enter')&&scene.skip()){e.preventDefault();return}
 if(panel.open){
   if(view==='photo'&&e.key==='ArrowLeft')photo(selected-1);
   if(view==='photo'&&e.key==='ArrowRight')photo(selected+1);
   return;
 }
 if(e.key==='ArrowLeft')scene.rotate(-.23);
 if(e.key==='ArrowRight')scene.rotate(.23);
 if(e.key==='+'||e.key==='=')scene.scaleTo(scene.zoom*1.09);
 if(e.key==='-')scene.scaleTo(scene.zoom/1.09);
 if(e.key==='0')scene.reset();
 if(e.key==='Escape')device.stop()
});
updateHint();
