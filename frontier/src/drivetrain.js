import idle from './idle.js'
import {recordings} from './footfalls.js'

// Build seamless mono loops once. Equal RMS keeps the mix steady at road edges.
export function driveBank(ctx){
 const clips=recordings(ctx),sr=16000
 function loop(a){
  let sum=0
  for(let x of a)sum+=x*x
  const scale=.135/Math.sqrt(sum/a.length),b=ctx.createBuffer(1,a.length,sr),v=b.getChannelData(0)
  for(let i=0;i<a.length;i++)v[i]=Math.tanh(a[i]*scale)
  return b
 }
 const raw=new DataView(Uint8Array.from(atob(idle),c=>c.charCodeAt(0)).buffer)
 const car=new Float32Array(raw.byteLength/2),pipes=new Float32Array(car.length)
 for(let i=0;i<car.length;i++)car[i]=raw.getInt16(i*2,true)/32768
 // Four-stroke exhaust. Uneven bank accents and resonances add body on small speakers.
 for(let n=0;n<72;n++){
  const start=Math.floor(n*car.length/72),amp=[1,.42,.74,.52,.91,.64,.37,.78][n%8]*(.88+.22*Math.random())
  for(let j=0;j<640;j++){
   const t=j/sr,phase=2*Math.PI*t
   pipes[(start+j)%pipes.length]+=amp*(1-Math.exp(-j/8))*Math.exp(-135*t)*
    (Math.sin(phase*167)+.58*Math.sin(phase*312)+.28*Math.sin(phase*616)+.72*(Math.random()-.5))
  }
 }
 // Overlap short, windowed pieces of texture so the original boot rhythm disappears.
 function tread(first,count,pitch,interval){
  const out=new Float32Array(sr*3)
  for(let i=0;i<out.length;i+=interval){
   const clip=clips[first+Math.floor(Math.random()*count)].getChannelData(0)
   const rate=pitch*(.8+.4*Math.random()),offset=400+Math.random()*2600
   const start=i+Math.floor(Math.random()*interval),vol=.35+Math.random()
   for(let j=0;j<1320;j++){
    const u=offset+j*rate,k=u|0
    out[(start+j)%out.length]+=(clip[k]+(clip[k+1]-clip[k])*(u-k))*vol*(1-Math.cos(j*Math.PI/660))
   }
  }
  return loop(out)
 }
 return {idle:loop(car),pipes:loop(pipes),stone:tread(6,6,1.38,180),grass:tread(0,6,.83,365),sand:tread(0,6,1.64,135),snow:tread(12,8,1.18,320)}
}

export function roverAudio(ctx,master,bank){
 const voices=[],mix=ctx.createGain()
 mix.gain.value=0;mix.connect(master)
 function voice(key,pan=0,cut=5000,low=42,offset=0){
  const s=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),g=ctx.createGain(),pos=ctx.createStereoPanner()
  s.buffer=bank[key];s.loop=true;hp.type='highpass';hp.frequency.value=low;lp.frequency.value=cut
  g.gain.value=0;pos.pan.value=pan
  s.connect(hp).connect(lp).connect(g).connect(pos).connect(mix);s.start(ctx.currentTime,offset)
  voices.push(s)
  return (t,rate,level,smooth,filter)=>{
   s.playbackRate.setTargetAtTime(rate,t,smooth)
   g.gain.setTargetAtTime(level,t,.047)
   if(filter)lp.frequency.setTargetAtTime(filter,t,.08)
  }
 }
 const car=voice('idle'),exhaust=voice('pipes')
 const tires=[-1,1].map(side=>Object.entries({stone:[1800,105,.19],sand:[3300,330,.18],grass:[930,150,.23],snow:[5800,270,.235]}).map(([id,[cut,low,vol]])=>
  ({id,vol,play:voice(id,side*.44,cut,low,side<0?0:1.41)})))
 let gear=0,shift=-1,prev=-1
 return {
  stop(){
   const t=ctx.currentTime
   mix.gain.setTargetAtTime(0,t,.028)
   for(const s of voices)s.stop(t+.19)
  },
  update(speed,proximity,load,turn,surface){
   const t=ctx.currentTime
   if(t-prev<.032)return
   prev=t
   const v=Math.min(37,Math.abs(speed)),k=v/37
   let next=gear
   while(v>[10,19,29,Infinity][next])next++
   while(v<[0,8,16,25][next])next--
   if(next!==gear){if(next>gear&&t-shift>.18)shift=t;gear=next}
   const pull=Math.min(1,load)*(1-Math.max(0,1-(t-shift)/.135)*.72)
   const flutter=(.014-.009*k)*(Math.sin(t*5.7)+.6*Math.sin(t*9.3))
   const rpm=.72+[.092,.05,.034,.026][gear]*v+.2*pull+flutter
   mix.gain.setTargetAtTime(proximity,t,.055)
   car(t,rpm,.35+.13*pull,.085)
   exhaust(t,rpm,.092+.29*pull+.04*k,.085,590+pull*2150+610*k)
   for(let i=0;i<2;i++){
    const road=surface(i?1:-1)
    for(const {id,vol,play} of tires[i]){
     play(t,.48+.78*k+(i?.015:0),id===road?vol*Math.sqrt(k)*(1+.42*turn*k):0,.058)
    }
   }
  }
 }
}
