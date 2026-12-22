import {T,scene,clock,clamp} from './base.js'
import {ground} from './earth.js'

// A single batched strip of light on the approach. Anchor the pattern to the
// destination so walking forward passes each mark instead of pushing it away.
function mesh(count,color){
 const geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3)
 geo.setAttribute('position',pos)
 const mat=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false})
 const batch=new T.Mesh(geo,mat)
 batch.frustumCulled=false;batch.visible=false;scene.add(batch)
 return batch
}
const path=mesh(8*12,0x87fff4)
const inks=new T.BufferAttribute(new Float32Array(8*12*3),3)
path.geometry.setAttribute('color',inks);path.material.vertexColors=true
const gulls=mesh(9*18,0x152733)
const wing=[0,0,.42, .6,.2,.29, .59,.15,-.09, 0,0,.42, .59,.15,-.09, 0,0,-.25, .6,.2,.29,1.52,.33,-.44,.59,.15,-.09]
function fly(t){
 const pos=gulls.geometry.attributes.position
 let k=0
 for(let i=0;i<9;i++){
  const x=108*Math.sin(t*.081+.12)-i*3.8,z=790+29*Math.cos(t*.081)+Math.sin(i*42)*13
  const y=31+Math.sin(i*7)*4+2*Math.cos(.34*t+i)
  const flap=.6*Math.sin(t*5.7+i*33)*clamp(Math.sin(t*.63+i)*1.6)
  for(const side of [-1,1])for(let j=0;j<wing.length;j+=3){
   const span=wing[j]
   pos.setXYZ(k++,x+wing[j+2],y+wing[j+1]+flap*span,z+side*span)
  }
 }
 pos.needsUpdate=true
}
export function wayfinding(p,goal,landfall){
 const t=clock.value
 gulls.visible=landfall&&Math.hypot(p.x,p.z-830)<220
 if(gulls.visible)fly(t)
 path.visible=false
 if(!goal||p.ride===2||p.pickup)return
 const d=Math.hypot(goal.x-p.x,goal.z-p.z)
 if(d<7)return
 const dx=(goal.x-p.x)/d,dz=(goal.z-p.z)/d
 const pos=path.geometry.attributes.position
 let k=0
 for(let j=0;j<8;j++){
  const dist=(d%4.5)+4.5*j
  if(d-dist<4)break
  const x=p.x+dx*dist,z=p.z+dz*dist
  const h=Math.max(.1,ground(x,z))+.23
  const glow=(.35+1.25*Math.pow((1+Math.cos(dist*.64-t*3))*.5,3))*clamp((dist-1)/2)*clamp((36-dist)/10)
  for(const sign of [-1,1])for(const [a,b] of [[0,.5],[.81,-.24],[.81,-.65],[0,.5],[.81,-.65],[0,.09]]){
   pos.setXYZ(k,x+dx*b+sign*a*dz,h+b*.33,z+dz*b-sign*a*dx)
   inks.setXYZ(k++,glow,glow,glow)
  }
 }
 path.geometry.setDrawRange(0,k);pos.needsUpdate=inks.needsUpdate=true
 path.visible=k>0;path.material.opacity=.86*clamp((d-7)/4)
}
