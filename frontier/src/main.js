import {wayfinding} from './wayfinding.js'
import {reloadCues} from './pulse.js'
import {impactView,hitTrees,updateFallen,resetFallen,forestShake,timberState,fell} from './timber.js'
import {dispatch,arrival,board,advancePickup,track,showPickup} from './pickup.js'
import {sites,caches} from './story.js'
import {mapSetup,cartography,compass} from './atlas.js'
import {ridesAt,garage,inspect,garageUI} from './fleet.js'
import {nearby} from './zones.js'
import {suit} from './link.js'
import {T,scene,cam,clock,v,$,load,enhance,at,C,mesh,lit,flare,solids,group,clamp,mix,pi} from './base.js'
import {draw,lights,renderer,resize,fx,adapt} from './render.js'
import {ground,coast,surfaceAt} from './earth.js'
import {island,zone,visuals} from './zones.js'
import {finish,buildView,pose,drone} from './models.js'
import {contactSound,footstep,motor,enable,toggle,ambience,sound,hush,mixAudio} from './audio.js'
import {mobile,chapters,num,ranks,config as cfg,save} from './story.js'
import {net,send,showPeers,createAvatars,leave} from './link.js'
import {panels,closePanel,lobby,rooms} from './panels.js'
import {touch,stick} from './touch.js'
const canvas=$('game'),held=new Set(),ray=new T.Ray(),test=v(),up=v(0,1,0)
let mode='menu',quality=cfg.quality,p,fire=false,aim=false,locked=false,drag=false,now=0,t=0,phase=0,delay=0,waveTime=0,notice=0,hitTime=0,hurt=0,damageAngle=0,dead=0,shotCount=0,hitCount=0,critical=0,idle=0,loaded=false,hero,units=[],foes=[],shots=[],parts=[],pool=[],speed=1
let level=0,chapter=chapters[0],stepNo=0,task=chapter.steps[0],remaining=0,progress=0,nodes=[],radio=0,radioText='',objectiveTime=0,checkpoint=null,respawn=0,winSlot=-1,seq=0,nextSync=0,remotePause=false,received=0,lastFrame=0
const skins={s:[1,0xefe7d7,4],t:[.75,0xff6a15,3],h:[1.23,0x657aaa,8],b:[1.72,0xff7623,21],x:[2.04,0xc178ff,36]}
const positions=[[0,28,0],[0,-21,Math.PI],[-10,1,-Math.PI/2],[9,7,Math.PI/2]]
const current=()=>net.list.map(m=>net.peers[m.slot])
const local=()=>net.peers[net.slot]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pan=a=>clamp(((a.x-p.x)*Math.cos(p.yaw)-(a.z-p.z)*Math.sin(p.yaw))/Math.max(2,dist(a,p)),-1,1)
const buzz=k=>{try{window.webkit?.messageHandlers?.feedback?.postMessage(k)}catch{}}
const card=()=>chapters[Math.min(cfg.chapter,chapters.length-1)]
const say=(s,n=3.1)=>{radioText=s;radio=s?n:0}
let rally=null
let chart=false,scout,assist=0,lastSave=0,patrol=false,seen=new Set(),lastSite=0
let lastMap=0
function redrawMap(){
 const squad=net.on&&!net.duel?current().filter(q=>q.slot!==net.slot&&q.hp>0):[]
 const location=Number.isFinite(task.x)?task:net.on&&!net.duel&&task.type==='fight'?rally:null
 cartography(p,location,true,{squad,chapter,stepNo,task})
 lastMap=performance.now()
}
function mapToggle(){
 if(mode!=='play')return
 chart=!chart
 if(chart){clearInputs();locked=false;unlock();$('buttons').hidden=true}
 else{now=performance.now();$('buttons').hidden=!mobile;if(!mobile)try{canvas.requestPointerLock()?.catch(()=>{})}catch{}}
 if(chart)redrawMap();else cartography(p,null,false)
}
function landing(x,z){
 return ground(x,z)>.22&&!solids.some(b=>Math.abs(b.x-x)<b.w+.57&&Math.abs(b.z-z)<b.d+.57)
}
function dismount(){
 p.pickup=null
 if(!p.ride)return
 if(!landing(p.x,p.z)){
  for(let r=2;r<160;r+=2){
   let done=false
   for(let i=0;i<24;i++){
    const x=p.x+r*Math.cos(i*pi/12),z=p.z+r*Math.sin(i*pi/12)
    if(landing(x,z)){p.x=x;p.z=z;done=true;break}
   }
   if(done)break
  }
 }
 p.ride=0;p.y=ground(p.x,p.z);p.vx=p.vy=p.vz=p.speed=p.dash=0;p.on=true;p.pitch=.015
}
// Test the two parallel edges of each footprint in both vehicles' frames.
function beside(x,z,q){
 const dx=x-q.pos.x,dz=z-q.pos.z
 if(dx*dx+dz*dz>57)return false
 const span=p.yaw-q.yaw,a=Math.abs(Math.cos(span)),b=Math.abs(Math.sin(span))
 const w=1.91*(1+a)+2.96*b,h=2.96*(1+a)+1.91*b
 for(let yaw of [p.yaw,q.yaw]){
  let s=Math.sin(yaw),c=Math.cos(yaw)
  if(Math.abs(dx*c-dz*s)>w||Math.abs(dx*s+dz*c)>h)return false
 }
 return true
}
function drive(type){
 if(mode!=='play'||net.duel||chart||p.hp<=0)return
 if(p.pickup){board(p);return}
 if(p.ride){if(p.ride===2&&!landing(p.x,p.z)){showMessage('FIND OPEN LAND');return}dismount();footstep(surfaceAt(p.x,p.z,p.y),1.12);return}
 if(type===2&&Math.max(level,cfg.cleared)<4&&cfg.logs.length<2){showMessage('FIND TWO LOGS OR REACH CHAPTER 05');return}
 if(sites.some(([x,z],i)=>[3,11,17].includes(i)&&Math.abs(x-p.x)<12&&Math.abs(z-p.z)<14)){showMessage('STEP OUTSIDE');return}
 if(type===1&&net.on&&current().some(q=>q.slot!==net.slot&&q.ride===1&&beside(p.x,p.z,q))){showMessage('MOVE CLEAR OF THE ROVER');return}
 if(type===1&&solids.some(b=>Math.abs(b.x-p.x)<b.w+1.42&&Math.abs(b.z-p.z)<b.d+1.42)){showMessage('FIND OPEN GROUND');return}
 if(type===1){
  if(!p.on){showMessage('LAND FIRST');return}
  const route=dispatch(p,current().filter(q=>q.slot!==net.slot&&q.hp>0))
  if(!route){showMessage('CALL FROM OPEN GROUND');return}
  p.pickup=route;p.speed=p.vx=p.vz=p.dash=p.aim=p.kick=0
  clearInputs();sound('summon');return
 }
 p.ride=type;p.cameraYaw=p.yaw;p.incline=0;p.speed=p.vx=p.vy=p.vz=p.dash=p.aim=0;p.pitch=-.12
 clearInputs();sound('dash');showMessage(type===2?'SKIFF ONLINE':'ROVER ONLINE',1)
}
function travel(dt){
 const flying=p.ride===2,fast=down('ShiftLeft')||stick.z<-.9
 const bow=down('KeyW')-down('KeyS')-stick.z
 const steer=down('KeyD')-down('KeyA')+stick.x+down('ArrowRight')-down('ArrowLeft')
 p.throttle=clamp(Math.abs(bow))*(bow*p.speed<0?.08:fast?1:.76)
 p.turn=clamp(Math.abs(steer))
 p.yaw-=steer*dt*(flying?1.28:1.88)
 p.speed=mix(p.speed,clamp(bow,-.6,1)*(flying?65:fast?37:26),dt*(bow?2.5:5))
 const lag=Math.atan2(Math.sin(p.yaw-p.cameraYaw),Math.cos(p.yaw-p.cameraYaw))
 p.cameraYaw=p.yaw-clamp(lag*Math.exp(-dt*(flying?4.7:6.4)),-.54,.54)
 const rise=flying?0:Math.atan((ground(p.x-Math.sin(p.yaw)*6,p.z-Math.cos(p.yaw)*6)-ground(p.x,p.z))/6)
 p.incline=mix(p.incline,clamp(rise,-.34,.28),dt*6)
 const x=p.x-Math.sin(p.yaw)*p.speed*dt,z=p.z-Math.cos(p.yaw)*p.speed*dt
 const y=ground(x,z)
 const peers=net.on&&!flying?current().filter(q=>q.slot!==net.slot&&q.ride===1&&q.hp>0):null
 const blocked=(x,z,y)=>Math.hypot(x,z)>1018||!flying&&(peers?.some(q=>beside(x,z,q)&&(x-q.pos.x)**2+(z-q.pos.z)**2<(p.x-q.pos.x)**2+(p.z-q.pos.z)**2)||y<.24||Math.abs(y-p.y)>Math.max(.63,Math.abs(p.speed)*dt*.74)||solids.some(b=>!b.tree&&Math.abs(b.x-x)<b.w+1.38&&Math.abs(b.z-z)<b.d+1.38))
 if(!blocked(x,z,y)){p.x=x;p.z=z}
 else if(Math.abs(x-p.x)>.01&&!blocked(x,p.z,ground(x,p.z)))p.x=x
 else if(Math.abs(z-p.z)>.01&&!blocked(p.x,z,ground(p.x,z)))p.z=z
 else{
  if(Math.abs(p.speed)>5)showMessage('TURN OR EXIT',.7)
  p.speed=0
 }
 if(flying){
  let floor=Math.max(0,y)+36
  for(let b of solids)if(Math.abs(b.x-x)<b.w+11&&Math.abs(b.z-z)<b.d+11)floor=Math.max(floor,b.h+8)
  p.y=Math.max(y+2,mix(p.y,floor+(net.on?net.slot*5:0),dt*4))
 }else{
  p.y=ground(p.x,p.z)
  hitTrees(p,(id,angle,force)=>{buzz('dash');if(net.on)send('tree',{id,angle,force})})
 }
 p.safe=Math.max(0,p.safe-dt)
 if(!net.guest&&p.safe===0)p.hp=Math.min(100,p.hp+dt*12)
}
function journey(dt){
 if(net.duel)return
 if(!p.pickup&&!net.on&&level+stepNo>0&&t-lastSave>8&&task.type==='reach'&&!task.time&&!task.other&&!p.ride&&p.on&&p.hp>70&&!foes.length){retain();lastSave=t}
 for(let i=0;i<caches.length;i++){
  let [x,z,text]=caches[i]
  if(!cfg.logs.includes(i)&&Math.hypot(p.x-x,p.z-z)<6){
   cfg.logs.push(i);save();sound('scan');say(text,6);showMessage(cfg.logs.length===2?'SKIFF UNLOCKED':'FLIGHT LOG  '+cfg.logs.length+'/6')
  }
 }
 if(net.guest)return
 if(task.type==='reach'&&!delay&&!foes.length&&dist(p,task)>63&&t>3){
  const detour=caches.findIndex(([x,z],i)=>!cfg.logs.includes(i)&&Math.hypot(x-p.x,z-p.z)<78)
  if(detour>=0&&!seen.has('log'+detour)){
   seen.add('log'+detour);patrol=true;spawn('ts',caches[detour]);say('A recorder is transmitting near the patrol.',4)
  }
  const key=level+'-'+stepNo
  if(!patrol&&!seen.has(key)&&dist(p,task)<169&&dist(p,task)>78&&level+stepNo>0){
   seen.add(key);patrol=true;spawn('ts');say('Patrol ahead. Slip past them or engage.',4)
  }
 }
 if(patrol&&(!foes.length||foes.every(e=>dist(e.o.position,p)>84))){
  foes.forEach(e=>e.o.visible=false);foes=[];patrol=false
 }
 if(net.on)return
 let a=scout.root
 a.visible=(level>0||stepNo>=2)&&!p.pickup&&!p.ride&&mode==='play'
 if(!a.visible)return
 const x=p.x+3*Math.cos(p.yaw)+1.4*Math.sin(p.yaw),z=p.z-3*Math.sin(p.yaw)+1.4*Math.cos(p.yaw)
 let goal=v(x,ground(x,z),z)
 if(a.position.distanceTo(goal)>18)a.position.copy(goal)
 let speed=Math.min(1,a.position.distanceTo(goal)*.47)
 a.position.lerp(goal,Math.min(1,dt*3.6));a.rotation.y=p.yaw
 scout.legs.forEach((o,i)=>o.rotation.x=speed*.52*Math.sin(t*15+i*pi))
 if(dist(a.position,p)<1||!landing(a.position.x,a.position.z))a.visible=false
 let foe=foes.find(e=>dist(e.o.position,a.position)<36)
 scout.muzzle.visible=false
 if(foe&&a.visible){
  let q=foe.o.position,r=a.position.clone().add(v(0,1.25,0)),d=q.clone().sub(r)
  a.rotation.y=Math.atan2(-d.x,-d.z)
  if((assist-=dt)<0&&obstruction(r,d.clone().normalize(),d.length())>=d.length()-.05){
   assist=1.21;scout.muzzle.visible=true;sound('ally',pan(r),10)
   trace(r,q,false);sparks(q,3,.52);playContact('metal',q);foe.hp=Math.max(1,foe.hp-1)
  }
 }
}
function advanceChapter(){
 if(!net.on){cfg.cleared=Math.max(cfg.cleared,level+1);cfg.best[level]=Math.min(cfg.best[level]||1e8,t)}
 level++;chapter=chapters[level];zone(level);t=0;lastSave=0
 changeStep(0);retain();showMessage(num(level+1)+'  /  '+chapter.title.toUpperCase(),2.4)
 if(net.on)net.map=level
}

