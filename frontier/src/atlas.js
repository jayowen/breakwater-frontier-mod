import {$,clamp} from './base.js'
import {sites,roads,caches,config,mobile} from './story.js'
import {ground} from './earth.js'
let base,px,pz,custom
const size=860,scale=size/2112,coord=x=>size/2+x*scale
export function mapSetup(toggle,drive,fly){
 const shell=document.createElement('section')
 shell.id='worldmap';shell.hidden=true
 shell.innerHTML='<div><header><b>PELAGOS</b><span>02 KM &nbsp; / &nbsp; NORTH ↑</span><button id="backmap">✕</button></header><canvas id="atlas" width="860" height="860"></canvas><footer id="legend"></footer><p>Tap to set or clear a pin. Find 2 logs to unlock flight early.</p></div><aside id="missionCard"><small id="mapChapter"></small><strong id="mapTask"></strong><div id="mapTip"></div><div id="mapDistance"></div><div id="mapSteps"></div><div id="mapTeam"></div></aside>'
 document.body.append(shell)
 $('atlas').onclick=e=>{
  let b=e.target.getBoundingClientRect(),x=((e.clientX-b.left)/b.width-.5)*2112,z=((e.clientY-b.top)/b.height-.5)*2112
  custom=custom&&Math.hypot(x-custom.x,z-custom.z)<105?null:{x,z}
  toggle()
 }
 $('backmap').onclick=toggle
 for(let [key,label,fn] of [['chart','Map',toggle],['drive','Rover',drive],['fly','Fly',fly]]){
  let btn=document.createElement('button');btn.id=key;btn.textContent=label;btn.onclick=fn
  $('navline').append(btn)
 }
}
export function cartography(p,goal,on,info){
 const shell=$('worldmap')
 if(!shell)return
 shell.hidden=!on
 if(!on)return
 if(!base){
  base=document.createElement('canvas');base.width=base.height=size
  const c=base.getContext('2d'),data=c.createImageData(size,size)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   let x=i/scale-1056,z=j/scale-1056,h=ground(x,z),l=clamp(.5+(ground(x-4,z-4)-h)*.08,0,1)
   let n=(i+j*size)*4,a=h<.15?[7,29,43]:[23+l*43+h*.26,65+l*65+h*.19,67+l*65+h*.22]
   if(h>0&&h%12<.74)a=a.map(k=>k+17)
   data.data.set([...a,255],n)
  }
  c.putImageData(data,0,0)
  for(let [a,b] of roads){
   c.strokeStyle='#bfd4bba9';c.lineWidth=2;c.beginPath();c.moveTo(coord(sites[a][0]),coord(sites[a][1]));c.lineTo(coord(sites[b][0]),coord(sites[b][1]));c.stroke()
  }
  c.font='800 23px Barlow';c.textAlign='center'
  sites.forEach(([x,z,n],i)=>{
   x=coord(x);z=coord(z);c.fillStyle='#e5f7ec';c.fillRect(x-4,z-4,8,8)
   if([0,2,3,5,7,9,11,13,15,17,18,20].includes(i)){
    let str=n.toUpperCase()
    c.lineWidth=5;c.strokeStyle='#071b28';c.strokeText(str,x,z-12);c.fillText(str,x,z-12)
   }
  })
 }
 const c=$('atlas').getContext('2d');c.drawImage(base,0,0)
 const {chapter,stepNo,task,squad}=info
 const duel=task.type==='duel'
 $('mapChapter').textContent=duel?'VERSUS':chapter.title+'  /  '+(stepNo+1)+' of '+chapter.steps.length
 $('mapTask').textContent=task.goal
 $('mapTip').textContent=task.text?.replace('Use V',mobile?'Tap Fly':'Use V')||''
 $('mapDistance').textContent=goal&&goal.site!=null?sites[goal.site][2]+'  ·  '+Math.ceil(Math.hypot(goal.x-p.x,goal.z-p.z))+' m':''
 const steps=$('mapSteps')
 if(steps.childElementCount!==chapter.steps.length)steps.replaceChildren(...chapter.steps.map(()=>document.createElement('i')))
 steps.hidden=duel
 Array.from(steps.children).forEach((el,i)=>el.className=i===stepNo?'now':i<stepNo?'past':'')
 $('mapTeam').textContent=squad.length?'● Squad  /  '+squad.map(q=>'P'+(q.slot+1)+' · '+Math.round(Math.hypot(q.pos.x-p.x,q.pos.z-p.z))+' m').join('   '):''
 if(goal){
  c.save();c.strokeStyle='#87fff4';c.setLineDash([7,5]);c.lineWidth=4
  c.beginPath();c.moveTo(coord(p.x),coord(p.z));c.lineTo(coord(goal.x),coord(goal.z));c.stroke();c.restore()
 }
 function pin(x,z,col,r){
  c.strokeStyle='#082235';c.lineWidth=3;c.fillStyle=col;c.beginPath();c.arc(coord(x),coord(z),r,0,7);c.fill();c.stroke()
 }
 caches.forEach(([x,z],i)=>{if(!config.logs.includes(i))pin(x,z,'#ffad43',8)})
 if(goal){pin(goal.x,goal.z,'#6efbee',13);if(goal.other&&!goal.first)pin(...sites[goal.other].slice(0,2),'#6efbee',13)}
 for(const q of squad){
  pin(q.pos.x,q.pos.z,'#9aff85',12)
  c.save();c.fillStyle='#062a2e';c.font='800 20px Barlow';c.textAlign='center'
  c.fillText(String(q.slot+1),coord(q.pos.x),coord(q.pos.z)+6);c.restore()
 }
 if(custom)pin(custom.x,custom.z,'#fc81de',10)
 c.save();c.translate(coord(p.x),coord(p.z));c.rotate(-p.yaw);c.fillStyle='white';c.strokeStyle='#102432';c.beginPath();c.moveTo(0,-20);c.lineTo(11,12);c.lineTo(0,7);c.lineTo(-11,12);c.closePath();c.fill();c.stroke();c.restore()
 $('legend').innerHTML='<span>▲ You</span><span style="color:#84ffef">● Mission</span><span style="color:#ffad43">● Logs '+config.logs.length+'/6</span>'
}
export function compass(p,goal,flight){
 $('drive').textContent=p.ride?'Exit':'Rover'
 $('fly').hidden=!flight||!!p.ride
 if(custom&&Math.hypot(custom.x-p.x,custom.z-p.z)<8)custom=null
 const dest=custom||goal
 let d=dest?Math.hypot(dest.x-p.x,dest.z-p.z):0
 let a=dest?Math.atan2(dest.x-p.x,p.z-dest.z)+p.yaw:0
 let tip=dest?(custom?'Pin':dest.site!=null?sites[dest.site][2]:'Target')+'  '+Math.ceil(d)+'m':''
 $('heading').innerHTML=dest?'<i style="transform:rotate('+a+'rad)">↑</i> '+tip:''
 $('heading').style.color=custom?'#ffa3f0':'#adfffa'
 $('dashkey').textContent=p.ride?(p.ride===1?'ROVER':'SKIFF')+'  '+Math.round(p.speed*3.6)+' KM/H':mobile?'':'E  Rover   /   Tab  Map'
}
