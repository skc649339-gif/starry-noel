import * as T from '../vendor/three/three.module.min.js';

// Screen-space aurora and sparse snow occupy a separate draw pass behind the tree.
export function sky(scene, rng, uniforms){
 const veil = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
   uniforms, depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 uv0;
   void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}`,
   fragmentShader:`varying vec2 uv0;
   uniform float t,ratio,scatter;
   float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   float noise(vec2 p){vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   void main(){
     vec2 p=(uv0-.5)*vec2(max(.75,ratio),1.);
     float n=0., w=.54;
     vec2 v=p*4.+vec2(1.3,t*.009);
     for(int j=0;j<4;j++){n+=noise(v)*w;v=mat2(1.8,1.3,-1.3,1.8)*v;w*=.48;}
     float glow=exp(-3.2*length(p*vec2(1.22,.94)));
     float neb=exp(-8.*abs(p.y-.57*p.x+n*.57-.34));
     vec3 a=vec3(.004,.056,.067)+glow*vec3(.018,.257,.161);
     a+=vec3(.012,.183,.132)*n*neb+vec3(.008,.045,.021)*n;
     a+=vec3(.015,.019,.108)*scatter*(glow+n*neb);
     // Two folds of aurora, with a different falloff above and below each curtain.
     float bend=.124*sin(p.x*4.6+t*.13)+.053*sin(14.*p.x-t*.15);
     float y=uv0.y-.707+bend+.071*sin(p.x*8.+2.*n)+.24*(n-.5);
     float shade=noise(vec2(p.x*38.+n*3.1+t*.18,p.y*2.7));
     float streak=noise(vec2(p.x*178.+y*3.8+n*4.,t*.16));
     float shimmer=.56+.54*shade+.44*streak;
     float strength=(.27+.78*smoothstep(.04,.41,abs(p.x)))*shimmer;
     vec3 aur=mix(vec3(.035,.62,.39),vec3(.42,.115,.74),smoothstep(-.27,.2,p.x+.095*sin(7.*p.y+t*.29)));
     float light=exp(-abs(y)*(y>0.?9.:54.))+.26*exp(-abs(y+.056)*28.);
     a+=strength*aur*(.48*light+.14*smoothstep(-.12,.39,y));
     a+=vec3(.135,.048,.215)*(.52+n)*smoothstep(.51,1.,uv0.y);
     a+=vec3(.042,.009,.05)*(1.-smoothstep(.17,.52,uv0.y))*n;
     a+=vec3(.04,.07,.026)*exp(-22.*abs(p.y+.29))*glow;
     a*=1.-.44*smoothstep(.35,.5,abs(uv0.y-.02));
     gl_FragColor=vec4(a+(hash(gl_FragCoord.xy)-.5)*.012,1.);
   }`
 }));
 veil.frustumCulled=false;veil.renderOrder=-10;scene.add(veil);
 const g=new T.BufferGeometry(), p=[];
 for(let i=0;i<2600;i++)p.push(rng(),rng(),rng());
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const dust=new T.Points(g,new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float t,px;
   varying vec3 col;varying float shape;
   void main(){
     float d=position.z,f=fract(d*543.42),tw=.64+.36*sin(t*(.8+1.6*f)+d*273.);
     vec2 p=position.xy;
     float s;
     if(d>.995){s=22.+45.*f;shape=2.;col=vec3(.19,.12,.045)*tw;}
     else if(d>.975){s=8.+f*16.;shape=1.;col=vec3(.92,.79,.52)*tw;}
     else if(d>.78){s=1.6+f*f*6.3;shape=0.;col=mix(vec3(.43,.64,.64),vec3(1.,.84,.57),step(.38,f))*tw*.74;}
     else{s=.85+2.9*f*f;shape=0.;col=mix(vec3(.48,.91,.8),vec3(1.,.73,.32),step(.48,f))*tw*(.18+.46*f);}
     p.y=fract(p.y-t*(d>.78 && (d<.975||d>.995)?(.011+.028*f):.0009));
     p.x=fract(p.x+sin(d*42.+t*.39)*(d>.78?.024:.001));
     gl_Position=vec4(p*2.-1.,.96,1.);
     gl_PointSize=s*px;
   }`,
   fragmentShader:`varying vec3 col; varying float shape;
   void main(){vec2 p=abs(gl_PointCoord*2.-1.);float d=length(p);
     float a=1.-smoothstep(.1,.98,d);
     if(shape>.5)a=(shape>1.5)?a*a:exp(-d*6.)+max(0.,1.-p.x*1.9-p.y)*exp(-p.x*33.)+max(0.,1.-p.y*1.9-p.x)*exp(-p.y*33.);
     gl_FragColor=vec4(col,a);}`
 }));
 dust.frustumCulled=false;dust.renderOrder=-9;scene.add(dust);
 return dust;
}
