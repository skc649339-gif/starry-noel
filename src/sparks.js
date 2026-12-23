import * as T from '../vendor/three/three.module.min.js';
// Opening comets and shells. Normalized coordinates keep the bursts in the side margins.
export function sparks(scene,root,rng,uniforms){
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
 for(let j=0;j<4;j++)for(let i=0;i<120;i++){
   const a=rng()*6.28318,speed=.24+.76*Math.sqrt(rng());
   for(let n=0;n<12;n++)shells.push(a,speed,j+n/12);
 }
 const fireworks=points(shells,`
   uniform float t,px,ratio,festival;
   varying vec3 color;varying float intensity,head;
   void main(){
     float burst=floor(position.z),tail=fract(position.z);
     float age=mod(t-2.65-burst*1.91,12.6);
     float at=age-tail*.235;
     float side=mod(burst,2.)*2.-1.;
     float angle=position.x;
     float r=(1.-exp(-max(at,0.)*2.1))*position.y;
     float spread=.26+.052*cos(burst*2.1);
     vec2 center=vec2(side*(ratio>1.?.61:.68),.33+.13*sin(burst*2.));
     vec2 p=vec2(cos(angle),sin(angle))*r*spread;
     p.y-=.102*at*at;
     p*=vec2(min(1.,1./ratio),min(1.,ratio));
     gl_Position=vec4(center+p,.9,1.);
     gl_PointSize=(1.7+1.8*position.y)*px*(1.-.39*tail);
     color=burst<.5?vec3(1.,.66,.31):burst<1.5?vec3(1.,.39,.21):burst<2.5?vec3(.39,.79,.89):vec3(1.,.78,.43);
     head=0.;
     intensity=step(0.,at)*(1.-smoothstep(.25,1.68,age))*(1.-tail)*(.42+.51*position.y)*festival;
     if(intensity<.001)gl_Position=vec4(2.,2.,2.,1.);
   }`,scene);
 return {twins,fireworks};
}
