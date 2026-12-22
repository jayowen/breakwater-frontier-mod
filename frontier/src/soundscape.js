import {ground} from './earth.js'
import {sites} from './story.js'
import {sm,solids,clamp} from './base.js'

// Sample the height field in rings. Open water and sheltered inlets both count.
const rings=[4,10,18,28,41,57,76,98,124]
const spokes=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)])
const machines=[3,5,6,7,8,9,10,11,14,15,16,17,18,19,20,21]
export function listen(p,yaw,zone,t){
 const {x,z}=p,h=ground(x,z),lift=Math.max(0,p.y-h)
 const rightX=Math.cos(yaw),rightZ=-Math.sin(yaw)
 const side=(u,w)=>(u*rightX+w*rightZ)/Math.max(1,Math.hypot(u,w))
 let coast=140,seaSide=0,seaWeight=0
 for(const [u,w] of spokes){
  for(const r of rings)if(ground(x+r*u,z+r*w)<.01){
   const weight=(1-r/140)**2
   seaWeight+=weight;seaSide+=weight*(u*rightX+w*rightZ)
   coast=Math.min(coast,r);break
  }
 }
 let trees=0,treeSide=0,cover=0
 for(const b of solids){
  const u=b.x-x,w=b.z-z,r=Math.hypot(u,w)
  if(b.tree&&!b.tree.down&&r<44){
   const weight=(1-r/44)**2*Math.min(1,b.tree.len/12)
   trees+=weight;treeSide+=side(u,w)*weight
  }else if(!b.tree&&r<32&&b.h>p.y+2){
   // Buildings and rock walls screen the prevailing wind.
   const along=-u*.8+w*.6,across=Math.abs(u*.6+w*.8)
   if(along>0&&across<Math.max(b.w,b.d)+3)cover=Math.max(cover,1-sm(4,32,along))
  }
 }
 function nearby(ids,radius){
  let gain=0,pan=0
  for(const i of ids){
   const u=sites[i][0]-x,w=sites[i][1]-z,k=1-sm(5,radius,Math.hypot(u,w))
   if(k>gain){gain=k;pan=side(u,w)*.64}
  }
  return [gain,pan]
 }
 const [factory,plantPan]=nearby(machines,75),[falls,riverPan]=nearby([15,16,18],107)
 const ice=sm(30,72,h)*sm(390,600,-z)
 const storm=zone===2?1:0,snow=zone===3?1:ice
 const forest=1-Math.exp(-trees*.29),shore=(1-sm(6,118,coast))*clamp(.54+seaWeight*.075)
 const gust=clamp(.53+.22*Math.sin(t*.51+x*.022)+.18*Math.cos(t*.89+z*.021)+.12*Math.sin(t*1.73))
 const exposure=(1-.63*cover)*(1-.52*forest)*(1-.42*factory)
 const vehicle=p.ride===1?.65:p.ride===2?.31:1
 const level=vehicle*(1-.79*sm(3,39,lift))
 const rush=p.ride?clamp(Math.abs(p.speed)/50):0
 const breeze=(.09+.095*gust+.075*sm(14,90,h)+storm*.075)*exposure
 const canopy=treeSide/Math.max(.3,trees),sea=seaSide/Math.max(.15,seaWeight)
 return {
  wind:[breeze*(1-.4*snow)+.19*rush,side(-.8,.6)*.26+.08*Math.sin(t*.32),1+gust*.13+rush*.33],
  cold:[(.19*snow+.085*storm)*(.56+gust*.55)*exposure,side(-.8,.6)*.46,.93+.12*gust],
  surf:[level*shore*(.39+.06*storm),sea*.88,.86+.06*Math.cos(t*.19)],
  river:[level*falls*.245,riverPan,.91],
  leaves:[level*forest*(.105+.19*gust),canopy*.74,.69+.2*gust],
  birds:[level*forest*.16*(1-.88*storm)*(1-.91*snow),canopy*.66+.17*Math.sin(t*.14),.97],
  plant:[level*factory*.165,plantPan,.83],
  rain:[level*storm*.173*(1-.65*cover),.09*Math.sin(t*.29),1]
 }
}

// The binary holds length-prefixed MP3s, also embedded in the offline app.
export async function decodeWild(bytes,ready){
 const view=new DataView(bytes),decoder=new OfflineAudioContext(1,1,24000)
 for(let cursor=0;cursor<bytes.byteLength;){
  const id=new TextDecoder().decode(new Uint8Array(bytes,cursor,12)).trim()
  const length=view.getUint32(cursor+12,true);cursor+=16
  const clip=await decoder.decodeAudioData(bytes.slice(cursor,cursor+length))
  cursor+=length
  // Blend the end over the head, skipping any codec padding at either edge.
  const a=clip.getChannelData(0),pad=Math.floor(.08*clip.sampleRate),n=Math.floor(.84*clip.sampleRate)
  const end=a.length-pad-n
  for(let j=0;j<n;j++){
   const k=j*Math.PI/(2*n)
   a[end+j]=a[end+j]*Math.cos(k)+a[pad+j]*Math.sin(k)
  }
  ready(id,clip,(pad+n)/clip.sampleRate,(end+n)/clip.sampleRate)
 }
}
export function landscapeBus(ctx,master){
 const voices=[]
 function add(id,buffer,start,end){
  // A second, offset voice gives the wind and waves width without a fixed echo.
  const wide=['wind','surf','leaves','rain'].includes(id)
  for(const sign of wide?[-1,1]:[0]){
   const s=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner()
   g.gain.value=0;s.buffer=buffer;s.loop=true;s.loopStart=start;s.loopEnd=end
   s.connect(g).connect(pan).connect(master)
   s.start(ctx.currentTime,start+(end-start)*(sign===1?.58:.04))
   voices.push({s,g,pan,id,sign})
  }
 }
 function mix(state){
  const now=ctx.currentTime
  for(const {s,g,pan,id,sign} of voices){
   const [vol,side,rate]=state[id]
   g.gain.setTargetAtTime(vol*(sign?.84:1.18),now,.39)
   pan.pan.setTargetAtTime(clamp(side+sign*.3,-1,1),now,.145)
   s.playbackRate.setTargetAtTime(rate+sign*.024,now,.52)
  }
 }
 return {add,mix}
}
