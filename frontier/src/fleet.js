// Pelagos rescue fleet. Local coordinates in metres, nose points down -Z.
import {T,scene,cam,mesh,paint,box,group,rod,flare,line,mat,lit,batch,v,pi,tau,decal,clock,clamp,mix,C} from './base.js'
import {ground,lamps} from './earth.js'
import {mobile} from './story.js'

const rubber=mat(0x171a1d,.91,0), tread=mat(0x2e3033,.85,.02), carbon=mat(0x19222b,.45,.49),
steel=mat(0x8798a0,.31,.79),gunmetal=mat(0x485662,.36,.63),alloy=mat(0xccd4cf,.38,.4),
orange=mat(0xe84e0d,.33,.39),amber=mat(0xffaf24,.31,.28),glass=mat(0x164254,.115,.56,{envMapIntensity:1.5}),
white=lit(0xb7f9ff,4),aqua=lit(0x13bcff,3),red=lit(0xff2710,4),gold=lit(0xff8319,2.9)
const templates=[]
// Triplanar finish follows the hull across panel seams and mirrored parts.
const brushed=paint(256,256,c=>{
 let seed=912,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pixels=c.createImageData(256,256)
 for(let i=0;i<pixels.data.length;i+=4){let n=190+random()*64;pixels.data.set([n,n,n,255],i)}
 c.putImageData(pixels,0,0)
 for(let i=0;i<490;i++){
  let x=random()*256,y=random()*256;c.fillStyle=i%3?'#2223':'#fff9';c.fillRect(x,y,random()**3*21+1,.75)
 }
},true)
for(let m of [rubber,tread,carbon,steel,gunmetal,alloy,orange,amber]){
 m.onBeforeCompile=s=>{
  s.uniforms.fleetGrain={value:brushed}
  s.vertexShader='varying vec3 fleetP,fleetN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfleetP=position;fleetN=normal;')
  s.fragmentShader='uniform sampler2D fleetGrain; varying vec3 fleetP,fleetN;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 fw=pow(abs(fleetN),vec3(6.));fw/=max(dot(fw,vec3(1.)),.001);
   vec3 uvw=fleetP*1.45;
   float grain=dot(fw,vec3(texture2D(fleetGrain,uvw.zy).r,texture2D(fleetGrain,uvw.xz).r,texture2D(fleetGrain,uvw.xy).r));
   diffuseColor.rgb*=.26+.84*grain;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.55*(.89-grain),.055,1.);')
 }
}
// Blender bevels and weighted normals, packed at 0.2 mm precision.
const panels=new Map()
function skin(parent,m,rows){
 const id=Math.round(rows[0][0]*1000)
 if(!panels.has(id)){
  const [count,data]=files['hulls.json'][id],bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer)
  const g=new T.BufferGeometry(),p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2)
  for(let i=0;i<count;i++){
   for(let a=0;a<3;a++){
    p[i*3+a]=view.getInt16(i*9+a*2,true)/5000;n[i*3+a]=view.getInt8(i*9+6+a)/127
   }
   uv[i*2]=p[i*3];uv[i*2+1]=p[i*3+2]
  }
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.normalizeNormals()
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer.slice(count*9)),1))
  panels.set(id,g)
 }
 return mesh(parent,panels.get(id),m,0,0,0)
}
const tube=(o,m,a,b,r)=>line(o,m,v(...a),v(...b),r,8)
function disk(o,m,x,y,z,r,len,side=false,r2=r){
 const a=rod(o,m,x,y,z,r,len,24,r2)
 if(side)a.rotation.z=-pi/2;else a.rotation.x=pi/2
 return a
}
function rim(o,m,x,y,z,r,t,side=false){
 const a=mesh(o,new T.TorusGeometry(r,t,6,32),m,x,y,z)
 if(side)a.rotation.y=pi/2
 return a
}
function insignia(o,text,x,y,z,w,h,angle=0){
 const label=paint(512,128,c=>{
  c.fillStyle='#101a22';c.fillRect(0,0,512,128)
  c.fillStyle='#e5e9da';c.font='800 100px Barlow';c.textAlign='center';c.fillText(text,256,99,462)
  c.fillStyle='#ff7825';c.fillRect(0,0,15,128);c.fillRect(497,0,15,128)
 })
 decal(o,label,x,y,z,w,h,angle)
}
function tyre(){
 const wheel=new T.Group()
 disk(wheel,rubber,0,0,0,.753,.69,true)
 for(let s of [-1,1]){
  rim(wheel,rubber,.282*s,0,0,.61,.136,true)
  rim(wheel,tread,.397*s,0,0,.59,.02,true)
  disk(wheel,gunmetal,.361*s,0,0,.477,.08,true)
  disk(wheel,carbon,.404*s,0,0,.373,.04,true)
  rim(wheel,orange,.408*s,0,0,.433,.034,true)
  disk(wheel,steel,.443*s,0,0,.17,.104,true)
  disk(wheel,carbon,.495*s,0,0,.11,.035,true)
  for(let i=0;i<8;i++){
   const a=tau*i/8,c=Math.cos(a),d=Math.sin(a)
   box(wheel,steel,s*.438,.274*c,.274*d,.062,.238,.074).rotation.x=a+.2
   disk(wheel,carbon,s*.482,.166*c,.166*d,.028,.04,true)
  }
  for(let j=0;j<29;j++){
   const a=(j+s*.15)*tau/29,c=Math.cos(a),d=Math.sin(a)
   let lug=box(wheel,tread,s*.189,.751*c,.751*d,.4,.097,.103)
   lug.rotation.set(a,s*.36,0,'XYZ')
   box(wheel,rubber,s*.351,.694*c,.694*d,.085,.16,.094).rotation.x=a
  }
 }
 return batch(wheel)
}
function rover(root,body){
 const hatch=group(root,0,1.69,-1.67),lid=group(hatch,0,-1.69,1.67)
 hatch.name='canopy'
 box(body,carbon,0,1.091,-.211,1.83,.053,1.74)
 for(let s of [-1,1]){
  box(body,carbon,s*.45,1.241,-.14,.73,.195,.72,.082)
  box(body,rubber,s*.45,1.629,.35,.69,.811,.191,.09).rotation.x=.13
  box(body,gunmetal,s*.45,2.01,.414,.412,.237,.178,.076)
  box(body,carbon,s*.899,1.447,-.22,.061,.729,1.704)
  box(body,gunmetal,s*.942,1.879,-.22,.085,.061,1.761,.028)
 }
 box(body,carbon,0,1.71,-.95,1.821,.295,.331,.055)
 box(body,aqua,0,1.767,-.77,.48,.105,.035)
 box(body,gunmetal,0,2.04,.64,1.55,.36,.19,.064)

 const wheel=tyre()
 // Slotted bonnet, tow frame, roof vent and service panels.
 const hood=group(body,0,1.667,-2.165);hood.rotation.x=-.327
 box(hood,carbon,0,.028,0,.84,.082,.78,.035)
 for(let i=-3;i<=3;i++)box(hood,gunmetal,0,.09,i*.092,.71,.046,.058).rotation.x=-.22
 for(let s of [-1,1]){
  box(hood,alloy,.596*s,.049,0,.105,.016,1.048)
  box(hood,carbon,.696*s,.051,0,.034,.018,1.048)
  tube(body,gunmetal,[s*.64,.82,-2.92],[s*.49,1.216,-3.17],.059)
  tube(body,gunmetal,[s*.49,1.216,-3.17],[0,1.216,-3.17],.059)
  rim(body,orange,s*.72,.823,-2.987,.101,.032)
  box(lid,carbon,s*.62,2.765,-.056,.365,.076,.635,.03)
  for(let i=0;i<5;i++)box(lid,gunmetal,s*.62,2.806,-.28+i*.111,.31,.045,.04)
  box(lid,gunmetal,s*.898,2.746,-.028,.051,.078,1.074,.02)
  tube(body,gunmetal,[s*1.18,.685,-.79],[s*1.42,.753,-.79],.07)
  tube(body,gunmetal,[s*1.18,.685,.79],[s*1.42,.753,.79],.07)
  for(let k of [-1,1]){
   tube(body,steel,[s*1.341,1.532,k*.38-.125],[s*1.341,1.532,k*.38+.125],.03)
   for(let n of [-1,1])box(body,carbon,s*1.294,1.532,k*.38+n*.12,.129,.079,.069)
  }
  insignia(body,'R7   /   07',s*1.28,1.381,-.061,.76,.19,s*pi/2)
  for(let i of [-1,1]){
   box(body,carbon,s*1.528,1.986,i*1.73,.155,.048,.972)
   for(let j of [-1,1])disk(body,steel,s*1.83,1.82,i*1.73+j*.329,.044,.11,true)
  }
  tube(body,steel,[s*.87,1.62,2.43],[s*.76,1.636,2.926],.041)
  tube(body,steel,[s*.76,1.636,2.926],[s*.533,1.636,2.926],.041)
  for(let j=0;j<4;j++)box(body,gunmetal,s*.324,.899,2.86,.04,.132,.106).position.x=s*(.19+j*.098)
 }

 skin(body,carbon,[[-2.88,.94,.78,1.17],[-2.19,1.24,.55,1.48],[1.9,1.18,.55,1.63],[2.85,.9,.92,1.34]])
 skin(body,orange,[[-2.84,1,1.11,1.44,.91],[-1.6,1.19,1.1,1.86,1.04],[.69,1.13,.96,1.89],[2.45,1,1.08,1.53]])
 skin(lid,glass,[[-1.65,1.043,1.74,1.86,.95],[-.69,1.11,1.68,2.61,.87],[.45,1.1,1.66,2.6,.86],[1.13,1.01,1.6,2.13,.9]])
 skin(lid,carbon,[[-.87,.92,2.48,2.59],[-.65,.98,2.51,2.7],[.55,.98,2.51,2.68],[1.1,.93,2.05,2.21]])
 skin(lid,alloy,[[-.77,.89,2.58,2.64],[-.61,.95,2.61,2.75],[.49,.96,2.6,2.73],[.74,.9,2.43,2.55]])
 box(lid,orange,0,2.747,-.08,.38,.028,1.1)
 box(lid,carbon,0,2.595,-.83,1.5,.17,.17,.05)
 for(let i=-5;i<=5;i++)box(lid,white,i*.124,2.6,-.924,.096,.085,.018)
 box(body,carbon,0,1.36,-2.825,1.8,.46,.19,.045)
 for(let i=-4;i<=4;i++)box(body,gunmetal,i*.11,1.34,-2.94,.043,.25,.08).rotation.x=-.2
 box(body,steel,0,.84,-2.75,1.78,.22,.4,.07)
 box(body,carbon,0,1.36,2.2,1.96,.72,1.26,.095)
 for(let i=-4;i<=4;i++)box(body,gunmetal,i*.175,1.76,2.1,.091,.1,1.08).rotation.x=.1
 box(body,gunmetal,0,.84,2.7,2.38,.26,.28,.08)
 box(body,carbon,0,1.26,2.856,1.8,.63,.11,.04)
 insignia(body,'P E L   /   07',0,1.345,2.918,1.05,.255)
 for(let s of [-1,1]){
  let X=n=>n*s
  for(let j of [-1,1]){
   let axle=group(root,X(1.45),.8,j*1.73);axle.name='axle'
   axle.add(wheel.clone())
   let arch=group(body,X(1.41),0,j*1.73)
   skin(arch,carbon,[[-1.01,.38,1.19,1.35],[-.58,.46,1.74,1.91],[.54,.46,1.75,1.91],[1.02,.36,1.17,1.37]])
   skin(arch,orange,[[-.92,.397,1.45,1.54],[-.55,.479,1.89,2.0],[.53,.479,1.89,2.0],[.92,.38,1.46,1.54]])
   for(let k of [-1,1])tube(body,gunmetal,[X(.5),.69,j*1.73+k*.52],[X(1.48),.85,j*1.73],.09)
   disk(arch,amber,X(.46),1.837,.23,.057,.05,true)
   box(arch,alloy,0,2.011,.19,.94,.025,.16)
  }
  box(body,gunmetal,X(1.15),1.32,0,.15,.71,1.44,.06)
  box(body,orange,X(1.246),1.42,.05,.05,.42,1.35,.02)
  tube(body,steel,[X(1.45),.76,-.84],[X(1.45),.76,.84],.075)
  tube(lid,carbon,[X(1.13),1.59,-1.73],[X(.95),2.63,-.68],.085)
  tube(lid,carbon,[X(.95),2.63,-.68],[X(.95),2.63,.58],.074)
  tube(lid,carbon,[X(1.14),1.51,.1],[X(.94),2.64,.1],.075)
  tube(body,steel,[X(.94),2.62,.58],[X(1.11),1.7,2.46],.09)
  tube(lid,carbon,[X(1.07),1.84,-.72],[X(1.43),2.04,-.79],.048)
  box(lid,carbon,X(1.47),2.05,-.78,.31,.21,.19,.06)
  box(lid,glass,X(1.47),2.05,-.675,.25,.155,.02)
  box(body,white,X(.761),1.43,-2.93,.32,.098,.045)
  box(body,carbon,X(1.27),1.466,2.66,.69,.39,.22,.06)
  for(let j of [-1,1])box(body,red,X(1.27),1.452+j*.076,2.795,.55,.049,.052)
  flare(root,0xff320c,X(1.27),1.46,2.84,1.12,.43,.78)
  disk(body,steel,X(.86),.92,2.84,.152,.28)
  disk(body,rubber,X(.86),.92,2.99,.12,.04)
  rim(body,orange,X(.58),.715,2.884,.113,.031)
  for(let k=0;k<3;k++)box(body,amber,X(.655+k*.091),1.32,2.917,.046,.22,.024).rotation.z=-.35
  box(body,gunmetal,X(.71),2.015,1.55,.63,.52,.53,.06)
  for(let i of [-1,1])box(body,carbon,X(.71)+i*.173,2.03,1.55,.068,.544,.55)
 }
 // Spare wheel secured across the rear deck, above the heat exchanger.
 let spare=wheel.clone();spare.rotation.z=pi/2;spare.position.set(0,2.02,2.055);spare.scale.setScalar(.79);body.add(spare)
 tube(body,amber,[-.62,2.127,2.31],[.62,2.127,2.31],.031)
 tube(body,carbon,[-.96,2,1.28],[-1.06,3.54,1.82],.018)
 box(body,gold,-1.06,3.54,1.82,.043,.068,.043)
 batch(lid)
}
function skiff(root,body){
 // Narrow lifting body, swept outriggers, split tail and twin vectored ducts.
 skin(body,carbon,[[-5.62,.14,1.2,1.42],[-3.78,.84,.93,1.62],[-.88,1.29,.61,2.04],[1.94,1.17,.69,2.01],[4.11,.52,1.15,1.67]])
 skin(body,alloy,[[-5.54,.18,1.32,1.48],[-3.48,.92,1.2,1.81],[-.18,1.29,1.14,2.2],[2.38,1.16,1.28,1.94],[4.04,.56,1.41,1.77]])
 skin(body,glass,[[-3.97,.58,1.66,1.73],[-2.18,.9,1.71,2.64,.56],[-1.03,.83,1.81,2.76,.57],[.26,.72,1.98,2.27,.53]])
 skin(body,orange,[[-1.11,.62,2.58,2.77],[-.53,.82,2.26,2.58],[1.76,.86,1.89,2.25],[3.89,.41,1.67,1.84]])
 box(body,carbon,0,1.51,4.058,.81,.38,.16,.06)
 for(let i=-2;i<=2;i++)box(body,red,i*.137,1.55,4.15,.082,.131,.03)
 for(let j=0;j<7;j++)box(body,gunmetal,0,2.45-j*.057,.47+j*.285,1.06,.082,.18).rotation.x=.18
 for(let s of [-1,1]){
  const X=x=>s*x
  tube(body,carbon,[X(.54),1.7,-3.98],[X(.59),2.67,-2.13],.048)
  tube(body,steel,[X(.59),2.67,-2.13],[X(.58),2.77,-1.08],.057)
  tube(body,carbon,[X(.59),2.67,-2.13],[0,2.69,-2.15],.056)
  const wing=group(body,X(2.98),0,.39);wing.rotation.y=-s*.515;wing.rotation.z=s*.063
  skin(wing,gunmetal,[[-1.55,2.7,1.51,1.62],[-1.23,3.36,1.35,1.73],[.84,3.35,1.34,1.71],[1.52,2.63,1.43,1.57]])
  box(wing,orange,0,1.745,-.73,6.47,.095,.83,.04)
  box(wing,alloy,0,1.753,-.182,6.45,.066,.123)
  for(let j=0;j<4;j++)box(wing,steel,X(1.53+j*.45),1.66,.69,.39,.159,1.18).rotation.x=.113
  const tip=group(body,X(5.59),1.86,2.21);tip.rotation.z=-s*.35
  skin(tip,orange,[[-1.33,.065,-.07,.14],[-.21,.103,-.24,.97],[.56,.098,-.31,1.5],[1.13,.047,.1,1.57]])
  box(tip,s>0?aqua:red,0,1.53,.83,.15,.122,.55,.035)
  flare(root,s>0?0x00dfff:0xff3021,X(6.1),3.26,3.03,1.7)
  const pod=group(body,X(2.37),1.47,0)
  disk(pod,carbon,0,0,.06,.99,4.54,false,.93)
  disk(pod,steel,0,0,-2.08,1.036,.21)
  disk(pod,rubber,0,0,-2.21,.917,.06)
  disk(pod,orange,0,0,-1.66,1.045,.58)
  disk(pod,alloy,0,0,-.54,1.024,1.58)
  disk(pod,gunmetal,0,0,.76,1.042,.98)
  disk(pod,orange,0,0,1.45,1.055,.32)
  disk(pod,steel,0,0,1.71,.967,.13)
  disk(pod,gunmetal,0,0,2.17,.91,.98,false,.781)
  disk(pod,carbon,0,0,2.7,.805,.28)
  rim(pod,alloy,0,0,2.83,.772,.045)
  rim(pod,aqua,0,0,2.858,.654,.042)
  disk(pod,aqua,0,0,2.86,.54,.033)
  disk(pod,white,0,0,2.89,.38,.047)
  rim(pod,carbon,0,0,2.93,.31,.038)
  for(let i=0;i<16;i++){
   let a=i*tau/16,x=Math.cos(a),y=Math.sin(a)
   box(pod,i%2?steel:gunmetal,x*.85,y*.85,2.32,.115,.263,.85).rotation.set(0,.142,a,'ZYX')
   box(pod,gunmetal,x*.52,y*.52,-2.281,.68,.065,.084).rotation.z=a+.285
  }
  disk(pod,steel,0,0,-2.43,.08,.48,false,.32)
  for(let n=0;n<3;n++)disk(pod,carbon,0,0,.45+n*.24,1.059,.077)
  const fin=group(pod,0,0,0);fin.rotation.z=-s*.38
  skin(fin,alloy,[[-.2,.127,.8,1.02],[.95,.16,.8,2.07],[2.19,.098,.63,2.89],[2.97,.056,1.11,2.94]])
  skin(fin,orange,[[1.86,.107,2.42,2.73],[2.18,.114,2.42,2.95],[3,.07,2.42,3.02]])
  box(fin,white,0,2.93,2.95,.155,.073,.27)
  insignia(fin,'07 / SAR',X(.154),1.98,1.922,1.55,.397,s*pi/2)
  flare(root,0x11beff,X(2.37),1.47,3.09,3.39,3.39,1.31)
  for(let i of [-1,1]){
   const rail=group(pod,i*.75,0,0)
   box(rail,carbon,0,.708,-.42,.137,.115,1.71,.034)
   for(let n=0;n<4;n++)box(rail,amber,0,.777,-.9+n*.213,.11,.033,.074)
  }
  for(let n=0;n<8;n++){
   const phi=n*pi/4
   let plate=group(pod);plate.rotation.z=phi
   box(plate,gunmetal,0,1.031,-.56,.286,.062,.823,.026)
   box(plate,carbon,0,1.067,-.67,.202,.028,.43)
   box(plate,white,0,1.087,-.732,.037,.02,.21)
  }
  for(let n=0;n<3;n++)box(wing,carbon,X(1.76+n*.221),1.81,-.705,.12,.026,.762).rotation.y=s*.33
  for(let n=0;n<4;n++)box(fin,gunmetal,X(.144),1.24+n*.113,1.76,.055,.061,1.02)
  box(fin,carbon,X(.119),2.416,2.365,.019,.056,1.021)
  const jet=mesh(root,new T.CylinderGeometry(.51,.053,1,24,1,true),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying float f;void main(){f=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float f;void main(){gl_FragColor=vec4(.11,.54,1.,.56*pow(f,2.));}'
  }),X(2.37),1.47,3.47,false)
  jet.rotation.x=-pi/2;jet.name='jet'
 }
}
function build(flying){
 const root=new T.Group(),body=group(root)
 body.name='frame'
 if(flying)skiff(root,body);else rover(root,body)
 batch(body)
 root.name=flying?'Meridian / S7':'Traverse / R7'
 return root
}
export function vehicle(flying){
 const i=+!!flying
 if(!templates[i])templates[i]=build(i)
 const root=templates[i].clone();scene.add(root);root.visible=false
 return {root,canopy:root.getObjectByName('canopy'),body:root.getObjectByName('frame'),wheels:root.children.filter(o=>o.name==='axle'),jets:root.children.filter(o=>o.name==='jet'),roll:0,bank:0}
}
const pad=paint(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#000e');g.addColorStop(.53,'#000b');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)
})
function shade(){
 let g=new T.PlaneGeometry(5.9,8,10,14).rotateX(-pi/2)
 const o=mesh(scene,g,new T.MeshBasicMaterial({map:pad,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,0,0,false)
 o.frustumCulled=false;return o
}
function contact(o,x,y,z,s,c){
 const pos=o.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  let u=pos.getX(i),w=pos.getZ(i)
  pos.setY(i,ground(x+c*u+s*w,z-s*u+c*w)-y+.047)
 }
 pos.needsUpdate=true;o.position.set(x,y,z);o.rotation.y=Math.atan2(s,c)
}
const rides=[]
export function ridesAt(list,slot){
 const pilot=list[slot];if(pilot?.ride===1)lamps.value.set(pilot.x,pilot.z,-Math.sin(pilot.yaw),-Math.cos(pilot.yaw));else lamps.value.set(0,0,0,0)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  const a=list[i],k=i*2+j,active=a?.ride===j+1
  if(active&&!rides[k]){
   const model=rides[k]=vehicle(j)
   if(i){
    const coat=orange.clone()
    coat.color.setHex([0xe84e0d,0xffbb28,0x9072ff,0x80cc31][i])
    coat.onBeforeCompile=orange.onBeforeCompile
    model.root.traverse(o=>{if(o.material===orange)o.material=coat})
   }
  }
  const m=rides[k];if(!m)continue
  const {root,body,wheels,jets}=m
  root.visible=active
  if(!active){m.prev=null;if(m.dust)m.dust.cloud.visible=false;if(m.shadow)m.shadow.visible=false;continue}
  const {x,y,z,yaw}=a,s=Math.sin(yaw),c=Math.cos(yaw)
  const old=m.prev,t=clock.value,dt=old?clamp(t-old.t,0,.14):0
  const step=old?(old.x-x)*s+(old.z-z)*c:0
  const turn=dt?clamp(Math.atan2(Math.sin(yaw-old.yaw),Math.cos(yaw-old.yaw))/dt,-2.3,2.3):0
  const speed=a.speed??(dt?step/dt:0)
  m.prev={x,y,z,yaw,t}
  m.bank=mix(m.bank,turn*clamp(Math.abs(speed)/12),1-Math.exp(-6*dt))
  root.position.set(x,y,z)
  if(j){
   root.rotation.set(-.029-.047*speed/65+.018*Math.sin(t*2),yaw,.23*m.bank+.025*Math.sin(t*1.4),'YXZ')
   for(let jet of jets){
    jet.scale.y=(.5+Math.abs(speed)*.04)*(1+.074*Math.sin(t*81))
    jet.position.z=2.93+jet.scale.y*.5
   }
  }else{
   m.canopy.rotation.x=-1.16*(a.hatch||0)
   body.rotation.x=-.043*(a.brake||0)
   const h=(u,w)=>ground(x+c*u+s*w,z-s*u+c*w)
   const pitch=Math.atan((h(0,-1.73)-h(0,1.73))/3.46),slope=Math.atan((h(1.45,0)-h(-1.45,0))/2.9)
   root.rotation.set(pitch,yaw,slope,'YXZ')
   body.rotation.z=-.036*m.bank
   body.position.y=-(a.dip||0)+.018*Math.sin(t*21)*clamp(Math.abs(speed)/22)
   m.roll=(m.roll-step/.8)%tau
   for(const hub of wheels){
    const {x:u,z:w}=hub.position
    hub.position.y=.8+clamp(h(u,w)-y-u*Math.sin(slope)+w*Math.sin(pitch),-.21,.21)
    hub.rotation.y=w<0?m.bank*.147:0
    hub.children[0].rotation.x=m.roll
   }
   wake(m,x,y,z,c,s,speed,dt,old)
   m.shadow??=shade();m.shadow.visible=true;contact(m.shadow,x,y,z,s,c)
  }
 }
}

