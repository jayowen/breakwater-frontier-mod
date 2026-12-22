import {T,v,pi,clamp,mix,sm,scene,cam,solids,group,box,rod,mat,lit,batch,mesh,paint} from './base.js'
import {ground} from './earth.js'
import {sound} from './audio.js'
export const duration=4.06
const rotate=(x,z,a,u,w)=>[x+u*Math.cos(a)+w*Math.sin(a),z-u*Math.sin(a)+w*Math.cos(a)]
function space(x,z,r){
 return Math.hypot(x,z)<1016&&ground(x,z)>.28&&!solids.some(b=>Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r)
}
// Pick a parking spot beside the caller. Sample the wheel track and overhangs.
export function dispatch(p,peers){
 let best=0,route
 for(let shift of [2.52,-2.52,1.5,-1.5,0]){
  let [x,z]=rotate(p.x,p.z,p.yaw,shift,0),side=shift<0?-1:1
  if(peers.some(q=>Math.hypot(x-(q.pickup?.[1]??q.pos.x),z-(q.pickup?.[2]??q.pos.z))<4.1))continue
  const [u,w]=rotate(x,z,p.yaw,-side*2.52,0)
  if(!space(u,w,.39)||Math.abs(ground(x,z)-ground(u,w))>.9)continue
  for(let bend of [0,side*.24,side*.47,-side*.22]){
   let limit=-4,h=ground(x,z)
   for(let d=-2;d<=36;d++){
    const [a,b]=rotate(x,z,p.yaw,bend*Math.max(0,d)**2/34,d)
    const y=ground(a,b)
    if(!space(a,b,1.81)||Math.abs(y-h)>.85)break
    h=y;limit=d-2
   }
   const score=limit-.73*Math.abs(bend)-Math.abs(Math.abs(shift)-2.52)*2
   if(limit>=5&&score>best){best=score;route=[0,x,z,side,limit,bend]}
  }
 }
 return route
}
export function arrival(p){
 const [t,x,z,side,len,bend]=p.pickup
 const k=clamp(1-t/1.86),d=len*k*k
 const [u,w]=rotate(x,z,p.yaw,bend*d*d/34,d)
 return {x:u,y:ground(u,w),z:w,yaw:p.yaw+Math.atan(2*bend*d/34),ride:1,speed:2*len*k/1.86,hatch:sm(1.42,1.99,t)*(1-sm(3.13,3.61,t)),dip:compression(t),brake:sm(.92,1.68,t)*(1-sm(2,2.43,t))}
}
export function board(p){
 const [,x,z]=p.pickup
 p.pickup=null;Object.assign(p,{x,z,y:ground(x,z),ride:1,cameraYaw:p.yaw,incline:0,pitch:-.12,speed:0,vx:0,vy:0,vz:0,on:true})
 sound('latch')
}
export function advancePickup(p,dt){
 const a=p.pickup,old=a[0],t=a[0]+=dt
 for(let [at,id] of [[1.26,'brakes'],[1.53,'hiss'],[1.96,'vault'],[2.21,'push'],[3.07,'seat'],[3.44,'lid']])if(old<at&&t>=at)sound(id)
 if(t>=duration)board(p)
}
// Two damped impulses, first on the side rail and again when the pilot lands.
function compression(t){
 function bump(time){let d=t-time;return d>0?Math.sin(23*d)*Math.exp(-9*d):0}
 return .085*bump(1.96)+.133*bump(3.045)
}
export function track(p){
 const [t,x,z,s]=p.pickup,y=ground(x,z),swing=sm(.53,1.99,t),end=sm(3.01,duration,t),portrait=cam.aspect<1
 const angle=(mix(3.01,1.955,swing)-.58*sm(1.87,3.36,t))*(1-end)
 const distance=mix(mix(5.9,portrait?8.55:6.13-.92*sm(1.96,2.72,t),swing),8.7,end)
 let [a,b]=rotate(x,z,p.yaw,-s*distance*Math.sin(angle),distance*Math.cos(angle))
 const [u,w]=rotate(x,z,p.yaw,-s*mix(1.44,.93,swing)*(1-end),mix(4.35,0,sm(.36,1.75,t)))
 const focus=y+mix(1.13+sm(1.79,2.51,t)*1.09-.28*sm(2.77,3.14,t),4.28-8.7*Math.tan(.26),end)
 let h=Math.max(ground(a,b)+1.3,y+mix(1.57+.92*swing+1.54*sm(2.07,3.27,t),4.28,end))
 // Keep the camera outside nearby rocks and structures.
 for(let i=7;i<=20;i++){
  const f=i/20,ex=mix(u,a,f),ez=mix(w,b,f),ey=mix(focus,h,f)
  if(solids.some(o=>o.h>ey-.14&&Math.abs(o.x-ex)<o.w+.17&&Math.abs(o.z-ez)<o.d+.17)){
   const k=(i-1)/20;a=mix(u,a,k);b=mix(w,b,k);h=mix(focus,h,k);break
  }
 }
 cam.position.set(a,h-.32*compression(t),b)
 cam.lookAt(u,focus,w)
 cam.fov=mix(portrait?76:mix(58,52,swing),66,end);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
const actors=[],up=v(0,1,0),front=v(0,0,-1)
function build(slot){
 const parent=group(scene),root=group(parent),torso=group(root),head=group(torso,0,.63,0)
 const base=mat(0x111b21,.68,.12),seam=mat(0x2e383d,.59,.26),plate=mat(0x8f9c9f,.36,.62)
 const shell=mat([0x29717a,0xffaa24,0x9778ef,0x9cc950][slot],.41,.45)
 for(let m of [base,seam,shell,plate]){m.envMapIntensity=1.68;m.emissive.copy(m.color).multiplyScalar(.09)}
 const stripe=lit(0x76faff,2.4),visor=mat(0xed9e30,.09,.73,{envMapIntensity:1.92}),limbs=[]
 const belt=group(root)
 box(belt,base,0,.035,0,.442,.171,.289,.057)
 box(belt,plate,0,.055,-.146,.149,.086,.048,.014)
 box(torso,base,0,.285,0,.397,.554,.291,.108,2)
 for(let i=0;i<3;i++)box(torso,seam,0,.163+i*.069,-.046,.367+i*.028,.064,.271,.028)
 box(torso,shell,0,.43,0,.554,.321,.36,.107,2)
 box(torso,plate,0,.437,-.159,.435,.208,.112,.046)
 box(torso,base,0,.351,.195,.387,.466,.187,.053)
 box(torso,shell,0,.359,.282,.302,.39,.097,.032)
 for(let i=0;i<4;i++)box(torso,seam,0,.255+i*.041,.336,.184,.02,.014)
 box(torso,stripe,0,.478,.337,.117,.038,.013)
 rod(torso,base,0,.603,0,.111,.142,14)
 box(head,shell,0,.129,-.038,.352,.369,.389,.142,3)
 box(head,base,0,.123,-.122,.361,.196,.233,.079,2)
 box(head,visor,0,.132,-.161,.335,.152,.21,.071,3)
 box(head,plate,0,.002,-.168,.214,.103,.129,.041)
 box(head,seam,0,.148,.153,.249,.108,.038,.014)
 box(head,stripe,0,.148,.175,.146,.025,.017)
 box(head,plate,0,.3,-.044,.087,.044,.278,.02)
 for(let s of [-1,1]){
  box(head,plate,.17*s,.073,0,.069,.163,.136,.028)
  box(torso,plate,s*.152,.391,.301,.04,.263,.034,.014)
  box(belt,seam,s*.223,.05,.017,.101,.183,.214,.036)
  box(belt,plate,s*.242,.053,.025,.081,.056,.214,.016)
  const thigh=group(parent),shin=group(parent),boot=group(parent)
  box(thigh,base,0,-.196,0,.211,.453,.226,.078)
  box(thigh,shell,s*.044,-.195,-.042,.172,.273,.209,.047)
  box(thigh,seam,0,-.281,-.016,.233,.062,.225,.029)
  box(shin,base,0,-.215,0,.166,.452,.184,.047)
  box(shin,plate,0,-.018,-.075,.207,.18,.144,.061)
  box(shin,shell,0,-.212,-.074,.158,.225,.113,.041)
  box(shin,seam,0,-.336,0,.175,.065,.201,.026)
  box(boot,base,0,-.03,-.054,.204,.143,.365,.045)
  box(boot,plate,0,-.022,-.165,.208,.093,.16,.038)
  box(boot,seam,0,-.102,-.063,.207,.048,.381,.02)
  const arm=group(parent),fore=group(parent),hand=group(parent)
  box(arm,base,0,-.15,0,.159,.361,.187,.055)
  box(arm,shell,0,-.035,0,.215,.219,.26,.064)
  box(arm,plate,s*.104,-.05,0,.031,.078,.151,.014)
  box(fore,seam,0,-.144,0,.163,.32,.18,.046)
  box(fore,shell,0,-.152,-.055,.174,.215,.13,.036)
  box(fore,base,0,-.291,0,.162,.064,.166,.02)
  box(hand,base,0,-.049,0,.127,.119,.099,.029)
  for(let k=0;k<4;k++)box(hand,seam,(k-1.5)*.031,-.134,-.021,.029,.086,.049,.012).rotation.x=.42
  box(hand,base,-s*.065,-.059,-.048,.049,.097,.055,.016)
  for(let o of [thigh,shin,boot,arm,fore,hand])batch(o)
  limbs.push({thigh,shin,boot,arm,fore,hand,s})
 }
 batch(head);batch(belt)
 const mask=paint(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#000b');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,64,64)})
 const shade=mesh(parent,new T.PlaneGeometry(1.27,1.08),new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false}),0,0,0,false)
 shade.rotation.x=-pi/2
 return {parent,root,torso,head,limbs,shade}
}
// Constant bone lengths, with an explicit knee or elbow bend direction.
function bone(part,a,b,f){
 const y=a.clone().sub(b).normalize(),x=f.clone().cross(y).normalize(),z=x.clone().cross(y)
 part.position.copy(a);part.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
function solve(a,b,target,pole,l,r,first,second,facing){
 const axis=target.clone().sub(a),d=clamp(axis.length(),Math.abs(l-r)+.006,l+r-.002)
 axis.normalize()
 const along=(d*d+l*l-r*r)/(2*d)
 const lateral=pole.clone().addScaledVector(axis,-pole.dot(axis)).normalize()
 const joint=a.clone().addScaledVector(axis,along).addScaledVector(lateral,Math.sqrt(Math.max(0,l*l-along*along)))
 const end=a.clone().addScaledVector(axis,d)
 bone(first,a,joint,facing);bone(second,joint,end,facing)
 b.position.copy(end)
}
// Cubic Hermite interpolation with flat tangents at contact holds and reversals.
function path(t,keys){
 let i=0
 while(i<keys.length-2&&t>keys[i+1][0])i++
 const a=keys[i],b=keys[i+1],dt=b[0]-a[0],f=clamp((t-a[0])/dt)
 function slope(n,j){
  const l=keys[n-1],m=keys[n],r=keys[n+1]
  if(!l||!r)return 0
  const x=(m[j]-l[j])/(m[0]-l[0]),y=(r[j]-m[j])/(r[0]-m[0])
  return x*y<=0?0:2*x*y/(x+y)
 }
 return a.slice(1).map((x,k)=>mix(x,b[k+1],f*f*(3-2*f))+dt*f*(1-f)*((1-f)*slope(i,k+1)-f*slope(i+1,k+1)))
}
export function showPickup(slot,p){
 if(!p?.pickup){if(actors[slot])actors[slot].parent.visible=false;return}
 const {parent,root,head,torso,limbs,shade}=actors[slot]??=build(slot)
 const [t,x,z,s]=p.pickup,base=ground(x,z),dip=compression(t)
 const [px,pz]=rotate(x,z,p.yaw,-2.52*s,0),dy=ground(px,pz)-base
 const [u,h,w]=path(t,[[0,2.52,.975,0],[.72,2.56,.963,.028],[1.15,2.48,.981,.02],[1.57,2.36,.894,.01],[1.86,2.01,.851,0],[2,1.854,.985,0],[2.19,1.732,1.482,0],[2.37,1.456,1.971,-.02],[2.59,.99,2.316,-.028],[2.72,.737,2.242,-.038],[2.94,.45,1.81,-.048],[3.085,.41,1.403,-.094],[3.211,.403,1.49,-.115],[3.48,.403,1.46,-.115]])
 const turn=sm(.74,1.59,t),sit=sm(2.37,2.988,t)
 const yaw=s*(-pi+pi*.5*(turn+sit)),wave=sm(.046,.434,t)*(1-sm(.747,1.22,t))
 const lean=sm(1.36,1.92,t)*(1-sm(2.34,2.91,t))
 parent.visible=t<3.61;parent.position.set(x,base,z);parent.rotation.y=p.yaw
 shade.visible=t<2.34;shade.position.set(-u*s,dy+.044,w)
 root.position.set(-s*u,h+dy*(1-sm(1.75,2.33,t))-dip,w)
 root.rotation.y=yaw
 torso.rotation.set(-.52*lean-.194*sm(2.38,2.58,t)*(1-sit)+.09*sit+.017*Math.sin(7*t),s*(.145*wave+.28*sm(2.08,2.42,t)*(1-sit)),s*(.118*lean-.124*wave))
 head.rotation.set(-.096*wave+.24*lean-.17*sm(1.54,1.83,t)+.24*sm(2.53,3.06,t),s*(.39*sm(.43,.87,t)*(1-turn)+.41*sm(2.03,2.4,t)*(1-sit)),.069*wave)
 torso.updateMatrix();root.updateMatrix()
 const forward=front.clone().applyQuaternion(root.quaternion)
 for(let {thigh,shin,boot,arm,fore,hand,s:d} of limbs){
  const lead=d===-s,k=lead?-1:1
  const hip=v(.124*d,0,0).applyMatrix4(root.matrix)
  const shoulder=v(.306*d,.48,0).applyMatrix4(torso.matrix).applyMatrix4(root.matrix)
  let [fu,fh,fw]=path(t,lead?
   [[0,2.52+k*.172,.127+dy,.12],[.91,2.52+k*.172,.127+dy,.12],[1.17,2.298,.224+dy,-.096],[1.34,2.247,.127+dy,-.162],[1.56,2.247,.127+dy,-.162],[1.76,1.898,.581,-.22],[1.95,1.46,.953,-.195],[2.211,1.46,.953,-.195],[2.43,1.51,1.72,-.28],[2.58,1.163,2.136,-.57],[2.755,.594,1.998,-.729],[3.056,.55,1.217,-.774],[3.37,.55,1.217,-.774]]:
   [[0,2.52+k*.172,.127+dy,-.12],[1.246,2.52+k*.172,.127+dy,-.12],[1.46,2.448,.21+dy,.11],[1.63,2.38,.127+dy,.18],[1.937,2.38,.127+dy,.18],[2.14,2.28,.666,.211],[2.31,2.184,1.304,.203],[2.55,1.719,1.912,.16],[2.723,1.186,2.141,.028],[2.884,.571,1.908,-.364],[3.08,.255,1.217,-.665],[3.37,.255,1.217,-.665]])
  const toe=v(-s*fu,fh-dip*sm(1.92,2.21,t),fw)
  const knee=forward.clone().multiplyScalar(.83).add(v(0,sm(2.11,2.5,t)*1.3,k*.206))
  solve(hip,boot,toe,knee,.443,.429,thigh,shin,forward)
  boot.rotation.set((lead?.35:.63)*sm(1.94,2.3,t)*(1-sm(2.45,2.72,t)),yaw,0,'YXZ')
  const reach=sm(lead?1.49:1.63,lead?1.916:2.035,t)
  const release=sm(lead?2.31:2.583,lead?2.781:3.067,t)
  let grip=v(.365*d,-.144,-.12).applyMatrix4(root.matrix)
  if(lead)grip.lerp(v(d*(.56+.076*Math.sin(t*14)),1.02,-.227).applyMatrix4(root.matrix),wave)
  const slide=sm(2.025,2.19,t)
  grip.lerp(v(-s*mix(1.336,1.072,slide),mix(1.609,1.937,slide)-dip,k*.381),reach)
  grip.lerp(v(-s*(.4+k*.205),1.93-dip,-.662),release)
  grip.y+=.279*Math.sin(pi*reach)+.41*Math.sin(pi*release)
  let pole=v(.38*d,-.42,.45).applyQuaternion(root.quaternion)
  pole.y+=.69*reach*(1-release)
  solve(shoulder,hand,grip,pole,.34,.329,arm,fore,forward)
  hand.quaternion.copy(fore.quaternion)
  if(lead)hand.rotateX(wave*.32*Math.sin(16*t))
  hand.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.74,yaw,0,'YXZ')),reach*(1-release))
 }
}
