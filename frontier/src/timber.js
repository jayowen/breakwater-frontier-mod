// Windfall uses the forest's existing instances. Only struck trees animate.
import {T,scene,v,solids,clock,pi,tau,clamp,mix,mat,C} from './base.js'
import {ground,grove} from './earth.js'
import {sound} from './audio.js'
import {mobile} from './story.js'
const down=[],falling=[],chips=[],axis=v(),up=v(0,1,0),temp=new T.Object3D()
const maxDebris=mobile?80:176
let sweep=0,offset=0,restTime=0
export function impactView(){return offset}
let bark,heart,splinters,shake=0,dirty=false,lastX=Infinity,lastZ=0
function pool(g,m,n){
 const inst=new T.InstancedMesh(g,m,n);inst.frustumCulled=false;inst.count=0
 inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.receiveShadow=true;scene.add(inst);return inst
}
function init(){
 bark=pool(new T.CylinderGeometry(.89,1.13,1,9),mat(0x583d2a,.98,0),256)
 heart=pool(new T.CylinderGeometry(.7,.9,.104,9),mat(0xdba363,.92,.02),256)
 splinters=pool(new T.TetrahedronGeometry(1,0),mat(0xffffff,.93,0),maxDebris)
}
function put(o,i){temp.updateMatrix();o.setMatrixAt(i,temp.matrix)}
function scatter(x,y,z,dx,dz,force,leaf=false){
 for(let j=0;j<(leaf?14:mobile?19:35);j++){
  const a=Math.random()*tau,r=2+Math.random()*7,k=Math.random()*.094+.033
  chips.push({x,y:y+Math.random()*.52,z,vx:Math.cos(a)*r+dx*force*.17,vz:Math.sin(a)*r+dz*force*.17,vy:3.3+Math.random()*7.65,a,
    width:k,len:k*(leaf?2.4:4.2),life:.52+Math.random()*.61,tint:C(leaf?(j%2?0x5c793b:0x8a9a56):[0xeab478,0x9f6b40,0x724128,0xf1d2a7][j%4])})
 }
 if(chips.length>maxDebris)chips.splice(0,chips.length-maxDebris)
}
function noise(k,b,p){
 const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz)
 if(d<83)sound(k,clamp((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/Math.max(d,1),-1,1),d)
}
function write(tree,matrix){
 for(const o of [tree.wood,tree.leaves]){
  o.setMatrixAt(tree.index,matrix);o.instanceMatrix.needsUpdate=true
 }
}
export function fell(id,angle,force,p){
 const tree=grove[id]
 if(!tree||tree.down||!Number.isFinite(angle)||!Number.isFinite(force))return false
 if(!bark)init()
 tree.down=true;down.push(tree);dirty=true
 const i=solids.indexOf(tree.block);if(i>=0)solids.splice(i,1)
 const dx=Math.sin(angle),dz=Math.cos(angle),{x,y,z,len}=tree
 const height=.37+.011*len
 // Find a resting incline from the highest terrain contact along the trunk.
 let rest=pi*.67
 for(let j=1;j<=10;j++){
  const d=j*(len-1.6)*.099
  rest=Math.min(rest,pi*.5-Math.atan2(ground(x+dx*d,z+dz*d)+.16-y-height,d))
 }
 rest=clamp(rest,.53,2.04)
 const f={tree,x,y:y+height,z,dx,dz,rest,height,angle:0,omega:.83+clamp(force/34)*2.35,force,rebounds:0,age:0}
 falling.push(f)
 scatter(x,y+height,z,dx,dz,force)
 noise('crack',f,p)
 return true
}
export function hitTrees(p,emit){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),sign=Math.sign(p.speed)
 if(Math.abs(p.speed)<.15)return
 for(let i=solids.length-1;i>=0;i--){
  const b=solids[i],tree=b.tree
  if(!tree||tree.down)continue
  const x=b.x-p.x,z=b.z-p.z
  if(Math.abs(x)>4||Math.abs(z)>4)continue
  const lateral=x*c-z*s,depth=-(x*s+z*c)*sign,r=tree.len*.019
  if(Math.abs(lateral)>1.74+r||depth< -1.66||depth>2.89+r)continue
  const force=Math.abs(p.speed),angle=Math.atan2(-sign*s,-sign*c)-sign*clamp(lateral*.28+(lateral<0?-.59:.59),-1,1)
  if(fell(tree.id,angle,force,p)){
   if(restTime<.18)sweep=(lateral<0?1:-1)*clamp(force/17,.4,1)
   restTime=.68
   p.speed*=.93-.005*tree.len;shake=Math.min(.137,shake+.029+force*.0027)
   emit(tree.id,angle,force)
  }
 }
}
export function forestShake(){
 return shake*Math.sin(clock.value*85)
}
export function updateFallen(dt,p){
 if(!bark)return
 restTime-=dt
 offset=mix(offset,restTime>0?sweep:0,1-Math.exp(-dt*(restTime>0?8:3.8)))
 shake*=Math.exp(-10*dt)
 for(let i=falling.length-1;i>=0;i--){
  const f=falling[i],{tree,x,y,z,dx,dz}=f
  f.age+=dt
  f.omega+=(1.5*9.81/Math.max(4,tree.len-2)*Math.sin(f.angle)+1.9)*dt
  f.angle+=f.omega*dt
  if(f.angle>=f.rest||f.age>2.4){
   f.angle=f.rest
   if(!f.rebounds){
    const d=.58*tree.len*Math.sin(f.rest),tx=x+dx*d,tz=z+dz*d
    scatter(tx,ground(tx,tz)+.2,tz,dx,dz,2,true);noise('timber',{x:tx,z:tz},p)
   }
   f.omega*=-.144
   if(++f.rebounds>1||f.age>2.4)falling.splice(i,1)
  }
  // Rotate both crown and trunk around the splintered end.
  axis.set(dz,0,-dx)
  temp.quaternion.setFromAxisAngle(axis,f.angle).multiply(tree.spin)
  temp.position.set(x,y,z)
  temp.scale.set(tree.len,tree.len-1-f.height,tree.len)
  temp.updateMatrix();write(tree,temp.matrix)
 }
 if(chips.length||splinters.count){
  let n=0
  for(let i=chips.length-1;i>=0;i--){
   const b=chips[i];b.vy-=19*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.life-=dt
   if(b.life<=0||b.y<ground(b.x,b.z)){chips.splice(i,1);continue}
   temp.position.set(b.x,b.y,b.z);temp.rotation.set(b.life*12,b.life*17,b.a)
   temp.scale.set(b.width,b.len,b.width*.58).multiplyScalar(clamp(b.life*4))
   splinters.setColorAt(n,b.tint);put(splinters,n++)
  }
  splinters.count=n;splinters.instanceMatrix.needsUpdate=true
  if(splinters.instanceColor)splinters.instanceColor.needsUpdate=true
 }
 if(!dirty&&Math.hypot(lastX-p.x,lastZ-p.z)<12)return
 dirty=false;lastX=p.x;lastZ=p.z
 const local=down.filter(q=>Math.abs(q.x-p.x)<160&&Math.abs(q.z-p.z)<160)
 if(local.length>256)local.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))
 const n=Math.min(256,local.length)
 for(let i=0;i<n;i++){
  const {x,y,z,len}=local[i],r=len*.02,h=.37+.011*len
  temp.position.set(x,y+h*.5-.17,z);temp.rotation.set(0,x*.123,0);temp.scale.set(r,h+.34,r);put(bark,i)
  temp.position.y=y+h;temp.rotation.z=.14;temp.scale.set(r,1,r);put(heart,i)
 }
 for(const o of [bark,heart]){o.count=n;o.instanceMatrix.needsUpdate=true}
}
export function resetFallen(){
 for(const tree of down){tree.down=false;write(tree,tree.original)}
 down.length=falling.length=chips.length=0;shake=sweep=offset=restTime=0;dirty=true
 if(bark)bark.count=heart.count=splinters.count=0
}
export const timberState=p=>({felled:down.length,falling:falling.length,last:down.at(-1)?.id,trees:solids.filter(b=>b.tree&&Math.hypot(b.x-p.x,b.z-p.z)<52).map(b=>[b.tree.id,b.x,b.z,b.tree.len])})
