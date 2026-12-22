import bank from './pulseBank.js'

// Use the game's clock for reload cues so pausing freezes the animation and its sound together.
export const reloadCues=[[.105,'release'],[.385,'move'],[.665,'lock'],[.845,'close']]
export function pulseAudio(ctx,master,verb){
 const buffers={}
 for(const [key,encoded] of Object.entries(bank)){
  const bytes=Uint8Array.from(atob(encoded),s=>s.charCodeAt(0))
  const data=new DataView(bytes.buffer),buffer=ctx.createBuffer(1,data.byteLength/2,24000)
  const out=buffer.getChannelData(0)
  for(let i=0;i<out.length;i++)out[i]=data.getInt16(2*i,true)/32768
  buffers[key]=buffer
 }
 let variant=0,previous=-1
 const trim=[1,.95,.93,.91],jitter=()=>.975+.05*Math.random()
 function play(key,volume,rate,pan,cutoff,delay=0,wet=0){
  const s=ctx.createBufferSource(),g=ctx.createGain(),pos=ctx.createStereoPanner(),filter=ctx.createBiquadFilter()
  s.buffer=buffers[key];s.playbackRate.value=rate
  pos.pan.value=Math.max(-1,Math.min(1,pan))
  filter.frequency.value=cutoff;filter.Q.value=.53
  g.gain.value=volume
  s.connect(filter).connect(g).connect(pos).connect(master)
  if(wet){const send=ctx.createGain();send.gain.value=wet;pos.connect(send).connect(verb)}
  s.start(ctx.currentTime+delay)
 }
 const cues={release:[.87,.94,.12],move:[.68,.83,-.14],lock:[.64,.92,.03],close:[.76,1.11,.13]}
 return (kind,pan=0,distance=0)=>{
  if(cues[kind]){
   const [volume,rate,side]=cues[kind]
   play(kind,volume*jitter(),rate*jitter(),side,9100)
   return
  }
  const local=kind==='fire',heavy=kind==='heavy',enemy=heavy||kind==='bolt'
  const burst=local&&ctx.currentTime-previous<.19
  if(local)previous=ctx.currentTime
  variant=(variant+1+Math.floor(Math.random()*3))%4
  const amp=(local?(burst?.84:1):heavy?.94:enemy?.56:.74)/(1+distance*.033)
  const rate=(heavy?.66:enemy?1.23:local?.92:1.04)*jitter()
  const cut=local?10400:Math.max(1250,8200/(1+distance*.045))
  play('pulse'+variant,amp*trim[variant],rate,pan,cut,0,local?.19:.51)
  if(local||heavy)play('mass',amp*(burst?.28:.48),rate*.94,pan,690,.004)
  if(local)play('click',.19,1.21*jitter(),.18,6600,.034+Math.random()*.009)
 }
}
