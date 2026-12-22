import {T,scene,cam,tex,geo,mesh,mat,at,group,paint,obstacle,clock,sun,rand,r,fb,noise,v,C,clamp,mix,sm,tau,pi,pick} from './base.js'
import {mobile,roads,sites,caches} from './story.js'
export const coast=()=>1030
const N=640,L=1056,S=L*2/N,H=new Float32Array((N+1)**2)
const edges=roads.map(([a,b])=>{let [x,z]=sites[a],dx=sites[b][0]-x,dz=sites[b][1]-z;return [x,z,dx,dz,1/(dx*dx+dz*dz)]})
export function road(x,z){
 let near=1e9
 for(let i=0;i<edges.length;i++){
 let e=edges[i],u=x-e[0],w=z-e[1],k=clamp((u*e[2]+w*e[3])*e[4])
 near=Math.min(near,(u-e[2]*k)**2+(w-e[3]*k)**2)
 }
 return Math.sqrt(near)
}
function base(x,z){
 const d=Math.hypot(x,z),h=sm(952,590,d)
 return 4.5+Math.max(0,916-d)*.041+9*h+15*noise(x*.004,z*.004)*h+sm(-260,-720,z)*56
}
const pads=[...sites,...caches].map(([x,z])=>[x,z,base(x,z)])
function height(x,z,trail){
 let edge=Math.hypot(x,z)+43*noise(x*.008,z*.008)+22*noise(x*.021,z*.021)
 let h=base(x,z)
 let ridge=(1-Math.abs(fb(x*.0046+5,z*.0054,4)))**3*sm(955,676,edge)
 let off=sm(5,78,trail)
 h+=off*(ridge*(65+36*noise(x*.006,z*.006))+14*fb(x*.02,z*.02,4))+sm(4,16,trail)*1.6*noise(x*.052,z*.052)
 const bay=Math.min(Math.hypot(x*.84,z*.85)-148,Math.hypot(x-220,z-900)-200,Math.hypot(x+822,z-120)-155,940-edge)
 h=mix(Math.min(h,Math.max(-12,bay*.37)),h,1-sm(8,54,trail))
 for(let i=0;i<pads.length;i++){
  let a=pads[i],d=(x-a[0])**2+(z-a[1])**2
  if(d<3600)h=mix(a[2],h,sm(26,60,Math.sqrt(d)))
 }
 return h+.18*noise(x*.094,z*.094)
}
export function ground(x,z){
 const u=clamp((x+L)/S,0,N-.001),v=clamp((z+L)/S,0,N-.001),i=u|0,j=v|0,k=i+j*(N+1),a=u-i,b=v-j
 return a+b<1?H[k]+a*(H[k+1]-H[k])+b*(H[k+N+1]-H[k]):H[k+N+2]+(1-a)*(H[k+N+1]-H[k+N+2])+(1-b)*(H[k+1]-H[k+N+2])
}
// Share the land shader's shoreline and path masks with foot contacts.
const grassMask=(x,z,h,d)=>sm(3.4,8,d+noise(x*.13,z*.13)*1.5)*sm(1,5,h)
export function surfaceAt(x,z,y){
 const h=ground(x,z)
 if(y>h+.1)return 'stone'
 if(sm(4,.4,h)>.42)return 'sand'
 if(z< -460&&x> -65&&h>40)return 'snow'
 return grassMask(x,z,h,road(x,z))>.47?'grass':'stone'
}
export const lamps={value:new T.Vector4()}
function land(){
 let g=new T.PlaneGeometry(L*2,L*2,N,N).rotateX(-pi/2),p=g.attributes.position,cols=[]
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),z=p.getZ(i),d=road(x,z),h=H[i]=height(x,z,d)
  p.setY(i,h)
  cols.push(grassMask(x,z,h,d),sm(4,.4,h),.8+.15*noise(x*.017,z*.017))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals()
 let m=mat(0xffffff,.9,0,{vertexColors:true,normalMap:tex.pebblesN})
 m.onBeforeCompile=s=>{
  s.uniforms.lamps=lamps
  let decl='uniform vec4 lamps;\n'
  for(let id of ['sand','sandN','grass','grassN','pebbles','pebblesN']){
   decl+='uniform sampler2D '+id+';\n';s.uniforms[id]={value:tex[id]}
  }
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;')
  s.fragmentShader=decl+'varying vec3 wp;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    vec2 w=wp.xz*vec2(1.,-1.);
    vec2 uc=w*.183,ug=w*.146,us=w*.295;
    vec3 gravel=texture2D(pebbles,uc).rgb;
    vec3 grassy=texture2D(grass,ug).rgb;
    vec3 sandCol=texture2D(sand,us).rgb;
    float moss=smoothstep(.09,.85,vColor.r+(grassy.g-gravel.r)*1.12);
    float beach=smoothstep(.06,.78,vColor.g+(sandCol.g-.18)*.47);
    vec3 trail=mix(gravel*vec3(.86,.92,.97),sandCol*vec3(.97,.97,.98),.16+.22*smoothstep(.07,.2,sandCol.g));
    diffuseColor.rgb=mix(mix(trail,grassy*vec3(1.35,1.66,.94),moss),sandCol*1.44,beach)*mix(.43,1.1,vColor.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.85,.97)*(.64+gravel.r),smoothstep(490.,590.,-wp.z+gravel.r*71.)*.91);
    diffuseColor.rgb=mix(diffuseColor.rgb,gravel*.74,smoothstep(.12,.53,1.-abs(normalize(cross(dFdx(wp),dFdy(wp))).y)));
    diffuseColor.rgb*=.72+.38*smoothstep(.04,.19,texture2D(pebbles,w*.039).r);
  `).replace('#include <normal_fragment_maps>',`
    vec3 nm=mix(mix(texture2D(pebblesN,uc).xyz,texture2D(grassN,ug).xyz,moss),texture2D(sandN,us).xyz,beach)*2.-1.;
    nm.xy*=.86;
    normal=normalize(tbn*nm);
  `).replace('#include <emissivemap_fragment>',`
    vec2 ray=wp.xz-lamps.xy;
    float along=dot(ray,lamps.zw);
    if(along>2.6&&along<36.){
     float side=abs(dot(ray,vec2(lamps.w,-lamps.z)));
     float footprint=(side-1.25)/(along*.264);
     float lamp=smoothstep(2.6,4.9,along)*(1.-smoothstep(6.,36.,along))*exp(-footprint*footprint);
     totalEmissiveRadiance+=lamp*vec3(.32,.445,.59)*(diffuseColor.rgb+.057);
    }
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.35,.94,vColor.b);')
 }
 // Each patch shares terrain vertices. Only its triangle list and bounds differ.
 const tile=64,all=g.index.array
 for(let j=0;j<N;j+=tile)for(let i=0;i<N;i+=tile){
  const patch=new T.BufferGeometry(),index=new Uint32Array(tile*tile*6)
  for(let [key,value] of Object.entries(g.attributes))patch.setAttribute(key,value)
  for(let row=0;row<tile;row++){
   const a=((j+row)*N+i)*6
   index.set(all.subarray(a,a+tile*6),row*tile*6)
  }
  patch.setIndex(new T.BufferAttribute(index,1))
  patch.boundingSphere=new T.Sphere(v((i+tile/2)*S-L,78,(j+tile/2)*S-L),211)
  mesh(scene,patch,m,0,0,0,false)
 }
}
function mountains(){
 const g=new T.PlaneGeometry(1,1,800,135),p=g.attributes.position,cols=[]
 for(let i=0;i<p.count;i++){
  let a=p.getX(i)*tau,t=p.getY(i)+.5,dx=Math.sin(a),dz=-Math.cos(a)
  let rad=79+225*t+12*noise(dx*6,dz*6)+fb(14*dx,t*8+dz*13,4)*9
  let height=8+39*(1.-Math.abs(noise(dx*6+8,dz*6+2)))+15*fb(dx*6+5,dz*6+10)
  let ridge=1-Math.abs(noise(dx*9+t*4,dz*9-t*3))
  let peak=1.-sm(.0,.48,Math.abs(t-.51+.068*noise(dx*11,dz*11)))
  let h=-17+(height*1.03+ridge*19)*peak+fb(15*dx+10*t,15*dz+2*t,6)*13+fb(dx*46+t*30,dz*46-t*30,4)*3.8
  h*=1.09-.51*sm(.74,.98,dx)
  h*=1.-.75*sm(.43,.03,Math.abs(a-.41))
  let range=1020+rad*2.95; p.setXYZ(i,dx*range,h*4,dz*range);cols.push(h,fb(dx*35+t*40,dz*35-t*5),rad)
 }
 g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 let m=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{sun:{value:sun},stone:{value:tex.cliff}},vertexShader:`
 varying vec3 wp,no,mask;
 void main(){wp=position;no=normal;mask=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 wp,no,mask;uniform vec3 sun;uniform sampler2D stone;
 void main(){
 vec3 n=normalize(no);if(n.y<0.)n=-n;
 vec3 b=abs(n);b/=b.x+b.y+b.z;
 vec3 rock=texture2D(stone,wp.zy*.027).rgb*b.x+texture2D(stone,wp.xz*.027).rgb*b.y+texture2D(stone,wp.xy*.027).rgb*b.z;
 float snow=smoothstep(37.,48.,wp.y+11.*mask.y+14.*n.y+70.*rock.r);
 vec3 col=mix(rock*vec3(1.18,1.48,1.95),vec3(.86,.9,.95),snow)*(.39+max(0.,dot(n,sun))*vec3(1.25,1.07,.89));
 float mist=1.-exp(-.0011*distance(wp,cameraPosition)*exp(-max(0.,wp.y)*.014));
 col=mix(col,vec3(.36,.55,.68),mist);
 gl_FragColor=vec4(col,1.);
 }`})
 mesh(scene,g,m,0,0,0,false).userData.backdrop=true
}
function sea(){
 let ar=new Float32Array(384*384)
 for(let y=0;y<384;y++)for(let x=0;x<384;x++)ar[y*384+x]=ground((x/383-.5)*2112,(y/383-.5)*2112)
 let depth=new T.DataTexture(ar,384,384,T.RedFormat,T.FloatType);depth.needsUpdate=true
 let water=new T.ShaderMaterial({uniforms:{mirror:seaView.texture,toMirror:seaView.transform,quality:seaView.on,tm:clock,sun:{value:sun},bed:{value:depth},sky:{value:tex.sky},N:{value:tex.noise}},vertexShader:`
 varying vec3 wp;uniform float tm;
 void main(){wp=position;wp.y+=.061*sin(position.x*1.45+position.z*.67+tm*1.52)+.042*sin(position.x*3.6-position.z*.3+tm*2.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.);}`,fragmentShader:`
 varying vec3 wp;uniform float tm;uniform vec3 sun;uniform sampler2D N,sky,bed,mirror;uniform mat4 toMirror;uniform float quality;
 float noise(vec2 p){vec2 u=floor(p),f=fract(p);return texture2D(N,(u+f*f*(3.-2.*f)+.5)/512.).g;}
 float fb(vec2 p){return noise(p)*.5+noise(p*2.2)*.25+noise(p*4.8)*.17+noise(p*10.1)*.08;}
 float bedAt(vec2 p){
 vec2 u=clamp((p/2112.+.5)*383.,vec2(0),vec2(382.999));ivec2 i=ivec2(floor(u));vec2 f=fract(u);
 return mix(mix(texelFetch(bed,i,0).r,texelFetch(bed,i+ivec2(1,0),0).r,f.x),mix(texelFetch(bed,i+ivec2(0,1),0).r,texelFetch(bed,i+ivec2(1,1),0).r,f.x),f.y);}
 void main(){
 vec2 w=wp.xz;
 float dist=distance(wp,cameraPosition);
 vec3 V=normalize(cameraPosition-wp);
 float wave=fb(w*vec2(1.6,1.)+vec2(tm*.66,.15*tm));
 float ripple=fb(w*vec2(4.6,8.2)+vec2(-tm*.78,.29*tm)+wave*1.8);
 float h=wp.y+.14*wave+.054*ripple;
 vec3 n=normalize(cross(dFdx(vec3(wp.x,h,wp.z)),dFdy(vec3(wp.x,h,wp.z))));
 if(n.y<0.)n*=-1.;
 n=normalize(mix(n,vec3(0.,1.,0.),.28+.59*smoothstep(6.,98.,dist)));
 vec3 ref=reflect(-V,n);
 vec2 uv=vec2(.810-atan(ref.x,-ref.z)/6.283185,.5+asin(abs(ref.y))/3.14159);
 float dp=max(0.,-bedAt(w+(wave-.5)*.6)+h-.08);
 vec3 water=mix(vec3(.055,.52,.49),vec3(.004,.105,.165),smoothstep(0.,4.6,dp+1.7*(wave-.5)));
 water=mix(water,vec3(.27,.53,.45),.67*smoothstep(.87,.0,dp));
 vec3 reflected=texture2D(sky,uv).rgb*vec3(.68,.89,1.05);
 if(quality>.5){
  vec4 pos=toMirror*vec4(w.x,0.,w.y,1.);
  vec2 st=pos.xy/pos.w*.5+.5+n.xz*vec2(.03,.094);
  vec2 bound=min(st,1.-st);
  float valid=smoothstep(.004,.046,min(bound.x,bound.y));
  vec3 refl=texture2D(mirror,st).rgb;
  reflected=mix(reflected,refl,valid);
  water*=mix(1.,.44+.56*smoothstep(.0,.45,refl.b),valid);
 }
 float fres=.07+.76*pow(1.-max(0.,dot(V,n)),3.8);
 vec3 base=mix(water,reflected,fres);
 base+=.092*smoothstep(.72,.95,ripple)*vec3(.55,1.,.96);
 
 base+=vec3(1.,.88,.67)*pow(max(0.,dot(ref,sun)),650.)*9.;
 float shore=dp+.27*sin(w.x*2.5+tm*1.8+wave*5.)+.53*(ripple-.5);
 float foam=(1.-smoothstep(.0,.38,shore))*(.35+.7*ripple)+.78*smoothstep(.78,.94,ripple+wave*.25)*(1.-smoothstep(.26,1.15,shore));
 base=mix(base,vec3(.9,1.,1.),clamp(foam,0.,1.));
 gl_FragColor=vec4(mix(base,vec3(.43,.60,.705),smoothstep(130.,870.,dist)),1.);}
 `})
 seaView.o.push(mesh(scene,new T.PlaneGeometry(3800,3800).rotateX(-pi/2),water,0,-.19,0,false))
 seaView.o.push(mesh(scene,new T.PlaneGeometry(2112,2112,90,90).rotateX(-pi/2),water,0,.01,0,false))
}
export const grove=[]
const plants=[]
function forest(){
 const geom=new T.BufferGeometry(),b=[],uv=[],index=[],colors=[]
 for(let j=0;j<76;j++){
  let a=j*2.4,u=j/76,h=.12+.87*u,l=(1-u)*r(.2,.29)+.033,dx=Math.sin(a)*l,dz=Math.cos(a)*l,c=.36+u*.76,i=b.length/3
  for(let [d,w,y] of [[0,-.22,-.07],[0,.22,.06],[1,-.56,-.23],[1,.56,.2]]){
   b.push(dx*d+dz*w,h+l*(y+d*(u*.79-.4)),dz*d-dx*w);colors.push(c*.86,c*1.15,c*.96)
  }
  for(let [d,y] of [[0,-.31],[0,.26],[1,0],[1,.67]]){
   b.push(dx*d,h+l*(y+d*(u*.79-.4)),dz*d);colors.push(c*.86,c*1.15,c*.96)
  }
  for(let t of [i,i+4]){index.push(t,t+1,t+2,t+1,t+3,t+2);uv.push(.62,.147,.972,.147,.62,.57,.972,.57)}
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(b,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(index);geom.computeVertexNormals()
 let leaves=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:tex.twig,alphaTest:.36}),bark=mat(0x48332a),stone=mat(0x858685,.97,.04,{map:tex.cliff,normalMap:tex.cliffN}),trunk=new T.CylinderGeometry(.002,.021,1,6).translate(0,.5,0)
 const rock=new T.DodecahedronGeometry(.55,0)
 const dummy=new T.Object3D()
 for(let i=-6;i<6;i++)for(let j=-6;j<6;j++){
  const trees=[],members=[],stones=[],cx=i*168+84,cz=j*168+84
  for(let k=0;k<330;k++){
   let x=cx+r(-84,84),z=cz+r(-84,84),h=ground(x,z),d=road(x,z)
   if(h<2||d<8||pads.some(a=>(a[0]-x)**2+(a[1]-z)**2<650))continue
   let tree=k>44
   if(tree&&(z< -492||h>91||noise(x*.021,z*.021)<-.14||noise(x*.003,z*.003)>.55))continue
   let size=tree?r(7,21):r(1.1,8),ht=tree?size:size*r(.54,1.66)
   dummy.position.set(x,h-(tree?1:.15),z);dummy.scale.set(size,ht,size);dummy.rotation.y=r(0,tau);dummy.updateMatrix()
   ;(tree?trees:stones).push(dummy.matrix.clone())
   let ref
   if(tree){
    ref={id:grove.length,index:trees.length-1,x,y:h,z,len:ht,original:trees.at(-1),spin:dummy.quaternion.clone(),down:false}
    members.push(ref);grove.push(ref)
   }
   plants.push([x,z,tree?.38:size*.37,h+(tree?ht*.86:ht*.4),ref])
  }
  function place(geom,m,list){
   if(!list.length)return
   const inst=new T.InstancedMesh(geom,m,list.length)
   list.forEach((a,n)=>inst.setMatrixAt(n,a))
   inst.castShadow=inst.receiveShadow=true;scene.add(inst)
   chunks.push({cx,cz,inst});return inst
  }
  const crown=place(geom,leaves,trees),wood=place(trunk,bark,trees);place(rock,stone,stones)
  for(let ref of members){ref.wood=wood;ref.leaves=crown}
 }
}
let chunks=[],lastX=Infinity,lastZ=0
export function foliage(p){
 if(Math.hypot(lastX-p.x,lastZ-p.z)<15)return
 lastX=p.x;lastZ=p.z
 for(let q of chunks){
  const d=Math.hypot(q.cx-p.x,q.cz-p.z)
  q.inst.visible=d<(mobile?379:542);q.inst.castShadow=d<160
 }
}
export function world(){land();sea();mountains();forest()}
export const seaView={o:[],texture:{value:null},transform:{value:new T.Matrix4()},on:{value:0}}
export {plants}
