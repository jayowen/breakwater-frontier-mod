import {$,clamp} from './base.js'
import {mobile} from './story.js'
export const stick={x:0,z:0,reset(){this.x=this.z=0;$('stick').firstElementChild.style.transform='';document.querySelectorAll('#buttons .on').forEach(q=>q.classList.remove('on'))}}
export function touch(play,look,fire,aim,press,pause){
 $('kb').hidden=mobile;$('fingerHelp').hidden=!mobile
 if(!mobile)return
 $('full').hidden=!!window.webkit?.messageHandlers?.feedback
 const track=new Map()
 for(let id of ['game','stick','blast','scope','jump','dash','refill','touchPause']){
  let node=$(id)
  node.addEventListener('pointerdown',e=>{
   if(!play()||e.pointerType==='mouse')return
   e.preventDefault();node.setPointerCapture(e.pointerId);track.set(e.pointerId,[e.clientX,e.clientY])
   if(id!=='game')node.classList.add('on')
   if(id==='blast')fire(true)
   if(id==='scope'){node.classList.toggle('toggled');aim(node.classList.contains('toggled'));node.style.background=node.classList.contains('toggled')?'#4aeee677':''}
   if(id==='touchPause')pause()
   if(id==='jump')press('Space')
   if(id==='dash')press('KeyQ')
   if(id==='refill')press('KeyR')
   if(id==='stick')move(e)
  })
  function move(e){
   if(!play()||!track.has(e.pointerId))return
   const last=track.get(e.pointerId)
   if(id==='stick'){
    const b=node.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,y=(e.clientY-b.top)/b.height*2-1,dist=Math.max(.72,Math.hypot(x,y))
    stick.x=x/dist;stick.z=y/dist
    node.firstElementChild.style.transform='translate('+stick.x*77+'%,'+stick.z*77+'%)'
   }
   if(id==='game'||id==='blast')look((e.clientX-last[0])*2.37,(e.clientY-last[1])*2.37)
   last[0]=e.clientX;last[1]=e.clientY
  }
  node.addEventListener('pointermove',move)
  for(let name of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(name,e=>{
   if(!track.delete(e.pointerId))return
   node.classList.remove('on')
   if(id==='blast')fire(false)
   if(id==='stick'){stick.x=stick.z=0;node.firstElementChild.style.transform=''}
  })
 }
}
