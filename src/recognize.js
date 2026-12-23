// Palm-normalised 2D measurements, independent of frame size and in-plane hand rotation.
export function measure(points,aspect=1){
 if(!Array.isArray(points)||points.length!==21||!points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 const p=points.map(v=>[v.x*aspect,v.y]);
 const d=(a,b)=>Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1]);
 const span=(d(0,9)+d(5,17)*1.08)*.5;
 if(span<.08||d(0,9)<.06)return null;
 const fingers=[8,12,16,20].map(t=>{
   const extension=(d(t,0)-d(t-2,0))/span;
   const straight=d(t,t-3)/Math.max(.001,d(t,t-1)+d(t-1,t-2)+d(t-2,t-3));
   return extension>.20&&straight>.81 ? 1 : extension<.04||straight<.62 ? -1:0;
 });
 const center=i=>[0,5,9,13,17].reduce((acc,j)=>acc+p[j][i]/5,0);
 return {x:1-center(0)/aspect,y:center(1),separation:d(4,8)/span,
    extended:fingers.filter(a=>a===1).length,folded:fingers.filter(a=>a===-1).length,
    tipX:1-(points[4].x+points[8].x)/2,tipY:(points[4].y+points[8].y)/2};
}
export class GestureFilter {
 constructor(){this.reset()}
 reset(){
   this.last=0;this.since=0;this.count=0;this.pending='';this.held='';this.release=0;this.until=0;
   this.history=[];this.pinch=false;
 }
 update(points,now,aspect=1){
   const hand=measure(points,aspect);
   if(!hand){
     if(now-this.last>225){this.pending='';this.count=0;this.history=[];this.pinch=false}
     if(now-this.last>420)this.held='';
     return null;
   }
   if(now-this.last>275){this.history=[];this.pending='';this.count=0}
   this.last=now;
   this.history.push({x:hand.x,y:hand.y,t:now});
   this.history=this.history.filter(p=>now-p.t<355);
   const start=this.history[0],dx=hand.x-start.x,dy=hand.y-start.y;
   const fist=hand.folded>=3&&hand.extended===0;
   this.pinch=!fist&&hand.separation<(this.pinch ? .44 : .265)&&hand.extended>=1;
   let candidate=fist?'fist':this.pinch?'pinch':hand.extended===4&&hand.separation>.61?'open':'';
   const moving=this.history.length>=3&&Math.abs(dx)>.205&&Math.abs(dx)>1.7*Math.abs(dy)&&now-start.t>=80;
   if(moving&&!this.pinch&&!fist&&hand.extended>=2&&now>=this.until){
     this.pending='';this.held=candidate;this.release=0;this.history=[];this.until=now+690;
     return {name:'swipe',direction:Math.sign(dx)};
   }
   if(this.held&&candidate!==this.held){
     if(!this.release)this.release=now;
     else if(now-this.release>150)this.held='';
   }else this.release=0;
   if(!candidate||Math.abs(dx)>.105||now<this.until||candidate===this.held){this.pending='';this.count=0;return null}
   if(this.pending!==candidate){this.pending=candidate;this.since=now;this.count=1;return null}
   const dwell=candidate==='pinch'?220:335;
   if(++this.count<4||now-this.since<dwell)return null;
   this.held=candidate;this.until=now+(candidate==='pinch'?800:550);this.pending='';
   return {name:candidate,x:hand.tipX,y:hand.tipY};
 }
}
