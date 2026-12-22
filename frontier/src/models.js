import {T,scene,hands,tex,mesh,group,paint,clock,rand,r,v,C,pi,tau,pick,mat,lit,flare,box,rod,line,decal,at,batch,plane,clamp,mix} from './base.js'
let display,iron,graphite,rubber,alloy,shell,trim,accent,light,readout,last,pulse,body,flash,muzzle,front,bracer
export function finish(){
 let wear=paint(1024,1024,(ctx,w,h)=>{
  let data=ctx.createImageData(w,h)
  for(let i=0;i<data.data.length;i+=4){
   let n=rand()**.55*89+165;data.data.set([n,n,n,255],i)
  }
  ctx.putImageData(data,0,0)
  for(let i=0;i<5500;i++){
   let x=r(0,w),y=r(0,h),dx=r(-1,1)*rand()**3*66,dy=r(-.6,.6)*dx
   ctx.lineWidth=r(.28,2.4)
   for(let j=0;j<2;j++){
    ctx.strokeStyle=j?'rgba(255,255,255,.57)':'rgba(30,24,15,.31)'
    ctx.beginPath();ctx.moveTo(x,y+j);ctx.lineTo(x+dx,y+j+dy);ctx.stroke()
   }
  }
  for(let i=0;i<6000;i++){let x=r(0,w),y=r(0,8);ctx.fillStyle=rand()<.64?'#29231f60':'#ffffffce';ctx.fillRect(x,y,r(1,4),r(1,4));ctx.fillRect(y,x,r(1,4),r(1,4))}
 },true)
 let paintMetal=(c,rr,mm)=>mat(c,rr,mm,{map:wear,roughnessMap:wear,bumpMap:wear,bumpScale:.00015})
 graphite=paintMetal(0x29343e,.52,.68);iron=paintMetal(0x59626b,.48,.75);rubber=paintMetal(0x111519,.82,.12);alloy=paintMetal(0x9da7ab,.4,.89);shell=paintMetal(0xbac5c8,.45,.55);trim=paintMetal(0xf96312,.49,.48);accent=paintMetal(0x435859,.56,.63);light=lit(0x20e5ff,3.8)
}
function slab(p,m,pts,x,w,bevel=.003){
 let shape=new T.Shape(pts.map(([z,y])=>new T.Vector2(-z,y)))
 let g=new T.ExtrudeGeometry(shape,{depth:w,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2})
 g.rotateY(pi*.5);g.translate(x-w/2,0,0)
 let uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*4)
 return mesh(p,g,m,0,0,0)
}
function bolt(p,x,y,z,r=.006){
 let o=rod(p,rubber,x,y,z,r,.004,12);o.rotation.z=pi/2
 rod(p,alloy,x-.002,y,z,r*.74,.004,8).rotation.z=pi/2
 rod(p,rubber,x-.004,y,z,r*.37,.002,6).rotation.z=pi/2
}
export function buildView(){
 body=group(hands)
 let gun=group(body)
 const b=(m,x,y,z,w,h,d,r=.002)=>box(gun,m,x,y,z,w,h,d,r,2)
 function tube(m,x,y,z,r,d,n=24){
  let o=rod(gun,m,x,y,z,r,d,n);o.rotation.x=pi/2;return o
 }
 b(rubber,0,-.023,-.47,.114,.122,.835,.02)
 b(iron,0,-.008,-.44,.14,.094,.621,.014)
 b(graphite,0,-.04,-.265,.153,.136,.412,.02)
 b(rubber,0,.033,-.358,.126,.051,.426,.012)
 b(alloy,0,.041,-.571,.099,.032,.339,.006)
 tube(rubber,0,-.022,-.892,.044,.29)
 tube(iron,0,-.022,-.986,.045,.11,12)
 tube(trim,0,-.022,-.963,.046,.014)
 for(let i=0;i<7;i++)tube(graphite,0,-.022,-.981-.01*i,.047,.005,12)
 b(graphite,0,-.018,-.74,.128,.113,.312,.02)
 for(let i=0;i<9;i++)b(iron,0,-.012,-.652-i*.027,.137,.115,.016,.005)
 b(iron,0,.054,-.688,.076,.015,.368)
 for(let i=0;i<17;i++)b(graphite,0,.065,-.531-i*.02,.072,.014,.013)
 for(let s of [-1,1]){
  slab(gun,shell,[[-.89,.035],[-.79,.054],[-.675,.048],[-.618,-.025],[-.645,-.06],[-.86,-.046],[-.89,-.021]],s*.071,.014)
  for(let i=0;i<6;i++)b(rubber,s*.081,.013,-.84+i*.029,.005,.042,.014,.002).rotation.x=.32
  b(trim,s*.081,-.027,-.771,.007,.01,.152)
  slab(gun,shell,[[-.63,.062],[-.571,.079],[-.349,.079],[-.313,.036],[-.394,.018],[-.478,.02],[-.532,-.072],[-.643,-.05],[-.652,.014]],s*.072,.024,.005)
  slab(gun,graphite,[[-.49,.001],[-.297,.001],[-.243,-.068],[-.46,-.068],[-.513,-.041]],s*.079,.024)
  b(trim,s*.091,.04,-.54,.004,.082,.035).rotation.x=.46
  b(rubber,s*.091,.04,-.511,.004,.081,.008).rotation.x=.46
  b(iron,s*.091,.049,-.615,.004,.011,.046)
  b(rubber,s*.096,-.033,-.396,.008,.033,.138)
  b(light,s*.101,-.028,-.406,.004,.003,.084)
  for(let i=0;i<4;i++)b(alloy,s*.101,-.042,-.445+i*.026,.004,.003,.021)
  slab(gun,accent,[[-.402,.047],[-.353,.089],[-.187,.089],[-.113,.032],[-.113,-.088],[-.232,-.092],[-.282,-.028],[-.322,.019]],s*.082,.024,.006)
  b(rubber,s*.1,.037,-.269,.003,.035,.095)
  for(let i=0;i<3;i++)b(trim,s*.103,.037,-.30+.019*i,.003,.026,.009,.001).rotation.x=.38
  b(graphite,s*.084,.068,-.339,.028,.041,.02,.004)
 }
 for(let [y,z] of [[.061,-.58],[.057,-.423],[-.039,-.548],[.027,-.867],[.037,-.67]])bolt(gun,-.089,y,z)
 for(let [y,z] of [[.073,-.217],[.055,-.325],[-.043,-.218],[-.032,-.481]])bolt(gun,-.101,y,z,.006)
 b(iron,0,.081,-.503,.108,.023,.28,.006)
 for(let i=0;i<5;i++)b(rubber,0,.096,-.548-i*.019,.085,.016,.011)
 b(graphite,0,.103,-.452,.134,.038,.154,.008)
 b(iron,0,.122,-.46,.113,.012,.1)
 for(let i of [-1,1]){
  b(graphite,.057*i,.158,-.458,.014,.082,.076,.005).rotation.z=i*.14
  b(iron,.057*i,.158,-.421,.016,.08,.014,.004).rotation.z=i*.14
  b(light,.057*i,.157,-.413,.004,.022,.003,.001).rotation.z=i*.14
  b(graphite,.049*i,.2,-.456,.018,.033,.069,.005).rotation.z=i*.57
  b(iron,.046*i,.201,-.425,.018,.034,.012,.004).rotation.z=i*.57
  b(iron,.069*i,.116,-.466,.016,.026,.064)
  for(let j=0;j<5;j++)b(rubber,.078*i,.116,-.49+j*.012,.004,.014,.006)
 }
 b(graphite,0,.215,-.456,.083,.015,.066,.005)
 b(iron,0,.215,-.426,.082,.014,.012,.004)
 b(rubber,0,.129,-.428,.091,.014,.029)
 b(light,0,.133,-.412,.031,.003,.004,.0005)
 let lens=new T.MeshBasicMaterial({color:0x069aaa,transparent:true,opacity:.18,depthWrite:false})
 plane(gun,lens,0,.171,-.468,.102,.074)
 b(rubber,0,.071,-.317,.156,.037,.158,.009)
 b(iron,0,.089,-.33,.132,.019,.108,.006)
 
 display=group(body,-.024,.102,-.265)
 display.rotation.set(-.47,-.23,-.04)
 box(display,rubber,0,0,0,.144,.094,.075,.011,3)
 box(display,alloy,0,0,.032,.135,.084,.018,.006)
 box(display,graphite,0,0,.039,.129,.079,.015,.006)
 readout=paint(512,256,()=>{})
 plane(display,new T.MeshBasicMaterial({map:readout,color:C(0xffffff).multiplyScalar(1.88)}),0,0,.047,.114,.062)
 for(let i of [-1,1])box(display,trim,i*.071,0,.012,.011,.058,.031,.003)
 const brand=paint(1024,256,(c,w,h)=>{
  c.fillStyle='#262E30';c.font='800 146px Barlow';c.fillText('VOLT   //  9',25,156,950)
  c.fillRect(27,185,535,12);c.font='600 35px Space';c.fillText('DEEP RANGE',590,203)
 })
 decal(gun,brand,-.0877,.052,-.438,.11,.034,-pi/2)
 batch(gun)
 bracer=group(body)
 let end=v(-.111,-.123,-.655),start=v(-.465,-.379,-.315)
 function arm(m,k,l,rr,rs=rr){line(bracer,m,start.clone().lerp(end,k),start.clone().lerp(end,l),rr,16,rs)}
 arm(rubber,0,1.05,.103,.068);arm(iron,.18,.74,.122,.092);arm(accent,.23,.69,.126,.098)
 arm(trim,.65,.69,.105);arm(graphite,.726,.825,.099,.093);arm(alloy,.748,.768,.1)
 for(let j=0;j<7;j++)arm(graphite,.817+j*.026,.83+j*.026,.084-j*.001)
 box(bracer,rubber,-.067,-.102,-.662,.158,.126,.172,.052,3).rotation.x=.29
 for(let i=0;i<4;i++){
  let z=-.756+i*.034
  box(bracer,graphite,-.074,-.086,z,.083,.099,.039,.019,3).rotation.z=.18
  box(bracer,accent,-.106,-.079,z,.025,.053,.033,.011,2).rotation.z=.18
 }
 line(bracer,rubber,v(-.121,-.098,-.608),v(-.124,-.041,-.656),.044,16,.034)
 box(bracer,graphite,-.119,-.042,-.676,.07,.064,.119,.028,3).rotation.x=.16
 box(bracer,accent,-.121,-.017,-.676,.047,.019,.066,.007).rotation.x=.16
 batch(bracer)
 muzzle=group(body,0,-.011,-1.07)
 flare(muzzle,0x21ddff,0,0,.02,.66,.66,2.8);flare(muzzle,0xffffff,0,0,0,.28,.21,4)
 flare(muzzle,0x20bfff,0,0,0,1.33,.065,1.7)
 flash=at(body,new T.PointLight(0x2fdbff,0,1.47),-.079,.12,-.97)
}
function counter(n){
 if(last===n)return;last=n
 let c=readout.image.getContext('2d')
 c.fillStyle='#071015';c.fillRect(0,0,512,256)
 c.fillStyle=n>6?'#61ecff':'#ff582e';c.font='800 224px Barlow';c.fillText(('0'+n).slice(-2),35,202)
 for(let i=0;i<24;i++){
  c.fillStyle=i<n?(n>6?'#3adffe':'#ff5623'):'#1e454b';c.fillRect(293+(i%4)*45,187-Math.floor(i/4)*31,34,24)
 }
 c.fillStyle='#8aadaf';c.fillRect(28,220,435,3)
 readout.needsUpdate=true
}
export function pose(t,p){
 counter(p.ammo)
 let kick=p.kick,s=p.speed,sway=Math.sin(p.bob),bounce=Math.cos(p.bob*2),rel=Math.sin(pi*p.reload/1.28),aim=p.aim,d=p.dash/.17
 body.position.set(mix(.231,0,aim)+(.006+s*.015)*sway+.063*rel+p.sx,mix(-.274,-.171,aim)+.003*Math.sin(t*2.2)+s*.009*bounce-.135*rel-.051*d+kick*.012+p.sy,mix(-.069,.126,aim)+kick*.051+s*.007*sway)
 body.rotation.set(mix(.079,0,aim)+kick*.064+.32*rel-d*.09,mix(.122,0,aim)-.18*rel,-.068*(1-aim)+rel*.71+s*.025*sway)
 display.position.set(-.024-.16*aim,.102-.142*aim,-.268-.024*aim)
 display.rotation.z=-.04+.9*aim
 bracer.position.y=-rel*.19
 muzzle.visible=kick>.46;muzzle.scale.setScalar(kick);flash.intensity=.38*kick
}
export function drone(boss=false){
 let o=group(scene),root=group(o),wings=[]
 let m=boss?trim:shell
 const hot=lit(boss?0xff8809:0xff1029,6),red=mat(0xbd2114,.36,.44)
 const b=(...args)=>box(root,...args)
 b(graphite,0,0,0,1.15,.71,1.06,.29,3)
 b(iron,0,.19,0,1.28,.42,.92,.2)
 b(m,0,.33,-.09,.78,.34,.83,.121)
 b(rubber,0,.037,.32,1.12,.41,.64,.17,2)
 b(red,0,.01,.601,.88,.24,.12,.06)
 b(hot,0,.03,.666,.75,.091,.04,.02)
 b(rubber,0,-.27,.13,.48,.34,.98,.11)
 b(m,0,-.38,.33,.53,.23,.57,.108)
 for(let i=-1;i<=1;i++)b(hot,i*.14,-.393,.614,.069,.031,.025)
 for(let i=0;i<7;i++)b(graphite,0,.498,-.375+i*.089,.36,.042,.04)
 for(let s of [-1,1]){
  b(m,s*.536,.075,.28,.25,.68,.64,.092).rotation.z=-s*.45
  b(red,s*.596,.178,.3,.254,.15,.654,.038).rotation.z=-s*.45
  b(iron,s*.746,.074,-.146,.62,.26,.33,.06).rotation.z=s*.2
  b(graphite,s*.481,-.43,-.15,.15,.57,.21,.054).rotation.z=-s*.33
  b(red,s*.404,-.687,-.11,.165,.14,.23,.035)
  let w=group(o,.87*s,.11,-.11)
  let k=group(w)
  box(k,rubber,.18*s,0,0,.56,.91,.655,.17)
  box(k,m,.27*s,.24,-.03,.47,1.03,.79,.114).rotation.z=-s*.32
  box(k,red,.26*s,.194,-.005,.511,.21,.81,.06).rotation.z=-s*.32
  box(k,graphite,.18*s,.182,.415,.29,.367,.094,.055)
  box(k,hot,.18*s,.182,.47,.059,.24,.033)
  for(let j=0;j<5;j++)box(k,iron,.14*s,-.029-j*.066,.363,.286,.039,.056)
  rod(k,iron,.147*s,-.448,.012,.242,.23,10,.199)
  rod(k,hot,.147*s,-.58,.012,.186,.064,12)
  box(k,graphite,s*.46,.78,-.26,.108,.53,.15,.04).rotation.z=-.49*s
  if(boss){
   box(k,iron,s*.76,.32,-.06,.39,1.88,.52,.11).rotation.z=-s*.54
   for(let j=0;j<3;j++)box(k,hot,s*(.72+j*.096),.194+j*.164,.22,.28,.064,.062).rotation.z=-s*.54
  }
  batch(k);wings.push(w)
  flare(w,0xff3608,.147*s,-.65,.02,.73,1.24,1.65)
 }
 batch(root)
 flare(o,0xff1020,0,.035,.74,1.87,.91,2.3)
 flare(o,0xff2721,0,.04,.73,3.76,.156,1.51)
 let core=flare(o,0xff6c21,0,.06,.89,2.07)
 o.scale.setScalar(boss?1.87:.83)
 return {o,wings,core,boss}
}
