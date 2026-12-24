import * as T from '../vendor/three/three.module.min.js';
import {sky} from './sky.js';
import {field} from './stardust.js';
import {ornaments,footing} from './decor.js';
const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp;
import {sparks} from './sparks.js';
const stats=[
  {px:1.30,area:1.10e6},
  {px:2.25,area:2.80e6},
  {px:2.75,area:4.35e6}
];
function hardware(){
 const n=navigator.hardwareConcurrency || 4,ram=navigator.deviceMemory||6;
 if(n<=3||ram<=2)return 0;
 return n<=6||ram<=4||matchMedia('(pointer:coarse)').matches?1:2;
}
export function createScene(canvas,cards,quiet,notify){
 let seed=30817;
 function rng(){return(seed=seed*16807%2147483647)/2147483647}
 let resizePending=true,tier=hardware(),resolution=1,rasterStep=0,stable=0, width,height,cx,cy,scale,px,galaxyScale,frame;
 // WebKit's Windows port can lose the composited layer after the drawing buffer is resized.
 // On WebKit keep storage stable across rotation and adapt the actual GL viewport and scissor.
 const useViewport=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\//.test(navigator.userAgent);
 // A portrait backing store saves tiles on every frame. Turn the camera and screen-space
 // planes together for landscape and undo the turn on the composited canvas.
 const side=[1104,1584,1920][tier],short=[800,1152,1472][tier];
 const quarter=new T.Matrix4().makeRotationZ(Math.PI*.5);
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:tier>0&&!useViewport,powerPreference:'default'});
 renderer.setClearColor(0x031512);
 if(useViewport){
   renderer.setDrawingBufferSize(short,side,1);
   canvas.style.top='auto';canvas.style.transformOrigin='bottom left';
   canvas.dataset.sizing='viewport';
   renderer.setScissorTest(true);
 }else canvas.dataset.sizing='buffer';
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.25,65);
 camera.position.set(0,.36,12);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const root=new T.Group(),spinner=new T.Group(),base=new T.Group(),decor=new T.Group();
 scene.add(root);root.add(spinner,base);spinner.add(decor);
 const u={turned:{value:0},t:{value:0},unit:{value:1},ratio:{value:1},px:{value:1},scatter:{value:0},visibility:{value:1},wish:{value:0},warm:{value:1},intro:{value:quiet?1:0},festival:{value:0}};
 sky(scene,rng,u);
 const cloud=field(spinner,rng,u);
 const topper=ornaments(decor,base,rng,u);footing(base,rng,u);
 const skyShow=sparks(scene,root,rng,u,spinner);
 let zoom=1,yaw=0,tilt=0,spin=0,throwSpeed=0,mode='tree',active=false,paused=false;
 let auto=0,move=0,velocity=0,recenter=false,last=0,lastDrag=0,clock=0,since=0,cycles=0,delay=0;
 const bounds=document.querySelector('#bounds');
 function layout(){
   const box=bounds.getBoundingClientRect();
   width=canvas.parentElement.clientWidth||innerWidth;height=canvas.parentElement.clientHeight||innerHeight;
   const level=stats[tier];
   const cap=useViewport?Math.min(side/Math.max(width,height),short/Math.min(width,height)):Infinity;
   const turned=useViewport&&width>height;
   u.turned.value=turned?1:0;
   px=Math.min(Math.max(tier===2?1.125:1,devicePixelRatio),level.px,Math.sqrt(level.area/(width*height)),cap)*resolution;
   const rw=Math.max(1,Math.floor(width*px)),rh=Math.max(1,Math.floor(height*px));
   if(useViewport){
     const w=turned?rh:rw,h=turned?rw:rh;
     renderer.setViewport(0,0,w,h);
     renderer.setScissor(0,0,w,h);
     canvas.style.width=short*(turned?height:width)/w+'px';
     canvas.style.height=side*(turned?width:height)/h+'px';
     canvas.style.transform=turned?'translateY(-'+height+'px) rotate(90deg)':'none';
   }else if(canvas.width!==rw||canvas.height!==rh||renderer.getPixelRatio()!==px)
     renderer.setDrawingBufferSize(width,height,px);
   canvas.dataset.raster=rw+'x'+rh;
   resizePending=false;
   u.px.value=px*clamp(Math.sqrt(width*height/490000),.66,1.38);
   u.ratio.value=width/height;
   // No quality level changes any draw count. Adapt only the raster resolution.
   cx=box.x+box.width/2;cy=box.y+box.height/2-2;
   scale=Math.min(box.height/6.91,box.width/5.04);
   galaxyScale=Math.min(box.height/5.96,box.width/7.42);
   frame=box;
   camera.aspect=width/height;camera.fov=2*Math.atan(height/(24*scale))*180/Math.PI;
   camera.setViewOffset(width,height,width/2-cx,height/2-cy,width,height);
   camera.updateProjectionMatrix();
   if(turned){
     camera.projectionMatrix.premultiply(quarter);
     camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   }
   canvas.dataset.quality=['low','medium','high'][tier];
   canvas.dataset.particles=cloud.geometry.attributes.position.count*cloud.geometry.instanceCount;
   canvas.dataset.resolution=resolution.toFixed(2);
   canvas.dataset.dpr=px.toFixed(2);
   project();
 }
 const lanes=[[-1,1.51,1.02,-.28,-10],[1,1.68,.43,.17,9],[-1,2.02,-.82,-.13,-8],[1,2.15,-1.29,.07,10]];
 const current=lanes.map(()=>({x:0,y:0,alpha:0}));
 function project(){
   const m=u.scatter.value,w=u.wish.value;
   for(let i=0;i<cards.length;i++){
     let [side,r,Y,phase,angle]=lanes[i],el=cards[i];
     let a=phase+yaw+Math.sin(clock*.26+i*1.55)*.16;
     let z=side*Math.sin(a);
     const x=side*Math.cos(a)*mix(r,2.94,m);
     const y=Y*(1.+.64*m)+.056*Math.sin(clock*.71+i*1.67)+.22*z;
     const perspective=12/(12-z*r),ss=scale*mix(1,galaxyScale/scale,m)*zoom;
     let size=Math.max(44,clamp(scale*(.79-.116*m),44,106)*perspective*clamp(zoom,.8,1.22));
     let X=cx+x*ss*perspective, Y2=cy-y*ss*perspective;
     const edge=frame.width*.5-size*.64-3;
     X=clamp(X,cx-edge,cx+edge);
     Y2=clamp(Y2,frame.top+.66*size,frame.bottom-.66*size);
     const opacity=(1-.23*m-.19*m*(1-m))*clamp((z+.97)*3.84,0,1)*clamp(1+z*.27,.46,1)*(1-w)*T.MathUtils.smoothstep(u.intro.value,.72+i*.04,.88+i*.04);
     const vis=opacity>.29&&mode!=='greeting';
     current[i]={x:X/width,y:Y2/height,alpha:vis?opacity:0};
     if(el.style.width!=='80px')el.style.width='80px';
     el.style.transform='translate3d('+X.toFixed(2)+'px,'+Y2.toFixed(2)+'px,0) translate(-50%,-50%) rotate('+(angle+3*z+Math.sin(clock*.56+i)*1.2).toFixed(2)+'deg) scale('+(size/80).toFixed(4)+')';
     el.style.opacity=opacity.toFixed(3);
     const layer=String(Math.round(z*10)+12);
     if(el.style.zIndex!==layer)el.style.zIndex=layer;
     if(el.getAttribute('aria-hidden')!==String(!vis)){
       el.style.pointerEvents=vis?'auto':'none';
       el.tabIndex=vis?0:-1;
       el.setAttribute('aria-hidden',String(!vis));
     }
   }
 }
 const opening=3.14;
 const app=document.querySelector('#app');
 function reveal(){
   const i=u.intro.value,stage=i<.045?'night':i<.47?'orbit':i<.795?'burst':i<1?'glow':'ready';
   if(app.dataset.intro!==stage||!app.hasAttribute("data-started")){
     app.dataset.started="true";
     app.dataset.intro=stage;
     document.querySelector('#skipIntro').hidden=i>=1;
     for(const el of document.querySelectorAll('header,#footer,#cards'))el.inert=i<1;
   }
 }
 function skip(){
   if(u.intro.value===1)return false;
   clock=opening;u.intro.value=1;reveal();return true;
 }
 function animate(now){
   requestAnimationFrame(animate);
   if(document.hidden||paused)return;
   const elapsed=now-last;
   if(!active&&elapsed<1000/(quiet?30:60)-1.5)return;
   if(resizePending)layout();
   let dt=last?Math.min(.065,elapsed*.001):0;last=now;
   if(!quiet){
     clock+=dt;
     if(!active&&now-lastDrag>2400)auto+=dt*(.09+.25*move);
     if(!active){yaw+=throwSpeed*dt;throwSpeed*=Math.exp(-6*dt)}
   }
   spin*=Math.exp(-5*dt);yaw+=spin*dt;
   const scatter=mode==='galaxy'?1:0,letter=mode==='greeting'?1:0;
   const advance=(x,target,r)=>x+clamp(target-x,-r,r);
   // Preserve phase and momentum on an interrupted flight. Brake before changing direction.
   if(quiet){move=scatter;velocity=0}
   else for(let left=dt;left>0;left-=1/120){
     const h=Math.min(left,1/120),distance=scatter-move;
     const cruise=Math.sign(distance)*1.039*Math.sqrt(Math.abs(distance));
     velocity+=(cruise-velocity)*(1-Math.exp(-h*14));
     move=clamp(move+h*velocity,0,1);
     if(move===1||move===0)velocity=0;
   }
   if(recenter){
     const remaining=quiet?0:Math.exp(-dt*5.3);
     zoom=1+(zoom-1)*remaining;tilt*=remaining;
     if(Math.abs(zoom-1)+Math.abs(tilt)<.0005){zoom=1;tilt=0;recenter=false}
   }
   u.scatter.value=move;
   const m=move*move*(3-2*move);
   u.wish.value=quiet?letter:advance(u.wish.value,letter,dt*1.86);
   u.intro.value=quiet?1:Math.min(1,u.intro.value+dt/opening);
   if(app.dataset.intro!=='ready')reveal();
   skyShow.twins.visible=u.intro.value<.795;
   skyShow.fireworks.visible=!quiet;
   skyShow.streams.visible=!quiet&&move>.045&&move<.96;
   u.festival.value=quiet?0:(1-m*.73)*T.MathUtils.smoothstep(u.intro.value,.71,.80);
   u.visibility.value=(1-clamp(m*2.14,0,1))*(1-u.wish.value*.78)*T.MathUtils.smoothstep(u.intro.value,.625,.952);
   u.t.value=clock;
   spinner.rotation.y=auto+yaw;
   spinner.rotation.x=(m*(1.78-.78*m))*.932+tilt;
   decor.visible=base.visible=u.visibility.value>.045;
   const shrink=(1-clamp(m*2.15,0,1))*(.78+.22*T.MathUtils.smoothstep(u.intro.value,.625,.962));
   decor.scale.setScalar(shrink);base.scale.setScalar(shrink);
   topper.rotation.y=.33*Math.sin(.92*clock);
   topper.rotation.z=.047*Math.sin(clock*.82);
   const factor=zoom*mix(1,galaxyScale/scale,m);
   root.scale.setScalar(factor);
   u.unit.value=scale*px*factor*.978;
   project();
   renderer.render(scene,camera);
   if(elapsed<600&&(quiet||clock>1.0)){
     since+=elapsed;cycles++;
     if(since>=1100){
       const fps=1000*cycles/since;
       canvas.dataset.fps=fps.toFixed(1);
       delay=fps<(quiet?22:34)?delay+1:0;
       stable=fps>(quiet?26:46)?stable+1:0;
       // Keep steps integral so restoring 100% also restores the exact pixel dimensions.
       const prev=rasterStep;
       if(delay>=2||fps<19){rasterStep=Math.min(6,rasterStep+1);delay=0}
       if(stable>=4){rasterStep=Math.max(0,rasterStep-1);stable=0}
       resolution=(100-8*rasterStep)/100;
       if(rasterStep!==prev)resizePending=true;
       cycles=since=0;
     }
   }
 }
 // Changing the GL backing store clears it. Apply all pending resize events just before the next draw.
 const resize=()=>{resizePending=true};
 const observer=new ResizeObserver(resize);observer.observe(bounds);observer.observe(canvas.parentElement);
 window.visualViewport?.addEventListener('resize',resize);
 window.addEventListener('resize',resize);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;notify('图形渲染已暂停，正在恢复')});
 canvas.addEventListener('webglcontextrestored',()=>{paused=false;resize();notify('星光已恢复')});
 // One offscreen draw, independent of viewport, zoom, orientation and current mode.
 // Read only this Three.js scene. DOM photos, video, controls and dialogs never enter the target.
 function cardFrame(){
   if(paused)throw Error('context lost');
   const width=1080,height=1920,unit=169;
   const lens=new T.PerspectiveCamera(2*Math.atan(height/(24*unit))*180/Math.PI,width/height,.25,65);
   lens.position.copy(camera.position);lens.quaternion.copy(camera.quaternion);
   lens.setViewOffset(width,height,0,-83,width,height);
   const target=new T.WebGLRenderTarget(width,height,{depthBuffer:true});
   const previous=renderer.getRenderTarget(),saved={};
   for(const k in u)saved[k]=u[k].value;
   const objects=[root,decor,base,spinner,topper,skyShow.twins,skyShow.fireworks,skyShow.streams];
   const transforms=objects.map(obj=>[obj.scale.clone(),obj.rotation.clone(),obj.visible]);
   const pixels=new Uint8Array(width*height*4);
   try{
     const fixed={turned:0,t:3.38,unit:unit*.978,px:2.55,ratio:width/height,scatter:0,visibility:1,wish:0,intro:1,festival:.86};
     for(const k in fixed)u[k].value=fixed[k];
     for(const obj of [root,decor,base]){obj.scale.setScalar(1);obj.visible=true}
     spinner.rotation.set(0,.254,0);topper.rotation.set(0,0,0);
     skyShow.twins.visible=skyShow.streams.visible=false;skyShow.fireworks.visible=true;
     renderer.setRenderTarget(target);
     renderer.render(scene,lens);
     renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
     return {width,height,pixels};
   }finally{
     renderer.setRenderTarget(previous);target.dispose();
     for(const k in saved)u[k].value=saved[k];
     objects.forEach((obj,i)=>{const [size,rotation,vis]=transforms[i];obj.scale.copy(size);obj.rotation.copy(rotation);obj.visible=vis});
   }
 }
 layout();reveal();requestAnimationFrame(animate);
 return {
   get zoom(){return zoom},get low(){return tier===0},
   get positions(){return current},
   theme(isGold){u.warm.value=isGold?1:0},
   skip,cardFrame,
   replay(){if(!quiet){clock=auto=move=velocity=u.scatter.value=u.wish.value=0;u.intro.value=0;reveal()}},
   scaleTo(z){recenter=false;zoom=clamp(z,.68,1.78);project()},
   rotate(x,y=0){recenter=false;yaw+=x;tilt=clamp(tilt+y,-.275,.26);project()},
   drag(value,speed=0){active=value;throwSpeed=clamp(speed,-3.6,3.6);lastDrag=performance.now();spin=0},
   gesture(dir){if(quiet)yaw+=dir*.83;else spin=dir*5.8;lastDrag=performance.now()},
   mode(next){skip();mode=next;recenter=true;spin=throwSpeed=0},
   reset(){recenter=false;yaw=tilt=spin=auto=throwSpeed=0;zoom=1;project()},
   still(value){quiet=value;if(quiet)skip();throwSpeed=spin=0},
   nearest(x,y){let result=-1,min=Infinity;current.forEach((p,i)=>{
     if(p.alpha<.29)return;
     const d=Math.hypot((x-p.x)*width,(y-p.y)*height);
     if(d<min){min=d;result=i}
   });return result}
 };
}
