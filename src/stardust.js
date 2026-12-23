import * as T from '../vendor/three/three.module.min.js';
const TAU=2*Math.PI;
export const polar=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
export function garland(u,phase=0) {
 const a=u*TAU*3.68+1.8+phase,r=.11+u*1.74+.075*Math.sin(Math.PI*u);
 return polar(a,r,2.38-u*4.36+.088*Math.sin(a+.8));
}
const vertex=`
attribute vec3 tint,spiral;
attribute vec3 traits;
uniform float t,unit,scatter,wish,intro,warm;
vec3 random3(vec3 h){
  h=fract(h*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yxz+33.33);
  return fract((h.xxy+h.yxx)*h.zyx);
}
vec3 twin(float v,float signum){
  float theta=.75+v*5.5,r=3.58*pow(max(0.,1.-v),1.09);
  return vec3(signum*r*cos(theta),signum*r*sin(theta),sin(v*6.28)*.53);
}
varying vec4 c;
varying float kind;
void main(){
  float member=float(gl_InstanceID);
  // 12 independently positioned lights for each sample of the branch structure.
  vec3 rnd=random3(vec3(float(gl_VertexID)*.739,member*43.75,traits.y*210.));
  vec3 q=random3(rnd*85.4791+position.zyx);
  float seed=q.x;
  bool mote=member>.5;
  kind=mote?0.:traits.z;
  float m=smoothstep(0.,1.,clamp((scatter-.1*seed)*1.112,0.,1.));
  vec3 offset=(rnd+q-1.)*vec3(.146,.094,.146);
  vec3 p=position+offset*(mote?1.:.12);
  vec3 arm=spiral+(rnd-.5)*vec3(.35,.22,.35);
  float radius=length(arm.xz);
  float a=m*(t*.14+.7/(.6+radius))+sin(m*3.14159)*(.54+seed*.93);
  p=mix(p,arm,m);
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  p.y+=sin(m*3.14159)*sin(38.*seed)*.72;
  float gathering=smoothstep(.33+seed*.19,.84+.16*q.z,intro);
  float side=mod(member,2.)*2.-1.;
  if(intro<1.){
    float lead=clamp(intro*2.35-seed*.47,0.,1.);
    vec3 from=twin(lead,side)+offset*(.31+seed*1.35);
    vec3 burst=(rnd-.5)*vec3(6.,8.,10.);
    p=mix(from,p,gathering)+burst*(4.*gathering*(1.-gathering));
  }
  vec4 v=modelViewMatrix*vec4(p,1.);
  float d=12./max(.1,-v.z);
  gl_Position=projectionMatrix*v;
  float tw=.5+.5*sin(seed*100.+t*(1.25+seed*2.22));
  float lit=.61+.34*tw;
  if(kind>1.5)lit=.64+.5*tw;
  float depth=mix(clamp(.56+(12.-abs(v.z))*.385,.043,1.03),.78,m);
  vec3 galaxy=mix(vec3(.117,.74,.68),vec3(.47,.66,1.),smoothstep(0.,2.8,radius));
  if(seed>.66)galaxy=vec3(1.,.69,.28);
  galaxy=mix(vec3(1.,.88,.55),galaxy,smoothstep(.05,1.33,radius));
  vec3 gold=mix(vec3(.96,.057,.018),vec3(1.,.64,.195),smoothstep(.29,.67,q.y));
  if(q.y>.84)gold=vec3(1.,.89,.61);
  vec3 branch=tint.r<tint.g*.67?mix(tint,gold*tint.g*1.21,warm):tint;
  vec3 color=mix(branch,galaxy*mix(.44,1.,seed),m);
  float size=mote?.005+.009*rnd.z*rnd.z:traits.x;
  if(mote)lit*=.22+.19*q.z;
  else if(kind<.5)lit*=.73;
  if(intro<1.){
    color=mix(side<0.?vec3(1.,.16,.15):vec3(1.,.75,.32),color,gathering);
    lit*=mix(.018+.18*smoothstep(.33,.59,intro),1.,gathering);
  }
  if(kind<.5)size*=mix(1.,.78,m);
  if(kind>1.5)size*=.83+.34*tw;
  size*=unit*d;
  gl_PointSize=clamp(size,1.,64.);
  c=vec4(color,lit*depth*(1.-.62*wish)*min(size*size,1.));
}`;
const fragment=`
varying vec4 c;varying float kind;
void main(){
 vec2 p=abs(gl_PointCoord*2.-1.); float r=dot(p,p);
 if(r>1.)discard;
 float k;
 if(kind<.5) k=(1.-smoothstep(.01,.95,r))*.77;
 else if(kind<1.5) k=exp(-r*5.1)*.185;
 else {
   k=exp(-r*72.)+exp(-r*6.)*.19;
   if(kind>2.5)k+=(exp(-p.x*36.)+exp(-p.y*36.))*pow(1.-sqrt(r),1.65)*.92;
 }
 gl_FragColor=vec4(c.rgb,c.a*k);
}`;
// Each point has an evergreen coordinate and a second coordinate on one of three spiral arms.
export function field(parent,rng,uniforms){
 const limit=50000;
 const pos=[],color=[],dest=[],params=[];
 const gauss=()=>rng()+rng()+rng()-1.5;
 const branches=[];
 for(let layer=0;layer<12;layer++){
   const f=(layer+.36)/11.4, n=8+layer*2;
   for(let j=0;j<n;j++){
     branches.push([(j+rng()*.44)*TAU/n+layer*2.12,2.34-f*4.69+gauss()*.19,
       (.095+1.76*f)*(.886+rng()*.19),f,.36+rng()*.48]);
   }
 }
 function add(xyz,rgb,size,type){
   if(pos.length>=limit*3)return;
   const z=rng(), arm=Math.floor(3*rng()), rr=3.25*Math.pow(rng(),.83);
   let a=arm*TAU/3+Math.log(.36+rr)*2.98+gauss()*(.17+.18/(.2+rr));
   if(rng()<.135)a+=rng()*TAU;
   const rad=rr+gauss()*.115;
   dest.push(...polar(a,rad,gauss()*(.19+.28/(1.+rr))+(z-.5)*rad*.087));
   pos.push(...xyz);color.push(...rgb);params.push(size,z,type);
 }
 for(let i=0;i<limit;i++){
   const group=rng(),p=rng();
   if(group<.755){
     const [dir,y,len,f,bend]=branches[Math.floor(rng()*branches.length)];
     const s=Math.pow(rng(),.52),twig=Math.floor(s*9)/9;
     const span=(.035+.19*(1.-twig)+.045*f), lateral=gauss()*span;
     const a=dir+.24*(1.-s)+lateral+.035*Math.sin(twig*40+dir);
     const u=len*s+gauss()*.076;
     const h=y+(.31+f*.44)*Math.pow(1.-s,1.72)+bend*.28*Math.pow(s,6)
         +.07*Math.sin(7.*dir+twig*21)+gauss()*(.087+.132*(1.-s))+Math.abs(lateral)*.3;
     const b=(.32+.77*Math.pow(p,1.5))*(.22+.88*s);
     let rgb=p<.78?[.032*b,.77*b,.41*b]:p<.96?[.12*b,1.03*b,.59*b]:[.43*b,1.0*b,.64*b];
     if(rng()<.048)rgb=[.91,.87,.45];
     add(polar(a,u,Math.min(2.455,h)),rgb,.013+rng()**2*.031,0);
   }else if(group<.866){
     const v=Math.sqrt(rng()), a=rng()*TAU, r=(.2+v*1.87)*(.36+.82*rng());
     add(polar(a,r,2.38-4.8*v),p<.72?[.05,.62,.33]:[.8,.94,.62],.009+.017*rng(),0);
   }else if(group<.932){
     const v=Math.pow(rng(),.70),a=rng()*TAU,d=.065+1.94*v;
     const x=polar(a,d*(.81+.30*rng()),2.39-v*4.8);
     add(x,p<.68?[.97,.55,.09]:[1.,.87,.41],.017+.02*rng(),0);
   }else if(group<.979){
     const u=Math.sqrt(rng()),a=u*3.68*TAU+1.8;
     const x=garland(u,gauss()*.098);
     x[1]+=.16+gauss()*.095;
     x[2]+=.027*Math.cos(a);
     add(x,p<.18?[1,.39,.1]:[1.,.77,.24],.017+rng()*.024,0);
   }else{
     const f=Math.sqrt(rng()),x=polar(rng()*TAU,(.13+f*1.82)*(.88+rng()*.24),2.42-f*4.71);
     const tone=p<.27?[1.,.16,.047]:p<.72?[1.,.64,.18]:[1.,.93,.61];
     if(p>.92)add(x,tone,.156+.185*rng(),3);
     else add(x,tone,.073+.13*rng(),2);
     if(p<.51)add(x,tone,.27+.34*rng(),1);
   }
 }
 const geom=new T.InstancedBufferGeometry();
 geom.instanceCount=12;
 for(let [k,v] of Object.entries({position:pos,tint:color,traits:params,spiral:dest}))geom.setAttribute(k,new T.Float32BufferAttribute(v,3));
 const cloud=new T.Points(geom,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
   transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false}));
 cloud.frustumCulled=false;cloud.renderOrder=2;parent.add(cloud);
 return cloud;
}
