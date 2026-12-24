import * as T from '../vendor/three/three.module.min.js';
const TAU=2*Math.PI;
export const polar=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
export function garland(u,phase=0) {
 const a=u*TAU*3.68+1.8+phase,r=.11+u*1.74+.075*Math.sin(Math.PI*u);
 return polar(a,r,2.38-u*4.36+.088*Math.sin(a+.8));
}
const vertex=`
attribute vec3 tint,spiral,traits;
attribute vec4 pathData;
uniform float t,unit,scatter,wish,intro,warm;
vec3 random3(vec3 h){
  h=fract(h*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yxz+33.33);
  return fract((h.xxy+h.yxx)*h.zyx);
}
vec3 twin(float v,float signum){
  float theta=.53+v*(5.35+2.2*v);
  float r=2.01*(1.-v*v)*(.9+.1*cos(v*6.283));
  return vec3(signum*r*cos(theta),signum*r*sin(theta)*1.18,signum*sin(v*6.28)*.41);
}
varying vec4 c;
varying float kind;
void main(){
  float member=float(gl_InstanceID);
  vec3 rnd=random3(vec3(float(gl_VertexID)*.739,member*43.75,traits.y*210.));
  vec3 q=random3(rnd*85.4791+position.zyx);
  float seed=q.x;
  bool mote=member>.5;
  kind=mote?0.:traits.z;
  vec3 offset=(rnd+q-1.)*vec3(.133,.086,.133);
  vec3 p=position+offset*(mote?1.:.12);
  float radius=spiral.x;
  float m=0.,flight=0.;
  // Each branch peels off in a separate wave. The same path runs backwards on return.
  // The endpoints depend on phase only. A long time spent in a mode cannot wind up the angle.
  if(scatter>0.){
    float lag=pathData.w+.068*q.z;
    float arrive=.795+.15*traits.y+.05*q.x;
    float u=clamp((scatter-lag)/(arrive-lag),0.,1.);
    m=u*u*(3.-2.*u);
    flight=4.*m*(1.-m);
    float fan=spiral.z;
    float r0=pathData.x;
    // Turn with the whole disk, even when adjacent tiers leave the tree at different times.
    // Lock to an arm before reaching full radius; the same narrowing throat gathers on return.
    float orbitPhase=scatter*scatter*(3.-2.*scatter);
    float lo=(1.-m)*(1.-m);
    float lockArm=1.-lo*lo;
    float a=pathData.y+(pathData.z-3.28)*lockArm+3.28*orbitPhase;
    float lane=sin(pathData.y+3.7*radius);
    float aperture=.35+.65*orbitPhase;
    float radial=(1.-lockArm)*r0+lockArm*aperture*radius;
    radial+=flight*(.044*lane+.11*fan);
    a+=flight*(.32-.39*fan+.095*lane-.13*q.x);
    vec2 spoke=vec2(sin(a),cos(a));
    vec2 normal=vec2(spoke.y,-spoke.x);
    vec2 side=(rnd.xz-.5)*vec2(.088+.14*fan,.11+.21*fan);
    p.xz=spoke*(radial+side.x*m)+normal*(side.y*m+flight*(q.z-.5)*.086)
         +(1.-m)*offset.xz*(mote?1.:.12);
    float lift=sin(3.*a-1.62*radius-6.2*orbitPhase);
    float diskY=spiral.y+(rnd.y-.5)*(.106+.14*fan);
    p.y=p.y*lo*(1.-.68*m)+diskY*m+flight*(.43*lift+.13*(fan-.5));
  }
  float settle=1.,shock=0.;
  if(intro<1.){
    float age=clamp((intro-.055)/.414,0.,1.);
    float lead=max(0.,age-seed*.35*(1.-smoothstep(.70,1.,age)));
    vec3 comet=twin(lead,mod(member,2.)*2.-1.)+offset*(.36+seed*1.94);
    // A bright shell opens quickly. Each branch settles independently from its own arc.
    float burst=clamp((intro-.468-.057*q.y)/.213,0.,1.);
    shock=1.-(1.-burst)*(1.-burst)*(1.-burst);
    settle=smoothstep(.598+.092*q.z,.84+.159*seed,intro);
    vec3 direction=normalize(rnd-.5+vec3(.001));
    float reach=(.62+2.44*q.x)*shock;
    vec3 flightPos=comet+direction*reach*vec3(1.,1.24,.91);
    flightPos.y-=.42*shock*shock;
    p=mix(flightPos,p,settle);
  }
  vec4 v=modelViewMatrix*vec4(p,1.);
  float d=12./max(.1,-v.z);
  gl_Position=projectionMatrix*v;
  float tw=.5+.5*sin(seed*100.+t*(1.25+seed*2.22));
  float lit=.6+.34*tw;
  if(kind>1.5)lit=.7+.58*tw;
  float depth=mix(clamp(.545+(12.-abs(v.z))*.39,.043,1.03),.81,m);
  vec3 galaxy=mix(vec3(.055,.83,.78),vec3(.51,.52,1.),smoothstep(.3,3.2,radius));
  if(seed>.74)galaxy=vec3(1.,.68,.28);
  galaxy=mix(vec3(1.,.836,.49),galaxy,smoothstep(.19,1.15,radius));
  vec3 gold=mix(vec3(1.,.065,.021),vec3(1.,.65,.22),smoothstep(.28,.67,q.y));
  if(q.y>.84)gold=vec3(1.,.904,.65);
  vec3 branch=tint.r<tint.g*.67?mix(tint,gold*tint.g*1.18,warm):tint;
  vec3 color=mix(branch,galaxy*mix(.5,1.,seed),m);
  if(flight>0.){
    float crest=1.-smoothstep(.015,.117,abs(m-.56-.08*(q.z-.5)));
    vec3 trail=mix(vec3(1.,.345,.069),vec3(.087,.79,1.),smoothstep(.22,.85,m));
    color=mix(color,trail,flight*.51);
    lit*=1.-.546*flight;
    lit*=1.+.39*crest;
  }
  float size=mote?.0043+.0098*rnd.z*rnd.z:traits.x;
  if(mote)lit*=.235+.215*q.z;
  else if(kind<.5)lit*=.714;
  if(intro<1.){
    vec3 coal=mod(member,2.)<.5?vec3(1.,.15,.073):vec3(1.,.72,.21);
    color=mix(mix(coal,vec3(1.,.74,.36),shock*.58),color,settle);
    float tail=(1.-seed)*.008*smoothstep(.056,.125,intro);
    lit*=mix(mix(tail,.66,shock*shock),1.,settle);
  }
  if(kind<.5)size*=mix(1.,.86,m);
  if(kind>1.5)size*=.94+.43*tw;
  size*=unit*d;
  gl_PointSize=clamp(size,1.,84.);
  float quietCore=1.-.29*m*(1.-smoothstep(.015,.54,radius));
  c=vec4(color,lit*depth*(1.-.62*wish)*min(size*size,1.)*quietCore);
}`;
const fragment=`
varying vec4 c;varying float kind;
void main(){
 vec2 p=abs(gl_PointCoord*2.-1.); float r=dot(p,p);
 if(r>1.)discard;
 float k;
 if(kind<.5) k=.805*(1.-smoothstep(.018,.98,r));
 else if(kind<1.5) k=.113*exp(-r*3.4)+.182*exp(-r*17.);
 else {
   // Tight luminous core and two halos with a gentle falloff, only on the sparse lamps.
   k=exp(-r*98.)+.27*exp(-r*16.)+.09*exp(-r*3.6);
   if(kind>2.5)k+=(exp(-p.x*49.)+exp(-p.y*49.))*pow(1.-sqrt(r),1.7)*.91;
 }
 gl_FragColor=vec4(c.rgb,c.a*k);
}`;

