import pcm from './boots.js'

// Keep the recordings in the offline bundle. Decode once, even in airplane mode.
let cached
export function recordings(ctx){
 if(cached)return cached
 const bytes=Uint8Array.from(atob(pcm),c=>c.charCodeAt(0))
 const data=new DataView(bytes.buffer)
 const clips=Array.from({length:20},(_,i)=>{
  const b=ctx.createBuffer(1,8820,22050),a=b.getChannelData(0)
  for(let j=0;j<a.length;j++)a[j]=data.getInt16((i*a.length+j)*2,true)/32768
  return b
 })
 return cached=clips
}
export function boots(ctx,master){
 const clips=recordings(ctx)
 let foot=1,crunch=0
 const last=[0,1]
 return (surface,force)=>{
  foot=1-foot
  const k=last[foot]=(last[foot]+1+Math.floor(Math.random()*2))%3
  crunch=(crunch+1+Math.floor(Math.random()*7))%8
  const t=ctx.currentTime,rate=.9+Math.random()*.08,weight=force*(.96+.08*Math.random())
  const pos=ctx.createStereoPanner()
  pos.pan.value=foot?.058:-.058
  pos.connect(master) // Keep steps dry, outside the effects echo.
  function layer(id,at,volume,pitch,lo,hi){
   const source=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),g=ctx.createGain()
   source.buffer=clips[id];source.playbackRate.value=rate*pitch
   hp.type='highpass';hp.frequency.value=lo;lp.frequency.value=hi
   g.gain.setValueAtTime(volume*weight,t+at)
   g.gain.setTargetAtTime(0,t+at+.105,.046)
   source.connect(hp).connect(lp).connect(g).connect(pos)
   source.start(t+at);source.stop(t+at+.36)
  }
  const snow=surface==='snow',sand=surface==='sand',grass=surface==='grass'
  layer(6+foot*3+k,0,snow?.26:sand?.18:grass?.32:.53,1,65,snow?790:grass?1100:sand?900:2600)
  layer(foot*3+(k+1)%3,.014,sand?.49:grass?.32:.19,grass?.91:1.09,grass?145:260,grass?2700:4800)
  if(!sand)layer(12+crunch,.009,snow?.47:grass?.064:.095,1.2,185,snow?6500:3900)
 }
}
