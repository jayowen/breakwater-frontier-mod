import {T,scene,tex,mesh,group,paint,obstacle,clock,rand,r,v,C,pi,tau,pick,mat,lit,flare,box,rod,line,decal,at,batch,plane} from './base.js'
import {ground} from './earth.js'
const steel=mat(0x47535a,.49,.6),black=mat(0x1c282e,.58,.44),white=mat(0xb6bdba,.57,.32),orange=mat(0xee600b,.53,.34),glass=mat(0x122b37,.16,.74),light=lit(0x72eeff,5),lamp=lit(0xff510a,5)
let rotor,beam,fleet=[],specks,cargo,number,warning,doorLight,gate
function sign(str,col='#1b2630'){
 return paint(768,384,(ctx,w,h)=>{
  ctx.fillStyle=col;ctx.textAlign='center';ctx.font='800 330px Barlow';ctx.fillText(str,w/2,309,w*.93)
 })
}
function details(){
 cargo=paint(512,512,(c,w,h)=>{
  c.strokeStyle='#0f1015d9';c.lineWidth=8;c.strokeRect(15,15,482,482)
  for(let i=0;i<4;i++){
   let x=i%2?463:49,y=i<2?49:463
   c.fillStyle='#0f181c';c.beginPath();c.arc(x,y,10,0,tau);c.fill()
   c.fillStyle='#b3bdbd';c.fillRect(x-4,y-4,8,8)
  }
  c.fillStyle='#0e191f';c.fillRect(85,39,345,53)
  c.font='800 43px Barlow';c.fillStyle='#dfdfd6';c.fillText('PELAGOS  //  07',124,80)
  c.fillStyle='#131b23'
  for(let i=0;i<9;i++){c.beginPath();let x=81+37*i;c.moveTo(x,459);c.lineTo(x+21,459);c.lineTo(x+53,412);c.lineTo(x+32,412);c.fill()}
  for(let i=0;i<1300;i++){let y=Math.random()*512,x=Math.random()**6*230;c.fillStyle=i%3?'#45261855':'#ced5d853';c.fillRect(i%2?x:512-x,y,Math.random()*20,Math.random()*7)}
 })
 number=sign('07','#e5e5d7')
 warning=paint(1024,180,(c,w,h)=>{
  c.fillStyle='#172630';c.fillRect(0,0,w,h)
  c.fillStyle='#ffd49c';c.font='800 109px Barlow';c.fillText('TIDE   //   STATION   07',112,127,816)
  for(let i of [0,1]){c.fillStyle='#f07121';c.fillRect(i?974:0,0,50,180)}
 })
}
function pod(p,x,z,w,h,d){
 let y=ground(x,z)+h/2-.14,ob=group(p,x,y,z)
 box(ob,black,0,0,0,w,h,d,.13)
 for(let i of [-1,1]){
  box(ob,steel,0,i*h*.4,0,w+.07,h*.19,d+.09,.04)
  for(let j of [-1,1]){
   box(ob,black,j*(w/2-.19),i*h*.36,0,.29,h*.34,d+.2,.05)
   box(ob,orange,j*(w/2-.19),i*h*.36,(d/2+.106),.21,h*.10,.015)
   box(ob,white,j*(w/2-.24),0,0,.21,h*.9,d+.12,.04)
   box(ob,orange,i*w*.235,0,j*(d/2+.024),w*.42,h*.55,.08,.04)
   decal(ob,cargo,i*w*.235,0,j*(d/2+.066),w*.405,h*.536,j<0?pi:0)
   for(let k of [-1,1])box(ob,black,i*w*.235+k*.09,.015,j*(d/2+.077),.058,h*.27,.038).rotation.z=-.32
  }
  for(let j of [-1,1]){
   box(ob,steel,i*(.5*w-.042),.37*h,j*.44*d,.169,.29*h,.33,.024)
   for(let k of [-1,1])box(ob,black,i*(.5*w-.042),.43*h,j*.44*d+k*.064,.18,.06*h,.04)
  }
  box(ob,steel,i*w*.5,0,0,.06,h*.6,d*.79,.03)
  for(let j=-2;j<=2;j++)box(ob,black,i*(w*.5+.034),0,j*d*.13,.028,h*.4,.085)
  box(ob,light,0,h*.38,i*(d/2+.052),.33,.047,.03)
 }
 obstacle(x,z,w+.13,d+.16,y+h*.51)
}
function relay(p,x,z,h,style=1){
 let o=group(p,x,0,z)
 box(o,black,0,h*.42,0,4.85,h*.85,4.5,.35)
 for(let j=0;j<6;j++)box(o,steel,0,h*(.18+.104*j),0,5.08,.31,4.76,.11)
 for(let i of [-1,1]){
  let wing=group(o,i*2.29,h*.58,.2)
  wing.rotation.z=-.095*i
  box(wing,white,0,0,0,1.59,h*.81,6.5,.34)
  box(wing,orange,0,h*.235,0,1.64,h*.101,6.61,.17)
  box(wing,steel,0,h*.396,0,1.63,.78,6.54,.15)
  box(wing,black,-.818*i,.5,.7,.096,h*.53,4.8)
  box(wing,light,-.89*i,1.7,2.5,.085,h*.46,.14)
  box(wing,steel,0,-h*.24,2.57,1.93,h*.37,2.8,.16)
  for(let j=0;j<9;j++)box(wing,black,0,h*(.084+j*.011),3.242,1,.117,.12)
  box(wing,black,0,-h*.047,3.26,.43,h*.15,.12)
  box(wing,light,0,-h*.041,3.34,.085,h*.134,.14)
  box(wing,lamp,0,h*.416,2.8,.44,.15,.37)
  flare(wing,0xff4a16,0,h*.43,3,2.3)
  rod(wing,steel,.2,h*.45,1.5,.059,h*.107)
  rod(wing,steel,-.22,h*.47,-1.5,.051,h*.16)
  for(let j=0;j<3;j++)box(o,steel,i*(3.1+j*.6),h*.20-2*j,0,1.6,h*.46-j*2.2,6.5,.16).rotation.z=i*.13
 }
 box(o,white,0,h*.476,2.8,3.23,h*.442,.89,.13)
 box(o,orange,0,h*.666,2.84,3.28,h*.066,.91,.12)
 decal(o,sign(style?'07':'04'),0,h*.55,3.268,4.8,3.26)
 for(let i=0;i<5;i++)box(o,black,-.97+i*.48,h*.447,3.26,.21,.84,.055).rotation.z=-.36
 for(let j=0;j<3;j++){
  box(o,black,0,h*.32-j*.7,3.28,2.68,.54,.18)
  for(let k=0;k<3;k++)box(o,steel,0,h*.325-j*.7-k*.12,3.4,2.56,.047,.11)
 }
 box(o,black,0,5,0,12,10,10,.55)
 for(let i of [-1,1]){
  box(o,white,4.9*i,5,3.53,2.95,10,4.2,.35).rotation.z=i*.12
  box(o,orange,4.57*i,7.3,3.6,3.01,1.1,4.26,.1).rotation.z=i*.12
  box(o,glass,0,7.6,i*5.08,7.66,1.9,.39)
  for(let j=-3;j<=3;j++)box(o,steel,j*1.16,7.62,5.32,.068,2,.11).rotation.z=.24
  for(let j=0;j<6;j++){
   box(o,steel,i*4.62,2.06+j*.42,5.71,1.72,.23,.26,.06).rotation.x=.23
  }
  for(let j=0;j<7;j++)box(o,black,4.9*i,6.11+j*.08,5.659,1.88,.03,.06)
  box(o,steel,0,9.12,5.3,9.1,.97,1.6,.25)
  box(o,light,0,8.71,6.12,4,.053,.068)
 }
 for(let i of [-1,1]){
  for(let j=0;j<4;j++){
   box(o,steel,i*2.62,j*1.38+1.37,5.12,1.48,1.25,.27,.08)
   box(o,black,i*2.62,j*1.38+1.37,5.264,1.29,1.08,.04)
   box(o,white,i*2.62,j*1.38+1.37,5.29,1.13,.92,.062,.024)
  }
  for(let j=0;j<3;j++){
   box(o,steel,i*(1.88+.32*j),h*.663,2.67,.185,h*.259,.68)
   box(o,black,i*(1.88+.32*j),h*.737,3.03,.122,h*.071,.076)
  }
  for(let j=0;j<6;j++)box(o,steel,i*(2.67+j*.022),h*(.835+j*.018),3.49,1.38,.075,.056)
 }
 decal(o,number,0,4.4,5.04,3.87,2.51)
 obstacle(x,z,12.45,11.55,h)
}
function platform(p){
 let o=group(p,0,0,-27)
 box(o,steel,0,3.15,0,10,6.3,6,.36)
 for(let i of [-1,1]){
  box(o,white,4.3*i,3,0,1.5,6.2,6.6,.17).rotation.z=i*.15
  box(o,orange,4.26*i,3,0,1.57,1.08,6.67,.17).rotation.z=i*.15
  box(o,black,i*3.3,3.2,3.12,.54,5.3,.32)
  box(o,light,i*3.3,3.4,3.31,.096,3,.04)
 }
 box(o,black,0,3,3,6,5,.42)
 for(let j=0;j<10;j++)box(o,steel,0,1+j*.4,3.25,5.7,.35,.09,.02)
 doorLight=lit(0xff7011,3.45)
 box(o,doorLight,0,6.22,3.04,2,.087,.15)
 decal(o,warning,0,5.616,3.245,3.03,.53)
 for(let i of [-1,1]){
  for(let j=0;j<7;j++)box(o,steel,i*4.46,4.11+j*.18,3.37,1.08,.095,.12)
  box(o,black,i*2.94,3.4,3.37,.18,4.62,.13)
  box(o,orange,i*2.94,4.7,3.37,.19,.48,.15)
  box(o,steel,i*2.63,3.85,3.38,.28,1.45,.11,.017)
  for(let j=0;j<5;j++)box(o,doorLight,i*2.63,3.48+j*.174,3.458,.157,.036,.052)
 }
 gate=group(scene,0,3.79,-23.53)
 for(let i of [-1,1])box(gate,light,i*.35,.13,0,.99,.145,.069,.028).rotation.z=-i*.61
 flare(gate,0x17faff,0,.09,.036,2.42,1.66,1.28)
 gate.visible=false
 rod(o,black,0,6.59,0,3.91,.68,32)
 rod(o,light,0,6.94,0,3.67,.13,32)
 rod(o,steel,0,7.14,0,3.59,.32,32)
 rotor=group(scene,0,10.95,-27)
 for(let j=0;j<12;j++){
  let blade=group(rotor);blade.rotation.z=j*pi/6
  box(blade,steel,0,3.35,0,1.67,.74,1.87,.12)
  box(blade,j%3==0?orange:white,0,3.35,.97,1.64,.64,.24,.066)
  box(blade,light,0,2.95,0,1.42,.09,1.52)
  box(blade,black,0,3.45,1.08,.84,.29,.14)
  box(blade,light,0,3.45,1.16,.64,.063,.087)
 }
 batch(rotor)
 for(let s of [-1,1])mesh(o,new T.TorusGeometry(2.79,.054,8,64),light,0,10.95,.5*s)
 beam=group(scene,0,10.95,-27)
 let core=mesh(beam,new T.IcosahedronGeometry(.64,3),light,0,0,0,false)
 flare(beam,0x02e6ff,0,0,.7,8,8,2);flare(beam,0x02caff,0,0,1,17,.66,1.6)
 for(let w of [.04,.17,.42,1.16]){
  let m=new T.MeshBasicMaterial({color:0x35efff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.062/w,side:T.DoubleSide})
  rod(beam,m,0,89,0,w,178,8).castShadow=false
 }
 obstacle(0,-27,10,6.8,7.4)
}
function bridge(p){
 for(let i=0;i<2;i++){
  let z=-24-3*i
  box(p,steel,-21.8,10.8,z,34,1.5,1.6)
  box(p,white,-21.8,12.6,z,34,1,1.9,.14)
  for(let j=0;j<18;j++){
   box(p,black,-39+j*2,11.7,z,.28,2.3,1.81).rotation.z=j%2?.68:-.68
   box(p,light,-39+j*2,10.4,z+.89,.63,.07,.08)
  }
 }
 for(let x of [-30,-18,-6]){
  box(p,steel,x,5,-25,2.6,11.5,6,.2)
  box(p,orange,x,8.8,-25,2.61,1.4,6.1,.19)
  obstacle(x,-25,2.75,6,11)
 }
}
function ship(size){
 const o=group(scene)
 box(o,black,0,0,0,2.2,1.24,7,.46)
 box(o,steel,0,.38,-1.6,1.84,1.38,5.2,.42)
 box(o,glass,0,.54,2.7,1.86,.56,2.18,.2).rotation.x=.26
 for(let s of [-1,1]){
  box(o,steel,2.24*s,-.12,-.6,4.18,.55,3.03,.16).rotation.y=.42*s
  box(o,white,3.68*s,.04,-1.15,1.02,1.05,4.88,.28)
  box(o,orange,3.68*s,.04,-.08,1.06,1.09,.8,.2)
  box(o,black,3.68*s,.04,-3.64,1.08,1.06,.67,.14)
  box(o,light,3.68*s,.04,-4.01,.77,.68,.081)
  flare(o,0x09caff,3.68*s,.04,-4.2,3,1.9,2)
  box(o,black,s*2.2,.15,-1,.36,1,4.8,.15)
  box(o,steel,s*1.27,1.15,-2.55,.33,2.5,1.67,.088).rotation.z=-.52*s
  box(o,lamp,4.17*s,.13,-.7,.14,.13,.52)
 }
 batch(o,false);o.scale.setScalar(size);return o
}
export function station(){
 details()
 let rough=paint(512,512,(ctx,w,h)=>{
  let data=ctx.createImageData(w,h)
  for(let i=0;i<data.data.length;i+=4){let m=rand()**3*62+193;data.data.set([m,m,m,255],i)}
  ctx.putImageData(data,0,0)
  for(let i=0;i<340;i++){ctx.strokeStyle=rand()<.5?'#29252532':'#ffffff90';ctx.lineWidth=r(.2,1.9);let x=r(0,w),y=r(0,h);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+r(-14,14),y+r(0,108));ctx.stroke()}
 },true)
 for(let m of [steel,black,white,orange]){m.map=rough;m.roughnessMap=rough;m.bumpMap=rough;m.bumpScale=.011}
 let base=group(scene)
 relay(base,-12,-20,29)
 relay(base,28,-49,23,0)
 platform(base);bridge(base)
 for(let j=0;j<4;j++){
  let curve=new T.CatmullRomCurve3([v(-11.9,19+j*.83,-21.5+j*.33),v(-21,15+j*.37,-20.8),v(-35,17+j*.66,-20.9+j*.77)])
  mesh(base,new T.TubeGeometry(curve,22,.047,6),black,0,0,0)
 }
 for(let j=0;j<3;j++){
  let curve=new T.CatmullRomCurve3([v(-10.2,15.3+j*.38,-19.7),v(-7,10.3+j*.49,-21),v(-3.4,8.12,-26+j*.44)])
  mesh(base,new T.TubeGeometry(curve,18,.067,6),black,0,0,0)
 }
 for(let p of [[-4.5,13,2.9,2.15,2.4],[-2.2,13.3,1.6,1.23,1.56],[3.4,4,3,2.1,2.2],[-5.3,-7,2.6,1.95,2.18],[1.9,-15,2.98,1.96,2.4],[-11,3,3.1,2,2.15],[8,13,1.8,1.52,1.7]])pod(base,...p)
 for(let [x,z] of [[-4,19],[6,12],[6,-13],[-8,1],[3,-20]]){
  let y=ground(x,z);rod(base,black,x,y+.77,z,.099,2.02);rod(base,white,x,y+1.34,z,.126,.72)
  rod(base,orange,x,y+1.46,z,.13,.19);rod(base,light,x,y+1.8,z,.12,.27)
  flare(base,0x64dfff,x,y+1.89,z,1.12)
 }
 batch(base)
 fleet=[ship(1.19),ship(.64),ship(.76)]
 let g=new T.BufferGeometry(),a=[]
 for(let i=0;i<1200;i++)a.push(r(-24,21),r(-1,16),r(-37,43))
 g.setAttribute('position',new T.Float32BufferAttribute(a,3));specks=at(scene,new T.Points(g,new T.PointsMaterial({color:0xfff2ba,size:.018,transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending})))
}
export function animateBase(t,active){
 gate.visible=active;gate.position.y=3.97+.22*Math.sin(t*3)
 doorLight.color.copy(C(active?0x05ffe2:0xff6705)).multiplyScalar(3.4)
 rotor.rotation.z=t*.17;beam.scale.x=beam.scale.z=1+.11*Math.sin(t*7)
 specks.position.set(Math.sin(t*.24)*4,Math.cos(t*.74)*.48,Math.sin(t*.16)*4)
 fleet.forEach((o,i)=>{
  let a=t*.072+i*.19-1.055
  o.position.set(73+Math.sin(a)*58,17+3*Math.sin(a*2)+i*.87,-22-44*Math.cos(a)-i*6)
  o.rotation.set(-.09,pi/2-a,.17*Math.cos(a))
 })
}