function empty(slot=0){
 const [sx,sz]=sites[chapter.from]
 let [x,z,yaw]=net.duel?positions[slot]:[slot===1?2:slot===2?-2:0,slot===3?3:0,0]
 if(net.duel){x*=.6;z*=.47}
 x+=sx;z+=sz
 if(!net.duel){
  let a=chapter.steps[0];yaw=Math.atan2(sx-a.x,sz-a.z)
  if(net.on&&slot&&level===0){
   let right=slot%2*4.58,back=slot>=2?8.2:0
   x=sx+Math.cos(yaw)*right+Math.sin(yaw)*back
   z=sz-Math.sin(yaw)*right+Math.cos(yaw)*back
  }
 }
 return {x,z,ride:0,y:ground(x,z),yaw,pitch:-.043,vy:0,vx:0,vz:0,on:true,hp:100,ammo:24,reload:0,kick:0,delay:0,speed:0,bob:0,sx:0,sy:0,aim:0,dash:0,cool:0,dx:0,dz:0,safe:0}
}
function showMessage(s,n=1.82){notice=n;$('message').textContent=s}
function changeStep(index){
 stepNo=index;task={...chapter.steps[index]};patrol=false;waveTime=objectiveTime=progress=delay=0
 nodes=(task.targets||[]).map(()=>4)
 remaining=task.time||0
 phase=1+chapter.steps.slice(0,index).filter(s=>s.types).length
 if(net.duel){nodes=[];task={type:'duel',goal:'First pilot to five tags'};showMessage('FIRST TO FIVE');return}
 if(task.type==='fight'||task.type==='break'||task.type==='hold')dismount()
 const opening=level===0&&index===0
 const prompt=opening?(mobile?'Push the left stick forward. Follow the blue arrows.':'Hold W and follow the blue arrows to the lifeboat.'):task.text||''
 say(mobile?prompt.replace('Use V','Tap Fly'):prompt,opening?7:5)
 if(index>0){showMessage(task.type==='hold'?'SECURE THE BEACON':task.type==='fight'?(task.types.includes('x')?'COMMAND CORE':task.types.includes('b')?'WARDEN INBOUND':'INCOMING'):task.type==='break'?'TARGET THE RED CORES':'MOVE TO MARKER',1.48)}
 if(task.types)spawn(task.types)
 sound('start')
}
function spawn(types,source){
 const origin=net.on&&!patrol&&rally?rally:p
 for(let i=0;i<types.length;i++){
  const kind=types[i],e=units[i],boss=kind==='b'||kind==='x'
  let yaw=origin.yaw+(i%2?-1:1)*(.31*Math.ceil(i/2)),range=patrol?42:boss?26:16+i*2
  if(patrol)yaw=Math.atan2(p.x-task.x,p.z-task.z)+(i?-.15:.14)
  let x=origin.x-Math.sin(yaw)*range,z=origin.z-Math.cos(yaw)*range
  if(source){x=source[0]+(i?8:-8);z=source[1]+6}
  const opening=false
  let y=Math.max(ground(x,z)+4.4,ground(origin.x,origin.z)+4+i*.76)+(boss?3:0)
  let life=Math.ceil(skins[kind][2]*(1+.28*Math.max(0,net.list.length-1))*[.82,1,1.26][net.on?(net.difficulty??cfg.difficulty):cfg.difficulty])
  appearance(e,kind)
  e.o.visible=true;e.o.position.set(x,y,z)
  Object.assign(e,{id:i,hp:life,max:life,cool:2.12+.58*i,base:y,flash:0,offset:opening&&i===0?0:Math.PI*(.47+i*.57),burst:0,turn:i})
  foes.push(e)
 }
}
function appearance(e,kind){
 let [scale,color]=skins[kind]
 const boss=kind==='b'||kind==='x'
 if(e.boss!==boss){
  e.o.visible=false
  const other=boss?bossUnit:e.original
  Object.assign(e,{o:other.o,wings:other.wings,core:other.core,boss})
 }
 if(e.kind===kind)return
 e.kind=kind;e.o.scale.setScalar(.83*scale)
 e.o.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshStandardMaterial)return
  let m=o.material
  if(o.userData.paint||m.color.getHex()===0xbac5c8||boss&&m.color.getHex()===0xf96312){
   if(!o.userData.paint){o.material=m.clone();o.userData.paint=true}
   o.material.color.setHex(color)
  }
 })
}
function clean(){
 resetFallen()
 units.forEach(e=>e.o.visible=false);hero.o.visible=false;foes=[]
 for(let o of [...shots,...parts])release(o)
 shots=[];parts=[]
}
function retain(){
 if(net.on)return
 checkpoint={i:level,stage:stepNo,dead,t,shotCount,hitCount,x:p.x,y:ground(p.x,p.z),z:p.z,yaw:p.yaw,pitch:p.pitch}
 if(p.ride&&!landing(p.x,p.z)){
  for(let r=2;r<160;r+=2){
   let found=false
   for(let k=0;k<24;k++){
    const x=p.x+r*Math.cos(k*pi/12),z=p.z+r*Math.sin(k*pi/12)
    if(landing(x,z)){Object.assign(checkpoint,{x,z,y:ground(x,z)});found=true;break}
   }
   if(found)break
  }
 }
 cfg.resume=checkpoint;cfg.chapter=level;save()
}
function start(i=cfg.chapter,resume=true,guest=false){
 enable();level=i;chapter=chapters[level]
 rally=null;clean();zone(level);seen.clear();lastSave=0;chart=false;cartography(p,null,false)
 if(!guest&&!net.on){cfg.chapter=level;save()}
 net.started=net.on
 p=empty(net.slot);winSlot=-1;scout.root.visible=false
 t=dead=shotCount=hitCount=hitTime=hurt=notice=radio=progress=respawn=nextSync=received=0
 remotePause=false;seq++
 for(let q of net.peers){
  const a=empty(q.slot);q.pos.set(a.x,a.y,a.z)
  Object.assign(q,{pickup:null,ride:0,yaw:a.yaw,hp:100,score:0,safe:0,waiting:0,inv:0,dash:0,kick:0,last:-1})
 }
 let cp=!net.on&&resume&&cfg.resume?.i===i?cfg.resume:null
 if(cp){dead=cp.dead;t=cp.t;shotCount=cp.shotCount;hitCount=cp.hitCount
  if([cp.x,cp.y,cp.z,cp.yaw,cp.pitch].every(Number.isFinite)){
   Object.assign(p,{x:cp.x,z:cp.z,y:Math.max(cp.y,ground(cp.x,cp.z)),yaw:cp.yaw,pitch:cp.pitch})
  }
 }
 nearby(p,[],true);changeStep(cp?.stage||0);if(!guest){retain();send('begin',{level,duel:net.duel,seq})}
 play(!guest);updateCam();frame()
}
function play(request=true){
 enable();mode='play';canvas.style.cursor='none';$('menu').hidden=$('help').hidden=true;$('hud').hidden=false;$('buttons').hidden=!mobile
 closePanel();if(document.activeElement?.blur)document.activeElement.blur()
 if(request&&!mobile&&canvas.requestPointerLock&&!document.pointerLockElement){
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 now=performance.now()
}
function home(){
 $('garage').hidden=false
 leave();clearInputs();unlock();clean();zone(0);hush();chart=false;cartography(p,null,false);scout.root.visible=false;ridesAt([])
 mode='menu';hero.o.visible=true;$('hud').hidden=$('buttons').hidden=$('help').hidden=true;$('menu').hidden=false
 $('title').textContent='BREAKWATER';$('status').textContent='Frontier   /   '+num(cfg.chapter+1)+'   '+card().title
 $('brief').textContent=card().lead;$('playLabel').textContent=cfg.resume?.i===cfg.chapter?'Continue':'Deploy'
 $('chapters').hidden=$('online').hidden=$('start').hidden=false;$('home').hidden=$('reset').hidden=true
 $('online').textContent='Multiplayer';document.querySelector('.location').firstChild.nodeValue=card().zone+' '
 hero.core.material.opacity=.21;now=performance.now();fx.hit.value=fx.dash.value=0
}
function menu(state,remote=false){
 $('skipPickup').hidden=true
 $('garage').hidden=true
 chart=false;cartography(p,null,false);mode=state;unlock();$('menu').hidden=false;$('buttons').hidden=$('hud').hidden=$('help').hidden=true
 document.querySelector('.location').firstChild.nodeValue=(state==='win'?'Kestrel':chapter.zone)+' '
 let paused=state==='paused',won=state==='win',end=level===5,duel=net.duel
 $('title').textContent=paused?'PAUSED':duel?(winSlot===net.slot?'VICTORY':'ROUND OVER'):won?(end?'CLEAR SEAS':'SECTOR CLEAR'):'SIGNAL LOST'
 $('status').textContent=paused?'Mission on hold':duel?'Versus result':won?(end?'Campaign complete':'Chapter '+num(level+1)+' complete'):'Mission failed'
 let summary=dead+' drones down  /  '+Math.floor(t/60)+'m '+Math.floor(t%60)+'s'
 $('brief').textContent=paused?(remotePause?'The squad leader paused the mission.':task.goal+'. '+(net.guest?'Your squad is still in the field.':'Take cover to let your shield recharge.')):duel?net.list.map(q=>q.name+'  '+net.peers[q.slot].score).join('   /   '):won?chapter.end+'  '+summary:'Your shield failed. '+summary
 $('playLabel').textContent=paused?'Resume':duel?'Rematch':won?(end?'Replay finale':'Next chapter'):net.on?'Retry':'Retry checkpoint'
 $('start').hidden=!!(net.guest&&(!paused||remotePause))
 $('reset').hidden=!paused||net.guest;$('home').hidden=false;$('home').textContent=net.on?'Leave room':'Title screen'
 $('chapters').hidden=net.on||paused;$('online').hidden=!net.on||paused||net.guest;$('online').textContent='Lobby'
 if(!paused){
  net.started=false
  if(net.on&&won&&!duel&&!net.guest)net.map=Math.min(5,level+1)
  if(won&&!duel&&!net.on){
   cfg.cleared=Math.max(cfg.cleared,level+1);cfg.chapter=Math.min(5,level+1)
   cfg.best[level]=Math.min(cfg.best[level]||1e8,t);cfg.resume=null
   save()
  }
  if(!remote)send('result',{state,winSlot,dead,t,peers:playersWire()})
  sound(state);buzz(won?'success':'hurt')
 }else if(!remote)send('hold')
 hush(paused?0:2.3)
}
function pause(){if(mode==='play')menu('paused')}
function resume(){
 if(mode==='paused'){if(!remotePause){play();send('play')}}
 else if(!net.guest)start(mode==='win'&&!net.duel?Math.min(5,level+1):mode==='menu'?cfg.chapter:level,mode!=='win')
}
function clearInputs(){held.clear();aim=fire=drag=false;stick.reset();$('scope').classList.remove('toggled');$('scope').style.background=''}
let edgeX=0,edgeY=0
function clearEdge(){edgeX=0;edgeY=0}
canvas.addEventListener('mouseleave',clearEdge)
function unlock(){
 clearEdge();clearInputs();canvas.style.cursor=''
 if(document.pointerLockElement)document.exitPointerLock()
}
function input(k){
 if(k==='KeyP'||k==='Escape'){pause();return}
 if(p.hp<=0)return
 if(p.pickup){if(k==='KeyE'||k==='Space')board(p);return}
 if(k==='Tab'){mapToggle();return}
 if(chart)return
 if(k==='KeyE'){drive(1);return}
 if(k==='KeyV'){drive(2);return}
 if(p.ride)return
 if(k==='KeyR')reload()
 if(k==='Space'&&p.on){p.vy=7.85;p.on=false;sound('jump')}
 if(k==='Enter')shoot()
 if(k==='KeyQ'&&p.cool<=0){
  let dir=movement();if(dir.lengthSq()<.01)dir.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw))
  p.dx=dir.x;p.dz=dir.z;p.dash=.17;p.cool=3.35;sound('dash');buzz('dash')
 }
}
function fullscreen(){
 let q=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
 q?.catch(()=>{})
}
function audio(){$('speaker').setAttribute('d',toggle()?'M16 9l6 6m0-6-6 6':'M15 8q4 4 0 8m3-11q7 7 0 14')}
$('full').onclick=fullscreen;$('start').onclick=resume;$('sound').onclick=audio;$('reset').onclick=()=>start(level,false)
$('controls').onclick=()=>{$('help').hidden=false;$('close').focus()};$('close').onclick=()=>{$('help').hidden=true;$('controls').focus()}
$('sensitivity').oninput=e=>speed=Number(e.target.value)
function qualitySet(q){quality=q;cfg.quality=q;save();$('quality').textContent=['Fast','High','Ultra'][quality];resize(quality);if(q>0)enhance();if(mode!=='play'&&mode!=='menu')frame()}
$('quality').onclick=()=>qualitySet((quality+2)%3)
document.addEventListener('pointerlockchange',()=>{
 clearEdge();let old=locked;locked=document.pointerLockElement===canvas
 if(old&&!locked)pause()
})
document.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('mousedown',e=>{
 if(mode!=='play'||chart||p.pickup)return
 if(mobile)return
 if(!locked){drag=true;try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}}
 if(e.button===0){fire=true;shoot()}if(e.button===2)aim=true
})
addEventListener('mouseup',e=>{drag=false;if(e.button===0)fire=false;if(e.button===2)aim=false})
function look(x,y){
 if(p?.pickup)return
 let k=speed*.0021*(1-p.aim*.47)
 p.yaw-=x*k;p.pitch=clamp(p.pitch-y*k,-1.44,1.44);p.sx=clamp(p.sx-x*k*.089,-.031,.031);p.sy=clamp(p.sy+y*k*.08,-.03,.03)
}
addEventListener('mousemove',e=>{
 if(mobile||chart||mode!=='play'||(!locked&&!drag&&e.target!==canvas))return
 if(!locked&&e.isTrusted&&e.target===canvas){
  const edge=(x,w)=>clamp((x/w-.95)/.05)-clamp((.05-x/w)/.05)
  edgeX=edge(e.clientX,innerWidth);edgeY=edge(e.clientY,innerHeight)
 }
 if(Math.abs(e.movementX)+Math.abs(e.movementY)<600)look(e.movementX,e.movementY)
})
addEventListener('blur',pause)
addEventListener('resize',()=>{if(loaded&&mode!=='play'&&mode!=='menu')frame()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('keydown',e=>{
 let k=e.code
 if(garage.open){if(k==='Escape')$('return').click();if(k==='ArrowRight'||k==='ArrowLeft')$('switchcar').click();return}
 if(chart){e.preventDefault();if(k==='Tab'||k==='Escape')mapToggle();return}
 if(!$('dialog').hidden){if(k==='Escape')$('panelExit').click();return}
 if(!loaded||e.metaKey||e.ctrlKey||e.altKey)return
 if(k==='Escape'&&!$('help').hidden){$('help').hidden=true;return}
 if(!e.repeat&&k==='KeyF')fullscreen()
 if(!e.repeat&&k==='KeyM')audio()
 if(mode!=='play'){
  if(!e.repeat&&$('help').hidden&&(k==='Enter'&&document.activeElement.tagName!=='BUTTON'||k==='KeyP'&&mode==='paused')){e.preventDefault();resume()}
  return
 }
 e.preventDefault();held.add(k)
 if(e.repeat)return
 input(k)
})
$('home').onclick=home
function volumes(){cfg.volume=+$('volume').value;cfg.music=+$('music').value;mixAudio(cfg.volume,cfg.music);save()}
$('volume').value=cfg.volume;$('music').value=cfg.music
$('volume').oninput=$('music').oninput=volumes
touch(()=>mode==='play',look,on=>{fire=on;if(on)shoot()},on=>aim=on,input,pause)
addEventListener('keyup',e=>held.delete(e.code))
const down=k=>Number(held.has(k))
function movement(){
 return v(down('KeyD')-down('KeyA')+stick.x,0,down('KeyS')-down('KeyW')+stick.z).clampLength(0,1).applyAxisAngle(up,p.yaw)
}
function collide(x,z){
 let floor=ground(x,z)
 if(Math.hypot(x,z)>1018||floor<.15||floor-p.y>.51||net.duel&&Math.hypot(x-sites[chapter.from][0],z-sites[chapter.from][1])>52)return true
 for(let b of solids)if(p.y<b.h-.04&&Math.abs(x-b.x)<b.w+.34&&Math.abs(z-b.z)<b.d+.34)return true
 return false
}
function stepPlayer(dt){
 if(p.pickup){advancePickup(p,dt);return}
 if(p.ride){travel(dt);return}
 look((down('ArrowRight')-down('ArrowLeft')+edgeX*1.13)*dt*746,(down('ArrowDown')-down('ArrowUp')+edgeY*.81)*dt*554)
 let dir=movement(),run=(down('ShiftLeft')||down('ShiftRight')||stick.z<-.9)&&!aim&&!fire,s=run?10.8:aim?4.15:7.52
 p.vx=mix(p.vx,dir.x*s,dt*15);p.vz=mix(p.vz,dir.z*s,dt*15)
 if(p.dash>0){p.vx=p.dx*27;p.vz=p.dz*27}
 const oldX=p.x,oldZ=p.z
 let x=p.x+p.vx*dt,z=p.z+p.vz*dt
 if(!collide(x,p.z))p.x=x
 if(!collide(p.x,z))p.z=z
 p.vy-=20*dt;p.y+=p.vy*dt
 let floor=ground(p.x,p.z)
 for(let b of solids)if(Math.abs(p.x-b.x)<b.w+.336&&Math.abs(p.z-b.z)<b.d+.336&&p.y>b.h-.34)floor=Math.max(floor,b.h)
 if(p.y<=floor+.012||p.on&&p.y-floor<.24){
  if(p.vy< -5){p.sy=-.024;footstep(surfaceAt(p.x,p.z,floor),1.24);p.bob=0}
  p.y=floor;p.vy=0;p.on=true
 }else p.on=false
 const sp=Math.hypot(p.x-oldX,p.z-oldZ)/Math.max(dt,.00001)
 p.speed=mix(p.speed,p.on?clamp(sp/9):.02,dt*10)
 if(p.on&&p.dash<=0&&sp>.65){
  const prev=Math.floor(p.bob/pi)
  p.bob+=pi*dt*3.2*Math.sqrt(clamp(sp/10.8))
  if(prev!==Math.floor(p.bob/pi))footstep(surfaceAt(p.x,p.z,floor),.63+.37*clamp(sp/10.8))
 }
 p.sx*=Math.exp(-dt*9);p.sy*=Math.exp(-dt*10)
 p.aim=mix(p.aim,(aim||down('KeyZ'))&&p.reload<=0?1:0,dt*14)
 p.kick*=Math.exp(-dt*15.5)
 for(let k of ['delay','cool','dash','safe'])p[k]=Math.max(0,p[k]-dt)
 if(p.reload>0){
  const before=1.28-p.reload
  p.reload=Math.max(0,p.reload-dt)
  for(const [time,cue] of reloadCues)if(before<time&&1.28-p.reload>=time)sound(cue)
  if(p.reload<=0)p.ammo=24
 }
 if(p.safe<=0&&!net.guest&&p.hp>0){if(p.hp<100&&p.hp+dt*18>=100)sound('shield');p.hp=Math.min(100,p.hp+dt*18)}
 if((fire||down('Enter'))&&p.delay<=0)shoot()
}
function updateCam(){
 if(p.pickup){track(p);return}
 if(p.ride){
  const side=p.ride===1?impactView():0,k=Math.abs(side)
  const d=p.ride===1?8.7+k*.9:14.3,h=p.ride===1?4.28+k*2.59:6.52
  const yaw=(p.cameraYaw??p.yaw)+side*.39
  const x=p.x+Math.sin(yaw)*d,z=p.z+Math.cos(yaw)*d
  cam.position.set(x,Math.max(p.y+h-p.incline*d*.63,ground(x,z)+2.8)+forestShake(),z)
  const eye=v(p.x,p.y+2.85,p.z),axis=cam.position.clone().sub(eye),range=axis.length()
  const room=obstruction(eye,axis.normalize(),range)
  if(room<range)cam.position.copy(eye).addScaledVector(axis,Math.max(0,room-.45))
  cam.rotation.set(clamp(p.pitch-.14+p.incline*.67-k*.213,-.54,-.063),yaw+(p.yaw-yaw)*.17,clamp((p.yaw-yaw)*.08,-.045,.045),'YXZ')
  cam.fov=66+Math.abs(p.speed)*.15+3*k;cam.updateProjectionMatrix();cam.updateMatrixWorld();return
 }
 cam.position.set(p.x,p.y+1.72+.023*p.speed*Math.cos(p.bob*2),p.z)
 cam.rotation.set(p.pitch+p.kick*.011,p.yaw,p.sx*.28+p.speed*.004*Math.sin(p.bob),'YXZ')
 cam.fov=66-p.aim*27+6*p.dash/.17+1.7*p.speed;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function reload(){if(!p.reload&&p.ammo<24){p.reload=1.28}}
const debris=new T.MeshStandardMaterial({color:0x232e39,roughness:.44,metalness:.71})
const hot=lit(0xff4216,9),ice=lit(0x44efff,6),sunset=lit(0xff9f45,5),orb=new T.SphereGeometry(1,10,8),chunk=new T.BoxGeometry(1,1,1)
function effect(kind,pos,velocity,life,size,m){
 let particle=pool.find(q=>q.kind===kind&&!q.active)
 if(!particle){
  let o=group(scene),obj=mesh(o,kind==='bolt'?orb:chunk,m,0,0,0,false)
  if(kind==='bolt'){flare(o,0xff1602,0,0,0,15,15,2);flare(o,0xff8112,0,0,0,23,3,1.7);mesh(o,chunk,hot,0,0,-2.9,false).scale.set(.64,.64,6)}
  if(kind==='blast'){
   obj.visible=false;flare(o,0xff5f16,0,0,0,10,10,4);flare(o,0xffd879,0,0,0,4,4,3)
   flare(o,0xff7734,0,0,0,19,.52,2)
  }
  if(kind==='shock'){
   obj.visible=false
   let wave=mesh(o,new T.TorusGeometry(1,.018,6,56),new T.MeshBasicMaterial({color:0xffca87,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),0,0,0,false)
   wave.rotation.x=.51
  }
  particle={o,obj,kind};pool.push(particle)
 }
 let {o,obj}=particle;obj.material=m;o.visible=true;o.position.copy(pos);o.scale.setScalar(size)
 o.quaternion.identity();if(kind==='bolt')o.lookAt(pos.clone().add(velocity))
 Object.assign(particle,{vel:velocity,left:life,max:life,size,active:true})
 ;(kind==='bolt'?shots:parts).push(particle)
 return particle
}
function release(q){q.o.visible=q.active=false}
function sparks(pos,count,force=1,m=sunset){
 for(let j=0;j<count;j++){
  let vel=v(Math.random()-.5,Math.random()-.26,Math.random()-.5).multiplyScalar(force*10)
  let o=effect('spark',pos,vel,.13+Math.random()*.54,.045*force,m).o
  o.scale.z*=3.7;o.lookAt(pos.clone().add(vel))
 }
}
function playContact(material,pos){
 contactSound(material,pan(pos),Math.hypot(pos.x-p.x,pos.y-p.y-1.72,pos.z-p.z))
}
function groundMaterial(x,z){
 return ground(x,z)<.01?'water':surfaceAt(x,z,0)
}
function obstruction(a,d,limit,contact){
 ray.set(a,d);let n=limit
 for(let b of solids)if(ray.intersectBox(b.box,test)){
  const distance=a.distanceTo(test)
  if(distance<n){n=distance;if(contact)contact.material=b.material||'metal'}
 }
 for(let i=.8;i<Math.min(n,62);i+=.55){
  const x=a.x+i*d.x,z=a.z+i*d.z
  if(a.y+i*d.y<ground(x,z)){
   n=i;if(contact)contact.material=groundMaterial(x,z)
   break
  }
 }
 return n
}
function shoot(){
 if(chart||p.pickup||p.ride||p.delay>0||p.reload>0||mode!=='play'||p.hp<=0)return
 if(!p.ammo){reload();return}
 p.ammo--;shotCount++;p.delay=.113;p.kick=1;sound('fire')
 if(net.guest)send('shot',{pose:poseWire()})
 resolve(net.slot,v(p.x,p.y+1.72,p.z),p.yaw,p.pitch,net.guest)
 if(!p.ammo)reload()
}
function trace(from,end,self){
 let o=effect('trace',from.clone().lerp(end,.5),v(),.056,self?.014:.033,ice).o
 o.lookAt(end);o.scale.z=from.distanceTo(end)
}
function resolve(who,a,yaw,pitch,predict){
 let d=v(0,0,-1).applyEuler(new T.Euler(pitch,yaw,0,'YXZ')),self=who===net.slot
 const contact={}
 let target=null,near=obstruction(a,d,87,contact),type=''
 function tryHit(obj,pos,rad,ty){
  let off=pos.clone().sub(a),dist=off.dot(d)
  if(dist<0||dist>near+.17)return
  off.addScaledVector(d,-dist);off.y*=ty==='pilot'?.57:ty==='node'?1:1.31
  let allowance=dist*(mobile?.023:.009)
  if(off.length()<rad+allowance){near=dist;target=obj;type=ty}
 }
 for(let e of foes)tryHit(e,e.o.position,skins[e.kind][0]*1.06,'enemy')
 if(task.type==='break')task.targets.forEach((pos,i)=>{if(nodes[i]>0)tryHit(i,v(...[pos[0],pos[2],pos[1]]),.91,'node')})
 if(net.duel)for(let q of current())if(q.slot!==who&&q.hp>0)tryHit(q,q.pos.clone().add(v(0,1.13,0)),.56,'pilot')
 const end=a.clone().addScaledVector(d,near),origin=self?v(.115,-.167,-1.07).multiplyScalar(1-p.aim*.77).applyQuaternion(cam.quaternion).add(a):a.clone().addScaledVector(d,1)
 trace(origin,end,self)
 if(predict)return
 // Water can be above the seabed or extend past the terrain trace.
 const water=d.y<0?(.01-a.y)/d.y:Infinity
 if(!type&&water>=0&&water<near&&ground(a.x+water*d.x,a.z+water*d.z)<.01){
  contact.material='water';end.copy(a).addScaledVector(d,water)
 }
 const material=type?'metal':contact.material
 let killed=false
 if(type){
  if(type==='enemy'){
   target.hp--;target.flash=.15
   if(target.hp<=0){
    dead++;killed=true;target.o.visible=false;foes.splice(foes.indexOf(target),1)
   }
  }else if(type==='node'){nodes[target]--;killed=nodes[target]===0}
  else{
   if(target.inv>0||target.dash>0)return
   damage(target,22,origin)
   if(target.hp<=0){
    killed=true;net.peers[who].score++
    if(net.peers[who].score>=5){winSlot=who;menu(who===0?'win':'lost')}
   }
  }
  sparks(end,5,1,ice)
  if(self)confirm(killed)
  if(killed)blast(end,!!target?.boss)
 }else if(material&&material!=='water')sparks(end,4,.6)
 playContact(material,end)
 send('impact',{who,material,origin:origin.toArray(),end:end.toArray(),hit:!!type,killed,big:!!target?.boss})
}
function confirm(k){hitCount++;hitTime=.175;critical=k;sound('hit');if(k)buzz('hit')}
function blast(pos,big){
 effect('blast',pos,v(0,1,0),.36,big?1.45:.72,sunset)
 effect('shock',pos,v(),.32,big?4.24:2.58,sunset)
 for(let i=0;i<16;i++){
  let dir=v(Math.random()-.5,Math.random()-.26,Math.random()-.5).multiplyScalar(9)
  let shard=effect('shard',pos,dir,.68+Math.random()*.82,.074+Math.random()*.11,debris)
  shard.o.scale.set(shard.size,shard.size*.45,shard.size*1.68)
 }
 sparks(pos,28,1.7);playContact(big?'largeBlast':'boom',pos)
}
function damage(q,amount,from){
 if(q.hp<=0||q.dash>0||q.inv>0)return
 q.hp=Math.max(0,q.hp-amount);q.safe=3.6
 if(q.slot===net.slot){
  p.hp=q.hp;p.safe=3.6
  hitFeedback(from)
 }
 if(q.hp<=0){
  if(!net.on||(!net.duel&&!current().some(m=>m.hp>0))){menu('lost');return}
  q.waiting=net.duel?2.75:6
 }
}
function hitFeedback(pos){
 damageAngle=Math.atan2(pos.x-p.x,p.z-pos.z)+p.yaw;hurt=.54;p.sy=-.023;sound('hurt');buzz('hurt')
 if(p.hp<29)sound('low')
}
function syncPlayer(){
 let me=local()
 me.pickup=p.pickup;me.ride=p.ride;me.pos.set(p.x,p.y,p.z);me.yaw=p.yaw;me.pitch=p.pitch;me.dash=p.dash;me.hp=p.hp;me.safe=p.safe
}
function bots(dt){
 waveTime+=dt
 let alive=(net.on?current():[local()]).filter(q=>q.hp>0)
 if(!alive.length)return
 for(let e of foes){
  const near=net.on?alive.filter(q=>dist(q.pos,e.o.position)<78):alive
  const group=near.length?near:alive
  let prey=group[e.turn%group.length],to=prey.pos.clone().add(v(0,1.67,0))
  let a=e.o.position,dir=to.clone().sub(a),length=Math.hypot(dir.x,dir.z),b=e.boss,h=b?6.3:3.36
  dir.y=0;dir.normalize()
  let fast=e.kind==='t',heavy=e.kind==='h',w=e.offset+waveTime*(b?.82:fast?1.69:1.06)
  let stride=clamp((length-(b?16:fast?8:heavy?18:12))*.67,-3.26,b?3.1:fast?6:4.65),side=Math.sin(w)*(fast?4.39:heavy?1.35:2.64)
  if(waveTime<1.32&&stepNo===0&&level===0&&e.id===0){stride=side=0}
  for(let q of foes)if(e!==q){
   let off=a.clone().sub(q.o.position);off.y=0;let l=off.length()
   if(l<4.5)a.addScaledVector(off.normalize(),(4.5-l)*dt)
  }
  a.x+=(dir.x*stride+dir.z*side)*dt
  a.z+=(dir.z*stride-dir.x*side)*dt
  let floor=ground(a.x,a.z)
  for(let q of solids)if(Math.abs(q.x-a.x)<q.w+1.05&&Math.abs(q.z-a.z)<q.d+1.05)floor=Math.max(floor,Math.min(floor+8,q.h))
  let y=Math.max(floor+h*.55,to.y+h-2.56+.81*Math.sin(w*1.47))
  if(waveTime<1.61)y=mix(e.base,y,clamp((waveTime-.84)/.77))
  a.y=mix(a.y,y,dt*3.4)
  e.o.rotation.set(.092*Math.cos(w),Math.atan2(dir.x,dir.z),-.063*side,'YXZ')
  e.cool-=dt
  if(e.cool<=0){
   let d=to.sub(a),len=d.length();d.normalize()
   if(obstruction(a,d,len)<len-.21){e.cool=.33;e.turn++;continue}
   let speed=(b?17:fast?16:12)*[.78,1,1.24][net.on?(net.difficulty??cfg.difficulty):cfg.difficulty]
   d.x+=Math.sin(w*4)*.014;d.y-=.01
   let vel=d.multiplyScalar(speed),from=a.clone().addScaledVector(d,.84/speed)
   const size=b||heavy?.216:.137
   effect('bolt',from,vel,5,size,hot)
   sound(b?'heavy':'bolt',pan(a),length)
   send('flash',{pos:from.toArray(),vel:vel.toArray(),size})
   e.burst=(e.burst+1)%(b?(e.kind==='x'?4:3):heavy?2:1)
   e.cool=e.burst?.27:((b?1.79:3.13)+.44*Math.cos(e.offset+waveTime))*[1.22,1,.85][net.on?(net.difficulty??cfg.difficulty):cfg.difficulty]
   if(!e.burst)e.turn++
  }
 }
}
function effects(dt){
 for(let ar of [shots,parts])for(let i=ar.length-1;i>=0;i--){
  let q=ar[i],o=q.o,pos=o.position
  q.left-=dt;pos.addScaledVector(q.vel,dt)
  if(q.kind==='bolt'){
   const block=solids.find(b=>b.box.containsPoint(pos))
   if(block||pos.y<Math.max(.01,ground(pos.x,pos.z))){
    const surface=block?block.material||'metal':groundMaterial(pos.x,pos.z)
    if(surface!=='water')sparks(pos,4,.67)
    playContact(surface,pos);q.left=0
   }
   else for(let a of net.on?current():[local()]){
    if(a.hp>0&&dist(pos,a.pos)<.62&&pos.y>a.pos.y-.12&&pos.y<a.pos.y+2.15){
     q.left=0
     if(!net.guest)damage(a,(q.size>.2?20:14)*[.58,1,1.22][net.on?(net.difficulty??cfg.difficulty):cfg.difficulty],pos.clone().sub(q.vel))
     break
    }
   }
  }else if(q.kind==='spark'){q.vel.y-=12*dt;o.scale.multiplyScalar(Math.exp(-2*dt))}
  else if(q.kind==='shard'){
   q.vel.y-=14*dt;o.rotation.x+=10*dt;o.rotation.z+=7*dt
   if(pos.y<ground(pos.x,pos.z)&&q.vel.y<0)q.vel.y*=-.39
   if(q.left<.3)o.scale.multiplyScalar(Math.exp(-dt*11))
  }else if(q.kind==='shock'){
   o.scale.setScalar(q.size*(1.-(q.left/q.max)**2))
   o.children[1].material.opacity=q.left/q.max*.88
  }else if(q.kind==='blast')o.scale.setScalar(q.size*Math.max(.01,q.left/q.max))
  else o.scale.x=o.scale.y=.014*clamp(q.left/q.max)
  if(q.left<=0){release(q);ar.splice(i,1)}
 }
}
function finishStep(){
 if(net.on&&task.type==='reach'){
  const first=current().filter(q=>q.hp>0).sort((a,b)=>dist(a.pos,task)-dist(b.pos,task))[0]
  rally={x:task.x,z:task.z,yaw:first?.yaw??0,site:task.site}
 }
 if(p.ride&&level===5&&stepNo===5){dismount();clearInputs()}
 if((p.pickup||p.ride)&&['fight','hold','break'].includes(chapter.steps[stepNo+1]?.type)){dismount();clearInputs()}
 if(patrol){foes.forEach(e=>e.o.visible=false);foes=[];patrol=false}
 if(stepNo===chapter.steps.length-1&&level===5){menu('win');return}
 delay=task.type==='reach'&&chapter.steps[stepNo+1]?.type==='reach'?.2:1.77;notice=0;sound('scan');buzz('dash')
 showMessage('CHECKPOINT',Math.min(1.22,delay))
 for(let s of shots)release(s)
 shots=[]
}
function director(dt){
 if(net.duel)return
 if(delay>0){
  delay-=dt
  if(delay<=0){
   if(stepNo+1===chapter.steps.length)advanceChapter()
   else{changeStep(stepNo+1);retain()}
   if(!net.on)p.hp=Math.min(100,p.hp+31)
  }
  return
 }
 objectiveTime+=dt
 let inside=()=> (net.on?current():[local()]).some(q=>q.hp>0&&dist(q.pos,task)<(task.type==='hold'?5:7))
 let goal=false
 if(task.type==='fight')goal=foes.length===0
 if(task.type==='break')goal=!nodes.some(n=>n>0)
 if(task.type==='reach'){
  goal=inside()
  if(task.other&&!task.first){
   let [x,z]=sites[task.other],second=(net.on?current():[local()]).some(q=>q.hp>0&&dist(q.pos,{x,z})<7)
   if(goal||second){
    if(goal)Object.assign(task,{x,z,site:task.other})
    task.first=true;task.goal='Link the remaining array';sound('scan');showMessage('ARRAY LINKED');goal=false
   }
  }
  if(task.time&&(remaining-=dt)<=0&&!goal){menu('lost');$('brief').textContent='Time ran out. Retry from the last checkpoint.';return}
 }
 if(task.type==='hold'){
  if(inside())progress=Math.min(1,progress+dt/task.duration)
  if(progress>=1&&foes.length===0)goal=true
 }
 if(goal)finishStep()
}
function processPeers(dt){
 for(let q of net.on?current():[local()]){
  q.inv=Math.max(0,q.inv-dt)
  if(q.slot!==net.slot){
   q.safe=Math.max(0,q.safe-dt)
   if(!q.safe&&q.hp>0)q.hp=Math.min(100,q.hp+18*dt)
  }
  if(q.waiting>0){
   q.waiting=Math.max(0,q.waiting-dt)
   if(q.waiting===0){
    let a=empty(q.slot)
    if(rally&&!net.duel)Object.assign(a,{x:rally.x,z:rally.z,y:ground(rally.x,rally.z),yaw:rally.yaw})
    q.pos.set(a.x,a.y,a.z);q.hp=100;q.inv=1.55
    if(q.slot===net.slot){p=a;updateCam()}
    else send('ready',{slot:q.slot,spawn:[a.x,a.y,a.z,a.yaw]})
   }
  }
 }
}
function playersWire(){return current().map(q=>[q.slot,...q.pos.toArray(),q.yaw,q.pitch,q.hp,q.score,q.waiting,q.kick,q.ride,q.pickup])}
function poseWire(){return [p.x,p.y,p.z,p.yaw,p.pitch,p.dash,p.kick,p.ride,...(p.pickup||[])]}
function broadcast(){
 if(net.guest){send('pilot',{pose:poseWire()});return}
 send('world',{level,rally,route:task.first?task.site:null,seq,t,dead,stepNo,remaining,progress,nodes,delay,notice,msg:$('message').textContent,radio,radioText,peers:playersWire(),units:foes.map(e=>[e.id,e.kind,e.hp,e.max,...e.o.position.toArray(),e.o.rotation.y,e.cool,e.flash])})
}
function mirrorPlayers(list){
 for(let [i,x,y,z,yaw,pitch,hp,score,wait,kick,ride,pickup] of list){
  let q=net.peers[i]
  if(!q)continue
  q.pos.set(x,y,z);Object.assign(q,{yaw,pitch,hp,score,waiting:wait,kick,ride,pickup})
  if(i===net.slot){
   if(p.hp>hp)hitFeedback(v(x,y,z-1))
   if(!p.hp&&hp>0){p=Object.assign(empty(i),{x,y,z,yaw});updateCam()}
   p.hp=hp
  }
 }
}
function receive(m){
 if(m.k==='tree'){
  if(!net.started||net.duel)return
  if(fell(m.id,m.angle,m.force,p)&&!net.guest)send('tree',{id:m.id,angle:m.angle,force:m.force})
  return
 }
 if(m.k==='error'){home();rooms(m.msg);return}
 if(m.k==='roster'){
  if(!net.started){if(mode==='menu'||!$('dialog').hidden)lobby()}
  else if(net.duel&&net.list.length<2){home();rooms('Your opponent left the match.');return}
  return
 }
 if(m.k==='load'&&net.guest){
  net.duel=m.duel
  if(!net.started&&$('dialog').hidden)lobby()
  if($('missionInfo'))$('missionInfo').textContent=(m.duel?'Versus':'Co-op')+' / '+chapters[m.level].title+'. The leader starts the round.'
  return
 }
 if(!net.guest){
  const q=net.peers[m.from]
  if(mode!=='play'||!q||q.hp<=0||!m.pose)return
  let [x,y,z,yaw,pitch,dash,kick,ride,...call]=m.pose
  q.pos.set(x,y,z);Object.assign(q,{yaw,pitch,dash,kick,ride,pickup:call.length===6?call:null})
  if(m.k==='shot'&&t-q.last>.064){
   q.last=t;q.kick=1;resolve(m.from,v(x,y+1.72,z),yaw,pitch,false)
   sound('ally',pan(q.pos),dist(p,q.pos))
  }
  return
 }
 if(m.k==='begin'){
  net.duel=m.duel;start(m.level,false,true);received=m.seq;return
 }
 if(m.k==='menu'){home();return}
 if(m.k==='result'){
  dead=m.dead;t=m.t;winSlot=m.winSlot;mirrorPlayers(m.peers)
  menu(net.duel?(winSlot===net.slot?'win':'lost'):m.state,true);frame();return
 }
 if(!net.started)return
 if(m.k==='hold'){remotePause=true;menu('paused',true);return}
 if(m.k==='play'){remotePause=false;play(false);return}
 if(m.k==='ready'&&m.slot===net.slot){const [x,y,z,yaw]=m.spawn;p=Object.assign(empty(net.slot),{x,y,z,yaw});updateCam();return}
 if(m.k==='flash'){
  let a=v(...m.pos)
  effect('bolt',a,v(...m.vel),5,m.size,hot);sound(m.size>.2?'heavy':'bolt',pan(a),dist(a,p));return
 }
 if(m.k==='impact'){
  let a=v(...m.origin),b=v(...m.end)
  if(m.who!==net.slot){trace(a,b,false);sound('ally',pan(a),dist(p,a))}else if(m.hit)confirm(m.killed)
  playContact(m.material,b)
  if(m.killed)blast(b,m.big);else if(m.hit)sparks(b,5,1,ice)
  else if(m.material&&m.material!=='water')sparks(b,4,.6)
  return
 }
 if(m.k==='world'&&m.seq===received){
  rally=m.rally
  if(m.delay>0&&delay<=0&&(p.pickup||p.ride)&&['fight','hold','break'].includes(chapters[m.level].steps[m.stepNo+1]?.type)){dismount();clearInputs()}
  if(level!==m.level){level=m.level;chapter=chapters[level];zone(level)}
  if(stepNo!==m.stepNo&&['fight','hold','break'].includes(chapter.steps[m.stepNo].type))dismount()
  t=m.t;dead=m.dead;stepNo=m.stepNo;task=net.duel?{type:'duel',goal:'First pilot to five tags'}:{...chapter.steps[stepNo]}
  if(m.route!=null)Object.assign(task,{x:sites[m.route][0],z:sites[m.route][1],first:true,site:m.route,goal:'Link the remaining array'})
  remaining=m.remaining;progress=m.progress;nodes=m.nodes;delay=m.delay;notice=m.notice;radio=m.radio;radioText=m.radioText;$('message').textContent=m.msg
  mirrorPlayers(m.peers);const old=foes.slice()
  for(let e of old)e.o.visible=false
  foes=m.units.map(([id,kind,hp,max,x,y,z,rot,cool,flash])=>{
   let e=units[id];appearance(e,kind)
   let goal=v(x,y,z)
   if(!old.includes(e)||e.o.position.distanceTo(goal)>6)e.o.position.copy(goal)
   e.o.visible=true;e.o.rotation.y=rot
   Object.assign(e,{id,hp,max,cool,flash,goal});return e
  })
 }
}
function update(dt){
 if(mode!=='menu'&&mode!=='play')return
 if(chart&&!net.on)return
 clock.value+=dt
 updateFallen(dt,p)
 if(mode==='menu'){idle+=dt;return}
 if(p.pickup&&!net.on){advancePickup(p,dt);updateCam();syncPlayer();return}
 t+=dt;notice-=dt;hitTime-=dt;radio-=dt;hurt=Math.max(0,hurt-dt)
 nearby(p,net.on?current():[]);if(p.hp>0&&!chart)stepPlayer(dt)
 updateCam();syncPlayer();journey(dt)
 if(!net.guest){processPeers(dt);bots(dt)}
 for(let e of foes){
  if(net.guest&&e.goal)e.o.position.lerp(e.goal,Math.min(1,dt*21))
  e.wings.forEach((k,i)=>k.rotation.z=(i?1:-1)*(.12+Math.sin(t*3+e.id)*.17))
  e.flash=Math.max(0,e.flash-dt);e.core.material.opacity=e.flash*17+clamp(1-e.cool/.62)*1.6
 }
 effects(dt)
 if(mode!=='play')return
 if(!net.guest)director(dt)
 if(net.on&&mode==='play'&&(nextSync-=dt)<=0){broadcast();nextSync=.056}
}
function hud(){
 const checkpoints=chapter.steps.length
 let spots=foes.map(e=>e.o.position),goal=null,taskLabel=task.goal
 if(task.type==='break'){
  spots=task.targets.map(([x,z,y],i)=>nodes[i]?v(x,y,z):null).filter(Boolean)
  goal=spots[0];taskLabel+='  '+(nodes.length-spots.length)+'/'+nodes.length
 }
 const hold=task.type==='hold',route=task.type==='reach'||hold
 if(route){
  goal=v(task.x,ground(task.x,task.z)+2.55,task.z)
  if(task.time)taskLabel+='   '+Math.max(0,Math.ceil(remaining))+'s'
  if(hold){
   if(progress>=1)taskLabel='Finish the patrol'
   else taskLabel+='   '+Math.floor(progress*100)+'%'
  }
  spots.push(goal)
 }
 const actors=current().filter(q=>q.slot!==net.slot&&q.hp>0)
 if(net.on)spots.push(...actors.map(a=>a.pos))
 const regroup=net.on&&!net.duel&&rally&&task.type==='fight'&&dist(p,rally)>44
 if(regroup){goal=v(rally.x,ground(rally.x,rally.z)+3,rally.z);taskLabel='Regroup at '+sites[rally.site][2]}
 compass(p,regroup?rally:goal&&(route?task:goal),Math.max(cfg.cleared,level)>=4||cfg.logs.length>=2)
 $('navline').hidden=$('dashkey').hidden=net.duel
 $('ticks').style.visibility=p.ride?'hidden':''
 $('wave').textContent=net.duel?'VERSUS  /  05':num(level+1)+'   '+chapter.title.toUpperCase()+'    ·    '+num(stepNo+1)+' / '+num(checkpoints)
 $('goal').textContent=delay>0?'Checkpoint reached':taskLabel
 $('count').textContent=num(net.duel?local().score:foes.length)
 let boss=foes.find(e=>e.boss)
 $('warden').hidden=!boss
 if(boss){$('warden').firstChild.nodeValue=boss.kind==='x'?'COMMAND CORE':'WARDEN';$('bossbar').style.transform='scaleX('+boss.hp/boss.max+')'}
 $('hostiles').lastElementChild.textContent=net.duel?'TAGS':foes.length===1?'HOSTILE':'HOSTILES'
 $('friends').textContent=net.on?net.list.map(({slot,name})=>name+' '+(net.duel?net.peers[slot].score:Math.ceil(net.peers[slot].hp)+'%')).join('   •   '):''
 $('progressBar').hidden=!hold||delay>0||progress>=1
 $('percent').style.transform='scaleX('+progress+')'
 $('transmit').hidden=radio<=0||notice>0||p.hp<=0
 $('subtitle').textContent=radioText
 $('hp').textContent=Math.ceil(p.hp)
 $('bar').style.transform='scaleX('+p.hp/100+')'
 $('bar').style.background=p.hp>32?'var(--cyan)':'var(--sun)'
 $('charge').style.transform='scaleX('+(1-p.cool/3.35)+')'
 $('ammo').hidden=p.aim<.25&&!p.reload
 $('shots').textContent=String(p.ammo).padStart(2,'0')
 $('cell').textContent=p.reload?'RELOAD':'PULSE'
 $('marker').style.opacity=clamp(hitTime*12);$('marker').style.color=critical?'#ff8143':'white'
 $('ticks').style.opacity=1-p.aim
 $('hurt').hidden=hurt<=0;$('hurt').style.opacity=clamp(hurt*3);$('hurt').style.transform='translate(-50%,-50%) rotate('+damageAngle+'rad)'
 $('message').hidden=notice<=0&&p.hp>0;$('message').style.opacity=p.hp>0?clamp(notice*3):1
 if(p.hp<=0)$('message').textContent='REJOINING IN '+Math.max(1,Math.ceil(local().waiting))
 $('tip').hidden=!p.reload&&p.hp>32
 $('tip').textContent=p.reload?'RELOADING':p.safe>0?'LOW SHIELD   /   FIND COVER':'SHIELD CHARGING'
 let radar=$('radar')
 if(radar.childElementCount!==spots.length)radar.innerHTML='<i></i>'.repeat(spots.length)
 spots.forEach((a,i)=>{
  let u=a.clone().sub(cam.position).applyAxisAngle(up,-p.yaw),s=43/Math.max(24,Math.hypot(u.x,u.z)),q=radar.children[i]
  q.style.left=(50+u.x*s)+'%';q.style.top=(50+u.z*s)+'%';q.style.background=!net.duel&&actors.some(q=>q.pos===a)?'#68ff88':goal===a&&task.type!=='break'?'var(--cyan)':'#ff492a'
 })
 $('route').hidden=!goal||delay>0||hold&&(progress>=1||dist(p,goal)<4)
 if(goal){
  $('route').classList.toggle('red',task.type==='break')
  let point=goal.clone().project(cam),behind=goal.clone().applyMatrix4(cam.matrixWorldInverse).z>=0
  $('route').style.left=clamp(behind?(point.x>0?4:96):50+50*point.x,5,95)+'%'
  $('route').style.top=clamp(behind?50:50-50*point.y,16,85)+'%'
  $('route').textContent=Math.ceil(dist(p,goal))+' M'
 }
}
function frame(){
 if(chart&&net.on&&performance.now()-lastMap>200)redrawMap()
 const calling=!!p?.pickup&&mode==='play'
 $('skipPickup').hidden=!calling
 if(mode==='play'){$('hud').hidden=calling;$('buttons').hidden=calling||!mobile||chart}
 wayfinding(p,mode==='play'&&!delay&&task.type==='reach'&&!net.duel?task:null,level===0&&!garage.open)
 if(garage.open){inspect();draw(false);return}
 const lobbyMode=mode==='menu'
 const rigs=[]
 if(!lobbyMode){rigs[net.slot]=p;for(let q of current())if(q.slot!==net.slot)rigs[q.slot]={...q.pos,yaw:q.yaw,ride:q.ride,pickup:q.pickup}}
 for(let i=0;i<4;i++){
  // Hide nearby teammates only for the local boarding shot.
  if(calling&&i!==net.slot&&rigs[i]&&dist(rigs[i],p)<15)rigs[i]=null
  showPickup(i,rigs[i])
  if(rigs[i]?.pickup)rigs[i]=arrival(rigs[i])
 }
 if(calling)scout.root.visible=false
 ridesAt(rigs,net.slot)
 visuals(task,nodes,progress,mode==='play'&&!delay,lobbyMode?{x:0,y:7,z:884}:p);showPeers(1/60,mode==='play'&&!calling)
 if(calling)motor(1,rigs[net.slot].speed,clamp(1.16-(1-p.pickup[0]/1.86)**2,.12,1),rigs[net.slot])
 else motor(mode==="play"&&!chart?p.ride:0,p.speed,1,p)
 ambience(clock.value,mode==='play',level,foes.length,p,cam.rotation.y)
 if(mode==='menu'){
  cam.position.set(.4,5.47+Math.sin(idle*.35)*.09,28.6)
  cam.rotation.set(.029+Math.sin(idle*.22)*.008,.185+Math.cos(idle*.19)*.021,0,'YXZ')
  if(cam.aspect<1){cam.position.x=1.04;cam.rotation.y=-.18;cam.rotation.x=.086}
  cam.position.z+=855.4;cam.position.y+=ground(0,884)+.7;cam.fov=62;cam.updateProjectionMatrix()
  let m=hero.o;m.position.set(Math.min(2.95,(cam.aspect-1.68)*3.1+2.95)+Math.sin(idle*.52)*.24,5.2+Math.sin(idle*1.19)*.225,21.12);m.rotation.set(-.14,-.69+Math.sin(idle*.42)*.158,.185+Math.sin(idle*.91)*.084,'YXZ')
  if(cam.aspect<1)m.position.set(3.52,6.58+Math.sin(idle)*.16,18.45)
  m.position.z+=855.4;m.position.y+=ground(0,884)+.7
  hero.wings.forEach((w,i)=>w.rotation.z=(i?-1:1)*(.07+.19*Math.sin(idle*1.7)))
 }else{
  pose(t,p);fx.hit.value=hurt*1.6;fx.dash.value=p.dash*5.8
  if(mode==='play'&&!calling)hud()
 }
 draw(mode!=='menu'&&!p.ride&&!p.pickup)
}
function state(){
 const round=n=>Math.round(n*100)/100,coords=a=>[a.x,a.y,a.z].map(round)
 return JSON.stringify({forest:timberState(p),mode,chart,level,chapter:chapter.title,stage:stepNo,steps:chapter.steps.length,task,progress:round(progress),delay:round(delay),nodes,elapsed:round(t),objective:$('goal').textContent,positionConvention:'[x,y,z] metres. Y up. Facing -Z at yaw 0, positive yaw left, pitch up. Angles radians.',player:Object.fromEntries(Object.entries(p).map(([k,val])=>[k,typeof val==='number'?round(val):val])),defeated:dead,shots:shotCount,hits:hitCount,locked,quality,mobile,room:net.code,slot:net.slot,duel:net.duel,team:playersWire(),winner:winSlot,cleared:cfg.cleared,foes:foes.map(e=>({type:e.kind,hp:e.hp,pos:coords(e.o.position),screen:coords(e.o.position.clone().project(cam)),attackIn:round(e.cool)})),bolts:shots.map(q=>({pos:coords(q.o.position),velocity:coords(q.vel)})),nearbyCover:solids.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<9).map(b=>[b.x,b.z,b.w,b.d,b.h].map(round))})
}
function step(seconds){let steps=Math.max(1,Math.ceil(seconds*90));for(let i=0;i<steps;i++)update(seconds/steps)}
let manual=false,bossUnit
function loop(tm){
 requestAnimationFrame(loop)
 if(manual||document.hidden||mode!=='menu'&&mode!=='play')return
 if(mode==='menu'&&tm-now<32)return
 if(mode==='play')adapt(tm-now)
 step(clamp((tm-now)/1000,0,.092));now=tm;frame()
}
async function init(){
 await Promise.all([load(n=>$('loading').textContent='Loading   '+Math.round(n*87)+'%'),document.fonts.load('800 32px Barlow'),document.fonts.load('600 16px Space')])
 $('loading').textContent='Building the coast'
 await new Promise(done=>requestAnimationFrame(done))
 lights();island();finish();buildView();p=empty()
 for(let i=0;i<5;i++){let unit=drone();units.push({...unit,original:unit});unit.o.visible=false}
 bossUnit=drone(true);bossUnit.o.visible=false
 $('skipPickup').textContent=mobile?'Skip  ›':'E   /   Skip'
 $('skipPickup').onclick=()=>{if(p.pickup&&mode==='play')board(p)}
 hero=drone();garageUI();createAvatars();scout=suit(3);mapSetup(mapToggle,()=>drive(1),()=>drive(2))
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 if(info&&/SwiftShader|llvmpipe/.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))quality=0
 $('quality').textContent=['Fast','High','Ultra'][quality];resize(quality);volumes()
 home();panels(start,receive,home)
 frame();loaded=true;$('loader').hidden=true;now=performance.now()
 window.render_game_to_text=state
 window.advanceTime=ms=>{manual=true;step(ms*.001);frame()}
 performance.mark('breakwater-ready')
 requestAnimationFrame(loop)
 if(quality>0&&!navigator.connection?.saveData)setTimeout(enhance,240)
 window.webkit?.messageHandlers?.feedback?.postMessage('ready')
}
init().catch(e=>{console.error(e);$('loader').textContent='Could not load the game. Reload to try again. '+(e.message||'')})
