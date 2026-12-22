import {mobile} from './story.js'
import {seaView} from './earth.js'
import {T,$,v,C,pi,scene,cam,eye,hands,sun,clock,tex,mesh,at,rand,paint,clamp} from './base.js'
export const renderer=new T.WebGLRenderer({canvas:$('game'),powerPreference:'high-performance',antialias:false,alpha:false,preserveDrawingBuffer:true})
const R=renderer
R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap
let hemi,zone=0,scale=1,key,sky,quality=2,ready=false,frame=0
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const hdr=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float')
const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:0})
const bloom=new T.WebGLRenderTarget(1,1,{type:target.texture.type,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,depthBuffer:false})
const full=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D pic;'+fragmentShader,depthTest:false,depthWrite:false})
const bright=full({pic:{value:target.texture}},`
uniform vec2 unused;
void main(){
 vec2 d=.65/vec2(textureSize(pic,0));
 vec3 col=(texture2D(pic,u+d).rgb+texture2D(pic,u-d).rgb+texture2D(pic,u+vec2(d.x,-d.y)).rgb+texture2D(pic,u+vec2(-d.x,d.y)).rgb)*.25;
 float t=dot(col,vec3(.28,.57,.15));
 gl_FragColor=vec4(min(col*max(0.,(t-.79)/(t+.23)),vec3(7)),1.);
}`)
export const fx={pic:{value:target.texture},depth:{value:target.depthTexture},blur:{value:bloom.texture},res:{value:new T.Vector2()},proj:{value:new T.Vector2()},hit:{value:0},dash:{value:0},time:clock,quality:{value:2}}
const post=full(fx,`
uniform sampler2D depth,blur;
uniform float time,hit,dash,quality;
uniform vec2 res,proj;
float zAt(vec2 p){float z=texture2D(depth,p).r;return .045/(1.-z*(1.-.045/2000.));}
vec3 pos(vec2 p){return vec3((p*2.-1.)*proj,-1.)*zAt(p);}
float grain(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float contact(vec3 p,float seed){
 vec2 px=vec2(1./res.x,0.),py=vec2(0.,1./res.y);
 vec3 a=pos(u+px)-p,b=p-pos(u-px),c=pos(u+py)-p,d=p-pos(u-py);
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float rad=clamp(-p.z*.12,.024,1.6),ans=0.;
 float R=min(rad/(-p.z*proj.y)*.5,.079);
 vec2 dir=vec2(sin(seed*6.283),cos(seed*6.283));
 for(int i=0;i<12;i++){
  dir=mat2(-.737,.676,-.676,-.737)*dir;
  float k=(float(i)+.8)/12.;
  vec3 q=pos(u+dir*vec2(res.y/res.x,1.)*max(1.8/res.y,k*k*R))-p;
  float len=length(q);
  ans+=max(0.,dot(n,q)/(len+.0001)-.105)*max(0.,1.-len/rad);
 }
 return clamp(1.-ans*.155,.43,1.);
}
vec3 curve(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 v=u-.5;
 float edge=dot(v,v),seed=grain(gl_FragCoord.xy);
 vec3 p=pos(u);
 vec3 src=texture2D(pic,u).rgb;
 vec2 offset=v*edge*(.0017+.015*hit+.035*dash);
 src.r=texture2D(pic,u+offset).r;
 src.b=texture2D(pic,u-offset).b;
 if(quality>0.&&p.z>-85.)src*=contact(p,seed);
 vec3 glow=textureLod(blur,u,1.).rgb*.24+textureLod(blur,u,2.3).rgb*.29+textureLod(blur,u,3.8).rgb*.28+textureLod(blur,u,5.2).rgb*.19;
 src+=glow*.245;
 src*=1.-edge*(.83+hit*.55);
 src+=vec3(.18,.012,.001)*hit*edge*7.+vec3(.01,.24,.3)*dash*edge;
 src=curve(src*.92);
 src=mix(vec3(dot(src,vec3(.28,.59,.13))),src,1.1);
 src=pow(max(src,0.),vec3(1.085,1.055,1.03))+vec3(.002,.004,.007);
 src+=.012*(grain(gl_FragCoord.xy+fract(time)*100.)-.5)*sqrt(src);
 gl_FragColor=vec4(src,1.);
 #include <colorspace_fragment>
}`)
export function resize(q=quality){
 quality=q;let w=innerWidth,h=innerHeight
 let pixel=scale*Math.min([1,1.45,2][q],devicePixelRatio,Math.sqrt((mobile?[395000,730000,1230000]:[1020000,2250000,4500000])[q]/(w*h)))
 let a=Math.round(w*pixel),b=Math.round(h*pixel)
 R.setSize(a,b,false);cam.aspect=eye.aspect=w/h;cam.updateProjectionMatrix();eye.updateProjectionMatrix()
 fx.res.value.set(a,b);fx.quality.value=q
 target.samples=q==2&&!mobile&&a*b<3400000?4:0;target.setSize(a,b)
 bloom.setSize(Math.floor(a/3),Math.floor(b/3))
 let side=mobile?(q===2?2048:1024):[1024,2048,4096][q];if(key&&key.shadow.mapSize.x!==side){key.shadow.mapSize.setScalar(side);if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null}key.shadow.needsUpdate=true}
}
addEventListener('resize',()=>resize())
export function lights(){
 scene.fog=new T.FogExp2(0xaccad8,.0088)
 key=at(scene,new T.DirectionalLight(0xffe6be,3.35));key.position.copy(sun).multiplyScalar(115)
 key.castShadow=true;Object.assign(key.shadow.camera,{left:-49,right:49,top:48,bottom:-48,near:15,far:216});key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00016;key.shadow.normalBias=.032;key.shadow.radius=1.65
 hemi=at(scene,new T.HemisphereLight(0xcde8ff,0x877263,1.11))
 const env=tex.sky.clone();env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
 scene.environment=hands.environment=env;scene.environmentIntensity=.66;hands.environmentIntensity=1.36
 hands.environmentRotation.y=scene.environmentRotation.y=-.14
 at(hands,new T.HemisphereLight(0xadcfee,0xab7a5e,1.05))
 at(hands,new T.DirectionalLight(0xffecd6,3.6),-4,5,-2)
 at(hands,new T.DirectionalLight(0xaeebff,1.4),3,1,-4)
 tex.noise=paint(512,512,(ctx,w,h)=>{
  let ar=ctx.createImageData(w,h)
  for(let i=0;i<ar.data.length;i+=4){ar.data[i]=rand()*255;ar.data[i+1]=rand()*255;ar.data[i+2]=rand()*255;ar.data[i+3]=255}ctx.putImageData(ar,0,0)
 },true)
 sky=mesh(scene,new T.SphereGeometry(1460,52,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{grade:{value:new T.Vector3(1,1,1)},zone:{value:0},env:{value:tex.sky},noiseMap:{value:tex.noise},sun:{value:sun}},vertexShader:`
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 dir;uniform vec3 grade,sun;uniform float zone;uniform sampler2D env,noiseMap;
 float noise(vec2 p){vec2 u=floor(p),f=fract(p);return texture2D(noiseMap,(u+f*f*(3.-2.*f)+.5)/512.).r;}
 float fbm(vec2 p){return noise(p)*.45+noise(p*2.3)*.24+noise(p*5.)*.15+noise(p*11.5)*.1+noise(p*24.)*.06;}
 void main(){
 vec3 d=normalize(dir);
 vec2 uv=vec2(.810-atan(d.x,-d.z)/6.283185,.5+asin(d.y)/3.14159);
 vec3 sky=texture2D(env,uv).rgb;
 float clouds=smoothstep(.17,.53,sky.r-.27*sky.b);
 sky=pow(sky,vec3(1.15,1.02,1.00))*vec3(.72,1.04,1.17);
 float glare=max(0.,dot(d,sun));
 sky+=vec3(1.,.77,.52)*(.27*pow(glare,10.)+1.6*pow(glare,200.)+8.*pow(glare,9000.));
 vec3 center=normalize(vec3(.404,.32,-1.));
 vec3 pole=normalize(vec3(-.285,.956,.035));
 float radius=.211;
 float t=dot(d,center);
 vec3 q=(d*t-center)/radius;
 float l=dot(q,q);
 float planeDist=dot(center,pole)/dot(d,pole);
 vec3 ring=(planeDist*d-center)/radius;
 float rr=length(ring);
 float haze=smoothstep(.01,.24,d.y)*(1.-clouds*.64);
 if(t>0.&&l<1.){
 vec3 n=q-d*sqrt(1.-l);
 float h=dot(n,pole);
 float warp=fbm(n.xy*8.+h*2.)-.5;
 float lat=h+.048*warp+.027*sin(12.*h+n.x*1.5);
 float j=fbm(vec2(n.x*4.,lat*75.));
 vec3 tint=mix(vec3(.56,.29,.135),vec3(1.,.86,.59),clamp(1.25*j+.09*sin(lat*51.)+.09*sin(lat*125.),0.,1.));
 float diff=max(0.,.95*dot(n,sun)+.085);
 vec3 hazeCol=vec3(.16,.37,.62)*pow(l,6.);
 vec3 gas=tint*(diff*.97+.028)+hazeCol;
 sky=mix(sky,sky*.38+gas,haze*.95*smoothstep(0.,.008,1.-l));
 }
 if(planeDist>0.&&rr>1.23&&rr<2.28&&(l>1.||planeDist<t)){
 float stripes=noise(vec2(rr*270.,0.))*.34+.64;
 float a=(smoothstep(1.23,1.44,rr)*smoothstep(1.975,1.94,rr)+.52*smoothstep(2.0,2.02,rr)*smoothstep(2.28,2.22,rr))*stripes;
 a*=1.-.95*smoothstep(1.825,1.83,rr)*smoothstep(1.855,1.85,rr);
 a*=smoothstep(.94,1.01,length(ring+sun*max(0.,-dot(sun,ring))));
 sky=mix(sky,sky*.84+vec3(.84,.69,.45),a*haze*.76);
 }
 sky=mix(vec3(.43,.60,.705),sky,smoothstep(-.018,.16,d.y)*.94+.06);
 sky*=grade;
 if(zone==2.||zone==5.){
  float stars=smoothstep(.996,.999,texture2D(noiseMap,uv*vec2(9.,5.)).r);
  sky+=stars*vec3(.55,.7,1.)*haze;
  sky+=vec3(.02,.19,.21)*exp(-33.*abs(d.y-.43-.11*sin(d.x*5.+d.z*2.)))*haze;
 }
 gl_FragColor=vec4(sky,1.);
 }`}),0,0,0,false)
 sky.renderOrder=-200
 resize();ready=true
}
const mirrorCamera=new T.PerspectiveCamera(),mirrorTarget=new T.WebGLRenderTarget(768,480)
function reflect(){
 const mc=mirrorCamera
 mc.copy(cam);mc.position.y=-cam.position.y
 mc.rotation.set(-cam.rotation.x,cam.rotation.y,-cam.rotation.z,'YXZ')
 mc.updateMatrixWorld()
 seaView.transform.value.multiplyMatrices(mc.projectionMatrix,mc.matrixWorldInverse)
 let clip=new T.Plane(v(0,1,0),.1).applyMatrix4(mc.matrixWorldInverse)
 let cp=new T.Vector4(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
 let el=mc.projectionMatrix.elements
 let q=new T.Vector4(Math.sign(cp.x)/el[0],Math.sign(cp.y)/el[5],-1,(1+el[10])/el[14])
 cp.multiplyScalar(2/cp.dot(q));el[2]=cp.x;el[6]=cp.y;el[10]=cp.z+1.;el[14]=cp.w
 seaView.o.forEach(o=>o.visible=false)
 R.setRenderTarget(mirrorTarget);R.clear();R.render(scene,mc)
 seaView.o.forEach(o=>o.visible=true)
 seaView.texture.value=mirrorTarget.texture
}
export function draw(view=true){
 if(!ready)return
 frame++
 sky.position.copy(cam.position)
 key.target.position.copy(cam.position);key.target.updateMatrixWorld()
 key.position.copy(cam.position).addScaledVector(sun,115)
 seaView.on.value=quality===2&&cam.position.y<15&&!mobile?1:0
 if(seaView.on.value&&(frame%(mobile?5:2)===1||seaView.texture.value===null))reflect()
 R.setRenderTarget(target);R.clear()
 R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=frame===1||frame%(mobile?6:quality==2?2:4)===0||key.shadow.needsUpdate
 R.render(scene,cam)
 if(view)R.render(hands,eye)
 R.setRenderTarget(bloom);quad.material=bright;R.render(quad,ortho)
 R.setRenderTarget(null);quad.material=post
 fx.proj.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);R.render(quad,ortho)
}

