import * as T from '../vendor/three/three.module.min.js';
import {polar,garland} from './stardust.js';
const TAU=2*Math.PI,V=(...p)=>new T.Vector3(...p);
const metalV=`
 attribute vec3 tint;
 varying vec3 color,normalV,view;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   normalV=normalize(normalMatrix*normal);view=-p.xyz;
   color=tint;
   gl_Position=projectionMatrix*p;
 }`;
const metalF=`
 varying vec3 color,normalV,view;
 uniform float visibility;
 void main(){
   vec3 n=normalize(normalV),v=normalize(view);
   if(!gl_FrontFacing)n=-n;
   vec3 l=normalize(vec3(-.45,.7,.69));
   float front=max(0.,dot(n,v)),diff=max(0.,dot(l,n));
   vec3 r=reflect(-v,n);
   float spec=pow(max(0.,dot(l,r)),38.);
   float stripe=smoothstep(.17,.36,r.y)-smoothstep(.36,.65,r.y);
   float rim=pow(1.-front,2.);
   float gleam=pow(max(0.,dot(normalize(vec3(.94,.21,.31)),r)),11.);
   vec3 finalC=color*(.4+.64*diff+.19*stripe)+vec3(1.,.84,.52)*(.45*rim+spec+.24*gleam)+vec3(.05,.03,.01);
   finalC*=clamp(.63+(12.-view.z)*.42,.08,1.);
   // Dither the receding solid layers so the light behind them remains visible.
   if(visibility<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>visibility)discard;
   gl_FragColor=vec4(finalC*(.7+.3*visibility),1.);
 }`;
// Batch the ornaments, boxes, ribbons and bows. One indexed draw per moving assembly.
class Batch{
 constructor(){this.positions=[];this.normals=[];this.colors=[];this.ids=[]}
 put(g,c,mat){
   if(mat)g.applyMatrix4(mat);
   if(!g.attributes.normal)g.computeVertexNormals();
   let offset=this.positions.length/3;
   for(let i=0;i<g.attributes.position.count;i++){
     this.positions.push(...V().fromBufferAttribute(g.attributes.position,i).toArray());
     this.normals.push(...V().fromBufferAttribute(g.attributes.normal,i).toArray());
     this.colors.push(...c);
   }
   if(g.index)for(let j of g.index.array)this.ids.push(j+offset);
   else for(let j=0;j<g.attributes.position.count;j++)this.ids.push(j+offset);
   g.dispose();
 }
 build(parent,uniforms){
   const g=new T.BufferGeometry();
   for(let [k,v] of Object.entries({position:this.positions,normal:this.normals,tint:this.colors}))g.setAttribute(k,new T.Float32BufferAttribute(v,3));
   g.setIndex(this.ids);
   const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:metalV,fragmentShader:metalF,side:T.DoubleSide,uniforms}));
   mesh.frustumCulled=false;parent.add(mesh);return mesh;
 }
}
const gold=[.98,.64,.19],cream=[1.,.87,.52],red=[.82,.019,.04],ruby=[.75,.023,.032],white=[.9,1.,.91],evergreen=[.02,.35,.22];
function transform(at,ry=0,rz=0){return new T.Matrix4().makeRotationFromEuler(new T.Euler(0,ry,rz,'YXZ')).setPosition(...at)}
function facets(batch,mat,r){
 const pts=[],face=[0,0,r*.36];
 for(let i=0;i<10;i++){let angle=i*TAU/10,r0=r*(i%2?.46:1);pts.push([Math.sin(angle)*r0,Math.cos(angle)*r0,0])}
 for(let i=0;i<10;i++){
   const a=pts[i],b=pts[(i+1)%10],tri=new T.BufferGeometry();
   tri.setAttribute('position',new T.Float32BufferAttribute([...face,...b,...a,0,0,-.3*r,...a,...b],3));
   batch.put(tri,i%2?cream:[1.,.55,.1],mat);
 }
}
function stream(batch,fn,width,c,n=360){
 let coords=[],ids=[];
 for(let i=0;i<=n;i++){
   const u=i/n,p=V(...fn(u)),v=width(u);
   coords.push(...p.clone().add(v).toArray(),...p.sub(v).toArray());
   const k=i*2;
   if(i>0)ids.push(k-2,k-1,k,k-1,k+1,k);
 }
 let g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(ids);batch.put(g,c);
}
function wrap(batch){
 function point(u,off){
   let a=1.8+u*3.68*TAU,twist=.67*Math.sin(2.55*a)+.21;
   const p=V(...garland(u));
   const radial=V(Math.sin(a),0,Math.cos(a));
   const v=V(0,Math.cos(twist),0).addScaledVector(radial,Math.sin(twist));
   return [p.addScaledVector(v,off).toArray(),v];
 }
 const range=u=>.018+.043*Math.sqrt(u);
 stream(batch,u=>garland(u),u=>point(u,0)[1].multiplyScalar(range(u)),red);
 for(let s of [-1,1]){
   stream(batch,u=>point(u,range(u)*s)[0],u=>point(u,0)[1].multiplyScalar(.008),gold);
 }
 stream(batch,u=>{let p=garland(u,.065);p[1]+=.178+.036*Math.sin(u*16);return p},u=>V(0,.012+.004*u,0),cream);
}
function gifts(b){
 function box(x,z,s,a,c,t,h=1){
   const y=-2.69+s*h/2,mat=transform([x,y,z],a);
   function part(w,H,d,dx,dy,dz,col){b.put(new T.BoxGeometry(s*w,s*H,s*d).translate(s*dx,s*dy,s*dz),col,mat)}
   part(1,h,1,0,0,0,c);part(1.07,.19,1.07,0,h*.5-.07,0,c.map(v=>v*1.25));
   part(.172,h+.04,1.08,0,.01,0,t);part(1.08,h+.05,.172,0,.01,0,t);
   for(let k of [-1,1]){
     let curve=new T.CatmullRomCurve3([[0,0,0],[k*.14,.22,.01],[k*.33,.23,0],[k*.31,.09,.01],[0,.025,0]].map(([X,Y,Z])=>V(X*s,(h*.5+.04+Y)*s,Z*s)));
     b.put(new T.TubeGeometry(curve,14,s*.042,5,false),t,mat);
   }
 }
 box(-1.37,.65,.48,-.19,ruby,gold,.93);
 box(-.9,1.08,.34,.1,gold,red,.93);
 box(-1.81,.4,.31,-.35,evergreen,cream,1.24);
 box(1.19,.79,.51,.32,evergreen,gold,1.05);
 box(1.67,.7,.41,-.32,red,cream,.8);
 box(.78,1.36,.35,-.36,ruby,gold,.79);
 box(.38,1.41,.26,.2,cream,ruby,1.08);
 box(-.15,1.36,.34,.24,evergreen,gold,.81);
}

