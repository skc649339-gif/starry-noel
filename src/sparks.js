import * as T from '../vendor/three/three.module.min.js';
// Opening comets and shells. Normalized coordinates keep the bursts in the side margins.
export function sparks(scene,root,rng,uniforms,spinner){
 function points(data,vertexShader,parent){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(data,3));
   const cloud=new T.Points(g,new T.ShaderMaterial({
     uniforms,vertexShader,fragmentShader:`
        varying vec3 color;varying float intensity,head;
        void main(){
          vec2 p=abs(gl_PointCoord*2.-1.);
          float r=length(p);if(r>1.)discard;
          float a=exp(-r*r*4.5);
          if(head>.5)a=exp(-r*7.)+exp(-min(p.x,p.y)*55.)*pow(1.-r,2.);
          gl_FragColor=vec4(color,intensity*a);
        }`,
     transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending
   }));
   cloud.frustumCulled=false;cloud.renderOrder=parent===scene?-6:4;parent.add(cloud);return cloud;
 }
 const trail=[],shells=[];
 for(let i=0;i<2400;i++)trail.push(Math.floor(i/2)/1200,i%2?1:-1,rng());
 const twins=points(trail,`
   uniform float intro,unit;
   varying vec3 color;varying float intensity,head;
   void main(){
     float time=clamp(intro*2.35-position.x*.31,0.,1.);
     float a=.75+time*5.5,r=3.58*pow(max(0.,1.-time),1.09);
     vec3 at=vec3(position.y*r*cos(a),position.y*r*sin(a),sin(time*6.28)*.53);
     at.xy+=(position.z-.5)*vec2(cos(position.z*193.),sin(position.z*193.))*position.x*.23;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
     head=position.x==0.?1.:0.;
     color=position.y<0.?vec3(1.,.12,.19):vec3(1.,.74,.23);
     if(head>.5)color=mix(color,vec3(1.),.42);
     intensity=(head>.5?1.8:(1.-position.x)*.74)*(1.-smoothstep(.41,.55,intro));
     gl_PointSize=unit*(head>.5?1.27:(.039+position.z*.047)*(1.-.7*position.x));
   }`,root);
 // Fibonacci shells: a pearl at the head, a cooling trail, then drifting embers.
 for(let j=0;j<4;j++)for(let i=0;i<156;i++){
   const z=(i+.5)/78-1,angle=i*2.399963+j*.943+rng()*.055;
   const speed=Math.sqrt(1-z*z)*(.83+.17*rng())*(i%4?.98:.62);
   for(let n=0;n<18;n++)shells.push(angle,speed,j+n/18);
 }
 const fireworks=points(shells,`
   uniform float t,px,ratio,festival,turned;
   varying vec3 color;varying float intensity,head;
   void main(){
     float burst=floor(position.z),tail=fract(position.z);
     float age=mod(t-2.69-burst*2.21,11.);
     float seed=fract(position.x*5.789);
     float side=mod(burst,2.)*2.-1.;
     float at=max(0.,age-tail*(.143+.193*seed)-seed*.036);
     float angle=position.x+.084*at*seed;
     float r=(1.-exp(-at*2.72))*position.y;
     float spread=.296+.046*cos(burst*2.1);
     vec2 center=vec2(side*(ratio>1.?.633:.65),.318+.115*sin(burst*2.));
     vec2 p=vec2(cos(angle),sin(angle))*r*spread;
     p.y-=.084*at*at;
     p.x+=.013*at*at;
     p*=vec2(min(1.,1./ratio),min(1.,ratio));
     p+=center;gl_Position=vec4(turned>.5?vec2(-p.y,p.x):p,.9,1.);
     vec3 base=burst<.5?vec3(.96,.53,.17):burst<1.5?vec3(1.,.16,.07):burst<2.5?vec3(.17,.73,.86):vec3(1.,.67,.19);
     float sparkle=.5+.5*sin(23.*age+seed*59.);
     float life=(1.-smoothstep(.31+seed*.27,1.2+seed*.8,age))*step(.0001,at);
     head=tail<.03 && seed>.79?1.:0.;
     color=mix(base,vec3(1.,.94,.72),(.5+.46*seed)*exp(-5.*tail));
     gl_PointSize=(head>.5?10.+sparkle*6.:(tail<.03?4.2:2.34)) * px*(1.-.42*tail);
     intensity=life*(1.-tail)*(.41+.49*position.y)*festival;
     intensity*=tail<.03?1.+sparkle:.83-.33*smoothstep(.21,.96,age);
     if(intensity<.001)gl_Position=vec4(2.,2.,2.,1.);
   }`,scene);
 // A pearl traces each spiral during the crossing. Evaluating the streak from the same
 // progress as the main field lets it retrace its path exactly when the user reverses.
 const beads=[];
 for(let j=0;j<3;j++)for(let i=0;i<480;i++)beads.push(i/480,j,rng());
 const streams=points(beads,`
   uniform float scatter,unit;
   varying vec3 color;varying float intensity,head;
   void main(){
     float phase=smoothstep(.045,.96,scatter);
     float trail=position.x,noise=position.z;
     float launch=smoothstep(0.,.67,phase);
     float s=clamp(phase-trail*.42,0.,1.);
     float radius=.115+s*3.15;
     float angle=2.094395*position.y+3.28*log(.36+radius)+3.28*(phase-1.);
     float r=radius*(.52+.48*phase);
     float y=(1.-launch)*(.36+.73*position.y)+.27*sin(3.*angle-1.62*radius-6.2*phase)*4.*phase*(1.-phase);
     vec3 p=vec3(sin(angle)*r,y,cos(angle)*r);
     p+=(noise-.5)*vec3(cos(124.*noise),sin(78.*noise),cos(76.*noise))*(.044+.245*trail);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     head=trail==0.?1.:0.;
     color=mix(vec3(1.,.44,.11),vec3(.23,.97,1.),smoothstep(.32,.81,phase));
     if(head>.5)color=mix(color,vec3(1.),.55);
     float life=smoothstep(.045,.34,phase)*(1.-smoothstep(.78,1.,phase))*smoothstep(.012,.095,s);
     intensity=life*(head>.5?2.1:(1.-trail)*(1.-trail)*.88);
     gl_PointSize=unit*(head>.5?1.12:(.043+.061*noise)*(1.-.56*trail));
   }`,spinner);
 return {twins,fireworks,streams};
}