export function mood(n){
 zone=n
 const [fog,dens,sunCol,skyCol,light,env,r,g,b]=[
 [0xaccad8,.0088,0xffe6be,0xcde8ff,3.35,.66,1,1,1],
 [0xe4a88b,.009,0xffbc73,0xdabbe6,3.62,.52,1.72,.68,.38],
 [0x284564,.015,0x98caff,0x617cad,1.05,.26,.08,.15,.28],
 [0xc4dcef,.012,0xfffaf0,0xbde8fc,2.7,.65,1.28,1.15,1.24],
 [0x887262,.016,0xff813b,0x889ab7,1.53,.28,.29,.074,.052],
 [0x5a5489,.009,0xffc9ad,0xc4a6f9,1.72,.38,.34,.14,.4]][n]
 scene.fog.color.setHex(fog);scene.fog.density=[.0029,.003,.005,.0037,.004,.0026][n]
 key.color.setHex(sunCol);key.intensity=light;hemi.color.setHex(skyCol)
 scene.environmentIntensity=env;hands.environmentIntensity=.68+env
 sky.material.uniforms.grade.value.set(r,g,b);sky.material.uniforms.zone.value=n
 key.shadow.needsUpdate=true
}
let budget=0,cnt=0
export function adapt(ms,reset=false){
 if(reset){cnt=budget=0;scale=1;resize();return}
 if(ms>120||ms<4)return
 budget+=ms
 if(++cnt<100)return
 const avg=budget/cnt;budget=cnt=0
 const next=avg>35?Math.max(.68,scale-.12):avg<19?Math.min(1,scale+.05):scale
 if(next!==scale){scale=next;resize()}
}