// Inspection deck. Only the two display groups are unique. Their buffers and
// materials are shared by the flyover, all drivers and both garage turntables.
export const garage={open:false,index:0,yaw:2.36,pitch:.238,zoom:1}
let hangar,displays,turntable,soft
function studio(){
 const root=hangar=group(scene,0,340,0),stage=group(root)
 const floor=mat(0x243340,.34,.49),wall=mat(0x182633,.61,.24),strip=lit(0x9ddfee,1.8)
 rod(stage,wall,0,-.57,0,29,.56,96)
 rod(stage,floor,0,-.16,0,8.4,.32,112)
 for(let [r,t,m] of [[8,.036,strip],[7.84,.019,steel],[6.67,.025,carbon],[5.89,.016,gunmetal]]){
  mesh(stage,new T.TorusGeometry(r,t,5,120),m,0,.007,0).rotation.x=pi/2
 }
 for(let i=0;i<72;i++){
  const seg=group(stage);seg.rotation.y=i*tau/72
  box(seg,i%6===0?amber:steel,0,.009,7.59,.071,.01,i%6?.192:.39)
  if(i%3)continue
  box(seg,wall,0,6,19,5.11,14.5,.63)
  box(seg,carbon,2.39,5.9,18.3,.44,14,1.09)
  box(seg,gunmetal,2.39,2,17.8,.74,5,1.14)
  box(seg,strip,2.39,5.4,17.72,.092,5.5,.1)
  box(seg,orange,0,2.74,18.61,4.57,.23,.22)
  for(let k=0;k<5;k++)box(seg,carbon,0,1.13+k*.22,18.61,3.94,.116,.14)
  box(seg,strip,0,7.45,18.565,3.76,.14,.24)
  box(seg,gunmetal,0,7.99,18.46,4.73,.44,.68)
  box(seg,carbon,0,10,17.38,5,.62,4.9).rotation.x=.33
  box(seg,strip,0,9.56,16.46,3.77,.1,.56).rotation.x=.33
  box(seg,carbon,0,-.27,13,.037,.032,10)
 }
 rod(stage,wall,0,12.44,0,22,.5,64)
 for(let i=0;i<24;i++){
  const mount=group(root);mount.rotation.y=i*tau/24
  for(let s of [-1,1]){
   const pipe=group(mount,s*1.7,0,17.58)
   box(pipe,gunmetal,0,1.16,0,.225,2.7,.34)
   box(pipe,amber,0,2,0,.231,.12,.37)
   box(pipe,gunmetal,0,5.61,.53,.22,5.87,.37)
   box(pipe,carbon,0,3.62,.5,.37,.55,.56)
  }
  if(i%4===0){
   for(let j=-2;j<=2;j++){
    box(mount,gunmetal,0,4.85+j*.412,18.56,2.19,.375,.22).rotation.x=-.38
   }
  }else{
   box(mount,carbon,0,5.65,18.466,2.63,3,.36)
   for(let j=-2;j<=2;j++)box(mount,j===0?strip:gunmetal,j*.48,5.64,18.19,.091,2.72,.16)
  }
 }
 batch(root)
 const light=new T.DirectionalLight(0x92ddff,2.17)
 light.position.set(-8,11,8);root.add(light,light.target)
 soft=mesh(root,new T.PlaneGeometry(6.7,8.8),new T.MeshBasicMaterial({map:pad,transparent:true,opacity:.79,depthWrite:false}),0,.028,0,false)
 soft.rotation.x=-pi/2
 for(let x of [-1.45,1.45])for(let z of [-1.73,1.73]){
  let dark=mesh(soft,new T.PlaneGeometry(1.84,2.09),soft.material,x,-z,.01,false)
 }
 turntable=group(root)
 displays=[vehicle(false),vehicle(true)]
 for(const m of displays)turntable.add(m.root)
}
export function inspect(){
 if(!hangar)studio()
 hangar.visible=true
 const {yaw,pitch,zoom,index}=garage
 for(let i=0;i<2;i++)displays[i].root.visible=i===index
 displays[1].root.position.y=.41+Math.sin(clock.value*1.62)*.085
 for(let o of soft.children)o.visible=!index
 soft.scale.set(index?1.68:1,index?1.36:1,1)
 turntable.rotation.y=pi
 const targetY=340+(index?2.05:1.47)
 const d=(index?16.2:9.8)*Math.max(1,1.36/cam.aspect)*zoom
 cam.position.set(0,targetY,0).addScaledVector(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),Math.min(16,d))
 cam.lookAt(0,targetY,0);cam.fov=2*Math.atan(Math.tan(.332)*Math.max(1,d/16))*180/pi
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
export function garageUI(){
 const el=id=>document.getElementById(id),ui=el('showroom')
 let hold=null
 const choose=i=>{
  garage.index=i;garage.zoom=1;garage.pitch=i?.284:.225;garage.yaw=i?2.44:.78
  el('modelname').textContent=i?'MERIDIAN S7':'TRAVERSE R7'
  el('type').textContent=i?'02   /   RESCUE SKIFF':'01   /   ALL-TERRAIN ROVER'
  el('switchcar').textContent=i?'View rover  →':'View skiff  →'
 }
 el('garage').onclick=()=>{choose(0);garage.open=true;ui.hidden=false;el('menu').hidden=true;el('return').focus()}
 el('switchcar').onclick=()=>choose(1-garage.index)
 el('return').onclick=()=>{garage.open=false;if(hangar)hangar.visible=false;ui.hidden=true;el('menu').hidden=false;hold=null;el('garage').focus()}
 el('zoomcar').onclick=()=>{garage.zoom=garage.zoom<1?1:.745}
 ui.onpointerdown=e=>{if(e.target.closest('button'))return;hold=[e.clientX,e.clientY];ui.setPointerCapture(e.pointerId)}
 ui.onpointermove=e=>{
  if(!hold)return
  garage.yaw-=(e.clientX-hold[0])*.009
  garage.pitch=clamp(garage.pitch+(e.clientY-hold[1])*.006,.034,.595)
  hold=[e.clientX,e.clientY]
 }
 ui.onpointerup=ui.onpointercancel=ui.onlostpointercapture=()=>hold=null
 ui.onwheel=e=>{garage.zoom=clamp(garage.zoom+e.deltaY*.001,.72,1.045)}
}

