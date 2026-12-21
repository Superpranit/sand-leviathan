import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const V=T.Vector3, ease=T.MathUtils.smoothstep
// Each ring follows a continuous spine. The eclipse sits at local z=0.
const vs=`
uniform mat4 decode;
uniform vec3 spine[36],rightDir[36],upDir[36];
varying vec3 P,N,C;varying float radius,depth;varying vec2 UV;
void main(){
 vec3 v=(decode*vec4(position,1.)).xyz;
 depth=(12.526-v.z)*.163; radius=length(v.xy);
 float f=clamp(depth*35./4.06,0.,34.999);
 int i=int(f);f=fract(f);
 vec3 X=normalize(mix(rightDir[i],rightDir[i+1],f));
 vec3 Y=normalize(mix(upDir[i],upDir[i+1],f));
 P=mix(spine[i],spine[i+1],f)+.148*(X*v.x+Y*v.y);
 N=normalize(mat3(X,Y,cross(X,Y))*normal);
 C=color.rgb;UV=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`
const fs=`
uniform sampler2D skin,bump;
uniform bool tooth;
uniform vec3 eye;
uniform float clock;
varying vec3 P,N,C;varying float radius,depth;varying vec2 UV;
void main(){
 if(P.z<0.)discard;
 vec3 n=normalize(N),v=normalize(eye-P),c=C;
 if(!tooth){
   vec3 a=dFdx(P),b=dFdy(P);
   vec2 s=dFdx(UV),t=dFdy(UV);
   vec3 x=cross(b,n)*s.x+cross(n,a)*t.x,y=cross(b,n)*s.y+cross(n,a)*t.y;
   vec3 m=texture2D(bump,UV).xyz*2.-1.;
   n=normalize(n*m.z+.82*(m.x*x+m.y*y)*inversesqrt(max(1.e-14,max(dot(x,x),dot(y,y)))));
   c*=texture2D(skin,UV).rgb;
 }else c=mix(c,vec3(.88,.61,.33),.48);
 vec3 lamp=normalize(vec3(-.65,.68,.25+sin(clock*1.2)*.28));
 float light=max(0.,dot(n,lamp));
 float rim=pow(max(0.,1.-abs(dot(n,v))),3.);
 float back=pow(max(dot(n,normalize(vec3(1.,-.18,-.45))),0.),2.);
 float inside=smoothstep(.32,1.08,radius);
 vec3 lit=c*(vec3(.19,.071,.029)+light*vec3(2.8,1.35,.55)+back*vec3(3.,.82,.15));
 lit+=vec3(1.,.48,.16)*(.18+light)*rim*(tooth?.095:1.2);
 lit*=mix(.001,.68,inside*inside)*(tooth?.51:1.);
 lit+=vec3(2.,.53,.046)*exp(-P.z*32.)*inside;
 lit*=smoothstep(.0,.04,P.z);
 gl_FragColor=vec4(lit,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export async function build(root,renderer){
 let data=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(window.GLB||'sandworm.glb')
 data.scene.updateMatrixWorld(true)
 const worm=new T.Group();root.add(worm)
 const create=()=>Array.from({length:36},()=>new V())
 const S=create(),X=create(),Y=create(),eye=new V(),clock={value:0}
 data.scene.traverse(o=>{
  if(!o.isMesh)return
  let mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,vertexColors:true,side:T.DoubleSide,uniforms:{
   decode:{value:o.matrixWorld.clone()},skin:{value:o.material.map},bump:{value:o.material.normalMap},tooth:{value:!o.material.map},eye:{value:eye},clock,
   spine:{value:S},rightDir:{value:X},upDir:{value:Y}
  }})
  const part=new T.Mesh(o.geometry,mat);part.frustumCulled=false;worm.add(part)
 })
 // Ballistic spill of amber grains from the lip, driven by elapsed time.
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:24000},Math.random),3))
 const sand=new T.Points(g,new T.ShaderMaterial({uniforms:{clock,head:{value:S[0]},dpr:{value:renderer.getPixelRatio()}},depthWrite:false,transparent:true,
 vertexShader:`uniform vec3 head;uniform float clock,dpr;varying float alpha;
 void main(){
  float a=position.x*6.283,t=fract(position.y+clock*.72),r=position.z;
  vec3 p=head+vec3(cos(a),sin(a),0.)*(.16+.05*r+.16*t*r);
  p.z-=.11*r+.32*t;p.y-=t*t*.72;p.x+=t*t*.24;
  alpha=(1.-t)*smoothstep(0.,.15,p.z);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(dpr*(.5+r)/max(.1,-eye.z),.6,4.);
 }`,fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(1.,.69,.3,alpha*.78);}`}))
 sand.frustumCulled=false;worm.add(sand)
 const shadow=new T.Mesh(new T.CircleGeometry(.171,80),new T.MeshBasicMaterial({color:0x090200,side:T.DoubleSide}));worm.add(shadow)
 const Tn=new V(),up=new V(0,1,0),base=new V(0,.232,0),nose=new V()
 return (t,camera,reduce)=>{
  clock.value=t;worm.visible=t>3&&t<12
  if(!worm.visible)return
  camera.getWorldPosition(eye);root.worldToLocal(eye)
  const rise=ease(t,3,7.5),lunge=reduce?0:ease(t,9.12,11.45)**2
  const sway=Math.sin(t*1.53)*.035
  nose.set(sway*rise,.232-rise*(.238+.018*Math.cos(t*1.6)),T.MathUtils.lerp(-.12,Math.min(.41,eye.z*.43),rise))
  nose.lerp(eye,lunge*.99)
  shadow.position.set(nose.x,nose.y,.0001);shadow.scale.setScalar(ease(t,3.4,4.35))
  for(let i=0;i<36;i++){
   let u=i*4.06/35,p=S[i],k=ease(u,.155,Math.max(.47,nose.z+.16))
   p.copy(nose);p.z-=u
   p.x+=k*(-nose.x+.035*rise*Math.sin(u*7)*Math.sin(t*.85))*(1-lunge)
   p.y+=(base.y-nose.y)*k*(1-lunge)
   if(p.z<.079){let w=ease(p.z,-.06,.079);p.x*=w;p.y=T.MathUtils.lerp(base.y,p.y,w)}
  }
  for(let i=0;i<36;i++){
   Tn.subVectors(S[Math.max(0,i-1)],S[Math.min(i+1,35)]).normalize()
   X[i].crossVectors(up,Tn).normalize();Y[i].crossVectors(Tn,X[i]).normalize()
  }
 }
}