function flake(b,mat,r){
 for(let i=0;i<6;i++){
   const base=mat.clone().multiply(new T.Matrix4().makeRotationZ(i*TAU/6));
   b.put(new T.BoxGeometry(r*.103,r,.007).translate(0,r/2,0),white,base);
   for(let d of [-1,1])b.put(new T.BoxGeometry(r*.095,.42*r,.009).translate(0,r*.21,0).rotateZ(d*.77).translate(0,r*.48,0),white,base);
 }
}
function halo(parent,uniforms,at,r,top=false){
 const m=new T.Mesh(new T.PlaneGeometry(r,r),new T.ShaderMaterial({
   uniforms:{...uniforms,top:{value:top?1:0}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy;gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec2 p;uniform float top,t,visibility;
   void main(){
     vec2 v=abs(p);
     float r=length(v),a=.16*exp(-r*r*3.5)+.46*exp(-r*r*21.);
     if(top>.5){
       float x=atan(p.y,p.x);
       a+=pow(max(.0,cos(10.*x+.12*sin(t))),26.)*exp(-r*5.)*.51;
       a+=pow(max(.0,cos(4.*x)),80.)*exp(-r*4.5)*.43;
       a+=exp(-v.y*180.)*exp(-r*4.)*.69;
     }else a=exp(-r*r*4.5)*.94;
     gl_FragColor=vec4(1.,.54,.105,a*visibility*(1.-smoothstep(.72,1.,r))*(.93+.07*sin(t*2.)));
   }`
 }));
 m.position.copy(at);m.renderOrder=4;parent.add(m);return m;
}
export function ornaments(tree,staticGroup,rng,uniforms){
 const b=new Batch(),base=new Batch(),star=new Batch();
 wrap(b);
 for(let i=0;i<108;i++){
   const v=Math.sqrt((i+.6)/108),a=i*2.39996+.18;
   const where=polar(a,.129+1.875*v,2.36-v*4.6+Math.sin(i)*.074);
   const sz=(.038+.049*rng())*(.63+.51*v);
   const model=transform(where,a);
   if(i%11===4)flake(b,model,.112+.026*rng());
   else if(i%8===5)facets(b,transform(where,a,.22*Math.sin(i)),.109);
   else{
     b.put(new T.SphereGeometry(sz,16,12),i%7<4?red:i%7===6?cream:gold,model);
     b.put(new T.CylinderGeometry(sz*.29,sz*.38,sz*.36,7).translate(0,sz,0),gold,model);
   }
 }
 gifts(base);
 base.put(new T.CylinderGeometry(.121,.192,.72,12).translate(0,-2.4,0),[.33,.15,.06]);
 facets(star,new T.Matrix4(),.396);
 b.build(tree,uniforms);
 base.build(staticGroup,uniforms);
 const topper=star.build(staticGroup,uniforms);topper.position.set(0,2.72,0);
 halo(staticGroup,uniforms,V(0,2.72,0),2.12,true);
 halo(staticGroup,uniforms,V(-.125,2.82,.17),.26);
 return topper;
}
export function footing(parent,rng,uniforms){
 const p=[];
 for(let i=0;i<6900;i++){
    let a=rng()*TAU,r=.2+2.75*rng();
    if(i%2===0)r=[1.76,2.05,2.22,2.27][i%7%4]+(rng()+rng()-1)*.055;
    p.push(...polar(a,r,-2.71+rng()*.075));
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const ground=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`uniform float unit,visibility,t;varying float a;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);
   float k=fract(abs(position.x*31.65+position.y*26.));
   gl_Position=projectionMatrix*p;
   gl_PointSize=max(1.,unit*(.008+.025*k)*12./-p.z);
   a=(.21+.24*k+.17*sin(k*40.+t*2.))*visibility;
   }`,
   fragmentShader:`varying float a;void main(){gl_FragColor=vec4(1.,.67,.265,a*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`
 }));ground.renderOrder=1;parent.add(ground);
}