// Billboarded dust, released in world space so it stays on the old track when turning.
function gravel(){
 const count=mobile?38:84
 const geometry=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3),age=new T.BufferAttribute(new Float32Array(count).fill(1),1)
 geometry.setAttribute('position',pos);geometry.setAttribute('age',age)
 const material=new T.ShaderMaterial({uniforms:{tint:{value:C(0xeac397)},pixels:{value:1}},transparent:true,depthWrite:false,
  vertexShader:`uniform float pixels;attribute float age;varying float life;
   void main(){life=age;vec4 eye=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*eye;gl_PointSize=clamp((.5+age*1.93)*pixels/max(1.,-eye.z),1.,172.);}`,
  fragmentShader:`varying float life;uniform vec3 tint;
   void main(){vec2 d=gl_PointCoord*2.-1.;float mask=max(0.,1.-dot(d,d));
    gl_FragColor=vec4(tint,.108*mask*mask*(1.-life));}`})
 const cloud=new T.Points(geometry,material);scene.add(cloud);cloud.frustumCulled=false
 return {pos,age,cloud,count,next:0,carry:0}
}
function wake(m,x,y,z,c,s,speed,dt,old){
 const dust=m.dust??=gravel(),{pos,age,cloud,count}=dust
 if(!old)age.array.fill(1)
 cloud.material.uniforms.tint.value.setHex(z< -500?0xd1e4fa:0xcda378)
 cloud.material.uniforms.pixels.value=document.getElementById('game').height*.62
 let alive=false
 for(let i=0;i<count;i++){
  const life=age.array[i];if(life>=1)continue
  alive=true;age.array[i]=Math.min(1,life+dt*(1.24+.75*Math.abs(Math.sin(i))))
  pos.array[i*3]+=dt*(.5+Math.sin(i*12.3)*.76)
  pos.array[i*3+1]+=dt*(.37+.28*Math.cos(i*4))
 }
 dust.carry+=clamp((Math.abs(speed)-3)/21)*dt*count*1.85
 const n=Math.floor(dust.carry);dust.carry-=n
 for(let j=0;j<n;j++){
  const i=dust.next++%count,lane=(i%2?1:-1)*(1.46+.19*Math.cos(i*1.7)),trail=1.94+speed*dt*(j+.39*Math.sin(i*91))/n
  let u=x+lane*c+trail*s,w=z-lane*s+trail*c
  pos.setXYZ(i,u,ground(u,w)+.14,w);age.array[i]=.065+.056*Math.sin(i*8.6);alive=true
 }
 cloud.visible=alive
 if(alive)pos.needsUpdate=age.needsUpdate=true
}