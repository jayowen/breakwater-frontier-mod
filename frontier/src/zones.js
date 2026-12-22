import {vehicle} from './fleet.js'
import {T,scene,tex,geo,mesh,paint,at,box,group,rod,flare,line,mat,lit,solids,obstacle,batch,v,pi,tau,decal,clock} from './base.js'
import {world,ground,foliage,plants,seaView} from './earth.js'
import {station,animateBase} from './outpost.js'
import {mood} from './render.js'
import {num,sites,chapters,caches,config} from './story.js'
let vessel,coastBase,coastCollisions,background,active=0,local,rotors=[],snow,entry,marker,targets=[]
const mint=lit(0x56faff,3),red=lit(0xff330b,5),gold=lit(0xff9931,2.5),black=mat(0x15212c,.56,.62),iron=mat(0x596471,.65,.68),chalk=mat(0xcad4d1,.6,.48),yellow=mat(0xff611a,.59,.48)
export function island(){
 world()
 sites.forEach(([x,z,name],i)=>settlement(i,x,z,name))
 for(const [x,z,w,h,tree] of plants){
  obstacle(x,z,w*2,w*2,h)
  solids.at(-1).material=tree?'wood':'stone'
  if(tree){tree.block=solids.at(-1);tree.block.tree=tree}
 }
 blocks.push(...solids);solids.length=0
 for(let c of chapters)for(let t of c.steps)if(t.targets)for(let a of t.targets)a[2]=ground(...a)+4
 for(const [x,z] of caches){
  const o=group(scene,x,ground(x,z),z);finds.push(o)
  box(o,black,0,1,0,1.2,2,1.2);mesh(o,new T.OctahedronGeometry(.75),gold,0,3,0)
  rod(o,new T.MeshBasicMaterial({color:0xffb345,transparent:true,opacity:.4}),0,13,0,.14,26)
 }
 const xyz=[]
 for(let i=0;i<1700;i++)xyz.push(Math.random()*54-27,Math.random()*30,Math.random()*54-27)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 weather=new T.Points(g,new T.PointsMaterial({size:.11,transparent:true,opacity:.68}));scene.add(weather)
 plane=vehicle(true).root;plane.visible=true
 trail=group(scene)
 rod(trail,new T.MeshBasicMaterial({color:0x76ffef,transparent:true,opacity:.46,depthWrite:false}),0,36,0,.31,72,10)
 mesh(trail,new T.TorusGeometry(3,.18,6,40),mint,0,25,0)
 flare(trail,0x41ffff,0,25,0,12)
 marker=group(scene)
 mesh(marker,new T.TorusGeometry(1,.021,6,80),mint,0,.1,0,false).rotation.x=pi/2
 let beam=new T.MeshBasicMaterial({color:0x4dfffd,transparent:true,opacity:.085,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false})
 rod(marker,beam,0,1.15,0,1,2.26,48).castShadow=false
 marker.visible=false
 for(let i=0;i<3;i++){
  const o=group(scene)
  rod(o,iron,0,-1.79,0,.11,3.5);rod(o,black,0,-.78,0,.64,.29)
  mesh(o,new T.IcosahedronGeometry(.49,1),red,0,0,0,false)
  for(let j=0;j<2;j++)mesh(o,new T.TorusGeometry(.71,.083,8,8),j?gold:iron,0,0,0).rotation.y=j*pi*.5
  flare(o,0xff3614,0,0,.34,3,3)
  targets.push(o);o.visible=false
 }
}
const blocks=[],districts=[],finds=[]
let centers=[],last=[Infinity,0],weather,plane,trail
export function nearby(p,others=[],force=false){
 if(!force&&Math.hypot(p.x-last[0],p.z-last[1])<14&&centers.length===others.length&&others.every((q,i)=>Math.hypot(q.pos.x-centers[i][0],q.pos.z-centers[i][1])<14))return
 centers=others.map(q=>[q.pos.x,q.pos.z])
 last=[p.x,p.z];solids.length=0
 for(let b of blocks)if(!b.tree?.down&&(Math.abs(b.x-p.x)<117&&Math.abs(b.z-p.z)<117||others.some(q=>Math.abs(b.x-q.pos.x)<101&&Math.abs(b.z-q.pos.z)<101)))solids.push(b)
}
function settlement(i,x,z,name){
 let h=ground(x,z),root=group(scene,x,h,z),base=group(root)
 districts.push({root,x,z})
 const light=[8,9,10,15,16,17].includes(i)?gold:mint
 const wall=(m,u,y,w,a,b,c)=>{box(base,m,u,y,w,a,b,c);obstacle(x+u,z+w,a,c,h+y+b/2)}
 let col=i>=12&&i<=14?chalk:iron
 function tower(u,w,H){
  wall(black,u,H/2-2,w,5.5,H+4,5.5)
  for(let s of [-1,1]){
   box(base,col,u+s*2.94,H*.5,w,1.49,H*.93,6.5)
   box(base,light,u+s*2.84,H*.55,w+3.28,.21,H*.68,.12)
  }
  box(base,yellow,u,H*.8,w,7.8,2,7)
  box(base,light,u,H+.16,w,4.3,.3,4.3)
  rod(base,black,u,H+4,w,.22,8)
  flare(root,0xff7733,u,H+8,w,3,3)
 }
 function cargo(u,w){
  wall(black,u,1.27,w,5,3.1,3)
  for(let s of [-1,1]){
   box(base,col,u,1.37,w+s*1.53,4.7,2.53,.1)
   for(let n=-2;n<=2;n++)box(base,black,u+n*.64,1.44,w+s*1.61,.23,1.86,.07)
   box(base,yellow,u+2.21*s,1.41,w,.41,3.01,3.4)
   box(base,mint,u+s*2.21,2.21,w+1.78,.3,.45,.06)
  }
 }
 if(i===0||i===1||i===4||i===12||i===21){
  const wreck=vehicle(true).body
  const shell=group(root,-10,i===21?-.36:-.81,-6)
  shell.rotation.set(i===21?0:.123,.39+i*.43,i===21?0:.224)
  shell.add(wreck)
  if(i!==21){
   for(let k=0;k<6;k++)box(base,k%2?iron:yellow,-15+k*1.95,.15,-1.8+Math.cos(k)*.77,1.07,.42,.67,.075).rotation.y=k*.83
   flare(shell,0xff5a13,1.17,2.07,1.46,2.84)
  }
  obstacle(x-10,z-6,13,9,h+4)
  if(i!==0)tower(17,-13,i===21?47:23)
  cargo(11,8)
 }else if([3,11,17].includes(i)){
  for(let s of [-1,1]){
   for(let j of [-1,1]){
    wall(col,10*s,4,8*j,1.6,9,10)
    wall(black,7*s,4,12*j,7,9,2)
    box(base,light,3.6*s,4,12*j,.25,8,.3)
   }
   for(let n=-3;n<=3;n++)box(base,light,8*s,7,n*3,1,.22,1.6)
  }
  box(base,black,0,9,0,24,1.5,28)
  for(let n=-2;n<=2;n++)box(base,iron,0,10,n*6,25,1,1)
  for(let n=0;n<3;n++)mesh(base,new T.TorusGeometry(2+n*.4,.12,6,36),light,0,5+n,0).rotation.x=pi/2
  tower(19,-11,55)
 }else if([8,9,10].includes(i)){
  tower(15,-8,29)
  let disc=group(root,15,33,-8)
  rotors.push([i,disc])
  let dish=group(disc);dish.rotation.z=.83
  rod(dish,iron,0,0,0,2.1,5,32,13)
  rod(dish,black,0,2.56,0,12.7,.2,32)
  mesh(dish,new T.TorusGeometry(13,.19,6,44),mint,0,2.62,0).rotation.x=pi/2
  rod(dish,mint,0,6,0,.23,9)
  cargo(-12,3)
 }else if([2,18,20].includes(i)){
  for(let k=-1;k<=1;k++){
   for(let s of [-1,1]){
    wall(iron,s*15,9,k*16,4.2,22,4)
    let arc=box(base,black,10*s,22,k*16,4,17,4);arc.rotation.z=s*.84
    box(base,light,s*12.83,11,k*16,.2,17,.6)
   }
   box(base,light,0,27,k*16,13,.68,3)
  }
  if(i===20)for(let j=0;j<4;j++)mesh(base,new T.TorusGeometry(51+j*2,1,8,80),j%2?light:black,0,58,-39)
 }else{
  tower(-18,-11,33+i);tower(17,-15,17+i)
  if([5,6,15].includes(i)){
   box(base,yellow,0,25,-11,64,3,3)
   for(let n=-2;n<=2;n++){rod(base,black,n*10,20,-11,.15,9);box(base,col,n*10,15,-11,6,3,4)}
  }
  cargo(8,9);cargo(-12,5)
 }
 if(i===21){
  // Kestrel floats offshore beyond the last landing lights.
  const ferry=group(root,-72,-h,111);vessel=ferry
  const hull=group(ferry);hull.rotation.y=-.49
  box(hull,black,0,1,0,79,9,22,4)
  box(hull,yellow,0,4,0,80,2.3,22.3,1)
  box(hull,chalk,1,7,0,66,6,19,1.9)
  box(hull,iron,-7,12,0,36,5,16,1.6)
  for(const side of [-1,1]){
   for(let n=-9;n<=9;n++)box(hull,mint,n*3.3,8,side*9.6,2.4,1,.15)
   box(hull,black,-7,12,side*8.05,34,2.8,.4)
   for(let n=-4;n<=4;n++)box(hull,gold,n*3.5-7,12,side*8.29,3,1.75,.14)
  }
  rod(hull,black,-13,22,0,.51,17);box(hull,mint,-13,27,0,11,.26,.46)
  batch(hull)
  for(let j=0;j<6;j++)for(let k of [-1,1]){
   let dx=-j*4.3+k*6,dz=22+j*8
   rod(base,iron,dx,-4,dz,.6,11)
   rod(base,gold,dx,1.61,dz,.48,.62)
  }
 }
 if(i===13||i===12){
  const ice=mat(0x94c8e6,.28,.18)
  for(let j=0;j<39;j++){
   const u=j*5-95,w=-63-13*Math.sin(j*.41)
   const H=44+21*Math.sin(j*1.3)+17*Math.cos(.24*j)
   let spike=rod(base,ice,u,H*.31,w,10,H,5,2)
   spike.rotation.z=.15+.22*Math.cos(j*7);spike.rotation.x=.21
   obstacle(x+u,z+w,12,10,h+H*.8)
   solids.at(-1).material='ice'
  }
 }
 if(i===15){
  for(let j=-7;j<=7;j++){
   const u=-64-j*j*.42,w=j*13
   if(Math.abs(w)<20)continue
   wall(iron,u,8,w,8,47,13)
   box(base,black,u+4,13,w,6,39,3)
   box(base,yellow,u+7,26,w,.22,6,3.2)
   box(base,mint,u+7,32,w,.26,.66,3.1)
  }
 }
 const panel=paint(1024,176,c=>{c.fillStyle='#0c1e29';c.fillRect(0,0,1024,176);c.textAlign='center';c.font='800 117px Barlow';c.fillStyle='#a0fff3';c.fillText(num(i+1)+'   /   '+name.toUpperCase(),512,129,990)})
 let sign=group(root,-8,0,17)
 box(sign,black,0,2,0,.33,5,.33)
 box(sign,black,0,4,0,8,1.4,.17)
 decal(sign,panel,0,4,.11,7.9,1.33)
 obstacle(x-8,z+17,.4,.4,h+5)
 batch(base)
}
export function zone(n){active=n;mood(n)}
export function visuals(step,alive,progress,show,p){
 const t=clock.value
 foliage(p)
 vessel.position.y=-ground(321,752)+Math.sin(t*.75)*.44;vessel.rotation.z=.014*Math.sin(t*.52)
 for(let q of districts)q.root.visible=Math.hypot(p.x-q.x,p.z-q.z)<620
 for(let [i,o] of rotors)o.rotation.y=i*.76+t*.24
 finds.forEach((f,i)=>{f.visible=!config.logs.includes(i);f.rotation.y=t})
 plane.position.set(p.x+105*Math.cos(t*.22),ground(p.x,p.z)+52+Math.sin(t*.55)*7,p.z-54+115*Math.sin(t*.22));plane.rotation.y=pi-t*.22;plane.rotation.z=.21;plane.scale.setScalar(2.4)
 weather.visible=active===2||active===3
 if(weather.visible){weather.position.set(p.x,p.y-6,p.z);let a=weather.geometry.attributes.position.array
 for(let i=1;i<a.length;i+=3)a[i]=(i*.071+30000-t*(active===2?22:3))%30
 weather.geometry.attributes.position.needsUpdate=true}
 trail.visible=show&&['hold','reach'].includes(step?.type)
 if(trail.visible){trail.position.set(step.x,ground(step.x,step.z),step.z);trail.rotation.y=Math.atan2(p.x-step.x,p.z-step.z)}
 marker.visible=show&&['hold','reach'].includes(step?.type)
 if(marker.visible){
  const {x,z}=step,r=step.type==='hold'?4.15:2.38
  marker.position.set(x,ground(x,z)+.11,z);marker.scale.set(r,.58+.41*progress,r)
 }
 targets.forEach((o,i)=>{
  o.visible=show&&step?.type==='break'&&!!alive[i]
  if(o.visible){let [x,z,h]=step.targets[i];o.position.set(x,h,z);o.rotation.y=t*1.9}
 })
}