// Each point has an evergreen coordinate and a second coordinate on one of three spiral arms.
export function field(parent,rng,uniforms){
 const limit=50000;
 const pos=[],color=[],dest=[],params=[],paths=[];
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
   // Keep the arm index continuous around the seam, and a little denser near its crest.
   const z=rng(),r0=Math.hypot(xyz[0],xyz[2]),a0=Math.atan2(xyz[0],xyz[2]);
   const depth=Math.max(0,Math.min(1,(2.45-xyz[1])/4.9)),fan=rng()**2;
   const rr=.025+3.19*(rng()<.58?rng()**.82:(.5*depth+.5*rng())**1.27);
   const pitch=3.28*Math.log(.36+rr),lead=a0+4.52-.42*rr+.45*depth;
   const angle=pitch+Math.round((lead-pitch)*3/TAU)*(TAU/3)+gauss()*(.079+.4*fan+.124/(.3+rr));
   paths.push(r0,a0,angle-a0,.155*depth+.047*fan);
   dest.push(rr,gauss()*(.094+.26*fan+.12/(.47+rr)),fan);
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
 geom.setAttribute('pathData',new T.Float32BufferAttribute(paths,4));
 for(let [k,v] of Object.entries({position:pos,tint:color,traits:params,spiral:dest}))geom.setAttribute(k,new T.Float32BufferAttribute(v,3));
 const cloud=new T.Points(geom,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
   transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false}));
 cloud.frustumCulled=false;cloud.renderOrder=2;parent.add(cloud);
 return cloud;
}
